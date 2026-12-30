// Wires of the overhead line: contact wire, messenger cable with droppers, feeder cables. The bake gives one record per span (tools/lib/spoor/bovenleiding.mjs, stream 'draad').
// A wire is much thinner than a pixel, so it is drawn as a ribbon of at least about one pixel that faces the camera and is as transparent as the pixel is empty: no flicker, no broken lines.
import * as THREE from 'three';
import { HEAD, OUT, make } from '../materials.js';

const KABEL = 1.35, F = 7; // messenger cable above the contact wire at a support (as in the bake); numbers per span
const maat = { value: new THREE.Vector2(960, 540) }, v2 = new THREE.Vector2(); // half the size of the picture in pixels
const mat = () => make({ uniforms: { uHalf: maat }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  // iA = start and direction, iB.x = length seen from above, iB.y = difference in height, iB.z = width in metres
  vertexShader: `attribute vec4 iA, iB; uniform vec2 uHalf; varying float vA, vS, vB, vD;
  void main(){ vec3 d = vec3(cos(iA.w) * iB.x, iB.y, -sin(iA.w) * iB.x); vec4 a = modelViewMatrix * vec4(iA.xyz, 1.), b = modelViewMatrix * vec4(iA.xyz + d, 1.); float n = -.15;
    if (a.z > n && b.z > n) { gl_Position = vec4(2., 2., 2., 1.); return; } if (a.z > n) a = mix(a, b, (a.z - n) / (a.z - b.z)); else if (b.z > n) b = mix(b, a, (b.z - n) / (b.z - a.z));
    vec4 p = projectionMatrix * a, q = projectionMatrix * b, r = position.x < .5 ? p : q; float z = position.x < .5 ? -a.z : -b.z; vec2 e = (q.xy / q.w - p.xy / p.w) * uHalf; float l = length(e); e = l > 1e-4 ? e / l : vec2(1., 0.);
    float echt = iB.z * projectionMatrix[1][1] * uHalf.y / z, w = max(echt, 1.) * .5 + .75; vB = max(echt, 1.) * .5; vS = position.y * w; vA = min(1., pow(echt, .7)) * (1. - smoothstep(150., 235., z)); vD = z;
    r.xy += vec2(-e.y, e.x) * position.y * w / uHalf * r.w; gl_Position = r; }`,
  fragmentShader: `varying float vA, vS, vB, vD; ${HEAD}
  void main(){ float a = vA * clamp(vB + .5 - abs(vS), 0., 1.); if (a < .01) discard; gl_FragColor = vec4(haze(vec3(.050, .047, .043) * (uDag + .06), vD), a); ${OUT} }` });
let pool = null;
export const draden = {
  name: 'spoor-draden',
  init(world) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); pool = world.pool({ name: 'draden', geo: g, to: world.quality === 'low' ? 120 : 235, mat: mat(), order: 5 }); },
  load(c) {
    const s = c.streams.draad; if (!s?.length || !pool) return; const laag = c.quality === 'low', D = []; // pieces: x, y, z, dx, dy, dz, width
    const stuk = (a, b, w) => D.push(a[0], a[1], a[2], b[0] - a[0], b[1] - a[1], b[2] - a[2], w);
    for (let i = 0; i < s.length; i += F) {
      const A = [c.cx + s[i] / 64, s[i + 1] / 64, c.cz + s[i + 2] / 64], B = [c.cx + s[i + 3] / 64, s[i + 4] / 64, c.cz + s[i + 5] / 64], L = Math.hypot(B[0] - A[0], B[2] - A[2]), P = (t, dy) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + dy, A[2] + (B[2] - A[2]) * t];
      if (s[i + 6] === 1) { const z = Math.min(1.1, L * L * .00026), n = Math.max(2, Math.ceil(L / 13)); for (let k = 0; k < n; k++) { const f = (t) => P(t, -4 * z * t * (1 - t)); stuk(f(k / n), f((k + 1) / n), .022); } continue; }
      const zak = Math.min(.95, L * L * .00023), n = Math.max(2, Math.round(L / 7.5)), m = Math.max(1, Math.ceil(L / 16)), k1 = (t) => P(t, KABEL - 4 * zak * t * (1 - t));
      for (let k = 0; k < m; k++) stuk(P(k / m, 0), P((k + 1) / m, 0), .026); // two contact wires side by side
      for (let k = 0; k < n; k++) { stuk(k1(k / n), k1((k + 1) / n), .017); if (k && !laag) stuk(P(k / n, 0), k1(k / n), .007); }
    }
    pool.set(c.key, D.length / F, (i, o) => { const k = i * F; o.x = D[k]; o.y = D[k + 1]; o.z = D[k + 2]; o.rot = -Math.atan2(D[k + 5], D[k + 3]); o.sx = Math.max(1e-4, Math.hypot(D[k + 3], D[k + 5])); o.sy = D[k + 4] || 1e-5; o.sz = D[k + 6]; });
    return () => pool.clear(c.key);
  },
  update(dt, world) { world.renderer.getDrawingBufferSize(v2); maat.value.set(v2.x / 2, v2.y / 2); },
};
