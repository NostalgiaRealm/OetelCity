// Toolkit of district D6 (Noord, Orthen): the helpers of Zuid plus a few of our own. No landmarks in this file.
import { L, plane, flat, wall, slab } from './d4-kit.mjs';
export * from './d4-kit.mjs';
export const { PI, sin, cos, hypot, min, max, abs, round, ceil, floor, atan2, sqrt } = Math;
/** "x,y x,y" => points (world metres, y = north). */
export const P = (s) => s.split(' ').map((p) => p.split(',').map(Number));
export const tint = (c, k) => c.map((v) => max(0, min(255, round(v * k))));
/** Outside normal of a wall face of the 3D model, as a compass direction in degrees (0 = north, 90 = east). */
export const wind = (n) => (Math.atan2(n[0], n[1]) * 180 / PI + 360) % 360;
/** Does the face look towards the compass direction deg (within tol degrees)? */
export const naar = (n, deg, tol = 25) => Math.abs((wind(n) - deg + 540) % 360 - 180) < tol;
/** Middle of a face [x, y]. */
export const hart = (f) => { const r = f.rings[0]; return [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length]; };
/** Horizontal band on a wall plane, only seen near by. */
export const lijn = (M, pl, z0, z1, d, col, layer = L.PLAIN, u0 = 0, u1 = pl.W) => slab(M, pl, u0, u1, z0, z1, d, col, layer, { ends: false });
/** Clock without a face: twelve strokes and two hands on the brick. */
export function wijzers(M, pl, u, z, r, col) { const Q = (a, r0, r1, w) => { const c = cos(a), s = sin(a); flat(M, pl, [[u + c * r0 + s * w, z + s * r0 - c * w], [u + c * r1 + s * w, z + s * r1 - c * w], [u + c * r1 - s * w, z + s * r1 + c * w], [u + c * r0 - s * w, z + s * r0 + c * w]], .06, L.PLAIN, col, { shade: 1 }); }; for (let i = 0; i < 12; i++) Q(i * PI / 6, r * .72, r, r * .05); Q(PI * .72, -.1, r * .55, r * .05); Q(PI * .16, -.12, r * .8, r * .04); }
/** Three rows of solar panels on a flat roof, tilted to the south. r: rectangle [x, y, along, deep, rows], rot in radians. */
export function zon(M, x, y, z, rot, len, rows, gap = 1.9) { const c = cos(rot), s = sin(rot), T = (u, v, h) => [x + u * c - v * s, y + u * s + v * c, z + h]; for (let k = 0; k < rows; k++) { const v = (k - (rows - 1) / 2) * gap; M.poly([T(-len / 2, v - .5, .12), T(len / 2, v - .5, .12), T(len / 2, v + .5, .42), T(-len / 2, v + .5, .42)], [[0, 0], [round(len / 1.7), 0], [round(len / 1.7), 1], [0, 1]], L.ZONPANEEL, [40, 48, 66], { two: false }); M.poly([T(len / 2, v + .5, .42), T(len / 2, v + .5, .02), T(-len / 2, v + .5, .02), T(-len / 2, v + .5, .42)], [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, [120, 122, 124], { shade: .8 }); } }
