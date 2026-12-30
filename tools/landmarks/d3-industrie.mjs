// Harbour area De Rietvelden: twelve silos beside the Rietveldenweg, tanks, silo, conveyor and pipe bridge of the big brewery (no name on it), drawbridge over the Dieze.
// MEASURED (laser, aerial photo 2026): places and heights of silos and tanks, both balance arms of the bridge (13 m above the road, 28 m long), their distance from the road. FROM DASHCAM PICTURES 2024: cream silos on a yellow frame,
// grey plates that carry the balance arms, red and white barriers, railing of flat bars. INVENTED: ladders and platforms, thickness of the pipes, exact form of the counterweight.
import { L, plane, prism, kolom, hek, staaf, flat } from './d4-kit.mjs';
import { balk, bar, los, vlak, cos, sin, PI } from './d7-kit.mjs';
import { kader } from './d4-kit.mjs';
const V0 = [[0, 0], [1, 0], [1, 1], [0, 1]], CREME = [228, 225, 210], GEEL = [218, 172, 56], STAAL = [168, 174, 178], RVS = [206, 210, 210];
/** Upright tank or silo with a low cone or dome on top and joints. */
function tank(M, x, y, z0, z1, r, col, { n = 12, dom = .5, naad = 0, far } = {}) { const k = far ? 6 : n; M.frustum(x, y, z0, r, z1 - r * dom * .6, r, k, L.PLAIN, col, { shade: .97 }); M.frustum(x, y, z1 - r * dom * .6, r, z1, r * .35, k, L.PLAIN, col.map((v) => Math.min(255, v + 8)), { cap: true }); if (!far && naad) for (let z = z0 + naad; z < z1 - r * dom; z += naad) M.frustum(x, y, z - .05, r + .03, z + .05, r + .03, k, L.PLAIN, col.map((v) => v * .86), {}); }
// ---- silos: two rows of six along the east side of the hall
function silos(M, api) {
  const p = [-1979.5, 1611], q = [-1970.4, 1580], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-t[1], t[0]], P = (u, v) => [p[0] + t[0] * u + n[0] * v, p[1] + t[1] * u + n[1] * v], g = 5.8, zb = g + 4.6;
  for (let i = 0; i < 6; i++) for (const v of [-1.85, 1.85]) { const u = 2.2 + i * 5.4, top = [26.6, 25.4, 25.8, 24.6, 24.2, 23.6][i] + (v > 0 ? .3 : 0), c = P(u, v); tank(M, ...c, zb, top, 1.72, CREME, { n: 12, dom: .5, naad: 3.2, far: api.far }); if (!api.far) M.frustum(...c, g + 2, .35, zb, 1.7, 10, L.PLAIN, [206, 204, 192], {}); }
  const c = [P(-.2, -3.9), P(31.4, -3.9), P(31.4, 3.9), P(-.2, 3.9)]; if (api.far) { prism(M, c, g, zb, L.PLAIN, GEEL); return; }
  for (let i = 0; i <= 6; i++) for (const v of [-3.7, 3.7]) M.box(...P(-.1 + i * 5.25, v), g - .2, .14, .14, zb - g + .2, L.PLAIN, GEEL, { rot: Math.atan2(t[1], t[0]), top: false });
  for (const v of [-3.7, 3.7]) for (const z of [g + 2.4, zb]) balk(M, [...P(-.2, v), z], [...P(31.5, v), z], .22, .3, GEEL, { ends: true }); for (let i = 0; i <= 6; i++) balk(M, [...P(-.1 + i * 5.25, -3.7), zb], [...P(-.1 + i * 5.25, 3.7), zb], .2, .3, GEEL);
  for (let i = 0; i < 6; i += 2) for (const v of [-3.7, 3.7]) { const a = P(-.1 + i * 5.25, v), b = P(-.1 + (i + 1) * 5.25, v); bar(M, [...a, g + .1], [...b, g + 2.3], .12, GEEL, { up: [n[0], n[1], 0] }); bar(M, [...b, g + .1], [...a, g + 2.3], .12, GEEL, { up: [n[0], n[1], 0] }); }
  hek(M, [P(1, 0), P(30, 0)].map((x) => x), 26, 1, 'buis', [196, 196, 188], { palen: 3 }); balk(M, [...P(.6, 0), 25.9], [...P(30.6, 0), 25.1], 1, .12, [150, 152, 150], { ends: true }); const s = P(-1.6, 0); for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) M.box(s[0] + a, s[1] + b, g - .2, .05, .05, 27 - g, L.PLAIN, STAAL, { top: false }); for (let z = g + .4; z < 26.8; z += .75) M.box(s[0], s[1], z, .5, .5, .05, L.PLAIN, [140, 146, 150], {});
}
// ---- brewery: tanks that stand outside the buildings of the register, silo, pipe bridge, conveyor from the jetty
function brouwerij(M, api) {
  const g = 5.8; for (const [x, y] of [[-1639.4, 1386.4], [-1637.6, 1377.6]]) tank(M, x, y, g - .3, 29.6, 2.55, [236, 237, 234], { n: 14, dom: .7, naad: 4.4, far: api.far });
  for (const [x, y] of [[-1626.6, 1405.6], [-1620.8, 1406.9], [-1615, 1408.2]]) tank(M, x, y, g - .3, 30.4, 2.8, [214, 219, 220], { n: 14, dom: 1, naad: 5, far: api.far });
  tank(M, -1575.4, 1349.4, g - .3, 18.3, 2.75, [238, 239, 236], { n: 14, dom: .9, naad: 3.2, far: api.far });
  const A = [-1634.6, 1372], B = [-1627.4, 1340], K = [128, 74, 60]; balk(M, [...A, 12.7], [...B, 12.7], 2.2, .3, K, { ends: true }); if (api.far) return; balk(M, [...A, 10.6], [...B, 10.6], 2.2, .25, K, { ends: true });
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-t[1], t[0]], P = (u, v, z) => [A[0] + t[0] * u + n[0] * v, A[1] + t[1] * u + n[1] * v, z]; for (let k = 0; k <= 4; k++) { const u = .4 + k * (l - .8) / 4; for (const v of [-1, 1]) M.box(...P(u, v).slice(0, 2), g - .3, .13, .13, 12.6 - g + .3, L.PLAIN, K, { rot: Math.atan2(t[1], t[0]), top: false }); if (k < 4) for (const v of [-1, 1]) bar(M, P(u, v, 10.7), P(u + (l - .8) / 4, v, 12.6), .12, K, { up: [n[0], n[1], 0] }); }
  [[-.7, .16, [212, 214, 212]], [-.25, .2, [190, 194, 196]], [.3, .14, [204, 176, 70]], [.7, .18, [212, 214, 212]]].forEach(([v, r, c]) => { staaf(M, P(0, v, 10.75 + r), P(l, v, 10.75 + r), r, c, { n: 6 }); staaf(M, P(0, -v, 12.9 + r), P(l, -v, 12.9 + r), r, RVS, { n: 6 }); });
}
function band(M, api) { const a = [-1577.5, 1354.4, 17.6], b = [-1548, 1382.5, 11.4]; balk(M, a, b, 1.5, 1.7, [196, 200, 198], { ends: true }); const m = (f) => a.map((v, i) => v + (b[i] - v) * f); if (!api.far) for (const f of [.35, .7, .97]) { const p = m(f), z = Math.max(2.4, Math.min(5.8, api.H(p[0], p[1]))); for (const s of [-.8, .8]) balk(M, [p[0] + s * .7, p[1] + s, z - .4], [p[0] + s * .3, p[1] + s * .4, p[2] - .8], .18, .18, STAAL); }
  M.box(b[0] + .6, b[1] + .6, 8.4, 2, 2, 3.6, L.DAMWAND, [150, 158, 160], { rot: .76 }); if (!api.far) for (const [i, j] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) M.box(b[0] + .6 + i, b[1] + .6 + j, 1.6, .14, .14, 6.8, L.PLAIN, STAAL, { top: false }); }
// ---- drawbridge: two separate balance arms on plates that narrow downwards
function ophaalbrug(M, api) {
  const T = kader(-1575, 1646, 13), P = (u, v, z) => [...T(u, v), z], G = 5.9, C = [196, 200, 200], D = [158, 164, 166], up = [cos(T.rot), sin(T.rot), 0];
  for (const v of [6, -13.7]) {
    const w = [[9.6, G - 3.4], [10.6, G - 3.4], [10.7, G + 2.2], [11.3, G + 5], [12.4, 18.3], [9.4, 18.3]]; for (const s of [-.32, .32]) { const r = w.map(([u, z]) => P(u, v + s, z)); los(M, s > 0 ? [...r].reverse() : r, w.map(() => [0, 0]), L.PLAIN, C, {}); } w.forEach(([u, z], i) => { const [p, q] = w[(i + 1) % w.length]; los(M, [P(u, v - .32, z), P(u, v + .32, z), P(p, v + .32, q), P(p, v - .32, q)], V0, L.PLAIN, D, {}); });
    balk(M, P(-4.9, v, 18.7), P(8, v, 18.75), .55, .8, C, { ends: true }); balk(M, P(8, v, 18.75), P(23, v, 18.5), .8, 1.1, C, { ends: true }); M.box(...T(21, v), 16.6, 1.9, 1.05, 2.5, L.PLAIN, D, { rot: T.rot }); if (api.far) continue;
    const e = v > 0 ? v - .7 : v + .7; for (const s of [-.18, .18]) staaf(M, P(-4.4 + s, v, 18.4), P(-4.4 + s, e, G + .2), .05, D, { n: 5 }); M.frustum(...T(10.9, v), 18.35, .42, 19.4, .42, 8, L.PLAIN, D, { cap: true });
  }
  if (api.far) return; for (const [u, v, d] of [[-15.5, -12.6, 1], [-15.5, 5, -1], [18.5, -12.6, 1], [18.5, 4.8, -1]]) { const [x, y] = T(u, v), g = api.H(x, y); M.box(x, y, g - .1, .35, .3, 1.35, L.PLAIN, [150, 154, 156], { rot: T.rot }); for (let k = 0; k < 9; k++) M.box(x, y, g + 1.2 + k * .72, .07, .05, .72, L.PLAIN, k & 1 ? [238, 238, 234] : [196, 36, 34], { rot: T.rot, top: k === 8 }); const [a, b] = T(u - Math.sign(u) * -1.6, v); M.box(a, b, g - .1, .06, .06, 3.1, L.PLAIN, [70, 74, 78], {}); M.box(a, b, g + 2.3, .17, .17, .8, L.PLAIN, [34, 36, 38], { rot: T.rot }); M.box(a, b, g + 2.86, .1, .18, .16, L.PLAIN, [150, 34, 30], { rot: T.rot }); }
}
export default [
  { id: 'd3-silos', naam: 'Silo\'s Rietveldenweg', soort: 'gebouw', at: [-1974, 1596], build: silos }, { id: 'd3-brouwerij-tanks', naam: 'Brouwerij', soort: 'gebouw', at: [-1633, 1385], build: brouwerij }, { id: 'd3-brouwerij-band', at: [-1562, 1369], build: band },
  { id: 'd3-ophaalbrug', naam: 'Ophaalbrug Rietveldenweg', soort: 'gebouw', at: [-1575, 1646], build: ophaalbrug },
];
