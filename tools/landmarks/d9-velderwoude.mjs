// De Haverleij, castle Velderwoude (Jo Crépain, 2001). Measured: outlines, heights, setbacks, passages (3D model). After photographs (urbanplan.nl, the developer's project page): dark brick, tall white windows in pairs, balconies on slanting
// struts on the outside, white setback storey on the court, the four drums with their glass top storey and light ring, the slab tower. Which house has a balcony: every second one, roughly.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, ids, rij, kolom, mantel, kasteel, wall, flat, slab, vlak, plane, los, balk, koker, ngon, balkon, hek, N0, run, strook } from './d9-kit.mjs';
const C = [-3956, 4097], STEEN = [92, 86, 86], WIT = [236, 238, 236], GRIJS = [150, 156, 158], STAAL = [186, 192, 194];
const HUIS = ids('204046 204047 204048 204049 204050 204051 204083 204355 204480 213750 213751 213752 214242 214243 221329 223563 223901 224092 231096 233371 233695 233804 233805 233806 233855 243247 243248 243758 243759 243804 250815 253322 253323 253665 253796 253797 260866 263190 263191 263543 263668 270640 270764 273088 273089 273439 273567 273568 273623 273624 278574 279719');
const DRUM = { 211338: 1, 243607: 1, 253663: 1, 253664: 1 };
const S = {
  id: 'velder', c: C, ids: [...HUIS, ...Object.keys(DRUM), '273438'], soffiet: [L.PLAIN, [170, 170, 168]], rand: { h: .16, d: .05, col: [128, 132, 134] },
  muur: (i) => !i.edge && i.kant === 'in' && i.low > i.vl + 5 ? [L.PLAIN, [226, 228, 226]] : [L.BRICK, STEEN],
  dak: (n, i) => i.low < i.vl + 7 ? [L.PLAIN, [150, 142, 130]] : [L.GRIND, [150, 150, 146]],
  gat: (i) => {
    if (i.kant === 'zij') return [];
    if (!i.edge) return i.low > i.vl + 5 && i.kant === 'in' ? rij(i, i.low + .16, { w: 1.5, h: 2.1, stap: 1.9, p: L.R_PUI, pc: WIT, d: .1 }) : [];
    const t = { w: .82, pc: WIT, d: .16, p: L.R_FRANS }, us = i.W > 4 ? [i.W * .3, i.W * .52] : i.W > 2 ? [i.W * .3, i.W * .7] : [i.W / 2], r = (u, z, h, o = {}) => i.vl + z > i.vrij + .05 && i.vl + z + h < i.top - .2 ? [{ u, z: i.vl + z, h, ...t, ...o }] : [];
    if (i.kant === 'in') return [...r(i.W * .2, .05, 2.25, { w: 1, p: L.D_GLAS }), ...(i.W > 4 ? r(i.W * .62, .5, 1.7, { w: 2.3, p: L.R_BREED }) : []), ...us.flatMap((u) => r(u + i.W * .08, 3.35, 2.1))];
    return [...(i.W > 4 ? r(i.W * .5, .9, 1.25, { w: 3.4, p: L.R_DRIE }) : r(i.W / 2, .9, 1.25, { p: L.R_ENKEL })), ...us.flatMap((u) => [...r(u, 3.3, 2.15), ...r(u, 6.25, 2.15), ...r(u, 9.2, 2, { h: 1.7 })]), ...(i.W > 4.6 ? r(i.W * .82, 3.2, 2.25, { w: 1.1 }) : [])];
  },
  na(M, pl, i, api) {
    if (i.kant === 'uit' && i.edge && i.W > 4.6 && parseInt(i.id, 10) % 5 > 1 && i.vrij < i.vl + 3) { const u0 = i.W * .5, u1 = i.W - .15, z = i.vl + 3.15, g = i.g; balkon(M, pl, u0, u1, z, 1.7, [176, 178, 176], STAAL, { p: .2, w: .02 }); for (const u of [u0 + .15, u1 - .15]) balk(M, pl.P(u, g + .2, .06), pl.P(u, z - .2, 1.55), .11, .11, GRIJS); }
    if (!i.edge && i.kant === 'in' && i.low > i.vl + 5) { slab(M, pl, -.05, i.W + .05, i.top - .12, i.top + .14, .75, [214, 216, 214]); }
    if (i.edge && i.kant === 'in' && i.top < i.vl + 7) hek(M, pl, .05, i.W - .05, i.top + .05, -.12, STAAL, { h: .75, p: .6, zij: 0 });
  },
};
function drum(M, api) {
  const { b, far } = api, g = b.ground, foot = b.foot[0][0], N = 26, uit = [b.x - C[0], b.y - C[1]], R = hypot(...uit), n = [uit[0] / R, uit[1] / R]; let r = 0; const dir = Math.atan2(n[1], n[0]);
  const F = foot.filter((p) => (p[0] - b.x) * n[0] + (p[1] - b.y) * n[1] > 0); let cx = b.x, cy = b.y; { // circle through the outer points (least squares on the outer half)
    let a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]; for (const [x, y] of F) { const X = x - b.x, Y = y - b.y, q = X * X + Y * Y, w = [X, Y, 1]; w.forEach((s, i) => { w.forEach((t, j) => { a[i][j] += s * t; }); v[i] += s * q; }); } const D = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), d = D(a), s = [0, 1, 2].map((c) => D(a.map((q, i) => q.map((t, j) => j === c ? v[i] : t))) / d); cx = b.x + s[0] / 2; cy = b.y + s[1] / 2; r = Math.sqrt(s[2] + s[0] * s[0] / 4 + s[1] * s[1] / 4); }
  if (!(r > 8 && r < 13)) { r = 10.4; cx = b.x; cy = b.y; } const zt = g + 11.8, gat = (k, W) => { const o = []; if (k % 3 === 2) return o; for (let v = 0; v < 4; v++) o.push({ u: W / 2, z: g + .35 + v * 2.95, w: 1, h: 2.1, p: L.R_FRANS, pc: WIT, d: .14 }); return o; };
  const q = koker(M, cx, cy, r, N, g - .5, zt, [L.BRICK, STEEN], { g, far, gat, rot: dir });
  // stacks of balconies between the windows, on the outer side
  if (!far) for (let k = 2; k < N; k += 3) { const a = q[k], c = q[(k + 1) % N], pl = plane(a, c), m = [(a[0] + c[0]) / 2 - cx, (a[1] + c[1]) / 2 - cy]; if ((m[0] * n[0] + m[1] * n[1]) / r < .15 || (k / 3 | 0) % 2) continue; for (let v = 0; v < 4; v++) { const z = g + .3 + v * 2.95; flat(M, pl, [[.25, z], [pl.W - .25, z], [pl.W - .25, z + 2.3], [.25, z + 2.3]], .02, L.R_PUI, WIT, { uv: 'one', shade: 1 }); if (v) balkon(M, pl, -.5, pl.W + .5, z, 1.5, [178, 180, 178], STAAL, { p: .3, w: .025 }); } }
  vlak(M, [q], zt, L.GRIND, [150, 150, 146]); if (!far) run(M, q, [[.05, zt - .12], [.06, zt + .16], [-.3, zt + .16]], L.PLAIN, [128, 132, 134], { closed: true });
  const t = ngon(cx, cy, r - 1.9, N, dir), z1 = zt + 2.75; t.forEach((a, k) => { const pl = wall(M, a, t[(k + 1) % N], zt, z1, { layer: L.PLAIN, col: [206, 212, 212], far }); if (!far) flat(M, pl, [[.06, zt + .15], [pl.W - .06, zt + .15], [pl.W - .06, z1 - .25], [.06, z1 - .25]], .02, L.R_PUI, WIT, { uv: 'one', shade: 1 }); });
  const e = ngon(cx, cy, r - .75, N, dir); vlak(M, [e], z1 + .28, L.PLAIN, [212, 214, 212]); vlak(M, [e], z1, L.PLAIN, [212, 214, 212], { down: true, shade: .75 }); e.forEach((a, k) => { const pl = plane(a, e[(k + 1) % N]); slab(M, pl, 0, pl.W, z1, z1 + .28, .01, [224, 226, 224]); });
  if (!far) { const o = ngon(cx, cy, r + .45, N, dir); o.forEach((a, k) => { const c = o[(k + 1) % N]; balk(M, [...a, z1 + .2], [...c, z1 + .2], .1, .1, STAAL); if (k % 2 === 0) { balk(M, [e[k][0], e[k][1], z1 + .15], [...a, z1 + .2], .07, .07, STAAL); balk(M, [q[k][0], q[k][1], zt + .1], [...a, z1 + .2], .06, .06, STAAL); } }); koker(M, cx, cy, 2.6, 12, z1 + .28, z1 + 1, [L.PLAIN, [150, 160, 166]], { cap: L.PLAIN, cc: [176, 184, 188] }); }
}
/** Slab tower: closed long side with small windows near the edges, glass strip and open balconies on the short side. */
function schijf(M, api) {
  mantel(M, api, { ...S, na(M, pl, i) { if (i.edge && i.kantW && i.W > 4) for (let v = 1; v < 6; v++) balkon(M, pl, .3, i.W - .3, i.vl + .2 + v * 2.95, 1.5, [178, 180, 178], STAAL, { p: .25, w: .025 }); }, gat: (i) => {
    if (!i.edge || i.top < i.vl + 6) return []; if (i.W > 12) return [.08, .9].flatMap((t) => Array.from({ length: 7 }, (_, v) => ({ u: t * i.W + .3, z: i.vl + 1.2 + v * 2.95, w: .75, h: .75, p: L.R_KLEIN, pc: WIT, d: .12 })));
    if (i.n[0] < -.8 && i.W > 4) { i.kantW = 1; return Array.from({ length: 6 }, (_, v) => i.vl + .25 + v * 2.95).filter((z) => z + 2.4 < i.top - .2).map((z) => ({ u: i.W / 2, z, w: i.W - .9, h: 2.25, p: L.R_DRIE, pc: WIT, d: .14 })); }
    if (abs(i.n[1]) > .8 && i.W > 4) return Array.from({ length: 7 }, (_, v) => i.vl + 3.2 + v * 2.95).filter((z) => z > i.vrij && z + 2 < i.top - .2).flatMap((z) => i.n[1] > 0 ? [{ u: i.W * .3, z, w: .85, h: 1.9, p: L.R_FRANS, pc: WIT }, { u: i.W * .7, z, w: .85, h: 1.9, p: L.R_FRANS, pc: WIT }] : [{ u: i.W * .22, z, w: .8, h: 1.9, p: L.R_FRANS, pc: WIT }]);
    return []; } });
}
S.eigen = { ...Object.fromEntries(Object.keys(DRUM).map((k) => [k, drum])), 273438: schijf }; S.extra = { 273438: { naam: 'Kasteel Velderwoude', soort: 'gebouw' } };
export default kasteel(S);
