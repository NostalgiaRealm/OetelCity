// The way of a long boat through narrow water: the loops of the Binnendieze in one direction, the corners of the map line taken off, and clear of the walls.
// No three.js in here: the check in Node uses the same code.
import { NET, MASK } from '../../world/format.js';

/** The Binnendieze: every edge that lies in a loop gets one direction (1 = as drawn, -1 = back), so that the tours never meet head on: the first way round of a search through the graph. */
export function lussen(net, lus = new Map()) {
  const E = net.edges(NET.BOAT), van = new Map(); lus.clear(); for (const e of E) if (e.name === 'Binnendieze' && Math.abs(e.pts[0][0]) < 600 && Math.abs(e.pts[0][1]) < 600) for (const n of [e.a, e.b]) { const l = van.get(n); if (l) l.push(e); else van.set(n, [e]); }
  const nr = new Map(), laag = new Map(), naast = (p, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const a = L[i - 1], dx = L[i][0] - a[0], dz = L[i][1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)); } return m; }, dubbel = (e, f) => f && ((e.a === f.a && e.b === f.b) || (e.a === f.b && e.b === f.a)) && e.pts.every((p) => naast(p, f.pts) < 1); // the same line drawn twice (there and back into a side water) is no loop
  let t = 0; const zoek = (u, uit) => { nr.set(u, ++t); laag.set(u, t); for (const e of van.get(u)) { if (e === uit || lus.has(e) || dubbel(e, uit)) continue; const v = net.other(e, u), s = e.a === u ? 1 : -1; if (nr.has(v)) { if (nr.get(v) < nr.get(u)) { lus.set(e, s); laag.set(u, Math.min(laag.get(u), nr.get(v))); } } else { zoek(v, e); laag.set(u, Math.min(laag.get(u), laag.get(v))); if (laag.get(v) <= nr.get(u)) lus.set(e, s); } } };
  for (const n of van.keys()) if (!nr.has(n)) zoek(n, null); return lus;
}
const STAP = .75;
/** A line [[x, z, metres], ...] with its corners taken off: a point every 0.75 m, each the mean of the m metres around it (less near the two ends, which stay where they are). The metres stay those of the first line. */
export function glad(P, m = 5) {
  if (P.length < 2) return P.map((p) => [...p]);
  const s0 = P[0][2], L = P[P.length - 1][2] - s0, n = Math.max(1, Math.round(L / STAP)), st = L / n, X = new Float64Array(n + 1), Z = new Float64Array(n + 1), uit = []; let k = 1;
  for (let i = 0; i <= n; i++) { const s = s0 + i * st; while (k < P.length - 1 && P[k][2] < s) k++; const a = P[k - 1], b = P[k], f = Math.max(0, Math.min(1, (s - a[2]) / (b[2] - a[2] || 1))); X[i] = a[0] + (b[0] - a[0]) * f; Z[i] = a[1] + (b[1] - a[1]) * f; }
  const half = Math.round(m / 2 / st); for (let i = 0; i <= n; i++) { const h = Math.min(half, i, n - i); let x = 0, z = 0, g = 0; for (let j = -h; j <= h; j++) { const w = h + 1 - Math.abs(j); x += X[i + j] * w; z += Z[i + j] * w; g += w; } uit.push([x / g, z / g, s0 + i * st]); } return uit;
}
/** Adds a stretch [[x, z], ...] to a route [[x, z, metres], ...]. Where the map goes into a side water and straight back over the same line (86,320), that spur is cut off: no long boat can turn there. Nothing before `vast` metres is changed. */
export function voegAan(R, L, terug, vast = -1e9) {
  let grens = -.9, rust = 0; for (let i = 0; i < L.length; i++) { const p = L[terug ? L.length - 1 - i : i]; for (;;) {
    const b = R[R.length - 1], a = R[R.length - 2]; if (!b) { R.push([p[0], p[1], 0]); break; } const dx = p[0] - b[0], dz = p[1] - b[1], d = Math.hypot(dx, dz); if (d < .05) break;
    if (a && a[2] > vast) { const ex = b[0] - a[0], ez = b[1] - a[1]; if ((dx * ex + dz * ez) / (d * Math.hypot(ex, ez)) < grens) { R.pop(); grens = -.35; rust = 0; continue; } } R.push([p[0], p[1], b[2] + d]); if (++rust > 2) grens = -.9; break; } } // once something is cut off, the stub that is left at the corner goes too
}
/** Does the line turn back on itself somewhere before `tot` metres? Then a long boat cannot sail it. */
export function keert(Q, tot) { for (let i = 4; i < Q.length - 4 && Q[i][2] < tot; i++) { const a = Q[i - 4], b = Q[i], c = Q[i + 4]; if ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) < -.5 * Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.hypot(c[0] - b[0], c[1] - b[1])) return true; } return false; }
const VER = 7, MARGE = [.55, .5, .45, .4, .35, .3, .25, .2, .16, .13, .1, .1];
/** Half the distance between the two points of the hull that follow the line (the middle of the boat lies halfway between them): as with a tram the middle then cuts the corner as much as the ends swing out. */
export const DRAAG = .7;
/** Moves a line (from glad) clear of the walls, in place, for a boat with half length hl and half width hw. First every point gets 1.6 m of room on both sides, or lies in the middle where the water is narrower; then the hull
 *  itself is taken along the line, and wherever it comes too near a wall the two points that carry it give way. y = height of the water. A generator, so that the work can be spread over frames. */
export function* vrijeLijn(q, Q, y, hl = 3.9, hw = .975, ruim = 1.6) {
  const n = Q.length - 1; if (n < 8) return Q; const D = new Float64Array(n + 1), DX = new Float64Array(n + 1), DZ = new Float64Array(n + 1), BR = new Float64Array(n + 1), c = {}, h = y + .5;
  const strijk = (f) => { let [px, pz] = Q[0]; for (let i = 1; i < n; i++) { const [x, z] = Q[i]; Q[i][0] = x * (1 - f) + (px + Q[i + 1][0]) * f / 2; Q[i][1] = z * (1 - f) + (pz + Q[i + 1][1]) * f / 2; px = x; pz = z; } };
  for (let r = 0; r < 6; r++) {
    for (let i = 0; i <= n; i++) {
      const a = Q[Math.max(0, i - 3)], b = Q[Math.min(n, i + 3)], [x, z] = Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; // to the right of the way
      const R = q.raycast(x, z, x + nx * VER, z + nz * VER, MASK.BOAT, h) * VER, L = q.raycast(x, z, x - nx * VER, z - nz * VER, MASK.BOAT, h) * VER, lo = ruim - L, hi = R - ruim, d = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, 0)); DX[i] = nx * d; DZ[i] = nz * d; BR[i] = (L + R) / 2 - .02; yield i;
    }
    for (let i = 0; i <= n; i++) { Q[i][0] += DX[i] * .8; Q[i][1] += DZ[i] * .8; } strijk(.5); strijk(.5);
  }
  const k = Math.max(1, Math.round(DRAAG * hl / ((Q[n][2] - Q[0][2]) / n))), half = hl - hw;
  for (let r = 0; r < MARGE.length; r++) {
    D.fill(0); DX.fill(0); DZ.fill(0);
    for (let i = k; i <= n - k; i++) { const a = Q[i - k], b = Q[i + k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let m = -3; m <= 3; m++) {
      const f = half * m / 3 / l, wa = .5 - f, wb = .5 + f, x = a[0] * wa + b[0] * wb, z = a[1] * wa + b[1] * wb; q.resolveCircle(x, z, Math.max(.6, Math.min(hw + MARGE[r], BR[i + Math.round(f * 2 * k)])), MASK.BOAT, c, y); if (!c.hit) continue;
      let dx = c.x - x, dz = c.z - z; const d = Math.hypot(dx, dz); if (d > .5) { dx *= .5 / d; dz *= .5 / d; } for (const [j, w] of [[i - k, wa], [i + k, wb]]) if (w > 0) { const g = w * d; DX[j] += dx * g; DZ[j] += dz * g; D[j] += g; } // the deepest pushes count most
    } yield i; }
    for (let i = 0; i <= n; i++) if (D[i] > 1e-6) { Q[i][0] += DX[i] / D[i] * .8; Q[i][1] += DZ[i] / D[i] * .8; } if (r < MARGE.length - 1) strijk(.3);
  }
  return Q;
}
