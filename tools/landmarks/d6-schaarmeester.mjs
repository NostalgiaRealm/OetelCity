// The two flats beside the fort meadow (Schaarmeesterstraat 1998, Schaarhuispad 2002): ground floor and four storeys, the second one bent along its lawn.
// Measured: outline, roof 17.8 m and the raised strip along the north side (18.5 and 18.7 m). From photos (aerial 2021-2026, street photos): cream brick, galleries with a dark frame to the north, balconies with orange awnings to the south.
// Estimated: width of the bays, number of awnings.
import { L, P, plane, platdak, plaat, stapel, staaf, hypot, max, round } from './d6-kit.mjs';

const CREME = [221, 208, 184], DON = [66, 68, 70], WIT = [236, 234, 228], ORANJE = [214, 118, 52];
const lang = (r) => r.slice(1).map((b, i) => [r[i], b]);

/** zuid: points of the south side from west to east; noord: points of the north side from east to west. */
const flatgebouw = (zuid, noord, VLEUGEL) => (M, api) => {
  const S = P(zuid), N = P(noord), g = Math.min(...[...S, ...N].map((p) => api.H(...p))), z1 = 17.8, v = (z1 - .35 - g) / 5, o = { muur: [L.BRICK, CREME], v, f0: g };
  lang(S).forEach(([a, b], i) => { const W = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(W / 2.6));
    const pl = stapel(M, api, a, b, g, z1, { ...o, ramen: W > 2 ? [[.3, -.3, .12, 2.25, { p: L.R_DRIE, pc: WIT, n, d: .12 }]] : [], balkons: W > 2 ? [[0, null, 1.7, { k: [1, 4], soort: 'spijl', col: DON }]] : [] }) ?? plane(a, b);
    if (!api.far && W > 5) for (let k = 0; k < 5; k++) if ((i * 3 + k * 5) % 4 < 2) { const u0 = .5 + (i * 7 + k * 3) % 5 * .1 * W / 2, z = g + k * v + 2.42, q = [pl.P(u0, z - .5, 1.5), pl.P(u0 + 3.6, z - .5, 1.5), pl.P(u0 + 3.6, z, .05), pl.P(u0, z, .05)]; M.poly(q, [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, ORANJE, { two: true }); } });
  lang(N).forEach(([a, b]) => { const W = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(W / 5));
    const pl = stapel(M, api, a, b, g, z1, { ...o, ramen: W > 2 ? [[.3, -.3, .1, 2.3, { p: L.D4_GALERIJ, pc: WIT, n, d: .1 }]] : [], balkons: W > 2 ? [[0, null, 1.5, { k: [1, 4], soort: 'spijl', col: DON }]] : [] }) ?? plane(a, b);
    if (!api.far && W > 2) for (let i = 0; i < n; i++) { const u = (i + .5) * W / n, [x, y] = pl.P(u, 0, 1.46); M.box(x, y, g - .2, .07, .07, 18.3 - g, L.PLAIN, DON, { rot: pl.rot, top: false }); staaf(M, pl.P(u, g + .2, .1), pl.P(u, g + v - .2, 1.42), .06, DON, { n: 4 }); } });
  for (const [a, b] of [[S.at(-1), N[0]], [N.at(-1), S[0]]]) stapel(M, api, a, b, g, z1, { ...o, ramen: [[2.6, 4, .9, 1.4, { p: L.R_TWEE, pc: WIT, n: 1, k: [1, 4] }]] });
  platdak(M, api, [...S, ...N], z1, { dak: [L.GRIND, [150, 146, 136]], rand: .3, col: [92, 92, 92] });
  // raised strip over the galleries
  const uit = lang(N).flatMap(([a, b], i, l) => { const pl = plane(a, b), W = pl.W; return i === l.length - 1 ? [pl.P(0, 0, 1.7), pl.P(W, 0, 1.7)] : [pl.P(0, 0, 1.7)]; }).map((p) => p.slice(0, 2)), in_ = lang(N).flatMap(([a, b], i, l) => { const pl = plane(a, b); return i === l.length - 1 ? [pl.P(0, 0, -2.4), pl.P(pl.W, 0, -2.4)] : [pl.P(0, 0, -2.4)]; }).map((p) => p.slice(0, 2));
  for (let i = 0; i + 1 < uit.length; i++) plaat(M, [uit[i], uit[i + 1], in_[i + 1], in_[i]], 18.25, 18.6, L.PLAIN, VLEUGEL);
};

export default [
  { id: 'd6-schaarmeester', bag: '0796100000248851', build: flatgebouw('-54.1,1962.3 -31.2,1970.4 -8.3,1978.5 2.8,1982.4', '-2.1,1994.3 -20.9,1987.6 -39.7,1981 -58.5,1974.4', [196, 198, 198]) },
  { id: 'd6-schaarhuispad', bag: '0796100000249357', build: flatgebouw('9.7,1980.1 20.7,1984.4 31.6,1989.2 41.5,1994.3 54.5,2001.9 67.8,2011 74.6,2016.2', '63.9,2029.8 53.7,2022.1 42.9,2015 32.1,2008.8 24,2004.8 15.8,2001 3.8,1996.4', [104, 84, 72]) },
];
