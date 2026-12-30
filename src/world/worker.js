// Runs off the main thread: download, gunzip, decode, bring everything to world coordinates, build street furniture, walls, sign textures and the distant city.
import { decode } from './codec.js';
import { Builder, buildFurniture } from './furniture.js';
import { heightAt, decksOf, footAt, chunkX, chunkZ, TILE } from './heights.js';
import { drawSigns, signGeometry } from './signs.js';
import { walls } from './walls.js';
import { pack } from './net.js';
import { CHUNK, HALF, NCH, TIN, TIN_N, LAYER_M, REPEATS } from './format.js';
import { PREPARE } from './parts-worker.js';
import { dakraster } from './dak.js';
import { haal, poort } from '../core/haal.js';

const repeat = new Uint8Array(256); for (const [k, m] of Object.entries(LAYER_M)) repeat[k] = REPEATS.indexOf(m);
const tiles = new Map(); // tile id -> { h: ground heights, x, z: its middle }
poort.wacht = (ms) => self.postMessage({ wacht: ms });
const load = (url, signal) => haal(url, { signal, lees: decode });
const cat = (T, a, b) => { const o = new T(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
const rnd = (x, z) => Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; // the same tree always gets the same rotation and tint
/** Bounding sphere of a mesh in 1/256 m around its origin: [height of the middle, radius]. */
const ball = (P) => { let lo = 1e9, hi = -1e9, m = 0; for (let i = 0; i < P.length; i += 4) { const y = P[i + 1], d = P[i] * P[i] + P[i + 2] * P[i + 2]; if (y < lo) lo = y; if (y > hi) hi = y; if (d > m) m = d; } return [(lo + hi) / 512, Math.hypot(Math.sqrt(m) / 256, (hi - lo) / 512) + .1]; };

/** Everything of places.ocb to world coordinates. */
function toWorld(p, x, z) {
  const at = (o) => { o.x += x; o.z += z; return o; };
  for (const l of Object.values(p.spawns)) l.forEach(at); for (const b of p.parking) { b[0] += x; b[1] += z; } for (const m of p.markt ?? []) { m[0] += x; m[1] += z; } for (const l of p.landmarks) { at(l); for (const c of l.footprint ?? []) { c[0] += x; c[1] += z; } } for (const r of p.boat) for (const c of r.pts) { c[0] += x; c[1] += z; }
}
/** Simple houses of a tile as 16 meshes of 256 m (fewer draw calls), positions in 1/128 m from the middle of the mesh: draw them at scale 2. ranges = [first index, number] per chunk, to hide what is drawn in full. */
function farGroups({ meta, streams: s }) {
  const out = [];
  for (let g = 0; g < 16; g++) {
    const gi = g % 4, gj = g >> 2, K = [0, 1, NCH, NCH + 1].map((k) => gj * 2 * NCH + gi * 2 + k), R = K.map((k) => meta.ranges[k]), nv = R.reduce((a, r) => a + r[1], 0), ni = R.reduce((a, r) => a + r[3], 0); if (!ni) continue;
    const P = new Int16Array(nv * 4), N = new Int8Array(nv * 4), U = new Int16Array(nv * 2), C = new Uint8Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), ranges = []; let v = 0, q = 0;
    R.forEach(([v0, vn, i0, n], k) => { const dx = (k & 1 ? 64 : -64) * 256, dz = (k & 2 ? -64 : 64) * 256; for (let i = 0; i < vn; i++) { const a = (v0 + i) * 4, b = (v + i) * 4; P[b] = (s.fP[a] + dx) >> 1; P[b + 1] = s.fP[a + 1] >> 1; P[b + 2] = (s.fP[a + 2] + dz) >> 1; P[b + 3] = s.fP[a + 3]; } N.set(s.fN.subarray(v0 * 4, (v0 + vn) * 4), v * 4); U.set(s.fU.subarray(v0 * 2, (v0 + vn) * 2), v * 2); C.set(s.fC.subarray(v0 * 4, (v0 + vn) * 4), v * 4); for (let i = 0; i < n; i++) I[q + i] = s.fI[i0 + i] + v; ranges.push([K[k], q, n]); v += vn; q += n; });
    const b = ball(P); out.push({ x: -HALF + (gi + .5) * 256, z: HALF - (gj + .5) * 256, P, N, U, C, I, ranges, ball: [b[0] * 2, b[1] * 2] });
  }
  return out;
}
/** Ground of a tile for the distance: every 16 m, a little below the real ground so that it never shows through at the change-over. One range of 384 indices per chunk. */
function farGround(h) {
  const n = 65, st = 16 / TIN, P = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), I = new Uint16Array(NCH * NCH * 384), c = (v) => v < 0 ? 0 : v > TIN_N - 1 ? TIN_N - 1 : v;
  for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = a * st, v = b * st, o = b * n + a, edge = !a || !b || a === n - 1 || b === n - 1; let y = h[v * TIN_N + u]; if (!edge) for (const [p, q] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) y = Math.min(y, h[c(v + q) * TIN_N + c(u + p)]); P[o * 3] = -HALF + a * 16; P[o * 3 + 1] = y - .35; P[o * 3 + 2] = HALF - b * 16; U[o * 2] = a / (n - 1); U[o * 2 + 1] = 1 - b / (n - 1); } // picture: row 0 = north
  for (let k = 0, q = 0; k < NCH * NCH; k++) { const i = k % NCH, j = k / NCH | 0; for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) { const o = (j * 8 + b) * n + i * 8 + a; I.set([o, o + 1, o + n + 1, o, o + n + 1, o + n], q); q += 6; } }
  return { P, U, I };
}
/** Trees of a tile, sorted by chunk: x, y, z (from the middle of the tile), height, rotation, tint; at = first tree per chunk. */
function farTrees(tree, h) {
  const n = (tree?.length ?? 0) / 3, k = new Uint8Array(n), at = new Uint32Array(NCH * NCH + 1); for (let i = 0; i < n; i++) { const a = Math.min(7, Math.max(0, (tree[i * 3] / 32 + HALF) / CHUNK | 0)), b = Math.min(7, Math.max(0, (HALF - tree[i * 3 + 1] / 32) / CHUNK | 0)); at[(k[i] = b * NCH + a) + 1]++; }
  for (let i = 0; i < NCH * NCH; i++) at[i + 1] += at[i]; const to = at.slice(), T = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = tree[i * 3] / 32, z = tree[i * 3 + 1] / 32, r = rnd(x, z); T.set([x, heightAt(h, x, z), z, tree[i * 3 + 2] / 128 * .9, r * 6.283, r], to[k[i]]++ * 6); } return { T, at };
}

const jobs = {
  /** Heights, streets, network and places of a tile. */
  async tile({ url, id, x, z }, signal) {
    const [core, { meta: p }] = await Promise.all([load(`${url}core.ocb`, signal), load(`${url}places.ocb`, signal)]), h = Float32Array.from(core.streams.hgt, (v) => v / 256); tiles.set(id, { h, x, z });
    const net = pack(p.net, x, z, p.boat); delete p.net; toWorld(p, x, z); const s = core.streams, hgt = h.slice(); return { hgt, street: s.street, level: s.level, streets: core.meta.streets, levels: core.meta.levels, core: core.meta, places: p, net, move: [hgt, s.street, s.level, net.nodes, net.edges, net.pts] };
  },
  /** One 128 m chunk in full detail. i, j = its numbers in the city. */
  async chunk({ url, id, i, j }, signal) {
    const f = await load(url, signal), { meta, streams: s } = f, t = tiles.get(id), cx = chunkX(i), cz = chunkZ(j), x0 = cx - CHUNK / 2, z0 = cz - CHUNK / 2, decks = decksOf(s), foot = (x, z) => footAt(t.h, t.x, t.z, decks, x0, z0, x, z); if (!t) throw new Error('tile left');
    meta.li = meta.i; meta.lj = meta.j; meta.i = i; meta.j = j; for (const p of meta.props) { p[1] += t.x; p[2] += t.z; } for (const g of meta.signs) { g[1] += t.x; g[3] += t.z; } for (const p of meta.pois) { p.x += t.x; p.z += t.z; if (p.door) { p.door[0] += t.x; p.door[1] += t.z; } }
    const b = new Builder(cx, cz); let own = null; const place = (x, z) => own ?? foot(x, z); for (const p of meta.props) { own = p[7] ?? null; buildFurniture(b, [p], place); } // p[7] = a height given by the bake, for things on a bridge
    const o = s.bP.length / 4, idx = new Uint32Array(s.bI.length + b.I.length); idx.set(s.bI); for (let k = 0; k < b.I.length; k++) idx[s.bI.length + k] = b.I[k] + o;
    s.bP = cat(Int16Array, s.bP, b.P); s.bN = cat(Int8Array, s.bN, b.N); s.bU = cat(Int16Array, s.bU, b.U); s.bC = cat(Uint8Array, s.bC, b.C); s.bI = o + b.P.length / 4 < 65536 ? Uint16Array.from(idx) : idx;
    const l = new Uint8Array(s.sun.length * 2); for (let k = 0; k < s.sun.length; k++) { l[k * 2] = s.sun[k] | s.sun[k] >> 4; l[k * 2 + 1] = s.sky[k]; } s.light = l; delete s.sun; delete s.sky;
    const T = new Float32Array(s.tree.length * 2); for (let k = 0, q = 0; k < s.tree.length; k += 3, q += 6) { const x = cx + s.tree[k] / 128, z = cz + s.tree[k + 1] / 128, r = rnd(x, z); T.set([x, foot(x, z) - .05, z, s.tree[k + 2] / 128, r * 6.283, r], q); } s.trees = T;
    if (meta.signs.length) { const g = signGeometry(meta.signs); for (let k = 0; k < g.P.length; k += 3) { g.P[k] -= cx; g.P[k + 2] -= cz; } Object.assign(s, { sP: g.P, sT: g.T, sS: g.S, sI: g.I }); if (typeof OffscreenCanvas !== 'undefined') try { meta.signImage = drawSigns(meta.signs, (w, h) => new OffscreenCanvas(w, h)).transferToImageBitmap(); } catch { /* main thread draws them instead */ } }
    for (let k = 3; k < s.gC.length; k += 4) s.gC[k] = repeat[s.gP[k]]; const used = new Uint8Array(256); for (const P of [s.bP, s.gP]) for (let k = 3; k < P.length; k += 4) used[P[k]] = 1;
    s.dak = dakraster(s.bP, s.bN, s.bI, foot, cx, cz);
    for (const p of PREPARE) try { p.prepare({ meta, x: meta.x?.[p.name], streams: s, ground: foot, i, j, cx, cz, ox: t.x, oz: t.z }); } catch (e) { console.error(`part ${p.name}: prepare`, e); }
    f.walls = walls(meta, s, cx, cz, foot, !!decks); f.ball = { b: ball(s.bP), g: ball(s.gP), w: ball(s.wP) }; f.layers = Array.from(used.keys()).filter((k) => used[k]);
    const w = f.walls; f.move = [...Object.values(s), w.P, w.Y, w.K, w.start, w.items, ...(meta.signImage ? [meta.signImage] : [])]; return f;
  },
  /** The simple version of a tile. */
  async far({ url, id }, signal) { const f = await load(url, signal), t = tiles.get(id); if (!t) throw new Error('tile left'); const s = f.streams, groups = farGroups(f), ground = farGround(t.h), trees = farTrees(s.tree, t.h); for (const k of ['fP', 'fN', 'fU', 'fC', 'fI']) delete s[k]; return { groups, ground, trees, meta: f.meta, streams: s, move: [...groups.flatMap((g) => [g.P, g.N, g.U, g.C, g.I]), ground.P, ground.U, ground.I, trees.T, trees.at, ...Object.values(s)] }; },
  /** The very simple version of a tile, one mesh. */
  async ver({ url }, signal) { const f = await load(url, signal), b = ball(f.streams.fP); f.ball = [b[0] * 8, b[1] * 8]; f.move = Object.values(f.streams); return f; },
  /** A picture for the ground, at most size pixels wide. */
  async map({ url, size }, signal) { const m = await haal(url, { signal, lees: async (u) => { const b = new Blob([u]); try { return await createImageBitmap(b, { resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' }); } catch { return createImageBitmap(b); } } }); return { bitmap: m, move: [m] }; },
  /** Any other file. */
  async file({ url }, signal) { const f = await load(url, signal); f.move = Object.values(f.streams); return f; },
};
const running = new Map();
self.onmessage = async ({ data }) => {
  if (data.abort) { running.get(data.abort)?.abort(); return; }
  if (data.drop) { tiles.delete(data.drop); return; }
  const c = new AbortController(); running.set(data.id, c);
  try { const r = await jobs[data.job](data.args, c.signal), move = [...new Set(r.move.map((a) => a.buffer ?? a))]; delete r.move; self.postMessage({ id: data.id, ok: r }, move); }
  catch (e) { self.postMessage({ id: data.id, error: c.signal.aborted ? 'aborted' : String(e?.message ?? e) }); }
  running.delete(data.id);
};
export { TILE };
