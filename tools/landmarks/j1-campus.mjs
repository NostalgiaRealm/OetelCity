// The campus at Onderwijsboulevard 300 (DP6, 2025): a school of two buildings with a glass hall between them and two blocks of student homes along the Statenlaan, round a garden above a car park.
// Measured: outlines (building register), roofs, courts and installations (aerial photo of 2026), heights from the shadows on that photo (neighbour of known height: 20.0 m).
// From the architect's pictures: colours, rhythm of fins, windows and storeys, the open ground floor. Estimated: back fronts, number of lowered sun screens.
import { BETON, L, LICHT, ROOD, SCHERM, flat, glas, hek, kader, kans, kist, max, min, omtrek, plafond, plane, platdak, raster, slab, vkolom, vlak, wall, zon } from './j1-kit.mjs';

const HOEK = -14.49, KIEZEL = [L.FLATROOF, [84, 82, 80]], SEDUM = [L.GRASS, [150, 144, 96]], STAAL = [206, 208, 208], BUIS = [156, 172, 186], ZWART = [46, 46, 48], GLAS = [64, 68, 70];
const rood = [L.BRICK, ROOD], licht = [L.BRICK, LICHT];

// ---- the school. u = metres from the boulevard to the garden, s = metres from the north end to the south
const S = kader(-1084.2, 37.2, HOEK), P = (u, s) => S(u, -s), G = 5.7, V1 = 11.45, V = 4.1, laag = (k) => [V1 + k * V, V1 + (k + 1) * V], DZ = 24.2, DN = 28.3, GLAZ = 23.5;
const Q = (l) => l.map(([u, s]) => P(u, s)); // [u, s] in the order west, south, east, north is counter-clockwise
function school(M, api) {
  const far = api.far, up = (n) => Array.from({ length: n }, (_, k) => laag(k)), laagst = (a, b) => min(api.H(...a), api.H(...b)) - .5;
  const front = (u0, s0, u1, s1, o) => raster(M, api, P(u0, s0), P(u1, s1), { muur: licht, ...o }), tuin = { doek: .38, vin: .1 }, straat = { muur: rood, dubbel: true, vin: .13, raam: [.56, .28, .42, .03] };
  // boulevard side, red brick between the fins
  front(0, 0, 0, 57.2, { lagen: up(4), top: DN, ...straat, seed: 2 }); front(0, 71.2, 0, 128.3, { lagen: up(3), top: DZ, ...straat, seed: 3 });
  // garden side and the ends, light brick
  front(32.8, 128.3, 32.8, 71.2, { lagen: up(3), top: DZ, ...tuin, seed: 4 }); front(32.8, 57.2, 32.8, 25.6, { lagen: up(4), top: DN, ...tuin, seed: 5 });
  front(0, 128.3, 32.8, 128.3, { lagen: up(3), top: DZ, ...tuin, seed: 6 }); front(65.3, 0, 0, 0, { lagen: up(4), top: DN, vlak: true, vak: 3.6, raam: [1.1, .3, .5], doek: 0, r: .12 });
  front(0, 57.2, 32.8, 57.2, { lagen: [[GLAZ, V1 + 4 * V - .1]], onder: GLAZ - .4, top: DN, ...tuin, raam: [.58, .5, .4, .05] });
  // the glass hall between the two
  for (const [u, a, b] of [[3.3, 57.2, 71.2], [31.6, 71.2, 57.2]]) glas(M, P(u, a), P(u, b), V1 - (u > 9 ? 1.1 : 0), GLAZ, { n: 7, m: 3, col: GLAS });
  platdak(M, api, Q([[3.2, 57.2], [3.2, 71.2], [31.7, 71.2], [31.7, 57.2]]), GLAZ + .1, { dak: KIEZEL, rand: .15, col: ZWART });
  // ground floor and first floor of the north wing, with three dark storeys on top
  const wz = [P(32.8, 25.6), P(65.3, 25.6)], wo = [P(65.3, 25.6), P(65.3, 0)];
  raster(M, api, ...wz, { lagen: [laag(0)], onder: V1, muur: licht, vin: .1, seed: 7, doek: .5 }); raster(M, api, ...wo, { lagen: [[G + .7, V1 - .5], laag(0)], onder: laagst(...wo), top: laag(0)[1], muur: licht, vak: 3.2, vin: .14, blind: (k, i) => !(k === 0 && i === 6) });
  const D0 = V1 + V + .2; for (const [k, w] of [wz, wo].entries()) { const pl = plane(...w), W = pl.W; if (far) { flat(M, pl, [[0, D0], [W, D0], [W, DN], [0, DN]], .02, L.OFFICE, [62, 62, 64], { uv: [9, 3] }); continue; }
    wall(M, ...w, D0, DN, { layer: L.PLAIN, col: ZWART, d: -.12 }); slab(M, pl, 0, W, D0 - .25, D0 + .05, .04, BETON, L.PLAIN, { back: -.3 }); const n = k ? 7 : 34, q = W / n; for (let i = 0; i <= n; i++) slab(M, pl, max(0, i * q - .06), min(W, i * q + .06), D0, DN, k ? -.06 : .04, [58, 58, 60], L.PLAIN, { back: -.12, nobot: true });
    for (let j = 0; j < 3; j++) { const z = D0 + j * V; if (j) slab(M, pl, 0, W, z - .1, z + .05, -.03, [36, 36, 38], L.PLAIN, { back: -.12, ends: false }); for (let i = 0; i < n; i++) if (!k ? i % 3 === 1 || kans(i, j, 9) > .8 : i === 5) flat(M, pl, [[i * q + .08, z + .3], [(i + 1) * q - .08, z + .3], [(i + 1) * q - .08, z + V - .5], [i * q + .08, z + V - .5]], -.09, L.WIN_ONE, [70, 70, 72], { uv: 'one', shade: 1 }); } }
  // concrete beam on top of the open ground floor; behind it a narrow terrace in front of the glass hall
  const balk = (a, b, s0, s1, back = -.5) => slab(M, plane(a, b), s0, s1, V1 - 1.1, V1, .05, BETON, L.CONCRETE, { back });
  balk(P(0, 0), P(0, 128.3), 0, 57.2); balk(P(0, 0), P(0, 128.3), 57.2, 71.2, -3.4); balk(P(0, 0), P(0, 128.3), 71.2, 128.3); balk(P(0, 128.3), P(32.8, 128.3), 0, 32.8); balk(P(32.8, 128.3), P(32.8, 25.6), 0, 57.1); balk(P(32.8, 128.3), P(32.8, 25.6), 57.1, 71.1, -1.4); balk(P(32.8, 128.3), P(32.8, 25.6), 71.1, 102.7); balk(...wz, 0, 32.5);
  // closed parts of the ground floor
  const dicht = (a, b, o) => raster(M, api, a, b, { muur: licht, lagen: [[max(api.H(...a), api.H(...b)) + .1, V1 - .7]], onder: laagst(a, b), top: V1 - .6, raam: [.6, .45, .35, .05], vin: .1, ...o });
  dicht(P(0, 0), P(0, 37.8), { ...straat, raam: [.56, .8, .35, .03] }); dicht(P(8.2, 128.3), P(32.8, 128.3)); dicht(P(32.8, 128.3), P(32.8, 92.2)); dicht(P(65.3, 0), P(0, 0), { vlak: true, vak: 3.6, r: .12, raam: [1.1, .8, .5] }); dicht(P(58.4, 25.6), P(65.3, 25.6));
  const pui = (a, b, z = .45) => { const g = max(api.H(...a), api.H(...b)); glas(M, a, b, g + z, V1 - 1.05, { onder: laagst(a, b), col: GLAS }); };
  pui(P(2.8, 37.8), P(2.8, 76.7), .95); pui(P(2.8, 76.7), P(32.8, 72), .1); pui(P(32.4, 72), P(32.4, 25.6), .1); pui(P(32.8, 25), P(58.4, 25), .1); pui(P(32.8, 92.2), P(8.2, 99.3), .1); pui(P(8.2, 99.3), P(8.2, 128.3), .95);
  wall(M, P(0, 37.8), P(2.8, 37.8), laagst(P(0, 37.8), P(2.8, 37.8)), V1 - 1, { layer: L.BRICK, col: LICHT }); wall(M, P(58.4, 25), P(58.4, 25.6), laagst(P(58.4, 25), P(58.4, 25.6)), V1 - 1, { layer: L.BRICK, col: LICHT });
  // roofs
  const rand = { rand: .5, col: BETON, over: .06 }; platdak(M, api, Q([[0, 0], [0, 57.2], [32.8, 57.2], [32.8, 0]]), DN, { dak: KIEZEL, ...rand }); platdak(M, api, Q([[32.8, 0], [32.8, 25.6], [65.3, 25.6], [65.3, 0]]), DN - .02, { dak: KIEZEL, ...rand, col: ZWART }); platdak(M, api, Q([[0, 71.2], [0, 128.3], [32.8, 128.3], [32.8, 71.2]]), DZ, { dak: SEDUM, ...rand });
  if (far) { kist(M, S, 10, -38, 22, -26, DN - .5, DN + 1.6, L.PLAIN, [232, 232, 228]); kist(M, S, 10, -102, 22, -90.5, DZ - .5, DZ + 1.6, L.PLAIN, [232, 232, 228]); return; }
  // flanks of the hall above the terrace
  for (const [a, b, z] of [[P(0, 57.2), P(3.4, 57.2), GLAZ], [P(31.5, 57.2), P(32.8, 57.2), GLAZ], [P(3.4, 71.2), P(0, 71.2), DZ], [P(32.8, 71.2), P(31.5, 71.2), DZ], [P(31.5, 71.2), P(3.4, 71.2), DZ]]) wall(M, a, b, b === a || z === DZ && plane(a, b).W > 9 ? GLAZ - .3 : V1 - .1, z, { layer: L.CONCRETE, col: BETON });
  // open ground floor: ceiling of narrow boards, tapered columns along the edges, straight ones inside
  const ZP = V1 - 1.08; for (const r of [[[0, 37.8], [0, 76.7], [2.8, 76.7], [2.8, 37.8]], [[0, 99.3], [0, 128.3], [8.2, 128.3], [8.2, 99.3]], [[0, 76.7], [0, 99.3], [8.2, 99.3], [8.2, 75.8]], [[8.2, 75.8], [8.2, 99.3], [32.8, 92.2], [32.8, 72]]]) plafond(M, Q(r), ZP);
  const w = plane(P(0, 0), P(0, 128.3)), o = plane(P(32.8, 128.3), P(32.8, 0)); for (const s of [40.8, 48.9, 57, 71.4, 79.4, 87.5, 95.6, 103.7, 111.8, 119.9, 127.9]) vkolom(M, w, s, api.H(...P(0, s)) - .3, ZP + .1, { d: -.05, kant: s > 71 ? 1 : -1 }); for (const s of [79.4, 87.5]) vkolom(M, o, 128.3 - s, api.H(...P(32.8, s)) - .3, ZP + .1, { d: -.05, kant: -1 });
  for (const u of [8.2, 16.4, 24.6]) for (const s of [79.4, 87.5, 95.6]) if (s < 95 || u < 10) { const [x, y] = P(u, s); M.box(x, y, api.H(x, y) - .3, .3, .3, ZP - api.H(x, y) + .3, L.PLAIN, BETON, { rot: S.rot, top: false }); }
  // on the roofs: skylights in four ridges, installations with their ducts, paths of tiles
  const kap = (u0, s0, z) => { for (let i = 0; i < 4; i++) { const a = s0 + i * 2.95, A = P(u0, a + 2.7), B = P(u0 + 12.2, a + 2.7), C = P(u0 + 12.2, a), D = P(u0, a), t = 1.7; M.poly([[...A, z], [...B, z], [...B.map((v, k) => v + (C[k] - v) * .75), z + t], [...A.map((v, k) => v + (D[k] - v) * .75), z + t]], [[0, 0], [4, 0], [4, 1], [0, 1]], L.PLAIN, [236, 236, 232]); M.poly([[...C, z], [...D, z], [...A.map((v, k) => v + (D[k] - v) * .75), z + t], [...B.map((v, k) => v + (C[k] - v) * .75), z + t]], [[0, 0], [7, 0], [7, 1], [0, 1]], L.D2_GLAS, GLAS);
    for (const [p, q] of [[D, A], [B, C]]) { const m = p.map((v, k) => v + (q[k] - v) * (p === D ? .25 : .75)); M.poly([[...p, z], [...q, z], [...m, z + t]], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [222, 222, 218]); } } };
  const pad = (z, l) => { for (const [u0, s0, u1, s1] of l) vlak(M, S.R(u0, -s1, u1, -s0), z, L.PAVER, [176, 176, 170], 2); }, ring = (z, u0, s0, u1, s1) => pad(z, [[u0, s0, u1, s0 + .6], [u0, s1 - .6, u1, s1], [u0, s0, u0 + .6, s1], [u1 - .6, s0, u1, s1]]);
  const blokken = (z, l) => { for (const [u0, s0, u1, s1, h, c = STAAL] of l) kist(M, S, u0, -s1, u1, -s0, z, z + h, L.PLAIN, c); };
  const zA = DN - .5, zD = DZ - .5; kap(10, 25.8, zA); kap(10.3, 90.4, zD); ring(zA + .02, 4, 4.7, 29, 53.5); ring(zA + .02, 36, 4.7, 61, 21); ring(zD + .02, 4.4, 75.6, 28.4, 124);
  blokken(zA, [[8.8, 8, 21, 11.4, 2.6], [11.2, 18, 16.5, 22.4, 2.2], [16.5, 13.8, 22, 22, 1.9], [6.3, 19.5, 7.7, 42, 1.1, BUIS], [7.7, 19.5, 11.2, 20.9, 1.1, BUIS], [7.7, 40.6, 11, 42, 1.1, BUIS], [11, 40.6, 16.6, 45.4, 2.2], [16.6, 41, 22, 47, 1.8], [14.5, 47, 20, 52.5, 1.3]]);
  blokken(zA, [[48.8, 11.6, 54.4, 15.8, 2.2], [54.4, 11, 62, 15.4, 1.8], [39.6, 3.4, 41, 13.6, 1.1, BUIS], [41, 12.2, 48.8, 13.6, 1.1, BUIS], [57, 15.6, 62, 18, 1.2]]);
  blokken(zD, [[11.5, 79, 18, 83, 1.8], [18, 79, 23, 82.6, 2.2], [23, 81, 25.2, 82.2, 1.1, BUIS], [25, 81, 26.2, 91.4, 1.1, BUIS], [11, 103.4, 14, 111.4, 1.7], [14, 103.4, 23, 107.4, 2.2], [25, 95, 26.2, 105.6, 1.1, BUIS], [23, 104.4, 25.2, 105.6, 1.1, BUIS], [7.5, 112.6, 13, 114, 1, BUIS], [18, 109, 22.6, 112.6, 1.5, [150, 160, 170]]]);
}

// ---- student homes: two bars of 17 x 57.6 m, each with a court on the garden side and one on the street side; wooden galleries in the courts, a concrete frame in front of the one on the street
const BRUIN = [112, 84, 64], OLIJF = [98, 95, 81], VW = 3.2, ZWH = [44, 46, 48];
const blokN = { t: kader(-1009.1, 17.8, HOEK), west: [8.7, 23.8], oost: [33.3, 48.1], donker: 1, laag: [8.7, 17.1], g: 6.45 }, blokZ = { t: kader(-1026.8, -50.8, HOEK), west: [33.8, 48.8], oost: [9.2, 24.2], donker: 2, laag: [33.8, 48.8], g: 6.8 };
function homes(b) { const L0 = 57.55, [w0, w1] = b.west, [o0, o1] = b.oost; return function build(M, api) {
  const far = api.far, T = b.t, p = (u, s) => T(u, -s), q = (l) => l.map(([u, s]) => p(u, s)), g = b.g, Z1 = g + 4.7, top = Z1 + 5 * VW + .4, vloer = Array.from({ length: 5 }, (_, k) => [Z1 + k * VW, Z1 + (k + 1) * VW]);
  const metaal = [L.PANEEL, OLIJF], lagen = (n) => vloer.map(([a, c], k) => [a, c, { muur: k >= 5 - n ? metaal : licht }]), F = { muur: licht, vin: .1, raam: [.92, .1, .42, .06], top, r: .24 };
  const boven = (u0, s0, u1, s1, n = b.donker, o = {}) => { const a = p(u0, s0), c = p(u1, s1); raster(M, api, a, c, { ...F, lagen: lagen(n), vinTop: far ? top : top - n * VW - .3, ...o }); if (!far) slab(M, plane(a, c), 0, plane(a, c).W, top - .18, top, .03, OLIJF, L.PLAIN, { back: -.24, ends: false }); };
  const onder = (u0, s0, u1, s1, o = {}) => { const a = p(u0, s0), c = p(u1, s1), h = max(api.H(...a), api.H(...c)); raster(M, api, a, c, { ...F, raam: [.92, .35, .3, .06], lagen: [[h + .15, Z1 - .45]], onder: min(api.H(...a), api.H(...c)) - .5, top: Z1, ...o }); if (!far) slab(M, plane(a, c), 0, plane(a, c).W, Z1 - .5, Z1 + .05, .04, BETON, L.PLAIN, { back: -.3 }); };
  // garden side, south end, street side, north end
  boven(0, 0, 0, w0); boven(0, w1, 0, L0); boven(0, L0, 17, L0); boven(17, L0, 17, o1, 0); boven(17, o0, 17, 0, 0); boven(17, 0, 0, 0);
  boven(0, w0, 10, w0, b.donker, { hoek: .4 }); boven(10, w1, 0, w1); boven(17, o1, 6.6, o1); boven(6.6, o0, 17, o0);
  const open = b === blokN; if (open) { onder(0, 0, 0, 8.7); onder(0, 31.8, 0, L0); onder(17, 24.4, 17, 17.2, { blind: () => true, onder: Z1 - .5, lagen: [[Z1 - .5, Z1]] }); onder(17, 17.1, 17, 0); } else { onder(0, 0, 0, w0); onder(0, w1, 0, L0); onder(17, 9.2, 17, 0); }
  onder(0, L0, 17, L0); onder(17, L0, 17, o1); onder(17, o0, 17, open ? 24.4 : 24.2 + 9.6 - 9.6 + 0); onder(17, 0, 0, 0);
  // roof in five pieces that follow the courts
  const zigzag = q([[0, 0], [0, w0], [10, w0], [10, w1], [0, w1], [0, L0], [17, L0], [17, o1], [6.6, o1], [6.6, o0], [17, o0], [17, 0]]); platdak(M, api, zigzag, top, { dak: KIEZEL, rand: .3, col: OLIJF });
  // courts: doors behind galleries on wooden posts
  for (const [u, s0, s1, dir] of [[10, w0, w1, -1], [6.6, o1, o0, 1]]) { const a = p(u, s0), c = p(u, s1), pl = plane(a, c), W = pl.W, z0 = dir < 0 ? Z1 : g; wall(M, a, c, z0 - .5, top, { layer: L.PLAIN, col: [96, 92, 86] }); for (let k = dir < 0 ? 0 : -1; k < 5; k++) flat(M, pl, [[.3, (k < 0 ? g : Z1 + k * VW) + .05], [W - .3, (k < 0 ? g : Z1 + k * VW) + .05], [W - .3, (k < 0 ? g : Z1 + k * VW) + 2.5], [.3, (k < 0 ? g : Z1 + k * VW) + 2.5]], .02, L.D4_PUI, [120, 112, 100], { uv: [4, 1] });
    if (far) continue; const D = 2.8, n = 4; for (let k = 0; k < 5; k++) { const z = Z1 + k * VW; if (k || dir > 0) slab(M, pl, 0, W, z - .32, z, D, BRUIN, L.PLAIN, { ends: false }); const e = (v) => pl.P(v, 0, D - .12).slice(0, 2); if (k || dir > 0) hek(M, [e(0), e(W)], z, 1.05, 'spijl', ZWH); } for (let i = 1; i < 2 * n; i++) { const [x, y] = pl.P(W * i / (2 * n), 0, D - .08); M.box(x, y, z0 - .3, .1, .14, top - VW - z0 + .3, L.PLAIN, BRUIN, { rot: T.rot }); } }
  // concrete frame that carries the street front on across the court
  { const a = p(17, o1), c = p(17, o0), pl = plane(a, c), W = pl.W, h = min(api.H(...a), api.H(...c)); if (!far) { for (let i = 0; i <= 4; i++) for (const e of i && i < 4 ? [0] : [0]) { const u = min(W - .16, max(.16, W * i / 4)) + e; slab(M, pl, u - .16, u + .16, h - .4, top - .2, 0, BETON, L.PLAIN, { back: -.45, rug: true, nobot: true }); } for (let k = 0; k <= 5; k++) { const z = Z1 + k * VW - (k === 5 ? 0 : 0); slab(M, pl, 0, W, z - .32 - (k ? 0 : .3), z + .05, .02, BETON, L.PLAIN, { back: -.4, ends: false, rug: true }); } } }
  // court on the garden side: a low building with a terrace, behind upright slabs (south block) or a glass café beside the passage (north block)
  { const [l0, l1] = b.laag, r = q([[0, l0], [0, l1], [10, l1], [10, l0]]); vlak(M, r, Z1 - .02, L.PAVER, [150, 148, 142], 2); const a = p(0, l0), c = p(0, l1), pl = plane(a, c); glas(M, p(open ? 0 : 2.2, l0), p(open ? 0 : 2.2, l1), g + .2, Z1 - .5, { onder: g - .5, d: -.4 }); if (open) glas(M, p(0, l1), p(17, l1), g + .2, Z1 - .5, { onder: g - .5, col: GLAS });
    if (!far) { slab(M, pl, 0, pl.W, Z1 - .5, Z1 + .05, .04, BETON, L.PLAIN, { back: -2.4 }); const n = open ? 2 : 8; for (let i = 0; i <= n; i++) slab(M, pl, max(0, pl.W * i / n - .15), min(pl.W, pl.W * i / n + .15), g - .4, Z1 - .5, 0, BETON, L.PLAIN, { back: open ? -.5 : -1.1, nobot: true, notop: true, rug: true }); hek(M, [p(.2, l0), p(.2, l1), ...(open ? [p(10, l1)] : [])], Z1 + .05, 1, 'spijl', ZWH); } }
  if (open) { // the passage from the street to the garden, partly below the upper storeys
    glas(M, p(17, 24.4), p(0, 31.8), g + .2, Z1 - .5, { onder: g - .5, col: GLAS }); if (!far) { plafond(M, q([[10, 17.1], [10, 24], [17, 24.4], [17, 17.1]]), Z1 - .5, [176, 168, 152], L.PLAIN); plafond(M, q([[0, 23.8], [0, 31.8], [17, 24.4], [17, 23.8]]), Z1 - .5, [176, 168, 152], L.PLAIN); slab(M, plane(p(0, 23.8), p(0, 31.8)), 0, 8, Z1 - .5, Z1 + .05, .04, BETON, L.PLAIN, { back: -.3 }); slab(M, plane(p(17, 24.4), p(17, 17.1)), 0, 7.3, Z1 - .5, Z1 + .05, .04, BETON, L.PLAIN, { back: -.3 }); vkolom(M, plane(p(0, 0), p(0, 40)), 24.2, g - .4, Z1 - .5, { d: -.05, w1: 1.3 }); } }
  if (far) return;
  // solar panels and bundles of ducts, places from the aerial photo
  const z = top - .3, S1 = open ? [[7.5, 1, 10, 7], [10.6, .6, 13, 26], [14.1, .6, 16.7, 26], [.5, 25, 3, 56.5], [4, 34, 6.3, 47], [4, 50.5, 9, 56.5], [10.6, 50.5, 16.6, 56.5], [11.5, 27.5, 15, 31]] : [[1, 1, 6.4, 5.2], [8.4, .8, 16.4, 5.2], [.5, 6, 3, 33], [4, 12, 6.2, 23.4], [10.6, 36, 13, 48.6], [14.1, 27, 16.7, 49], [.8, 51.5, 6.4, 56.6], [7.5, 51.5, 16.4, 56.6], [11.8, 25.6, 15.2, 28]];
  for (const [u0, s0, u1, s1] of S1) zon(M, T, u0, -s1, u1, -s0, z + .28); for (const [u0, s0, u1, s1] of open ? [[.6, 5.2, 11, 6.4], [9.6, 6, 11, 9], [5, 27.6, 16.6, 28.8], [4.5, 28, 6, 32], [5, 48.6, 16.6, 49.8], [5, 46.5, 6, 49.6]] : [[5, 6.2, 16.6, 7.4], [4.6, 6.2, 6, 10], [5, 29.2, 16.6, 30.4], [4.8, 24.4, 6, 29.4], [.6, 50, 13, 51.2], [11.8, 46.4, 13, 50]]) kist(M, T, u0, -s1, u1, -s0, z + .15, z + .6, L.PLAIN, BUIS); kist(M, T, 8.6, open ? -26.6 : -33, 10, open ? -25.2 : -31.6, z, z + .9, L.PLAIN, [232, 232, 228]);
}; }

const ring = (T, l) => l.map(([u, s]) => T(u, -s));
/** Shapes for data/jong-j1.json (outlines [x, z south], height above the ground). */
export const VORM = { '0796100001042915': [[[[0, 0], [0, 57.2], [32.8, 57.2], [32.8, 0]], 22.6], [[[32.8, 0], [32.8, 25.6], [65.3, 25.6], [65.3, 0]], 22.6], [[[3.3, 57.2], [3.3, 71.2], [31.6, 71.2], [31.6, 57.2]], 17.9], [[[0, 71.2], [0, 128.3], [32.8, 128.3], [32.8, 71.2]], 18.5]].map(([l, h]) => ({ ring: omtrek(S, l.map(([u, s]) => [u, -s])), h })),
  ...Object.fromEntries([['0796100001042974', blokN], ['0796100001043102', blokZ]].map(([id, b]) => [id, [[[0, 0], [0, b.west[0]], [17, b.west[0]], [17, 0]], ...(b.west[0] < b.oost[0] ? [[[10, b.west[0]], [10, b.west[1]], [17, b.west[1]], [17, b.west[0]]], [[0, b.west[1]], [0, b.oost[0]], [17, b.oost[0]], [17, b.west[1]]], [[0, b.oost[0]], [0, b.oost[1]], [6.6, b.oost[1]], [6.6, b.oost[0]]], [[0, b.oost[1]], [0, 57.55], [17, 57.55], [17, b.oost[1]]]] : [])].map((l) => ({ ring: omtrek(b.t, l.map(([u, s]) => [u, -s])), h: 21 }))])) };
VORM['0796100001043102'] = [[[0, 0], [0, 9.2], [17, 9.2], [17, 0]], [[0, 9.2], [0, 24.2], [6.6, 24.2], [6.6, 9.2]], [[0, 24.2], [0, 33.8], [17, 33.8], [17, 24.2]], [[10, 33.8], [10, 48.8], [17, 48.8], [17, 33.8]], [[0, 48.8], [0, 57.55], [17, 57.55], [17, 48.8]]].map((l) => ({ ring: omtrek(blokZ.t, l.map(([u, s]) => [u, -s])), h: 21 })).concat([{ ring: omtrek(blokZ.t, [[0, -33.8], [0, -48.8], [10, -48.8], [10, -33.8]]), h: 4.7 }]);

export default [
  { id: 'j1-school', naam: 'Campus300', soort: 'gebouw', bag: '0796100001042915', open: [ring(S, [[0, 37.8], [0, 76.7], [2.8, 76.7], [2.8, 37.8]]), ring(S, [[0, 99.3], [0, 128.3], [8.2, 128.3], [8.2, 99.3]]), ring(S, [[0, 76.7], [0, 99.3], [8.2, 99.3], [32.8, 92.2], [32.8, 72], [2.8, 76.7]])], build: school },
  { id: 'j1-studenten-noord', bag: '0796100001042974', open: [ring(blokN.t, [[0, 17.1], [0, 31.8], [17, 24.4], [17, 17.1]]), ring(blokN.t, [[9.6, 33.3], [9.6, 48.1], [17, 48.1], [17, 33.3]])], build: homes(blokN) },
  { id: 'j1-studenten-zuid', bag: '0796100001043102', open: [ring(blokZ.t, [[9.6, 9.2], [9.6, 24.2], [17, 24.2], [17, 9.2]]), ring(blokZ.t, [[0, 33.8], [0, 48.8], [2, 48.8], [2, 33.8]])], build: homes(blokZ) },
];
