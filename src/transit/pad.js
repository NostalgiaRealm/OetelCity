// Paths of buses and trains in world metres (x east, z SOUTH). No three.js in here: tools/ov/ uses the same code to make and check them.
//
// A stored path is a chain of points with a heading; between two points runs a cubic curve that keeps both headings, so a bend needs few points and is smooth everywhere.
// `dicht` turns it into close samples with the running length. A path is the line of the FRONT axle (bus) or of the track (train).
const TAU = Math.PI * 2;
export const wrap = (a) => a - TAU * Math.round(a / TAU);

/** One curved piece from (x0,z0) with heading a0 to (x1,z1) with heading a1 at u = 0..1. Heading = compass: 0 north (-z), clockwise. */
export function stuk(x0, z0, a0, x1, z1, a1, u, out = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), d = Math.abs(wrap(a1 - a0)), m = L * (d < .02 ? 1 : 1 + d * d / 24 + d ** 4 / 1900), ax = Math.sin(a0) * m, az = -Math.cos(a0) * m, bx = Math.sin(a1) * m, bz = -Math.cos(a1) * m, u2 = u * u, u3 = u2 * u;
  const h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = 3 * u2 - 2 * u3, h4 = u3 - u2, g1 = 6 * u2 - 6 * u, g2 = 3 * u2 - 4 * u + 1, g4 = 3 * u2 - 2 * u;
  out.x = h1 * x0 + h2 * ax + h3 * x1 + h4 * bx; out.z = h1 * z0 + h2 * az + h3 * z1 + h4 * bz;
  const dx = g1 * x0 + g2 * ax - g1 * x1 + g4 * bx, dz = g1 * z0 + g2 * az - g1 * z1 + g4 * bz; out.a = dx || dz ? Math.atan2(dx, -dz) : a0; return out;
}

/** Path with samples: X, Z, A (heading, runs on without jumps), S (length so far), V (speed limit, m/s), H (height hint, m NAP), n, len. */
export class Pad {
  constructor(n) { this.n = n; for (const k of ['X', 'Z', 'A', 'S', 'V', 'H']) this[k] = new Float32Array(n); this.len = 0; this._i = 0; }
  /** Index of the sample at or before length s; remembers the last one, so following a vehicle costs nothing. */
  index(s) { const S = this.S; let i = this._i; if (S[i] <= s && s < (S[i + 1] ?? Infinity)) return i; if (i + 2 < this.n && S[i + 1] <= s && s < S[i + 2]) return this._i = i + 1; let a = 0, b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return this._i = a; }
  /** Point at length s; before the start and past the end it runs on in a straight line. out = {x, z, a, h, v} */
  punt(s, out = {}) {
    const { X, Z, A, S, H, V, n } = this;
    if (s <= 0 || s >= this.len) { const i = s <= 0 ? 0 : n - 1, d = s <= 0 ? s : s - this.len; out.a = A[i]; out.x = X[i] + Math.sin(A[i]) * d; out.z = Z[i] - Math.cos(A[i]) * d; out.h = H[i]; out.v = V[i]; return out; }
    const i = this.index(s), L = S[i + 1] - S[i], u = L ? (s - S[i]) / L : 0; stuk(X[i], Z[i], A[i], X[i + 1], Z[i + 1], A[i + 1], u, out); out.a = A[i] + (A[i + 1] - A[i]) * u; out.h = H[i] + (H[i + 1] - H[i]) * u; out.v = V[i]; return out;
  }
}
/** Stored points [{x, z, a, v, h}] to a Pad with a sample at least every `stap` metres in bends and every `recht` metres on straights. */
export function dicht(P, stap = 1, recht = 4) {
  const X = [], Z = [], A = [], V = [], H = [], o = {}; let a = P[0].a;
  const put = (x, z, h, k, v) => { a += wrap(h - a); X.push(x); Z.push(z); A.push(a); H.push(k); V.push(v); };
  put(P[0].x, P[0].z, P[0].a, P[0].h, P[0].v);
  for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], L = Math.hypot(q.x - p.x, q.z - p.z), bend = Math.abs(wrap(q.a - p.a)) + Math.abs(wrap(Math.atan2(q.x - p.x, p.z - q.z) - p.a)), n = Math.max(1, Math.ceil(L / (bend < .004 ? L > 400 ? 25 : recht : stap))); for (let k = 1; k <= n; k++) { const u = k / n; if (k < n) stuk(p.x, p.z, p.a, q.x, q.z, q.a, u, o); else { o.x = q.x; o.z = q.z; o.a = q.a; } put(o.x, o.z, o.a, p.h + (q.h - p.h) * u, k < n ? p.v : q.v); } }
  const d = new Pad(X.length); d.X.set(X); d.Z.set(Z); d.A.set(A); d.V.set(V); d.H.set(H); let s = 0; for (let i = 1; i < X.length; i++) d.S[i] = s += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); d.len = d.S[X.length - 1]; return d;
}

/** Speed that a vehicle could drive over a path that starts and ends standing still (or with speed v0, v1): the limit, bends (sideways acceleration `dwars`), accelerating `op` and braking `af` (m/s2).
 *  Returns {v, t}: speed and running time at every sample of the pad. Between two samples the acceleration is constant. */
export function rijtijd(pad, { op = 1, af = .95, dwars = 1.1, max = 99, v0 = 0, v1 = 0 } = {}) {
  const { n, S, A, V } = pad, v = new Float32Array(n), t = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), k = Math.abs(A[b] - A[a]) / Math.max(.1, S[b] - S[a]); v[i] = Math.min(max, V[i], i ? V[i - 1] : 99, Math.sqrt(dwars / Math.max(k, 1e-5))); }
  v[0] = Math.min(v[0], v0); v[n - 1] = Math.min(v[n - 1], v1);
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * op * (S[i] - S[i - 1])));
  for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * af * (S[i + 1] - S[i])));
  for (let i = 1; i < n; i++) { const d = S[i] - S[i - 1]; t[i] = t[i - 1] + (d ? 2 * d / Math.max(.05, v[i] + v[i - 1]) : 0); }
  return { v, t, T: t[n - 1] };
}
/** Length and speed after tau seconds on a running-time table: {s, v}. */
export function waar(pad, r, tau, out = {}) {
  const { S, n } = pad, { t, v } = r; if (tau <= 0) { out.s = 0; out.v = v[0]; return out; } if (tau >= r.T) { out.s = pad.len; out.v = v[n - 1]; return out; }
  let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= tau) a = m; else b = m; }
  const dt = tau - t[a], T = t[b] - t[a], acc = T ? (v[b] - v[a]) / T : 0; out.s = Math.min(S[b], S[a] + v[a] * dt + acc * dt * dt / 2); out.v = v[a] + acc * dt; return out;
}
/** Running time at length s (the reverse of `waar`). */
export function wanneer(pad, r, s) { const { S, n } = pad, { t, v } = r; if (s <= 0) return 0; if (s >= pad.len) return r.T; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const L = S[b] - S[a], d = s - S[a], v2 = v[a] ** 2 + (v[b] ** 2 - v[a] ** 2) * (L ? d / L : 0); return t[a] + 2 * d / Math.max(.05, v[a] + Math.sqrt(Math.max(0, v2))); }
