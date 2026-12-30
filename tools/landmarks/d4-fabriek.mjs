// The former dairy at the Pieter Langendijksingel (1960, enlarged later) and two of its neighbours in the Tesselschadestraat.
// Measured (AHN, 3DBAG, aerial photos 2022-2026): outlines, heights, the 4 x 13 shell roofs, chimney 39.7 m, silos on the north side. From photos: cream sheet hall, blue window strips, brick chimney.
// The row of silos along the street is gone since 2026: only the low wall is left. Estimated: the fronts on the north and west side, the doors.
import { L, kader, stapel, dozen, rondom, slab, flat, hek, plane, staaf } from './d4-kit.mjs';

const WIT = [226, 226, 222], CREME = [222, 218, 204], GRIJS = [168, 170, 168], ZINK = [186, 190, 190], DAK = { dak: [L.FLATROOF, [84, 84, 84]], col: [196, 196, 190] }, STEEN = [150, 116, 94];

function zuivel(M, api) { // frame: u along the street from the south-west corner of the shell hall, v to the north
  const T = kader(1699, -502, 4.42), far = api.far, g = 4.6, ruit = { p: L.D4_BAND, pc: [70, 92, 120] };
  // shell hall: 4 bays of 14.55 m, curved shells that rise to the north, glass towards the north in between
  const B = 14.55, U = [0, 1, 2, 3, 4].map((i) => i * B), V0 = [0, 4.6, 4.6, 4.6], V1 = 60.4, n = far ? 4 : 8, boog = (t) => 4 * t * (1 - t), dal = 11.4;
  for (let k = 0; k < 4; k++) {
    const m = far ? 1 : 13, d = (V1 - V0[k]) / m, hoog = (t) => dal + 2.5 * boog(t), laag = (t) => dal + 1.35 * boog(t), p = (i, v, f) => [...T(U[k] + .25 + (B - .5) * i / n, v), f(i / n)];
    for (let r = 0; r < m; r++) { const v0 = V0[k] + r * d, v1 = v0 + d; for (let i = 0; i < n; i++) {
      M.poly([p(i, v0, far ? hoog : laag), p(i + 1, v0, far ? hoog : laag), p(i + 1, v1, hoog), p(i, v1, hoog)], [[i * .45, 0], [i * .45 + .45, 0], [i * .45 + .45, 1], [i * .45, 1]], L.PLASTER, WIT, {});
      if (!far && r < m - 1) M.poly([p(i + 1, v1, laag), p(i, v1, laag), p(i, v1, hoog), p(i + 1, v1, hoog)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [74, 88, 98], {});
      if (r === 0) M.poly([p(i, v0, () => dal), p(i + 1, v0, () => dal), p(i + 1, v0, far ? hoog : laag), p(i, v0, far ? hoog : laag)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, GRIJS, {});
      if (r === m - 1) M.poly([p(i + 1, v1, () => dal), p(i, v1, () => dal), p(i, v1, hoog), p(i + 1, v1, hoog)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, GRIJS, {});
    } }
  }
  if (!far) for (let k = 0; k <= 4; k++) { const v0 = V0[Math.min(3, Math.max(0, k - (k > 1 ? 1 : 0)))], u0 = Math.max(0, U[k] - .3), u1 = Math.min(U[4], U[k] + .3); M.poly([[...T(u0, v0), dal + .05], [...T(u1, v0), dal + .05], [...T(u1, V1), dal + .05], [...T(u0, V1), dal + .05]], [[0, 0], [.2, 0], [.2, 14], [0, 14]], L.LEAD, [128, 130, 130], {}); }
  const plaatwerk = { muur: [L.GOLF, GRIJS], ramen: [] }, steen = { muur: [L.BRICK, STEEN], ramen: [] };
  dozen(M, api, T, [
    { r: [0, 0, B, V1], z: [g, dal], dak: null, oost: null, noord: steen, west: { ...steen, tot: dal }, zuid: { ...steen, na: (pl, W) => flat(M, pl, [[1.2, g + .1], [5.4, g + .1], [5.4, g + 4.3], [1.2, g + 4.3]], .04, L.GOLF, [96, 112, 124]) } },
    { r: [B, 4.6, U[4], V1], z: [g, dal], dak: null, oost: null, west: null, noord: { ...steen, na: (pl, W) => { for (const u of [4, 22, 34]) flat(M, pl, [[u, g + .1], [u + 3.6, g + .1], [u + 3.6, g + 4], [u, g + 4]], .04, L.GOLF, [104, 116, 124]); } }, zuid: plaatwerk },
    { r: [B, 0, U[4] + 12.4, 4.6], z: [g, 8.3], dak: DAK, noord: null, west: null, alg: { muur: [L.GOLF, [176, 178, 174]], ramen: [] }, oost: null }, // low strip along the street, where the silos stood
    { r: [-15.6, 28.8, -1, 60.6], z: [g, 15.6], dak: DAK, oost: { van: 11 }, alg: { muur: [L.PANEEL, [206, 208, 204]], f0: 4.7, v: 3.5 }, zuid: { ramen: [[.8, -.8, .9, 1.9, ruit]] }, west: { ramen: [[1, -1, .9, 1.9, { ...ruit, k: [1, 2] }]] }, noord: { ramen: [[1, -1, .9, 1.9, { ...ruit, k: [1, 2] }]] } },
    { r: [U[4], 4.6, 71.4, 48.4], z: [g, 11.8], dak: DAK, west: null, noord: null, alg: plaatwerk }, { r: [U[4], 48.4, 73.6, 60.2], z: [g, 13.9], dak: DAK, west: { van: 11 }, alg: plaatwerk },
    { r: [71.4, .6, 122.9, 36.6], z: [g, 17], dak: DAK, noord: null, alg: { muur: [L.GOLF, CREME], ramen: [] }, west: { van: 11 }, oost: {} }, { r: [71.6, 36.6, 132.6, 50.4], z: [g, 20.7], dak: DAK, alg: { muur: [L.GOLF, CREME], ramen: [] }, zuid: { van: 17 }, oost: { na: (pl, W) => flat(M, pl, [[2, g + .1], [6.4, g + .1], [6.4, g + 4.6], [2, g + 4.6]], .04, L.GOLF, [120, 126, 130]) } },
  ]);
  { const a = T(122.9, 1), b = T(122.9, 36.6), pl = plane(a, b); slab(M, pl, 1, pl.W - .4, 9, 9.4, 3.2, [196, 196, 190], L.PLAIN); if (!far) for (let i = 0; i < 7; i++) flat(M, pl, [[2.4 + i * 4.7, g + 1.1], [5.4 + i * 4.7, g + 1.1], [5.4 + i * 4.7, g + 4.1], [2.4 + i * 4.7, g + 4.1]], .04, L.GOLF, [112, 118, 124]); } // loading docks
  if (!far) { const r = [T(U[4] + .4, 48), T(U[4] + .4, 5), T(71, 5)]; hek(M, r, 11.8, 1.1, 'buis', [196, 198, 196]); for (const v of [30, 36, 42]) M.box(...T(62, v), 11.8, 3.2, 1.6, 1.7, L.GOLF, ZINK, { rot: T.rot }); staaf(M, [...T(66, 46), 12.5], [...T(66, 24), 12.5], .22, ZINK); staaf(M, [...T(66.8, 46), 12.5], [...T(66.8, 24), 12.5], .22, ZINK); }
  // chimney and silos
  M.frustum(1731.5, -435.5, 4.2, 1.75, 38.9, 1.05, far ? 6 : 12, L.BRICK, [176, 146, 116], { s: .33 }); M.frustum(1731.5, -435.5, 38.9, 1.2, 39.7, 1.2, far ? 6 : 12, L.BRICK, [122, 98, 80], { s: .33, cap: true });
  for (const [x, y, r, z] of [[1693.75, -432.4, 3, 14.4], [1700.5, -432.3, 3, 14.8], [1713.1, -434.3, 2.7, 15.6], [1694, -438.7, 3, 14.6], [1700.9, -438.4, 3, 15], [1781.5, -441.6, 3.9, 21.4]]) { const k = far ? 7 : 14; M.frustum(x, y, 4.2, r, z, r, k, L.PLAIN, r > 3.5 ? CREME : ZINK, {}); M.frustum(x, y, z, r, z + 1, r * .15, k, L.PLAIN, WIT, { cap: true }); if (!far) staaf(M, [x + r + .2, y, 5], [x + r + .2, y, z + .8], .12, GRIJS); }
}

/** Tesselschadestraat 18-20: flat office building of brown brick; street front with cream bands, dark doors and window strips (photo); the back is estimated. */
function tessel18(M, api) {
  const BR = [112, 90, 78], CR = [222, 219, 206], steen = { muur: [L.BRICK, BR], f0: 5.7, v: 3.05 }, ruit = { p: L.D4_BAND, pc: WIT }, raam = { ...steen, ramen: [[1.5, -1.5, 1, 1.4, { ...ruit, rij: [4, 1.8], p: L.WIN_ONE }]] };
  const voor = (steenBoven) => ({ muur: [L.PLAIN, CR], f0: 5.7, v: 3.05, ramen: [[.5, -.5, 0, 2.5, { p: L.D4_BAND, pc: [60, 74, 96], k: [0, 0] }], [.5, -.5, .85, 1.5, { ...ruit, k: [1, 1] }]], na: steenBoven ? (pl, W) => { for (const [a, b] of [[0, 1.2], [W * .32, W * .4], [W * .66, W * .74], [W - 1.2, W]]) flat(M, pl, [[a, 8.4], [b, 8.4], [b, 11.4], [a, 11.4]], .04, L.BRICK, BR, {}); } : undefined });
  rondom(M, api, [[1716, -414.3], [1738.6, -418.5], [1741.2, -403.3], [1718.9, -399]], 5.2, 11.5, (i) => [voor(false), null, raam, { ...steen, ramen: [[3, 5, 1, 1.4, { p: L.WIN_ONE, pc: WIT, n: 1 }]] }][i], { dak: DAK });
  rondom(M, api, [[1739.5, -414.2], [1771.7, -421.2], [1773.9, -409.4], [1741.2, -403.3]], 5.2, 12, (i) => [voor(true), steen, raam, null][i], { dak: DAK });
  rondom(M, api, [[1722.7, -399.7], [1737.7, -402.5], [1738.8, -396.6], [1723.9, -393.8]], 5.2, 8.7, (i) => i ? steen : null, { dak: DAK });
  { const r = [[1738.6, -418.5], [1739.5, -414.2], [1741.2, -403.3]]; stapel(M, api, r[0], r[1], 5.2, 11.5, steen); }
}
/** Tesselschadestraat 28: hall of grey sheets with a red roof edge and a red door (photo). */
function hal28(M, api) {
  const R = [172, 40, 44], r = [[1825.4, -429.2], [1836.6, -380.4], [1807.2, -374.2], [1796.2, -422.4]], rand = (pl, W) => slab(M, pl, 0, W, 15.1, 15.55, .08, R, L.PLAIN);
  rondom(M, api, r, 5.2, 15.4, (i) => ({ muur: [L.GOLF, [176, 180, 182]], ramen: [], na: (pl, W) => { rand(pl, W); if (i === 3) { flat(M, pl, [[4, 5.4], [8.6, 5.4], [8.6, 9.8], [4, 9.8]], .04, L.GOLF, R); flat(M, pl, [[12, 5.4], [17, 5.4], [17, 9.8], [12, 9.8]], .04, L.GOLF, [96, 104, 110]); } } }), { dak: { dak: [L.FLATROOF, [176, 178, 176]], col: R } });
}

export default [
  { id: 'd4-zuivelfabriek', soort: 'industrie', bag: '0796100000264285', also: ['0796100000217597'], far: 'both', build: zuivel },
  { id: 'd4-tesselschadestraat18', bag: '0796100000205045', build: tessel18 }, { id: 'd4-tesselschadestraat28', bag: '0796100000244356', build: hal28 },
];
