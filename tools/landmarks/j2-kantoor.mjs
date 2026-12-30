// Campus Hambaken Timber, Hambakenwetering 1 (2025): wooden office of five storeys, 44 x 19 m.
// Measured on the aerial photo of 2026: north front (large panes in a grid, the middle closed with vertical boards), height, roof with sedum, solar panels and installations. Assumed: the same grid on the other sides, entrance in the east.
import { L, kader, dozen, plane, wall, flat, plaat, kolom } from './d4-kit.mjs';

const HOUT = [206, 178, 142], HOUT2 = [178, 148, 112], KOZ = [60, 60, 62], P0 = L.PLAIN;
function build(M, api) {
  const T = kader(-621.07, 2976.7, -77.44), G = Math.min(...[[0, 0], [44.2, 0], [44.2, 18.9], [0, 18.9]].map((p) => api.H(...T(...p)))), v = 3.8, zt = G + 19.7, far = api.far, r = { p: L.R_GROOT, pc: KOZ, d: far ? 0 : .28, rc: HOUT2 };
  const kop = { ramen: [[1.2, 6.9, .45, 2.9, { ...r, rij: [2, 2.45] }], [-6.9, -1.2, .45, 2.9, { ...r, rij: [2, 2.45] }]] }, lang = (o) => ({ ramen: [[.6, -.6, .45, 2.9, { ...r, rij: [14, 2.4], ...o }]] });
  dozen(M, api, T, [{ r: [0, 0, 44.2, 18.9], z: [G - .4, zt], west: kop, oost: kop, zuid: lang({}), noord: lang({}), dak: { dak: [L.GRIND, [150, 88, 70]], col: [226, 222, 212], rand: .5 } }], { muur: [L.SCHROOT, HOUT], f0: G + .15, v });
  if (far) return; const z = zt - .5, vlak = (q, h, layer, col, uv) => M.poly(T.R(...q).map((p) => [...p, z + h]), [[0, 0], [uv[0], 0], [uv[0], uv[1]], [0, uv[1]]], layer, col, {}), kast = (q, h, col) => M.box(...T((q[0] + q[2]) / 2, (q[1] + q[3]) / 2), z, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2, h, P0, col, { rot: T.rot });
  vlak([4.5, 5.2, 40, 14.6], .06, L.FLATROOF, [206, 204, 198], [9, 2]); for (const q of [[4.5, 2.2, 39, 4.8], [7, 14.9, 38, 17]]) { vlak(q, .4, L.ZONPANEEL, [34, 40, 56], [30, 2]); const c = T.R(...q); for (let i = 0; i < 4; i++) { const pl = plane(c[i], c[(i + 1) % 4]); flat(M, pl, [[0, z], [pl.W, z], [pl.W, z + .4], [0, z + .4]], 0, P0, [70, 72, 78], {}); } }
  kast([4.6, 6, 9, 10.6], 2.3, [214, 214, 210]); kast([10, 6.4, 13.6, 9.6], 1.5, [150, 154, 158]); kast([30.5, 6, 34.5, 10.8], 2.3, [214, 214, 210]); kast([35.4, 6.6, 38.4, 10], 1.4, [150, 154, 158]); kast([14.4, 7, 15.6, 8.6], 1.1, [182, 186, 188]);
  // wooden canopy above the entrance on the garden side
  const l = T.R(20.6, 18.9, 26.6, 21.6); plaat(M, l, G + 3.5, G + 3.8, P0, HOUT2); for (const [u, w] of [[20.9, 21.4], [26.3, 21.4]]) kolom(M, ...T(u, w), G - .3, G + 3.5, .11, HOUT2, { n: 4, rot: T.rot });
}
export default [{ id: 'j2-hambaken-timber', naam: 'Campus Hambaken Timber', soort: 'gebouw', bag: '0796100001047008', build }];
