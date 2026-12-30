// The Bolwoningen at Bollenveld (1984, Dries Kreijkamp): fifty sphere houses of glass-fibre cement on a concrete cylinder.
// Measured: place of every sphere and direction of its storage cabin (register outlines, circle of 2.9 m fitted), top at 7.8 m (AHN).
// From photos (sizes scaled with the sphere): every sphere stands the same way round. One big window low on the south-east, a row of four big ones above it to the
// south-west, two small ones on the north side with the front door under the left one, vent pipe and vent cap on top, seam at the equator.
// Invented: which blind hangs in which window.
import { L, PI, sin, cos, min, max, abs, floor } from './d7-kit.mjs';

const R = 2.9, HC = 4.9, RC = 1.68, HK = 2.54, rad = PI / 180;
const HUIS = `1 202246 139.15 4454.39 131, 3 271151 130.91 4454.88 242, 5 261269 126.43 4447.94 152, 7 221729 130.15 4440.66 109, 9 211298 138.48 4442.68 113,
  11 221953 139.96 4434.15 282, 13 221728 148.2 4433.7 257, 15 251045 156.27 4442.44 156, 17 261489 150.35 4448.64 182, 19 231465 156.95 4454.12 231,
  21 248364 151.04 4460.35 99, 23 231466 155.52 4467.27 240, 25 202141 163.76 4466.76 263, 27 211501 165.21 4458.27 297, 29 241232 173.43 4457.88 272,
  31 241350 177.94 4464.73 157, 33 261298 171.99 4470.97 111, 35 211746 176.5 4477.85 111, 37 271052 184.71 4477.37 278, 39 221746 188.4 4470.1 264,
  41 260731 202.01 4482.37 114, 43 241349 193.63 4480.81 133, 45 211902 190.43 4488.32 102, 47 261121 195.16 4494.98 246, 49 251386 203.08 4491.57 266,
  51 261297 208 4498.18 159, 53 261487 203.89 4504.55 154, 55 261488 196.27 4504.17 126, 57 202312 192.96 4511.65 174, 59 202313 197.83 4518.3 247,
  61 221298 206.01 4517.32 248, 63 212016 207.88 4510.01 280, 65 241223 215.51 4510.4 276, 67 211941 214.43 4523.1 191, 69 231531 208.8 4529.61 102,
  71 261256 213.7 4536.32 244, 73 261486 221.88 4535.33 272, 75 271208 222.83 4526.81 284, 77 261349 231.04 4525.86 279, 79 211805 234.54 4532.65 186,
  81 202525 230.35 4539.03 165, 83 271209 242.07 4533.07 281, 85 221967 244.33 4525.61 187, 87 251591 238.41 4520.39 147, 89 231274 244.07 4513.75 190,
  91 231530 253.4 4511.5 234, 93 248029 258.25 4518.16 167, 95 271210 253.63 4524.55 210, 97 211942 259.59 4529.8 184, 99 251688 253.94 4536.33 180`
  .split(',').map((s) => s.trim().split(/\s+/).map(Number));

const WIT = [238, 235, 225], BETON = [128, 127, 114], KADER = [58, 63, 70], DONKER = [40, 43, 48], KAST = [226, 225, 216];
const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
// what hangs behind the glass: null = dark glass that mirrors the sky
const GORDIJN = [null, null, null, null, null, null, [214, 214, 208], [196, 190, 210], [206, 212, 196], [226, 208, 120], [112, 42, 48], [64, 132, 136], [92, 84, 96], [204, 146, 158]];

/** Smooth body of revolution on x, y; buig moves a point (flat places behind the windows). prof: [[radius, height, normal out, normal up, colour(k), shade], ...] from low to high. */
function draai(M, x, y, prof, n, layer, su = 1, buig = (p) => p) {
  const id = prof.map(([r, h, no, nu, col, sh], i) => Array.from({ length: n + 1 }, (_, k) => { const a = (k % n) * 2 * PI / n; return M.vert(buig([x + r * cos(a), y + r * sin(a), h]), [k * su, i * .5], layer, [no * cos(a), no * sin(a), nu], typeof col === 'function' ? col(k % n) : col, sh, 0); }));
  for (let i = 0; i + 1 < id.length; i++) for (let k = 0; k < n; k++) { const a = id[i][k], b = id[i][k + 1], c = id[i + 1][k + 1], d = id[i + 1][k]; if (a !== b) M.idx.push(a, b, c); if (c !== d) M.idx.push(a, c, d); }
}

function bol(M, api, [nr, , x, y, cab]) {
  const { far } = api, g = api.H(x, y), z0 = g + HC, seed = nr * 17;
  // ---- sphere: smooth normals, rain streaks per meridian, greyer below the equator and just above the cylinder
  const N = far ? 12 : 24, lat = far ? [-54, -30, 0, 32, 62, 90] : [-54.6, -46, -34, -22, -10, 2, 14, 26, 38, 50, 62, 75, 90];
  const vuil = Array.from({ length: N }, (_, k) => rnd(seed + k * 3.7));
  // direction on the sphere: bearing (0 = north, clockwise) and latitude; r = to the right for somebody who looks at it, u = up
  const punt = (b, f) => { const B = b * rad, F = f * rad; return { n: [sin(B) * cos(F), cos(B) * cos(F), sin(F)], r: [-cos(B), sin(B), 0], u: [-sin(F) * sin(B), -sin(F) * cos(B), cos(F)] }; };
  const RAAM = [[137, -15.5, .59], ...[0, 1, 2, 3].map((k) => [136.5 + 35 * k, 29.5, .59]), [52, 13, .32], [341, 13, .32]], vlak = RAAM.map(([b, f, r]) => [...punt(b, f).n, Math.sqrt(R * R - r * r) - .015]);
  draai(M, x, y, lat.map((f) => { const p = f * rad, c = cos(p), s = sin(p); return [R * c, z0 + R * s, c, s, (k) => { const v = far ? .3 : vuil[k], w = f > 2 ? 1 - v * v * .15 * (1 - f / 100) : .97 - v * .1 - max(0, -f - 10) * .0042; return [WIT[0] * w, WIT[1] * w, WIT[2] * (w - (f > 20 ? v * .035 : .012))]; }, f < -40 ? .7 : f < -20 ? .88 : 1]; }), N, L.PLASTER, .23, far ? undefined : (p) => { for (const [a, b, c, d] of vlak) { const e = (p[0] - x) * a + (p[1] - y) * b + (p[2] - z0) * c - d; if (e > 0) return [p[0] - a * e, p[1] - b * e, p[2] - c * e]; } return p; });
  const raam = ([b, f, ro], i) => { const kap = ro > .5, Z = Math.sqrt(R * R - ro * ro);
    const { n, r, u } = punt(b, f), P = (a, q, d) => { const c = cos(a) * q, s = sin(a) * q; return [x + n[0] * d + r[0] * c + u[0] * s, y + n[1] * d + r[1] * c + u[1] * s, z0 + n[2] * d + r[2] * c + u[2] * s]; }, NN = [...n, 1], m = far ? 6 : kap ? 16 : 12, d = Z + .005, ri = ro - (kap ? .115 : .095), A = (k) => k * 2 * PI / m;
    if (far) { if (kap) M.poly(Array.from({ length: m }, (_, k) => P(A(k), ro, R + .05)), Array.from({ length: m }, (_, k) => [.5 + .3 * cos(A(k)), .5 + .3 * sin(A(k))]), L.WIN_ONE, KADER, { n: NN }); return; }
    const g0 = GORDIJN[floor(rnd(seed + i * 7.3 + 2) * GORDIJN.length)], glas = d - .015;
    M.poly(Array.from({ length: m }, (_, k) => P(A(k), ri, glas)), Array.from({ length: m }, (_, k) => [.5 + .38 * cos(A(k)), .5 + .38 * sin(A(k))]), g0 ? L.PLAIN : L.WIN_ONE, g0 ?? KADER, { n: NN, shade: g0 ? .8 : 1 });
    for (let k = 0; k < m; k++) {
      M.poly([P(A(k), ri, d + .03), P(A(k), ro, d + .01), P(A(k + 1), ro, d + .01), P(A(k + 1), ri, d + .03)], [[0, 0], [0, .1], [.2, .1], [.2, 0]], L.PLAIN, KADER, { n: NN }); // frame
      M.poly([P(A(k), ro, d + .01), P(A(k), ro + .01, d - .09), P(A(k + 1), ro + .01, d - .09), P(A(k + 1), ro, d + .01)], [[0, 0], [0, .1], [.2, .1], [.2, 0]], L.PLAIN, DONKER, { shade: .8 }); // its edge down to the shell
    }
    if (!kap) return; // dark rain hood: an arc over the top half, a hand off the frame
    const h = 9, B = (k) => (-22 + 224 * k / h) * rad, q0 = ro + .03, q1 = ro + .07, dk = (q) => Math.sqrt(R * R - q * q) - .04;
    for (let k = 0; k < h; k++) { M.poly([P(B(k), q0, d + .015), P(B(k), q1, d + .005), P(B(k + 1), q1, d + .005), P(B(k + 1), q0, d + .015)], [[0, 0], [0, .1], [.2, .1], [.2, 0]], L.PLAIN, DONKER, { n: NN }); M.poly([P(B(k), q1, d + .005), P(B(k), q1, dk(q1)), P(B(k + 1), q1, dk(q1)), P(B(k + 1), q1, d + .005)], [[0, 0], [0, .1], [.2, .1], [.2, 0]], L.PLAIN, DONKER, { shade: .8 }); }
    M.poly([P(-PI / 2 - .09, ro + .02, d + .06), P(-PI / 2 + .09, ro + .02, d + .06), P(-PI / 2 + .05, ro + .1, d + .02), P(-PI / 2 - .05, ro + .1, d + .02)].reverse(), [[0, 0], [.1, 0], [.1, .1], [0, .1]], L.PLAIN, DONKER, { n: NN, two: true }); // handle of the tilting window
  };
  RAAM.forEach(raam);
  // ---- cylinder with the light rim that carries the shell
  const n = far ? 8 : 20, cil = (r0, h0, r1, h1, col, sh0, sh1) => draai(M, x, y, [[r0, h0, 1, 0, col, sh0], [r1, h1, 1, 0, col, sh1]], n, L.CONCRETE, .26);
  cil(RC, g - .5, RC, g + HK, BETON, .92, .62);
  // ---- storage cabin (1993): sector of a ring, two portholes in the curved front
  const C = (b, r, z) => [x + r * sin(b * rad), y + r * cos(b * rad), z], q = far ? 1 : 4, dak = g + 2.22, buiten = 3.6, half = 32;
  for (let k = 0; k < q; k++) { // seen from outside the front runs from the largest bearing (left) to the smallest
    const b0 = cab + half - k * 2 * half / q, b1 = b0 - 2 * half / q, w = buiten * 2 * half * rad / q;
    M.poly([C(b0, buiten, g - .4), C(b1, buiten, g - .4), C(b1, buiten, dak - .06), C(b0, buiten, dak - .06)], [[0, 0], [w / 3, 0], [w / 3, .87], [0, .87]], L.PLASTER, KAST, { shade: [.84, .84, 1, 1] });
    M.poly([C(b0, buiten + .03, dak), C(b1, buiten + .03, dak), C(b1, RC - .05, dak + .08), C(b0, RC - .05, dak + .08)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [198, 198, 190], {});
    if (!far) M.poly([C(b0, buiten + .03, dak - .08), C(b1, buiten + .03, dak - .08), C(b1, buiten + .03, dak), C(b0, buiten + .03, dak)], [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, [206, 206, 200], {});
  }
  for (const s of [1, -1]) { const b = cab + s * half, r = [C(b, RC - .05, g - .4), C(b, buiten, g - .4), C(b, buiten, dak - .02), C(b, RC - .05, dak + .06)]; M.poly(s > 0 ? r : r.reverse(), [[0, 0], [.65, 0], [.65, .87], [0, .87]], L.PLASTER, KAST, { shade: s > 0 ? [.8, .84, 1, .9] : [.9, 1, .84, .8] }); }
  if (far) return;
  for (let k = 0; k < 20; k++) { const a = k * PI / 10, b = a + PI / 10, Q = (r, t, z) => [x + r * cos(t), y + r * sin(t), z]; // rim
    M.poly([Q(1.77, a, g + HK - .03), Q(1.77, b, g + HK - .03), Q(1.77, b, g + HK + .03), Q(1.77, a, g + HK + .03)], [[0, 0], [.2, 0], [.2, .05], [0, .05]], L.PLAIN, [190, 188, 178], { shade: .8 }); }
  for (const s of [1, -1]) { // portholes: dark dome glass in a thin light ring, 1.3 m apart
    const b = cab + s * 10.5, m = plat(x, y, b, buiten, half * 2 / q); for (const [r, d, col, layer, sh] of [[.33, .012, [150, 150, 146], L.PLAIN, 1], [.29, .03, DONKER, L.WIN_ONE, 1]]) M.poly(Array.from({ length: 12 }, (_, k) => m(cos(k * PI / 6) * r, dak - .5 + sin(k * PI / 6) * r, d)), Array.from({ length: 12 }, (_, k) => [.5 + .36 * cos(k * PI / 6), .5 + .36 * sin(k * PI / 6)]), layer, col, { shade: sh });
  }
  { // door of the cabin around one porthole: thin line with a round top
    const m = plat(x, y, cab + 10.5, buiten, 16), pts = [[-.42, .1], ...Array.from({ length: 9 }, (_, k) => [-.42 * cos(k * PI / 8), 1.6 + .42 * sin(k * PI / 8)]), [.42, .1]];
    for (let k = 0; k + 1 < pts.length; k++) { const [a, c] = pts[k], [e, f] = pts[k + 1], l = Math.hypot(e - a, f - c), t = [(f - c) / l * .012, -(e - a) / l * .012]; M.poly([m(a - t[0], g + c - t[1], .008), m(a + t[0], g + c + t[1], .008), m(e + t[0], g + f + t[1], .008), m(e - t[0], g + f - t[1], .008)], [[0, 0], [.1, 0], [.1, .1], [0, .1]], L.PLAIN, [120, 122, 122], { two: true }); }
  }
  { // front door: white arched reveal with a narrow arched glass, always to the north-north-west, number plate and lamp beside it
    const m = plat(x, y, 340, RC, 18), boog = (w, h, z, d) => [m(-w / 2, z, d), m(w / 2, z, d), ...Array.from({ length: 9 }, (_, k) => m(w / 2 * cos(k * PI / 8), z + h - w / 2 + w / 2 * sin(k * PI / 8), d))], uv = (w, h) => [[0, 0], [1, 0], ...Array.from({ length: 9 }, (_, k) => [.5 + .5 * cos(k * PI / 8), (h - w / 2 + w / 2 * sin(k * PI / 8)) / h])], a = 2.16;
    M.poly(boog(.96, a, g, .05), uv(.96, a), L.PLAIN, [236, 236, 230], { shade: .9 }); M.poly(boog(.38, 1.5, g + .5, .06), uv(.38, 1.5).map(([p, t]) => [.15 + p * .7, .1 + t * .8]), L.WIN_ONE, DONKER, { shade: .9 });
    const kast = (u, z, w, h, d, col, s = 1) => { const f = [m(u - w / 2, z, d), m(u + w / 2, z, d), m(u + w / 2, z + h, d), m(u - w / 2, z + h, d)]; M.poly(f, [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { shade: s }); };
    kast(.68, g + 1.45, .16, .12, .1, [240, 240, 236]); kast(.7, g + 1.72, .13, .2, .16, DONKER); kast(-.95, g + 1.8, .15, .16, .16, [30, 30, 30]);
  }
  // ---- on the top: vent pipe with a cap to the north-east, flat cap beside the pole
  { const vx = x + 1.25 * sin(45 * rad), vy = y + 1.25 * cos(45 * rad), v = z0 + 2.56; M.frustum(vx, vy, v, .15, v + .5, .15, 8, L.PLAIN, [226, 224, 214]); M.frustum(vx, vy, v + .5, .2, v + .58, .2, 8, L.PLAIN, [206, 204, 196], { cap: true }); M.frustum(vx, vy, v + .38, .18, v + .42, .18, 8, L.PLAIN, [206, 204, 196], { cap: true });
    const cx = x + .42 * sin(225 * rad), cy = y + .42 * cos(225 * rad); M.frustum(cx, cy, z0 + 2.84, .17, z0 + 2.97, .17, 8, L.PLAIN, [216, 214, 204], { cap: true }); }
  // ---- seam at the equator
  for (let k = 0; k < N; k++) { const a = k * 2 * PI / N, b = a + 2 * PI / N, Q = (r, t, z) => M.vert([x + r * cos(t), y + r * sin(t), z], [t, 0], L.PLAIN, [cos(t), sin(t), 0], [205, 202, 192], .95, 0), i = [Q(R + .012, a, z0 - .02), Q(R + .012, b, z0 - .02), Q(R + .012, b, z0 + .02), Q(R + .012, a, z0 + .02)]; M.idx.push(i[0], i[1], i[2], i[0], i[2], i[3]); }
}
/** Flat patch on a cylinder of radius r at bearing b: (u to the right, height, distance in front of the facet) => point. The facets of the drawn cylinder lie a bit inside the circle. */
function plat(x, y, b, r, seg) { const B = b * rad, n = [sin(B), cos(B)], t = [-cos(B), sin(B)], rr = r * cos(seg / 4 * rad); return (u, z, d) => [x + n[0] * (rr + d) + t[0] * u, y + n[1] * (rr + d) + t[1] * u, z]; }

export default HUIS.map((h) => ({ id: `d7-bol-${h[0]}`, ...(h[0] === 41 ? { naam: 'Bolwoningen', soort: 'gebouw' } : {}), bag: `0796100000${h[1]}`, at: [h[2], h[3]], build: (M, api) => bol(M, api, h) }));
