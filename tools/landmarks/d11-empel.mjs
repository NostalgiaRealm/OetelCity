// Landmarks of Kom Empel: the church of Saint Landelinus with its square tower and open lantern, the former town hall with its double stairs, the presbytery and the horse on the globe at the Brink.
// Measured: outline and roofs (3D model). From pictures on Wikimedia Commons: materials, colours, number and kind of openings. Invented: exact places of openings on the sides that no picture shows.
import { L, WIT, assen, balk, bol, dunhek, flat, lantaarn, lijst, oudhuis, pand, plint, prism, ngon, rij, op, ring, schoorsteen, slab, staaf, statue, vlaggenmast } from './d11-kit.mjs';
const BR = [138, 88, 70], PAN = [80, 80, 84], DEUR = [150, 72, 48], ZIJ = [168, 70, 50], BETON = [200, 196, 186];

/** Sint-Landelinuskerk (1949). */
function kerk(M, api) {
  const rond = (u, z, w, h, x = {}) => ({ u, z, w, h, k: 'round', p: L.WIN_LEAD, pc: [186, 190, 186], d: .22, rc: [214, 206, 192], sill: BETON, ...x });
  pand(M, api, { muur: [L.BRICK, BR], dak: [L.TILES, PAN], marge: 1.2, gevels: [
    { a: [1607.1, 4611.2], b: [1614.8, 4595.6], o: [...op([5.2, 7.5, 9.9, 12.2], rond(0, 6.6, 1.15, 3.3)), { u: 7.75, z: .1, w: 1.5, h: 3.3, k: 'round', p: L.DOOR, pc: DEUR, d: .45, rc: [150, 100, 80] }, { u: 9.65, z: .1, w: 1.5, h: 3.3, k: 'round', p: L.DOOR, pc: DEUR, d: .45, rc: [150, 100, 80] }, { u: 2.5, z: .1, w: 1.15, h: 2.4, p: L.DOOR, pc: ZIJ, d: .3 }, { u: 14.9, z: .1, w: 1.15, h: 2.4, p: L.DOOR, pc: ZIJ, d: .3 }], na: (pl, W, g) => voorgevel(M, pl, W, g) },
    { a: [1614.8, 4595.6], b: [1638.8, 4607.7], o: rij(6, 26.9, rond(0, 2, 1.25, 2.9), 1.6) },
    { a: [1625.9, 4620.6], b: [1607.1, 4611.2], o: rij(5, 21, rond(0, 2, 1.25, 2.9), 1.2) },
    { a: [1638.9, 4607.5], b: [1644.8, 4595.7], o: rij(3, 13.2, rond(0, 1, .9, 1.9)) }, { a: [1662.6, 4587.9], b: [1668.7, 4592.3], o: rij(2, 7.5, rond(0, 1, .9, 1.7)) }, { a: [1668.7, 4592.3], b: [1655.9, 4610.2], o: rij(6, 22, { z: 1, w: 1, h: 1.5, p: L.WIN_T, pc: WIT, sill: BETON }) }, { a: [1649.8, 4605.4], b: [1662.6, 4587.9], o: rij(6, 21.7, { z: 1, w: 1, h: 1.5, p: L.WIN_T, pc: WIT, sill: BETON }) },
    { a: [1641.1, 4629.4], b: [1630.2, 4623.9], o: rij(3, 12.2, rond(0, 1.6, 1.1, 2.2)) },
    // the tower: sound holes on the four sides
    ...[[[1638.5, 4612.3], [1646, 4616.1]], [[1646, 4616.1], [1642.3, 4623.5]], [[1642.1, 4623.5], [1634.8, 4619.9]], [[1634.8, 4619.9], [1638.5, 4612.3]]].map(([a, b]) => ({ a, b, o: op([2.9, 5.4], { z: 10.1, w: 1, h: 2.4, k: 'round', p: L.SHUTTER, pc: [92, 90, 86], d: .25, sill: BETON }) })),
  ] });
  const x = 1640.4, y = 4617.9; lantaarn(M, x, y, 20, { r: 1.35, h: 2.3, voet: .9, top: 1.7, col: [118, 148, 136], cap: [112, 142, 130], n: 8 });
  if (api.far) return; for (let k = 0; k < 4; k++) { const a = -1.11 + k * Math.PI / 2, c = ngon(x + 1.5 * Math.cos(a), y + 1.5 * Math.sin(a), .01, 3); void c; M.box(x + 1.42 * Math.cos(a), y + 1.42 * Math.sin(a), 20.9, .06, .62, 1.24, L.CLOCK ?? L.PLAIN, [236, 234, 226], { rot: a }); }
  bol(M, [x, y, 25.6], ...assen(0, .42, .42, .42), [60, 62, 64], { n: 8, m: 5 }); staaf(M, [x, y, 24.6], [x, y, 28.4], .05, [54, 56, 58]); staaf(M, [x - .55, y, 27.5], [x + .55, y, 27.5], .045, [54, 56, 58]); slab(M, { P: (u, z, d) => [x + u, y + d, z] }, -.45, .35, 28.4, 28.75, .02, [176, 146, 70]);
}

function voorgevel(M, pl, W, g) {
  for (const [u, h] of [[1.75, 7.2], [4.05, 9.4], [W - 4.05, 9.4], [W - 1.75, 7.2]]) { slab(M, pl, u - .38, u + .38, g - .3, g + h * .55, .75, BR, L.BRICK); slab(M, pl, u - .34, u + .34, g + h * .55, g + h, .42, BR, L.BRICK); }
  slab(M, pl, 6.7, W - 6.7, g + 3.62, g + 3.95, .16, BETON); for (const u of [5.55, W - 5.55]) { slab(M, pl, u - .4, u + .4, g - .1, g + 1.5, 1.25, BR, L.BRICK, { back: .45 }); const p = pl.P(u, g + 1.5, .85); statue(M, p[0], p[1], p[2], 1.75, Math.atan2(pl.n[1], pl.n[0]), [226, 224, 216]); }
  for (const u of [6.45, W - 6.45]) slab(M, pl, u - .13, u + .13, g + 2.7, g + 3.25, .3, [42, 43, 45]); slab(M, pl, W / 2 - .07, W / 2 + .07, g + 10.2, g + 11.9, .1, [48, 49, 51]); slab(M, pl, W / 2 - .5, W / 2 + .5, g + 11.2, g + 11.34, .1, [48, 49, 51]);
}

/** Former town hall (1963): tall windows in pairs on the main floor, white door with stone surround at the top of a double flight of steps, small lantern. */
function raadhuis(M, api) {
  const raam = { w: 1.25, h: 2.5, z: 5.7, p: L.WIN_CROSS, pc: WIT, sill: BETON, d: .12 }, laag = { w: 1.25, h: 1.5, z: 2.4, p: L.WIN_T, pc: WIT, sill: BETON, d: .12 };
  pand(M, api, { muur: [L.BRICK, [172, 156, 136]], dak: [L.TILES, [88, 80, 76]], gevels: [
    { a: [1548.7, 4507.8], b: [1561.7, 4518.3], o: [...op([1.7, 3.6, 7.3, 9.4, 13.1, 15], raam), ...op([1.7, 3.6, 13.1, 15], laag), { u: 8.35, z: 1.75, w: 1.7, h: 2.75, p: L.DOOR, pc: [236, 234, 228], d: .3, rc: BETON }], na(pl, W, g) {
      const m = 8.35; slab(M, pl, m - 1.25, m - .92, g + 1.6, g + 4.75, .14, BETON); slab(M, pl, m + .92, m + 1.25, g + 1.6, g + 4.75, .14, BETON); slab(M, pl, m - 1.35, m + 1.35, g + 4.62, g + 4.98, .24, BETON);
      slab(M, pl, m - 1.7, m + 1.7, g - .3, g + 1.75, 1.9, [168, 150, 130], L.BRICK); flat(M, pl, ring({ u: m, z: g + .05, w: 1.3, h: 1.35, k: 'round' }), 1.93, L.PLAIN, [56, 52, 50], {});
      for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const a = m + s * (1.7 + k * .31), b = a + s * .31; slab(M, pl, Math.min(a, b), Math.max(a, b), g - .3, g + 1.75 - .19 * (k + 1), 1.9, [190, 184, 172], L.CONCRETE, {}); }
      const h = (u, z) => pl.P(u, z, 1.85), WR = [238, 237, 232]; for (const s of [-1, 1]) { balk(M, h(m + s * 1.7, g + 2.75), h(m + s * 4.5, g + 1.02), .035, WR); balk(M, h(m + s * 1.7, g + 2.3), h(m + s * 4.5, g + .55), .02, WR); for (let k = 0; k < 6; k++) { const u = m + s * (1.7 + k * .56), z = g + 1.75 - Math.max(0, k * .56 / .31) * .19; balk(M, h(u, z), h(u, z + 1.02), .022, WR); } } balk(M, h(m - 1.7, g + 2.75), h(m + 1.7, g + 2.75), .035, WR); for (let k = 0; k < 7; k++) balk(M, h(m - 1.7 + k * .566, g + 1.75), h(m - 1.7 + k * .566, g + 2.75), .02, WR);
      plint(M, pl, g, .5, [120, 112, 104]); lijst(M, pl, g + 9.25, .3, .32, WIT); } },
    { a: [1561.7, 4518.3], b: [1557, 4524.2], o: [...op([2, 5.5], raam), ...op([2, 5.5], laag)] }, { a: [1557, 4524.2], b: [1543.9, 4513.7], o: [...rij(6, 16.8, { ...raam, h: 1.8 }, .6), ...rij(6, 16.8, laag, .6)] }, { a: [1543.9, 4513.7], b: [1548.7, 4507.8], o: [...op([2, 5.5], raam), ...op([2, 5.5], laag)] },
  ] });
  lantaarn(M, 1553, 4515.8, 14.5, { r: .95, h: 1.7, voet: .7, top: 1.3, col: WIT, cap: [92, 94, 98], n: 8 }); if (api.far) return; vlaggenmast(M, 1553, 4515.8, 18.4, 4.2, null); schoorsteen(M, 1558.6, 4519.4, 13.3, 15.8, .5, .4, .68, [160, 144, 126]);
}

/** Presbytery beside the church. */
const pastorie = (M, api) => oudhuis(M, api, { muur: [L.BRICK, [122, 84, 78]], dak: [L.TILES, [82, 76, 78]], voor: 255, bay: 2.5, w: 1.15, h: [1.75, 1.45], raam: { p: L.WIN_CROSS, pc: WIT }, deur: { pc: [70, 92, 80] }, schoorsteenkleur: [122, 84, 78], kroon: WIT, zolder: true });

/** Bronze horse with rider on a globe, on a brick and concrete foot, at the Brink. */
function paard(M, api) {
  const x = 1535.6, y = 4537.6, g = api.H(x, y), B = [104, 88, 62], r = .6, f = [Math.cos(r), Math.sin(r)], P = (u, v, z) => [x + f[0] * u - f[1] * v, y + f[1] * u + f[0] * v, g + z];
  M.box(x, y, g - .2, .85, .85, .95, L.BRICK, [150, 98, 78], { rot: r }); M.box(x, y, g + .75, 1, 1, .2, L.CONCRETE, [196, 192, 182], { rot: r }); prism(M, ngon(x, y, .32, 8), g + .95, g + 1.15, L.PLAIN, B); bol(M, P(0, 0, 1.85), ...assen(r, .8, .8, .8), [112, 100, 72], { n: 12, m: 8 });
  bol(M, P(0, 0, 3.35), ...assen(r, .78, .3, .34, .18), B, { n: 9, m: 6 }); for (const [u, v, a] of [[.5, .15, .7], [.55, -.15, .95], [-.5, .15, -.25], [-.5, -.15, -.45]]) staaf(M, P(u, v, 3.25), P(u + a * .35, v, 2.62), .1, B, { r1: .05, n: 5 }); staaf(M, P(.6, 0, 3.5), P(1.05, 0, 4.15), .2, B, { r1: .12, n: 6 }); bol(M, P(1.22, 0, 4.18), ...assen(r, .32, .12, .14, -.5), B, { n: 7, m: 4 }); staaf(M, P(-.72, 0, 3.4), P(-1.15, 0, 2.85), .07, B, { r1: .03, n: 4 });
  staaf(M, P(-.05, 0, 3.6), P(.05, 0, 4.35), .17, B, { r1: .13, n: 6 }); bol(M, P(.08, 0, 4.58), ...assen(r, .14, .13, .17), B, { n: 7, m: 5 }); for (const s of [-1, 1]) { staaf(M, P(0, s * .22, 3.62), P(.3, s * .34, 3.05), .09, B, { r1: .06, n: 5 }); staaf(M, P(.04, s * .17, 4.25), P(.55, s * .22, 3.95), .055, B, { n: 4 }); }
}
void dunhek;

export default [
  { id: 'd11-landelinuskerk', naam: 'Sint-Landelinuskerk', soort: 'kerk', bag: '0796100000266537', far: 'both', build: kerk },
  { id: 'd11-raadhuis-empel', naam: 'Oud-gemeentehuis Empel', soort: 'gebouw', bag: '0796100000210634', far: 'both', build: raadhuis },
  { id: 'd11-pastorie-empel', naam: 'Pastorie Empel', soort: 'gebouw', bag: '0796100000217049', far: 'both', build: pastorie },
  { id: 'd11-paard-brink', naam: 'Ruiter op de wereldbol', soort: 'kunst', at: [1535.6, 4537.6], clearProps: 4, build: paard },
];
