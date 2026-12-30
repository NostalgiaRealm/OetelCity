// Boschmeersingel 34: 40 care homes on the site of the former Anna church, finished in 2025.
// Measured: outline (building register), roofs, installations and the places of the balconies (aerial photo of 2026: its lean shows the two fronts on the streets), heights from that lean and from the shadow (4, 3 and 2 storeys).
// Estimated, no picture of the fronts was found: shape of the windows, the fronts on the car park, the low part in the east.
import { L, bak, flat, kader, kist, max, min, omtrek, plane, platdak, round, ruit, slab, vlak, wall, zon } from './j1-kit.mjs';

const T = kader(-2004.9, 87.2, -38.86), P = (u, v) => T(u, v), V = 3.1, B = 5, STEEN = [150, 94, 76], KOZIJN = [84, 82, 80], LICHT = [196, 194, 188], DAK = [L.FLATROOF, [188, 194, 194]], SEDUM = [L.GRASS, [132, 128, 84]], ZINK = [186, 192, 192];
const HOOFD = [[0, 4], [17.8, 4], [17.8, 25.2], [16.4, 40.5], [-1.3, 38.8], [0, 25.2]], VLEUGEL = [[17.8, 18.2], [40.9, 18.2], [40.9, 36], [16.8, 36], [17.8, 25.2]], STROOK = [[0, 0], [17.8, 0], [17.8, 4], [0, 4]], LAAG = [[40.9, 26.1], [44.8, 26.1], [44.8, 32], [40.9, 32]];
const HH = 13.4, HV = 9.9, HS = 6.7, HL = 3.2;

function build(M, api) {
  const far = api.far, g = max(...[[9, 20], [30, 27], [0, 0], [40.9, 36]].map((p) => api.H(...P(...p)))), Z = (k) => g + .15 + k * V;
  /** One front: n storeys from storey k0; l = windows and balconies [u, kind]. */
  const gevel = (a, b, n, top, l, k0 = 0) => { const A = P(...a), C = P(...b), z = k0 ? Z(k0) - .2 : min(api.H(...A), api.H(...C)) - .5, pl = plane(A, C); if (far) { flat(M, pl, [[0, z], [pl.W, z], [pl.W, top], [0, top]], 0, L.OFFICE, STEEN, { uv: [max(1, round(pl.W / 3.4)), max(1, n - k0)], shade: .97 }); return pl; }
    wall(M, A, C, z, top, { layer: L.BRICK, col: STEEN, g: k0 ? undefined : g }); if (!k0) slab(M, pl, 0, pl.W, z, Z(0) + .3, .04, [116, 110, 106], L.CONCRETE, { back: 0, ends: false, nobot: true });
    for (let k = k0; k < n; k++) for (const [u, s] of l) { const h = Z(k);
      if (s === 'b') { ruit(M, pl, u, h + .1, 3.1, 2.35, KOZIJN, L.D4_BAND, [.75, 1]); if (k) bak(M, pl, u - 1.75, u + 1.75, h, 1.9, LICHT); else slab(M, pl, u - 1.75, u + 1.75, z, h, 1.9, LICHT, L.CONCRETE, { nobot: true }); }
      else if (s === 'g') { ruit(M, pl, u, h + .1, 2.7, 2.6, [70, 68, 66], L.D4_BAND, [.75, 1]); } else if (s === 'k') ruit(M, pl, u, h + .95, 1.25, 1.45, KOZIJN); else ruit(M, pl, u, h + .35, 1.4, 2.05, KOZIJN); }
    return pl; };
  // the two street fronts, as the photo shows them
  gevel([-1.3, 38.8], [0, 25.2], 4, g + HH, [[4.1, 'b'], [1.5, 'k'], [7.2, 'r'], [10.7, 'b'], [12.9, 'k']]); gevel([0, 25.2], [0, 4], 4, g + HH, [[1.5, 'r'], [5, 'b'], [8.2, 'k'], [11.4, 'b'], [14.6, 'r'], [18.2, 'b'], [20.4, 'k']]);
  gevel([16.4, 40.5], [-1.3, 38.8], 4, g + HH, [[2.6, 'g'], [5.6, 'k'], [8.6, 'b'], [11.6, 'k'], [15, 'g']]); gevel([40.9, 36], [16.6, 36], 3, g + HV, [[2.6, 'k'], [5.9, 'b'], [9.2, 'r'], [12.4, 'b'], [15.7, 'r'], [19, 'b'], [22.2, 'k']]);
  // the fronts on the car park and the lane
  gevel([0, 4], [0, 0], 2, g + HS, [[2, 'r']]); gevel([0, 0], [17.8, 0], 2, g + HS, [[2, 'k'], [5, 'r'], [8.9, 'b'], [12.8, 'r'], [15.8, 'k']]); gevel([17.8, 0], [17.8, 4], 2, g + HS, [[2, 'r']]); gevel([17.8, 4], [17.8, 18.2], 4, g + HH, [[2.2, 'r'], [5.4, 'k'], [8.6, 'r'], [11.6, 'k']]);
  gevel([17.8, 18.2], [40.9, 18.2], 3, g + HV, [[2, 'g'], [5.2, 'k'], [7.8, 'k'], [10.7, 'b'], [14.2, 'r'], [17.7, 'b'], [21, 'r']]); gevel([40.9, 18.2], [40.9, 36], 3, g + HV, [[2.4, 'r'], [5.2, 'k'], [14.6, 'k'], [16.4, 'k']]);
  // main block above its lower neighbours
  gevel([0, 4], [17.8, 4], 4, g + HH, [[2.4, 'k'], [6, 'r'], [11.8, 'r'], [15.4, 'k']], 2); gevel([17.8, 18.2], [17.8, 25.2], 4, g + HH, [[3.4, 'g']], 3); gevel([17.8, 25.2], [16.4, 40.5], 4, g + HH, [[3, 'k'], [8, 'k']], 3);
  // low part in the east
  gevel([40.9, 26.1], [44.8, 26.1], 1, g + HL, []); gevel([44.8, 26.1], [44.8, 32], 1, g + HL, []); gevel([44.8, 32], [40.9, 32], 1, g + HL, []);
  const dak = (l, z, d) => platdak(M, api, l.map((p) => P(...p)), g + z, { dak: d, rand: .35, col: ZINK, over: .08 }); dak(HOOFD, HH, DAK); dak(VLEUGEL, HV, SEDUM); dak(STROOK, HS, SEDUM); dak(LAAG, HL, DAK); if (far) return;
  // entrance in the corner: canopy and doors; roof terrace on the wing
  const e = plane(P(17.8, 18.2), P(40.9, 18.2)); slab(M, e, .2, 4.6, g + 2.95, g + 3.2, 2.5, LICHT, L.PLAIN, {}); vlak(M, [P(17.8, 18.9), P(21.9, 18.9), P(21.9, 27), P(17.8, 27)], g + HV - .3, L.PAVER, [214, 208, 196], 2);
  const z = g + HH - .35, w = g + HV - .35, bx = (l, y, h, c) => { for (const [u0, v0, u1, v1] of l) kist(M, T, u0, v0, u1, v1, y, y + h, L.PLAIN, c); };
  for (const [u0, v0, u1, v1] of [[1.4, 26, 4, 35.6], [4.2, 26.6, 6.4, 31], [2.3, 10.8, 4.6, 17.4], [4.8, 10.8, 7.2, 15.6]]) zon(M, T, u0, v0, u1, v1, z + .3);
  bx([[8.8, 28.4, 10, 33.6], [9.4, 13, 11.4, 15.6], [6.6, 20, 8.6, 25.4], [11.6, 19.6, 14.4, 22]], z, .9, [222, 222, 218]); bx([[2, 19.6, 13, 20], [2, 6.4, 13.4, 6.8], [11.6, 30, 12, 37]], z, .5, [96, 100, 104]); bx([[14.4, 25.8, 16.6, 28.6]], z, 1.4, [206, 210, 210]);
  bx([[24, 28.6, 26.6, 30], [24.8, 24, 27.4, 25.4], [30.8, 28.4, 33.4, 29.8], [35.4, 28.6, 38, 30], [34, 23.6, 36.6, 25]], w, .8, [216, 208, 196]); bx([[27.6, 26, 28, 34], [34, 25.6, 34.4, 34]], w, .5, [110, 114, 118]); bx([[4.4, 1.2, 6.4, 2.4], [7.6, 1.2, 9.6, 2.4]], g + HS - .35, .8, [216, 208, 196]);
}
export const VORM = { '0796100001049265': [[HOOFD, HH], [VLEUGEL, HV], [STROOK, HS], [LAAG, HL]].map(([l, h]) => ({ ring: omtrek(T, l), h })) };
export default [{ id: 'j1-boschmeersingel', bag: '0796100001049265', build }];
