// People geometry: low-poly bodies, heads, hair and things, all modelled on one adult in "body space" (feet at y = 0, facing -z).
// Every vertex carries a colour slot and a rig, so the same data is animated in the vertex shader (verkeer/soep.js) and on the CPU (bake).
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Colour slots: FIXED keeps the vertex colour, the others are chosen per person (and multiplied by the vertex colour as shading). */
export const FIXED = 0, SKIN = 1, TOP = 2, BOTTOM = 3, ACCENT = 4, HAIR = 5, FACE = 6;
/** Limbs: upper body (leans), legs, arms (swing and lean), static things on the ground. */
export const BODY = 0, LEG_L = 1, LEG_R = 2, ARM_L = 3, ARM_R = 4, STILL = 5;
export const HIP = 0.9, KNEE = 0.49, SHOULDER = 1.41, HEAD_Y = 1.64, NECK_Y = 1.5;
const HR = [0.108, 0.135, 0.12]; // head radii

const WHITE = 0xffffff, c = new THREE.Color();
function piece(geo, { slot = FIXED, color = WHITE, limb = BODY, py = 0, pz = 0, knee = 0 } = {}) {
  const n = geo.attributes.position.count, col = new Float32Array(n * 3), sl = new Float32Array(n), rig = new Float32Array(n * 4);
  c.set(color);
  for (let i = 0; i < n; i++) { c.toArray(col, i * 3); sl[i] = slot; rig[i * 4] = limb; rig[i * 4 + 1] = py; rig[i * 4 + 2] = pz; rig[i * 4 + 3] = knee; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('slot', new THREE.BufferAttribute(sl, 1)); geo.setAttribute('rig', new THREE.BufferAttribute(rig, 4));
  return geo;
}
const move = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
/** Fewer sides on everything round: 1 = close to the player, .5 = some way off. Set it before building, set it back after. */
let K = 1; export const detail = (k) => { K = k; };
const sides = (n, min = 3) => Math.max(min, Math.round(n * K));
const box = (w, h, d, x, y, z, rx, ry, rz) => move(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
const cyl = (r0, r1, h, n, x, y, z, rx, ry, rz) => move(new THREE.CylinderGeometry(r0, r1, h, sides(n), 1, K < 1), x, y, z, rx, ry, rz);
const tube = (r0, r1, h, n, x, y, z, rx, ry, rz) => move(new THREE.CylinderGeometry(r0, r1, h, sides(n, 4), 1, true), x, y, z, rx, ry, rz);
const ball = (rx, ry, rz, x, y, z, w = 7, h = 5) => new THREE.SphereGeometry(1, sides(w, 4), sides(h, 2)).scale(rx, ry, rz).translate(x, y, z);
const torus = (r, t, x, y, z, rx, ry, rz, arc = Math.PI * 2, n = 12) => move(new THREE.TorusGeometry(r, t, K < 1 ? 3 : 4, sides(n, 5), arc), x, y, z, rx, ry, rz);
/** Body of revolution from [radius, height] pairs (bottom to top), flattened front to back. */
const lathe = (profile, depth = 0.64, n = 9) => new THREE.LatheGeometry((K < 1 && profile.length > 5 ? profile.filter((_, i) => i !== 1 && i !== 3) : profile).map(([r, y]) => new THREE.Vector2(r, y)), sides(n, 6)).scale(1, 1, depth);
const merge = (list) => mergeGeometries(list);

// ---------------------------------------------------------------- bodies
function legs(p, { thigh = BOTTOM, shin = BOTTOM, shoe = 0x26201c, r = 1, sole } = {}) {
  for (const [x, limb] of [[-0.096, LEG_L], [0.096, LEG_R]]) {
    p.push(piece(cyl(0.088 * r, 0.064 * r, 0.45, 7, x, 0.69, 0), { slot: thigh, limb, py: HIP }));
    p.push(piece(cyl(0.062 * r, 0.046 * r, 0.43, 7, x, 0.29, 0), { slot: shin, limb, py: HIP, knee: KNEE }));
    p.push(piece(ball(0.062, 0.05, 0.13, x, 0.052, -0.035, 6, 4), { color: shoe, limb, py: HIP, knee: KNEE }));
    if (sole) p.push(piece(box(0.11, 0.025, 0.23, x, 0.015, -0.035), { color: sole, limb, py: HIP, knee: KNEE }));
  }
}
function arms(p, { sleeve = TOP, color = WHITE, width = 1, wide = 0.232 } = {}) {
  for (const [s, limb] of [[-1, ARM_L], [1, ARM_R]]) {
    const o = { limb, py: SHOULDER };
    p.push(piece(ball(0.056 * width, 0.052, 0.056, s * (wide - 0.012), 1.362, 0, 7, 5), { ...o, slot: sleeve, color }));
    p.push(piece(cyl(0.058 * width, 0.047 * width, 0.3, 6, s * (wide + 0.006), 1.25, 0.004, 0, 0, s * 0.075), { ...o, slot: sleeve, color }));
    p.push(piece(cyl(0.046 * width, 0.036 * width, 0.26, 6, s * (wide + 0.022), 0.99, -0.02, 0.16, 0, s * 0.035), { ...o, slot: sleeve, color }));
    p.push(piece(ball(0.035, 0.058, 0.043, s * (wide + 0.028), 0.815, -0.043, 6, 4), { ...o, slot: SKIN }));
  }
}
const neck = (p) => p.push(piece(tube(0.046, 0.054, 0.12, 7, 0, 1.49, 0.004), { slot: SKIN }));
const collar = (p, slot = ACCENT, color = WHITE) => p.push(piece(tube(0.058, 0.085, 0.06, 9, 0, 1.455, 0.002), { slot, color }));
const MAN = [[0.15, 0.93], [0.147, 1.05], [0.17, 1.2], [0.218, 1.34], [0.212, 1.405], [0.07, 1.47]];
const WOMAN = [[0.16, 0.93], [0.122, 1.08], [0.142, 1.17], [0.172, 1.29], [0.182, 1.395], [0.06, 1.47]];
const hips = (p, r = 0.155, slot = BOTTOM) => p.push(piece(lathe([[0.04, 0.8], [r * 0.95, 0.86], [r, 0.94], [r * 0.93, 0.99]], 0.7), { slot }));

export const BODIES = {
  jacket() { const p = []; legs(p); hips(p); p.push(piece(lathe(MAN), { slot: TOP })); p.push(piece(box(0.016, 0.44, 0.012, 0, 1.2, -0.126), { color: 0x333338 })); arms(p); neck(p); collar(p, TOP, 0xb0b0b0); return merge(p); },
  coat() { const p = []; legs(p); hips(p); p.push(piece(lathe([[0.215, 0.6], [0.19, 0.85], [0.162, 1.08], [0.18, 1.22], [0.208, 1.35], [0.19, 1.42], [0.07, 1.47]], 0.68), { slot: TOP })); for (const y of [0.94, 1.08, 1.22]) p.push(piece(box(0.022, 0.022, 0.012, 0.028, y, -0.133), { color: 0x22222a })); arms(p); neck(p); collar(p); return merge(p); },
  woman() { const p = []; legs(p, { r: 0.92 }); hips(p, 0.163); p.push(piece(lathe(WOMAN), { slot: TOP })); arms(p, { width: 0.88, wide: 0.2 }); neck(p); collar(p); return merge(p); },
  skirt() { const p = []; legs(p, { shin: SKIN, shoe: 0x4a2018, r: 0.86 }); p.push(piece(lathe([[0.25, 0.54], [0.2, 0.74], [0.158, 0.93], [0.125, 1.02]], 0.76, 10), { slot: BOTTOM })); p.push(piece(lathe(WOMAN), { slot: TOP })); arms(p, { width: 0.88, wide: 0.2 }); neck(p); collar(p); return merge(p); },
  suit() {
    const p = []; legs(p, { shoe: 0x121214 }); hips(p); p.push(piece(lathe(MAN), { slot: TOP }));
    p.push(piece(box(0.075, 0.23, 0.012, 0, 1.3, -0.128, 0.12), { color: 0xf4f4f0 }), piece(box(0.028, 0.24, 0.012, 0, 1.28, -0.137, 0.12), { slot: ACCENT }));
    arms(p); neck(p); collar(p, FIXED, 0xf4f4f0); return merge(p);
  },
  sport() {
    const p = []; legs(p, { shoe: 0xf2f2f2, sole: 0xd8d8d8, r: 0.96 }); hips(p); p.push(piece(lathe(MAN), { slot: TOP })); p.push(piece(tube(0.176, 0.166, 0.07, 9, 0, 1.2, 0).scale(1, 1, 0.66), { slot: ACCENT }));
    for (const [s, limb] of [[-1, LEG_L], [1, LEG_R]]) p.push(piece(box(0.012, 0.42, 0.03, s * 0.183, 0.69, 0), { color: 0xf4f4f4, limb, py: HIP }));
    arms(p); neck(p); collar(p, TOP, 0x909090); return merge(p);
  },
  robe() { const p = []; for (const x of [-0.09, 0.09]) p.push(piece(ball(0.062, 0.05, 0.13, x, 0.05, -0.12, 6, 4), { color: 0x2a1c14 })); p.push(piece(lathe([[0.29, 0.06], [0.235, 0.5], [0.165, 0.98], [0.175, 1.2], [0.205, 1.35], [0.19, 1.42], [0.07, 1.47]], 0.72, 11), { slot: TOP })); p.push(piece(tube(0.174, 0.172, 0.06, 11, 0, 1.0, 0).scale(1, 1, 0.74), { slot: ACCENT })); arms(p, { width: 1.3 }); neck(p); collar(p, BOTTOM); return merge(p); },
  smock() { const p = []; legs(p); hips(p); p.push(piece(lathe([[0.235, 0.72], [0.205, 0.95], [0.17, 1.12], [0.188, 1.28], [0.21, 1.37], [0.19, 1.43], [0.07, 1.47]], 0.68), { slot: TOP })); p.push(piece(box(0.012, 0.2, 0.012, 0, 1.34, -0.134, 0.1), { color: 0x101030 })); arms(p, { width: 1.18 }); neck(p); collar(p, ACCENT); return merge(p); },
};

// ---------------------------------------------------------------- head
/** Sphere with the face tile projected on its front: u covers +-77 degrees, v follows the height; the rest samples plain skin at the edge. */
function headShell() {
  const g = new THREE.SphereGeometry(1, sides(16), sides(11), Math.PI / 2, Math.PI * 2), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i); const y = pos.getY(i);
    const u = Math.max(0.015, Math.min(0.985, 0.5 + (uv.getX(i) - 0.5) * 2 / 0.86)), v = y * 0.5 + 0.5;
    uv.setXY(i, u, Math.max(0.015, Math.min(0.985, v)));
    if (y < 0) { const k = 1 - 0.26 * y * y; x *= k; z *= z < 0 ? 1 - 0.08 * y * y : k; }
    pos.setXYZ(i, x * HR[0], y * HR[1] + HEAD_Y, z * HR[2]);
  }
  g.computeVertexNormals();
  return g;
}
const HEAD_SIZE = 1.12;
const asHead = (geo) => { geo.translate(0, -NECK_Y, 0).scale(HEAD_SIZE, HEAD_SIZE, HEAD_SIZE).translate(0, NECK_Y, 0); const r = geo.attributes.rig; for (let i = 0; i < r.count; i++) r.setW(i, -1); return geo; }; // w = -1: scales around the neck
export function headGeometry() {
  return asHead(merge([
    piece(headShell(), { slot: FACE }),
    piece(move(new THREE.ConeGeometry(0.02, 0.05, 4), 0, HEAD_Y - 0.012, -0.124, -0.35), { slot: SKIN, color: 0xf0e4e0 }),
    piece(ball(0.012, 0.03, 0.022, -0.108, HEAD_Y - 0.005, 0.01, 5, 4), { slot: SKIN, color: 0xf2dcd8 }), piece(ball(0.012, 0.03, 0.022, 0.108, HEAD_Y - 0.005, 0.01, 5, 4), { slot: SKIN, color: 0xf2dcd8 }),
  ]));
}

// ---------------------------------------------------------------- hair and hats
/** Part of a shell around the head: `theta` = how far down from the crown, tilted so the forehead stays free. */
const shell = (k, theta, tilt, dy = 0, w = 16, h = 7) => new THREE.SphereGeometry(1, sides(w), sides(h), 0, Math.PI * 2, 0, theta).rotateX(tilt).scale(HR[0] * k, HR[1] * k, HR[2] * k).translate(0, HEAD_Y + dy, 0.004); // tilt before scaling: stays around the skull
const back = (top, bottom, r0, r1, z = 0.012) => move(new THREE.CylinderGeometry(r0, r1, top - bottom, sides(9, 5), 1, true, -Math.PI * 0.55, Math.PI * 1.1), 0, (top + bottom) / 2, z); // open sheet behind (+z)
const H = (g, color) => piece(g, color === undefined ? { slot: HAIR } : { color });
const A = (g, shade = WHITE) => piece(g, { slot: ACCENT, color: shade });
const cap = () => H(shell(1.08, Math.PI * 0.53, 0.42));
const clumps = (p, r, k, rows) => { for (const [th, n, off] of rows) for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2, s = Math.sin(th), x = Math.cos(a) * s, z = Math.sin(a) * s, y = Math.cos(th); if (z < -0.35 && y < 0.55) continue; p.push(H(ball(r, r, r, x * HR[0] * k, HEAD_Y + y * HR[1] * k + 0.008, z * HR[2] * k + 0.008, 5, 4))); } };

const HAIR_PARTS = {
  short: (p) => p.push(cap()),
  quiff: (p) => p.push(cap(), H(ball(0.075, 0.045, 0.06, 0.015, HEAD_Y + 0.13, -0.055))),
  long: (p) => p.push(H(shell(1.12, Math.PI * 0.55, 0.45)), H(back(HEAD_Y + 0.03, 1.38, 0.122, 0.15))),
  bob: (p) => p.push(H(shell(1.14, Math.PI * 0.55, 0.42)), H(back(HEAD_Y + 0.02, HEAD_Y - 0.11, 0.128, 0.135))),
  bun: (p) => p.push(cap(), H(ball(0.06, 0.055, 0.055, 0, HEAD_Y + 0.085, 0.125))),
  pony: (p) => p.push(cap(), H(ball(0.035, 0.035, 0.035, 0, HEAD_Y + 0.05, 0.128, 5, 4)), H(cyl(0.035, 0.012, 0.24, 6, 0, HEAD_Y - 0.07, 0.162, -0.22))),
  curls: (p) => { p.push(cap()); clumps(p, 0.042, 1.06, [[0.35, 5, 0], [0.95, 9, 0.3], [1.55, 10, 0]]); },
  afro: (p) => { p.push(H(shell(1.34, Math.PI * 0.5, 0.55, 0.012))); clumps(p, 0.052, 1.22, [[0.3, 5, 0], [0.9, 9, 0.2], [1.5, 10, 0.1]]); },
  bald: (p) => p.push(H(move(new THREE.CylinderGeometry(0.112, 0.108, 0.05, 10, 1, true, -Math.PI * 0.62, Math.PI * 1.24), 0, HEAD_Y - 0.008, 0.008))),
  none: (p) => p.push(H(shell(1.015, Math.PI * 0.45, 0.45))),
  hijab: (p) => p.push(A(shell(1.16, Math.PI * 0.5, 0.3, 0.004)), A(move(new THREE.CylinderGeometry(0.126, 0.115, 0.2, 12, 1, true, -Math.PI * 0.69, Math.PI * 1.38), 0, HEAD_Y - 0.06, 0.004)), A(move(new THREE.CylinderGeometry(0.1, 0.19, 0.17, 12, 1, true), 0, 1.45, 0.012), 0xe0e0e0), A(ball(0.075, 0.03, 0.06, 0, HEAD_Y - 0.135, -0.055))),
  cap: (p) => p.push(H(back(HEAD_Y + 0.02, HEAD_Y - 0.06, 0.115, 0.105, 0.008)), A(shell(1.14, Math.PI * 0.45, 0.14, 0.012)), A(box(0.12, 0.012, 0.085, 0, HEAD_Y + 0.062, -0.155, 0.12), 0xc0c0c0)),
  beanie: (p) => p.push(H(back(HEAD_Y, HEAD_Y - 0.08, 0.115, 0.105, 0.008)), A(shell(1.16, Math.PI * 0.48, 0.3, 0.012)), A(torus(0.122, 0.017, 0, HEAD_Y + 0.045, 0.006, Math.PI / 2 - 0.25, 0, 0, Math.PI * 2, 14), 0xc8c8c8), piece(ball(0.042, 0.042, 0.042, 0, HEAD_Y + 0.182, 0.035), { color: 0xf2efe6 })),
  flatcap: (p) => p.push(H(back(HEAD_Y + 0.01, HEAD_Y - 0.06, 0.115, 0.105, 0.008)), H(ball(0.128, 0.042, 0.142, 0, HEAD_Y + 0.108, -0.008, 10, 5), 0x6d6354), H(box(0.12, 0.012, 0.06, 0, HEAD_Y + 0.088, -0.145, 0.1), 0x5a5246)),
  helmet: (p) => { p.push(A(ball(0.125, 0.088, 0.162, 0, HEAD_Y + 0.094, 0.012, 10, 6))); for (const x of [-0.045, 0.045]) p.push(H(box(0.022, 0.012, 0.19, x, HEAD_Y + 0.172, 0.012), 0x1c1c20)); },
  jet: (p) => p.push(H(back(HEAD_Y, HEAD_Y - 0.08, 0.115, 0.105, 0.008)), A(shell(1.3, Math.PI * 0.6, 0.62, 0.012)), A(box(0.17, 0.014, 0.07, 0, HEAD_Y + 0.078, -0.158, 0.3), 0x303034), A(move(new THREE.CylinderGeometry(0.146, 0.146, 0.03, sides(18), 1, true), 0, HEAD_Y + 0.07, 0.004, 0.42), 0xf0f0f0)), // open-face helmet: scooter
  hardhat: (p) => p.push(H(shell(1.2, Math.PI * 0.46, 0.08, 0.016), 0xf6c700), H(cyl(0.155, 0.155, 0.014, 14, 0, HEAD_Y + 0.065, 0), 0xf6c700)),
  chaperon: (p) => p.push(H(back(HEAD_Y + 0.02, HEAD_Y - 0.08, 0.118, 0.11, 0.008)), H(torus(0.12, 0.048, 0, HEAD_Y + 0.085, 0.004, Math.PI / 2 - 0.15, 0, 0), 0x6a1420), H(ball(0.115, 0.06, 0.12, 0, HEAD_Y + 0.11, 0.004, 9, 5), 0x7c1826), H(box(0.06, 0.34, 0.035, 0.115, HEAD_Y - 0.08, 0.045, -0.12, 0, 0.12), 0x6a1420)),
  crown: (p) => { p.push(H(back(HEAD_Y + 0.02, HEAD_Y - 0.1, 0.12, 0.125)), H(shell(1.14, Math.PI * 0.45, 0.1, 0.008), 0x8a1420), H(torus(0.118, 0.019, 0, HEAD_Y + 0.082, 0.002, Math.PI / 2), 0xe8b820)); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; p.push(H(move(new THREE.ConeGeometry(0.021, 0.07, 4), Math.sin(a) * 0.116, HEAD_Y + 0.125, Math.cos(a) * 0.118), 0xf2c830)); } },
  prince: (p) => { p.push(cap(), H(shell(1.16, Math.PI * 0.46, 0.1, 0.012), 0xf7f4ea), H(torus(0.124, 0.02, 0, HEAD_Y + 0.07, 0.002, Math.PI / 2), 0xf6c700)); [0xd5202c, 0xf7f4ea, 0xf6c700, 0x2f8a57, 0xf7f4ea].forEach((col, i) => p.push(H(move(new THREE.ConeGeometry(0.026, 0.34 - Math.abs(i - 2) * 0.04, 5), (i - 2) * 0.036, HEAD_Y + 0.28, 0.02 + Math.abs(i - 2) * 0.015, 0.25, 0, -(i - 2) * 0.22), col))); },
  boer: (p) => p.push(H(back(HEAD_Y + 0.01, HEAD_Y - 0.06, 0.115, 0.105, 0.008)), H(cyl(0.104, 0.116, 0.12, 11, 0, HEAD_Y + 0.135, 0.008), 0x17171a), H(box(0.12, 0.012, 0.065, 0, HEAD_Y + 0.078, -0.138, 0.2), 0x0e0e10), H(torus(0.112, 0.01, 0, HEAD_Y + 0.092, 0.006, Math.PI / 2), 0x2a2a30)),
  poffer: (p) => { p.push(cap(), H(shell(1.14, Math.PI * 0.4, 0.55, 0.004), 0xf6f4ee), H(torus(0.165, 0.055, 0, HEAD_Y + 0.045, 0.02, 0.2, 0, 0, Math.PI, 12), 0xfbfaf6)); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI; p.push(H(ball(0.04, 0.04, 0.04, Math.cos(a) * 0.19, HEAD_Y + 0.045 + Math.sin(a) * 0.19, 0.02, 5, 4), [0xf7f4ea, 0xf0c8d0, 0xf7f4ea, 0xd8e4c8][i % 4])); } p.push(H(box(0.07, 0.32, 0.012, -0.08, 1.42, 0.14, 0.1), 0xfbfaf6), H(box(0.07, 0.32, 0.012, 0.08, 1.42, 0.14, 0.1), 0xfbfaf6)); },
  band: (p) => p.push(H(back(HEAD_Y + 0.02, HEAD_Y - 0.06, 0.115, 0.105, 0.008)), H(cyl(0.135, 0.114, 0.085, 12, 0, HEAD_Y + 0.13, 0.006), 0x1c2c58), H(torus(0.116, 0.012, 0, HEAD_Y + 0.092, 0.006, Math.PI / 2), 0xf6c700), H(box(0.12, 0.012, 0.07, 0, HEAD_Y + 0.082, -0.135, 0.22), 0x101014)),
};
export const HAIR_STYLES = Object.keys(HAIR_PARTS);
export const hairGeometry = (style) => { const p = []; HAIR_PARTS[style](p); return asHead(merge(p)); };

// ---------------------------------------------------------------- things
/** Arm angle for things that are built upright in the hand and then turned back into the rest pose of the arm. */
export const HOLD = { ballon: 0.7, friet: 1.05, phone: 0.85, umbrella: 0.95, stick: 0.3, tray: 1.15, trumpet: 1.35, flag: 1.9, palette: 0.7, push: 0.72, lead: 0.3, child: 0.35 };
const hand = (s, a) => { const y = 0.815 - SHOULDER, z = -0.043; return [s * 0.26, SHOULDER + y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; };
const unswing = (g, a) => g.translate(0, -SHOULDER, 0).rotateX(-a).translate(0, SHOULDER, 0);
function held(s, a, build) { const [x, y, z] = hand(s, a); return build(x, y, z).map(([g, color, slot = FIXED]) => piece(unswing(g, a), { color, slot, limb: s < 0 ? ARM_L : ARM_R, py: SHOULDER })); }
const fixed = (g, color, limb = BODY) => piece(g, { color, limb });
const still = (g, color, slot = FIXED) => piece(g, { color, slot, limb: STILL });
const scarf = (cols) => () => [...cols.map((col, i) => fixed(torus(0.062 + i * 0.001, 0.02, 0, 1.488 - i * 0.026, 0.002, Math.PI / 2), col)), ...cols.map((col, i) => fixed(box(0.07, 0.09, 0.016, 0.055, 1.38 - i * 0.09, -0.148 + i * 0.006), col))];
const wheelSmall = (x, y, z, r) => [still(cyl(r, r, 0.045, 10, x, y, z, 0, 0, Math.PI / 2), 0x18181a), still(cyl(r * 0.4, r * 0.4, 0.055, 7, x, y, z, 0, 0, Math.PI / 2), 0xb0b4b8)];
const stripes = (a, b, c2) => scarf([a, b, c2]);

export const ITEMS = {
  scarf: () => [piece(torus(0.063, 0.028, 0, 1.47, 0.002, Math.PI / 2), { slot: ACCENT }), piece(box(0.07, 0.24, 0.02, 0.05, 1.33, -0.14, 0.04), { slot: ACCENT })],
  scarfFC: stripes(0x1f4fc0, 0xf4f4f4, 0x1f4fc0),
  scarfOet: stripes(0xd5202c, 0xf7f4ea, 0xf6c700),
  backpack: () => [piece(ball(0.15, 0.2, 0.1, 0, 1.21, 0.175, 9, 6), { slot: ACCENT }), piece(box(0.18, 0.13, 0.04, 0, 1.13, 0.27), { slot: ACCENT, color: 0xb0b0b0 }), fixed(box(0.04, 0.3, 0.02, -0.11, 1.3, -0.125, 0.1), 0x222228), fixed(box(0.04, 0.3, 0.02, 0.11, 1.3, -0.125, 0.1), 0x222228)],
  bag: () => held(1, 0, (x, y, z) => [[box(0.13, 0.27, 0.27, x + 0.05, y - 0.22, z), 0xc59a62], [torus(0.07, 0.008, x + 0.04, y - 0.06, z, 0, Math.PI / 2, 0, Math.PI, 8), 0x50382a]]),
  tote: () => held(-1, 0, (x, y, z) => [[box(0.09, 0.28, 0.3, x - 0.04, y - 0.23, z), WHITE, ACCENT], [torus(0.075, 0.008, x - 0.03, y - 0.07, z, 0, Math.PI / 2, 0, Math.PI, 8), 0x303034], [cyl(0.012, 0.012, 0.3, 5, x - 0.05, y - 0.05, z + 0.05, 0.4), 0x4a8a2a], [ball(0.045, 0.045, 0.045, x - 0.04, y - 0.06, z - 0.05, 5, 4), 0xd5202c]]),
  phone: () => held(1, HOLD.phone, (x, y, z) => [[box(0.075, 0.15, 0.012, x - 0.04, y + 0.07, z - 0.02, -0.4), 0x14141a], [box(0.062, 0.128, 0.004, x - 0.04, y + 0.07, z - 0.012, -0.4), 0x6ab0e8]]),
  umbrella: () => held(1, HOLD.umbrella, (x, y, z) => [[cyl(0.01, 0.01, 0.92, 5, x - 0.08, y + 0.44, z), 0x444448], [move(new THREE.ConeGeometry(0.6, 0.24, 10, 1, true), x - 0.14, y + 0.86, z), WHITE, ACCENT]]),
  stick: () => held(1, HOLD.stick, (x, y, z) => [[cyl(0.015, 0.015, y, 6, x + 0.015, y / 2, z), 0x5a3a1c], [box(0.03, 0.03, 0.11, x + 0.015, y + 0.01, z + 0.03), 0x3a2414]]),
  rollator: () => {
    const p = [];
    for (const x of [-0.24, 0.24]) p.push(still(cyl(0.016, 0.016, 0.82, 6, x, 0.52, -0.58, 0.18), 0x8a1f2a), still(cyl(0.016, 0.016, 0.9, 6, x, 0.52, -0.55, -0.3), 0x8a1f2a), still(box(0.045, 0.04, 0.14, x, 0.95, -0.42), 0x141418), ...wheelSmall(x, 0.09, -0.77, 0.09), ...wheelSmall(x, 0.09, -0.36, 0.09));
    p.push(still(box(0.5, 0.03, 0.2, 0, 0.62, -0.55), 0x202024), still(box(0.34, 0.2, 0.16, 0, 0.46, -0.66), 0x303238));
    return p;
  },
  pram: () => {
    const p = [];
    for (const x of [-0.24, 0.24]) p.push(still(cyl(0.014, 0.014, 0.66, 6, x * 0.75, 0.82, -0.5, -0.95), 0x9a9ea4), still(cyl(0.014, 0.014, 0.5, 6, x * 0.75, 0.37, -0.83, 0.6), 0x9a9ea4), ...wheelSmall(x, 0.14, -0.62, 0.14), ...wheelSmall(x, 0.14, -1.08, 0.14));
    p.push(still(box(0.42, 0.24, 0.7, 0, 0.68, -0.86), WHITE, ACCENT), still(move(new THREE.SphereGeometry(0.25, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.78, -1.0, -0.5), 0x35383f), still(cyl(0.012, 0.012, 0.38, 5, 0, 1.06, -0.33, 0, 0, Math.PI / 2), 0x222226), still(ball(0.085, 0.08, 0.085, 0, 0.84, -0.92, 7, 5), 0xf0c4a4));
    return p;
  },
  dog: () => {
    const x = 0.62, z = -0.55, d = (g, shade = WHITE) => still(g, shade, ACCENT);
    const p = [d(ball(0.11, 0.12, 0.25, x, 0.33, z, 9, 6)), d(ball(0.09, 0.09, 0.1, x, 0.48, z - 0.27)), d(box(0.07, 0.06, 0.11, x, 0.455, z - 0.38), 0xd0d0d0), still(ball(0.02, 0.018, 0.018, x, 0.47, z - 0.44, 5, 4), 0x141414),
      d(box(0.03, 0.1, 0.06, x - 0.085, 0.52, z - 0.25, 0, 0, -0.2), 0x909090), d(box(0.03, 0.1, 0.06, x + 0.085, 0.52, z - 0.25, 0, 0, 0.2), 0x909090), d(cyl(0.015, 0.028, 0.22, 5, x, 0.47, z + 0.27, 0.9)),
      still(torus(0.062, 0.013, x, 0.41, z - 0.2, -0.5), 0xc8202a)];
    for (const [dx, dz, limb] of [[-0.065, -0.17, LEG_L], [0.065, -0.17, LEG_R], [-0.065, 0.17, LEG_R], [0.065, 0.17, LEG_L]]) p.push(piece(cyl(0.03, 0.022, 0.27, 5, x + dx, 0.135, z + dz), { slot: ACCENT, limb, py: 0.27, pz: z + dz }));
    const [hx, hy, hz] = hand(1, HOLD.lead), a = new THREE.Vector3(hx, hy, hz), b = new THREE.Vector3(x, 0.45, z - 0.18), v = b.clone().sub(a);
    const lead = new THREE.CylinderGeometry(0.006, 0.006, v.length(), 4); lead.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); lead.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    p.push(still(lead, 0x7a1a1a));
    return p;
  },
  tray: () => held(-1, HOLD.tray, (x, y, z) => [[cyl(0.18, 0.18, 0.015, 12, x + 0.03, y + 0.05, z - 0.06), 0x8a8e94], ...[[-0.06, 0.02], [0.07, -0.04], [0.01, -0.1]].flatMap(([dx, dz]) => [[cyl(0.032, 0.026, 0.11, 7, x + 0.03 + dx, y + 0.115, z - 0.06 + dz), 0xe8a020], [cyl(0.033, 0.033, 0.025, 7, x + 0.03 + dx, y + 0.183, z - 0.06 + dz), 0xfaf6e8]])]),
  apron: () => [fixed(box(0.3, 0.5, 0.02, 0, 0.74, -0.152), 0xece7d8), fixed(box(0.18, 0.22, 0.02, 0, 1.12, -0.138, 0.05), 0xece7d8), fixed(tube(0.166, 0.166, 0.035, 10, 0, 0.99, 0).scale(1, 1, 0.74), 0x2a4a34)],
  vest: () => [fixed(lathe([[0.162, 0.96], [0.16, 1.06], [0.182, 1.2], [0.216, 1.34], [0.198, 1.42], [0.085, 1.46]], 0.67), 0xf2790a), fixed(tube(0.178, 0.172, 0.04, 9, 0, 1.12, 0).scale(1, 1, 0.68), 0xe8ece8)],
  trumpet: () => held(1, HOLD.trumpet, (x, y, z) => [[cyl(0.016, 0.016, 0.34, 6, 0.04, y + 0.02, z - 0.06, Math.PI / 2), 0xe8b830], [cyl(0.02, 0.085, 0.13, 10, 0.04, y + 0.02, z - 0.28, Math.PI / 2), 0xf2c840], [box(0.05, 0.08, 0.1, 0.04, y, z - 0.02), 0xd8a828]]),
  drum: () => [fixed(cyl(0.24, 0.24, 0.24, 14, 0, 0.98, -0.34, Math.PI / 2), 0x1f4fc0), fixed(cyl(0.225, 0.225, 0.25, 14, 0, 0.98, -0.34, Math.PI / 2), 0xf4f0e4), fixed(box(0.04, 0.5, 0.015, -0.1, 1.24, -0.16, 0.35), 0xf4f4f4), fixed(box(0.04, 0.5, 0.015, 0.1, 1.24, -0.16, 0.35), 0xf4f4f4)],
  tuba: () => [fixed(torus(0.27, 0.05, 0, 1.2, 0, Math.PI / 2 - 0.55, 0.0, 0, Math.PI * 2, 16), 0xe8b830), fixed(cyl(0.2, 0.05, 0.26, 12, -0.2, 1.93, -0.08, -0.8), 0xf2c840), fixed(cyl(0.045, 0.045, 0.46, 7, -0.22, 1.62, 0.09, 0.1), 0xe8b830)],
  flag: () => held(1, HOLD.flag, (x, y, z) => [[cyl(0.011, 0.011, 0.75, 5, x, y + 0.34, z), 0x55555a], [box(0.015, 0.18, 0.3, x, y + 0.62, z + 0.15), 0xf07f1e]]),
  koffer: () => [still(box(0.36, 0.54, 0.22, 0.24, 0.4, 0.62, -0.35), WHITE, ACCENT), still(box(0.3, 0.02, 0.02, 0.24, 1.0, 0.3), 0x2a2a2e), ...[-0.12, 0.12].flatMap((x) => [still(cyl(0.01, 0.01, 0.42, 4, 0.24 + x, 0.82, 0.4, -0.45), 0x9a9ea4), ...wheelSmall(0.24 + x, 0.045, 0.72, 0.045)])],
  ballon: () => held(1, HOLD.ballon, (x, y, z) => [[cyl(0.004, 0.004, 0.95, 3, x, y + 0.5, z), 0xe8e8e8], [ball(0.17, 0.21, 0.17, x, y + 1.15, z, 9, 7), WHITE, ACCENT]]),
  friet: () => held(-1, HOLD.friet, (x, y, z) => [[move(new THREE.ConeGeometry(0.06, 0.17, 7, 1, true), x + 0.03, y + 0.06, z - 0.03, Math.PI), 0xf4f0e4], ...[-0.03, 0, 0.03, 0.015].map((d, i) => [box(0.014, 0.12, 0.014, x + 0.03 + d, y + 0.16, z - 0.03 + (i % 2 ? 0.02 : -0.015), 0.2 * (i % 3 - 1), 0, d * 8), 0xf0c040])]),
  maaltijdtas: () => [piece(box(0.4, 0.42, 0.34, 0, 1.24, 0.31), { slot: ACCENT }), piece(box(0.41, 0.03, 0.35, 0, 1.36, 0.31), { slot: ACCENT, color: 0xa0a0a0 }), fixed(box(0.04, 0.3, 0.02, -0.11, 1.3, -0.125, 0.1), 0x222228), fixed(box(0.04, 0.3, 0.02, 0.11, 1.3, -0.125, 0.1), 0x222228)],
  palette: () => [...held(-1, HOLD.palette, (x, y, z) => [[ball(0.13, 0.014, 0.1, x + 0.05, y + 0.03, z - 0.05, 9, 4), 0x9a6a38], ...[0xc8202a, 0x2d5fa8, 0xf6c700, 0x2f8a57].map((col, i) => [ball(0.022, 0.012, 0.022, x - 0.01 + i * 0.04, y + 0.045, z - 0.08 + (i % 2) * 0.05, 5, 3), col])]),
    ...held(1, HOLD.palette, (x, y, z) => [[cyl(0.008, 0.008, 0.3, 4, x - 0.03, y + 0.07, z - 0.07, -0.9), 0x4a2a14], [ball(0.016, 0.016, 0.035, x - 0.03, y + 0.165, z - 0.19, 5, 4), 0x2a1c12]])],
  cape: () => [fixed(back(1.42, 0.2, 0.2, 0.36, 0.02).scale(1, 1, 0.8), 0x8a1420), fixed(torus(0.15, 0.045, 0, 1.415, 0.02, Math.PI / 2, 0, 0).scale(1, 1, 0.8), 0xf4f0e4), ...[0, 1, 2, 3, 4].map((i) => fixed(box(0.02, 0.035, 0.012, Math.sin((i - 2) * 0.55) * 0.175, 1.425, -Math.cos((i - 2) * 0.55) * 0.14), 0x1a1a1e))],
  sash: () => [fixed(box(0.07, 0.56, 0.014, 0, 1.2, -0.142, 0.06, 0, 0.62), 0xd5202c), fixed(box(0.025, 0.56, 0.016, 0.022, 1.185, -0.146, 0.06, 0, 0.62), 0xf6c700), fixed(torus(0.11, 0.011, 0, 1.38, -0.075, 1.15, 0, 0), 0xf2c830), fixed(ball(0.04, 0.045, 0.015, 0, 1.27, -0.15, 7, 5), 0xf2c830)],
  chain: () => [fixed(torus(0.12, 0.01, 0, 1.37, -0.072, 1.15, 0, 0), 0xf2c830), fixed(ball(0.032, 0.038, 0.012, 0, 1.25, -0.14, 6, 4), 0xf2c830)],
  stole: () => [fixed(box(0.05, 0.62, 0.012, -0.07, 1.13, -0.142, 0.04), 0x6a2a7a), fixed(box(0.05, 0.62, 0.012, 0.07, 1.13, -0.142, 0.04), 0x6a2a7a), fixed(box(0.04, 0.035, 0.012, 0, 1.475, -0.072), 0xf8f8f8)],
  frog: () => [fixed(ball(0.055, 0.042, 0.06, -0.2, 1.485, 0, 7, 5), 0x4aa82a), ...[-0.022, 0.022].flatMap((x) => [fixed(ball(0.019, 0.019, 0.019, -0.2 + x, 1.53, -0.03, 5, 4), 0x6ac83a), fixed(ball(0.008, 0.008, 0.008, -0.2 + x, 1.533, -0.048, 4, 3), 0x101010)])],
  mustard: () => held(1, 0, (x, y, z) => [[box(0.22, 0.14, 0.28, x + 0.08, y - 0.1, z), 0x9a6a30], [ball(0.1, 0.06, 0.12, x + 0.08, y - 0.03, z, 7, 5), 0xd8b040], [torus(0.12, 0.01, x + 0.08, y - 0.04, z, 0, Math.PI / 2, 0, Math.PI, 10), 0x7a4a20]]),
};
export const ITEM_NAMES = Object.keys(ITEMS);
export const itemGeometry = (name) => merge(ITEMS[name]());


// ---------------------------------------------------------------- the player
/** Lengths of the player's limbs (m); the joints are those of everybody else. */
export const BOT = { dij: HIP - KNEE, scheen: KNEE, boven: 0.3, onder: 0.3, heup: 0.1, schouder: 0.21 };
/** The figure of the player: the same body as `jacket`, finer, and in loose parts with their joint at 0, 0, 0, so knees and elbows can bend (verkeer/eigen.js). haar: hair styles to make. */
export function poppetje(haar) {
  const was = K; K = 1.5; const op = (list, y) => merge(list).translate(0, y, 0), T = (g, shade = WHITE) => piece(g, { slot: TOP, color: shade }), B = (g, shade = WHITE) => piece(g, { slot: BOTTOM, color: shade }), romp = [];
  hips(romp, 0.15); romp.push(T(lathe([[0.168, 0.9], [0.166, 0.96], [0.156, 1.06], [0.172, 1.2], [0.21, 1.33], [0.2, 1.4], [0.07, 1.47]], 0.72)), T(tube(0.174, 0.174, 0.045, 11, 0, 0.915, 0).scale(1, 1, 0.73), 0xb4b4b4), piece(box(0.013, 0.3, 0.012, 0, 1.05, -0.121, -0.03), { color: 0xd8dadc }), piece(box(0.013, 0.17, 0.012, 0, 1.28, -0.142, 0.13), { color: 0xd8dadc }), T(tube(0.066, 0.09, 0.075, 11, 0, 1.45, 0.004), 0xc4c4c4), T(ball(0.12, 0.075, 0.07, 0, 1.4, 0.105, 9, 6), 0xd4d4d4)); // hem, zip, collar, hood
  for (const s of [-1, 1]) romp.push(piece(box(0.012, 0.1, 0.012, s * 0.09, 1.0, -0.102, 0, 0, s * 0.35), { color: 0x4a1410 })); neck(romp);
  const arm = (s) => [T(ball(0.06, 0.06, 0.058, 0, -0.03, 0, 8, 6)), T(cyl(0.058, 0.05, 0.29, 7, s * 0.004, -0.155, 0)), T(ball(0.05, 0.05, 0.05, 0, -0.3, 0, 7, 5))], N = {
    romp: op(romp, -HIP), kop: op([headGeometry()], -NECK_Y), dij: merge([B(cyl(0.09, 0.067, 0.42, 8, 0, -0.2, 0)), B(ball(0.067, 0.067, 0.067, 0, -0.41, 0, 8, 5))]),
    scheen: merge([B(cyl(0.065, 0.052, 0.4, 8, 0, -0.2, 0.002)), piece(ball(0.058, 0.06, 0.07, 0, -0.415, 0.004, 8, 5), { color: 0xf4f2ee }), piece(ball(0.058, 0.048, 0.125, 0, -0.44, -0.04, 9, 5), { color: 0xf4f2ee }), piece(box(0.106, 0.028, 0.25, 0, -0.476, -0.04), { color: 0xc8362c })]), // white shoes, red soles
    bovenL: merge(arm(-1)), bovenR: merge(arm(1)), onder: merge([T(cyl(0.049, 0.041, 0.23, 7, 0, -0.115, 0)), T(cyl(0.044, 0.044, 0.035, 8, 0, -0.225, 0), 0xb4b4b4), piece(ball(0.034, 0.056, 0.043, 0, -0.283, -0.004, 8, 5), { slot: SKIN })]), sjaal: op([itemGeometry('scarfOet')], -HIP) };
  for (const h of haar) N[`haar-${h}`] = op([hairGeometry(h)], -NECK_Y);
  const lok = (x, y, z, a, b, c) => H(ball(a, b, c, x, HEAD_Y + y, z, 8, 5)); N.haar = op([asHead(merge([H(shell(1.09, Math.PI * 0.54, 0.42)), lok(-0.03, 0.108, -0.062, 0.055, 0.03, 0.05), lok(0.035, 0.102, -0.066, 0.052, 0.028, 0.045), lok(0.0, 0.125, -0.015, 0.075, 0.026, 0.065), lok(-0.085, 0.05, 0.012, 0.03, 0.05, 0.055), lok(0.085, 0.05, 0.012, 0.03, 0.05, 0.055), lok(0, 0.04, 0.095, 0.08, 0.07, 0.04)]))], -NECK_Y); // short, a little unruly
  K = was; return N;
}

// ---------------------------------------------------------------- CPU version of the shader rig (player figure, vendors)
/** Applies a pose to a rigged geometry and fills in the colours. anim = [legL, legR, armL, armR], colors = {skin, top, bottom, accent, hair}. */
export function bake(geo, colors, anim = [0, 0, 0, 0], lean = 0) {
  const g = geo.clone(), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, S = g.attributes.slot, R = g.attributes.rig;
  const tint = [null, colors.skin, colors.top, colors.bottom, colors.accent, colors.hair, colors.skin].map((h) => (h === null ? null : new THREE.Color(h ?? 0x888888)));
  const rot = (i, a, py, pz) => { const co = Math.cos(a), si = Math.sin(a), y = P.getY(i) - py, z = P.getZ(i) - pz, ny = N.getY(i), nz = N.getZ(i); P.setY(i, py + y * co - z * si); P.setZ(i, pz + y * si + z * co); N.setY(i, ny * co - nz * si); N.setZ(i, ny * si + nz * co); };
  for (let i = 0; i < P.count; i++) {
    const t = tint[S.getX(i)]; if (t) C.setXYZ(i, C.getX(i) * t.r, C.getY(i) * t.g, C.getZ(i) * t.b);
    const limb = R.getX(i), a = limb >= LEG_L && limb <= ARM_R ? anim[limb - 1] : 0;
    if (limb === LEG_L || limb === LEG_R) { const k = R.getW(i); if (k > 0) rot(i, -(a > 1 ? a : Math.max(0, -a) * 1.1), k, R.getZ(i)); }
    if (a) rot(i, a, R.getY(i), R.getZ(i));
    if (lean && (limb === BODY || limb === ARM_L || limb === ARM_R)) rot(i, -lean, HIP, 0);
  }
  return g;
}
/** Position, normal and colour only, as the old box figures had. */
export function plain(list) { const g = mergeGeometries(list); for (const k of ['uv', 'slot', 'rig']) g.deleteAttribute(k); return mergeVertices(g); }
