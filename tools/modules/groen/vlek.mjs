// Green patches of the summer photo as polygons: outlines of grass and beds on large yards, schoolyards, business grounds. 1 m grid, soft edges.
import { bbox, ringArea } from '../../lib/geo.mjs';
import { at } from '../../lib/ground.mjs';
import { HALF } from '../../config.mjs';
import { groenheid } from './kit.mjs';

/** Shortens a closed line: points that lie less than tol beside it go. */
function dun(r, tol) {
  const uit = (a, b) => { let m = 0, k = -1; const p = r[a], q = r[b % r.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; for (let i = a + 1; i < b; i++) { const d = Math.abs((r[i][0] - p[0]) * dy - (r[i][1] - p[1]) * dx) / l; if (d > m) { m = d; k = i; } } return m > tol ? [...uit(a, k), ...uit(k, b)] : [r[a]]; };
  let f = 0, d = 0; r.forEach((p, i) => { const e = Math.hypot(p[0] - r[0][0], p[1] - r[0][1]); if (e > d) { d = e; f = i; } }); return f ? [...uit(0, f), ...uit(f, r.length)] : r;
}
/** Polygons [outer, ...holes] of what is green within the box of `poly`. Under tree crowns the photo says nothing about the ground: there the surroundings decide. */
export function vlekken(poly, { summer, bld, H, dsm }, { drempel = .5, min = 5 } = {}) {
  const b = bbox(poly[0]), x0 = Math.floor(b[0]) - 2, y0 = Math.floor(b[1]) - 2, w = Math.ceil(b[2]) + 3 - x0, h = Math.ceil(b[3]) + 3 - y0; if (w * h > 4e6) return []; const V = new Float32Array(w * h), W = new Float32Array(w * h), lim = (v) => Math.max(-HALF + .5, Math.min(HALF - .5, v));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; const X = lim(x0 + i), Y = lim(y0 + j), o = at(X, Y); if (o < 0 || bld[o]) continue; const d = dsm.a[o], hoog = d === d && d - H(X, Y) > 2.2; for (const [p, q] of [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]]) { const c = summer(X + p, Y + q); if (c) { s += groenheid(c); n++; } } if (n) { V[j * w + i] = s / n; W[j * w + i] = hoog ? .06 : 1; } }
  const F = new Float32Array(w * h); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { let s = 0, n = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const a = i + p, c = j + q; if (a < 0 || c < 0 || a >= w || c >= h) continue; const k = c * w + a, m = W[k] / (1 + p * p + q * q); s += V[k] * m; n += m; } F[j * w + i] = n ? s / n : 0; }
  for (let i = 0; i < w; i++) F[i] = F[(h - 1) * w + i] = 0; for (let j = 0; j < h; j++) F[j * w] = F[j * w + w - 1] = 0; // closed outlines
  const next = new Map(), t = drempel, key = (i, j, k) => (j * w + i) * 2 + k, P = new Map(), punt = (i, j, k) => { const e = key(i, j, k); if (!P.has(e)) { const a = F[j * w + i], c = k ? F[(j + 1) * w + i] : F[j * w + i + 1], u = Math.abs(c - a) < 1e-6 ? .5 : (t - a) / (c - a); P.set(e, k ? [x0 + i, y0 + j + u] : [x0 + i + u, y0 + j]); } return e; };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = F[j * w + i] > t, c = F[j * w + i + 1] > t, d = F[(j + 1) * w + i + 1] > t, e = F[(j + 1) * w + i] > t, m = (a ? 1 : 0) | (c ? 2 : 0) | (d ? 4 : 0) | (e ? 8 : 0); if (m === 0 || m === 15) continue; const B = () => punt(i, j, 0), Re = () => punt(i + 1, j, 1), T = () => punt(i, j + 1, 0), Li = () => punt(i, j, 1), zet = (p, q) => next.set(p, q); // inside on the left hand
    switch (m) { case 1: zet(B(), Li()); break; case 2: zet(Re(), B()); break; case 3: zet(Re(), Li()); break; case 4: zet(T(), Re()); break; case 5: zet(B(), Re()); zet(T(), Li()); break; case 6: zet(T(), B()); break; case 7: zet(T(), Li()); break; case 8: zet(Li(), T()); break; case 9: zet(B(), T()); break; case 10: zet(Li(), B()); zet(Re(), T()); break; case 11: zet(Re(), T()); break; case 12: zet(Li(), Re()); break; case 13: zet(B(), Re()); break; case 14: zet(Li(), B()); break; } }
  const buiten = [], gat = []; while (next.size) { const s = next.keys().next().value; let k = s; const r = []; while (next.has(k)) { r.push(P.get(k)); const n = next.get(k); next.delete(k); k = n; } if (r.length < 4) continue; const q = dun(r, .3); if (q.length < 3) continue; const a = ringArea(q); if (Math.abs(a) < min) continue; (a > 0 ? buiten : gat).push(q); }
  const bb = buiten.map((r) => bbox(r)), uit = buiten.map((r) => [r]); for (const g of gat) { let best = -1, m = 1e12; buiten.forEach((r, i) => { const c = bb[i]; if (g[0][0] < c[0] || g[0][0] > c[2] || g[0][1] < c[1] || g[0][1] > c[3]) return; let bin = false; for (let p = 0, q = r.length - 1; p < r.length; q = p++) { const a = r[p], d = r[q]; if ((a[1] > g[0][1]) !== (d[1] > g[0][1]) && g[0][0] < (d[0] - a[0]) * (g[0][1] - a[1]) / (d[1] - a[1]) + a[0]) bin = !bin; } const A = ringArea(r); if (bin && A < m) { m = A; best = i; } }); if (best >= 0) uit[best].push(g); }
  return uit;
}
