// Six new homes inside finished rows where the laser flight still saw sheds or trees: three at the Tuun (De Groote Wielen) and three villas at Coudewater. Without this file they would be low blocks between their neighbours.
// Measured: outlines (building register), roof forms, flat parts, solar panels and colour of the roofs (aerial photo of 2026). Eaves and ridge follow the neighbours. Assumed: windows and doors.
import { L, kader, stapel, platdak, plane, flat, rondom } from './d4-kit.mjs';

const KOZ = [58, 60, 62], HOUT = [169, 138, 99], ZON = [34, 40, 56];
const laag = (api, T, l) => Math.min(...l.map((p) => api.H(...T(...p))));
/** Brick body [u0, v0, u1, v1] with a pitched roof; ridge along u or v. dicht: sides (0 south, 1 east, 2 north, 3 west) that stand against another part. door: roof runs on to this u inside the next part. */
function huis(M, api, T, G, [u0, v0, u1, v1], { nok = 'u', goot = 5.8, top = 9.9, muur, dak, dicht = [], door = u0, koz = KOZ }) {
  const c = T.R(u0, v0, u1, v1), far = api.far, langs = nok === 'u', f = { pc: koz, d: far ? 0 : .1 };
  c.forEach((a, i) => { if (dicht.includes(i)) return; const b = c[(i + 1) % 4], pl = plane(a, b), W = pl.W, gevel = langs === (i % 2 === 1), ramen = gevel ? (W > 7 ? [.27, .73] : [.5]).map((k) => [W * k - .7, W * k + .7, .6, 1.6, { p: L.R_FRANS2, n: 1, ...f }]) : i === 2 || i === 3 ? [[.6, Math.min(4, W - .6), .05, 2.3, { p: L.R_PUI, n: 1, k: [0, 0], ...f }], [.7, 1.9, .7, 1.5, { p: L.R_FRANS2, n: 1, k: [1, 1], ...f }], [-1.9, -.7, .7, 1.5, { p: L.R_FRANS2, n: 1, k: [1, 1], ...f }]] : [[.5, 1.5, .05, 2.3, { p: L.R_FRANS2, n: 1, k: [0, 0], ...f }], [2.2, W - .6, .5, 1.8, { p: L.R_PUI, n: Math.max(1, Math.round((W - 2.8) / 3)), k: [0, 0], ...f }], [.7, 1.9, .5, 1.7, { p: L.R_FRANS2, n: 1, k: [1, 1], ...f }], [-1.9, -.7, .5, 1.7, { p: L.R_FRANS2, n: 1, k: [1, 1], ...f }]];
    stapel(M, api, a, b, G - .4, G + goot, { muur, f0: G + .1, v: 2.85, ramen }); if (gevel) flat(M, pl, [[0, G + goot], [W, G + goot], [W / 2, G + top]], 0, ...muur); });
  const o = .14, half = (langs ? v1 - v0 : u1 - u0) / 2, zl = G + goot - o * (top - goot) / half, m = langs ? (v0 + v1) / 2 : (u0 + u1) / 2, op = Math.hypot(half + o, G + top - zl), vlak = (p, l) => M.poly(p.map(([u, v, z]) => [...T(u, v), z]), [[0, 0], [l / 1.5, 0], [l / 1.5, op / 1.32], [0, op / 1.32]], L.PAN_VLAK, dak, {}), t = G + top;
  if (langs) { const a = Math.min(u0 - .08, door), b = u1 + .08; vlak([[a, v0 - o, zl], [b, v0 - o, zl], [b, m, t], [a, m, t]], b - a); vlak([[b, v1 + o, zl], [a, v1 + o, zl], [a, m, t], [b, m, t]], b - a); }
  else { const a = v0 - .08, b = v1 + .08; vlak([[u0 - o, b, zl], [u0 - o, a, zl], [m, a, t], [m, b, t]], b - a); vlak([[u1 + o, a, zl], [u1 + o, b, zl], [m, b, t], [m, a, t]], b - a); }
}
/** Low part with a flat gravel roof. */
const plat = (M, api, T, G, r, muur, h = 3.1, koz = KOZ) => rondom(M, api, T.R(...r), G - .4, G + h, (i, a, b, W) => ({ muur, f0: G + .1, v: 2.85, ramen: W > 2.4 ? [[.6, -.6, .5, 1.7, { p: L.R_FRANS2, pc: koz, n: Math.max(1, Math.round((W - 1.2) / 1.6)), d: api.far ? 0 : .08 }]] : [] }), { dak: { dak: [L.GRIND, [206, 202, 192]], col: [70, 72, 74], rand: .2 } });

const T1 = [L.STEEN, [155, 84, 64]], D1 = [75, 72, 70], T2 = [L.STEEN_L, [130, 96, 78]], D2 = [54, 58, 62];
function tuun(M, api) {
  const T = kader(3706.5, 5496.2, 17.8), G = laag(api, T, [[5, 1], [0, 8], [-10, 0], [-10, 10]]), s = { muur: T1, dak: D1 };
  huis(M, api, T, G, [-2.5, 0, 5.34, 9], { ...s, dicht: [1, 3], door: -6.8 }); huis(M, api, T, G, [-11.15, -1.2, -2.49, 9], { ...s, nok: 'v', dicht: [] }); plat(M, api, T, G, [-11.15, 9, .16, 11.3], T1, 3); plat(M, api, T, G, [-13.13, -1.2, -11.15, 3.2], T1, 3);
}
const villa = (x, y, deg, lijf, laagte, kruis, zon = []) => (M, api) => {
  const T = kader(x, y, deg), G = laag(api, T, [[lijf[0], lijf[1]], [lijf[2], lijf[1]], [lijf[2], lijf[3]], [lijf[0], lijf[3]]]), s = { muur: T2, dak: D2, goot: 5.6, top: 10, koz: HOUT };
  huis(M, api, T, G, lijf, s); if (kruis) huis(M, api, T, G, kruis, { ...s, nok: 'v', top: 9.2, dicht: [2] }); for (const r of laagte) plat(M, api, T, G, r, T2, 3.1, HOUT);
  if (!api.far) for (const q of zon) M.poly(T.R(...q).map((p) => [...p, G + 3.2]), [[0, 0], [4, 0], [4, 1], [0, 1]], L.ZONPANEEL, ZON, {});
};
export default [
  { id: 'j2-tuun-rij', soort: 'gebouw', bag: '0796100001045537', also: ['0796100001045536', '0796100001045538'], build: tuun },
  { id: 'j2-coudewater-villa-west', soort: 'gebouw', bag: '0796100001047554', build: villa(4684.1, 1256.6, -1.4, [0, 2.2, 6.3, 10.4], [[0, 0, 6.3, 2.2], [0, 10.4, 4.48, 13.1]]) },
  { id: 'j2-coudewater-villa-oost', soort: 'gebouw', bag: '0796100001047560', build: villa(4700.5, 1254, -1.4, [2.88, 3.86, 10.08, 11.6], [[-.3, -1.16, 3.94, 3.86], [3.94, .98, 10.2, 3.86], [3.55, 11.6, 10.57, 14.1]]) },
  { id: 'j2-coudewater-villa-noord', soort: 'gebouw', bag: '0796100001047581', build: villa(4629.4, 1260.8, 4.5, [0, -.05, 13.2, 5.6], [[8.55, -3.1, 13.2, -.05], [13.2, -4.3, 18.4, 3.2]], [2.49, -2.5, 8.55, 2.8], [0, 1, 2, 3].map((k) => [13.9, -3.7 + k * 1.7, 17.8, -2.5 + k * 1.7])) }];
