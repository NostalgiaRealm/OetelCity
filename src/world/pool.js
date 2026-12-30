// Instanced things that stand still, in thousands: lamp posts, trees, benches, signs, stops. One pool = one shape = one draw call for the whole
// loaded area. Pools hide what is behind the camera or too far away, in cells of 32 m, and can switch to a simpler shape in the distance.
//
//   const lamps = world.pool({ name: 'lamp', levels: [{ geo: lamp, to: 60 }, { geo: lampSimple, to: 240 }], mat: 'prop' });   // once, in init()
//   lamps.set(c.key, n, (i, o) => { o.x = ...; o.y = ...; o.z = ...; o.rot = ...; o.s = 1.1; o.r = .8; });                      // in load()
//   lamps.clear(c.key);                                                                                                       // in the dispose function
//
// Options: name; geo + to (m, default 1000) or levels [{ geo, to, mat? }, ...] from near to far; mat:
//   'prop'  geometry in the city format (aP, aN, aU, aC: see materials.js; make one with cityGeometry(builder), builder = Builder of furniture.js, built around 0,0,0)
//   'mesh'  ordinary three.js geometry with position, normal and color (linear, as THREE.Color gives) and no texture
//   or a material of your own: use the attributes below; materials.js exports the glsl helpers INSTANCE, HEAD and OUT.
// Per instance (o): x, y, z world metres (y = foot); rot = three.js rotation.y in radians (counter-clockwise from above; a compass heading h is rot = -h);
//   s or sx, sy, sz scale; data one free number for your shader; r, g, b tint 0..1 in sRGB (default white). With 'prop' the tint only colours
//   vertices whose aC.a is 255; with 'mesh' it colours everything.
// Attributes in the shader: iA = x, y, z (relative to the mesh), rot; iB = sx, sy, sz, data; iC = r, g, b, 1.
import * as THREE from 'three';

export const POOL_CELL = 32;
const F = 8, REBASE = 1536; // floats per instance; distance from the origin of the pools (m) at which they move along, so that float32 stays exact to under a millimetre
const ck = (x, z) => (Math.floor(x / POOL_CELL) + 4096) * 8192 + Math.floor(z / POOL_CELL) + 4096;
const O = { x: 0, y: 0, z: 0, rot: 0, s: 1, sx: 0, sy: 0, sz: 0, data: 0, r: 1, g: 1, b: 1 };

/** City-format geometry (aP, aN, aU, aC, index) from a Builder that was made with centre 0,0. */
export function cityGeometry(b) {
  const g = new THREE.BufferGeometry(), at = (a, n, norm) => new THREE.BufferAttribute(a, n, norm);
  g.setAttribute('aP', at(Int16Array.from(b.P), 4)); g.setAttribute('aN', at(Int8Array.from(b.N), 4, true)); g.setAttribute('aU', at(Int16Array.from(b.U), 2)); g.setAttribute('aC', at(Uint8Array.from(b.C), 4, true)); g.setIndex(b.I); return g;
}
const topOf = (g) => { let t = .5; const p = g.attributes.position, q = g.attributes.aP; if (p) for (let i = 0; i < p.count; i++) t = Math.max(t, p.getY(i)); else if (q) for (let i = 1; i < q.array.length; i += 4) t = Math.max(t, q.array[i] / 256); return t; };

class Pool {
  constructor(owner, o) {
    this.owner = owner; this.name = o.name ?? 'pool'; this.blocks = new Map(); this.cells = new Map(); this.dirty = true; this.sig = -1; this.top = 0;
    this.levels = (o.levels ?? [{ geo: o.geo, to: o.to ?? 1000 }]).map((l) => {
      const g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(l.geo.attributes)) g.setAttribute(k, a); g.setIndex(l.geo.index); if (!g.attributes.position) g.setAttribute('position', Object.values(l.geo.attributes)[0]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); g.instanceCount = 0;
      const m = new THREE.Mesh(g, owner.material(l.mat ?? o.mat ?? 'prop')); m.name = `pool ${this.name}`; m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; m.renderOrder = o.order ?? 0; owner.group.add(m); this.top = Math.max(this.top, topOf(l.geo));
      return { m, g, to: l.to ?? 1000, cap: 0, n: 0, f: null, c: null };
    });
  }
  /** Puts n instances under a key (usually c.key), replacing what was there. fill(i, o) writes one instance to o. */
  set(key, n, fill) {
    this.clear(key); if (!n) return; const at = new Map(), { ox, oz } = this.owner, all = new Float32Array(n * F), col = new Uint8Array(n * 4), where = new Float64Array(n);
    for (let i = 0, k = 0; i < n; i++, k += F) {
      O.x = O.y = O.z = O.rot = O.sx = O.sy = O.sz = O.data = 0; O.s = O.r = O.g = O.b = 1; fill(i, O); const c = where[i] = ck(O.x, O.z); let e = at.get(c); if (!e) at.set(c, e = { n: 0, lo: 1e9, hi: -1e9 }); e.n++;
      const sy = O.sy || O.s; if (O.y < e.lo) e.lo = O.y; if (O.y + this.top * sy > e.hi) e.hi = O.y + this.top * sy;
      all[k] = O.x - ox; all[k + 1] = O.y; all[k + 2] = O.z - oz; all[k + 3] = O.rot; all[k + 4] = O.sx || O.s; all[k + 5] = sy; all[k + 6] = O.sz || O.s; all[k + 7] = O.data; col[i * 4] = O.r * 255 + .5; col[i * 4 + 1] = O.g * 255 + .5; col[i * 4 + 2] = O.b * 255 + .5; col[i * 4 + 3] = 255;
    }
    const mine = []; for (const [c, e] of at) { const b = { c, n: 0, f: new Float32Array(e.n * F), q: new Uint8Array(e.n * 4), lo: e.lo, hi: e.hi }; e.b = b; mine.push(b); }
    for (let i = 0; i < n; i++) { const b = at.get(where[i]).b; b.f.set(all.subarray(i * F, i * F + F), b.n * F); b.q.set(col.subarray(i * 4, i * 4 + 4), b.n * 4); b.n++; }
    for (const b of mine) { let l = this.cells.get(b.c); if (!l) this.cells.set(b.c, l = []); l.push(b); this.owner.use(b); } this.blocks.set(key, mine); this.dirty = true;
  }
  clear(key) { const mine = this.blocks.get(key); if (!mine) return; for (const b of mine) { const l = this.cells.get(b.c), k = l.indexOf(b); l.splice(k, 1); if (!l.length) this.cells.delete(b.c); this.owner.drop(b); } this.blocks.delete(key); this.dirty = true; }
  _rebase(dx, dz) { for (const mine of this.blocks.values()) for (const b of mine) for (let k = 0; k < b.f.length; k += F) { b.f[k] += dx; b.f[k + 2] += dz; } this.dirty = true; }
  _update(seen) {
    let sig = 17; const L = this.levels, pick = this.picked ??= []; pick.length = 0; for (const l of L) l.n = 0;
    for (let i = 0; i < seen.length; i++) { const e = seen[i], l = this.cells.get(e.k); if (!l) continue; let v = 0; while (v < L.length && e.d >= L[v].to) v++; if (v === L.length) continue; for (const b of l) { pick.push(b, L[v]); L[v].n += b.n; } let h = Math.imul(e.id * 8 + v, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); sig = (sig + (h ^ h >>> 13)) | 0; }
    if (!this.dirty && sig === this.sig) return; this.dirty = false; this.sig = sig;
    for (const l of L) { if (l.n > l.cap) this._grow(l); l.o = 0; }
    for (let i = 0; i < pick.length; i += 2) { const b = pick[i], l = pick[i + 1]; l.f.array.set(b.f, l.o * F); l.c.array.set(b.q, l.o * 4); l.o += b.n; }
    for (const l of L) { l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (!l.n) continue; for (const [a, k] of [[l.f, F], [l.c, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, l.n * k); a.needsUpdate = true; } if (l.m.position.x !== this.owner.ox || l.m.position.z !== this.owner.oz) { l.m.position.set(this.owner.ox, 0, this.owner.oz); l.m.updateMatrix(); l.m.updateMatrixWorld(true); } }
  }
  _grow(l) { // new buffers; the shape keeps its own
    l.cap = Math.max(64, Math.ceil(l.n * 1.4)); const old = l.g, g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(old.attributes)) if (!/^i[ABC]$/.test(k)) g.setAttribute(k, a); g.setIndex(old.index); g.boundingSphere = old.boundingSphere;
    l.f = new THREE.InstancedInterleavedBuffer(new Float32Array(l.cap * F), F); l.c = new THREE.InstancedBufferAttribute(new Uint8Array(l.cap * 4), 4, true); l.f.setUsage(THREE.DynamicDrawUsage); l.c.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', new THREE.InterleavedBufferAttribute(l.f, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(l.f, 4, 4)); g.setAttribute('iC', l.c); l.m.geometry = l.g = g; if (old.attributes.iA) { for (const k of Object.keys(old.attributes)) if (!/^i[ABC]$/.test(k)) old.deleteAttribute(k); old.setIndex(null); old.dispose(); }
  }
  get count() { let n = 0; for (const m of this.blocks.values()) for (const b of m) n += b.n; return n; }
  dispose() { for (const k of [...this.blocks.keys()]) this.clear(k); for (const l of this.levels) { this.owner.group.remove(l.m); l.g.dispose(); } this.owner.list.delete(this); }
}

/** All pools together; owned by the world, updated once per drawn frame. */
export class Pools {
  constructor(group, material) { this.group = group; this.material = material; this.list = new Set(); this.cells = new Map(); this.seen = []; this.ox = this.oz = 0; this.id = 1; this.last = new THREE.Vector3(1e9, 0, 0); this.dir = new THREE.Vector3(); this.now = new THREE.Vector3(); this.P = new THREE.Matrix4(); this.fr = new THREE.Frustum(); this.box = new THREE.Box3(); this.aspect = 0; }
  make(o) { const p = new Pool(this, o); this.list.add(p); return p; }
  use(b) { let e = this.cells.get(b.c); if (!e) { const x = Math.floor(b.c / 8192) - 4096, z = b.c % 8192 - 4096; this.cells.set(b.c, e = { k: b.c, id: this.id++, x: x * POOL_CELL, z: z * POOL_CELL, lo: 1e9, hi: -1e9, n: 0, d: 0 }); } e.n++; e.lo = Math.min(e.lo, b.lo); e.hi = Math.max(e.hi, b.hi); this.fresh = true; }
  drop(b) { const e = this.cells.get(b.c); if (e && !--e.n) this.cells.delete(b.c); this.fresh = true; }
  update(camera) {
    if (!this.list.size) return; const p = camera.position; camera.getWorldDirection(this.now);
    if (Math.abs(p.x - this.ox) > REBASE || Math.abs(p.z - this.oz) > REBASE) { const x = Math.round(p.x / 256) * 256, z = Math.round(p.z / 256) * 256; for (const l of this.list) l._rebase(this.ox - x, this.oz - z); this.ox = x; this.oz = z; this.fresh = true; }
    if (!this.fresh && camera.aspect === this.aspect && this.last.distanceToSquared(p) < 9 && this.dir.dot(this.now) > .9962) return; // moved less than 3 m and turned less than 5 degrees: what is ready is enough, the margins below cover it
    this.fresh = false; this.last.copy(p); this.dir.copy(this.now); this.aspect = camera.aspect; camera.updateMatrixWorld();
    const E = this.P.copy(camera.projectionMatrix).elements; for (const k of [0, 5]) E[k] = 1 / Math.tan(Math.min(1.5, Math.atan(1 / E[k]) + .12)); this.fr.setFromProjectionMatrix(this.P.multiply(camera.matrixWorldInverse)); const S = this.seen; S.length = 0;
    for (const e of this.cells.values()) { this.box.min.set(e.x - 5, e.lo - 3, e.z - 5); this.box.max.set(e.x + POOL_CELL + 5, e.hi + 3, e.z + POOL_CELL + 5); if (!this.fr.intersectsBox(this.box)) continue; const dx = Math.max(e.x - p.x, 0, p.x - e.x - POOL_CELL), dz = Math.max(e.z - p.z, 0, p.z - e.z - POOL_CELL), dy = Math.max(e.lo - p.y, 0, p.y - e.hi); e.d = Math.hypot(dx, dy, dz); S.push(e); }
    S.sort((a, b) => a.d - b.d); // near ones first: less overdraw
    for (const l of this.list) l._update(S);
  }
}
