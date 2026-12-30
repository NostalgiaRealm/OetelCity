// Smaller repairs in Paleiskwartier and West:
//  - the saw-tooth roof lights of the school at the Onderwijsboulevard (-1277, -130). The 3D model has them right (10 to 12 m NAP), but the laser went through the glass and saw the sunken floor of the hall (3.2 m NAP) under all of them.
//    That makes every slope a "spike" for pieken() in tools/lib/buildings.mjs, which pulls such faces down: the ragged pieces. Drawn here on top of those, all of glass, measures from the 3D model.
//  - the hotel at Boschveldweg 15 (2025), which was not there yet at the laser flight. Outline: building register. Roof, solar panels and height (14 m, from the lean of the photo): aerial photo of 2026. Fronts estimated: no picture found.
//  - two halls, Rietveldenweg 18 and Koenendelseweg 23. Outline: register; roofs and height of the first (11 m, from its shadow): aerial photo of 2026. Fronts estimated.
import { L, flat, glas, kader, kist, max, min, omtrek, plane, platdak, round, ruit, slab, vlak, wall, zon } from './j1-kit.mjs';

// ---- roof lights: every ridge runs from west to east; the slope faces south, the glass faces north
const RUG = [118, 121.9, 125.7, 129.6, 133.6, 137.7, 141.3, 145.1], WIT = [226, 228, 226], RUIT = [L.D2_GLAS, [78, 82, 86]], xw = (y) => -1288.9 + (y - 113) * .2635, xo = (y) => -1277.6 + (y - 109.9) * .2635;
function zaagtand(M, api) {
  const Z = 10.05, R = 11.95, D = 7.2, q = (y, z) => [[xw(y), y, z], [xo(y), y, z]], vier = (a, b, layer, col, o = {}) => M.poly([a[0], a[1], b[1], b[0]], [[0, 0], [3, 0], [3, .5], [0, .5]], layer, col, o), zij = (l) => { for (const [f, k] of [[xw, 1], [xo, -1]]) { const p = l.map(([y, z]) => [f(y), y, z]); M.poly(k > 0 ? p.reverse() : p, p.map(([, y, z]) => [y / 3, z / 3]), L.PLAIN, WIT, { shade: .92 }); } };
  const A = [-1277.6, 109.9], W0 = [-1288.9, 113], N0 = [-1267.75, 147.3], N1 = [-1279.1, 150.2]; M.poly([[...W0, Z], [...A, Z], ...[q(115.7, Z)[1], q(115.7, Z)[0]]], [[0, 0], [3, 0], [3, 1], [0, 1]], ...RUIT, {}); zij([[109.9, D], [115.7, D], [115.7, Z], [109.9, Z]]);
  RUG.forEach((y, i) => { const v = i ? y - 2.35 : 115.7, n = RUG[i + 1] ? RUG[i + 1] - 2.35 : 147.3; vier(q(v, Z), q(y, R), ...RUIT); M.poly([q(y, Z)[1], q(y, Z)[0], q(y, R)[0], q(y, R)[1]], [[0, 0], [2.4, 0], [2.4, .4], [0, .4]], L.D2_GLAS, [92, 98, 102], {}); vier(q(y, Z), q(n, Z), ...RUIT); zij([[v, D], [n, D], [n, Z], [y, Z], [y, R], [v, Z]]); const m = (xw(y) + xo(y)) / 2; if (!api.far) M.box(m, y - .12, R - .28, (xo(y) - xw(y)) / 2 + .15, .22, .36, L.PLAIN, WIT, { rot: 0 }); });
  M.poly([[xw(147.3), 147.3, Z], [xo(147.3), 147.3, Z], [...N0, Z], [...N1, Z]], [[0, 0], [3, 0], [3, 1], [0, 1]], ...RUIT, {}); wall(M, N0, N1, D, Z + .3, { layer: L.PLAIN, col: WIT }); wall(M, N1, [xw(147.3), 147.3], D, Z, { layer: L.PLAIN, col: WIT });
  // glass end towards the yard
  const pl = plane(W0, A), g = min(api.H(...W0), api.H(...A)); glas(M, W0, A, g + .1, Z - .35, { onder: g - .5, d: .06, col: [84, 90, 94] }); slab(M, pl, -.1, pl.W + .1, Z - .4, Z + .15, .12, WIT, L.PLAIN, { back: -.3 }); if (!api.far) for (let i = 0; i <= 5; i++) { const u = pl.W * i / 5; slab(M, pl, max(0, u - .09), min(pl.W, u + .09), g, Z - .4, .14, WIT, L.PLAIN, { nobot: true, notop: true }); }
}

// ---- hotel: a block of five storeys on the street with a long wing into the yard
const H = kader(-560.2, 219.7, -13.7), HP = (u, v) => H(u, v), BAKSTEEN = [122, 96, 84], ANTR = [72, 72, 74], GRIND = [L.FLATROOF, [186, 178, 160]];
function hotel(M, api) {
  const far = api.far, g = api.H(...HP(6, -1)), T1 = g + 14, V = 2.75, Z = (k) => g + .2 + (k ? .45 : 0) + k * V, p = [[0, 0], [12.7, 0], [12.7, 8.9], [6.3, 8.9], [6.3, 20.4], [0, 20.4]].map((q) => HP(...q));
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], pl = plane(a, b), z = min(api.H(...a), api.H(...b)) - .5; if (far) { flat(M, pl, [[0, z], [pl.W, z], [pl.W, T1], [0, T1]], 0, L.OFFICE, BAKSTEEN, { uv: [max(1, round(pl.W / 3.2)), 5], shade: .97 }); continue; }
    wall(M, a, b, z, T1, { layer: L.BRICK, col: BAKSTEEN, g }); if (i === 4 || i === 5) continue; // the long west side and the end stand against the neighbours
    const n = i === 0 ? 3 : max(1, round(pl.W / 3.6)), q = pl.W / n; for (let k = i ? 0 : 1; k < 5; k++) for (let j = 0; j < n; j++) { const u = (j + .5) * q; if (i === 0) { ruit(M, pl, u, Z(k) + .1, 2.3, 2.3, ANTR, L.D4_BAND, [.5, 1]); slab(M, pl, u - 1.25, u + 1.25, Z(k) - .02, Z(k) + .08, .22, ANTR, L.PLAIN, {}); flat(M, pl, [[u - 1.2, Z(k) + .08], [u + 1.2, Z(k) + .08], [u + 1.2, Z(k) + 1.05], [u - 1.2, Z(k) + 1.05]], .2, L.D4_SPIJL, ANTR, { uv: [2, 1], shade: 1 }); } else ruit(M, pl, u, Z(k) + .55, 1.3, 1.75, ANTR); }
    if (i === 0) { glas(M, HP(.8, 0), HP(11.9, 0), Z(0), Z(0) + 2.7, { onder: z, d: .03, col: [70, 74, 76] }); slab(M, pl, 0, pl.W, Z(0) + 2.72, Z(0) + 3, .1, ANTR, L.PLAIN, { ends: false }); } }
  platdak(M, api, p, T1, { dak: GRIND, rand: .4, col: ANTR, over: .06 }); platdak(M, api, [[0, 20.4], [6.3, 20.4], [6.3, 25], [0, 24.6]].map((q) => HP(...q)), g + 10.6, { dak: [L.PLAIN, [116, 122, 134]], rand: .12, col: ANTR }); wall(M, HP(6.3, 20.4), HP(6.3, 25), g - .5, g + 10.6, { layer: L.BRICK, col: BAKSTEEN }); wall(M, HP(6.3, 25), HP(0, 24.6), g - .5, g + 10.6, { layer: L.BRICK, col: BAKSTEEN }); wall(M, HP(0, 24.6), HP(0, 20.4), g - .5, g + 10.6, { layer: L.BRICK, col: BAKSTEEN }); if (far) return;
  const z = T1 - .4; for (const [u0, v0, u1, v1] of [[1.5, 5.6, 2.7, 17], [3.1, 5.4, 4.3, 18.6], [4.5, 5.8, 5.6, 18.8], [.9, 2, 3.4, 4], [4.2, 1.4, 7.4, 4.2], [2.6, .7, 9.2, 1.7]]) zon(M, H, u0, v0, u1, v1, z + .25); kist(M, H, 5.9, 5.8, 7.4, 7, z, z + 1.1, L.PLAIN, WIT); kist(M, H, 9.4, 4.6, 11.8, 6.8, z, z + 1.6, L.PLAIN, ANTR); kist(M, H, 10.3, 1.4, 11.6, 2.8, z, z + .6, L.PLAIN, ANTR);
}

// ---- halls of metal panels with a white roof
const xy = (l) => l.map(([x, zz]) => [x, -zz]), HAL1 = xy([[-1537.1, -851.7], [-1467.1, -798.5], [-1415.7, -833.4], [-1501.3, -896.9]]), HAL2 = xy([[-1891.8, -930.3], [-1802.8, -862.4], [-1778.6, -893.9], [-1745.5, -937.2], [-1823.7, -996.9], [-1856.7, -953.7], [-1867.6, -962]]);
const DAKWIT = [L.FLATROOF, [232, 232, 230]], PLAAT = [198, 202, 204], ONDER = [92, 98, 104];
/** deuren: per wall [from, to, step] for loading doors; ramen: walls with a strip of office windows. */
const hal = (ring, h, { deuren = {}, ramen = {}, licht = [], pv = [] }) => (M, api) => { const far = api.far, n = ring.length, top = max(...ring.map((p) => api.H(...p))) + h; ring.forEach((a, i) => { const b = ring[(i + 1) % n], pl = plane(a, b), g = min(api.H(...a), api.H(...b)); wall(M, a, b, g - .5, top, { layer: far ? L.PLAIN : L.PANEEL, col: PLAAT }); if (far) return; slab(M, pl, 0, pl.W, g - .4, g + 1.1, .06, ONDER, L.CONCRETE, { back: 0, ends: false, nobot: true }); slab(M, pl, 0, pl.W, top - .9, top + .02, .08, WIT, L.PLAIN, { back: 0, ends: false });
    if (deuren[i]) { const [u0, u1, st] = deuren[i]; for (let u = u0; u < min(u1, pl.W - 2); u += st) { flat(M, pl, [[u - 1.6, g + 1.1], [u + 1.6, g + 1.1], [u + 1.6, g + 4.3], [u - 1.6, g + 4.3]], .1, L.D2_LAMEL, [168, 172, 176], { uv: [1, 2], shade: 1 }); slab(M, pl, u - 1.9, u + 1.9, g + 4.3, g + 4.7, .7, ONDER, L.PLAIN, {}); } }
    if (ramen[i]) { const [u0, u1] = ramen[i]; for (const z of [g + 1.4, g + 5]) flat(M, pl, [[u0, z], [u1, z], [u1, z + 1.7], [u0, z + 1.7]], .1, L.D2_GLAS, [70, 74, 78], { uv: [round((u1 - u0) / 6), .25], shade: 1 }); } });
  platdak(M, api, ring, top, { dak: DAKWIT, rand: .3, col: WIT, over: .1 }); if (far) return; for (const [x, zz, l, b, deg] of licht) { const T = kader(x, -zz, deg); kist(M, T, -l / 2, -b / 2, l / 2, b / 2, top - .3, top + .35, L.PLAIN, [190, 198, 206]); } for (const [x, zz, u, v, deg] of pv) zon(M, kader(x, -zz, deg), 0, 0, u, v, top + .1); };
const p1 = (px, py) => [-1551 + px * .15556, -933 + py * .15556 + 1], p2 = (px, py) => [-1887 + px * .16667, -1015 + py * .16667 + 1];
const hal1 = hal(HAL1, 11, { deuren: { 2: [8, 60, 6.5] }, ramen: { 2: [72, 102], 3: [4, 22] }, licht: [[270, 369], [388, 410], [484, 483], [588, 563], [682, 635], [295, 532], [390, 604], [496, 684], [588, 754]].map((q) => [...p1(...q), 12, 1.7, 52]) });
const hal2 = hal(HAL2, 10.5, { deuren: { 0: [12, 60, 7] }, ramen: { 0: [72, 104], 1: [3, 27] }, licht: [[140, 515], [249, 598], [358, 683], [468, 766]].map((q) => [...p2(...q), 14, 1.6, -37.5]), pv: [[...p2(232, 675), 28, 7, -37.5]] });

const recht = (T, l) => omtrek(T, l), vorm = (ring) => ring.map(([x, y]) => [x, +(-y).toFixed(2)]);
export const VORM = { '0796100001043329': [{ ring: recht(H, [[0, 0], [12.7, 0], [12.7, 8.9], [0, 8.9]]), h: 14 }, { ring: recht(H, [[0, 8.9], [6.3, 8.9], [6.3, 20.4], [0, 20.4]]), h: 14 }, { ring: recht(H, [[0, 20.4], [6.3, 20.4], [6.3, 25], [0, 24.6]]), h: 10.6 }],
  '0796100001054819': [{ ring: vorm(HAL1), h: 11 }], '0796100001055986': [{ ring: vorm(HAL2), h: 10.5 }] };
export default [{ id: 'j1-daklichten', at: [-1278, 130], build: zaagtand }, { id: 'j1-hotel-boschveldweg', bag: '0796100001043329', build: hotel }, { id: 'j1-hal-rietveldenweg', bag: '0796100001054819', build: hal1 }, { id: 'j1-hal-koenendelseweg', bag: '0796100001055986', build: hal2 }];
