// The shared picture for all signs, sheets and screens near the player (one texture of 2048 x 2048, half of that on phones) and the shared dots of the LED displays (one byte per dot).
// Every text that is needed gets a place (the one that was not used for the longest time is taken) and is drawn once; after that only when it changes. All of them together are two draw calls.
import * as THREE from 'three';
import { make, HEAD, OUT } from '../../world/materials.js';
import { LED } from './punten.js';

const N = 2048; // places in the picture: kind -> size and the top left corners
const rij = (x, y, dx, n) => Array.from({ length: n }, (_, i) => [x + i * dx, y]);
export const SOORT = {
  tijden: { w: 512, h: 724, p: [[0, 0]] }, paneel: { w: 192, h: 262, p: [...rij(512, 0, 192, 8), ...rij(512, 262, 192, 8)] },
  trein: { w: 384, h: 192, p: [...rij(512, 524, 384, 4), ...rij(0, 724, 384, 5), ...rij(0, 916, 384, 5)] }, voor: { w: 460, h: 366, p: [[0, 1108]] }, poster: { w: 220, h: 330, p: rij(460, 1108, 220, 3) },
  lijst: { w: 352, h: 224, p: [...rij(1120, 1108, 352, 2), [0, 1660]] }, naam: { w: 384, h: 56, p: [...rij(1120, 1332, 384, 2), ...rij(1120, 1388, 384, 2), ...rij(0, 1884, 384, 5), ...rij(0, 1940, 384, 5)] }, hal: { w: 512, h: 186, p: [[0, 1474]] }, groot: { w: 656, h: 400, p: [[512, 1474]] },
};
const VOEG = 2; // pixels at the edge of a place that are drawn but not shown: nothing of the neighbour shines through

export class Vel {
  constructor(renderer, laag) {
    this.r = renderer; this.s = laag ? .5 : 1; const n = N * this.s, t = this.tex = new THREE.DataTexture(null, n, n); t.source.dataReady = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = laag ? 2 : 8; t.flipY = false; t.needsUpdate = true;
    const l = this.led = new THREE.DataTexture(new Uint8Array(1024 * 512), 1024, 512, THREE.RedFormat); l.generateMipmaps = true; l.minFilter = THREE.LinearMipmapLinearFilter; l.magFilter = THREE.LinearFilter; l.unpackAlignment = 1; l.flipY = false; l.needsUpdate = true;
    this.plek = new Map(); this.klok = 0; this.doek = {}; for (const [k, d] of Object.entries(SOORT)) this.plek.set(k, d.p.map((p) => ({ p, sleutel: null, wat: null, t: 0 }))); this.plek.set('led', Array.from({ length: 28 }, (_, i) => ({ p: [(i % 7) * LED.w, Math.floor(i / 7) * LED.h], sleutel: null, wat: null, t: 0 })));
    const def = { depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 };
    this.mat = make({ ...def, uniforms: { uVel: { value: t } }, vertexShader: `attribute float aE; varying vec2 vT; varying vec3 vL; varying float vD, vE; ${HEAD} void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vT = uv; vE = aE; vL = hemi(normal.y) * .72 + uSunCol * max(dot(normal, uSun), 0.) + lamp((modelMatrix * vec4(position, 1.)).xyz + normal * .5) * .8; }`,
      fragmentShader: `uniform sampler2D uVel; varying vec2 vT; varying vec3 vL; varying float vD, vE; ${HEAD} void main(){ vec3 t = texture2D(uVel, vT).rgb; t *= t; gl_FragColor = vec4(haze(t * mix(vL, vec3(1.12), vE), vD), 1.); ${OUT} }` });
    this.ledmat = make({ ...def, uniforms: { uLed: { value: l } }, vertexShader: 'attribute vec2 aO; varying vec2 vT; flat varying vec2 vO; varying float vD; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vT = uv; vO = aO; }',
      fragmentShader: `uniform sampler2D uLed; varying vec2 vT; flat varying vec2 vO; varying float vD; ${HEAD} void main(){ vec2 c = floor(vT); float on = texelFetch(uLed, ivec2(vO + c), 0).r, w = max(fwidth(vT.x), fwidth(vT.y)), a = on * (1. - smoothstep(.5 - clamp(w, .05, .45), .5, length(vT - c - .5))); a = mix(a, texture2D(uLed, (vO + vT) / vec2(1024., 512.)).r * .74, smoothstep(.5, 1.1, w)); // near by round dots, further away their mean light
      gl_FragColor = vec4(haze(vec3(.010, .011, .010) + vec3(1.25, .46, .03) * a, vD), 1.); ${OUT} }` });
  }
  /** Place for a text. sleutel = whose it is, wat = everything that is in it; teken(g, w, h) is called when that changed. May say no (null) when nothing may be drawn any more in this turn. */
  geef(soort, sleutel, wat, teken) {
    const l = this.plek.get(soort); let s = null; for (const q of l) if (q.sleutel === sleutel) { s = q; break; } if (!s) { for (const q of l) if (!s || q.t < s.t) s = q; if (s.t >= this.klok) return null; } if (s.sleutel === sleutel && s.wat === wat) { s.t = this.klok; return s; }
    if (this.beurt <= 0) { if (s.sleutel === sleutel) { s.t = this.klok; return s; } return null; } this.beurt -= soort === 'led' ? .25 : 1; s.sleutel = sleutel; s.wat = wat; s.t = this.klok; this.schrijf(soort, s, teken); return s;
  }
  schrijf(soort, s, teken) {
    const k = this.s, pos = this.pos ??= new THREE.Vector2();
    if (soort === 'led') { const d = teken(), t = new THREE.DataTexture(d, LED.w, LED.h, THREE.RedFormat); t.unpackAlignment = 1; this.r.copyTextureToTexture(t, this.led, null, pos.set(...s.p)); return; }
    const d = SOORT[soort], q = this.doek[soort] ??= (() => { const c = document.createElement('canvas'); c.width = d.w * k; c.height = d.h * k; const g = c.getContext('2d', { willReadFrequently: false }); return { c, g }; })(); q.g.setTransform(1, 0, 0, 1, 0, 0); teken(q.g, d.w * k, d.h * k); this.r.copyTextureToTexture(new THREE.Texture(q.c), this.tex, null, pos.set(s.p[0] * k, s.p[1] * k));
  }
  /** [u0, v0 (top), u1, v1 (bottom)] of a place. */
  uv(soort, s) { const d = SOORT[soort]; return s.uv ??= [(s.p[0] + VOEG) / N, (s.p[1] + VOEG) / N, (s.p[0] + d.w - VOEG) / N, (s.p[1] + d.h - VOEG) / N]; }
}

/** Loose plates in one mesh, filled again when something changes. zet(x, y, z, nx, nz, w, h, uv, extra): the middle, the side it looks to, size in metres. */
export class Platen {
  constructor(scene, mat, max, led) {
    this.max = max; this.led = led; const g = this.g = new THREE.BufferGeometry(), f = (n) => { const a = new THREE.BufferAttribute(new Float32Array(max * 4 * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.P = f(3); this.U = f(2); this.N = f(3); this.E = f(led ? 2 : 1); g.setAttribute('position', this.P); g.setAttribute('uv', this.U); g.setAttribute('normal', this.N); g.setAttribute(led ? 'aO' : 'aE', this.E);
    const I = new Uint16Array(max * 6); for (let i = 0; i < max; i++) I.set([0, 1, 2, 0, 2, 3].map((v) => v + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0); const m = this.m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); this.n = 0;
  }
  begin(x, z) { this.n = 0; this.m.position.set(this.x0 = Math.round(x), 0, this.z0 = Math.round(z)); }
  zet(x, y, z, nx, nz, w, h, uv, extra) {
    if (this.n >= this.max) return; const i = this.n++ * 4, u = nz * w / 2, v = -nx * w / 2, t = h / 2; x -= this.x0; z -= this.z0; this.P.setXYZ(i, x - u, y - t, z - v); this.P.setXYZ(i + 1, x + u, y - t, z + v); this.P.setXYZ(i + 2, x + u, y + t, z + v); this.P.setXYZ(i + 3, x - u, y + t, z - v);
    this.U.setXY(i, uv[0], uv[3]); this.U.setXY(i + 1, uv[2], uv[3]); this.U.setXY(i + 2, uv[2], uv[1]); this.U.setXY(i + 3, uv[0], uv[1]); for (let k = i; k < i + 4; k++) { this.N.setXYZ(k, nx, 0, nz); if (this.led) this.E.setXY(k, extra[0], extra[1]); else this.E.setX(k, extra); }
  }
  klaar() { for (const a of [this.P, this.U, this.N, this.E]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4 * a.itemSize); a.needsUpdate = true; } this.g.setDrawRange(0, this.n * 6); this.m.visible = this.n > 0; }
}

/** Panes of the shelters: nearly nothing, a little of the sky, rows of small white dots at eye height. For a pool. */
export const glasmat = (INSTANCE) => make({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `${INSTANCE} varying vec2 vT; varying vec3 vP, vN; varying float vD; void main(){ vec3 p = place(position); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vT = uv; vP = p + modelMatrix[3].xyz; vN = turn(normal); }`,
  fragmentShader: `varying vec2 vT; varying vec3 vP, vN; varying float vD; ${HEAD} void main(){ vec3 e = normalize(vP - cameraPosition), n = normalize(vN); float f = pow(1. - abs(dot(e, n)), 3.), w = fwidth(vT.x) * 1.2; vec2 q = vec2(mod(vT.x, .12) - .06, min(abs(vT.y - 1.42), abs(vT.y - .92))); float s = (1. - smoothstep(.017 - w, .017 + w, length(q))) * (1. - smoothstep(.02, .05, w));
    float voeg = 1. - smoothstep(.006, .006 + w, abs(mod(vT.x, 1.3) - .65)); gl_FragColor = vec4(haze(mix(mix(vec3(.30, .38, .38) * uDag, uSky * 1.1, f), vec3(.80) * uDag, max(s, voeg * .3)), vD), max(max(.13 + .45 * f, s * .85), voeg * .3)); ${OUT} }` });
