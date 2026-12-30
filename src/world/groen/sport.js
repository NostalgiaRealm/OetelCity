// Wire netting of courts, goals and ball catchers: panels in one pool. Bake: tools/modules/groen-sport.mjs (stream gaas).
import * as THREE from 'three';
import { L } from '../format.js';
import { make, HEAD, OUT, INSTANCE } from '../materials.js';

const KLEUR = [[58, 92, 68], [44, 46, 48], [236, 236, 232], [150, 154, 156]].map((k) => k.map((v) => v / 255)), S = {};
const mat = (aa) => make({ side: THREE.DoubleSide, alphaToCoverage: aa, defines: aa ? { AA: 1 } : {}, ...(aa && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
  vertexShader: `${INSTANCE} varying vec2 vU; varying vec3 vC; varying float vD; ${HEAD}
  void main(){ vec4 v = modelViewMatrix * vec4(place(position), 1.); gl_Position = projectionMatrix * v; vD = -v.z; vU = vec2((position.x + .5) * iB.x, position.y * iB.y); vC = iC.rgb * iC.rgb * (hemi(.2) * .7 + uSunCol * .45 + lamp(place(position) + modelMatrix[3].xyz) * .6); }`,
  fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vD; ${HEAD}
  void main(){ float a = clamp(texture(uTex, vec3(vU, ${L.GAAS}.), -.5).a * 1.1, 0., 1.);
    #ifdef AA
      if (a < .05) discard;
    #else
      if (a < .5) discard; a = 1.;
    #endif
    gl_FragColor = vec4(haze(vC, vD), a); ${OUT} }` });
export const sport = {
  name: 'sport',
  init(world) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); S.pool = world.pool({ name: 'gaas', mat: mat(!!world.renderer?.getContextAttributes?.()?.antialias), levels: [{ geo: g, to: world.quality === 'low' ? 70 : 150 }] }); },
  load(c) { const d = c.streams.gaas; if (!d?.length) return; S.pool.set(c.key, d.length / 7, (i, o) => { const k = i * 7, q = KLEUR[d[k + 6]]; o.x = c.cx + d[k] / 128; o.z = c.cz + d[k + 1] / 128; o.y = d[k + 2] / 64; o.rot = d[k + 3] / 1000; o.sx = d[k + 4] / 128; o.sy = d[k + 5] / 128; o.sz = 1; o.r = q[0]; o.g = q[1]; o.b = q[2]; }); return () => S.pool.clear(c.key); },
};
