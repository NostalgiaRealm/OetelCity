// The 150 kV lines of the whole municipality: lattice pylons with their six wires, and the switchyard in De Rietvelden.
// MEASURED: place of every pylon (map, checked with the laser, the doubtful ones with the aerial photo), its top (laser), length of the arms and the places of the wires (laser hits beside the pylons), main lines of the yard. DEDUCED from those hits and the free height above the ground: which arm carries which wires. INVENTED: pattern of the lattice, sag, small parts of the yard.
// Another line only needs its pylons in LINES: [x, y north, top in m NAP, type].
import { L } from './d4-kit.mjs';
import { bar } from './d7-kit.mjs';
const A = 'A', B = 'B', C = 'C', LINES = [
  { id: 'dieze', m: [[-4681, 3507, 26, A], [-4355, 3492, 25.5, A], [-4026, 3477, 28.6, A], [-3700, 3463, 23.5, A], [-3431, 3333, 28.6, A], [-3159, 3204, 27, A], [-2887, 3076, 28, A], [-2617, 2949, 27.6, A], [-2346, 2820, 29.1, A], [-2075, 2692, 34.7, A], [-1970, 2628, 36.2, A], [-1849, 2584, 36.2, A], [-1591, 2462, 26.5, A], [-1328, 2338, 27.3, A], [-1069, 2215, 26.9, A], [-859, 2218, 28.1, A], [-651, 2223, 31.3, A], [-444, 2225, 28.1, A]] },
  { id: 'noord', m: [[6700, 5741, 38, B], [6431, 5620, 38.3, B], [6159, 5499, 41.1, B], [5888, 5377, 37.1, B], [5618, 5255, 36.4, B], [5347, 5134, 34.7, B], [5083, 5016, 40.8, B], [4818, 4897, 44.3, B], [4548, 4772, 40.3, B], [4285, 4659, 34.4, B], [4025, 4542, 34.3, B], [3760, 4423, 31.5, B], [3487, 4301, 41.3, B], [3231, 4186, 39.3, B], [2971, 4070, 41.7, B], [2731, 3962, 60.3, B], [2465, 3843, 60.3, B], [2174, 3712, 38.2, B], [1909, 3594, 37.3, B], [1731, 3514, 40.1, B], [1496, 3407, 38.9, B], [1222, 3286, 39.4, B], [949, 3163, 39.4, B], [703, 3053, 41.7, B], [474, 2951, 41, B], [246, 2849, 34, B], [18, 2746, 39.3, B], [-210, 2644, 36.6, B], [-438, 2541, 36.3, B], [-492, 2331, 37.5, B]] },
  { id: 'oost', m: [[-255, 2121, 44.2, C], [58, 2124, 45.1, C], [383, 2128, 41.3, C], [711, 2132, 42.7, C], [1030, 2134, 40.4, C], [1352, 2138, 45.3, C], [1677, 2142, 36.1, C], [2002, 2145, 43.8, C], [2329, 2150, 41.4, C], [2587, 1980, 45, C], [2788, 1850, 42.1, C], [3071, 1672, 36.7, C], [3124, 1424, 44.7, C], [3161, 1256, 43.2, C], [3189, 1129, 43.1, C], [3250, 1037, 47.8, C], [3400, 814, 50.2, C], [3552, 592, 43.2, C], [3732, 327, 39.2, C], [3896, 86, 40.8, C], [4068, -167, 43, C], [4238, -418, 24.8, A], [4428, -652, 28.3, A], [4612, -888, 55.8, A], [4803, -1124, 45.9, A], [5006, -1377, 26.8, A], [5239, -1602, 29.2, A], [5472, -1827, 29.6, A], [5701, -2055, 29.2, A], [5940, -2281, 28.4, A], [6171, -2507, 29.9, A], [6404, -2733, 29, A]] },
];
/** Per type the arms from the top down: [distance below the top, half length, wires at]. A = one wide arm, B = two above and four below, C = three above each other on each side. */
const ARMEN = { A: [[2.7, 13.7, [4.4, 9, 13.4]]], B: [[2.6, 6, [5.6]], [9.8, 10.2, [4.6, 9.8]]], C: [[1.4, 5, [4.9]], [9.6, 5.6, [5.5]], [17.4, 6.2, [6.1]]] };
/** Where the six wires of a pylon hang: [across, height], from left to right. */
const haken = (p) => { const l = ARMEN[p[3]].flatMap(([d, , w]) => w.map((v) => [v, p[2] - d - ISOL])).sort((a, b) => b[0] - a[0]); return [...l.map(([v, h]) => [-v, h]), ...l.reverse()]; };
const STAAL = [188, 193, 194], DRAAD = [150, 156, 160], ISO = [96, 84, 76], ISOL = 2.3;
const dir = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
/** Direction of the line at mast i (at a bend halfway between both directions). */
const richting = (m, i) => { const p = i ? dir(m[i - 1], m[i]) : dir(m[0], m[1]), q = i < m.length - 1 ? dir(m[i], m[i + 1]) : p, s = [p[0] + q[0], p[1] + q[1]], l = Math.hypot(...s); return [s[0] / l, s[1] / l]; };
const punt = (m, i) => { const [x, y] = m[i], t = richting(m, i); return (u, v, h) => [x + t[0] * u - t[1] * v, y + t[1] * u + t[0] * v, h]; };
function mast(m, i) {
  if (m[i][3] !== 'A') return hoogmast(m, i);
  return (M, api) => {
    const Q = punt(m, i), ha = m[i][2] - 2.7, g = api.H(m[i][0], m[i][1]) - .3, t = richting(m, i), top = ha + 2.7, far = api.far, w = (h) => 3.8 + (1.05 - 3.8) * Math.min(1, (h - g) / (ha - g)), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]], S = (a, b, d, up = [t[0], t[1], 0], c = STAAL) => bar(M, a, b, d, c, { up });
    for (const [a, b] of k) { S(Q(a * w(g), b * w(g), g), Q(a * 1.05, b * 1.05, ha), far ? .42 : .26); S(Q(a * 1.05, b * 1.05, ha), Q(a * .55, b * .55, top), far ? .36 : .2); }
    for (const s of [-1, 1]) {
      const tip = s * 13.7; for (const a of [-1, 1]) { S(Q(a * 1.05, s * 1.05, ha), Q(a * .4, tip, ha), far ? .34 : .17, [0, 0, 1]); S(Q(a * .55, s * .55, top), Q(a * .4, tip, ha + .5), far ? .3 : .15, [0, 0, 1]); }
      if (far) continue;
      const n = 7; for (let j = 0; j < n; j++) { const v0 = s * (1.05 + j * 12.65 / n), v1 = s * (1.05 + (j + 1) * 12.65 / n), a0 = 1.05 - .65 * j / n, a1 = 1.05 - .65 * (j + 1) / n, h = (v) => top - (top - ha - .5) * (Math.abs(v) - .55) / 13.15, q = (v) => .55 - .15 * (Math.abs(v) - .55) / 13.15; for (const a of [-1, 1]) S(Q(a * (j & 1 ? q(v0) : a0), v0, j & 1 ? h(v0) : ha), Q(a * (j & 1 ? a1 : q(v1)), v1, j & 1 ? ha : h(v1)), .09); S(Q(-a1, v1, ha), Q(a1, v1, ha), .08, [0, 0, 1]); S(Q((j & 1 ? 1 : -1) * a0, v0, ha), Q((j & 1 ? -1 : 1) * a1, v1, ha), .08, [0, 0, 1]); }
    }
    if (far) return;
    const F = [0, .27, .5, .69, .85, 1].map((f) => g + .3 + (ha - g - .3) * f); // panels get lower towards the top
    for (let j = 0; j < 5; j++) for (let e = 0; e < 4; e++) { const [a, b] = k[e], [c, d] = k[(e + 1) % 4], p = w(F[j]), q = w(F[j + 1]); S(Q(a * p, b * p, F[j]), Q(c * q, d * q, F[j + 1]), .11); S(Q(c * p, d * p, F[j]), Q(a * q, b * q, F[j + 1]), .11); if (j) S(Q(a * p, b * p, F[j]), Q(c * p, d * p, F[j]), .1, [0, 0, 1]); }
    for (const [v, h] of haken(m[i])) S(Q(0, v, h + ISOL), Q(0, v, h), .2, [t[0], t[1], 0], ISO);
  };
}
/** A tall narrow pylon with arms above each other. */
function hoogmast(m, i) {
  return (M, api) => {
    const Q = punt(m, i), P = m[i], top = P[2], armen = ARMEN[P[3]], g = api.H(P[0], P[1]) - .3, t = richting(m, i), far = api.far, laag = top - armen.at(-1)[0], voet = P[3] === 'B' ? 3.4 : 3.8, w = (h) => h < laag ? voet + (1.1 - voet) * (h - g) / (laag - g) : 1.1 - .8 * (h - laag) / (top - laag), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]], S = (a, b, d, up = [t[0], t[1], 0], c = STAAL) => bar(M, a, b, d, c, { up });
    for (const [a, b] of k) { S(Q(a * voet, b * voet, g), Q(a * 1.1, b * 1.1, laag), far ? .42 : .26); S(Q(a * 1.1, b * 1.1, laag), Q(a * .3, b * .3, top), far ? .34 : .18); }
    for (const [d, half] of armen) for (const s of [-1, 1]) {
      const h = top - d, dik = Math.min(1.6, d), b0 = w(h), b1 = w(h + dik); if (far) { S(Q(0, 0, h), Q(0, s * half, h), .5, [0, 0, 1]); S(Q(0, 0, h + dik), Q(0, s * half, h + .3), .34); continue; }
      for (const a of [-1, 1]) { S(Q(a * b0, s * b0, h), Q(a * .2, s * half, h), .15, [0, 0, 1]); S(Q(a * b1, s * b1, h + dik), Q(a * .2, s * half, h + .3), .13, [0, 0, 1]); }
      const n = Math.max(2, Math.round((half - b0) / 1.9)), onder = (f, a) => Q(a * (b0 + (.2 - b0) * f), s * (b0 + (half - b0) * f), h), boven = (f, a) => Q(a * (b1 + (.2 - b1) * f), s * (b1 + (half - b1) * f), h + dik + (.3 - dik) * f); for (let j = 0; j < n; j++) for (const a of [-1, 1]) S((j & 1 ? boven : onder)(j / n, a), (j & 1 ? onder : boven)((j + 1) / n, a), .08);
    }
    if (far) return;
    const vlak = (lo, hi, n, kruis) => { for (let j = 0; j < n; j++) { const f = (v) => lo + (hi - lo) * (1 - (1 - v) ** 1.35), z0 = f(j / n), z1 = f((j + 1) / n), p = w(z0), q = w(z1); for (let e = 0; e < 4; e++) { const [a, b] = k[e], [c, d] = k[(e + 1) % 4]; if (kruis || (e + j) & 1) S(Q(a * p, b * p, z0), Q(c * q, d * q, z1), .1); if (kruis || !((e + j) & 1)) S(Q(c * p, d * p, z0), Q(a * q, b * q, z1), .1); if (kruis && j) S(Q(a * p, b * p, z0), Q(c * p, d * p, z0), .09, [0, 0, 1]); } } };
    vlak(g + .3, laag, 6, true); vlak(laag, top, P[3] === 'B' ? 5 : 8, false);
    for (const [v, h] of haken(P)) S(Q(0, v, h + ISOL), Q(0, v, h), .2, [t[0], t[1], 0], ISO);
  };
}
/** One piece (a to b, parts of the span) of the six wires between two masts: a parabola, sag 6 m at 285 m. */
function draden(m, i, a, b, n) {
  const P = punt(m, i), Q = punt(m, i + 1), len = Math.hypot(m[i + 1][0] - m[i][0], m[i + 1][1] - m[i][1]), sag = 6 * (len / 285) ** 2;
  const van = haken(m[i]), naar = haken(m[i + 1]);
  return (M, api) => { if (api.far) return; for (let d = 0; d < 6; d++) { const p = P(0, ...van[d]), q = Q(0, ...naar[d]), at = (s) => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s - 4 * sag * s * (1 - s)]; for (let k = 0; k < n; k++) bar(M, at(a + (b - a) * k / n), at(a + (b - a) * (k + 1) / n), .08, DRAAD, { up: [0, 0, 1] }); } };
}
/** Switchyard: a long double row of frames with cross bars, a frame at the head and the frame where the line comes down. */
function veld(M, api) {
  const g = api.H(-2002, 2590), S = (a, b, d, up = [0, 0, 1], c = STAAL) => bar(M, a, b, d, c, { up }), paal = (x, y, h, d = .24) => { const z = api.H(x, y) - .1; S([x, y, z], [x, y, g + h], d, [1, 0, 0]); };
  const A = [-2013.6, 2613.4], B = [-1990.7, 2563.4], t = dir(A, B), n = [t[1], -t[0]], len = Math.hypot(B[0] - A[0], B[1] - A[1]), R = (u, v, h) => [A[0] + t[0] * u + n[0] * v, A[1] + t[1] * u + n[1] * v, g + h];
  for (const v of [0, -5, -10]) S(R(0, v, 8), R(len, v, 8), .28); // three long beams
  for (let k = 0; k <= 6; k++) { const u = k * len / 6; for (const v of [0, -10]) { const p = R(u, v, 0); paal(p[0], p[1], k % 3 ? 8 : 12.5); } S(R(u, 0, 8), R(u, -10, 8), .24); if (api.far) continue; for (const v of [-2.5, -5, -7.5]) S(R(u, v, 8), R(u, v, 6.4), .18, [1, 0, 0], ISO); if (k < 6) for (const v of [-2.5, -7.5]) { S(R(u, v, 6.4), R(u + len / 6, v, 6.4), .08, [0, 0, 1], DRAAD); const q = R(u + len / 12, v, 0); paal(q[0], q[1], 3.2, .3); S([q[0], q[1], g + 3.2], [q[0], q[1], g + 5], .22, [1, 0, 0], ISO); S([q[0], q[1], g + 5], R(u + len / 12, v, 6.4), .07, [1, 0, 0], DRAAD); } }
  for (const [p, q, h] of [[[-2013.6, 2613.4], [-1986.4, 2619.9], 10], [[-1986.4, 2594.9], [-1975, 2587.7], 9.5], [[-1990.7, 2584.9], [-1979.3, 2579.1], 8]]) { paal(...p, h + 2); paal(...q, h + 2); for (const o of [0, -1]) S([...p, g + h + o], [...q, g + h + o], .22); if (!api.far) for (let k = 0; k < 8; k++) S([p[0] + (q[0] - p[0]) * k / 8, p[1] + (q[1] - p[1]) * k / 8, g + h - (k & 1)], [p[0] + (q[0] - p[0]) * (k + 1) / 8, p[1] + (q[1] - p[1]) * (k + 1) / 8, g + h - (k & 1 ? 0 : 1)], .1, [0, 0, 1]); }
  if (api.far) return; const Q = punt(LINES[0].m, 10); [4.4, 9, 13.4].forEach((v, k) => { const a = Q(0, -v, LINES[0].m[10][2] - 2.7 - ISOL), b = [-1985.5 + k * 4.6, 2594.4 - k * 2.9, g + 9.4]; for (let j = 0; j < 4; j++) { const s = j / 4, e = (j + 1) / 4, X = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f - 5 * f * (1 - f)]; S(X(s), X(e), .08, [0, 0, 1], DRAAD); } });
}
const out = [{ id: 'd3-schakelveld', soort: 'gebouw', at: [-1996, 2592], far: 'both', build: veld }];
for (const { id, m } of LINES) m.forEach((p, i) => {
  out.push({ id: `d3-mast-${id}-${i}`, soort: 'gebouw', at: [p[0], p[1]], far: 'both', geenGroen: [[[-7, -7], [7, -7], [7, 7], [-7, 7]].map(([a, b]) => [p[0] + a, p[1] + b])], build: mast(m, i) }); if (i === m.length - 1) return;
  const q = m[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), N = Math.ceil(len / 100); for (let k = 0; k < N; k++) { const f = (k + .5) / N; out.push({ id: `d3-draad-${id}-${i}-${k}`, at: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], build: draden(m, i, k / N, (k + 1) / N, 4) }); }
});
export default out;
