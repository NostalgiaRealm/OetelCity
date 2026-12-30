// Tools for the landmarks of district D4 (Zuid, Pettelaarpark, Gestelse Buurt, Bazeldonk, Meerendonk, Grevelingen, Bossche Broek). No landmarks in this file.
// The first part is the toolkit of tools/lib/landmarks-stad.mjs (not exported there), made to work in every tile; the second part is for buildings of 1950 and later:
// storeys and bays, window strips, balconies, galleries, railings, curved fronts, canopies.
// All coordinates are WORLD metres: x east, y NORTH of the Markt, z height NAP. Walls run from a to b with the outside on the right, so a counter-clockwise outline faces outwards.
import earcut, { flatten } from 'earcut';
import { L } from '../../src/world/format.js';
import { normal } from '../lib/mesh.mjs';
import { voet as onderkant } from '../lib/gevel/voet.mjs';
import { at } from '../lib/ground.mjs';
import { OFF } from '../config.mjs';
export { L, normal, OFF };

const { PI, sin, cos, hypot, min, max, abs, round, ceil, floor, atan2, sqrt } = Math;

// ---- base toolkit. u = metres along the wall, z = height, d = metres in front of it.
export const UV = { [L.GOLF]: [1.42, 1.42], [L.PANEEL]: [1.2, 1.2], [L.BRICK]: [3, 2.6], [L.STRIPES]: [3, 2.6], [L.STONE]: [3.2, 3.2], [L.PLASTER]: [3, 3], [L.LEAD]: [2.4, 2.4], [L.SLATE]: [2, 2], [L.TILES]: [1.9, 1.9], [L.RELIEF]: [1.6, 1.6], [L.BOARDS]: [1.6, 2], [L.QUAY]: [3, 2.6], [L.SHUTTER]: [2, 1.6], [L.CONCRETE]: [3.6, 3.6], [L.FLATROOF]: [4, 4], [L.D4_SPIJL]: [1, 1], [L.GRASS]: [5, 5] }, uvOf = (l) => UV[l] ?? [2, 2];
export const lit = (z, g) => g === undefined ? 1 : min(1, .8 + max(0, z - g) * .07);
/** Coordinates on the wall a-b: P(u, z, d). */
export function plane(a, b) { const W = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / W, (b[1] - a[1]) / W], n = [t[1], -t[0]], P = (u, z, d = 0) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d, z]; return { W, t, n, P, a, b, rot: atan2(t[1], t[0]) }; }
/** Outline of an opening, centre u, sill z, counter-clockwise: rect, round, seg (rise r), point, circle (w = diameter). */
export function ring({ u, z, w, h, k = 'rect', r }, q = 1) {
  const p = [[-w / 2, 0], [w / 2, 0]], arc = (cx, cy, R, a, b, n) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; p.push([cx + R * cos(t), cy + R * sin(t)]); } };
  if (k === 'rect') p.push([w / 2, h], [-w / 2, h]);
  else if (k === 'round') arc(0, h - w / 2, w / 2, 0, PI, max(3, round((w < 1.2 ? 5 : w < 2.6 ? 7 : 10) * q)));
  else if (k === 'seg') { const s = r ?? w * .16, R = (w * w / 4 + s * s) / (2 * s), a = Math.asin(w / 2 / R); arc(0, h - R, R, PI / 2 - a, PI / 2 + a, max(2, round(5 * q))); }
  else if (k === 'point') { const R = w * (r ?? 1), rise = sqrt(R * R - (R - w / 2) ** 2), a = Math.asin(rise / R), n = max(1, round(4 * q)); arc(w / 2 - R, h - rise, R, 0, a, n); p.pop(); arc(R - w / 2, h - rise, R, PI - a, PI, n); }
  else { p.length = 0; const n = max(6, round(12 * q)); for (let i = 0; i < n; i++) p.push([w / 2 * cos((i + .5) * 2 * PI / n), w / 2 + w / 2 * sin((i + .5) * 2 * PI / n)]); }
  return p.map(([x, y]) => [u + x, z + y]);
}
/** Outline moved outwards by t (inwards when negative); counter-clockwise. */
export const grow = (r, t) => r.map((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], l = hypot(p[0] - a[0], p[1] - a[1]) || 1, m = hypot(b[0] - p[0], b[1] - p[1]) || 1, n = [(p[1] - a[1]) / l, (a[0] - p[0]) / l], q = [(b[1] - p[1]) / m, (p[0] - b[0]) / m], s = 1 + n[0] * q[0] + n[1] * q[1]; return [p[0] + (n[0] + q[0]) * t / max(s, .4), p[1] + (n[1] + q[1]) * t / max(s, .4)]; });
/** Flat polygon on a wall plane. uv: 'one' = the whole layer over its bounding box, [n, m] = the layer n times beside and m times above each other. */
export function flat(M, pl, r, d, layer, col, o = {}) {
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (const p of r) { a = min(a, p[0]); c = max(c, p[0]); b = min(b, p[1]); e = max(e, p[1]); }
  const s = uvOf(layer), k = o.uv === 'one' ? [1, 1] : Array.isArray(o.uv) ? o.uv : null, uv = k ? (p) => [(p[0] - a) / (c - a) * k[0], (p[1] - b) / (e - b) * k[1]] : (p) => [p[0] / s[0], p[1] / s[1]];
  M.poly(r.map((p) => pl.P(p[0], p[1], d)), r.map(uv), layer, col, { n: [pl.n[0], pl.n[1], 0, 1], shade: o.shade ?? r.map((p) => lit(p[1], o.g)) });
}
/** Sides of an outline between depths d0 (front) and d1: inside = faces into the opening. */
export function sides(M, pl, r, d0, d1, layer, col, { inside = true, shade = .82, skip, floor: fl = true } = {}) { const s = uvOf(layer); r.forEach((p, i) => { const q = r[(i + 1) % r.length], w = hypot(q[0] - p[0], q[1] - p[1]); if (w < .02 || skip?.(p, q) || (!fl && !i)) return; const f = [pl.P(p[0], p[1], d0), pl.P(q[0], q[1], d0), pl.P(q[0], q[1], d1), pl.P(p[0], p[1], d1)], v = [[0, 0], [w / s[0], 0], [w / s[0], .1], [0, .1]]; M.poly(inside ? f : f.reverse(), v, layer, col, { shade }); }); }
/** Wall with real openings. top: height, or [[u, z], ...] from left to right; o.poly: complete outline instead. Openings: see ring(), plus d depth, p pane layer, pc pane colour, uv, rc reveal colour,
 *  sill (colour), vlak: true = only a pane on the wall (2 triangles, for upper storeys). */
export function wall(M, a, b, z0, top, { layer = L.BRICK, col, g, holes = [], far = false, poly, d = 0, rc, uv0 = 0, shade } = {}) {
  const pl = plane(a, b); if (!(pl.W > .02)) return pl; const { W, n } = pl, s = uvOf(layer), T = Array.isArray(top) ? top : [[0, top], [W, top]], out = poly ?? [[0, z0], [W, z0], ...[...T].reverse()], N = [n[0], n[1], 0, 1];
  const deep = far ? [] : holes.filter((h) => !h.vlak), hs = deep.map((h) => ring(h, h.q)), f = flatten([out, ...hs]), v = [out, ...hs].flat(), t = earcut(f.vertices, f.holes, 2);
  for (let i = 0; i < t.length; i += 3) { let [A, B, C] = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; const k = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (abs(k) < 1e-6) continue; if (k < 0) [B, C] = [C, B]; const q = [A, B, C]; M.poly(q.map((p) => pl.P(p[0], p[1], d)), q.map((p) => [uv0 + p[0] / s[0], p[1] / s[1]]), layer, col, { n: N, shade: shade ?? q.map((p) => lit(p[1], g)) }); }
  if (far) { for (const h of holes) if (h.w * h.h > 6) flat(M, pl, ring(h, .3), d + .14, h.p ?? L.WIN_ONE, h.pc ?? [226, 226, 222], { uv: h.uv ?? 'one', shade: .95 }); return pl; }
  for (const h of holes) if (h.vlak) flat(M, pl, ring(h, h.q), d + .02, h.p ?? L.WIN_ONE, h.pc ?? [226, 226, 222], { uv: h.uv ?? 'one', shade: h.shade ?? .97 });
  deep.forEach((h, i) => {
    const pc = h.pc ?? [226, 226, 222], p = h.p ?? L.WIN_ONE, r = hs[i], dep = h.d ?? .14; sides(M, pl, r, d, d - dep, h.rl ?? L.PLAIN, h.rc ?? rc ?? col, { floor: h.z < 40, shade: h.rs ?? .8 }); flat(M, pl, r, d - dep, p, pc, { uv: h.uv ?? 'one', shade: h.shade ?? .97 });
    if (h.sill) slab(M, pl, h.u - h.w / 2 - .05, h.u + h.w / 2 + .05, h.z - .1, h.z, .07 + d, h.sill, L.PLAIN, { nobot: true });
  });
  return pl;
}
/** Box on a wall: u0..u1, z0..z1, sticking out d (o.back: depth where it starts). */
export function slab(M, pl, u0, u1, z0, z1, d, col, layer = L.PLAIN, o = {}) { const s = uvOf(layer), F = (q, w, h, sh, n) => M.poly(q, [[0, 0], [w / s[0], 0], [w / s[0], h / s[1]], [0, h / s[1]]], layer, col, { shade: sh, n }), P = pl.P, b = o.back ?? 0, h = z1 - z0, w = u1 - u0; if (!o.nofront) F([P(u0, z0, d), P(u1, z0, d), P(u1, z1, d), P(u0, z1, d)], w, h, o.shade ?? (o.g === undefined ? 1 : [lit(z0, o.g), lit(z0, o.g), lit(z1, o.g), lit(z1, o.g)])); if (o.ends !== false) { F([P(u1, z0, d), P(u1, z0, b), P(u1, z1, b), P(u1, z1, d)], d - b, h, .92); F([P(u0, z0, b), P(u0, z0, d), P(u0, z1, d), P(u0, z1, b)], d - b, h, .92); } if (!o.notop) F([P(u0, z1, d), P(u1, z1, d), P(u1, z1, b), P(u0, z1, b)], w, d - b, 1); if (!o.nobot) F([P(u0, z0, b), P(u1, z0, b), P(u1, z0, d), P(u0, z0, d)], w, d - b, .6); if (o.rug) F([P(u1, z0, b), P(u0, z0, b), P(u0, z1, b), P(u1, z1, b)], w, h, .9); }
/** Moulding along points (outside on the right). prof: [[out, z], ...] from bottom to top. */
export function run(M, pts, prof, layer, col, { closed = false, shade = 1, under = .62, caps = true } = {}) {
  const N = pts.length, off = pts.map((p, i) => { const a = i || closed ? pts[(i + N - 1) % N] : null, b = i < N - 1 || closed ? pts[(i + 1) % N] : null, nn = (q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[1] - q[1]) / l, (q[0] - r[0]) / l]; }, n = a ? nn(a, p) : nn(p, b), m = b ? nn(p, b) : n, s = max(.3, 1 + n[0] * m[0] + n[1] * m[1]); return [(n[0] + m[0]) / s, (n[1] + m[1]) / s]; }), s = uvOf(layer), Q = (i, [o, z]) => [pts[i][0] + off[i][0] * o, pts[i][1] + off[i][1] * o, z];
  for (let i = 0; i < (closed ? N : N - 1); i++) { const j = (i + 1) % N, w = hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) / s[0]; for (let k = 0; k + 1 < prof.length; k++) { const p = prof[k], q = prof[k + 1], h = hypot(q[0] - p[0], q[1] - p[1]) / s[1]; M.poly([Q(i, p), Q(j, p), Q(j, q), Q(i, q)], [[0, 0], [w, 0], [w, h], [0, h]], layer, col, { shade: q[0] > p[0] + .01 && q[1] - p[1] < (q[0] - p[0]) ? under : shade }); } }
  if (!closed && caps) { const c = prof.map(() => [0, 0]); M.poly(prof.map((p) => Q(0, p)), c, layer, col, { shade: .9 }); M.poly([...prof].reverse().map((p) => Q(N - 1, p)), c, layer, col, { shade: .9 }); }
}
/** Sloping or flat roof polygon; texture runs along the eaves. */
export function roof(M, pts, layer, col, shade = 1) { const n = normal(pts), l = hypot(n[0], n[1]), e = l < .05 ? [1, 0] : [-n[1] / l, n[0] / l], s = uvOf(layer), c = max(.15, abs(n[2])); M.poly(pts, pts.map((p) => { const x = p[0] - pts[0][0], y = p[1] - pts[0][1]; return [(x * e[0] + y * e[1]) / s[0], l < .05 ? y / s[1] : -(x * n[0] + y * n[1]) / l / c / s[1]]; }), layer, col, { n, shade }); }
export const ngon = (x, y, r, n, rot = 0) => Array.from({ length: n }, (_, k) => [x + r * cos(rot + k * 2 * PI / n), y + r * sin(rot + k * 2 * PI / n)]);
/** Points on an arc from angle a0 to a1 (radians, counter-clockwise when a1 > a0). */
export const boog = (x, y, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + (a1 - a0) * k / n; return [x + r * cos(a), y + r * sin(a)]; });
/** Upright walls on a counter-clockwise outline, cap = layer of a flat top. */
export function prism(M, r, z0, z1, layer, col, { g, cap, cc = col, open = false, shade } = {}) { for (let i = 0; i < r.length - (open ? 1 : 0); i++) wall(M, r[i], r[(i + 1) % r.length], z0, z1, { layer, col, g, shade }); if (cap !== undefined) M.poly(r.map((p) => [...p, z1]), r.map((p) => [(p[0] - r[0][0]) / 4, (p[1] - r[0][1]) / 4]), cap, cc, {}); }
export const cone = (M, r, z, top, layer, col) => r.forEach((p, i) => roof(M, [[...p, z], [...r[(i + 1) % r.length], z], top], layer, col));
/** Standing figure of height h looking along rot. */
export function statue(M, x, y, z, h, rot, col) { const f = [cos(rot), sin(rot)], F = (o, z0, r0, z1, r1, n = 7) => M.frustum(x + f[0] * o, y + f[1] * o, z + z0 * h, r0 * h, z + z1 * h, r1 * h, n, L.RELIEF, col, { rot, s: .3 }); F(0, 0, .15, .5, .115); F(0, .5, .115, .76, .14); F(0, .76, .14, .84, .05); F(.012 * h, .83, .05, .9, .075, 6); F(.012 * h, .9, .075, 1, .03, 6); for (const s of [1, -1]) M.box(x + f[0] * .1 * h - f[1] * s * .1 * h, y + f[1] * .1 * h + f[0] * s * .1 * h, z + .56 * h, .1 * h, .035 * h, .07 * h, L.PLAIN, col, { rot: rot - s * .5, shade: .92 }); }

const PLAFOND = [L.CONCRETE, [176, 174, 168]]; // the underside of an overhang: never bricks
/** The 3DBAG model in our own materials. walls/roofs(n, face, top, low) => [layer, colour, openings also above another roof, after(pl, info)] or null to leave the face out; holes(info) => openings. */
export function shell(M, api, { walls, roofs, holes, far = api.far, hide = true, b = api.b }) {
  const k = api.bs.findIndex((q) => q.id === b.id), hid = (x, y) => { const o = at(x - OFF.x, y - OFF.y); return o < 0 || api.roof.id[o] < 0 || api.roof.id[o] === k ? -1e3 : api.roof.h[o]; };
  for (const f of far ? b.f12 : b.f22) {
    const R = f.rings[0], n = normal(R); if (n[3] < (far ? 2 : .05)) continue; const top = max(...R.map((p) => p[2])), low = min(...R.map((p) => p[2]));
    if (f.roof) { if (R.every((p) => p[2] < api.H(p[0], p[1]) + 1.1)) continue; const s = roofs?.(n, f, top, low); if (!s) continue; const [layer, col] = s; if (f.rings.length === 1) roof(M, R, layer, col); else { const v = f.rings.flat(), g = flatten(f.rings), t = earcut(g.vertices, g.holes, 3); for (let i = 0; i < t.length; i += 3) { const q = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; if (normal(q)[3] > .001) roof(M, normal(q)[2] < 0 ? q.reverse() : q, layer, col); } } continue; }
    if (abs(n[2]) > .3) { const s = walls(n, f, top, low); if (s) roof(M, R, ...(f.onder && n[2] < -.6 ? PLAFOND : [s[0], s[1]])); continue; }
    const s = walls(n, f, top, low); if (!s) continue; const l = hypot(n[0], n[1]), t = [-n[1] / l, n[0] / l], us = R.map((p) => p[0] * t[0] + p[1] * t[1]), u0 = min(...us), W = max(...us) - u0; if (W < .04) continue; const c = R[0][0] * n[0] / l + R[0][1] * n[1] / l, A = [u0 * t[0] + c * n[0] / l, u0 * t[1] + c * n[1] / l], B = [A[0] + t[0] * W, A[1] + t[1] * W], Q = (u) => [A[0] + t[0] * u + n[0] / l * .7, A[1] + t[1] * u + n[1] / l * .7];
    let cut = low; if (f.edge && hide) { let lo = 1e9; const m = max(2, min(8, ceil(W / 1.5))); for (let i = 0; i < m; i++) lo = min(lo, hid(...Q(W * (i + .5) / m))); if (lo >= top - .35) continue; if (lo > low + .8) cut = lo; }
    const g = min(api.H(...A), api.H(...B)), ground = f.edge && low < b.ground + .3, zak = ground ? min(g, low) - .5 : cut > low ? null : onderkant(b, f, n, api.H, (u, d = 0) => [A[0] + t[0] * u + n[0] / l * d, A[1] + t[1] * u + n[1] / l * d], W, low), poly = R.map((p, i) => [us[i] - u0, zak !== null && p[2] < low + .06 ? zak : p[2]]);
    const info = { W, low, top, g, cut, edge: f.edge, ground, n, f, A, B, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2 }, hs = !holes || cut > low + .1 && !s[2] ? [] : holes(info) ?? [];
    const pl = wall(M, A, B, 0, 0, { poly, layer: s[0], col: s[1], g: ground ? g : undefined, holes: hs, far, uv0: u0 / 3 % 1 }); info.pl = pl; s[3]?.(pl, info);
  }
}

// ---- modern buildings
/** Local frame at x, y turned by deg degrees (counter-clockwise): T(u, v) = world point; R(u0, v0, u1, v1) = counter-clockwise rectangle. */
export function kader(x, y, deg) { const c = cos(deg * PI / 180), s = sin(deg * PI / 180), T = (u, v) => [x + u * c - v * s, y + u * s + v * c]; T.rot = deg * PI / 180; T.R = (u0, v0, u1, v1) => [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]; T.pts = (l) => l.map(([u, v]) => T(u, v)); T.inv = ([X, Y]) => [(X - x) * c + (Y - y) * s, -(X - x) * s + (Y - y) * c]; return T; }
/** Outline of the register building, counter-clockwise, without the closing point and without points on a straight line. */
export function voet(b, tol = .12) { let r = b.foot[0][0].map((p) => [p[0], p[1]]); if (hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < .01) r = r.slice(0, -1); let A = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) r.reverse(); for (let k = 0; k < r.length && r.length > 3;) { const a = r[(k + r.length - 1) % r.length], p = r[k], c = r[(k + 1) % r.length], l = hypot(c[0] - a[0], c[1] - a[1]) || 1; if (abs((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / l < tol) r.splice(k, 1); else k++; } return r; }
/** Openings of a front in storeys and bays. v: storey height (or list), p: height of the first floor above z0, m: number of storeys, n or t: number or width of the bays, rand: metres left free at both ends.
 *  cel(k, i, n): openings of one cell [u from the middle of the bay, sill above the floor, width, height, {p, pc, d, uv, vlak}]; strook(k): openings over the full width [sill, height, {rand, uv, ...}]. */
export function vakken(W, z0, { v = 2.8, p = 0, m = 1, n, t = 3.6, rand = 0, cel, strook }) {
  const N = n ?? max(1, round((W - 2 * rand) / t)), q = (W - 2 * rand) / N, o = []; let z = z0 + p;
  for (let k = 0; k < m; k++) { const h = Array.isArray(v) ? v[k] : v; for (const [s, hh, x = {}] of strook?.(k, W) ?? []) { const e = x.rand ?? rand; o.push({ u: W / 2 + (x.du ?? 0), z: z + s, w: W - 2 * e, h: hh, ...x }); } if (cel) for (let i = 0; i < N; i++) for (const [u, s, w, hh, x = {}] of cel(k, i, N, q) ?? []) o.push({ u: rand + (i + .5) * q + u, z: z + s, w, h: hh, ...x }); z += h; }
  return o;
}
/** A front with storeys and bays on the wall a-b. s: vakken() fields plus muur [layer, colour], ver [layer, colour] for the distance, extra holes. Returns the plane. */
export function gevel(M, api, a, b, z0, z1, s = {}) {
  const [layer, col] = s.muur ?? [L.BRICK, [140, 100, 82]], W = hypot(b[0] - a[0], b[1] - a[1]), g = s.g ?? (z0 < api.H(...a) + 1 ? api.H(...a) : undefined);
  if (api.far) { const [vl, vc] = s.ver ?? [L.OFFICE, col], n = max(1, s.n ?? round(W / (s.t ?? 3.6))), m = max(1, s.m ?? 1), pl = plane(a, b); if (!s.cel && !s.strook) return wall(M, a, b, z0, z1, { layer, col }); flat(M, pl, [[0, z0], [W, z0], [W, z1], [0, z1]], 0, vl, vc, { uv: [n, m], shade: .95 }); return pl; }
  const onder = z0 < api.H(...a) + 1 ? min(z0, api.H(...a), api.H(...b)) - .5 : z0; // walls on the ground go a little below it
  return wall(M, a, b, onder, z1, { layer, col, g, rc: s.rc, holes: [...(s.m || s.cel || s.strook ? vakken(W, z0, s) : []), ...(typeof s.holes === 'function' ? s.holes(W) : s.holes ?? [])] });
}
/** All fronts of an outline; s(i, a, b, W) gives the description per side (or one description for all). */
export function blok(M, api, r, z0, z1, s, { dak = [L.FLATROOF, [118, 116, 112]], rand = .25, randCol = [206, 204, 198], over = .05 } = {}) {
  const P = r.map((a, i) => { const b = r[(i + 1) % r.length], q = typeof s === 'function' ? s(i, a, b, hypot(b[0] - a[0], b[1] - a[1])) : s; return q ? gevel(M, api, a, b, z0, z1, q) : null; });
  if (dak) platdak(M, api, r, z1, { dak, rand, col: randCol, over }); return P;
}
/** Flat roof with a raised edge: rand = height of the edge above the roofing (0: none), over = how far the edge sticks out. */
export function platdak(M, api, r, z, { dak = [L.FLATROOF, [118, 116, 112]], rand = .25, col = [206, 204, 198], over = .05, dik = .28 } = {}) {
  const f = (q, zz) => { const u = q.map((p) => [(p[0] - q[0][0]) / 4, (p[1] - q[0][1]) / 4]); M.poly(q.map((p) => [...p, zz]), u, dak[0], dak[1], {}); };
  if (api.far || !rand) { f(r, z); return; } const i = grow(r, -dik); f(i, z - rand); run(M, r, [[0, z - .22], [over, z - .22], [over, z + .06], [-dik, z + .06], [-dik, z - rand]], L.PLAIN, col, { closed: true });
}
/** Slab with a free form: top, sides and underside. */
export function plaat(M, r, z0, z1, layer, col, { boven = [layer, col], onder = col, os = .62, holes } = {}) { const n = r.length; for (let i = 0; i < n; i++) wall(M, r[i], r[(i + 1) % n], z0, z1, { layer, col }); const u = r.map((p) => [(p[0] - r[0][0]) / 4, (p[1] - r[0][1]) / 4]); if (boven) M.poly(r.map((p) => [...p, z1]), u, boven[0], boven[1], {}); if (onder) M.poly([...r].reverse().map((p) => [...p, z0]), [...u].reverse(), L.PLAIN, onder, { shade: os }); }
/** Box on the roof (lift, installations). */
export const opbouw = (M, r, z0, z1, layer, col, cap = [104, 102, 100]) => prism(M, r, z0, z1, layer, col, { cap: L.FLATROOF, cc: cap });
export const kolom = (M, x, y, z0, z1, r, col, { n = 8, layer = L.PLAIN, rot = 0 } = {}) => n === 4 ? M.box(x, y, z0, r, r, z1 - z0, layer, col, { rot, top: false, s: .4 }) : M.frustum(x, y, z0, r, z1, r, n, layer, col, { rot });
/** Railing along points (outside on the right) standing on height z (number or per point): 'spijl' bars, 'dicht' closed panel, 'glas' glass, 'buis' three rails and posts. */
export function hek(M, pts, z, h, soort = 'spijl', col = [120, 124, 126], { layer = L.PLAIN, dik = .05, palen = 1.8, rail = col } = {}) {
  const Z = (i) => Array.isArray(z) ? z[i] : z;
  for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], W = hypot(b[0] - a[0], b[1] - a[1]); if (W < .05) continue; const q = (z0, z1) => [[...a, Z(i) + z0], [...b, Z(i + 1) + z0], [...b, Z(i + 1) + z1], [...a, Z(i) + z1]];
    if (soort === 'dicht') { const pl = plane(a, b); if (Z(i) === Z(i + 1)) slab(M, pl, 0, W, Z(i), Z(i) + h, 0, col, layer, { back: -dik, ends: false, nobot: true, rug: true }); else M.poly(q(0, h), [[0, 0], [W / 2, 0], [W / 2, h / 2], [0, h / 2]], layer, col, { two: true }); continue; }
    if (soort === 'spijl') M.poly(q(.05, h - .04), [[0, 0], [round(W) || 1, 0], [round(W) || 1, 1], [0, 1]], L.D4_SPIJL, col, { two: true });
    if (soort === 'glas') M.poly(q(.08, h - .06), [[0, 0], [max(1, round(W / 1.5)), 0], [max(1, round(W / 1.5)), 1], [0, 1]], L.D4_HEKGLAS, rail, { two: true });
    if (soort === 'buis') { for (const e of [.42, .72]) M.poly(q(h * e, h * e + .04), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, rail, { two: true }); const n = max(1, round(W / palen)); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; M.box(x, y, Z(i) + (Z(i + 1) - Z(i)) * t, .025, .025, h, L.PLAIN, rail, { rot: atan2(b[1] - a[1], b[0] - a[0]), top: false }); } }
    { const pl = plane(a, b), e = .035; M.poly([pl.P(0, 0, e), pl.P(W, 0, e), pl.P(W, 0, -e), pl.P(0, 0, -e)].map((p, k) => [p[0], p[1], Z(k === 1 || k === 2 ? i + 1 : i) + h]), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, rail, {}); M.poly(q(h - .05, h), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, rail, { two: true }); } }
}
/** Balcony or gallery on a wall plane, floor at height z, d deep: slab and railing; schot: places (u) of dividing screens. */
export function balkon(M, pl, u0, u1, z, d, { soort = 'spijl', h = 1, col = [120, 124, 126], rail = col, layer = L.PLAIN, plaat: pc = [186, 184, 178], dik = .18, schot = [], schotCol = [200, 200, 196], zij = [1, 1], in: di = 0 } = {}) {
  slab(M, pl, u0, u1, z - dik, z, d, pc, L.PLAIN, { back: di }); const P = (u, dd) => pl.P(u, 0, dd).slice(0, 2), e = d - .05; hek(M, [...(zij[0] ? [P(u0 + .03, di)] : []), P(u0 + .03, e), P(u1 - .03, e), ...(zij[1] ? [P(u1 - .03, di)] : [])], z, h, soort, col, { layer, rail });
  for (const u of schot) M.poly([pl.P(u, z, d - .1), pl.P(u, z, di), pl.P(u, z + 2, di), pl.P(u, z + 2, d - .1)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, schotCol, { two: true, shade: .9 });
}
/** Stairs going up from line a-b (width) over a distance run towards height z1; n steps, closed sides. */
export function trap(M, a, b, len, z0, z1, n, col, layer = L.CONCRETE) { const pl = plane(a, b), h = (z1 - z0) / n, q = len / n; for (let k = 0; k < n; k++) slab(M, pl, 0, pl.W, z0 - .3, z0 + h * (k + 1), -q * k, col, layer, { back: -q * (k + 1), nobot: true, shade: .94 }); }
/** Lamp post with a white globe, as on the terrace of the Provinciehuis. */
export function bollamp(M, x, y, z, h = 3.4) { M.box(x, y, z, .04, .04, h, L.PLAIN, [150, 152, 152], { top: false }); M.frustum(x, y, z + h, .1, z + h + .2, .24, 6, L.PLAIN, [246, 244, 236]); M.frustum(x, y, z + h + .2, .24, z + h + .42, .08, 6, L.PLAIN, [250, 248, 240]); }
/** Flag pole; vlag: list of [colour, ...] rows, null = bare pole. */
export function vlaggenmast(M, x, y, z, h, vlag, dir = .5) { M.frustum(x, y, z, .07, z + h, .035, 5, L.PLAIN, [232, 232, 230]); if (!vlag) return; const n = vlag.length, W = h * .24, Hh = h * .16, c = cos(dir), s = sin(dir); vlag.forEach((row, j) => row.forEach((col, i) => { const w = W / row.length, z1 = z + h - .15 - Hh * j / n, z0 = z1 - Hh / n, p = (k) => { const u = .06 + w * k, dd = sin(u * 2.4) * .12 * u; return [x + c * u - s * dd, y + s * u + c * dd]; }; M.poly([[...p(i), z0], [...p(i + 1), z0 - .05], [...p(i + 1), z1 - .05], [...p(i), z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { two: true }); })); }
/** Red and white chequered flag of Noord-Brabant. */
export const BRABANT = Array.from({ length: 4 }, (_, j) => Array.from({ length: 6 }, (_, i) => (i + j) & 1 ? [236, 234, 228] : [196, 34, 40]));
export const middel = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0] / r.length; y += p[1] / r.length; } return [x, y]; };
/** Is the point x, y inside the outline? */
export const binnen = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

// ---- flats and offices of equal storeys
/** Front a-b from z0 to z1 with equal storeys. Floors lie at f0 + k * v (absolute heights), as many as fit. s:
 *  muur [layer, colour], lijn: colour of a joint line on every floor,
 *  ramen: [[u0, u1, sill, height, { p: layer, pc: frame colour, n: repeats, rij: [number, width], d: depth, k: [first, last] }], ...],
 *  balkons: [[u0, u1, depth, { k, bol: how far the front bulges, ...options of balkon() }], ...], holes: extra openings (list or function of the width), na(pl, W): anything else.
 *  u in metres from a; negative = from the end; null = the end. */
export function stapel(M, api, a, b, z0, z1, s = {}) {
  const far = api.far, W = hypot(b[0] - a[0], b[1] - a[1]); if (W < .05 || z1 - z0 < .05) return null; const [layer, col] = s.muur ?? [L.BRICK, [160, 130, 104]], v = s.v ?? 2.85, U = (u) => u === null ? W : u < 0 ? W + u : u, gr = z0 < api.H(...a) + 1, g = gr ? api.H(...a) : undefined, onder = gr ? min(z0, g, api.H(...b)) - .5 : z0, F = [];
  for (let k = 0; k < 60; k++) { const z = (s.f0 ?? z0) + k * v; if (z + 2 > z1) break; if (z >= z0 - .3) F.push([k, z]); }
  const items = []; for (const [p, q, sill, h, x = {}] of s.ramen ?? []) { const A = U(p), B = U(q); if (B - A < .2) continue; for (const [k, z] of F) { if (x.k && (k < x.k[0] || k > x.k[1])) continue; if (z + sill + h > z1 + .05) continue; if (x.rij) { const [n, w] = x.rij; for (let i = 0; i < n; i++) items.push({ u: A + (i + .5) * (B - A) / n, z: z + sill, w, h, p: x.p ?? L.WIN_ONE, pc: x.pc, uv: 'one', d: x.d, sill: x.sill }); } else items.push({ u: (A + B) / 2, z: z + sill, w: B - A, h, p: x.p ?? L.D4_BAND, pc: x.pc, uv: [x.n ?? max(1, round((B - A) / 3.6)), 1], d: x.d, rc: x.rc, shade: x.shade }); } }
  const diep = far ? [] : items.filter((i) => i.d), extra = far ? [] : typeof s.holes === 'function' ? s.holes(W) : s.holes ?? [], pl = wall(M, a, b, onder, z1, { layer, col, g, holes: [...diep, ...extra], rc: s.rc, d: 0 });
  for (const i of items) if ((far && i.w * i.h > 3.5) || (!far && !i.d)) flat(M, pl, [[i.u - i.w / 2, i.z], [i.u + i.w / 2, i.z], [i.u + i.w / 2, i.z + i.h], [i.u - i.w / 2, i.z + i.h]], far ? .14 : .02, i.p, i.pc ?? [226, 226, 222], { uv: i.uv, shade: i.shade ?? .96 });
  for (const [p, q, d, x = {}] of s.balkons ?? []) { const A = U(p), B = U(q); for (const [k, z] of F) { if (x.k && (k < x.k[0] || k > x.k[1])) continue; if (far) { if (x.soort === 'dicht') flat(M, pl, [[A, z - .1], [B, z - .1], [B, z + (x.h ?? 1)], [A, z + (x.h ?? 1)]], max(.2, d), L.PLAIN, x.col ?? [200, 196, 186], {}); else flat(M, pl, [[A, z - .25], [B, z - .25], [B, z], [A, z]], max(.2, d), L.PLAIN, x.plaat ?? [186, 184, 178], {}); continue; } x.bol ? bolbalkon(M, pl, A, B, z, d, x.bol, x) : balkon(M, pl, A, B, z, d, x); } }
  if (s.lijn && !far) for (const [, z] of F) flat(M, pl, [[0, z - .05], [W, z - .05], [W, z + .02], [0, z + .02]], .012, L.PLAIN, s.lijn, { shade: .9 });
  s.na?.(pl, W, F); return pl;
}
/** Balcony with a curved front (d at the ends, d + bol in the middle). */
export function bolbalkon(M, pl, u0, u1, z, d, bol, { soort = 'spijl', h = 1, col = [120, 124, 126], rail = col, plaat: pc = [186, 184, 178], dik = .2, n = 6, in: di = 0 } = {}) {
  const c = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [u0 + (u1 - u0) * t, d + bol * 4 * t * (1 - t)]; }), P = ([u, dd], zz) => pl.P(u, zz, dd), top = [[u1, di], [u0, di], ...c], uv = top.map((p) => [p[0] / 3, p[1] / 3]); M.poly(top.map((p) => P(p, z)).reverse().reverse(), uv, L.PLAIN, pc, { n: [0, 0, 1, 1] }); M.poly([...top].reverse().map((p) => P(p, z - dik)), [...uv].reverse(), L.PLAIN, pc, { shade: .6 });
  for (let i = 0; i < n; i++) M.poly([P(c[i], z - dik), P(c[i + 1], z - dik), P(c[i + 1], z), P(c[i], z)], [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, pc, {}); hek(M, c.map(([u, dd]) => pl.P(u, 0, dd - .05).slice(0, 2)), z, h, soort, col, { rail });
}
/** Building of boxes in the frame T (see kader). l: [{ r: [u0, v0, u1, v1], z: [z0, z1], noord, oost, zuid, west: fields of stapel() plus van (height where the wall starts); null = no wall, dak: options of platdak or null }]; basis: fields for all fronts. */
export function dozen(M, api, T, l, basis = {}) { for (const q of l) { const [u0, v0, u1, v1] = q.r, c = [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)], [z0, z1] = q.z; ['zuid', 'oost', 'noord', 'west'].forEach((k, i) => { const s = q[k]; if (s !== null) stapel(M, api, c[i], c[(i + 1) % 4], s?.van ?? z0, z1, { ...basis, ...q.alg, ...s }); }); if (q.dak !== null) platdak(M, api, c, z1, q.dak ?? {}); } }
/** Fronts of equal storeys along a counter-clockwise outline; s = description for stapel() or (i, a, b, W) => description or null. */
export function rondom(M, api, r, z0, z1, s, { dak = {} } = {}) { r.forEach((a, i) => { const b = r[(i + 1) % r.length], q = typeof s === 'function' ? s(i, a, b, hypot(b[0] - a[0], b[1] - a[1])) : s; if (q) stapel(M, api, a, b, q.van ?? z0, q.tot ?? z1, q); }); if (dak) platdak(M, api, r, z1, dak); }
/** Outline put in counter-clockwise order. */
export const ccw = (r) => { let A = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; }); return A < 0 ? [...r].reverse() : r; };

// ---- free shapes for sculptures and boats
/** Ellipsoid round P with the half axes A, B, C (3D vectors, right-handed); z0: cut off below this height. */
export function bol(M, P, A, B, C, col, { n = 8, m = 5, layer = L.PLAIN, z0 } = {}) {
  const q = (i, j) => { const f = -PI / 2 + PI * j / m, t = 2 * PI * i / n, a = cos(f) * cos(t), b = cos(f) * sin(t), c = sin(f), p = [0, 1, 2].map((k) => P[k] + A[k] * a + B[k] * b + C[k] * c); if (z0 !== undefined && p[2] < z0) p[2] = z0; return p; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const f = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], g = j === 0 ? [f[0], f[2], f[3]] : j === m - 1 ? [f[0], f[1], f[2]] : f; M.poly(g, [[0, 0], [.4, 0], [.4, .4], [0, .4]].slice(0, g.length), layer, col, { shade: .74 + .26 * (j + .5) / m }); }
}
/** Round bar from p to q (3D points), thickness r0 -> r1. */
export function staaf(M, p, q, r0, col, { r1 = r0, n = 6, layer = L.PLAIN, cap = false } = {}) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d) || 1, w = d.map((v) => v / l), u0 = abs(w[2]) > .9 ? [1, 0, 0] : [0, 0, 1], X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], a = X(u0, w), la = hypot(...a), A = a.map((v) => v / la), B = X(w, A);
  const P = (o, r, k) => [0, 1, 2].map((i) => o[i] + r * (cos(2 * PI * k / n) * A[i] + sin(2 * PI * k / n) * B[i]));
  for (let k = 0; k < n; k++) M.poly([P(p, r0, k), P(p, r0, k + 1), P(q, r1, k + 1), P(q, r1, k)], [[0, 0], [.2, 0], [.2, l * .5], [0, l * .5]], layer, col);
  if (cap) { M.poly(Array.from({ length: n }, (_, k) => P(q, r1, k)), Array.from({ length: n }, () => [0, 0]), layer, col); M.poly(Array.from({ length: n }, (_, k) => P(p, r0, n - 1 - k)), Array.from({ length: n }, () => [0, 0]), layer, col, { shade: .7 }); }
}
/** Three axes for bol(): length a along the direction rot (tilted up by hel), width b, height c. */
export const assen = (rot, a, b, c, hel = 0) => { const f = [cos(rot) * cos(hel), sin(rot) * cos(hel), sin(hel)], s = [-sin(rot), cos(rot), 0], u = [-cos(rot) * sin(hel), -sin(rot) * sin(hel), cos(hel)]; return [f.map((v) => v * a), s.map((v) => v * b), u.map((v) => v * c)]; };
