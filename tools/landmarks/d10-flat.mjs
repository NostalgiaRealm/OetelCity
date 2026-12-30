// Hintham: slab of flats (1966) across the Jan Frankenstraat, with the passage for traffic (signs: 3.6 m) that the measured model closes.
// Measured: outline (BAG), height 13.2 m (3DBAG), place of the passage (road in the BGT, aerial photo 2025), brick fins 5.3 m apart on the west side, gallery on the east side (aerial photo).
// Estimated: height of the storeys, windows, doors, colours of the walls.
import { L, plane, wall, slab, flat, roof } from './d4-kit.mjs';

const A = [2598.6, 1103], B = [2587.5, 1177.3], C = [2597.9, 1178.9], D = [2609.1, 1104.2], Y0 = 1140.6, Y1 = 1147.4, WIT = [228, 225, 216], BR = [178, 134, 114], WAND = [196, 188, 174], KZ = [236, 233, 224], one = { uv: 'one' };
function flatgebouw(M, api) {
  const { far } = api, g = api.H(2611, 1145), Z = (h) => g + h, z0 = g - .6, w = plane(B, A), e = plane(D, C), uw = (y) => (B[1] - y) / (B[1] - A[1]) * w.W, ue = (y) => (y - D[1]) / (C[1] - D[1]) * e.W, W0 = uw(Y1), W1 = uw(Y0), E0 = ue(Y0), E1 = ue(Y1), p = (pl, u) => pl.P(u, 0).slice(0, 2), T = 13, V = [3.9, 6.85, 9.8];
  const muur = (a, b, za, zb, layer = L.BRICK, col = BR) => wall(M, a, b, za, zb, { layer, col, g, far });
  // ground floor in two halves with the passage between them, three storeys above it
  muur(B, p(w, W0), z0, Z(3.9)); muur(p(w, W1), A, z0, Z(3.9)); muur(D, p(e, E0), z0, Z(3.9)); muur(p(e, E1), C, z0, Z(3.9)); muur(p(w, W0), p(e, E1), z0, Z(3.75), L.CONCRETE, WAND); muur(p(e, E0), p(w, W1), z0, Z(3.75), L.CONCRETE, WAND);
  M.poly([p(e, E1), p(e, E0), p(w, W1), p(w, W0)].map((q) => [...q, Z(3.75)]), [[0, 0], [2, 0], [2, 3], [0, 3]], L.CONCRETE, WAND, { shade: .8 }); muur(p(w, W0), p(w, W1), Z(3.75), Z(3.9)); muur(p(e, E0), p(e, E1), Z(3.75), Z(3.9));
  muur(B, A, Z(3.9), Z(T), L.PLASTER, WAND); muur(D, C, Z(3.9), Z(T), L.PLASTER, WAND); muur(A, D, z0, Z(T), L.PLASTER, WIT); muur(C, B, z0, Z(T), L.PLASTER, WIT); roof(M, [A, D, C, B].map((q) => [...q, Z(T - .05)]), L.FLATROOF, [74, 74, 76]);
  for (const pl of [w, e, plane(A, D), plane(C, B)]) slab(M, pl, -.1, pl.W + .1, Z(T - .3), Z(T + .22), .12, WIT, L.PLAIN, { back: -.2 });
  // stairs and lift in a block against the north end (outline from the BAG, 14.3 m)
  const R = [[2590.7, 1178.2], [2601.2, 1179.4], [2600.6, 1183.2], [2590.1, 1181.4]]; for (const i of [1, 2, 3]) muur(R[i], R[(i + 1) % 4], z0, Z(14.3)); muur(R[0], R[1], Z(T), Z(14.3)); roof(M, R.map((q) => [...q, Z(14.3)]), L.FLATROOF, [90, 90, 90]);
  if (far) { for (const z of V) { slab(M, w, 0, w.W, Z(z - .2), Z(z + 1), 1.4, WIT, L.PLAIN); slab(M, e, 0, e.W, Z(z - .2), Z(z + 1), 1.3, WIT, L.PLAIN); } return; }
  const vak = (pl, u, z, b, h, layer, col, d = .03) => flat(M, pl, [[u - b / 2, Z(z)], [u + b / 2, Z(z)], [u + b / 2, Z(z + h)], [u - b / 2, Z(z + h)]], d, layer, col, one);
  // west: balconies between brick fins
  const n = 14, q = w.W / n; for (let i = 0; i <= n; i++) { const u = Math.min(w.W - .11, Math.max(.11, i * q)); slab(M, w, u - .11, u + .11, Z(3.7), Z(T + .1), 1.55, BR, L.BRICK); }
  for (let i = 0; i < n; i++) { const c = (i + .5) * q, s = i & 1 ? 1 : -1; for (const z of V) { slab(M, w, c - q / 2 + .11, c + q / 2 - .11, Z(z - .2), Z(z), 1.5, WIT, L.PLAIN); slab(M, w, c - q / 2 + .11, c + q / 2 - .11, Z(z), Z(z + .98), 1.5, WIT, L.PLAIN, { back: 1.42 }); vak(w, c + s * .75, z + .7, 2.9, 1.65, L.R_BREED, KZ); vak(w, c - s * 1.55, z + .05, .95, 2.3, L.D_GLAS, KZ); } if (c > W0 - 1.2 && c < W1 + 1.2) continue; vak(w, c - 1, .05, 1, 2.2, L.D_PLANK, [112, 122, 126]); vak(w, c + 1, 1.5, 1.4, .8, L.WIN_ONE, KZ); }
  // east: gallery with front doors
  for (const z of V) { slab(M, e, 0, e.W, Z(z - .2), Z(z), 1.35, WIT, L.PLAIN); slab(M, e, 0, e.W, Z(z), Z(z + 1.05), 1.35, WIT, L.PLAIN, { back: 1.28 }); }
  for (let i = 0; i < n; i++) { const c = (i + .5) * e.W / n, s = i & 1 ? 1 : -1; for (const z of V) { vak(e, c + s * 1.8, z + .05, .95, 2.25, L.D_RAAM, [66, 92, 130]); vak(e, c, z + 1.05, 1.7, 1.25, L.R_TWEE, KZ); vak(e, c - s * 1.7, z + 1.25, .8, 1.05, L.WIN_ONE, KZ); } if (c > E0 - 1.2 && c < E1 + 1.2) continue; vak(e, c - 1.1, .05, 1, 2.2, L.D_PLANK, [112, 122, 126]); vak(e, c + 1.1, 1.5, 1.4, .8, L.WIN_ONE, KZ); }
  for (const z of [1.5, 4.9, 7.8, 10.7]) vak(plane(R[2], R[3]), 5.2, z, 1.6, 1.3, L.R_TWEE, KZ); vak(plane(R[1], R[2]), 2.2, .05, 1.6, 2.4, L.D_GLAS, [92, 98, 102]);
}
export default [{ id: 'd10-frankenflat', naam: 'Flat Jan Frankenstraat', soort: 'wonen', bag: '0796100000277208', build: flatgebouw, open: [[[2590, 1140.4], [2606.5, 1140.4], [2605.5, 1147.6], [2589, 1147.6]]] }];
