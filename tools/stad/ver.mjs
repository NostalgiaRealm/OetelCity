// ver.ocb: the very simple version of a tile for the horizon (0.9 to 2.5 km), at most about 5,000 triangles in one mesh:
//   ground  a mesh that is fine where the colours or heights change (water, roads, fields) and coarse elsewhere, with a skirt
//   blocks  buildings merged into blocks of about the same height, with their own roof and wall colours; terraces get a ridge, towers a point
//   trees   clumps of trees
// Same vertex format as far.ocb, but the origin is the middle of the tile and one unit is 1/32 m (see docs/city.md).
import { Mesh } from '../lib/mesh.mjs';
import { bbox, ringArea, segDist } from '../lib/geo.mjs';
import { L } from '../../src/world/format.js';

const HALF = 512, K = 8; // Mesh writes 1/256 m; dividing by 8 gives 1/32 m
const put = (M, pts, layer, col, o = {}) => M.poly(pts.map((p) => [p[0] / K, p[1] / K, p[2] / K]), o.uv ?? pts.map(() => [0, 0]), layer, col, { shade: o.shade ?? 1, ...(o.n && { n: o.n }) });
const lerp = (a, b, t) => a + (b - a) * t;

class Heap { // smallest first
  constructor() { this.a = []; } get size() { return this.a.length; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, t = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return t; }
}

/** Ground: splits squares where one colour and one slope do not describe them. colour(x, y) => [r, g, b] or null, H(x, y) => height. */
function ground(M, colour, H, budget) {
  const S = 8, n = 2 * HALF / S, C = new Float32Array(n * n * 3), Z = new Float32Array((n + 1) * (n + 1)), dflt = [128, 122, 114];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let c = 0, s = [0, 0, 0]; for (let b = 1; b < S; b += 2) for (let a = 1; a < S; a += 2) { const v = colour(-HALF + i * S + a, -HALF + j * S + b); if (v) { c++; s[0] += v[0]; s[1] += v[1]; s[2] += v[2]; } } for (let k = 0; k < 3; k++) C[(j * n + i) * 3 + k] = c ? s[k] / c : dflt[k]; }
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) Z[j * (n + 1) + i] = H(-HALF + i * S, -HALF + j * S);
  const node = (i, j) => { const s = [0, 0, 0]; let c = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= n || y >= n) continue; c++; for (let k = 0; k < 3; k++) s[k] += C[(y * n + x) * 3 + k]; } return s.map((v) => v / c); };
  const err = (i, j, s) => { const m = [0, 0, 0], q = s * s; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) for (let k = 0; k < 3; k++) m[k] += C[((j + b) * n + i + a) * 3 + k] / q; let e = 0; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const o = ((j + b) * n + i + a) * 3; e += Math.abs(C[o] - m[0]) + Math.abs(C[o + 1] - m[1]) + Math.abs(C[o + 2] - m[2]); }
    const z = (a, b) => Z[(j + b) * (n + 1) + i + a], z00 = z(0, 0), z10 = z(s, 0), z01 = z(0, s), z11 = z(s, s); let h = 0; for (let b = 0; b <= s; b++) for (let a = 0; a <= s; a++) h += Math.abs(z(a, b) - lerp(lerp(z00, z10, a / s), lerp(z01, z11, a / s), b / s)); return e + h * 40; };
  const Q = new Heap(); let leaves = 0; const add = (i, j, s) => { leaves++; Q.push(s > 2 ? -err(i, j, s) : 0, [i, j, s]); };
  for (let j = 0; j < n; j += 16) for (let i = 0; i < n; i += 16) add(i, j, 16);
  const max = Math.floor((budget - 160) / 5.3); // a square costs four triangles and one more per finer neighbour
  while (leaves < max && -Q.a[0][0] > 500) { const [, [i, j, s]] = Q.pop(); leaves--; const h = s / 2; add(i, j, h); add(i + h, j, h); add(i, j + h, h); add(i + h, j + h, h); }
  const V = new Set(); for (const [, [i, j, s]] of Q.a) for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s]]) V.add((j + b) * 256 + i + a);
  const P = (i, j, d = .6) => [-HALF + i * S, -HALF + j * S, Z[j * (n + 1) + i] - d], up = [0, 0, 1, 1];
  const vert = (p, c) => M.vert([p[0] / K, p[1] / K, p[2] / K], [0, 0], L.PLAIN, up, c, 1, 0);
  for (const [, [i, j, s]] of Q.a) {
    const ring = []; const side = (a, b, da, db) => { for (let k = 0; k < s; k++) if (!k || V.has((b + db * k) * 256 + a + da * k)) ring.push([a + da * k, b + db * k]); };
    side(i, j, 1, 0); side(i + s, j, 0, 1); side(i + s, j + s, -1, 0); side(i, j + s, 0, -1);
    const h = s / 2, m = [0, 0, 0]; let c = 0; for (let b = Math.floor(h / 2); b < Math.ceil(s - h / 2); b++) for (let a = Math.floor(h / 2); a < Math.ceil(s - h / 2); a++) { c++; for (let k = 0; k < 3; k++) m[k] += C[((j + b) * n + i + a) * 3 + k]; }
    const mid = vert(P(i + h, j + h), m.map((v) => v / c)), id = ring.map(([a, b]) => vert(P(a, b), node(a, b)));
    for (let k = 0; k < id.length; k++) M.idx.push(mid, id[k], id[(k + 1) % id.length]);
    for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; if ((a[0] === b[0] && (a[0] === 0 || a[0] === n)) || (a[1] === b[1] && (a[1] === 0 || a[1] === n))) put(M, [P(...b), P(...a), P(...a, 5), P(...b, 5)].reverse(), L.PLAIN, node(...a).map((v) => v * .8), { n: up }); }
  }
}

/** Smallest rectangle around points, by the directions of the hull edges: {c, u, v, a, b} = middle, unit axis of the long side, half lengths. */
function rectangle(pts) {
  const s = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const h = [...half(s), ...half(s.reverse())]; let best = null; if (h.length < 3) return null;
  for (let i = 0; i < h.length; i++) { const p = h[i], q = h[(i + 1) % h.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) continue; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const r of h) { const a = r[0] * u[0] + r[1] * u[1], b = -r[0] * u[1] + r[1] * u[0]; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) { const m = (a0 + a1) / 2, k = (b0 + b1) / 2; best = { A, c: [m * u[0] - k * u[1], m * u[1] + k * u[0]], u, a: (a1 - a0) / 2, b: (b1 - b0) / 2 }; } }
  if (best.b > best.a) { best.u = [-best.u[1], best.u[0]]; [best.a, best.b] = [best.b, best.a]; } return best;
}

function blocks(M, bs, own, budget) {
  const S = 2, n = 576, MIN = -576, id = new Int32Array(n * n).fill(-1), parts = [], at = (x, y) => { const i = Math.floor((x - MIN) / S), j = Math.floor((y - MIN) / S); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; };
  const fill = (rings, cb) => { const [, y0, , y1] = bbox(rings[0]); for (let j = Math.max(0, Math.ceil((y0 - MIN) / S - .5)); j <= Math.min(n - 1, Math.floor((y1 - MIN) / S - .5)); j++) { const y = MIN + (j + .5) * S, xs = []; for (const r of rings) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const a = r[k], b = r[i]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } xs.sort((p, q) => p - q); for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil((xs[k] - MIN) / S - .5)); i <= Math.min(n - 1, Math.floor((xs[k + 1] - MIN) / S - .5)); i++) cb(j * n + i); } };
  for (const b of bs) {
    if (b.outside || own.has(b)) continue; const all = !b.deel; const a = b.at ?? {}, pitched = /slanted/.test(a.b3_dak_type ?? '') && b.area < 1500 && (a.b3_opp_dak_schuin ?? 0) > (a.b3_opp_dak_plat ?? 0) * 1.2; let top = -1e9; for (const f of b.f22) if (f.roof) for (const p of f.rings[0]) top = Math.max(top, p[2]);
    for (const f of b.f12) { if (!f.roof) continue; const z = f.rings[0][0][2], h = z - b.ground; if (h < 2) continue; const k = parts.length; let c = 0; fill(f.rings, (o) => { if (!all && (o % n < 32 || o % n >= n - 32 || o < 32 * n || o >= (n - 32) * n)) return; id[o] = k; c++; }); if (!c) continue;
      parts.push({ up: k, A: c * S * S, z, g: b.ground, roof: b.roofCol ?? [120, 100, 90], wall: b.st?.wall ?? [130, 100, 84], win: b.st?.win, ridge: pitched ? 1 : 0, zr: pitched ? Math.max(z, Math.min(a.b3_h_nok ?? top, top)) : z, ze: pitched ? Math.min(z, a.b3_h_dak_min ?? z) : z, top, year: b.year }); }
  }
  // close gaps of one cell between buildings (fences, paths): they cost triangles and nobody sees them
  { const t = id.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const o = j * n + i; if (t[o] >= 0) continue; if (t[o - 1] >= 0 && t[o + 1] >= 0) id[o] = t[o - 1]; else if (t[o - n] >= 0 && t[o + n] >= 0) id[o] = t[o - n]; } }
  if (!parts.length) return;
  // merge neighbours, cheapest difference in height first, until about as many blocks are left as the budget allows
  const find = (k) => { while (parts[k].up !== k) { parts[k].up = parts[parts[k].up].up; k = parts[k].up; } return k; }, edges = parts.map(() => new Set()), Q = new Heap(), seen = new Set();
  const cost = (a, b) => { const p = parts[a], q = parts[b], d = p.z - q.z, e = p.zr - q.zr; return p.A * q.A / (p.A + q.A) * (d * d + e * e * .3 + (p.ridge > .5 !== q.ridge > .5 ? 4 : .2)); };
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = id[j * n + i]; if (a < 0) continue; for (const o of [j * n + i + 1, (j + 1) * n + i]) { const b = id[o]; if (b < 0 || a === b) continue; const k = a < b ? a * 65536 + b : b * 65536 + a; if (seen.has(k)) continue; seen.add(k); edges[a].add(b); edges[b].add(a); Q.push(cost(a, b), [a, b, parts[a].A, parts[b].A]); } }
  let alive = parts.length, goal = Math.floor(budget / 12), tol = 2.4; const merge = () => { while (Q.size && alive > goal) { const [c, [a0, b0, A, B]] = Q.pop(), a = find(a0), b = find(b0); if (a === b) continue; if (parts[a].A !== A || parts[b].A !== B || a !== a0 || b !== b0) { if (a0 === a && b0 === b) Q.push(cost(a, b), [a, b, parts[a].A, parts[b].A]); continue; }
    if (c > 60 && Math.abs(parts[a].z - parts[b].z) > 7) continue; /* something tall stays on its own */ const p = parts[a], q = parts[b], T = p.A + q.A, w = q.A / T; for (const k of ['z', 'zr', 'ze', 'g', 'ridge', 'year']) p[k] = lerp(p[k], q[k], w); for (const k of ['roof', 'wall']) p[k] = p[k].map((v, i) => lerp(v, q[k][i], w)); if (q.A > p.A) p.win = q.win; p.top = Math.max(p.top, q.top); p.A = T; q.up = a; alive--;
    for (const e of edges[b]) { const f = find(e); if (f !== a) { edges[a].add(f); edges[f].add(a); Q.push(cost(a, f), [a, f, parts[a].A, parts[f].A]); } } } };
  // cells and outline per block
  const X = (i) => MIN + i * S, outlines = () => { const list = [], cells = new Map(); for (let o = 0; o < n * n; o++) if (id[o] >= 0) { const k = find(id[o]); id[o] = k; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
  for (const [k, C] of cells) {
    const p = parts[k], next = new Map(), W = n + 1, inB = (o) => id[o] === k, A = C.length * S * S; if (A < 24) continue;
    for (const o of C) { const i = o % n, j = (o / n) | 0, q = j * W + i; if (!inB(o - n)) next.set(q * 4, [q + 1, 0]); if (!inB(o + 1)) next.set((q + 1) * 4 + 1, [q + 1 + W, 1]); if (!inB(o + n)) next.set((q + W + 1) * 4 + 2, [q + W, 2]); if (!inB(o - 1)) next.set((q + W) * 4 + 3, [q, 3]); }
    let ring = []; while (next.size) { let c = next.keys().next().value; const l = []; while (next.has(c)) { const [e, d] = next.get(c); next.delete(c); l.push([X((c >> 2) % W), X(((c >> 2) / W) | 0)]); c = [d + 3, d, d + 1].map((t) => e * 4 + t % 4).find((t) => next.has(t)) ?? -1; } if (l.length > ring.length) ring = l; }
    const h = p.z - p.g; list.push({ p, ring, A, k, worth: Math.sqrt(A) * h * (h > 14 ? 3 : 1) });
  } return list; };
  const thin = (l, e) => { let a = 0, b = 0, d = -1; for (let i = 0; i < l.length; i++) { const q = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (q > d) { d = q; b = i; } } const rdp = (s) => { if (s.length < 3) return s; let m = 0, k = 0; for (let i = 1; i < s.length - 1; i++) { const q = segDist(s[i][0], s[i][1], s[0], s[s.length - 1]); if (q > m) { m = q; k = i; } } return m > e ? [...rdp(s.slice(0, k + 1)).slice(0, -1), ...rdp(s.slice(k))] : [s[0], s[s.length - 1]]; }; return [...rdp(l.slice(a, b + 1)).slice(0, -1), ...rdp([...l.slice(b), l[0]]).slice(0, -1)]; };
  // the shape of a block: a rectangle when it nearly is one, otherwise its simplified outline
  const shape = ({ p, ring, A }) => { const R = rectangle(ring), tall = p.z - p.g > 14, corner = (sa, sb) => [R.c[0] + R.u[0] * R.a * sa - R.u[1] * R.b * sb, R.c[1] + R.u[1] * R.a * sa + R.u[0] * R.b * sb], full = R && A / (4 * R.a * R.b) > (R.b < 9 ? .66 : .76) - (tol - 2.4) * .03;
    if (full) return { R, full, poly: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] }; const poly = thin(ring, tall ? Math.min(3, tol) : tol); return poly.length < 3 ? null : { R, poly: ringArea(poly) < 0 ? poly.reverse() : poly }; };
  // fewer blocks and simpler outlines until all of them fit
  let list; for (let round = 0; ; round++) { merge(); list = outlines(); let n = 0; for (const e of list) { e.s = shape(e); if (e.s) n += e.s.poly.length * 2.6; } if (n < budget || round > 9) break; goal = Math.floor(Math.min(goal, alive) * .8); tol = Math.min(7, tol * 1.16); }
  list.sort((a, b) => b.worth - a.worth); let used = 0; const t0 = M.tris;
  for (const { p, A, k, s } of list) {
    if (used > budget * 1.05) break; if (!s) continue; const { R, full, poly } = s, g = p.g - 1, tall = p.z - p.g > 14, wall = p.wall.map((v) => v * .92), roof = p.roof;
    const face = (a, b, za, zb) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nb = tall && p.win !== undefined ? Math.max(1, Math.round(l / 2.4)) : 0, nh = Math.round((za - p.g) / 3.1); put(M, [[...a, g], [...b, g], [...b, zb], [...a, za]], nb ? p.win : L.PLAIN, wall, { shade: .92, uv: nb ? [[0, 0], [nb, 0], [nb, nh], [0, nh]] : undefined }); };
    // a wall against a block that is just as high is not visible
    const hidden = (a, b, z) => { let c = 0; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * 3, ny = -(b[0] - a[0]) / l * 3; for (const t of [.2, .5, .8]) { const o = at(a[0] + (b[0] - a[0]) * t + nx, a[1] + (b[1] - a[1]) * t + ny); if (o >= 0 && id[o] >= 0 && id[o] !== k && parts[id[o]].z > z - 1) c++; } return c > 1; };
    if (full && p.ridge > .5 && R.b < 9 && p.zr - p.ze > 1.5) { // terrace: two slopes and two gables
      const [a, b, c, d] = poly, e = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], f = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], z = Math.max(p.ze, p.zr - R.b * 1.1);
      face(a, b, z, z); face(c, d, z, z); put(M, [[...b, g], [...c, g], [...c, z], [...f, p.zr], [...b, z]], L.PLAIN, wall, { shade: .92 }); put(M, [[...d, g], [...a, g], [...a, z], [...e, p.zr], [...d, z]], L.PLAIN, wall, { shade: .92 });
      put(M, [[...a, z], [...b, z], [...f, p.zr], [...e, p.zr]], L.PLAIN, roof); put(M, [[...c, z], [...d, z], [...e, p.zr], [...f, p.zr]], L.PLAIN, roof);
    } else {
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (!hidden(a, b, p.z)) face(a, b, p.z, p.z); });
      if (A < 420 && p.top > p.z + 4 && p.z - p.g > 9) { const m = poly.reduce((s, q) => [s[0] + q[0] / poly.length, s[1] + q[1] / poly.length], [0, 0]); poly.forEach((a, i) => put(M, [[...a, p.z], [...poly[(i + 1) % poly.length], p.z], [...m, p.top]], L.PLAIN, roof.map((v) => v * .8))); }
      else put(M, poly.map((q) => [...q, p.z]), L.PLAIN, roof);
    }
    used = M.tris - t0;
  }
}

/** Clumps: cells of 32 m, joined to larger ones where the wood goes on, until they fit the budget. trees: [{x, y, size}] */
function trees(M, list, H, budget) {
  let G = new Map(); for (const t of list) { const s = 32, k = `${Math.floor(t.x / s)},${Math.floor(t.y / s)}`; if (!G.has(k)) G.set(k, { s, l: [] }); G.get(k).l.push(t); }
  let C = [...G].map(([k, e]) => ({ k: k.split(',').map(Number), ...e })); const cost = (c) => c.s > 32 ? 18 : 10, total = () => C.reduce((a, c) => a + cost(c), 0);
  for (const s of [64, 128]) { if (total() <= budget) break; const P = new Map(), rest = []; for (const c of C) { if (c.s !== s / 2) { rest.push(c); continue; } const k = c.k.map((v) => v >> 1).join(); if (!P.has(k)) P.set(k, []); P.get(k).push(c); } C = rest; for (const [k, l] of P) if (l.length >= 3 && l.reduce((a, c) => a + c.l.length, 0) > s * s / 180) C.push({ k: k.split(',').map(Number), s, l: l.flatMap((c) => c.l) }); else C.push(...l); }
  for (const c of C) { const hs = c.l.map((t) => t.size).sort((a, b) => a - b); c.h = hs[Math.floor(hs.length * .75)]; c.worth = c.h * Math.sqrt(c.l.reduce((a, t) => a + t.size * t.size * .12, 0)); } C.sort((a, b) => b.worth - a.worth); let used = 0;
  for (const c of C) {
    if (c.h < 4) continue; used += cost(c); if (used > budget) break; const n = c.l.length, x = c.l.reduce((a, t) => a + t.x, 0) / n, y = c.l.reduce((a, t) => a + t.y, 0) / n, g = H(x, y), h = c.h, big = c.s > 32;
    const area = c.l.reduce((a, t) => a + Math.PI * Math.min(5.5, 1.2 + t.size * .22) ** 2, 0), r = Math.min(c.s * (big ? .62 : .5), Math.max(3, Math.sqrt(area / Math.PI) * 1.15)), N = big ? 6 : 5, q = (x * 12.9898 + y * 78.233) % 1, ph = q * 6.28, col = [84 + q * 12, 108 + q * 14, 56 + q * 6];
    const P = (k, d, z) => [x + Math.cos(ph + k * 2 * Math.PI / N) * d, y + Math.sin(ph + k * 2 * Math.PI / N) * d, z], nrm = (k, up) => { const a = ph + (k + .5) * 2 * Math.PI / N, l = Math.hypot(1, up); return [Math.cos(a) / l, Math.sin(a) / l, up / l, 1]; };
    for (let k = 0; k < N; k++) { put(M, [P(k, r, g + h * .62), P(k + 1, r, g + h * .62), [x, y, g + h * (big ? 1.02 : 1)]], L.PLAIN, col, { n: nrm(k, 1.3), shade: 1 }); if (big) put(M, [P(k, r, g - .5), P(k + 1, r, g - .5), P(k + 1, r, g + h * .62), P(k, r, g + h * .62)], L.PLAIN, col, { n: nrm(k, .2), shade: .75 }); else put(M, [[x, y, g + h * .06], P(k + 1, r, g + h * .62), P(k, r, g + h * .62)], L.PLAIN, col, { n: nrm(k, -.1), shade: .7 }); }
  }
}

/** Coarse version of a mesh: corners within a cell of `c` metres become one (the highest of them, so that spires stay), until at most `max` triangles are left. */
function grof(m, max) {
  const P = (i) => [m.pos[i * 4] / 256 + m.cx, m.cy - m.pos[i * 4 + 2] / 256, m.pos[i * 4 + 1] / 256], n = m.map.size, all = Array.from({ length: n }, (_, i) => P(i)); let best = null;
  for (const c of [2, 2.7, 3.5, 4.5, 6, 8, 11, 15]) {
    const G = new Map(), id = new Int32Array(n); all.forEach((p, i) => { const k = p.map((v) => Math.floor(v / c)).join(); let g = G.get(k); if (!g) G.set(k, g = { k: G.size, n: 0, x: 0, y: 0, z: -1e9, c: [0, 0, 0] }); const sh = m.nrm[i * 4 + 3] / 127; g.n++; g.x += p[0]; g.y += p[1]; g.z = Math.max(g.z, p[2]); for (let q = 0; q < 3; q++) g.c[q] += m.col[i * 4 + q] * sh; id[i] = g.k; });
    const V = [...G.values()].map((g) => ({ p: [g.x / g.n, g.y / g.n, g.z], c: g.c.map((v) => v / g.n) })), seen = new Set(), T = []; for (let k = 0; k < m.idx.length; k += 3) { const t = [id[m.idx[k]], id[m.idx[k + 1]], id[m.idx[k + 2]]]; if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const a = Math.min(...t), q = t.indexOf(a), key = `${a},${t[(q + 1) % 3]},${t[(q + 2) % 3]}`; if (seen.has(key)) continue; seen.add(key); T.push(t.map((i) => V[i])); }
    best = T; if (T.length <= max) break; }
  return best.length <= max ? best : null;
}

/** landmarks: [{m: Mesh of the distant version, l: the landmark}]. Returns {meta, streams, tris}. */
export function maakVer({ colour, H, bs, landmarks = [], props, budget = 5000 }) {
  const M = new Mesh(0, 0), P = {}, part = (k, f) => { const i = M.idx.length; f(); P[k] = [i, M.idx.length - i]; };
  // landmarks with a shape of their own: the tallest ones, the others are ordinary blocks (or too small to see)
  const tall = ({ m }) => { let a = 1e9, b = -1e9; for (let i = 1; i < m.pos.length; i += 4) { a = Math.min(a, m.pos[i]); b = Math.max(b, m.pos[i]); } return (b - a) / 256; }, nice = new Set(); let lt = 0;
  for (const e of landmarks.map((e) => ({ ...e, h: tall(e) })).sort((p, q) => q.h - p.h)) { if (e.h < 14 || !e.m.tris) continue; e.t = grof(e.m, e.h > 60 ? 480 : e.h > 30 ? 220 : 120); if (e.t && lt + e.t.length <= 1300) { nice.add(e); lt += e.t.length; } }
  const own = new Set(bs.filter((b) => b.own && b.own.far !== 'both' && [...nice].some((e) => e.l === b.own)));
  part('blocks', () => {
    for (const { t } of nice) for (const f of t) put(M, f.map((v) => v.p), L.PLAIN, [0, 1, 2].map((q) => (f[0].c[q] + f[1].c[q] + f[2].c[q]) / 3));
    blocks(M, bs, own, Math.max(1800, budget - 1300 - lt));
  });
  part('trees', () => trees(M, props, H, Math.max(300, Math.min(1500, budget - 900 - M.tris))));
  part('ground', () => ground(M, colour, H, Math.max(800, Math.min(2200, budget - M.tris))));
  if (M.map.size > 65535) throw new Error('ver.ocb: too many vertices');
  return { meta: { v: 1, parts: P }, streams: { fP: { t: 'i16', c: 4, d: M.pos }, fN: { t: 'i8', c: 4, d: M.nrm }, fU: { t: 'i16', c: 2, d: M.uv }, fC: { t: 'u8', c: 4, d: M.col }, fI: { t: 'u16', d: M.idx } }, tris: M.tris };
}
