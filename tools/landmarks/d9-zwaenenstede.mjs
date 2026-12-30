// De Haverleij, castle Zwaenenstede (Adolfo Natalini, 2002). Measured: outlines, heights, roofs, passages, the curved wing (3D model, aerial photo). After photographs (urbanplan.nl, the developer's project page): red brick with yellow bays and
// towers, white stone squares and bands, steep zinc roofs, foot of red brick in the water with a light band, dark railings, brick pillar with a swan beside the approach. Exact place of that pillar: estimated.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, ids, rij, mantel, kasteel, flat, slab, plane, hek, balk, prism, cone, los, N0 } from './d9-kit.mjs';
const C = [-3478, 3625], ROOD = [160, 104, 90], GEEL = [220, 194, 146], WIT = [240, 238, 230], STEEN = [228, 222, 206], ZINK = [170, 180, 188], ALLE = ids('207902 212979 222779 227430 228589 233689 238539 242352 252475 263531 267168 277082 204490 212930 217148 217149 217150 217151 217152 217153 232461 232506 246655 250175 252472 252473 252474 256615 262315 266640 207376 226924 230545 236835 239454 240433 250385 250386 256612 256613 260314 260315 280238 236836 240477 266639 270234 210962 219807 220806 256611 256614 276556 279299 ');
const TOREN = new Set(ids('228589 238539 230545 260314 256614 276556')), POORT = new Set(ids('207902 227430 267168 277082')), BOOG = new Set(ids('252472 252473 252474 232506 250175 217152 256615 246655 217153 217150 217151')), MID = [-3499, 3578];
const V = 2.85, r = (i, u, z, w, h, o) => i.vl + z > max(i.vrij, i.g) - .02 && i.vl + z + h < i.top - .2 && u - w / 2 > .12 && u + w / 2 < i.W - .12 ? [{ u, z: i.vl + z, w, h, pc: WIT, d: .14, ...o }] : [];
/** The yellow parts: bays on the outside that stay lower than the house, the towers and the gate blocks above their foot. */
const geel = (i) => TOREN.has(i.id) || POORT.has(i.id) || (i.kant !== 'in' && i.edge && i.top < i.vl + 9.4);
const S = {
  id: 'zwaen', c: C, ids: ALLE, vloer: () => 3.25, poort: () => 3.05, soffiet: [L.PLAIN, [214, 206, 192]], rand: { h: .3, d: .1, col: STEEN },
  as: (b) => BOOG.has(b.id.slice(-6)) ? [b.x - MID[0], b.y - MID[1]] : null,
  muur: (i) => [L.BRICK, geel(i) ? GEEL : ROOD], banden: (i) => geel(i) && i.vrij < i.vl + 1.5 ? [[i.vl + (TOREN.has(i.id) || POORT.has(i.id) ? 4.6 : .35), L.BRICK, ROOD]] : null,
  dak: (n, i) => n[2] < .93 || (BOOG.has(i.b.id.slice(-6)) && n[2] < .9995 && i.top > 12.6) ? [L.LEAD, ZINK] : [L.GRIND, [148, 146, 142]],
  gat: (i) => {
    const B = i.W, o = []; if (B < 1.3) return o;
    if (TOREN.has(i.id) || POORT.has(i.id)) { const n = max(1, round(B / 2.5)); for (let v = 0; v < 6; v++) for (let j = 0; j < n; j++) o.push(...r(i, (j + .5) * B / n, v * V + .55, min(1.75, B / n - .45), 1.85, { p: B / n > 2 ? L.R_TWEE : L.R_ENKEL })); return o; }
    if (i.kant === 'in') { o.push(...r(i, B * .22, .05, 1.05, 2.25, { p: L.D_RAAM, pc: [74, 84, 92] }), ...r(i, B * .66, .05, min(2.5, B * .5), 2.2, { p: L.G_SECTIE, pc: [150, 158, 164] })); const n = max(1, round(B / 2.2)); for (const v of [1, 2, 3]) for (let j = 0; j < n; j++) o.push(...r(i, (j + .5) * B / n, v * V + .5, 1.15, 1.8, { p: L.R_TWEE })); return o; }
    if (i.kant === 'zij') return B > 4 ? [1, 2].flatMap((v) => r(i, B * .5, v * V + .7, .9, 1.4, { p: L.R_ENKEL })) : o;
    if (geel(i)) return [0, 1, 2, 3].flatMap((v) => r(i, B / 2, v * V + .3, min(2.6, B - .7), 2.1, { p: B > 2.6 ? L.R_DRIE : L.R_TWEE }));
    const n = max(1, round(B / 2.4)); for (let v = 0; v < 4; v++) for (let j = 0; j < n; j++) o.push(...r(i, (j + .5) * B / n, v * V + .1, 1.35, 2.25, { p: L.R_FRANS2 })); return o;
  },
  na(M, pl, i) {
    if (!i.edge) { if (i.kant === 'uit' && i.low > i.vl + 7 && i.W > 2) hek(M, pl, .1, i.W - .1, i.low + .05, 1.6, [70, 74, 76], { zij: 0, p: .5 }); return; }
    const t = TOREN.has(i.id), p = POORT.has(i.id);
    if (i.vrij < i.vl + .6) slab(M, pl, 0, i.W, i.vl + .2, i.vl + .52, .09, STEEN); // light band above the foot
    if ((t || p) && i.top > 14) { for (const z of [4.6, 4.6 + V * 2]) if (i.vl + z < i.top - 1) slab(M, pl, 0, i.W, i.vl + z - .14, i.vl + z + .14, .08, STEEN); return; }
    if (i.kant === 'in' && i.W > 3) { const n = max(1, round(i.W / 2.2)); for (const v of [1, 2, 3]) for (let j = 0; j <= n; j++) { const u = min(i.W - .38, max(.38, j * i.W / n)), z = i.vl + v * V + 1.25; if (z + .3 < i.top - .3 && z > i.vrij) flat(M, pl, [[u - .24, z - .24], [u + .24, z - .24], [u + .24, z + .24], [u - .24, z + .24]], .02, L.PLAIN, STEEN, { shade: 1 }); } slab(M, pl, 0, i.W, i.vl + V - .12, i.vl + V + .12, .06, STEEN); }
    if (i.kant === 'uit' && geel(i) && i.top < i.vl + 9.4 && i.W > 1.6) hek(M, pl, .05, i.W - .05, i.top + .1, -.1, [66, 70, 72], { zij: 0, p: .22, w: .025, h: .95 });
  },
};
S.extra = { 256614: { naam: 'Kasteel Zwaenenstede', soort: 'gebouw' } };
/** Brick pillar with a bronze swan beside the approach. */
function zuil(M, api) {
  const [x, y] = [-3552.4, 3510.4], g = api.H(x, y); for (const [z0, z1, h, c, l] of [[-.4, .35, .62, STEEN, L.STONE], [.35, .7, .52, STEEN, L.STONE], [.7, 1.5, .42, ROOD, L.BRICK], [1.5, 1.66, .45, STEEN, L.STONE], [1.66, 2.7, .42, ROOD, L.BRICK], [2.7, 2.86, .45, STEEN, L.STONE], [2.86, 3.9, .42, ROOD, L.BRICK], [3.9, 4.18, .62, STEEN, L.STONE]]) M.box(x, y, g + z0, h, h, z1 - z0, l, c, { rot: .5 });
  if (api.far) return; const br = [96, 124, 108], q = (a, z) => [x + a * cos(.5), y + a * sin(.5), g + 4.18 + z]; balk(M, q(-.34, .2), q(.22, .3), .26, .26, br); balk(M, q(-.34, .24), q(-.62, .46), .16, .08, br); balk(M, q(.2, .3), q(.36, .74), .1, .1, br); balk(M, q(.36, .74), q(.26, 1.02), .08, .08, br); balk(M, q(.26, 1.02), q(.46, .98), .08, .08, br);
}
export default [...kasteel(S), { id: 'd9-zwaen-zuil', at: [-3552.4, 3510.4], clearProps: 1, build: zuil }];
void PI; void hypot; void floor; void abs; void rij; void mantel; void plane; void prism; void cone; void los; void N0;
