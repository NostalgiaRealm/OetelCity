// The two corner turrets of the Koningsweg. From street photos of 2018 (KartaView): shape, colours. Measured: the houses below them (3DBAG); place of the turrets from the crossing of two photo directions; heights scaled from the photo.
import { L, prism, ngon, cone, shaft, wall, ball, run } from './d1-kit.mjs';
const WIT = [236, 232, 222], { hypot, PI } = Math;
/** White lantern with open arches on a square or round foot, a hood and a spire. */
function toren(M, { far }, { x, y, z0, z1, z2, r, n, hood, top, col, voet }) {
  const k = ngon(x, y, r, n, PI / n); prism(M, ngon(x, y, r * 1.12, n, PI / n), z0, z1, L.BRICK, voet); if (far) { cone(M, ngon(x, y, r * 1.2, 6), z1, [x, y, top], L.LEAD, col); return; }
  for (let i = 0; i < n; i++) { const a = k[i], b = k[(i + 1) % n], w = hypot(b[0] - a[0], b[1] - a[1]); wall(M, a, b, z1, z2, { layer: L.PLAIN, col: WIT, holes: [{ u: w / 2, z: z1 + .45, w: w * .62, h: z2 - z1 - .8, k: 'round', p: L.PLAIN, pc: [70, 74, 80], d: .12 }] }); }
  run(M, ngon(x, y, r * 1.02, n, PI / n), [[0, z1 - .12], [.14, z1 - .06], [.14, z1 + .12], [0, z1 + .16]], L.PLAIN, WIT, { closed: true }); run(M, ngon(x, y, r * 1.02, n, PI / n), [[0, z2 - .2], [.22, z2 - .05], [.26, z2 + .14], [0, z2 + .2]], L.PLAIN, WIT, { closed: true });
  shaft(M, x, y, 0, hood.map(([z, q]) => [z, q]), n, L.LEAD, col); ball(M, x, y, top + .1, .14, [96, 98, 100]);
}
export default [
  { id: 'd1-koningsweg-1-toren', naam: 'Koningsweg', at: [-619, -172.4], build: (M, a) => toren(M, a, { x: -619, y: -172.4, z0: 14.6, z1: 16.8, z2: 20.2, r: 1.3, n: 8, voet: [107, 90, 80], col: [112, 108, 112], top: 32, hood: [[20.3, 1.75], [21, 1.6], [22, 1.5], [23, 1.15], [23.8, .62], [25.4, .48], [32, .04]] }) },
  { id: 'd1-koningsweg-39-toren', naam: 'Koningsweg', at: [-671.1, -272.4], build: (M, a) => toren(M, a, { x: -671.1, y: -272.4, z0: 14.4, z1: 16.6, z2: 19.7, r: 1, n: 8, voet: [106, 74, 62], col: [122, 138, 144], top: 26, hood: [[19.8, 1.5], [20.4, 1.1], [21.4, .68], [22.8, .38], [26, .04]] }) }
];
