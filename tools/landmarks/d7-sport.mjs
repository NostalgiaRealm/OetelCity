// Maaspoort Sports & Events (1982) and the gymnastics hall Flik-Flak (2007) around the square on the Marathonloop.
// Measured: outlines and heights (BAG, 3DBAG), roofs, canopies, flag line and the blue court (aerial photos). Fronts from an open aerial view of 2025 (Wikipedia, "Maaspoort Den Bosch entree").
// Invented: the south and west sides, which no picture shows.
import { L, plane, wall, shell, vlak, blok, strook, glaswand, paal, plaat, vlag, tekst, los, bar, slab, hypot, min, max, round } from './d7-kit.mjs';
const B = (s) => `0796100000${s}`, GRIJS = [186, 191, 196], ZWART = [46, 48, 52], WIT = [236, 236, 232], N0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
/** Row of solar panels on a flat roof: from p along direction t. */
const zon = (M, pl, z, L0) => { for (const [u0, u1, v0, v1] of L0) vlak(M, [[pl.P(u0, 0, -v0), pl.P(u1, 0, -v0), pl.P(u1, 0, -v1), pl.P(u0, 0, -v1)].map((p) => p.slice(0, 2))], z, L.WIN_ONE, [70, 84, 110], { uv: (p) => [.3 + (p[0] % 1) * .2, .3 + (p[1] % 1) * .2] }); };
/** Canopy along a line: slab with thin posts at the outer edge. */
function langs(M, api, pts, d, z, { p = 5, col = WIT, t = .22, r = .06 } = {}) { for (let i = 0; i + 1 < pts.length; i++) { const pl = plane(pts[i], pts[i + 1]), q = [pl.P(0, 0, 0), pl.P(0, 0, d), pl.P(pl.W, 0, d), pl.P(pl.W, 0, 0)].map((e) => e.slice(0, 2)); plaat(M, q, z, z + t, col); const n = max(1, round(pl.W / p)); for (let k = i ? 1 : 0; k <= n; k++) paal(M, api, ...pl.P(pl.W * k / n, 0, d - .25).slice(0, 2), r, z, col, 6); } }

function arena(M, api) {
  const { b, far } = api, g = b.ground, hoog = (t) => t > g + 11;
  shell(M, api, { walls: (n, f, top) => hoog(top) ? [L.BOARDS, GRIJS] : n[0] - n[1] > .3 || Math.max(...f.rings[0].map((p) => p[1])) > 3686 ? [L.PLAIN, ZWART] : [L.BRICK, [138, 112, 98], true], roofs: (n, f, top) => [L.FLATROOF, hoog(top) ? [206, 206, 200] : [98, 97, 94]], holes: ({ W, top, y, n, cut }) => hoog(top) || y > 3686 || n[0] - n[1] > .3 || W < 4.5 ? [] : [1.5, 4.9].filter((z) => g + z > cut && g + z + 1.5 < top).flatMap((z, r) => Array.from({ length: Math.floor(W / 4.4) }, (_, i, k = Math.floor(W / 4.4)) => !r && i % 4 === 2 ? { u: W * (i + .5) / k, z: g + .1, w: 1.8, h: 2.4, p: L.R_PUI, d: .1, pc: [70, 74, 78] } : { u: W * (i + .5) / k, z: g + z, w: 2.4, h: 1.25, p: L.R_TWEE, d: .1, pc: [70, 74, 78] })) }); if (far) return;
  // the hall is a square of 55 m, hipped; solar panels parallel to its sides
  const pl = plane([818.4, 3677.3], [856.4, 3714.9]), z = g + 15.62; zon(M, pl, z, [[7, 44, 4.5, 6.6], [9, 26, 8, 10], [29, 47, 8, 10], [12, 40, 12, 14], [6, 9, 12, 44], [11.5, 14, 17, 41], [16, 19, 20, 38], [42, 45, 12, 42], [22, 25, 20, 30], [28, 38, 20, 22.4], [28, 38, 26, 28.4], [22, 38, 33, 35.4], [16, 40, 42, 44.2]]);
  // glazed front on the square under a long canopy, main entrance in the corner
  const front = [[864.4, 3709.9], [843.3, 3688.1], [828.6, 3673.2], [835.6, 3648.4]], zs = [g + .1, g + 2.6, g + 5.2]; { const a = plane(front[1], front[0]); glaswand(M, a, 1, a.W - 1, zs, { p: 2.4 }); strook(M, a, 1, a.W - 1, g + 6.6, g + 7.8, { p: 2.4 }); }
  { const a = plane(front[2], front[1]); wall(M, front[2], front[1], g - .4, g + 6.2, { layer: L.PLAIN, col: ZWART }); glaswand(M, a, .4, a.W - .4, zs, { p: 2 }); const e = plane(front[3], front[2]); glaswand(M, e, .5, e.W - .5, [g + .1, g + 2.5, g + 3.8], { p: 2 }); tekst(M, a, 'Maaspoort', a.W / 2, g + 5.3, .7, WIT, { d: .12 }); }
  langs(M, api, [...front].reverse(), 2.6, g + 6.3, { p: 4.6 });
  // air ducts on the low roof
  bar(M, [861, 3711.4, g + 9.2], [841, 3690.4, g + 9.2], 1, [196, 200, 202]); for (const [x, y] of [[846, 3696], [850, 3700], [855, 3705]]) M.box(x, y, g + 8.5, .9, .5, 1.1, L.PLAIN, [190, 194, 197], { rot: .78 });
}
function flikflak(M, api) {
  const { b, far, H } = api, g = b.ground, h = 17, a = [854, 3603.7], T = [.9602, .2793], S = [-.2793, .9602], P = (u, v) => [a[0] + T[0] * u + S[0] * v, a[1] + T[1] * u + S[1] * v], paneel = [L.SHUTTER, GRIJS];
  const lagen = [4.6, 8.4, 12.2], band = (pl, z, u0, u1, hh = 1.5) => strook(M, pl, u0, u1, g + z, g + z + hh, { p: 2.2 });
  const o = blok(M, api, P(0, 0), P(75.2, 0), 41.9, h, { z: g, muur: paneel, rand: { h: .5, d: .08, col: WIT }, dak: [L.FLATROOF, [92, 91, 88]], doe: {
    rechts: (pl, z) => { for (const [y, u0, u1] of [[12.2, 12, 31], [8.4, 12, 40.5], [4.6, 12, 40.5]]) band(pl, y, u0, u1); los(M, [pl.P(0, z - .3, .04), pl.P(11, z - .3, .04), pl.P(11, z + 10.6, .04), pl.P(0, z + 10.6, .04)], N0, L.PLAIN, [66, 69, 76]); glaswand(M, pl, 12, 28, [z + .1, z + 3.2], { p: 2, col: [40, 110, 170] }); tekst(M, pl, 'Flik-Flak', 34.6, z + 13, 1.5, [214, 36, 44], { d: .1 }); },
    voor: (pl) => { for (const y of lagen) band(pl, y, 8, 66, 1.3); for (let k = 0; k < 6; k++) los(M, [pl.P(9 + k * 10, g, .03), pl.P(12.4 + k * 10, g, .03), pl.P(12.4 + k * 10, g + 3.2, .03), pl.P(9 + k * 10, g + 3.2, .03)], [[0, 0], [1.5, 0], [1.5, 1.5], [0, 1.5]], L.SHUTTER, [120, 124, 128]); }, links: (pl) => { for (const y of lagen) band(pl, y, 6, 34, 1.3); } } });
  zon(M, o.voor, g + h + .2, [[4, 24, 4, 14], [4, 24, 17, 30], [27, 44, 5, 16], [27, 44, 19, 28], [47, 71, 5, 19], [47, 71, 22, 36]]); for (const [u, v] of [[8, 38], [30, 36], [36, 37], [68, 40], [73, 38], [73, 25]]) M.box(...P(u, v), g + h, .9, .7, 1.3, L.PLAIN, [206, 206, 200], { rot: .283 });
  // wing on the square: roof curved, front all glass between black frames, louvred canopy on thin posts
  const p = [[0, 13.3], [2.2, 13.6], [6, 13.3], [10, 12.3], [14.2, 10.8]], V0 = 56.2, W0 = 0, W1 = 65.6, A = P(W1, V0), C = P(W0, V0); for (let i = 0; i + 1 < p.length; i++) { const [v0, z0] = p[i], [v1, z1] = p[i + 1], q = [[...P(W0, V0 - v0), g + z0], [...P(W0, V0 - v1), g + z1], [...P(W1, V0 - v1), g + z1], [...P(W1, V0 - v0), g + z0]]; M.poly(q, N0, L.PLAIN, i < 2 ? [232, 231, 224] : [186, 198, 202], {}); }
  const pl = plane(A, C), rand = plane(P(W1, V0 - 14.2), A), west = plane(C, P(W0, V0 - 14.2)); wall(M, A, C, g - .5, g + 13.3, { layer: L.PLAIN, col: ZWART, g }); for (const q of [rand, west]) M.poly([q.P(0, g - .5), q.P(q.W, g - .5), ...(q === rand ? [...p].reverse().map(([v, z]) => q.P(q.W - v, g + z)).reverse() : p.map(([v, z]) => q.P(v, g + z)).reverse().reverse())].filter(Boolean).slice(0, 2).concat(q === rand ? p.map(([v, z]) => q.P(q.W - v, g + z)) : [...p].reverse().map(([v, z]) => q.P(v, g + z))), Array(7).fill([0, 0]), L.PLAIN, ZWART, { n: [q.n[0], q.n[1], 0, 1] });
  zon(M, plane(C, A), g + 13.75, []); if (far) return;
  glaswand(M, pl, .5, pl.W - .5, [g + .1, g + 3.4, g + 6.6, g + 9.4, g + 12.7], { p: 2.05, w: .1 }); glaswand(M, rand, .6, rand.W - .6, [g + 3.4, g + 6.6, g + 9.4], { p: 2 }); for (let k = 0; k < 7; k++) bar(M, rand.P(1 + k * 2, g + .2, .5), rand.P(1 + k * 2, g + 11, .5), .1, WIT, { up: [rand.n[0], rand.n[1], 0] });
  { const n = 14, z = g + 9.6; for (let k = 0; k <= n; k++) { const u = pl.W * k / n; paal(M, api, ...pl.P(u, 0, 3).slice(0, 2), .07, z, WIT, 5); slab(M, pl, u - .05, u + .05, z - .16, z, 3.2, WIT); } for (let k = 0; k < 7; k++) slab(M, pl, -.3, pl.W + .3, z, z + .1, .7 + k * .42, [176, 180, 184], L.PLAIN, { back: .45 + k * .42 }); slab(M, pl, -.3, pl.W + .3, g + 13.1, g + 13.45, 1.1, WIT); }
  // glazed entrance pavilion with a terrace at the east end
  const q = blok(M, api, P(66.4, V0 - 13), P(74.6, V0 - 13), -9, 3.5, { z: g, muur: [L.PLAIN, ZWART], sla: ['voor', 'rechts', 'achter', 'links'] }), r = [P(66, V0 - 14), P(75, V0 - 14), P(75, V0 - 3.5), P(66, V0 - 3.5)]; plaat(M, r, g + 3.3, g + 3.75, [92, 104, 96]); for (let i = 0; i < 4; i++) { const w = plane(r[i], r[(i + 1) % 4]); if (i) glaswand(M, w, .3, w.W - .3, [g + .1, g + 2.5, g + 3.3], { p: 1.7, d: -.3 }); }
}
/** Square with banners and the blue court with its fence. */
function plein(M, api) {
  if (api.far) return; const { H } = api, K = [[240, 240, 238], [40, 176, 220], [232, 214, 40], [216, 44, 130], [40, 176, 220], [240, 240, 238], [128, 60, 150], [170, 208, 180], [232, 214, 40], [216, 44, 130], [240, 240, 238], [40, 176, 220], [128, 60, 150], [232, 214, 40]];
  K.forEach((c, i) => vlag(M, api, 875.5 + i * 2.05, 3708.4 - i * 1.88, 7, c, -.8 + (i % 3) * .5));
  const R = [[951.3, 3700.7], [929.3, 3677.3], [961.6, 3647.2], [983.3, 3669.6]], pl = plane(R[1], R[2]), D = hypot(R[0][0] - R[1][0], R[0][1] - R[1][1]), z = max(...R.map((p) => H(...p))) + .05, vak = (u0, u1, v0, v1, c, dz = .02) => vlak(M, [[pl.P(u0, 0, -v0), pl.P(u1, 0, -v0), pl.P(u1, 0, -v1), pl.P(u0, 0, -v1)].map((p) => p.slice(0, 2))], z + dz, L.PLAIN, c), W = pl.W, lijn = (u0, v0, u1, v1) => u0 === u1 ? vak(u0 - .05, u0 + .05, v0, v1, [230, 234, 238], .045) : vak(u0, u1, v0 - .05, v0 + .05, [230, 234, 238], .045);
  vak(0, W, 0, D, [70, 112, 172], 0); R.forEach((a, i) => { const q = plane(a, R[(i + 1) % 4]); los(M, [q.P(0, z - .5), q.P(q.W, z - .5), q.P(q.W, z), q.P(0, z)], N0, L.PLAIN, [150, 148, 142]); });
  const w2 = W / 2; for (const s of [0, 1]) { const u = s * w2; lijn(u + 1.6, 1.5, u + w2 - 1.6, 1.5); lijn(u + 1.6, D - 1.5, u + w2 - 1.6, D - 1.5); lijn(u + 1.6, 1.5, u + 1.6, D - 1.5); lijn(u + w2 - 1.6, 1.5, u + w2 - 1.6, D - 1.5); lijn(u + 1.6, D / 2, u + w2 - 1.6, D / 2); for (const e of [0, 1]) { const v0 = e ? D - 7.3 : 1.5; vak(u + w2 / 2 - 2.45, u + w2 / 2 + 2.45, v0, v0 + 5.8, [196, 72, 62]); const p = pl.P(u + w2 / 2, 0, -(e ? D - .7 : .7)), f = e ? 1 : -1; paal(M, api, p[0], p[1], .08, z + 3.6, [60, 62, 66], 6); const q = [p[0] + pl.n[0] * f * 1.1, p[1] + pl.n[1] * f * 1.1]; bar(M, [p[0], p[1], z + 3.4], [...q, z + 3.4], .1, [60, 62, 66]); M.box(q[0], q[1], z + 2.9, .9, .03, 1.05, L.PLAIN, [236, 238, 240], { rot: Math.atan2(pl.t[1], pl.t[0]) }); } }
  R.forEach((a, i) => { const q = plane(R[(i + 1) % 4], a), n = round(q.W / 3), hh = i & 1 ? 1.1 : 3; for (let k = 0; k <= n; k++) paal(M, api, ...q.P(q.W * k / n, 0, -.6).slice(0, 2), .03, z + hh, [58, 62, 64], 4); for (const y of [.6, hh]) bar(M, q.P(0, z + y, -.6), q.P(q.W, z + y, -.6), .05, [58, 62, 64], { up: [q.n[0], q.n[1], 0] }); });
}
export default [
  { id: 'd7-sporthal', naam: 'Maaspoort Sports & Events', soort: 'gebouw', bag: B('277024'), build: arena },
  { id: 'd7-flikflak', naam: 'Turnhal Flik-Flak', soort: 'gebouw', bag: B('258450'), build: flikflak },
  { id: 'd7-sportplein', at: [915, 3685], build: plein },
];
