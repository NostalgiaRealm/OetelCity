// Lamp posts (places and types: tools/modules/straat-lampen.mjs). Shapes as seen on photos of the city, one pool per type, simpler in the distance.
import { Builder } from '../furniture.js';
import { cityGeometry } from '../pool.js';
import { L } from '../format.js';
import { HEAD, OUT, INSTANCE, GLOEI, make } from '../materials.js';
import * as THREE from 'three';
const GRIJS = [176, 180, 180], LICHT = [246, 244, 232, GLOEI], GROEN = [38, 58, 50], DONKER = [84, 88, 90];
// Shapes are built with their arm towards +x. Heights: the base height of each type; the pool stretches the whole post a little.
const HOOG = [4.6, 8, 8, 4.2, 4.1, 14, 14, 5.4];
const arm = (b, h, s, u, fijn, plat) => { // a curved arm of u metres and the lamp housing at its end
  const N = fijn ? 4 : 1, y = (t) => h - (plat ? .25 : .75) * (1 - t) ** 2, r = plat ? .05 : .035; for (let k = 0; k < N; k++) { const a = k / N, c = (k + 1) / N, xa = u * a * s, xc = u * c * s, ya = y(a), yc = y(c); for (const [z0, z1, n] of [[-r, -r, [0, 0, -1]], [r, r, [0, 0, 1]]]) { const q = [[xa, ya - r, z0], [xc, yc - r, z1], [xc, yc + r, z1], [xa, ya + r, z0]]; if ((s > 0) === (n[2] > 0)) b.quad(q[0], q[1], q[2], q[3], n, GRIJS); else b.quad(q[1], q[0], q[3], q[2], n, GRIJS); } for (const [o, n] of [[r, 1], [-r, -1]]) { const q = [[xa, ya + o, r], [xc, yc + o, r], [xc, yc + o, -r], [xa, ya + o, -r]]; if ((s > 0) === (n > 0)) b.quad(...q, [0, n, 0], GRIJS); else b.quad(q[3], q[2], q[1], q[0], [0, n, 0], GRIJS); } }
  b.box((u + .3) * s, h - .04, 0, .72, .1, .26, 0, [150, 154, 155]); if (fijn) b.box((u + .32) * s, h - .065, 0, .52, .03, .2, 0, LICHT);
};
const mast = (b, h, r0, r1, fijn, kl = GRIJS) => { const n = fijn ? 7 : 3; if (fijn) { b.cone(0, 0, 0, r0 * 1.35, 1.1, r0 * 1.3, n, kl); b.cone(0, 1.1, 0, r0 * 1.3, 1.2, r0, n, kl); b.cone(0, 1.2, 0, r0, h, r1, n, kl); } else b.cone(0, 0, 0, r0, h, r1, n, kl); };
const lantaarn = (b, x, y, fijn) => { b.cone(x, y, 0, .1, y + .42, .2, fijn ? 6 : 4, LICHT); b.cone(x, y + .42, 0, .25, y + .62, .05, fijn ? 6 : 4, GROEN); if (fijn) { b.cone(x, y - .08, 0, .05, y, .12, 6, GROEN); b.cone(x, y + .62, 0, .03, y + .72, .01, 5, GROEN); } };
const VORM = [
  (b, f) => { mast(b, 4.35, .055, .04, f); b.cone(0, 4.35, 0, .05, 4.5, .13, f ? 8 : 4, LICHT); b.cone(0, 4.5, 0, .36, 4.62, .06, f ? 10 : 5, DONKER); if (f) b.cone(0, 4.47, 0, .13, 4.5, .36, 10, DONKER); },
  (b, f) => { mast(b, 7.3, .08, .045, f); arm(b, 8, 1, 1.5, f); },
  (b, f) => { mast(b, 7.3, .08, .05, f); arm(b, 8, 1, 1.5, f); arm(b, 8, -1, 1.5, f); },
  (b, f) => { if (f) { b.cone(0, 0, 0, .15, .5, .11, 8, GROEN); b.cone(0, .5, 0, .13, .62, .06, 8, GROEN); b.cone(0, .62, 0, .055, 3.5, .04, 6, GROEN); b.box(0, 3.1, 0, .5, .03, .03, 0, GROEN); } else b.cone(0, 0, 0, .07, 3.5, .045, 3, GROEN); lantaarn(b, 0, 3.58, f); },
  (b, f) => { b.box(.36, 3.5, 0, .72, .04, .04, 0, GROEN); if (f) { b.box(.02, 3.2, 0, .04, .55, .12, 0, GROEN); b.box(.22, 3.32, 0, .42, .03, .03, 0, GROEN); } lantaarn(b, .62, 3.6, f); },
  (b, f) => { mast(b, 13.6, .13, .06, f); arm(b, 14, 1, 2.2, f, true); },
  (b, f) => { mast(b, 13.6, .13, .06, f); arm(b, 14, 1, 2.2, f, true); arm(b, 14, -1, 2.2, f, true); },
  (b, f) => { b.cone(0, 5.4, 0, .27, 5.74, .07, f ? 9 : 4, DONKER); b.cone(0, 5.34, 0, .16, 5.4, .24, f ? 9 : 4, LICHT); if (f) b.cone(0, 5.74, 0, .02, 5.94, .02, 4, DONKER); },
];
// the wire of type 7, from the lamp to one end: 1 m long and 1 m up, stretched per lamp; and the post at an end without a wall
const DRAAD = (b) => { for (const [n, k] of [[1, 0], [-1, 1]]) { const q = [[0, -.03, 0], [1, .97, 0], [1, 1.03, 0], [0, .03, 0]]; b.quad(...(k ? [q[1], q[0], q[3], q[2]] : q), [0, 0, n], [52, 54, 56]); } }, STAANDER = (b) => b.cone(0, 0, 0, .065, 6, .045, 5, GRIJS);
// Light per type: height of the lamp (m), how far the arm sticks out, how far the light reaches on the ground (m), colour (linear). The municipality publishes places, not colours: these are chosen
// (LED warm white in the streets, yellower in the old lanterns of the centre, whiter along the big roads).
const WARM = [1.0, .70, .38], OUDS = [1.0, .58, .25], WIT = [1.0, .86, .64], SCHIJN = [[4.42, 0, 14, WARM, 1.45], [7.95, 1.8, 20, WARM, 1.5], [7.95, 1.8, 20, WARM, 1.5, true], [3.85, 0, 13, OUDS, 1.6], [3.85, .62, 13, OUDS, 1.6], [13.95, 2.5, 32, WIT, 1.2], [13.95, 2.5, 32, WIT, 1.2, true], [5.34, 0, 14, WARM, 1.5]];
/** The glow around a lamp that is on: a round spot that faces the camera and never gets smaller than about two pixels. */
const gloed = () => make({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `${INSTANCE} ${HEAD} varying vec2 vP; varying vec3 vC; varying float vD; void main(){ vP = position.xy; vC = iC.rgb * iC.rgb; vec4 v = modelViewMatrix * vec4(iA.xyz, 1.); vD = -v.z; float r = iB.x * (.55 + vD * .0075); v.xy += position.xy * r; v.z += .35; gl_Position = uLampAan > .02 ? projectionMatrix * v : vec4(2., 2., 2., 1.); }`,
  fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vD; ${HEAD} void main(){ float d = length(vP); if (d > 1.) discard; float k = exp(-d * d * 26.) * 1.5 + exp(-d * 5.) * .34 * (1. - d); gl_FragColor = vec4(vC * k * uLampAan * (1. - smoothstep(uFogR.x, uFogR.y * .8, vD)), 1.); ${OUT} }` });
let P = null, G = null, W = null, D = null, S = null;
export const lampen = {
  name: 'lampen',
  init(world) { W = world; G = world.pool({ name: 'lampgloed', geo: new THREE.PlaneGeometry(2, 2), to: world.quality === 'low' ? 260 : 700, mat: gloed(), order: 4 }); const low = world.quality === 'low', near = low ? 0 : 45, maak = (v, f) => { const b = new Builder(0, 0); v(b, f); return cityGeometry(b); }; P = VORM.map((v, i) => world.pool({ name: `lamp${i}`, levels: [...(near ? [{ geo: maak(v, true), to: near }] : []), { geo: maak(v, false), to: i === 5 || i === 6 ? 900 : low ? 130 : 280 }] })); D = world.pool({ name: 'lampdraad', levels: [{ geo: maak(DRAAD), to: low ? 70 : 160 }] }); S = world.pool({ name: 'lampstaander', levels: [{ geo: maak(STAANDER), to: low ? 130 : 280 }] }); },
  load(c) {
    const l = c.x; if (!l?.length || !P) return; P.forEach((p, t) => { const q = l.filter((e) => e[4] === t); if (q.length) p.set(c.key, q.length, (i, o) => { const [x, y, z, a, , h] = q[i]; o.x = x + c.ox; o.y = z; o.z = c.oz - y; o.rot = a; o.s = 1; o.sy = h / HOOG[t]; o.sx = o.sz = 1; }); });
    const e = l.filter((q) => q[4] === 7).flatMap((q) => [[q, 0, q[6]], [q, Math.PI, q[7]]]), st = e.filter((q) => q[2] < 0); // both halves of every wire
    if (e.length) D.set(c.key, e.length, (i, o) => { const [[x, y, z, a, , h], b, r] = e[i], m = Math.abs(r); o.x = x + c.ox; o.y = z + h + .52; o.z = c.oz - y; o.rot = a + b; o.s = o.sz = 1; o.sx = m; o.sy = .08 + m * .05; });
    if (st.length) S.set(c.key, st.length, (i, o) => { const [[x, y, z, a, , h], b, r] = st[i]; o.x = x + c.ox - Math.cos(a + b) * r; o.y = z - .15; o.z = c.oz - y + Math.sin(a + b) * r; o.rot = 0; o.s = o.sx = o.sz = 1; o.sy = (h + 1.15) / 6; });
    const s = []; for (const [x, y, z, a, t, h] of l) { const [hl, u, r, kl, st, twee] = SCHIJN[t] ?? SCHIJN[0], H = hl * h / HOOG[t]; for (const k of twee ? [u, -u] : [u]) s.push([x + c.ox + Math.cos(a) * k, z, c.oz - y - Math.sin(a) * k, r, kl[0] * st, kl[1] * st, kl[2] * st, H]); }
    W.licht.zet(c.key, s); G.set(c.key, s.length, (i, o) => { const q = s[i]; o.x = q[0]; o.y = q[1] + q[7]; o.z = q[2]; o.s = q[3] > 25 ? 1.7 : q[3] > 15 ? 1.25 : 1; const m = Math.max(q[4], q[5], q[6]); o.r = Math.sqrt(q[4] / m); o.g = Math.sqrt(q[5] / m); o.b = Math.sqrt(q[6] / m); });
    return () => { for (const p of [...P, D, S]) p.clear(c.key); G.clear(c.key); W.licht.weg(c.key); };
  },
};
