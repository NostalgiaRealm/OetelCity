// The skin of a train: a cross-section (from the lower edge up to the middle of the roof) drawn along the car, with a nose at the A end. Windows, doors and colours are cut out of it as real
// geometry with sharp edges, so no texture is needed. Boxes, tubes and people come from the kit of the buses (Bouw in ../bus/vorm.js).
// Frame of a car: x right (looking towards the A end), y up from the top of the rail, z back; origin in the middle of the car; metres.
import { Bouw, stof, rond } from '../bus/vorm.js';
export { Bouw, stof, rond };

/** Kinds of surface for the shader (materiaal.js). 16 + n = lamp n. */
export const K = { mat: 0, lak: 1, ruit: 2, metaal: 3, led: 4, binnen: 5, mens: 6, glas: 7, schaduw: 8, beeld: 9, nummer: 10, licht: 16 };
export const LAMP = { wit: 0, rood: 1, binnen: 2, deur: 3, aantal: 4 };
/** Moving parts: 0 body, door leaves (right side to the front, to the back, left side the same), steps under the doors, axles, arms and head of two pantographs. */
export const BOT = { romp: 0, rv: 1, ra: 2, lv: 3, la: 4, tredeR: 5, tredeL: 6, as: 7, panto: 13, aantal: 19 };

/** Pictograms: number of the sign on the shared picture (beelden() in materiaal.js). */
export const BEELD = { een: 0, twee: 1, fiets: 2, rolstoel: 3, stil: 4, knop: 5, pijl: 6, hoog: 7 };
/** uv (0..255) of corner (a, b) of sign n; a, b in 0..1, b = 0 at the top. */
export const beeldUv = (n, a, b) => [255 * ((n % 4) + a) / 4, 255 * (Math.floor(n / 4) + b) * 96 / 256];

/** Smooth curve through points [t, value] with rising t, without overshoot. */
export function kromme(p) {
  const n = p.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => { if (t <= p[0][0]) return p[0][1]; if (t >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (t > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], q = (t - p[i][0]) / h, a = q * q, b = a * q; return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + q) * h * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * m[i + 1]; };
}
const EPS = 1e-7, klem = (v, a, b) => v < a ? a : v > b ? b : v;
const Z = 4, Y = 3, X = 2; // places in a vertex [u, v, x, y, z]
let teller = 0;

export class Romp {
  /** sec: [[y, half width, 1 = sharp edge], ...] from the lower edge to the middle of the roof. z0, z1: ends of the car body.
   *  neus: { zS: where the straight body begins, prof: [[y, z of the front in the middle], ...], plan: [[share of the half width, 0 at the tip .. 1 at zS], ...], planH: the same for the top, yL, yH: heights between which plan goes over into planH, ns, vs: steps } */
  constructor({ sec, z0, z1, neus = null, basis }) {
    this.sec = sec; this.V = [0]; for (let i = 1; i < sec.length; i++) this.V.push(this.V[i - 1] + Math.hypot(sec[i][0] - sec[i - 1][0], sec[i][1] - sec[i - 1][1])); this.vm = this.V.at(-1); this.zS = neus ? neus.zS : z0; this.z1 = z1; this.neus = neus; this.st = [];
    const E = 1 + z1 - this.zS; for (let i = 0; i < sec.length - 1; i++) for (const s of [1, -1]) this._cel([[s, this.V[i]], [s * E, this.V[i]], [s * E, this.V[i + 1]], [s, this.V[i + 1]]], basis, 1, s);
    if (neus) {
      const k = (p) => { const n = p.length - 1; return [kromme(p.map((q, i) => [i / n, q[0]])), kromme(p.map((q, i) => [i / n, q[1]]))]; }; this.zf = kromme(neus.prof); this.pl = k(neus.plan); this.ph = neus.planH ? k(neus.planH) : null;
      const ns = neus.ns ?? 10, vs = [...this.V, ...(neus.vs ?? []).map((y) => this.v(y))].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-4); for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < ns; i++) for (const s of [1, -1]) this._cel([[s * i / ns, vs[j]], [s * (i + 1) / ns, vs[j]], [s * (i + 1) / ns, vs[j + 1]], [s * i / ns, vs[j + 1]]], basis, 0, s);
    }
  }
  _cel(p, m, recht, s) { this.st.push({ p: p.map(([u, v]) => this._p(u, v)), m, recht, s }); }
  _p(u, v) { const q = this.punt(u, v); return [u, v, q[0], q[1], q[2]]; }
  /** Height and half width at v. */
  prof(v) { let i = 0; while (i < this.V.length - 2 && v > this.V[i + 1]) i++; const t = klem((v - this.V[i]) / (this.V[i + 1] - this.V[i]), 0, 1), a = this.sec[i], b = this.sec[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  /** v of a height. */
  v(y) { const s = this.sec; if (y <= s[0][0]) return 0; for (let i = 0; i < s.length - 1; i++) if (y <= s[i + 1][0]) return this.V[i] + (y - s[i][0]) / (s[i + 1][0] - s[i][0]) * (this.V[i + 1] - this.V[i]); return this.vm; }
  breed(y) { return this.prof(this.v(y))[1]; }
  punt(u, v) {
    const s = u < 0 ? -1 : 1, a = Math.abs(u), [y, w] = this.prof(v); if (a >= 1 || !this.neus) return [s * w, y, this.zS + a - 1]; let x = this.pl[0](a), f = this.pl[1](a);
    if (this.ph) { const { yL, yH } = this.neus, q = klem((y - yL) / (yH - yL), 0, 1), g = q * q * (3 - 2 * q); if (g) { x += (this.ph[0](a) - x) * g; f += (this.ph[1](a) - f) * g; } } const z = this.zf(y); return [s * w * x, y, z + (this.zS - z) * f];
  }
  normaal(u, v, strook) {
    const e = .02, V = this.V, lo = this.sec[strook][2] ? V[strook] : 0, hi = this.sec[strook + 1][2] ? V[strook + 1] : this.vm, du = Math.abs(u) > 1.03 || !this.neus ? .01 : .02, a = this.punt(u - du, v), b = this.punt(u + du, v), c = this.punt(u, Math.max(lo, v - e)), d = this.punt(u, Math.min(hi, v + e)), p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const x = p[2] * q[1] - p[1] * q[2], y = p[0] * q[2] - p[2] * q[0], z = p[1] * q[0] - p[0] * q[1], l = Math.hypot(x, y, z); return l < 1e-12 ? [0, 1, 0] : [x / l, y / l, z / l];
  }
  _helft(p, i, j, a, b, c) { // both parts of p along the line a*p[i] + b*p[j] = c: [inside (<= c), outside]
    const n = p.length, d = p.map((q) => a * q[i] + b * q[j] - c); let mn = 1e9, mx = -1e9; for (const q of d) { if (q < mn) mn = q; if (q > mx) mx = q; } if (mx <= 1e-5) return [p, null]; if (mn >= -1e-5) return [null, p];
    const A = [], B = []; for (let k = 0; k < n; k++) { const q = p[k], r = p[(k + 1) % n], dq = d[k], dr = d[(k + 1) % n]; if (dq <= 1e-5) A.push(q); if (dq >= -1e-5) B.push(q); if ((dq < -1e-5 && dr > 1e-5) || (dq > 1e-5 && dr < -1e-5)) { const back = q[0] > r[0] || (q[0] === r[0] && q[1] > r[1]), f = back ? r : q, g = back ? q : r, df = back ? dr : dq, dg = back ? dq : dr, t = df / (df - dg), w = this._p(f[0] + (g[0] - f[0]) * t, f[1] + (g[1] - f[1]) * t); A.push(w); B.push(w); } } // the same order for both neighbours: no hair cracks
    return [this._opp(A) > EPS ? A : null, this._opp(B) > EPS ? B : null];
  }
  _opp(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a / 2); }
  /** Cuts the convex polygon Q (seen along one axis: i, j = the axes in the drawing) out of every piece that passes `mag`; m = new surface, function(old surface), or null for a hole. */
  _stempel(Q, i, j, m, mag) {
    let o = 0; for (let k = 0; k < Q.length; k++) { const q = Q[(k + 1) % Q.length]; o += Q[k][0] * q[1] - q[0] * Q[k][1]; } if (o < 0) Q = Q.slice().reverse(); const bx = [1e9, 1e9, -1e9, -1e9]; for (const [a, b] of Q) { bx[0] = Math.min(bx[0], a); bx[1] = Math.min(bx[1], b); bx[2] = Math.max(bx[2], a); bx[3] = Math.max(bx[3], b); }
    const R = []; for (let k = 0; k < Q.length; k++) { const a = Q[k], b = Q[(k + 1) % Q.length], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y); if (l < 1e-6) continue; const e = [x / l, y / l, (x * a[0] + y * a[1]) / l], s = Math.min(Math.abs(e[0]), Math.abs(e[1])); e.push(s < .02 ? (Math.abs(e[0]) > .5 ? 0 : 1) : 2 + (.71 - s)); R.push(e); } R.sort((p, q) => p[3] - q[3]); // upright cuts first, then level ones, then the corners: few and local pieces
    const uit = []; for (const s of this.st) {
      if (!mag(s)) { uit.push(s); continue; } let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const q of s.p) { a0 = Math.min(a0, q[i]); a1 = Math.max(a1, q[i]); b0 = Math.min(b0, q[j]); b1 = Math.max(b1, q[j]); } if (a0 >= bx[2] - 1e-5 || a1 <= bx[0] + 1e-5 || b0 >= bx[3] - 1e-5 || b1 <= bx[1] + 1e-5) { uit.push(s); continue; }
      let rest = s.p; const weg = []; for (const [x, y, c] of R) { const [p, q] = this._helft(rest, i, j, x, y, c); if (q) weg.push(q); rest = p; if (!rest) break; } if (!rest) { uit.push(s); continue; } for (const p of weg) uit.push({ ...s, p }); const n = typeof m === 'function' ? m(s.m) : m; if (n) uit.push({ ...s, p: rest, m: n });
    } this.st = uit; return this;
  }
  /** Side view: polygon in (z, y); s = 1 right, -1 left, 0 both. */
  zij(s, Q, m) { return this._stempel(Q, Z, Y, m, (c) => !s || c.s === s); }
  vak(s, z0, y0, z1, y1, m, r) { return this.zij(s, r ? rond(z0, y0, z1, y1, r) : [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], m); }
  /** Front view of the nose: polygon in (x, y); both = also mirrored. */
  voor(Q, m, beide) { this._stempel(Q, X, Y, m, (c) => !c.recht); if (beide) this._stempel(Q.map(([x, y]) => [-x, y]), X, Y, m, (c) => !c.recht); return this; }
  /** Top view: polygon in (x, z), only above height y. */
  dak(Q, m, y = 0) { return this._stempel(Q, X, Z, m, (c) => c.p[0][3] > y - 1e-4 && c.p[2][3] > y - 1e-4); }
  /** Rounded window: dark edge, then glass (or an opaque pane at a distance). */
  ruit(s, z0, y0, z1, y1, r, glas, rand, e = .035) { if (rand) this.vak(s, z0 - e, y0 - e, z1 + e, y1 + e, rand, r ? r + e : 0); return this.vak(s, z0, y0, z1, y1, glas, r); }
  /** Only the part of the skin inside a side rectangle, as a new skin (door leaves). */
  blad(s, z0, y0, z1, y1, basis) { const n = Object.create(this); n.st = []; for (let i = 0; i < this.sec.length - 1; i++) { const a = Math.max(this.V[i], this.v(y0)), b = Math.min(this.V[i + 1], this.v(y1)); if (b - a > 1e-4) n._cel([[s * (1 + z0 - this.zS), a], [s * (1 + z1 - this.zS), a], [s * (1 + z1 - this.zS), b], [s * (1 + z0 - this.zS), b]], basis, 1, s); } return n; }
  /** Puts all pieces in the meshes: B solid, G glass. bot = moving part, dx = distance outside the skin, eigen = keeps the bones of the surfaces. */
  leg(B, G, { bot, dx = 0, los = false, cab = -99 } = {}) { // los = far away: neighbours need not fit exactly
    const cel = .25, H = new Map(), sl = (q) => `${Math.round(q[0] * 1e4)},${Math.round(q[1] * 1e4)}`, gezien = new Set(); for (const s of this.st) for (const q of s.p) { const k = sl(q); if (gezien.has(k)) continue; gezien.add(k); const c = `${Math.floor(q[0] / cel)},${Math.floor(q[1] / cel)}`; let l = H.get(c); if (!l) H.set(c, l = []); l.push(q); }
    // points of neighbours that lie on an edge are added to that edge: no gaps, no sparkling pixels
    const op = (p, q) => { if (los) return []; const uit = [], dx0 = q[0] - p[0], dy = q[1] - p[1], l2 = dx0 * dx0 + dy * dy, l = Math.sqrt(l2); for (let i = Math.floor(Math.min(p[0], q[0]) / cel - 1e-3); i <= Math.floor(Math.max(p[0], q[0]) / cel + 1e-3); i++) for (let j = Math.floor(Math.min(p[1], q[1]) / cel - 1e-3); j <= Math.floor(Math.max(p[1], q[1]) / cel + 1e-3); j++) for (const r of H.get(`${i},${j}`) ?? []) { const t = ((r[0] - p[0]) * dx0 + (r[1] - p[1]) * dy) / l2; if (t * l > 3e-4 && (1 - t) * l > 3e-4 && Math.abs((r[0] - p[0]) * dy - (r[1] - p[1]) * dx0) / l < 1e-4) uit.push([t, r]); } return uit.sort((a, c) => a[0] - c[0]).map((r) => r[1]); };
    const idx = new Map(), pt = (M, q, m, str) => { const g = m.k === K.glas ? 1 : 0, k = `${sl(q)}|${str}|${m.id ??= ++teller}`; let i = idx.get(k); if (i === undefined) { const N = this.normaal(q[0], q[1], str), uv = [q[4] < cab ? 255 : 0, 0], mm = bot === undefined ? m : (g ? (m.g ??= {}) : (m.v ??= {}))[bot] ??= { ...m, b: bot }; i = M.p(q[2] + N[0] * dx, q[3] + N[1] * dx, q[4] + N[2] * dx, ...N, mm, uv[0], uv[1]); idx.set(k, i); } return i; };
    for (const s of this.st) {
      const M = s.m.k === K.glas ? G : B; if (!M) continue; let vm = 0; for (const q of s.p) vm += q[1] / s.p.length; let str = 0; while (str < this.V.length - 2 && vm > this.V[str + 1]) str++;
      const r = [], hoek = []; for (let i = 0; i < s.p.length; i++) { hoek.push(r.length); r.push(s.p[i], ...op(s.p[i], s.p[(i + 1) % s.p.length])); } const n = r.length, k = r.map((q) => pt(M, q, s.m, str)), om = s.s > 0, tri = (a, b, c) => { if (a !== b && b !== c && a !== c) om ? M.tri(a, c, b) : M.tri(a, b, c); };
      let o = 0; for (let i = 0; i < s.p.length; i++) { const q = s.p[(i + 1) % s.p.length]; o += s.p[i][0] * q[1] - q[0] * s.p[i][1]; } const T = o * (om ? 1 : -1) > 0 ? tri : (a, b, c) => tri(a, c, b);
      let top = -1; if (n === s.p.length) top = 0; else for (let i = 0; i < hoek.length && top < 0; i++) { const a = hoek[i], p = hoek[(i + hoek.length - 1) % hoek.length], q = hoek[(i + 1) % hoek.length]; if ((a - p + n) % n === 1 && (q - a + n) % n === 1) top = a; }
      if (top >= 0) for (let i = 1; i < n - 1; i++) T(k[top], k[(top + i) % n], k[(top + i + 1) % n]); else { let u = 0, v = 0; for (const q of s.p) { u += q[0] / s.p.length; v += q[1] / s.p.length; } const m = pt(M, this._p(u, v), s.m, str); for (let i = 0; i < n; i++) T(m, k[i], k[(i + 1) % n]); }
    } return this;
  }
  /** Flat end wall at z (n = -1 looks to the front, 1 to the back) with an opening of half width a up to height h from height y0. */
  wand(B, z, n, m, a = 0, y0 = 0, h = 0) {
    const s = this.sec.filter((q) => q[0] >= y0 - 1e-6), l = []; if (s[0][0] > y0) l.push([y0, this.breed(y0)]); for (const q of s) l.push([q[0], q[1]]); const q4 = (x0, x1, x2, x3, ya, yb) => { if (yb - ya < 1e-5) return; const p = [[x0, ya, z], [x1, ya, z], [x2, yb, z], [x3, yb, z]]; B.vlak(...(n > 0 ? p : p.reverse()), m); };
    for (let i = 0; i < l.length - 1; i++) { let [ya, wa] = l[i], [yb, wb] = l[i + 1]; if (a && ya < h && yb > h) { const w = wa + (wb - wa) * (h - ya) / (yb - ya); for (const g of [[ya, wa, h, w, 1], [h, w, yb, wb, 0]]) g[4] ? (q4(-g[1], -a, -a, -g[3], g[0], g[2]), q4(a, g[1], g[3], a, g[0], g[2])) : q4(-g[1], g[1], g[3], -g[3], g[0], g[2]); } else if (a && yb <= h) { q4(-wa, -a, -a, -wb, ya, yb); q4(a, wa, wb, a, ya, yb); } else q4(-wa, wa, wb, -wb, ya, yb); }
  }
}
