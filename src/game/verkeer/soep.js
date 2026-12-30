// Draws everything that lives in the city (people, bicycles, cars, boats) in a handful of draw calls, however many different shapes there are.
//
// All shapes lie as loose triangles in one set of textures. An instance says "take the triangles from number b, n vertices", so one draw call can hold a hundred
// different things. Shapes are sorted in a few size classes (MATEN); each class is one draw call. Unused vertices of a class fall outside the picture and cost next to nothing.
//
//   vorm('naam', geometry | Bouw)      at the start: adds a shape and returns its number (also: nr('naam'))
//   soep.init(scene)                   after all shapes are there
//   soep.begin(camera)                 every frame, before anything is added
//   const I = soep.I; I[0..23] = ...   fill in one instance (layout below), then soep.zet(number), or several numbers for parts that belong together (body, head, hair)
//   soep.schaduw(x, y, z, rot, half width, half length, pitch, strength)      soft dark spot under it
//   soep.ziet(x, z, r)                 is a circle on the ground in view? Ask this before filling anything in
//   soep.end()                         every frame, after everything
//
// I:  0 x  1 y  2 z  3 rot (three.js rotation.y; a compass heading h is -h)   4 width  5 height  6 length (scale)  7 pitch (radians, nose up)
//     8, 9 (filled in by zet)  10 lean of the upper body (people)  11 roll (radians, right side up)
//     12-15 what moves: people: left leg, right leg, left arm, right arm (radians). Vehicles: turn of the wheels, steering (right = +), hinge of a trailer, pedals
//     16-19 colours 1 to 4 as 0xrrggbb: people: skin, top, bottom, extra. Vehicles: -, paint, second colour, extra    20 colour 5 (hair)
//     21 people: number of the face; vehicles: LICHT bits    22 size of the head    23 sunlight 0..1 (see licht.js)
import * as THREE from 'three';
import { make, HEAD, OUT } from '../../world/materials.js';

/** Which colour of the instance a vertex takes (multiplied by its own), or what it is made of. LAK = glossy paint in colour 2. */
export const SLOT = { VAST: 0, C1: 1, C2: 2, C3: 3, C4: 4, C5: 5, GEZICHT: 6, LAK: 7, GLAS: 8, KOPLAMP: 9, REMLICHT: 10, KNIPPER_L: 11, KNIPPER_R: 12, LAK3: 13, GLANS: 14, ZWAAI: 15 };
/** What moves a vertex. WIEL turns, STUURWIEL also steers, STUUR only steers; AAN and AANWIEL belong to a trailer. */
export const GEWRICHT = { GEEN: 0, BEEN_L: 1, BEEN_R: 2, ARM_L: 3, ARM_R: 4, STIL: 5, HOOFD: 6, WIEL: 7, STUURWIEL: 8, STUUR: 9, AAN: 10, AANWIEL: 11, TRAPPER: 12 };
export const LICHT = { REM: 1, LINKS: 2, RECHTS: 4, KOP: 8, ZWAAI: 16 };
const MATEN = [180, 480, 1200, 2700, 5400, 12000]; // vertices of the size classes
const F = 24, W = 1024, HIP = .9, NEK = 1.5;

const V = { P: [], N: [], C: [], n: 0 }, scharnier = [[0, 0, 0, 0]], bekend = new Map([['0,0,0,0', 0]]), delen = [], namen = new Map();
const pivot = (x, y, z, k) => { const s = `${x},${y},${z},${k}`; let i = bekend.get(s); if (i === undefined) { bekend.set(s, i = scharnier.length); scharnier.push([x, y, z, k]); } return i; };
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

/** Triangles made by hand: positions, colours and joints; the normals come from the faces, smooth where they meet at less than `hoek`. */
export class Bouw {
  constructor() { this.t = []; this.nu = { slot: 0, kleur: [1, 1, 1], joint: 0, px: 0, py: 0, pz: 0, k: 0 }; this.hoek = .7; this.c = new THREE.Color(); }
  /** What the next triangles are made of and what moves them. */
  stof(slot = 0, kleur = 0xffffff) { this.c.set(kleur); this.nu = { ...this.nu, slot, kleur: [this.c.r, this.c.g, this.c.b] }; return this; }
  vast(joint = 0, px = 0, py = 0, pz = 0, k = 0) { this.nu = { ...this.nu, joint, px, py, pz, k }; return this; }
  tri(a, b, c, n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z); if (l < 1e-9) return this; this.t.push({ p: [a, b, c], f: [x / l, y / l, z / l], w: l, n, s: this.nu, h: this.hoek }); return this; }
  quad(a, b, c, d, n) { return this.tri(a, b, c, n).tri(a, c, d, n); }
  /** Box around x, y, z; tilt around x. zij: letters of the sides to leave out (l r b(ottom) t(op) v(front) a(back)). */
  box(w, h, d, x, y, z, rx = 0, weg = '') {
    const c = Math.cos(rx), s = Math.sin(rx), p = (i, j, k) => { const a = j * h / 2, b = k * d / 2; return [x + i * w / 2, y + a * c - b * s, z + a * s + b * c]; };
    const q = { r: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], l: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], t: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], b: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], a: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] };
    const was = this.hoek; this.hoek = .1; for (const [k, l] of Object.entries(q)) if (!weg.includes(k)) this.quad(...l.map((v) => p(...v))); this.hoek = was; return this;
  }
  /** Round bar from a to b with n sides; r1 at the end. */
  staaf(a, b, r, n = 5, r1 = r, dicht = false) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, w = d.map((v) => v / l), u = Math.abs(w[1]) < .9 ? [w[2], 0, -w[0]] : [0, -w[2], w[1]], ul = Math.hypot(...u), e = u.map((v) => v / ul), g = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
    const at = (o, i, q) => { const t = i / n * Math.PI * 2, x = Math.cos(t) * q, y = Math.sin(t) * q; return [o[0] + e[0] * x + g[0] * y, o[1] + e[1] * x + g[1] * y, o[2] + e[2] * x + g[2] * y]; };
    for (let i = 0; i < n; i++) { this.quad(at(a, i, r), at(a, i + 1, r), at(b, i + 1, r1), at(b, i, r1)); if (dicht) { this.tri(b, at(b, i, r1), at(b, i + 1, r1)); this.tri(a, at(a, i + 1, r), at(a, i, r)); } } return this;
  }
  /** Flat ring or disc in the plane x = const (the side of a wheel), seen from side s = 1 (right) or -1. */
  schijf(x, y, z, r0, r1, n, s, van = 0, tot = 1) { for (let i = 0; i < n; i++) { const a = (van + (tot - van) * i / n) * Math.PI * 2, b = (van + (tot - van) * (i + 1) / n) * Math.PI * 2, p = (r, t) => [x, y + Math.cos(t) * r, z + Math.sin(t) * r]; if (r0 > 0) { if (s > 0) this.quad(p(r0, a), p(r1, a), p(r1, b), p(r0, b)); else this.quad(p(r0, b), p(r1, b), p(r1, a), p(r0, a)); } else if (s > 0) this.tri([x, y, z], p(r1, a), p(r1, b)); else this.tri([x, y, z], p(r1, b), p(r1, a)); } return this; }
  /** Outside of a cylinder along x (tread of a tyre). */
  loop(x0, x1, y, z, r, n) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (x, t) => [x, y + Math.cos(t) * r, z + Math.sin(t) * r]; this.quad(p(x0, a), p(x0, b), p(x1, b), p(x1, a)); } return this; }
  /** Ball or egg. */
  bol(rx, ry, rz, x, y, z, w = 8, h = 5) { const p = (i, j) => { const t = j / h * Math.PI, a = i / w * Math.PI * 2; return [x + Math.sin(t) * Math.cos(a) * rx, y + Math.cos(t) * ry, z + Math.sin(t) * Math.sin(a) * rz]; }; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); return this; }
  /** Everything of another Bouw, moved and scaled. */
  bij(b, x = 0, y = 0, z = 0, s = 1) { for (const t of b.t) this.t.push({ ...t, p: t.p.map((q) => [q[0] * s + x, q[1] * s + y, q[2] * s + z]), s: { ...t.s, px: t.s.px * s + x, py: t.s.py * s + y, pz: t.s.pz * s + z } }); return this; }
  /** A normal for every corner. */
  normalen() {
    const at = new Map(), key = (p) => `${Math.round(p[0] * 2000)},${Math.round(p[1] * 2000)},${Math.round(p[2] * 2000)}`;
    for (const t of this.t) for (const p of t.p) { const k = key(p), l = at.get(k); if (l) l.push(t); else at.set(k, [t]); }
    for (const t of this.t) { const m = Math.cos(t.h); t.q = t.p.map((p) => { let x = 0, y = 0, z = 0; for (const o of at.get(key(p))) if (o === t || (o.s.joint === t.s.joint && o.f[0] * t.f[0] + o.f[1] * t.f[1] + o.f[2] * t.f[2] > m)) { x += o.f[0] * o.w; y += o.f[1] * o.w; z += o.f[2] * o.w; } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }); }
    return this;
  }
  /** Ordinary three.js geometry with position, normal and colour, for a figure or vehicle that is a mesh of its own. kleuren: hex for SLOT.C1..C5; lak = paint. */
  geometrie(kleuren = {}) {
    this.normalen(); const P = [], N = [], C = [], c = new THREE.Color(), k = { [SLOT.C1]: kleuren[1], [SLOT.C2]: kleuren[2], [SLOT.C3]: kleuren[3], [SLOT.C4]: kleuren[4], [SLOT.C5]: kleuren[5], [SLOT.LAK]: kleuren[2], [SLOT.LAK3]: kleuren[3] };
    for (const t of this.t) t.p.forEach((p, i) => { P.push(...p); N.push(...t.q[i]); c.setRGB(...t.s.kleur); const m = k[t.s.slot]; if (m !== undefined) c.multiply(new THREE.Color(m)); C.push(c.r, c.g, c.b); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
  }
}

/** Adds a shape: a Bouw, or a geometry of people.js (attributes slot and rig). */
export function vorm(naam, g) {
  if (namen.has(naam)) return namen.get(naam); const b = V.n;
  const put = (x, y, z, nx, ny, nz, r, gr, bl, slot, joint, piv) => { V.P.push(x, y, z, slot + joint * 16 + piv * 256); V.N.push(byte(nx * .5 + .5), byte(ny * .5 + .5), byte(nz * .5 + .5), 255); V.C.push(byte(r), byte(gr), byte(bl), 255); V.n++; };
  if (g instanceof Bouw) { g.normalen(); for (const t of g.t) { const s = t.s, piv = s.joint ? pivot(s.px, s.py, s.pz, s.k) : 0; for (let i = 0; i < 3; i++) put(...t.p[i], ...(t.n ?? t.q[i]), Math.sqrt(s.kleur[0]), Math.sqrt(s.kleur[1]), Math.sqrt(s.kleur[2]), s.slot, s.joint, piv); } } else {
    const A = g.attributes, I = g.index?.array, n = I ? I.length : A.position.count;
    for (let k = 0; k < n; k++) {
      const i = I ? I[k] : k, slot = A.slot ? A.slot.getX(i) : 0, limb = A.rig ? A.rig.getX(i) : 5, knee = A.rig ? A.rig.getW(i) : 0, face = slot === SLOT.GEZICHT, joint = knee < 0 ? GEWRICHT.HOOFD : limb, piv = joint >= 1 && joint <= 4 ? pivot(0, A.rig.getY(i), A.rig.getZ(i), Math.max(0, knee)) : 0;
      put(A.position.getX(i), A.position.getY(i), A.position.getZ(i), A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i), face ? A.uv.getX(i) : Math.sqrt(A.color.getX(i)), face ? A.uv.getY(i) : Math.sqrt(A.color.getY(i)), face ? 0 : Math.sqrt(A.color.getZ(i)), slot, joint, piv);
    }
  }
  const n = V.n - b, m = MATEN.findIndex((v) => v >= n); if (m < 0) throw new Error(`shape ${naam} has ${n} vertices, ${MATEN.at(-1)} is the most`);
  delen.push({ b, n, m, naam }); namen.set(naam, delen.length - 1); return delen.length - 1;
}
/** Number of a shape. */
export const nr = (naam) => { const i = namen.get(naam); if (i === undefined) throw new Error(`no shape ${naam}`); return i; };
export const heeft = (naam) => namen.has(naam);
export const deel = (i) => delen[i];

const KOP = /* glsl */`
uniform highp sampler2D sP, sJ; uniform sampler2D sN, sC; uniform float uTime;
varying vec3 vC, vN, vW; varying vec2 vU; varying float vD, vS; flat varying float vK;
vec3 hex(float h){ vec3 c = vec3(floor(h / 65536.), mod(floor(h / 256.), 256.), mod(h, 256.)) / 255.; return c * c; }
void draai(inout vec2 p, inout vec2 n, float a, vec2 o){ float c = cos(a), s = sin(a); p -= o; p = o + vec2(p.x * c - p.y * s, p.x * s + p.y * c); n = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }`;
/** A..F = the 24 numbers of the instance; van, tot = its vertices. */
const LIJF = /* glsl */`
  float id = position.x; if (id >= tot) { gl_Position = vec4(2., 2., 2., 1.); return; }
  int k = int(van + id + .5); ivec2 t = ivec2(k % ${W}, k / ${W}); vec4 P = texelFetch(sP, t, 0), Q = texelFetch(sC, t, 0); vec3 p = P.xyz, n = texelFetch(sN, t, 0).xyz * 2. - 1.;
  int w = int(P.w + .5), slot = w & 15, g = (w >> 4) & 15; vec4 J = texelFetch(sJ, ivec2(w >> 8, 0), 0);
  if (g == 6) p = vec3(0., ${NEK.toFixed(2)}, 0.) + (p - vec3(0., ${NEK.toFixed(2)}, 0.)) * F.z;
  if (g >= 1 && g <= 4) { float a = D[g - 1]; if (g < 3 && J.w > 0.) draai(p.yz, n.yz, -(a > 1. ? a : max(0., -a) * 1.1), vec2(J.w, J.z)); draai(p.yz, n.yz, a, J.yz); }
  if (C.z != 0. && (g == 0 || g == 3 || g == 4 || g == 6)) draai(p.yz, n.yz, -C.z, vec2(${HIP.toFixed(2)}, 0.));
  if (g == 7 || g == 8 || g == 11) draai(p.yz, n.yz, -D.x, J.yz);
  if (g == 8 || g == 9) draai(p.zx, n.zx, -D.y, J.zx);
  if (g == 10 || g == 11) draai(p.zx, n.zx, -D.z, vec2(J.w, 0.));
  if (g == 12) draai(p.yz, n.yz, -D.w, J.yz);
  p *= B.xyz; n /= B.xyz; if (B.w != 0.) draai(p.yz, n.yz, B.w, vec2(0.)); if (C.w != 0.) draai(p.xy, n.xy, C.w, vec2(0.)); draai(p.zx, n.zx, A.w, vec2(0.)); p += A.xyz;
  vec3 c = Q.rgb * Q.rgb; vK = 0.; vU = vec2(0.); int bits = int(F.y + .5);
  if (slot >= 1 && slot <= 5) c *= hex(slot == 1 ? E.x : slot == 2 ? E.y : slot == 3 ? E.z : slot == 4 ? E.w : F.x);
  else if (slot == 6) { vK = 6.; vU = vec2((mod(F.y, 8.) + Q.r) / 8., 1. - (floor(F.y / 8.) + 1. - Q.g) / 8.); }
  else if (slot == 7) { c *= hex(E.y); vK = 1.; } else if (slot == 13) { c *= hex(E.z); vK = 1.; } else if (slot == 14) vK = 1.; else if (slot == 8) vK = 2.;
  else if (slot >= 9) { bool flits = fract(uTime * 1.45) < .5; bool aan = slot == 9 ? (bits & 8) != 0 : slot == 10 ? (bits & 1) != 0 : slot == 11 ? (bits & 2) != 0 && flits : slot == 12 ? (bits & 4) != 0 && flits : (bits & 16) != 0 && fract(uTime * 2.3 + p.x) < .5; if (aan) vK = 3.; else if (slot == 10 && (bits & 8) != 0) vK = 4.; /* rear lamp in the evening: half as bright as when braking */ }
  vC = c; vN = n; vW = p + modelMatrix[3].xyz; vS = F.w; vec4 v = modelViewMatrix * vec4(p, 1.); vD = -v.z; gl_Position = projectionMatrix * v;`;
const BEELD = /* glsl */`
uniform sampler2D uFace; varying vec3 vC, vN, vW; varying vec2 vU; varying float vD, vS; flat varying float vK; ${HEAD}
void main(){
  vec3 n = normalize(gl_FrontFacing ? vN : -vN), c = vK > 5. ? texture2D(uFace, vU).rgb : vC;
  if (vK > 3.5 && vK < 5.) c = c * 1.25 + .03; else if (vK > 2.5 && vK < 5.) c = c * 1.9 + .12; else {
    float d = max(dot(n, uSun), 0.) * vS; vec3 l = hemi(n.y) * (.46 + .26 * vS) + uSunCol * d + lamp(vW + n * .4) * .8;
    if (vK > .5 && vK < 5.) { vec3 e = normalize(vW - cameraPosition), r = reflect(e, n); float f = pow(clamp(1. + dot(e, n), 0., 1.), 4.), z = pow(max(dot(r, uSun), 0.), 120.) * vS; vec3 h = mix(uGnd * .45, mix(uFog, uSky, .5) * (.55 + .45 * vS), smoothstep(-.12, .3, r.y));
      c = vK > 1.5 ? c * l * .5 + h * (.10 + .75 * f) + uSunCol * z * .9 : c * l * (1. - .5 * f) + h * (.035 + .5 * f) + uSunCol * z * .35; } else c *= l; }
  gl_FragColor = vec4(haze(c, vD), 1.); ${OUT}
}`;

let uit = null, gezicht = null;
/** Textures with all shapes; made once, after the last shape. */
function doeken() {
  if (uit) return uit; const h = Math.ceil(V.n / W), tex = (d, w, hh, type) => { const t = new THREE.DataTexture(d, w, hh, THREE.RGBAFormat, type); t.needsUpdate = true; return { value: t }; };
  const P = new Float32Array(W * h * 4), N = new Uint8Array(W * h * 4), C = new Uint8Array(W * h * 4), J = new Float32Array(scharnier.length * 4); P.set(V.P); N.set(V.N); C.set(V.C); scharnier.forEach((s, i) => J.set(s, i * 4));
  uit = { sP: tex(P, W, h, THREE.FloatType), sN: tex(N, W, h, THREE.UnsignedByteType), sC: tex(C, W, h, THREE.UnsignedByteType), sJ: tex(J, scharnier.length, 1, THREE.FloatType), uFace: { value: gezicht } }; uit.n = V.n; V.P = V.N = V.C = null; return uit;
}
/** Material for things that stand still in a pool of src/world/pool.js: o.data = number in `lijst` (+ sunlight * .9), tint = paint. One material per detail level. */
export function poolStof(lijst) {
  const { sP, sN, sC, sJ, uFace } = doeken(), d = lijst.map((i) => new THREE.Vector2(delen[i].b, delen[i].n));
  return make({ uniforms: { sP, sN, sC, sJ, uFace, uDeel: { value: d } }, vertexShader: `attribute vec4 iA, iB, iC; uniform vec2 uDeel[${d.length}]; ${KOP}
    void main(){ int m = int(iB.w); vec4 A = iA, B = vec4(iB.xyz, 0.), C = vec4(0.), D = vec4(0.), F = vec4(0., 0., 1., fract(iB.w) / .9); vec3 q = floor(iC.rgb * 255. + .5); float van = uDeel[m].x, tot = uDeel[m].y, verf = q.r * 65536. + q.g * 256. + q.b; vec4 E = vec4(verf, verf, 2763306., 15790320.); ${LIJF} }`, fragmentShader: BEELD });
}
/** Dummy geometry for that pool: n = the most vertices any shape of `lijst` has. */
export const poolVorm = (lijst) => { const n = Math.max(...lijst.map((i) => delen[i].n)), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => i % 3 ? 2 : i / 3), 3)); return g; };

export const soep = {
  I: new Float32Array(F), klaar: false, ox: 0, oz: 0,
  /** max: instances per size class. */
  init(scene, faces, max = [900, 900, 500, 260, 90, 30]) {
    if (this.klaar) return; gezicht = faces; const { sP, sN, sC, sJ, uFace } = doeken(); this.klaar = true; this.groep = new THREE.Group(); this.groep.name = 'levend'; scene.add(this.groep);
    const mat = make({ side: THREE.DoubleSide, uniforms: { sP, sN, sC, sJ, uFace }, vertexShader: `attribute vec4 iA, iB, iC, iD, iE, iF; ${KOP} void main(){ vec4 A = iA, B = iB, C = iC, D = iD, E = iE, F = iF; float van = C.x, tot = C.y; ${LIJF} }`, fragmentShader: BEELD });
    this.lagen = MATEN.map((n, i) => { const nodig = delen.some((d) => d.m === i), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, k) => k % 3 ? 0 : k / 3), 3)); return this._laag(g, nodig ? max[i] : 1, F, 'ABCDEF', mat); });
    const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0, -1]), 3));
    this.vlek = this._laag(q, max[0], 8, 'AB', make({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'attribute vec4 iA, iB; varying vec2 vQ; varying float vA, vD; void main(){ vec3 p = vec3(position.x * iB.x, 0., position.z * iB.y); p.y = -p.z * iB.z; float c = cos(iA.w), s = sin(iA.w); p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) + iA.xyz; vec4 v = modelViewMatrix * vec4(p, 1.); vQ = position.xz; vA = iB.w; vD = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `varying vec2 vQ; varying float vA, vD; ${HEAD} void main(){ vec2 q = max(abs(vQ) - .45, 0.) / .55; float a = vA * (1. - smoothstep(0., 1., length(q))) * (1. - smoothstep(uFogR.x * .3, uFogR.x, vD)); if (a < .01) discard; gl_FragColor = vec4(0., 0., 0., a); }` })); this.vlek.m.renderOrder = 3;
  },
  _laag(g, max, f, letters, mat) {
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * f), f); b.setUsage(THREE.DynamicDrawUsage); [...letters].forEach((l, k) => g.setAttribute(`i${l}`, new THREE.InterleavedBufferAttribute(b, 4, k * 4))); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.matrixAutoUpdate = false; this.groep.add(m); return { m, g, b, a: b.array, max, f, n: 0, r: { start: 0, count: 0 }, vol: 0 };
  },
  /** Empties the lists and looks where the camera is. */
  begin(cam) {
    cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, p = cam.projectionMatrix.elements; for (const l of this.lagen) l.n = 0; this.vlek.n = 0; this.open = true;
    this.cx = e[12]; this.cy = e[13]; this.cz = e[14]; const fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz) || 1; this.fx = fx / l; this.fz = fz / l; this.plat = l; // looking steeply down: everything around counts as visible
    const t = 1 / p[0], k = Math.hypot(1, t); this.t = t; this.k = k; // half width per metre of distance
    if (Math.abs(this.cx - this.ox) > 700 || Math.abs(this.cz - this.oz) > 700) { this.ox = Math.round(this.cx / 128) * 128; this.oz = Math.round(this.cz / 128) * 128; for (const o of [...this.lagen, this.vlek]) { o.m.position.set(this.ox, 0, this.oz); o.m.updateMatrix(); o.m.updateMatrixWorld(true); } }
  },
  /** Is a circle on the ground in view (a little generous)? */
  ziet(x, z, r = 1) { const dx = x - this.cx, dz = z - this.cz, d = dx * this.fx + dz * this.fz; if (this.plat < .55) return dx * dx + dz * dz < 4e4 || d > -r; if (d < -r) return false; return Math.abs(dz * this.fx - dx * this.fz) < d * this.t + r * this.k + .5; },
  /** Distance to the camera, squared. */
  ver(x, z) { const dx = x - this.cx, dz = z - this.cz; return dx * dx + dz * dz; },
  /** One instance of shape i with the numbers in I. */
  zet(i) {
    const d = delen[i], l = this.lagen[d.m]; if (l.n >= l.max) { l.vol++; return; } const a = l.a, o = l.n++ * F, I = this.I; for (let k = 0; k < F; k++) a[o + k] = I[k];
    a[o] = I[0] - this.ox; a[o + 2] = I[2] - this.oz; a[o + 8] = d.b; a[o + 9] = d.n;
  },
  schaduw(x, y, z, rot, w, l, pitch = 0, sterk = .5) { const s = this.vlek; if (s.n >= s.max) return; const a = s.a, o = s.n++ * 8; a[o] = x - this.ox; a[o + 1] = y + .03; a[o + 2] = z - this.oz; a[o + 3] = rot; a[o + 4] = w; a[o + 5] = l; a[o + 6] = pitch; a[o + 7] = sterk; },
  end() { this.open = false; for (let i = 0; i <= this.lagen.length; i++) { const l = this.lagen[i] ?? this.vlek; l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (!l.n) continue; l.r.start = 0; l.r.count = l.n * l.f; if (!l.b.updateRanges.length) l.b.updateRanges.push(l.r); l.b.needsUpdate = true; } },
  stand() { return { vormen: delen.length, hoekpunten: uit?.n, lagen: this.lagen.map((l, i) => `${MATEN[i]}:${l.n}/${l.max}${l.vol ? ` FULL ${l.vol}` : ''}`).join(' '), schaduw: this.vlek.n }; },
};
