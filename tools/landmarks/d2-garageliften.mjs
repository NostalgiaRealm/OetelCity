// The five entrances of the car park under the Paleiskwartier, every 60 m along the west side of the pond: a lift box of milky glass in a light steel frame
// below a leaf-shaped metal roof on one round post. Place and outline of the roofs from the topographic map, height (3.4 m) from the laser; the box and the
// post after a street picture of 2016, their measures are estimated. The roofs themselves come from the ordinary canopies (tools/modules/gevel-los.mjs).
import { L, prisma, kolom, plane, doos, ccw } from './d2-kit.mjs';

const P = [[-998.22, -86.15], [-1013.27, -144.27], [-1028.27, -202.29], [-1043.29, -260.29], [-1058.33, -318.38]], u = [-.9669, .2552], v = [.2552, .9669];
const staal = [196, 199, 196], glas = [168, 180, 178];
const kist = (c) => (M, { H, dsm, far }) => {
  const at = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b], R = ccw([at(-1.35, -.65), at(1.35, -.65), at(1.35, .65), at(-1.35, .65)]), g = H(...c), z = g + 2.35, dak = Math.max(g + 2.8, Math.min(g + 4, dsm?.(...c) || g + 3.4)) - .1;
  prisma(M, R, g - .3, z, L.PLAIN, glas, { kap: [L.PLAIN, staal] }); if (far) return;
  R.forEach((a, i) => { const pl = plane(a, R[(i + 1) % 4]), W = pl.W; for (const q of [0, W - .09]) doos(M, pl, q, q + .09, g - .2, z + .02, .05, L.PLAIN, staal); for (let k = 0; k < 6; k++) doos(M, pl, .09, W - .09, g + .05 + k * .44, g + .13 + k * .44, .03, L.PLAIN, staal); }); // frame and the bars across the glass
  kolom(M, ...at(-1.75, 0), g - .2, dak, .09, staal, { n: 8 });
};

// The low wall between the Statenlaan and the grass at the pond, one straight line of 355 m (measured: topographic map). The laser sees no top above the grass, which
// lies half a metre higher than the street: a retaining wall, its top drawn just above the grass (assumed, as is the concrete). It takes the place of the ordinary
// walls: those took the trees above them for their height and came out as brick slabs of 2.4 m. Open at the car park entrances, as the paving there shows.
const A = [-977.8, 8.2], B = [-1066.7, -335.8], LEN = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], n = [-d[1], d[0]];
const op = (s, w = 0) => [A[0] + d[0] * s + n[0] * w, A[1] + d[1] * s + n[1] * w], langs = (c) => (c[0] - A[0]) * d[0] + (c[1] - A[1]) * d[1], OPEN = P.map((c) => [langs(c) - 3, langs(c) + 3.2]);
const BALK = [[-2.77, -2.15], [2.33, -3.47]], KORT = P.flatMap((c) => [.1, .4, .81].map((t) => [c[0] - 2.77 + 5.1 * t, c[1] - 2.15 - 1.32 * t])); // a low bar of 5 m beside every entrance (register; drawn as slabs of 2 m for the same reason)
export const NO_FENCE = [...KORT, ...Array.from({ length: Math.ceil(LEN / 1.4) + 1 }, (_, i) => op(i * 1.4).map((v) => Math.round(v * 100) / 100))];
const muur = (M, H, s0, s1) => { const S = [s0, s1, ...OPEN.flat()].filter((s) => s >= s0 && s <= s1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < S.length; i++) { if (OPEN.some(([a, b]) => (S[i] + S[i + 1]) / 2 > a && (S[i] + S[i + 1]) / 2 < b)) continue; const m = Math.max(1, Math.round((S[i + 1] - S[i]) / 5)), T = Array.from({ length: m + 1 }, (_, k) => { const s = S[i] + (S[i + 1] - S[i]) * k / m, hs = [H(...op(s, 1.1)), H(...op(s, -1.1))]; return { s, g: Math.min(...hs) - .25, z: Math.max(Math.min(...hs) + .45, Math.max(...hs) + .1) }; });
    for (let k = 0; k < m; k++) { const a = T[k], b = T[k + 1], w = (b.s - a.s) / 2; for (const e of [.18, -.18]) { const q = [[...op(a.s, e), a.g], [...op(b.s, e), b.g], [...op(b.s, e), b.z], [...op(a.s, e), a.z]], uv = [[0, 0], [w, 0], [w, .4], [0, .4]]; e < 0 ? M.poly(q, uv, L.CONCRETE, beton, {}) : M.poly(q.reverse(), uv.reverse(), L.CONCRETE, beton, {}); }
      M.poly([[...op(a.s, -.22), a.z], [...op(b.s, -.22), b.z], [...op(b.s, .22), b.z], [...op(a.s, .22), a.z]], [[0, 0], [w, 0], [w, .2], [0, .2]], L.CONCRETE, dek, {}); }
    for (const [t, r] of [[T[0], 1], [T[m], -1]]) { const q = [[...op(t.s, .18 * r), t.g], [...op(t.s, -.18 * r), t.g], [...op(t.s, -.18 * r), t.z], [...op(t.s, .18 * r), t.z]]; M.poly(q, [[0, 0], [.18, 0], [.18, .4], [0, .4]], L.CONCRETE, beton, { two: true }); } } };
const beton = [168, 165, 156], dek = [184, 181, 172], half = (langs(P[1]) - langs(P[0])) / 2;
export default [{ id: 'd2-vijvermuur', naam: 'Muur Hofvijver', soort: 'kunst', at: op(33), build: (M, { H, far }) => { if (!far) muur(M, H, 0, langs(P[0]) - half); } },
  ...P.map((c, i) => ({ id: `d2-garagelift-${i + 1}`, naam: 'Garage-ingang Hofvijver', soort: 'kunst', at: c, build(M, api) { kist(c)(M, api); if (!api.far) { const [a, b] = BALK.map((q) => [c[0] + q[0], c[1] + q[1]]), w = [.045, .174], q = [[a[0] - w[0], a[1] - w[1]], [b[0] - w[0], b[1] - w[1]], [b[0] + w[0], b[1] + w[1]], [a[0] + w[0], a[1] + w[1]]], g = api.H(...a); prisma(M, q, g - .3, g + .45, L.CONCRETE, beton, { kap: [L.CONCRETE, dek] }); } if (!api.far) muur(M, api.H, langs(c) - half, Math.min(LEN, langs(c) + half)); } }))];
