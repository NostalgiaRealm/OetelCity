// Schools and flats of De Groote Wielen on their measured shape, with the materials of the pictures of their architects and builders.
// Measured: outline and roof heights (3D model), storeys. From pictures: materials, colours, kind of windows. Invented: exact places of the windows; the look of school De Hobbit and the hall at Mammoet 30.
import { DONKER, L, ccw, huid, plane, rondom, slab, wall } from './d11-kit.mjs';
const TEAK = [138, 106, 78], WITP = [234, 235, 233], BRONS = [128, 104, 78], RIB = [200, 203, 204], GLAS = [70, 74, 78];

/** Rodenborch-College: white grid of aluminium with dark windows and bronze side panels over a ground floor with wood; silver ribbed sports hall. */
const rodenborch = (M, api) => huid(M, api, (i, W, h, a, b) => (a[1] + b[1]) / 2 < 3941
  ? [{ z1: 3.3, muur: [L.BOARDS, TEAK], bay: 5, ramen: [[.12, .8, .35, 2.5, { p: L.WIN_BAND, pc: GLAS }]], lijst: WITP }, { z1: 7.2, muur: [L.GOLF, RIB] }, { z1: 8.4, muur: [L.STRIPES, [92, 95, 98]] }, { muur: [L.GOLF, RIB] }]
  : [{ z1: 3.9, muur: [L.BOARDS, TEAK], bay: 3.7, ramen: [[.1, .74, .4, 2.6, { p: L.WIN_BAND, pc: GLAS }]], lijst: WITP }, { muur: [L.PANEEL, WITP], v: 3.75, f0: 4, bay: 3.7, ramen: [[.07, .7, .45, 2.8, { p: L.WIN_T, pc: GLAS }], [.72, .94, .45, 2.8, { p: L.GOLF, pc: BRONS, uv: [1, 1.4] }]] }], { dak: [L.FLATROOF, [142, 142, 140]] });

/** Kindcentrum De Hoven: red-brown brick, white framed windows and ledges, high gym in dark brown ribs. */
const dehoven = (M, api) => huid(M, api, (i, W, h) => h > 10.6
  ? [{ z1: 3.6, muur: [L.BRICK, [140, 84, 66]], bay: 4.4, ramen: [[.2, .8, .9, 1.9, { p: L.WIN_T, pc: WITP }]], lijst: WITP }, { muur: [L.GOLF, [88, 72, 62]] }]
  : [{ z1: 3.7, muur: [L.BRICK, [140, 84, 66]], bay: 4.2, ramen: [[.14, .86, .7, 2.2, { p: L.WIN_BAND, pc: WITP, uv: [2, 1] }]], lijst: WITP }, { z1: 7.4, muur: [L.BRICK, [140, 84, 66]], v: 3.7, f0: 3.8, bay: 4.2, ramen: [[.14, .86, .8, 1.9, { p: L.WIN_BAND, pc: WITP, uv: [2, 1] }]], lijst: WITP }, { muur: [L.BRICK, [132, 78, 62]] }]);

/** Kindcentrum De Sprong: two storeys in upright panels of white, pale mint and grey with a few orange and red ones; timber pergola. */
function desprong(M, api) {
  const P = [[232, 234, 230], [200, 216, 204], [172, 176, 174], [232, 234, 230], [212, 222, 212], [226, 126, 48], [186, 192, 188], [232, 234, 230], [200, 216, 204], [188, 54, 46], [232, 234, 230]], raam = [[.08, .52, .5, 2.2, { p: L.WIN_T, pc: GLAS }], [.62, .84, .5, 2.2, { pc: GLAS }]];
  huid(M, api, () => [{ z1: 3.6, muur: [L.PLAIN, P[0]], stroken: { w: .92, cols: P, sprong: 4 }, bay: 4.6, ramen: raam }, { muur: [L.PLAIN, P[1]], stroken: { w: .92, cols: P, sprong: 7 }, v: 3.6, f0: 3.7, bay: 4.6, ramen: raam }]);
}
/** Campus aan De Lanen: light grey frames, upright taupe slats, bronze window frames. */
const campus = (M, api) => huid(M, api, () => [0, 1].map((k) => ({ z1: k ? undefined : 4, muur: [L.PLAIN, [206, 206, 202]], stroken: { w: 1.86, cols: [[206, 206, 202], [168, 146, 130, L.BOARDS]] }, v: 3.8, f0: k ? 4 : 0, bay: 3.72, ramen: [[.1, .56, k ? .5 : .3, k ? 2.3 : 2.7, { p: L.WIN_T, pc: [116, 98, 78] }]], lijst: [214, 214, 210], uit: .22 })));
/** Kindcentrum De Groote Wielen with flats above it at the Deltalaan: brown brick, white frames, long bent front. */

/** Flats at the Vlietdijk. */
const plaatflat = (M, api) => huid(M, api, (i, W) => [{ z1: 3, muur: [L.BRICK, [96, 62, 52]], bay: 3.8, ramen: [[.2, .8, .7, 1.6, { p: L.WIN_ONE, pc: DONKER }]] }, { muur: [L.BRICK, [126, 78, 62]], v: 2.95, f0: 3.05, bay: W > 20 ? 3.8 : 3.2, ramen: [[.12, .5, .1, 2.35, { p: L.WIN_T, pc: DONKER }], [.62, .88, .85, 1.6, { pc: DONKER }]] }], { rand: [70, 70, 72] });
const roostertoren = (M, api) => huid(M, api, (i, W) => [{ z1: 3.3, muur: [L.BRICK, [96, 62, 52]], bay: 4, ramen: [[.15, .85, .5, 2.3, { p: L.WIN_BAND, pc: DONKER }]], lijst: [226, 220, 204] }, { muur: [L.PANEEL, [230, 224, 208]], v: 2.98, f0: 3.4, bay: 4.05, ramen: W > 24 ? [[.08, .92, .25, 2.4, { p: L.WIN_BAND, pc: [104, 108, 110], uv: [3, 1] }]] : [[.2, .8, .7, 1.8, { p: L.WIN_T, pc: DONKER }]] }], { rand: [214, 208, 194] });

void plane; void wall;

export default [
  { id: 'd11-rodenborch', naam: 'Rodenborch-College De Groote Wielen', soort: 'gebouw', bag: '0796100001032098', far: 'both', build: rodenborch },
  { id: 'd11-kc-de-hoven', naam: 'Kindcentrum De Hoven', soort: 'gebouw', bag: '0796100000432692', far: 'both', build: dehoven },
  { id: 'd11-kc-de-sprong', naam: 'Kindcentrum De Sprong', soort: 'gebouw', bag: '0796100000434866', far: 'both', build: desprong },
  { id: 'd11-campus-de-lanen', naam: 'Campus aan De Lanen', soort: 'gebouw', bag: '0796100001028704', far: 'both', build: campus },
  { id: 'd11-vlietdijk-lang', naam: 'Klooster Baptist', soort: 'gebouw', bag: '0796100000202105', far: 'both', build: plaatflat },
  { id: 'd11-vlietdijk-west', soort: 'gebouw', bag: '0796100000261221', far: 'both', build: plaatflat },
  { id: 'd11-vlietdijk-toren', naam: 'Toren Vlietdijk', soort: 'gebouw', bag: '0796100000271020', far: 'both', build: roostertoren },
];
