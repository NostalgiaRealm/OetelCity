// The trains of 's-Hertogenbosch as vehicles for the timetable engine. Types and sizes: types.js. What runs where, with sources: docs/ov-treinen.md.
//
//   import { TYPES, maakVoertuig } from './trein/trein.js';
//   const t = maakVoertuig('virm6', { quality: world.quality, seed: 7 });      // or ['virm4', 'virm6']: units coupled to one train, first one in front
//   for (const c of t.cars) scene.add(c.group);
//   t.zet({ destination: 'Maastricht', series: 'IC27', night: 0 });             // only what changes; everything else keeps its value
//   t.plaats(point, s);                                                         // puts all cars on the track, see below. Every frame while it moves
//   t.dispose();                                                                // takes the cars out of the scene and frees what belongs to this train alone
//
// TYPES[type] = { name, kind, length, vmax (km/h), acc, dec (m/s2: starting, service brake), door (width, m), floor (height of the entrance above the rail, m), width, height,
//                 cars: [{ key, length, bogies: [front, rear], doors: [d, ...], turned }] }      distances from the middle of the car, + = towards cars[0]; doors are the same left and right
// maakVoertuig(type, opts) -> {
//   cars      [{ group, length, bogies, doors, mid }]   group: THREE.Group, origin on the centre line at the TOP OF THE RAIL in the middle of the car, -z = towards the A end (cars[0]), y up.
//                                                       mid = distance of the middle of the car behind the A end of the train
//   lengte    m over the couplers
//   seats     [{ body, x, y, z, look }]   eye points of a passenger: body = number of the car, place in the frame of its group, look 0 = the way the train goes (richting), PI = backwards
//   busy()    true while a shape that is asked for is still being made
//   zet(state), plaats(point, s, dir), dispose() }
// opts: quality 'low' | 'medium' | 'high' (default medium), seed (number: other passengers, unit number, livery of the VIRM), crowd 0..1 (default .45, may also change in the state)
//
// COST: every car has three shapes (near about 10,000 triangles, middle 1,000, far 100), shared by all cars with the same drawing; at every distance 2 draw calls (solid and glass). The car picks its own
//   shape by the distance to the camera, and near and middle are drawn in a worker (voorraad.js, bouwer.js); until they are there a coarser one is shown. Drawings: flirt.js, virm.js, slt.js, ddz.js; parts: delen.js; skin: romp.js.
//
// plaats(point, s, dir = 1): point(s, out) fills out {x, y, z} with the centre line of the track at the top of the rail, s metres along it. s = where the A end is; dir = 1: the A end looks
//   towards rising s, -1: towards falling s. A train that turns back keeps its cars as they are: keep dir, let s run the other way and set richting: -1.
//   To do it yourself: put the pivots (mid - bogies[0], mid - bogies[1] behind the A end) on the track and let the group look from the second to the first.
// state: destination, series   texts of the displays ('Maastricht', 'IC27'); via (optional, second line)
//        doors: { left, right }   0 closed .. 1 open, seen looking towards the A end; or a number together with side: 'left' | 'right' | 'both'
//        speed                 m/s (turns the wheels)
//        richting              1 = the A end is in front (white lights there, red at the other end), -1 = the B end, 0 = parked, no lights
//        panto                 0 down .. 1 up;   inside 0..1 light inside;   night 0..1 (0 = day);   crowd 0..1 how full;   zon 0..1 how much sun reaches the train (hall, tunnel)
import * as THREE from 'three';
import { TYPES } from './types.js';
import { BOT, LAMP } from './romp.js';
import { beelden, dicht, glas } from './materiaal.js';
import { PANTO } from './delen.js';
import { bezig, vorm, vraag } from './voorraad.js';
import { ledTextuur, laatLos } from '../bus/tekst.js';
export { TYPES };

/** Contact wire above the rail (tools/lib/spoor/bovenleiding.mjs). */
const DRAAD = 5.5;
/** Distance (m) up to which a car is shown near and middle. */
const VER = { low: [22, 120], medium: [45, 190], high: [62, 260] };
/** Unit numbers: first and last of the series, per type (FLIRT, SLT: Wikipedia; VIRM, DDZ: read on photos). */
const NUMMERS = { virm4: [9401, 9481, 9501, 9581], virm6: [8601, 8676, 8701, 8746], ddz4: [7501, 7530], ddz6: [7611, 7650], flirt3: [2201, 2233], flirt4: [2501, 2525], slt4: [2401, 2469], slt6: [2601, 2662], arriva3: [550, 557] };
const LEDKLEUR = { slt: '#ff6a35', ddz: '#ffb43c', flirt: '#ffae2e', virm: '#ffb43c', arriva: '#ffae2e' };

let mD, mG; const M = new THREE.Matrix4(), T = new THREE.Matrix4(), V = new THREE.Vector3(), klem = (v, a, b) => (v < a ? a : v > b ? b : v), zacht = (t) => t * t * (3 - 2 * t), rest = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

export function maakVoertuig(type, opts = {}) {
  const units = [type].flat(), cars = [], state = { destination: '', series: '', via: '', doors: { left: 0, right: 0 }, speed: 0, richting: 1, panto: 1, inside: 1, night: 0, crowd: opts.crowd ?? .45, zon: 1 }, seed = opts.seed ?? 0, ver = VER[opts.quality] ?? VER.medium; let at = 0, tekst = null, tekstWas = '';
  mD ??= dicht(); mG ??= glas(); const beeld = beelden();
  units.forEach((u, ui) => { const t = TYPES[u]; if (!t) throw new Error(`no train type ${u}`); const r = rest(seed + ui * 3.7), nr = NUMMERS[u], oud = u.startsWith('virm') && r < .45, reeks = nr.length > 2 && !oud ? nr.slice(2) : nr, nummer = Math.floor(reeks[0] + rest(seed * 1.7 + ui + 2) * (reeks[1] - reeks[0] + .99)); let gehad = false;
    t.cars.forEach((c, ci) => { const wagen = maakWagen(c, { kleur: oud ? 'm1' : 'nu', nummer, vuil: .12 + .5 * rest(seed * 2.3 + ui) ** 2, zaad: (seed % 97) + ui * 11 + ci * 1.37, eind: ui === 0 && ci === 0 ? 1 : ui === units.length - 1 && ci === t.cars.length - 1 ? -1 : 0 }); wagen.mid = at + c.length / 2; at += c.length; const p = vorm(c.key, wagen.kleur, 2, c.length).pantos.length > 0; wagen.panto = p && !gehad ? (rest(seed + 5) < .5 ? 0 : 1) : -1; gehad ||= p; cars.push(wagen); }); });

  function maakWagen(c, o) {
    const group = new THREE.Group(), lod = new THREE.Object3D(), leeg = vorm(c.key, o.kleur, 2, c.length), bot = new Float32Array(BOT.aantal * 16), licht = new Float32Array(LAMP.aantal), w = { group, length: c.length, bogies: c.bogies, doors: c.doors, mid: 0, key: c.key, turned: c.turned, ...o, weg: 0, vuilBot: true, niveau: 2, binnen: false, ogen: leeg.ogen }; for (let i = 0; i < BOT.aantal; i++) M.identity().toArray(bot, i * 16);
    group.name = c.key; if (c.turned) lod.rotation.y = Math.PI; group.add(lod); const net = (geo, mat, orde) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.renderOrder = orde; m.onBeforeRender = voor; lod.add(m); return m; }, a = net(leeg.b, mD, 0), g = net(leeg.g ?? leeg.b, mG, 2); g.visible = !!leeg.g;
    let vormNu = leeg; const kies = (n) => { let v = n === 2 ? leeg : vraag(c.key, o.kleur, n, c.length); if (!v && n === 0) { v = vraag(c.key, o.kleur, 1, c.length); n = 1; } if (!v) { v = leeg; n = 2; } if (v === vormNu) return; vormNu = v; w.niveau = n; a.geometry = v.b; g.visible = !!v.g; if (v.g) g.geometry = v.g; w.vuilBot = true; };
    lod.isLOD = true; lod.autoUpdate = true; lod.update = (camera) => { V.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(M.copy(lod.matrixWorld).invert()); const dz = Math.max(0, Math.abs(V.z) - c.length / 2), d = Math.hypot(V.x, V.y - 2, dz) / (camera.zoom || 1), nu = w.niveau; w.binnen = dz === 0 && Math.abs(V.x) < 1.6 && V.y < 4.7 && V.y > 0; kies(d < ver[0] * (nu === 0 ? 1.12 : 1) ? 0 : d < ver[1] * (nu === 2 ? .92 : 1) ? 1 : 2); };
    /** Moving parts as matrices in the frame of the drawing. */
    function stand() {
      const { left, right } = state.doors, dr = c.turned ? left : right, dl = c.turned ? right : left, T0 = TYPES[units[0]].door / 2 + .06; for (const [s, q, f, r, tr] of [[1, dr, BOT.rv, BOT.ra, BOT.tredeR], [-1, dl, BOT.lv, BOT.la, BOT.tredeL]]) { const e = klem(q ?? 0, 0, 1), uit = s * zacht(Math.min(1, e * 3.5)) * .085, weg = zacht(klem((e - .15) / .85, 0, 1)) * T0; M.makeTranslation(uit, 0, -weg).toArray(bot, f * 16); M.makeTranslation(uit, 0, weg).toArray(bot, r * 16); M.makeTranslation(-s * .2 * (1 - zacht(Math.min(1, e * 2.5))), 0, 0).toArray(bot, tr * 16); }
      vormNu.assen.forEach(([z, r], i) => { M.makeRotationX((c.turned ? 1 : -1) * (w.weg / r) % (Math.PI * 2)); M.setPosition(0, r, z); M.multiply(T.makeTranslation(0, -r, -z)).toArray(bot, (BOT.as + i) * 16); });
      vormNu.pantos.forEach((p, i) => { const { a: la, b: lb, c: lc } = PANTO, vol = DRAAD - .055 - p.y, h = .12 + (w.panto === i ? klem(state.panto, 0, 1) : 0) * (vol - .12), D = Math.hypot(lc, h), A = Math.acos(klem((la * la + D * D - lb * lb) / (2 * la * D), -1, 1)), f = Math.atan2(h, -lc) - A, ky = la * Math.sin(f), kz = la * Math.cos(f), q = Math.atan2(h - ky, -lc - kz), hoek = (v) => (p.dir > 0 ? -v : Math.PI + v), n = (BOT.panto + 3 * i) * 16; M.makeRotationX(hoek(f)).setPosition(0, p.y, p.z).toArray(bot, n); M.makeRotationX(hoek(q)).setPosition(0, p.y + ky, p.z + p.dir * kz).toArray(bot, n + 16); M.makeTranslation(0, p.y + h, p.z - p.dir * lc).toArray(bot, n + 32); });
    }
    function voor() {
      if (w.vuilBot) { stand(); w.vuilBot = false; } const u = this.material.uniforms, kop = o.eind * state.richting, dicht0 = Math.max(state.doors.left, state.doors.right); licht[LAMP.wit] = kop > 0 ? 1 : 0; licht[LAMP.rood] = kop < 0 ? 1 : 0; licht[LAMP.binnen] = state.inside; licht[LAMP.deur] = dicht0 > .02 ? 1 : 0;
      u.uBot.value = bot; u.uLicht.value = licht; u.uBinnen.value = state.inside * (.24 + state.night * .5 + (w.binnen ? .22 : 0)); u.uNacht.value = state.night; u.uZon.value = state.zon; u.uVuil.value = o.vuil; u.uVol.value = state.crowd; u.uZaad.value = o.zaad; u.uNummer.value = o.nummer; u.uLed.value = tekst?.map ?? null; u.uBeeld.value = beeld; this.material.uniformsNeedUpdate = true;
    }
    return w;
  }
  const familie = units[0].replace(/\d/g, ''), schrijf = () => { const k = `${state.series}|${state.destination}|${state.via}`; if (k === tekstWas) return; tekstWas = k; const was = tekst; tekst = ledTextuur({ line: String(state.series ?? ''), destination: String(state.destination ?? ''), via: String(state.via ?? ''), kleur: LEDKLEUR[familie] }); laatLos(was); }; schrijf();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), alles = () => { for (const c of cars) c.vuilBot = true; }; let seats = null, vorig = null, gereden = 0;
  return { type: units, cars, lengte: at, state,
    zet(s) { const p = state.panto; let v = false; for (const k in s) if (k !== 'doors' && k !== 'side') state[k] = s[k]; if (s.doors !== undefined) { const { left: l, right: r } = state.doors; if (typeof s.doors === 'number') { state.doors.left = s.side === 'right' ? 0 : s.doors; state.doors.right = s.side === 'left' ? 0 : s.doors; } else Object.assign(state.doors, s.doors); v = l !== state.doors.left || r !== state.doors.right; } if (v || p !== state.panto) alles(); if (tekst) schrijf(); },
    plaats(point, s, dir = 1) { const d = vorig === null ? 0 : (s - vorig) * dir; vorig = s; if (d) { if (Math.abs(d) < 40) gereden = (gereden + d) % 1e4; for (const c of cars) { c.weg = gereden; c.vuilBot = true; } } for (const c of cars) { point(s - dir * (c.mid - c.bogies[0]), a); point(s - dir * (c.mid - c.bogies[1]), b); put(c, a, b); } },
    /** Seats at the window: first those that look forwards, nearest to the middle of the train. */
    get seats() { const om = state.richting < 0; if (!seats || seats.om !== om) { const m = (cars.length - 1) / 2, l = seats = []; l.om = om; cars.forEach((c, i) => { for (const o of c.ogen) l.push({ body: i, x: c.turned ? -o.x : o.x, y: o.y, z: c.turned ? -o.z : o.z, look: (o.look ? 1 : 0) ^ (c.turned ? 1 : 0) ^ (om ? 1 : 0) ? Math.PI : 0 }); }); l.sort((p, q) => p.look - q.look || Math.abs(p.body - m) - Math.abs(q.body - m)); } return seats; },
    busy: bezig,
    dispose() { for (const c of cars) c.group.removeFromParent(); laatLos(tekst); tekst = null; } };
}
/** Puts a car on its two pivots: front (A side) and rear, points at the top of the rail. */
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), R = new THREE.Matrix4();
export function put(c, front, rear) { Z.copy(rear).sub(front).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); c.group.quaternion.setFromRotationMatrix(R.makeBasis(X, Y, Z)); const k = c.bogies[0] / (c.bogies[0] - c.bogies[1]); c.group.position.copy(front).lerp(rear, k); }
