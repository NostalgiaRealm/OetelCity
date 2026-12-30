// The texture array of the city: drawn in a few workers and handed to the graphics card a few layers at a time, so that the page never freezes. 256 px per layer, 128 px on
// phones (a quarter of the memory). A phone holds at least 256 layers (WebGL2); format.js warns when there are more.
import * as THREE from 'three';
import { LAYERS } from './format.js';
import { SIZE } from './textures.js';
import { env } from './materials.js';

export class Layers {
  constructor(renderer, anisotropy, low) {
    const S = low ? 128 : 256; this.renderer = renderer; this.queue = []; this.left = LAYERS; this.failed = null; this.at = new THREE.Vector3();
    const t = this.texture = new THREE.DataArrayTexture(null, S, S, LAYERS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = anisotropy;
    t.generateMipmaps = false; t.mipmaps = Array.from({ length: Math.log2(S) + 1 }, () => ({})); t.source.dataReady = false; t.needsUpdate = true; renderer.initTexture(t); env.uTex.value = t; // memory only; step() fills it
    const H = S / 2, q = this.ruiten = new THREE.DataArrayTexture(null, H, H, LAYERS); q.format = THREE.RedFormat; q.unpackAlignment = 1; q.wrapS = q.wrapT = THREE.RepeatWrapping; q.minFilter = THREE.LinearMipmapLinearFilter; q.magFilter = THREE.LinearFilter; q.anisotropy = Math.min(4, anisotropy); // window panes, for the light behind them
    q.generateMipmaps = false; q.mipmaps = Array.from({ length: Math.log2(H) + 1 }, () => ({})); q.source.dataReady = false; q.needsUpdate = true; renderer.initTexture(q); env.uRuit.value = q;
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)); this.workers = Array.from({ length: n }, (_, k) => { const w = new Worker(new URL('./texture-worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => data.noise ? this._noise(data.noise) : this.queue.push(data); w.onerror = (e) => { this.failed = new Error(e.message || 'texture worker failed'); }; w.postMessage({ size: S, noise: k === 0, layers: Array.from({ length: LAYERS }, (_, l) => l).filter((l) => l % n === k) }); return w; });
  }
  _noise(data) { const n = new THREE.DataTexture(data, SIZE, SIZE, THREE.RedFormat); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.minFilter = THREE.LinearMipmapLinearFilter; n.magFilter = THREE.LinearFilter; n.generateMipmaps = true; n.needsUpdate = true; env.uNoise.value = n; this.hasNoise = true; }
  get ready() { return !this.left && !!this.hasNoise; }
  /** Uploads layers that are finished, for at most ms milliseconds. */
  step(ms) {
    if (this.failed) throw this.failed; const end = performance.now() + ms;
    while (this.queue.length && performance.now() < end) {
      const { l, mips, ruit } = this.queue.shift(); this.at.set(0, 0, l);
      mips.forEach((data, i) => { const s = Math.sqrt(data.length / 4), t = new THREE.DataTexture(data, s, s); this.renderer.copyTextureToTexture(t, this.texture, null, this.at, 0, i); });
      ruit?.forEach((data, i) => { const s = Math.sqrt(data.length), t = new THREE.DataTexture(data, s, s, THREE.RedFormat); t.unpackAlignment = 1; this.renderer.copyTextureToTexture(t, this.ruiten, null, this.at, 0, i); }); this.left--;
    }
    if (this.ready && this.workers) { for (const w of this.workers) w.terminate(); this.workers = null; }
  }
}
