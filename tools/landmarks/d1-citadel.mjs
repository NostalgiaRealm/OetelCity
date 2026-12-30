// Citadel (Fort Willem Maria, 1637-1642): main building (house of arrest 1789, barracks 1848, now archive), gate tower, barracks, guard house, powder house, two cannons.
// Measured: outlines, heights, roofs (3DBAG, AHN, aerial 2026). From photos (Commons, Wikipedia): bricks, arched windows below and tall ones above, dormers, portico. Invented: windows of the back sides.
import { L, pand, plane, wall, slab, flat, dakkapel, cannon, coping } from './d1-kit.mjs';
const P0 = L.PLAIN;
const brick = [144, 114, 98], white = [238, 236, 228], stone = [176, 170, 158], tile = [74, 68, 66], win = { p: L.WIN_SASH, pc: white, d: .14 }, arch = { ...win, k: 'round' };

function hoofd(M, api) {
  const g = 6.45, S = [[-79.6, 634.05], [-43.3, 635.25]], E = [[-43.3, 635.25], [-43.35, 663.45]], N = [[-43.35, 663.45], [-79.0, 662.2]], W = [[-79.0, 662.2], [-79.6, 634.05]], up = [4.4, 1.05, 2.25, win], dn = [1.05, 1.15, 2.1, arch], u1 = [2.4, 5, 8.4, 11.6, 14.8, 18], el = (z) => ({ u: 21.6, z, w: .9, h: .9, k: 'circle', p: L.WIN_ONE, pc: white, d: .12, f: .1, fc: white });
  const base = { wall: [L.BRICK, brick], g, top: 14.55, plinth: [.45, stone], eaves: [.75, .5, white], tol: 1.6 };
  pand(M, api, { ...base, bay: 3.2, roof: [L.TILES, tile], flat: [L.FLATROOF, [150, 156, 158]], floors: [dn, up], inner: false, dz: 14.9, sides: [{ at: (s) => s.top < 11, wall: [L.CONCRETE, [190, 188, 180]], floors: null, eaves: null, plinth: null }], roofs: (n, f, t) => f.roof && t < 11 ? [L.CONCRETE, [186, 184, 178]] : undefined, fronts: [
    { a: S[0], b: S[1], floors: [[1.05, 1.15, 2.1, { ...arch, us: u1 }], [4.4, 1.05, 2.25, { ...win, us: [...u1, 28.2] }]], holes: [el(g + 1.9), el(g + 5.1)], extra: (pl) => { dakkapel(M, pl, [2.4, 5.4, 8.4, 11.6, 14.9, 23.4, 31.5], 14.75, { w: 1.35, h: 1.55, back: .9, top: tile, cheek: white }); slab(M, pl, 6.7, 6.85, g, 14, .1, [150, 148, 142]); slab(M, pl, 34.6, 34.75, g, 14, .1, [150, 148, 142]); } },
    { a: E[0], b: E[1], floors: [[1.05, 1.15, 2.1, { ...arch, us: [2.5, 5.2, 9.6, 18.2, 22.6, 25.4] }], [4.4, 1.05, 2.25, { ...win, us: [2.5, 5.2, 9.6, 14, 18.2, 22.6, 25.4] }]], holes: [{ u: 14, z: g, w: 2.5, h: 3.3, k: 'round', p: L.DOOR, pc: [58, 72, 62], d: .5, f: .3, fc: stone, fl: L.STONE }], extra: (pl) => { dakkapel(M, pl, [3.8, 9.6, 14, 18.2, 24.2], 14.75, { w: 1.35, h: 1.55, back: .9, top: tile, cheek: white }); for (const u of [7.2, 20.75]) slab(M, pl, u - .07, u + .07, g, 14, .24, [150, 148, 142]); } },
    { a: N[0], b: N[1], n: 11, extra: (pl) => dakkapel(M, pl, [3, 6.5, 10, 13.5, 17, 24, 28, 32], 14.75, { w: 1.35, h: 1.55, back: .9, top: tile, cheek: white }) },
    { a: W[0], b: W[1], n: 9, extra: (pl) => dakkapel(M, pl, [4, 9, 18, 24], 14.75, { w: 1.35, h: 1.55, back: .9, top: tile, cheek: white }) }] });
}
function toren(M, api) { const g = 6.5; pand(M, api, { g, wall: [L.BRICK, brick], roof: [L.SLATE, [92, 96, 104]], plinth: [.5, stone], eaves: [.4, .3, white], floors: null, sides: [{ at: (s) => s.dir > 130 && s.dir < 200 || s.dir > 310, holes: (i) => [{ u: i.W / 2, z: g, w: 2.9, h: 3.7, k: 'round', p: P0, pc: [44, 40, 38], d: .9, rc: [120, 92, 78], f: .28, fc: stone, fl: L.STONE }, { u: i.W / 2, z: g + 5.4, w: 1.2, h: 1.6, ...win, sill: stone }] }] }); }
function kazerne(M, api) { const g = 6.45; pand(M, api, { g, wall: [L.BRICK, brick], roof: [L.TILES, tile], bay: 3.1, plinth: [.4, stone], eaves: [.35, .4, white], floors: [[1.1, 1.1, 1.9, arch], [4.4, 1.1, 1.3, win]], fronts: [{ a: [-45.09, 686.59], b: [-21.57, 693.07], top: 13.5, floors: [[1.05, 1.1, 1.9, { ...arch, skip: [3] }], [4.4, 1.1, 1.3, win]], n: 7, holes: [{ u: 12.2, z: g, w: 1.4, h: 2.6, k: 'round', p: L.DOOR, pc: [58, 72, 62], d: .2 }], extra: (pl) => { for (const u of [7, 18]) dakkapel(M, pl, [u], 14.6, { w: 1.3, h: 1.2, back: 1, pitch: 1.35, top: tile }); } }] }); }
function wacht(M, api) {
  const g = 5.75, A = [-51.99, 584.74], B = [-41.95, 581.07], ze = 11.5, zt = 13.1, st = [198, 190, 174], red = [158, 92, 72];
  pand(M, api, { g, wall: [L.BRICK, [146, 116, 96]], roof: [L.LEAD, [172, 176, 176]], plinth: [.7, stone], sides: [{ at: (s) => s.W > 10, floors: [[1.5, 1.2, 2.2, { ...win, f: .22, fc: st, sill: st, us: [2.2, 6.6, 11] }]], bands: [[4.1, .18, st, .1], [4.95, .3, st, .2], [5.25, .25, white, .35]], extra: (pl) => { for (let u = .8; u < pl.W; u += 1.25) flat(M, pl, [[u, g + 4.3], [u + .35, g + 4.3], [u + .35, g + 4.9], [u, g + 4.9]], .03, P0, st); for (const u of [0, pl.W - .7]) slab(M, pl, u, u + .7, g, g + 4.1, .06, st, L.STONE); } }],
    fronts: [{ a: A, b: B, wall: null, top: ze }] });
  // portico: three arches on square piers, a window on both sides, pediment over the whole width
  const pl = plane(A, B), W = pl.W, c = W / 2; if (api.far) { wall(M, A, B, g - .5, [[0, ze], [c, zt], [W, ze]], { layer: L.STONE, col: st, g, far: true }); return; }
  const hs = [-1, 0, 1].map((k) => ({ u: c + k * 2.05, z: g, w: 1.55, h: 3.7, k: 'round', p: L.PLASTER, pc: [206, 200, 184], d: 2.2, rc: st, rl: L.STONE, f: .2, fc: st, fl: L.STONE })); wall(M, A, B, g - .5, [[0, ze], [c, zt], [W, ze]], { layer: L.STONE, col: st, g, holes: [...hs, ...[1, W - 1].map((u) => ({ u, z: g + 1.3, w: 1.1, h: 2.1, ...win, f: .16, fc: white }))] });
  for (const k of [-1.5, -.5, .5, 1.5]) { const u = c + k * 2.05; slab(M, pl, u - .3, u + .3, g, g + .35, .14, st, L.STONE); slab(M, pl, u - .32, u + .32, g + 2.75, g + 2.98, .12, white); } slab(M, pl, 0, W, g + 4.05, g + 4.25, .1, white); slab(M, pl, .05, W - .05, g + 4.25, g + 4.95, .03, red, L.BRICK); for (let u = .5; u < W - .4; u += 1.25) slab(M, pl, u, u + .4, g + 4.28, g + 4.92, .06, st, L.STONE);
  slab(M, pl, -.35, W + .35, g + 4.95, g + 5.35, .4, white); for (const [p, q] of [[[-.35, ze - .1], [c, zt + .05]], [[c, zt + .05], [W + .35, ze - .1]]]) { flat(M, pl, [[p[0], p[1] - .1], [q[0], q[1] - .1], [q[0], q[1] + .25], [p[0], p[1] + .25]], .42, P0, white); coping(M, pl, [p, q].map(([u, z]) => [u, z + .25]), .42, -.3, white, P0, .06); }
  for (let k = 0; k < 3; k++) slab(M, pl, c - 3.3 - k * .3, c + 3.3 + k * .3, g - .9, g - .15 - k * .16, .5 + k * .32, stone, L.STONE);
}
function kruit(M, api) { const g = 6.4; pand(M, api, { g, wall: [L.BRICK, [138, 104, 86]], roof: [L.TILES, tile], plinth: [.35, stone], floors: null, sides: [{ at: (s) => s.dir > 300 && s.W > 4, holes: (i) => i.A[0] < -16 ? [{ u: i.W - .3 - .9, z: g, w: 1.5, h: 2.5, k: 'round', p: L.DOOR, pc: [70, 62, 52], d: .3, f: .2, fc: stone }] : [] }] }); }
function kanonnen(M, api) { for (const [x, y] of [[-87.1, 614], [-84.4, 610.4]]) { const z = api.H(x, y); M.box(x, y, z, 1.7, .9, .12, L.CONCRETE, [170, 166, 158], { rot: -2.6 }); if (!api.far) cannon(M, x, y, z + .12, -2.6, [50, 52, 54], 3); } }

export default [
  { id: 'd1-citadel', naam: 'Citadel', soort: 'gebouw', bag: '0796100000249934', build: hoofd },
  { id: 'd1-citadel-toren', bag: '0796100000224321', build: toren },
  { id: 'd1-citadel-kazerne', bag: '0796100000244010', build: kazerne },
  { id: 'd1-citadel-wacht', naam: 'Wachtgebouw Citadel', soort: 'gebouw', bag: '0796100000257880', build: wacht },
  { id: 'd1-citadel-kruithuis', bag: '0796100000208559', build: kruit },
  { id: 'd1-citadel-kanonnen', at: [-85.7, 612.2], build: kanonnen },
];
