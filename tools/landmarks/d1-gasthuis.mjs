// Groot Ziekengasthuis: what is left of the hospital that moved out in 2011. Sisters' house and ward pavilion (1907-1915, J. Vrijman and Th. J. Klompers), Mariapaviljoen, mortuary chapel,
// hospital wing Nieuwstraat 34 (about 1930) and the old Moysus Boschhuis over the Binnendieze.
// Measured: outlines, walls, roofs (3DBAG), turret 34 m. From photos (monument register, Commons, bossche-encyclopedie.nl): brick, bands, arches, balustrades, gables. Estimated: window counts per wall.
import { L, pand, plane, wall, slab, flat, rows, coping, rake, veer, cone, ngon } from './d1-kit.mjs';
const { max, min, round, abs } = Math, P0 = L.PLAIN;
const wit = [236, 234, 224], steen = [206, 196, 172], lei = [100, 100, 108], rood = [140, 84, 70], hard = [126, 124, 118];

// ---- sisters' house and ward pavilion: red brick, light bands, segmental arches with light stones, stone balustrade on the flat roofs
const seg = { p: L.WIN_T, pc: wit, k: 'seg', d: .2, rc: rood, f: .24, fc: steen, sill: steen };
function hek(M, pl, W, z) { slab(M, pl, 0, W, z, z + .16, .1, steen, P0, { back: -.25 }); slab(M, pl, 0, W, z + .86, z + 1.02, .1, steen, P0, { back: -.25 }); const n = max(1, round(W / 5)); for (let i = 0; i <= n; i++) { const u = min(W - .22, max(.22, W * i / n)); slab(M, pl, u - .22, u + .22, z, z + 1.16, .12, rood, L.BRICK, { back: -.32 }); } for (let u = .55; u < W - .4; u += .46) M.poly([[u - .09, z + .16], [u + .09, z + .16], [u + .09, z + .86], [u - .09, z + .86]].map((p) => pl.P(...p, -.06)), [[0, 0], [1, 0], [1, 1], [0, 1]], P0, steen, { two: true }); }
const klompers = (o = {}) => (M, api) => pand(M, api, { samen: .3, g: 5.9, wall: [L.BRICK, rood], roof: [L.SLATE, lei], flat: [L.FLATROOF, [128, 122, 112]], bay: 3.1, dz: 16.4, plinth: [.7, hard], inner: true,
  floors: [[1.15, 1.25, 2.35, seg], [5.55, 1.25, 2.25, seg]], bands: [.9, 2.6, 4.7, 7].map((z) => [z, .15, steen, .05]),
  sides: [{ at: (s) => s.W < 1.7, floors: null, bands: null }, { at: (s) => s.top > 24, floors: [[1.2, .8, 2.2, seg], [5.6, .8, 2.2, seg], [9.6, .8, 1.6, seg]], n: 1, bay: undefined, minW: 1 }],
  extra: (pl, i) => { if (i.W < 1.2) return; slab(M, pl, -.05, i.W + .05, i.top - .5, i.top - .16, .2, steen); if (i.top < 16.2 && i.top > 15.2 && i.W > 2.5) hek(M, pl, i.W, i.top); }, ...o });
function zusterhuis(M, api) { klompers()(M, api); if (api.far) return; cone(M, ngon(95.6, 101.2, .16, 5), 33.7, [95.6, 101.2, 35.6], P0, [70, 72, 74]); }

// ---- Mariapaviljoen: five pavilions with clipped roofs, white frames, white diamonds in the brick
function maria(M, api) {
  const b = [122, 80, 66], w = { p: L.WIN_T, pc: wit, d: .16, rc: b, f: .1, fc: wit, sill: hard };
  pand(M, api, { g: 5.9, wall: [L.BRICK, b], roof: [L.SLATE, [94, 94, 100]], flat: [L.FLATROOF, [126, 122, 114]], bay: 3, floors: [[1.1, 1.35, 2.5, w], [5.1, 1.25, 2, w]], plinth: [.6, hard], eaves: [.3, .55, wit], minW: 2.2,
    extra: (pl, i) => { const { W, top } = i; if (i.f.rings[0].length > 4) veer(M, pl, i, .3, .5, wit); if (W < 6 || top < 13) return; for (const [u, z] of [[W / 2, 4.55], [W * .22, 7.7], [W * .78, 7.7], [W / 2, 7.75]]) flat(M, pl, [[u - .24, 5.9 + z], [u, 5.9 + z - .24], [u + .24, 5.9 + z], [u, 5.9 + z + .24]], .03, P0, wit); for (const u of [W * .1, W * .9]) slab(M, pl, u - .1, u + .1, top - 1, top, .45, wit); } });
}

// ---- mortuary chapel: dark brick with yellow bands and a stone portal with pediment
function rouw(M, api) {
  const b = [96, 78, 74], geel = [206, 164, 92], rb = [160, 72, 54], w = { k: 'round', p: L.WIN_SASH, pc: wit, d: .22, rc: rb, f: .24, fc: rb, fl: L.BRICK };
  pand(M, api, { g: 6.05, wall: [L.BRICK, b], roof: [L.LEAD, [126, 138, 136]], flat: [L.LEAD, [126, 138, 136]], bay: 2.6, inner: true, floors: [[1.3, .95, 2.9, w]], plinth: [.55, [120, 104, 96]], bands: [2.6, 4.2, 5.7].map((z) => [z, .2, geel, .025, L.BRICK]), eaves: [.22, .22, [82, 92, 88]], minW: 2,
    sides: [{ at: (s) => s.W < 2, floors: null }, { at: (s) => s.n[0] > .9 && s.y > 93 && s.W > 8, floors: null, holes: () => [{ u: 3.4, z: 6.1, w: 1.45, h: 2.75, k: 'round', p: L.DOOR, pc: [104, 52, 44], d: .6, rc: steen }, ...[7.2, 8.3].map((u) => ({ u, z: 7.7, w: .5, h: 1, p: L.WIN_SASH, pc: wit, d: .2, rc: b, sill: steen }))],
      extra: (pl) => { const c = 3.4, z = 6.05; for (const s of [-1, 1]) { slab(M, pl, c + s * 1.15 - .28, c + s * 1.15 + .28, z, z + 2.7, .42, steen, L.STONE, { nobot: true }); slab(M, pl, c + s * 1.15 - .36, c + s * 1.15 + .36, z + 2.7, z + 3.15, .55, steen); } slab(M, pl, c - 1.75, c + 1.75, z + 3.15, z + 3.5, .62, steen); flat(M, pl, [[c - 1.6, z + 3.5], [c + 1.6, z + 3.5], [c, z + 4.5]], .4, L.RELIEF, steen); for (const s of [-1, 1]) rake(M, pl, s < 0 ? [c - 1.8, z + 3.6] : [c, z + 4.72], s < 0 ? [c, z + 4.72] : [c + 1.8, z + 3.6], .2, .62, steen); for (let k = 0; k < 2; k++) slab(M, pl, c - 1.2, c + 1.2, z - .3, z + .12 - k * .1, .5 + k * .35, hard, L.STONE); } }] });
}

// ---- hospital wing Nieuwstraat 34: dark brick, strips of white windows, tall clipped gable with a large arch in the middle
function nieuw(M, api) {
  const b = [118, 74, 62], w = { p: L.WIN_BAND, pc: wit, d: .14, rc: b, f: .07, fc: wit }, g = 5.95;
  pand(M, api, { g, wall: [L.BRICK, b], roof: [L.TILES, [92, 70, 64]], flat: [L.FLATROOF, [120, 118, 112]], bay: 1.75, dz: 17.7, floors: [[1.3, 1.25, 2.35, w], [5.9, 1.25, 2.2, w]], plinth: [.7, [96, 66, 58], L.BRICK], eaves: [.34, .5, wit], kap: { split: 3.4 }, minW: 2.4,
    fronts: [{ a: [219.12, 136.3], b: [221.12, 144.88], tol: 1.4, floors: null, eaves: null, top: [[0, 17.4], [1.3, 19.7], [4.4, 22.1], [7.5, 19.7], [8.8, 17.4]], holes: [{ u: 4.4, z: g + .9, w: 3.1, h: 2.7, k: 'round', p: L.WIN_BAND, pc: wit, d: .4, rc: b }, ...[-2.55, -1.3, 0, 1.3, 2.55].map((k) => ({ u: 4.4 + k, z: g + 6.2, w: 1, h: 2.3, ...w })), ...[-1.05, 0, 1.05].map((k) => ({ u: 4.4 + k, z: g + 11.1, w: .8, h: 1.5, ...w }))],
      extra: (pl) => { slab(M, pl, 1.5, 7.3, g + 4.7, g + 5.1, .1, [98, 62, 54], L.BRICK); coping(M, pl, [[0, 17.4], [1.3, 19.7], [4.4, 22.1], [7.5, 19.7], [8.8, 17.4]], .1, -.4, wit, P0, .1); } }] });
}

// ---- Moysus Boschhuis: medieval cellar wall in the Binnendieze, warm old brick, white cross windows
function moysus(M, api) { const b = [176, 116, 84], w = { p: L.WIN_CROSS, pc: wit, d: .1, rc: b, f: .08, fc: wit }; pand(M, api, { g: 5.3, wall: [L.BRICK, b], roof: [L.TILES, [150, 96, 80]], n: undefined, bay: 2.5, floors: [[1.6, 1.15, 1.9, w], [5, .95, 1.3, w]], eaves: [.28, .3, wit] }); }

export default [
  { id: 'd1-zusterhuis', naam: 'Zusterhuis Groot Ziekengasthuis', soort: 'gebouw', bag: '0796100000435564', build: zusterhuis },
  { id: 'd1-ziekenpaviljoen', naam: 'Ziekenpaviljoen Groot Ziekengasthuis', soort: 'gebouw', bag: '0796100000435563', build: klompers() },
  { id: 'd1-mariapaviljoen', naam: 'Mariapaviljoen', soort: 'gebouw', bag: '0796100000216441', build: maria },
  { id: 'd1-rouwkapel', naam: 'Rouwkapel Groot Ziekengasthuis', soort: 'gebouw', bag: '0796100000236059', build: rouw },
  { id: 'd1-nieuwstraat-34', naam: 'Ziekenhuisvleugel Nieuwstraat', soort: 'gebouw', bag: '0796100000249205', build: nieuw },
  { id: 'd1-moysus-boschhuis', naam: 'Moysus Boschhuis', soort: 'gebouw', bag: '0796100000209889', build: moysus },
];
