// Provinciehuis Noord-Brabant (Maaskant, Van Dommelen, Kroos, 1963-71; wing over the water by Klunder, 1994).
// Measured: outlines, all heights, roof shapes of the halls, storey count of the tower (AHN, 3DBAG, aerial). From photos: fronts, columns, slat relief, colours.
// Estimated: depth of the recesses (no plan was used). Drawn as separate landmarks, because one mesh reaches only 128 m from its chunk centre.
import { L, UV, kader, plane, wall, flat, slab, roof, run, hek, plaat, prism, kolom, platdak, bollamp, vlaggenmast, BRABANT, trap, normal } from './d4-kit.mjs';

const BETON = [200, 192, 180], LICHT = [212, 205, 194], SOFFIT = [128, 122, 114], DONKER = [46, 46, 48], KOZIJN = [66, 64, 62], GLAS = [72, 78, 84], KOPER = [142, 164, 148], BLAUW = [28, 62, 142], WIT = [226, 224, 216], DAK = [134, 130, 124];
const F = kader(1706.1, -1309.3, 1.68), W = 149.9, D = 64.03, P = 12.03, U0 = 2.77; // low building: u to the east, v to the north; columns at U0 + k * P
const T0 = kader(1822.2, -1273.6, 1.68); // tower, from its centre
const met = (l, v, f) => { const o = UV[l]; UV[l] = v; f(); UV[l] = o; }; // other panel size for a moment

/** One long front of the low building between columns k0..k1. a, b: line of the glass (outside on the right); u: position of the columns along it. */
function langs(M, api, a, b, cols, open = []) {
  const pl = plane(a, b), far = api.far; if (far) { flat(M, pl, [[0, 7.1], [pl.W, 7.1], [pl.W, 14.2], [0, 14.2]], 0, L.CONCRETE, BETON, { uv: [cols.length, 1] }); for (const z of [[7.1, 9.2], [11.8, 13.8]]) flat(M, pl, [[0, z[0]], [pl.W, z[0]], [pl.W, z[1]], [0, z[1]]], .15, L.D4_BAND, KOZIJN, { uv: [cols.length * 2, 1] }); return pl; }
  const holes = [], e = [0, ...cols.filter((u) => u > .5 && u < pl.W - .5), pl.W];
  for (let i = 0; i + 1 < e.length; i++) { const w = e[i + 1] - e[i], m = (e[i] + e[i + 1]) / 2; if (w < 2) continue; const n = Math.max(1, Math.round(w / 4)); if (open.some(([p, q]) => m > p && m < q)) { holes.push({ u: m, z: 7.14, w: w - .7, h: 6.9, d: 1.2, p: L.D4_GLAS, pc: KOZIJN, uv: [n, 2], rc: SOFFIT }); continue; }
    holes.push({ u: m, z: 11.8, w: w - 1, h: 2.05, d: .22, p: L.D4_BAND, pc: KOZIJN, uv: [n, 1], rc: SOFFIT }, { u: m, z: 7.14, w: w - 1, h: 2.06, d: .7, p: L.D4_BAND, pc: [44, 44, 46], uv: [n, 1], rc: [96, 92, 86], shade: .72 });
    for (const s of [-1, 1]) if (w > 8) holes.push({ u: m + s * (w / 2 - .32), z: 7.14, w: .34, h: 2.9, d: .5, p: L.PLAIN, pc: DONKER, rc: SOFFIT }, { u: m + s * (w / 2 - .32), z: 11, w: .34, h: 2.85, d: .3, p: L.PLAIN, pc: DONKER, rc: SOFFIT }); }
  met(L.CONCRETE, [2.4, 2.55], () => wall(M, a, b, 7.1, 14.2, { layer: L.CONCRETE, col: BETON, holes, shade: .86 }));
  return pl;
}
/** Relief of upright concrete slats in three rows. */
function reliëf(M, pl, u0, u1) {
  flat(M, pl, [[u0, 7.2], [u1, 7.2], [u1, 14.1], [u0, 14.1]], .02, L.PLAIN, [150, 142, 130], { shade: .8 }); const n = Math.round((u1 - u0) / .62);
  for (let r = 0; r < 3; r++) { const z0 = 7.3 + r * 2.3; for (let i = 0; i < n; i++) { const q = ((i * 7 + r * 5) * 13) % 11, w = q < 3 ? .2 : q < 7 ? .34 : .5, d = q % 3 ? .3 : .16, u = u0 + (i + .5) * (u1 - u0) / n; slab(M, pl, u - w / 2, u + w / 2, z0, z0 + 2.16, d, LICHT, L.PLAIN, { nobot: true, notop: r < 2 }); } }
}
/** Roof wing of a hall: slab from (u0, z0) to (u1, z1), v0..v1, with a white edge and a blue underside. */
function vleugel(M, u0, z0, u1, z1, v0, v1, dik, { onder = BLAUW, top = KOPER } = {}) {
  const a = F(u0, v0), b = F(u1, v0), c = F(u1, v1), d = F(u0, v1); roof(M, [[...a, z0], [...b, z1], [...c, z1], [...d, z0]], L.LEAD, top);
  M.poly([[...d, z0 - dik], [...c, z1 - dik], [...b, z1 - dik], [...a, z0 - dik]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, onder, { shade: .82 });
  const S = (p, q, zp, zq) => M.poly([[...p, zp - dik], [...q, zq - dik], [...q, zq], [...p, zp]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, WIT, {}); S(a, b, z0, z1); S(b, c, z1, z1); S(c, d, z1, z0); S(d, a, z0, z0);
}
/** Glass wall under a wing, from z = zb up to a top that may slope. */
const glaswand = (M, a, b, zb, za1, zb1, n) => { const pl = plane(a, b); M.poly([[...a, zb], [...b, zb], [...b, zb1], [...a, za1]], [[0, 0], [n, 0], [n, (zb1 - zb) / 3.4], [0, (za1 - zb) / 3.4]], L.D4_GLAS, [58, 62, 68], { shade: .86 }); return pl; };

function laag(M, api) { // western nine bays, the halls, ramp with canopy, balcony over the lake
  const far = api.far, uE = U0 + 7 * P, S = (r, z0, z1, l, c, o) => plaat(M, F.pts(r), z0, z1, l, c, o), CON = L.CONCRETE;
  deel(M, api, 0, uE, 'west');
  // halls: three copper roofs, the middle one rises to 30 m
  const v0 = 14.6, v1 = 51; vleugel(M, 26.4, 19.3, 48.5, 20.4, v0, v1, .55); vleugel(M, 48.4, 30.2, 56.7, 23.4, v0, v1, .7); vleugel(M, 56.7, 23.4, 66.2, 25.8, v0, v1, .7); vleugel(M, 66.4, 20, 89.6, 23.9, v0, v1, .6);
  if (far) { prism(M, F.R(29, 17, 87, 48.6), 15.5, 19.6, L.PLAIN, [52, 56, 64]); prism(M, F.R(53, 18, 65, 47.6), 19.6, 23.2, L.PLAIN, [48, 56, 80]); return; }
  glaswand(M, F(28.6, 48.8), F(28.6, 16.8), 15.4, 18.85, 18.85, 12); glaswand(M, F(28.6, 16.8), F(48.5, 16.8), 15.4, 18.85, 19.85, 7); glaswand(M, F(48.5, 48.8), F(28.6, 48.8), 15.4, 19.85, 18.85, 7);
  { const w = [[52.4, 26.4], [56.7, 22.6], [65.6, 24.9], [65.6, 19.8], [51.6, 19.8]]; // gables of the council hall under the folded roof
    for (const [v, s] of [[17.4, 1], [48.2, -1]]) { const r = w.map(([u, z]) => [...F(u, v), z]); if (s > 0) r.reverse(); M.poly(r, r.map((p) => [p[0] / 3.4, p[2] / 3.4]), L.PLAIN, [206, 200, 188], { shade: .9 }); }
    const g = plane(F(51.8, 48.2), F(51.8, 17.4)); M.poly([[...F(51.6, 48.2), 20], [...F(51.6, 17.4), 20], [...F(52.5, 17.4), 26.5], [...F(52.5, 48.2), 26.5]], [[0, 0], [12, 0], [12, 2], [0, 2]], L.D4_GLAS, [70, 74, 84], { shade: .9 });
    for (let i = 0; i <= 20; i++) slab(M, g, 2.4 + i * 1.3, 2.52 + i * 1.3, 20, 26.2, .35, WIT, L.PLAIN, { back: -.4, notop: true, nobot: true }); // fins
    for (const u of [.9, 28.4]) { slab(M, g, u, u + 1.9, 19.9, 26.9, .9, WIT, L.PLAIN, { back: -.6 }); for (let i = 0; i < 4; i++) slab(M, g, u + .12 + i * .48, u + .34 + i * .48, 20, 26.8, 1.12, [250, 248, 240], L.PLAIN, { back: .9, nobot: true }); } } // two ribbed pylons
  glaswand(M, F(87.6, 17), F(87.6, 48.6), 15.4, 23.1, 23.1, 12); glaswand(M, F(66.4, 17), F(87.6, 17), 15.4, 19.4, 23, 7); glaswand(M, F(87.6, 48.6), F(66.4, 48.6), 15.4, 23, 19.4, 7);
  // balcony of the governor's rooms on the lake side
  { const pl = plane(F(U0 + 3 * P, 3.4), F(U0 + 4 * P, 3.4)); slab(M, pl, .8, P - .8, 9, 9.3, 6.2, LICHT, L.PLAIN); slab(M, pl, .8, P - .8, 9.3, 10.3, 6.2, WIT, L.PLAIN, { back: 6, rug: true }); for (const u of [.8, P - .98]) slab(M, pl, u, u + .18, 9.3, 10.3, 6.2, WIT, L.PLAIN, { rug: true }); }
  // ramp to the entrance: concrete deck from the forecourt (5.1) to the main floor (7.6), garden well in the middle, canopy on four columns
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = (y) => y > -1206 ? 5.06 : 5.06 + (-1206 - y) * (7.5 - 5.06) / 36, H3 = (p) => p.map(([x, y]) => [x, y, z(y)]), strook = (x0, y0, x1, y1, n = 6) => { for (let i = 0; i < n; i++) { const a = y0 + (y1 - y0) * i / n, b = y0 + (y1 - y0) * (i + 1) / n, r = H3(R(x0, a, x1, b)); M.poly(r, r.map((p) => [p[0] / 3, p[1] / 3]), CON, [186, 180, 170], {}); } };
  strook(1767, -1242.6, 1775, -1204.6); strook(1782, -1242.6, 1788.8, -1204.6); strook(1775, -1220, 1782, -1204.6, 3); strook(1775, -1242.6, 1782, -1233, 2);
  for (const [a, b] of [[[1767, -1204.6], [1767, -1242.6]], [[1788.8, -1242.6], [1788.8, -1204.6]]]) { M.poly([[...a, 2.2], [...b, 2.2], [...b, z(b[1]) - .9], [...a, z(a[1]) - .9]], [[0, 0], [10, 0], [10, 1], [0, 1]], CON, [92, 90, 86], { shade: .8 }); const q = [a, b].map(([x, y]) => [x, y]), pl = plane(q[0], q[1]); M.poly([[...pl.P(0, 0, .3).slice(0, 2), z(a[1]) - .95], [...pl.P(pl.W, 0, .3).slice(0, 2), z(b[1]) - .95], [...pl.P(pl.W, 0, .3).slice(0, 2), z(b[1]) + .5], [...pl.P(0, 0, .3).slice(0, 2), z(a[1]) + .5]], [[0, 0], [12, 0], [12, .5], [0, .5]], L.PLAIN, BETON, {}); M.poly([[...pl.P(0, 0, .3).slice(0, 2), z(a[1]) + .5], [...pl.P(pl.W, 0, .3).slice(0, 2), z(b[1]) + .5], [...pl.P(pl.W, 0, -.1).slice(0, 2), z(b[1]) + .5], [...pl.P(0, 0, -.1).slice(0, 2), z(a[1]) + .5]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, BETON, {}); M.poly([[...pl.P(pl.W, 0, -.1).slice(0, 2), z(b[1])], [...pl.P(0, 0, -.1).slice(0, 2), z(a[1])], [...pl.P(0, 0, -.1).slice(0, 2), z(a[1]) + .5], [...pl.P(pl.W, 0, -.1).slice(0, 2), z(b[1]) + .5]], [[0, 0], [12, 0], [12, .3], [0, .3]], L.PLAIN, BETON, { shade: .9 }); }
  { const r = [[1775, -1233], [1782, -1233], [1782, -1220], [1775, -1220]]; r.forEach((a, i) => { const b = r[(i + 1) % 4]; M.poly([[...b, 2.4], [...a, 2.4], [...a, z(a[1])], [...b, z(b[1])]], [[0, 0], [2, 0], [2, 1], [0, 1]], CON, BETON, { shade: .8 }); }); hek(M, [...r, r[0]].reverse(), 6.6, 1, 'buis', [150, 150, 146], { palen: 3.4 }); M.poly(r.map((p) => [...p, 2.75]), r.map((p) => [p[0] / 5, p[1] / 5]), L.GRASS, [110, 128, 70], {}); }
  plaat(M, [[1770.5, -1244.6], [1787.9, -1245.1], [1787.6, -1224.2], [1770.2, -1224.4]], 10.75, 11.3, L.PLAIN, WIT, { boven: [L.FLATROOF, DAK], onder: [196, 192, 184] }); for (const [x, y] of [[1773, -1227.5], [1785, -1227.5], [1773, -1237], [1785, -1237]]) kolom(M, x, y, z(y) - .1, 10.75, .3, LICHT, { n: 10 });
  // flags and globe lamps on the forecourt side
  [[1797.5, null], [1800.5, BRABANT], [1803.5, [[[186, 40, 44]], [[238, 238, 234]], [[44, 74, 142]]]]].forEach(([x, v]) => vlaggenmast(M, x, -1212.4, api.H(x, -1212.4), 11.5, v));
  for (const u of [9, 27, 45, 58]) for (const v of [D + 3.2]) { const [x, y] = F(u, v); bollamp(M, x, y, api.H(x, y), 6.6); } for (const u of [20, 44, 68, 88]) { const [x, y] = F(u, -3); bollamp(M, x, y, api.H(x, y), 6.6); }
}
/** Low building between ua and ub: deck, glass fronts, columns, roof. */
function deel(M, api, ua, ub, kant) {
  const far = api.far, west = kant === 'west', w0 = 3.4, a = west ? w0 : ua, b = west ? ub : W - w0, cols = Array.from({ length: 13 }, (_, k) => U0 + k * P).filter((u) => u > ua - .1 && u < ub + .1), CON = L.CONCRETE;
  const rand = (r, z0, z1, skip) => r.forEach((p, i) => { if (skip.includes(i)) return; const q = r[(i + 1) % r.length]; met(CON, [6, 3], () => wall(M, p, q, z0, z1, { layer: CON, col: LICHT })); });
  const dek = west ? F.pts([[0, 0], [ub, 0], [ub, D], [0, D], [0, 50], [-7, 50], [-7, 15], [0, 15]]) : F.R(ua, 0, W, D), dak = F.R(ua, 0, ub, D), binnenkant = west ? 1 : 3;
  rand(dek, 5.74, 7.1, [binnenkant]); M.poly(dek.map((p) => [...p, 7.1]), dek.map((p) => [p[0] / 3, p[1] / 3]), CON, [176, 170, 160], {}); M.poly([...dek].reverse().map((p) => [...p, 5.74]), dek.map((p) => [p[0] / 6, p[1] / 6]), L.PLAIN, [96, 92, 88], { shade: .6 });
  rand(dak, 14.2, 15.5, [binnenkant]); M.poly(dak.map((p) => [...p, 15.46]), dak.map((p) => [p[0] / 4, p[1] / 4]), L.FLATROOF, DAK, {}); M.poly([...dak].reverse().map((p) => [...p, 14.2]), dak.map((p) => [p[0] / 6, p[1] / 6]), L.PLAIN, SOFFIT, { shade: .7 });
  const ingang = [[U0 + 5 * P - a, U0 + 7 * P - a]], N = langs(M, api, F(b, D - w0), F(a, D - w0), cols.map((u) => b - u).reverse(), west ? [[b - U0 - 7 * P, b - U0 - 5 * P]] : []); void ingang;
  const Z = langs(M, api, F(a, w0), F(b, w0), cols.map((u) => u - a)); void N; void Z;
  // short fronts: slat relief, columns with glass over the full height, slat relief
  const K = west ? plane(F(w0, D - w0), F(w0, w0)) : plane(F(W - w0, w0), F(W - w0, D - w0)); flat(M, K, [[0, 7.1], [K.W, 7.1], [K.W, 14.2], [0, 14.2]], 0, L.D4_GLAS, KOZIJN, { uv: [15, 2], shade: .8 });
  if (far) { for (const [p, q] of [[0, 16], [K.W - 16, K.W]]) flat(M, K, [[p, 7.1], [q, 7.1], [q, 14.2], [p, 14.2]], .1, L.BOARDS, LICHT); } else {
    if (west) { reliëf(M, K, .2, 16); reliëf(M, K, K.W - 16, K.W - .2); for (const u of [17.6, 26, 34.5, 39.6]) slab(M, K, u - .9, u + .9, 7.1, 14.2, 1.5, LICHT, L.PLAIN, { back: .2, notop: true, nobot: true }); } else { reliëf(M, K, .2, 13); reliëf(M, K, K.W - 7, K.W - .2); for (const u of [14.4, 23, 32, 41, 49]) slab(M, K, u - .45, u + .45, 7.1, 14.2, 1.2, LICHT, L.PLAIN, { back: .4, notop: true, nobot: true }); }
    for (const u of cols) for (const v of [1.9, D - 1.9]) { const [x, y] = F(u, v); M.frustum(x, y, 7.1, .42, 14.2, .42, 10, L.PLAIN, LICHT, {}); }
    // piers and dark parking level under the deck
    for (const u of cols) for (const v of [3, 14, D - 14, D - 3]) { const [x, y] = F(u, v); M.box(x, y, 2.1, .45, .45, 3.66, L.PLAIN, [150, 146, 138], { rot: F.rot, top: false, shade: .85 }); }
    const r = 'buis', c = [168, 168, 162]; if (west) { hek(M, F.pts([[ub, D - .15], [0.15, D - .15], [.15, 50.2], [-6.85, 50.2], [-6.85, 14.8], [.15, 14.8], [.15, .15], [ub, .15]]).filter(() => true), 7.1, 1, r, c, { palen: 3 }); } else { hek(M, F.pts([[ua, .15], [W - .15, .15], [W - .15, 14]]), 7.1, 1, r, c, { palen: 3 }); hek(M, F.pts([[W - .15, 50], [W - .15, D - .15], [ua, D - .15]]), 7.1, 1, r, c, { palen: 3 }); }
  }
  const kern = west ? F.R(16, 17, ub, D - 17) : F.R(ua, 17, W - 16, D - 17); kern.forEach((p, i) => i !== binnenkant && wall(M, p, kern[(i + 1) % 4], 2.1, 5.74, { layer: CON, col: [112, 110, 106], shade: .7 }));
}

function toren(M, api) {
  const far = api.far, uE = U0 + 7 * P, T = T0; deel(M, api, uE, W, 'oost');
  // corner piers with the fold and the hollow, mirrored in four corners
  const q = [[9.4, 19.9], [11.5, 19.9], [12.8, 17.3], [11.75, 14.35], [12.05, 13.15], [12.85, 12.25], [14.25, 11.9], [14.25, 11.25]], zt = 96.5, zb = 15.4, H = 3.8;
  const hoek = (su, sv) => { let l = q.map(([u, v]) => [u * su, v * sv]); if (su * sv > 0) l = [...l].reverse(); return T.pts(l); }; // outside on the right
  for (const [su, sv] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const l = hoek(su, sv); for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); M.poly([[...a, zb], [...b, zb], [...b, zt], [...a, zt]], [[0, 0], [1, 0], [1, 21], [0, 21]], far || w < .9 ? L.PLAIN : L.CONCRETE, i === 3 || i === 4 ? [190, 182, 170] : LICHT, { shade: .97 }); } }
  // four fronts: ledges in front of set-back window strips
  const fronten = [[[-9.4, 19.9], [9.4, 19.9], 5], [[14.25, 11.25], [14.25, -11.25], 6], [[9.4, -19.9], [-9.4, -19.9], 5], [[-14.25, -11.25], [-14.25, 11.25], 6]].map(([b, a, n]) => [plane(T(...a), T(...b)), n]);
  for (const [pl, n] of fronten) { const w = pl.W, d = -1.35, R = (z0, z1) => [[0, z0], [w, z0], [w, z1], [0, z1]];
    flat(M, pl, R(21, 93.1), d, L.PLAIN, [58, 55, 52], { shade: .8 }); met(L.CONCRETE, [w / n, 3.4], () => flat(M, pl, R(93, zt), 0, L.CONCRETE, LICHT, { uv: [n, 1] }));
    if (!far) { for (const u of [0, w]) { const f = [pl.P(u, zb, 0), pl.P(u, zb, d - 2), pl.P(u, 93, d - 2), pl.P(u, 93, 0)]; M.poly(u ? f.reverse() : f, [[0, 0], [1, 0], [1, 20], [0, 20]], L.PLAIN, BETON, { shade: .74 }); } M.poly([pl.P(0, 93, d), pl.P(w, 93, d), pl.P(w, 93, 0), pl.P(0, 93, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, SOFFIT, { shade: .55 }); }
    for (let k = 0; k < 19; k++) { const z = 21.4 + k * H; if (far) { flat(M, pl, R(z - .6, z), 0, L.PLAIN, LICHT, { shade: 1 }); continue; }
      slab(M, pl, 0, w, z - .6, z, .06, LICHT, L.PLAIN, { back: d, ends: false, shade: 1 }); flat(M, pl, R(z + .56, z + 1.86), d + .05, L.D4_BAND, [150, 146, 138], { uv: [n, 1], shade: .95 }); slab(M, pl, 0, w, z + .46, z + .56, d + .2, [176, 172, 162], L.PLAIN, { back: d, ends: false, nobot: true }); }
    if (far) continue; // hollow foot above the low roof: concrete walls, dark doors, grid of glass bricks
    const f = d - 1.9; flat(M, pl, R(15.4, 20.8), f, L.CONCRETE, [152, 146, 136], { uv: [n * 2, 2], shade: .74 }); M.poly([pl.P(0, 20.8, f), pl.P(w, 20.8, f), pl.P(w, 20.8, 0), pl.P(0, 20.8, 0)], [[0, 0], [n, 0], [n, 1], [0, 1]], L.BOARDS, SOFFIT, { shade: .5 }); const m = w / 2; flat(M, pl, [[m - 4.8, 15.4], [m + 4.8, 15.4], [m + 4.8, 18.5], [m - 4.8, 18.5]], f + .04, L.PLAIN, DONKER, { shade: .8 }); flat(M, pl, [[m - 2.7, 15.5], [m + 2.7, 15.5], [m + 2.7, 18.5], [m - 2.7, 18.5]], f + .08, L.WIN_BAND, [190, 188, 178], { uv: [4, 4], shade: .85 }); }
  // roof: ring, set-back storey under a heavy floating edge, installations
  { const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([su, sv]) => { const l = q.map(([u, v]) => [u * su, v * sv]); return su * sv > 0 ? [...l].reverse() : l; }), pts = T.pts(ring); M.poly(pts.map((p) => [...p, 95.2]), pts.map((p) => [p[0] / 4, p[1] / 4]), L.FLATROOF, DAK, {}); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; M.poly([[...b, 95.2], [...a, 95.2], [...a, zt], [...b, zt]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, BETON, { shade: .8 }); } if (!far) run(M, pts, [[0, zt], [-.5, zt]], L.PLAIN, LICHT, { closed: true, shade: 1 }); }
  prism(M, T.R(-6.6, -13, 6.6, 13), 95.2, 100.6, L.D4_GLAS, KOZIJN, { shade: .7 }); { const r = T.R(-8.7, -15, 8.7, 15); M.poly([...r].reverse().map((p) => [...p, 100.4]), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, SOFFIT, { shade: .5 }); met(L.CONCRETE, [3.6, 2.9], () => r.forEach((a, i) => wall(M, a, r[(i + 1) % 4], 100.4, 103.3, { layer: L.CONCRETE, col: LICHT }))); M.poly(r.map((p) => [...p, 103.2]), r.map((p) => [p[0] / 4, p[1] / 4]), L.FLATROOF, DAK, {}); }
  if (far) return;
  { const b = (u, v, hx, hy, h) => { const [x, y] = T(u, v); M.box(x, y, 103.2, hx, hy, h, L.PLAIN, [196, 196, 192], { rot: T.rot }); }; b(1.5, 8, 2.4, 1.2, .9); b(4.6, 8.4, .5, .5, .7); b(1, -4, 1.2, .8, .8); const [x, y] = T(-2, -10); M.frustum(x, y, 103.2, .06, 108.4, .03, 5, L.PLAIN, [200, 200, 198]); }
  // rooflights and planted patios in the low roof (their depth is not modelled)
  for (const [x0, y0, x1, y1, soort] of [[1801, -1273.4, 1808, -1262.6, 1], [1803.7, -1284.7, 1808, -1275.3, 0], [1836.6, -1285.1, 1843.2, -1274.5, 1], [1836.4, -1272, 1841.6, -1265, 0]]) { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z = soort ? 16.1 : 16; r.forEach((a, i) => wall(M, a, r[(i + 1) % 4], 15.4, z, { layer: L.PLAIN, col: WIT })); M.poly(r.map((p) => [...p, z - .05]), [[0, 0], [2, 0], [2, 3], [0, 3]], soort ? L.D4_GLAS : L.GRASS, soort ? [190, 194, 196] : [86, 104, 58], {}); }
  // terrace of the restaurant with planters, and the glass bridge to the wing of 1994
  { const t = [[1855.3, -1290.4], [1870.7, -1290], [1871.6, -1259.6], [1856.2, -1259.8]]; t.forEach((a, i) => i < 3 && wall(M, a, t[(i + 1) % 4], 5.74, 7.12, { layer: L.CONCRETE, col: LICHT })); M.poly(t.map((p) => [...p, 7.12]), t.map((p) => [p[0] / 3, p[1] / 3]), L.CONCRETE, [186, 182, 172], {}); M.poly([...t].reverse().map((p) => [...p, 5.74]), t.map((p) => [p[0] / 6, p[1] / 6]), L.PLAIN, [96, 92, 88], { shade: .6 });
    for (const [x, y, hx, hy] of [[1861.6, -1264, 2.6, 1.8], [1865.8, -1273, 1.9, 5.4], [1864, -1286.6, 5.2, 1.7]]) M.box(x, y, 7.12, hx, hy, .03, L.PLAIN, [176, 74, 74], { rot: T.rot }); M.box(1861, -1275.8, 7.12, 1.7, 4, .55, L.PLAIN, BETON, { rot: T.rot, tl: L.GRASS, tc: [98, 116, 62] }); for (const [x, y] of [[1864, -1263.6], [1866, -1270], [1866, -1277], [1862, -1286.5], [1867, -1286.5]]) { M.frustum(x, y, 7.1, .04, 9.5, .04, 5, L.PLAIN, [150, 150, 150]); M.frustum(x, y, 9.3, 1.6, 9.9, 0, 8, L.PLAIN, [206, 84, 78]); M.frustum(x, y, 7.1, .45, 7.85, .45, 8, L.PLAIN, [230, 230, 226], { cap: true }); } hek(M, [[1855.4, -1290.2], [1870.5, -1289.8], [1871.4, -1259.8]], 7.12, 1, 'buis', [168, 168, 162], { palen: 3 });
    for (const [x, y] of [[1859, -1288.4], [1869, -1288.2], [1869.6, -1275], [1870, -1262]]) M.box(x, y, 2.1, .4, .4, 3.66, L.PLAIN, [150, 146, 138], { top: false }); }
  brug(M, [1855.6, -1259.6], [1886.4, -1260], 3.2, 6.9, 10);
  for (const u of [100, 118, 136]) for (const v of [D + 3.2, -3]) { const [x, y] = F(u, v); bollamp(M, x, y, api.H(x, y), 6.6); }
  { const a = F(118, -9.5), b = F(124, -9.5), pl = plane(a, b), z = 2.4, w = pl.W, p = (u, zz, d) => pl.P(u, zz, d); M.poly([p(0, z, 0), p(w, z, 0), p(w, 6.4, -6), p(0, 6.4, -6)], [[0, 0], [2, 0], [2, 2.4], [0, 2.4]], L.STONE, [150, 146, 138], {}); M.poly([p(w, z, 0), p(w, z, -6), p(w, 6.4, -6)], [[0, 0], [2, 0], [2, 1.4]], L.STONE, [140, 136, 128], { shade: .8 }); M.poly([p(0, z, -6), p(0, z, 0), p(0, 6.4, -6)], [[0, 0], [2, 0], [0, 1.4]], L.STONE, [140, 136, 128], { shade: .8 }); M.poly([p(w, z, -6), p(0, z, -6), p(0, 6.4, -6), p(w, 6.4, -6)], [[0, 0], [2, 0], [2, 1.4], [0, 1.4]], L.STONE, [140, 136, 128], { shade: .8 }); } // leaning slab of natural stone on the lake side (place estimated from a photo)
}
/** Glazed footbridge from a to b (south side line), w wide. */
function brug(M, a, b, w, z0, z1) { const pl = plane(a, b), W = pl.W; slab(M, pl, 0, W, z0 - .35, z0, 0, [150, 150, 148], L.PLAIN, { back: -w, rug: true, ends: false }); slab(M, pl, 0, W, z1 - .3, z1, .15, [120, 122, 124], L.PLAIN, { back: -w - .15, rug: true, ends: false }); flat(M, pl, [[0, z0], [W, z0], [W, z1 - .3], [0, z1 - .3]], 0, L.D4_GLAS, [96, 98, 100], { uv: [Math.round(W / 5), 1] }); const q = plane(b, a); flat(M, q, [[0, z0], [W, z0], [W, z1 - .3], [0, z1 - .3]], w, L.D4_GLAS, [96, 98, 100], { uv: [Math.round(W / 5), 1] }); for (let u = 6; u < W; u += 9) { const [x, y] = pl.P(u, 0, -w / 2); M.frustum(x, y, 1, .28, z0 - .3, .28, 8, L.PLAIN, [160, 158, 152]); } }

/** Wing of 1994: white panels with rows of small windows floating over a glass storey, sheds on the roof, dark leaning roof over the north end, glass stair towers. */
function vleugel94(M, api) {
  const far = api.far, V = kader(1886.05, -1268.4, 1.68), S = [232, 231, 226], PAN = [222, 221, 214], G = [92, 98, 104]; // u 0..20.4 to the east, v 0..84 to the north
  const R = V.R(0, 2, 20.4, 82); for (const [i, n] of [[1, 20], [3, 20]]) { const a = R[i], b = R[(i + 1) % 4], pl = plane(a, b), W = pl.W; // long sides
    flat(M, pl, [[0, 2], [W, 2], [W, 6.4], [0, 6.4]], -1.8, L.D4_GLAS, G, { uv: [n, 1.2], shade: .8 }); if (far) { flat(M, pl, [[0, 6.2], [W, 6.2], [W, 17], [0, 17]], .6, L.OFFICE, PAN, { uv: [n * 1.5, 4] }); continue; }
    M.poly([pl.P(0, 6.2, -1.8), pl.P(W, 6.2, -1.8), pl.P(W, 6.2, .6), pl.P(0, 6.2, .6)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [150, 150, 146], { shade: .6 });
    const holes = []; for (let k = 0; k < 4; k++) for (let j = 0; j < n * 2; j++) holes.push({ u: (j + .5) * (W - 2) / (n * 2) + 1, z: 7.5 + k * 2.55, w: 1, h: .62, vlak: true, p: L.WIN_ONE, pc: [70, 72, 76], shade: .8 });
    wall(M, pl.P(0, 0, .6).slice(0, 2), pl.P(W, 0, .6).slice(0, 2), 6.2, 17.05, { layer: L.PLAIN, col: PAN, holes }); for (let j = 0; j <= n * 2; j++) { const u = 1 + j * (W - 2) / (n * 2); slab(M, pl, u - .07, u + .07, 6.2, 17.3, .95, S, L.PLAIN, { back: .6, nobot: true }); } // upright ribs
    for (const u of [0, W]) { const f = [pl.P(u, 6.2, .6), pl.P(u, 6.2, 0), pl.P(u, 17.05, 0), pl.P(u, 17.05, .6)]; M.poly(u ? f : f.reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, S, { shade: .9 }); }
    for (let j = 0; j <= 10; j++) { const [x, y] = pl.P(1 + j * (W - 2) / 10, 0, -.7); M.frustum(x, y, 1.5, .24, 6.2, .24, 8, L.PLAIN, [206, 204, 198]); } }
  for (const i of [0, 2]) { const a = R[i], b = R[(i + 1) % 4], pl = plane(a, b), W = pl.W; flat(M, pl, [[0, 2], [W, 2], [W, 16.9], [0, 16.9]], 0, L.D4_GLAS, G, { uv: [5, 4.4], shade: .86 }); if (far) continue; for (const u of [0, W - 2.2]) slab(M, pl, u, u + 2.2, 1.6, 17.1, 1.2, S, L.PLAIN, { nobot: true }); if (i === 2) for (const u of [5.6, 14]) { const [x, y] = pl.P(u, 0, 2.6); M.frustum(x, y, 5.2, 2.1, 16.6, 2.1, 12, L.D4_GLAS, [84, 90, 96], { s: .3 }); M.frustum(x, y, 16.6, 2.3, 16.9, 2.3, 12, L.PLAIN, [96, 98, 100], { cap: true }); M.frustum(x, y, .6, .4, 5.2, .4, 8, L.PLAIN, [150, 150, 148]); } } // stair towers stand in the water on one leg
  M.poly(R.map((p) => [...p, 16.95]), R.map((p) => [p[0] / 4, p[1] / 4]), L.FLATROOF, [150, 146, 138], {});
  // block with the leaning roof at the north end, over the whole width
  { const z = (v) => 20.1 + (v - 56) * (22 - 20.1) / 24, b = V.R(2, 57, 18.4, 80); b.forEach((a, i) => { const c = b[(i + 1) % 4], v = [57, 57, 80, 80]; M.poly([[...a, 16.9], [...c, 16.9], [...c, z(v[(i + 1) % 4]) - .3], [...a, z(v[i]) - .3]], [[0, 0], [5, 0], [5, 1], [0, 1]], L.D4_GLAS, [78, 84, 90], { shade: .86 }); });
    const r = V.R(.6, 56, 20.2, 83.4), zz = [56, 56, 83.4, 83.4].map(z); M.poly(r.map((p, i) => [...p, zz[i]]), r.map((p) => [p[0] / 3, p[1] / 3]), L.LEAD, [216, 217, 214], {}); M.poly([...r].map((p, i) => [...p, zz[i] - .4]).reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [70, 72, 74], { shade: .7 }); r.forEach((a, i) => { const j = (i + 1) % 4; M.poly([[...a, zz[i] - .4], [...r[j], zz[j] - .4], [...r[j], zz[j]], [...a, zz[i]]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [62, 66, 68], {}); }); }
  if (far) return; for (let k = 0; k < 11; k++) { const v = 9.8 + k * 3.98, p = V(5.6, v), q = V(14.4, v), r = V(14.4, v + 3.8), s = V(5.6, v + 3.8); roof(M, [[...p, 17.6], [...q, 17.6], [...r, 19.75], [...s, 19.75]], L.D4_GLAS, [60, 70, 92]); M.poly([[...r, 16.95], [...s, 16.95], [...s, 19.75], [...r, 19.75]], [[0, 0], [3, 0], [3, 1], [0, 1]], L.PLAIN, [206, 206, 202], { shade: .9 }); for (const [a, b] of [[q, r], [s, p]]) M.poly(a === q ? [[...q, 16.95], [...r, 16.95], [...r, 19.75], [...q, 17.6]] : [[...s, 16.95], [...p, 16.95], [...p, 17.6], [...s, 19.75]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [196, 196, 192], { shade: .85 }); } // sheds with solar panels
}

const strook = (u0, v0, u1, v1) => F.R(u0, v0, u1, v1);
export default [
  { id: 'd4-provinciehuis', naam: 'Provinciehuis Noord-Brabant', soort: 'gebouw', bag: '0796100000239857', at: [1745, -1275], build: laag, open: [strook(-7.5, -.5, 15.4, D + .5), strook(15, -.5, W + .5, 16.4), strook(15, D - 16.4, W + .5, D + .5), strook(W - 15.4, 0, W + .5, D), [[1855, -1291], [1871, -1291], [1872, -1255], [1855.5, -1255]]] },
  { id: 'd4-provinciehuis-toren', at: [1822.2, -1273.6], build: toren },
  { id: 'd4-provinciehuis-1994', bag: '0796100000277104', build: vleugel94 },
];
