// Shapes for the buses. Two tools:
//   Bouw  collects triangles (boxes, tubes, turned shapes) in one mesh with colour, kind of surface and bone per vertex.
//   Huid  is the skin of a bus: a flat drawing (u = along the outline, v = up the wall) on which panels are stamped, later windows over earlier paint, and then bent around the body.
//         So every colour edge, window and door is real geometry with a sharp edge, and no texture is needed.
// Frame of a bus: x right, y up, z BACK, origin on the road under the middle of the front axle; metres.
import * as THREE from 'three';

/** Kinds of surface, read by the shader (materiaal.js). LICHT + n = lamp n of uLicht. */
export const S = { mat: 0, lak: 1, ruit: 2, metaal: 3, led: 4, binnen: 5, balg: 6, glas: 7, schaduw: 8, scherm: 9, licht: 16 };
export const L = { dim: 0, dag: 1, achter: 2, rem: 3, links: 4, rechts: 5, binnen: 6, zij: 7, deur: 8, aantal: 9 }; // deur = red strip inside above the doors, blinks while they close
/** Bones: 0 = body, 1 = rear body of an articulated bus (only for the bellows, that hang between both), 2 and 3 = steered front wheels (left, right), 4 and 5 = second and third axle, 6 and up = door leaves. */
export const BOT = { romp: 0, achter: 1, wielL: 2, wielR: 3, as2: 4, as3: 5, deur: 6, weg: 13, aantal: 14 }; // weg = stays on the road (shadow)

const rgb = (c) => { const n = typeof c === 'number' ? c : parseInt(String(c).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
/** Surface: colour, kind, light 0..1 that reaches it (1 = outside), bone. */
export const stof = (kleur, soort = S.mat, licht = 1, bot = 0) => ({ c: rgb(kleur), k: soort, s: Math.round(licht * 255), b: bot });
export const metBot = (m, bot) => ({ ...m, b: bot });

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export class Bouw {
  constructor() { this.d = []; this.i = []; this.n = 0; this.m = null; }
  get driehoeken() { return this.i.length / 3; }
  /** Everything added inside f goes through matrix m first. */
  met(m, f) { const old = this.m; this.m = old ? new THREE.Matrix4().multiplyMatrices(old, m) : m; f(this); this.m = old; return this; }
  op(x, y, z, f, ry = 0) { const m = new THREE.Matrix4(); if (ry) m.makeRotationY(ry); m.setPosition(x, y, z); return this.met(m, f); }
  p(x, y, z, nx, ny, nz, m, u = 0, v = 0) {
    if (this.m) { _v.set(x, y, z).applyMatrix4(this.m); _n.set(nx, ny, nz).applyMatrix3(_m3.getNormalMatrix(this.m)).normalize(); x = _v.x; y = _v.y; z = _v.z; nx = _n.x; ny = _n.y; nz = _n.z; }
    this.d.push(x, y, z, nx, ny, nz, m.c[0], m.c[1], m.c[2], m.s, m.b, m.k, u, v); return this.n++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  /** Flat quad, corners anticlockwise seen from the front; uv = LED texture corners (0..255) of a, b, c, d. */
  vlak(a, b, c, d, m, uv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const k = [a, b, c, d].map((q, j) => this.p(...q, nx, ny, nz, m, uv?.[j][0], uv?.[j][1])); this.tri(k[0], k[1], k[2]); this.tri(k[0], k[2], k[3]);
  }
  /** Box between two corners; `zonder` leaves faces out: l r (x), o b (under, top), v a (front, back). */
  doos(x0, x1, y0, y1, z0, z1, m, zonder = '') {
    const w = (c) => !zonder.includes(c);
    if (w('l')) this.vlak([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m); if (w('r')) this.vlak([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m);
    if (w('o')) this.vlak([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], m); if (w('b')) this.vlak([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], m);
    if (w('v')) this.vlak([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m); if (w('a')) this.vlak([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m);
  }
  /** Box on the middle of its floor. */
  kist(x, y, z, bx, hy, dz, m, zonder) { this.doos(x - bx / 2, x + bx / 2, y, y + hy, z - dz / 2, z + dz / 2, m, zonder); }
  /** Box with bevelled top edges (roof units). */
  kap(x0, x1, y0, y1, z0, z1, f, m, mt = m) {
    const X0 = x0 + f, X1 = x1 - f, Z0 = z0 + f, Z1 = z1 - f, ym = y1 - f; this.doos(x0, x1, y0, ym, z0, z1, m, 'ob');
    this.vlak([x0, ym, z0], [x0, ym, z1], [X0, y1, Z1], [X0, y1, Z0], m); this.vlak([x1, ym, z1], [x1, ym, z0], [X1, y1, Z0], [X1, y1, Z1], m); this.vlak([x1, ym, z0], [x0, ym, z0], [X0, y1, Z0], [X1, y1, Z0], m); this.vlak([x0, ym, z1], [x1, ym, z1], [X1, y1, Z1], [X0, y1, Z1], m); this.vlak([X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], mt);
  }
  /** Round bar from a to b. */
  staaf(a, b, r, m, n = 6, dop = false) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), e = Math.abs(d.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), s = new THREE.Vector3().crossVectors(d, e).normalize(), t = new THREE.Vector3().crossVectors(d, s), k = [];
    for (let i = 0; i < n; i++) { const h = i / n * Math.PI * 2, c = Math.cos(h), q = Math.sin(h), nx = s.x * c + t.x * q, ny = s.y * c + t.y * q, nz = s.z * c + t.z * q; k.push([this.p(A.x + nx * r, A.y + ny * r, A.z + nz * r, nx, ny, nz, m), this.p(B.x + nx * r, B.y + ny * r, B.z + nz * r, nx, ny, nz, m)]); }
    for (let i = 0; i < n; i++) { const p = k[i], q = k[(i + 1) % n]; this.tri(p[0], q[1], p[1]); this.tri(p[0], q[0], q[1]); }
    if (dop) for (const [P, w] of [[A, -1], [B, 1]]) { const c = this.p(P.x, P.y, P.z, d.x * w, d.y * w, d.z * w, m), l = k.map((_, i) => { const h = i / n * Math.PI * 2, x = s.x * Math.cos(h) + t.x * Math.sin(h), y = s.y * Math.cos(h) + t.y * Math.sin(h), z = s.z * Math.cos(h) + t.z * Math.sin(h); return this.p(P.x + x * r, P.y + y * r, P.z + z * r, d.x * w, d.y * w, d.z * w, m); }); for (let i = 0; i < n; i++) w > 0 ? this.tri(c, l[i], l[(i + 1) % n]) : this.tri(c, l[(i + 1) % n], l[i]); }
  }
  /** Bar along several points. */
  buis(pts, r, m, n = 6) { for (let i = 1; i < pts.length; i++) this.staaf(pts[i - 1], pts[i], r, m, n); }
  /** Turned shape around the x axis: profile = list of [radius, x, surface of the ring from here to the next point]. Flat shading along the profile. */
  draai(prof, n, y = 0, z = 0) {
    for (let j = 1; j < prof.length; j++) {
      const [r0, x0, m] = prof[j - 1], [r1, x1] = prof[j], dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr) || 1, nr = dx / l, nx = -dr / l, k = [];
      for (let i = 0; i <= n; i++) { const h = i / n * Math.PI * 2, c = Math.cos(h), s = Math.sin(h); k.push([this.p(x0, y + r0 * c, z + r0 * s, nx, nr * c, nr * s, m), this.p(x1, y + r1 * c, z + r1 * s, nx, nr * c, nr * s, m)]); }
      for (let i = 0; i < n; i++) { const p = k[i], q = k[i + 1]; if (r0 > 1e-6) this.tri(p[0], q[0], q[1]); if (r1 > 1e-6) this.tri(p[0], q[1], p[1]); }
    }
  }
  /** Ellipsoid. */
  bol(x, y, z, rx, ry, rz, m, nu = 8, nv = 5) {
    const k = []; for (let j = 0; j <= nv; j++) { const t = j / nv * Math.PI, r = []; for (let i = 0; i <= nu; i++) { const h = i / nu * Math.PI * 2, a = Math.sin(t) * Math.cos(h), b = Math.cos(t), c = Math.sin(t) * Math.sin(h), l = Math.hypot(a / rx, b / ry, c / rz); r.push(this.p(x + a * rx, y + b * ry, z + c * rz, a / rx / l, b / ry / l, c / rz / l, m)); } k.push(r); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (j) this.tri(k[j][i], k[j][i + 1], k[j + 1][i + 1]); if (j < nv - 1) this.tri(k[j][i], k[j + 1][i + 1], k[j + 1][i]); }
  }
  geometrie() {
    const n = this.n, d = this.d, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), R = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const o = i * 14; for (let j = 0; j < 3; j++) { P[i * 3 + j] = d[o + j]; N[i * 4 + j] = Math.round(d[o + 3 + j] * 127); C[i * 4 + j] = d[o + 6 + j]; } C[i * 4 + 3] = d[o + 9]; for (let j = 0; j < 4; j++) R[i * 4 + j] = Math.max(0, Math.min(255, Math.round(d[o + 10 + j]))); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aN', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aR', new THREE.BufferAttribute(R, 4));
    g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
}

// ---- flat polygons (convex, anticlockwise, points [u, v])
const EPS = 1e-6;
const opp = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
/** Part of p where a*u + b*v <= c. */
function helft(p, a, b, c) {
  const out = [], n = p.length; for (let i = 0; i < n; i++) { const q = p[i], r = p[(i + 1) % n], dq = a * q[0] + b * q[1] - c, dr = a * r[0] + b * r[1] - c; if (dq <= EPS) out.push(q); if ((dq < -EPS && dr > EPS) || (dq > EPS && dr < -EPS)) { const t = dq / (dq - dr); out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } }
  return out.length > 2 && opp(out) > 1e-7 ? out : null;
}
const doosVan = (p) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };
/** Convex hull: strips in the corners must stay convex. */
function bol2(p) { const q = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), kr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const r of l) { while (h.length > 1 && kr(h.at(-2), h.at(-1), r) <= 1e-9) h.pop(); h.push(r); } h.pop(); return h; }; return [...half(q), ...half(q.reverse())]; }
/** Rounded rectangle; r = one radius or [bottom left, bottom right, top right, top left]. */
export function rond(x0, y0, x1, y1, r = 0, n = r <= .05 ? 1 : r < .11 ? 2 : 4) {
  const R = Array.isArray(r) ? r : [r, r, r, r], out = [], k = [[x0, y0, 1, 1, Math.PI], [x1, y0, -1, 1, Math.PI * 1.5], [x1, y1, -1, -1, 0], [x0, y1, 1, -1, Math.PI / 2]];
  k.forEach(([x, y, sx, sy, h], j) => { const q = R[j]; if (!q) { out.push([x, y]); return; } for (let i = 0; i <= n; i++) { const t = h + i / n * Math.PI / 2; out.push([x + sx * q + q * Math.cos(t), y + sy * q + q * Math.sin(t)]); } }); return out;
}

/** Joins neighbouring pieces of the same paint when together they are still convex: stamping cuts a lot of needless pieces. */
function smelt(l) {
  const r = (q) => `${Math.round(q[0] * 2e4)},${Math.round(q[1] * 2e4)}`, zelfde = (a, b) => a === b || (!a.uv && !b.uv && a.k === b.k && a.b === b.b && a.s === b.s && a.c.every((v, i) => v === b.c[i])), draai = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  for (let bezig = true; bezig;) { bezig = false; const E = new Map(), dood = new Set(), bij = []; l.forEach((s, i) => s.p.forEach((a, k) => E.set(`${r(a)}|${r(s.p[(k + 1) % s.p.length])}`, i)));
    for (let i = 0; i < l.length; i++) { if (dood.has(i)) continue; const P = l[i].p, n = P.length; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], j = E.get(`${r(b)}|${r(a)}`); if (j === undefined || j === i || dood.has(j) || !zelfde(l[i].m, l[j].m)) continue; const Q = l[j].p, q0 = Q.findIndex((c, t) => r(c) === r(b) && r(Q[(t + 1) % Q.length]) === r(a)), U = []; for (let t = 1; t <= n; t++) U.push(P[(k + t) % n]); for (let t = 2; t < Q.length; t++) U.push(Q[(q0 + t) % Q.length]);
      const m = U.length, teken = Math.sign(U.reduce((s, c, t) => s + c[0] * U[(t + 1) % m][1] - c[1] * U[(t + 1) % m][0], 0)); if (U.some((c, t) => draai(U[(t + m - 1) % m], c, U[(t + 1) % m]) * teken < -1e-7)) continue; const p = U.filter((c, t) => Math.abs(draai(U[(t + m - 1) % m], c, U[(t + 1) % m])) > 1e-7); if (p.length < 3) continue; dood.add(i); dood.add(j); bij.push({ p, m: l[i].m }); bezig = true; break; } }
    if (bezig) l = l.filter((_, i) => !dood.has(i)).concat(bij); }
  return l;
}
export class Huid {
  /** o: W half width, zv/za front and rear end, rv/ra corner radii in plan, zS/zE where the flat side begins and ends, boogV/boogA bulge of front and rear, helV(y)/helA(y) how far front and rear lean back,
   *  y0 lower edge, yr where the roof edge starts, Rx/Ry its size, kV/kA how much deeper the roof edge is at the front and rear, val inward lean of the side above yB; nh/nd steps in corners and roof edge, stap = step across the front */
  constructor(o) {
    Object.assign(this, { W: 1.275, rv: .3, ra: .2, boogV: .1, boogA: .03, helV: () => 0, helA: () => 0, y0: .3, Rx: .25, Ry: .25, kV: 1, kA: 1, val: .02, yB: 1.2, nh: 6, nd: 5, stap: .25, strook: .12, yV: [], yA: [], knik: null, balg: .62, kruin: 0, yK: 2.6 }, o);
    this.zS ??= this.zv + this.boogV + this.rv; this.zE ??= this.za - this.boogA - this.ra;
    this.uH = this.W - this.rv; this.uS = this.uH + this.rv * Math.PI / 2; this.uE = this.uS + this.zE - this.zS; this.uA = this.uE + this.ra * Math.PI / 2; this.U = this.uA + this.W - this.ra;
    this.boogL = (this.Rx + this.Ry) * Math.PI / 4; this.v1 = this.yr + this.boogL; this.H = this.yr + this.Ry;
    const w = Math.max(0, ...this.yV.map((y) => this.wijk(y, 0)[2])); this.lv = w > .05 ? w + .36 : 0;
    this.st = [{ p: [[-this.U, this.y0], [this.U, this.y0], [this.U, this.v1], [-this.U, this.v1]], m: o.basis }];
  }
  /** Height and inward shift at drawing height v. */
  /** Front and rear at height y, d inside the wall: [z front, z rear, how far the side begins further back, how far it ends earlier]. */
  wijk(y, d) { const f = this.zv + this.boogV + this.helV(y) + d * this.kV, r = this.za - this.boogA - this.helA(y) - d * this.kA; return [f, r, Math.max(0, f + .06 - this.zS), Math.max(0, this.zE - r + .06)]; }
  prof(v) { const t0 = Math.max(0, this.val * (Math.min(v, this.yr) - this.yB)); if (v <= this.yr) return [v, t0]; const h = Math.min(1, (v - this.yr) / this.boogL) * Math.PI / 2; return [this.yr + this.Ry * Math.sin(h), t0 + this.Rx * (1 - Math.cos(h))]; }
  punt(u, v) {
    const s = u < 0 ? -1 : 1, a = Math.min(Math.abs(u), 2 * this.U - Math.abs(u)), [y, d] = this.prof(v), w = this.W - d; let x, z;
    const [zf, zr, sv, sa] = this.wijk(y, d), zS = this.zS + sv, zE = this.zE - sa, lv = this.lv || 1.6;
    if (a <= this.uS) { const r = Math.max(this.rv - d, .03), xc = w - r; let c = 1; if (a <= this.uH) x = a / this.uH * xc; else { const h = (a - this.uH) / this.rv; x = xc + r * Math.sin(h); c = Math.cos(h); } z = zS - (zS - zf) * c - this.boogV * (1 - (x / w) ** 2); }
    else if (a <= this.uE) { x = w; z = this.zS + a - this.uS; if (sv) z += sv * Math.max(0, 1 - (z - this.zS) / lv); if (sa) z -= sa * Math.max(0, 1 - (this.zE - z) / 1.6); }
    else { const r = Math.max(this.ra - d, .03), xc = w - r; let c = 1; if (a >= this.uA) x = Math.max(0, (this.U - a) / (this.U - this.uA) * xc); else { const h = (this.uA - a) / this.ra; x = xc + r * Math.sin(h); c = Math.cos(h); } z = zE + (zr - zE) * c + this.boogA * (1 - (x / w) ** 2); }
    return [Math.abs(u) > this.U ? -s * x : s * x, this.kruin && (a < this.uS || a > this.uE) ? y + this.kruin * (1 - (x / w) ** 2) * Math.max(0, Math.min(1, (v - this.yK) / (this.v1 - this.yK))) : y, z]; // a rounded roof shows in the top edge of front and rear
  }
  normaal(u, v) {
    const e = 1e-3, m = Math.abs(Math.abs(u) - this.U) < 1e-6 ? 1 : 0, a = this.punt(u - e, v), b = this.punt(u + e, v), lo = Math.max(this.y0, v - e), hi = Math.min(this.v1 - 1e-6, v + e), c = this.punt(u, lo), d = this.punt(u, hi), p = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], q = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    let x = q[1] * p[2] - q[2] * p[1], y = q[2] * p[0] - q[0] * p[2], z = q[0] * p[1] - q[1] * p[0]; const l = Math.hypot(x, y, z) || 1; if (m) return [0, y / l, Math.sqrt(Math.max(0, 1 - (y / l) ** 2))]; return [x / l, y / l, z / l];
  }
  /** Drawing coordinate of a place on the side: z behind the front axle at height v, s = 1 right, -1 left. Also in the round corners, where it depends on the height. */
  uZ(z, s = 1, v = 1) {
    const [y, d] = this.prof(v), [f, r, sv] = this.wijk(y, d), w = this.lv ? sv : 0, zS = this.zS + w;
    if (z < zS) { const c = Math.min(1, (zS - z) / Math.max(.02, zS - f)); return s * (this.uH + this.rv * Math.acos(c)); }
    if (z > this.zE) { const c = Math.min(1, (z - this.zE) / Math.max(.02, r - this.zE)); return s * (this.uA - this.ra * Math.acos(c)); }
    let t = z - this.zS; if (t < this.lv) t = (t - w) / (1 - w / this.lv); return s * (this.uS + t);
  }
  /** Stamps a convex polygon in drawing coordinates; m = null cuts a hole, m.hoek = marker to find the piece later. */
  stempel(poly, m) {
    let p = poly.slice(); if (opp(p) < 0) p.reverse(); const b = doosVan(p);
    if (b[2] > this.U + EPS) { const l = helft(p, 1, 0, this.U), r = helft(p, -1, 0, -this.U); if (l) this.stempel(l, m); if (r) this.stempel(r.map(([u, v]) => [u - 2 * this.U, v]), m); return; }
    if (b[0] < -this.U - EPS) { const l = helft(p, -1, 0, this.U), r = helft(p, 1, 0, -this.U); if (l) this.stempel(l, m); if (r) this.stempel(r.map(([u, v]) => [u + 2 * this.U, v]), m); return; }
    p = helft(p, 0, -1, -this.y0); if (p) p = helft(p, 0, 1, this.v1); if (!p) return; const out = [];
    for (const s of this.st) {
      const c = s.b ??= doosVan(s.p); if (c[0] >= b[2] - EPS || c[2] <= b[0] + EPS || c[1] >= b[3] - EPS || c[3] <= b[1] + EPS) { out.push(s); continue; }
      let rest = s.p; const weg = []; for (let i = 0; i < p.length && rest; i++) { const q = p[i], r = p[(i + 1) % p.length], a = r[1] - q[1], e = q[0] - r[0], l = Math.hypot(a, e); if (l < 1e-9) continue; const A = a / l, E = e / l, C = A * q[0] + E * q[1], o = helft(rest, -A, -E, -C); if (o) weg.push(o); rest = helft(rest, A, E, C); }
      if (!rest) { out.push(s); continue; } for (const w of weg) out.push({ p: w, m: s.m });
    }
    if (m) out.push({ p, m }); this.st = out;
  }
  /** Side panel in (z, y), convex; s = 1 right, -1 left, 0 both. In the round corners it is laid on in thin strips. */
  zij(s, pts, m) {
    let p = pts.slice(); if (opp(p) < 0) p.reverse(); for (const k of s ? [s] : [1, -1]) { const M = typeof m === 'function' ? m(k) : m;
      const zS = this.zS + this.lv; let mid = helft(p, -1, 0, -zS); mid = mid && helft(mid, 1, 0, this.zE); if (mid) this.stempel(mid.map(([z, v]) => [this.uZ(z, k, v), v]), M);
      for (const deel of [helft(p, 1, 0, zS), helft(p, -1, 0, -this.zE)]) { if (!deel) continue; const [, a, , e] = doosVan(deel), lo = Math.max(a, this.y0), hi = Math.min(e, this.v1), n = Math.max(1, Math.ceil((hi - lo) / this.strook)); if (hi <= lo) continue;
        for (let i = 0; i < n; i++) { let q = helft(deel, 0, -1, -(lo + (hi - lo) * i / n)); q = q && helft(q, 0, 1, lo + (hi - lo) * (i + 1) / n); if (q) this.stempel(bol2(q.map(([z, v]) => [this.uZ(z, k, v), v])), M); } } }
  }
  /** Region between two curves u0(v) and u1(v) from height a to e, in n strips; also mirrored to the left side. */
  strip(u0, u1, a, e, n, m, beide = true) { for (let i = 0; i < n; i++) { const p = a + (e - a) * i / n, q = a + (e - a) * (i + 1) / n, r = [[u0(p), p], [u1(p), p], [u1(q), q], [u0(q), q]]; this.stempel(r, m); if (beide) this.stempel(r.map(([u, v]) => [-u, v]), typeof beide === 'object' ? beide : m); } }
  vak(s, z0, y0, z1, y1, m, r) { this.zij(s, r ? rond(z0, y0, z1, y1, r) : [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], m); }
  /** Front panel in (x, y), x to the right side of the bus; `beide` also stamps the mirrored one. */
  voor(pts, m, beide) { this.stempel(pts.map(([x, v]) => [x, v]), m); if (beide) this.stempel(pts.map(([x, v]) => [-x, v]), typeof beide === 'object' ? beide : m); }
  /** Rear panel in (x, y), x to the right side of the bus. */
  achter(pts, m, beide) { this.stempel(pts.map(([x, v]) => [this.U - x, v]), m); if (beide) this.stempel(pts.map(([x, v]) => [this.U + x, v]), typeof beide === 'object' ? beide : m); }
  /** Bends everything around the body. V = the rigid bodies [{ b: solid, g: glass }, ...]: what lies behind the joint goes to the second one. */
  leg(V) {
    this.st = smelt(this.st);
    const lijnU = [], lijnV = [], lijnF = [], lijnA = [...this.yA]; for (let i = 0; i <= this.nd; i++) lijnV.push(this.yr + this.boogL * i / this.nd); if (this.val) lijnV.push(this.yB); lijnF.push(...this.yV);
    const nf = Math.max(1, Math.round(this.uH / this.stap)), nr = this.boogA > .02 ? Math.max(1, Math.round(nf / 2)) : 1; for (let i = 0; i <= nf; i++) lijnU.push(this.uH * i / nf); for (let i = 1; i <= this.nh; i++) { lijnU.push(this.uH + this.rv * Math.PI / 2 * i / this.nh); lijnU.push(this.uE + this.ra * Math.PI / 2 * (i - 1) / this.nh); } for (let i = 0; i < nr; i++) lijnU.push(this.uA + (this.U - this.uA) * i / nr);
    if (this.lv) lijnU.push(this.uS + this.lv); const U = [...new Set(lijnU.flatMap((u) => [u, -u]))].sort((p, q) => p - q); let st = this.st;
    const deel = (list, a, e, C, waar) => { const out = []; for (const s of list) { const d = doosVan(s.p), k = a ? 0 : 1; if (d[k] >= C - EPS || d[k + 2] <= C + EPS || (waar && !waar(d))) { out.push(s); continue; } const x = helft(s.p, a, e, C), y = helft(s.p, -a, -e, -C); if (x) out.push({ p: x, m: s.m }); if (y) out.push({ p: y, m: s.m }); } return out; };
    for (const c of U) st = deel(st, 1, 0, c); for (const c of lijnV) st = deel(st, 0, 1, c); for (const c of lijnF) st = deel(st, 0, 1, c, (d) => Math.max(Math.abs(d[0]), Math.abs(d[2])) <= this.uS + this.lv + 1e-4); for (const c of lijnA) st = deel(st, 0, 1, c, (d) => Math.min(Math.abs(d[0]), Math.abs(d[2])) >= this.uE - 1e-4);
    if (this.knik != null) { const a = this.uZ(this.knik - this.balg), e = this.uZ(this.knik + this.balg); for (const c of [a, e, -a, -e]) st = deel(st, 1, 0, c); st = st.filter((s) => { const d = doosVan(s.p), m = Math.abs(d[0] + d[2]) / 2; s.achter = m > e; return m < a || m > e; }); }
    // points of neighbours that lie on an edge are added to that edge: no gaps, no sparkling pixels
    const cel = .2, H = new Map(), sl = (u, v) => `${Math.round(u * 2e4)},${Math.round(v * 2e4)}`, gezien = new Set();
    for (const s of st) for (const q of s.p) { const k = sl(q[0], q[1]); if (gezien.has(k)) continue; gezien.add(k); const c = `${Math.floor(q[0] / cel)},${Math.floor(q[1] / cel)}`; let l = H.get(c); if (!l) H.set(c, l = []); l.push(q); }
    const op = (p, q) => { const out = [], dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy, l = Math.sqrt(l2); for (let i = Math.floor(Math.min(p[0], q[0]) / cel - 1e-3); i <= Math.floor(Math.max(p[0], q[0]) / cel + 1e-3); i++) for (let j = Math.floor(Math.min(p[1], q[1]) / cel - 1e-3); j <= Math.floor(Math.max(p[1], q[1]) / cel + 1e-3); j++) for (const r of H.get(`${i},${j}`) ?? []) { const t = ((r[0] - p[0]) * dx + (r[1] - p[1]) * dy) / l2; if (t * l > 2e-4 && (1 - t) * l > 2e-4 && Math.abs((r[0] - p[0]) * dy - (r[1] - p[1]) * dx) / l < 2e-5) out.push([t, r]); } return out.sort((a, c) => a[0] - c[0]).map((r) => r[1]); };
    const idx = new Map(), pt = (B, q, m, s) => { const k = `${s.achter ? 1 : 0}${sl(q[0], q[1])}|${m.id ??= ++teller}`; let i = idx.get(k); if (i === undefined) { const P = this.punt(q[0], q[1]), N = this.normaal(q[0], q[1]), uv = m.uv ? m.uv(q[0], q[1]) : [0, 0]; i = B.p(...P, ...N, m, uv[0], uv[1]); idx.set(k, i); } return i; };
    for (const s of st) {
      const W = V[s.achter ? 1 : 0], B = s.m.k === S.glas ? W.g : W.b, r = [], hoek = []; for (let i = 0; i < s.p.length; i++) { const t = op(s.p[i], s.p[(i + 1) % s.p.length]); hoek.push(r.length); r.push(s.p[i], ...t); }
      const n = r.length, k = r.map((q) => pt(B, q, s.m, s)); let top = -1; if (n === s.p.length) top = 0; else for (let i = 0; i < hoek.length && top < 0; i++) { const a = hoek[i], vorig = hoek[(i + hoek.length - 1) % hoek.length], na = hoek[(i + 1) % hoek.length]; if ((a - vorig + n) % n === 1 && (na - a + n) % n === 1) top = a; }
      if (top >= 0) for (let i = 1; i < n - 1; i++) B.tri(k[top], k[(top + i + 1) % n], k[(top + i) % n]); else { const c = [0, 0]; for (const q of s.p) { c[0] += q[0] / s.p.length; c[1] += q[1] / s.p.length; } const m = pt(B, c, s.m, s); for (let i = 0; i < n; i++) B.tri(m, k[(i + 1) % n], k[i]); }
    }
  }
  /** z of the inside of the front (or rear) at height y and distance x from the middle. */
  voorZ(y, x = 0) { const a = Math.min(Math.abs(x), this.W - .02), u = a <= this.uH ? a : this.uH + this.rv * Math.asin(Math.min(1, (a - this.uH) / this.rv)); return this.punt(u, y)[2]; }
  achterZ(y, x = 0) { const a = Math.min(Math.abs(x), this.W - .02), k = this.W - this.ra; return this.punt(a <= k ? this.U - a / k * (this.U - this.uA) : this.uA - this.ra * Math.asin(Math.min(1, (a - k) / this.ra)), y)[2]; }
  /** Outline at drawing height v, as points from the front centre along the right side to the rear and back; `van`/`tot` limit it in z. */
  omtrek(v, n = 1) { const out = [], us = []; const nf = Math.max(1, Math.round(this.uH / this.stap)); for (let i = 0; i <= nf; i++) us.push(this.uH * i / nf); for (let i = 1; i <= this.nh; i++) us.push(this.uH + this.rv * Math.PI / 2 * i / this.nh); for (let i = 0; i <= this.nh; i++) us.push(this.uE + this.ra * Math.PI / 2 * i / this.nh); us.push(this.U); for (const u of us) out.push(this.punt(u, v)); for (let i = us.length - 2; i > 0; i--) out.push(this.punt(-us[i], v)); return out; }
  /** Closes the body at drawing height v with a flat lid (roof: up = 1, floor: up = -1); `bol` lifts the middle of a roof. */
  deksel(V, v, m, up = 1, bol = 0) {
    const pts = this.omtrek(v).map((p) => [p[0], p[1], p[2]]), half = pts.length / 2, delen = this.knik == null ? [[-99, 99, 0]] : [[-99, this.knik - this.balg, 0], [this.knik + this.balg, 99, 1]];
    for (const [z0, z1, lijf] of delen) { const M = m, b = V[lijf].b, r = []; for (let i = 0; i <= half; i++) { const p = pts[i], q = pts[i === 0 ? 0 : i === half ? half : pts.length - i]; r.push([p, q]); } const st = []; for (let i = 0; i < r.length; i++) { const [p, q] = r[i]; if (p[2] >= z0 && p[2] <= z1) st.push([p, q]); const nx = r[i + 1]; if (nx) for (const c of [z0, z1]) if (p[2] < c && nx[0][2] > c) { const t = (c - p[2]) / (nx[0][2] - p[2]), l = (a, e) => a.map((w, j) => w + (e[j] - w) * t); st.push([l(p, nx[0]), l(q, nx[1])]); } }
      const k = st.map(([p, q]) => [b.p(q[0], q[1], q[2], 0, up, 0, M), b.p((p[0] + q[0]) / 2, p[1] + bol * (this.kruin ? (p[0] / this.W) ** 2 : Math.min(1, Math.abs(p[0]))), (p[2] + q[2]) / 2, 0, up, 0, M), b.p(p[0], p[1], p[2], 0, up, 0, M)]);
      for (let i = 1; i < k.length; i++) for (let j = 0; j < 2; j++) { const A = k[i - 1][j], B = k[i - 1][j + 1], C = k[i][j + 1], D = k[i][j]; if (up > 0) { b.tri(A, C, B); b.tri(A, D, C); } else { b.tri(A, B, C); b.tri(A, C, D); } } }
  }
}
let teller = 0;
