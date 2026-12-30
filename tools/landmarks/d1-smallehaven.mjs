// Smalle Haven 135-139: warehouse and home with a parabolic brick gable and a pointed bay under a green copper hood. Measured: place, width 6.8 m, roof, height 14.3 m (BAG, 3DBAG). From two photos (Commons): shape of the gable,
// bay, doors, windows, colours. Estimated: heights of the windows (scaled from the photo).
import { L, pand, plane, wall, face, flat, slab, ring, mid } from './d1-kit.mjs';
const STEEN = [98, 66, 55], WIT = [236, 234, 228], ZWART = [40, 41, 43], KOPER = [124, 178, 160], P0 = L.PLAIN, UV4 = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
function gevel(M, api) {
  const g = 5.1, a = [-236.72, 299.25], b = [-235.6, 292.45], pl = plane(a, b), n = [pl.n[0], pl.n[1], 0], top = [[0, 14.65], [.5, 15.75], [1, 16.75], [1.5, 17.65], [2.1, 18.55], [2.7, 19.15], [3.3, 19.4], [3.9, 19.15], [4.5, 18.35], [5.1, 17], [5.7, 15.4], [6.3, 13.6], [pl.W, 12.2]];
  const raam = (u, z, w, h) => ({ u, z: g + z, w, h, p: L.WIN_T, pc: WIT, sill: WIT }), deur = (u, w, h) => ({ u, z: g + .05, w, h, p: L.D_PLANK, pc: ZWART });
  pand(M, api, { g, wall: [L.STEEN, STEEN], roof: [L.TILES, [150, 92, 72]], floors: null, sides: [{ at: (s) => s.x < -236.05 && s.W < 3, wall: null }], roofs: (v, f) => mid(f)[0] < -236.35 ? null : undefined,
    fronts: [{ a, b, top, wall: [L.STEEN, STEEN], holes: [raam(.95, 5.7, 1.3, 2.4), raam(5.85, 5.5, .75, 2.3), { ...raam(.85, 1.2, .6, 1.5) }, deur(1.75, .75, 2.5), deur(3.3, 1.9, 3), deur(5.1, .7, 2.4), raam(6.05, 1.2, .45, 1.4)], bands: [[3.5, .16, WIT, .04]] }] });
  const P = (u, z, d) => pl.P(u, g + z, d), u0 = 1.95, um = 3.35, u1 = 4.75, uit = 1.05, K = [[u0, um, -1], [um, u1, 1]]; if (api.far) { for (const [p, q, k] of K) face(M, [P(p, 4, k < 0 ? 0 : uit), P(q, 4, k < 0 ? uit : 0), P(um, 13.6, .05)], [[0, 0], [1, 0], [.5, 3]], P0, STEEN, n); return; }
  // stone coping along the curve
  for (let i = 0; i + 1 < top.length; i++) { const [p, q] = [top[i], top[i + 1]]; face(M, [pl.P(p[0], p[1], .06), pl.P(q[0], q[1], .06), pl.P(q[0], q[1], -.32), pl.P(p[0], p[1], -.32)], UV4(.6, .2), L.STEEN, [80, 56, 48], [0, 0, 1]); }
  for (const [p, q, k] of K) { const A = P(p, 0, k < 0 ? 0 : uit).slice(0, 2), B = P(q, 0, k < 0 ? uit : 0).slice(0, 2), w = Math.hypot(B[0] - A[0], B[1] - A[1]), q2 = plane(A, B);
    wall(M, A, B, g + 4.8, g + 9.3, { layer: L.STEEN, col: STEEN, g, holes: [{ u: w / 2, z: g + 5.7, w: 1.05, h: 2.3, p: L.WIN_T, pc: WIT, sill: WIT }] });
    // white foot with slanting brackets, white window band
    const v = k < 0 ? [[0, 3], [.45, 3], [.75, 3.5], [w, 4], [w, 4.8], [0, 4.8]] : [[0, 4], [w - .75, 3.5], [w - .45, 3], [w, 3], [w, 4.8], [0, 4.8]]; flat(M, q2, v.map(([u, z]) => [u, g + z]), .03, P0, WIT);
    flat(M, q2, [[0, g + 9.3], [w, g + 9.3], [w, g + 10.65], [0, g + 10.65]], .03, P0, WIT); for (const u of [w * .28, w * .74]) flat(M, q2, ring({ u, z: g + 9.45, w: .62, h: 1.05 }), .05, L.WIN_ONE, WIT, { uv: 'one', shade: .95 }); slab(M, q2, 0, w, g + 9.22, g + 9.32, .1, WIT, P0);
    // copper hood in three courses, pointed at the wall
    const H = [[10.65, 1.5, 1.14], [11.75, 1.25, .95], [12.75, .8, .6], [13.75, .02, .03]]; for (let i = 0; i < 3; i++) { const [c, d] = [H[i], H[i + 1]]; face(M, [P(um, c[0], c[2]), P(um + k * c[1], c[0], 0), P(um + k * d[1], d[0], 0), P(um, d[0], d[2])], UV4(.9, .6), L.LEAD, KOPER.map((x) => x * (1 - .05 * (i % 2))), [n[0] - k * n[1] * -.6, n[1] + k * n[0] * -.6, .3]); } }
  face(M, [P(u0, 3.98, 0), P(um, 3.98, uit), P(u1, 3.98, 0)], [[0, 0], [1, 0], [.5, 1]], P0, [150, 148, 142], [0, 0, -1]);
}
export default [{ id: 'd1-smallehaven-135', naam: 'Smalle Haven', soort: 'gebouw', bag: '0796100000218043', build: gevel }];
