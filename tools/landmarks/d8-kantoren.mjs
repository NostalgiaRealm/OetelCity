// The two office buildings at the Rosmalen exit that everybody sees from the motorway: Graafsebaan 65 (27 m) and the tower Graafsebaan 67 (41 m), both 2005.
// Measured: outlines, heights, recesses, the canopy on the roof of 65 (3DBAG). From photos: 65 red-brown brick ends with slit windows, glass long fronts, steel canopy; 67 dark brown brick with rows of small square windows.
// Estimated: storey height, number of windows.
import { L, slab, pand, rij } from './d8-kit.mjs';
import { inRing } from '../lib/geo.mjs';
const W2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), KZ = [206, 210, 212];
/** The car park below the building is open (topographic map); the 3D model only knows that it is there and puts its ceiling at 2 m. Assumed: 3.1 m, with a column every 7.2 m. */
const PLAF = 3.1, til = (l, z) => l.map((f) => ({ ...f, rings: f.rings.map((r) => r.map((p) => Math.abs(p[2] - z) < .06 ? [p[0], p[1], z + PLAF - 2] : p)) }));
function laag(M, api) {
  const onder = api.b.f22.find((f) => f.onder), z0 = onder?.rings[0][0][2] ?? 7.14, dak = z0 + PLAF - 2, b = { ...api.b, f22: til(api.b.f22, z0), f12: til(api.b.f12, z0) };
  if (onder && !api.far) { const R = onder.rings[0], d = [-.9901, .1405], w = [-d[1], d[0]], o = [3905.7, 1430.5]; for (let i = 0; i < 9; i++) for (let j = -1; j < 7; j++) { const x = o[0] + d[0] * (i * 7.2 + .8) + w[0] * (j * 7.2 + .8), y = o[1] + d[1] * (i * 7.2 + .8) + w[1] * (j * 7.2 + .8); if ([[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]].every((q) => inRing(x + q[0], y + q[1], R))) { const h = api.H(x, y); M.box(x, y, h - .2, .22, .22, dak - h + .25, L.CONCRETE, [178, 176, 170], { rot: Math.atan2(d[1], d[0]), top: false }); } } }
  const MU = [L.STEEN, [134, 86, 72]], g = 5.1, z = [.6, 4.2, 7.8, 11.4, 15, 18.6, 22.2];
  const glas = (a, b, z0 = g) => { const W = W2(a, b); return { a, b, z0, o: z.flatMap((q) => rij(Math.max(1, Math.round(W / 7.2)), W, { z: q, w: W / Math.max(1, Math.round(W / 7.2)) - .35, h: 2.6, p: L.K_GLAS, uv: [4, 1], pc: [150, 164, 170], vlak: true })), na: (pl, _, __, ok) => { const n = Math.max(1, Math.round(W / 7.2)), s = W / n; for (const [k, q] of z.entries()) for (let i = 0; i < n; i++) if (ok(k * n + i)) slab(M, pl, i * s, (i + 1) * s, z0 + q - .5, z0 + q - .15, .12, KZ); } }; };
  const steen = (a, b) => { const W = W2(a, b), n = Math.floor(W / 3.4); return { a, b, z0: g, o: z.flatMap((q, k) => rij(n, W, { z: q + .4, w: k % 2 ? .55 : .5, h: 2.1, p: L.R_SMAL, pc: KZ, vlak: true })) }; };
  pand(M, api, { b, muur: MU, dak: [L.FLATROOF, [122, 120, 116]], gevels: [steen([3846.2, 1436.5], [3835.5, 1438]), steen([3835.5, 1438], [3830.5, 1403.1]), glas([3830.5, 1403.1], [3900.9, 1393.1]), steen([3900.9, 1393.1], [3905.3, 1423.9]), glas([3905.7, 1430.5], [3852.9, 1438], dak)] });
}
function toren(M, api) {
  const MU = [L.STEEN, [98, 80, 72]], g = 5.1, F = (a, b) => { const W = W2(a, b), n = Math.max(1, Math.floor(W / 2.75)), o = []; for (let k = 0; k < 12; k++) for (const h of rij(n, W, { z: 1 + k * 3.3, w: 1.35, h: 1.55, p: L.R2_ENKEL ?? L.R_ENKEL, pc: [216, 222, 224], vlak: true }, .3)) o.push(h); return { a, b, z0: g, o }; };
  pand(M, api, { muur: MU, dak: [L.FLATROOF, [122, 120, 116]], gevels: [[[3969.6, 1469], [3954.6, 1471.2]], [[3954.6, 1471.2], [3952.7, 1457.8]], [[3952.7, 1457.8], [3982.1, 1453.6]], [[3982.1, 1453.6], [3984, 1467]], [[3983.2, 1467.1], [3985.4, 1482.2]], [[3985.4, 1482.2], [4000.5, 1480.1]], [[4000.5, 1480.1], [4002.3, 1493.5]], [[4002.3, 1493.5], [3972.9, 1497.7]], [[3972.9, 1497.7], [3971, 1484.3]], [[3971.8, 1484.1], [3970.2, 1473.3]]].map(([a, b]) => F(a, b)) });
}
export default [{ id: 'd8-graafsebaan65', naam: 'Graafsebaan 65', soort: 'gebouw', bag: '0796100000248853', far: 'both', build: laag }, { id: 'd8-graafsebaan67', naam: 'Graafsebaan 67', soort: 'gebouw', bag: '0796100000268826', far: 'both', build: toren }];
