// The event site at Graafsebaan 133: main building of 1986 (car museum until 2003), exhibition hall beside it, second hall, the glass-fibre dome frame, flags, and the House of the Future (1989).
// Measured (3DBAG, laser): all outlines, roof shapes and heights. From photos: white walls with dark plinth, green boarding in the gables, brown tiles, arcade, name in light tiles, skylights;
// dark panels with narrow windows, recessed entrance; at the House of the Future the glass front, the round tower, the turret with pyramid and the big white dish. Estimated: number of windows, depth of the arcade, backs.
import { L, slab, flat, pand, rij, op, plane, wall, roof, ngon, kolom, kader, cone, staaf, vlaggenmast, dakhoogte, plint } from './d8-kit.mjs';
import { letters, textWidth } from './d1-kit.mjs';
const { hypot, min, max, abs, PI, cos, sin } = Math, W2 = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
const WT = [236, 235, 230], GR = [150, 172, 160], PL = [48, 64, 74], CR = [212, 203, 164], PAN = [L.PAN_OH, [104, 84, 74]], DAKZ = [L.FLATROOF, [92, 90, 88]], AN = [80, 85, 93], RIB = [186, 190, 190], KOPER = [198, 144, 110], GL = [70, 84, 90];

/** Outer wall faces of the measured model as planes: [{ pl, r: outline in (u, z), dir }]. */
function vlakken(b) {
  const uit = []; for (const f of b.f22) { if (f.roof || !f.edge) continue; const R = f.rings[0]; let a = 0, c = 0, z = 0; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { a += (R[j][1] - R[i][1]) * (R[j][2] + R[i][2]); c += (R[j][2] - R[i][2]) * (R[j][0] + R[i][0]); z += (R[j][0] - R[i][0]) * (R[j][1] + R[i][1]); } const l = hypot(a, c); if (l < .1 || abs(z) > .3 * l) continue;
    const t = [-c / l, a / l], us = R.map((p) => p[0] * t[0] + p[1] * t[1]), u0 = min(...us), W = max(...us) - u0; if (W < .3) continue; const k = R[0][0] * a / l + R[0][1] * c / l, A = [u0 * t[0] + k * a / l, u0 * t[1] + k * c / l]; uit.push({ pl: plane(A, [A[0] + t[0] * W, A[1] + t[1] * W]), W, dir: (Math.atan2(a, c) * 180 / PI + 360) % 360, r: R.map((p, i) => [us[i] - u0, p[2]]), top: max(...R.map((p) => p[2])) }); }
  return uit;
}
/** The part of an outline above height z. */
const boven = (r, z) => { const o = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], a = p[1] >= z, b = q[1] >= z; if (a) o.push(p); if (a !== b) o.push([p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]), z]); }); return o; };
const naar = (x, y) => (x - 7861) * .8192 + (y - 2481) * .5736; // metres to the north-east of the middle of the main building

function hoofd(M, api) { const dicht = M.poly; M.poly = (p, uv, l, c, o) => dicht.call(M, p, l === L.GOLF ? uv.map(([a, b]) => [b, a]) : uv, l, c, o); try { return hoofd2(M, api); } finally { delete M.poly; if (M.poly !== dicht) M.poly = dicht; } }
function hoofd2(M, api) {
  const g = 5.24, b = api.b, z1 = 3.05, front = plane([7890.39, 2427.44], [7926.24, 2452.29]);
  const smal = (us, z = .55, h = 2.25, w = .72) => op(us, { z, w, h, p: L.R_HOOG, pc: CR, d: .16, rc: WT }), groep = (W, n, k = 4, s = 1.15) => Array.from({ length: n }, (_, i) => W * (i + .5) / n).flatMap((m) => Array.from({ length: k }, (_, j) => m + (j - (k - 1) / 2) * s));
  const laag = (a, b2, n, k) => ({ a, b: b2, z0: g, o: smal(groep(W2(a, b2), n, k)), na: (pl) => plint(M, pl, g, .5, PL) }), kop = (a, b2, n = 5) => { const W = W2(a, b2); return { a, b: b2, z0: g, o: smal(groep(W, 1, n, 1.45)), na: (pl) => plint(M, pl, g, .5, PL) }; };
  // exhibition hall: glass below, narrow windows above, dark panels; the corner towards the forecourt is open below (columns, glass 8 and 3 m back)
  const ha = [7887.22, 2590], hb = [7924.45, 2536.2], hc = [7895.94, 2596.62], hd = [7887.56, 2590.8], hal = plane(ha, hb), kort = plane(hc, hd), TOP = 8.12, ZO = 3.25;
  const glas = (a, b2) => { const W = W2(a, b2), n = max(1, Math.round(W / 3.2)); return { a, b: b2, z0: g, o: rij(n, W, { z: .1, w: W / n - .3, h: 3, p: L.K_GLAS, uv: [2, 1], pc: [58, 62, 66], d: .15, rc: AN }) }; };
  pand(M, api, { muur: [L.PLASTER, WT], dak: PAN,
    muren: (n, f, top, low) => { const R = f.rings[0], x = R.reduce((s, p) => s + p[0], 0) / R.length, y = R.reduce((s, p) => s + p[1], 0) / R.length, s = naar(x, y), d = (Math.atan2(n[0], n[1]) * 180 / PI + 360) % 360; if (s > 82) { if (!api.far && low < g + 1 && [hal, kort].some((p) => p.n[0] * n[0] + p.n[1] * n[1] > .97 * hypot(n[0], n[1]) && R.every((q) => { const k = [q[0] - p.a[0], q[1] - p.a[1]], u = k[0] * p.t[0] + k[1] * p.t[1]; return abs(k[0] * p.n[0] + k[1] * p.n[1]) < .5 && u > -.6 && u < p.W + .6; }))) return null; return s < 94.5 || abs(d - 235) < 12 ? [L.PANEEL, AN] : [L.GOLF, RIB]; } if (s > 43.6) return [L.PANEEL, GL]; const off = (x - front.a[0]) * front.n[0] + (y - front.a[1]) * front.n[1]; if (abs(d - 145) < 12 && abs(off) < .8 && x > 7889 && !api.far) return null; if (low > g + 2.2) return top > g + 8.6 ? PAN : [L.SCHROOT, GR]; return undefined; },
    daken: (n, f) => { const R = f.rings[0], s = naar(R.reduce((q, p) => q + p[0], 0) / R.length, R.reduce((q, p) => q + p[1], 0) / R.length); return s > 43.6 ? [L.FLATROOF, s > 83 ? [96, 100, 104] : [84, 84, 84]] : n[2] / hypot(...n.slice(0, 3)) > .95 ? DAKZ : undefined; },
    gevels: [{ a: [7924.79, 2616.64], b: hc, z0: g, o: op([18.6, 22.8, 27, 31.2], { z: .1, w: 3.8, h: 2.9, p: L.K_GLAS, uv: [2, 1], pc: [58, 62, 66], d: .15, rc: RIB }) },
      { a: [7975.56, 2542.1], b: [7924.52, 2615.9], z0: g, o: op([12, 34, 56, 78], { z: .05, w: 4, h: 4.2, p: L.OVERHEAD, pc: [150, 156, 158], d: .15, rc: RIB, deur: true }) },
      glas([7911.98, 2531.59], [7901.84, 2524.57]), glas([7924.45, 2536.2], [7912.61, 2528.01]), glas([7904.96, 2522.72], [7891.07, 2513.1]), glas([7901.65, 2497.8], [7915.54, 2507.42]), glas([7916.17, 2503.84], [7926.33, 2510.87]), glas([7923.2, 2512.72], [7935.04, 2520.91]),
      laag([7846.74, 2542.17], [7808.45, 2515.68], 4, 4), laag([7884.24, 2511.66], [7867.46, 2535.92], 3, 3), laag([7914.51, 2467.89], [7897.9, 2491.9], 3, 3), laag([7807.02, 2494.09], [7823.81, 2469.84], 3, 3), laag([7837.48, 2450.11], [7854.29, 2425.84], 3, 3), laag([7874.96, 2419.59], [7885.86, 2427.1], 2, 3),
      kop([7856.65, 2551.45], [7845.61, 2543.81]), kop([7807.3, 2517.33], [7796.27, 2509.7]), kop([7869.07, 2537.03], [7859.43, 2550.97], 6), kop([7795.79, 2506.89], [7805.37, 2492.95], 6), kop([7822.17, 2468.71], [7835.84, 2448.97], 7), kop([7852.65, 2424.71], [7862.28, 2410.8], 6), kop([7865.07, 2410.3], [7876.1, 2417.94]), kop([7926.38, 2454.74], [7916.4, 2469.08], 6),
      { a: [7888.02, 2423.97], b: [7891.25, 2426.19], z0: g, o: [{ u: 1.95, z: .05, w: 3.1, h: 2.3, p: L.K_PUI, uv: [1, 1], pc: [60, 70, 70], d: 1.2, rc: WT, deur: true }], na: (pl) => slab(M, pl, 0, pl.W, g + 2.4, g + 3, .12, [58, 66, 66]) }] });
  if (api.far) return;
  // dark front of the exhibition hall with the open corner
  const smalh = (W, n, m = .5) => rij(n, W, { z: g + 4.55, w: .62, h: 2.7, p: L.R_HOOG, pc: [54, 58, 62], d: .22, rc: AN }, m), Wh = hal.W, DL = 9.2, DK = kort.W;
  const pui = rij(Math.floor((Wh - DL - .6) / 4.1), Wh - DL - .6, { z: g + .2, w: 3.55, h: 2.85, p: L.K_GLAS, uv: [2, 1], pc: [60, 66, 70], d: .3, rc: AN }).map((o) => ({ ...o, u: o.u + DL + .3 }));
  wall(M, ha, hb, g - .4, 0, { poly: [[0, g - .4], [.8, g - .4], [.8, g + ZO], [DL, g + ZO], [DL, g - .4], [Wh, g - .4], [Wh, g + TOP], [0, g + TOP]], layer: L.PANEEL, col: AN, holes: [...smalh(Wh, Math.floor(Wh / 1.9), .4), ...pui] });
  wall(M, hc, hd, g - .4, 0, { poly: [[0, g - .4], [.55, g - .4], [.55, g + ZO], [DK / 2 - .35, g + ZO], [DK / 2 - .35, g - .4], [DK / 2 + .35, g - .4], [DK / 2 + .35, g + ZO], [DK - .8, g + ZO], [DK - .8, g - .4], [DK, g - .4], [DK, g + TOP], [0, g + TOP]], layer: L.PANEEL, col: AN, holes: smalh(DK, 7, .35) });
  for (const p of [hal, kort]) for (const z of [3.72, 4.42, 7.42]) slab(M, p, 0, p.W, g + z, g + z + .03, .012, [44, 48, 52], L.PLAIN, { ends: false, nobot: true, notop: true });
  { const Q = (u, d) => hal.P(u, 0, -d).slice(0, 2), e = -.72, dd = 10.3, cl = [184, 176, 164]; M.poly([Q(e, 0), Q(e, dd), Q(DL, dd), Q(DL, 0)].map((p) => [...p, g + ZO]), [[0, 0], [3, 0], [3, 3], [0, 3]], L.PLAIN, [120, 116, 110], { shade: .8 });
    const zf = max(...[Q(e, 0), Q(e, dd), Q(DL, dd), Q(DL, 0)].map((p) => api.H(...p))) + .03; M.poly([Q(e, 0), Q(DL, 0), Q(DL, dd), Q(e, dd)].map((p) => [...p, zf]), [[0, 0], [5, 0], [5, 5], [0, 5]], L.SLABS, [214, 204, 186]);
    const w1 = [Q(DL, 0), Q(DL, dd)], w2 = [Q(DL, dd), Q(e, dd)]; wall(M, w1[1], w1[0], g - .4, g + ZO, { layer: L.PLAIN, col: AN, holes: rij(4, dd, { z: g + .08, w: dd / 4 - .1, h: 3, p: L.K_PUI, uv: [1, 1], pc: [58, 62, 66], d: .06 }) }); wall(M, w2[1], w2[0], g - .4, g + ZO, { layer: L.PLAIN, col: AN, holes: rij(4, W2(...w2), { z: g + .08, w: W2(...w2) / 4 - .1, h: 3, p: L.K_PUI, uv: [1, 1], pc: [58, 62, 66], d: .06 }) });
    for (const [p, us] of [[hal, [[0, .8]]], [kort, [[0, .55], [DK / 2 - .35, DK / 2 + .35], [DK - .8, DK]]]]) for (const [u0, u1] of us) { slab(M, p, u0, u1, g - .3, g + ZO, 0, AN, L.PANEEL, { back: -.7, rug: true, nofront: true, notop: true, nobot: true }); } void cl; }
  const naam2 = 'AUTOTRON EXCLUSIVE', tw2 = textWidth(naam2, .62); letters(M, (a, c) => hal.P(10.4 + a, g + 3.6 + c, .06), naam2, .62, KOPER); letters(M, (a, c) => kort.P(.6 + a, g + 3.6 + c, .06), naam2, .62 * min(1, (DK - 1.2) / tw2), KOPER);
  // green boarding in the gables, with windows in cream frames
  for (const v of vlakken(b)) {
    const m = v.pl.P(v.W / 2, 0), s = naar(m[0], m[1]), off = (m[0] - front.a[0]) * front.n[0] + (m[1] - front.a[1]) * front.n[1], voor = abs(v.dir - 145) < 12 && abs(off) < .8 && m[0] > 7889; if (s > 43.6 || v.top < g + 5.2 && !voor || v.top > g + 8.6) continue;
    const r = boven(v.r, g + z1 - .02); if (r.length < 3) continue; flat(M, v.pl, r, voor ? .02 : .06, L.SCHROOT, GR);
    if (voor) flat(M, plane(v.pl.b, v.pl.a), r.map(([u, z]) => [v.W - u, z]), .1, L.SCHROOT, GR); // its back, above the arcade
    if (v.W < 5) continue; for (const q of v.W > 15 ? [-2.4, -.8, .8, 2.4] : [-1.5, 0, 1.5]) { const u = v.W / 2 + q, z0 = g + z1 + (voor ? 1.35 : .05), zt = voor ? z0 + 1.95 : z0 + 2.7; if (![-.45, .45].every((e) => hoog(v.r, u + e) > zt + .1)) continue;
      slab(M, v.pl, u - .47, u + .47, g + z1 + .02, zt + .07, .1, CR, L.PLAIN, { nobot: true }); flat(M, v.pl, [[u - .4, z0], [u + .4, z0], [u + .4, zt], [u - .4, zt]], .115, voor ? L.S_RAAM : L.R_HOOG, voor ? [70, 78, 80] : CR); if (voor) flat(M, v.pl, [[u - .4, g + z1 + .06], [u + .4, g + z1 + .06], [u + .4, z0 - .07], [u - .4, z0 - .07]], .112, L.SCHROOT, GR); }
  }
  // arcade: ceiling, back wall 3.2 m deep, white square columns
  const W = front.W, D = 3.2, P = front.P, ba = P(0, 0, -D), bb = P(W, 0, -D); M.poly([P(0, g + z1, .02), P(0, g + z1, -D), P(W, g + z1, -D), P(W, g + z1, .02)], [[0, 0], [0, 1], [12, 1], [12, 0]], L.PLAIN, WT, { shade: .72 });
  wall(M, [ba[0], ba[1]], [bb[0], bb[1]], g - .4, g + z1, { layer: L.PLASTER, col: WT, g, rc: WT, holes: Array.from({ length: 12 }, (_, i) => ({ u: W * (i + .5) / 12, z: g + (i % 3 === 1 ? .05 : .55), w: i % 3 === 1 ? 1.9 : 2.5, h: i % 3 === 1 ? 2.4 : 1.9, p: i % 3 === 1 ? L.K_PUI : L.R_DRIE, pc: [92, 122, 112], d: .12 })) });
  for (const [u, k] of [[0, 1], [W, -1]]) { const a = P(u, 0, 0), c = P(u, 0, -D); wall(M, ...(k > 0 ? [[c[0], c[1]], [a[0], a[1]]] : [[a[0], a[1]], [c[0], c[1]]]).reverse(), g - .4, g + z1, { layer: L.PLASTER, col: WT, g }); }
  for (let i = 0; i <= 12; i++) { const u = max(.3, min(W - .3, W / 4 * (Math.floor(i / 3) + [0, .42, .58][i % 3]))); slab(M, front, u - .24, u + .24, g - .3, g + z1, 0, WT, L.PLAIN, { back: -.48, rug: true, notop: true }); slab(M, front, u - .27, u + .27, g - .3, g + .42, .03, PL, L.PLAIN, { back: -.51, rug: true }); }
  // the roof above the entrance: name in light tiles, balcony with glass behind it, small dormer
  const e = plane([7874.96, 2419.59], [7885.86, 2427.1]), ze = g + 3.8, S = (u, s, d = .05) => e.P(u, ze + s * .7071 + d * .7071, -s * .7071 + d * .7071), tw = textWidth('AUTOTRON', 1.65);
  letters(M, (a, c) => S(8.8 - tw / 2 + a, 8.3 + c, .06), 'AUTOTRON', 1.65, [226, 222, 208], { out: [e.n[0], e.n[1], 1] });
  const u0 = 4.9, u1 = 12.3; slab(M, e, u0, u1, ze + 1.2, ze + 2.4, -1.35, WT, L.PLAIN, { back: -1.55, rug: true }); M.poly([e.P(u0, ze + 2.05, -1.5), e.P(u1, ze + 2.05, -1.5), e.P(u1, ze + 2.05, -3.4), e.P(u0, ze + 2.05, -3.4)], [[0, 0], [3, 0], [3, 1], [0, 1]], L.SLABS, [168, 166, 160]);
  slab(M, e, u0, u1, ze + 2, ze + 4.9, -3.3, GR, L.PLAIN, { back: -5.4, nobot: true }); for (let i = 0; i < 4; i++) { const w = (u1 - u0) / 4, a = u0 + w * i + .1; flat(M, e, [[a, ze + 2.15], [a + w - .2, ze + 2.15], [a + w - .2, ze + 4.6], [a, ze + 4.6]], -3.28, L.K_RAAM, [208, 212, 204]); }
  slab(M, e, .1, 1.9, ze + 2.2, ze + 3.9, -2, GR, L.PLAIN, { back: -4.2, nobot: true }); flat(M, e, [[.25, ze + 2.4], [1.75, ze + 2.4], [1.75, ze + 3.7], [.25, ze + 3.7]], -1.98, L.R_TWEE, CR);
  // skylights and vents on the flat roof
  const T = kader(7861, 2481, 35), zd = g + 13.45; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const [x, y] = T(-15 + 15 * j + (i & 1 ? 4 : -4) , -29 + 11.6 * i); M.box(x, y, zd, 1.15, .7, .75, L.PLAIN, [224, 226, 224], { rot: T.rot, tl: L.PLAIN, tc: [198, 208, 212] }); }
  const T2 = kader(7920, 2572, 35); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const [x, y] = T2(-9 + 5.2 * j, 4 + 8.4 * i), z = dakhoogte(b, x, y); if (z > g + 5) M.box(x, y, z - .05, .8, 3.5, .4, L.PLAIN, [226, 228, 226], { rot: T2.rot, tl: L.PLAIN, tc: [206, 214, 216] }); }
}
const hoog = (r, u) => { let h = -99; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][0] > u) !== (r[j][0] > u)) h = max(h, r[i][1] + (u - r[i][0]) * (r[j][1] - r[i][1]) / (r[j][0] - r[i][0])); return h; };

/** Second hall: green steel sheet, dark flat roof, roller doors on the short side towards the main building. */
function hal2(M, api) { const g = 5.19, MU = [L.DAMWAND, [92, 122, 116]]; pand(M, api, { muur: MU, dak: DAKZ, gevels: [{ a: [7808.77, 2454.82], b: [7791.96, 2443.3], z0: g, o: op([6, 14], { z: .05, w: 4, h: 4.2, p: L.OVERHEAD, pc: [84, 104, 100], d: .12, rc: MU[1], deur: true }) }, { a: [7847.81, 2398.36], b: [7808.77, 2454.82], z0: g, o: [...op([8, 60], { z: .05, w: 3.6, h: 3.8, p: L.OVERHEAD, pc: [84, 104, 100], d: .12, rc: MU[1], deur: true }), ...op([22, 40], { z: .05, w: 1.05, h: 2.2, p: L.D_BERGING, pc: [70, 90, 86], d: .1, rc: MU[1], deur: true })] }] }); }

export default [
  { id: 'd8-autotron', naam: 'Autotron', soort: 'gebouw', bag: '0796100000204712', far: 'both', build: hoofd },
  { id: 'd8-autotron-hal2', naam: 'Hal Autotron', soort: 'gebouw', bag: '0796100000234060', far: 'both', build: hal2 },
];
void cone; void ngon; void kolom; void roof; void staaf; void vlaggenmast; void cos; void sin;
