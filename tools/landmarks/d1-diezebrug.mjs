// Two road bridges out of the old town.
// Diezebrug (1939-1941): road bridge between the harbour and the citadel. Measured: outline and round nose of the middle pier (BGT), height of the deck (AHN), timber posts in the water (aerial 2026).
// From photos (Commons): dark plate girders with stiffeners under slanting brackets, pale concrete edge and piers with two rubbing strips, grey painted abutment, light grey railing with five bars,
// boards for ships on the girders. Estimated: depth of the girders, place of the second pier. The road itself is drawn by the levels module.
// Vughterbrug: measured are the four footings (BGT) and the half-round white stair down to the island (aerial 2026); the V shape of the piers comes from a photo, their thickness is estimated. The deck is the general one.
import { L, face, beam, prism, ngon } from './d1-kit.mjs';
const { min, max, ceil, round, SQRT2, PI, cos, sin } = Math, P0 = L.PLAIN, STAAL = [60, 63, 66], BETON = [184, 178, 164], VERF = [170, 173, 176], HEK = [176, 180, 182], HOUT = [82, 70, 58], WATER = 1.6;
// s runs along the bridge from the harbour (337) to the north-east (440), p across it: -636.7 is the north-west edge, -617.9 the south-east edge
const NW = -636.7, ZO = -617.9, HOOG = [[325, 10.02], [345, 10.12], [395, 10.08], [405, 10.05], [415, 9.9], [425, 9.72], [435, 9.52], [445, 9.35]], P = (s, p, z) => [(s + p) / SQRT2, (s - p) / SQRT2, z];
const Z = (s) => { let i = 0; while (i < HOOG.length - 2 && s > HOOG[i + 1][0]) i++; const [a, b] = [HOOG[i], HOOG[i + 1]]; return a[1] + (b[1] - a[1]) * max(0, min(1, (s - a[0]) / (b[0] - a[0]))); };
const UV = (w, h) => [[0, 0], [w / 3, 0], [w / 3, h / 3], [0, h / 3]], uit = (k) => [.7071 * k, -.7071 * k, 0], langs = (k) => [.7071 * k, .7071 * k, 0];

function brug(M, { far }) {
  const stap = far ? 60 : 12, deel = (s0, s1, f) => { const n = max(1, ceil((s1 - s0) / stap)); for (let i = 0; i < n; i++) f(s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n); };
  const wand = (s0, s1, p, a, b, k, col, la = P0, o = {}) => deel(s0, s1, (s, t) => face(M, [P(s, p, Z(s) + a), P(t, p, Z(t) + a), P(t, p, Z(t) + b), P(s, p, Z(s) + b)], UV(t - s, b - a), la, col, uit(k), o));
  const plat = (s0, s1, p, q, a, up, col, o = {}) => deel(s0, s1, (s, t) => face(M, [P(s, p, Z(s) + a), P(t, p, Z(t) + a), P(t, q, Z(t) + a), P(s, q, Z(s) + a)], UV(t - s, Math.abs(q - p)), P0, col, [0, 0, up], o));
  const muur = (s, p, q, z0, z1, k, col) => face(M, [P(s, p, z0), P(s, q, z0), P(s, q, z1), P(s, p, z1)], UV(Math.abs(q - p), z1 - z0), L.CONCRETE, col, langs(k)), SPAN = [[341.5, 370.5], [377.5, 397], [403, 437]];
  plat(337, 439.4, NW + 1.6, ZO - 1.6, -.6, -1, [52, 54, 56], { shade: .6 });
  for (const [e, k] of [[NW, -1], [ZO, 1]]) { const g = e - k * 1.6; wand(337, 439.4, e, -.42, .16, k, BETON); if (far) { wand(341, 437, g, -2.1, -.42, k, STAAL); continue; }
    plat(337, 439.4, e, e - k * .28, .16, 1, BETON); plat(337, 439.4, e, g, -.42, -1, [96, 94, 88], { shade: .7 }); wand(337, 439.4, e - k * .28, 0, .16, -k, BETON);
    for (const [a, b] of SPAN) { wand(a, b, g, -2.1, -.42, k, STAAL); wand(a, b, g + k * .26, -2.16, -2.06, k, [74, 77, 80]); plat(a, b, g + k * .26, g - k * .26, -2.16, -1, STAAL, { shade: .6 }); plat(a, b, g + k * .26, g, -2.06, 1, [74, 77, 80]);
      const n = round((b - a) / 1.45); for (let i = 1; i < n; i++) { const s = a + (b - a) * i / n; wand(s - .05, s + .05, g + k * .1, -2.06, -.42, k, [84, 87, 90]); if (i % 3 === 1) face(M, [P(s, e - k * .1, Z(s) - .42), P(s, g, Z(s) - .42), P(s, g, Z(s) - 1.35)], [[0, 0], [1, 0], [1, 1]], P0, STAAL, langs(1), { two: true }); } }
    // railing: posts every 2.1 m, five bars
    const r = e - k * .14; for (let s = 338, i = 0; s < 439; s += 2.1, i++) { const h = Z(s); beam(M, P(s, r, h + .1), P(s, r, h + 1.12), .09, .06, HEK); } for (const h of [.3, .5, .7, .9, 1.12]) deel(337.5, 439, (s, t) => beam(M, P(s, r, Z(s) + h), P(t, r, Z(t) + h), h > 1 ? .08 : .045, h > 1 ? .07 : .045, HEK)); }
  // piers: the wide one in the middle once held the moving part; its round nose stands out on the south-east side
  const pijler = (s0, s1, p, q, z1) => { const r = [P(s0, p, 0), P(s1, p, 0), P(s1, q, 0), P(s0, q, 0)].map((v) => v.slice(0, 2)); let o = 0; r.forEach((a, i) => { const b = r[(i + 1) % 4]; o += a[0] * b[1] - b[0] * a[1]; }); if (o < 0) r.reverse(); prism(M, r, WATER - .8, z1, L.CONCRETE, BETON, { cap: P0, cc: BETON }); return r; };
  pijler(370.5, 377.5, NW + .8, ZO + .3, Z(374) - .62); pijler(397.5, 402.5, NW + 1.2, ZO - .6, Z(400) - .62); if (far) return;
  { const n = 8, boog = Array.from({ length: n + 1 }, (_, i) => { const t = -PI / 2 + PI * i / n; return [374 + 3.1 * sin(t), ZO + .3 + 3.4 * cos(t)]; }).map(([s, p]) => P(s, p, 0).slice(0, 2)), top = Z(374) + 1; prism(M, [...boog].reverse(), WATER - .8, top, L.CONCRETE, BETON, { cap: P0, cc: [150, 146, 136] });
    for (const [h, d] of [[2.7, .1], [3.3, .1]]) for (const [e, k] of [[NW + .8, -1]]) for (const s of [0]) { const a = P(370.4, e + k * d, WATER + h - 1.6), b = P(377.6, e + k * d, WATER + h - 1.6); beam(M, a, b, .16, .22, HOUT); } }
  for (const s of [370.4, 377.6]) for (const h of [1.1, 1.7]) beam(M, P(s, NW + .8, WATER + h), P(s, ZO + .3, WATER + h), .16, .22, HOUT);
  // abutments: painted grey on the harbour side
  muur(341.5, NW, ZO, WATER - .5, Z(341) - .42, 1, VERF); for (const [e, k] of [[NW, -1], [ZO, 1]]) { face(M, [P(336.5, e, 3), P(341.5, e, 3), P(341.5, e, Z(341) - .42), P(336.5, e, Z(337) - .42)], UV(5, 6), L.CONCRETE, VERF, uit(k)); face(M, [P(437, e, 3), P(441, e, 3), P(441, e, Z(441) - .4), P(437, e, Z(437) - .4)], UV(4, 6), L.CONCRETE, BETON, uit(k)); }
  muur(437, NW, ZO, WATER - .5, Z(437) - .42, -1, BETON);
  // boards for ships: yellow over the middle of the opening, red and white at its ends
  const bord = (s, col, col2 = col) => { const p = NW + 1.6 - .2, z = Z(s) - 1.25, r = .52; for (const [q, c] of [[-1, col], [1, col2]]) face(M, [P(s, p, z - r), P(s + q * r * .72, p, z), P(s, p, z + r)], [[0, 0], [1, .5], [0, 1]], P0, c, uit(-1)); }; bord(356, [232, 168, 40]); bord(345, [196, 50, 48], [238, 238, 234]); bord(367, [238, 238, 234], [196, 50, 48]);
  // timber fenders beside the middle pier
  for (const [a, b, n] of [[[-174.9, 696.6], [-169.8, 687.3], 6], [[-184.2, 720.3], [-184.9, 729.4], 6]]) { const q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < n; i++) { const [x, y] = q(i / (n - 1)); prism(M, ngon(x, y, .19, 6), 0, 4.5 + (i % (n - 1) ? 0 : .5), P0, HOUT, { cap: P0, cc: [214, 212, 204] }); } for (const z of [2.5, 3.2, 3.9]) beam(M, [...q(0), z], [...q(1), z], .1, .24, [104, 92, 76]); }
}
/** Vughterbrug: four V-shaped concrete piers under the deck and the stair to the island. */
function vughter(M, { far, H }) {
  if (far) return; const e = [.99, -.142], n = [.142, .99], z1 = 6.2;
  for (const [x, y] of [[-662.6, -784], [-664.1, -795.1], [-665.6, -806.2], [-667.2, -817.4]]) { const Q = (u, v) => [x + e[0] * u + n[0] * v, y + e[1] * u + n[1] * v], g = min(H(x, y), 4) - .6;
    prism(M, [[-5.4, 0], [-4.4, -1], [4.4, -1], [5.4, 0], [4.4, 1], [-4.4, 1]].map(([u, v]) => Q(u, v)), g, g + 1.3, L.CONCRETE, BETON, { cap: P0, cc: BETON });
    for (const k of [-1, 1]) beam(M, [...Q(2.6 * k, 0), g + 1.2], [...Q(8 * k, 0), z1], 1.1, 1, BETON, { layer: L.CONCRETE }); beam(M, [...Q(-9.2, 0), z1 + .1], [...Q(9.2, 0), z1 + .1], 1.2, .5, BETON, { ends: true }); }
  const c = [-654.4, -795.9], m = 13, z0 = 7.15, zb = H(-651.5, -798.5), R = (i, r, z) => { const a = PI * (.46 - .92 * i / m); return [c[0] + r * cos(a), c[1] + r * sin(a), z]; }, wit = [232, 232, 226];
  for (let i = 0; i < m; i++) { const z = z0 - (z0 - zb) * (i + 1) / m, q = [R(i, 1.2, z), R(i, 2.9, z), R(i + 1, 2.9, z), R(i + 1, 1.2, z)]; face(M, q, UV(1.7, .6), L.CONCRETE, [120, 120, 116], [0, 0, 1]); face(M, [R(i, 1.2, z), R(i, 2.9, z), R(i, 2.9, z + .24), R(i, 1.2, z + .24)], UV(1.7, .3), P0, [150, 148, 142], [0, -1, 0], { two: true });
    for (const [r, k] of [[2.9, -1], [3.05, 1]]) { const a = PI * (.46 - .92 * (i + .5) / m); face(M, [R(i, r, z - .25), R(i + 1, r, z - .25 - (z0 - zb) / m), R(i + 1, r, z + 1 - (z0 - zb) / m), R(i, r, z + 1)], UV(.8, 1.2), P0, wit, [k * cos(a), k * sin(a), 0]); } face(M, [R(i, 2.9, z + 1), R(i, 3.05, z + 1), R(i + 1, 3.05, z + 1 - (z0 - zb) / m), R(i + 1, 2.9, z + 1 - (z0 - zb) / m)], UV(.8, .2), P0, wit, [0, 0, 1]); }
}
export default [{ id: 'd1-diezebrug', naam: 'Diezebrug', soort: 'brug', at: [-166, 716], bgt: ['G0796.340be086484abf87e0538d1013ac73b0'], far: 'both', build: brug },
  { id: 'd1-vughterbrug', naam: 'Vughterbrug', soort: 'brug', at: [-664, -800], build: vughter }];
