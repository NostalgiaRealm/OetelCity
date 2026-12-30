// Toolkit for the modern buildings of district D2 (station area, Paleiskwartier, Willemspoort, Boschveld). No landmarks in this file.
// Points are WORLD metres [x, y north, h NAP]. A wall runs from a to b with the outside on its right; on a wall u = metres along it, z = height,
// d = metres in front of it (negative = behind). Modern fronts live by rhythm and depth, so a front is made of long bands and piers with the
// windows behind them: real reveals for about 8 triangles per window.
import earcut, { flatten } from 'earcut';
import { L } from '../../src/world/format.js';
import { OFF } from '../config.mjs';
import { at } from '../lib/ground.mjs';
import { normal } from '../lib/mesh.mjs';

const { PI, sin, cos, hypot, min, max, abs, round, floor, ceil, atan2, sqrt } = Math;
export { L, normal, PI, sin, cos, hypot, min, max, abs, round, floor, ceil, atan2, sqrt };

const UV = { [L.BRICK]: [3, 2.6], [L.STRIPES]: [3, 2.6], [L.STONE]: [3.2, 3.2], [L.PLASTER]: [3, 3], [L.LEAD]: [2.4, 2.4], [L.SLATE]: [2, 2], [L.TILES]: [1.9, 1.9], [L.RELIEF]: [1.6, 1.6], [L.BOARDS]: [1.6, 2], [L.QUAY]: [3, 2.6], [L.SLABS]: [3.6, 3.6], [L.CONCRETE]: [3.2, 3.2], [L.SHUTTER]: [2, 1.6], [L.D2_ALU]: [2.4, 2.4], [L.D2_ROEST]: [4, 4], [L.D2_LAMEL]: [2, 2], [L.D2_TREDEN]: [2, 2.4], [L.CLINKER]: [1.6, 1.6], [L.FLATROOF]: [4, 4], [L.D2_KANTOOR]: [7, 3.5], [L.D2_GLAS]: [6, 6], [L.GRASS]: [5, 5], [L.PLANTS]: [3, 3] };
export const uvOf = (l) => UV[l] ?? [2, 2];
/** Walls get a little darker near the street. */
export const lit = (z, g) => g === undefined ? 1 : min(1, .82 + max(0, z - g) * .06);
export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const dim = (c, k) => c.map((v) => min(255, v * k));

/** Coordinates on the wall a-b: P(u, z, d). */
export function plane(a, b) { const W = dist(a, b) || 1e-6, t = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], n = [t[1], -t[0]], P = (u, z, d = 0) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d, z]; return { a, b, W, t, n, P, Q: (u, d = 0) => P(u, 0, d).slice(0, 2), rot: atan2(t[1], t[0]) }; }
/** Local frame: origin o, u axis along angle rot (radians): F(u, v) => [x, y]. */
export const frame = (o, rot) => { const c = cos(rot), s = sin(rot), F = (u, v) => [o[0] + u * c - v * s, o[1] + u * s + v * c]; F.inv = ([x, y]) => [(x - o[0]) * c + (y - o[1]) * s, -(x - o[0]) * s + (y - o[1]) * c]; F.rot = rot; return F; };
export const rect = (F, u0, v0, u1, v1) => [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)];
export const area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const ccw = (r) => area(r) < 0 ? [...r].reverse() : r;
export const mid = (r) => { const s = r.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0]); return [s[0] / r.length, s[1] / r.length]; };
export const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
/** Leaves out points that lie (almost) on a line. */
export function tidy(r, tol = .08) { let p = r.filter((q, i) => dist(q, r[(i + r.length - 1) % r.length]) > .05); for (let k = 0; k < p.length && p.length > 3;) { const a = p[(k + p.length - 1) % p.length], b = p[k], c = p[(k + 1) % p.length], l = dist(a, c) || 1, h = abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l; if (h < tol) p.splice(k, 1); else k++; } return p; }
/** Outline moved outwards by t metres (counter-clockwise ring), or a line moved to its right. */
export function offset(r, t, closed = true) { const N = r.length; return r.map((p, i) => { const a = i || closed ? r[(i + N - 1) % N] : null, b = i < N - 1 || closed ? r[(i + 1) % N] : null, nn = (q, s) => { const l = dist(q, s) || 1; return [(s[1] - q[1]) / l, (q[0] - s[0]) / l]; }, n = a ? nn(a, p) : nn(p, b), m = b ? nn(p, b) : n, k = max(.35, 1 + n[0] * m[0] + n[1] * m[1]); return [p[0] + (n[0] + m[0]) / k * t, p[1] + (n[1] + m[1]) / k * t]; }); }

/** Rectangle on a wall plane. uv 'one' = the whole layer once, [nu, nv] = repeats, else metres. */
export function vlak(M, pl, u0, u1, z0, z1, d, layer, col, { uv, shade = 1, g, two = false, flip = false } = {}) { const s = uvOf(layer), U = uv === 'one' ? [0, 1, 0, 1] : uv ? [0, uv[0], 0, uv[1]] : [u0 / s[0], u1 / s[0], z0 / s[1] % 8, z0 / s[1] % 8 + (z1 - z0) / s[1]], f = [[pl.P(u0, z0, d), [U[0], U[2]]], [pl.P(u1, z0, d), [U[1], U[2]]], [pl.P(u1, z1, d), [U[1], U[3]]], [pl.P(u0, z1, d), [U[0], U[3]]]]; if (flip) f.reverse(); const sh = g === undefined ? shade : f.map((p) => lit(p[0][2], g) * shade); M.poly(f.map((p) => p[0]), f.map((p) => p[1]), layer, col, { shade: sh, two }); }
/** Box on a wall: u0..u1, z0..z1, from depth b (back) to d (front). */
export function doos(M, pl, u0, u1, z0, z1, d, layer, col, { b = 0, ends = true, top = true, bot = true, shade = 1, g } = {}) {
  vlak(M, pl, u0, u1, z0, z1, d, layer, col, { shade, g }); const s = uvOf(layer), P = pl.P, w = (u1 - u0) / s[0], e = (d - b) / s[0], h = (z1 - z0) / s[1], F = (q, a, c, k) => M.poly(q, [[0, 0], [a, 0], [a, c], [0, c]], layer, col, { shade: k * shade });
  if (ends) { F([P(u1, z0, d), P(u1, z0, b), P(u1, z1, b), P(u1, z1, d)], e, h, .9); F([P(u0, z0, b), P(u0, z0, d), P(u0, z1, d), P(u0, z1, b)], e, h, .9); }
  if (top) F([P(u0, z1, d), P(u1, z1, d), P(u1, z1, b), P(u0, z1, b)], w, e, 1); if (bot) F([P(u0, z0, b), P(u1, z0, b), P(u1, z0, d), P(u0, z0, d)], w, e, .62);
}
/** Beam between two points in space, w wide (level) and h high. */
export function balk(M, p, q, w, h, layer, col, { shade = 1, ends = false } = {}) {
  const l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (l < .01) return; const D = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l], k = hypot(D[0], D[1]), A = k < .02 ? [1, 0, 0] : [D[1] / k, -D[0] / k, 0], B = [A[1] * D[2] - A[2] * D[1], A[2] * D[0] - A[0] * D[2], A[0] * D[1] - A[1] * D[0]], up = B[2] < 0 ? B.map((v) => -v) : B, s = uvOf(layer);
  const C = (o, i, j) => [o[0] + A[0] * w / 2 * i + up[0] * h / 2 * j, o[1] + A[1] * w / 2 * i + up[1] * h / 2 * j, o[2] + A[2] * w / 2 * i + up[2] * h / 2 * j], K = [[1, -1], [1, 1], [-1, 1], [-1, -1]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  for (let i = 0; i < 4; i++) { const a = K[i], b = K[(i + 1) % 4]; let f = [C(p, ...a), C(q, ...a), C(q, ...b), C(p, ...b)]; const n = normal(f), c = [(f[0][0] + f[2][0]) / 2 - m[0], (f[0][1] + f[2][1]) / 2 - m[1], (f[0][2] + f[2][2]) / 2 - m[2]]; if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) f = f.reverse(); const e = (i % 2 ? w : h) / s[1]; M.poly(f, [[0, 0], [l / s[0], 0], [l / s[0], e], [0, e]], layer, col, { shade: normal(f)[2] < -.5 ? .66 * shade : shade }); }
  if (ends) for (const [o, r] of [[p, -1], [q, 1]]) { let f = K.map((k2) => C(o, ...k2)); const n = normal(f); if ((n[0] * D[0] + n[1] * D[1] + n[2] * D[2]) * r < 0) f = f.reverse(); M.poly(f, f.map(() => [0, 0]), layer, col, { shade: .9 * shade }); }
}
/** Round bar or pipe between two points. */
export function buis(M, p, q, r, col, n = 5, layer = L.PLAIN, shade = 1) { const l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (l < .01) return; const D = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l], k = hypot(D[0], D[1]), A = k < .02 ? [1, 0, 0] : [D[1] / k, -D[0] / k, 0], B = [A[1] * D[2] - A[2] * D[1], A[2] * D[0] - A[0] * D[2], A[0] * D[1] - A[1] * D[0]], R = (o, a) => [0, 1, 2].map((i) => o[i] + (A[i] * cos(a) + B[i] * sin(a)) * r); for (let i = 0; i < n; i++) { const a = i * 2 * PI / n, b = (i + 1) * 2 * PI / n, m = (a + b) / 2; let f = [R(p, a), R(q, a), R(q, b), R(p, b)]; const c = [0, 1, 2].map((j) => A[j] * cos(m) + B[j] * sin(m)), nn = normal(f); if (nn[0] * c[0] + nn[1] * c[1] + nn[2] * c[2] < 0) f = f.reverse(); M.poly(f, [[0, 0], [l / 2, 0], [l / 2, .3], [0, .3]], layer, col, { shade }); } }
/** Round column. */
export const kolom = (M, x, y, z0, z1, r, col, { n = 8, layer = L.PLAIN, r1 = r, cap = false, rot = 0 } = {}) => M.frustum(x, y, z0, r, z1, r1, n, layer, col, { cap, rot });
/** Any polygon in space (counter-clockwise seen from the front); the texture runs along its lowest direction. */
export function dak(M, pts, layer, col, { shade = 1, two = false } = {}) { const n = normal(pts), l = hypot(n[0], n[1]), e = l < .05 ? [1, 0] : [-n[1] / l, n[0] / l], s = uvOf(layer), c = max(.15, abs(n[2])); M.poly(pts, pts.map((p) => { const x = p[0] - pts[0][0], y = p[1] - pts[0][1]; return [(x * e[0] + y * e[1]) / s[0], l < .05 ? y / s[1] : -(x * n[0] + y * n[1]) / l / c / s[1]]; }), layer, col, { n, shade, two }); }
/** Level polygon with holes at height z. up = false: seen from below. */
export function plaat(M, r, z, layer, col, { holes = [], up = true, shade = 1 } = {}) { const s = uvOf(layer), g = flatten([r, ...holes]), v = [r, ...holes].flat(), t = earcut(g.vertices, g.holes, 2); for (let i = 0; i < t.length; i += 3) { let q = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; const k = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (abs(k) < 1e-5) continue; if ((k < 0) === up) q = [q[0], q[2], q[1]]; M.poly(q.map((p) => [p[0], p[1], typeof z === 'function' ? z(p[0], p[1]) : z]), q.map((p) => [(p[0] - r[0][0]) / s[0], (p[1] - r[0][1]) / s[1]]), layer, col, { shade: up ? shade : shade * .66 }); } }
/** Slab with an outline: top, underside and edge. */
export function schijf(M, r, z0, z1, { top = [L.FLATROOF, [150, 150, 148]], onder, rand, holes = [], shade = 1 } = {}) { r = ccw(r); if (top) plaat(M, r, z1, top[0], top[1], { holes, shade }); if (onder) plaat(M, r, z0, onder[0], onder[1], { holes, up: false, shade }); const e = rand ?? onder ?? top; r.forEach((a, i) => vlak(M, plane(a, r[(i + 1) % r.length]), 0, dist(a, r[(i + 1) % r.length]), z0, z1, 0, e[0], e[1], { shade })); for (const h of holes) { const q = ccw(h).reverse(); q.forEach((a, i) => vlak(M, plane(a, q[(i + 1) % q.length]), 0, dist(a, q[(i + 1) % q.length]), z0, z1, 0, e[0], e[1], { shade: shade * .85 })); } }
/** Upright walls on an outline, with an optional flat roof. */
export function prisma(M, r, z0, z1, layer, col, { g, kap, open = false } = {}) { r = open ? r : ccw(r); r.forEach((a, i) => { if (open && i === r.length - 1) return; const b = r[(i + 1) % r.length]; vlak(M, plane(a, b), 0, dist(a, b), z0, z1, 0, layer, col, { g }); }); if (kap) plaat(M, r, z1, kap[0], kap[1]); }
/** Edge strip around a roof: sticks out `uit`, from z - h to z, with a top b wide. */
export function rand(M, r, z, { uit = .12, h = .5, b = .35, layer = L.PLAIN, col = [190, 190, 188], closed = true } = {}) { r = closed ? ccw(r) : r; const o = offset(r, uit, closed), i = offset(r, -b, closed), N = r.length, s = uvOf(layer); for (let k = 0; k < (closed ? N : N - 1); k++) { const j = (k + 1) % N, w = dist(o[k], o[j]) / s[0], F = (q, c, sh) => M.poly(q, [[0, 0], [w, 0], [w, c / s[1]], [0, c / s[1]]], layer, col, { shade: sh }); F([[...o[k], z - h], [...o[j], z - h], [...o[j], z], [...o[k], z]], h, 1); F([[...o[k], z], [...o[j], z], [...i[j], z], [...i[k], z]], b, 1); if (uit > .03) F([[...r[k], z - h], [...r[j], z - h], [...o[j], z - h], [...o[k], z - h]], uit, .62); } }
/** Profile [[across, z], ...] pushed along a straight line from A to B (across = metres to the right of A->B). Seen from above/outside when the
 *  profile runs from right to left; two = both sides. */
export function trek(M, A, B, prof, layer, col, { two = false, shade = 1, flip = false, uv, start = 0 } = {}) { const l = dist(A, B), t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [t[1], -t[0]], s = uvOf(layer), P = (o, [x, z]) => [o[0] + n[0] * x, o[1] + n[1] * x, z]; let v = start; for (let i = 0; i + 1 < prof.length; i++) { const a = prof[i], b = prof[i + 1], h = hypot(b[0] - a[0], b[1] - a[1]); let f = [P(A, a), P(B, a), P(B, b), P(A, b)], q = uv ? [[0, i / (prof.length - 1) * uv[1]], [uv[0], i / (prof.length - 1) * uv[1]], [uv[0], (i + 1) / (prof.length - 1) * uv[1]], [0, (i + 1) / (prof.length - 1) * uv[1]]] : [[0, v / s[1]], [l / s[0], v / s[1]], [l / s[0], (v + h) / s[1]], [0, (v + h) / s[1]]]; if (flip) { f = f.reverse(); q = q.reverse(); } M.poly(f, q, layer, typeof col === 'function' ? col(i) : col, { shade: Array.isArray(shade) ? shade[i] : shade, two }); v += h; } }

/** Front with a window grid. o: { muur: [layer, col], n (bays) or vak (bay width), lagen (heights of the storeys from z0 up) or h (storey height),
 *  raam: { w, h, z (sill above the floor), p (layer), pc (frame colour), d (depth), rc (reveal colour) } or (i, j, info) => the same, null or an array of
 *  those with du (metres from the middle of the bay), marge (blank wall at both ends), g (street level), plat: windows 3 cm in front without reveals }.
 *  Rows whose windows share one sill and height are built from bands and piers, other rows get real holes. */
export function gevel(M, a, b, z0, z1, o) {
  const pl = plane(a, b), W = pl.W; if (W < .05 || z1 - z0 < .05) return pl; const [ml, mc] = o.muur, far = o.far, marge = o.marge ?? 0, n = o.n ?? max(1, round((W - 2 * marge) / (o.vak ?? 3.6))), bw = (W - 2 * marge) / n, rows = []; let z = z0; const hs = o.lagen ?? Array(max(1, round((z1 - z0 - (o.kroon ?? 0)) / (o.h ?? 3)))).fill(0).map((_, i, q) => (z1 - z0 - (o.kroon ?? 0)) / q.length);
  const V = (u0, u1, y0, y1) => y1 - y0 > .01 && u1 - u0 > .01 && vlak(M, pl, u0, u1, y0, y1, 0, ml, mc, { g: o.g });
  if (far === 'plat') { const r = typeof o.raam === 'function' ? [].concat(o.raam(1, 1, { n, m: hs.length, bw, W }) ?? [])[0] : o.raam; if (r && W > 2.5) vlak(M, pl, 0, W, z0, z1, 0, o.ver ?? L.D2_KANTOOR, mc, { uv: [n / 2, hs.length] }); else V(0, W, z0, z1); return pl; } // whole building in the distance: one sheet per wall
  if (far) { V(0, W, z0, z1); const fl = o.ver ?? L.D2_RUIT; hs.forEach((h, j) => { const r = typeof o.raam === 'function' ? [].concat(o.raam(1, j, { n, m: hs.length, bw, W }) ?? [])[0] : o.raam; if (r && z + r.z + r.h < z1) vlak(M, pl, marge, W - marge, z + r.z, z + r.z + r.h, .12, r.p === L.PLAIN ? L.PLAIN : fl, r.pc ?? [120, 124, 128], { uv: [n, 1], shade: .9 }); z += h; }); return pl; }
  hs.forEach((h, j) => { if (z + .3 > z1) return; const w = []; for (let i = 0; i < n; i++) for (const r of [].concat((typeof o.raam === 'function' ? o.raam(i, j, { n, m: hs.length, bw, W }) : o.raam) ?? [])) { if (!r) continue; const c = marge + (i + .5) * bw + (r.du ?? 0), ww = min(r.w, W), lo = z + r.z, hi = min(z1 - .05, lo + r.h); if (hi - lo > .15 && c - ww / 2 > -.02 && c + ww / 2 < W + .02) w.push({ ...r, u0: max(.01, c - ww / 2), u1: min(W - .01, c + ww / 2), lo, hi }); } w.sort((p, q) => p.u0 - q.u0); rows.push({ z, h, w }); z += h; });
  let low = z0; const put = (r) => { const d = r.d ?? .18; if (o.plat) { vlak(M, pl, r.u0, r.u1, r.lo, r.hi, .03, r.p ?? L.D2_RUIT, r.pc ?? [70, 74, 80], { uv: r.uv ?? 'one' }); return; } vlak(M, pl, r.u0, r.u1, r.lo, r.hi, -d, r.p ?? L.D2_RUIT, r.pc ?? [70, 74, 80], { uv: r.uv ?? 'one', shade: r.shade ?? .97 }); const rc = r.rc ?? mc, P = pl.P, S = (f, k) => M.poly(f, [[0, 0], [.3, 0], [.3, 1], [0, 1]], L.PLAIN, rc, { shade: k }); if (d > .04) { S([P(r.u0, r.lo, 0), P(r.u0, r.lo, -d), P(r.u0, r.hi, -d), P(r.u0, r.hi, 0)], .84); S([P(r.u1, r.lo, -d), P(r.u1, r.lo, 0), P(r.u1, r.hi, 0), P(r.u1, r.hi, -d)], .84); } if (r.over) r.over(pl, r); };
  const strip = (u0, u1, y, d, rc, up) => M.poly(up ? [pl.P(u0, y, 0), pl.P(u1, y, 0), pl.P(u1, y, -d), pl.P(u0, y, -d)] : [pl.P(u0, y, -d), pl.P(u1, y, -d), pl.P(u1, y, 0), pl.P(u0, y, 0)], [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, rc, { shade: up ? 1 : .6 });
  if (o.plat) { V(0, W, z0, z1); for (const r of rows) r.w.forEach(put); return pl; }
  for (const r of rows) { if (!r.w.length) continue; const lo = r.w[0].lo, hi = r.w[0].hi, same = r.w.every((q) => abs(q.lo - lo) < .02 && abs(q.hi - hi) < .02);
    if (same) { V(0, W, low, lo); let u = 0; for (const q of r.w) { V(u, q.u0, lo, hi); u = q.u1; put(q); if ((q.d ?? .18) > .04) { strip(q.u0, q.u1, lo, q.d ?? .18, q.sill ?? q.rc ?? mc, true); strip(q.u0, q.u1, hi, q.d ?? .18, q.rc ?? mc, false); } } V(u, W, lo, hi); low = hi; }
    else { const y0 = min(...r.w.map((q) => q.lo)), y1 = max(...r.w.map((q) => q.hi)); V(0, W, low, y0); let u = 0; for (const q of r.w) { V(u, q.u0, y0, y1); V(q.u0, q.u1, y0, q.lo); V(q.u0, q.u1, q.hi, y1); u = q.u1; put(q); if ((q.d ?? .18) > .04) { strip(q.u0, q.u1, q.lo, q.d ?? .18, q.sill ?? q.rc ?? mc, true); strip(q.u0, q.u1, q.hi, q.d ?? .18, q.rc ?? mc, false); } } V(u, W, y0, y1); low = y1; } }
  V(0, W, low, z1); return pl;
}
/** Large glass front: one sheet of panes (nu x nv) and, close by, real bars in front of it. */
export function glas(M, pl, u0, u1, z0, z1, { d = 0, vak = 1.5, rij = 1.5, col = [120, 126, 130], layer = L.D2_GLAS, bars = true, dik = .07, diep = .09, nu, nv, tint, dicht = true } = {}) { const n = nu ?? max(1, round((u1 - u0) / vak)), m = nv ?? max(1, round((z1 - z0) / rij)); if (dicht) vlak(M, pl, u0, u1, z0, z1, d, layer, tint ?? col, { uv: [n / 4, m / 4] }); if (!bars) return; for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; doos(M, pl, max(u0, u - dik / 2), min(u1, u + dik / 2), z0, z1, d + diep, L.PLAIN, col, { b: dicht ? d : d - .02, top: false, bot: false }); if (!dicht) vlak(M, pl, max(u0, u - dik / 2), min(u1, u + dik / 2), z0, z1, d - .02, L.PLAIN, col, { flip: true, shade: .85 }); } for (let j = 0; j <= m; j++) { const z = z0 + (z1 - z0) * j / m; doos(M, pl, u0, u1, max(z0, z - dik / 2), min(z1, z + dik / 2), d + diep * .8, L.PLAIN, col, { b: dicht ? d : d - .02, ends: false }); if (!dicht) vlak(M, pl, u0, u1, max(z0, z - dik / 2), min(z1, z + dik / 2), d - .02, L.PLAIN, col, { flip: true, shade: .85 }); } }
/** Railing along points [x, y] at height z(i) or z: posts and bars, or closed panels (glass, steel). Seen from both sides. */
export function hek(M, pts, z, { h = 1.1, soort = 'spijl', col = [70, 74, 78], pc = [150, 172, 176], stap = 1.5, closed = false, spijl = .32, onder = .08 } = {}) {
  const N = pts.length, zz = (i) => Array.isArray(z) ? z[i] : z; for (let i = 0; i < (closed ? N : N - 1); i++) { const a = pts[i], b = pts[(i + 1) % N], l = dist(a, b); if (l < .05) continue; const za = zz(i), zb = zz((i + 1) % N), at2 = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + y];
    balk(M, at2(0, h), at2(1, h), .06, .06, L.PLAIN, col); if (soort === 'glas' || soort === 'plaat') { M.poly([at2(0, onder), at2(1, onder), at2(1, h - .03), at2(0, h - .03)], [[0, 0], [l / 1.5, 0], [l / 1.5, 1], [0, 1]], L.PLAIN, pc, { two: true, shade: .95 }); if (soort === 'glas') { const n = max(1, round(l / stap)); for (let k = 0; k <= n; k++) balk(M, at2(k / n, 0), at2(k / n, h), .04, .04, L.PLAIN, col); } }
    else { balk(M, at2(0, onder), at2(1, onder), .04, .04, L.PLAIN, col); const n = max(1, round(l / spijl)); for (let k = 0; k <= n; k++) { const t = k / n, p = at2(t, onder), q = at2(t, h), w = .014 / l; if (k % 5 === 0) balk(M, at2(t, 0), q, .045, .045, L.PLAIN, col); else M.poly([at2(t - w, onder), at2(t + w, onder), at2(t + w, h), at2(t - w, h)], [[0, 0], [0, 0], [0, 1], [0, 1]], L.PLAIN, col, { two: true }); } } }
}
/** Balcony on a wall: slab, railing on three sides. rail: 'spijl' | 'glas' | 'plaat'. */
export function balkon(M, pl, u0, u1, z, d, { dik = .2, col = [200, 200, 196], rail = 'glas', rc = [70, 74, 78], pc = [150, 172, 176], h = 1.05, b = 0, zijden = true, stap = 1.4 } = {}) { doos(M, pl, u0, u1, z - dik, z, d, L.PLAIN, col, { b }); const e = .04, P = [pl.Q(u0 + e, b), pl.Q(u0 + e, d - e), pl.Q(u1 - e, d - e), pl.Q(u1 - e, b)]; hek(M, zijden ? P : P.slice(1, 3), z, { h, soort: rail, col: rc, pc, stap }); }
/** Straight stairs from the foot line (a left, b right, seen going up) to the top line, z0 to z1. The one riser that the collision cut (.6 m above the
 *  ground) would turn into a wall is left out; the sloping plate behind it closes the gap. */
export function trap(M, a, b, ta, tb, z0, z1, { layer = L.CONCRETE, col = [168, 166, 160], n = max(2, round((z1 - z0) / .175)), wang = true, wc = col, sokkel = false, cut = [.45, .78] } = {}) {
  const P = (s, t, z) => [a[0] + (b[0] - a[0]) * s + ((ta[0] + (tb[0] - ta[0]) * s) - (a[0] + (b[0] - a[0]) * s)) * t, a[1] + (b[1] - a[1]) * s + ((ta[1] + (tb[1] - ta[1]) * s) - (a[1] + (b[1] - a[1]) * s)) * t, z], h = (z1 - z0) / n, w = dist(a, b) / 2;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, z = z0 + (i + 1) * h; if (!(z - z0 > cut[0] && z - z0 - h < cut[1])) M.poly([P(0, t0, z - h), P(1, t0, z - h), P(1, t0, z), P(0, t0, z)], [[0, 0], [w, 0], [w, .08], [0, .08]], layer, col, { shade: .74 }); M.poly([P(0, t0, z), P(1, t0, z), P(1, t1, z), P(0, t1, z)], [[0, 0], [w, 0], [w, .15], [0, .15]], layer, col, {}); }
  M.poly([P(0, 0, z0 - .02), P(1, 0, z0 - .02), P(1, 1, z1 - .12), P(0, 1, z1 - .12)], [[0, 0], [w, 0], [w, 3], [0, 3]], layer, col, { shade: .7 }); if (!sokkel) M.poly([P(1, 0, z0 - .25), P(0, 0, z0 - .25), P(0, 1, z1 - .4), P(1, 1, z1 - .4)], [[0, 0], [w, 0], [w, 3], [0, 3]], L.PLAIN, wc, { shade: .6 });
  if (wang) for (const s of [0, 1]) { const f = [P(s, 0, sokkel ? z0 - .1 : z0 - .25), P(s, 1, sokkel ? z0 - .1 : z1 - .4), P(s, 1, z1 + .02), P(s, 0, z0 + h)]; M.poly(f, f.map((p) => [dist(p, f[0]) / 3, (p[2] - z0) / 3]), L.PLAIN, wc, { two: true, shade: .9 }); }
}
/** Escalator from foot F to top T (middle of the belt, [x, y, z]), w wide, with level ends of `vlak` metres. */
export function roltrap(M, F, T, w = 1.5, { col = [58, 62, 66], glasK = [122, 140, 144], vlakF = 2.6, vlakT = 2.6, onder = [176, 150, 104], over = true } = {}) {
  const l = dist(F, T), t = [(T[0] - F[0]) / l, (T[1] - F[1]) / l], n = [t[1], -t[0]], P = (u, v, z) => [F[0] + t[0] * u + n[0] * v, F[1] + t[1] * u + n[1] * v, z], K = [[0, F[2]], [vlakF, F[2]], [l - vlakT, T[2]], [l, T[2]]], i = w / 2 - .22;
  for (let k = 0; k < 3; k++) { const [a, za] = K[k], [b, zb] = K[k + 1], s = hypot(b - a, zb - za); M.poly([P(a, i, za + .02), P(b, i, zb + .02), P(b, -i, zb + .02), P(a, -i, za + .02)], [[0, 0], [0, s / 2.4], [.5, s / 2.4], [.5, 0]], k === 1 ? L.D2_TREDEN : L.PLAIN, k === 1 ? [112, 114, 116] : [130, 132, 134], {});
    for (const v of [-1, 1]) { const o = v * w / 2, q = v * i; for (const [e, sg] of [[o, v], [q, -v]]) { let f = [P(a, e, za - (k === 1 ? .5 : .1)), P(b, e, zb - (k === 1 ? .5 : .1)), P(b, e, zb + .3), P(a, e, za + .3)]; const nn = normal(f); if ((nn[0] * n[0] + nn[1] * n[1]) * sg < 0) f = f.reverse(); M.poly(f, [[0, 0], [s, 0], [s, .5], [0, .5]], L.PLAIN, [150, 154, 156], { shade: .9 }); } const m = v * (w / 2 - .11); M.poly([P(a, m, za + .3), P(b, m, zb + .3), P(b, m, zb + .92), P(a, m, za + .92)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, glasK, { two: true, shade: .95 }); M.poly([P(a, o, za + .3), P(b, o, zb + .3), P(b, q, zb + .3), P(a, q, za + .3)].slice()[v > 0 ? 'slice' : 'reverse'](), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [160, 164, 166], {}); balk(M, P(a, m, za + .96), P(b, m, zb + .96), .09, .08, L.PLAIN, col); }
    if (over && k === 1) M.poly([P(a, -w / 2, za - .5), P(b, -w / 2, zb - .5), P(b, w / 2, zb - .5), P(a, w / 2, za - .5)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, onder, { shade: .8 }); }
}
/** Half cylinder or other arch profile: n points from right (+r) to left (-r), rise h above z. */
export const boog = (r, z, h, n = 10, p = 2) => Array.from({ length: n + 1 }, (_, i) => { const x = r * cos(PI * i / n); return [x, z + h * (1 - abs(x / r) ** p) ** (1 / p)]; });
/** Flat arch through the springing points (+-r, z) with its crown at z + h (circle segment). */
export const segment = (r, z, h, n = 8) => { const R = (r * r + h * h) / (2 * h), a = Math.asin(min(1, r / R)) * (h > r ? -1 : 1), A = h > r ? PI - Math.asin(r / R) : a; return Array.from({ length: n + 1 }, (_, i) => { const t = A - 2 * A * i / n; return [R * sin(t), z + h - R + R * cos(t)]; }); };

/** True where a neighbour covers this wall: height of the roof just in front of it. */
function buren(api) { const k = api.bs.findIndex((q) => q.id === api.b.id); return (x, y) => { const o = at(x - OFF.x, y - OFF.y); return o < 0 || api.roof.id[o] < 0 || api.roof.id[o] === k ? -1e3 : api.roof.h[o]; }; }
/** A whole building on its measured shape (3DBAG, LoD 2.2): every wall gets a front, every roof a layer.
 *  gevel(info) => front description for gevel(), or null to skip; info: { W, low, top, g, ground, edge, n, A, B, x, y, dir (degrees, 0 = north, 90 = east) }.
 *  dakK: [layer, colour] or (z, n, f) => ...; rand: options for rand(), false = none; na(M, api, walls): extra parts. */
export function pand(M, api, { gevel: G, dakK = [L.FLATROOF, [120, 120, 118]], rand: R, na, min: mn = .3, b = api.b, ver, farMin = 8 }) {
  const far = api.far, hid = buren({ ...api, b }), walls = [];
  for (const f of b.f22) {
    const r = f.rings[0], n = normal(r); if (n[3] < (far ? farMin : .04)) continue; const top = max(...r.map((p) => p[2])), low = min(...r.map((p) => p[2]));
    if (f.roof) { if (r.every((p) => p[2] < api.H(p[0], p[1]) + 1.1)) continue; const s = typeof dakK === 'function' ? dakK(top, n, f) : dakK; if (!s) continue; const v = f.rings.flat(), q = flatten(f.rings), t = earcut(q.vertices, q.holes, 3); if (f.rings.length === 1) dak(M, r, s[0], s[1]); else for (let i = 0; i < t.length; i += 3) { const c = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; dak(M, normal(c)[2] < 0 ? c.reverse() : c, s[0], s[1]); }
      if (!far && R !== false && n[2] > .97 && n[3] > 25) { const e = typeof R === 'function' ? R(top, f) : R ?? {}; if (e) rand(M, tidy(r.map((p) => [p[0], p[1]])), top + (e.op ?? .25), { h: (e.op ?? .25) + (e.h ?? .3), ...e }); } continue; }
    if (abs(n[2]) > .3) { dak(M, r, L.PLASTER, [170, 168, 162]); continue; }
    const l = hypot(n[0], n[1]), t = [-n[1] / l, n[0] / l], us = r.map((p) => p[0] * t[0] + p[1] * t[1]), u0 = min(...us), W = max(...us) - u0; if (W < .04) continue; const c = r[0][0] * n[0] / l + r[0][1] * n[1] / l, A = [u0 * t[0] + c * n[0] / l, u0 * t[1] + c * n[1] / l], B = [A[0] + t[0] * W, A[1] + t[1] * W];
    let cut = low; if (f.edge) { let lo = 1e9; const m = max(2, min(8, ceil(W / 1.5))); for (let i = 0; i < m; i++) { const u = W * (i + .5) / m; lo = min(lo, hid(A[0] + t[0] * u + n[0] / l * .7, A[1] + t[1] * u + n[1] / l * .7)); } if (lo >= top - .35) continue; if (lo > low + .8) cut = lo; }
    const g = min(api.H(...A), api.H(...B)), ground = f.edge && low < b.ground + .3, dir = (atan2(n[0], n[1]) * 180 / PI + 360) % 360, info = { W, low: ground ? g : cut, top, g, ground: ground && cut === low, edge: f.edge, n, f, A, B, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, dir, shape: r }; walls.push(info);
    // skew or stepped walls: a plain polygon; the front goes on its rectangular part
    const poly = r.map((p, i) => [us[i] - u0, ground && p[2] < low + .06 ? min(g, low) - .5 : p[2]]), rechthoek = vierkant(poly, W, low, top), s = W < mn ? null : G(info), wallC = (s ?? G({ ...info, W: 9 }))?.muur ?? [L.PLASTER, [180, 178, 172]];
    if (!rechthoek || !s) { const q = poly.map((p) => { const w = [A[0] + t[0] * p[0], A[1] + t[1] * p[0], p[1]]; return w; }), uv = uvOf(wallC[0]); M.poly(q, poly.map((p) => [p[0] / uv[0], p[1] / uv[1] % 64]), wallC[0], wallC[1], { n, shade: q.map((p) => lit(p[2], ground ? g : undefined)) }); if (!s) continue; }
    if (rechthoek) { if (ground) vlak(M, plane(A, B), 0, W, min(g, low) - .5, g, 0, wallC[0], wallC[1], { shade: .8 }); info.pl = gevel(M, A, B, ground ? g : max(low, cut > low + .1 ? cut - .1 : low), top, { far: far && 'plat', g: ground ? g : undefined, ver, ...s }); } else info.pl = plane(A, B);
    s.na?.(info.pl, info);
  }
  na?.(M, api, walls); return walls;
}
/** Is a wall [[u, z], ...] a rectangle? A neighbouring roof can leave an extra point halfway its side: that changes nothing. */
export const vierkant = (poly, W, low, top) => poly.every((p) => p[0] < .06 || p[0] > W - .06) && [poly.filter((p) => p[0] < .06), poly.filter((p) => p[0] > W - .06)].every((q) => q.length && max(...q.map((p) => p[1])) > top - .12 && min(...q.map((p) => p[1])) < low + .12);
/** Simplified building for the distance: outline of the foot, one height. */
export const blok = (M, r, z0, z1, muur, dakC = [L.FLATROOF, [130, 130, 128]]) => prisma(M, r, z0, z1, muur[0], muur[1], { kap: dakC });
