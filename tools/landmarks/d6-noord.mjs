// Noord: tower complex De Hooghe Clock, office Cementrum, Jeroen Bosch College with the work of art in its yard, school Het Wielsem.
// Measured: outlines and roof heights (building register, 3DBAG). From photos: colours and pattern of the fronts (aerial photos of 2021-2026, walls made straight; street photos of the office and both schools).
// Estimated: the exact number of windows and storeys; the height of the work of art.
import { L, P, tint, naar, hart, lijn, zon, plane, wall, flat, slab, shell, kolom, plaat, platdak, prism, hek, staaf, grow, hypot, floor, round, max, min, PI, cos, sin } from './d6-kit.mjs';

const vlak = (M, pl, u0, u1, z0, z1, layer, col, uv = 'one', d = .03) => flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, col, { uv });
/** Visible part of a wall and its storeys of v metres: [height of the first floor, number]. */
const lagen = (w, v) => { const z0 = w.cut > w.low + .1 ? w.cut : max(w.g, w.low); return [z0, max(0, floor((w.top - z0 - .35) / v))]; };
/** From far away: one pattern of windows over the whole wall. */
const ver = (M, pl, w, t, v, col) => { const [z0, m] = lagen(w, v); if (m && w.W > 2) vlak(M, pl, 0, w.W, z0, w.top, L.OFFICE, col, [max(1, round(w.W / t)), m]); };

/** De Hooghe Clock, 1972 and later: light southern tower with small red windows and violet loggias, three blocks of salmon brick with galleries, brown northern part with bays. */
function hoogheClock(M, api) {
  const CREME = [230, 206, 192], ROOD = [172, 72, 60], PAARS = [116, 106, 146], ZALM = [170, 128, 110], BRUIN = [146, 116, 102], BAND = [226, 224, 218];
  const deel = (f) => { const y = hart(f)[1]; return y < 2812.5 ? 0 : y < 2862 ? 1 : 2; }, KL = [CREME, ZALM, BRUIN];
  const na = (pl, w) => { const s = deel(w.f), [z0, m] = lagen(w, 2.85); if (!m || w.W < 1.5) return; if (api.far) return ver(M, pl, w, 3, 2.85, KL[s]);
    const n = max(1, round(w.W / 1.75)), q = w.W / n, blind = s === 1 && !(naar(w.n, 80, 40) || naar(w.n, 260, 40)); if (blind) return;
    for (let k = 0; k < m; k++) { const z = z0 + k * 2.85;
      if (s === 0) for (let i = 0; i < n; i++) { const u = (i + .5) * q; if (n > 4 && i % 5 === 2) { vlak(M, pl, u - .75, u + .75, z + .15, z + 1.15, L.PLAIN, PAARS); vlak(M, pl, u - .75, u + .75, z + 1.15, z + 2.6, L.K_GLAS, [96, 98, 112]); } else vlak(M, pl, u - .48, u + .48, z + .95, z + 2.15, L.R_TWEE, ROOD); }
      else if (s === 1) { vlak(M, pl, .3, w.W - .3, z + .1, z + 2.45, L.R_DRIE, [214, 214, 210], [max(1, round(w.W / 2.6)), 1]); if (k) slab(M, pl, .15, w.W - .15, z - .12, z + .95, 1.05, BAND, L.PLAIN, { back: 0 }); }
      else vlak(M, pl, .25, w.W - .25, z + .95, z + 2.35, L.R_DRIE, [232, 230, 224], [max(1, round(w.W / 2.2)), 1]); } };
  shell(M, api, { walls: (n, f) => [deel(f) ? L.BRICK : L.PLASTER, KL[deel(f)], true, na], roofs: (n, f) => [L.FLATROOF, deel(f) === 2 ? [128, 118, 106] : [84, 82, 82]] });
}

/** Cementrum, 1979: office of the cement trade in a small park; tall concrete fins from the ground past the roof edge, dark glass between them. */
function cementrum(M, api) {
  const BETON = [208, 202, 188], DON = [62, 66, 68];
  const na = (pl, w) => { if (api.far) return ver(M, pl, w, 2.2, 3.3, BETON); if (!w.ground || w.W < 1.5) { if (w.W > 1.5) lijn(M, pl, w.top - .3, w.top + .04, .05, tint(BETON, .9)); return; }
    const n = max(1, round(w.W / 2.2)), q = w.W / n, [z0, m] = lagen(w, 3.3); vlak(M, pl, 0, w.W, z0, z0 + 2.7, L.K_GLAS, DON, [n, 1]);
    for (let k = 1; k < m; k++) vlak(M, pl, 0, w.W, z0 + k * 3.3 + .55, z0 + k * 3.3 + 2.75, L.K_RAAM, DON, [n, 1]);
    for (let i = 0; i <= n; i++) slab(M, pl, max(0, i * q - .2), min(w.W, i * q + .2), z0, w.top + .65, .8, BETON, L.GRINDBETON, { back: -.35 }); }; // the heads of the fins make the saw-tooth edge
  shell(M, api, { walls: (n, f) => [L.GRINDBETON, tint(BETON, .93), true, na], roofs: (n, f, top) => top > 15.5 ? [L.FLATROOF, [92, 92, 92]] : [L.GRIND, [150, 138, 118]] });
}

/** Jeroen Bosch College, 1972: low white blocks with a heavy roof edge, violet panels under the windows, red uprights. */
function bosch(M, api) {
  const WIT = [216, 213, 205], VIO = [94, 98, 158], ROOD = [176, 54, 48];
  const na = (pl, w) => { const [z0, m] = lagen(w, 3.5); if (api.far) return ver(M, pl, w, 3.6, 3.5, WIT); if (w.W < 1.2) return; lijn(M, pl, w.top - .75, w.top + .04, .14, [234, 232, 226]); if (w.W < 4) return;
    const n = max(1, round(w.W / 3.6)), q = w.W / n; if (!m) return;
    for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const u = (i + .5) * q, z = z0 + k * 3.5; if (z + 2.5 > w.top - .75) continue; vlak(M, pl, u - q * .42, u + q * .42, z + .95, z + 2.55, L.R_DRIE, [206, 208, 212]); vlak(M, pl, u - q * .42, u + q * .42, z + .2, z + .95, L.PANEEL, (i + k) % 3 ? VIO : tint(WIT, .92)); }
    for (let i = 1; i < n; i += 2) slab(M, pl, i * q - .09, i * q + .09, z0, w.top - .75, .16, ROOD, L.PLAIN, { back: 0 }); };
  shell(M, api, { walls: () => [L.GRINDBETON, WIT, true, na], roofs: (n, f, top) => [L.GRIND, top > 12 ? [168, 162, 148] : [118, 110, 98]] });
  // the work of art in the yard: a blue column with two bunches of thick red and blue tubes
  const x = 717.6, y = 2166.2, g = api.H(x, y); kolom(M, x, y, g - .3, g + 4.4, .22, [44, 74, 150], { n: 8 }); if (api.far) return;
  for (const [h, a0, col] of [[2.6, .3, [186, 44, 42]], [4, 1.2, [186, 44, 42]]]) for (let i = 0; i < 6; i++) { const a = a0 + i * PI / 3, c = cos(a), s = sin(a), r = .62; M.frustum(x + c * r, y + s * r, g + h - .55, .3, g + h + .55 + (i % 2) * .3, .3, 9, L.PLAIN, i % 3 === 1 ? [48, 80, 158] : col, { cap: L.PLAIN, cc: tint(col, .8) }); }
}

/** School Het Wielsem, 2000: red brick, a high hall with wide brick louvres, wings of two storeys with a dark red ground floor, solar panels. */
function wielsem(M, api) {
  const ST = [156, 114, 101], DR = [104, 62, 57], KOZ = [208, 222, 212];
  const na = (pl, w) => { if (api.far) return ver(M, pl, w, 3.6, 3.5, ST); if (w.W < 1.5) return; const [z0, m] = lagen(w, 3.45), hoog = w.top > 12.5, n = max(1, round(w.W / 3.4)), q = w.W / n, in_ = hypot((w.A[0] + w.B[0]) / 2 + 18.5, (w.A[1] + w.B[1]) / 2 - 2784) < 6;
    lijn(M, pl, w.top - .3, w.top + .05, .08, [214, 210, 200]); if (w.ground && !hoog) lijn(M, pl, w.g - .2, w.g + 3.2, .025, DR, L.BRICK);
    if (hoog) for (let z = z0 + (w.ground ? 3.6 : .5); z < w.top - .8; z += .9) lijn(M, pl, z, z + .42, .14, tint(ST, 1.08), L.BRICK);
    if (in_ && w.ground && w.W > 1.7) { vlak(M, pl, .15, w.W - .15, w.g + .05, w.g + 2.9, L.K_PUI, [96, 104, 104], [max(1, round(w.W / 2)), 1], .05); return; }
    if (hoog && !w.ground) return; for (let k = 0; k < (hoog ? 1 : m); k++) for (let i = 0; i < n; i++) { const u = (i + .5) * q; if (z0 + k * 3.45 + 2.6 < w.top - .3) vlak(M, pl, u - 1.05, u + 1.05, z0 + k * 3.45 + .95, z0 + k * 3.45 + 2.5, L.R_DRIE, KOZ, 'one', .05); } };
  shell(M, api, { walls: () => [L.BRICK, ST, true, na], roofs: () => [L.FLATROOF, [92, 92, 92]] });
  if (!api.far) { const r = -.42; for (const [x, y, z, l, k] of [[4, 2800, 10.55, 14, 4], [14, 2783, 10.5, 9, 3], [2, 2817, 10.9, 20, 3], [-6, 2771.5, 13.45, 12, 4], [18, 2811, 10.4, 9, 3]]) zon(M, x, y, z, r, l, k, 2.1); }
}

/** Tower of 2008 at the south entrance of shopping centre De Rompert: white, on slanting columns, columns of square windows with a grey strip in the middle, steel balconies on the corners, wide steel frame round the roof.
 *  Measured: outline, 34.1 m, underside about 8.8 m, windows 1.3 m every 2.78 m on the south-east side. Estimated: the other three sides after that one. */
function toren(M, api) {
  const g = 3.2, z0 = 8.8, z1 = 34.1, WIT = [236, 233, 226], GRIJS = [150, 156, 160], STAAL = [178, 186, 192], ORA = [160, 120, 104], v = 2.78;
  const K = P('687.1,2488.3 693,2478.9 696.9,2478 707.2,2484.5 708.1,2488.3 700.75,2500.05 688.2,2492.2'), far = api.far; // west, south, east corner cut off for the balconies
  K.forEach((a, i) => { const b = K[(i + 1) % K.length], pl = wall(M, a, b, z0, z1, { layer: L.PLASTER, col: WIT }), W = hypot(b[0] - a[0], b[1] - a[1]); if (W < 6) return; const q = W / 12.2;
    if (far) { for (const u of [1.9, 5.3, 8.9]) vlak(M, pl, (u - .6) * q, (u + .6) * q, z0 + 1, z1 - 1.6, L.PLAIN, GRIJS); return; }
    for (let k = 0; k < 9; k++) { const z = z1 - 3.25 - k * v; if (z < z0 + .2) continue; for (const u of [1.9, 8.9]) vlak(M, pl, u * q - .65, u * q + .65, z, z + 1.35, L.R_TWEE, [108, 112, 116]); vlak(M, pl, 5.3 * q - .6, 5.3 * q + .6, z - .3, z + 1.5, L.K_RAAM, [120, 124, 128]); if (z - 1.28 > z0) vlak(M, pl, 5.3 * q - .6, 5.3 * q + .6, z - 1.28, z - .3, L.PLAIN, GRIJS); } });
  plaat(M, K, z0 - .02, z0, L.PLASTER, WIT, { boven: null, onder: WIT }); const B = grow(K, -2.3); prism(M, B, g - .4, z0, L.D4_PUI, [120, 124, 126]); platdak(M, api, K, z1, { dak: [L.GRIND, [166, 160, 148]], rand: .5, col: STAAL });
  if (!far) { // slanting columns under the street side and the square side
    for (const [i, us] of [[0, [1, 5.6, 10]], [2, [1, 5.2, 7.3, 11.2]]]) { const pl = plane(K[i], K[i + 1]); us.forEach((u, k) => staaf(M, pl.P(u + (k % 2 ? .5 : -.5), g - .2, -.35), pl.P(u, z0, -.35), .16, WIT, { n: 6 })); }
    for (const [a, h, b] of [['688.2,2492.2', '685.6,2490.6', '687.1,2488.3'], ['693,2478.9', '694.6,2476.5', '696.9,2478'], ['707.2,2484.5', '709.6,2486', '708.1,2488.3']].map((l) => l.map((s) => P(s)[0]))) for (let k = 0; k < 9; k++) { const z = z0 + .35 + k * v; plaat(M, [a, h, b], z - .18, z, L.PLAIN, [204, 206, 206]); hek(M, [a, h, b], z, 1.05, 'dicht', STAAL); }
    const R = grow(K, 1.5); for (let i = 0; i < K.length; i++) { const j = (i + 1) % K.length; plaat(M, [K[i], R[i], R[j], K[j]], z1 + .55, z1 + .68, L.PLAIN, STAAL); }
  } else { const R = grow(K, 1.5); plaat(M, R, z1 + .5, z1 + .7, L.PLAIN, STAAL); }
  // low part between the tower and the shops
  const Q = P('706.2,2491.3 713.7,2499.9 710,2505.8 700.75,2500.05'); Q.slice(0, 3).forEach((a, i) => { const pl = wall(M, a, Q[i + 1], g - .4, 10.7, { layer: L.BRICK, col: ORA }); if (!far) vlak(M, pl, .4, pl.W - .4, g + .15, g + 3, L.D4_PUI, [96, 100, 102], [max(1, round(pl.W / 3)), 1]); }); platdak(M, api, Q, 10.7, { rand: .25 });
}

export default [
  { id: 'd6-rompert-toren', bag: '0796100000229232', build: toren },
  { id: 'd6-hooghe-clock', naam: 'De Hooghe Clock', soort: 'gebouw', bag: '0796100000239046', build: hoogheClock },
  { id: 'd6-cementrum', naam: 'Cementrum', soort: 'gebouw', bag: '0796100000262934', build: cementrum },
  { id: 'd6-bosch-college', naam: 'Jeroen Bosch College', soort: 'school', bag: '0796100000254792', build: bosch },
  { id: 'd6-wielsem', naam: 'Het Wielsem', soort: 'school', bag: '0796100000211693', build: wielsem },
];
