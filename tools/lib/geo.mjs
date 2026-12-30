// Small planar geometry helpers. Points are [x, y] in local metres, y = north.
import earcut, { flatten } from 'earcut';
export const ringArea = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
export const open = (r) => { const a = r[0], b = r[r.length - 1]; return r.length > 1 && Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6 ? r.slice(0, -1) : r; };
export function inRing(x, y, r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export const inPoly = (x, y, p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h));
export function bbox(pts) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of pts) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a, b, c, d]; }
/** Triangulates [outer, ...holes]; returns counter-clockwise triangles as [[p,p,p],...]. */
export function triangulate(poly) {
  const f = flatten(poly.map(open)); const id = earcut(f.vertices, f.holes, 2), out = [];
  const P = (i) => [f.vertices[i * 2], f.vertices[i * 2 + 1]];
  for (let i = 0; i < id.length; i += 3) {
    const a = P(id[i]), b = P(id[i + 1]), c = P(id[i + 2]);
    const s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(s) > 1e-7) out.push(s > 0 ? [a, b, c] : [a, c, b]);
  }
  return out;
}
/** Clips polygon to the half plane nx*x + ny*y <= d. */
const fijn = (v) => Math.round(v * 1024) / 1024; // new points on a grid of 1 mm: rounding errors made the clipping library hang on three tiles
export function clip(pts, nx, ny, d) {
  const out = [];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[j], b = pts[i], da = nx * a[0] + ny * a[1] - d, db = nx * b[0] + ny * b[1] - d;
    if ((da > 0) !== (db > 0)) { const t = da / (da - db); out.push([fijn(a[0] + (b[0] - a[0]) * t), fijn(a[1] + (b[1] - a[1]) * t)]); }
    if (db <= 0) out.push(b);
  }
  return out;
}
/** Cuts a triangle along a square grid whose cells are split along the SW-NE diagonal. cb(convexPolygon, i, j, upper). */
export function cutOnTin(tri, s, off, cb, diagonal = true) {
  const [x0, y0, x1, y1] = bbox(tri);
  for (let j = Math.floor((y0 - off) / s); j * s + off < y1; j++) {
    const row = clip(clip(tri, 0, -1, -(j * s + off)), 0, 1, (j + 1) * s + off);
    if (row.length < 3) continue;
    for (let i = Math.floor((x0 - off) / s); i * s + off < x1; i++) {
      const c = clip(clip(row, -1, 0, -(i * s + off)), 1, 0, (i + 1) * s + off);
      if (c.length < 3) continue;
      if (!diagonal) { if (ringArea(c) > 1e-5) cb(c, i, j, 0); continue; }
      const k = (i - j) * s; // diagonal: x - y = k
      const lo = clip(c, -1, 1, -k), up = clip(c, 1, -1, k);
      if (lo.length > 2 && ringArea(lo) > 1e-5) cb(lo, i, j, 0);
      if (up.length > 2 && ringArea(up) > 1e-5) cb(up, i, j, 1);
    }
  }
}
/** Splits a segment where it crosses the same grid. Returns points including both ends. */
export function splitOnTin(a, b, s, off, max = 1e9) {
  const ts = [0, 1], dx = b[0] - a[0], dy = b[1] - a[1];
  const cross = (p, d) => { if (Math.abs(d) < 1e-9) return; const lo = Math.min(p, p + d), hi = Math.max(p, p + d); for (let k = Math.ceil(lo / s); k * s < hi; k++) { const t = (k * s - p) / d; if (t > 1e-4 && t < 1 - 1e-4) ts.push(t); } };
  cross(a[0] - off, dx); cross(a[1] - off, dy); cross(a[0] - a[1], dx - dy);
  const L = Math.hypot(dx, dy), m = Math.ceil(L / max); for (let k = 1; k < m; k++) ts.push(k / m);
  ts.sort((p, q) => p - q);
  return ts.filter((t, i) => !i || t - ts[i - 1] > 1e-5).map((t) => [a[0] + dx * t, a[1] + dy * t]);
}
/** Even-odd scanline fill of polygons on a raster {n, res, min}; cb(index). */
export function fillPoly(R, poly, cb) {
  const [, y0, , y1] = bbox(poly[0]);
  const j0 = Math.max(0, Math.ceil((y0 - R.min) / R.res - .5)), j1 = Math.min(R.n - 1, Math.floor((y1 - R.min) / R.res - .5));
  for (let j = j0; j <= j1; j++) {
    const y = R.min + (j + .5) * R.res, xs = [];
    for (const r of poly) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[k], b = r[i]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - R.min) / R.res - .5)), i1 = Math.min(R.n - 1, Math.floor((xs[k + 1] - R.min) / R.res - .5));
      for (let i = i0; i <= i1; i++) cb(j * R.n + i, i, j);
    }
  }
}
export function segDist(px, py, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((px - a[0]) * dx + (py - a[1]) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); }
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const hash = (str) => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
