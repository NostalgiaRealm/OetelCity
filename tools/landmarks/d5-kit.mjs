// Tools for the landmarks of district D5 (De Muntel, De Vliert, Orthenpoort, De Hinthamerpoort, Graafsebuurt). No landmarks in this file.
// The base (walls with openings, slabs, roofs, railings) is the kit of district D4; here come stands, lattice masts, sloping roofs, domes and window rows.
import { L, plane, wall, flat, slab, roof, grow, kader, staaf } from './d4-kit.mjs';
export * from './d4-kit.mjs';
const { PI, hypot, cos, sin, max, min, round, abs, atan2 } = Math;

/** Quad or polygon with plain texture coordinates (metres / s) in its own plane; two = visible from both sides. */
export function vlak(M, pts, layer, col, { s = 2, two = false, shade = 1, uv } = {}) {
  const a = pts[0], b = pts[1], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, e = [0, 1, 2].map((i) => (b[i] - a[i]) / l), S = Array.isArray(s) ? s : [s, s];
  M.poly(pts, uv ?? pts.map((p) => { const q = [0, 1, 2].map((i) => p[i] - a[i]), x = q[0] * e[0] + q[1] * e[1] + q[2] * e[2]; return [x / S[0], Math.sqrt(max(0, q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - x * x)) / S[1]]; }), layer, col, { two, shade });
}
/** Sheet with thickness: top polygon (3D, counter-clockwise from above), underside and edges. */
export function dekplaat(M, top, dik, [l1, c1], [l2, c2], rand = c1, s = 2) {
  vlak(M, top, l1, c1, { s }); vlak(M, [...top].reverse().map((p) => [p[0], p[1], p[2] - dik]), l2, c2, { s, shade: .62 });
  top.forEach((p, i) => { const q = top[(i + 1) % top.length]; vlak(M, [[p[0], p[1], p[2] - dik], [q[0], q[1], q[2] - dik], q, p], L.PLAIN, rand, { shade: .95 }); });
}
/** Rows of seats behind the front edge a-b (seats look out to the right of a > b). z0 height of the first row, n rows, dep/rise per row.
 *  vak: [[u0, u1, layer, colour], ...] blocks of seats, gang: [[u0, u1, colour], ...] stairs between them. */
export function tribune(M, a, b, z0, n, dep, rise, { vak, gang = [], beton = [148, 146, 140], z = z0 - 1.6 } = {}) {
  const pl = plane(a, b), P = pl.P, W = pl.W; vlak(M, [P(0, z), P(W, z), P(W, z0), P(0, z0)], L.CONCRETE, beton, { s: 3.6 });
  for (let k = 0; k < n; k++) { const d = -k * dep, h = z0 + k * rise; if (k) vlak(M, [P(0, h - rise, d), P(W, h - rise, d), P(W, h, d), P(0, h, d)], L.CONCRETE, beton, { s: 3.6, shade: .8 }); vlak(M, [P(0, h, d), P(W, h, d), P(W, h, d - dep), P(0, h, d - dep)], L.CONCRETE, beton, { s: 3.6, shade: .92 }); }
  for (const [u0, u1, layer, col] of vak) for (let k = 0; k < n; k++) { const h = z0 + k * rise, d = -k * dep - .3, m = (u1 - u0) / 4.08, o = (k * 3 % 8) / 8; vlak(M, [P(u0, h + .06, d), P(u1, h + .06, d), P(u1, h + .5, d - .34), P(u0, h + .5, d - .34)], layer, col, { uv: [[o, 0], [o + m, 0], [o + m, 1], [o, 1]] }); }
  for (const [u0, u1, col] of gang) for (let k = 0; k < n; k++) slab(M, pl, u0, u1, z0 + k * rise, z0 + (k + .5) * rise, -(k + .5) * dep, col, L.PLAIN, { back: -(k + 1) * dep, nobot: true });
  return pl;
}
/** Lattice beam between two points: chords and zigzag, h high, hanging below the line. */
export function vakwerk(M, p, q, h, n, col, dik = .09) {
  const X = (t, dz) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + dz], lat = (a, b, w = dik) => M.poly([[a[0], a[1], a[2] - w], [b[0], b[1], b[2] - w], [b[0], b[1], b[2] + w], [a[0], a[1], a[2] + w]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { two: true });
  lat(X(0, 0), X(1, 0)); lat(X(0, -h), X(1, -h)); for (let i = 0; i < n; i++) { lat(X(i / n, 0), X((i + .5) / n, -h), dik * .7); lat(X((i + .5) / n, -h), X((i + 1) / n, 0), dik * .7); }
}
/** Four-legged lattice mast from z0 to z1, half width r0 -> r1, m storeys; rot in radians. */
export function mast(M, x, y, z0, z1, r0, r1, m, rot, col, { far = false, dik = .07 } = {}) {
  const c = cos(rot), s = sin(rot), Q = (k, t) => { const r = r0 + (r1 - r0) * t, [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k & 3]; return [x + (a * c - b * s) * r, y + (a * s + b * c) * r, z0 + (z1 - z0) * t]; };
  if (far) { M.frustum(x, y, z0, r0 * .55, z1, r1 * .8, 4, L.PLAIN, col, { rot }); return Q; }
  for (let k = 0; k < 4; k++) staaf(M, Q(k, 0), Q(k, 1), dik, col, { n: 3 });
  const lat = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy, b[2] - a[2]), w = .045, ux = abs(b[2] - a[2]) / l * w, k = hypot(dx, dy) || 1, uz = k / l * w, sg = b[2] > a[2] ? -1 : 1; M.poly([[a[0] - sg * dx / k * ux, a[1] - sg * dy / k * ux, a[2] - uz], [b[0] - sg * dx / k * ux, b[1] - sg * dy / k * ux, b[2] - uz], [b[0] + sg * dx / k * ux, b[1] + sg * dy / k * ux, b[2] + uz], [a[0] + sg * dx / k * ux, a[1] + sg * dy / k * ux, a[2] + uz]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { two: true }); };
  const t = (i) => 1 - (1 - i / m) ** 1.25; for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) { lat(Q(k, t(i)), Q(k + 1, t(i + 1))); lat(Q(k + 1, t(i)), Q(k, t(i + 1))); if (i) lat(Q(k, t(i)), Q(k + 1, t(i))); }
  return Q;
}
/** Small windows on a wall plane: list of u, sill, width, height. */
export const ruitjes = (M, pl, us, z, w, h, col = [44, 48, 52], layer = L.WIN_ONE, d = .02) => { for (const u of us) flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h], [u - w / 2, z + h]], d, layer, col, { uv: 'one', shade: .95 }); };
/** Continuous window strip on a wall plane; one pane is p metres wide. */
export const strook = (M, pl, u0, u1, z, h, col = [44, 48, 52], { p = 1.2, d = .02, layer = L.D4_BAND } = {}) => { if (u1 - u0 > .3) flat(M, pl, [[u0, z], [u1, z], [u1, z + h], [u0, z + h]], d, layer, col, { uv: [max(.25, round((u1 - u0) / p) / 4), 1], shade: .95 }); };
/** Round tube along a line of points [x, y, z] (water slide). */
export function buis(M, pts, r, col, n = 7) {
  const ring = pts.map((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], t = [0, 1, 2].map((k) => b[k] - a[k]), l = hypot(...t) || 1, [x, y, z] = t.map((v) => v / l), q = hypot(x, y) || 1, s = [-y / q, x / q, 0], w = [y * s[2] - z * s[1], z * s[0] - x * s[2], x * s[1] - y * s[0]]; return Array.from({ length: n }, (_, k) => { const f = 2 * PI * k / n; return [0, 1, 2].map((m) => p[m] + r * (cos(f) * s[m] + sin(f) * w[m])); }); });
  for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++) { const e = (k + 1) % n; M.poly([ring[i][k], ring[i + 1][k], ring[i + 1][e], ring[i][e]].reverse(), [[0, 0], [1, 0], [1, .3], [0, .3]], L.PLAIN, col, { shade: .82 + .18 * sin(2 * PI * (k + .5) / n) }); }
}
export const rij = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + .5) / n);
/** Half dome (or part of a sphere) on a round base. */
export function koepel(M, x, y, z, r, col, { n = 16, m = 6, h = r, layer = L.PLAIN, van = 0 } = {}) { const q = (i, j) => { const f = van + (PI / 2 - van) * j / m, t = 2 * PI * i / n; return [x + r * cos(f) * cos(t), y + r * cos(f) * sin(t), z + h * sin(f)]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const f = j === m - 1 ? [q(i, j), q(i + 1, j), q(i, m)] : [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; M.poly(f, [[0, 0], [.4, 0], [.4, .4], [0, .4]].slice(0, f.length), layer, col, { shade: .86 + .14 * j / m }); } }
/** Small ball. */
export const bal = (M, x, y, z, r, col, n = 6) => koepel(M, x, y, z, r, col, { n, m: 4, van: -1.4 });
/** Gable or half-hipped roof over a rectangle in a frame: T(u, v), ridge along u. eave/ridge heights, over = overhang, wolf = how far the ridge ends stay back (hip). */
export function zadel(M, T, u0, v0, u1, v1, ze, zr, layer, col, { over = .35, wolf = [0, 0], top = (v0 + v1) / 2, goot, end = 0 } = {}) {
  const e = over, k = (zr - ze) / (top - v0), l = (zr - ze) / (v1 - top), a = u0 - end, b = u1 + end, P = (u, v, z) => [...T(u, v), z], zf = ze - e * k, zb = ze - e * l, r0 = u0 + wolf[0] - (wolf[0] ? 0 : end), r1 = u1 - wolf[1] + (wolf[1] ? 0 : end);
  roof(M, [P(a - (wolf[0] ? e : 0), v0 - e, zf), P(b + (wolf[1] ? e : 0), v0 - e, zf), P(r1, top, zr), P(r0, top, zr)], layer, col); roof(M, [P(b + (wolf[1] ? e : 0), v1 + e, zb), P(a - (wolf[0] ? e : 0), v1 + e, zb), P(r0, top, zr), P(r1, top, zr)], layer, col);
  if (wolf[0]) roof(M, [P(a - e, v1 + e, zb), P(a - e, v0 - e, zf), P(r0, top, zr)], layer, col); if (wolf[1]) roof(M, [P(b + e, v0 - e, zf), P(b + e, v1 + e, zb), P(r1, top, zr)], layer, col);
  if (goot) for (const [v, s, z] of [[v0 - e, -1, zf], [v1 + e, 1, zb]]) { const A = T(s < 0 ? a : b, v), B = T(s < 0 ? b : a, v), pl = plane(A, B); slab(M, pl, 0, pl.W, z - .16, z + .06, .1, goot, L.PLAIN, { back: -e }); }
}
/** Gable wall: rectangle with a triangle, from a to b, eaves ze and ridge zr at the middle (or at t). */
export const topgevel = (M, a, b, z0, ze, zr, o = {}, t = .5) => { const W = hypot(b[0] - a[0], b[1] - a[1]); return wall(M, a, b, z0, [[0, ze], [W * t, zr], [W, ze]], o); };
export const hoek = (a, b) => atan2(b[1] - a[1], b[0] - a[0]);
export { grow, kader, min };
export default [];
