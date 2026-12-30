// Hotel The Den with the dark tower beside the Paleisbrug, Magistratenlaan 54-60 (2022). Measured: outline (BAG) and roof heights (3DBAG, LoD 2.2).
// From two photos (archello.com, seen from the south-east; Wikimedia Commons, "Kinepolis Den Bosch", seen from the train) and the aerial photo of 2026:
// grey-brown brick with three dark courses per storey, French windows in white frames, stone ground floor with deep bays, an open corner behind a fence, the
// black entrance panel, green barrel roof with a glass fan, awnings, dark stepped tower with its tall windows, and the two line figures that sit on its roof
// (art, traced from the photo). Assumed: the north and west sides (same rhythm).
import { L, plane, vlak, doos, gevel, glas, balk, buis, plaat, rand, trek, trap, dak, boog, dist, max, min, round, PI, sin, cos, hypot } from './d2-kit.mjs';
import { blob, letters, naam } from './d1-kit.mjs';

// own axes: u = east of the long east front, v = north from the sharp south corner
const O = [-960.03, -550.77], T = [.25202, .96772], N = [T[1], -T[0]], F = (u, v) => [O[0] + N[0] * u + T[0] * v, O[1] + N[1] * u + T[1] * v], wand = (a, b) => plane(F(...a), F(...b));
const licht = [140, 121, 115], streep = [100, 68, 62], donker = [104, 88, 85], steen = [136, 141, 146], wit = [228, 224, 214], zwart = [34, 36, 38], kozijn = [54, 56, 58], koper = [122, 190, 168], glasK = [96, 108, 110];
const VL = 3.1, BAND = 13.76, KROON = 37.35, DEK = 37.2, STEENTOP = 17.95; // storey height, white band above the ground floor, top of the brick, roof terrace, stone of the tower (NAP)
const U4 = [[0, 0], [1, 0], [1, 1], [0, 1]];

function den(M, api) {
  const far = api.far, G = min(api.H(...F(1, 4)), api.H(...F(1, 30)), api.H(...F(2.4, 55)));
  const staaf = (pl, u0, z0, u1, z1, b, d) => { const l = hypot(u1 - u0, z1 - z0), x = -(z1 - z0) / l * b / 2, y = (u1 - u0) / l * b / 2; M.poly([pl.P(u0 - x, z0 - y, d), pl.P(u1 - x, z1 - y, d), pl.P(u1 + x, z1 + y, d), pl.P(u0 + x, z0 + y, d)], U4, L.PLAIN, zwart, {}); };
  /** French balcony: two rails and a row of crosses. */
  const hekje = (pl, u0, u1, z, h = .95) => { const n = max(1, round((u1 - u0) / .85)), w = (u1 - u0) / n; staaf(pl, u0, z + h, u1, z + h, .06, .05); staaf(pl, u0, z + .1, u1, z + .1, .04, .05); for (let i = 0; i < n; i++) { const a = u0 + i * w, b = a + w; staaf(pl, a + .04, z + .12, b - .04, z + h - .02, .035, .05); staaf(pl, a + .04, z + h - .02, b - .04, z + .12, .035, .05); if (i) staaf(pl, a, z + .1, a, z + h, .035, .052); } };
  /** Light frame around a window; l, r = false leaves out a side (corner windows). */
  const lijst = (pl, u0, u1, z0, z1, b, l = true, r = true, d = .05) => { const a = u0 - (l ? b : 0), c = u1 + (r ? b : 0); vlak(M, pl, a, c, z0 - b, z0, d, L.PLAIN, wit); vlak(M, pl, a, c, z1, z1 + b, d, L.PLAIN, wit); if (l) vlak(M, pl, a, u0, z0, z1, d, L.PLAIN, wit); if (r) vlak(M, pl, u1, c, z0, z1, d, L.PLAIN, wit); };
  /** Front in zones from z0 up: [[top of the zone, [{ u, w, lo, hi, p, uv, hek: [heights], b (width of the frame), l, r }, ...]], ...]. */
  const front = (a, b, z0, muur, zones, vak = 4) => {
    const A = F(...a), B = F(...b), W = dist(A, B), top = zones.at(-1)[0]; if (far) return gevel(M, A, B, z0, top, { muur, far: 'plat', vak, h: VL, raam: { w: 1.7, h: 2.2, z: .7 } }); const vloer = [z0, ...zones.map((q) => q[0])];
    const pl = gevel(M, A, B, z0, top, { muur, n: 1, lagen: zones.map((q, j) => q[0] - vloer[j]), raam: (i, j) => zones[j][1].map((r) => ({ du: r.u - W / 2, w: r.w, z: r.lo - vloer[j], h: r.hi - r.lo, p: r.p ?? L.R_FRANS2, pc: r.pc ?? kozijn, uv: r.uv ?? 'one', d: r.d ?? .16, rc: r.rc ?? wit })) });
    for (const [, l] of zones) for (const r of l) { const u0 = r.u - r.w / 2, u1 = r.u + r.w / 2; if (r.b !== 0) lijst(pl, u0, u1, r.lo, r.hi, r.b ?? .1, r.l, r.r); for (const z of r.hek ?? []) hekje(pl, u0, u1, z); } return pl;
  };
  const kroon = (pl, z, { b = -.35, d = .1, h = .17, a = 0, e = pl.W } = {}) => doos(M, pl, a - (a ? 0 : .08), e + (e === pl.W ? .08 : 0), z - .04, z - .04 + h, d, L.PLAIN, wit, { b });

  // ---- hotel: seven storeys of light brick with dark courses
  const kamers = (a, b, top, ramen) => {
    const zones = Array.from({ length: 7 }, (_, j) => { const f = BAND + j * VL; return [f + VL, ramen.map((r) => ({ ...r, lo: f + .95, hi: f + 3.25 - .05, hek: r.uv ? [] : [f + .97] }))]; }); zones.push([top, []]);
    const pl = front(a, b, BAND, [L.BRICK, licht], zones, 4.06); if (far) return pl;
    for (let j = 0; j < 8; j++) for (const [y0, y1] of [[.08, .25], [.36, .53], [.64, .81]]) vlak(M, pl, 0, pl.W, BAND + j * VL + y0, BAND + j * VL + y1, .035, L.BRICK, streep);
    doos(M, pl, 0, pl.W, BAND - .26, BAND + .02, .12, L.PLAIN, wit, { ends: false }); kroon(pl, top); return pl;
  };
  const S = [0, 0], P11 = [-9.94, 6.74], hoekraam = { w: 4.05, uv: [2, 1] }, Wz = hypot(...P11), oost = Array.from({ length: 10 }, (_, k) => ({ u: 28.15 + 4.06 * (k - 4.5), w: 1.75 })), post = (pl, u0, u1) => { for (let j = 0; j < 7; j++) vlak(M, pl, u0, u1, BAND + j * VL + .95, BAND + j * VL + 3.2, .03, L.PLAIN, kozijn); };
  const e = kamers(S, [0, 48.2], KROON, [{ ...hoekraam, u: .3 + 2.02, l: false }, ...oost]), zw = kamers(P11, S, KROON, [{ u: Wz - 8.1, w: 1.75 }, { ...hoekraam, u: Wz - 2.32, r: false }]);
  if (!far) { post(e, 0, .3); post(zw, Wz - .3, Wz); const zilver = [208, 210, 214], rek = (u, z, k) => (a, b) => e.P(u + a * k, z + b, .16); letters(M, rek(4.75, 35.55, 1.42), 'DEN', 1.2, zilver); letters(M, rek(4.75, 36.92, 1.2), 'THE', .32, zilver);
    for (let j = 0; j < 7; j++) { const z = BAND + j * VL + .97; hekje(e, 2.45, 4.35, z); hekje(zw, Wz - 4.35, Wz - 2.45, z); for (const y of [.1, .38, .66, .95]) { staaf(e, 0, z + y, 2.45, z + y, .045, .05); staaf(zw, Wz - 2.45, z + y, Wz, z + y, .045, .05); } } }
  kamers([-11.9, 11.4], [-11.9, 7.79], 38.45, []); kamers([-16.95, 11.4], [-11.9, 11.4], 38.45, [{ u: 2.75, w: 1.75 }]);
  kamers([-16.95, 49.2], [-16.95, 11.4], 38.45, Array.from({ length: 9 }, (_, k) => ({ u: 2.6 + 4.06 * k, w: 1.75 })));

  // ---- ground floor: stone with deep bays
  const nis = (pl, [u0, u1, z0, z1, D], c = [108, 113, 119]) => { const q = (f, k) => M.poly(f, [[0, 0], [D / 3, 0], [D / 3, 2], [0, 2]], L.STONE, c, { shade: k }), p = pl.P; q([p(u0, z0, 0), p(u0, z0, -D), p(u0, z1, -D), p(u0, z1, 0)], .86); q([p(u1, z0, -D), p(u1, z0, 0), p(u1, z1, 0), p(u1, z1, -D)], .86); q([p(u0, z1, -D), p(u1, z1, -D), p(u1, z1, 0), p(u0, z1, 0)], .55); q([p(u0, z0, 0), p(u1, z0, 0), p(u1, z0, -D), p(u0, z0, -D)], .95); };
  const voet = (pl, z1, gaten, u1 = pl.W) => { const V = (a, b, y0, y1) => b - a > .01 && y1 - y0 > .01 && vlak(M, pl, a, b, y0, y1, 0, L.STONE, steen, { g: G }); if (far) { V(0, u1, G - .5, z1); for (const g of gaten) vlak(M, pl, g[0], g[1], g[2], g[3], .1, L.D2_GLAS, glasK, { uv: [.5, .75] }); return; } let u = 0; for (const g of gaten) { V(u, g[0], G - .5, z1); V(g[0], g[1], G - .5, g[2]); V(g[0], g[1], g[3], z1); nis(pl, g); u = g[1]; } V(u, u1, G - .5, z1); };
  const top = BAND - .26, zk = top - .22, plint = G + 1.6, stoep = G + 1.25, raster = { vak: 2.4, rij: 1.95, col: wit, tint: glasK, dik: .08, diep: .1 }, EO = [1.4, 7.5, G, zk, .6], ZO = [[Wz - 9.3, Wz - 7.5, G, zk, .6], [Wz - 5, Wz - 2.1, G, zk, .6]];
  voet(e, top, [EO, [8.3, 11.4, plint, zk, 3], [11.8, 15.6, plint, zk, .9], [16.4, 23.7, plint, zk, .9], [24.5, 31.8, plint, zk, .9], [32.6, 40.1, plint, zk, .9], [40.9, 47.6, stoep, zk, 1.7]], 48.2);
  voet(zw, top, ZO);
  const w = wand([-16.95, 49.2], [-16.95, 11.4]), w2 = wand([-16.95, 11.4], [-11.9, 11.4]), w3 = wand([-11.9, 11.4], [-11.9, 7.79]); voet(w, top, Array.from({ length: 9 }, (_, k) => [1.7 + 4.06 * k, 3.5 + 4.06 * k, G + 2.4, zk - .4, .3])); voet(w2, top, []); voet(w3, top, []);
  if (!far) {
    for (let k = 0; k < 9; k++) vlak(M, w, 1.7 + 4.06 * k, 3.5 + 4.06 * k, G + 2.4, zk - .4, -.3, L.D2_GLAS, glasK, { uv: [.5, .5] });
    // open corner: inner faces of the stone, ceiling, garage door at the back, fence and closed gates
    const binnen = (pl, gaten, tot) => { const q = plane(pl.Q(pl.W, -.6), pl.Q(0, -.6)), V = (a, b, y0, y1) => b - a > .02 && vlak(M, q, pl.W - b, pl.W - a, y0, y1, 0, L.STONE, [112, 117, 123], { shade: .85 }); let u = tot[0]; for (const g of gaten) { V(u, g[0], G - .3, zk); u = g[1]; } V(u, tot[1], G - .3, zk); };
    binnen(e, [EO], [.9, 7.9]); binnen(zw, ZO, [.4, Wz - .9]); const zaal = [[-.6, 1.1], [-.6, 7.9], [-9.4, 7.9], [-9.4, 7.1]].map((p) => F(...p)); plaat(M, zaal, zk, L.PLAIN, [120, 122, 124], { up: false, shade: .8 }); plaat(M, zaal, G + .02, L.SLABS, [128, 128, 126]);
    const achter = wand([-9.4, 7.9], [-.6, 7.9]); vlak(M, achter, 0, 8.8, G - .3, zk, 0, L.PLAIN, [178, 172, 158]); vlak(M, achter, 5, 8.4, G, G + 5.6, .03, L.SHUTTER, [38, 41, 46]);
    for (const z of [.3, 1.28, 2.5, 3.75]) doos(M, e, 1.4, 7.5, G + z - .03, G + z + .03, -.2, L.PLAIN, zwart, { b: -.26 }); vlak(M, e, 1.4, 7.5, G, G + .8, -.24, L.PLAIN, zwart, { two: true }); for (let u = 1.6; u < 7.5; u += .24) vlak(M, e, u - .015, u + .015, G, G + 3.75, -.22, L.PLAIN, zwart, { two: true });
    for (const g of ZO) for (const [d, flip] of [[-.2, false], [-.24, true]]) vlak(M, zw, g[0], g[1], G - .1, G + 3.3, d, L.D2_ALU, [74, 79, 85], { flip });
    // glass bays on their plinth with a light coping, covered terrace, entrance
    vlak(M, e, 8.3, 11.4, plint, zk, -3, L.PLAIN, [38, 41, 45]); for (const [a, b, vk] of [[11.8, 15.6, 1.9], [16.4, 23.7, 2.43], [24.5, 31.8, 2.43], [32.6, 40.1, 2.5]]) glas(M, e, a, b, plint, zk, { ...raster, vak: vk, d: -.9 }); glas(M, e, 40.9, 47.6, stoep, zk, { ...raster, vak: 1.68, d: -1.7 });
    doos(M, e, 0, 1.4, plint - .3, plint + .02, .1, L.PLAIN, wit, { b: 0 }); doos(M, e, 7.5, 40.9, G - .3, plint - .3, .3, L.STONE, [146, 150, 155], { b: 0, top: false }); doos(M, e, 7.5, 40.9, plint - .32, plint + .02, .38, L.PLAIN, wit, { b: 0 });
    for (const z of [.45, .95]) balk(M, e.P(8.3, plint + z, -.1), e.P(11.4, plint + z, -.1), .05, .05, L.PLAIN, wit);
    for (const c of [9.8, 12.8, 14.6]) { const d = c < 11 ? -1.4 : -.45; M.box(...e.Q(c, d), plint, .6, .6, .74, L.PLAIN, [226, 226, 222], { rot: e.rot }); for (const t of [-.72, .72]) { M.box(...e.Q(c + t, d), plint, .44, .48, .46, L.PLAIN, [28, 74, 122], { rot: e.rot }); M.box(...e.Q(c + t * 1.32, d), plint, .07, .48, .84, L.PLAIN, [28, 74, 122], { rot: e.rot }); } } // tables and blue chairs
    vlak(M, e, 41.9, 45.9, 9.95, 12.8, -1.6, L.PLAIN, [22, 23, 25]); const wt = [238, 238, 236]; letters(M, (a, b) => e.P(42.35 + a * 1.75, 10.85 + b, -1.56), 'DEN', .72, wt); letters(M, (a, b) => e.P(42.35 + a * 1.3, 11.75 + b, -1.56), 'THE', .26, wt); doos(M, e, 41.7, 46.1, 9.6, 9.95, -.5, L.PLAIN, wit, { b: -1.7 });
    vlak(M, e, 41.9, 45.9, stoep, 9.6, -1.62, L.PLAIN, [30, 32, 35]); for (const u of [42.7, 43.55, 44.4, 45.25]) vlak(M, e, u - .3, u + .3, stoep + .15, 9.35, -1.6, L.D2_RUIT, [44, 46, 50], { uv: 'one' });
    const trede = [198, 192, 180]; trap(M, F(3.4, 41.9), F(3.4, 46.4), F(1.1, 41.9), F(1.1, 46.4), G, stoep, { layer: L.PLAIN, col: trede }); M.poly([F(1.1, 40.9), F(1.1, 46.4), F(0, 46.4), F(0, 40.9)].map((p) => [...p, stoep]), U4, L.PLAIN, trede, {});
    vlak(M, wand([1.1, 40.9], [1.1, 41.9]), 0, 1, G - .3, stoep, 0, L.STONE, steen); vlak(M, wand([.38, 40.9], [1.1, 40.9]), 0, .72, G - .3, stoep, 0, L.STONE, steen); vlak(M, wand([1.1, 46.4], [0, 46.4]), 0, 1.1, G - .3, stoep, 0, L.STONE, steen);
    const l0 = [...F(1.1, 46.3), stoep + .95], l1 = [...F(3.3, 46.3), G + 1.05]; balk(M, l0, l1, .05, .05, L.PLAIN, [170, 174, 178]); for (const q of [l0, l1]) balk(M, [q[0], q[1], q[2] - 1.05], q, .05, .05, L.PLAIN, [170, 174, 178]);
    for (const v of [40.1, 47.5]) { const [x, y] = F(1.6, v), g = api.H(x, y); M.box(x, y, g - .1, 1.05, 1.05, 1.15, L.D2_ROEST, [150, 84, 58], { rot: e.rot }); buis(M, [x, y, g + 1], [x, y, g + 1.75], .07, [112, 100, 84], 5); blob(M, x, y, g + 2.3, .8, .72, [104, 118, 92], { n: 7, m: 4 }); } // olive trees in rusty pots
  }

  // ---- stairs behind glass between the two wings, going up into the glass front of the barrel roof
  const U0 = -12.1, U1 = -4.4, MU = (U0 + U1) / 2, R = 3.85, ZV = 40.75, VZ = 7.79, g1 = wand([-11.9, VZ], [-9.95, VZ]), g2 = wand([U0, VZ], [U1, VZ]), g3 = wand([-9.95, VZ], P11);
  vlak(M, g3, 0, g3.W, G - .5, KROON, 0, L.STONE, steen); glas(M, g1, 0, g1.W, G, DEK, { vak: .97, rij: 1.55, col: wit, tint: glasK, bars: !far, dik: .07, diep: .08 }); if (!far) doos(M, g1, 0, .22, G - .3, DEK + 3.5, .14, L.PLAIN, wit, { b: -.1 });
  // ---- roof terrace
  plaat(M, [S, [0, 48.2], [-16.95, 48.2], [-16.95, 11.4], [-11.9, 11.4], [-11.9, VZ], [-9.95, VZ], P11].map((p) => F(...p)), DEK, L.BOARDS, [166, 150, 130]);
  const bin = (a, b) => vlak(M, wand(a, b), 0, dist(F(...a), F(...b)), DEK, 38.45, 0, L.BRICK, licht); if (!far) { bin([-16.6, 11.75], [-16.6, 48.2]); bin([-11.9, 11.75], [-16.6, 11.75]); }
  glas(M, g2, 0, g2.W, DEK, ZV, { vak: 1.28, rij: 1.75, col: wit, tint: glasK, bars: !far }); glas(M, wand([U1, VZ], [U1, 48.2]), 0, 48.2 - VZ, DEK, ZV, { vak: 2, rij: 1.75, col: wit, tint: glasK, bars: !far }); glas(M, wand([U0, 48.2], [U0, VZ]), 0, 48.2 - VZ, DEK, ZV, { vak: 2, rij: 1.75, col: wit, tint: glasK, bars: !far });
  trek(M, F(MU, VZ - .45), F(MU, 48.2), boog(R + .1, ZV, R, far ? 6 : 16), L.LEAD, koper); // the barrel
  { const n = far ? 8 : 24, p = (r, k, d) => g2.P(R + r * cos(PI * k / n), ZV + r * sin(PI * k / n), d), r = R - .32; // glass fan with its copper ring
    M.poly(Array.from({ length: n + 1 }, (_, k) => p(r, k, 0)), Array.from({ length: n + 1 }, (_, k) => [.02 + .21 * (cos(PI * k / n) + 1) / 2, .02 + .2 * sin(PI * k / n)]), L.D2_GLAS, [176, 156, 128], {});
    for (let k = 0; k < n; k++) { M.poly([p(R + .1, k, .45), p(R + .1, k + 1, .45), p(r, k + 1, .45), p(r, k, .45)], U4, L.PLAIN, [104, 170, 148], {}); M.poly([p(r, k, .45), p(r, k + 1, .45), p(r, k + 1, 0), p(r, k, 0)], U4, L.PLAIN, [104, 170, 148], { shade: .7 }); }
    if (!far) { const st = (a, b) => balk(M, a, b, .06, .06, L.PLAIN, wit); for (let k = 0; k <= 12; k++) st(g2.P(R, ZV, .05), p(r, k * 2, .05)); for (const q of [1.3, 2.5]) for (let k = 0; k < 12; k++) st(p(q, k * 2, .05), p(q, k * 2 + 2, .05)); st(p(r, 0, .05), p(r, n, .05)); } }
  for (let k = 0; k < 10; k++) { const v0 = 8.6 + k * 3.9, v1 = v0 + (far ? 3.9 : 3.72); if (far || k % 4 > 1) dak(M, [F(-.4, v0), F(-.4, v1), F(U1 + .05, v1), F(U1 + .05, v0)].map((p, i) => [...p, i < 2 ? 39.42 : 40.05]), L.PLAIN, [236, 236, 230], { two: true }); if (!far) for (const v of [v0, v1]) balk(M, [...F(-.15, v), 39.46], [...F(U1, v), 40.05], .07, .09, L.PLAIN, wit); } // awnings, some of them out
  if (!far) { vlak(M, wand([U1, VZ], [U1, 48.2]), 0, 48.2 - VZ, ZV - .5, ZV + .05, .06, L.PLAIN, [172, 146, 118]);
    const lijn = [[-9.7, 6.4], [-.1, -.08], [-.1, 48.1]].map((p) => F(...p)); for (let i = 0; i < 2; i++) { const a = lijn[i], b = lijn[i + 1], pl = plane(a, b), n = round(pl.W / 1.95); for (const [z, h] of [[KROON + .16, .06], [KROON + 1.35, .05], [KROON + 2.15, .1]]) balk(M, pl.P(0, z), pl.P(pl.W, z), .06, h, L.PLAIN, wit); for (let k = 0; k <= n; k++) balk(M, pl.P(k / n * pl.W, KROON), pl.P(k / n * pl.W, KROON + 2.15), .08, .08, L.PLAIN, wit); } // frame of the glass screen (the clear glass itself is left out)
    for (const [p, q] of [[[-.1, .1], [-6.6, 5.1]], [[-.1, 4], [-5.2, 7.7]]]) balk(M, [...F(...p), 39.5], [...F(...q), 39.5], .07, .09, L.PLAIN, wit);
  }
  const blokje = (u0, v0, u1, v1, z, c) => { const r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => F(...p)); r.forEach((a, i) => vlak(M, plane(a, r[(i + 1) % 4]), 0, dist(a, r[(i + 1) % 4]), DEK, z, 0, L.D2_ALU, c)); plaat(M, r, z, L.FLATROOF, [112, 114, 116]); }; blokje(-14.9, 35.85, U0, 49.2, 40.8, [150, 152, 152]); blokje(-14.9, 32.2, U0, 35.85, 40.35, [176, 178, 178]); // technical rooms on the west side

  // ---- tower: dark brick on a stone foot, in steps
  const B = [L.BRICK, donker], GR = [[STEENTOP, 23.7, 18.15, 23.25], [23.7, 29.7, 24.05, 29.2], [29.7, 35.8, 30.15, 35.2], [35.8, 44.5, 36.4, 43.65], [44.5, 54.7, 46, 52.5]];
  const trio = (m, a = 3.98) => GR.map(([, t, lo, hi]) => [t, [[-a, .95], [0, 3.1], [a, .95]].map(([q, wd]) => ({ u: m + q, w: wd, lo, hi, b: .07, d: .2, p: wd > 2 ? L.R_FRANS2 : L.R_FRANS, uv: [wd > 2 ? 2 : 1, 2], hek: [lo, lo + (hi - lo) / 2] }))]);
  const voetT = (a, b, ramen) => { const pl = wand(a, b); voet(pl, STEENTOP, ramen.map(([u0, u1, z0, z1]) => [u0, u1, z0, z1, .35])); if (!far) { for (const [u0, u1, z0, z1] of ramen) glas(M, pl, u0, u1, z0, z1, { d: -.35, vak: 1.05, rij: 2.2, col: kozijn, tint: glasK }); doos(M, pl, 0, pl.W, STEENTOP - .1, STEENTOP + .1, .06, L.PLAIN, wit, { ends: false }); } return pl; };
  const X0 = -13.5, X1 = 1.58, V0 = 48.2, V1 = 61.38, D1 = V1 - V0, reeks = [-9.2, -7.6, -6, -4.45, -1.65], lood = (l, lo, hi, o = {}) => l.map((u) => ({ u, w: 1.3, lo, hi, p: L.R_ENKEL, b: .09, ...o }));
  voetT([X1, V0], [X1, V1], [[2.1, 3.05, 10.7, 17.25], [5, 8.1, G + .05, 9.35], [10.05, 11, 10.7, 17.25]]); { const pl = wand([X1, V0], [X1, V1]); if (!far) { vlak(M, pl, 5, 8.1, 10.7, 17.25, .03, L.D2_GLAS, glasK, { uv: [.75, .75] }); lijst(pl, 5, 8.1, 10.7, 17.25, .07); vlak(M, pl, 5, 8.1, G - .1, 9.35, -.2, L.D2_ALU, [70, 75, 81]); } } // east: stone foot with a door in the middle
  front([X1, V0], [X1, V1], STEENTOP, B, trio(D1 / 2));
  const zuid = wand([0, V0], [X1, V0]); vlak(M, zuid, 0, X1, G - .5, STEENTOP, 0, L.STONE, steen); vlak(M, zuid, 0, X1, STEENTOP, DEK, 0, ...B); // the strip beside the hotel
  front([X0, V0], [X1, V0], DEK, B, [[45, lood([-1.65 - X0], 38.2, 44, { p: L.R_HOOG })], [49.9, lood(reeks.map((u) => u - X0), 46.2, 49.3)], [54.7, lood(reeks.map((u) => u - X0), 50.4, 52.6, { hek: [50.45] })]]);
  { const a = [X1, V1], b = [X0, V1], n = X1 - X0, om = reeks.map((u) => X1 - u).sort((p, q) => p - q); voetT(a, b, [[1.6, 4.6, 11.9, 17.2], [6, 9, 11.9, 17.2], [10.4, 13.4, 11.9, 17.2]]); // north, along the bridge
    const l = []; for (let j = 0; j < 6; j++) { const f = STEENTOP + j * 2.98; l.push([f + 2.98, lood(om, f + .45, f + 2.65, { hek: [f + .47] })]); } l.push([44.5, lood(om, 36.7, 42.9, { p: L.R_HOOG })], [49.9, lood(om, 46.2, 49.3)], [54.7, lood(om, 50.4, 52.6, { hek: [50.45] })]); front(a, b, STEENTOP, B, l); }
  { const a = [X0, V1], b = [-16.95, V1 - .25]; voetT(a, b, []); front(a, b, STEENTOP, B, [...Array.from({ length: 6 }, (_, j) => { const f = STEENTOP + j * 2.98; return [f + 2.98, lood([1.75], f + .45, f + 2.65, { hek: [f + .47] })]; }), [49.9, lood([1.75], 46.2, 49.3)], [54.7, lood([1.75], 50.4, 52.6, { hek: [50.45] })], [63.9, lood([1.75], 55, 61.5, { w: 1.5, uv: [1, 2] })]]); }
  { const a = [-16.95, V1 - .25], b = [-16.95, 49.2]; voetT(a, b, [[4.4, 7.5, 9, 17]]); const l = trio(5.95, 3.7); l.push([63.9, []]); front(a, b, STEENTOP, B, l); }
  front([-16.95, 49.2], [X0, 49.2], DEK, B, [[45, []], [49.9, lood([2.25], 46.8, 49.4, { w: 1.5 })], [53.5, lood([2.25], 50.7, 52.65, { w: 1.5, hek: [50.75] })], [63.9, lood([2.25], 54.85, 61.5, { w: 1.5, uv: [1, 2], hek: [54.9] })]]);
  vlak(M, wand([X0, 49.2], [X0, V0]), 0, 1, DEK, 65, 0, ...B); vlak(M, wand([X0, 50.2], [X0, 49.2]), 0, 1, 63, 65, 0, ...B);
  const vak = (u) => [{ u, w: 4.1, lo: 55, hi: 62.35, b: .3, p: L.D2_GLAS, pc: glasK, uv: [1, .75], d: .25, hek: [55.02] }], T0 = [-12.7, 50.2], T2 = [.9, 59.9]; // the big framed windows
  front([X0, V0], [-1.3, V0], 54.7, B, [[65, vak(6.75)]]); vlak(M, wand([-1.3, V0], [-1.3, 50.2]), 0, 2, 54.6, 65, 0, ...B);
  vlak(M, wand([-1.3, 50.2], [T2[0], 50.2]), 0, 2.2, 54.6, 68.7, 0, ...B); vlak(M, wand(T0, [-1.3, 50.2]), 0, 11.4, 65, 68.7, 0, ...B); front([T2[0], 50.2], T2, 54.6, B, [[68.7, vak(4.85)]]); front(T2, [T0[0], T2[1]], 54.6, B, [[68.7, vak(6.8)]]); vlak(M, wand([T0[0], T2[1]], T0), 0, 9.7, 62.5, 68.7, 0, ...B);
  const ring = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => F(...p)), rk = { uit: .09, h: .26, b: .4, col: wit }; const plat = (r, z, zd) => { plaat(M, r, zd, L.FLATROOF, [104, 104, 104]); if (!far) rand(M, r, z + .06, rk); };
  plat(ring(X0, V0, X1, V1), 54.7, 54.5); plat(ring(-16.95, 49.2, X0, V1 - .1), 63.9, 62.6); plat(ring(X0, V0, -1.3, 50.2), 65, 64.9); plat(ring(T0[0], 50.2, ...T2), 68.7, 67.2);
  if (far) return; for (const [a, b] of [[T0, [T2[0], 50.2]], [[T2[0], 50.2], T2], [T2, [T0[0], T2[1]]], [[T0[0], T2[1]], T0]]) { const pl = wand(a, b); doos(M, pl, -.05, pl.W + .05, 66.2, 66.42, .06, L.PLAIN, wit, { ends: false }); } { const pl = wand([-16.95, 49.2], [X0, 49.2]); doos(M, pl, 0, pl.W, 53.4, 53.6, .06, L.PLAIN, wit, { ends: false }); }
  const bi = (r) => r.forEach((a, i) => { const b = r[(i + 3) % 4], pl = plane(a, b); vlak(M, pl, 0, pl.W, 67.2, 68.7, 0, ...B); }); bi(ring(T0[0] + .38, 50.58, T2[0] - .38, T2[1] - .38)); // inside of the parapet
  { const c = F(-5.5, 55); M.box(...c, 67.2, 6.2, 2.1, 1.1, L.D2_ALU, [182, 186, 188], { rot: plane(F(0, 0), F(1, 0)).rot }); }

  // ---- two figures of bent tube on the edge of the roof, legs over the side: outline [metres outwards from the wall, height above the edge]
  const mens = [[-1.15, 0], [-1.35, .9], [-1.2, 1.85], [-1.2, 2.25], [-.95, 2.75], [-.45, 2.8], [-.15, 2.4], [.35, 2.15], [1.6, 1.95], [3.2, 2.3], [3.65, 2.15], [3.2, 1.7], [2, 1.35], [.2, 1.4], [.5, .75], [.85, .5], [1.65, .5], [1.95, .2], [1.9, -1.4], [2.1, -2.6], [2.25, -2.95], [1.65, -3], [1.15, -2.6], [1.05, -1.7], [.95, -.6], [.4, -.45], [.05, 0]];
  const arm = mens.map(([x, z], i) => i >= 7 && i <= 13 ? [[-.05, 2.75], [.35, 4], [.55, 5.3], [.8, 5.4], [.85, 4.6], [.75, 3.2], [.35, 1.7]][i - 7] : [x, z]);
  const zit = (pl, u, lijn) => { for (let i = 0; i + 1 < lijn.length; i++) buis(M, pl.P(u, 68.85 + lijn[i][1], lijn[i][0]), pl.P(u, 68.85 + lijn[i + 1][1], lijn[i + 1][0]), .11, [196, 200, 204], 5); };
  zit(wand([T2[0], 50.2], T2), 1, mens); zit(wand(T0, [T2[0], 50.2]), 10.3, arm);
}

export default [{ id: 'd2-hoteltoren', naam: 'Hotel The Den', soort: 'gebouw', bag: '0796100001021441', build: den }];
