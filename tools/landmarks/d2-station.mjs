// Station 's-Hertogenbosch: main building with open hall, slab roof and clock tower (1998), the superstructure of the passage over the tracks, the west
// entrance and the buildings beside the station. The platform roofs are in d2-perronkap.mjs.
// Measured: outlines (building register, BGT, ProRail transfer layers), heights (AHN). From photos: fronts, clock, glass, colours. Assumed: what the
// kiosks look like, the gallery to the lift in the hall. The floors, the steps of all stairs and what stops you up there come from the level code
// (tools/lib/niveaus.mjs): it reckons the passage floor at 14.0 m NAP, and the floor of the hall upstairs stands in its table FLOORS.
import { WALL } from '../../src/world/format.js';
import { OFF } from '../config.mjs';
import { L, plane, vlak, doos, balk, kolom, dak, plaat, schijf, prisma, rand, trek, trap, gevel, glas, hek, tidy, ccw, dist, mix, dim, PI, sin, cos, max, min, abs, round } from './d2-kit.mjs';

// ---- station grid: s = metres to the west along the passage, t = metres to the north along the platforms
const O = [-647.35, 122.35], p = [-.96962, .24462], q = [.24462, .96962];
export const XY = (s, t) => [O[0] + s * p[0] + t * q[0], O[1] + s * p[1] + t * q[1]];
export const P3 = (s, t, z) => [...XY(s, t), z], R4 = (s0, t0, s1, t1) => ccw([XY(s0, t0), XY(s1, t0), XY(s1, t1), XY(s0, t1)]);
export const VLOER = 14, PERRON = 7.72;
const staal = [118, 126, 130], staalD = [74, 80, 84], licht = [196, 200, 200], wit = [226, 228, 226], terra = [134, 82, 66], mint = [150, 196, 184], tegel = [176, 170, 160], rook = [92, 112, 118];
/** Walls that stand on a deck: the general collision only cuts what stands on the ground, so these are given with their height. (globalThis.__s is the list of the bake that is open while the landmarks are built.) */
const muren = (far, r, lo, hi, dicht = true) => { if (!far) r.forEach((a, i) => { if (!dicht && i === r.length - 1) return; const b = r[(i + 1) % r.length]; (globalThis.__s ??= []).push({ a: [a[0] - OFF.x, a[1] - OFF.y], b: [b[0] - OFF.x, b[1] - OFF.y], k: WALL.BUILDING, lo, hi }); }); };
/** Sides of an escalator that runs along t or s: dark glass with a black handrail. */
const roltrap = (M, a, b, za, zb) => { hek(M, [a, b], [za - .1, zb - .1], { h: 1.05, soort: 'glas', col: [34, 36, 38], pc: rook, stap: 99, onder: 0 }); };

// ==== main building: hall, tower, office slab
const HALDAK = [[-638.9, 94.2], [-614.7, 91.7], [-610.5, 130.9], [-608.7, 131.5], [-607, 132.7], [-605.9, 134.3], [-605.4, 136.1], [-605.4, 137.8], [-605.9, 139.5], [-606.8, 140.8], [-608.2, 142], [-609.2, 142.5], [-608.6, 148.2], [-624.8, 150], [-625.8, 146.2], [-629.8, 130.8], [-635.7, 108.5], [-638, 97.6]];
const KANTOOR = [[-656.8, 85.2], [-642.3, 81.7], [-638, 97.6], [-635.7, 108.5], [-629.8, 130.8], [-625.8, 146.2], [-624.1, 152.6], [-622.3, 159.7], [-637.1, 163.5], [-646.1, 111.4], [-649.9, 112.4]], TOREN = [-611.25, 136.9];
function hoofdgebouw(M, api) {
  const { far } = api, g = 6.45, top = 24.9, hal = 17.68, onder = hal - .95;
  // office slab: terracotta panels, pairs of small windows, pale edge and thin pale lines
  const wand = [L.SLABS, terra], raam = { g, kroon: .75, muur: wand, far, vak: 4.2, h: 3.55, raam: () => [-.95, .95].map((du) => ({ du, w: 1.15, h: 1.45, z: 1.15, d: .14, pc: [58, 60, 64] })) };
  const seg = (a, b, z0, z1 = top, o = {}) => { const pl = gevel(M, a, b, z0, z1, { ...raam, ...o }); if (!far && z1 > 20) { const n = max(1, round(pl.W / 8.4)); for (let i = 0; i <= n; i++) vlak(M, pl, max(0, pl.W * i / n - .06), min(pl.W, pl.W * i / n + .06), max(z0, hal), z1, .04, L.PLAIN, [206, 206, 200]); } return pl; };
  const [k0, k1, k2, k3, k4, k5, k6, k7, k8, k9, k10] = KANTOOR;
  seg(k0, k1, g - .3); seg(k1, k2, g - .3); seg(k2, k3, hal); seg(k3, k4, hal); seg(k4, k5, hal); seg(k5, k6, g - .3); seg(k6, k7, g - .3); seg(k7, k8, g - .3); seg(k10, k0, g - .3); seg(k9, k10, g - .3); seg(k8, k9, 18.4);
  { // west side along platform 1, with the opening of the passage in it
    const a = k8, b = k9, pl = plane(a, b), u = (t) => (XY(-2.8, t)[1] - a[1]) / (b[1] - a[1]) * pl.W, u0 = u(8.1), u1 = u(-8.1); for (const [c, d] of [[0, u0], [u1, pl.W]]) if (d - c > .5) gevel(M, pl.Q(c), pl.Q(d), g - .3, 18.4, { ...raam, h: 3.9 }); vlak(M, pl, u0, u1, g - .3, VLOER - .9, 0, ...wand); if (far) vlak(M, pl, u0, u1, VLOER, 18.4, 0, L.PLAIN, [60, 64, 68]); }
  plaat(M, KANTOOR, top - .02, L.FLATROOF, [92, 92, 94]); rand(M, KANTOOR, top + .28, { uit: .22, h: .62, b: .5, col: [206, 206, 200] });
  schijf(M, HALDAK, onder, hal, { top: [L.FLATROOF, [96, 96, 98]], onder: [L.PLAIN, [212, 214, 212]], rand: [L.PLAIN, [198, 202, 204]], shade: 1 }); plaat(M, ccw(HALDAK), onder - .01, L.BOARDS, [214, 214, 208], { up: false, shade: 1.45 }); // slab roof of the hall
  const T = ([x, y], r, z0, z1, n, l, c, o) => M.frustum(x, y, z0, r, z1, o?.r1 ?? r, n, l, c, { s: 1 / (o?.m ?? 2.4), ...o });
  { // clock tower: three steel rings, open crown with spokes, disc and mast
    const n = far ? 10 : 24, zil = [176, 178, 180], [x, y] = TOREN; T(TOREN, 4.2, hal, 30.2, n, L.PLAIN, zil, { rot: .1 });
    if (far) { M.frustum(x, y, 30.2, 4.2, 30.9, 2.6, 8, L.PLAIN, zil, { cap: true }); M.box(x, y, 30.5, .12, .12, 8.2, L.PLAIN, zil); }
    else {
      for (const z of [22, 25.95]) T(TOREN, 4.24, z, z + .22, n, L.PLAIN, [54, 58, 62]); for (let k = 0; k < n; k++) { const a = k * 2 * PI / n + .1, c = [x + 4.22 * cos(a), y + 4.22 * sin(a)], w = [-.03 * sin(a), .03 * cos(a)]; M.poly([[c[0] - w[0], c[1] - w[1], hal], [c[0] + w[0], c[1] + w[1], hal], [c[0] + w[0], c[1] + w[1], 30.2], [c[0] - w[0], c[1] - w[1], 30.2]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [128, 132, 136]); }
      T(TOREN, 4.36, 29.95, 30.35, n, L.PLAIN, [206, 208, 208]); M.frustum(x, y, 30.35, 4.36, 30.36, 3.95, n, L.PLAIN, [206, 208, 208]); M.poly(Array.from({ length: n }, (_, k) => [x + 3.95 * cos(k * 2 * PI / n), y + 3.95 * sin(k * 2 * PI / n), 28.1]), Array(n).fill([0, 0]), L.PLAIN, [70, 74, 78]);
      for (let k = 0; k < 6; k++) { const a = k * PI / 3 + .2; balk(M, [x + .3 * cos(a), y + .3 * sin(a), 30.2], [x + 4 * cos(a), y + 4 * sin(a), 30.2], .22, .3, L.PLAIN, [214, 216, 216]); }
      T(TOREN, 2.1, 28.1, 31.4, 12, L.D2_LAMEL, [150, 154, 158], { m: 2 }); M.frustum(x, y, 31.2, 2.2, 31.45, 2.75, 16, L.PLAIN, [168, 172, 174]); M.frustum(x, y, 31.45, 2.75, 31.95, 2.75, 16, L.PLAIN, [196, 198, 200], { cap: true }); M.frustum(x, y, 31.95, .14, 38.7, .07, 6, L.PLAIN, [206, 208, 210], { cap: true });
      for (const a of [-.1, -.1 + PI / 2, -.1 + PI, -.1 - PI / 2]) { const c = [x + 4.42 * cos(a), y + 4.42 * sin(a)], pl = plane([c[0] + 2 * sin(a), c[1] - 2 * cos(a)], [c[0] - 2 * sin(a), c[1] + 2 * cos(a)]); klok(M, pl, pl.W / 2, 26.5, 1.65); }
    } }
  if (far) { const f = plane([-618.8, 95.6], [-615.4, 129.3]); vlak(M, f, 0, 11, g, onder, 0, L.D2_LAMEL, [120, 124, 128]); vlak(M, f, 11, f.W, 9.6, onder, 0, L.D2_GLAS, staal, { uv: [4, 1.2] }); prisma(M, [[-638, 97.6], [-618.8, 95.6], [-617.6, 106.5], [-635.7, 108.5]], g, onder, L.D2_LAMEL, [120, 124, 128]); prisma(M, [[-629.8, 130.8], [-615.4, 129.3], [-613.7, 144.9], [-625.8, 146.2]], g, onder, L.D2_GLAS, staal); return; }
  // tower below the roof: glazed shop, ring canopy, louvred drum
  T(TOREN, 4.1, g - .3, 12.2, 20, L.D2_GLAS, staal, { m: 5.2 }); for (let k = 0; k < 8; k++) T(TOREN, 4.7, 12.4 + k * .52, 12.68 + k * .52, 16, L.PLAIN, [150, 154, 156]); T(TOREN, 4.3, 12.2, onder, 16, L.PLAIN, [66, 70, 74]);
  { const [x, y] = TOREN, n = 24; M.frustum(x, y, 9.02, 6.2, 9.3, 6.2, n, L.PLAIN, [198, 202, 204]); M.frustum(x, y, 9.3, 6.2, 9.34, 4, n, L.PLAIN, [150, 152, 154]); M.frustum(x, y, 9, 4, 9.02, 6.2, n, L.PLAIN, [140, 144, 146], { shade: .7 }); }
  // south block: glass behind a screen of louvres
  const Z = [[-638, 97.6], [-618.8, 95.6], [-617.6, 106.5], [-635.7, 108.5]]; for (const [a, b, c] of [[Z[0], Z[1], 1], [Z[1], Z[2], 1], [Z[2], Z[3], 0]]) { const pl = plane(a, b); glas(M, pl, 0, pl.W, g - .2, 9.6, { vak: 1.8, rij: 3.4, col: staalD }); vlak(M, pl, 0, pl.W, 9.6, 10.3, 0, L.PLAIN, [176, 178, 178]); vlak(M, pl, 0, pl.W, 10.3, onder, 0, L.D2_GLAS, staal, { uv: [pl.W / 6, 1.2] }); if (c) { for (let k = 0; k < 9; k++) doos(M, pl, -.5, pl.W + (b === Z[1] ? .5 : 0), 10.45 + k * .72, 10.7 + k * .72, .75, L.PLAIN, [128, 130, 132], { b: .5 }); for (let u = 1; u < pl.W; u += 3.4) doos(M, pl, u - .06, u + .06, g, onder, .5, L.PLAIN, staalD, { top: false, bot: false }); } }
  // north block next to the tower: glass below, offices above
  const N = [[-629.8, 130.8], [-615.4, 129.3], [-614.6, 136.9], [-613.7, 144.9], [-625.8, 146.2]]; for (let i = 0; i < 4; i++) { const pl = plane(N[i], N[i + 1]); glas(M, pl, 0, pl.W, g - .2, 12.4, { vak: 1.7, rij: 2.9, col: staal }); vlak(M, pl, 0, pl.W, 12.4, 12.95, 0, L.PLAIN, [150, 152, 152]); gevel(M, N[i], N[i + 1], 12.95, onder, { muur: wand, h: 3.7, vak: 2.6, raam: { w: 1.5, h: 1.5, z: 1.2, d: .14, pc: [58, 60, 64] } }); }
  // coloured glass over the open entrance (orange, blue and clear fields, seen on photos), canopy below it
  { const pl = plane([-617.45, 106.5], [-615.4, 129.3]), n = 15, m = 4, z0 = 9.75, z1 = 15.95, u1 = 18.4, w = u1 / n, h = (z1 - z0) / m, blauw = [[42, 92, 128], [30, 70, 116], [58, 120, 150], [40, 62, 140]], oranje = [[176, 84, 44], [156, 72, 40]];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const r = (i * 7 + j * 5) % 4, or = i < 1 || (j === 3 && i < 9 - (i % 3)) || (i > 11 && j > 1 && i + j > 14); if (!or && (i * 5 + j * 3) % 7 === 0) continue; vlak(M, pl, i * w, (i + 1) * w, z0 + j * h, z0 + (j + 1) * h, 0, L.PLAIN, or ? oranje[r & 1] : blauw[r], { two: true, shade: .9 }); }
    glas(M, pl, 0, u1, z0, z1, { nu: n, nv: m, col: [150, 156, 160], dicht: false, dik: .09, diep: .12 }); doos(M, pl, -1, u1 + 8, z1, z1 + .35, .2, L.PLAIN, [130, 134, 138], { b: -.2 }); doos(M, pl, -2.2, pl.W + .4, 9.05, 9.3, 2.7, L.PLAIN, [150, 154, 156], { b: -.6 }); doos(M, pl, 0, pl.W, 9.3, 9.75, .1, L.PLAIN, [96, 100, 104], { b: -.15 });
    for (const u of [0, 6.1, 12.2, 18.4]) kolom(M, ...pl.Q(u, -.25), g - .2, 16.6, .16, [70, 104, 132], { n: 8 });
    const e = plane([-614.95, 91.72], [-610.75, 130.9]), W = 27, u0 = 5.2; for (const z of [18.2, 20.1]) balk(M, e.P(u0, z, -.9), e.P(u0 + W, z, -.9), .12, .12, L.PLAIN, [130, 134, 138]); for (let i = 0; i <= 9; i++) balk(M, e.P(u0 + W * i / 9, hal, -.9), e.P(u0 + W * i / 9, 20.1, -.9), .1, .1, L.PLAIN, [130, 134, 138]); letters(M, e, u0 + 1, 18.3, 1.7, "'s-Hertogenbosch", -.72); }
  { // glass roof over the stairs
    const r = [[-635.1, 107.6], [-624.4, 104.8], [-619.9, 122.4], [-630.4, 125.2]], z = (x) => 19.15 - (x + 635.1) * .012, pts = r.map((c) => [...c, z(c[0])]); for (let k = 0; k < 5; k++) dak(M, [mix(pts[0], pts[3], k / 5), mix(pts[1], pts[2], k / 5), mix(pts[1], pts[2], (k + 1) / 5), mix(pts[0], pts[3], (k + 1) / 5)], L.PLAIN, dim(mint, k & 1 ? 1 : .96)); prisma(M, r, hal, 19, L.PLAIN, [140, 158, 154]); }
  { const c = [-632.4, 101.6]; M.frustum(...c, hal, 3.4, 19.6, 3.4, 16, L.D2_LAMEL, [132, 134, 134], { s: .5, cap: true }); }
  for (const [x, y, a, b, h] of [[-632, 152.6, 3.4, 2.4, 2.75], [-643.8, 104.8, 1.5, 1.8, 2.7]]) M.box(x, y, top, a, b, h, L.D2_LAMEL, [150, 152, 152], { rot: .24, tl: L.FLATROOF, tc: [120, 120, 120] });
  // hall inside: upper floor with railings, lift, wall below the floor with shops; stairs and escalators are steps of the level code between glass sides
  const V = [XY(-1.4, -7.7), XY(-1.4, 11.2), XY(-14.9, 11.2), XY(-14.9, 7.1), XY(-19.4, 7.1), XY(-19.4, 2.2), XY(-27.5, 2.2), XY(-27.5, -2.2), XY(-19.4, -2.2), XY(-14.9, -2.2), XY(-14.9, -7.7)];
  schijf(M, V, VLOER - .45, VLOER + .035, { top: [L.SLABS, tegel], onder: [L.PLAIN, [150, 152, 152]], rand: [L.PLAIN, staal] }); const lichtHek = { soort: 'glas', col: licht, pc: [140, 158, 160] };
  hek(M, [XY(-14.9, -7.7), XY(-14.9, -2.2), XY(-27.5, -2.2), XY(-27.5, -1.3)], VLOER, lichtHek); hek(M, [XY(-27.5, 1.1), XY(-27.5, 2.2), XY(-19.4, 2.2), XY(-19.4, 3.25)], VLOER, lichtHek); lift(M, -30.5, -1.3, -27.5, 1.1, g, 16.6); muren(far, R4(-27.5, -1.3, -27.6, 1.1), 13.5, 17);
  for (const t of [7.25, 10.85]) hek(M, [XY(-30.4, t), XY(-14.9, t)], [g, VLOER], lichtHek); for (const t of [3.35, 5.2, 7.05]) roltrap(M, XY(-36.4, t), XY(-19.4, t), g, VLOER);
  const ach = plane(XY(-14.8, -10.3), XY(-14.8, 12.4)); vlak(M, ach, 0, ach.W, g - .2, 10.2, 0, L.SHOP, [92, 98, 104], { uv: [5, 1] }); vlak(M, ach, 0, ach.W, 10.2, VLOER - .4, 0, L.PLAIN, [186, 184, 176]); vlak(M, ach, 0, 2.6, VLOER - .4, onder, 0, L.SLABS, terra); vlak(M, ach, 21.6, ach.W, VLOER - .4, onder, 0, L.SLABS, terra); vlak(M, ach, 2.6, 21.6, 16.7, 18, 0, L.PLAIN, [170, 172, 172]);
  // passage through the building
  plaat(M, R4(-14.9, -7.7, -1.4, 11.2), 17, L.BOARDS, [206, 206, 200], { up: false, shade: 1.5 }); for (const t of [-7.7, 11.2]) muren(far, [XY(-1.4, t), XY(-14.9, t)], 13.6, 17, false);
  for (const [a, b] of [[XY(-1.4, 11.2), XY(-14.9, 11.2)], [XY(-14.9, -7.7), XY(-1.4, -7.7)]]) { const pl = plane(b, a); vlak(M, pl, 0, pl.W, VLOER, VLOER + 2.6, 0, L.SHOP, [70, 74, 78], { uv: [3, 1], two: true }); vlak(M, pl, 0, pl.W, VLOER + 2.6, 17, 0, L.PLAIN, [186, 184, 176], { two: true }); } doos(M, plane(XY(-1.4, 7.6), XY(-1.4, 11.2)), 0, 3.6, VLOER - .4, 17, .1, L.SLABS, terra, { b: -.1 }); muren(far, [XY(-1.4, 7.6), XY(-1.4, 11.2)], 13.6, 17, false);
}
/** White station clock with black marks on a wall plane, centre (u, z), radius r. */
function klok(M, pl, u, z, r) { const n = 20, C = (R, d, c) => M.poly(Array.from({ length: n }, (_, i) => pl.P(u + R * cos(i * 2 * PI / n), z + R * sin(i * 2 * PI / n), d)), Array(n).fill([0, 0]), L.PLAIN, c); C(r, 0, [120, 122, 124]); C(r * .93, .05, [236, 234, 222]); const S = (a, r0, r1, w, d) => { const f = (R, k) => pl.P(u + R * sin(a) + k * w * cos(a), z + R * cos(a) - k * w * sin(a), d); M.poly([f(r0, -1), f(r0, 1), f(r1, 1), f(r1, -1)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [30, 32, 34], { two: true }); }; for (let i = 0; i < 12; i++) S(i * PI / 6, r * .72, r * .86, i % 3 ? .035 : .07, .08); S(PI * 1.72, -r * .12, r * .5, .07, .1); S(PI * .3, -r * .14, r * .74, .05, .12); }
// strokes of the few letters that are needed, on a 4 x 6 grid
const LET = { "'": [[1, 6, 1, 4.6]], s: [[3, 3.6, 1, 4], [1, 4, 0, 3.2], [0, 3.2, 3, 1.2], [3, 1.2, 2, 0], [2, 0, 0, .4]], '-': [[.5, 2.2, 2.5, 2.2]], H: [[0, 0, 0, 6], [3.4, 0, 3.4, 6], [0, 3, 3.4, 3]], e: [[0, 2, 3, 2], [3, 2, 2.6, 3.8], [2.6, 3.8, .6, 3.9], [.6, 3.9, 0, 2], [0, 2, .6, .1], [.6, .1, 3, .3]], r: [[0, 0, 0, 4], [0, 2.8, 1.8, 4]], t: [[1, 5.4, 1, .4], [1, .4, 2.2, 0], [0, 4, 2.2, 4]], o: [[0, 2, .7, 3.9], [.7, 3.9, 2.4, 3.9], [2.4, 3.9, 3.1, 2], [3.1, 2, 2.4, .1], [2.4, .1, .7, .1], [.7, .1, 0, 2]], g: [[3, 4, 3, -1.2], [3, -1.2, .4, -1.5], [3, 3.6, .8, 3.9], [.8, 3.9, 0, 2], [0, 2, .8, .1], [.8, .1, 3, .6]], n: [[0, 0, 0, 4], [0, 3, 2, 4], [2, 4, 3, 3], [3, 3, 3, 0]], b: [[0, 6, 0, 0], [0, .4, 2.2, .1], [2.2, .1, 3.1, 2], [3.1, 2, 2.2, 3.9], [2.2, 3.9, 0, 3.4]], c: [[3, 3.6, 1, 3.9], [1, 3.9, 0, 2], [0, 2, 1, .1], [1, .1, 3, .4]], h: [[0, 0, 0, 6], [0, 3, 2, 4], [2, 4, 3, 3], [3, 3, 3, 0]] };
/** Loose white letters standing on a frame (name of the station). */
function letters(M, pl, u, z, h, text, d) { const k = h / 6; for (const c of text) { const l = LET[c]; if (!l) { u += 2 * k; continue; } for (const [a, b, e, f] of l) { const x = e - a, y = f - b, w = Math.hypot(x, y), n = [-y / w * .42, x / w * .42], v = [x / w * .36, y / w * .36], P = (i, j, s) => pl.P(u + (i ? e + v[0] : a - v[0]) * k + n[0] * s * k, z + (i ? f + v[1] : b - v[1]) * k + n[1] * s * k, d + j); for (const j of [0]) M.poly([P(0, j, -1), P(1, j, -1), P(1, j, 1), P(0, j, 1)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [236, 238, 238], { two: true }); } u += (c === "'" ? 1.8 : c === '-' ? 3.4 : c === 't' || c === 'r' ? 3.2 : 4.4) * k; } }
/** Lift shaft of steel and glass, from z0 to z1. */
function lift(M, s0, t0, s1, t1, z0, z1) { const r = R4(s0, t0, s1, t1); for (let i = 0; i < 4; i++) { const pl = plane(r[i], r[(i + 1) % 4]); vlak(M, pl, 0, pl.W, z0 - .2, z1, 0, L.D2_RUIT, [104, 124, 130], { uv: [2, max(2, round((z1 - z0) / 2.4))] }); for (const u of [.09, pl.W - .09]) doos(M, pl, u - .09, u + .09, z0 - .2, z1, .05, L.PLAIN, staalD, { ends: true, top: false, bot: false }); doos(M, pl, 0, pl.W, z1 - .3, z1, .06, L.PLAIN, staalD, { bot: false }); } plaat(M, r, z1, L.PLAIN, [140, 144, 146]); }

// ==== passage over the tracks. Openings of the stairs and kiosks: [s0, s1, t0, t1]
// openings in the glass sides: [s from, s to] on the south side (0) and the north side (1)
const OPEN = [[[20.2, 24.2], [45.4, 52.1], [74.3, 78.3]], [[18.2, 21.3], [45.4, 52.1], [73.9, 78]]];
// the stairs down from the middle strip; those of platform 3/4 (s 40..47) are left out: the general floor is closed there, platform 3/4 has its escalators
const GATEN = [[15.2, 21.4, -2.1, 1.1], [69.6, 75.4, -2.4, 1.2]], KIOSK = [[-2.9, 10.2, [122, 58, 48]], [29.8, 34.6, [58, 88, 72]], [55.9, 65, [66, 74, 88]], [83.8, 96.9, [132, 104, 60]], [106.9, 111.9, [54, 58, 62]]];
function passage(M, api) {
  const { far } = api, z0 = VLOER, W = 8.05, S0 = -2.9, S1 = 117, zij = (t) => { const a = XY(S0, t), b = XY(S1, t); return t > 0 ? plane(b, a) : plane(a, b); };
  // roof: pale standing seam, glazed ridge (outline and heights measured)
  const A = XY(S0, 0), B = XY(S1, 0), naad = [184, 188, 190]; trek(M, A, B, [[8.3, 18.35], [2.1, 19.2]], L.LEAD, naad); trek(M, A, B, [[-2.1, 19.2], [-8.3, 18.35]], L.LEAD, naad); const E = XY(128.3, 0), A2 = XY(4.7, 0); trek(M, A2, E, [[2.1, 19.1], [2.1, 19.9], [0, 20.05], [-2.1, 19.9], [-2.1, 19.1]], L.D2_GLAS, [150, 158, 160], { uv: [40, 3] });
  if (far) { for (const t of [W, -W]) { const pl = zij(t); vlak(M, pl, 0, pl.W, z0 - .9, z0 + .3, .3, L.PLAIN, staal); vlak(M, pl, 0, pl.W, z0 + .3, 18.4, 0, L.D2_GLAS, staal, { uv: [21, 1] }); } plaat(M, R4(S0, -W, S1, W), z0 - .9, L.PLAIN, [120, 122, 122], { up: false }); return; }
  trek(M, A, B, [[8.3, 18.13], [8.3, 18.35]], L.PLAIN, licht); trek(M, A, B, [[-8.3, 18.35], [-8.3, 18.13]], L.PLAIN, licht); trek(M, A, B, [[8.3, 18.15], [2.1, 19]], L.BOARDS, [206, 208, 204], { flip: true, shade: .9 }); trek(M, A, B, [[-2.1, 19], [-8.3, 18.15]], L.BOARDS, [206, 208, 204], { flip: true, shade: .9 }); trek(M, A2, E, [[2.1, 19.85], [0, 20], [-2.1, 19.85]], L.D2_GLAS, [190, 200, 204], { flip: true, uv: [40, 2], shade: 1 });
  // floor of pale tiles, its underside, sides and railings of the stair openings
  const gaten = GATEN.map(([a, b, c, d]) => R4(a, c, b, d)); plaat(M, R4(S0, -W, S1, W), z0 + .035, L.SLABS, tegel, { holes: gaten }); /* the general floor lies 2 cm above 14.0 in places */ plaat(M, R4(S0, -W, S1, W), z0 - .5, L.SHUTTER, [150, 154, 156], { up: false, holes: [...gaten, R4(100.9, -2.3, 105.5, 2.6)] });
  for (const [a, b, c, d] of GATEN) { const r = R4(a, c, b, d); for (let i = 0; i < 4; i++) vlak(M, plane(r[(i + 1) % 4], r[i]), 0, dist(r[i], r[(i + 1) % 4]), z0 - .5, z0, 0, L.PLAIN, staal, {}); hek(M, [XY(a, c), XY(b, c), XY(b, d), XY(a, d)], z0, { soort: 'glas', col: licht }); }
  for (const t of [W, -W]) { const pl = zij(t), n = 21, w = pl.W / n, sVan = (u) => t > 0 ? S1 - u : S0 + u, open = OPEN[+(t > 0)], gat = (u0, u1) => { const s = sVan((u0 + u1) / 2); return open.some(([a, b]) => s > a && s < b); }, raakt = (u0, u1) => { const a = min(sVan(u0), sVan(u1)), b = max(sVan(u0), sVan(u1)); return open.some(([c, d]) => min(b, d) - max(a, c) > .4); }, vrij = [S0, ...open.flat(), S1];
    doos(M, pl, 0, pl.W, z0 - .95, z0 + .04, .34, L.PLAIN, staal, { b: -.1 }); vlak(M, pl, 0, pl.W, z0 - 1.05, z0 - .95, .5, L.PLAIN, staalD); doos(M, pl, 0, pl.W, 17.95, 18.2, .2, L.PLAIN, staal, { b: -.2 });
    for (let i = 0; i < n * 3; i++) { const u = i * w / 3, u2 = u + w / 3; if (gat(u, u2)) continue; vlak(M, pl, u, u2, z0, z0 + .42, .05, L.PLAIN, [150, 156, 158], { two: true }); if (i % 3) doos(M, pl, u - .03, u + .03, z0 + .4, 18, .06, L.PLAIN, licht, { b: -.02, top: false, bot: false }); }
    for (const z of [z0 + 1.05, z0 + 2.6]) for (let k = 0; k < vrij.length; k += 2) { balk(M, pl.P(t > 0 ? S1 - vrij[k] : vrij[k] - S0, z, .03), pl.P(t > 0 ? S1 - vrij[k + 1] : vrij[k + 1] - S0, z, .03), .07, .07, L.PLAIN, licht); }
    for (let i = 0; i <= n; i++) { balk(M, pl.P(i * w, z0 - .1, -.28), pl.P(i * w, 18.1, -.28), .24, .24, L.PLAIN, staal); if (i < n && !raakt(i * w, i * w + w)) balk(M, i & 1 ? pl.P(i * w, 18, -.28) : pl.P(i * w, z0, -.28), i & 1 ? pl.P(i * w + w, z0, -.28) : pl.P(i * w + w, 18, -.28), .15, .15, L.PLAIN, staal); } }
  for (const [a, b, c, d] of [[20.3, 24.1, -10.9, -8.05], [74.4, 78.2, -13.5, -8.05], [74.2, 77.8, 8.05, 14.7]]) { schijf(M, R4(a, c, b, d), z0 - .45, z0 + .035, { top: [L.SLABS, tegel], onder: [L.PLAIN, [150, 152, 152]], rand: [L.PLAIN, staal] }); for (const s of [a, b]) hek(M, [XY(s, c), XY(s, d)], z0, { soort: 'glas', col: licht }); } // landings in front of the escalators of platforms 1 and 6/7
  for (let i = 0; i <= 21; i++) { const s = S0 + (S1 - S0) * i / 21; for (const k of [1, -1]) balk(M, P3(s, k * 7.7, 17.85), P3(s, k * 2.1, 18.75), .16, .26, L.PLAIN, licht); balk(M, P3(s, 2.1, 18.75), P3(s, -2.1, 18.75), .14, .22, L.PLAIN, licht); } // roof frames
  for (const t of [4.8, -5.4]) balk(M, P3(0, t, 17.75), P3(S1, t, 17.75), .22, .08, L.PLAIN, [255, 252, 236], { shade: 1 }); // light lines
  for (const s of [2.5, 34.5, 60.5, 87, 113]) for (const t of [5, -5]) { M.box(...XY(s, t), 5.6, .5, .5, 1.3, L.CONCRETE, [150, 148, 142], { rot: -.247 }); for (const d of [-2.6, 2.6]) balk(M, P3(s, t, 6.8), P3(s + d, t, z0 - .9), .34, .34, L.PLAIN, staal); } // V-shaped steel legs between the tracks (seen on a photo)
  // kiosks in the middle strip, between the stair openings
  for (const [a, b, c] of KIOSK) { const r = R4(a, -3.15, b, 1.95); muren(far, r, z0 - .3, z0 + 3); r.forEach((v, i) => { const pl = plane(v, r[(i + 1) % 4]), n = max(1, round(pl.W / 3.2)); vlak(M, pl, 0, pl.W, z0, z0 + 2.55, 0, i & 1 ? L.SHOP_DOOR : L.SHOP, dim(c, .8), { uv: [n, 1] }); doos(M, pl, 0, pl.W, z0 + 2.55, z0 + 3.05, .18, L.PLAIN, c, { b: -.1 }); }); plaat(M, r, z0 + 3.04, L.PLAIN, [96, 98, 100]); }
  { const r = R4(100.9, -2.3, 105.5, 2.6); muren(far, r, z0 - .3, z0 + 3); prisma(M, r, 5.1, z0 + 2.8, L.D2_LAMEL, [150, 154, 156], { kap: [L.PLAIN, [110, 114, 116]] }); } // closed shaft around the service stairs (the register knows the stairs, the walls are assumed)
  // glass sides of the stairs and escalators below: [s of the two sides, t from, t to]
  const S = { soort: 'glas', col: licht, pc: [140, 158, 160] }; for (const [s, a, b] of [[20.5, -24.2, -10.8], [22.1, -24.2, -10.8], [45.7, -23.3, -7.7], [47.5, -23.3, -7.7], [50.1, -23.3, -7.7], [51.9, -23.3, -7.7], [45.6, 21.7, 7.7], [47.4, 21.7, 7.7], [50.1, 21.7, 7.7], [51.9, 21.7, 7.7]]) roltrap(M, XY(s, a), XY(s, b), PERRON, z0);
  for (const [s0, s1, zl] of [[21.4, 23.9, 10.75], [75.4, 78.4, 10.85]]) for (const s of [s0, s1]) { hek(M, [XY(s, 7.9), XY(s, 2.1)], [PERRON, zl], S); hek(M, [XY(s, -8.9), XY(s, -3.1)], [PERRON, zl], S); }
}
/** Lift shafts on the platforms, each with a bridge to the passage. */
function liften(M, { far }) { for (const [s0, s1, t0, t1] of [[18.5, 21, 10.5, 13.4], [47.4, 50.1, 10.5, 13.6]]) { lift(M, s0, t0, s1, t1, PERRON, 17); if (far) continue; schijf(M, R4(s0, 8, s1, t0), VLOER - .3, VLOER + .035, { top: [L.SLABS, tegel], onder: [L.PLAIN, [150, 152, 152]], rand: [L.PLAIN, staal] }); for (const s of [s0, s1]) hek(M, [XY(s, 8), XY(s, t0)], VLOER, { soort: 'glas', col: licht }); } }

// ==== west entrance: glass roof over stairs and escalators, lift, canopy over the bicycles
function west(M, api) {
  const { far } = api, z0 = VLOER, g = 5.62, col = staal, dakS = [[119.2, 18.35], [135.3, 9.1]]; // the roof line is measured
  const G = (t0, t1) => { const n = far ? 1 : 10; for (let k = 0; k < n; k++) { const a = mix(dakS[0], dakS[1], k / n), b = mix(dakS[0], dakS[1], (k + 1) / n); dak(M, [P3(a[0], t0, a[1]), P3(b[0], t0, b[1]), P3(b[0], t1, b[1]), P3(a[0], t1, a[1])], L.D2_GLAS, [150, 160, 164], { two: true }); } }; G(1.1, 7.6);
  if (far) { prisma(M, R4(117, -2.1, 128.3, 1.3), g, 19, L.D2_GLAS, staal, { kap: [L.PLAIN, licht] }); schijf(M, R4(117.7, 10.2, 135.2, 38.9), 8.6, 8.85, { top: [L.LEAD, [170, 174, 176]] }); return; }
  for (const t of [1.1, 4.35, 7.6]) balk(M, P3(119.2, t, 18.2), P3(135.3, t, 8.95), .16, .3, L.PLAIN, col); for (let k = 0; k <= 5; k++) { const [s, z] = mix(dakS[0], dakS[1], k / 5); balk(M, P3(s, 1.1, z - .1), P3(s, 7.6, z - .1), .12, .16, L.PLAIN, col); for (const t of [1.1, 7.6]) balk(M, P3(s, t, k ? max(g - .2, z0 - (s - 117) * .41) : z0 - .4), P3(s, t, z - .1), .14, .14, L.PLAIN, col); }
  for (const t of [1.35, 3.1]) roltrap(M, XY(137.4, t), XY(117, t), g, z0); for (const t of [5.6, 7.3]) roltrap(M, XY(137.4, t), XY(117, t), g, z0);
  trap(M, XY(137.3, 7.5), XY(137.3, 1.2), XY(117, 7.5), XY(117, 1.2), g, z0 - .02, { layer: L.CONCRETE, col: [150, 150, 146], n: 48 }); // steps between and below the escalators
  lift(M, 124.4, -1.2, 127.4, 1.1, g, 18.9); for (const [s, t] of [[128, 1.9], [128, -1.9], [118, -1.9]]) kolom(M, ...XY(s, t), g - .3, 19.3, .14, col, { n: 8 }); for (const t of [-1.95, 1.95]) balk(M, P3(117, t, 19.2), P3(128.3, t, 19.2), .14, .3, L.PLAIN, col);
  { const pl = plane(XY(117, -8), XY(117, -2.1)); glas(M, pl, 0, pl.W, z0, 18.3, { vak: 1.4, rij: 1.3, col: licht, dicht: false }); balk(M, P3(117, 7.6, 18.2), P3(117, 1.3, 18.2), .2, .3, L.PLAIN, col); hek(M, [XY(117, -2.1), XY(124.3, -2.1)], z0, { soort: 'glas', col: licht }); hek(M, [XY(119.6, 1.1), XY(124.3, 1.1)], z0, { soort: 'glas', col: licht }); }
  // canopy over the bicycle racks: pale metal on two rows of columns
  for (const [a, b] of [[10.2, 20.3], [20.8, 28.3], [28.8, 38.9]]) { schijf(M, R4(117.7, a, 135.2, b), 8.6, 8.85, { top: [L.LEAD, [170, 174, 176]], onder: [L.PLAIN, [190, 192, 190]], rand: [L.PLAIN, licht] }); } for (const s of [121.5, 131.4]) for (const t of [12, 18.4, 24.5, 30.6, 37]) kolom(M, ...XY(s, t), g - .4, 8.62, .1, staalD, { n: 6 });
}
function westRond(M) { const r = [[139.2, 48.1], [137.3, 47.4], [135.3, 47.2], [133.5, 47.3], [131.6, 47.9], [133, 51.5], [137.9, 51.6]].map((v) => XY(...v)); schijf(M, r, 8.5, 8.75, { top: [L.PLAIN, [170, 172, 170]], onder: [L.PLAIN, [180, 180, 176]] }); for (const [s, t] of [[134, 50.6], [137, 50.6]]) kolom(M, ...XY(s, t), 5.4, 8.5, .09, staalD, { n: 6 }); }

// ==== "Semaphore", offices next to the station (1996): brick over a two-storey plinth of piers and glass, pale bands, yellow top floor
function semaphore(M, api) {
  const { far } = api, g = 6.45, z1 = 11.95, z2 = 20.9, z3 = 24.85, R = [[-622.3, 159.7], [-618.9, 172.9], [-594.3, 166.7], [-566.5, 159.7], [-565.1, 159.6], [-562.7, 174.9], [-592.3, 182.1], [-630, 191.7], [-637.1, 163.5]], rood = [170, 78, 58], oker = [204, 142, 78], band = [206, 202, 190], gr = [124, 122, 116];
  R.forEach((a, i) => { const b = R[(i + 1) % R.length], pl = plane(a, b), W = pl.W; if (W < 2) { vlak(M, pl, 0, W, g - .4, z3, 0, L.BRICK, rood, { g }); return; } const n = max(1, round(W / 6.3)), w = W / n;
    if (far) { vlak(M, pl, 0, W, g - .4, z2, 0, L.BRICK, rood); vlak(M, pl, 0, W, z2, z3, 0, L.PLAIN, oker); for (const z of [12.9, 16.3, 21.6]) vlak(M, pl, 0, W, z, z + 1.8, .1, L.D2_RUIT, [60, 74, 72], { uv: [n * 3, 1] }); vlak(M, pl, 0, W, g, 11, .1, L.D2_GLAS, [60, 74, 72], { uv: [n, 1] }); return; }
    // plinth: piers on a stone foot, glass in between, glass awnings
    for (let k = 0; k <= n; k++) { const u = k * w, h = .62; doos(M, pl, max(0, u - h), min(W, u + h), g - .4, z1, .02, L.BRICK, rood, { b: -.9, top: false, bot: false }); doos(M, pl, max(-.05, u - h - .06), min(W + .05, u + h + .06), g - .4, g + .95, .1, L.STONE, gr, { b: -.9, bot: false }); vlak(M, pl, max(0, u - .07), min(W, u + .07), z1 + .6, z2 - 1.1, .06, L.PLAIN, [190, 188, 180]); }
    for (let k = 0; k < n; k++) { glas(M, pl, k * w + .6, (k + 1) * w - .6, g - .2, z1 - .75, { d: -.7, vak: 1.3, rij: 1.7, col: [44, 66, 62], tint: [70, 96, 92], bars: false }); vlak(M, pl, k * w + .6, (k + 1) * w - .6, z1 - .75, z1, 0, L.BRICK, rood);
      const za = g + 3.1, u0 = k * w + .5, u1 = (k + 1) * w - .5; M.poly([pl.P(u0, za, 1.5), pl.P(u1, za, 1.5), pl.P(u1, za + .55, -.1), pl.P(u0, za + .55, -.1)], [[0, 0], [2, 0], [2, .6], [0, .6]], L.D2_GLAS, [170, 184, 186], { two: true }); balk(M, pl.P(u0, za, 1.5), pl.P(u1, za, 1.5), .07, .07, L.PLAIN, [176, 180, 180]); }
    doos(M, pl, 0, W, z1, z1 + .35, .16, L.PLAIN, band, { b: 0 });
    gevel(M, a, b, z1 + .35, z2, { muur: [L.BRICK, rood], n: n * 3, h: 4.3, raam: (c) => ({ w: w / 3 * (c % 3 === 1 ? .72 : .56), h: 2.15, z: 1.05, d: .16, p: L.WIN_T, pc: [46, 62, 60], sill: band }) });
    doos(M, pl, 0, W, z2, z2 + .32, .2, L.PLAIN, band); gevel(M, a, b, z2 + .32, z3, { muur: [L.PLASTER, oker], n, h: 3.6, raam: { w: w * .8, h: 1.75, z: .15, d: .12, p: L.D2_GLAS, uv: [.75, .25], pc: [226, 226, 220] } }); });
  plaat(M, R, z3, L.FLATROOF, [150, 144, 132]); rand(M, R, z3 + .2, { uit: .4, h: .4, b: .5, col: [186, 184, 176] });
  prisma(M, [[-603.6, 172.6], [-592, 169.6], [-590.2, 177.9], [-600.8, 181.1]], z3, 27.7, L.D2_LAMEL, [186, 192, 188], { kap: [L.FLATROOF, [130, 130, 128]] });
}

// ==== Stationsplein 41 (1996): free-standing brick block on the north side of the square
function plein41(M, api) {
  const { far } = api, g = 6.2, top = 21.5, R = [[-536.5, 167.1], [-537.7, 168.8], [-557.8, 175.5], [-559.8, 174.4], [-562.7, 154.9], [-561.4, 153.2], [-540.8, 149.9], [-539, 151.2]], rood = [168, 80, 60];
  R.forEach((a, i) => { const b = R[(i + 1) % 8], W = dist(a, b); const pl = gevel(M, a, b, g + 3.9, top, { far, muur: [L.BRICK, W < 3 ? [176, 90, 68] : rood], vak: 2.45, h: 3.7, kroon: .5, raam: W < 3 ? { w: 1.1, h: 1.9, z: .95, d: .18, p: L.WIN_ONE, pc: [66, 72, 74] } : { w: 1.55, h: 1.9, z: .95, d: .18, p: L.WIN_T, pc: [66, 72, 74], sill: [196, 192, 182] } }); if (far) { vlak(M, pl, 0, W, g - .3, g + 3.9, 0, L.D2_GLAS, [120, 100, 90], { uv: [W / 5, .8] }); return; }
    const n = max(1, round(W / 4.9)); for (let k = 0; k <= n; k++) doos(M, pl, max(0, W * k / n - .35), min(W, W * k / n + .35), g - .4, g + 3.9, 0, L.BRICK, rood, { b: -.6, top: false, bot: false }); glas(M, pl, 0, W, g - .3, g + 3.5, { d: -.5, vak: 1.6, rij: 1.8, col: [58, 64, 68], bars: false }); doos(M, pl, 0, W, g + 3.4, g + 3.9, .12, L.PLAIN, [200, 196, 186], { b: -.5 }); });
  plaat(M, R, top - .05, L.FLATROOF, [140, 138, 132]); rand(M, R, top + .2, { uit: .3, h: .5, b: .4, col: [196, 194, 188] }); M.box(-553.2, 162.9, top, 2.2, 1.6, 1.25, L.D2_LAMEL, [150, 152, 150], { rot: .2 });
}

// ==== La Facade, Stationsplein 8 (2010): orange brick in long wavy courses, white window frames in pairs that change places per floor
function laFacade(M, api) {
  const { far, b } = api, rood = [166, 90, 62], R = ccw(tidy(b.foot[0][0].map((v) => [v[0], v[1]]), .25)), g = b.ground, dk = b.f22.filter((f) => f.roof), zt = 21.6;
  R.forEach((a, i) => { const c = R[(i + 1) % R.length], W = dist(a, c), pl = gevel(M, a, c, g, zt, { far, g, muur: [L.BRICK, rood], vak: 4.1, kroon: 1.1, lagen: [3.9, 3.55, 3.55, 3.55], raam: (k, j) => W < 3 ? null : j ? [{ du: (k + j) % 2 ? .45 : -.45, w: 1.55, h: 2, z: .8, d: .1, pc: [236, 236, 232] }, { du: (k + j) % 2 ? -.98 : .98, w: .62, h: 2, z: .8, d: .1, pc: [236, 236, 232] }] : { w: 2.1, h: 2.05, z: .9, d: .2, pc: [40, 42, 46] } });
    if (!far && W > 2) for (const [z, e] of [[g + 3.55, .16], [g + 3.95, .1], [g + 7.1, .12], [g + 7.5, .18], [g + 10.65, .16], [g + 11.05, .1], [zt - .85, .12], [zt - .45, .2]]) doos(M, pl, -.02, W + .02, z, z + .2, e, L.BRICK, dim(rood, e > .13 ? .92 : 1.08), { ends: false }); });
  plaat(M, R, zt - .1, L.FLATROOF, [206, 204, 198]); rand(M, R, zt + .12, { uit: .1, h: .3, b: .35, col: [150, 80, 58] }); if (!far) for (const f of dk) { const z = max(...f.rings[0].map((v) => v[2])); if (z > zt + .8) prisma(M, f.rings[0].map((v) => [v[0], v[1]]), zt, z, L.BRICK, [176, 88, 58], { kap: [L.FLATROOF, [150, 148, 142]] }); }
}
/** Round white kiosk on the square (round roof and place seen on the aerial photo, height measured). */
function kiosk(M, { far, H }) { const [x, y] = [-597, 93], g = H(x, y); M.frustum(x, y, g - .2, 2.3, g + 2.6, 2.3, far ? 8 : 16, L.SHOP, [214, 214, 208], { s: .36 }); M.frustum(x, y, g + 2.55, 3.35, g + 2.85, 3.45, 20, L.PLAIN, [224, 224, 220]); M.frustum(x, y, g + 2.85, 3.45, g + 3.5, .3, 20, L.LEAD, [222, 222, 216], { cap: true }); M.frustum(x, y, g + 2.5, 2.3, g + 2.55, 3.35, 20, L.PLAIN, [180, 180, 176], { shade: .7 }); }

// White columns under the edge of the hall roof. Each stands for one canopy outline of the register (its middle is `at`): a landmark there keeps the general flat canopy away, the real roof is 11 m higher
const ZUIL = [[[-626.6, 93.9], [-636.6, 95.6]], [[-630.6, 96.8], [-627.5, 94.9]], [[-623.2, 112], [-616.4, 97.7]], [[-619.3, 131.3], [-615.2, 108], [-614.2, 116.5], [-613.2, 125]], [[-616.9, 144.7], [-610.3, 146.6]], [[-606.7, 136.8], [-612.4, 131.4]]];
export default [
  { id: 'd2-station', naam: "Station 's-Hertogenbosch", soort: 'station', bag: '0796100000268958', at: [-628, 121], clearProps: 4, open: [[[-635.7, 108.5], [-617.6, 106.5], [-615.4, 129.3], [-629.8, 130.8]]], build: hoofdgebouw },
  ...ZUIL.map(([at, ...l], i) => ({ id: `d2-hal-zuil-${i}`, at, build: (M, { far }) => { for (const [x, y] of l) { kolom(M, x, y, 6.2, 16.75, .36, wit, { n: far ? 5 : 12 }); if (!far) kolom(M, x, y, 16.15, 16.75, .36, [170, 174, 176], { n: 12, r1: .6 }); } } })),
  { id: 'd2-semaphore', bag: '0796100000258723', soort: 'gebouw', build: semaphore },
  { id: 'd2-stationsplein-41', bag: '0796100000248645', build: plein41 },
  { id: 'd2-la-facade', naam: 'La Façade', soort: 'gebouw', bag: '0796100000265754', build: laFacade },
  { id: 'd2-passage', naam: 'Stationspasserelle', soort: 'brug', bag: '0796100000220124', also: ['0796100000241236', '0796100000248570', '0796100000241237', '0796100000228819', '0796100000271055', '0796100000219109', '0796100000238751'], at: [-704, 100], bgt: ['G0796.c125dcac8cde406f9f686626f8ca73f7'], open: [R4(-3.4, -8.8, 117.2, 9.2)], build: passage },
  { id: 'd2-liften', at: [-690, 120], build: liften },
  { id: 'd2-station-west', at: [-764, 177.1], build: west },
  { id: 'd2-station-westrond', at: [-766.9, 203.5], build: westRond },
  { id: 'd2-kiosk-plein', at: [-597, 93], build: kiosk },
];
