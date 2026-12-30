// The five wind turbines of De Rietvelden and Treurenburg. A part of their own, because baked shapes end at 128 m and because the rotors turn.
// Measured: places and ground (topographic map, laser). Published: four of 119 m to the hub with a rotor of 117 m, one of 98 m with a rotor of 82 m
// (windparkderietvelden.nl, windenergie-nieuws.nl). Invented: the wind of the day (south-west, a light breeze), the exact shape of the blades.
import * as THREE from 'three';
import { make, HEAD, OUT } from '../materials.js';

const MOLENS = [[-2277, 5.6, -1981, 119, 58.5], [-1961, 4.9, -2188, 119, 58.5], [-2350, 4.3, -2480, 119, 58.5], [-1408, 2.3, -3075, 119, 58.5], [-1025, 5.6, -3131, 98, 41]]; // x, ground, z, hub, half the rotor
const WIND = -.79, S = []; // the rotor looks towards the south-west
const mat = () => make({
  vertexShader: `varying vec3 vC; varying float vD; ${HEAD} void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vec3 n = normalize(mat3(modelMatrix) * normal); vC = vec3(.80, .82, .81) * (hemi(n.y) * .72 + uSunCol * .62 * max(dot(n, uSun), 0.)); }`,
  fragmentShader: `varying vec3 vC; varying float vD; ${HEAD} void main(){ gl_FragColor = vec4(haze(vC, vD), 1.); ${OUT} }`,
});
/** Skin between cross sections: rings of the same number of points. */
function huid(ringen) { const P = []; for (let r = 0; r + 1 < ringen.length; r++) { const A = ringen[r], B = ringen[r + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.push(...A[i], ...A[j], ...B[j], ...A[i], ...B[j], ...B[i]); } } return P; }
const vorm = (P) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
const ring = (y, r, n = 14) => Array.from({ length: n }, (_, i) => { const a = -i / n * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
function mast(h, r) { const g = new THREE.CylinderGeometry(r * .56, r, h, 16, 1, true).toNonIndexed(); g.translate(0, h / 2, 0); const kop = new THREE.BoxGeometry(3.6, 3.7, 10).toNonIndexed(); kop.translate(0, h + .3, -2.6); const a = vorm([...g.attributes.position.array, ...kop.attributes.position.array]); a.setAttribute('normal', new THREE.Float32BufferAttribute([...g.attributes.normal.array, ...kop.attributes.normal.array], 3)); return a; }
/** Three blades and the hub; the axis is z. */
function rotor(R) {
  const P = [], sectie = (l, koorde, dik, draai) => [[-.3 * koorde, -dik], [.7 * koorde, -dik * .3], [.7 * koorde, dik * .3], [-.3 * koorde, dik]].map(([x, z]) => [x * Math.cos(draai) - z * Math.sin(draai), l, x * Math.sin(draai) + z * Math.cos(draai)]); // position along the blade in metres from the axis
  const blad = huid([sectie(1, 1.9, .9, 0), sectie(R * .06, 2, .85, .3), sectie(R * .2, 3.5, .5, .24), sectie(R * .55, 2.1, .25, .1), sectie(R * .9, 1.1, .1, .02), sectie(R, .3, .04, 0)]);
  for (let b = 0; b < 3; b++) { const a = b * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < blad.length; i += 3) P.push(blad[i] * c - blad[i + 1] * s, blad[i] * s + blad[i + 1] * c, blad[i + 2]); }
  const hub = huid([ring(-1.6, 1.7, 10), ring(.9, 1.7, 10), ring(2.3, .9, 10), ring(2.7, .05, 10)]); for (let i = 0; i < hub.length; i += 3) P.push(hub[i], -hub[i + 2], hub[i + 1]); return vorm(P);
}
export const molens = {
  name: 'molens',
  init(world) {
    const m = mat(), masten = new Map(), wieken = new Map(); m.side = THREE.DoubleSide;
    MOLENS.forEach(([x, y, z, h, R], i) => { if (!masten.has(h)) { masten.set(h, mast(h, h > 110 ? 2.1 : 3.4)); wieken.set(h, rotor(R)); } const g = new THREE.Group(), t = new THREE.Mesh(masten.get(h), m), w = new THREE.Mesh(wieken.get(h), m); g.position.set(x, y - .3, z); g.rotation.y = WIND + i * .03; w.position.set(0, h + .3, 3.9); w.rotation.z = i * 1.3; g.add(t, w); world.scene.add(g); S.push({ w, tempo: h > 110 ? .85 : 1.15 }); }); // radians per second: about eight and eleven turns a minute
  },
  update(dt) { for (let i = 0; i < S.length; i++) S[i].w.rotation.z -= S[i].tempo * dt; },
};
