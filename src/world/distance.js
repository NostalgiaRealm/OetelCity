// What you see beyond the full-detail chunks. Per tile one of three versions: 'far' (simple houses and trees of far.ocb on a ground with the picture map.webp, minus the
// chunks that are drawn in full), 'ver' (one small mesh for the skyline, ver.ocb), or a flat piece of country where there is no tile (yet). Changes are made within one
// frame and only when the new version is already in video memory, so there is never a hole.
import * as THREE from 'three';
import { HALF, NCH } from './format.js';
import { TILE, tileX, tileY, tileKey } from './heights.js';
import { farGroundMaterial } from './materials.js';

const attr = (a, n, norm = false) => new THREE.BufferAttribute(a, n, norm);
/** Frees the copy in main memory once the graphics card has it. */
export const once = (a) => a.onUpload(function () { this.array = null; });

export class Distance {
  constructor(world) { this.world = world; this.cold = []; this.warm = []; this.plain = farGroundMaterial(null); this.key = ''; this.group = new THREE.Group(); this.group.name = 'distance'; world.group.add(this.group); }
  _mesh(T, geo, mat, x, z, s, ball) { const m = new THREE.Mesh(geo, mat); m.position.set(T.info.x + x, 0, T.info.z + z); m.scale.setScalar(s); m.updateMatrix(); m.matrixAutoUpdate = false; geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, ball[0] / s, 0), ball[1] / s); m.visible = false; this.group.add(m); m.updateMatrixWorld(true); this.cold.push(m); return m; }
  _city(P, N, U, C, I, keep) { const g = new THREE.BufferGeometry(), k = keep ? (a) => a : once; g.setAttribute('aP', k(attr(P, 4))); g.setAttribute('aN', k(attr(N, 4, true))); g.setAttribute('aU', k(attr(U, 2))); g.setAttribute('aC', k(attr(C, 4, true))); g.setIndex(I); return g; }
  /** r = result of the worker's far job. */
  setFar(T, r) {
    const w = this.world, keep = !w.city.map, F = T.far = { parts: [], trees: null, ready: false, meta: r.meta, streams: r.streams };
    for (const g of r.groups) { const m = this._mesh(T, this._city(g.P, g.N, g.U, g.C, attr(g.I.slice(), 1), keep), w.mat.city, g.x, g.z, 2, g.ball); F.parts.push({ m, src: g.I, ranges: g.ranges }); }
    const q = r.ground, geo = new THREE.BufferGeometry(); geo.setAttribute('position', once(attr(q.P, 3))); geo.setAttribute('uv', once(attr(q.U, 2))); geo.setIndex(attr(q.I.slice(), 1)); F.mat = farGroundMaterial(null); const gm = this._mesh(T, geo, F.mat, 0, 0, 1, [4, HALF * 1.45]); F.parts.push({ m: gm, src: q.I, ranges: Array.from({ length: NCH * NCH }, (_, k) => [k, k * 384, 384]) });
    if (r.trees.T.length && !w.plug.replaces.has('farTrees')) { const g = w.treeInstances(r.trees.T.slice(), w.treeLow, [8, HALF * 1.45]), m = this._mesh(T, g, w.mat.tree, 0, 0, 1, [8, HALF * 1.45]); F.trees = { m, src: r.trees.T, at: r.trees.at }; }
    F.end = w.plug.add('far', T.ctx);
    F.wait = new Set([...F.parts.map((p) => p.m), ...(F.trees ? [F.trees.m] : [])]);
  }
  setMap(T, bitmap) { if (!T.far) { bitmap.close?.(); return; } const t = new THREE.Texture(bitmap); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = this.world.anis; t.needsUpdate = true; t.onUpdate = () => { bitmap.close?.(); t.onUpdate = null; }; this.world.renderer?.initTexture(t); T.far.map = t; T.far.mat.uniforms.uMap.value = t; T.far.mat.uniforms.uPlain.value = 0; }
  /** f = decoded ver.ocb: positions in 1/32 m from the middle of the tile. */
  setVer(T, f) { const s = f.streams, m = this._mesh(T, this._city(s.fP, s.fN, s.fU, s.fC, once(attr(s.fI, 1))), this.world.mat.city, 0, 0, 8, f.ball); T.ver = { m, ready: false, wait: new Set([m]) }; }
  dropFar(T) { const F = T.far; if (!F) return; F.end(); T.far = null; for (const p of [...F.parts, ...(F.trees ? [F.trees] : [])]) this._gone(p.m); F.mat.dispose(); F.map?.dispose(); if (T.show === 'far') { T.show = 'none'; this.key = ''; } }
  dropVer(T) { if (!T.ver) return; this._gone(T.ver.m); T.ver = null; if (T.show === 'ver') { T.show = 'none'; this.key = ''; } }
  _gone(m) { this.group.remove(m); m.geometry.dispose(); m.userData.gone = true; }

  /** Chunk k (local j * 8 + i) of this tile is drawn in full from now on, or no longer. */
  chunk(T, k, on) { if (!!T.mask[k] === on) return; T.mask[k] = on ? 1 : 0; T.full += on ? 1 : -1; if (T.show === 'far') this._cut(T, k); else if (T.show === 'ver' && on) this._choose(T); }
  /** Leaves out what is drawn in full; k = only what contains that chunk. */
  _cut(T, k = -1) {
    const F = T.far; for (const p of F.parts) { if (k >= 0 && !p.ranges.some((r) => r[0] === k)) continue; const ix = p.m.geometry.index; let n = 0; for (const [c, at, len] of p.ranges) if (!T.mask[c]) { ix.array.set(p.src.subarray(at, at + len), n); n += len; } p.m.geometry.setDrawRange(0, n); if (n) { ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true; } p.m.visible = n > 0; }
    if (F.trees) { const { m, src, at } = F.trees, b = m.geometry.attributes.aI.data; let n = 0; for (let c = 0; c < NCH * NCH; c++) if (!T.mask[c]) { b.array.set(src.subarray(at[c] * 6, at[c + 1] * 6), n * 6); n += at[c + 1] - at[c]; } m.geometry.instanceCount = n; if (n) { b.clearUpdateRanges(); b.addUpdateRange(0, n * 6); b.needsUpdate = true; } m.visible = n > 0; }
  }
  _choose(T) {
    const R = this.world.R, far = T.far?.ready && (T.far.map || T.noMap), ver = T.ver?.ready && !T.full, near = T.d < R.far + (T.show === 'far' ? 120 : 0), show = far && (near || !ver) ? 'far' : ver ? 'ver' : 'none'; if (show === T.show) return;
    T.show = show; this.key = ''; if (T.far?.ready) { if (show === 'far') this._cut(T); else { for (const p of T.far.parts) p.m.visible = false; if (T.far.trees) T.far.trees.m.visible = false; } } if (T.ver?.ready) T.ver.m.visible = show === 'ver';
  }
  /** Once per frame, before drawing. */
  update() {
    // meshes go to the graphics card a few per frame, by drawing them once with nothing in them
    for (const m of this.warm) { m.frustumCulled = true; m.visible = false; m.geometry.setDrawRange(0, Infinity); if (m.geometry.isInstancedBufferGeometry) m.geometry.instanceCount = 0; } const done = this.warm; this.warm = [];
    if (this.world.hurry) { done.push(...this.cold); this.cold.length = 0; } // behind a loading screen: no need to spread it
    for (let n = 3; n > 0 && this.cold.length; n--) { const m = this.cold.shift(); if (m.userData.gone) continue; m.frustumCulled = false; m.visible = true; m.geometry.setDrawRange(0, 0); this.warm.push(m); }
    for (const T of this.world.tiles.values()) { for (const v of [T.far, T.ver]) if (v && !v.ready) { for (const m of done) v.wait.delete(m); v.ready = !v.wait.size; } this._choose(T); }
    this._country();
  }
  get busy() { return this.cold.length + this.warm.length > 0; }
  /** Flat country where there is no tile, or where nothing of a tile is there yet. */
  // (below the lowest ground of a tile of which some chunks are already there, so that it never covers them)
  _country() {
    if (this.key && this.world.tick % 10) return; const w = this.world, R = 5, cx = tileX(w.focus.x), cy = tileY(w.focus.z), list = []; let key = `${cx},${cy}`;
    for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const tx = cx + a, ty = cy + b, T = w.tiles.get(tileKey(tx, ty)), has = w.city.has(tx, ty); if (T?.show === 'far' || T?.show === 'ver') continue; list.push([tx, ty, has ? T?.full ? T.info.h[0] - 1.5 : 2.4 : this._level(tx, ty)]); key += `|${tx},${ty}`; }
    if (key === this.key) return; this.key = key; const P = [], I = [];
    const quad = (x0, z0, x1, z1, y) => { const o = P.length / 3; P.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (const [tx, ty, y] of list) quad(tx * TILE - HALF, -ty * TILE - HALF, tx * TILE + HALF, -ty * TILE + HALF, y);
    const x0 = (cx - R) * TILE - HALF, x1 = (cx + R) * TILE + HALF, z0 = -(cy + R) * TILE - HALF, z1 = -(cy - R) * TILE + HALF, B = 14000; quad(x0 - B, z0 - B, x1 + B, z0, 3); quad(x0 - B, z1, x1 + B, z1 + B, 3); quad(x0 - B, z0, x0, z1, 3); quad(x1, z0, x1 + B, z1, 3);
    if (this.flat) { this.group.remove(this.flat); this.flat.geometry.dispose(); }
    const g = new THREE.BufferGeometry(), ox = cx * TILE, oz = -cy * TILE; for (let i = 0; i < P.length; i += 3) { P[i] -= ox; P[i + 2] -= oz; } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.flat = new THREE.Mesh(g, this.plain); this.flat.position.set(ox, 0, oz); this.flat.frustumCulled = false; this.group.add(this.flat);
  }
  /** Height for country next to the city: the mean of the ground along the edge it touches. */
  _level(tx, ty) { let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = this.world.query.tiles.get(tileKey(tx + a, ty + b)); if (t) for (let k = 0; k < 257; k += 8) { const i = a === 1 ? 0 : a === -1 ? 256 : k, j = b === 1 ? 0 : b === -1 ? 256 : k; s += t.hgt[j * 257 + i]; n++; } } return n ? s / n - .1 : 3; }
}
