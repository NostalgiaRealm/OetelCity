// Statenlaan 171 and further: homes around a garden, 2007, south of the campus.
// Measured: outline (building register and large-scale map), roof heights and set-backs (3D model from laser data: wings 19.7 with a top floor to 22.7, heads 25.7, terraces on the bows 22.6, bridges in the two passages 16.7), the bays in the west, lift housings and ducts (aerial photo), ground (height model: streets 6.9, garden 7.6, only the street in the west 5.7).
// Seen, on aerial photos only: garden side (three galleries, glass screens every 4.87 m, brown piers, bows), light panels and four patios on the top floor, south front (white frame, red-brown brick, loggias that jump per floor), row of loggias on the water side, bays in the west.
// Derived: floors of 3 m (measured levels 16.7, 19.7, 22.7 and 25.7; the lean of the photo gives the same number of floors). Estimated: depth of galleries and loggias, windows and doors. Invented: the north front (follows the south front), the windows in the west front, ground floors on the street, the glass of the two bridges.
import { L, flat, kader, kist, max, min, plafond, plane, platdak, round, ruit, slab, vlak, wall } from './j1-kit.mjs';

const T = kader(-1117.7, -100.5, -14.44), P = (u, v) => T(u, v), Z = [6.95, 10.7, 13.7, 16.7, 19.7, 22.7, 25.7], TUIN = 7.62;
const WIT = [232, 230, 224], STEEN = [112, 72, 62], BRUIN = [92, 70, 62], PAN = [172, 188, 208], GROEN = [138, 164, 156], GLAS = [190, 206, 202], KOZIJN = [70, 72, 76], METAAL = [198, 203, 208], DEK = [190, 180, 168], DAK = [L.FLATROOF, [126, 122, 116]];
const NOK = [[0, 3.5], [10.5, 19.3], [25, 32.5], [40, 47], [54, 58.4]]; // recesses between the bays in the west, distance from the north corner
const WEST = [[0, -58.4], [12, -58.4], [12, -42.5], [11, -42.5], [11, -15.9], [12, -15.9], [12, 0], [0, 0], ...NOK.slice(0, 4).flatMap(([, b], i) => [[0, -b], [-2, -b], [-2, -NOK[i + 1][0]], [0, -NOK[i + 1][0]]])];
const OOST = [[80.1, -56.4], [89.6, -56.4], [89.6, -44], [92.2, -44], [92.2, -15], [89.6, -15], [89.6, -2], [80.1, -2], [80.1, -15.9], [81.1, -15.9], [81.1, -42.5], [80.1, -42.5]];
/** The bow on the garden: circle through the register line; side 1 = west head (runs north), -1 = east head (runs south); d = distance inward. */
const boog = (side, d = 0) => { const r = 25.4 - d, A = .4905, l = []; for (let i = 0; i <= 8; i++) { const t = -A + A * i / 4; l.push(side > 0 ? [-10.45 + r * Math.cos(t), -29.14 + 25.4 * Math.sin(t)] : [102.5 - r * Math.cos(t), -29.35 - 25.4 * Math.sin(t)]); } return side > 0 ? [[11.95 - d, -42.5], ...l, [11.95 - d, -15.9]] : [[80.15 + d, -15.9], ...l, [80.15 + d, -42.5]]; };
const D = 1.8, DB = 1.3, TOP = [[12, 16.2, 32, -12.7, -2.2], [38, 75, 80.1, -12.7, -2.2], [12, 15.8, 32, -56, -45.3], [38, 75, 80.1, -56, -45.3]];
/** Loggias per floor on the street: a pattern of 13.2 m that jumps on the middle floor (photo). */
const sprong = (s) => (k) => { const r = []; for (let u = s - 26.4; u < 60; u += 13.2) r.push(...(k % 2 ? [[u, u + 3.5]] : [[u + 3.6, u + 6.9], [u + 9.8, u + 13.2]])); return r; };

function build(M, api) {
  const g = min(...[[-1, -1], [93, -1], [93, -58], [-1, -58], [46, -29]].map((p) => api.H(...P(...p)))), Z0 = g - .5, pv = (a, b) => plane(P(...a), P(...b));
  const Q = (pl, u0, u1, z0, z1, d, layer, col, uv, shade = 1) => flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, col, { uv, shade });
  const muur = (a, b, z0, z1, col, layer = L.BRICK, y = g) => wall(M, P(...a), P(...b), z0, z1, { layer, col, g: z0 < g ? y : undefined });
  const dak = (r, z, o = {}) => platdak(M, api, r.map((p) => P(...p)), z, { dak: DAK, rand: .25, col: [206, 208, 208], over: .06, ...o });
  if (api.far) { // boxes with the same roofs
    const kant = (l, z0, z1, col, n) => l.forEach(([a, b]) => { const pl = pv(a, b); Q(pl, 0, pl.W, z0, z1, 0, L.OFFICE, col, [max(1, round(pl.W / 3.4)), n], .97); }), R = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], om = (r) => r.map((p, i) => [p, r[(i + 1) % r.length]]);
    for (const [u0, u1] of [[12, 32], [38, 80.1]]) for (const [v0, v1] of [[-58.4, -42.5], [-15.9, 0]]) { const r = R(u0, v0, u1, v1); kant(om(r), Z0, 19.7, v0 < -50 ? [186, 158, 146] : WIT, 4); dak(r, 19.7); }
    for (const [a, b, c, v0, v1] of TOP) { const r = R(a < 20 ? b : a, v0, a < 20 ? c : b, v1); kant(om(r), 19.7, 22.7, PAN, 1); dak(r, 22.7); }
    for (const [r, s] of [[R(0, -58.4, 12, 0), 1], [R(80.1, -58.4, 92.6, 0), -1]]) { kant(om(r), Z0, 19.7, s > 0 ? [170, 128, 116] : WIT, 4); const b = boog(s).filter((_, i) => i % 3 === 0); kant(b.slice(1).map((p, i) => [b[i], p]), Z0, 22.7, METAAL, 5); vlak(M, [...b, ...(s > 0 ? [[11, -15.9], [11, -42.5]] : [[81.1, -42.5], [81.1, -15.9]])].map((p) => P(...p)), 22.7, L.PLAIN, WIT); }
    vlak(M, R(80.1, -58.4, 92.6, 0).map((p) => P(...p)), 19.7, L.PLAIN, DEK); for (const [r, c] of [[WEST, STEEN], [OOST, PAN]]) { kant(om(r).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 3), r === WEST ? Z[1] : 19.7, 25.7, c, r === WEST ? 5 : 2); dak(r, 25.7); }
    return;
  }
  const zij = (pl, u, z0, z1, d0, d1, s, col, layer = L.PLAIN, two = false) => { const q = s > 0 ? [d1, d0, d0, d1] : [d0, d1, d1, d0], w = (d1 - d0) / 2, h = (z1 - z0) / 2; M.poly([pl.P(u, z0, q[0]), pl.P(u, z0, q[1]), pl.P(u, z1, q[2]), pl.P(u, z1, q[3])], [[0, 0], [w, 0], [w, h], [0, h]], layer, col, { shade: .9, two }); }; // wall across the front, faces +u (s 1) or -u (s -1)
  const hekje = (pl, u0, u1, z0, z1, d, col, layer = L.PLAIN) => M.poly([pl.P(u0, z0, d), pl.P(u1, z0, d), pl.P(u1, z1, d), pl.P(u0, z1, d)], [[0, 0], [(u1 - u0) / 2, 0], [(u1 - u0) / 2, .5], [0, .5]], layer, col, { two: true });
  const pui = (pl, u0, u1, z, h, d) => Q(pl, u0, u1, z, z + h, d, L.D4_BAND, KOZIJN, [max(.75, round((u1 - u0) / 4.1 * 4) / 4), 1]);
  /** Front on a street, floors k0 to k1: white bands and frames, loggias where `log` says, brick with windows between them. */
  const straat = (pl, u0, u1, k0, k1, log, { diep = 1.5, rand = true, hekkleur = WIT } = {}) => {
    for (let k = k0; k < k1; k++) { const z = Z[k] + .05, h = Z[k + 1] - .32, l = log(k).map(([a, b]) => [max(a, u0), min(b, u1)]).filter(([a, b]) => b - a > 1.3); let u = u0;
      slab(M, pl, u0, u1, Z[k] - .32, z, .07, WIT, L.PLAIN, { back: -diep });
      for (const [a, b] of [...l, [u1, u1]]) {
        if (a - u > .3) { const w = a - u, n = max(1, round((w - .5) / 2.3)); Q(pl, u, a, z, h, 0, L.BRICK, STEEN); if (w > 1.6) { Q(pl, u, u + .3, z, h, .04, L.PLAIN, WIT); Q(pl, a - .3, a, z, h, .04, L.PLAIN, WIT); for (let i = 0; i < n; i++) ruit(M, pl, u + .3 + (w - .6) * (i + .5) / n, z + .75, 1.3, 1.85, WIT); } }
        if (b > a) { pui(pl, a, b, z, h - z, -diep); const y = (e) => (e && diep > 1.9 && k > 4 ? z + .95 : h), e0 = a < .01, e1 = b > pl.W - .01; zij(pl, a, z, y(e0), -diep, 0, 1, WIT, L.PLAIN, e0); zij(pl, b, z, y(e1), -diep, 0, -1, WIT, L.PLAIN, e1); hekje(pl, a, b, z, z + .95, -.05, hekkleur); }
        u = b; } }
    if (rand) { const z = Z[k1]; slab(M, pl, u0, u1, z - .32, z + .55, .07, WIT, L.PLAIN, { back: -diep, notop: true }); slab(M, pl, u0, u1, z, z + .55, .07, WIT, L.PLAIN, { back: -.25, nofront: true, nobot: true, rug: true }); } };
  /** Ground floor on a street: white wall with narrow openings. */
  const plint = (a, b, col = WIT, layer = L.PLAIN) => { muur(a, b, Z0, Z[1], col, layer, col === WIT ? Z[0] : g); const pl = pv(a, b), n = round(pl.W / 2.25); for (let i = 0; i < n; i++) ruit(M, pl, pl.W * (i + .5) / n, Z[0] + (col === WIT ? .1 : .7), 1.3, col === WIT ? 2.95 : 2.35, KOZIJN); };
  plint([0, -58.4], [32, -58.4]); plint([38, -58.4], [92.6, -58.4]); plint([92.6, 0], [38, 0]); plint([32, 0], [0, 0]); plint([0, 0], [0, -58.4], STEEN, L.BRICK);
  const zw = pv([0, -58.4], [32, -58.4]), zo = pv([38, -58.4], [92.6, -58.4]), no = pv([92.6, 0], [38, 0]), nw = pv([32, 0], [0, 0]);
  straat(zw, 0, 32, 1, 4, sprong(13)); straat(zo, 0, 54.6, 1, 4, sprong(12.3)); straat(no, 0, 54.6, 1, 4, sprong(5)); straat(nw, 0, 32, 1, 4, sprong(6)); straat(zw, 0, 12, 4, 6, sprong(13), { rand: false }); straat(nw, 20, 32, 4, 6, sprong(6), { rand: false }); for (const v of [-58.4, -1.5]) plafond(M, [[0, v], [12, v], [12, v + 1.5], [0, v + 1.5]].map((p) => P(...p)), 25.36, WIT, L.PLAIN);
  straat(pv([-2, 0], [-2, -58.4]), 0, 58.4, 1, 6, () => NOK, { diep: 2, rand: false, hekkleur: GLAS });
  // water side: balconies between white walls, in front of the register line
  { const pl = pv([94.8, -58.4], [94.8, 0]), w = pv([92.6, -58.4], [92.6, 0]); muur([92.6, -58.4], [92.6, 0], Z0, 19.7, WIT, L.PLAIN, Z[0]);
    for (let k = 0; k < 4; k++) pui(w, .3, 58.1, Z[k] + .1, 2.5, .03);
    for (let k = 1; k < 5; k++) { slab(M, pl, 0, 58.4, Z[k] - .3, Z[k] + .05, 0, WIT, L.PLAIN, { back: -2.2 }); hekje(pl, 0, 58.4, Z[k] + .05, Z[k] + 1, -.06, k > 3 ? WIT : GLAS); }
    for (let i = 0; i < 17; i++) { const u = i > 15 ? 58.36 : i * 3.55 + (i % 2 ? -.75 : 0) + .04; zij(pl, u, Z0, 20.75, -2.2, .02, 1, WIT, L.PLAIN, true); Q(pl, max(0, u - .16), min(58.4, u + .16), Z0, 20.75, .03, L.PLAIN, WIT); } }
  // garden: galleries on the two wings
  const galerij = (a, b, sch) => { const pl = pv(a, b), W = pl.W, w = [0, ...sch, W];
    wall(M, pl.P(0, 0, -D).slice(0, 2), pl.P(W, 0, -D).slice(0, 2), Z0, 19.4, { layer: L.BRICK, col: BRUIN, g: TUIN });
    for (let k = 0; k < 4; k++) { const z = k ? Z[k] + .05 : TUIN + .05; if (k) { slab(M, pl, 0, W, Z[k] - .3, z, 0, WIT, L.PLAIN, { back: -D, ends: false }); hekje(pl, 0, W, z + .05, z + .95, -.06, GLAS); Q(pl, 0, W, z, Z[k + 1] - .3, -D + .02, L.PLAIN, WIT); }
      for (let i = 0; i + 1 < w.length; i++) if (w[i + 1] - w[i] > 1.5) pui(pl, w[i] + .35, w[i + 1] - .35, z, k ? 2.35 : 2.5, -D + .05);
      for (const u of sch) if (k) hekje(pl, u - .34, u + .34, z, Z[k + 1] - .3, -.03, GROEN); else { const [x, y] = pl.P(u, 0, -.45); M.box(x, y, Z0, .42, .3, Z[1] - .3 - Z0, L.BRICK, BRUIN, { rot: pl.rot }); }
      zij(pl, 0, z, Z[k + 1], -D, 0, 1, k ? WIT : BRUIN); zij(pl, W, z, Z[k + 1], -D, 0, -1, k ? WIT : BRUIN); }
    slab(M, pl, 0, W, 19.4, 19.7, 0, WIT, L.PLAIN, { back: -D, ends: false }); slab(M, pl, 0, W, 19.7, 20.28, -.6, BRUIN, L.BRICK, { back: -.8, ends: false, notop: true, nobot: true, rug: true }); slab(M, pl, 0, W, 20.28, 20.42, -.52, WIT, L.PLAIN, { back: -.88, ends: false, rug: true }); };
  const S1 = [4.1, 9.1, 14.1, 19.2], S2 = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 2.4 + 4.87 * i);
  galerij([12, -15.9], [32, -15.9], S1); galerij([38, -15.9], [80.1, -15.9], S2); galerij([80.1, -42.5], [38, -42.5], S2.map((u) => 42.1 - u).reverse()); galerij([32, -42.5], [12, -42.5], S1.map((u) => 20 - u).reverse());
  // garden: the two bows
  for (const s of [1, -1]) { const l = boog(s); for (let i = 0; i + 1 < l.length; i++) { const pl = pv(l[i], l[i + 1]), W = pl.W;
    wall(M, pl.P(0, 0, -DB).slice(0, 2), pl.P(W, 0, -DB).slice(0, 2), Z0, Z[1], { layer: L.BRICK, col: BRUIN, g: TUIN }); if (W > 2) pui(pl, .3, W - .3, TUIN + .05, 2.5, -DB + .04);
    for (let k = 1; k < 6; k++) { slab(M, pl, 0, W, Z[k] - .3, Z[k] + .08, 0, WIT, L.PLAIN, { back: -DB, ends: false, notop: k > 4 }); hekje(pl, 0, W, Z[k] + .08, Z[k] + .95, -.07, k > 4 ? GLAS : METAAL); if (k < 5) pui(pl, 0, W, Z[k] + .08, Z[k + 1] - Z[k] - .38, -DB); } }
    vlak(M, [...l, ...(s > 0 ? [[11, -15.9], [11, -42.5]] : [[81.1, -42.5], [81.1, -15.9]])].map((p) => P(...p)), 22.76, L.PAVER, [214, 212, 206], 2); }
  // light panels with ribs, windows and white doors
  const paneel = (a, b, z0, n = 1, ramen = 1) => { const pl = pv(a, b), W = pl.W, m = max(1, round(W / 1.12)); Q(pl, 0, W, z0, z0 + 3 * n, 0, L.PANEEL, PAN); if (W < 3 || !ramen) return; for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const u = W * (i + .5) / m, h = z0 + 3 * k; if (i % 4 === 1 || i % 7 === 5) ruit(M, pl, u, h + .85, 1.04, 1.35, WIT); else if (i % 4 === 3 && !k) Q(pl, u - .45, u + .45, h + .08, h + 2.2, .03, L.PLAIN, WIT); } for (let k = 0; k < n; k++) Q(pl, 0, W, z0 + 3 * k + 2.24, z0 + 3 * k + 2.32, .04, L.PLAIN, WIT); };
  for (const [a, b, c, v0, v1] of TOP) { const w = a < 20, u0 = w ? b : a, u1 = w ? c : b; // top floor of a wing with its patio at the head
    paneel([a, v0], [c, v0], 19.7); paneel([u1, v0], [u1, v1], 19.7, 1, 0); paneel([u1, v1], [u0, v1], 19.7); paneel([u0, v1], [u0, v0], 19.7, 1, 0); paneel(w ? [b, v0 + .2] : [c, v0 + .2], w ? [a, v0 + .2] : [b, v0 + .2], 19.7, 1, 0);
    dak([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 22.7); const v = v0 < -50 ? [-58.4, -42.5] : [-15.9, 0]; vlak(M, [[a, v[0]], [c, v[0]], [c, v[1]], [a, v[1]]].map((p) => P(...p)), 19.72, L.PAVER, DEK, 2);
    for (const q of [3.2, 5.4]) kist(M, T, (w ? u0 + 2 : u1 - 11), v0 + q, (w ? u0 + 10 : u1 - 2), v0 + q + .5, 22.6, 23.25, L.PLAIN, [78, 82, 88]); }
  // heads above the wings
  for (const [a, b] of [[[12, -58.4], [12, -42.5]], [[12, -15.9], [12, 0]], [[80.1, -2], [80.1, -15.9]], [[80.1, -42.5], [80.1, -56.4]], [[12, -42.5], [11, -42.5]], [[11, -15.9], [12, -15.9]], [[80.1, -15.9], [81.1, -15.9]], [[81.1, -42.5], [80.1, -42.5]]]) muur(a, b, 19.7, 25.7, BRUIN);
  paneel([11, -42.5], [11, -15.9], 22.7); paneel([81.1, -15.9], [81.1, -42.5], 22.7); for (const [a, b] of OOST.slice(0, 8).map((p, i) => [p, OOST[i + 1]]).slice(0, 7)) paneel(a, b, 19.7, 2);
  vlak(M, [[80.1, -58.4], [92.6, -58.4], [92.6, 0], [80.1, 0]].map((p) => P(...p)), 19.72, L.PAVER, DEK, 2); dak(WEST, 25.7, { col: [120, 98, 88] }); dak(OOST, 25.7);
  for (const v of [-20.8, -36.6]) { kist(M, T, 10.6, v - .9, 13, v + .9, 22.7, 25.95, L.PLAIN, METAAL); kist(M, T, 79.1, v - .9, 81.5, v + .9, 22.7, 25.95, L.PLAIN, METAAL); }
  for (const [u, v] of [[6.9, -12.2], [6.9, -48.2], [81.4, -12.4], [81.6, -48.4]]) kist(M, T, u, v, u + 3.3, v + 2.4, 25.6, 26.55, L.PLAIN, [216, 218, 218]);
  for (const [u, v] of [[4, -4.6], [5, -25.4], [4.4, -38], [6, -53], [87, -8], [86, -29.4], [85, -52]]) kist(M, T, u, v, u + .8, v + .8, 25.6, 26.4, L.PLAIN, [78, 82, 88]);
  // the two passages: brown side walls, a narrow bridge, two balconies on the street side; the ground stays open
  for (const [v0, v1, b0, b1, s] of [[-15.9, 0, -8.6, -6.7, 1], [-58.4, -42.5, -51.75, -49.8, -1]]) { muur([32, v0], [32, v1], Z0, 19.7, BRUIN); muur([38, v1], [38, v0], Z0, 19.7, BRUIN);
    for (const pl of [pv([32, b0], [38, b0]), pv([38, b1], [32, b1])]) { Q(pl, 0, pl.W, Z[1] - .3, 16.7, 0, L.PLAIN, PAN); pui(pl, .2, 5.8, Z[1] + .15, 2.45, .04); pui(pl, .2, 5.8, Z[2] + .15, 2.45, .04); }
    const r = [[32, b0], [38, b0], [38, b1], [32, b1]].map((p) => P(...p)); plafond(M, r, Z[1] - .3, WIT, L.PLAIN); vlak(M, r, 16.7, L.PLAIN, [150, 150, 148]);
    const pl = s > 0 ? pv([38, 0], [32, 0]) : pv([32, -58.4], [38, -58.4]); for (const k of [3, 4]) { slab(M, pl, 0, pl.W, Z[k] - .32, Z[k] + .05, .07, WIT, L.PLAIN, { back: -2.2, ends: false, rug: true }); hekje(pl, 0, pl.W, Z[k] + .05, Z[k] + (k > 3 ? .55 : 1), .02, k > 3 ? WIT : GLAS); } }
  kist(M, T, 36.5, -12, 38, -8.6, Z0, 23.6, L.PLAIN, [170, 176, 180]);
}
const strook = (l, d) => [...l, ...d.reverse()].map((p) => P(...p)), R = (u0, v0, u1, v1) => T.R(u0, v0, u1, v1);
export default [{ id: 'j1-statenlaan', bag: '0796100000208796', open: [R(32.1, -16.2, 37.9, .3), R(32.1, -58.7, 37.9, -42.2), R(-2.4, -58.4, -.1, 0), R(12, -16.2, 32, -14.2), R(38, -16.2, 80, -14.2), R(12, -44.2, 32, -42.2), R(38, -44.2, 80, -42.2), strook(boog(1, -.3), boog(1, 1.2)), strook(boog(-1, -.3), boog(-1, 1.2))], build }];
