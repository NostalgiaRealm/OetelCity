// Light of the street lamps: a picture from above of the ground around the camera, drawn by the graphics card, that all shaders look up with lamp(world position) (materials.js).
//
//   world.licht.zet(key, list)   lamps that stand still: [x, y (foot), z, reach (m), r, g, b (linear)] each. world.licht.weg(key)
//   straal(x, y, z, heading, reach, r, g, b)   (exported) light that moves, such as headlights: a beam for THIS frame from x,z in compass direction `heading` (radians); y = the road. Call it every frame, before world.update.
//   donker()                     (exported) true when it is dark enough for lights
//
// Drawn again only when the camera has gone a few metres or lamps were loaded, and in every frame while beams are on. One lamp is one small square: hundreds cost next to nothing.
import * as THREE from 'three';
import { env } from './materials.js';
import { PERRONS } from './perronlampen.js';

const STAP = 16, F = 12; // metres the camera goes before the picture is drawn again; floats per light
const VEEL = 160; // beams at the same time
let nu = null;
export const donker = () => env.uLampAan.value > .15;
export const straal = (...a) => nu?._straal(...a);
export class Lamplicht {
  constructor(renderer, low) {
    this.renderer = renderer; const n = low ? 384 : 768; this.maat = low ? 384 : 768; // one metre per pixel
    this.doel = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.blok = new Map(); this.vuil = true; this.x = this.z = NaN; this.bundels = 0; this.was = 0; this.midden = { value: new THREE.Vector3() };
    const mat = new THREE.ShaderMaterial({ uniforms: { uMid: this.midden }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'attribute vec4 iP, iL, iR; uniform vec3 uMid; varying vec2 vQ; varying vec4 vL; varying float vZ; void main(){ vQ = position.xy; vL = iL; vZ = iP.y + 20.; vec2 a = iR.xy, w = iP.xz - uMid.xy + a * position.x * iP.w + vec2(-a.y, a.x) * position.y * iP.w * iR.z; gl_Position = vec4(w * uMid.z * 2., 0., 1.); }',
      fragmentShader: `varying vec2 vQ; varying vec4 vL; varying float vZ; void main(){ float d = dot(vQ, vQ), i;
        if (vL.a < .5) i = d > 1. ? 0. : pow(1. + 8. * d, -1.25) * (1. - d) * (1. - d * .3); // a lamp: the light on the ground gets weaker with the distance to it
        else { float t = vQ.x * .5 + .5, b = vQ.y / (.24 + .76 * t); i = smoothstep(0., .08, t) * pow(1. - t, 1.1) * exp(-3. * b * b) * (1. - smoothstep(.8, 1., abs(vQ.y))); } // a beam: narrow at the car, wide and weak at the end
        vec3 c = vL.rgb * i; gl_FragColor = vec4(c, (c.r + c.g + c.b) * vZ); }` });
    nu = this; this.vast = this._laag(mat); this.los = this._laag(mat); env.uLampK.value = this.doel.texture;
    this.zet('perrons', PERRONS.flatMap(([y, l]) => l.map(([x, z]) => [x, y, z, 12.5, 1.5, 1.42, 1.2])));
  }
  _laag(mat) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; this.scene.add(m); const o = { g, cap: 0, a: null, b: null }; this._ruim(o, 64); return o; }
  _ruim(o, n) { if (n <= o.cap) return; o.cap = Math.ceil(n * 1.5); const a = new Float32Array(o.cap * F); if (o.a) a.set(o.a); o.a = a; o.b = new THREE.InstancedInterleavedBuffer(a, F); o.b.setUsage(THREE.DynamicDrawUsage); ['iP', 'iL', 'iR'].forEach((k, i) => o.g.setAttribute(k, new THREE.InterleavedBufferAttribute(o.b, 4, i * 4))); }
  zet(key, lijst) { this.blok.set(key, lijst); this.vuil = true; }
  weg(key) { if (this.blok.delete(key)) this.vuil = true; }
  _straal(x, y, z, richting, reik, r, g, b) { const i = this.bundels, p = this.cam3; if (i >= VEEL || env.uLampAan.value <= 0 || (p && Math.hypot(x - p.x, z - p.z) > 220)) return; this.bundels++; const o = this.los; this._ruim(o, i + 1); const s = Math.sin(richting), c = -Math.cos(richting), h = reik / 2; o.a.set([x + s * h, y, z + c * h, h, r, g, b, 1, s, c, .46, 0], i * F); }
  /** Once per frame, before the city is drawn. */
  update(cam) {
    const aan = env.uLampAan.value, R = env.uLampR.value; R.w = aan; if (aan <= 0) { this.bundels = 0; return; } const p = this.cam3 = cam.position, ver = !(Math.hypot(p.x - this.x, p.z - this.z) < STAP); if (!ver && !this.vuil && !this.bundels && !this.was) return;
    if (ver) { this.x = Math.round(p.x); this.z = Math.round(p.z); }
    if (this.vuil) { let n = 0; for (const l of this.blok.values()) n += l.length; const o = this.vast; this._ruim(o, n); let i = 0; for (const l of this.blok.values()) for (const [x, y, z, r, a, b, c] of l) { o.a.set([x, y, z, r, a, b, c, 0, 1, 0, 1, 0], i * F); i++; } o.g.instanceCount = n; o.b.needsUpdate = true; this.vuil = false; }
    this.los.g.instanceCount = this.was = this.bundels; if (this.bundels) this.los.b.needsUpdate = true; this.bundels = 0;
    const r = this.renderer, oud = r.getRenderTarget(), al = r.getClearAlpha(), k = r.autoClear; this.midden.value.set(this.x, this.z, 1 / this.maat); R.set(this.x, this.z, 1 / this.maat, aan);
    r.setClearAlpha(0); r.autoClear = true; r.setRenderTarget(this.doel); r.render(this.scene, this.cam); r.setRenderTarget(oud); r.setClearAlpha(al); r.autoClear = k;
  }
}
