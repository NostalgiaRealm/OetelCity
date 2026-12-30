// Shopping centre De Rompert (1976, passage roofed over later): about 45 low shop buildings round a covered passage.
// Measured: outlines and heights (building register, 3DBAG), outline of the passage roof (topographic map) and its glass strips (the laser reaches the floor there; aerial photos).
// From photos: white walls and ceiling, light tiles, glass on white trusses, dark shop frames, orange-red brick outside. Names: OpenStreetMap, as plain text.
// Invented: colours of the name bands, which wall has a loading door, columns.
import earcut, { flatten } from 'earcut';
import { L, P, tint, hart, plane, flat, wall, slab, shell, staaf, kolom, hypot, max, min, round } from './d6-kit.mjs';
import { tekst } from './d7-kit.mjs';
import { inPoly } from '../lib/geo.mjs';

const WIT = [240, 239, 234], ORANJE = [160, 120, 104], DONKER = [62, 64, 66], DAK = [88, 90, 92], GRIJS = [150, 152, 152];
const HAL = P('678.2,2505.1 684,2496 683.5,2497.6 683.1,2499.3 683.3,2501 684.1,2502.5 685.4,2503.8 690.3,2506.8 699.2,2512.3 696.3,2516.9 695.6,2524.6 682.3,2518.4 681.5,2515 683.6,2511.5 682.8,2508');
const ZUID = P('682.3,2518.4 695.6,2524.6 695.2,2528.9 704,2534.4 713.5,2540.3 722.6,2546 713.9,2560 708.2,2560 710.1,2556.8 704,2553 701,2551.1 704,2546.3 706.7,2542 704,2540.3 693.7,2533.9 684.7,2528.3 684.3,2526.7 683.1,2521.9');
const NOORD = P('708.2,2560 713.9,2560 711.2,2564.4 712.4,2565.1 709.3,2575.1 708.9,2575.3 705.5,2586.1 706.7,2586.8 703.8,2591.4 705,2592.2 702.2,2596.8 703.4,2597.5 699,2604.6 708.5,2610.5 704.7,2616.6 695.1,2610.7 689.4,2619.9 680.7,2633.9 672,2628.5 666.9,2625.4 659.5,2627.1 653.8,2636.3 649.2,2633.4 647.7,2635.8 643.2,2633 640.4,2637.4 635.8,2634.6 634.4,2636.9 629.8,2634.1 623.8,2643.6 613.8,2637.4 615.7,2634.3 621.6,2637.8 628.4,2627.1 632.9,2629.9 640,2628.2 655.1,2624.7 661.2,2614.9 663.7,2610.9 670,2614.8 672.8,2610.2 677.5,2613.1 680.3,2608.5 685.1,2611.5 687.9,2606.9 690.6,2608.6 696.5,2599.1 695.3,2598.4 698.1,2593.8 696.9,2593 699.8,2588.5 698.6,2587.7 701.4,2583.1 700.2,2582.4 703,2577.8 701.8,2577 704.7,2572.5 703.2,2571.5 705.8,2567.3 704.3,2566.3');
const OOST = P('708.5,2610.5 711.2,2611.5 713.8,2611.6 716.1,2610.9 717.8,2609.9 719.1,2608.5 725.4,2598.5 731.1,2589.3 733.8,2584.9 735.9,2586.4 711,2633 705.7,2630.1 711.4,2620.8 704.7,2616.6');
const LICHT = { zuid: [[[[689.7, 2523.9], [691.8, 2530.9], [705.6, 2539.4]], 3]], noord: [[[[709.6, 2566.4], [698.9, 2599.6]], 3.4], [[[691, 2612.6], [661.2, 2619.1], [656.3, 2627], [634, 2632.6]], 3]] };
const GANG = [HAL, ZUID, NOORD, OOST], binnen = (x, y) => GANG.some((r) => inPoly(x, y, [r]));
// name, place in the map (x, north), kind: shop or food
const NAMEN = [['Oxalis', 695, 2506], ['Alanya', 700, 2510], ['Cafetaria', 689, 2500, 1], ['Brainwash', 671, 2507], ['New York Pizza', 667, 2521, 1], ['Het Nieuwe Oosten', 656, 2531, 1], ['Kruidvat', 679, 2526], ['Shoeby', 700, 2524], ['Van Keulen', 706, 2533, 1], ["'t Rompertje", 712, 2537, 1], ['Lyly Nails', 717, 2539], ['Le Mirage', 721, 2542, 1], ['All in Mode', 685, 2537], ['Bruna', 701, 2542], ['Jumbo', 716, 2562], ['Limburgia', 707, 2557, 1], ['The Stone', 703, 2562], ['Eye Wish', 702, 2568], ['D-reizen', 701, 2573], ["C'est bon", 699, 2579, 1], ['Harrie Jansen', 698, 2584], ['Bakker Bart', 696, 2589, 1], ['Bonita', 694, 2595], ['Hans Anders', 693, 2600], ['Refine Hair', 690, 2605], ['Bouman', 684, 2608, 1], ['Bloem', 675, 2608], ['Rompert Telecom', 670, 2610], ['Etos', 704, 2596], ['Zonnestudio', 710, 2606], ['Gall', 696, 2614], ['Schoenmakerij', 693, 2619], ['Intertoys', 700, 2630], ['Francis Mode', 693, 2629], ['Juffrouw Saar', 690, 2632, 1], ['Kipperij', 664, 2629, 1], ['Albert Heijn', 657, 2637], ['Aldi', 657, 2616], ['Liu', 654, 2620], ['Pearle', 647, 2623], ['Blokker', 639, 2624], ['Zeeman', 650, 2637], ['Wibra', 644, 2636], ['Gigi Capelli', 637, 2638], ['Graaf Fish', 631, 2637, 1], ['FF Frietje', 620, 2633, 1]];
const BAND = [[58, 62, 66], [222, 220, 212], [150, 52, 46], [64, 96, 78], [70, 100, 134], [196, 160, 74], [94, 74, 90], [120, 124, 126]];

/** Shop front between u = a and e: glass with a door, name band above it. */
function pui(M, pl, a, e, g, k, eten, naam, hoog = 2.75) {
  const B = e - a, n = max(1, round(B / 2.05)), c = BAND[k % BAND.length], licht = c[0] + c[1] + c[2] > 400, Q = (p, q, z0, z1, d, la, col) => flat(M, pl, [[p, z0], [q, z0], [q, z1], [p, z1]], d, la, col, { uv: 'one' });
  Q(a, e, g - .05, g + hoog, .02, L.PLAIN, tint(DONKER, .8)); for (let j = 0; j < n; j++) Q(a + j * B / n + .03, a + (j + 1) * B / n - .03, g, g + hoog - .03, .045, n > 1 && j === k % n ? L.SHOP_DOOR : eten ? L.CAFE : L.SHOP, DONKER);
  slab(M, pl, a, e, g + hoog, g + hoog + .62, .16, c, L.PLAIN); if (naam) { const h = min(.34, (B - .5) / (naam.length * .92)); if (h > .12) tekst(M, pl, naam, (a + e) / 2, g + hoog + .31 - h / 2, h, licht ? [52, 54, 58] : [244, 243, 238], { d: .185, th: .17 }); }
}
/** Flat roof with openings: ceiling, roof and fascia. */
function kap(M, r, gaten, z0, z1) {
  const v = flatten([r, ...gaten]), t = earcut(v.vertices, v.holes, 2), p = (i) => [v.vertices[i * 2], v.vertices[i * 2 + 1]]; for (let i = 0; i < t.length; i += 3) { let q = [p(t[i]), p(t[i + 1]), p(t[i + 2])]; if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q = q.reverse(); M.poly(q.map((s) => [...s, z1]), q.map((s) => [(s[0] - 690) / 4, (s[1] - 2580) / 4]), L.FLATROOF, DAK, {}); M.poly([...q].reverse().map((s) => [...s, z0]), q.map(() => [0, 0]), L.PLAIN, [216, 213, 206], { n: [0, 0, 1, 1], shade: .84 }); }
  r.forEach((a, i) => wall(M, a, r[(i + 1) % r.length], z0, z1, { layer: L.PLAIN, col: DONKER }));
}
/** Outline of a strip of width w round a line (counter-clockwise). */
const strook = (l, w) => { const nn = l.map((p, i) => { const a = l[max(0, i - 1)], b = l[min(l.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]); let k = 1; if (i && i < l.length - 1) { const e = hypot(p[0] - a[0], p[1] - a[1]), c = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / e / d; k = 1 / max(.6, c); } return [(b[1] - a[1]) / d * k, -(b[0] - a[0]) / d * k]; }); return [...l.map((p, i) => [p[0] + nn[i][0] * w / 2, p[1] + nn[i][1] * w / 2]), ...[...l.keys()].reverse().map((i) => [l[i][0] - nn[i][0] * w / 2, l[i][1] - nn[i][1] * w / 2])]; };
/** Glass ridge roof on white trusses above an opening: upstand, rafters, ridge. The panes are left out: you see the sky, as through the real glass. */
function kas(M, l, w, z0, z1) {
  const r = strook(l, w), n = l.length; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; wall(M, a, b, z1 - .05, z1 + .3, { layer: L.PLAIN, col: GRIJS }); wall(M, b, a, z0, z1 + .3, { layer: L.PLAIN, col: WIT }); });
  for (let i = 0; i + 1 < n; i++) { const a = [r[i], r[2 * n - 1 - i]], b = [r[i + 1], r[2 * n - 2 - i]], W = hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]), k = max(1, round(W / 1.5)), zn = z1 + 1.15, A = (s, t) => [0, 1].map((q) => a[s][q] + (b[s][q] - a[s][q]) * t), N = (t) => [0, 1].map((q) => l[i][q] + (l[i + 1][q] - l[i][q]) * t); staaf(M, [...N(0), zn], [...N(1), zn], .07, WIT, { n: 4 });
    for (const s of [0, 1]) staaf(M, [...[0, 1].map((q) => (A(s, 0)[q] + N(0)[q]) / 2), (z1 + .3 + zn) / 2], [...[0, 1].map((q) => (A(s, 1)[q] + N(1)[q]) / 2), (z1 + .3 + zn) / 2], .035, WIT, { n: 4 });
    for (let j = i ? 1 : 0; j <= k; j++) { const t = j / k; for (const s of [0, 1]) staaf(M, [...A(s, t), z1 + .3], [...N(t), zn], .045, WIT, { n: 4 }); if (j % 2 === 0) staaf(M, [...A(0, t), z1 + .2], [...A(1, t), z1 + .2], .06, WIT, { n: 4 }); } }
}
function centrum(deel, lijst) {
  return (M, api) => {
    const far = api.far, g = 3.75, zuid = deel === 'zuid';
    for (const id of lijst) {
      const b = api.byBag(id); if (!b) continue; const muren = [], voor = (n, f) => { const [x, y] = hart(f), l = hypot(n[0], n[1]) || 1; return binnen(x + n[0] / l * .8, y + n[1] / l * .8); };
      shell(M, api, { b, roofs: () => [L.FLATROOF, DAK], walls: (n, f, top) => voor(n, f) ? [L.PLASTER, WIT, true, (pl, w) => muren.push([pl, w, 1])] : [L.BRICK, ORANJE, false, (pl, w) => muren.push([pl, w, 0])] });
      if (far) continue; const nm = NAMEN.filter((q) => inPoly(q[1], q[2], b.foot[0])), T = new Map();
      // every name goes to the nearest front of its own building
      const gang = muren.filter(([, w, i]) => w.ground && w.W > 1.7 && (i || (w.x < 673 && w.y < 2545 && w.n[0] < -.6 && w.n[1] < 0) || (w.y > 2640 && w.x < 640 && w.n[1] > .6))); for (const q of nm) { let best = null, bd = 1e9; for (const m of gang) { const w = m[1], t = max(0, min(1, ((q[1] - w.A[0]) * (w.B[0] - w.A[0]) + (q[2] - w.A[1]) * (w.B[1] - w.A[1])) / w.W ** 2)), d = hypot(w.A[0] + (w.B[0] - w.A[0]) * t - q[1], w.A[1] + (w.B[1] - w.A[1]) * t - q[2]) - min(4, w.W * .5); if (d < bd) { bd = d; best = m; } } if (best) T.set(best, [...(T.get(best) ?? []), q]); }
      for (const m of muren) {
        const [pl, w, i] = m, k0 = +id.slice(-3), l = T.get(m) ?? []; if (!w.ground) continue;
        if (gang.includes(m)) { const n = max(1, l.length, round(w.W / 9)), q = w.W / n, u0 = (p) => (p[1] - w.A[0]) * (w.B[0] - w.A[0]) + (p[2] - w.A[1]) * (w.B[1] - w.A[1]), s = [...l].sort((p, r) => u0(p) - u0(r)); for (let j = 0; j < n; j++) { const p = s[Math.floor(j * s.length / n)] ?? nm[0]; pui(M, pl, j * q + .2, (j + 1) * q - .2, w.g, k0 + (p ? p[0].length : j) * 3, p?.[3], j && p && p === s[Math.floor((j - 1) * s.length / n)] ? null : p?.[0]); } if (!i) slab(M, pl, 0, w.W, w.g + 3.45, w.g + 3.65, 1.5, GRIJS, L.PLAIN); continue; }
        if (w.top - w.g > 2.4) slab(M, pl, 0, w.W, w.top - .3, w.top + .03, .07, [98, 100, 100], L.PLAIN); // roof edge
        const n = Math.floor(w.W / 13); for (let j = 0; j < n; j++) { const u = (j + .5) * w.W / n; if ((j + k0) % 2) { flat(M, pl, [[u - 1.5, w.g], [u + 1.5, w.g], [u + 1.5, w.g + 3], [u - 1.5, w.g + 3]], .04, L.G_SECTIE, [176, 180, 180], { uv: 'one' }); flat(M, pl, [[u + 2.2, w.g], [u + 3.15, w.g], [u + 3.15, w.g + 2.15], [u + 2.2, w.g + 2.15]], .04, L.D_BERGING, [96, 106, 112], { uv: 'one' }); } else flat(M, pl, [[u - 2.4, w.g + 1.9], [u + 2.4, w.g + 1.9], [u + 2.4, w.g + 2.8], [u - 2.4, w.g + 2.8]], .04, L.K_RAAM, [120, 126, 128], { uv: [2, 1] }); }
      }
    }
    // roof over the passage, open strips with glass on trusses, light floor, columns
    const st = LICHT[deel], gat = st.map(([l, w]) => [...strook(l, w)].reverse()); if (zuid) { kap(M, HAL, [], 8.35, 9.85); const c = [711.6, 2550.1], s = 3.1, a = -.56, R = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]); kap(M, ZUID, far ? [] : [...gat, [...R].reverse()], 8, 9.15); if (!far) { R.forEach((p, i) => { const q = R[(i + 1) % 4]; wall(M, q, p, 8, 9.5, { layer: L.PLAIN, col: WIT }); wall(M, p, q, 9.1, 9.5, { layer: L.PLAIN, col: GRIJS }); staaf(M, [...p, 9.5], [...c, 11.9], .08, WIT, { n: 4 }); for (const t of [.25, .5, .75]) { const m = [0, 1].map((k) => p[k] + (q[k] - p[k]) * t), f = 1 - abs2(t); staaf(M, [...m, 9.5], [...[0, 1].map((k) => m[k] + (c[k] - m[k]) * f), 9.5 + 2.4 * f], .045, WIT, { n: 4 }); } for (const f of [.33, .66]) staaf(M, [...[0, 1].map((k) => p[k] + (c[k] - p[k]) * f), 9.5 + 2.4 * f], [...[0, 1].map((k) => q[k] + (c[k] - q[k]) * f), 9.5 + 2.4 * f], .04, WIT, { n: 4 }); }); } } else { kap(M, NOORD, far ? [] : gat, 8, 9.15); kap(M, OOST, [], 10.05, 10.85); }
    if (far) return; for (const [l, w] of st) kas(M, l, w, 8, 9.15);
    if (zuid) { const pl = plane(HAL[0], HAL[1]); tekst(M, pl, 'De Rompert', pl.W / 2, 8.72, .74, WIT, { d: .07, th: .16 }); } // name from the map; its place on the beam is invented
    for (const r of zuid ? [HAL, ZUID] : [NOORD]) { const f = r.map((p) => [...p, max(3.72, api.H(...p)) + .03]), t = earcut(r.flat()); for (let i = 0; i < t.length; i += 3) { let q = [f[t[i]], f[t[i + 1]], f[t[i + 2]]]; if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q = q.reverse(); M.poly(q, q.map((s) => [(s[0] - 690) / 3.6, (s[1] - 2580) / 3.6]), L.SLABS, [184, 180, 172], { shade: .84 }); } }
    for (const [x, y, z] of zuid ? [[681.6, 2500.6, 8.35], [679.4, 2504, 8.35], [688.2, 2508.6, 8.35], [686, 2514.4, 8.35], [694.4, 2514.6, 8.35], [706.6, 2546.4, 8], [716, 2545.6, 8], [715, 2553, 8]] : [[733.6, 2589, 10.05], [729.3, 2597, 10.05], [725, 2605, 10.05], [720.7, 2613, 10.05], [716.4, 2621, 10.05], [712.6, 2628.2, 10.05], [706.5, 2612.6, 8], [617.4, 2637.6, 8], [622, 2640.6, 8]]) kolom(M, x, y, g - .1, z, .17, WIT, { n: 8 });
  };
}
const abs2 = (t) => Math.abs(t - .5) * 2;
const id = (s) => s.split(' ').map((q) => '0796100000' + q), Z = id('229233 249045 240789 278925 219846 219497 267153 207895 257158 219560 229302 230909 259078 278923 260825 211422 221288'), N = id('258525 219559 249046 219844 221171 209154 228679 259383 228680 280725 221172 248436 278924 229231 209646 229612 219496 211421 231049 221285 260822 240919 221286 221287 250902 260823 260824');
export default [
  { id: 'd6-rompert', naam: 'Winkelcentrum De Rompert', soort: 'gebouw', bag: Z[0], also: Z.slice(1), build: centrum('zuid', Z) },
  { id: 'd6-rompert-noord', bag: N[1], also: N.filter((_, i) => i !== 1), build: centrum('noord', N) },
];
