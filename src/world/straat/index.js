// Streets in the browser: the ground of a chunk gets a material in which the bricks and tiles follow the street and road paint lies on top of the road.
// Data: streams.hoek (tools/modules/straat-vlak.mjs) = direction of the pattern per half metre.
import * as THREE from 'three';
import { L, REPEATS } from '../format.js';
import { HEAD, OUT, make } from '../materials.js';

const Q = Math.PI / 4, H = Math.PI / 2;
// layer, turn of its picture against the direction of the street (radians; -1: not turned), lift (m) by which it is drawn above the road
const LAAG = [[L.KEPER, Q, 0], [L.BSSKEPER, Q, 0], [L.TEGEL, H, 0], [L.PAVER, H, 0], [L.STELCON, 0, 0], [L.GRASTEGEL, 0, 0], [L.DAMBORD, 0, .012], [L.COBBLE, 0, 0], [L.BAND, 0, .028], [L.VERF, -1, .04], [L.ROOD, -1, .02]];
const schaal = new Float32Array(32).fill(.5); REPEATS.forEach((m, k) => { schaal[k] = 1 / m; });
const soort = { value: LAAG.map((l) => new THREE.Vector3(...l)) }, uScale = { value: schaal };

const materiaal = (licht, hoek, fijn) => make({ uniforms: { uLight: { value: licht }, uHoek: { value: hoek }, uScale, uSoort: soort }, defines: { SOORTEN: LAAG.length, ...(fijn ? { FIJN: 1 } : {}) },
  vertexShader: `attribute vec4 aP, aC; uniform float uScale[32]; uniform vec3 uSoort[SOORTEN]; varying vec2 vX, vM; varying vec3 vC; varying float vD, vY; flat varying float vK, vS, vA; ${HEAD}
  void main(){ vec3 p = aP.xyz / 256.; vec4 w = modelMatrix * vec4(p, 1.), v = viewMatrix * w; vD = -v.z; vK = aP.w; vS = uScale[int(aC.a * 255. + .5)]; vA = -1.; float lift = 0.;
    for (int i = 0; i < SOORTEN; i++) if (abs(uSoort[i].x - aP.w) < .5) { vA = uSoort[i].y; lift = uSoort[i].z; }
    if (lift > 0.) v.xyz *= 1. - clamp(lift / max(cameraPosition.y - w.y, .3), 0., .06); // nearer to the eye on the same line of sight: wins from the road below it at every distance
    gl_Position = projectionMatrix * v; vX = w.xz; vY = w.y; vM = p.xz / 128. + .5; vC = aC.rgb * aC.rgb; }`,
  fragmentShader: `uniform sampler2D uLight, uHoek, uNoise; varying vec2 vX, vM; varying vec3 vC; varying float vD, vY; flat varying float vK, vS, vA; ${HEAD}
  void main(){ vec2 u = vX, dx = dFdx(vX), dy = dFdy(vX); float a = 0.;
    if (vA > -.5) { a = texture2D(uHoek, vM).r * 3.14159265 + vA; float c = cos(a), s = sin(a); mat2 R = mat2(c, -s, s, c); u = R * u; dx = R * dx; dy = R * dy; }
    vec4 t = textureGrad(uTex, vec3(u * vS, vK), dx * vS, dy * vS); vec2 l = texture2D(uLight, vM).rg; vec3 c = vC * t.rgb * 2.; if (vA > -.5) c = mix(t.rgb * t.rgb, c, t.a);
    #ifdef FIJN
      c *= .86 + .2 * texture2D(uNoise, vX * .013).r + .12 * texture2D(uNoise, vX * .091).r; // wear and dirt: no two places alike
    #endif
    c *= uSky * 1.25 * (.4 + .6 * l.g) + uSunCol * uSun.y * l.r + lamp(vec3(vX.x, vY, vX.y)); gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }` });

export const straat = {
  name: 'straat',
  load(c) {
    const m = c.group.children.find((o) => o.material?.uniforms?.uLight); if (!m) return; const d = c.streams.hoek ?? new Uint8Array(65536);
    const t = new THREE.DataTexture(d, 256, 256, THREE.RedFormat); t.unpackAlignment = 1; t.needsUpdate = true; const mat = materiaal(m.material.uniforms.uLight.value, t, c.quality !== 'low'), oud = m.material; m.material = mat;
    return () => { m.material = oud; mat.dispose(); t.dispose(); };
  },
};
