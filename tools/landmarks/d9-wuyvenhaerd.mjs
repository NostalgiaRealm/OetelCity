// De Haverleij, castle Wuyvenhaerd (Lafour & Wijk, 2003). Measured: outlines, stepped heights, passages (3D model). After photographs (urbanplan.nl, the developer's project page): light grey-beige long brick, battered foot in the water with slanting
// steel props, ochre and white frames, dark red crowns above the windows and on the corner towers, zinc lean-to roofs on the court. Which house has a crown: by chance.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, ids, kans, mantel, kasteel, flat, slab, plane, hek, balk, los, N0 } from './d9-kit.mjs';
const C = [-4085, 3682], STEEN = [184, 178, 166], ROOD = [150, 40, 48], WIT = [240, 236, 226], OKER = [214, 170, 92], ALLE = ids('203306 203611 214143 223107 223112 233366 233367 242745 242748 242749 250933 252850 253464 262728 262729 263554 270941 273110 204075 204197 204198 204199 213724 213780 213781 213782 213909 213910 213911 213912 223539 223588 223589 223590 223685 223707 223708 233287 233365 233502 233503 233504 243181 243275 243276 243277 243278 243412 243413 253251 253284 253285 253343 253344 253345 253346 253465 253483 263216 263217 263218 273032 273213 ');
const TOREN = new Set(['233367', '223590', '243278', '263218']);
/** Dark red steel crown above a window: a sheet with five points. */
function kroon(M, pl, u, z, w, d = .1, h = .95) { flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h * .45], [u - w / 2, z + h * .45]], d, L.PLAIN, ROOD, { shade: 1 }); for (let k = 0; k < 5; k++) { const x = u - w / 2 + (k + .5) * w / 5; for (const s of [1, -1]) { const q = [[x - w / 13, z + h * .45], [x + w / 13, z + h * .45], [x + w / 26, z + h], [x - w / 26, z + h]].map((p) => pl.P(p[0], p[1], d)); los(M, s > 0 ? q : q.reverse(), N0, L.PLAIN, ROOD, { shade: s > 0 ? 1 : .8 }); } } }
const S = {
  id: 'wuyven', c: C, ids: ALLE, vloer: () => 4.35, soffiet: [L.PLAIN, [196, 190, 180]], rand: { h: .14, d: .04, col: [176, 172, 164] },
  muur: () => [L.BRICK_MODERN, STEEN].map((v, k) => k ? v : L.BRICK), dak: (n, i) => n[2] < .8 ? [L.LEAD, [170, 178, 184]] : i.low < i.vl + 3.2 ? [L.LEAD, [170, 178, 184]] : [L.GRIND, [150, 148, 142]],
  gat: (i) => {
    const t = { d: .15 }, B = i.W, toren = TOREN.has(i.id), r = (u, z, w, h, o) => i.vl + z > max(i.vrij, i.g) - .02 && i.vl + z + h < i.top - .2 && u - w / 2 > .1 && u + w / 2 < B - .1 ? [{ u, z: i.vl + z, w, h, pc: kans(i.x, i.y, z) > .5 ? OKER : WIT, ...t, ...o }] : [];
    if (B < 1.5) return []; if (toren) { const n = max(1, round(B / 2.3)); return [0, 2.75, 5.5, 8.2, 10.9, 13.6].flatMap((z) => Array.from({ length: n }, (_, j) => r((j + .5) * B / n, z + .35, (j + n) % 2 ? .95 : 1.15, (j + n) % 2 ? 1.5 : 2.1, { p: (j + n) % 2 ? L.R_ENKEL : L.R_FRANS, pc: WIT })).flat()); }
    if (i.kant === 'in') return [...r(B * .22, .06, 1, 2.2, { p: L.D_PLANK, pc: ROOD }), ...r(B * .64, .5, min(2, B * .4), 1.6, { p: L.R_BREED }), ...[2.75, 5.5, 8.2].flatMap((z) => [.28, .72].flatMap((k) => r(k * B, z + .45, 1.1, 1.55, { p: L.R_ENKEL })))];
    if (i.kant === 'zij') return B > 4 ? [2.75, 5.5, 8.2].flatMap((z) => r(B * .6, z + .6, .8, 1.3, { p: L.R_ENKEL })) : [];
    return [...r(B * .5, .3, min(4.2, B - .9), 1.95, { p: L.R_DRIE, pc: [178, 52, 54], d: .5 }), ...[2.75, 5.5, 8.2].flatMap((z) => [...r(B * .2, z + .75, .85, 1.35, { p: L.R_ENKEL }), ...r(B * .5, z + .2, .95, 1.95, { p: L.R_FRANS, kroon: 1 }), ...r(B * .8, z + .75, .85, 1.35, { p: L.R_ENKEL })])];
  },
  na(M, pl, i, api) {
    const toren = TOREN.has(i.id); if (!i.edge) return; const water = i.d > .2; // the whole outside stands in the moat
    if ((i.kant === 'uit' || toren) && water && i.vrij < i.vl && i.W > 1.2) { // battered foot down to the water
      const z0 = 1, z1 = i.vl + .15, d = 1.35, q = [pl.P(0, z0, d), pl.P(i.W, z0, d), pl.P(i.W, z1, .04), pl.P(0, z1, .04)], s = [i.W / 3, (z1 - z0) / 2.6]; los(M, q, [[0, 0], [s[0], 0], s, [0, s[1]]], L.BRICK, [178, 172, 160]); for (const [u, e] of [[0, 0], [i.W, 1]]) { const v = [pl.P(u, z0, 0), pl.P(u, z0, d), pl.P(u, z1, .04)]; los(M, e ? v.reverse() : v, N0, L.BRICK, [180, 172, 160]); los(M, [...v].reverse(), N0, L.BRICK, [180, 172, 160]); }
      if (!toren && i.W > 4) for (const t of [.06, .5, .94]) balk(M, pl.P(t * i.W, z0 + .2, d + .25), pl.P(t * i.W, i.vl + 5.2, .1), .14, .14, [176, 172, 164]);
      if (i.W > 4 && !toren) { hek(M, pl, i.W * .5 - 2, i.W * .5 + 2, i.vl + .15, .06, [126, 40, 44], { h: .85, p: .9, zij: 0, w: .05 }); slab(M, pl, .2, i.W - .2, i.vl + 2.42, i.vl + 2.62, .16, [170, 52, 54]); } }
    if (toren) { const n = max(1, round(i.W / 2.3)); for (let j = 0; j < n; j++) if ((j + n) % 2 === 0 && i.top > i.vl + 13) kroon(M, pl, (j + .5) * i.W / n, i.top - .35, 1.5, .12, 1.15); if (i.kant !== 'in' && i.W > 4 && i.top > i.vl + 13) slab(M, pl, i.W / 2 - 1.1, i.W / 2 + 1.1, i.vl + 2.6, i.top - .4, .28, [150, 146, 138], L.BRICK); return; }
    if (i.kant === 'uit' && i.W > 4) for (const z of [2.75, 5.5, 8.2]) { const zz = i.vl + z; if (zz + 2.4 > i.top - .2 || zz < i.vrij) continue; hek(M, pl, i.W * .5 - .55, i.W * .5 + .55, zz + .2, .12, [60, 74, 72], { p: .14, w: .02, zij: 0, h: .9 }); if (zz + 3.2 > i.top && kans(i.x, i.y, 7) > .45) kroon(M, pl, i.W * .5, zz + 2.2, 1.1); }
    if (i.kant === 'in' && i.vrij < i.vl + .5 && i.W > 4) { const z = i.vl + 2.45, q = [pl.P(.1, z, 1.5), pl.P(i.W - .1, z, 1.5), pl.P(i.W - .1, z + .65, .02), pl.P(.1, z + .65, .02)]; los(M, q, [[0, 0], [2, 0], [2, .7], [0, .7]], L.LEAD, [176, 184, 190]); los(M, [...q].reverse(), N0, L.PLAIN, [150, 146, 140], { shade: .7 }); for (const u of [.2, i.W - .2]) balk(M, pl.P(u, i.g - .1, 1.42), pl.P(u, z, 1.42), .09, .09, [150, 44, 48]); }
    void api;
  },
};
S.extra = { 263218: { naam: 'Kasteel Wuyvenhaerd', soort: 'gebouw' } };
export default kasteel(S);
