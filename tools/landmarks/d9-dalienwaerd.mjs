// De Haverleij, castle Daliënwaerd (Franz Demblin, 2006). Measured: outlines, stepped heights, passages, middle of the four round towers (3D model, aerial photo). After photographs (urbanplan.nl, the developer's project page): orange-red brick, white
// frames, french balconies, rows of small windows under the roof edge, garden walls with piers, light bands and glass lantern of the towers.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, ids, mantel, kasteel, flat, slab, vlak, plane, koker, ngon, hek, run, balk, wall } from './d9-kit.mjs';
const C = [-3766.5, 3682.4], STEEN = [168, 114, 96], WIT = [242, 240, 234], BAND = [226, 212, 190], ALLE = ids('208643 209197 210536 210537 220424 228230 230199 238101 249978 249979 259956 268004 279900 207888 211525 218384 219066 220421 220422 220423 220470 221428 221429 228119 228590 228758 230198 230982 231165 238098 238648 239582 239583 240138 240966 247907 247908 248023 248526 248527 248708 249977 250032 250033 257150 258038 259955 267147 267900 267901 268524 268525 268526 268527 268528 269849 269850 269851 269887 269888 277062 277866 278494 278675 279898 279899 279937 280882 ');
const TOREN = [[-3838, 3682.1], [-3695.2, 3683.4], [-3766.6, 3611.4], [-3767.3, 3753.4]], bij = (x, y, r = 5.4) => TOREN.some((t) => hypot(t[0] - x, t[1] - y) < r);
const S = {
  id: 'dalien', c: C, ids: ALLE, vloer: () => 3.75, soffiet: [L.PLAIN, [206, 196, 184]], poort: () => 3.1, rand: { h: .16, d: .05, col: [206, 204, 198] },
  as: (b) => { const x = b.x - C[0], y = b.y - C[1], w = Math.SQRT1_2; return [[w, w], [w, -w], [-w, w], [-w, -w]].sort((p, q) => q[0] * x + q[1] * y - p[0] * x - p[1] * y)[0]; },
  muur: (i) => bij(i.x, i.y) && (i.edge ? abs(i.n[0]) < .99 && abs(i.n[1]) < .99 && i.W < 2.2 : i.low > 15) ? null : [L.BRICK, STEEN],
  dak: (n, i) => i.low < i.vl + 7 && n[2] > .9 ? [L.PLAIN, [172, 160, 146]] : [L.GRIND, [150, 148, 144]],
  gat: (i) => {
    if (i.W < 1.7 || i.kant === 'zij') return i.W > 5 && i.kant === 'zij' ? [3.6, 6.7, 9.7].flatMap((z) => i.vl + z > i.vrij + .1 && i.vl + z + 1.4 < i.top - .3 ? [{ u: i.W * .5, z: i.vl + z, w: .8, h: 1.4, p: L.R_SMAL, pc: WIT, d: .12 }] : []) : [];
    const t = { pc: WIT, d: .13 }, r = (u, z, w, h, o) => i.vl + z > i.vrij - .02 && i.vl + z + h < i.top - .2 && u - w / 2 > .1 && u + w / 2 < i.W - .1 ? [{ u, z: i.vl + z, w, h, ...t, ...o }] : [], B = i.W, n4 = max(1, round(B / 1.35)), vier = (z) => Array.from({ length: n4 }, (_, j) => (j + .5) * B / n4).flatMap((u) => r(u, z, .72, 1.15, { p: L.R_SMAL }));
    const top = i.top - i.vl, laatste = top > 11.5 ? 9.95 : top > 8.5 ? 6.95 : top > 6.6 ? 3.95 : 99;
    const o = i.kant === 'uit' ? [...r(B * .32, .08, min(2.5, B * .45), 2.3, { p: L.R_PUI }), ...r(B * .78, .08, 1.1, 2.3, { p: L.R_FRANS }), ...(i.low > i.vl + 2 ? r(B / 2, i.low - i.vl + .12, min(3, B - 1), 2.25, { p: L.R_DRIE }) : [])] : [...r(B * .2, .06, 1.02, 2.3, { p: L.D_RAAM, pc: [70, 78, 84] }), ...r(B * .64, .55, min(2.2, B * .4), 1.75, { p: L.R_TWEE })];
    for (const z of [3.35, 6.35, 9.35]) { if (z + i.vl < i.vrij - .02 || (i.low > i.vl + 2 && abs(z + i.vl - i.low) < .6 && i.kant === 'uit')) continue; if (abs(z + .6 - laatste) < .1) o.push(...vier(z + .75)); else for (const k of B > 4.5 ? [.27, .73] : [.5]) o.push(...r(k * B, z + .08, 1.55, 2.2, { p: L.R_FRANS2, frans: 1 })); }
    return o;
  },
  na(M, pl, i, api) {
    if (i.kant === 'uit' && i.top - i.vrij > 4) for (const z of [3.35, 6.35]) { if (i.vl + z < i.vrij - .02 || i.vl + z + 3.3 > i.top - 1.5) continue; for (const k of i.W > 4.5 ? [.27, .73] : i.W > 1.7 ? [.5] : []) hek(M, pl, k * i.W - .8, k * i.W + .8, i.vl + z + .08, .09, [74, 78, 80], { p: .17, w: .022, zij: 0, h: .92 }); }
    if (i.edge && i.kant === 'uit' && i.low < i.vl + 1 && i.top < i.vl + 4 && i.W > 3) slab(M, pl, -.1, i.W + .1, i.top - .05, i.top + .55, .02, STEEN, L.BRICK, { back: -.25 }); // solid parapet of the roof terrace
    void api;
  },
  los(M, api, b) { // the round tower belongs to the house with the higher number
    const k = TOREN.findIndex((t) => hypot(t[0] - b.x, t[1] - b.y) < 11); if (k < 0 || !['221429', '238648', '209197', '248527'].includes(b.id.slice(-6))) return; toren(M, api, TOREN[k]);
  },
};
function toren(M, api, [x, y]) {
  const g = 3.6, r = 4.5, n = 22, zt = 16.6, u = Math.atan2(y - C[1], x - C[0]), far = api.far, vrij = (k) => { const a = u + (k + .5) * 2 * PI / n; return cos(a - u) > -.35; };
  const q = koker(M, x, y, r, n, g - .6, zt, [L.BRICK, STEEN], { rot: u, g, far, gat: (k, W) => vrij(k) && k % 2 === 0 ? [3.85, 6.95, 10.05, 13.15].map((z, v) => ({ u: W / 2, z: z + (v === 3 ? .7 : .15), w: .92, h: v === 3 ? 1.3 : 2.15, p: v === 3 ? L.R_SMAL : L.R_FRANS, pc: WIT, d: .12 })) : [] });
  vlak(M, [q], zt - .55, L.PLAIN, [160, 156, 150]); if (!far) { for (const z of [6.75, 9.85, 12.95, zt]) run(M, q, [[0, z - .16], [.07, z - .16], [.07, z + .1], [z === zt ? -.3 : 0, z + .1]], L.PLAIN, BAND, { closed: true }); }
  const m = [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.6], [-2.6, 2.6]].map(([a, c]) => [x + a, y + c]); m.forEach((a, k) => { const pl = wall(M, a, m[(k + 1) % 4], zt - .55, 18.7, { layer: L.PLAIN, col: [198, 206, 208], far }); if (!far) for (let j = 0; j < 3; j++) flat(M, pl, [[.2 + j * 1.65, zt], [1.7 + j * 1.65, zt], [1.7 + j * 1.65, 18.5], [.2 + j * 1.65, 18.5]], .02, L.R_GROOT, [224, 226, 226], { uv: 'one', shade: 1 }); });
  M.box(x, y, 18.7, 3.2, 3.2, .3, L.PLAIN, [198, 204, 208], { tl: L.LEAD, tc: [176, 186, 194] }); if (!far) hek(M, plane(q[0], q[1]), 0, .1, zt, 0, [120, 124, 126], { zij: 0 });
}
// garden walls along the outside: low brick wall with piers, 3.2 m in front of the houses (aerial photo), open at the entrances
function muurtje(M, api) {
  if (api.far) return; const w = Math.SQRT1_2, hd = 69.2; for (const [a, c] of [[0, 1], [1, 2], [2, 3], [3, 0]]) { const H = [[-3838, 3682.4], [-3766.5, 3753.7], [-3695, 3682.4], [-3766.5, 3611]].map((p) => [C[0] + (p[0] - C[0]) * 1.022, C[1] + (p[1] - C[1]) * 1.022]), A = H[(a + 1) % 4], B = H[a], pl = plane(A, B); void c; void w; void hd;
    for (let u = 7.5; u + 5 < pl.W - 6; u += 5.45) { const m = pl.P(u + 2.7, 0, 0), g = api.H(m[0], m[1]); if (g < 1.2 || api.byBag && abs(u + 2.7 - pl.W / 2) < 7) continue; slab(M, pl, u, u + 5.45, g - .5, g + 1.35, .12, STEEN, L.BRICK, { back: -.12 }); slab(M, pl, u - .25, u + .25, g - .5, g + 1.75, .28, STEEN, L.BRICK, { back: -.28 }); slab(M, pl, u - .3, u + .3, g + 1.75, g + 1.87, .33, BAND, L.PLAIN, { back: -.33 }); slab(M, pl, u, u + 5.45, g + 1.35, g + 1.43, .16, BAND, L.PLAIN, { back: -.16 }); } }
}
export default [...kasteel(S), { id: 'd9-dalien-naam', at: C, naam: 'Kasteel Daliënwaerd', soort: 'gebouw', build: muurtje }];
