// Shopping centre Helftheuvelpassage: the high covered passages above the shops, the flat with thirteen storeys on the north-east corner and the glass dome of the mosque in the Zandveldstraat.
// MEASURED (laser grid turned to the direction of the centre): place, width and height of every arm (roof 9.6, 10.9 and 9.05 m NAP, floor 2.9), skylights, footprint and steps of the tower, dome. FROM AN INSIDE PHOTO: white ceiling,
// glass strip above the shops, round columns, glass wall at the ends. INVENTED: division of the fronts of the tower and its balconies, letters above the entrances (street name, no logo).
import { L, plaat, stapel, platdak, wall, plane, flat, voet, kader, kolom, bol, assen, prism, hek } from './d4-kit.mjs';
import { strook, tekst, tekstW, balk, glas } from './d7-kit.mjs';
const T = kader(-2534.3, 618.3, 49.15), WIT = [238, 237, 231], RAND = [206, 206, 200], DAK = [74, 74, 76], ANT = [62, 66, 70], VL = 2.9;
/** Arm of the passage: roof slab with white underside, glass strips on the sides that rise above the shops (zij: [south, east, north, west]). */
function arm(M, api, r, top, zij, onder = 7.35, lang = null) {
  const q = T.R(...r), rr = q; if (api.far) { prism(M, rr, onder, top, L.PLAIN, RAND, { cap: L.FLATROOF, cc: DAK }); return; }
  plaat(M, rr, top - .34, top, L.PLAIN, RAND, { boven: [L.FLATROOF, DAK], onder: WIT, os: .95 });
  zij.forEach((z, i) => { if (!z) return; const a = rr[i], b = rr[(i + 1) % 4], pl = plane(a, b), pr = plane(b, a), z0 = z === true ? onder : z; for (const p of [pl, pr]) strook(M, p, .1, p.W - .1, z0, top - .34, { p: 2.4, d: -.12, post: WIT, glas: [156, 172, 180], w: .09 }); });
}
/** Skylight on the roof: u, v = middle, half length and half width. */
const licht = (M, u, v, a, b, z, far) => { const r = T.R(u - a, v - b, u + a, v + b); prism(M, r, z, z + .32, L.PLAIN, [226, 226, 222]); const k = T.R(u - a + .15, v - b + .15, u + a - .15, v + b - .15); M.poly(k.map((p) => [...p, z + .34]), [[0, 0], [Math.max(1, a), 0], [Math.max(1, a), Math.max(1, b)], [0, Math.max(1, b)]], L.WIN_ONE, [196, 208, 212], {}); if (!far) prism(M, r, z + .3, z + .34, L.PLAIN, [226, 226, 222], { cap: undefined }); };
/** Entrance: two columns, beam with the street name, glass above it. a-b = opening, seen from outside. */
function poort(M, api, a, b, top, h = .4) {
  const pl = plane(a, b), gr = Math.min(api.H(...a), api.H(...b)); balk(M, pl.P(-.25, top - .95, .1), pl.P(pl.W + .25, top - .95, .1), .5, 1.1, ANT, { ends: true }); if (api.far) return;
  for (const u of [.15, pl.W - .15]) kolom(M, ...pl.P(u, 0, .1).slice(0, 2), gr - .3, top - 1, .2, WIT, { n: 10 });
  const w = tekstW('HELFTHEUVELPASSAGE', h), k = Math.min(h, h * (pl.W - .5) / w); tekst(M, pl, 'HELFTHEUVELPASSAGE', pl.W / 2, top - 1.0 - k * .1, k, [240, 238, 230], { d: .42 });
  strook(M, pl, .1, pl.W - .1, gr + 3.35, top - 1.5, { p: 1.5, d: 0, post: ANT, glas: [150, 168, 178], w: .08 });
}
function west(M, api) {
  arm(M, api, [2.3, 49.5, 60, 56.7], 9.6, [true, false, true, false]); arm(M, api, [-12.2, -2.8, 2.3, 57], 10.9, [false, 9.7, true, true], 7.7); arm(M, api, [-11.2, -42, -4.8, -2.8], 9.05, [false, 7.95, false, 7.8], 7.8);
  for (const [v0, v1] of [[7.5, 17.6], [19.8, 34], [38, 50.5]]) licht(M, -5, (v0 + v1) / 2, 2.2, (v1 - v0) / 2, 10.9, api.far); for (const u of [14, 36, 57]) licht(M, u, 53, 1.1, 1.1, 9.6, api.far);
  poort(M, api, T(-11.2, -42), T(-4.8, -42), 9.05, .42); if (api.far) return; for (const v of [6, 14, 22, 30, 38, 46]) for (const u of [-10.6, .9]) kolom(M, ...T(u, v), VL - .2, 10.6, .19, WIT, { n: 10 });
}
function oost(M, api) {
  arm(M, api, [2.3, -2.8, 84, 4.7], 9.6, [true, false, true, false]); arm(M, api, [84, -2.8, 166.5, 4.7], 9.6, [true, false, true, false]); for (const u of [20, 50, 80, 108, 132, 157]) licht(M, u, 1, 1.1, 1.1, 9.6, api.far);
  poort(M, api, T(166.5, -2.8), T(166.5, 4.7), 9.6, .46);
}
function noord(M, api) { arm(M, api, [60, 49.5, 117.5, 56.7], 9.6, [true, false, true, false]); arm(M, api, [123.5, 41.5, 137, 54], 9.6, [true, true, true, true], 7.5); arm(M, api, [128, 60, 140.5, 97], 10.85, [true, true, false, true], 7.4); for (const u of [79, 100]) licht(M, u, 53, 1.1, 1.1, 9.6, api.far); licht(M, 134, 80, 1.2, 1.2, 10.85, api.far); poort(M, api, T(140.5, 97), T(128, 97), 10.85, .5); }
// ---- tower on its low building with shops
function toren(M, api) {
  const r = voet(api.b), top = 7.6, ST = [146, 112, 90], BE = [214, 207, 192];
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], pl = plane(a, b), m = pl.P(pl.W / 2, 0, 2.5), gang = api.dsm(m[0], m[1]) > 8.8 || api.dsm(...pl.P(pl.W / 2, 0, 4).slice(0, 2)) > 8.8, g = Math.min(api.H(...a), api.H(...b)); wall(M, a, b, g - .5, top, { layer: L.BRICK_MODERN, col: ST, g }); if (pl.W < 2.5) return;
    if (gang) { const n = Math.max(1, Math.round((pl.W - .6) / 4.2)), w = (pl.W - .6) / n; for (let k = 0; k < n; k++) flat(M, pl, [[.3 + k * w, g + .03], [.3 + (k + 1) * w, g + .03], [.3 + (k + 1) * w, g + 3.1], [.3 + k * w, g + 3.1]], .04, k % 3 === 1 ? L.SHOP_DOOR : L.SHOP, [[72, 78, 84], [150, 60, 46], [66, 92, 74], [206, 200, 186]][(k + i) % 4], { uv: 'one' }); balk(M, pl.P(0, g + 3.35, .1), pl.P(pl.W, g + 3.35, .1), .24, .5, BE, { ends: true }); }
    else if (!api.far && pl.W > 7) { const n = Math.floor(pl.W / 6); for (let k = 0; k < n; k++) { const u = (k + .5) * pl.W / n, h = k % 4 === 2; flat(M, pl, h ? [[u - 1.4, g + .05], [u + 1.4, g + .05], [u + 1.4, g + 2.9], [u - 1.4, g + 2.9]] : [[u - 1.8, g + 1], [u + 1.8, g + 1], [u + 1.8, g + 3], [u - 1.8, g + 3]], .03, h ? L.OVERHEAD : L.K_RAAM, [214, 212, 204], { uv: 'one' }); } } });
  platdak(M, api, r, top, { dak: [L.FLATROOF, [92, 92, 92]], rand: .3, col: RAND });
  const f0 = top + .15, v = 2.88, uit = { muur: [L.BRICK_MODERN, ST], v, f0 }, K = { p: L.R_BREED, pc: [228, 226, 218] };
  const lang = (W, voor) => voor ? { ...uit, ramen: Array.from({ length: 6 }, (_, k) => [1 + k * 6.2, 4.6 + k * 6.2, .85, 1.55, { p: L.D4_BAND, pc: [226, 224, 216], n: 1 }]), balkons: Array.from({ length: 6 }, (_, k) => [.7 + k * 6.2, 5.4 + k * 6.2, 1.35, { soort: 'dicht', h: 1, col: k % 2 ? BE : [196, 188, 172], plaat: [190, 186, 176] }]) } : { ...uit, balkons: [[1, W - 1, 1.5, { soort: 'dicht', h: 1.05, col: BE, plaat: [190, 186, 176] }]], ramen: Array.from({ length: 11 }, (_, k) => [1.6 + k * 3.3, 4.3 + k * 3.3, .1, 2.3, { p: L.D4_GALERIJ, pc: [226, 224, 216], n: 1 }]) };
  for (const [u0, v0, u1, v1, z0, z1] of [[123.5, 10.4, 141.5, 26.8, top, 37.4], [141.5, 10.4, 161.6, 26.8, top, 40.3]]) { const c = T.R(u0, v0, u1, v1), W = u1 - u0, s = (h) => { const q = lang(W, h); return { ...q, ramen: q.ramen.filter((x) => x[1] < W - .4), balkons: q.balkons.filter((x) => x[1] < W + .1) }; }; stapel(M, api, c[0], c[1], z0, z1, s(true)); stapel(M, api, c[2], c[3], z0, z1, s(false)); if (u0 > 130) { stapel(M, api, c[1], c[2], z0, z1, { ...uit, ramen: [[6.6, 9.8, .9, 1.4, K]] }); wall(M, c[3], c[0], 37.4, z1, { layer: L.BRICK_MODERN, col: ST }); } else stapel(M, api, c[3], c[0], z0, z1, { ...uit, ramen: [[3, 5, .9, 1.4, K], [11, 13, .9, 1.4, K]] }); platdak(M, api, c, z1, { rand: .3, col: BE }); }
  const op = T.R(151, 12.5, 157, 24.5); prism(M, op, 40.3, 42, L.PANEEL, [178, 180, 178], { cap: L.FLATROOF, cc: [110, 110, 108] });
}
// ---- mosque: glass dome on the flat roof and the white canopy along the entrance side (building itself from the register)
function koepel(M, api) {
  const Q = kader(-2383, 572, -39), [x, y] = Q(12, -8), z = 14.1; M.frustum(x, y, z - .1, 4.6, z + .5, 4.6, 12, L.PLAIN, [236, 236, 232], { cap: true }); const n = 12, P = (r, h, k) => [x + r * Math.cos(k * Math.PI * 2 / n), y + r * Math.sin(k * Math.PI * 2 / n), z + h], S = [[4.3, .5], [3.7, 1.35], [2.3, 2.05], [.5, 2.4]];
  for (let j = 0; j + 1 < S.length; j++) for (let k = 0; k < n; k++) M.poly([P(S[j][0], S[j][1], k), P(S[j][0], S[j][1], k + 1), P(S[j + 1][0], S[j + 1][1], k + 1), P(S[j + 1][0], S[j + 1][1], k)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.WIN_ONE, [150, 186, 206], {}); M.poly(Array.from({ length: n }, (_, k) => P(.5, 2.4, k)), Array(n).fill([0, 0]), L.PLAIN, [230, 232, 230], {});
  const A = [-2383.5, 584.2], B = [-2357, 565.3], pl = plane(A, B), g = api.H(...A); for (let k = 0; k < 6; k++) { const u0 = k * pl.W / 6, u1 = (k + 1) * pl.W / 6, a = [pl.P(u0, 0, -.2), pl.P(u1, 0, -.2), pl.P(u1, 0, -4.7), pl.P(u0, 0, -4.7)].map((p) => p.slice(0, 2)), m = pl.P((u0 + u1) / 2, g + 4, -2.45), z1 = g + 3.05; a.forEach((p, i) => { const q = a[(i + 1) % 4]; for (const t of [[[...p, z1], [...q, z1], m], [[...q, z1], [...p, z1], m]]) M.poly(t, [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [240, 240, 236], {}); }); if (!api.far) for (const p of [a[0], a[3]]) M.box(...p, g - .1, .05, .05, z1 - g + .1, L.PLAIN, [214, 214, 210], { top: false }); }
}
export default [
  { id: 'd3-helftheuvel-west', naam: 'Winkelcentrum Helftheuvel', soort: 'gebouw', at: T(0, 15), build: west }, { id: 'd3-helftheuvel-oost', at: T(84, 1), build: oost }, { id: 'd3-helftheuvel-noord', at: T(105, 60), build: noord },
  { id: 'd3-helftheuvel-toren', bag: '0796100000248707', at: T(140, 18), build: toren }, { id: 'd3-moskee-koepel', naam: 'Moskee Zandveldstraat', soort: 'gebouw', at: [-2375, 570], build: koepel },
];
