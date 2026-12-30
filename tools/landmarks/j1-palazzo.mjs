// Palazzo, Jonkerstraat 2 (Benthem Crouwel, 2025): four wings and a tower of red, orange and sand-coloured brick round a raised garden, staggered balconies, a stepped block with terraces in the north,
// and a gate two storeys high with a wide staircase from the Residentieplein up to the garden.
// Measured: outline (building register), wings, terraces, steps and installations (aerial photo of 2026). From the architect's pictures: number of storeys, colours, places of balconies and windows, the gate.
// Estimated: storeys of 3.0 m, ground floor 3.7 m, back fronts that no picture shows.
import { L, bak, flat, glas, hek, kader, kist, max, min, omtrek, plafond, plane, platdak, round, ruit, slab, vlak, wall, zon } from './j1-kit.mjs';

const T = kader(-1155.7, -237.2, -14.35), P = (u, v) => T(u, v), B = 6.8, F1 = B + 3.7, V = 3, TUIN = B + 3.4, F = (k) => F1 + k * V; // k = 0: first floor
const STEEN = [194, 141, 119], TOREN = [170, 89, 76], NOORD = [164, 92, 72], CREME = [226, 216, 194], ZALM = [196, 104, 88], WIJN = [150, 50, 48], ORANJE = [182, 90, 58], GEEL = [218, 196, 138], KADER = [92, 58, 52], GRIND = [L.FLATROOF, [168, 164, 156]], DONKER = [66, 68, 70], PLANK = [L.BOARDS, CREME];
const TOP = { west: F(6) + .5, zuid: F(6) + .9, terug: F(7) + .5, oost: F(7) + .5, oostN: F(6) + .5, toren: F(12) + .9 };

const PUI = (M, pl, u, z, w, h = 2.35) => ruit(M, pl, u, z, w, h, KADER, L.D4_BAND, [w > 2.6 ? .75 : .5, 1]);
/** Plain wall from the ground (or van) to top; for the distance one sheet with windows. */
const muur = (M, api, a, b, top, m, van) => { const z = van ?? min(api.H(...a), api.H(...b)) - .5, pl = plane(a, b); if (api.far) flat(M, pl, [[0, z], [pl.W, z], [pl.W, top], [0, top]], 0, L.OFFICE, m[1], { uv: [max(1, round(pl.W / 3.7)), max(1, round((top - z) / V))], shade: .97 }); else wall(M, a, b, z, top, { layer: m[0], col: m[1], g: van === undefined ? api.H(...a) : undefined }); return pl; };

/** Front with bays of about 7.4 m: a wide window with a balcony and a small window beside it, shifted by 2.2 m on every other floor. c(k, i): colours of one bay or null. */
function vakken(M, pl, u0, u1, n0, n1, { bay = 7.4, col = ZALM, d = 1.7, geel, sprong = 2.2, skip } = {}) {
  const n = max(1, round((u1 - u0) / bay)), q = (u1 - u0) / n; for (let k = n0; k < n1; k++) for (let i = 0; i < n; i++) {
    if (skip?.(k, i)) continue; const z = F(k), breed = (i + k) & 1, w = breed ? 5.1 : 3.9, u = u0 + (i + .5) * q + (k & 1 ? -sprong / 2 : sprong / 2), g = geel?.(k, u), c = g ? GEEL : col;
    PUI(M, pl, u, z + .05, w - 1.1); const s = u + (k & 1 ? 1 : -1) * (q / 2 - .1); if (s > u0 + .8 && s < u1 - .8) ruit(M, pl, s, z + .95, 1.15, 1.25);
    bak(M, pl, max(u0 + .1, u - w / 2), min(u1 - .1, u + w / 2), z, d, c); }
}
/** Shop fronts of the ground floor between brick piers. */
function winkels(M, api, pl, a, b, u0, u1, bay = 7.4, skip) { const n = max(1, round((u1 - u0) / bay)), q = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * q; if (skip?.(u)) continue; const [x, y] = pl.P(u, 0, 1), g = api.H(x, y); flat(M, pl, [[u - q / 2 + .7, g + .1], [u + q / 2 - .7, g + .1], [u + q / 2 - .7, F1 - .55], [u - q / 2 + .7, F1 - .55]], .03, L.D2_GLAS, DONKER, { uv: [max(1, round(q / 1.6)) / 4, .5], shade: 1 }); } }

const POORT = [44.2, 56.8], MOND = [43.6, 57.4], KNIK = -48, ZV = -52.2, NW = [16.9, 80.4]; // the gate in the south front, a little wider as far as KNIK: a side wall right beside the floor of the stairs would not stop the player (finishLevels in tools/lib/niveaus.mjs); width of the garden
const BLOK = [[22.4, 29.7, 4, -16.9], [29.7, 37.1, 5, -18.4], [37.1, 44.5, 6, -19.4], [44.5, 52.1, 7, -20.4], [52.1, 60, 7, -21.6], [60, 68, 7, -18], [68, 76.1, 5, -14.4]]; // stepped block: u0, u1, storeys above the garden, front of the lowest terrace
const HOOG = (n) => F(n) - .3 + .6;

function palazzo(M, api) {
  const far = api.far, steen = [L.BRICK, STEEN], toren = [L.BRICK, TOREN], plat = (r, z, o = {}) => platdak(M, api, r, z, { dak: GRIND, rand: .45, col: [206, 150, 130], ...o });
  // ---- south wing: six floors with balconies, the top floor set back behind a terrace; the gate with cream panels
  const zuid = plane(P(20.9, ZV), P(95, ZV)), U = (u) => u - 20.9, geel = (k, u) => { const x = u + 20.9; return k < 2 ? x > POORT[0] - 6.6 && x < POORT[1] + 6.6 : k === 2 && x > POORT[0] - 1.5 && x < POORT[1] + 1.5; }, g = min(api.H(...P(20.9, ZV)), api.H(...P(95, ZV))) - .5, ZP = B + 5.4;
  if (far) { muur(M, api, P(20.9, ZV), P(80.4, ZV), TOP.zuid, steen); muur(M, api, P(80.4, ZV), P(95, ZV), TOP.oost, steen); } else {
    wall(M, P(20.9, ZV), P(95, ZV), 0, 0, { layer: L.BRICK, col: STEEN, g: B, poly: [[0, g], [U(MOND[0]), g], [U(MOND[0]), ZP], [U(MOND[1]), ZP], [U(MOND[1]), g], [U(95), g], [U(95), TOP.oost], [U(80.4), TOP.oost], [U(80.4), TOP.zuid], [0, TOP.zuid]] });
    for (const [a, b, z0, z1] of [[POORT[0] - 6.8, MOND[0], g, F(2) - .1], [MOND[1], POORT[1] + 6.8, g, F(2) - .1], [MOND[0], MOND[1], ZP, F(2) - .1], [POORT[0] - .6, POORT[1] + .6, F(2) - .1, F(3) - .1]]) flat(M, zuid, [[U(a), z0], [U(b), z0], [U(b), z1], [U(a), z1]], .025, ...PLANK, { shade: 1 });
    vakken(M, zuid, 0, U(80.4), 0, 6, { geel, skip: (k, i) => k === 0 && (i === 3 || i === 4) }); winkels(M, api, zuid, 0, 0, 0, U(80.4), 7.44, (u) => u + 20.9 > POORT[0] - 1 && u + 20.9 < POORT[1] + 1); winkels(M, api, zuid, 0, 0, U(80.4), U(95), 7.3);
    // south-east corner: full height, windows in rows and balconies that turn round the corner on every other floor
    for (let k = 0; k < 7; k++) { const z = F(k), e = k & 1; ruit(M, zuid, U(82.3), z + (e ? .9 : .5), 1.4, e ? 1.4 : 1.9); ruit(M, zuid, U(85.4), z + (e ? .3 : .9), e ? 2 : 1.4, e ? 2.1 : 1.4); PUI(M, zuid, U(e ? 89.6 : 89.2), z + .05, e ? 3 : 1.6); PUI(M, zuid, U(93.2), z + .05, 1.9); if (e) bak(M, zuid, U(87.4), U(91.8), z, 1.7, ZALM); else bak(M, zuid, U(90.4), U(97), z, 1.9, ZALM); }
  }
  { const a = P(20.9, -49.6), b = P(80.4, -49.6), pl = muur(M, api, a, b, TOP.terug, steen, TOP.zuid - .9); if (!far) for (let i = 0; i < 8; i++) { const u = (i + .5) * 7.44; PUI(M, pl, u, TOP.zuid - .8, 3.6); ruit(M, pl, u + 3.7, TOP.zuid + .1, 1.1, 1.2); slab(M, pl, u - 2.2, u + 2.2, TOP.terug - .75, TOP.terug - .55, .6, ZALM, L.PLAIN, { ends: false }); } }
  vlak(M, [P(20.9, ZV), P(80.4, ZV), P(80.4, -49.6), P(20.9, -49.6)], TOP.zuid - .9, L.PAVER, [176, 172, 164], 2); if (!far) { const e = plane(P(80.4, ZV), P(20.9, ZV)); slab(M, e, 0, e.W, TOP.zuid - .9, TOP.zuid, -.28, STEEN, L.PLAIN, { ends: false, nobot: true, back: 0 }); }
  plat([P(20.9, -49.6), P(80.4, -49.6), P(80.4, -37.4), P(20.9, -37.4)], TOP.terug);
  // ---- east wing: seven floors, six in the northern half
  const oost = plane(P(95, ZV), P(95, 0)), KN = 25.4; // u from the south
  for (const [v0, v1, top, n] of [[ZV, ZV + KN, TOP.oost, 7], [ZV + KN, 0, TOP.oostN, 6]]) { const pl = muur(M, api, P(95, v0), P(95, v1), top, steen); if (!far) { vakken(M, pl, v0 === ZV ? 4.2 : 0, pl.W, 0, n, { bay: 7 }); if (v0 === ZV) for (let k = 0; k < 7; k++) { PUI(M, pl, 1.9, F(k) + .05, 2); if (!(k & 1)) bak(M, pl, 0, 3.6, F(k), 1.9, ZALM, 1); } winkels(M, api, pl, 0, 0, 0, pl.W, 7); } }
  { const pl = muur(M, api, P(95, 0), P(80.4, 0), TOP.oostN, steen); if (!far) for (let k = 0; k < 6; k++) for (const u of k & 1 ? [2.4, 7.4] : [4, 11]) ruit(M, pl, u, F(k) + .8, 1.2, 1.5); muur(M, api, P(80.4, ZV + KN), P(95, ZV + KN), TOP.oost, steen, TOP.oostN - .5); const q = plane(P(95, ZV + KN), P(80.4, ZV + KN)); wall(M, P(95, ZV + KN), P(80.4, ZV + KN), TOP.oostN - .5, TOP.oost, { layer: L.BRICK, col: STEEN }); if (!far) ruit(M, q, 4, F(6) + .7, 1.4, 1.6); }
  plat([P(80.4, ZV), P(95, ZV), P(95, ZV + KN), P(80.4, ZV + KN)], TOP.oost); plat([P(80.4, ZV + KN), P(95, ZV + KN), P(95, 0), P(80.4, 0)], TOP.oostN);
  // ---- west wing along the boulevard
  { const pl = muur(M, api, P(0, 0), P(0, -37.5), TOP.west, toren); if (!far) { vakken(M, pl, 0, pl.W, 0, 6, { bay: 6.25, col: [164, 62, 54], d: 1.5 }); winkels(M, api, pl, 0, 0, 0, pl.W, 6.25); } const n = muur(M, api, P(16.9, 0), P(0, 0), TOP.west, toren); if (!far) for (let k = 0; k < 6; k++) for (const u of k & 1 ? [3.2, 8.6, 13.4] : [4.6, 11.2]) ruit(M, n, u, F(k) + .8, 1.2, 1.5); plat([P(0, -37.5), P(16.9, -37.5), P(16.9, 0), P(0, 0)], TOP.west, { col: [170, 84, 70] }); }
  // ---- tower, twelve floors; balconies round the corners, wider ones on the top floors
  { const a = -58.6, n = -37.5, z = muur(M, api, P(0, a), P(20.9, a), TOP.toren, toren), o = muur(M, api, P(20.9, a), P(20.9, n), TOP.toren, toren), w = muur(M, api, P(0, n), P(0, a), TOP.toren, toren); muur(M, api, P(20.9, n), P(0, n), TOP.toren, toren, TOP.west - .6); plat([P(0, a), P(20.9, a), P(20.9, n), P(0, n)], TOP.toren, { col: [150, 66, 56] });
    if (!far) { for (let k = 0; k < 12; k++) { const h = F(k), e = k & 1, raam = (pl, l) => l.forEach((u, i) => (i + k) % 3 ? ruit(M, pl, u, h + .15, 1.5, 2.2) : ruit(M, pl, u, h + .8, 1, 1.5)); raam(z, [1.7, 4.4, 7.3, 10.3, 13.2, 16, 19.2]); raam(o, k > 5 ? [1.9, 5.4, 8.8, 12, 18.4] : [2, 5.2]); raam(w, [2, 5, 8.4, 11.6, 14.8, 18.8]);
        if (e) bak(M, z, .5, 5.6, h, 1.8, WIJN); else { bak(M, z, -1.8, 4.2, h, 1.8, WIJN); bak(M, w, 17.6, 21.1, h, 1.8, WIJN, 2); } if (k < 8) bak(M, z, e ? 11.9 : 9.1, e ? 20.2 : 17.3, h, 1.8, WIJN); else { bak(M, z, e ? 11.9 : 16.8, 22.7, h, 1.8, WIJN); bak(M, o, 0, e ? 5.4 : 9.8, h, 1.8, WIJN, 1); }
        bak(M, w, e ? 1.2 : 2.8, e ? 6.6 : 8.2, h, 1.7, WIJN); } winkels(M, api, z, 0, 0, 0, z.W, 7); winkels(M, api, w, 0, 0, 0, w.W, 7); } }
  // ---- fronts on the garden: cream boards, galleries along the south and east wing, balconies on the west wing
  const tz = TUIN - .3; { const s = P(80.4, -37.4), e = P(16.9, -37.4), pl = plane(s, e), q0 = pl.W - (POORT[1] - 16.9), q1 = pl.W - (POORT[0] - 16.9); if (far) muur(M, api, s, e, TOP.terug, PLANK, tz); else { wall(M, s, e, 0, 0, { layer: PLANK[0], col: CREME, poly: [[0, tz], [q0, tz], [q0, ZP], [q1, ZP], [q1, tz], [pl.W, tz], [pl.W, TOP.terug], [0, TOP.terug]] }); }
    const p = plane(P(80.4, 0), P(80.4, -37.4)); for (const [v0, v1, top] of [[0, ZV + KN, TOP.oostN], [ZV + KN, -37.4, TOP.oost]]) muur(M, api, P(80.4, v0), P(80.4, v1), top, PLANK, tz); const w = muur(M, api, P(16.9, -37.4), P(16.9, 0), TOP.west, PLANK, tz);
    if (!far) { for (const [pq, n, u0, u1] of [[pl, 7, 1.6, pl.W], [p, 6, 0, p.W - 1.6]]) for (let k = 0; k < n; k++) { const z = F(k); if (k) slab(M, pq, u0, u1, z - .3, z + 1.05, 1.6, [214, 202, 178], L.PLAIN, { ends: false, notop: true, back: 1.45, rug: true }), slab(M, pq, u0, u1, z - .3, z, 1.5, [190, 184, 172], L.PLAIN, { ends: false, nofront: true }); const m = round((u1 - u0) / 7.4); for (let i = 0; i < m; i++) { const u = u0 + (i + .5) * (u1 - u0) / m; if (k || pq === p || u < q0 - 3 || u > q1 + 3) ruit(M, pq, u, z + .05, 4.6, 2.3, [150, 140, 122], L.D4_PUI, [1.3, 1]); } }
      for (let k = 0; k < 6; k++) for (let i = 0; i < 5; i++) { const u = 4 + i * 7.4 + (k & 1 ? -.6 : .6), z = F(k); PUI(M, w, u, z + .05, 3.9); bak(M, w, u - 2.3, u + 2.3, z, .8, GEEL); } } }
  // ---- stepped block: every bay has its own height, every floor lies further back than the one below
  BLOK.forEach(([u0, u1, n, voor], i) => { const top = HOOG(n), m = [L.BRICK, NOORD], stap = (-8.2 - voor) / max(1, n - 1), a = P(u1, 0), b = P(u0, 0), pl = muur(M, api, a, b, top, m), W = u1 - u0;
    for (const [j, u] of [[i - 1, u0], [i + 1, u1]]) { const buur = BLOK[j], z = buur ? HOOG(buur[2]) : TUIN - .3; if (z < top - .1) j < i ? wall(M, P(u, 0), P(u, -8.2), z, top, { layer: m[0], col: m[1] }) : wall(M, P(u, -8.2), P(u, 0), z, top, { layer: m[0], col: m[1] }); }
    platdak(M, api, [P(u0, -8.2), P(u1, -8.2), P(u1, 0), P(u0, 0)], top, { dak: GRIND, rand: .4, col: ORANJE });
    if (!far) for (let k = 0; k < n; k++) { for (const u of k & 1 ? [W * .3, W * .78] : [W * .5]) ruit(M, pl, u, F(k) + .7, 1.35, 1.5, [150, 74, 48]); }
    for (let k = 0; k < n; k++) { const v = voor + k * stap, z0 = k ? F(k) - .3 : TUIN - .4, z1 = k === n - 1 ? top : F(k + 1) - .3, fr = plane(P(u0, v), P(u1, v)); if (far && k % 2) continue; wall(M, P(u0, v), P(u1, v), z0, far ? min(top, z1 + V) : z1, { layer: m[0], col: m[1] }); if (far) continue; PUI(M, fr, W * .5, z0 + .35, W - 2.2, 2.3);
      if (k < n - 1) { slab(M, fr, -.04, W + .04, z1 - .42, z1 + .12, .1, ORANJE, L.PLAIN, { ends: false, nobot: true, back: -.1 }); vlak(M, [P(u0, v), P(u1, v), P(u1, v + stap), P(u0, v + stap)], z1, L.PAVER, [182, 178, 170], 2); const e = (u, d) => fr.P(u, 0, d).slice(0, 2); M.poly([[...e(0, .02), z1 + .1], [...e(W, .02), z1 + .1], [...e(W, .02), z1 + 1.1], [...e(0, .02), z1 + 1.1]], [[0, 0], [round(W), 0], [round(W), 1], [0, 1]], L.D4_SPIJL, ORANJE, {}); }
      // sides of the floor where the neighbour stands further back or is lower
      for (const [j, u] of [[i - 1, u0], [i + 1, u1]]) { const q = BLOK[j], vq = q && k < q[2] ? q[3] + k * ((-8.2 - q[3]) / max(1, q[2] - 1)) : k < n && q && k >= q[2] ? -8.2 : 0; if (vq > v + .05) j < i ? wall(M, P(u, vq), P(u, v), z0, z1, { layer: m[0], col: m[1] }) : wall(M, P(u, v), P(u, vq), z0, z1, { layer: m[0], col: m[1] }); } } });
  // ---- the garden on the car park, and the gate with its staircase
  const gras = [L.GRASS, [96, 116, 62]], zij = (u0, u1) => muur(M, api, P(u1, 0), P(u0, 0), TUIN + .1, [L.CONCRETE, CREME]); zij(76.1, 80.4); zij(16.9, 22.4);
  for (const r of [[NW[0], -37.4, NW[1], -8], [NW[0], -8, 22.4, 0], [76.1, -8, NW[1], 0]]) vlak(M, T.R(...r), TUIN, ...gras, 5); if (far) return;
  const pad = [P(52, -37.4), P(56, -37.4), P(66, -27), P(66, -23), P(63.6, -22)]; vlak(M, [P(47, -37.4), P(55, -37.4), P(66.6, -28), P(68, -20), P(65.6, -20), P(64, -27)], TUIN + .03, L.PAVER, [190, 176, 146], 2); vlak(M, [P(47, -37.4), P(49, -35.6), P(34, -31.4), P(33, -33)], TUIN + .03, L.PAVER, [190, 176, 146], 2); vlak(M, Array.from({ length: 10 }, (_, i) => P(30.6 + 3.2 * Math.cos(i * .6283), -31 + 3.2 * Math.sin(i * .6283))), TUIN + .04, L.PAVER, [196, 184, 156], 2);
  for (const k of [0, 1]) { const w = MOND[k], u = POORT[k], l = [[w, ZV], [w, KNIK], [u, KNIK], [u, -37.4]].map((q) => P(...q)); if (k) l.reverse(); for (let i = 0; i < 3; i++) wall(M, l[i], l[i + 1], B - .6, ZP, { layer: PLANK[0], col: CREME }); // cheeks of the gate: they face each other
    const a = P(u, ZV + 2), b = P(u, KNIK), z = B + (TUIN - B) * (KNIK - ZV - 2) / 12.4; M.poly(k ? [[...a, B - .2], [...b, B - .2], [...b, z]] : [[...b, B - .2], [...a, B - .2], [...b, z]], [[0, 0], [1, 0], [1, .3]], L.PLAIN, [206, 196, 172], { shade: .84 }); } // side of the lowest steps
  plafond(M, T.R(MOND[0], ZV, MOND[1], -37.4), ZP, CREME, L.BOARDS); const [kx, ky] = P(50.6, ZV + .5); M.box(kx, ky, B - .4, .4, .4, ZP - B + .4, L.PLAIN, CREME, { rot: T.rot, top: false });
  // the risers lean back a little: an upright face more than .6 m above the street would stop the player
  const nT = 20, z0 = api.H(...P(50.5, ZV - .5)), tr = (TUIN - z0) / nT, rij = (v) => [P(POORT[0], v), P(POORT[1], v)]; for (let i = 0; i < nT; i++) { const v = ZV + 2 + i * .62, h = z0 + tr * (i + 1), [a, b] = rij(v), [c, d] = rij(v + .12), [e, f] = rij(i === nT - 1 ? -37.4 : v + .62); M.poly([[...a, h - tr], [...b, h - tr], [...d, h], [...c, h]], [[0, 0], [6, 0], [6, .1], [0, .1]], L.PLAIN, [206, 196, 172], { shade: .84 }); M.poly([[...c, h], [...d, h], [...f, h], [...e, h]], [[0, 0], [6, 0], [6, .3], [0, .3]], L.PLAIN, [222, 212, 188], {}); }
  // edges of the garden: hedges round the private gardens of the stepped block (you cannot walk further), railings above the car park in the north
  for (const [u0, v0, u1, v1] of [[22.2, -21.9, 52.1, -21.5], [60, -21.9, 76.3, -21.5], [22.2, -21.5, 22.6, -17], [75.9, -21.5, 76.3, -14.4]]) kist(M, T, u0, v0, u1, v1, TUIN - .1, TUIN + .85, L.GRASS, [74, 94, 50]);
  for (const [u0, u1] of [[16.9, 22.4], [76.1, 80.4]]) hek(M, [P(u0, -.2), P(u1, -.2)], TUIN + .02, 1.1, 'spijl', WIJN);
  // ---- roofs: solar panels, stair houses and ducts
  const sz = (l, z) => { for (const [u0, v0, u1, v1] of l) zon(M, T, u0, v0, u1, v1, z + .3); }, bx = (l, z, c = [70, 72, 74]) => { for (const [u0, v0, u1, v1, h] of l) kist(M, T, u0, v0, u1, v1, z, z + h, L.PLAIN, c); };
  sz([[21.5, -46.4, 32, -44.4], [36, -46.4, 42, -44.4], [43.2, -46.4, 49.5, -44.4], [50.8, -46.4, 64, -44.4], [66, -46.4, 79, -44.4], [21.5, -48.8, 80, -46.8], [36, -41, 52, -39]], TOP.terug - .45);
  sz([[89.4, -49, 92, -34], [85, -43, 88.6, -38]], TOP.oost - .45); bx([[82.6, -33.8, 86.8, -30.4, 1.6]], TOP.oost - .45, [226, 222, 212]); sz([[89.4, -20, 92, -4], [85, -14, 88.4, -9.8]], TOP.oostN - .45);
  sz([[8.8, -8.6, 14.8, -5.2], [8.8, -14.6, 14.8, -11.2], [8.8, -20, 14.8, -16.8], [8.8, -26, 14.8, -22.8], [8.8, -31.4, 14.8, -28.4], [1.6, -9.8, 7, -7.6]], TOP.west - .45); bx([[12, -4, 15.4, -.4, 1.8]], TOP.west - .45, [160, 78, 64]);
  bx([[9.6, -44.5, 13, -40.2, 1.7]], TOP.toren - .45); bx([[60.4, -6.8, 67.4, -1.2, 2.6]], HOOG(7) - .4, NOORD);
}

const R4 = (u0, v0, u1, v1) => omtrek(T, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), h = (z) => +(z - B).toFixed(1);
export const VORM = { '0796100001040779': [{ ring: R4(0, -58.6, 20.9, -37.5), h: h(TOP.toren) }, { ring: R4(0, -37.5, 16.9, 0), h: h(TOP.west) }, { ring: R4(20.9, ZV, 80.4, -49.6), h: h(TOP.zuid) }, { ring: R4(20.9, -49.6, 80.4, -37.4), h: h(TOP.terug) }, { ring: R4(80.4, ZV, 95, -26.8), h: h(TOP.oost) }, { ring: R4(80.4, -26.8, 95, 0), h: h(TOP.oostN) },
  ...BLOK.map(([u0, u1, n, v]) => ({ ring: R4(u0, (v - 8.2) / 2, u1, 0), h: h(HOOG(n)) })), { ring: R4(16.9, -37.4, 80.4, -21.6), h: 3.4 }] };
export default [{ id: 'j1-palazzo', naam: 'Palazzo', soort: 'gebouw', bag: '0796100001040779', open: [[[MOND[0], ZV], [MOND[1], ZV], [MOND[1], KNIK], [POORT[1], KNIK], [POORT[1], -37.4], [POORT[0], -37.4], [POORT[0], KNIK], [MOND[0], KNIK]].map((q) => P(...q))], build: palazzo }];
