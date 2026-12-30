// Collects vertices per chunk. Input points are [x, y, h] in local metres (y = north); output axes are x, h, -y.
import earcut from 'earcut';
import { CHUNK, HALF } from '../config.mjs';
import { L } from '../../src/world/format.js';
export const cc = (k) => -HALF + (k + .5) * CHUNK; // chunk centre
export const chunkOf = (x, y) => [Math.min(7, Math.max(0, Math.floor((x + HALF) / CHUNK))), Math.min(7, Math.max(0, Math.floor((y + HALF) / CHUNK)))];
// Positions are whole 1/256 m and may lie anywhere while drawing. The files can only hold +-127 m from the chunk centre: spreid() sees to that at the end.
const q = (v) => Math.round(v * 256), quv = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 256)));

export function normal(p) { let x = 0, y = 0, z = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l, l / 2]; }

const GEEN = [0, 0]; // PLAIN is one even colour: its texture coordinates do nothing and only make the files bigger
export class Mesh {
  constructor(cx, cy) { this.cx = cx; this.cy = cy; this.map = new Map(); this.pos = []; this.nrm = []; this.uv = []; this.col = []; this.idx = []; }
  vert(p, uv, layer, n, col, shade, seed) {
    if (layer === L.PLAIN) uv = GEEN;
    const a = [q(p[0] - this.cx), q(p[2]), q(-(p[1] - this.cy)), layer, Math.round(n[0] * 127), Math.round(n[2] * 127), Math.round(-n[1] * 127), Math.round(shade * 127), quv(uv[0]), quv(uv[1]), Math.round(col[0]), Math.round(col[1]), Math.round(col[2]), seed];
    const k = a.join(); let i = this.map.get(k);
    if (i === undefined) { i = this.map.size; this.map.set(k, i); this.pos.push(a[0], a[1], a[2], a[3]); this.nrm.push(a[4], a[5], a[6], a[7]); this.uv.push(a[8], a[9]); this.col.push(a[10], a[11], a[12], a[13]); }
    return i;
  }
  /** Planar polygon (may be concave), counter-clockwise seen from the front. uv: per point. shade: number or per point. */
  poly(pts, uv, layer, col, { shade = 1, seed = 0, n, two = false } = {}) {
    if (pts.length < 3) return; n ??= normal(pts); if (n[3] === 0) return;
    const sh = (i) => Array.isArray(shade) ? shade[i] : shade;
    const id = pts.map((p, i) => this.vert(p, uv[i], layer, n, col, sh(i), seed));
    let t;
    if (pts.length === 3) t = [0, 1, 2]; else if (pts.length === 4 && convex(pts, n)) t = [0, 1, 2, 0, 2, 3];
    else {
      const ax = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
      const [a, b] = ax === 0 ? [1, 2] : ax === 1 ? [2, 0] : [0, 1], f = [];
      for (const p of pts) f.push(p[a], p[b]);
      t = earcut(f);
      const pos = n[ax] > 0;
      for (let k = 0; k < t.length; k += 3) { const A = pts[t[k]], B = pts[t[k + 1]], C = pts[t[k + 2]]; const s = (B[a] - A[a]) * (C[b] - A[b]) - (C[a] - A[a]) * (B[b] - A[b]); if ((s > 0) !== pos) { const w = t[k + 1]; t[k + 1] = t[k + 2]; t[k + 2] = w; } }
    }
    for (let k = 0; k < t.length; k += 3) if (id[t[k]] !== id[t[k + 1]] && id[t[k + 1]] !== id[t[k + 2]] && id[t[k]] !== id[t[k + 2]]) this.idx.push(id[t[k]], id[t[k + 1]], id[t[k + 2]]);
    if (two) this.poly([...pts].reverse(), [...uv].reverse(), layer, col, { shade: Array.isArray(shade) ? [...shade].reverse() : shade, seed });
  }
  /** Box given by a base centre, half sizes, height and rotation (radians, counter-clockwise). */
  box(x, y, h0, hx, hy, h, layer, col, { rot = 0, shade = 1, top = true, tl = layer, tc = col, s = 1 } = {}) {
    const c = Math.cos(rot), sn = Math.sin(rot), P = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([a, b]) => [x + a * c - b * sn, y + a * sn + b * c]);
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], w = Math.hypot(b[0] - a[0], b[1] - a[1]); this.poly([[...a, h0], [...b, h0], [...b, h0 + h], [...a, h0 + h]], [[0, 0], [w * s, 0], [w * s, h * s], [0, h * s]], layer, col, { shade }); }
    if (top) this.poly(P.map((p) => [...p, h0 + h]), [[0, 0], [1, 0], [1, 1], [0, 1]], tl, tc, { shade });
  }
  /** Regular n-gon frustum; r1 = 0 gives a spire. */
  frustum(x, y, h0, r0, h1, r1, sides, layer, col, { rot = 0, shade = 1, s = .5, cap = false } = {}) {
    const P = (r, h, k) => [x + r * Math.cos(rot + k * 2 * Math.PI / sides), y + r * Math.sin(rot + k * 2 * Math.PI / sides), h];
    const w = 2 * r0 * Math.sin(Math.PI / sides) * s, H = (h1 - h0) * s;
    for (let k = 0; k < sides; k++) r1 > 0 ? this.poly([P(r0, h0, k), P(r0, h0, k + 1), P(r1, h1, k + 1), P(r1, h1, k)], [[0, 0], [w, 0], [w, H], [0, H]], layer, col, { shade }) : this.poly([P(r0, h0, k), P(r0, h0, k + 1), [x, y, h1]], [[0, 0], [w, 0], [w / 2, H]], layer, col, { shade });
    if (cap) this.poly(Array.from({ length: sides }, (_, k) => P(r1, h1, k)), Array(sides).fill([0, 0]), layer, col, { shade });
  }
  /** Appends another mesh with the same chunk centre. */
  add(m) { const o = this.map.size; for (let i = 0; i < m.map.size; i++) this.map.set(`+${o + i}`, o + i); for (const k of ['pos', 'nrm', 'uv', 'col']) for (const v of m[k]) this[k].push(v); for (const v of m.idx) this.idx.push(v + o); }
  get tris() { return this.idx.length / 3; }
}
function convex(p, n) { for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4]; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < -1e-6) return false; } return true; }
/** Just before writing: points that no triangle uses any more and triangles without a surface go out; nothing changes in the picture. grof: also coarser numbers, for the few chunks that would
 *  come out above the budget: places in steps of 8 mm, texture 1/128, normals in steps of 2, shade and colours in steps of 4 (of 127 and 255). A place is rounded the same way for every face that touches it. */
export function zuinig(m, grof = false) {
  const { pos, nrm, uv, col, idx } = m, st = (v, k, max = 32766) => Math.min(max, Math.round(v / k) * k), n = pos.length / 4, use = new Uint8Array(n), nr = new Int32Array(n), keep = [], seen = new Map(), P = [], N = [], U = [], C = [], I = [];
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 4, idx[t + 1] * 4, idx[t + 2] * 4], x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2]; if (y1 * z2 === z1 * y2 && z1 * x2 === x1 * z2 && x1 * y2 === y1 * x2) continue; keep.push(t); use[idx[t]] = use[idx[t + 1]] = use[idx[t + 2]] = 1; }
  for (let i = 0; i < n; i++) { if (!use[i]) continue; const a = i * 4, b = i * 2; nr[i] = P.length / 4; // in the order in which they were made: the outline of a face packs better than its triangles
    if (!grof) { P.push(pos[a], pos[a + 1], pos[a + 2], pos[a + 3]); if (nrm) N.push(nrm[a], nrm[a + 1], nrm[a + 2], nrm[a + 3]); if (uv) U.push(uv[b], uv[b + 1]); C.push(col[a], col[a + 1], col[a + 2], col[a + 3]); continue; }
    const p = [st(pos[a], 2), st(pos[a + 1], 2), st(pos[a + 2], 2), pos[a + 3]], q = nrm ? [st(nrm[a], 2, 126), st(nrm[a + 1], 2, 126), st(nrm[a + 2], 2, 126), st(nrm[a + 3], 4, 127)] : [], u = uv ? [st(uv[b], 2), st(uv[b + 1], 2)] : [], c = [st(col[a], 4, 255), st(col[a + 1], 4, 255), st(col[a + 2], 4, 255), col[a + 3]], k = `${p}|${q}|${u}|${c}`, old = seen.get(k);
    if (old !== undefined) { nr[i] = old; continue; } seen.set(k, nr[i]); P.push(...p); N.push(...q); U.push(...u); C.push(...c); }
  for (const t of keep) { const a = nr[idx[t]], b = nr[idx[t + 1]], c = nr[idx[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  m.pos = P; m.col = C; m.idx = I; if (nrm) m.nrm = N; if (uv) m.uv = U; return m;
}
export class GroundMesh {
  constructor(cx, cy) { this.cx = cx; this.cy = cy; this.map = new Map(); this.pos = []; this.col = []; this.idx = []; }
  poly(pts, layer, cols) {
    const id = pts.map((p, i) => { const c = typeof cols === 'function' ? cols(p) : cols, a = [q(p[0] - this.cx), q(p[2]), q(-(p[1] - this.cy)), layer, c[0] & 255, c[1] & 255, c[2] & 255], k = a.join(); let v = this.map.get(k); if (v === undefined) { v = this.map.size; this.map.set(k, v); this.pos.push(a[0], a[1], a[2], a[3]); this.col.push(a[4], a[5], a[6], 255); } return v; });
    for (let k = 1; k + 1 < id.length; k++) if (id[0] !== id[k] && id[k] !== id[k + 1] && id[0] !== id[k + 1]) this.idx.push(id[0], id[k], id[k + 1]);
  }
}

// ---- too large for one chunk, or across the border of the tile
/** A mesh as triangles of full vertices: arrays of numbers, position first (x, h, z in 1/256 m from the chunk centre). */
const isG = (m) => m instanceof GroundMesh, row = (m, i) => isG(m) ? [m.pos[i * 4], m.pos[i * 4 + 1], m.pos[i * 4 + 2], m.pos[i * 4 + 3], m.col[i * 4], m.col[i * 4 + 1], m.col[i * 4 + 2]] : [m.pos[i * 4], m.pos[i * 4 + 1], m.pos[i * 4 + 2], m.pos[i * 4 + 3], m.nrm[i * 4], m.nrm[i * 4 + 1], m.nrm[i * 4 + 2], m.nrm[i * 4 + 3], m.uv[i * 2], m.uv[i * 2 + 1], m.col[i * 4], m.col[i * 4 + 1], m.col[i * 4 + 2], m.col[i * 4 + 3]];
const put = (m, a) => { const k = a.join(); let i = m.map.get(k); if (i !== undefined) return i; i = m.map.size; m.map.set(k, i); m.pos.push(a[0], a[1], a[2], a[3]); if (isG(m)) m.col.push(a[4], a[5], a[6], 255); else { m.nrm.push(a[4], a[5], a[6], a[7]); m.uv.push(a[8], a[9]); m.col.push(a[10], a[11], a[12], a[13]); } return i; };
const mix = (a, b, t) => a.map((v, i) => i === 3 || i === 13 ? v : Math.round(v + (b[i] - v) * t)); // layer (3) and seed (13) stay as they are
/** Moves everything that reaches more than 127 m from the centre of its chunk to the chunk where it lies, in pieces if need be. rows: chunks[j][i], get: chunk => mesh. Returns [triangles moved, triangles that still do not fit, places of those]. */
export function spreid(rows, get, LIM = 32500) {
  let moved = 0, lost = 0; const where = new Set();
  for (const r of rows) for (const c of r) { const m = get(c); let far = false; for (let i = 0; i < m.pos.length && !far; i += 4) far = Math.abs(m.pos[i]) > LIM || Math.abs(m.pos[i + 2]) > LIM; if (!far) continue;
    const old = m.idx, big = (i) => Math.abs(m.pos[i * 4]) > LIM || Math.abs(m.pos[i * 4 + 2]) > LIM, out = []; m.idx = []; for (let k = 0; k < old.length; k += 3) if (big(old[k]) || big(old[k + 1]) || big(old[k + 2])) out.push([row(m, old[k]), row(m, old[k + 1]), row(m, old[k + 2])]); else m.idx.push(old[k], old[k + 1], old[k + 2]);
    while (out.length) { const t = out.pop(), x = (t[0][0] + t[1][0] + t[2][0]) / 768 + m.cx, y = m.cy - (t[0][2] + t[1][2] + t[2][2]) / 768, [i, j] = chunkOf(x, y), to = get(rows[j][i]), dx = Math.round((m.cx - to.cx) * 256), dz = Math.round((to.cy - m.cy) * 256), v = t.map((p) => { const e = [...p]; e[0] += dx; e[2] += dz; return e; });
      if (v.some((p) => Math.abs(p[0]) > LIM || Math.abs(p[2]) > LIM)) { const L = [0, 1, 2].map((k) => Math.hypot(t[k][0] - t[(k + 1) % 3][0], t[k][2] - t[(k + 1) % 3][2])), k = L.indexOf(Math.max(...L)); if (L[k] > 4096) { const a = t[k], b = t[(k + 1) % 3], d = t[(k + 2) % 3], h = mix(a, b, .5); out.push([a, h, d], [h, b, d]); continue; } if (v.some((p) => Math.abs(p[0]) > LIM + 3072 || Math.abs(p[2]) > LIM + 3072)) { lost++; where.add(`${Math.round(x)},${Math.round(y)}`); } /* the last metres of a long canopy may be cut off without a word */ for (const p of v) for (const q2 of [0, 2]) p[q2] = Math.max(-32767, Math.min(32767, p[q2])); }
      const id = v.map((p) => put(to, p)); if (id[0] !== id[1] && id[1] !== id[2] && id[0] !== id[2]) { to.idx.push(...id); moved++; } }
    compact(m); }
  return [moved, lost, [...where]];
}
/** Drops vertices that no triangle uses. */
function compact(m) { const id = new Map(), n = m.map.size, rows2 = []; m.idx = m.idx.map((i) => { let k = id.get(i); if (k === undefined) { k = id.size; id.set(i, k); rows2.push(row(m, i)); } return k; }); if (id.size === n) return; m.map = new Map(); m.pos = []; m.col = []; if (!isG(m)) { m.nrm = []; m.uv = []; } for (const r of rows2) { const k = `${r.join()}`; m.map.set(m.map.has(k) ? `${k}+${m.map.size}` : k, m.map.size); m.pos.push(r[0], r[1], r[2], r[3]); if (isG(m)) m.col.push(r[4], r[5], r[6], 255); else { m.nrm.push(r[4], r[5], r[6], r[7]); m.uv.push(r[8], r[9]); m.col.push(r[10], r[11], r[12], r[13]); } } }
/** The part of a mesh that lies inside the tile: triangles are cut exactly on its border. For things so large that every tile draws its own part. */
export function knip(m) {
  const o = new m.constructor(m.cx, m.cy), S = [[0, -1, -(-HALF - m.cx) * 256], [0, 1, (HALF - m.cx) * 256], [2, -1, -(m.cy - HALF) * 256], [2, 1, (m.cy + HALF) * 256]]; // z = cy - y: north is -z
  for (let k = 0; k < m.idx.length; k += 3) { let p = [row(m, m.idx[k]), row(m, m.idx[k + 1]), row(m, m.idx[k + 2])];
    for (const [ax, sg, d] of S) { if (p.every((v) => v[ax] * sg <= d)) continue; const n = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], da = a[ax] * sg - d, db = b[ax] * sg - d; if ((da > 0) !== (db > 0)) { const e = mix(a, b, da / (da - db)); e[ax] = Math.round(d * sg); n.push(e); } if (db <= 0) n.push(b); } p = n; if (p.length < 3) break; }
    if (p.length < 3) continue; const id = p.map((v) => put(o, v)); for (let i = 1; i + 1 < id.length; i++) if (id[0] !== id[i] && id[i] !== id[i + 1] && id[0] !== id[i + 1]) o.idx.push(id[0], id[i], id[i + 1]); }
  return o;
}

/** Closes the cracks in the ground. It is drawn in large pieces where it is flat within a few centimetres, so a small piece beside a large one has points that lie just above or below the
 *  straight edge of its neighbour, and the sky shines through. Such a point moves onto that edge, at most tol/256 m. Call it when only the ground itself is drawn: kerbs lie 2.5 cm higher. */
export function naden(rows, get, tol = 12) {
  const pts = new Map(), lines = new Map(), key = (X, Z, h) => ((X + 262144) * 524288 + Z + 262144) * 32768 + h + 4096; // whole number below 2^53: heights from -16 to 112 m
  for (const r of rows) for (const c of r) { const m = get(c), P = m.pos, I = m.idx, ox = m.cx * 256, oz = -m.cy * 256, ent = new Array(P.length / 4);
    for (let i = 0; i < ent.length; i++) { const X = P[i * 4] + ox, Z = P[i * 4 + 2] + oz, h = P[i * 4 + 1]; if ((X & 255 && Z & 255) || h < -4096 || h > 28671) continue; const k = key(X, Z, h); let e = pts.get(k); if (!e) pts.set(k, e = { X, Z, h, h0: h, at: [] }); e.at.push(m, i); ent[i] = e; }
    for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = ent[I[t + q]], b = ent[I[t + (q + 1) % 3]]; if (!a || !b) continue; const v = a.X === b.X && !(a.X & 255), w = a.Z === b.Z && !(a.Z & 255); if (v === w) continue;
      const o = I[t + (q + 2) % 3] * 4, side = v ? P[o] + ox > a.X : P[o + 2] + oz > a.Z, k = v ? a.X * 2 : a.Z * 2 + 1; let l = lines.get(k); if (!l) lines.set(k, l = [[], []]); l[+side].push((v ? a.Z < b.Z : a.X < b.X) ? [a, b] : [b, a]); } }
  const todo = [], ax = (k) => k & 1 ? 'X' : 'Z';
  for (const [k, l] of lines) for (const [S, B] of [l, [l[1], l[0]]]) { if (!S.length || !B.length) continue; const u = ax(k), P = [...new Set(B.flat())].sort((a, b) => a[u] - b[u]);
    for (const [a, b] of S) { let lo = 0, hi = P.length; while (lo < hi) { const m = (lo + hi) >> 1; if (P[m][u] > a[u]) hi = m; else lo = m + 1; } for (; lo < P.length && P[lo][u] < b[u]; lo++) { const p = P[lo], t = (p[u] - a[u]) / (b[u] - a[u]); if (Math.abs(a.h + (b.h - a.h) * t - p.h) <= tol) todo.push([b[u] - a[u], a, b, t, p]); } } }
  todo.sort((p, q) => q[0] - p[0]); for (let n = 0; n < 3; n++) for (const [, a, b, t, p] of todo) p.h = a.h + (b.h - a.h) * t;
  let moved = 0; for (const e of pts.values()) { const h = Math.round(e.h); if (h === e.h0) continue; moved++; for (let i = 0; i < e.at.length; i += 2) e.at[i].pos[e.at[i + 1] * 4 + 1] = h; } return moved;
}
