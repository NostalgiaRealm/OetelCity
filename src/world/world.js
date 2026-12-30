// Streams the city around the player and owns all its meshes.
//   tiles   1024 m: heights, streets, path network, spawns and places within R.data metres; simple versions for the distance (distance.js)
//   chunks  128 m: everything in full detail within R.near metres, with walls and surfaces for the queries. The ring follows the player and does not care about tile borders
// All downloading and unpacking happens in the worker. A list of what is needed is made a few times per second, most urgent first, looking ahead in the direction of
// travel; what is no longer needed is broken off. At most one chunk per frame is put on screen, so there are no hitches.
//
// For the game (engine.world):
//   setFocus(x, z)            call every frame with the place of the player
//   onChunk(cb)               cb('load' | 'unload', i, j) chunk numbers in the whole city; chunkBounds(i, j) gives { x0, x1, z0, z1 }. Returns a function that stops it
//   onTile(cb)                cb('load' | 'unload', t) t = the tile as parts get it (parts.js): t.places, t.x, t.z ...
//   jump(x, z)                go somewhere far away: call it once, keep calling setFocus, wait for ringReady()
//   ringReady(r = 45, x, z)   is everything within r metres of the focus (or x, z) there: ground, walls, houses? progress(r, x, z) = how much of it, 0..1
//   viewReady(x, z)           is there also something to see in the distance?
//   city                      the whole city: neighbourhoods, search list, map pictures (city.js); query: heights, surfaces, walls, places (query.js); query.net: paths (net.js)
//   start                     { x, z, heading } where a new game begins
//   settled()                 nothing left to load or draw for the first time (for tools)
// For parts: pool(), show(), seen() and more, see parts.js.
import * as THREE from 'three';
import { HALF, CHUNK } from './format.js';
import { chunkI, chunkJ, chunkKey, chunkX, chunkZ, tileKey } from './heights.js';
import { City } from './city.js';
import { WorldQuery } from './query.js';
import { env, cityMaterial, groundMaterial, waterMaterial, treeMaterial, signMaterial, skyMaterial, propMaterial, meshMaterial } from './materials.js';
import { Lamplicht } from './licht.js';
import { Layers } from './layers.js';
import { drawSigns } from './signs.js';
import { Distance, once } from './distance.js';
import { Plug } from './plug.js';
import { Pools } from './pool.js';

/** Metres by quality: near = full detail, far = simple houses, ver = skyline, data = heights, network, places. jobs = downloads at a time, map = pixels of the ground picture of a tile. */
export const RANGE = {
  low: { near: 110, far: 380, ver: 1300, data: 1000, jobs: 3, map: 512 },
  medium: { near: 170, far: 620, ver: 1900, data: 1300, jobs: 4, map: 1024 },
  high: { near: 260, far: 900, ver: 2600, data: 1500, jobs: 6, map: 1024 },
};
const KEEP = 40, KEEP_TILE = 250, AHEAD = 3; // what is loaded stays this much longer (m); seconds to look ahead
const attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class World {
  /** @param {{root?: string, maxAnisotropy?: number, camera, renderer, quality}} o */
  constructor(scene, o = {}) {
    this.camera = o.camera ?? new THREE.PerspectiveCamera(); this.renderer = o.renderer; this.quality = o.quality ?? 'high'; this.time = 0; this.R = { ...RANGE[this.quality] }; this.near = this.R.near;
    this.scene = scene; this.root = o.root ?? import.meta.env.BASE_URL; this.anis = o.maxAnisotropy ?? 4; this.query = new WorldQuery(); this.city = null; this.group = new THREE.Group(); this.group.name = 'world'; scene.add(this.group);
    this.focus = { x: 0, z: 0 }; this.ahead = { x: 0, z: 0 }; this.vx = this.vz = 0; this.lx = this.lz = NaN; this.hurry = false; this.tick = 0; this.due = true; this.open = 0; this.failed = 0; this.bytes = 0;
    this.tiles = new Map(); this.chunks = new Map(); this.loading = new Map(); this.fails = new Map(); this.ready = []; this.jobs = new Map(); this.nextId = 1; this.listeners = new Set(); this.tileListeners = new Set();
    this.mat = { city: cityMaterial(), water: waterMaterial(), tree: treeMaterial(), prop: propMaterial(), mesh: meshMaterial() }; this.pools = new Pools(this.group, (m) => typeof m === 'string' ? this.mat[m] : m); this.licht = new Lamplicht(this.renderer, this.quality === 'low'); this.plug = new Plug(this); this.distance = new Distance(this); this.eye = new THREE.Frustum(); this.ball = new THREE.Sphere(); this.pv = new THREE.Matrix4();
    this.worker = this._worker();
  }
  _worker() {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { if (data.wacht) { this.onWait?.(data.wacht); return; } const j = this.jobs.get(data.id); this.jobs.delete(data.id); if (j) data.error ? j.no(new Error(data.error)) : j.ok(data.ok); };
    w.onerror = (e) => { for (const [id, j] of this.jobs) if (j.w === w) { this.jobs.delete(id); j.no(new Error(e.message || 'worker failed')); } }; return w;
  }
  _job(job, args, w = this.worker) { const id = this.nextId++; if (args?.url) args.url = new URL(args.url, location.href).href; const p = new Promise((ok, no) => { this.jobs.set(id, { ok, no, w }); w.postMessage({ id, job, args }); }); p.stop = () => w.postMessage({ abort: id }); return p; }

  // ---- start
  /** Loads the ring around the focus (default: the first spawn point of the city); the rest follows while playing. onProgress(0..1). */
  async init(focus, onProgress = () => {}) {
    let n = 0; const step = () => onProgress(Math.min(.98, ++n / 14)); this.hurry = this.starting = true; this.layers = new Layers(this.renderer, this.anis, this.quality === 'low');
    this.city = this.query.city = await City.open(this.root); this.city.load = (f) => this._job('file', { url: this.city.base + f }); step(); this._sky(); this._treeBase();
    let at = focus ?? this.city.spawns[0]; if (!at) { this.setFocus(0, 0); await this._until(() => this.query.hasTile(0, 0)); at = this.query.spawns('player')[0] ?? { x: 0, z: 0 }; }
    this.start = at; this.setFocus(at.x, at.z); this.plug.start(); let end = 0; await this._until(() => { this.layers.step(10); if (!this.layers.ready || !this.ringReady()) return false; end ||= performance.now() + 5000; return performance.now() > end || [...this.tiles.values()].every((T) => T.d > 150 || T.show === 'far'); }, step); this.plug.flush(); this.hurry = this.starting = false; this.update(0);
  }
  /** Loads without a running game loop until ok() is true. */
  async _until(ok, step) { let was = this.chunks.size; while (!ok()) { this._work(); this.distance.update(); for (; was < this.chunks.size; was++) step?.(); if (this.failed > 5) throw new Error('the city does not load'); await sleep(8); } }
  _sky() { const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), skyMaterial()); sky.frustumCulled = false; sky.renderOrder = 10; /* last, at the far plane: only visible sky pixels are shaded */ this.group.add(sky); }

  // ---- where things are
  /** Tell the world where the player is (call every frame). */
  setFocus(x, z) { this.focus.x = x; this.focus.z = z; }
  /** Going somewhere far away: load the new place first and as fast as possible, until its ring is there. */
  jump(x, z) { this.setFocus(x, z); this.lx = NaN; this.vx = this.vz = 0; this.hurry = this.due = true; }
  onChunk(cb) { this.listeners.add(cb); for (const c of this.chunks.values()) cb('load', c.i, c.j); return () => this.listeners.delete(cb); }
  onTile(cb) { this.tileListeners.add(cb); for (const T of this.tiles.values()) if (T.ctx) cb('load', T.ctx); return () => this.tileListeners.delete(cb); }
  /** Id of the tile (key in query.tiles) that holds chunk i,j. */
  tileOf(i, j) { return tileKey(i >> 3, j >> 3); }
  /** Chunk bounds in world coordinates. */
  chunkBounds(i, j) { const x = chunkX(i), z = chunkZ(j), h = CHUNK / 2; return { x0: x - h, x1: x + h, z0: z - h, z1: z + h }; }
  _dist(i, j, p) { return Math.hypot(Math.max(Math.abs(p.x - chunkX(i)) - CHUNK / 2, 0), Math.max(Math.abs(p.z - chunkZ(j)) - CHUNK / 2, 0)); }
  _tileDist(t, p) { return Math.hypot(Math.max(Math.abs(p.x - t.x) - HALF, 0), Math.max(Math.abs(p.z - t.z) - HALF, 0)); }
  _each(p, r, cb) { for (let j = chunkJ(p.z + r); j <= chunkJ(p.z - r); j++) for (let i = chunkI(p.x - r); i <= chunkI(p.x + r); i++) { const d = this._dist(i, j, p); if (d < r && this.city.has(i >> 3, j >> 3)) cb(i, j, d); } }
  ringReady(r = 45, x = this.focus.x, z = this.focus.z) { return this.progress(r, x, z) === 1; }
  /** How much of that ring is there, 0..1. */
  progress(r = 45, x = this.focus.x, z = this.focus.z) { let n = 0, all = 0; this._each({ x, z }, r, (i, j) => { all++; if (this.chunks.has(chunkKey(i, j))) n++; }); return all ? n / all : 1; }
  /** Is there something to see in every direction, up to r metres? For the end of a loading screen. */
  viewReady(x = this.focus.x, z = this.focus.z, r = 220) { for (const t of this.city.tiles.values()) if (this._tileDist(t, { x, z }) < r) { const T = this.tiles.get(t.id); if (!T || (T.show === 'none' && T.full < 64)) return false; } return this.ringReady(Math.min(r, this.R.near * .6), x, z); }
  settled() { return !this.due && !this.open && !this.loading.size && !this.ready.length && !this.distance.busy && !this.plug.queue.length && !this.query.net.busy.length; }

  // ---- loading
  /** Makes the list of what is needed now, starts the most urgent, breaks off what is no longer needed and lets go of what is far behind. */
  _plan() {
    this.due = false; const F = this.focus, A = this.ahead, R = this.R, want = [], now = performance.now(), key = (k, id) => k + id;
    for (const info of this.city.tiles.values()) {
      const d = this._tileDist(info, F), e = Math.min(d, this._tileDist(info, A)); let T = this.tiles.get(info.id);
      if (!T) { if (e > Math.max(R.data, R.ver)) continue; this.tiles.set(info.id, T = { id: info.id, info, d, data: false, ctx: null, far: null, ver: null, noVer: info.files.ver === 0 || (this.city.version === 'world'), noMap: false, mask: new Uint8Array(64), full: 0, show: 'none', end: null }); }
      T.d = d; T.e = e; const far = T.noVer ? Math.max(R.far, Math.min(R.ver, 1500)) : R.far;
      if (!T.data) { if (e < Math.max(R.data, far)) want.push({ key: key('t', T.id), pri: e * .2, job: 'tile', args: { url: `${info.url}`, id: T.id, x: info.x, z: info.z }, done: (r) => this._data(T, r), keep: () => T.e < R.data + KEEP_TILE }); }
      else if (e > Math.max(R.data, far) + KEEP_TILE && !T.full) this._dropData(T);
      if (T.data && e < far) { if (!T.far) want.push({ key: key('f', T.id), pri: 100 + e * .5, job: 'far', args: { url: `${info.url}far.ocb`, id: T.id }, done: (r) => { if (this.tiles.get(T.id) === T) this.distance.setFar(T, r); }, keep: () => T.e < far + KEEP_TILE }); else if (!T.far.map && !T.noMap) want.push({ key: key('m', T.id), pri: 105 + e * .5, job: 'map', args: { url: `${info.url}map.webp`, size: R.map }, done: (r) => this.distance.setMap(T, r.bitmap), fail: () => { T.noMap = true; }, keep: () => !!T.far }); }
      else if (T.far && e > far + KEEP_TILE) this.distance.dropFar(T);
      if (!T.noVer && e < R.ver) { if (!T.ver) want.push({ key: key('v', T.id), pri: 260 + e * .5, job: 'ver', args: { url: `${info.url}ver.ocb` }, done: (r) => { if (this.tiles.get(T.id) === T) this.distance.setVer(T, r); }, fail: () => { T.noVer = this.due = true; }, keep: () => T.e < R.ver + KEEP_TILE }); }
      else if (T.ver && e > R.ver + KEEP_TILE) this.distance.dropVer(T);
      if (e > Math.max(R.data, R.ver) + KEEP_TILE + 50 && !T.data && !T.far && !T.ver) this.tiles.delete(T.id);
    }
    const seen = new Set(), chunk = (i, j, d) => { const k = chunkKey(i, j); if (seen.has(k)) return; seen.add(k); if (this.chunks.has(k) || this.ready.some((f) => f.key === k)) return; const T = this.tiles.get(tileKey(i >> 3, j >> 3)); if (!T?.data) return; const li = i & 7, lj = j & 7; want.push({ key: key('c', k), pri: d, job: 'chunk', args: { url: `${T.info.url}c/${li}_${lj}.ocb`, id: T.id, i, j }, done: (f) => { f.key = k; f.T = T; this.bytes += T.info.chunks?.[lj * 8 + li] ?? 0; this.ready.push(f); }, keep: () => this._wanted(i, j) }); };
    this._each(F, R.near, chunk); if (A.x !== F.x || A.z !== F.z) this._each(A, R.near * .8, (i, j, d) => chunk(i, j, d + 40));
    for (const L of this.loading.values()) if (!L.keep()) L.stop();
    want.sort((a, b) => a.pri - b.pri); let free = R.jobs + (this.hurry ? 2 : 0) - this.loading.size; this.open = 0;
    for (const w of want) { if (this.loading.has(w.key)) continue; const f = this.fails.get(w.key); if (f?.at > now) continue; this.open++; if (free > 0 && !(w.pri > 250 && free < 2 && this.loading.size)) { free--; this.open--; this._load(w); } }
    this.failed = 0; for (const [k, f] of this.fails) if (f.at < now - 60000) this.fails.delete(k); else if (k[0] === 't' || k[0] === 'c') this.failed += f.n;
    if (this.failed > 2) this._stale(now);
  }
  /** Files do not come any more. Perhaps a newer city has replaced this one while the page was open: asks at most once a minute, main.js decides what to do. */
  async _stale(now) { if (now < (this.askAgain ?? 0) || !this.city.newest) return; this.askAgain = now + 60000; const v = await this.city.newest(); if (v && v !== this.city.version) this.onStale?.(v); }
  _wanted(i, j) { const r = this.near + KEEP; return this._dist(i, j, this.focus) < r || this._dist(i, j, this.ahead) < r; }
  _load(w) {
    const p = this._job(w.job, w.args); this.loading.set(w.key, { stop: p.stop, keep: w.keep });
    p.then((r) => { this.loading.delete(w.key); this.fails.delete(w.key); this.due = true; w.done(r); }, (e) => { this.loading.delete(w.key); this.due = true; if (e.message === 'aborted') return; const n = (this.fails.get(w.key)?.n ?? 0) + 1; this.fails.set(w.key, { n, at: performance.now() + Math.min(30000, 1500 * 2 ** n) }); if (w.fail) w.fail(e); console.warn(`${w.job} ${w.args.url}:`, e.message); }).catch((e) => console.error(`${w.job} ${w.key}:`, e));
  }
  /** Heights, streets, network and places of a tile have arrived. */
  _data(T, r) {
    if (this.tiles.get(T.id) !== T || T.data) return; T.data = true; const { info } = T, g = new THREE.Group(); g.name = `tile ${info.key}`; g.position.set(info.x, 0, info.z); this.group.add(g); g.updateMatrixWorld(true);
    this.query.setTile({ id: T.id, tx: info.tx, ty: info.ty, x: info.x, z: info.z, hgt: r.hgt, street: r.street, level: r.level, streets: r.streets, levels: r.levels, places: r.places, net: r.net }, this.hurry);
    const t = T.ctx = { tx: info.tx, ty: info.ty, key: info.key, id: T.id, x: info.x, z: info.z, x0: info.x - HALF, x1: info.x + HALF, z0: info.z - HALF, z1: info.z + HALF, url: info.url, group: g, core: { meta: r.core, streams: { hgt: r.hgt, street: r.street, level: r.level } }, places: r.places, meta: r.places, get far() { return T.far && { meta: T.far.meta, streams: T.far.streams }; }, full: (i, j) => this.tileOf(i, j) === T.id && !!T.mask[(j & 7) * 8 + (i & 7)], world: this, mat: this.mat, quality: this.quality, ground: (x, z, y) => this.query.groundHeight(x, z, y) };
    T.end = this.plug.add('tile', t); for (const cb of this.tileListeners) cb('load', t);
  }
  _dropData(T) { for (const cb of this.tileListeners) cb('unload', T.ctx); T.end(); this.group.remove(T.ctx.group); T.ctx = T.end = null; T.data = false; this.query.dropTile(T.id); this.worker.postMessage({ drop: T.id }); }

  // ---- chunks
  _geo(p, s, b, extra) { const g = new THREE.BufferGeometry(); g.setAttribute('aP', once(attr(s[p + 'P'], 4))); g.setAttribute('aC', once(attr(s[p + 'C'], 4, true))); extra?.(g); g.setIndex(once(attr(s[p + 'I'], 1))); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, b[0], 0), b[1]); return g; }
  _attach(f) {
    const { i, j } = f.meta, k = f.key, s = f.streams, T = f.T, cx = chunkX(i), cz = chunkZ(j); if (this.chunks.has(k) || !T.data || !this._wanted(i, j)) { f.meta.signImage?.close(); return; }
    const g = new THREE.Group(); g.name = `chunk ${i}_${j}`; g.position.set(cx, 0, cz); const own = [], tex = [], mats = [];
    const add = (geo, mat, order = 0) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.renderOrder = order; g.add(m); own.push(geo); return m; };
    add(this._geo('b', s, f.ball.b, (q) => { q.setAttribute('aN', once(attr(s.bN, 4, true))); q.setAttribute('aU', once(attr(s.bU, 2))); }), this.mat.city, 0);
    const lt = new THREE.DataTexture(s.light, 128, 128, THREE.RGFormat); lt.magFilter = lt.minFilter = THREE.LinearFilter; lt.needsUpdate = true; tex.push(lt); const gm = groundMaterial(lt); mats.push(gm); add(this._geo('g', s, f.ball.g), gm, 1);
    if (s.wI.length) add(this._geo('w', s, f.ball.w), this.mat.water, 2);
    if (s.trees.length && !this.plug.replaces.has('trees')) { const m = add(this.treeInstances(s.trees, this.treeGeo), this.mat.tree); m.position.set(-cx, 0, -cz); m.updateMatrix(); }
    if (s.sP && !this.plug.replaces.has('signs')) { const q = new THREE.BufferGeometry(); q.setAttribute('aQ', attr(s.sP, 3)); q.setAttribute('aT', attr(s.sT, 2)); q.setAttribute('aS', attr(s.sS, 1)); q.setIndex(attr(s.sI, 1)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 110); const st = new THREE.Texture(f.meta.signImage ?? drawSigns(f.meta.signs, (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }))); st.flipY = false; st.generateMipmaps = true; st.minFilter = THREE.LinearMipmapLinearFilter; st.anisotropy = this.anis; st.needsUpdate = true; tex.push(st); const sm = signMaterial(st); mats.push(sm); add(q, sm, 1); }
    this.group.add(g); g.updateMatrixWorld(true); this.query.addChunk(f);
    const t = T.ctx, end = this.plug.add('load', { world: this, group: g, i, j, key: k, cx, cz, ...this.chunkBounds(i, j), ox: t.x, oz: t.z, meta: f.meta, streams: s, mat: this.mat, quality: this.quality, tile: t, ground: t.ground });
    this.chunks.set(k, { i, j, T, g, end: () => { end(); own.forEach((o) => o.dispose()); for (const x of tex) { x.dispose(); x.image?.close?.(); } mats.forEach((m) => m.dispose()); } }); this.distance.chunk(T, (j & 7) * 8 + (i & 7), true); for (const cb of this.listeners) cb('load', i, j);
  }
  _detach(k, c) { for (const cb of this.listeners) cb('unload', c.i, c.j); this.group.remove(c.g); c.end(); this.query.removeChunk(c.i, c.j); this.chunks.delete(k); this.distance.chunk(c.T, (c.j & 7) * 8 + (c.i & 7), false); }
  /** The part of the work that also runs without drawing: list, new chunks, old chunks, network. */
  _work() {
    if (this.due || ++this.tick % 8 === 0) this._plan();
    let n = this.hurry ? 6 : 1; while (n-- > 0 && this.ready.length) { let b = 0; for (let k = 1; k < this.ready.length; k++) if (this._dist(this.ready[k].meta.i, this.ready[k].meta.j, this.focus) < this._dist(this.ready[b].meta.i, this.ready[b].meta.j, this.focus)) b = k; this._attach(this.ready.splice(b, 1)[0]); }
    n = this.hurry ? 6 : 1; for (const [k, c] of this.chunks) if (!this._wanted(c.i, c.j)) { this._detach(k, c); if (!--n) break; }
    this.query.net.step(this.hurry ? 8 : 1); if (this.hurry && this.start && !this.starting && this.ringReady()) this.hurry = false;
  }

  // ---- for parts (parts.js)
  /** A pool draws many equal things that stand still with one draw call: see pool.js. */
  pool(o) { return this.pools.make(o); }
  /** Draws an object only when the camera is between from and to metres away. */
  show(obj, to, from) { return this.plug.show(obj, to, from); }
  /** Is a ball of radius r around x,y,z in view? (state of this frame) */
  seen(x, z, r, y = 6) { this.ball.center.set(x, y, z); this.ball.radius = r; return this.eye.intersectsSphere(this.ball); }

  /** Call once per rendered frame, after the camera has moved. */
  update(dt) {
    env.uTime.value += dt; this.time += dt; const cam = this.camera, F = this.focus; cam.updateMatrixWorld(); this.eye.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (dt > 0) { const x = (F.x - this.lx) / dt, z = (F.z - this.lz) / dt, v = Math.hypot(x, z), a = Math.min(1, dt * 3); if (v < 70) { this.vx += (x - this.vx) * a; this.vz += (z - this.vz) * a; } else this.vx = this.vz = 0; this.lx = F.x; this.lz = F.z; const w = Math.hypot(this.vx, this.vz), s = w > 1.5 ? AHEAD : 0; this.ahead.x = F.x + this.vx * s; this.ahead.z = F.z + this.vz * s; }
    this._work(); this.plug.update(dt); this.pools.update(cam); this.distance.update(); this.licht.update(cam);
  }

  _treeBase() { // trunk and four leaf clumps, unit height
    const mk = (lo) => { const P = [], N = [], C = [], put = (g, x, y, z, sx, sy, col, leaf) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), w = leaf ? 1 + .16 * Math.sin(v.x * 7 + x * 40) * Math.cos(v.z * 6 + v.y * 5) : 1; P.push(x + v.x * sx * w, y + v.y * sy * w, z + v.z * sx * w); const q = leaf ? v.clone().normalize() : new THREE.Vector3(v.x, 0, v.z).normalize(); N.push(q.x, q.y, q.z); C.push(...col, leaf ? 255 : 0); } };
      put(new THREE.CylinderGeometry(.013, .024, .5, lo ? 3 : 6, 1, true), 0, .25, 0, 1, 1, [104, 88, 70], false); const green = [98, 124, 62], d = lo ? 0 : 1; put(new THREE.IcosahedronGeometry(1, d), 0, .69, 0, .26, .30, green, true); if (!lo) { put(new THREE.IcosahedronGeometry(1, 1), .14, .59, .06, .18, .16, [90, 116, 58], true); put(new THREE.IcosahedronGeometry(1, 1), -.12, .62, -.1, .19, .17, [106, 132, 66], true); put(new THREE.IcosahedronGeometry(1, 0), -.04, .56, .15, .16, .13, [86, 110, 56], true); }
      return { position0: attr(new Float32Array(P), 3), normal0: attr(new Float32Array(N), 3), aC: attr(new Uint8Array(C), 4, true) }; }; this.treeGeo = mk(false); this.treeLow = mk(true); }
  /** T: x, y, z, height, rotation, tint per tree. ball: [height, radius] of the whole group around its origin, otherwise it is computed. */
  treeInstances(T, base, ball) { const g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(base)) g.setAttribute(k, a); const b = new THREE.InstancedInterleavedBuffer(T, 6); g.setAttribute('aI', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('aJ', new THREE.InterleavedBufferAttribute(b, 2, 4)); g.setAttribute('position', base.position0); g.instanceCount = T.length / 6; if (ball) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, ball[0], 0), ball[1]); else { const bx = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < T.length; i += 6) bx.expandByPoint(v.set(T[i], T[i + 1] + T[i + 3] / 2, T[i + 2])); g.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 12; } return g; }
  /** Tiles whose distant buildings are there (tools/smoke.mjs waits for it). */
  get far() { return [...this.tiles.values()].filter((T) => T.far); }
  stats() { let v = 0; for (const T of this.tiles.values()) if (T.ver) v++; return { chunks: this.chunks.size, pending: this.loading.size, open: this.open, tiles: this.query.tiles.size, far: [...this.tiles.values()].filter((T) => T.far).length, ver: v, chunkBytes: this.bytes }; }
  dispose() { this.worker.terminate(); for (const [k, c] of [...this.chunks]) this._detach(k, c); this.scene.remove(this.group); }
}
