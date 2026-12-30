// Vogelstraat (Orthenpoort): police station (1997), fire station with its training tower, and the mosque with dome and minaret.
// Measured: outlines, roof heights and places of dome, minaret and tower (3D model, laser). From photos (city encyclopedia, about 2005): curved front of light aluminium panels with window strips on a red and grey striped brick base,
// white columns under the overhanging top floor, dark green glass hall; white block, red street wall and black brick hall of the fire station, light tower slab with dark boxes; sand-coloured mosque with tall arches.
// The corner annex of the fire station is newer than the photos and the laser flight: outline from the register, height and fronts invented. Words on the buildings are plain words, no logos.
import { L, kader, plane, wall, flat, slab, vlak, shell, platdak, plaat, prism, kolom, opbouw, strook, ruitjes, rij, koepel, bal, staaf, ccw, boog, ngon } from './d5-kit.mjs';
import { tekst } from './d7-kit.mjs';
const { hypot, max, min, round, PI } = Math;
const ZWART = [50, 50, 53], GLAS = [60, 88, 84];

// ---- police station, Vogelstraat 41
function politie(M, api) {
  const X = -158.6, Y = 1028.1, far = api.far, W = (l) => l.map(([x, y]) => [X + x, Y + y]), g = 6;
  const voor = [[-36.4, -6.1], [-32.2, -9.1], [-24.4, -14.3], [-16.3, -19], [-8, -23.3], [0, -27.1], [8.2, -30.4], [16.7, -33.1], [25.6, -35.6], [32.2, -37.2], [39.9, -38.7], [44.5, -39.5]], achter = [[46.6, -24.9], [43.3, -24.3], [36.5, -23.1], [24.7, -19.6], [19, -17.2], [10.3, -14], [1.7, -10.4], [-6.6, -6.2], [-16.6, -1.4], [-25.4, 3.6], [-31.3, .9]];
  const P = W(voor), Q = W(achter), zij = [172, 182, 188], laag = [[W([[43.3, -24.3], [46, -6.1], [21.2, -2.5], [19, -17.2], [24.7, -19.6], [36.5, -23.1]]), 9.9], [W([[-6.6, -6.2], [-3.4, 48.7], [-28.4, 50.2], [-31.3, .9], [-25.4, 3.6], [-16.6, -1.4]]), 9.85]];
  const streep = (pl, u0, u1, z1 = 9.9) => { for (let z = g + .55; z < z1 - .3; z += 1.1) flat(M, pl, [[u0, z], [u1, z], [u1, z + .5], [u0, z + .5]], .012, L.STEEN, [168, 78, 66], { uv: [(u1 - u0) / 3, .25] }); };
  if (far) { prism(M, [...P, ...Q], 9.9, 25, L.D4_BAND, [150, 158, 162], { cap: 1, cc: [196, 192, 182] }); for (const [r, z] of laag) prism(M, r, g, z, L.PLAIN, [150, 128, 120], { cap: L.FLATROOF, cc: [100, 100, 100] }); prism(M, [...P, ...Q], g, 9.9, L.PLAIN, [150, 128, 120]); return; }
  const uit = P.map(([x, y], i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [x + (b[1] - a[1]) / l * .75, y - (b[0] - a[0]) / l * .75]; }); // the top floor hangs over the street side
  for (let i = 0; i + 1 < P.length; i++) {
    const hal = i === 5, a = P[i], b = P[i + 1], w = hypot(b[0] - a[0], b[1] - a[1]);
    if (hal) { const pl = plane(a, b); for (let z = g - .4, k = 0; z < 21.1; z += 3.05, k++) flat(M, pl, [[0, z], [w, z], [w, min(21.2, z + 3.05)], [0, min(21.2, z + 3.05)]], -.7, L.D4_GLAS, GLAS, { uv: [2, 1] }); wall(M, a, plane(a, b).P(0, 0, -.7), g - .4, 21.2, { layer: L.PANEEL, col: zij }); wall(M, plane(a, b).P(w, 0, -.7), b, g - .4, 21.2, { layer: L.PANEEL, col: zij });
      const m = pl.P(w * .27, 0, -.6); prism(M, ngon(m[0], m[1], 2.1, 14), g - .4, 21.2, L.D4_GLAS, GLAS); slab(M, pl, w * .52, w - .4, g + 3, g + 3.25, 1.5, [70, 76, 78], L.PLAIN, { back: -.6 }); flat(M, pl, [[w * .6, g], [w * .85, g], [w * .85, g + 2.6], [w * .6, g + 2.6]], -.66, L.D_ENTREE, [72, 78, 80], { uv: [1, 1] }); }
    else { const pb = wall(M, a, b, g - .5, 9.9, { layer: L.STEEN_L, col: [152, 148, 142], g }); streep(pb, 0, w); for (const u of rij(.6, w - .6, 2)) ruitjes(M, pb, [u], g + 1.1, 2, 1.25, [52, 62, 64], L.R_BREED); const p2 = wall(M, a, b, 9.9, 21.2, { layer: L.PANEEL, col: zij }); for (const z of [10.55, 14.3, 18.05]) { strook(M, p2, .1, w - .1, z, .75, [150, 158, 164], { p: 1.4 }); strook(M, p2, .1, w - .1, z + 1.35, 1.15, [64, 74, 80], { p: 1.05 }); } }
    const c = uit[i], d = uit[i + 1], p3 = wall(M, c, d, 21.2, 25.05, { layer: L.PANEEL, col: [188, 196, 201] }); flat(M, p3, [[0, 21.2], [p3.W, 21.2], [p3.W, 21.75], [0, 21.75]], .02, L.PLAIN, [186, 192, 194]); for (const u of rij(.4, p3.W - .4, max(1, round(p3.W / 2.1)))) ruitjes(M, p3, [u - .42, u + .42], 22.7, .72, 1.05, [54, 62, 66]);
    vlak(M, [[...a, 21.2], [...b, 21.2], [...d, 21.2], [...c, 21.2]].reverse(), L.PLAIN, [168, 174, 176], { shade: .7 }); if (i !== 5) kolom(M, ...plane(uit[i], uit[i + 1]).P(.3, 0, -.12).slice(0, 2), g - .3, 21.2, .19, [240, 241, 240], { n: 8 });
  }
  { const e = P.at(-1); kolom(M, e[0] - .4, e[1] - .45, g - .3, 21.2, .19, [240, 241, 240], { n: 8 }); }
  // ends and back: light panels in a grid, window strips
  const ring = [P.at(-1), ...Q, P[0]]; for (let i = 0; i + 1 < ring.length; i++) { const a = ring[i], b = ring[i + 1], w = hypot(b[0] - a[0], b[1] - a[1]), kop = i === 0 || i === ring.length - 2, pb = wall(M, a, b, g - .5, 9.9, { layer: L.STEEN_L, col: [152, 148, 142], g }); if (kop) streep(pb, 0, w); const p2 = wall(M, a, b, 9.9, 25.05, { layer: L.PANEEL, col: kop ? [160, 170, 177] : zij }); if (kop) { strook(M, p2, w - 2.6, w - .8, 10.4, 14, [62, 80, 80], { p: 1 }); if (i === 0) tekst(M, p2, 'POLITIE', 4.2, 22.6, 1.1, [34, 52, 110], { d: .06 }); } else for (const z of [11.2, 14.9, 18.6, 22.3]) strook(M, p2, .5, w - .5, z, 1.3, [64, 74, 80], { p: 1.2 }); }
  const top = [...uit, ...Q]; platdak(M, api, top, 25.05, { dak: [L.GRIND, [196, 190, 178]], rand: .25, col: [206, 210, 210] }); opbouw(M, W([[-1.5, -20.8], [2.5, -25.1], [8.4, -27.4], [12.3, -16.3], [2.4, -12.4]]), 25, 28.3, L.SHUTTER, [206, 210, 212]); opbouw(M, W([[19, -26.5], [23.2, -27.8], [23.9, -26.2], [19.7, -25.1]]), 25, 26.9, L.SHUTTER, [186, 190, 192]);
  for (const [r, z] of laag) { r.forEach((a, i) => { const b = r[(i + 1) % r.length], w = hypot(b[0] - a[0], b[1] - a[1]); if ((a[1] < Y - 1 && b[1] < Y - 9) || w < 3) return; const pl = wall(M, a, b, g - .5, z, { layer: L.STEEN_L, col: [152, 148, 142], g }); streep(pl, 0, w); for (const u of rij(1, w - 1, max(1, round(w / 4.6)))) ruitjes(M, pl, [u], g + 1.3, 2.2, 1.1, [58, 66, 68], L.R_BREED); }); platdak(M, api, r, z, { dak: [L.FLATROOF, [104, 104, 104]], rand: .25, col: [170, 172, 172] }); }
  for (const [y0, y1] of [[6, 14], [18, 27], [31, 45]]) prism(M, W([[-19, y0], [-13.4, y0 - .3], [-12.8, y1 - .3], [-18.4, y1]]), 9.8, 10.6, L.D4_HEKGLAS, [170, 182, 186], { cap: L.K_GLAS, cc: [150, 168, 176] });
}

// ---- fire station, Vogelstraat 45: u runs along the street to the north-west, v towards the street
const B = kader(-229, 1053.7, 143.8);
function brandweer(M, api) {
  const far = api.far, g = 6, ROOD = [172, 62, 48], WIT = [234, 235, 231], muur = (n, f, top) => { const s = n[0] * Math.cos(B.rot + PI / 2) + n[1] * Math.sin(B.rot + PI / 2), l = hypot(n[0], n[1]) || 1; if (top > 19.5) return [L.SHUTTER, [220, 223, 223]]; if (top > 15) return s / l > .8 ? [L.PANEEL, ROOD, false, na] : [L.PLASTER, WIT, false, na]; if (top > 12) return [L.STEEN_D, ZWART, false, na]; return [L.STEEN_D, [66, 64, 66], false, na]; };
  const na = (pl, i) => {
    if (far || i.W < 3 || !i.edge) return; const p = B.inv([i.x, i.y]);
    if (i.top > 15) { const straat = p[1] > -1.5; for (const z of [g + .9, g + 4.5, g + 8.1]) { if (z < i.cut) continue; if (straat) strook(M, pl, 1.2, i.W - 1.2, z, 1.7, [52, 56, 60], { p: 1.3 }); else for (const u of rij(1, i.W - 1, max(1, round(i.W / 3.4)))) ruitjes(M, pl, [u], z + .1, 1.5, 1.5, [56, 62, 66], L.R_BREED); } return; }
    if (i.top > 12) { if (i.cut < g + 1) for (const u of rij(1, i.W - 1, max(1, round(i.W / 4.8)))) ruitjes(M, pl, [u], g + .4, 3.6, 2.6, [48, 54, 58], L.R_GROOT); return; }
    const poort = p[0] > 44 && p[1] > -24 && i.W > 12; for (const u of rij(1, i.W - 1, max(1, round(i.W / (poort ? 5 : 6.5))))) if (poort) flat(M, pl, [[u - 2, g], [u + 2, g], [u + 2, g + 4.3], [u - 2, g + 4.3]], .03, L.G_SECTIE, [196, 60, 48], { uv: [1, 1] }); else ruitjes(M, pl, [u], g + 2.2, 2.6, 1.1, [56, 62, 66], L.R_BREED);
  };
  shell(M, api, { walls: muur, roofs: (n, f, top) => [L.FLATROOF, top > 15 ? [104, 104, 106] : [92, 92, 94]] });
  // corner annex (outline from the register, height invented)
  const bocht = boog(...B(-16.7, -4.1), 6.2, B.rot + PI / 2, B.rot + PI * 1.16, 9), ring = ccw([B(-.7, -13.5), B(-.7, 2), ...bocht, B(-12.1, -22)]);
  if (far) { prism(M, ring, g, 10.4, L.PLAIN, [90, 90, 92], { cap: L.PLAIN, cc: [210, 212, 212] }); return; }
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], w = hypot(b[0] - a[0], b[1] - a[1]), pl = wall(M, a, b, g - .5, 9.6, { layer: L.STEEN_D, col: ZWART, g }); const m = B.inv([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); if (m[0] > -1.5 || (m[0] > -8 && m[1] < -14)) return; strook(M, pl, w > 4 ? .8 : .06, w > 4 ? w - .8 : w - .06, g + .15, 2.5, [54, 62, 64], { p: 1.2, d: .03 }); if (w > 9) tekst(M, pl, 'BRANDWEER', w / 2, 8.85, .62, [226, 228, 228], { d: .06 }); });
  plaat(M, ring, 9.6, 10.35, L.PLAIN, [236, 238, 238], { boven: [L.SEDUM, [150, 150, 132]], onder: true }); prism(M, B.R(-17, -10, -7, -2), 10.35, 10.5, L.PLAIN, [90, 94, 100], { cap: L.ZONPANEEL, cc: [255, 255, 255] });
  { const [x, y] = B(-1.2, -4.4), pl = plane(B(-.62, 1), B(-.62, -11)); prism(M, ngon(x, y, 1.9, 14), 9.6, 14.7, L.PLASTER, [236, 237, 233], { cap: L.PLAIN, cc: [190, 192, 192] }); strook(M, pl, 7.6, 9.6, 10.6, 5.6, [58, 66, 68], { p: 1 }); ruitjes(M, pl, [2.2], 12.8, 1.2, 1.2, [58, 66, 68]); slab(M, pl, -.4, 0, 10.3, 17.9, .5, ROOD, L.PANEEL, { back: -.6 }); }
  { const [x, y] = B(-19.5, 6.4); staaf(M, [x, y, g - .2], [x, y, g + 10], .07, [240, 240, 238], { n: 6 }); }
}
function toren(M, api) { // training tower: light slab, dark steel boxes, red-brown foot
  const T = kader(-285.7, 1101.8, 143.8), g = 6, far = api.far; prism(M, T.R(-2.7, -1.2, 2.2, .9), g - .4, 31.3, L.PANEEL, [206, 208, 206], { cap: L.PLAIN, cc: [150, 152, 152] }); prism(M, T.R(-3.2, -5.5, 3.3, -1.2), g - .4, 15.25, L.STEEN, [146, 74, 58], { cap: L.FLATROOF, cc: [92, 92, 94] }); if (far) return;
  prism(M, T.R(-1.7, .9, 1.4, 2.4), g - .4, 27, L.PLAIN, [62, 64, 68], { cap: L.PLAIN, cc: [60, 62, 66] }); for (let k = 0; k < 5; k++) { const z = 11.5 + k * 3.4, s = k % 2 ? .6 : -.6; prism(M, T.R(-2 + s, 1.2, 1.7 + s, 3.4), z, z + 1.9, L.DAMWAND, [54, 56, 60], { cap: L.PLAIN, cc: [70, 72, 76] }); vlak(M, T.R(-2 + s, 1.2, 1.7 + s, 3.4).reverse().map((p) => [...p, z]), L.PLAIN, [44, 46, 50]); }
  const pl = plane(T(-3.2, -5.5), T(3.3, -5.5)); for (const z of [7, 10.2, 13]) ruitjes(M, pl, [1.6, 4.8], z, 1.1, 1.3, [40, 44, 48], L.SHUTTER);
}

// ---- mosque, Vogelstraat 24: u to the south-east, v to the street
const K = kader(-257.9, 1009, -35);
function moskee(M, api) {
  const far = api.far, g = 6.5, S = [250, 236, 204], LI = [240, 228, 200], dak = [L.GRIND, [150, 146, 138]], A = K.R(-15.9, -17.8, 4.5, -7), A2 = K.R(4.5, -12.5, 19.2, -7), H = K.R(4.6, -7, 19.2, 13.5), C = K.R(-15.9, -7, 4.6, 15.5), rand = (r, z, o = {}) => platdak(M, api, r, z, { dak, rand: .35, col: LI, ...o });
  const W = (a, b, z0, z1, holes = []) => wall(M, a, b, z0, z1, { layer: L.BRICK, col: S, g, holes, far });
  if (far) { for (const [r, z] of [[A, 13.5], [A2, 13.5], [H, 12.4], [C, 10.3]]) prism(M, r, g - .5, z, L.PLAIN, S, { cap: L.PLAIN, cc: [160, 156, 146] }); koepel(M, ...K(11.3, 3.9), 14.6, 3.1, LI, { n: 8, m: 3, h: 4 }); prism(M, K.R(-19.3, 2.9, -16.3, 5.9), g, 22.4, L.PLAIN, S, { cap: 1, cc: S }); prism(M, K.R(-18.6, 3.6, -17, 5.2), 22.4, 25.6, L.PLAIN, S, { cap: 1, cc: S }); return; }
  const raam = (u, z, w, h, pc = [70, 84, 84]) => ({ u, z, w, h, k: 'round', d: .3, p: L.R_ROEDEN, pc }), hoog = (w, n) => rij(.5, w - .5, n).map((u) => raam(u, g + .1, 1.9, 5.4, [58, 66, 68]));
  // wing with the tall arches (street side and end)
  W(A[0], A[1], g - .5, 13.5, rij(1, 19.4, 6).map((u) => raam(u, g + 1, 1.3, 2.2))); W(A[1], A[2], g - .5, 13.5); W(A[2], A[3], 10.3, 13.5, rij(1.5, 19, 7).map((u) => raam(u, 11, 1.25, 1.7))); W(A[3], A[0], g - .5, 13.5, hoog(10.8, 4)); rand(A, 13.5);
  W(A2[0], A2[1], g - .5, 13.5, rij(1, 13.7, 4).map((u) => raam(u, g + 1.2, 1.2, 2.2))); W(A2[1], A2[2], g - .5, 13.5); W(A2[2], A2[3], 12.4, 13.5); rand(A2, 13.5);
  // prayer hall
  W(H[1], H[2], g - .5, 12.4, [2.8, 6.2, 16.5, 19].map((u) => raam(u, g + 2, 1.1, 2.4))); W(H[2], H[3], g - .5, 12.4, rij(1, 13.6, 5).map((u) => raam(u, g + 2, 1.1, 2.4))); W(H[3], H[0], 10.3, 12.4); rand(H, 12.4);
  // low part with the entrance arches and the round glass roof
  W(C[1], C[2], g - .5, 10.3); W(C[2], C[3], g - .5, 10.3, rij(6, 17.5, 6).map((u) => raam(u, g + .1, 1, 2.5, [60, 52, 44]))); W(C[3], C[0], g - .5, 10.3, [4, 16, 19].map((u) => ({ u, z: g + .1, w: 1.6, h: 2.5, k: 'rect', d: .25, p: L.D_GLAS, pc: [70, 70, 68] }))); rand(C, 10.3);
  { const n = 8, q = (i) => [1.4 + 5.6 * i / n, 10.3 + 1.35 * Math.sin(PI * i / n)]; for (let i = 0; i < n; i++) { const [v0, z0] = q(i), [v1, z1] = q(i + 1); vlak(M, [[...K(1.6, v0), z0], [...K(1.6, v1), z1], [...K(-8.2, v1), z1], [...K(-8.2, v0), z0]].reverse(), L.K_GLAS, [176, 192, 196], { s: 2 }); } for (const u of [1.6, -8.2]) { const r = Array.from({ length: n + 1 }, (_, i) => { const [v, z] = q(i); return [...K(u, v), z]; }); vlak(M, u > 0 ? r : r.reverse(), L.PLAIN, [190, 200, 202], { two: true }); } }
  // round hall under the minaret, minaret with niches of small blue-green panes, lantern, ball and crescent
  prism(M, ngon(...K(-18, 4.4), 3.25, 18, K.rot), g - .5, 9.6, L.BRICK, S, { cap: L.GRIND, cc: [150, 146, 138] }); for (const a of [2.3, 2.9, 3.5, 4.1]) { const [x, y] = K(-18 + 3.27 * Math.cos(a), 4.4 + 3.27 * Math.sin(a)); M.box(x, y, g, .08, .55, 2.4, L.PLAIN, [62, 64, 62], { rot: K.rot + a }); }
  const m = K.R(-19.35, 2.95, -16.35, 5.95); for (let i = 0; i < 4; i++) { const a = m[i], b = m[(i + 1) % 4], pl = wall(M, a, b, g, 22.4, { layer: L.BRICK, col: S, holes: [{ u: 1.5, z: 12.6, w: 1.5, h: 6.6, k: 'round', d: .12, p: L.BRICK, pc: [236, 218, 182], uv: [1, 3] }] }); for (let k = 0; k < 11; k++) ruitjes(M, pl, k % 2 ? [1.5] : [1.18, 1.82], 12.9 + k * .52, .2, .3, [96, 160, 156], L.PLAIN, -.1); slab(M, pl, -.12, 3.12, 21.5, 21.75, .12, LI, L.PLAIN); }
  platdak(M, api, m, 22.4, { dak, rand: .5, col: LI, over: .08 }); { const l = K.R(-18.65, 3.65, -17.05, 5.25), [x, y] = K(-17.85, 4.45); for (let i = 0; i < 4; i++) wall(M, l[i], l[(i + 1) % 4], 22.3, 25.2, { layer: L.BRICK, col: S, holes: [{ u: .8, z: 23.2, w: .6, h: 1.4, k: 'round', d: .15, p: L.PLAIN, pc: [96, 160, 156] }] }); plaat(M, K.R(-18.75, 3.55, -16.95, 5.35), 25.2, 25.4, L.PLAIN, LI, {}); koepel(M, x, y, 25.4, .72, LI, { n: 10, m: 4 }); spits(M, x, y, 26.1); }
  // dome on a drum with small arched windows; small dome over the prayer niche
  { const [x, y] = K(11.3, 3.9); prism(M, ngon(x, y, 2.95, 20), 12.4, 14.3, L.PLASTER, [238, 226, 200]); for (let i = 0; i < 12; i++) { const a = i * PI / 6 + .1, r = 2.96; M.box(x + r * Math.cos(a), y + r * Math.sin(a), 12.75, .03, .3, 1.05, L.PLAIN, [84, 160, 158], { rot: a }); } koepel(M, x, y, 15.75, 3.15, [236, 222, 194], { n: 20, m: 9, van: -.48, layer: L.PLASTER }); spits(M, x, y, 18.9); }
  { const [x, y] = K(19.7, 4.2); prism(M, ngon(x, y, 1.25, 12), g - .5, 12.4, L.BRICK, S); koepel(M, x, y, 12.4, 1.25, LI, { n: 12, m: 4 }); }
}
function spits(M, x, y, z) { staaf(M, [x, y, z - .1], [x, y, z + 1.5], .04, [196, 160, 84], { n: 4 }); bal(M, x, y, z + .35, .17, [206, 170, 90]); bal(M, x, y, z + .8, .11, [206, 170, 90]); const p = (a, r) => [x + r * Math.cos(a), y, z + 1.75 + r * Math.sin(a)]; for (let i = 0; i < 8; i++) { const a = 2.2 + i * .62, b = a + .62, w = (k) => .05 + .07 * Math.sin(PI * k / 8); vlak(M, [p(a, .28 - w(i)), p(b, .28 - w(i + 1)), p(b, .28), p(a, .28)], L.PLAIN, [212, 176, 92], { two: true }); } }

export default [
  { id: 'd5-politie', naam: 'Politiebureau Vogelstraat', soort: 'gebouw', bag: '0796100000250779', build: politie },
  { id: 'd5-brandweer', naam: 'Brandweerkazerne', soort: 'gebouw', bag: '0796100000238306', build: brandweer },
  { id: 'd5-brandweertoren', bag: '0796100000903334', build: toren },
  { id: 'd5-moskee', naam: 'Moskee Vogelstraat', soort: 'gebouw', bag: '0796100000211303', build: moskee },
];
