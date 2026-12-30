// Gameplay questions about the loaded part of the city: heights, surfaces, water, walls, places. No three.js in here, so it also runs in Node.
// World coordinates in metres: x = east, z = south, y = up (m NAP), over the whole city. Headings are compass radians: 0 = north (-z), clockwise, PI/2 = east.
//
// LEVELS. The city has roads above each other. Every question about ground, surface or walls takes the height y of whoever asks (his feet) as LAST argument:
//   groundHeight(x, z, y)      the highest surface at most 0.6 m above y; when there is none, the lowest one
//   groundHeight(x, z)         street level: the lowest place you can walk (on a bridge over water: the bridge). Good for things that do not move between levels
//   groundHeight(x, z, Infinity)  the highest surface there
// Keep the height of your walker, car or boat and pass it on: q.moveCircle(x, z, dx, dz, r, MASK.LAND, out, y); y = q.groundHeight(out.x, out.z, y).
//
// WHAT IS LOADED. Heights, streets, network, spawns and places: tiles within about 1.5 km. Surfaces, walls, facades, shops: chunks within 110 to 260 m (isLoaded).
// The path network is q.net, see net.js (joined over the tiles, with events, nearest(), next() and route()).
import { HALF, CHUNK, CELL, CELLS, STREET_CELL, SURFACE, SURFACE_NAMES, FLAG_BOAT, FLAG_BRIDGE, FLAG_WATER_BELOW, WALL, MASK, NET, PROP, PROP_NAMES } from './format.js';
import { TILE, heightAt, tileX, tileY, tileKey, chunkI, chunkJ, chunkKey, chunkX, chunkZ, decksOf, deckAt, deckThick, footAt, CLASS, REPLACES } from './heights.js';
import { walls, GRID } from './walls.js';
import { Network, pack } from './net.js';
export { SURFACE, SURFACE_NAMES, WALL, MASK, NET, PROP, PROP_NAMES };

const STEP_UP = .6, HEAD = 1.6, KNEE = .35; // what feet can step onto; the part of the body that walls stop (docs/city.md, "Levels")
const W = 8; // numbers per wall in this.hits: ax, az, bx, bz, r, kind, from, to

export class WorldQuery {
  constructor() {
    this.city = null; this.tiles = new Map(); this.chunks = new Map(); this.net = new Network(); this.version = 0; this.cache = new Map(); this.tab = new Array(4096).fill(undefined);
    this.tx = NaN; this.ty = NaN; this.tl = undefined; this.hits = new Float64Array(W * 256); this.stamp = 0; this.h = 0; this.id = 0; this.raw = -1; this.deck = null;
  }
  // ---- filled by World
  /** t: { id, tx, ty, x, z (middle), hgt (m), street, level, streets, levels, places (world metres), net (packed, see net.js) } */
  setTile(t, now = false) { this.tiles.set(t.id, t); this.tx = NaN; this._changed(); if (t.net) this.net.add(t.id, t.net, t.streets, now); }
  dropTile(id) { this.tiles.delete(id); this.tx = NaN; this._changed(); this.net.remove(id); }
  _changed() { this.version++; this.cache.clear(); }
  /** One tile (0, 0) by hand, for tools and tests that read the files of a single square. */
  setCore({ meta, streams }) { this.setTile({ id: tileKey(0, 0), tx: 0, ty: 0, x: 0, z: 0, hgt: streams.hgt, street: streams.street, level: streams.level, streets: meta.streets, levels: meta.levels, places: null }); }
  setPlaces(p) { const t = this.tiles.get(tileKey(0, 0)); t.places = p; t.net = pack(p.net, 0, 0, p.boat); this.setTile(t, true); }
  /** f: { meta: { i, j (chunk numbers in the city), props, pois (world metres) }, streams, walls? } */
  addChunk({ meta, streams: s, walls: w }) {
    const { i, j } = meta, cx = chunkX(i), cz = chunkZ(j), decks = decksOf(s), x0 = cx - CHUNK / 2, z0 = cz - CHUNK / 2, foot = (x, z) => { const t = this._tile(cx, cz); return footAt(t.hgt, t.x, t.z, decks, x0, z0, x, z); };
    w ??= walls(meta, s, cx, cz, foot, !!decks); w.mark = new Uint32Array(w.n);
    const c = { i, j, key: chunkKey(i, j), cx, cz, x0, z0, surf: s.surf, decks, walls: w, levels: !!(decks || s.segZ), pois: meta.pois, props: meta.props, tree: s.tree ?? [], f: s.fac, dak: s.dak, list: null };
    this.chunks.set(c.key, c); this.tab[(j & 63) << 6 | (i & 63)] = c;
  }
  removeChunk(i, j) { const k = chunkKey(i, j); if (!this.chunks.delete(k)) return; const s = (j & 63) << 6 | (i & 63); if (this.tab[s]?.key === k) this.tab[s] = undefined; }
  _at(i, j) { const c = this.tab[(j & 63) << 6 | (i & 63)]; return c && c.i === i && c.j === j ? c : undefined; }
  _chunk(x, z) { return this._at(chunkI(x), chunkJ(z)); }
  _tile(x, z) { const a = tileX(x), b = tileY(z); if (a !== this.tx || b !== this.ty) { this.tx = a; this.ty = b; this.tl = this.tiles.get(tileKey(a, b)); } return this.tl; }
  _tin(x, z) { const t = this._tile(x, z); return t ? heightAt(t.hgt, x - t.x, z - t.z) : 0; }

  // ---- ground
  /** Finds the surface meant at x, z by somebody at height y (see LEVELS). Leaves its height in this.h, class in this.id (-1 = chunk not loaded), base raster in this.raw, deck in this.deck. */
  _pick(x, z, y) {
    const c = this._chunk(x, z), g = this._tin(x, z); this.deck = null; if (!c) { this.id = this.raw = -1; return this.h = g; }
    const u = x - c.x0, w = z - c.z0, o = Math.min(CELLS - 1, w / CELL | 0) * CELLS + Math.min(CELLS - 1, u / CELL | 0), raw = this.raw = c.surf[o]; this.id = raw & CLASS; this.h = g; if (!c.decks) return g;
    let base = true, best = -Infinity, bd = null, low = Infinity, ld = null, rep = -Infinity, rd = null, solid = -Infinity, sd = null; const top = y === undefined ? 0 : y + STEP_UP;
    for (const d of c.decks) { const b = d.S[o]; if (!b) continue; const t = deckAt(d, u, w); if (t !== t) continue; if (b & REPLACES) { base = false; if (t > rep) { rep = t; rd = d; } } if (t <= top && t > best) { best = t; bd = d; } if (t < low) { low = t; ld = d; } if (y === undefined && !(b & REPLACES) && t > solid && deckThick(d, u, w) === Infinity) { solid = t; sd = d; } }
    if (!ld) return g; let d, h;
    if (y === undefined) { if (base && this.id !== SURFACE.WATER) { d = null; h = g; } else if (rd) { d = rd; h = rep; } else { d = ld; h = low; } if (solid > h) { d = sd; h = solid; } }
    else if (base && this.id === SURFACE.WATER) { d = bd; h = bd ? best : g; } // open water: you are on the bridge, or below it in a boat
    else if (base && g <= top && g >= best) { d = null; h = g; } else if (bd) { d = bd; h = best; } else if (base && g <= low) { d = null; h = g; } else { d = ld; h = low; }
    if (d) { this.deck = d; this.id = d.S[o] & CLASS; } return this.h = h;
  }
  /** True when the chunk at x,z is loaded, so walls and surfaces are known there. Do not simulate where it is false. */
  isLoaded(x, z) { return !!this._chunk(x, z); }
  /** Are heights, streets and network known at x,z? (much wider than isLoaded) */
  hasTile(x, z) { return !!this._tile(x, z); }
  /** Inside the city, at least m metres from its edge. */
  inBounds(x, z, m = 0) { return this.city ? this.city.inside(x, z, m) : Math.abs(x) < HALF - m && Math.abs(z) < HALF - m; }
  /** Metres (at most max) that are loaded in the direction h (heading), for limiting the speed of vehicles. */
  loadedAhead(x, z, h, max = 160) { const dx = Math.sin(h), dz = -Math.cos(h); for (let d = 0; d <= max; d += 12) for (let s = -1; s <= 1; s++) { const px = x + dx * d - dz * 6 * s, pz = z + dz * d + dx * 6 * s; if (!this.isLoaded(px, pz) && this.inBounds(px, pz)) return Math.max(0, d - 12); } return max; }
  /** Height of the walkable level (see LEVELS). Over open water: the interpolated bank height. */
  groundHeight(x, z, y) { return this._pick(x, z, y); }
  /** Unit ground normal written to out {x,y,z}. */
  groundNormal(x, z, out = {}, y) { const e = .6, h = this._pick(x, z, y), dx = this._pick(x + e, z, h) - this._pick(x - e, z, h), dz = this._pick(x, z + e, h) - this._pick(x, z - e, h), l = Math.hypot(dx, 2 * e, dz); out.x = -dx / l; out.y = 2 * e / l; out.z = -dz / l; return out; }
  /** Surface class at the walkable level: one of SURFACE (NONE when not loaded). */
  surfaceId(x, z, y) { this._pick(x, z, y); return this.id < 0 ? SURFACE.NONE : this.id; }
  /** Same with details: {id, name, y, bridge (you are on a deck or bridge), waterBelow, loaded}. */
  surfaceAt(x, z, y) { const h = this._pick(x, z, y), r = this.raw, id = Math.max(0, this.id), d = !!this.deck; return { id, name: SURFACE_NAMES[id], y: h, bridge: r >= 0 && (d || !!(r & FLAG_BRIDGE)), waterBelow: r >= 0 && (!!(r & FLAG_WATER_BELOW) || (d && (r & CLASS) === SURFACE.WATER)), loaded: r >= 0 }; }
  /** Underside of the lowest deck above somebody at height y (m NAP), Infinity in the open air. For cameras and high vehicles. */
  ceiling(x, z, y) { const c = this._chunk(x, z); let r = Infinity; if (c?.decks) { const u = x - c.x0, w = z - c.z0, o = Math.min(CELLS - 1, w / CELL | 0) * CELLS + Math.min(CELLS - 1, u / CELL | 0); for (const d of c.decks) { const b = d.S[o]; if (!b || b & REPLACES) continue; const t = deckAt(d, u, w); if (!(t > y + STEP_UP)) continue; const k = t - deckThick(d, u, w); if (k > -1e9 && k < r) r = k; } } return r; }
  /** Same, but every roof counts that is drawn there: canopies, passages through buildings, station roofs. For the camera. */
  roof(x, z, y) { const d = this._chunk(x, z)?.dak, c = this.ceiling(x, z, y); if (!d) return c; const k = this._chunk(x, z), n = CHUNK, h = d[Math.min(n - 1, z - k.z0 | 0) * n + Math.min(n - 1, x - k.x0 | 0)] / 256; return h < 127.9 && h > y + 1.7 && h < c ? h : c; }
  /** Street name ('' if none within about 28 m). */
  streetName(x, z) { const t = this._tile(x, z); if (!t) return ''; const n = TILE / STREET_CELL, k = t.street[Math.min(n - 1, Math.floor((t.z + HALF - z) / STREET_CELL)) * n + Math.floor((x - t.x + HALF) / STREET_CELL)]; return k ? t.streets[k - 1] : ''; }

  // ---- water
  /** Name of the water within 60 m ('' when there is none or it has no name), also below streets. For somebody in a boat this says more than streetName. */
  waterName(x, z) { return this.net.nearest(x, z, NET.BOAT, 60)?.edge.name ?? ''; }
  /** Water surface height (m NAP), also inside tunnels and under bridges; null when there is no water near. */
  waterLevel(x, z) { const t = this._tile(x, z); if (!t) return null; const n = TILE / 4, k = t.level[Math.min(n - 1, Math.floor((t.z + HALF - z) / 4)) * n + Math.floor((x - t.x + HALF) / 4)]; return k ? t.levels[k] : null; }
  _raw(x, z) { const c = this._chunk(x, z); return c ? c.surf[Math.min(CELLS - 1, (z - c.z0) / CELL | 0) * CELLS + Math.min(CELLS - 1, (x - c.x0) / CELL | 0)] : -1; }
  /** Can a small boat float here? Includes covered stretches below streets and buildings, and the water under bridges. */
  isBoatWater(x, z) { const r = this._raw(x, z); return r >= 0 && !!(r & FLAG_BOAT); }
  /** Covered = a bridge, street or building is above the water. */
  isCovered(x, z) { const r = this._raw(x, z); return r >= 0 && ((!!(r & FLAG_WATER_BELOW) && (r & CLASS) !== SURFACE.WATER) || ((r & CLASS) === SURFACE.WATER && this.ceiling(x, z, this.waterLevel(x, z) ?? -1e9) < Infinity)); }
  /** Free height above the water; Infinity in the open. Approximate (1.2 to 2.7 m) in vaulted streams, exact under bridges. */
  headroom(x, z) { const w = this.waterLevel(x, z), r = this._raw(x, z); if (w == null || r < 0) return Infinity; const k = this.ceiling(x, z, w) - w; return (r & FLAG_WATER_BELOW) && (r & CLASS) !== SURFACE.WATER ? Math.max(1.2, Math.min(this._tin(x, z) - .45 - w, 2.7, k)) : k; }

  // ---- collision (walls are vertical and have a height range where levels cross)
  /** Collects walls and posts near a box into this.hits; feet = only what stops a body standing at that height, NaN = everything. Returns their number. */
  _gather(x0, z0, x1, z1, mask, feet) {
    let n = 0, H = this.hits; const st = ++this.stamp, all = feet !== feet, i1 = chunkI(x1) + 1, j1 = chunkJ(z0) + 1;
    for (let j = chunkJ(z1) - 1; j <= j1; j++) for (let i = chunkI(x0) - 1; i <= i1; i++) {
      const c = this._at(i, j); if (!c || !c.walls.n) continue; const k = c.walls, u0 = Math.max(0, Math.floor((x0 - c.cx - k.x0) / GRID)), u1 = Math.min(k.w - 1, Math.floor((x1 - c.cx - k.x0) / GRID)), v0 = Math.max(0, Math.floor((z0 - c.cz - k.z0) / GRID)), v1 = Math.min(k.h - 1, Math.floor((z1 - c.cz - k.z0) / GRID));
      for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) for (let p = k.start[v * k.w + u], e = k.start[v * k.w + u + 1]; p < e; p++) {
        const q = k.items[p]; if (k.mark[q] === st) continue; k.mark[q] = st; if (!(k.K[q] & mask)) continue; const lo = k.Y[q * 2], hi = k.Y[q * 2 + 1]; if (!all && !(lo < feet + HEAD && hi > feet + KNEE)) continue;
        const o = n * W, a = q * 5; if (o + W > H.length) { const big = new Float64Array(H.length * 2); big.set(H); H = this.hits = big; } H[o] = c.cx + k.P[a]; H[o + 1] = c.cz + k.P[a + 1]; H[o + 2] = c.cx + k.P[a + 2]; H[o + 3] = c.cz + k.P[a + 3]; H[o + 4] = k.P[a + 4]; H[o + 5] = k.K[q]; H[o + 6] = lo; H[o + 7] = hi; n++;
      }
    }
    return n;
  }
  _feet(x, z, y) { return y !== undefined ? y : this._chunk(x, z)?.levels ? this._pick(x, z) : NaN; }
  /** Pushes a circle out of walls. out = {x, z, hit, nx, nz}; nx,nz is the last contact normal. y = height of the feet. */
  resolveCircle(x, z, r, mask = MASK.LAND, out = {}, y) {
    const feet = this._feet(x, z, y), m = r + .7; let hit = false, nx = 0, nz = 0, gx = x, gz = z, n = this._gather(x - m, z - m, x + m, z + m, mask, feet);
    for (let it = 0; it < 4 && n; it++) {
      if (Math.abs(x - gx) > .6 || Math.abs(z - gz) > .6) { gx = x; gz = z; n = this._gather(x - m, z - m, x + m, z + m, mask, feet); }
      let best = 1e-4, bx = 0, bz = 0; const H = this.hits;
      for (let k = 0, o = 0; k < n; k++, o += W) { const dx = H[o + 2] - H[o], dz = H[o + 3] - H[o + 1], l = dx * dx + dz * dz; let t = l ? ((x - H[o]) * dx + (z - H[o + 1]) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = x - H[o] - dx * t, pz = z - H[o + 1] - dz * t, d = Math.sqrt(px * px + pz * pz), p = r + H[o + 4] - d; if (p > best) { best = p; if (d > 1e-6) { bx = px / d; bz = pz / d; } else { const q = Math.sqrt(l) || 1; bx = -dz / q; bz = dx / q; } } }
      if (!bx && !bz) break; hit = true; nx = bx; nz = bz; x += bx * best; z += bz * best;
    }
    out.x = x; out.z = z; out.hit = hit; out.nx = nx; out.nz = nz; return out;
  }
  /** Moves a circle by dx,dz with sliding; steps are shorter than the radius, so nothing tunnels through walls. */
  moveCircle(x, z, dx, dz, r, mask = MASK.LAND, out = {}, y) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * .8))); let hit = false, nx = 0, nz = 0; for (let i = 0; i < n; i++) { this.resolveCircle(x + dx / n, z + dz / n, r, mask, out, y); x = out.x; z = out.z; if (out.hit) { hit = true; nx = out.nx; nz = out.nz; } } out.hit = hit; out.nx = nx; out.nz = nz; return out; }
  /** Vehicle: capsule along the heading, total length = 2 * (half + r). Returns the corrected centre and `turn`, a small heading correction. */
  resolveCapsule(x, z, heading, half, r, mask = MASK.LAND, out = {}, y) {
    const hx = Math.sin(heading), hz = -Math.cos(heading), n = Math.max(1, Math.ceil(half / r)), t = this._t ??= {}; let px = 0, pz = 0, turn = 0, hit = false, nx = 0, nz = 0;
    for (let i = -n; i <= n; i++) { const o = half * i / n, cx = x + px + hx * o, cz = z + pz + hz * o; this.resolveCircle(cx, cz, r, mask, t, y); if (!t.hit) continue; const ax = t.x - cx, az = t.z - cz; hit = true; nx = t.nx; nz = t.nz; px += ax; pz += az; turn += (hx * az - hz * ax) * Math.sign(o) * Math.min(1, Math.abs(o) / (half * half + .5)); }
    out.x = x + px; out.z = z + pz; out.turn = Math.max(-.05, Math.min(.05, turn)); out.hit = hit; out.nx = nx; out.nz = nz; return out;
  }
  /** Fraction 0..1 along the line where it first meets a wall (1 = free). For cameras and line of sight. ya, yb = heights of the two ends (m NAP), default 1.2 m above the street. */
  raycast(x0, z0, x1, z1, mask = MASK.LAND, ya, yb = ya) {
    if (ya === undefined) ya = yb = this._feet(x0, z0) + 1.2; const flat = ya !== ya, dx = x1 - x0, dz = z1 - z0, n = Math.ceil(Math.hypot(dx, dz) / GRID) || 1; let best = 1;
    for (let i = 0; i < n && best > i / n; i++) { const ax = x0 + dx * i / n, az = z0 + dz * i / n, bx = x0 + dx * (i + 1) / n, bz = z0 + dz * (i + 1) / n, m = this._gather(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), mask, NaN), H = this.hits; for (let k = 0, o = 0; k < m; k++, o += W) { if (H[o + 4]) continue; const ex = H[o + 2] - H[o], ez = H[o + 3] - H[o + 1], q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const t = ((H[o] - x0) * ez - (H[o + 1] - z0) * ex) / q, u = ((H[o] - x0) * dz - (H[o + 1] - z0) * dx) / q; if (t < 0 || t >= best || u < 0 || u > 1) continue; const h = ya + (yb - ya) * t; if (flat || (H[o + 6] < h && H[o + 7] > h)) best = t; } }
    return best;
  }

  // ---- places of the loaded tiles (about 1.5 km around the player)
  _merged(key, make) { let v = this.cache.get(key); if (v === undefined) this.cache.set(key, v = make([...this.tiles.values()].map((t) => t.places).filter(Boolean))); return v; }
  /** type: 'player' | 'car' | 'bicycle' | 'scooter' | 'fatbike' | 'boat'. {x, z, heading, street?, y?} */
  spawns(type) { return this._merged(`s ${type}`, (P) => P.flatMap((p) => p.spawns[type] ?? []).sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z)); }
  /** Nearest spawn point of a type. */
  nearestSpawn(type, x, z) { return this.spawns(type).reduce((b, s) => { const d = Math.hypot(s.x - x, s.z - z); return !b || d < b.d ? { ...s, d } : b; }, null); }
  /** Measured parking bays [x, z, heading], for parked cars. */
  get parkingBays() { return this._merged('p', (P) => P.flatMap((p) => p.parking)); }
  /** {id, name, x, z, y, top?, footprint?, art?} of the whole city; those of loaded tiles come with their outline. Ids: stadhuis, moriaan, jeroen-bosch, sint-jan, kunst-* ... */
  get landmarks() { return this._merged('l', (P) => { const o = P.flatMap((p) => p.landmarks), seen = new Set(o.map((l) => l.id)); for (const l of this.city?.landmarks ?? []) if (!seen.has(l.id)) o.push(l.kind === 'kunst' ? { ...l, art: true } : l); return o; }); }
  landmark(id) { return this.landmarks.find((l) => l.id === id); }
  /** Outline of the Markt as [[x, z], ...]; null when its tile is not loaded. */
  get markt() { return this.tiles.get(tileKey(0, 0))?.places?.markt ?? null; }
  inPolygon(x, z, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  /** Boat routes [{name, pts: [[x, z, covered 0|1], ...]}], centred in the measured water. */
  get boatRoutes() { return this._merged('b', (P) => P.flatMap((p) => p.boat)); }
  /** All loaded edges of the path network for a mask; better: q.net.near(...), see net.js. */
  network(mask = 7) { return this.net.edges(mask); }

  // ---- things in the loaded chunks
  _each(x, z, r, cb) { for (const c of this.chunks.values()) if (x + r > c.x0 && x - r < c.x0 + CHUNK && z + r > c.z0 && z - r < c.z0 + CHUNK) cb(c); }
  /** Street-facing facade edges of chunk i,j, or [] when it is not loaded. */
  chunkFacades(i, j) { const c = this._at(i, j); return c ? this._fac(c) : []; }
  _fac(c) { if (c.list) return c.list; const f = c.f, o = c.list = []; for (let i = 0; i < f.length; i += 6) { const x0 = c.cx + f[i] / 128, z0 = c.cz + f[i + 1] / 128, x1 = c.cx + f[i + 2] / 128, z1 = c.cz + f[i + 3] / 128, w = Math.hypot(x1 - x0, z1 - z0); o.push({ x0, z0, x1, z1, width: w, nx: -(z1 - z0) / w, nz: (x1 - x0) / w, base: f[i + 4] / 128, eave: f[i + 5] / 128 }); } return o; }
  /** OSM points of interest: {id, name, cat: shop|food|service|tourism|office|landmark, kind, x, z, door?: [x, z], facing?, width?, cuisine?, terrace?}. */
  pois(x, z, r = 60) { const o = []; this._each(x, z, r, (c) => { for (const p of c.pois) if (Math.hypot(p.x - x, p.z - z) < r) o.push(p); }); return o; }
  /** Street-facing facade edges: {x0, z0, x1, z1, width, nx, nz (outward), base, eave}. For flags, banners and lights. */
  facades(x, z, r = 60) { const o = []; this._each(x, z, r + 20, (c) => { for (const f of this._fac(c)) if (Math.hypot((f.x0 + f.x1) / 2 - x, (f.z0 + f.z1) / 2 - z) < r) o.push(f); }); return o; }
  /** Posts, columns and tree trunks that you bump into: {x, z, r}. */
  posts(x, z, r = 60) { const n = this._gather(x - r, z - r, x + r, z + r, WALL.PROP, NaN), H = this.hits, o = []; for (let k = 0, i = 0; k < n; k++, i += W) if (H[i + 4]) o.push({ x: H[i], z: H[i + 1], r: H[i + 4] }); return o; }
  /** Street furniture and trees that are already drawn: {type, name, x, z, rot, size}. */
  props(x, z, r = 60) { const o = []; this._each(x, z, r, (c) => { for (const [t, X, Z, rot, size] of c.props) if (Math.hypot(X - x, Z - z) < r) o.push({ type: t, name: PROP_NAMES[t], x: X, z: Z, rot, size }); for (let i = 0; i < c.tree.length; i += 3) { const X = c.cx + c.tree[i] / 128, Z = c.cz + c.tree[i + 1] / 128; if (Math.hypot(X - x, Z - z) < r) o.push({ type: PROP.TREE, name: 'tree', x: X, z: Z, rot: 0, size: c.tree[i + 2] / 128 }); } }); return o; }
}
