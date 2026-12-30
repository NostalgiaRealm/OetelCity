// The street lamps of the whole city as small lights in the distance: one draw call for all of them. Near the player the real lamps with their glow take over (lampen.js).
// The list (lampen.ocb, tools/stad/lampenlijst.mjs) is only fetched when it gets dark for the first time.
import * as THREE from 'three';
import { HEAD, OUT, make } from '../materials.js';
import { donker } from '../licht.js';
const BIJ = { low: 110, medium: 170, high: 260 }; // up to here the city is drawn in full detail, with its own lamps
const KLEUR = [[1, .72, .42], [1, .72, .42], [1, .72, .42], [1, .60, .28], [1, .60, .28], [1, .87, .66], [1, .87, .66]];
let bezig = false;
export const verlampen = {
  name: 'verlampen',
  update(dt, world) {
    if (bezig || !donker()) return; bezig = true; if (!world.city.meta.lampen) return; // made before this list existed
    world.city.load('lampen.ocb').then(({ meta, streams: s }) => {
      const n = meta.n, p = new Float32Array(n * 3), c = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const t = s.t[i], k = KLEUR[t] ?? KLEUR[0]; p[i * 3] = s.x[i] / 2; p[i * 3 + 1] = (s.y[i] + s.h[i]) / 10 - .1; p[i * 3 + 2] = s.z[i] / 2; for (let j = 0; j < 3; j++) c[i * 4 + j] = k[j] * 255; c[i * 4 + 3] = t === 5 || t === 6 ? 255 : t === 2 ? 210 : 160; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('iC', new THREE.BufferAttribute(c, 4, true));
      const d = BIJ[world.quality] ?? 170, m = make({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec4 iC; varying vec4 vC; ${HEAD} void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); float d = -v.z, a = smoothstep(${(d * .75).toFixed(1)}, ${(d * 1.25).toFixed(1)}, d) * (1. - smoothstep(uFogR.x, uFogR.y, d)) * uLampAan; v.z += min(1.5, d * .01); gl_Position = a > .01 ? projectionMatrix * v : vec4(2., 2., 2., 1.);
          float r = (.7 + iC.a) * 620. / max(d, 1.); gl_PointSize = clamp(r, 2., 9.); vC = vec4(iC.rgb * iC.rgb, a * clamp(r / 1.6, .35, 1.)); }`,
        fragmentShader: `varying vec4 vC; ${HEAD} void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); if (d > 1.) discard; gl_FragColor = vec4(vC.rgb * vC.a * (1. - d) * 1.25, 1.); ${OUT} }` });
      const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.name = 'verlampen'; world.group.add(o);
    }).catch((e) => console.warn('lamps in the distance:', e.message));
  },
};
