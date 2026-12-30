// Stadium De Vliert (1951, rebuilt 1997 and 2003): four stands round an artificial pitch, four office blocks in the corners, four lattice light masts.
// Measured (laser, 3D model, register): place and direction of the pitch, outlines, roof heights, the slope of the old east stand (rows of 1951 on the bank), the parapets that climb to the points of the corner blocks, place and height
// of the masts. From photos (stadium sites, city encyclopedia, aerial photo 2026): red steel panels with black window bands round the points and pairs of narrow windows, the mesh screen above the hall fronts, white roof of the main stand,
// blue and turquoise seats west, blue seats north and south, red and blue seats east, boards along the roofs and the pitch (colours only, no names), grey inner fronts with dark strips.
// Invented: the fronts of the rear building on the forecourt (only seen from above), the number of rows (14 to 16), dug-outs.
import { L, kader, plane, wall, flat, slab, vlak, dekplaat, tribune, vakwerk, mast, ruitjes, strook, rij, kolom, voet, platdak, prism, opbouw } from './d5-kit.mjs';
const { abs, min, max, hypot, round, floor } = Math;
const VX = 1804.3, VY = 1369.1, HOEK = -63.92, T = kader(VX, VY, HOEK); // u along the pitch (goal lines at -52.5 and 52.5), v towards the old east stand (side lines at -34 and 34)
const ROOD = [190, 62, 50], ZWART = [46, 48, 52], GRIJS = [186, 190, 190], DONKER = [92, 96, 100], STAAL = [168, 172, 174], BLAUW = [36, 60, 150], WIT = [236, 238, 238], ROODST = [176, 48, 44], LICHTBLAUW = [96, 168, 206];
const BORD = [[240, 240, 238], [36, 70, 160], [244, 214, 60], [30, 34, 46], [240, 240, 238], [200, 48, 44], [70, 150, 80], [92, 158, 214], [240, 240, 238], [238, 130, 40]];
const W = (M, u0, v0, u1, v1) => plane(T(u0, v0), T(u1, v1));
/** Boards of changing width along a front. */
function borden(M, pl, z, h, d, zaad, stap = 7) { let u = 0, k = zaad; while (u < pl.W - .5) { const w = min(pl.W - u, stap * (.55 + ((k * 37) % 10) / 9)); vlak(M, [pl.P(u, z, d), pl.P(u + w - .06, z, d), pl.P(u + w - .06, z + h, d), pl.P(u, z + h, d)], L.PLAIN, BORD[(k * 7 + 3) % BORD.length]); u += w; k++; } }

// ---- main stand (west)
function west(M, api) {
  const far = api.far, r = (u, v, z) => [...T(u, v), z], za = 15.9, zb = 15.05, dak = [r(-54.2, -55.7, zb), r(54.3, -55.8, zb), r(54.3, -43.6, za), r(-54.2, -43.6, za)];
  if (far) { vlak(M, dak, L.PLAIN, WIT); prism(M, T.pts([[-54, -55.7], [54, -55.7], [54, -50], [-54, -50]]), 2, 15, L.PLAIN, [120, 124, 130]); prism(M, T.pts([[-43.3, -61], [-21.8, -61], [-21.8, -72], [-15, -79], [-6.5, -75], [0, -66.6], [43.5, -67.4], [43.5, -55.7], [-43.3, -55.7]]), 2, 15, L.D4_BAND, [150, 90, 84], { cap: 1, cc: [112, 112, 110] }); return; }
  dekplaat(M, dak, .32, [L.GOLFDAK, WIT], [L.DAMWAND, [150, 154, 160]], WIT);
  // seats in seven blocks with stairs between them
  const vak = [], gang = []; for (let i = 0; i < 7; i++) { const u0 = 6.6 + i * 14.6; vak.push([u0 + .7, u0 + 13.9, L.D5_STOELMIX, [255, 255, 255]]); gang.push([u0 - .6, u0 + .6, [176, 176, 170]]); }
  const f = W(M, 54.3, -43.55, -54.2, -43.55); tribune(M, T(54, -43.7), T(-54, -43.7), 3.85, 14, .8, .43, { z: 2, vak, gang });
  vlak(M, [f.P(0, 3.9, .02), f.P(f.W, 3.9, .02), f.P(f.W, 4.75, .02), f.P(0, 4.75, .02)], L.D4_SPIJL, [160, 164, 166], { uv: [[0, 0], [108, 0], [108, 1], [0, 1]], two: true });
  // back wall with the glass front of the lounges
  const ach = W(M, 54, -54.9, -54, -54.9); vlak(M, [ach.P(0, 9.4), ach.P(108, 9.4), ach.P(108, 14.8), ach.P(0, 14.8)], L.PLAIN, [66, 76, 104]); strook(M, ach, 14, 96, 10.4, 2.6, [70, 74, 80], { p: 1.7, d: .04 });
  // side walls: closed low part along the rows, grey block at the south end, open below the roof
  for (const [u, s] of [[54, 1], [-54, -1]]) { const w = s > 0 ? W(M, u, -55.7, u, -43.7) : W(M, u, -43.7, u, -55.7), q = (x) => s > 0 ? x : 12 - x; const pts = [[0, 2], [12, 2], [12, 5], [1.2, 10.8], [1.2, 14.9], [0, 14.9]].map(([x, z]) => [q(x), z]); if (s < 0) pts.reverse(); wall(M, w.a, w.b, 0, 0, { poly: pts, layer: L.SANDWICH, col: s > 0 ? GRIJS : [226, 214, 170] }); const bk = [...pts].reverse().map(([x, z]) => w.P(x, z, -.05)); vlak(M, bk, L.PLAIN, [200, 196, 176]); }
  // roof edge with boards, lattice beam, columns, cross beams
  vlak(M, [f.P(0, 14.95, .04), f.P(f.W, 14.95, .04), f.P(f.W, 15.95, .04), f.P(0, 15.95, .04)], L.PLAIN, [214, 216, 216]); borden(M, f, 15.05, .8, .07, 3); vakwerk(M, r(54, -44.1, 15.2), r(-54, -44.1, 15.2), 1.3, 36, [84, 88, 92], .06);
  for (let i = 0; i <= 12; i++) { const u = -54 + i * 9; kolom(M, ...T(u, -49.4), 6.2, 15.1, .16, STAAL, { n: 6 }); if (i % 2) continue; vakwerk(M, r(u, -44.2, 15.25), r(u, -54.8, 14.7), .9, 4, [110, 114, 118], .05); }
  // building behind the stand
  const blk = (q, z0, z1, laag, col) => { const R = T.pts(q); for (let i = 0; i < R.length; i++) { const A = R[i], B = R[(i + 1) % R.length]; const e = [q[i], q[(i + 1) % q.length]]; if (e[0][1] > -55.9 && e[1][1] > -55.9) continue; laag(wall(M, A, B, z0, z1, { layer: L.SANDWICH, col, g: 2.1 }), hypot(B[0] - A[0], B[1] - A[1])); } platdak(M, api, R, z1, { dak: [L.FLATROOF, [92, 92, 92]], rand: .2, col: [150, 152, 152] }); };
  const achter = (pl2, w) => { if (w < 6) return; strook(M, pl2, 1.5, w - 1.5, 6.6, 1.3, ZWART, { p: 1.3 }); strook(M, pl2, 1.5, w - 1.5, 10.2, 1.3, ZWART, { p: 1.3 }); for (const u of rij(2, w - 2, max(1, round(w / 7)))) flat(M, pl2, [[u - 1, 2.2], [u + 1, 2.2], [u + 1, 4.6], [u - 1, 4.6]], .03, L.D_BERGING, BLAUW, { uv: [2, 1] }); };
  blk([[-43.3, -59.3], [-21.8, -61.3], [-21.8, -55.8], [-43.3, -55.8]], 2, 15.3, achter, DONKER); blk([[1.8, -64], [43.6, -67.5], [43.5, -55.8], [1.8, -55.8]], 2, 15.6, achter, DONKER);
  // round entrance building: red panels with black window bands, glass ground floor
  const rond = voet(api.b).map((p) => T.inv(p)).filter(([u, v]) => u > -22.2 && u < 2 && v < -60.5).sort(() => 0), q = [[-21.8, -56], ...rond.filter(([, v]) => v < -61.4), [1.8, -56]], R = T.pts(q);
  for (let i = 0; i + 1 < R.length; i++) { const w = hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); if (w < .05) continue; const p2 = wall(M, R[i], R[i + 1], 2, 14.95, { layer: L.SANDWICH, col: ROOD, g: 2.1 }), e = w > 5 ? .5 : 0; strook(M, p2, e, w - e, 2.5, 3.1, ZWART, { p: 1.4 }); for (const z of [7.1, 10.1, 13]) strook(M, p2, e, w - e, z - (z > 12 ? .4 : 0), 1.35, ZWART, { p: 1.4 }); }
  platdak(M, api, R, 14.95, { dak: [L.GRIND, [158, 152, 142]], rand: .25, col: [150, 146, 138] }); opbouw(M, T.pts([[-3.6, -66.4], [1.7, -66.4], [1.7, -62], [-3.6, -62]]), 14.9, 17.6, L.SANDWICH, [196, 198, 198]); opbouw(M, T.pts([[-10.9, -64.2], [-6, -64.2], [-6, -59], [-10.9, -59]]), 14.9, 16.2, L.SHUTTER, [176, 178, 178]);
  { const [x, y] = T(-13.6, -79.7); M.box(x, y, 5.6, 3.2, 1.2, .22, L.PLAIN, [60, 62, 66], { rot: T.rot }); } // canopy of the entrance
  // dug-outs and boards at the side line
  const lijn = W(M, 56, -39.4, -56, -39.4); borden(M, lijn, 3.1, .85, 0, 11, 6); vlak(M, [lijn.P(lijn.W, 3.1, -.05), lijn.P(0, 3.1, -.05), lijn.P(0, 3.95, -.05), lijn.P(lijn.W, 3.95, -.05)], L.PLAIN, [150, 152, 152]); vlak(M, [lijn.P(lijn.W, 2, -.3), lijn.P(0, 2, -.3), lijn.P(0, 3.3, -.3), lijn.P(lijn.W, 3.3, -.3)], L.CONCRETE, [150, 148, 140], { s: 3.6 });
  for (const u of [-31, -17, 13, 27]) { const p0 = W(M, u - 4, -36.4, u + 4, -36.4), boog = [[1.1, 0], [1, .9], [.55, 1.6], [-.15, 1.95]]; for (let i = 0; i < 3; i++) { const [d0, h0] = boog[i], [d1, h1] = boog[i + 1]; vlak(M, [p0.P(0, 3.3 + h0, d0), p0.P(8, 3.3 + h0, d0), p0.P(8, 3.3 + h1, d1), p0.P(0, 3.3 + h1, d1)], i === 1 ? L.PLAIN : L.D4_HEKGLAS, i === 1 ? LICHTBLAUW : [196, 204, 206], { two: true, uv: [[0, 0], [5, 0], [5, 1], [0, 1]] }); } slab(M, p0, .2, 7.8, 3.7, 3.8, .6, BLAUW, L.PLAIN, { back: .1 }); }
}

// ---- stands behind the goals: s = -1 north (Stadionlaan), 1 south (Victorialaan)
const eind = (s) => (M, api) => {
  const far = api.far, r = (u, v, z) => [...T(s * u, s * v), z], zi = 15.9, zo = 13.4, v0 = -32, v1 = 32.9, dak = [r(63.5, v0, zi), r(83.7, v0, zo), r(83.7, v1, zo), r(63.5, v1, zi)], P = (u0, v0_, u1, v1_) => plane(T(s * u0, s * v0_), T(s * u1, s * v1_));
  const buiten = P(83.75, v0, 83.75, v1), BW = buiten.W;
  if (far) { vlak(M, dak, L.PLAIN, [74, 82, 96]); prism(M, [T(s * 76, s * v0), T(s * 83.7, s * v0), T(s * 83.7, s * v1), T(s * 76, s * v1)], 3, 13.3, L.PLAIN, ROOD); return; }
  dekplaat(M, dak, .32, [L.GOLFDAK, [196, 200, 202]], [L.DAMWAND, [150, 154, 160]], WIT);
  const zon = (u) => zi - (u - 63.5) * (zi - zo) / 20.2 + .14; for (const [a, b] of s < 0 ? [[-30.5, 31.5]] : [[-30, 9]]) vlak(M, [r(67, a, zon(67)), r(81.5, a, zon(81.5)), r(81.5, b, zon(81.5)), r(67, b, zon(67))], L.ZONPANEEL, [255, 255, 255], { s: 4 }); // solar panels, see the aerial photo
  const vak = [], gang = []; for (let i = 0; i < 5; i++) { const u0 = .4 + i * 12.9; vak.push([u0 + (i ? .7 : 0), min(64.6, u0 + 12.2), L.D5_STOEL, i === 2 && s < 0 ? [64, 92, 190] : BLAUW]); if (i) gang.push([u0 - .6, u0 + .6, [186, 184, 174]]); }
  const vr = P(63.6, v1, 63.6, v0); tribune(M, vr.a, vr.b, 3.8, 15, .82, .45, { z: 2, vak, gang }); vlak(M, [vr.P(0, 3.85, .02), vr.P(vr.W, 3.85, .02), vr.P(vr.W, 4.7, .02), vr.P(0, 4.7, .02)], L.D4_SPIJL, [160, 164, 166], { uv: [[0, 0], [64, 0], [64, 1], [0, 1]], two: true });
  const ach = P(75.9, v1, 75.9, v0); vlak(M, [ach.P(0, 9.9), ach.P(ach.W, 9.9), ach.P(ach.W, 14.1), ach.P(0, 14.1)], L.PLAIN, [34, 44, 92]);
  // sides: grey steel along the rows
  for (const [v, k] of [[v1, 1], [v0, -1]]) { const w = k > 0 ? P(83.7, v, 63.6, v) : P(63.6, v, 83.7, v), pts = [[0, 2], [20.1, 2], [20.1, 5], [7.4, 11.4], [7.4, 14.1], [0, 13.2]].map(([x, z]) => [k > 0 ? x : 20.1 - x, z]); if (k < 0) pts.reverse(); wall(M, w.a, w.b, 0, 0, { poly: pts, layer: L.SANDWICH, col: GRIJS }); vlak(M, [...pts].reverse().map(([x, z]) => w.P(x, z, -.05)), L.PLAIN, [196, 198, 196]); vakwerk(M, r(63.8, v, 15.5), r(76, v, 14.05), 1.4, 6, [196, 200, 202], .06); }
  vlak(M, [vr.P(0, 15.0, .04), vr.P(vr.W, 15.0, .04), vr.P(vr.W, 15.95, .04), vr.P(0, 15.95, .04)], L.PLAIN, [214, 216, 216]); borden(M, vr, 15.08, .8, .07, s > 0 ? 5 : 9); vakwerk(M, r(64, v1, 15.3), r(64, v0, 15.3), 1.3, 22, [196, 200, 202], .06);
  for (let i = 1; i < 7; i++) { const v = v0 + (v1 - v0) * i / 7; vakwerk(M, r(64, v, 15.4), r(76, v, 13.95), .9, 4, [120, 124, 128], .05); kolom(M, ...T(s * 70, s * v), 7, 14.7, .15, STAAL, { n: 6 }); }
  // street front: red panels, black ground floor frames, pairs of narrow windows, mesh screen on slanting posts; the red climbs to the corner blocks at both ends
  const g = 3.1, hoog = 10.7, eq = 7.2; wall(M, buiten.a, buiten.b, 0, 0, { poly: [[0, g - .6], [BW, g - .6], [BW, 15.6], [BW - eq, hoog], [eq, hoog], [0, 15.6]], layer: L.PANEEL, col: ROOD, g }); flat(M, buiten, [[0, g - .2], [BW, g - .2], [BW, g + .35], [0, g + .35]], .02, L.PLAIN, [66, 66, 68]);
  for (const u of rij(4, BW - 4, 6)) { flat(M, buiten, [[u - 2.5, g], [u + 2.5, g], [u + 2.5, g + 4.1], [u - 2.5, g + 4.1]], .03, L.PLAIN, [38, 40, 44]); flat(M, buiten, [[u - 2.1, g + .1], [u + 2.1, g + .1], [u + 2.1, g + 3.7], [u - 2.1, g + 3.7]], .05, L.D4_GLAS, [70, 74, 78], { uv: [1, 1] }); }
  for (const u of rij(2, BW - 2, 12)) ruitjes(M, buiten, [u - .62, u + .62], g + 5.1, .62, 1.75, [40, 42, 46]);
  vlak(M, [buiten.P(eq, hoog, .02), buiten.P(BW - eq, hoog, .02), buiten.P(BW - .3, 15.4, -.9), buiten.P(.3, 15.4, -.9)], L.GOLF, [128, 134, 136], { s: 1.2, two: true }); for (let i = 0; i <= 9; i++) { const u = eq + (BW - 2 * eq) * i / 9, x = (u - BW / 2) * .13, p = buiten.P(u, hoog, .08), q = buiten.P(u + x, 15.5, -.84); vlak(M, [p, buiten.P(u + .16, hoog, .08), buiten.P(u + x + .16, 15.5, -.84), q], L.PLAIN, [44, 46, 50], { two: true }); }
  slab(M, buiten, .3, BW - .3, 15.35, 15.5, -.8, [44, 46, 50], L.PLAIN, { back: -1 });
  borden(M, plane(T(s * 57.4, s * 37), T(s * 57.4, s * -37)), 3.3, .85, 0, s > 0 ? 17 : 23, 6); const bl = plane(T(s * 57.45, s * -37), T(s * 57.45, s * 37)); vlak(M, [bl.P(0, 2), bl.P(74, 2), bl.P(74, 4.15), bl.P(0, 4.15)], L.CONCRETE, [150, 148, 140], { s: 3.6 });
};

// ---- old east stand on its bank of 1951
function oost(M, api) {
  const far = api.far, r = (u, v, z) => [...T(u, v), z], za = 13.75, zb = 12.35, top = [r(-37.5, 43.7, za), r(41.5, 43.7, za), r(41.5, 59.4, zb), r(-41, 59.4, zb)];
  if (far) { vlak(M, top, L.PLAIN, [160, 178, 188]); const w = W(M, 41, 59, -41, 59); vlak(M, [w.P(0, 8), w.P(82, 8), w.P(82, 12.3), w.P(0, 12.3)], L.PLAIN, [60, 78, 130], { two: true }); return; }
  dekplaat(M, top, .3, [L.GOLFDAK, [158, 176, 186]], [L.DAMWAND, [140, 148, 158]], WIT);
  const a = T(-51, 45.4), b = T(51, 45.4), pl = plane(a, b), vak = [[.6, 12, L.D5_STOEL, [58, 66, 74]], [13.4, 25, L.D5_STOEL, ROODST], [26.4, 38, L.D5_STOEL, ROODST], [39.4, 50, L.D5_STOEL, ROODST], [52.4, 63, L.D5_STOEL, ROODST], [64.4, 76, L.D5_STOEL, ROODST], [77.4, 88, L.D5_STOEL, LICHTBLAUW], [89.4, 101.4, L.D5_STOEL, [52, 92, 176]]];
  // the rows stay above the bank in the ground model
  let stijg = .45; for (let k = 2; k < 13; k++) for (let u = -46; u <= 46; u += 4) for (const e of [.1, .8]) stijg = max(stijg, (api.H(...T(u, 45.4 + (k + e) * .84)) + .1 - 4.3) / k); stijg = min(stijg, .56);
  tribune(M, a, b, 4.3, 13, .84, stijg, { z: 3, vak, gang: vak.slice(1).map(([u]) => [u - 1.3, u - .1, [170, 168, 160]]) }); vlak(M, [pl.P(0, 4.35, .02), pl.P(102, 4.35, .02), pl.P(102, 5.25, .02), pl.P(0, 5.25, .02)], L.D4_SPIJL, [160, 164, 166], { uv: [[0, 0], [102, 0], [102, 1], [0, 1]], two: true });
  const ach = plane(T(-41, 58.4), T(41.5, 58.4)); vlak(M, [ach.P(0, 9.2), ach.P(82.5, 9.2), ach.P(82.5, 12.3), ach.P(0, 12.3)], L.DAMWAND, [44, 72, 150], { s: 2 }); const buit = plane(T(41.5, 58.6), T(-41, 58.6)); vlak(M, [buit.P(0, 8), buit.P(82.5, 8), buit.P(82.5, 12.3), buit.P(0, 12.3)], L.DAMWAND, [120, 128, 136], { s: 2 });
  for (const [u, k] of [[-51, 1], [51, -1]]) { const w = k > 0 ? plane(T(u, 57.4), T(u, 45.4)) : plane(T(u, 45.4), T(u, 57.4)), q = (x) => k > 0 ? 12 - x : x, pts = [[0, 2.8], [12, 2.8], [12, 10.9], [0, 5.2]].map(([x, z]) => [q(x), z]); if (k > 0) pts.reverse(); wall(M, w.a, w.b, 0, 0, { poly: pts, layer: L.CONCRETE, col: [156, 154, 146] }); }
  const f = plane(T(-37.5, 43.65), T(41.5, 43.65)); vlak(M, [f.P(0, 12.95, .04), f.P(79, 12.95, .04), f.P(79, 13.8, .04), f.P(0, 13.8, .04)], L.PLAIN, [214, 216, 216]); borden(M, f, 13.02, .7, .07, 29); for (let i = 0; i <= 10; i++) { const u = -37 + i * 7.8; kolom(M, ...T(u, 50.4), 6, 13.1, .13, STAAL, { n: 6 }); vakwerk(M, r(u, 44, 13.35), r(u, 58.4, 12.1), .7, 4, [120, 128, 136], .05); }
  const bd = plane(T(-55, 39.6), T(55, 39.6)); borden(M, bd, 3.2, .85, 0, 31, 6); vlak(M, [bd.P(110, 3, -.05), bd.P(0, 3, -.05), bd.P(0, 4.05, -.05), bd.P(110, 4.05, -.05)], L.PLAIN, [150, 152, 152]);
}

// ---- corner blocks: su, sv = side of the pitch
function kantoor(M, api) {
  const R = voet(api.b), loc = R.map((p) => T.inv(p)), g = 3.05, far = api.far, dak = 17.3, sv = Math.sign(loc.reduce((q, p) => q + p[1], 0)), su = Math.sign(loc.reduce((q, p) => q + p[0], 0));
  const top = (u, v, schuin) => { const a = abs(v); return schuin ? 17.8 + 2.05 * max(0, min(1, (a - 57.8) / 25.6)) : 17.7 + 2.1 * max(0, min(1, (a - 36.4) / 45)); };
  R.forEach((a, i) => { const b = R[(i + 1) % R.length], p = loc[i], q = loc[(i + 1) % R.length], w = hypot(b[0] - a[0], b[1] - a[1]); if (w < .3) return; const mu = abs(p[0] + q[0]) / 2, mv = abs(p[1] + q[1]) / 2, lang = mu > 83 && w > 20, schuin = !lang && w > 25, punt = !lang && !schuin && mv > 80, binnen = !lang && !schuin && !punt;
    if (binnen) { const z = 17.75, pl = wall(M, a, b, g - .6, z, { layer: L.PANEEL, col: GRIJS, g }); if (!far && w > 15) for (const [k, h] of [[0, 5.2], [1, 8.6], [2, 12], [3, 15]]) flat(M, pl, [[w * .06, h], [w * (k === 1 ? .94 : .72), h], [w * (k === 1 ? .94 : .72), h + .55], [w * .06, h + .55]], .02, L.PLAIN, [60, 64, 68]); return; }
    const z0 = top(...p, schuin), z1 = top(...q, schuin), pl = wall(M, a, b, g - .6, [[0, z0], [w, z1]], { layer: L.PANEEL, col: ROOD, g }); vlak(M, [pl.P(w, dak, -.3), pl.P(0, dak, -.3), pl.P(0, z0, -.3), pl.P(w, z1, -.3)], L.PLAIN, [120, 60, 54]); vlak(M, [pl.P(0, z0), pl.P(w, z1), pl.P(w, z1, -.3), pl.P(0, z0, -.3)], L.PLAIN, [150, 58, 48]);
    if (far) { for (const k of [0, 1, 2, 3]) strook(M, pl, 1, w - 1, g + .9 + 3.5 * k, 1.5, [70, 60, 60], { d: .14 }); return; }
    flat(M, pl, [[0, g - .3], [w, g - .3], [w, g + .3], [0, g + .3]], .015, L.PLAIN, [70, 68, 68]);
    const tip0 = abs(p[1]) > abs(q[1]), bl = punt ? w : lang ? 15 : 11; // the bands run round the point, small windows further on
    for (let k = 0; k < 4; k++) { const z = g + .75 + 3.5 * k; strook(M, pl, tip0 ? .15 : w - bl, tip0 ? bl : w - .15, z, k ? 1.75 : 2.3, [40, 42, 46], { p: 1.25 }); if (punt) continue; const [u0, u1] = tip0 ? [bl + 1, w - 1.2] : [1.2, w - bl - 1]; for (const u of rij(u0, u1, max(1, floor((u1 - u0) / 2.9)))) ruitjes(M, pl, [u - .6, u + .6], z + .1, .66, 1.5, [40, 42, 46]); }
    if (lang) { const u = tip0 ? 22 : w - 22; flat(M, pl, [[u - 1.8, g], [u + 1.8, g], [u + 1.8, g + 3], [u - 1.8, g + 3]], .035, L.D4_PUI, [52, 54, 58], { uv: [1, 1] }); const [x, y] = pl.P(u, 0, .8); M.box(x, y, g + 3.05, 2.2, .8, .18, L.PLAIN, [44, 46, 50], { rot: pl.rot }); }
  });
  M.poly(R.map((p) => [...p, dak]), R.map((p) => [(p[0] - R[0][0]) / 4, (p[1] - R[0][1]) / 4]), L.FLATROOF, [96, 96, 98], {}); if (far) return;
  const Q = (u0, v0, u1, v1) => { const r = [[su * u0, sv * v0], [su * u1, sv * v0], [su * u1, sv * v1], [su * u0, sv * v1]], A = r.reduce((s, p, i) => { const q = r[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); return T.pts(A < 0 ? r.reverse() : r); };
  opbouw(M, Q(74.4, 50, 78.3, 59.6), dak, 19.7, L.SANDWICH, [226, 228, 226]); opbouw(M, Q(69, 54.6, 71.6, 58.2), dak, 18.4, L.SHUTTER, [150, 152, 152]); for (const [a, b, c, d] of [[79.2, 42, 82.4, 70], [73.5, 62, 78.5, 76]]) { const q = Q(a, b, c, d); vlak(M, q.map((p) => [...p, dak + .22]), L.ZONPANEEL, [255, 255, 255], { s: 4 }); }
}

// ---- light masts: lattice, 33 m, heads turned to the pitch (measured place and height)
const MAST = [[1791.6, 1289.7, 35.1], [1874.3, 1330.2, 34.6], [1734.4, 1407.2, 35.8], [1817, 1447.4, 34.8]];
function licht([x, y, zt]) { return (M, api) => {
  const g = api.H(x, y), rot = Math.atan2(VY - y, VX - x), far = api.far, col = [158, 164, 168]; mast(M, x, y, g, zt - 4.4, 1.55, .62, 11, T.rot, col, { far });
  M.box(x, y, zt - 4.5, 1.9, 1.7, .14, L.PLAIN, [120, 126, 130], { rot }); const c = Math.cos(rot), s = Math.sin(rot), P = (f, w, z) => [x + c * f - s * w, y + s * f + c * w, z];
  for (const [i, z] of [zt - 3.4, zt - 2.2, zt - 1].entries()) { vlak(M, [P(1.1, 2, z - .06), P(1.1, -2, z - .06), P(1.1, -2, z + .06), P(1.1, 2, z + .06)], L.PLAIN, col, { two: true }); if (far && i) continue; for (let k = 0; k < (far ? 1 : 6); k++) { const w = far ? 0 : -1.75 + k * .7, h = far ? 1.9 : .3, q = P(1.25, w, z); vlak(M, [P(1.5, w - h, z - .42), P(1.5, w + h, z - .42), P(1.32, w + h, z + .3), P(1.32, w - h, z + .3)], L.PLAIN, [246, 246, 236], { two: true }); if (!far) M.box(q[0], q[1], z - .36, .16, .3, .66, L.PLAIN, [92, 96, 100], { rot }); } }
  if (!far) for (const w of [-1.9, 0, 1.9]) vlak(M, [P(1, w - .05, zt - 4.4), P(1, w + .05, zt - 4.4), P(1, w + .05, zt - .4), P(1, w - .05, zt - .4)], L.PLAIN, col, { two: true });
}; }
export default [
  { id: 'd5-vliert-west', naam: 'Stadion De Vliert', soort: 'gebouw', bag: '0796100000229343', build: west },
  { id: 'd5-vliert-noord', bag: '0796100000220165', build: eind(-1) }, { id: 'd5-vliert-zuid', bag: '0796100000220904', build: eind(1) }, { id: 'd5-vliert-oost', at: T(0, 50), build: oost },
  ...['207221', '280374', '267966', '267988'].map((n, i) => ({ id: `d5-vliert-hoek${i + 1}`, bag: `0796100000${n}`, build: kantoor })),
  ...MAST.map((m, i) => ({ id: `d5-vliert-mast${i + 1}`, at: [m[0], m[1]], build: licht(m) })),
];
