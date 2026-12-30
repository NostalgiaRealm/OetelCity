// Moving parts of the level crossings: booms and burning lamps. Posts, crosses and decks are in the baked mesh (tools/lib/spoor/overweg.mjs); extra.overwegen has
//   ['b', crossing, x, y north, height, direction of the closed boom, length]   and   ['l', crossing, x, y north, height, side it faces, phase 0 | 1].
// The state (lamps on, boom 0 = up ... 1 = down) is worked out in src/transit/overwegen.js from the trains that really run: world.ov.overweg(id).
import * as THREE from 'three';
import { HEAD, OUT, INSTANCE, make } from '../materials.js';

const OP = 1.46, klok = { value: 0 }, pix = { value: 540 }; // OP = angle of a raised boom (84 degrees, from photos)
/** Boom of length 1 along +x (stretched to its own length) with counterweights behind the pivot. */
function boomvorm() {
  const P = [], N = [], I = []; const doos = (x0, x1, a, b, z0, z1) => { const V = [[x0, -a, z0], [x1, -b, z0], [x1, b, z0], [x0, a, z0], [x0, -a, z1], [x1, -b, z1], [x1, b, z1], [x0, a, z1]]; for (const [f, n] of [[[3, 2, 1, 0], [0, 0, -1]], [[4, 5, 6, 7], [0, 0, 1]], [[0, 1, 5, 4], [0, -1, 0]], [[7, 6, 2, 3], [0, 1, 0]], [[1, 2, 6, 5], [1, 0, 0]], [[4, 7, 3, 0], [-1, 0, 0]]]) { const k = P.length / 3; for (const i of f) { P.push(...V[i]); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } };
  doos(0, 1, .075, .04, -.02, .02); for (const z of [-.24, .2]) doos(-.62, -.0001, .11, .05, z, z + .04); doos(-.86, -.5, .15, .15, -.27, .27); // the numbers behind the pivot are metres
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const boommat = () => make({ uniforms: { uT: klok },
  // iB.x = length, iB.w = angle above the ground, iC.r = lamps on
  vertexShader: `${INSTANCE} ${HEAD} uniform float uT; varying vec3 vL; varying float vX, vD, vN, vA; void main(){ vec3 p = position; p.x = p.x < 0. ? p.x : p.x * iB.x; vX = p.x; vN = iB.x; vA = iC.r; float c = cos(iB.w), s = sin(iB.w); p = vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); vec3 n = yaw(vec3(c * normal.x - s * normal.y, s * normal.x + c * normal.y, normal.z)); vec4 v = modelViewMatrix * vec4(yaw(p) + iA.xyz, 1.); vL = hemi(n.y) * .72 + uSunCol * max(dot(n, uSun), 0.) + lamp(iA.xyz + modelMatrix[3].xyz) * .7; vD = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec3 vL; varying float vX, vD, vN, vA; uniform float uT; ${HEAD} void main(){ vec3 c = vX < 0. ? vec3(.022, .024, .027) : mix(vec3(.80, .79, .76), vec3(.50, .022, .018), step(.5, fract(vX * .72))); float a = .72 / max(.72, vD * .02); c = vX < 0. ? c : mix(vec3(.65, .40, .39), c, clamp(a, 0., 1.)); vec3 l = c * vL;
    if (vA > .5 && vX > 0.) { float d = min(abs(vX - vN + .12), abs(vX - vN * .55)); if (d < .07) l = vec3(1.6, .08, .05); } gl_FragColor = vec4(haze(l, vD), 1.); ${OUT} }` });
const lampmat = () => make({ uniforms: { uT: klok, uPix: pix }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: `${INSTANCE} uniform float uPix, uT; varying vec2 vP; varying float vD, vA; void main(){ vec4 m = modelViewMatrix * vec4(iA.xyz, 1.); float px = projectionMatrix[1][1] * uPix / max(.1, -m.z), s = max(iB.x, 1.6 / px); vA = step(.5, fract(uT * .8 + iB.w * .5)); vec4 v = modelViewMatrix * vec4(yaw(position * s) + iA.xyz, 1.); vP = position.xy; vD = -v.z; gl_Position = vA < .5 ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }`,
  fragmentShader: `varying vec2 vP; varying float vD; ${HEAD} void main(){ float r = length(vP); if (r > 1.) discard; float a = 1. - smoothstep(.6, 1., r); gl_FragColor = vec4(haze(vec3(1.5, .05, .03) + a * a * .22, vD * .5), .2 + .8 * a); ${OUT} }` });
let bomen = null, lampen = null; const plekken = new Map(); // chunk key -> {b, l, stand per crossing}
const zetBomen = (key, p) => bomen.set(key, p.b.length, (i, o) => { const b = p.b[i], s = p.stand[b.id]; o.x = b.x; o.y = b.y; o.z = b.z; o.rot = b.h; o.sx = b.len; o.sy = 9; o.sz = 1; o.data = OP * (1 - s.boom); o.r = s.rood && s.boom > .02 ? 1 : 0; }); // sy only tells the culling how high it reaches
const zetLampen = (key, p) => { const aan = p.l.filter((l) => p.stand[l.id].rood); if (!aan.length) { lampen.clear(key); return; } lampen.set(key, aan.length, (i, o) => { const l = aan[i]; o.x = l.x; o.y = l.y; o.z = l.z; o.rot = Math.PI - l.h; o.s = .15; o.data = l.f; }); };
export const overwegen = {
  name: 'overwegen',
  init(world) { bomen = world.pool({ name: 'overwegbomen', geo: boomvorm(), to: 700, mat: boommat() }); lampen = world.pool({ name: 'overweglampen', geo: new THREE.PlaneGeometry(2, 2), to: 900, mat: lampmat(), order: 6 }); },
  load(c) {
    if (!c.x?.length || !bomen) return; const p = { b: [], l: [], stand: {} }; for (const [k, id, x, y, z, h, w] of c.x) { p.stand[id] ??= { boom: 0, rood: false }; const e = { id, x: x + c.ox, y: z, z: c.oz - y, h }; if (k === 'b') p.b.push({ ...e, len: w }); else p.l.push({ ...e, f: w }); }
    plekken.set(c.key, p); if (p.b.length) zetBomen(c.key, p); return () => { plekken.delete(c.key); bomen.clear(c.key); lampen.clear(c.key); };
  },
  update(dt, world) {
    const D = world.ov?.D; if (D?.meta?.bomen) D.meta.bomen = null; // the timetable part has simple stand-in barriers of its own (src/transit/overwegen.js, _teken); without this list it draws none. This part stands before it in PARTS
    if (!plekken.size) return; klok.value = world.time % 1000; pix.value = world.renderer.domElement.height / 2; const ov = world.ov; if (!ov?.overweg) return;
    for (const [key, p] of plekken) { let b = false, l = false; for (const id in p.stand) { const s = p.stand[id], n = ov.overweg(id); if (!n) continue; if (n.rood !== s.rood) { s.rood = n.rood; b = l = true; } if (Math.abs(n.boom - s.boom) > .002 || (n.boom !== s.boom && (n.boom === 0 || n.boom === 1))) { s.boom = n.boom; b = true; } } if (b && p.b.length) zetBomen(key, p); if (l) zetLampen(key, p); }
  },
};
