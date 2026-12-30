// Geometry of a railway track as the railway itself describes it: straights, arcs and transition curves, gradients and cant, all exact at any distance s.
// Track (edge of the graph): { L: length (m), h: [[s, x, z, heading, length, k0, k1], ...], v: [[s, y, g0, g1, length], ...], c: [[s0, s1, c0, c1], ...], ms: [[s, km/h], ...] }
//   x east, z SOUTH, y = top of the LOWER rail in m NAP, heading = compass radians (0 = north, PI/2 = east), k = curvature 1/m (positive = curve to the right),
//   g = gradient (0.01 = 1 cm up per metre), c = cant in mm (positive = the LEFT rail is the higher one). No Node modules in here, so the browser can use it too.
const find = (l, s) => { let a = 0, b = l.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (l[m][0] <= s) a = m; else b = m - 1; } return l[a]; };
/** Position on an element at distance t from its start. */
export function onElement([, x, z, h, L, k0, k1], t) {
  if (Math.abs(k0) < 1e-9 && Math.abs(k1) < 1e-9) return { x: x + Math.sin(h) * t, z: z - Math.cos(h) * t, h, k: 0 };
  if (Math.abs(k0 - k1) < 1e-9) { const a = h + k0 * t; return { x: x + (Math.cos(h) - Math.cos(a)) / k0, z: z - (Math.sin(a) - Math.sin(h)) / k0, h: a, k: k0 }; }
  const dk = (k1 - k0) / L, H = (u) => h + k0 * u + dk * u * u / 2, n = Math.max(2, 2 * Math.ceil(t / 8)), d = t / n; let X = 0, Z = 0; // transition curve: Simpson, better than 0.1 mm
  for (let i = 0; i <= n; i++) { const w = i === 0 || i === n ? 1 : i & 1 ? 4 : 2, a = H(i * d); X += w * Math.sin(a); Z += w * Math.cos(a); }
  return { x: x + X * d / 3, z: z - Z * d / 3, h: H(t), k: k0 + dk * t };
}
/** Everything about the track at distance s from its start: {x, y, z, h: heading, k: curvature, g: gradient, c: cant in mm}. */
export function at(e, s) {
  s = s < 0 ? 0 : s > e.L ? e.L : s; const E = find(e.h, s), o = onElement(E, s - E[0]), V = find(e.v, s), t = Math.min(V[4], Math.max(0, s - V[0]));
  o.y = V[1] + V[2] * t + (V[4] > 0 ? (V[3] - V[2]) * t * t / (2 * V[4]) : 0); o.g = V[4] > 0 ? V[2] + (V[3] - V[2]) * t / V[4] : V[2]; o.c = 0;
  if (e.c) for (const [a, b, p, q] of e.c) if (s >= a && s <= b) { o.c = p + (q - p) * (b > a ? (s - a) / (b - a) : 0); break; }
  return o;
}
/** Allowed speed (km/h) at s. */
export const speedAt = (e, s) => e.ms?.length ? find(e.ms, s)[1] : 40;
/** Distances at which a polyline must have a point to stay within tol metres of the track (in plan and in height). */
export function stations(e, s0 = 0, s1 = e.L, tol = .006, max = 60) {
  const S = new Set([s0, s1]), step = (a, b, d) => { const n = Math.max(1, Math.ceil((b - a) / d - 1e-6)); for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; if (s > s0 && s < s1) S.add(+s.toFixed(3)); } };
  for (const [s, , , , L, k0, k1] of e.h) { const k = Math.max(Math.abs(k0), Math.abs(k1)); step(s, s + L, k > 1e-6 ? Math.min(max, Math.sqrt(8 * tol / k)) : max); }
  for (const [s, , g0, g1, L] of e.v) if (L > 0) { const k = Math.abs(g1 - g0) / L; step(s, s + L, k > 1e-7 ? Math.min(max, Math.sqrt(8 * tol / k)) : 1e9); }
  for (const [a, b] of e.c ?? []) { if (a > s0 && a < s1) S.add(a); if (b > s0 && b < s1) S.add(b); }
  const l = [...S].sort((a, b) => a - b); return l.filter((v, i) => !i || v - l[i - 1] > .05 || v === s1).filter((v, i, a) => i === a.length - 1 || a[i + 1] - v > .05 || i === 0);
}
/** The same track seen from the other end. */
export function reversed(e) {
  const L = e.L, P = Math.PI, r = (v) => +v.toFixed(6);
  return { ...e, a: e.b, b: e.a, L, h: e.h.map((E) => { const q = onElement(E, E[4]); return [r(L - E[0] - E[4]), q.x, q.z, q.h + P, E[4], -E[6], -E[5]]; }).reverse(), v: e.v.map(([s, y, g0, g1, l]) => [r(L - s - l), y + (g0 + g1) / 2 * l, -g1, -g0, l]).reverse(),
    c: e.c?.map(([a, b, p, q]) => [r(L - b), r(L - a), -q, -p]).reverse(), ms: e.ms?.map(([s, v], i) => [r(L - (e.ms[i + 1]?.[0] ?? L)), v]).reverse() };
}
/** Nearest point of the track to (x, z): {s, d: distance, side: > 0 when the point is to the right of the direction of travel}. Search within 'reach' metres. */
export function project(e, x, z, reach = 1e9) {
  let best = null;
  for (const E of e.h) { const [s0, X, Z, , L] = E; if (Math.hypot(X - x, Z - z) > L + reach) continue; const n = Math.max(1, Math.ceil(L / 12)); let t0 = 0, d0 = 1e18;
    for (let i = 0; i <= n; i++) { const p = onElement(E, L * i / n), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < d0) { d0 = d; t0 = L * i / n; } }
    for (let i = 0; i < 6; i++) { const p = onElement(E, t0), u = (x - p.x) * Math.sin(p.h) - (z - p.z) * Math.cos(p.h); t0 = Math.min(L, Math.max(0, t0 + u)); if (Math.abs(u) < 1e-4) break; }
    const p = onElement(E, t0), d = Math.hypot(p.x - x, p.z - z); if (d <= reach && (!best || d < best.d)) best = { s: s0 + t0, d, side: (x - p.x) * Math.cos(p.h) + (z - p.z) * Math.sin(p.h) }; }
  return best;
}
