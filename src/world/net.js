// The path network of all loaded tiles, joined into one: pavements and footpaths, cycle paths and roads. It grows and shrinks with the tiles (about 1.5 km around
// the player). For crowds, traffic, navigation. No three.js. World coordinates in metres: x east, z south, y m NAP; headings are compass radians (0 = north, PI/2 = east).
//
//   const net = engine.query.net;
//   node  { id, x, z, y, edges: [edge, ...] }        y = height, or NaN = street level (ask query.groundHeight(x, z))
//   edge  { id, a, b, flags, name, oneway, width, len, pts, gone, speed, kind, lanes }
//         a, b nodes; flags NET.FOOT | NET.CYCLE | NET.CAR | NET.STEPS | NET.BUS (lane for buses only, not in the default mask); oneway: only from a to b: 0 no, 1 for cars (bikes may go both ways), 2 for cars and bikes;
//         len in metres; pts [[x, z] or [x, z, y], ...] from a to b, both included; gone = true once its tile has left: put your walker somewhere else
//         speed = the limit in km/h, 0 on paths without motor traffic; lanes = number of lanes, both directions together
//         kind = 'motorway' 'trunk' 'primary' 'secondary' 'tertiary' 'residential' 'living_street' 'service' 'track' 'busway', and for paths 'cycleway' 'steps' 'path'
//         (slip roads count as their road). Limits and classes are those of the map; where it does not know the number of lanes it is derived from the width.
//         A tile that was baked before 27 December has no such data: everything is derived from flags and width and edge.guessed is true
//         Water: the boat routes are in the same network with flag NET.BOAT (not in the default mask): kind 'water', or 'vault' when most of it runs below streets and
//         houses; speed 6 (invented), width 0 = unknown, y always NaN (ask query.waterLevel(x, z)). net.route(a, b, NET.BOAT) finds the way over the water
//   Nodes and edges are the same objects for as long as they are loaded, so you may keep them, compare them and use them as Map keys. Ids are the same again when a
//   tile comes back. At a tile border the nodes of both tiles are one node: node.edges then holds the edges of both sides.
//
//   net.version                              another number whenever tiles came or went: throw away what you cached
//   net.on(cb)                               cb('add' | 'remove', edges); returns a function that stops it. At 'remove' the edges are already gone = true
//   net.near(x, z, r, mask = 7, out = [])    edges that come within about r metres. Fill the same array again to allocate nothing
//   net.nearest(x, z, mask = 7, max = 60)    { edge, t, x, z, d } the closest point on an edge (t metres from a), or null
//   net.at(edge, t, out = {})                { x, z, y, h } the point t metres from a, h = heading from a to b
//   net.next(edge, node, mask = 7, from = null, random = Math.random)  the next edge at that node: never back unless it is a dead end, never against a one-way street
//   net.other(edge, node)                    the node at the other end
//   net.route(from, to, mask = 7)            shortest way between two nodes: [{ edge, dir: 1 | -1 }, ...], [] when from = to, null when there is none in the loaded area
//   net.edges(mask = 7)                      all loaded edges (cached list, do not change it)
// Changes: 27 Dec: speed, kind, lanes, guessed added; boat routes joined in (NET.BOAT).
import { NET } from './format.js';
import { TILE, tileKey } from './heights.js';

const E = 11; // numbers per edge in the packed form
/** What flags and width tell about a road: [km/h, kind, lanes]. The widths are those of the bake: 7 secondary, 6 tertiary, 4.5 to 5 residential, 3 service. */
function guess(f, w, oneway) {
  if (f & (NET.CAR | NET.BUS)) { const [kind, speed] = w >= 6.5 ? ['secondary', 50] : w >= 5.5 ? ['tertiary', 50] : w >= 4 ? ['residential', 30] : ['service', 15]; return [speed, kind, Math.max(oneway || w < 4 ? 1 : 2, Math.round(w / 3.5))]; }
  return [0, f & NET.STEPS ? 'steps' : f & NET.CYCLE ? 'cycleway' : 'path', 1];
}

const CELL = 64, ck = (i, j) => (i + 2048) * 4096 + j + 2048;
const spot = (x, z) => -((Math.round((x + 16384) * 10)) * 1048576 + Math.round((z + 16384) * 10)); // id of a node on a tile border: made from its place, so it is the same in both tiles

export class Network {
  constructor() { this.version = 0; this.tiles = new Map(); this.cells = new Map(); this.border = new Map(); this.busy = []; this.listeners = new Set(); this.lists = new Map(); this.stamp = 0; }
  on(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  _tell(what, edges) { this.version++; this.lists.clear(); for (const cb of this.listeners) try { cb(what, edges); } catch (e) { console.error('network listener', e); } }

  // ---- filled by the world. net = { nodes: [x, z, y, ...], edges: [a, b, flags, name (-1 none), oneway, cm wide, first point, points, speed, kind, lanes, ...],
  // pts: [x, z, y, ...], kinds: [names], waters: [names; -2 - index in the edge] }, all in world metres (see pack below); kind + 256 = guessed
  /** Starts adding a tile; step() does the work a little per frame. */
  add(id, net, names, now = false) { this.remove(id); const T = { id, net, names, k: 0, nodes: null, edges: [], cells: null }; this.tiles.set(id, T); this.busy.push(T); if (now) this.step(1e9); }
  step(ms = 1) {
    const end = performance.now() + ms;
    while (this.busy.length) {
      const T = this.busy[0], { nodes: N, edges: D, pts: P, kinds: C } = T.net; if (this.tiles.get(T.id) !== T) { this.busy.shift(); continue; }
      if (!T.nodes) { T.nodes = new Array(N.length / 3); for (let i = 0; i < T.nodes.length; i++) T.nodes[i] = this._node(T.id * 8192 + i, N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); }
      for (const n = D.length / E; T.k < n;) {
        const o = T.k * E, a = T.nodes[D[o]], b = T.nodes[D[o + 1]], pts = [a.y === a.y ? [a.x, a.z, a.y] : [a.x, a.z]]; let len = 0;
        for (let i = D[o + 6] * 3, m = i + D[o + 7] * 3; i < m; i += 3) pts.push(P[i + 2] === P[i + 2] ? [P[i], P[i + 1], P[i + 2]] : [P[i], P[i + 1]]);
        pts.push(b.y === b.y ? [b.x, b.z, b.y] : [b.x, b.z]); for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        T.edges.push({ id: T.id * 8192 + T.k, a, b, flags: D[o + 2], name: (D[o + 3] < -1 ? T.net.waters[-2 - D[o + 3]] : T.names[D[o + 3]]) ?? '', oneway: D[o + 4], width: D[o + 5] / 100, len, pts, gone: false, speed: D[o + 8], kind: C[D[o + 9] & 255], lanes: D[o + 10], guessed: D[o + 9] > 255, mark: 0 });
        if (!(++T.k & 31) && performance.now() > end) return;
      }
      this.busy.shift(); this._link(T); if (performance.now() > end) return;
    }
  }
  _node(id, x, z, y) {
    const fx = Math.abs(((x + TILE / 2) % TILE + TILE) % TILE), fz = Math.abs(((z + TILE / 2) % TILE + TILE) % TILE), e = .06; // on a tile border: shared with the neighbour
    if (fx > e && fx < TILE - e && fz > e && fz < TILE - e) return { id, x, z, y, edges: [], uses: 0 };
    const s = spot(x, z); let l = this.border.get(s); if (!l) this.border.set(s, l = []);
    let n = l.find((n) => !(Math.abs(n.y - y) > 1.5)); if (!n) l.push(n = { id: s - l.length * .125, x, z, y, edges: [], uses: 0, spot: s }); return n; // a bridge and the road below it can cross the border at the same place
  }
  _link(T) {
    T.cells = new Set(); for (const n of T.nodes) n.uses++;
    for (const e of T.edges) {
      e.a.edges.push(e); if (e.b !== e.a) e.b.edges.push(e); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of e.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } e.box = [x0, z0, x1, z1];
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) { const k = ck(i, j); let l = this.cells.get(k); if (!l) this.cells.set(k, l = []); l.push(e); T.cells.add(k); }
    }
    T.net = null; T.linked = true; this._tell('add', T.edges);
  }
  remove(id) {
    const T = this.tiles.get(id); if (!T) return; this.tiles.delete(id);
    if (!T.linked) { for (const n of T.nodes ?? []) if (n.spot && !n.uses) this._forget(n); return; }
    for (const e of T.edges) e.gone = true; for (const n of T.nodes) { n.uses--; if (n.uses > 0) n.edges = n.edges.filter((e) => !e.gone); else if (n.spot) this._forget(n); }
    for (const k of T.cells) { const l = this.cells.get(k).filter((e) => !e.gone); if (l.length) this.cells.set(k, l); else this.cells.delete(k); }
    this._tell('remove', T.edges);
  }
  _forget(n) { const l = this.border.get(n.spot), k = l?.indexOf(n) ?? -1; if (k >= 0) l.splice(k, 1); if (l && !l.length) this.border.delete(n.spot); }

  // ---- questions
  edges(mask = 7) { let l = this.lists.get(mask); if (!l) { l = []; for (const T of this.tiles.values()) if (T.linked) for (const e of T.edges) if (e.flags & mask) l.push(e); this.lists.set(mask, l); } return l; }
  near(x, z, r, mask = 7, out = []) {
    out.length = 0; const s = ++this.stamp;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const l = this.cells.get(ck(i, j)); if (l) for (const e of l) { if (e.mark === s || !(e.flags & mask)) continue; e.mark = s; const b = e.box, dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]); if (dx * dx + dz * dz <= r * r) out.push(e); } }
    return out;
  }
  nearest(x, z, mask = 7, max = 60) {
    let best = null; const list = this._near ??= [];
    for (let r = Math.min(max, 24); ; r = Math.min(max, r * 3)) {
      for (const e of this.near(x, z, r, mask, list)) { let at = 0; for (let i = 1; i < e.pts.length; i++) { const p = e.pts[i - 1], q = e.pts[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); let t = l ? ((x - p[0]) * dx + (z - p[1]) * dz) / (l * l) : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = p[0] + dx * t, pz = p[1] + dz * t, d = Math.hypot(px - x, pz - z); if (d <= max && (!best || d < best.d)) best = { edge: e, t: at + l * t, x: px, z: pz, d }; at += l; } }
      if ((best && best.d <= r) || r >= max) return best;
    }
  }
  at(e, t, out = {}) {
    const P = e.pts; t = t < 0 ? 0 : t > e.len ? e.len : t;
    for (let i = 1; ; i++) { const p = P[i - 1], q = P[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (t > l && i < P.length - 1) { t -= l; continue; } const f = l ? Math.min(1, t / l) : 0; out.x = p[0] + dx * f; out.z = p[1] + dz * f; out.y = p.length > 2 && q.length > 2 ? p[2] + (q[2] - p[2]) * f : NaN; out.h = Math.atan2(dx, -dz); return out; }
  }
  other(e, n) { return e.a === n ? e.b : e.a; }
  /** May you go into edge e at node n? */
  open(e, n, mask) { const m = e.flags & mask; return !!m && !e.gone && (e.oneway === 0 || e.a === n || !!(m & NET.FOOT) || (e.oneway === 1 && !!(m & NET.CYCLE))); }
  next(edge, node, mask = 7, from = null, random = Math.random) { let n = 0, pick = null; for (const e of node.edges) if (e !== edge && e !== from && this.open(e, node, mask) && random() * ++n < 1) pick = e; return pick ?? edge; }
  route(from, to, mask = 7) {
    if (from === to) return []; const best = new Map([[from, { g: 0, e: null, p: null }]]), heap = [[Math.hypot(from.x - to.x, from.z - to.z), from]], done = new Set();
    const push = (v) => { let i = heap.push(v) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return r; };
    while (heap.length) {
      const [, n] = pop(); if (done.has(n)) continue; done.add(n); const b = best.get(n);
      if (n === to) { const out = []; for (let k = to, v = b; v.e; k = v.p, v = best.get(k)) out.push({ edge: v.e, dir: v.e.b === k && v.e.a === v.p ? 1 : -1 }); return out.reverse(); }
      for (const e of n.edges) { if (!this.open(e, n, mask)) continue; const m = this.other(e, n), g = b.g + e.len, o = best.get(m); if (!done.has(m) && (!o || g < o.g)) { best.set(m, { g, e, p: n }); push([g + Math.hypot(m.x - to.x, m.z - to.z), m]); } }
    }
    return null;
  }
}

/** The boat routes as nodes and edges: cut where another route ends on them (within 2 m), so that boats can turn there. Returns [first node, last node, name, points between, vaulted]. */
function water(routes, nodes) {
  const own = nodes.length, near = (x, z) => { for (let i = own; i < nodes.length; i++) if (Math.hypot(nodes[i][0] - x, nodes[i][1] - z) < 2) return i; return nodes.push([x, z]) - 1; }, edge = (p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) > 511.9, out = [];
  const list = routes.filter((r) => r.pts.length > 1), ends = list.map((r) => [r.pts[0], r.pts.at(-1)]), id = new Map(); for (const border of [true, false]) for (const p of ends.flat()) if (edge(p) === border) id.set(p, near(p[0], p[1])); // ends on a border keep their exact place
  list.forEach((r, k) => {
    const P = r.pts, cut = new Map([[0, id.get(P[0])], [P.length - 1, id.get(P.at(-1))]]);
    for (let n = own; n < nodes.length; n++) { if (n === cut.get(0) || n === cut.get(P.length - 1)) continue; let best = 2, at = -1; for (let i = 1; i < P.length - 1; i++) { const d = Math.hypot(P[i][0] - nodes[n][0], P[i][1] - nodes[n][1]); if (d < best) { best = d; at = i; } } if (at > 0) cut.set(at, n); }
    const at = [...cut.keys()].sort((a, b) => a - b); for (let q = 0; q + 1 < at.length; q++) { const m = P.slice(at[q] + 1, at[q + 1]), all = P.slice(at[q], at[q + 1] + 1); out.push([cut.get(at[q]), cut.get(at[q + 1]), r.name ?? '', m.flatMap((p) => [p[0], p[1]]), all.filter((p) => p[2]).length * 2 > all.length]); }
  });
  return out;
}

/** Packs the network of places.ocb (tile-local) into typed arrays in world metres; runs in the worker. Format of an edge there: docs/city.md, "The path network". */
export function pack({ nodes, edges, kinds: names }, ox, oz, boat = []) {
  nodes = nodes.slice(); const W = water(boat, nodes), waters = []; edges = edges.concat(W.map(([a, b, n, p, vault]) => { let k = waters.indexOf(n); if (k < 0) k = waters.push(n) - 1; return [a, b, NET.BOAT, -2 - k, 0, 0, p, 0, 6, vault ? 'vault' : 'water', 1]; }));
  const N = new Float32Array(nodes.length * 3), D = new Int32Array(edges.length * E), P = [], kinds = [], known = new Map(), kind = (k) => { let i = known.get(k); if (i === undefined) known.set(k, i = kinds.push(k) - 1); return i; };
  nodes.forEach((n, i) => { N[i * 3] = n[0] + ox; N[i * 3 + 1] = n[1] + oz; N[i * 3 + 2] = n[2] ?? NaN; });
  edges.forEach(([a, b, f, n, o, w, p, y, speed, road, lanes], i) => {
    const g = guess(f, w || 0, o), known = speed !== undefined;
    D.set([a, b, f, n, o, Math.round((w || 0) * 100), P.length / 3, p.length / 2, known ? speed : g[0], known ? kind(typeof road === 'string' ? road : names?.[road] || g[1]) : kind(g[1]) + 256, lanes || g[2]], i * E); for (let q = 0; q < p.length; q += 2) P.push(p[q] + ox, p[q + 1] + oz, y?.[q / 2] ?? NaN);
  });
  return { nodes: N, edges: D, pts: Float32Array.from(P), kinds, waters };
}
export { tileKey };
