// Kindcentrum De Hobbit, Laaghemaal 40, Rosmalen (2025): three wings at angles of 120 degrees, vertical wooden boards, thin canopies above both storeys.
// Measured: plan, heights (canopies 3.0 and 6.9 m, roofs 4.7 and 8.2 m), window rhythm (drawings with the noise decision of 2024), outline (building register), roof (aerial photo of 2026). The name on the front is left out.
import { L, stapel, platdak, plaat, grow, opbouw, plane, flat, slab } from './d4-kit.mjs';

const P0 = L.PLAIN, HOUT = [206, 160, 112], HOUT2 = [150, 104, 66], KOZ = [52, 52, 54], RAND = [236, 236, 232], LUIF = [226, 224, 216], GR = { dak: [L.GRIND, [190, 190, 186]], col: RAND, rand: .4 };
const Q = [4266.71, 4428.7], HOOG = [Q, [4273.69, 4420.32], [4281.63, 4410.8], [4295.87, 4422.6], [4287.97, 4432.15], [4294.4, 4449.9], [4277.44, 4456.12], [4270.59, 4438.6]], KOP = [[4281.63, 4410.8], [4285.9, 4405.7], [4299.9, 4417.5], [4295.87, 4422.6]], WEST = [[4270.59, 4438.6], [4259.4, 4436.7], [4262.5, 4418.45], [4273.69, 4420.32], Q];
/** Window groups of one side of W metres: wide panes and a door, mirrored round the middle (18 m), or one group (short side). */
const groep = (W, deur) => { const g = [[1.2, 3], [3.4, 5.2], [5.6, 6.5]], a = W > 14 ? [...g, ...g.map(([p, q]) => [W - q, W - p])] : W > 9 ? [[1, 2.9], [3.3, 5.1], [W - 3.1, W - 1.2]] : [[1.2, 3], [W - 2.9, W - 1.1]]; return a.flatMap(([p, q], i) => { const smal = q - p < 1; return [[p, q, smal && deur ? .05 : .4, smal && deur ? 2.8 : 2.45, { p: smal ? (deur ? L.D_GLAS : L.WIN_ONE) : L.R_TWEE, pc: KOZ, n: 1, d: .14 }]]; }); };

function build(M, api) {
  const G = Math.min(...HOOG.concat(KOP, WEST).map((p) => api.H(...p))) + .05, far = api.far, muur = [L.SCHROOT, HOUT], side = (r, z0, z1, n, skip = []) => r.forEach((a, i) => { if (skip.includes(i)) return; const b = r[(i + 1) % r.length], W = Math.hypot(a[0] - b[0], a[1] - b[1]); stapel(M, api, a, b, z0, z1, { muur, f0: G + .05, v: 3.92, ramen: groep(W, true).map(([p, q, s, h, x]) => [p, q, s, h, { ...x, d: far ? 0 : x.d, k: [n, n > 0 ? 1 : z1 > G + 6 ? 1 : 0] }]) }); });
  side(HOOG, G - .3, G + 8.2, 0, [0, 2, 7]); side(KOP, G - .3, G + 4.7, 0, [3]); side(WEST, G - .3, G + 4.7, 0, [3, 4]);
  // upper storey above the low parts
  for (const i of [0, 2, 7]) { const a = HOOG[i], b = HOOG[(i + 1) % 8], W = Math.hypot(a[0] - b[0], a[1] - b[1]); stapel(M, api, a, b, G + 4.5, G + 8.2, { muur, f0: G + 3.97, v: 3.92, ramen: groep(W, false).map(([p, q, s, h, x]) => [p, q, .75, 2.1, { ...x, d: 0 }]) }); }
  platdak(M, api, HOOG, G + 8.2, GR); platdak(M, api, KOP, G + 4.7, GR); platdak(M, api, WEST, G + 4.7, GR);
  // canopies all round
  const heel = [[4259.4, 4436.7], [4262.5, 4418.45], [4273.69, 4420.32], [4285.9, 4405.7], [4299.9, 4417.5], [4287.97, 4432.15], [4294.4, 4449.9], [4277.44, 4456.12], [4270.59, 4438.6]]; for (const [r, z] of [[heel, 2.98], [HOOG, 6.9]]) plaat(M, grow(r, 1.4), G + z, G + z + .16, P0, LUIF, { onder: [214, 206, 190], os: .72 });
  opbouw(M, [[4277.6, 4427.6], [4281.4, 4430.8], [4278.4, 4434.4], [4274.6, 4431.2]], G + 7.8, G + 10.3, L.PANEEL, [196, 198, 198], [170, 170, 168]); if (far) return;
  const zon = (r, n, m) => { M.poly(r.map((p) => [...p, G + 8.12]), [[0, 0], [n, 0], [n, m], [0, m]], L.ZONPANEEL, [34, 40, 56], {}); for (let i = 0; i < 4; i++) { const pl = plane(r[i], r[(i + 1) % 4]); flat(M, pl, [[0, G + 7.8], [pl.W, G + 7.8], [pl.W, G + 8.12], [0, G + 8.12]], 0, P0, [70, 72, 78], {}); } };
  const as = (o, deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return (u, v) => [o[0] + u * c - v * s, o[1] + u * s + v * c]; }, N = as([4279.3, 4435.4], 69.6), Z = as([4280.8, 4426.4], -50.3); zon([N(3, -5), N(14, -5), N(14, 4.6), N(3, 4.6)], 10, 5); zon([Z(1, -5.5), Z(9.4, -5.5), Z(9.4, 1), Z(1, 1)], 8, 4);
  // steel stairs to the roof of the west wing, along the north side
  const t = plane([4270.4, 4438.4], [4260.2, 4436.7]); for (let k = 0; k < 14; k++) slab(M, t, 1 + k * .5, 1.5 + k * .5, G + 4.4 - k * .32, G + 4.46 - k * .32, 1.35, KOZ, P0, { back: .15 });
}
export default [{ id: 'j2-de-hobbit', naam: 'Kindcentrum De Hobbit', soort: 'gebouw', bag: '0796100001049691', build }];
