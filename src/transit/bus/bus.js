// The buses of the city: models of every type that drives in 's-Hertogenbosch since December 2026 (docs/ov-bussen.md). The engine (src/transit/index.js) picks them up by itself; the agreement stands there.
//
//   import { TYPES, LIJNTYPE, typeVoorLijn, maakVoertuig } from './bus/bus.js';
//   const bus = maakVoertuig('u13', { line: '330', destination: 'Tilburg CS', via: 'via Waalwijk', color: '#00a6de', seed: .4 });
//   for (const b of bus.bodies) scene.add(b.obj);  bus.set({ door: 1, steer: .1, dist: 12.5, blink: 1, night: 0 });  bus.label({ line, destination, via });  bus.dispose();
//
// WHERE IS ZERO. Inside this folder everything is measured from the point on the road under the middle of the FRONT AXLE: -z forwards, +x right, y up (types.js). The rigid parts that the engine moves
// (bodies[].obj) have their own zero halfway their length, on the road; doors and seats are given in that frame.
// SHARED: shapes and materials belong to a type, a text on the display to everybody who shows it. A bus costs 2 draw calls (paint and glass; articulated 4) at every distance.
// Three levels: near with interior (at most about 12,000 triangles), middle (1,500), far (200); detail(n) switches.
// set() also takes: zon 0..1 (0 = in the shade of a roof). The bus leans in bends, dives a little when it brakes and kneels at the kerb with open doors.
import * as THREE from 'three';
import { TYPES, LIJNTYPE, LIJNKLEUR, typeVoorLijn } from './types.js';
import { BOT, L } from './vorm.js';
import { dicht, glas, lampen } from './materiaal.js';
import { bouw } from './stijl.js';
import { ledTextuur, laatLos, scherm } from './tekst.js';
export { TYPES, LIJNTYPE, LIJNKLEUR, typeVoorLijn };

let mDicht, mGlas; const voorraad = new Map();
/** Shared geometry of a type at a level (2 near, 1 middle, 0 far): per rigid body { b, g }; made at first use. */
export function vorm(type, d) {
  const k = type + d; let v = voorraad.get(k); if (v) return v; const T = TYPES[type]; v = bouw(T, d).map(({ b, g }) => ({ b: b.geometrie(), g: g.n ? g.geometrie() : null, driehoeken: b.driehoeken + g.driehoeken }));
  for (const q of v) for (const m of [q.b, q.g]) if (m) m.boundingSphere.radius += 1.5; voorraad.set(k, v); return v; // room for open doors, steered wheels and the bellows
}

// The near shape of a type takes some tens of milliseconds to build, once. So it is made in a quiet moment, one type at a time; until then the bus shows its middle level.
const wacht = new Map(), rustig = globalThis.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 30);
function straks(type, klaar) { if (wacht.has(type)) { wacht.get(type).push(klaar); return; } wacht.set(type, [klaar]); if (wacht.size === 1) rustig(function bouwEen() { const [t, l] = wacht.entries().next().value; vorm(t, 2); wacht.delete(t); for (const f of l) f(); if (wacht.size) rustig(bouwEen); }); }

const M = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Matrix4(), E = new THREE.Euler(), zacht = (t) => t * t * (3 - 2 * t), klem = (v, a, b) => v < a ? a : v > b ? b : v, om = (x, y, z, r) => M.makeTranslation(x, y, z).multiply(r).multiply(Q.makeTranslation(-x, -y, -z));
export function maakVoertuig(type, opts = {}) {
  const T = TYPES[type]; if (!T) throw new Error(`unknown bus type ${type}`); mDicht ??= dicht(); mGlas ??= glas();
  const zA = T.assen.at(-1) + T.achter, bg = T.knik ? .62 : 0, delen = T.knik ? [[-T.voor, T.knik[0] - bg], [T.knik[0] + bg, zA]] : [[-T.voor, zA]], mid = delen.map(([a, e]) => (a + e) / 2), klein = T.lengte < 8;
  const s = { door: 0, side: 'rechts', warn: false, speed: 0, dist: 0, steer: 0, brake: false, blink: 0, night: 0, stop: false, next: '', inside: false, zon: 1 }, t0 = { line: '', destination: '', via: '', ...pak(opts) }; let tekst = null, vuil = true, d = -1, rol = 0, stamp = 0, kniel = 0, v0 = 0, klok = 0, tijd = 0; const seed = opts.seed ?? .5;
  const bot = new Float32Array(BOT.aantal * 16), licht = new Float32Array(L.aantal), zetBot = (i, m) => m.toArray(bot, i * 16), romp = new THREE.Matrix4(), T1 = new THREE.Matrix4(); for (let i = 0; i < BOT.aantal; i++) zetBot(i, T1);
  const bodies = delen.map(([a, e], i) => ({ obj: new THREE.Group(), length: e - a, nose: a + T.voor, axles: i ? [T.knik[0] - mid[1], T.assen[2] - mid[1]] : [-mid[0], T.assen[1] - mid[0]], ...(i && { hinge: T.knik[0] - mid[0] }) }));
  // the turned wheels, the doors and the small movements of the body, as one list of matrices for the shader
  function stand() {
    E.set(stamp, 0, rol - kniel * .021); romp.makeRotationFromEuler(E); romp.setPosition(0, -kniel * .035, 0); zetBot(BOT.romp, romp); const r = T.wiel, draai = -(s.dist / r) % (Math.PI * 2), hx = T.breedte / 2 - .22;
    for (const [b, x] of [[BOT.wielL, -hx], [BOT.wielR, hx]]) { R.makeRotationY(-s.steer).multiply(T1.makeRotationX(draai)); zetBot(b, om(x, r, 0, R)); } [BOT.as2, BOT.as3].forEach((b, i) => { if (T.assen[i + 1]) zetBot(b, om(0, r, T.assen[i + 1], R.makeRotationX(draai))); });
    let b = BOT.deur; for (const q of T.deuren) { const o = q.zijde === (s.side === 'links' ? 'l' : 'r') ? klem(s.door, 0, 1) : 0, uit = zacht(Math.min(1, o * 3.5)) * .1, weg = zacht(klem((o - .15) / .85, 0, 1)) * (klein ? 1.12 : q.breed / q.bladen + .02); const smal = q.bladen > 1 && T.voor + q.z - q.breed / 2 < q.breed / q.bladen + .3;
      for (let j = 0; j < q.bladen; j++, b++) { const k = q.bladen === 1 ? 1 : j ? 1 : -1; if (smal) zetBot(b, om(T.breedte / 2 - .02, 0, q.z + k * q.breed / 2, R.makeRotationY(k * zacht(o) * 1.5)).premultiply(romp)); else zetBot(b, M.makeTranslation(uit, 0, weg * k).premultiply(romp)); } } // plug doors: out, then along the side; right behind the nose there is no room for that, there the leaves swing in
  }
  const net = (geo, mat, i, v) => { const m = new THREE.Mesh(geo, mat); m.position.z = -mid[i]; m.updateMatrix(); m.matrixAutoUpdate = false; m.visible = false; if (v) m.renderOrder = 2;
    m.onBeforeRender = () => { const u = mat.uniforms; if (vuil) { stand(); vuil = false; } if (T.knik && !i) { T1.copy(m.matrixWorld).invert().multiply(achter.matrixWorld); T1.toArray(bot, 16); } // bellows: from the frame of the rear body to this one
      lampen(licht, s, (klok * 1.45 + seed) % 1 < .5 ? 1 : 0); u.uBot.value = bot; u.uLicht.value = licht; u.uBinnen.value = .22 + s.night * .55 + (s.inside ? .3 : 0); u.uNacht.value = s.night; u.uZon.value = s.zon; u.uVuil.value = .12 + .5 * seed * seed; u.uLed.value = tekst?.map ?? null; u.uScherm.value = s.inside ? scherm(t0, s) : scherm(t0, null); mat.uniformsNeedUpdate = true; }; return m; };
  let achter = null; const lagen = [0, 1, 2].map((n) => () => bodies.map((b, i) => { const v = vorm(type, n)[i], l = [net(v.b, mDicht, i)]; if (v.g) l.push(net(v.g, mGlas, i, true)); b.obj.add(...l); return l; })), klaar = [];
  let wens = -1, stoelen = null; const toon = (n) => { wens = n; if (n === 2 && !voorraad.has(type + 2)) { straks(type, () => { if (wens === 2 && tekst) toon(2); }); n = 1; } if (n === d) return; if (d >= 0) for (const l of klaar[d]) for (const m of l) m.visible = false; klaar[n] ??= lagen[n](); for (const l of klaar[n]) for (const m of l) m.visible = true; d = n; if (T.knik) achter = klaar[n][1][0]; };
  function pak(o) { const r = {}; for (const k of ['line', 'destination', 'via']) if (o[k] !== undefined) r[k] = String(o[k] ?? ''); return r; }
  const schrijf = () => { const oud = tekst, eigen = opts.line === undefined || String(opts.line) === t0.line; tekst = ledTextuur({ ...t0, lineColor: (eigen && opts.color) || LIJNKLEUR[parseInt(t0.line, 10)] || '#ffffff', blok: { irizar: 'vol', yutong: 'bleek' }[T.stijl], kleur: T.stijl === 'irizar' ? '#ff7a3c' : undefined }); laatLos(oud); }; schrijf(); toon(opts.detail ?? 1);
  const plek = (z, i) => z - mid[i], waar = (z) => (T.knik && z > T.knik[0] ? 1 : 0);
  return {
    type, length: T.lengte, width: T.breedte, height: T.hoogte, bodies,
    doors: T.deuren.map((q) => ({ body: waar(q.z), x: T.breedte / 2, z: plek(q.z, waar(q.z)), width: q.breed, side: q.zijde === 'l' ? 'links' : 'rechts' })),
    get seats() { if (!stoelen) { vorm(type, 2); stoelen = T.ogen.map((o) => ({ body: o.body, x: o.x, y: o.y, z: plek(o.z, o.body), look: o.look })); } return stoelen; }, // asked for only when somebody sits down
    set(n) {
      const nu = performance.now() / 1000, dt = klem(nu - tijd, 0, .25); tijd = nu; klok += dt; Object.assign(s, n); const f = 1 - Math.exp(-dt * 3), a = dt > 0 ? klem((s.speed - v0) / dt, -3, 3) : 0; v0 = s.speed; const dwars = s.speed * s.speed * Math.tan(s.steer) / T.assen[1];
      rol += (klem(dwars, -2.5, 2.5) * .011 - rol) * f; stamp += (klem(a, -2, 2) * .0045 - stamp) * f; kniel += ((s.stop && s.door > 0 && !klein ? 1 : 0) - kniel) * (1 - Math.exp(-dt * 1.8)); vuil = true;
    },
    label(n) { Object.assign(t0, pak(n)); schrijf(); }, detail(n) { toon(2 - klem(n, 0, 2)); },
    dispose() { for (const b of bodies) b.obj.removeFromParent(); laatLos(tekst); tekst = null; },
    // names of the first agreement
    lengte: T.lengte, assen: T.assen, deuren: T.deuren, get group() { return bodies[0].obj; }, zet(n) { this.set({ ...n, ...(n.doors !== undefined && { door: typeof n.doors === 'object' ? n.doors.r ?? 0 : +n.doors }) }); if (n.line !== undefined || n.destination !== undefined) this.label(n); },
  };
}
/** Puts the bodies of a bus on a straight or bent line by hand (viewer, parked buses): front axle at x, y, z, heading h (compass radians), bend k of the joint. */
export function zetNeer(bus, x, y, z, h = 0, k = 0) { const [a, b] = bus.bodies, sx = Math.sin(h), cz = -Math.cos(h), m = a.axles[0]; a.obj.position.set(x + sx * m, y, z + cz * m); a.obj.rotation.set(0, -h, 0); if (b) { const q = h + k, bx = Math.sin(q), bz = -Math.cos(q); const px = a.obj.position.x - sx * b.hinge, pz = a.obj.position.z - cz * b.hinge; b.obj.position.set(px + bx * b.axles[0], y, pz + bz * b.axles[0]); b.obj.rotation.set(0, -q, 0); } }
