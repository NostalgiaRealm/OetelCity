// Business park De Brand: the hall at De Tweeling 24 with its steel trusses above the roof and the tilted glass tower at Het Zuiderkruis 1-3.
// Measured: outlines (BAG), roof heights and the sloping roof of the tower (AHN), place and distance of the trusses (aerial photo 2025, 7.1 m apart). Estimated: height of the trusses (1.3 m) and the pattern of the glass.
import { L, wall, roof, slab } from './d4-kit.mjs';

const { hypot, atan2, floor } = Math;
const HAL = [[4080.4, 679.6], [4118.1, 735.4], [4087, 756.4], [4079.5, 745.2], [4068.7, 752.5], [4061.4, 741.7], [4050.6, 748.9], [4041.6, 735.6], [4028.8, 744.3], [4023.3, 736.1], [4015.1, 741.7], [4006.7, 729.3]].map(([x, z]) => [x, -z]);
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/** Triangular lattice girder from p to q over the roof: two lower chords, one upper chord, zigzag on both sloping sides. */
function ligger(M, p, q, h, col, far) {
  const l = hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-t[1], t[0]], rot = atan2(t[1], t[0]), b = .55, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], hh = (p[2] + q[2]) / 2, P = (s, o, z) => [p[0] + t[0] * s + n[0] * o, p[1] + t[1] * s + n[1] * o, p[2] + (q[2] - p[2]) * s / l + z];
  if (far) { M.box(m[0], m[1], hh + h - .2, l / 2, .1, .2, L.PLAIN, col, { rot }); return; }
  const staaf = (a, c, w) => { const u = [[0, 0], [1, 0], [1, 1], [0, 1]]; M.poly([[a[0], a[1], a[2] - w], [c[0], c[1], c[2] - w], [c[0], c[1], c[2] + w], [a[0], a[1], a[2] + w]], u, L.PLAIN, col, { two: true }); };
  for (const [o, z] of [[-b, .12], [b, .12], [0, h]]) { staaf(P(0, o, z), P(l, o, z), .07); const e = [P(0, o - .07, z + .07), P(l, o - .07, z + .07), P(l, o + .07, z + .07), P(0, o + .07, z + .07)]; M.poly(e, [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, {}); }
  const k = Math.max(4, Math.round(l / 2.6)); for (let i = 0; i < k; i++) { const a = l * i / k, c = l * (i + .5) / k, e = l * (i + 1) / k; for (const o of [-b, b]) { staaf(P(a, o, .12), P(c, 0, h), .045); staaf(P(c, 0, h), P(e, o, .12), .045); } }
  for (const s of [0, l]) for (const o of [-b, b]) M.box(...P(s, o, 0).slice(0, 2), P(s, o, 0)[2] - .1, .06, .06, .3, L.PLAIN, col, { rot });
}
function tweeling(M, api) {
  const a = HAL[0], b = HAL.at(-1), W = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], d = [(HAL[1][0] - a[0]), (HAL[1][1] - a[1])], D = hypot(...d), v = [d[0] / D, d[1] / D], g = 3;
  for (let s = 13.1; s < W - 1; s += 7.1) { const o = [a[0] + t[0] * s, a[1] + t[1] * s]; let e = 1; while (e < D && inside(HAL, o[0] + v[0] * (e + .5), o[1] + v[1] * (e + .5))) e += .5; if (e < 9) continue; const H = (r) => { const x = o[0] + v[0] * r, y = o[1] + v[1] * r, z = api.dsm(x, y); return z > g + 6.5 && z < g + 9.6 ? z : g + 8.6; }; ligger(M, [o[0] + v[0] * .4, o[1] + v[1] * .4, H(2)], [o[0] + v[0] * (e - .3), o[1] + v[1] * (e - .3), H(e - 2)], 1.3, [108, 140, 166], api.far); }
}
/** Tower: dark glass on five sides, the roof climbs from the north-west (19 m) to a sharp prow in the south-east (22.8 m). */
function toren(M, api, g) {
  const r = [[3611.5, -468.5, 19.8], [3626.4, -477, 22], [3629.1, -482.6, 22.9], [3630.5, -474, 21.9], [3632.9, -457, 20.5], [3613, -454.2, 19]], foot = [-.4, -.4, -.4, -.4, -.4, 11.9], GL = [86, 104, 116], n = r.length;
  r.forEach((p, i) => { const q = r[(i + 1) % n], W = hypot(q[0] - p[0], q[1] - p[1]), z0 = g + foot[i]; wall(M, p, q, z0, [[0, g + p[2]], [W, g + q[2]]], { layer: L.K_GLAS, col: GL, far: api.far }); if (!api.far) { const u = [[0, 0], [1, 0], [1, .1], [0, .1]], m = [q[1] - p[1], p[0] - q[0]], l = hypot(...m), e = .12, o = [m[0] / l * e, m[1] / l * e]; M.poly([[p[0] + o[0], p[1] + o[1], g + p[2] - .55], [q[0] + o[0], q[1] + o[1], g + q[2] - .55], [q[0] + o[0], q[1] + o[1], g + q[2] + .1], [p[0] + o[0], p[1] + o[1], g + p[2] + .1]], u, L.PLAIN, [150, 156, 158], {}); } });
  const R = (...k) => roof(M, k.map((i) => [r[i][0], r[i][1], g + r[i][2]]), L.PLAIN, [128, 134, 132]); R(0, 1, 3, 5); R(5, 3, 4); R(1, 2, 3);
}
/** Low part round the tower: salmon brick, 12.3 m high, bands of windows on the side of the entrance. */
function kantoor(M, api) {
  const g = api.b.ground, r = [[3565.6, -449.4], [3592.7, -489.6], [3616.3, -473.7], [3614, -466], [3614, -454.6], [3619.5, -452.3], [3629.8, -445.3], [3638.7, -458.5], [3668.6, -438.3], [3607.3, -421.2]], BR = [206, 176, 154], open = new Set([1, 5, 6, 7]), dicht = new Set([2, 3, 4]);
  r.forEach((p, i) => { if (dicht.has(i)) return; const q = r[(i + 1) % r.length], W = hypot(q[0] - p[0], q[1] - p[1]), o = [], n = Math.max(1, floor((W - 1) / 4)); for (const z of open.has(i) ? [1, 4.9, 8.7] : [8.9]) for (let k = 0; k < n; k++) o.push({ u: W * (k + .5) / n, z: g + z, w: W / n - .7, h: open.has(i) ? 1.9 : 1.1, d: .18, p: L.WIN_BAND, pc: [86, 94, 102], uv: 'one', rc: BR }); const pl = wall(M, p, q, g - .5, g + 12.5, { layer: L.BRICK_MODERN, col: BR, g, far: api.far, holes: o }); if (!api.far) slab(M, pl, 0, W, g + 12.35, g + 12.62, .06, [222, 216, 202], L.PLAIN); });
  roof(M, r.map((p) => [...p, g + 12.3]), L.FLATROOF, [96, 96, 96]); if (!api.far) for (const [x, y] of [[3590, -447], [3600, -440], [3611, -434], [3621, -429], [3586, -458], [3603, -452], [3634, -438], [3645, -436]]) M.box(x, y, g + 12.2, .9, .9, .55, L.PLAIN, [214, 218, 220], { rot: .6 }); toren(M, api, g);
}
export default [
  { id: 'd10-tweeling24', naam: 'Hal De Tweeling 24', soort: 'bedrijf', at: [4060, -716], build: tweeling },
  { id: 'd10-zuiderkruis1', naam: 'Kantoor Het Zuiderkruis 1-3', soort: 'kantoor', bag: '0796100000215562', build: kantoor },
];
