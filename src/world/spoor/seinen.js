// The burning lamps of the railway signals (name of the part = extra.seinen of the bake). The masts and black shields are in the baked mesh (tools/lib/spoor/seinen.mjs); extra.seinen has [number, kind, x, y north, height, direction it faces, automatic].
// Which lamp burns follows from the trains that really run at this moment (src/transit): red while a train is in the stretch behind the signal, yellow before a red one, green for a coming train. Without a train an
// automatic signal is green and one worked by the signal box red. Simplified: no numbers, no flashing.
import * as THREE from 'three';
import { HEAD, OUT, INSTANCE, make } from '../materials.js';

const ROOD = [1, .10, .06], GEEL = [1, .62, .05], GROEN = [.10, 1, .42], WIT = [1, .96, .82], PLEK = { hoog: { r: [0, -.33], g: [0, 0], v: [0, .33] }, laag: { r: [-.15, -.12], g: [0, .14], v: [.15, -.12] } };
const pix = { value: 540 };
const mat = () => make({ uniforms: { uPix: pix }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `${INSTANCE} uniform float uPix; varying vec2 vP; varying vec3 vC; varying float vD; void main(){ vec4 m = modelViewMatrix * vec4(iA.xyz, 1.); float px = projectionMatrix[1][1] * uPix / max(.1, -m.z), s = max(iB.x, 1.5 / px); vec3 p = yaw(position * s) + iA.xyz; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vP = position.xy; vC = iC.rgb; vD = -v.z; }`,
  fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vD; ${HEAD} void main(){ float r = length(vP); if (r > 1.) discard; float a = 1. - smoothstep(.55, 1., r); vec3 c = vC * vC * (1.1 + .9 * a) + a * a * .25; gl_FragColor = vec4(haze(c, vD * .5), .25 + .75 * a); ${OUT} }` });
let pool = null, T = 0; const vakken = new Map(), stand = new Map(); // chunk key -> signals; number -> 'r' | 'g' | 'v'
const vul = (key, l) => pool.set(key, l.length, (i, o) => { const s = l[i], k = s.stand, p = PLEK[s.soort]?.[k] ?? [0, 0], c = s.soort === 'vertrek' ? WIT : k === 'r' ? ROOD : k === 'g' ? GEEL : GROEN; o.x = s.x - Math.cos(s.h) * p[0]; o.y = s.y + p[1]; o.z = s.z - Math.sin(s.h) * p[0]; o.rot = Math.PI - s.h; o.s = s.soort === 'vertrek' ? .045 : .11; o.r = c[0]; o.g = c[1]; o.b = c[2]; });
export const seinen = {
  name: 'seinen',
  init(world) { const g = new THREE.PlaneGeometry(2, 2); pool = world.pool({ name: 'seinen', geo: g, to: 900, mat: mat(), order: 6 }); },
  load(c) {
    const e = c.x; if (!e?.length || !pool) return; const l = e.map(([n, soort, x, y, z, h, auto]) => ({ n, soort, auto, x: x + c.ox, y: z, z: c.oz - y, h, stand: soort === 'vertrek' ? 'w' : stand.get(n) ?? (auto ? 'v' : 'r') })); vakken.set(c.key, l); vul(c.key, l); return () => { vakken.delete(c.key); pool.clear(c.key); };
  },
  update(dt, world) {
    pix.value = world.renderer.domElement.height / 2; const ov = world.ov; if (!vakken.size || !ov?.D?.onderweg || (T -= dt) > 0) return; T = 1.5; stand.clear();
    ov.D.onderweg(ov.t, (r, st) => { const W = r.plan?.weg; if (!W?.r?.signals) return; const kop = W.d[0] + st.s, staart = kop - W.lengte, S = W.r.signals; let vrij = true;
      for (let i = 0; i < S.length; i++) { const d = S[i].d, na = S[i + 1]?.d ?? d + 1500; if (na < staart) continue; if (d <= kop) { if (staart < na) stand.set(S[i].n, 'r'); continue; } if (d - kop > 3200) break; const ik = stand.get(S[i].n); if (ik === 'r') { vrij = false; break; } const volgend = stand.get(S[i + 1]?.n) === 'r' || d - kop > 2300; if (vrij) stand.set(S[i].n, volgend ? 'g' : 'v'); } });
    for (const [key, l] of vakken) { let nieuw = false; for (const s of l) { if (s.soort === 'vertrek') continue; const k = stand.get(s.n) ?? (s.auto ? 'v' : 'r'); if (k !== s.stand) { s.stand = k; nieuw = true; } } if (nieuw) vul(key, l); }
  },
};
