// Works of art and the war memorial in the streets of Rosmalen.
// Measured: places and directions (aerial photo 2026, laser heights, list of the municipality), outline of the block under the Wheel (base map).
// From photos and the sizes in the Bossche Encyclopedie: shapes, sizes, colours. Estimated: backs, thickness of steel, the exact rotation of the works that stand under trees.
import { L, balk, cone, ngon, prism, slab, plane } from './d8-kit.mjs';
const { cos, sin, PI, hypot, abs, max } = Math, SP = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Axes of a work that faces compass direction k: r = to the right for somebody who looks at the front, f = towards that person. */
const as = (x, y, k) => { const a = k * PI / 180, f = [sin(a), cos(a)], r = [-f[1], f[0]]; return (u, d, z) => [x + r[0] * u + f[0] * d, y + r[1] * u + f[1] * d, z]; };
/** Round bar between two points. */
function buis(M, p, q, r, col, n = 6, layer = L.PLAIN) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d), t = d.map((v) => v / l), s0 = abs(t[2]) > .9 ? [1, 0, 0] : [t[1], -t[0], 0], k = s0[0] * t[0] + s0[1] * t[1] + s0[2] * t[2], s1 = s0.map((v, i) => v - t[i] * k), sl = hypot(...s1), s = s1.map((v) => v / sl), u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  const P = (m, i) => { const w = i / n * 2 * PI; return m.map((v, h) => v + (s[h] * cos(w) + u[h] * sin(w)) * r); };
  for (let i = 0; i < n; i++) M.poly([P(p, i + 1), P(p, i), P(q, i), P(q, i + 1)], [[0, 0], [.2, 0], [.2, l / 2], [0, l / 2]], layer, col, { shade: .8 + .2 * max(0, u[2] * sin((i + .5) / n * 2 * PI) + s[2] * cos((i + .5) / n * 2 * PI)) + .05 * (i & 1) });
  return P;
}
/** Rough stone: 4 corners below and 4 above in (u, d, z), counter-clockwise seen from above when u runs to the right of the viewer (mirrored, therefore drawn on both sides). */
function kei(M, Q, a, b, col, layer = L.RELIEF) { const A = a.map((p) => Q(...p)), B = b.map((p) => Q(...p)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.poly([A[i], A[j], B[j], B[i]], [[0, 0], [.6, 0], [.6, .6], [0, .6]], layer, col, { two: true, shade: [.95, .82, .8, .9][i] }); } M.poly(B, [[0, 0], [.6, 0], [.6, .4], [0, .4]], layer, col, { two: true }); }
const blok = (M, Q, u0, u1, d0, d1, z0, z1, col, layer = L.RELIEF, s = 0) => kei(M, Q, [[u0, d1, z0], [u1, d1, z0], [u1, d0, z0], [u0, d0, z0]], [[u0 + s, d1 - s, z1], [u1 - s, d1 - s, z1], [u1 - s, d0 + s, z1], [u0 + s, d0 + s, z1]], col, layer);

function wiel(M, api) {
  const x = 5312, y = 2264.7, a = -.207, t = [cos(a), sin(a)], n = [sin(a), -cos(a)], g = api.H(x, y), K = [84, 86, 92], r = 1.57, d = .22, zc = g + 1.2 + 1.72, P = (w, R, q) => [x + t[0] * cos(w) * R + n[0] * q, y + t[1] * cos(w) * R + n[1] * q, zc + sin(w) * R], N = 20, S = 7;
  M.box(x, y, g - .5, 1.95, .8, 1.7, L.CONCRETE, [150, 146, 134], { rot: a });
  const ruw = (i, j) => 1 + .13 * sin(i * 2.7 + j * 1.9) + .07 * sin(i * 5.1 - j * 3.3), Q = (i, j) => { const w = i / N * 2 * PI, v = j / S * 2 * PI, k = d * ruw(i % N, j % S); return P(w, r + cos(v) * k, sin(v) * k * 1.15); };
  for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) M.poly([Q(i, j), Q(i, j + 1), Q(i + 1, j + 1), Q(i + 1, j)], [[0, 0], [.2, 0], [.2, .4], [0, .4]], L.RELIEF, K, { shade: .82 + .18 * cos(j / S * 2 * PI + 1) });
  for (let k = 0; k < 6; k++) { const w = PI / 6 + .2 + k * PI / 3; balk(M, P(w, .25, 0), P(w, .95, 0), .19, K, L.RELIEF, .14); balk(M, P(w, .95, 0), P(w, r - .06, 0), .14, K, L.RELIEF, .23); }
  for (let k = 0; k < 8; k++) { const w0 = k * PI / 4, w1 = (k + 1) * PI / 4; for (const s of [1, -1]) { const c = P(0, 0, .36 * s), p = P(w0, .46, .2 * s), q = P(w1, .46, .2 * s); M.poly(s > 0 ? [c, p, q] : [c, q, p], [[0, 0], [.3, 0], [.3, .3]], L.RELIEF, K, { two: true }); } M.poly([P(w0, .46, .2), P(w0, .46, -.2), P(w1, .46, -.2), P(w1, .46, .2)], [[0, 0], [.4, 0], [.4, .3], [0, .3]], L.RELIEF, K, { two: true, shade: .9 }); }
}

/** Butterflies, beacon for Rosmalen (1995): two outlines of light blue tube, 17 m high, on the roundabout. */
function vlinders(M, api) {
  const g = 4.65, K = [112, 184, 226], W = (P) => { for (let i = 0; i + 1 < P.length; i++) buis(M, [P[i][0], P[i][1], g + P[i][2]], [P[i + 1][0], P[i + 1][1], g + P[i + 1][2]], .15, K, api.far ? 3 : 6); };
  W([[3847.1, 4051, -.3], [3845.5, 4055.3, 17.4], [3845.1, 4054.3, 15.4], [3848.5, 4050, 15.4], [3847.7, 4050.5, 17.3], [3847.45, 4051.2, -.3]]); W([[3855.1, 4041.8, -.3], [3854, 4046.5, 16.9], [3852.4, 4045.1, 16.9], [3855.8, 4042, 12.2], [3856.4, 4042.1, -.3]]);
}

/** Flamengo: a blue steel fan with a toothed edge, going up to white, and a red tube through it. Seen from the east. */
function flamengo(M, api) {
  const Q = as(4041.6, 2114.3, 90), g = api.H(4041.6, 2114.3), zc = g + 2.35, N = 34, R = (t) => 3.0 - 1.35 * Math.min(1, t * 1.6) + .55 * max(0, t - .62), rim = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = (63 - 205 * t) * PI / 180, r = R(t) + (i & 1 ? .22 : 0) + .35; return [r * cos(a), r * sin(a)]; });
  const kl = (z) => { const f = Math.min(1, max(0, (z + 1.6) / 4.2)); return [[78, 246], [156, 249], [222, 252]].map(([a, b]) => a + (b - a) * f ** 1.4); };
  for (let i = 0; i < N; i++) { const [p, q] = [rim[i], rim[i + 1]]; M.poly([Q(0, .3, zc), Q(q[0], -.1, zc + q[1]), Q(p[0], -.1, zc + p[1])], [[0, 0], [.4, 0], [.4, .4]], L.PLAIN, kl((p[1] + q[1]) / 2.6), { two: true }); }
  const a = Q(-.15, 1.15, zc - .1), b = Q(.35, -2.45, zc + .15), P = buis(M, a, b, .56, [206, 52, 40], 12); for (const [m, n] of [[a, 1], [b, -1]]) M.poly(Array.from({ length: 12 }, (_, i) => P(m, n > 0 ? i : 12 - i)), Array.from({ length: 12 }, () => [0, 0]), L.PLAIN, n > 0 ? [120, 30, 26] : [206, 52, 40], { two: true });
}

/** Watchtower II: tall box of light grey-blue steel, widest in the middle, with cream inner faces, on a concrete foot. */
function wachttoren(M, api) {
  const x = 4549.8, y = 2987.9, Q = as(x, y, 215), g = api.H(x, y), B = [156, 166, 184], C = [178, 160, 116], z0 = g + .45, zm = g + 2.45, z1 = g + 4.6, T = (z, a, b, c, d) => [[a, d, z], [b, d, z], [b, c, z], [a, c, z]];
  blok(M, Q, -.62, .62, -.55, .55, g - .2, z0, [150, 148, 140], L.CONCRETE, .05);
  kei(M, Q, T(z0, -.5, .28, -.45, .45), T(zm, -.7, .28, -.62, .62), B, L.PLAIN); kei(M, Q, T(zm, -.7, .28, -.62, .62), T(z1, -.5, .24, -.45, .45), B, L.PLAIN); kei(M, Q, T(z0, .4, .62, -.4, .4), T(z1, .36, .6, -.4, .5), [120, 130, 150], L.PLAIN); kei(M, Q, T(z0, .28, .4, -.3, .2), T(z1 - .1, .26, .38, -.3, .2), [40, 42, 48], L.PLAIN);
  M.poly([Q(-.18, .63, zm + .05), Q(.25, .63, zm + .05), Q(.21, .47, z1 - .08), Q(-.14, .47, z1 - .08)], SP, L.PLAIN, C, { two: true }); M.poly([Q(-.47, .47, z0 + .05), Q(-.2, .47, z0 + .05), Q(-.2, .635, zm - .05), Q(-.66, .635, zm - .05)], SP, L.PLAIN, C, { two: true });
}

/** Bronze in three parts at the old town hall: a slab of 3 m, a post and a low block. */
function brons3(M, api) { const x = 4594.4, y = 2949.2, Q = as(x, y, 135), g = api.H(x, y), K = [128, 128, 118]; blok(M, Q, -1.15, 1, -.55, .55, g - .2, g + .06, [168, 160, 146], L.STONE); blok(M, Q, -.18, .82, -.15, .15, g + .05, g + 3, K, L.PLAIN, .03); blok(M, Q, -.75, -.45, .02, .32, g + .05, g + 1.25, K, L.PLAIN, .04); blok(M, Q, -.95, -.35, -.42, -.14, g + .05, g + .4, K, L.PLAIN, .02); }

/** War memorial of 5 May 1970: a slab of light stone with a bird in relief and lines of text, on a square foot. */
function herdenking(M, api) {
  const x = 4128.1, y = 3326.3, Q = as(x, y, 184), g = api.H(x, y), K = [186, 180, 166]; blok(M, Q, -.75, .75, -.6, .7, g - .2, g + .12, [164, 158, 146], L.STONE); blok(M, Q, -.36, .36, -.16, .16, g + .1, g + 2.25, K, L.STONE);
  const F = (u0, u1, z0, z1, c, d = .172) => M.poly([Q(u0, d, g + z0), Q(u1, d, g + z0), Q(u1, d, g + z1), Q(u0, d, g + z1)], SP, L.PLAIN, c, { two: true }), D = [112, 106, 96]; F(-.31, .31, 1.76, 2.2, [150, 144, 131]); for (const s of [-1, 1]) for (const [a, b, c, d] of [[.02, .1, 1.84, 2.1], [.1, .2, 1.9, 2.13], [.2, .28, 1.98, 2.16]]) F(Math.min(s * a, s * b), max(s * a, s * b), c, d, D, .176); F(-.05, .05, 1.95, 2.16, D, .177);
  for (let i = 0; i < 17; i++) { const w = .29 - .05 * ((i * 7) % 4) / 3; F(-.29, w, 1.64 - i * .078, 1.675 - i * .078, D); }
}

/** Dancing figures under a cloth (1987), bronze on a round granite foot. Kept simple: three figures in long robes. */
function onderdak(M, api) {
  const x = 4084.5, y = 2874.2, g = api.H(x, y), K = [74, 66, 54], z = g + 1.18; prism(M, ngon(x, y, .37, 12), g - .2, g + 1.08, L.CONCRETE, [158, 154, 146], { cap: L.CONCRETE }); prism(M, ngon(x, y, .33, 12), g + 1.08, z, L.PLAIN, K, { cap: L.PLAIN });
  for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .4, c = [x + cos(a) * .2, y + sin(a) * .2]; M.frustum(c[0], c[1], z, .1, z + .5, .055, 7, L.RELIEF, K, { s: .3 }); M.frustum(c[0], c[1], z + .5, .055, z + .74, .075, 7, L.RELIEF, K, { s: .3 }); M.frustum(c[0], c[1], z + .76, .045, z + .9, .035, 6, L.RELIEF, K, { s: .3 }); for (const s of [-.9, .9]) balk(M, [c[0], c[1], z + .7], [x + cos(a + s) * .24, y + sin(a + s) * .24, z + 1.14], .02, K); }
  const r = ngon(x, y, .3, 9), d = [0, .07, -.03, .05, -.04, .08, 0, .05, -.05]; r.forEach((p, i) => { const j = (i + 1) % 9; M.poly([[...p, z + 1.1 + d[i]], [...r[j], z + 1.1 + d[j]], [x, y, z + 1.36]], [[0, 0], [.3, 0], [.15, .3]], L.RELIEF, K, { two: true }); });
}

/** Village pump of 1979: concrete foot, a band of brick, natural stone above, a cover with a low pyramid. */
function pomp(M, api) {
  const x = 4134.6, y = 3176.9, g = api.H(x, y), a = .178, q = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]), B = [172, 168, 154];
  M.frustum(x, y, g - .2, .78, g + .72, .7, 4, L.CONCRETE, B, { rot: a + PI / 4, cap: true }); M.box(x, y, g + .7, .4, .4, .62, L.STEEN, [158, 92, 72], { rot: a }); M.box(x, y, g + 1.3, .44, .44, .74, L.STONE, B, { rot: a }); M.box(x, y, g + 2.02, .55, .55, .12, L.CONCRETE, B, { rot: a }); cone(M, q(.53), g + 2.13, [x, y, g + 2.42], L.CONCRETE, [150, 146, 134]);
  const pl = plane(q(.4)[0], q(.4)[1]); slab(M, pl, .24, .56, g + .92, g + 1.12, .03, [96, 92, 84]); buis(M, pl.P(.4, g + 1.45, 0), pl.P(.4, g + 1.42, .2), .035, [70, 68, 62], 5);
}

/** Hopping girl (bronze, 1.25 m) in the playground of the school at Eikakkerhoeven. */
function hinkel(M, api) {
  const x = 5203.2, y = 2933.3, Q = as(x, y, 200), g = api.H(x, y), K = [82, 70, 56], P = (u, d, z) => Q(u, d, g + z), F = (u, d, z0, r0, z1, r1, n = 7) => { const c = Q(u, d, 0); M.frustum(c[0], c[1], g + z0, r0, g + z1, r1, n, L.RELIEF, K, { s: .3, cap: true }); };
  F(0, 0, -.1, .2, .03, .2, 10); buis(M, P(.02, 0, .02), P(.02, .02, .5), .04, K, 6); buis(M, P(-.06, .02, .52), P(-.09, .2, .36), .04, K, 6); buis(M, P(-.09, .2, .36), P(-.1, -.08, .2), .035, K, 6); F(0, 0, .46, .15, .72, .085, 9); F(0, 0, .72, .085, .94, .095); F(0, .01, .95, .04, 1, .04, 6); F(0, .02, 1, .07, 1.12, .085); F(0, .02, 1.12, .085, 1.24, .04); buis(M, P(-.1, 0, .9), P(-.14, .1, .74), .026, K, 5); buis(M, P(-.14, .1, .74), P(-.06, .14, .86), .024, K, 5); buis(M, P(.1, 0, .9), P(.2, -.02, .72), .026, K, 5); buis(M, P(.2, -.02, .72), P(.29, .02, .58), .024, K, 5);
}

/** Work in three parts: rough stones beside each other on the verge. */
function stenen(M, api) {
  const x = 4211.2, y = 3369.6, g = api.H(x, y), q = as(x, y, 67), Q = (u, d, z) => q(u, d, g + z), K = [150, 146, 140], S = L.CONCRETE;
  kei(M, Q, [[-1.35, .3, -.15], [-.35, .35, -.15], [-.35, -.3, -.15], [-1.3, -.2, -.15]], [[-.62, .1, .74], [-.5, .12, .72], [-.45, -.12, .7], [-.6, -.1, .68]], K, S); kei(M, Q, [[-.42, .2, -.15], [.18, .2, -.15], [.18, -.22, -.15], [-.4, -.22, -.15]], [[-.46, .14, 1.24], [.06, .2, 1.32], [.08, -.18, 1.3], [-.42, -.2, 1.22]], [172, 166, 156], S); kei(M, Q, [[.5, .32, -.15], [1.3, .3, -.15], [1.3, -.25, -.15], [.52, -.28, -.15]], [[.55, .2, .46], [1.2, .22, .6], [1.24, -.18, .56], [.6, -.2, .5]], K, S);
}
/** Two upright blocks on a wide one. */
function blokken(M, api) { const x = 4272.1, y = 2170.3, g = api.H(x, y), q = as(x, y, 180), Q = (u, d, z) => q(u, d, g + z); blok(M, Q, -.78, .78, -.35, .35, -.2, .62, [142, 138, 128], L.CONCRETE, .02); blok(M, Q, -.55, -.02, -.24, .24, .6, 1.6, [172, 158, 132], L.CONCRETE, .02); blok(M, Q, .02, .56, -.24, .24, .6, 1.59, [172, 158, 132], L.CONCRETE, .02); }

/** Running Squares (1988): leaning square frames of rust-brown steel that hold each other up, 7 m high, on a mound in the park. */
function vierkanten(M, api) {
  const x = 3070.8, y = 2771.9, g = api.H(x, y), q = as(x, y, 142), Q = (u, d, z) => q(u, d, g + z), K = [134, 66, 50], r = api.far ? .16 : .13, bar = (a, b, w = r) => balk(M, Q(...a), Q(...b), w, K, L.PLAIN), kader = (c) => c.forEach((p, i) => bar(p, c[(i + 1) % c.length]));
  for (const [d, s] of [[1.35, 1], [-1.35, -1]]) { const L1 = [[-2.15, d, -.2], [2.05, d + .1 * s, .1], [2.2, d - .15 * s, 3.55], [-2.3, d - .1 * s, 3.1]], L2 = [[-2, d - .2 * s, 3.2], [2.3, d - .1 * s, 3.6], [2 - .1 * s, d - .35 * s, 6.6 + .25 * s], [-2.2, d - .3 * s, 6.9]]; kader(L1); kader(L2); bar([-.15 * s, d, 0], [.25 * s, d - .1 * s, 3.3]); bar([-2.2, d, 1.6], [2.1, d, 1.9 + .2 * s]); bar([.3 * s, d - .15 * s, 3.4], [-.3 * s, d - .3 * s, 6.8]); bar([-2.1, d - .25 * s, 5.1 + .2 * s], [2.1, d - .25 * s, 4.9]); if (!api.far) { kader([[-1.2, d + .1 * s, .5], [.9, d + .1 * s, .2], [1.2, d + .1 * s, 2.6], [-.9, d + .1 * s, 2.9]]); bar([1.1, d, 3.9], [.7, d - .3 * s, 7.2], .08); } }
  for (const [u, z] of [[-2.2, 0], [2.1, .1], [-2.3, 3.1], [2.2, 3.5], [-2.2, 6.8], [1.95, 6.7], [0, 3.3]]) bar([u, 1.3, z], [u, -1.3, z + (u > 0 ? .15 : -.05)]); if (!api.far) { kader([[-1.9, 1, 3.6], [-1.7, -1.1, 3.4], [-1.8, -1, 6.2], [-2, 1, 6.4]]); kader([[1.9, 1, .4], [2, -1.1, .2], [1.8, -1, 3], [1.9, 1, 3.2]]); }
}
const K = (id, naam, x, z, build, far = 'both') => ({ id: `d8-${id}`, naam, soort: 'kunst', at: [x, -z], clearProps: 5, far, build: (M, api) => { if (!api.far || far === 'both') build(M, api); } });
export default [{ id: 'd8-wiel', naam: 'Het Wiel van Rosmalen', soort: 'kunst', at: [5312, 2264.7], also: ['G0796.340be084d7aabf87e0538d1013ac73b0-0'], far: 'both', build: wiel }, K('vlinders', 'Vlinders, baken voor Rosmalen', 3850, -4047, vlinders), K('running-squares', 'Running Squares', 3070.8, -2771.9, vierkanten), K('flamengo', 'Flamengo', 4041.6, -2114.3, flamengo), K('watchtower', 'Watchtower II', 4549.8, -2987.9, wachttoren), K('herdenking', 'Herdenkingsmonument Rosmalen', 4128.1, -3326.3, herdenking, 'near'), K('brons3', 'Beeld in drie delen, brons', 4594.4, -2949.2, brons3, 'near'), K('onderdak', 'Onderdak', 4084.5, -2874.2, onderdak, 'near'), K('waterpomp', 'Waterpomp De Driesprong', 4134.6, -3176.9, pomp, 'near'), K('hinkelend-meisje', 'Hinkelend meisje', 5203.2, -2933.3, hinkel, 'near'), K('drie-stenen', 'Beeld in drie delen', 4211.2, -3369.6, stenen, 'near'), K('twee-blokken', 'Steen aan de Huygensstraat', 4272.1, -2170.3, blokken, 'near')];
