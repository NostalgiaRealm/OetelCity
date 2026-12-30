// Traffic lights: posts, overhead arms, lights for walkers and cyclists. WHERE they stand and WHOSE TURN it is comes from the traffic (src/game/verkeer/lichten.js: signals of OpenStreetMap, one plan per junction,
// driven by the clock of the traffic), so cars, walkers and lamps always agree. For others:
//   world.verkeer.lichten.lampen(x, z, r)     the approaches with a signal near a place and their present colour
//   world.verkeer.lichten.lopen(x, z, h)      may somebody cross here in direction h? true, false, null = no signal
//   world.verkeer.lichten.plan(tros)          { groen: seconds of green per phase, duur: whole cycle, ... }: shared by everybody. KORT below makes it shorter at a few crossings
// SEEN on photos: light grey posts with black and white bands, black heads with a white edge, an arm over the road where there are two lanes or more, yellow push button. INVENTED: which post has an arm.
import * as THREE from 'three';
import { SURFACE as S, L } from '../format.js';
import { Builder } from '../furniture.js';
import { cityGeometry } from '../pool.js';
import { HEAD, OUT, INSTANCE, make } from '../materials.js';

/** Crossings where cars would stand still too long: at most this many seconds of green per phase. */
const KORT = [[-656, 743, 7], [-722, 407, 7]];
const ROOD = [1, .10, .06], GEEL = [1, .62, .05], GROEN = [.10, 1, .42], KL = { rood: ROOD, geel: GEEL, groen: GROEN }, HOOG = { rood: .32, geel: 0, groen: -.32 }, GRIJS = [168, 172, 172], ZWART = [26, 27, 29], WIT = [226, 226, 222], R = 230;
// Shapes look along -z in their own space: the front of a head is at +z (towards the driver), rot = -h.
const kop = (b, x, y, z) => { b.box(x, y - .56, z, .56, 1.12, .03, 0, WIT); b.box(x, y - .53, z + .02, .5, 1.06, .03, 0, ZWART); b.box(x, y - .46, z + .1, .3, .92, .16, 0, ZWART); for (const d of [.32, 0, -.32]) { b.cone(x, y + d - .09, z + .2, .001, y + d - .09, .001, 3, ZWART); b.box(x, y + d + .1, z + .24, .24, .025, .16, 0, ZWART); } };
const banden = (b, x, z, r, h) => { for (let k = 0; k < 6; k++) b.cone(x, k * h / 6, z, r, (k + 1) * h / 6, r, 7, k & 1 ? WIT : ZWART); };
const paal = (fijn) => { const b = new Builder(0, 0); if (fijn) banden(b, 0, 0, .062, 2.1); else b.cone(0, 0, 0, .062, 2.1, .062, 4, [120, 120, 118]); b.cone(0, 2.1, 0, .055, 3.55, .055, fijn ? 7 : 4, GRIJS); kop(b, 0, 2.95, .06); return cityGeometry(b); };
const ARM = 6.4, KOPPEN = [2.7, 6.1]; // overhead: the heads hang this far to the left of the post
const portaal = (fijn) => { const b = new Builder(0, 0); if (fijn) banden(b, 0, 0, .1, 2.1); else b.cone(0, 0, 0, .1, 2.1, .1, 4, [120, 120, 118]); b.cone(0, 2.1, 0, .095, 6.1, .07, fijn ? 8 : 4, GRIJS); b.box(-ARM / 2, 5.85, 0, ARM, .11, .11, 0, GRIJS); kop(b, 0, 2.95, .1); for (const u of KOPPEN) kop(b, -u, 5.55, .08); return cityGeometry(b); };
const voet = () => { const b = new Builder(0, 0); banden(b, 0, 0, .05, 1.5); b.cone(0, 1.5, 0, .045, 2.75, .045, 6, GRIJS); b.box(0, 2.02, .09, .24, .56, .14, 0, ZWART); b.box(0, 1.0, .08, .1, .19, .08, 0, [236, 190, 30]); b.box(0, 1.07, .125, .05, .05, .02, 0, [40, 40, 42]); return cityGeometry(b); };
const pix = { value: 540 };
const licht = () => make({ uniforms: { uPix: pix }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `${INSTANCE} uniform float uPix; varying vec2 vP; varying vec3 vC; varying float vD; void main(){ vec4 m = modelViewMatrix * vec4(iA.xyz, 1.); float px = projectionMatrix[1][1] * uPix / max(.1, -m.z), s = max(iB.x, 1.2 / px); vec3 p = yaw(position * s) + iA.xyz; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vP = position.xy; vC = iC.rgb; vD = -v.z; }`,
  fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vD; ${HEAD} void main(){ float r = length(vP); if (r > 1.) discard; float a = 1. - smoothstep(.72, 1., r); vec3 c = vC * vC * (.95 + .75 * a) + a * a * .12; gl_FragColor = vec4(haze(c, vD * .5), .2 + .8 * a); ${OUT} }` });

let P = null, T = 0; const vast = new Map(); let zet = ''; // id -> where its posts stand
const weg = (s) => s === S.ROAD || s === S.PARKING || s === S.CYCLE || s === S.NONE;
/** The posts of one approach: beside the road, right of the stop line; walkers' lights on both sides if there is a pavement. */
function plaats(l, q, B) {
  const rx = Math.cos(l.h), rz = Math.sin(l.h), fx = rz, fz = -rx, x0 = l.x - rx * 2.6, z0 = l.z - rz * 2.6; if (!q.isLoaded(x0, z0)) return null; const y0 = l.y, soort = (u, v) => q.surfaceId(x0 + rx * u + fx * v, z0 + rz * u + fz * v, y0 + .5);
  let u = 0; for (let k = 1.7; k < 7.6; k += .3) if (!weg(soort(k, 0))) { u = k + .35; break; } if (!u) return { id: l.id, geen: true }; // no edge of the road here: nothing may stand on it
  const nr = Math.floor(l.id / 2), e = B.net.near(x0, z0, 12, 4, []).find((v) => v.id === nr), n = e ? B.van(e, l.id % 2 ? 1 : -1).length : 1, x = x0 + rx * u, z = z0 + rz * u, r = { id: l.id, h: l.h, n, x, z, y: q.groundHeight(x, z, y0 + .5), arm: n > 1 && u < 5, u, voet: [] };
  let w = 0; for (let k = 1.5; k < 26; k += .5) { const s = soort(-k, 3.2); if (!weg(s)) { w = k + .4; break; } } let v = 0; for (let k = 1.5; k < 7.6; k += .3) { const s = soort(k, 3.2); if (!weg(s)) { v = k + .4; break; } }
  if (w && v && w + v > 4) for (const [k, d] of [[v, -Math.PI / 2], [-w, Math.PI / 2]]) { const X = x0 + rx * k + fx * 3.2, Z = z0 + rz * k + fz * 3.2, s = q.surfaceId(X, Z, y0 + .5); if (s === S.PAVEMENT || s === S.PEDESTRIAN) r.voet.push({ x: X, z: Z, y: q.groundHeight(X, Z, y0 + .5), h: l.h - d }); }
  return r;
}
export const lichten = {
  name: 'lichten',
  init(world) {
    const low = world.quality === 'low', ver = low ? 150 : 260; P = { paal: world.pool({ name: 'sein-paal', levels: low ? [{ geo: paal(false), to: ver }] : [{ geo: paal(true), to: 60 }, { geo: paal(false), to: ver }] }), arm: world.pool({ name: 'sein-arm', levels: low ? [{ geo: portaal(false), to: ver }] : [{ geo: portaal(true), to: 70 }, { geo: portaal(false), to: ver }] }),
      voet: world.pool({ name: 'sein-voet', geo: voet(), to: low ? 50 : 90 }), licht: world.pool({ name: 'sein-licht', geo: new THREE.PlaneGeometry(2, 2), to: ver + 60, mat: licht(), order: 6 }) };
  },
  update(dt, world) {
    if ((T -= dt) > 0 || !P) return; T = .3; const V = world.verkeer?.lichten; if (!V?.lampen) return; pix.value = world.renderer.domElement.height / 2; const f = world.focus, B = V.b;
    for (const [x, z, max] of KORT) if ((x - f.x) ** 2 + (z - f.z) ** 2 < 360000) for (const e of B.net.near(x, z, 40, 4, [])) for (const n of [e.a, e.b]) { const p = B.knoop(n) && V.plan(B.tros(B.knoop(n))); if (p && !p.kort) { p.kort = true; p.duur -= p.groen.reduce((s, g) => s + g, 0); p.groen = p.groen.map((g) => Math.min(g, max)); p.duur += p.groen.reduce((s, g) => s + g, 0); } }
    const l = V.lampen(f.x, f.z, R), hier = []; for (const a of l) { let p = vast.get(a.id); if (!p) { p = plaats(a, world.query, B); if (p) vast.set(a.id, p); } if (p && !p.geen) hier.push([p, a]); }
    const nu = hier.map(([p]) => p.id).sort((a, b) => a - b).join(); if (nu !== zet) { // other junctions came near
      zet = nu; const A = hier.map(([p]) => p), pa = A.filter((p) => !p.arm), ar = A.filter((p) => p.arm), vo = A.flatMap((p) => p.voet), zetten = (o, p) => { o.x = p.x; o.y = p.y; o.z = p.z; o.rot = -p.h; };
      P.paal.set('x', pa.length, (i, o) => zetten(o, pa[i])); P.arm.set('x', ar.length, (i, o) => zetten(o, ar[i])); P.voet.set('x', vo.length, (i, o) => zetten(o, vo[i])); if (vast.size > 900) vast.clear();
    }
    const u = []; const lamp = (p, k, y, z, stand, s = .1) => { const kl = KL[stand]; if (!kl) return; const c = Math.cos(p.h), d = Math.sin(p.h); u.push([p.x + c * k - d * z, p.y + y + HOOG[stand], p.z + d * k + c * z, -p.h, s, kl]); }; // k = to the right, z = towards the driver
    for (const [p, a] of hier) { lamp(p, 0, 2.95, p.arm ? .29 : .25, a.stand); if (p.arm) { lamp(p, -KOPPEN[0], 5.55, .27, a.stand); lamp(p, -KOPPEN[1], 5.55, .27, a.links ?? a.stand); }
      for (const v of p.voet) { const g = V.lopen(v.x, v.z, v.h); if (g === null) continue; const c = Math.cos(v.h), d = Math.sin(v.h); u.push([v.x - d * .17, v.y + (g ? 2.17 : 2.43), v.z + c * .17, -v.h, .075, g ? GROEN : ROOD]); } }
    P.licht.set('x', u.length, (i, o) => { const q = u[i]; o.x = q[0]; o.y = q[1]; o.z = q[2]; o.rot = q[3]; o.s = q[4]; o.r = q[5][0]; o.g = q[5][1]; o.b = q[5][2]; });
  },
};
