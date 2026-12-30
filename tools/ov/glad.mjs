// Smooth lines: turns a line with corners into one that a long vehicle can drive, and stores it in few points. Points are [x, y] with y north.
import { stuk, wrap } from '../../src/transit/pad.js';

export const lengte = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
export function schoon(p, e = .02) { const o = [p[0]]; for (let i = 1; i < p.length; i++) if (Math.hypot(p[i][0] - o.at(-1)[0], p[i][1] - o.at(-1)[1]) > e) o.push(p[i]); if (o.length < 2) o.push([o[0][0] + e, o[0][1]]); return o; }
/** Points at equal distances (about `d` m), first and last point kept. */
export function gelijk(p, d = 1) { const L = lengte(p), n = Math.max(2, Math.round(L / d)), o = [p[0]]; let k = 1, s = 0, l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); for (let i = 1; i < n; i++) { const w = L * i / n; while (s + l < w && k < p.length - 1) { s += l; k++; l = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]); } const u = l ? (w - s) / l : 0; o.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * u, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * u]); } o.push(p.at(-1)); return o; }
/** Piece of a line between the running lengths a and b. */
export function deel(p, a, b) { const o = []; let s = 0; for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), at = (w) => { const u = l ? (w - s) / l : 0; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]; }; if (!o.length && s + l >= a) o.push(at(Math.max(a, s))); if (o.length) { if (s + l >= b) { o.push(at(b)); break; } o.push(p[i]); } s += l; } return schoon(o.length > 1 ? o : [p[0], p.at(-1)]); }
/** Nearest place on a line: {d, s, i, x, y, a (heading of the line there, radians, 0 = north)}. */
export function dichtst(p, x, y, van = 0, tot = 1e9) { let b = { d: 1e9 }, s = 0; for (let i = 1; i < p.length; i++) { const ax = p[i - 1][0], ay = p[i - 1][1], dx = p[i][0] - ax, dy = p[i][1] - ay, l2 = dx * dx + dy * dy, l = Math.sqrt(l2); if (s + l >= van && s <= tot) { const u = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, X = ax + dx * u, Y = ay + dy * u, d = Math.hypot(x - X, y - Y); if (d < b.d) b = { d, s: s + l * u, i: i - 1, x: X, y: Y, a: Math.atan2(dx, dy) }; } s += l; } return b; }
/** Line moved `d` metres to the right of its own direction (points with mitred corners). */
export function rechts(p, d) { return p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let nx = 0, ny = 0; for (const [s, e] of [[a, q], [q, b]]) { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); if (l > 1e-6) { nx += (e[1] - s[1]) / l; ny -= (e[0] - s[0]) / l; } } const l = Math.hypot(nx, ny) || 1, D = typeof d === 'function' ? d(i) : d; const k = Math.min(1.35, 2 / l); return [q[0] + nx / l * D * (l < 1.99 ? k : 1), q[1] + ny / l * D * (l < 1.99 ? k : 1)]; }); }

/** Solves (diag W + a D2'D2 + b D3'D3) x = r for several right-hand sides; symmetric band matrix, Cholesky. */
function band(n, W, a, b, R, g = 0) {
  const K = 3, A = new Float64Array(n * (K + 1)); // A[i*(K+1)+k] = element (i, i-k)
  const add = (i, c, w) => { for (let p = 0; p < c.length; p++) for (let q = 0; q <= p; q++) A[(i + p) * (K + 1) + p - q] += w * c[p] * c[q]; };
  for (let i = 0; i < n; i++) A[i * (K + 1)] += W[i]; if (g) for (let i = 0; i + 1 < n; i++) add(i, [-1, 1], g[i]); for (let i = 0; i + 2 < n; i++) add(i, [1, -2, 1], typeof a === 'number' ? a : a[i + 1]); for (let i = 0; i + 3 < n; i++) add(i, [-1, 3, -3, 1], b);
  for (let i = 0; i < n; i++) { for (let k = Math.min(K, i); k >= 0; k--) { let s = A[i * (K + 1) + k]; for (let m = k + 1; m <= Math.min(K, i); m++) if (m - k <= K) s -= A[i * (K + 1) + m] * A[(i - k) * (K + 1) + m - k]; A[i * (K + 1) + k] = k ? s / A[(i - k) * (K + 1)] : Math.sqrt(Math.max(s, 1e-12)); } }
  for (const r of R) { for (let i = 0; i < n; i++) { let s = r[i]; for (let k = 1; k <= Math.min(K, i); k++) s -= A[i * (K + 1) + k] * r[i - k]; r[i] = s / A[i * (K + 1)]; } for (let i = n - 1; i >= 0; i--) { let s = r[i]; for (let k = 1; k <= K && i + k < n; k++) s -= A[(i + k) * (K + 1) + k] * r[i + k]; r[i] = s / A[i * (K + 1)]; } }
}
/** Smooths a line of equal steps. w = weight per point (how strongly it must keep its place), stijf = stiffness against bending, veer = against changing the bend.
 *  buig = stiffness per point, instead of stijf. The ends keep place and direction (a0, a1 = headings, null = free). */
export function glad(p, { w = () => 1, stijf = 30, veer = 200, buig = null, a0 = null, a1 = null, tempo = null } = {}) {
  const n = p.length, h = lengte(p) / (n - 1), W = new Float64Array(n), X = new Float64Array(n), Y = new Float64Array(n), q = p.map((v) => [...v]), E = 1e7;
  if (a0 != null) for (let i = 1; i < Math.min(3, n >> 1); i++) q[i] = [p[0][0] + Math.sin(a0) * h * i, p[0][1] + Math.cos(a0) * h * i]; if (a1 != null) for (let i = 1; i < Math.min(3, n >> 1); i++) q[n - 1 - i] = [p[n - 1][0] - Math.sin(a1) * h * i, p[n - 1][1] - Math.cos(a1) * h * i];
  for (let i = 0; i < n; i++) { W[i] = i === 0 || i === n - 1 || (a0 != null && i < 3) || (a1 != null && i > n - 4) ? E : w(i, p[i]); X[i] = q[i][0] * W[i]; Y[i] = q[i][1] * W[i]; }
  if (tempo) for (let i = 0; i + 1 < n; i++) { const [dx, dy] = tempo.d[i], g = tempo.g[i]; X[i] -= g * dx; X[i + 1] += g * dx; Y[i] -= g * dy; Y[i + 1] += g * dy; } // wanted steps from point to point: keeps the points evenly spread, so that a bend is not hidden in short steps
  band(n, W, buig ? buig.map((b) => b / h ** 4) : stijf / h ** 4, veer / h ** 6, [X, Y], tempo ? tempo.g : 0); return Array.from(X, (x, i) => [x, Y[i]]);
}
/** Headings of a close line (radians, 0 = north, clockwise); a0 and a1 override the ends. */
export function koers(p, a0, a1) { const n = p.length, o = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; return Math.atan2(b[0] - a[0], b[1] - a[1]); }); if (a0 != null) o[0] = a0; if (a1 != null) o[n - 1] = a1; return o; }
/** Least points that describe a close line within `tol` metres and `hoek` radians (and, with heights h, within `htol` metres up and down): indexes. `vast(i)` = must be kept. */
export function weinig(p, A, { tol = .03, hoek = .012, vast = () => false, max = 300, h = null, htol = .2 } = {}) {
  const keep = [0], n = p.length, o = {}, ok = (i, k) => { const L = Math.hypot(p[k][0] - p[i][0], p[k][1] - p[i][1]); if (L > max || Math.abs(wrap(A[k] - A[i])) > 1.2) return false; let s = 0, S = 0; for (let m = i + 1; m <= k; m++) S += Math.hypot(p[m][0] - p[m - 1][0], p[m][1] - p[m - 1][1]); for (let m = i + 1; m < k; m++) { s += Math.hypot(p[m][0] - p[m - 1][0], p[m][1] - p[m - 1][1]); if (k - i > 40 && (m - i) % 3) continue; let u = s / S; stuk(p[i][0], -p[i][1], A[i], p[k][0], -p[k][1], A[k], u, o); const dx = p[m][0] - o.x, dy = p[m][1] + o.z, e = Math.abs(dx * Math.cos(A[m]) - dy * Math.sin(A[m])); if (e > tol || Math.abs(wrap(A[m] - o.a)) > hoek || (h && Math.abs(h[i] + (h[k] - h[i]) * u - h[m]) > htol)) return false; } return true; };
  let i = 0; while (i < n - 1) { let stop = i + 1; while (stop < n - 1 && !vast(stop)) stop++; let a = i + 1, step = 1, b; while (a < stop) { b = Math.min(stop, a + step); if (ok(i, b)) { a = b; step *= 2; } else { let c = b; while (c - a > 1) { const m = (a + c) >> 1; if (ok(i, m)) a = m; else c = m; } break; } } keep.push(a); i = a; } return keep;
}
