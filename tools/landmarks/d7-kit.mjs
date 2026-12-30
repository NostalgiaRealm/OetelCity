// Toolkit of district D7 (Maaspoort): the wall and roof helpers of tools/lib/landmarks-stad.mjs (copied, that file exports nothing) plus helpers for buildings of
// 1975-2010: window grids on a flat wall, curtain walls, balconies, flat roofs with an upstand, saddle roofs, railings. No landmarks in this file.
import earcut, { flatten } from 'earcut';
import { L } from '../../src/world/format.js';
import { normal } from '../lib/mesh.mjs';
import { at } from '../lib/ground.mjs';
export { L, normal, earcut, flatten };
export const { PI, sin, cos, hypot, min, max, abs, round, ceil, floor, atan2, sqrt } = Math;

// ---- toolkit. Walls run from a to b with the outside on the right; u = metres along the wall, z = height, d = metres in front of it.
export const UV = { [L.BRICK]: [3, 2.6], [L.STRIPES]: [3, 2.6], [L.STONE]: [3.2, 3.2], [L.PLASTER]: [3, 3], [L.LEAD]: [2.4, 2.4], [L.SLATE]: [2, 2], [L.TILES]: [1.9, 1.9], [L.RELIEF]: [1.6, 1.6], [L.BOARDS]: [1.6, 2], [L.QUAY]: [3, 2.6] }, uvOf = (l) => UV[l] ?? [2, 2];
export const lit = (z, g) => g === undefined ? 1 : min(1, .8 + max(0, z - g) * .07);
/** Coordinates on the wall a-b: P(u, z, d). */
export function plane(a, b) { const W = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], n = [t[1], -t[0]], P = (u, z, d = 0) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d, z]; return { W, t, n, P, rot: atan2(t[1], t[0]) }; }
/** Outline of an opening, centre u, sill z, counter-clockwise: rect, round, seg (rise r), point (radius r x width), circle (w = diameter). */
export function ring({ u, z, w, h, k = 'rect', r }, q = 1) {
  const p = [[-w / 2, 0], [w / 2, 0]], arc = (cx, cy, R, a, b, n) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push([cx + R * cos(t), cy + R * sin(t)]); } };
  if (k === 'rect') p.push([w / 2, h], [-w / 2, h]);
  else if (k === 'round') arc(0, h - w / 2, w / 2, 0, PI, max(3, round((w < 1.2 ? 5 : w < 2.6 ? 7 : 10) * q)));
  else if (k === 'seg') { const s = r ?? w * .16, R = (w * w / 4 + s * s) / (2 * s), a = Math.asin(w / 2 / R); arc(0, h - R, R, PI / 2 - a, PI / 2 + a, max(2, round(5 * q))); }
  else if (k === 'point') { const R = w * (r ?? 1), rise = sqrt(R * R - (R - w / 2) ** 2), a = Math.asin(rise / R), n = max(1, round(4 * q)); arc(w / 2 - R, h - rise, R, 0, a, n); p.pop(); arc(R - w / 2, h - rise, R, PI - a, PI, n); }
  else { p.length = 0; const n = max(6, round(12 * q)); for (let i = 0; i < n; i++) p.push([w / 2 * cos((i + .5) * 2 * PI / n), w / 2 + w / 2 * sin((i + .5) * 2 * PI / n)]); }
  return p.map(([x, y]) => [u + x, z + y]);
}
export const grow = (r, t) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], l = hypot(p[0] - a[0], p[1] - a[1]) || 1, m = hypot(b[0] - p[0], b[1] - p[1]) || 1, n = [(p[1] - a[1]) / l, (a[0] - p[0]) / l], q = [(b[1] - p[1]) / m, (p[0] - b[0]) / m], s = 1 + n[0] * q[0] + n[1] * q[1]; return [p[0] + (n[0] + q[0]) * t / max(s, .4), p[1] + (n[1] + q[1]) * t / max(s, .4)]; });
/** Flat polygon on a wall plane. uv: 'one' = the whole layer over its bounding box. */
export function flat(M, pl, r, d, layer, col, o = {}) {
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const p of r) { a = min(a, p[0]); c = max(c, p[0]); b = min(b, p[1]); e = max(e, p[1]); }
  const s = uvOf(layer), uv = o.uv === 'one' ? (p) => [(p[0] - a) / (c - a), (p[1] - b) / (e - b)] : (p) => [p[0] / s[0], p[1] / s[1]];
  M.poly(r.map((p) => pl.P(p[0], p[1], d)), r.map(uv), layer, col, { n: [pl.n[0], pl.n[1], 0, 1], shade: o.shade ?? r.map((p) => lit(p[1], o.g)) });
}
/** Sides of an outline between depths d0 (front) and d1: inside = faces into the opening. */
export function sides(M, pl, r, d0, d1, layer, col, { inside = true, shade = .82, skip, floor = true } = {}) { const s = uvOf(layer); r.forEach((p, i) => { const q = r[(i + 1) % r.length], w = hypot(q[0] - p[0], q[1] - p[1]); if (w < .02 || skip?.(p, q) || (!floor && !i)) return; const f = [pl.P(p[0], p[1], d0), pl.P(q[0], q[1], d0), pl.P(q[0], q[1], d1), pl.P(p[0], p[1], d1)], v = [[0, 0], [w / s[0], 0], [w / s[0], .1], [0, .1]]; M.poly(inside ? f : f.reverse(), v, layer, col, { shade }); }); }
/** Moulding around an outline: t wide, e in front of the wall. */
export function band(M, pl, r, t, e, layer, col, o = {}) { const R = grow(r, t), s = uvOf(layer), n = [pl.n[0], pl.n[1], 0, 1]; r.forEach((p, i) => { const j = (i + 1) % r.length, q = r[j]; if (o.skip?.(p, q) || hypot(p[0] - q[0], p[1] - q[1]) < .01) return; M.poly([p, R[i], R[j], q].map((v) => pl.P(v[0], v[1], e)), [p, R[i], R[j], q].map((v) => [v[0] / s[0], v[1] / s[1]]), layer, col, { n, shade: 1 }); }); sides(M, pl, R, 0, e, layer, col, { inside: true, shade: .86, skip: o.skip && ((a, b) => { const i = R.indexOf(a), j = R.indexOf(b); return o.skip(r[i], r[j]); }) }); if (o.inner) sides(M, pl, r, e, 0, layer, col, { shade: .8, skip: o.skip }); }
/** Wall with real openings. top: height, or [[u, z], ...] from left to right; o.poly: complete outline instead. Openings: see ring(), plus
 *  d depth, p pane layer, pc pane colour, rc reveal colour, f/fe/fc/fl moulding, sill (colour), over(M, pl, opening). */
export function wall(M, a, b, z0, top, { layer = L.BRICK, col, g, holes = [], far = false, poly, d = 0, rc, uv0 = 0 } = {}) {
  const pl = plane(a, b); if (!(pl.W > .02)) return pl; const { W, n } = pl, s = uvOf(layer), T = Array.isArray(top) ? top : [[0, top], [W, top]], out = poly ?? [[0, z0], [W, z0], ...[...T].reverse()], N = [n[0], n[1], 0, 1];
  const hs = far ? [] : holes.map((h) => ring(h, h.q)), f = flatten([out, ...hs]), v = [out, ...hs].flat(), t = earcut(f.vertices, f.holes, 2);
  for (let i = 0; i < t.length; i += 3) { let [A, B, C] = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; const k = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (abs(k) < 1e-6) continue; if (k < 0) [B, C] = [C, B]; const q = [A, B, C]; M.poly(q.map((p) => pl.P(p[0], p[1], d)), q.map((p) => [uv0 + p[0] / s[0], p[1] / s[1]]), layer, col, { n: N, shade: q.map((p) => lit(p[1], g)) }); }
  holes.forEach((h, i) => {
    const pc = h.pc ?? [236, 232, 222], p = h.p ?? L.WIN_T; if (far) { if (h.w * h.h > 1.1) flat(M, pl, ring(h, .3), d + .14, p, pc, { uv: 'one', shade: .95 }); return; }
    const r = hs[i], dep = h.d ?? .16; sides(M, pl, r, d, d - dep, h.rl ?? L.PLAIN, h.rc ?? rc ?? col, { floor: h.z < 17 }); flat(M, pl, r, d - dep, p, pc, { uv: h.uv ?? 'one', shade: h.shade ?? .97 });
    if (h.f) band(M, pl, r, h.f, d + (h.fe ?? .05), h.fl ?? L.PLAIN, h.fc ?? rc ?? col, { skip: h.fs });
    if (h.sill) slab(M, pl, h.u - h.w / 2 - .08, h.u + h.w / 2 + .08, h.z - .12, h.z, .1 + d, h.sill);
    h.over?.(pl, h, r);
  });
  return pl;
}
/** Box on a wall: u0..u1, z0..z1, sticking out d. */
export function slab(M, pl, u0, u1, z0, z1, d, col, layer = L.PLAIN, o = {}) { const s = uvOf(layer), F = (q, w, h, sh, n) => M.poly(q, [[0, 0], [w / s[0], 0], [w / s[0], h / s[1]], [0, h / s[1]]], layer, col, { shade: sh, n }), P = pl.P, b = o.back ?? 0, h = z1 - z0, w = u1 - u0; F([P(u0, z0, d), P(u1, z0, d), P(u1, z1, d), P(u0, z1, d)], w, h, o.shade ?? (o.g === undefined ? 1 : [lit(z0, o.g), lit(z0, o.g), lit(z1, o.g), lit(z1, o.g)])); if (o.ends !== false) { F([P(u1, z0, d), P(u1, z0, b), P(u1, z1, b), P(u1, z1, d)], d - b, h, .9); F([P(u0, z0, b), P(u0, z0, d), P(u0, z1, d), P(u0, z1, b)], d - b, h, .9); } if (!o.notop) F([P(u0, z1, d), P(u1, z1, d), P(u1, z1, b), P(u0, z1, b)], w, d - b, 1); if (!o.nobot) F([P(u0, z0, b), P(u1, z0, b), P(u1, z0, d), P(u0, z0, d)], w, d - b, .6); }
/** Moulding along points (outside on the right). prof: [[out, z], ...] from bottom to top. */
export function run(M, pts, prof, layer, col, { closed = false, shade = 1, under = .62, caps = true } = {}) {
  const N = pts.length, off = pts.map((p, i) => { const a = i || closed ? pts[(i + N - 1) % N] : null, b = i < N - 1 || closed ? pts[(i + 1) % N] : null, nn = (q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; }, n = a ? nn(a, p) : nn(p, b), m = b ? nn(p, b) : n, s = max(.3, 1 + n[0] * m[0] + n[1] * m[1]); return [(n[0] + m[0]) / s, (n[1] + m[1]) / s]; }), s = uvOf(layer), Q = (i, [o, z]) => [pts[i][0] + off[i][0] * o, pts[i][1] + off[i][1] * o, z];
  for (let i = 0; i < (closed ? N : N - 1); i++) { const j = (i + 1) % N, w = hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) / s[0]; for (let k = 0; k + 1 < prof.length; k++) { const p = prof[k], q = prof[k + 1], h = hypot(q[0] - p[0], q[1] - p[1]) / s[1]; M.poly([Q(i, p), Q(j, p), Q(j, q), Q(i, q)], [[0, 0], [w, 0], [w, h], [0, h]], layer, col, { shade: q[0] > p[0] + .01 && q[1] - p[1] < (q[0] - p[0]) ? under : shade }); } }
  if (!closed && caps) { const c = prof.map(() => [0, 0]); M.poly(prof.map((p) => Q(0, p)), c, layer, col, { shade: .9 }); M.poly([...prof].reverse().map((p) => Q(N - 1, p)), c, layer, col, { shade: .9 }); }
}
export const cornice = (z, out = .35, h = .5) => [[0, z - h], [out * .35, z - h * .8], [out * .4, z - h * .45], [out, z - h * .3], [out, z], [0, z + .02]];
/** Sloping or flat roof polygon; texture runs along the eaves. */
export function roof(M, pts, layer, col, shade = 1) { const n = normal(pts), l = hypot(n[0], n[1]), e = l < .05 ? [1, 0] : [-n[1] / l, n[0] / l], s = uvOf(layer), c = max(.15, n[2]); M.poly(pts, pts.map((p) => { const x = p[0] - pts[0][0], y = p[1] - pts[0][1]; return [(x * e[0] + y * e[1]) / s[0], l < .05 ? y / s[1] : -(x * n[0] + y * n[1]) / l / c / s[1]]; }), layer, col, { n, shade }); }
export const ngon = (x, y, r, n, rot = 0) => Array.from({ length: n }, (_, k) => [x + r * cos(rot + k * 2 * PI / n), y + r * sin(rot + k * 2 * PI / n)]);
/** Upright walls on a counter-clockwise outline. */
export function prism(M, r, z0, z1, layer, col, { g, cap, cc = col, open = false } = {}) { for (let i = 0; i < r.length - (open ? 1 : 0); i++) wall(M, r[i], r[(i + 1) % r.length], z0, z1, { layer, col, g }); if (cap !== undefined) M.poly(r.map((p) => [...p, z1]), r.map((p) => [(p[0] - r[0][0]) / 2, (p[1] - r[0][1]) / 2]), cap, cc, {}); }
export const cone = (M, r, z, top, layer, col) => r.forEach((p, i) => roof(M, [[...p, z], [...r[(i + 1) % r.length], z], top], layer, col));

/** The 3DBAG model in our own materials. walls/roofs(n, face, top) => [layer, colour] or null to leave the face out; holes(pl, info) => openings. */
export function shell(M, api, { walls, roofs, holes, far = api.far, hide = true }) {
  const b = api.b, k = api.bs.indexOf(b), hid = (x, y) => { const o = at(x, y); return o < 0 || api.roof.id[o] < 0 || api.roof.id[o] === k ? -1e3 : api.roof.h[o]; };
  for (const f of far ? b.f12 : b.f22) {
    const R = f.rings[0], n = normal(R); if (n[3] < (far ? 2 : .05)) continue; const top = max(...R.map((p) => p[2]));
    if (f.roof) { if (R.every((p) => p[2] < api.H(p[0], p[1]) + 1.1)) continue; const s = roofs?.(n, f, top); if (!s) continue; const [layer, col] = s; if (f.rings.length === 1) roof(M, R, layer, col); else { const v = f.rings.flat(), g = flatten(f.rings), t = earcut(g.vertices, g.holes, 3); for (let i = 0; i < t.length; i += 3) { const q = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; roof(M, normal(q)[2] < 0 ? q.reverse() : q, layer, col); } } continue; }
    if (abs(n[2]) > .3) { const s = walls(n, f, top); if (s) roof(M, R, s[0], s[1]); continue; }
    const s = walls(n, f, top); if (!s) continue; const l = hypot(n[0], n[1]), t = [-n[1] / l, n[0] / l], us = R.map((p) => p[0] * t[0] + p[1] * t[1]), u0 = min(...us), W = max(...us) - u0; if (W < .04) continue; const c = R[0][0] * n[0] / l + R[0][1] * n[1] / l, A = [u0 * t[0] + c * n[0] / l, u0 * t[1] + c * n[1] / l], B = [A[0] + t[0] * W, A[1] + t[1] * W], low = min(...R.map((p) => p[2])), Q = (u) => [A[0] + t[0] * u + n[0] / l * .7, A[1] + t[1] * u + n[1] / l * .7];
    let cut = low; if (f.edge && hide) { let lo = 1e9; const m = max(2, min(8, ceil(W / 1.5))); for (let i = 0; i < m; i++) lo = min(lo, hid(...Q(W * (i + .5) / m))); if (lo >= top - .35) continue; if (lo > low + .8) cut = lo; }
    const g = min(api.H(...A), api.H(...B)), ground = f.edge && low < b.ground + .3, poly = R.map((p, i) => [us[i] - u0, ground && p[2] < low + .06 ? min(g, low) - .5 : p[2]]);
    const info = { W, low, top, g, cut, edge: f.edge, ground, n, f, A, B, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2 }, hs = !holes || cut > low + .1 && !s[2] ? [] : holes(info) ?? [];
    const pl = wall(M, A, B, 0, 0, { poly, layer: s[0], col: s[1], g: ground ? g : undefined, holes: hs, far, uv0: u0 / 3 % 1 }); info.pl = pl; s[3]?.(pl, info);
  }
}
/** Evenly spread windows. cols: number or bay width; rows: [[sill above g, w, h, more], ...]. */
export const rows = (W, g, n, list, edge = 0) => { const q = (W - 2 * edge) / n; return list.flatMap(([z, w, h, o]) => Array.from({ length: n }, (_, i) => ({ u: edge + (i + .5) * q, z: g + z, w, h, ...o, i }))); };

// ---- letters, glass, frames, flat buildings (D7)
const F0 = { A: '00-5a-a0 24-84', B: '00-0a-7a-99-97-75-05 75-a3-a1-80-00', C: 'a8-6a-28-05-22-60-a2', D: '00-0a-6a-a7-a3-60-00', E: 'aa-0a-00-a0 05-75', F: 'aa-0a-00 05-75', G: 'a8-6a-28-05-22-60-a2-a5-65', H: '00-0a a0-aa 05-a5', I: '50-5a', J: '9a-92-60-30-02',
  K: '00-0a 04-aa 36-a0', L: '0a-00-a0', M: '00-0a-54-aa-a0', N: '00-0a-a0-aa', O: '30-03-07-3a-7a-a7-a3-70-30', P: '00-0a-7a-a8-a6-75-05', Q: '30-03-07-3a-7a-a7-a3-70-30 63-a0', R: '00-0a-7a-a8-a6-75-05 55-a0', S: 'a8-7a-3a-08-06-a4-a2-70-30-02', T: '0a-aa 5a-50', U: '0a-02-30-70-a2-aa', V: '0a-50-aa',
  W: '0a-20-57-80-aa', X: '00-aa 0a-a0', Y: '0a-55-aa 55-50', Z: '0a-aa-00-a0', 0: '30-03-07-3a-7a-a7-a3-70-30', 1: '28-5a-50', 2: '08-3a-7a-a8-a6-00-a0', 3: '0a-aa-56-a4-a2-70-30-02', 4: '70-7a-03-a3', 5: 'aa-1a-05-75-a3-70-02', 6: '9a-05-02-30-70-a3-75-04', 7: '0a-aa-30', 8: '35-08-3a-7a-a8-75-35-03-30-70-a3-75', 9: '10-a5-a8-7a-3a-07-36-a6', '-': '15-95', '&': 'a0-27-4a-7a-78-03-30-60-a4', '.': '50-51', "'": '5a-57' };
const FONT = Object.fromEntries(Object.entries(F0).map(([k, s]) => [k, s.split(' ').flatMap((l) => { const p = l.split('-').map((q) => [parseInt(q[0], 11) / 10, parseInt(q[1], 11) / 10]); return p.slice(1).map((q, i) => [p[i], q]); })]));
const wide = (c) => c === ' ' || c === '.' || c === "'" ? .35 : c === 'I' || c === '1' ? .3 : c === 'M' || c === 'W' ? .8 : .6;
/** Convex polygon with a light direction n of its own (Mesh.poly would turn it around): front = counter-clockwise. */
export function los(M, pts, uv, layer, col, { n, shade = 1 } = {}) { const N = n ?? normal(pts); if (N[3] === 0) return; const id = pts.map((p, i) => M.vert(p, uv[i], layer, N, col, shade, 0)); for (let k = 1; k + 1 < id.length; k++) if (id[0] !== id[k] && id[k] !== id[k + 1] && id[0] !== id[k + 1]) M.idx.push(id[0], id[k], id[k + 1]); }
/** Plain letters on a wall: str around (o.mid) or from u, foot at z, h high; th = thickness as a part of h. */
export const tekstW = (str, h, gap = .22) => [...str].reduce((s, c) => s + (wide(c) + gap) * h, -gap * h);
export function tekst(M, pl, str, u, z, h, col, { d = .05, th = .14, mid = true, gap = .22, n, shade = 1 } = {}) {
  str = str.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (mid) u -= tekstW(str, h, gap) / 2;
  for (const c of str) { const w = wide(c) * h; for (const [p, q] of FONT[c] ?? []) { const a = [u + (c === 'I' ? .5 : p[0]) * w, z + p[1] * h], b = [u + (c === 'I' ? .5 : q[0]) * w, z + q[1] * h], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, e = th * h / 2, x = (b[0] - a[0]) / l * e, y = (b[1] - a[1]) / l * e, k = .35; los(M, [[a[0] - x * k + y, a[1] - y * k - x], [b[0] + x * k + y, b[1] + y * k - x], [b[0] + x * k - y, b[1] + y * k + x], [a[0] - x * k - y, a[1] - y * k + x]].map((s) => pl.P(s[0], s[1], d)), [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, col, { n: n ?? [pl.n[0], pl.n[1], 0, 1], shade }); } u += w + gap * h; }
}
/** Plain glass that reflects the sky, any flat polygon. */
export const glas = (M, pts, o = {}) => M.poly(pts, pts.map((_, i) => [.3 + .1 * (i & 1), .4 + .1 * (i >> 1 & 1)]), L.WIN_ONE, [120, 140, 150], o);
/** Flat bar between two points in space, w wide, seen from both sides; up = direction that its width stands square to. */
export function bar(M, a, b, w, col, { up = [0, 0, 1], layer = L.PLAIN, shade = 1, n } = {}) { const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], l = hypot(...s) || 1, e = s.map((v) => v / l * w / 2), q = [a.map((v, i) => v + e[i]), b.map((v, i) => v + e[i]), b.map((v, i) => v - e[i]), a.map((v, i) => v - e[i])], uv = [[0, 0], [0, 0], [0, 0], [0, 0]]; los(M, q, uv, layer, col, { shade, n }); los(M, [...q].reverse(), uv, layer, col, { shade, n }); }
/** Glass pyramid: q = corners counter-clockwise, z = foot, top = [x, y, z]; bars every p metres, glass only on the outside (from below you see the sky). */
export function piramide(M, q, z, top, { col = [70, 78, 84], p = 1.1, w = .07, far = false } = {}) {
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], A = [...a, z], B = [...b, z], f = [A, B, top], n = normal(f), W = hypot(b[0] - a[0], b[1] - a[1]), mix = (u, v, t) => u.map((e, k) => e + (v[k] - e) * t), up = [n[0], n[1], n[2]], lift = (e) => e.map((v, k) => v + up[k] * .03); glas(M, f); if (far) return;
    bar(M, lift(A), lift(top), w * 1.4, col, { up }); bar(M, lift(A), lift(B), w * 2, col, { up }); const m = max(2, round(W / p)); for (let k = 1; k < m; k++) { const t = k / m, e = t < .5 ? t * 2 : (1 - t) * 2; bar(M, lift(mix(A, B, t)), lift(mix(t < .5 ? A : B, top, e)), w, col, { up }); } for (let k = 1; k < m / 2 - .1; k++) { const e = k * 2 / m; bar(M, lift(mix(A, top, e)), lift(mix(B, top, e)), w, col, { up }); } });
}
/** Rows of vertical and horizontal frame bars on a wall plane: us and zs are the positions; no glass, so you look through. */
export function raster(M, pl, us, zs, col, { w = .08, d = 0, u0 = us[0], u1 = us.at(-1), z0 = zs[0], z1 = zs.at(-1), skip } = {}) {
  const box = (a, b, c, e) => { slab(M, pl, a, b, c, e, d + w / 2, col, L.PLAIN); const r = plane(pl.P(b, 0, d - w / 2).slice(0, 2), pl.P(a, 0, d - w / 2).slice(0, 2)); M.poly([r.P(0, c), r.P(b - a, c), r.P(b - a, e), r.P(0, e)], [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, col, { n: [r.n[0], r.n[1], 0, 1] }); };
  for (const u of us) if (!skip?.(u, null)) box(u - w / 2, u + w / 2, z0, z1); for (const z of zs) { let s = null; const S = [...new Set([u0, ...us, u1])].sort((a, b) => a - b); for (let i = 0; i + 1 < S.length; i++) { const ok = !skip?.((S[i] + S[i + 1]) / 2, z); if (ok && s === null) s = S[i]; if ((!ok || i + 2 === S.length) && s !== null) { box(s, ok ? S[i + 1] : S[i], z - w / 2, z + w / 2); s = null; } } }
}
/** Polygon with holes, flat at height z(x, y); up or down. */
export function vlak(M, rings, z, layer, col, { down = false, n, shade = 1, uv, s = uvOf(layer) } = {}) { const Z = typeof z === 'function' ? z : () => z, g = flatten(rings), v = rings.flat(), t = earcut(g.vertices, g.holes, 2), N = n ?? [0, 0, down ? -1 : 1, 1], U = uv ?? ((p) => [p[0] / s[0], p[1] / s[1]]); for (let i = 0; i < t.length; i += 3) { let q = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; const k = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (abs(k) < 1e-5) continue; if (k > 0 === down) q = q.reverse(); const w = q.map(U), a = floor(min(...w.map((e) => e[0]))), b = floor(min(...w.map((e) => e[1]))); los(M, q.map((p) => [p[0], p[1], Z(p[0], p[1])]), w.map((e) => [e[0] - a, e[1] - b]), layer, col, { n: N, shade }); } }
/** Rectangular block with a flat roof. a-b = front (outside on the right), depth back. muur/dak = [layer, colour]; gat[side](W, z) => openings, doe[side](pl, z) = extra; rand = { h, d, col } edge of the roof; z = ground (default the lowest), h above it. Returns the four planes. */
export function blok(M, api, a, b, depth, h, { muur, dak = [L.FLATROOF, [120, 118, 114]], z, voet = .5, gat = {}, doe = {}, rand, per = {}, top = true, sla = [] } = {}) {
  const p = plane(a, b), c = [b[0] - p.n[0] * depth, b[1] - p.n[1] * depth], d = [a[0] - p.n[0] * depth, a[1] - p.n[1] * depth], R = [a, b, c, d], Z = z ?? min(...R.map((q) => api.H(...q))), N = ['voor', 'rechts', 'achter', 'links'], uit = { z: Z, top: Z + h, ring: R };
  N.forEach((n, i) => { const e = R[(i + 1) % 4], m = per[n] ?? muur; uit[n] = plane(R[i], e); if (sla.includes(n)) return; wall(M, R[i], e, Z - voet, Z + h, { layer: m[0], col: m[1], g: voet ? Z : undefined, far: api.far, holes: gat[n]?.(uit[n].W, Z) ?? [] }); if (rand) slab(M, uit[n], -(rand.d ?? .06), uit[n].W + (rand.d ?? .06), Z + h - (rand.h ?? .3), Z + h + .1, rand.d ?? .06, rand.col, L.PLAIN, { nobot: api.far }); if (!api.far) doe[n]?.(uit[n], Z); });
  if (top) { const s = uvOf(dak[0]); vlak(M, [R], Z + h + .02, dak[0], dak[1], { uv: (q) => [(q[0] - a[0]) / s[0], (q[1] - a[1]) / s[1]] }); } return uit;
}
/** Band of windows from u0 to u1: a dark strip with posts every p metres. */
export function strook(M, pl, u0, u1, z0, z1, { p = 1.8, d = .03, glas: G = [150, 160, 170], post = [70, 74, 78], w = .07, layer = L.WIN_ONE } = {}) { los(M, [pl.P(u0, z0, d), pl.P(u1, z0, d), pl.P(u1, z1, d), pl.P(u0, z1, d)], [[.3, .3], [.7, .3], [.7, .7], [.3, .7]], layer, G); const n = max(1, round((u1 - u0) / p)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; los(M, [pl.P(u - w / 2, z0, d + .03), pl.P(u + w / 2, z0, d + .03), pl.P(u + w / 2, z1, d + .03), pl.P(u - w / 2, z1, d + .03)], [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, post); } for (const z of [z0, z1]) los(M, [pl.P(u0, z - w / 2, d + .03), pl.P(u1, z - w / 2, d + .03), pl.P(u1, z + w / 2, d + .03), pl.P(u0, z + w / 2, d + .03)], [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, post); }
/** Curtain wall: glass with uprights every p metres and rails at the heights zs. */
export function glaswand(M, pl, u0, u1, zs, { p = 1.8, d = .05, col = [58, 62, 66], w = .08, glas: G = [120, 136, 146] } = {}) { const z0 = zs[0], z1 = zs.at(-1), q = (a, b, c, e, dd, l, k, uv) => los(M, [pl.P(a, c, dd), pl.P(b, c, dd), pl.P(b, e, dd), pl.P(a, e, dd)], uv ?? [[0, 0], [0, 0], [0, 0], [0, 0]], l, k); q(u0, u1, z0, z1, d, L.WIN_ONE, G, [[.3, .3], [.7, .3], [.7, .7], [.3, .7]]); const n = max(1, round((u1 - u0) / p)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; q(u - w / 2, u + w / 2, z0, z1, d + .05, L.PLAIN, col); } for (const z of zs) q(u0, u1, z - w / 2, z + w / 2, d + .05, L.PLAIN, col); }
/** Post, round (sides) or square, from the ground up. */
export const paal = (M, api, x, y, r, top, col, sides = 5) => M.frustum(x, y, api.H(x, y) - .1, r, top, r, sides, L.PLAIN, col, {});
/** Flat horizontal slab over a polygon (counter-clockwise): canopy, deck, step. */
export function plaat(M, r, z0, z1, col, layer = L.PLAIN, { onder = .7, bov = col } = {}) { const N = [[0, 0], [0, 0], [0, 0], [0, 0]]; r.forEach((a, i) => { const pl = plane(a, r[(i + 1) % r.length]); los(M, [pl.P(0, z0), pl.P(pl.W, z0), pl.P(pl.W, z1), pl.P(0, z1)], N, L.PLAIN, col); }); vlak(M, [r], z1, layer, bov); vlak(M, [r], z0, L.PLAIN, col, { down: true, shade: onder }); }
/** Flag on a pole. */
export function vlag(M, api, x, y, h, col, rot = 0) { const z = api.H(x, y); M.frustum(x, y, z - .1, .05, z + h, .035, 5, L.PLAIN, [214, 216, 218], {}); const c = [cos(rot), sin(rot)], P = (u, v, k = 0) => [x + c[0] * u - c[1] * k, y + c[1] * u + c[0] * k, z + v]; for (const [a, b, k0, k1] of [[.05, .5, 0, .12], [.5, .95, .12, -.02]]) { const q = [P(a, h - 3.1, k0), P(b, h - 3.1, k1), P(b, h - .1, k1), P(a, h - .1, k0)]; los(M, q, [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, col); los(M, [...q].reverse(), [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, col); } }
/** Straight beam between two points in space, w wide and h high, four faces. */
export function balk(M, p, q, w, h, col, { layer = L.PLAIN, ends = false, shade = 1 } = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d) || 1, D = d.map((v) => v / l), k = hypot(D[0], D[1]), s = k > .03 ? [D[1] / k, -D[0] / k, 0] : [1, 0, 0], u = [s[1] * D[2] - s[2] * D[1], s[2] * D[0] - s[0] * D[2], s[0] * D[1] - s[1] * D[0]], c = (e, a, b) => e.map((v, i) => v + s[i] * a * w / 2 + u[i] * b * h / 2), t = uvOf(layer);
  for (const [a, b, e, f, n, g] of [[-1, -1, 1, -1, u.map((v) => -v), .7], [1, -1, 1, 1, s, .94], [1, 1, -1, 1, u, 1], [-1, 1, -1, -1, s.map((v) => -v), .94]]) { const m = n === s || g === .94 ? h : w; los(M, [c(p, a, b), c(q, a, b), c(q, e, f), c(p, e, f)], [[0, 0], [l / t[0], 0], [l / t[0], m / t[1]], [0, m / t[1]]], layer, col, { n: [...n, 1], shade: shade * g }); }
  if (ends) for (const [e, z] of [[p, -1], [q, 1]]) { const r = [c(e, -1, -1), c(e, 1, -1), c(e, 1, 1), c(e, -1, 1)]; los(M, z > 0 ? r.reverse() : r, [[0, 0], [0, 0], [0, 0], [0, 0]], layer, col, { n: [...D.map((v) => v * z), 1] }); }
}
