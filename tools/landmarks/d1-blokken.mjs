// Big buildings of 1978-2007 in the crowded squares along the Binnendieze, drawn with few triangles so that the chunk files stay under 300 kB: the corners of the 3D model that lie close together
// are joined, the windows are flat panes with a sill. Measured: outline, heights, roofs (BAG, 3DBAG), roof colours (aerial 2026). From a photo: the two old fronts of Guardianenhof 1 on the
// Snellestraat and the tax office at the Wolvenhoek (monument register). Estimated: windows, wall colours of the rest.
import { L, pand } from './d1-kit.mjs';
const wit = [236, 234, 226], grijs = [70, 74, 78], raam = (pc = wit, o = {}) => ({ p: L.WIN_T, pc, sill: [178, 172, 160], ...o }), pui = (c) => ({ p: L.SHOP, pc: c, uv: 'one' }), lagen = (w, n = 5, b = 1.5, h = 1.6, z = 4.3) => Array.from({ length: n }, (_, i) => [z + i * 3, b, h, w]);
const straat = (at, begane, rest, { ruit = 2.7, ...o } = {}) => ({ at, floors: [[.15, ruit, 2.75, begane], ...rest], ...o });

/** Guardianenhof 1 (1987): shops behind two plastered fronts of the 19th century, the new part in brick around a court. */
function guardianenhof(M, api) {
  const w = raam([222, 216, 196]), oud = { p: L.WIN_SASH, pc: [31, 58, 48], sill: [214, 208, 190] };
  pand(M, api, { samen: .7, vlak: true, wall: [L.STEEN, [158, 116, 98]], roof: [L.TILES, [92, 88, 88]], bay: 3.5, minW: 1.6, floors: [[.9, 1.5, 1.7, w], ...lagen(w)],
    sides: [{ at: (s) => s.dir > 236 && s.dir < 252 && s.x < -179 && s.W > 2, wall: [L.PLASTER, [230, 220, 191]], floors: [[.15, 2.3, 2.7, pui([31, 58, 48])], [4, 1.15, 1.95, oud], [7.1, 1.15, 1.5, oud]], bay: 2.8, eaves: [.35, .4, wit], bands: [[3.05, .28, [31, 58, 48], .12]] }] });
}
/** Dode Nieuwstraat 4 (1987): flats over cafes on the small square, five storeys with a flat roof. */
function dodeNieuwstraat(M, api) {
  const w = raam();
  pand(M, api, { samen: .7, vlak: true, wall: [L.STEEN, [168, 122, 104]], roof: [L.SLATE, [96, 96, 102]], bay: 2.9, minW: 1.6, floors: [[.9, 1.4, 1.7, w], ...lagen(w, 5, 1.55, 1.6)],
    sides: [straat((s) => s.dir > 140 && s.dir < 190 && s.y < -55 && s.W > 3, pui([52, 60, 64]), lagen(w, 5, 1.55, 1.6), { bay: 3, eaves: [.3, .3, wit], bands: [[3.05, .3, [206, 200, 188], .1]] })] });
}
/** Snellestraat 12-18 (2007): two ridges across the street, shops with flats above. */
function snellestraat(M, api) {
  const w = raam([84, 80, 74]);
  pand(M, api, { samen: .7, vlak: true, wall: [L.STEEN, [170, 143, 111]], roof: [L.PAN_VLAK, [104, 102, 102]], bay: 2.7, minW: 1.6, floors: [[.9, 1.4, 1.7, w], ...lagen(w, 5, 1.3, 1.8)],
    sides: [straat((s) => s.dir > 50 && s.dir < 80 && s.W > 3, pui([60, 58, 54]), lagen(w, 5, 1.2, 1.9), { bay: 2.5, ruit: 2.05, eaves: [.3, .35, wit], bands: [[3.05, .3, [150, 126, 100], .08]] })] });
}
/** The other ones are plain flats of brick: wall colour, roof, window width, sides with a door or shop below. */
const flat3 = (muur, dak, o = {}) => (M, api) => { const w = raam(o.pc ?? wit); pand(M, api, { samen: .7, vlak: true, wall: [L.STEEN, muur], roof: [L.PAN_VLAK, dak], bay: o.bay ?? 2.9, minW: 1.6, floors: [[.9, o.b ?? 1.5, 1.6, w], ...lagen(w, 6, o.b ?? 1.5, 1.6, o.z ?? 3.8)], eaves: [.25, .25, wit], sides: [{ at: (s) => s.W < 4.5 || s.low > 9, eaves: null }], ...o.rest }); };
/** Former tax office at the Wolvenhoek (1930, J. Crouwel jr.) with the part of 1977 behind it. Photo (monument register): dark brick, light stone plinth and window heads, tall sash windows, tile roof with wide eaves, rounded corner. */
function belasting(M, api) {
  const w = { p: L.WIN_SASH, pc: wit, sill: [206, 200, 184] }, g = 5.6;
  pand(M, api, { samen: .5, vlak: true, g, wall: [L.BRICK, [126, 88, 74]], roof: [L.TILES, [120, 74, 60]], flat: [L.FLATROOF, [128, 128, 124]], bay: 2.7, minW: 1.8, plinth: [1, [198, 192, 176]], floors: [[1.5, 1.4, 2.6, w], [5.5, 1.4, 2.5, w], [9.4, 1.4, 2.3, w], [13, 1.4, 1.9, w]],
    bands: [[4.35, .22, [198, 192, 176], .04], [8.25, .22, [198, 192, 176], .04]], eaves: [.35, .7, [226, 224, 214]], sides: [{ at: (s) => s.W < 5 || s.low > 9, eaves: null, bands: null, plinth: null }] });
}
export default [
  { id: 'd1-guardianenhof', naam: 'Guardianenhof', soort: 'gebouw', bag: '0796100000217274', build: guardianenhof },
  { id: 'd1-dode-nieuwstraat-4', naam: 'Dode Nieuwstraat', soort: 'gebouw', bag: '0796100000278597', build: dodeNieuwstraat },
  { id: 'd1-snellestraat-18', naam: 'Snellestraat', soort: 'gebouw', bag: '0796100000217237', build: snellestraat },
  { id: 'd1-belastingkantoor', naam: 'Belastingkantoor', soort: 'gebouw', bag: '0796100000256708', build: belasting },
  { id: 'd1-uilenburg-60', naam: 'Uilenburg', soort: 'gebouw', bag: '0796100000268005', build: flat3([170, 143, 111], [104, 102, 102]) },
  { id: 'd1-berewoutstraat-14', naam: 'Berewoutstraat', soort: 'gebouw', bag: '0796100000228264', build: flat3([128, 88, 74], [98, 92, 92], { pc: [84, 90, 90] }) },
  { id: 'd1-sint-jorisstraat-1', naam: 'Sint Jorisstraat', soort: 'gebouw', bag: '0796100000254870', build: flat3([132, 92, 78], [112, 84, 74], { rest: { inner: true, eaves: null } }) },
  { id: 'd1-kruisbroedersstraatje-4', naam: 'Kruisbroedersstraatje', soort: 'gebouw', bag: '0796100000209665', build: flat3([134, 94, 80], [116, 80, 68]) },
  { id: 'd1-minderbroedersstraat-31', naam: 'Minderbroedersstraat', soort: 'gebouw', bag: '0796100000276637', build: flat3([150, 108, 90], [96, 92, 94]) },
  { id: 'd1-hinthamereinde-21', naam: 'Hinthamereinde', soort: 'gebouw', bag: '0796100000209585', build: flat3([146, 100, 82], [92, 88, 90], { bay: 3.2 }) },
  { id: 'd1-zuidwal-10', naam: 'Zuidwal', soort: 'gebouw', bag: '0796100000436398', build: flat3([173, 146, 114], [110, 108, 106], { bay: 3.3, b: 2, pc: [90, 92, 94] }) }
];
