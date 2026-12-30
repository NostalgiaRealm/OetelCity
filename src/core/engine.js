// Renderer, main loop and module registry. Rendering runs as fast as the display allows; simulation runs at a fixed 60 Hz.
import * as THREE from 'three';
import { World } from '../world/world.js';
import { env } from '../world/materials.js';
import { dag } from './dag.js';

export const STEP = 1 / 60;
/** Quality presets; 'auto' picks low for touch devices. How far the city is loaded: RANGE in src/world/world.js; the haze hides where it ends. */
export const QUALITY = { low: { dpr: 2, aa: false, fog: [110, 1250], anis: 2 }, medium: { dpr: 2, aa: true, fog: [160, 1850], anis: 4 }, high: { dpr: 2, aa: true, fog: [240, 2500], anis: 8 } };

export class Engine {
  constructor({ container, quality = 'auto', autoScale = true } = {}) {
    const touch = matchMedia('(pointer: coarse)').matches; this.quality = quality === 'auto' ? (touch ? 'low' : 'high') : quality; this.q = QUALITY[this.quality];
    this.container = container; this.renderer = new THREE.WebGLRenderer({ antialias: this.q.aa, powerPreference: 'high-performance', stencil: false }); this.renderer.autoClear = true; container.prepend(this.renderer.domElement);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0xc4d6e4); this.camera = new THREE.PerspectiveCamera(62, 1, .15, this.q.fog[1] + 400); this.camera.position.set(0, 9, 0); this.scene.add(this.camera);
    // lights for ordinary three.js materials used by gameplay objects; the city shaders use env (materials.js)
    const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.position.copy(env.uSun.value).multiplyScalar(100); const lucht = new THREE.HemisphereLight(0xc6dcff, 0x8a7a66, 1.9); this.scene.add(sun, lucht); this.scene.fog = new THREE.Fog(0xc4d6e4, ...this.q.fog); env.uFogR.value.set(...this.q.fog); dag.koppel({ zon: sun, lucht, scene: this.scene }); this.dag = dag; dag.update();
    this.world = new World(this.scene, { maxAnisotropy: this.q.anis, camera: this.camera, renderer: this.renderer, quality: this.quality }); this.query = this.world.query; this.modules = []; this.time = 0; this.acc = 0; this.paused = false; this.autoScale = autoScale; this.scale = 1; this.frames = 0; this.slow = 0; this.fast = 0;
    this.resize = this.resize.bind(this); new ResizeObserver(this.resize).observe(container); this.resize();
  }
  /** module: {name, init?(engine), fixedUpdate?(dt, engine), update?(dt, alpha, engine), dispose?()}. Runs in order of registration. */
  register(module) { this.modules.push(module); return this; }
  async start(focus, onProgress) { await this.world.init(focus, onProgress); for (const m of this.modules) await m.init?.(this); this.last = performance.now(); this.renderer.setAnimationLoop((t) => this.frame(t)); }
  resize() { const w = this.container.clientWidth || innerWidth, h = this.container.clientHeight || innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.q.dpr) * this.scale); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
  frame(now) {
    const dt = Math.min(.25, Math.max(0, (now - this.last) / 1000)); this.last = now;
    if (!this.paused) { this.acc = Math.min(this.acc + dt, STEP * 8); while (this.acc >= STEP) { for (const m of this.modules) m.fixedUpdate?.(STEP, this); this.acc -= STEP; this.time += STEP; } }
    const alpha = this.acc / STEP; for (const m of this.modules) m.update?.(dt, alpha, this);
    dag.update(dt); this.world.night = dag.nacht; this.world.update(dt); this.renderer.render(this.scene, this.camera); this.frames++; if (this.autoScale) this._adapt(dt);
  }
  _adapt(dt) { // render resolution follows the frame time, between 60 % and 100 %; never touches game speed
    if (dt > 1 / 32) { this.slow++; this.fast = 0; } else if (dt < 1 / 50) { this.fast++; this.slow = Math.max(0, this.slow - 1); }
    if (this.slow > 45 && this.scale > .6) { this.scale = Math.max(.6, this.scale - .1); this.slow = 0; this.resize(); } else if (this.fast > 900 && this.scale < 1) { this.scale = Math.min(1, this.scale + .1); this.fast = 0; this.resize(); }
  }
}
