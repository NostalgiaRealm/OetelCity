// East edge of Rosmalen, around the Autotron: dome frame, House of the Future (1989, empty since the nineties), Graafsebaan 133 (country house of 1958), the three show halls of 2011, the convent of 1932, main building of the holiday park, flag poles.
// Measured (3DBAG, laser): outlines, roofs, heights, the dish (8.8 m across, rim 13.2 to 13.7 m), the dome (33.6 m across, 10.5 m high). From photos: colours, windows, gables, glass fronts, dish, turret, tower.
// Estimated: number of windows on sides without a photo, where the four flag poles at the terrace stand (from one photo), which parts of the torn cloth in the dome are left.
import { L, slab, flat, pand, rij, op, plane, wall, roof, ngon, kader, cone, staaf, vlaggenmast, dakhoogte, plint, lijst, luiken, schoorsteen, prism } from './d8-kit.mjs';
import { letters } from './d1-kit.mjs';
const { hypot, min, max, abs, PI, cos, sin, sqrt } = Math, W2 = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), mid = (R) => [R.reduce((s, p) => s + p[0], 0) / R.length, R.reduce((s, p) => s + p[1], 0) / R.length], ri = (n) => (Math.atan2(n[0], n[1]) * 180 / PI + 360) % 360;
const WIT = [226, 228, 224], GRIJS = [170, 174, 176], ZWART = [52, 56, 60];

// ---- dome: five faces of a 20-sided ball, each edge in four
function koepel(M, api) {
  const X = 8033, Y = 2592.2, g = api.H(X, Y), R = 18.8, zc = g + 10.5 - R, GEEL = [214, 186, 92], T = 63.435 * PI / 180, V = (t, f) => [sin(t) * cos(f), sin(t) * sin(f), cos(t)], N = 4, top = [0, 0, 1], P = (v, s = R) => [X + v[0] * s, Y + v[1] * s, max(zc + v[2] * s, g - .1)], un = (v) => { const l = hypot(...v); return v.map((q) => q / l); };
  const seg = new Map(), rand = new Map(), key = (v) => v.map((q) => q.toFixed(3)).join(), add = (a, b, r) => { const k = [key(a), key(b)].sort().join('|'); if (!seg.has(k)) seg.set(k, [a, b, r]); };
  const doek = [], rnd = (i) => (sin(i * 91.7 + 3.1) * 43758.5 % 1 + 1) % 1; let q = 0;
  for (let k = 0; k < 5; k++) { const A = V(T, .3 + k * 2 * PI / 5), B = V(T, .3 + (k + 1) * 2 * PI / 5), p = (i, j) => un([0, 1, 2].map((c) => (top[c] * (N - i) + A[c] * (i - j) + B[c] * j) / N));
    for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1); add(a, b); add(b, c, i === N - 1); add(a, c); doek.push([a, b, c, i, q++]); if (j < i) doek.push([a, c, p(i, j + 1), i, q++]); }
    for (let j = 0; j < N; j++) rand.set(key(p(N, j)), p(N, j)); }
  if (api.far) { for (const [a, b, c] of doek) M.poly([P(a), P(b), P(c)], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [206, 196, 156], { two: true }); return; }
  for (const [a, b] of seg.values()) staaf(M, P(a), P(b), .085, GEEL, { n: 3 });
  for (const v of rand.values()) { const p = P(v), h = api.H(p[0], p[1]); if (p[2] > h + .15) staaf(M, [p[0], p[1], h - .2], p, .085, GEEL, { n: 4 }); }
  // what is left of the cloth hangs inside the frame
  for (const [a, b, c, i, n] of doek) { if (rnd(n) > (i < 2 ? .85 : i === 2 ? .6 : .38)) continue; const Q = (v, s) => { const p = P(v, R - .55 - s); return p; }; M.poly([Q(a, .1), Q(b, .35), Q(c, .2)], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [212, 206, 188].map((v) => v * (.9 + .1 * rnd(n + 7))), { two: true }); }
  const n = 26; for (let k = 0; k < n; k++) { if (k % 13 === 4 || k % 13 === 5 || rnd(k + 50) > .72) continue; const a = 2 * PI * k / n, b = 2 * PI * (k + 1) / n, r = 17.5, p = [X + r * cos(a), Y + r * sin(a)], s = [X + r * cos(b), Y + r * sin(b)], h = min(api.H(...p), api.H(...s)); wall(M, p, s, h - .3, h + 1.5 + .3 * rnd(k), { layer: L.GOLF, col: [222, 220, 210] }); wall(M, s, p, h - .3, h + 1.5 + .3 * rnd(k), { layer: L.GOLF, col: [206, 204, 194] }); }
}

// ---- House of the Future
function toekomst(M, api) {
  const g = 5.09, K = kader(8258.4, 2510.5, 35), GLAS = [L.KASGLAS, [74, 88, 98]], RIB = [L.GOLF, GRIJS], huis = (x, y) => K.inv([x, y])[1] < 11.76, tu = [8258.4, 2510.5];
  pand(M, api, { muur: RIB, dak: [L.FLATROOF, [132, 130, 126]],
    muren: (n, f, top, low) => { const [x, y] = mid(f.rings[0]), d = ri(n), [u, v] = K.inv([x, y]); if (!huis(x, y)) return low > g + 5 || top > g + 5 || d > 200 ? RIB : [L.GOLF, [150, 154, 156]]; if (hypot(x - tu[0], y - tu[1]) < 2.5 && u > -1.9) return null; if (top > g + 11.8) return null;
      if (low > g + 6) return abs(d - 325) < 40 || abs(d - 235) < 60 ? RIB : GLAS; if (abs(d - 55) < 14 && u > 9 || abs(d - 145) < 14 && u > .5 && v < 2 || abs(d - 10) < 9 && u > 12) return null; if (u > -3 && u < 3 && v < -2) return abs(d - 235) < 20 ? [L.PLASTER, WIT] : GLAS; return [L.PLASTER, WIT]; },
    daken: (n, f, top, low) => { const [x, y] = mid(f.rings[0]), [u, v] = K.inv([x, y]), hel = n[2] / hypot(...n.slice(0, 3)); if (!huis(x, y)) return hel < .97 && top > g + 8 ? [L.FLATROOF, [186, 186, 180]] : undefined; if (top > g + 11.8 || hypot(x - tu[0], y - tu[1]) < 2.4 && hel < .98) return null; if (hel < .97) return [L.KASGLAS, [140, 156, 162]]; return [L.FLATROOF, top > g + 10 ? [232, 234, 230] : [206, 206, 200]]; } });
  const z7 = g + 7.62; M.poly([[8251.45, 2518.68], [8247.6, 2516], [8250.3, 2512], [8250.4, 2508.4], [8252.95, 2508.13], [8257.09, 2508.25], [8260.15, 2511.62], [8268.84, 2517.65], [8269.8, 2516.5], [8268.2, 2519.06], [8267.9, 2521], [8265.61, 2522.9], [8262.93, 2526.7], [8257.69, 2523.1], [8255.12, 2524.4]].map((p) => [...p, z7]), Array.from({ length: 15 }, (_, i) => [i % 3, i % 4]), L.FLATROOF, [150, 148, 142]);
  const Z = (h) => g + h, A = [8260.15, 2511.62], B = [8268.84, 2517.65], C = [8265.61, 2522.92], D = [8262.93, 2526.78], E1 = [8268.29, 2519.06];
  // south-east front: tall glass between white posts under a white edge; north-east front: slanting glass with a white grid
  if (api.far) { wall(M, A, B, g - .4, Z(7.8), { layer: L.KASGLAS, col: [74, 88, 98] }); wall(M, C, D, g - .4, Z(7.8), { layer: L.KASGLAS, col: [74, 88, 98] }); }
  else {
    const p = wall(M, A, B, g - .4, Z(7.85), { layer: L.PLASTER, col: WIT, g, holes: rij(4, 10.58, { z: Z(.7), w: 2.05, h: 5.5, p: L.KASGLAS, uv: [1, 2.6], pc: [74, 88, 98], d: .25, rc: WIT }, .55) }); slab(M, p, -.1, p.W + .1, Z(6.6), Z(7.85), .45, WIT);
    for (let i = 0; i < 3; i++) for (const h of [.55, 1]) if (h) staaf(M, p.P(0, Z(7.85) + h, .3), p.P(p.W, Z(7.85) + h, .3), .025, [200, 204, 204], { n: 3 }); for (let i = 0; i <= 5; i++) staaf(M, p.P(p.W * i / 5, Z(7.8), .3), p.P(p.W * i / 5, Z(8.85), .3), .025, [200, 204, 204], { n: 3 });
    for (const u of [3.6, 7, 10.3]) { const q = p.P(u, 0, 3.4); staaf(M, [q[0], q[1], api.H(q[0], q[1]) - .2], p.P(u, Z(7.3), 3.4), .07, WIT, { n: 5 }); staaf(M, p.P(u, Z(7.3), 3.4), p.P(u, Z(7.3), .3), .07, WIT, { n: 4 }); } staaf(M, p.P(3.6, Z(7.3), 3.4), p.P(10.3, Z(7.3), 3.4), .07, WIT, { n: 4 });
    const nb = plane(C, D), uit = 1.5; for (let i = 0; i < 1; i++) { const P0 = nb.P(-.6, g - .3, uit), P1 = nb.P(nb.W, g - .3, uit), P2 = nb.P(nb.W, Z(7.7), 0), P3 = nb.P(-.6, Z(7.7), 0); M.poly([P0, P1, P2, P3], [[0, 0], [2.4, 0], [2.4, 3.8], [0, 3.8]], L.KASGLAS, [78, 92, 102]); M.poly([P1, nb.P(nb.W, g - .3, 0), P2], [[0, 0], [1, 0], [1, 3]], L.PLASTER, WIT); M.poly([P0, P3, nb.P(-.6, g - .3, 0)], [[0, 0], [1, 3], [1, 0]], L.PLASTER, WIT); }
  }
  wall(M, [8268.87, 2522.33], C, g - .4, Z(3.2), { layer: L.PLASTER, col: WIT }); wall(M, E1, C, Z(2.9), Z(7.8), { layer: L.PLASTER, col: WIT });
  // round tower, turret with pyramid roof and ball
  const nT = api.far ? 8 : 16, tw = ngon(8255.7, 2523.3, 1.95, nT); prism(M, tw, g - .4, Z(11.7), L.PLASTER, [206, 212, 212]); M.poly(tw.map((p) => [...p, Z(11.35)]), tw.map((_, i) => [i % 2, i % 3]), L.PLAIN, ZWART); if (!api.far) for (let i = 0; i < nT; i++) { const a = tw[i], b = tw[(i + 1) % nT]; M.poly([[...b, Z(11.7)], [...a, Z(11.7)], [...a, Z(11.35)], [...b, Z(11.35)]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [150, 156, 156]); }
  const n8 = api.far ? 6 : 12, tr = ngon(...tu, 2, n8, PI / n8); prism(M, tr, g - .4, Z(8.35), L.KASGLAS, [104, 120, 128]); cone(M, ngon(...tu, 2.1, n8, PI / n8), Z(8.35), [...tu, Z(10.5)], L.KASGLAS, [112, 128, 136]);
  if (!api.far) { for (const p of tr) { staaf(M, [...p, g - .2], [...p, Z(8.4)], .05, WIT, { n: 3 }); staaf(M, [...p, Z(8.4)], [...tu, Z(10.55)], .045, WIT, { n: 3 }); } for (const h of [2.7, 5.4, 8.35]) tr.forEach((p, i) => staaf(M, [...p, Z(h)], [...tr[(i + 1) % n8], Z(h)], .06, WIT, { n: 3 })); M.frustum(...tu, Z(10.5), .05, Z(10.72), .16, 6, L.PLAIN, [206, 170, 80]); M.frustum(...tu, Z(10.72), .16, Z(10.92), .04, 6, L.PLAIN, [214, 180, 90]); }
  // the big dish on its pole
  const dx = 8262, dy = 2518.7, nd = api.far ? 10 : 20, rd = Array.from({ length: nd }, (_, i) => { const a = 2 * PI * i / nd; return [dx + 4.4 * cos(a), dy + 4.4 * sin(a), Z(13.45 - .3 * sin(a))]; }), rm = rd.map((p) => [dx + (p[0] - dx) * .5, dy + (p[1] - dy) * .5, Z(12.4 - .1 * sin(0))]), hart = [dx, dy, Z(11.95)];
  for (let i = 0; i < nd; i++) { const a = rd[i], b = rd[(i + 1) % nd], c = rm[(i + 1) % nd], d = rm[i]; for (const q of [[a, b, c, d], [d, c, b, a]]) M.poly(q, [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, q[0] === a ? [240, 240, 236] : [196, 194, 184], { shade: q[0] === a ? 1 : .82 }); M.poly([d, c, hart], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [240, 240, 236]); M.poly([hart, c, d], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, [196, 194, 184], { shade: .8 }); }
  staaf(M, [dx, dy, z7 - .2], [dx, dy, Z(11.6)], .2, [96, 90, 86], { n: 8 }); if (api.far) return; M.frustum(dx, dy, Z(11.3), .22, Z(12.05), .75, 8, L.PLAIN, ZWART);
  for (let i = 0; i < nd; i++) { staaf(M, rd[i], rd[(i + 1) % nd], .06, [120, 118, 112], { n: 3 }); if (i % 2 === 0) staaf(M, [rd[i][0], rd[i][1], rd[i][2] - .06], [dx, dy, Z(11.85)], .035, [128, 126, 118], { n: 3 }); }
  // low hall: round lights on the slanting roof, screen of bars around the machines
  const S = kader(8230.08, 2537.16, 35 - 90); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const [x, y] = S(1.7 + 3 * i, 1.4 + 1.9 * j), z = dakhoogte(api.b, x, y); if (z > g + 4) M.box(x, y, z - .05, .3, .3, .2, L.PLAIN, [232, 234, 232], { rot: S.rot }); }
  { const [x, y] = [8244.4, 2541.8]; for (let k = 0; k < 14; k++) { const a = 2 * PI * k / 14, b = 2 * PI * (k + 1) / 14, p = [x + 2.1 * cos(a), y + 2.1 * sin(a)], q = [x + 2.1 * cos(b), y + 2.1 * sin(b)]; staaf(M, [...p, Z(4.5)], [...p, Z(6.4)], .03, GRIJS, { n: 3 }); for (const h of [5.4, 6.4]) staaf(M, [...p, Z(h)], [...q, Z(h)], .03, GRIJS, { n: 3 }); } M.box(x, y, Z(4.5), 1, .7, 1.3, L.PLAIN, [196, 196, 188], { rot: K.rot }); }
  // free-standing white wall to the south-east, curved wall at the north corner
  { const w = plane([8258.5, 2500.7], [8258.5 + .5736 * 13.5, 2500.7 - .8192 * 13.5]), h = min(api.H(...w.a), api.H(...w.b)); slab(M, w, 0, 13.5, h - .4, Z(2.45), 0, WIT, L.PLASTER, { back: -.28, rug: true, nobot: true }); }
  const boog = [[8235.6, 2546.4], [8236.4, 2548.4], [8238.2, 2549.8], [8240, 2550.3], [8241.6, 2550.2]]; for (let i = 0; i < 4; i++) { const w = plane(boog[i + 1], boog[i]); slab(M, w, 0, w.W, g - .4, Z(4.2), 0, WIT, L.PLASTER, { back: -.25, rug: true, nobot: true }); }
}

// ---- country house and farm buildings of 1958: white, curved gables, red roof
/** Gable with a curved outline on a -> b, standing out above the roof. */
function zwenk(M, a, b, zv, zt, col, rand = [150, 148, 140], { dik = .32, dv = .1, top = .2 } = {}) {
  const pl = plane(a, b), W = pl.W, h = zt - zv, half = [[0, -.12], [0, .1], [.035, .2], [.1, .27], [.2, .33], [.3, .43], [.37, .56], [.41, .7], [.42, .82], [.4, .86], [.4, .9], [.44, .96], [.5 - top * .1, 1]], r = [...half.map(([u, z]) => [W * u, zv + h * z]), ...half.slice().reverse().map(([u, z]) => [W * (1 - u), zv + h * z])]; const g2 = plane(b, a);
  flat(M, pl, r.slice().reverse().map((p) => p), dv, L.PLASTER, col); flat(M, g2, r.map(([u, z]) => [W - u, z]), dik - dv, L.PLASTER, col);
  for (let i = 0; i + 1 < r.length; i++) { const [p, q] = [r[i], r[i + 1]]; if (hypot(q[0] - p[0], q[1] - p[1]) < .02) continue; M.poly([pl.P(p[0], p[1], dv + .05), pl.P(q[0], q[1], dv + .05), pl.P(q[0], q[1], dv - dik), pl.P(p[0], p[1], dv - dik)], [[0, 0], [1, 0], [1, .3], [0, .3]], L.PLAIN, rand); }
}
function landhuis(M, api) {
  const g = 5.21, W1 = [238, 236, 230], LK = [66, 76, 84], RD = [L.PAN_OH, [122, 84, 68]], BR = [L.PAN_OH, [100, 80, 68]], RW = [92, 88, 80], raam = (u, z, w = 1, h = 1.3) => ({ u, z, w, h, p: L.R2_ROEDEN, pc: RW, d: .14, rc: W1 }), gr = (pl) => plint(M, pl, g, .45, [120, 122, 122]);
  const N1 = [[7662.69, 2742.86], [7656.37, 2739.9]], N2 = [[7667.08, 2746.11], [7662.24, 2743.85]], WW = [[7657.73, 2735.77], [7659.86, 2732.39]], OO = [[7671.05, 2737.56], [7667.08, 2746.11]], NW = [[7656.37, 2739.9], [7657.48, 2737.43]];
  const lk = (o) => (pl) => { gr(pl); if (!api.far) for (const h of o) luiken(M, pl, g, h, LK, { w: h.w / 2 }); }, br = raam(4.9, .95, 1.7, 1.75), ris = raam(2.65, .95, 2.2, 1.75), sl = raam(1.9, .95, 1.3, 1.6);
  pand(M, api, { muur: [L.PLASTER, W1], dak: BR, daken: (n, f) => { const [x, y] = mid(f.rings[0]); return y > 2728 || x < 7672 && y > 2722 ? RD : BR; },
    gevels: [{ a: N1[0], b: N1[1], z0: g, o: [{ u: 1.75, z: .05, w: 1.05, h: 2.2, p: L.D_PLANK, pc: [78, 86, 84], d: .5, rc: W1, k: 'round', deur: true }, br, raam(1.75, 3.75), raam(4.9, 3.75)], na: (pl, W) => { lk([br])(pl); slab(M, pl, .85, 1.12, g, g + 2.5, .16, [176, 168, 148]); slab(M, pl, 2.38, 2.65, g, g + 2.5, .16, [176, 168, 148]); slab(M, pl, .75, 2.75, g + 2.5, g + 2.72, .22, [176, 168, 148]); flat(M, pl, [[1.05, g + 2.72], [2.45, g + 2.72], [2.3, g + 3.1], [2.05, g + 3.3], [1.75, g + 3.62], [1.45, g + 3.3], [1.2, g + 3.1]], .1, L.PLAIN, [180, 172, 152]); void W; } },
      { a: N2[0], b: N2[1], z0: g, o: [ris, raam(2.65, 4.1, 1.2, 1.3)], na: (pl) => { lk([ris])(pl); slab(M, pl, 1.75, 3.55, g + 3.15, g + 3.75, .08, [190, 160, 84]); for (const u of [.9, 4.4]) slab(M, pl, u - .04, u + .04, g + 3.6, g + 4.3, .05, ZWART); } },
      { a: NW[0], b: NW[1], z0: g, o: [raam(1.2, 3.75, .8, 1.2)], na: gr }, { a: WW[0], b: WW[1], z0: g, o: [sl, raam(1.9, 3.75)], na: lk([sl]) }, { a: OO[0], b: OO[1], z0: g, o: [...op([2.2, 6.9], raam(0, .95, 1.2, 1.6)), ...op([3, 6.2], raam(0, 3.75))], na: gr },
      { a: [7663.62, 2734.16], b: [7680.1, 2698.54], z0: g, o: rij(9, 39.2, raam(0, 1, 1.1, 1.25), 1), na: gr }, { a: [7680.1, 2698.54], b: [7696.41, 2706.15], z0: g, o: [...op([4, 9, 14], raam(0, .8, 1.4, 1.9)), ...op([6.5, 11.5], raam(0, 4.2, 1.2, 1.4)), { u: 9, z: 6.4, w: .8, h: .8, k: 'rond', p: L.PLAIN, pc: ZWART, d: .1 }], na: gr },
      { a: [7689.74, 2717.54], b: [7684.26, 2729.42], z0: g, o: [...op([2.5, 10.5], raam(0, 1, 1.1, 1.3)), { u: 6.5, z: .05, w: 2.8, h: 2.8, p: L.STALDEUR, pc: LK, d: .15, rc: W1, deur: true }], na: gr }, { a: [7684.6, 2729.99], b: [7674.39, 2725.25], z0: g, o: [...op([2.5, 8.8], raam(0, 1, 1.1, 1.4)), { u: 5.6, z: 4.4, w: 1.1, h: 1.3, p: L.R2_ROEDEN, pc: RW, d: .14, rc: W1 }], na: gr }, { a: [7674.39, 2725.25], b: [7669.11, 2736.67], z0: g, o: rij(4, 12.6, raam(0, 1, 1, 1.25), .8), na: gr }] });
  zwenk(M, N2[0], N2[1], g + 5.4, g + 10, W1); zwenk(M, OO[0], OO[1], g + 5, g + 10.7, W1); zwenk(M, [7656.4, 2739.95], [7659.88, 2732.35], g + 5, g + 10.7, W1);
  // tall chimney outside against the west gable, with a small roof on top, and two smaller ones
  { const p = plane([7657.04, 2737.23], [7657.73, 2735.77]), c = p.P(.8, 0, -.1), z1 = g + 12.2; M.box(c[0], c[1], g + 5, .78, .45, z1 - g - 5, L.PLASTER, W1, { rot: p.rot, top: false }); M.box(c[0], c[1], z1, .95, .6, .14, L.PLAIN, [110, 112, 112], { rot: p.rot }); M.frustum(c[0], c[1], z1 + .14, .95, z1 + .75, .12, 4, L.LEAD, [92, 98, 104], { rot: p.rot + PI / 4 }); staaf(M, [c[0], c[1], z1 + .7], [c[0], c[1], z1 + 1.7], .04, ZWART, { n: 4, r1: .015 }); }
  schoorsteen(M, 7669.2, 2741.6, g + 8.4, g + 11.2, .45, .35, -.43, W1, L.PLASTER); schoorsteen(M, 7672.4, 2729, g + 5, g + 7, .4, .35, -.43, W1, L.PLASTER);
  if (api.far) return; for (const k of [0, 1, 2]) { const p = [7683.6 - .4193 * 8 * (k - 1), 2714.5 + .9079 * 8 * (k - 1)], z = dakhoogte(api.b, ...p); if (z > g + 5) M.frustum(p[0], p[1], z - .2, .4, z + .75, .32, 8, L.PLAIN, [206, 208, 206], { cap: true }); }
}

// ---- show halls of 2011: dark boxes with a deep frame, glass fronts between them, white roofs
const TOON = { '0796100000431244': [[[7771.98, 2783.59], [7764.44, 2781.57]], [[7817.44, 2792.44], [7772.8, 2780.49]]], '0796100000276944': [[[7824.14, 2797.53], [7816.61, 2795.54]], [[7858.89, 2806.85], [7851.36, 2804.84]], [[7853.24, 2797.83], [7826.02, 2790.52]]], '0796100000431245': [[[7902.35, 2818.49], [7894.82, 2816.45]], [[7895.64, 2813.38], [7859.72, 2803.77]]] };
function toonzaal(M, api) {
  const b = api.b, g = b.ground, DK = [84, 88, 94], G = TOON[b.id], F = G.map(([p, q]) => { const W = W2(p, q); if (W < 9) return { a: p, b: q, z0: g, o: [{ u: W / 2, z: 2.85, w: W - .8, h: 9.8, p: L.K_GLAS, uv: [2, 3], pc: [54, 58, 62], d: 1.8, rc: DK }] }; const n = Math.round(W / 4.4); return { a: p, b: q, z0: g, o: rij(n, W, { z: .15, w: W / n - .22, h: 4.7, p: L.K_GLAS, uv: [2, 1.5], pc: [58, 62, 66], d: .25, rc: DK }, .2) }; });
  pand(M, api, { muur: [L.DAMWAND, DK], dak: [L.FLATROOF, [222, 222, 216]], gevels: F });
}

// ---- convent Mariaburg of 1932 (name: official notice of the zoning plan 'Mariaburg 2017'), dark red brick
function klooster(M, api) {
  const g = 5.33, BA = [116, 74, 64], LEIS = [L.SLATE, [112, 114, 118]], WR = [238, 238, 234], GO = [66, 96, 88], A = [[7252.46, 2750.87], [7262.38, 2753.99]], B = [[7261.94, 2755.22], [7287.58, 2763.22]], w = (o) => ({ p: L.R_TWEE, pc: WR, d: .1, rc: BA, ...o }), lagen = (us) => [...op(us, w({ z: 1.1, w: 1.55, h: 1.75 })), ...op(us, w({ z: 4.6, w: 1.5, h: 2.05 })), ...op(us, w({ z: 8.95, w: 1.5, h: 1 }))];
  const gev = (a, b2, n, m = .4) => ({ a, b: b2, z0: g, o: lagen(rij(n, W2(a, b2), {}, m).map((o) => o.u)), na: (pl) => boven(pl) }), boven = (pl) => { plint(M, pl, g, .9, [96, 60, 52]); lijst(M, pl, g + 11.05, .3, .42, GO); };
  pand(M, api, { muur: [L.BRICK, BA], dak: LEIS, daken: (n) => n[2] / hypot(...n.slice(0, 3)) > .97 ? [L.FLATROOF, [120, 118, 112]] : undefined,
    gevels: [{ a: A[0], b: A[1], z0: g, o: [...op([1.7, 4.4], w({ z: 1.1, w: 1.55, h: 1.75 })), { u: 7.9, z: .05, w: 2.9, h: 3.3, k: 'round', p: L.D_KLASSIEK, uv: [1, 1], pc: [96, 70, 54], d: 1.3, rc: [190, 160, 130], deur: true }, ...op([1.7, 4.4, 7.9], w({ z: 4.6, w: 1.6, h: 2.05 })), ...op([1.7, 4.4, 7.9], w({ z: 8.95, w: 1.6, h: 1 }))], na: boven },
      gev(B[0], B[1], 11), gev([7291.89, 2780.59], [7258.04, 2769.94], 13), gev([7245.51, 2772.95], [7249.01, 2761.79], 4), gev([7250.21, 2757.97], [7252.46, 2750.87], 3), gev([7287.58, 2763.22], [7285.72, 2769.13], 2),
      { a: [7285.72, 2769.13], b: [7294.62, 2771.86], z0: g, o: rij(5, 9.3, w({ z: 1.3, w: 1.4, h: 1.5 }), .4) }, { a: [7294.62, 2771.86], b: [7291.89, 2780.59], z0: g, o: rij(4, 9.1, w({ z: 1.3, w: 1.4, h: 1.5 }), .4) }, { a: [7236.44, 2773.47], b: [7245.51, 2772.95], z0: g }, { a: [7238.45, 2770.74], b: [7245.51, 2772.95], z0: g, o: rij(3, 7.4, w({ z: 1.3, w: 1.5, h: 1.7 }), .3) }, { a: [7256.55, 2782.02], b: [7235.79, 2775.57], z0: g, o: rij(7, 21.7, w({ z: 1.3, w: 1.5, h: 1.7 }), .5) }] });
  // round heads of the windows on the first floor, stair turret with narrow windows, chimney, ridge turret with cross, long dormer
  if (!api.far) for (const [a, b2, us] of [[A[0], A[1], [1.7, 4.4, 7.9]], [B[0], B[1], rij(11, 26.86, {}, .4).map((o) => o.u)]]) { const pl = plane(a, b2); for (const u of us) for (const s of [-.39, .39]) flat(M, pl, [[u + s - .36, g + 5.9], [u + s + .36, g + 5.9], [u + s + .36, g + 6.3], [u + s + .2, g + 6.6], [u + s - .2, g + 6.6], [u + s - .36, g + 6.3]].map(([x, z]) => [x, z]), .03, L.PLAIN, [96, 108, 116]); }
  const [sx, sy] = [7257.3, 2762], z0 = max(dakhoogte(api.b, sx, sy), g + 12); M.frustum(sx, sy, z0 - .6, .75, z0 + 1.3, .75, 8, L.LEAD, [108, 116, 116]); M.frustum(sx, sy, z0 + 1.3, .95, z0 + 4.6, .05, 8, L.SLATE, LEIS[1]); if (!api.far) { staaf(M, [sx, sy, z0 + 4.4], [sx, sy, z0 + 5.7], .035, ZWART, { n: 4 }); staaf(M, [sx - .35, sy - .1, z0 + 5.25], [sx + .35, sy + .1, z0 + 5.25], .035, ZWART, { n: 4 }); }
  schoorsteen(M, 7260.6, 2759.4, g + 13, g + 16.6, .75, .45, .3, BA); if (api.far) return;
  const p = plane(B[0], B[1]); slab(M, p, 8.4, 12.2, g + 13.1, g + 14.15, -3.6, [120, 122, 124], L.PLAIN, { back: -6.2, nobot: true }); flat(M, p, [[8.6, g + 13.3], [12, g + 13.3], [12, g + 14], [8.6, g + 14]], -3.58, L.K_RAAM, WR);
}

// ---- main building of the holiday park (1979): outline, heights and the blue slide are measured, the fronts are estimated
function park(M, api) {
  const g = api.b.ground, MU = [L.STEEN, [172, 148, 124]], WR = [226, 226, 220], S = [[8638.61, 1726.42], [8649.98, 1722.33], [8655.71, 1714.39], [8654.81, 1708.37], [8660.64, 1707.46], [8666.16, 1699.91], [8665.06, 1692.98], [8671.93, 1691.89], [8677.42, 1684.16], [8687.9, 1682.51], [8689.48, 1692.56], [8693.69, 1691.9], [8706.6, 1679.87], [8709.99, 1682.14], [8699.41, 1690.99], [8701.36, 1703.31], [8710.76, 1705.17], [8735.45, 1722.7], [8729.06, 1731.71], [8716.42, 1724.47], [8709.59, 1725.44], [8690.65, 1743.02], [8686.21, 1740.12], [8663.63, 1769.62], [8645.08, 1770.3], [8644.36, 1765.65], [8629.2, 1768.01], [8629.12, 1753.65], [8626.2, 1749.01], [8641.74, 1746.59]];
  const glas = new Set([1, 3, 4, 6, 7, 20, 22, 23, 25, 26]), G = S.map((a, i) => { const b = S[(i + 1) % S.length], W = W2(a, b), n = Math.max(1, Math.round(W / (glas.has(i) ? 3.4 : 5.5))); return { a, b, z0: g, o: W < 3.5 ? [] : glas.has(i) ? rij(n, W, { z: .1, w: Math.min(2.9, W / n - .3), h: 2.5, p: i === 23 || i === 25 ? L.K_PUI : L.D4_PUI, pc: i === 23 || i === 25 ? [92, 96, 98] : WR, d: .12, rc: MU[1] }, .3) : rij(n, W, { z: 1, w: 1.8, h: 1.3, p: L.K_RAAM, pc: WR, d: .1, rc: MU[1] }, .4), na: (pl) => slab(M, pl, 0, pl.W, g + 2.95, g + 3.3, .12, [92, 74, 58], L.PLAIN, { ends: false }) }; });
  pand(M, api, { muur: MU, dak: [L.FLATROOF, [98, 98, 98]], daken: (n) => n[2] / hypot(...n.slice(0, 3)) < .97 ? [L.PAN_OH, [70, 66, 62]] : undefined, gevels: G });
  const BL = [84, 164, 196], b = [[8641.2, 1731.6, 4.3], [8638, 1731.4, 4], [8636, 1730.2, 3.7], [8635.1, 1728, 3.4], [8635.5, 1725.6, 3.1], [8637, 1723.8, 2.8], [8639.5, 1722.9, 2.4], [8643, 1722.6, 2], [8646, 1723.4, 1.7]]; for (let i = 0; i + 1 < b.length; i++) staaf(M, [b[i][0], b[i][1], g + b[i][2]], [b[i + 1][0], b[i + 1][1], g + b[i + 1][2]], .62, BL, { n: api.far ? 4 : 8 }); if (!api.far) for (const i of [2, 4, 6]) staaf(M, [b[i][0], b[i][1], g - .3], [b[i][0], b[i][1], g + b[i][2] - .5], .1, [180, 186, 188], { n: 5 });
}

// ---- flag poles: six at the avenue (measured on the aerial photo), four along the terrace (from a photo)
const BLAUW = [[[138, 178, 204]], [[150, 188, 210]], [[232, 238, 240]], [[138, 178, 204]]];
function vlaggen(pts, h) { return (M, api) => { if (api.far) return; for (const [x, z] of pts) vlaggenmast(M, x, -z, api.H(x, -z) - .1, h, BLAUW, -.6); }; }

/** Terrace in front of the arcade: flags, four picnic tables (measured on the aerial photo) and the sign at the junction. */
function terras(M, api) {
  if (api.far) return; vlaggen([[7903.9, -2409.9], [7904.9, -2413.1], [7912.8, -2420.3], [7927.5, -2439.9]], 8)(M, api); const HT = [186, 122, 72], r = 34.7 * PI / 180, c = cos(r), s = sin(r);
  for (const [x, y] of [[7907.1, 2437.1], [7911.3, 2438.1], [7916.7, 2441.2], [7920.1, 2446.4]]) { const g = api.H(x, y), q = (u, v) => [x + u * c - v * s, y + u * s + v * c]; M.box(x, y, g + .7, .95, .38, .06, L.BOARDS, HT, { rot: r }); for (const v of [-.72, .72]) M.box(...q(0, v), g + .42, .95, .14, .05, L.BOARDS, HT, { rot: r }); for (const u of [-.65, .65]) M.box(...q(u, 0), g - .1, .05, .72, .55, L.PLAIN, [150, 98, 58], { rot: r }); }
  const p = [7902.2, 2411.2], g = api.H(...p), pl = plane([p[0] - .9 * c, p[1] - .9 * s], [p[0] + .9 * c, p[1] + .9 * s]); for (const u of [.12, 1.68]) { const e = pl.P(u, 0, -.05); M.box(e[0], e[1], g - .3, .05, .05, 2.5, L.PLAIN, [70, 76, 82], { rot: r }); } slab(M, pl, 0, 1.8, g + .7, g + 2.1, .04, [62, 78, 88], L.PLAIN, { back: -.04, rug: true }); letters(M, (a, b) => pl.P(.22 + a, g + 1.6 + b, .055), 'AUTOTRON', .2, [236, 236, 230]); letters(M, (a, b) => plane(pl.b, pl.a).P(.22 + a, g + 1.6 + b, .055), 'AUTOTRON', .2, [236, 236, 230]);
}

export default [
  { id: 'd8-autotron-koepel', naam: 'Koepel Autotron', soort: 'gebouw', at: [8033, 2592.2], clearProps: 16, far: 'both', build: koepel },
  { id: 'd8-huis-van-de-toekomst', naam: 'Huis van de Toekomst', soort: 'gebouw', bag: '0796100000236219', far: 'both', build: toekomst },
  { id: 'd8-vinkeloord', naam: 'Landgoed Vinkeloord', soort: 'gebouw', bag: '0796100000265759', far: 'both', build: landhuis },
  ...Object.keys(TOON).map((bag, i) => ({ id: `d8-toonzaal-${i + 1}`, naam: 'Showrooms Graafsebaan', soort: 'gebouw', bag, far: 'both', build: toonzaal })),
  { id: 'd8-klooster-graafsebaan', naam: 'Klooster Mariaburg', soort: 'gebouw', bag: '0796100000240376', far: 'both', build: klooster },
  { id: 'd8-park-vinkeloord', naam: 'Vakantiepark Vinkeloord', soort: 'gebouw', bag: '1671100000005437', far: 'both', build: park },
  { id: 'd8-autotron-vlaggen-laan', naam: 'Vlaggenmasten Autotron', soort: 'kunst', at: [7812.5, 2636], build: vlaggen([[7813, -2644], [7816, -2645], [7812.7, -2640.7], [7813.6, -2628], [7810.5, -2627], [7811, -2630]], 9) },
  { id: 'd8-autotron-vlaggen-terras', naam: 'Terras Autotron', soort: 'kunst', at: [7912, 2425], build: terras },
];
void sqrt; void roof; void abs;
