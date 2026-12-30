// Club house of the Haverleij golf course (Drost + van Veen). Measured: outline, the four sloping roofs (3D model). After the aerial photo and a small photograph: light corrugated roofs, glass fronts, white walls, terrace on the south side, dark red
// wall at the north-west end. Division of the glass and the thin columns under the roof edge: invented.
import { L, max, round, mantel, slab, P, vlak, plane, bar, hek, los, N0, zuil } from './d9-kit.mjs';
const WIT = [236, 238, 238], ROOD = [120, 40, 42], GRIJS = [92, 98, 102];
const S = {
  c: [-3356, 3918], as: () => [.69, -.72], soffiet: [L.PLAIN, [206, 200, 190]], rand: { h: .3, d: .5, col: [214, 218, 220] }, dak: () => [L.STRIPES, [206, 212, 216]],
  muur: (i) => i.x < -3370 && (i.n[0] < -.6 || i.n[1] > .6) ? [L.BOARDS, ROOD] : [L.BOARDS, WIT],
  gat: (i) => { if (i.W < 2.6 || !i.edge) return []; const g = max(i.g, i.b.ground), h = i.top - g, n = max(1, round(i.W / 3.1)), q = i.W / n, zuid = i.n[1] < -.5 || i.n[0] > .6; return Array.from({ length: n }, (_, j) => (j + .5) * q).flatMap((u, j) => zuid ? [{ u, z: g + .08, w: q - .25, h: 2.75, p: L.R_PUI, pc: GRIJS, d: .3 }, ...(h > 6 ? [{ u, z: g + 3.3, w: q - .25, h: 2.1, p: L.R_GROOT, pc: GRIJS, d: .3 }] : [])] : j % 3 === 1 ? [{ u, z: g + .08, w: 2, h: 2.5, p: L.D_GLAS, pc: GRIJS, d: .3 }] : [{ u, z: g + 1.1, w: q - .9, h: 1.3, p: L.R_BREED, pc: GRIJS, d: .15 }]); },
  na(M, pl, i) { const zuid = i.n[1] < -.5 || i.n[0] > .6; if (!i.edge || i.W < 12 || !zuid) return; for (let u = .6; u < i.W; u += 3.1) bar(M, pl.P(u, i.g - .1, .45), pl.P(u, i.low + 5.7, .45), .12, GRIJS); },
};
void vlak; void plane; void hek; void los; void N0; void zuil; void slab;
export default [{ id: 'd9-golf', bag: P('226925'), naam: 'Golfclub Haverleij', soort: 'sport', build: (M, api) => mantel(M, api, S) }];
