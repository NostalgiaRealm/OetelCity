// Platform roofs of station 's-Hertogenbosch. Platforms 1 and 3/4: iron roofs of 1896 (national monument), a high part in the middle and low parts at both
// ends. Platform 6/7: steel roof of 1998. Measured: outlines and heights (BGT, AHN), length of the parts (article in Bulletin KNOB 1999-3, agrees with
// the AHN within a metre). From drawings and photos: curved lattice frames about every 12.8 m, double in the high part, window band, colours (Veronese
// green iron, yellow gutters and scalloped edges, cream boards). Assumed: the sizes of the iron itself, the kiosks on the platforms.
import { L, plane, vlak, doos, plaat, trek, segment, ccw, dist, dim, max, min, abs, round, sqrt } from './d2-kit.mjs';
import { XY, PERRON } from './d2-station.mjs';

const K = (s, t) => XY(s - .0035 * t, t), K3 = (s, t, z) => [...K(s, t), z]; // the platforms lie .2 degrees off the passage
const groen = [40, 78, 70], geel = [206, 172, 92], creme = [224, 216, 194], rubber = [84, 86, 88], ROT = -.247;
const VOL = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Flat iron: a strip from a to b, h high, seen from both sides (far fewer triangles than a beam). */
const strip = (M, a, b, h, col) => M.poly([[a[0], a[1], a[2] - h / 2], [b[0], b[1], b[2] - h / 2], [b[0], b[1], b[2] + h / 2], [a[0], a[1], a[2] + h / 2]], VOL, L.PLAIN, col, { two: true });
// c = middle of the vault, r = half width, z = springing, h = rise, w = width of the awnings; land = no awning on the side of the building (platform 1)
const SPOOR = [
  { laag: { c: 23.05, r: 3.7, z: 11.2, h: 1.85, w: 1.7 }, hoog: { c: 19.75, r: 6.9, z: 15.1, h: 2.4, w: 1.7, land: 1 }, t: [-55.9, 85.4], bay: [12.83, 12.8] },
  { laag: { c: 48.9, r: 6.35, z: 11.4, h: 2.75, w: 1.8 }, hoog: { c: 48.95, r: 6.35, z: 14.6, h: 2.9, w: 1.8 }, t: [-31, 60.7], bay: [12.754, 13.1] }];

/** One roof of 1896 between t = T0 and T1. */
function oud(M, far, sp, T0, T1) {
  const boogRib = (c, t, r, z, h, dub) => { const n = far ? 3 : dub ? 8 : 6, pr = segment(r - .06, z, h, n), dr = segment(r - .5, z - .3, h - .02, n); for (const d of dub ? [-.45, .45] : [0]) for (let i = 0; i < n; i++) { const a = K3(c - pr[i][0], t + d, pr[i][1] - .14), b = K3(c - pr[i + 1][0], t + d, pr[i + 1][1] - .14), e = K3(c - dr[i][0], t + d, dr[i][1] - .15), f = K3(c - dr[i + 1][0], t + d, dr[i + 1][1] - .15); strip(M, a, b, .13, groen); strip(M, e, f, .13, groen); strip(M, i & 1 ? a : e, i & 1 ? f : b, .07, groen); } };
  const zuil = (s, t, z1, b) => { const q = K(s, t); M.box(...q, PERRON - .02, b * .95, b * .95, .32, L.PLAIN, [96, 100, 98], { rot: ROT }); M.box(...q, PERRON + .3, b * .6, b * .5, z1 - PERRON - .3, L.PLAIN, groen, { rot: ROT, top: false }); M.box(...q, z1 - .55, b * .95, b * .8, .28, L.PLAIN, groen, { rot: ROT, top: false }); };
  for (const [naam, a, b] of [['laag', -209.7, sp.t[0]], ['hoog', ...sp.t], ['laag', sp.t[1], 239.2]]) {
    const v = sp[naam], hoog = naam === 'hoog', stuk = [], t0 = max(a, T0), t1 = min(b, T1); if (t1 - t0 < .5) continue; if (hoog && t0 < 8.3 && t1 > -8.3) { if (t0 < -8.3) stuk.push([t0, -8.3]); if (t1 > 8.3) stuk.push([8.3, t1]); } else stuk.push([t0, t1]);
    for (const [u0, u1] of stuk) { const A = K(v.c, u0), B = K(v.c, u1); trek(M, A, B, segment(v.r + .15, v.z, v.h, far ? 4 : 10), L.PLAIN, rubber); if (!far) trek(M, A, B, segment(v.r + .1, v.z - .06, v.h, 10), L.BOARDS, creme, { flip: true, shade: .94 });
      const lz = hoog ? 11.35 : v.z - .1; // awnings on both sides, a little up towards the edge; yellow gutter and scalloped edge
      for (const k of hoog && sp.hoog.land ? [-1] : [1, -1]) { const e = [[k * v.r, lz], [k * (v.r + v.w), lz + .22]], f = k > 0 ? [e[1], e[0]] : e; trek(M, A, B, f, L.PLAIN, rubber); if (!far) trek(M, A, B, f.map(([x, z]) => [x, z - .08]), L.BOARDS, creme, { flip: true, shade: .85 }); trek(M, A, B, k > 0 ? [[k * (v.r + v.w), lz - .16], [k * (v.r + v.w), lz + .24]] : [[k * (v.r + v.w), lz + .24], [k * (v.r + v.w), lz - .16]], L.PLAIN, geel, { two: true });
        if (!far) { const n = max(1, round(u1 - u0)), s = v.c - k * (v.r + v.w), q = (i) => K(s, u0 + (u1 - u0) * i / n); for (let i = 0; i < n; i++) M.poly([[...q(i), lz - .16], [...q(i + .5), lz - .38], [...q(i + 1), lz - .16]], [[0, 0], [1, 0], [1, 1]], L.PLAIN, geel, { two: true }); } }
      for (const k of [1, -1]) { // gutters, and in the high part the window band
        const x = k * v.r, s = v.c - x; trek(M, A, B, k > 0 ? [[x + .16, v.z - .05], [x + .16, v.z + .15]] : [[x - .16, v.z + .15], [x - .16, v.z - .05]], L.PLAIN, geel, { two: true });
        if (hoog) { const zb = sp.hoog.land && k > 0 ? 10.6 : 11.5; trek(M, A, B, k > 0 ? [[x, zb], [x, v.z]] : [[x, v.z], [x, zb]], L.D2_GLAS, groen, { two: true, uv: [(u1 - u0) / 3.2, .75] }); if (!far) for (const z of [zb, v.z - .05]) strip(M, K3(s, u0, z), K3(s, u1, z), .26, dim(groen, .8)); } else if (!far) { strip(M, K3(s, u0, v.z - .15), K3(s, u1, v.z - .15), .34, groen); strip(M, K3(s, u0, v.z - .75), K3(s, u1, v.z - .75), .1, groen); } }
      if (far) continue; const bay = sp.bay[hoog ? 1 : 0], N = round((b - a) / bay);
      for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N + (i ? i === N ? -.3 : 0 : .3); if (t < u0 - .01 || t > u1 - (i === N ? -.01 : .01) || (hoog && abs(t) < 9.2)) continue; boogRib(v.c, t, v.r, v.z, v.h, hoog); for (const k of [1, -1]) { const s = v.c - k * v.r; for (const d of hoog ? [-.45, .45] : [0]) zuil(s, t + d, v.z, hoog ? .26 : .32); if (!(hoog && sp.hoog.land && k > 0)) { strip(M, K3(s, t, lz - .75), K3(s - k * v.w * .92, t, lz + .02), .1, groen); strip(M, K3(s, t, lz - .08), K3(s - k * v.w * .95, t, lz + .1), .12, groen); }
        if (!hoog) for (const d of [-1, 1]) { if (t + d * 2.4 < u0 - .1 || t + d * 2.4 > u1 + .1) continue; strip(M, K3(s, t, v.z - 2), K3(s, t + d * 1.2, v.z - .98), .1, groen); strip(M, K3(s, t + d * 1.2, v.z - .98), K3(s, t + d * 2.4, v.z - .75), .1, groen); } } } // curved brackets between column and gutter beam
      for (const k of [-.62, -.25, .25, .62]) { const z = v.z + v.h - (v.r * k) ** 2 / (2 * ((v.r ** 2 + v.h ** 2) / (2 * v.h))) - .28; strip(M, K3(v.c + v.r * k, u0, z), K3(v.c + v.r * k, u1, z), .18, groen); } }
    if (hoog) for (const t of [a, b]) if (t >= T0 && t < T1) { // glass ends of the high part above the low roof
      const l = sp.laag, n = far ? 4 : 10, RR = (v.r ** 2 + v.h ** 2) / (2 * v.h), RL = (l.r ** 2 + l.h ** 2) / (2 * l.h), lo = (x) => { const y = l.c - v.c + x; return abs(y) >= l.r ? 11.3 : l.z + l.h - RL + sqrt(RL * RL - y * y); }, zi = (x) => v.z + v.h - RR + sqrt(RR * RR - x * x);
      for (let i = 0; i < n; i++) { const x0 = -v.r + 2 * v.r * i / n, x1 = -v.r + 2 * v.r * (i + 1) / n, F = [[x0, lo(x0)], [x1, lo(x1)], [x1, zi(x1)], [x0, zi(x0)]]; M.poly(F.map(([x, z]) => K3(v.c - x, t, z)), F.map(([x, z]) => [x / 2.4, z / 5]), L.D2_GLAS, groen, { two: true }); } } }
}
/** Platform 6/7: steel roof of 1998 with a ridge light, a high part next to the passage. */
function nieuw(M, far, T0, T1) {
  const c = 76.05, g2 = [96, 108, 112]; for (const [a, b, hoog] of [[-209.5, -27, 0], [-27, -8.3, 1], [8.3, 44, 1], [44, 237.8, 0]]) { const u0 = max(a, T0), u1 = min(b, T1); if (u1 - u0 < .5) continue; const A = K(c, u0), B = K(c, u1), z = hoog ? 16.4 : 11.3, r = hoog ? 3.75 : 3.3, top = hoog ? 17.9 : 13.95, cap = [1, .66, .33, 0, -.33, -.66, -1].map((k) => [k * r, top - (top - z) * k * k]);
    trek(M, A, B, cap.slice(0, 3), L.LEAD, [196, 200, 200]); trek(M, A, B, cap.slice(2, 5), L.D2_GLAS, [170, 178, 180], { uv: [(u1 - u0) / 6, .5] }); trek(M, A, B, cap.slice(4), L.LEAD, [196, 200, 200]); if (!far) trek(M, A, B, cap.map(([x, y]) => [x, y - .12]), L.PLAIN, [214, 216, 212], { flip: true, shade: .9 });
    const w = [[5.1, 11.15], [r, 11.75], [-r, 11.75], [-5.1, 11.15]]; for (const [e, f, k] of [[w[0], w[1], 1], [w[2], w[3], -1]]) { trek(M, A, B, [e, f], L.PLAIN, [150, 154, 154]); if (!far) trek(M, A, B, [[e[0], e[1] - .16], [f[0], f[1] - .16]], L.PLAIN, [206, 208, 204], { flip: true, shade: .9 }); trek(M, A, B, k > 0 ? [[5.1, 10.95], [5.1, 11.2]] : [[-5.1, 11.2], [-5.1, 10.95]], L.PLAIN, [120, 128, 132], { two: true }); }
    for (const k of [1, -1]) { const lo = hoog ? 11.7 : 11.3, hi = hoog ? 16.4 : 11.8; trek(M, A, B, k > 0 ? [[r, lo], [r, hi]] : [[-r, hi], [-r, lo]], hoog ? L.D2_GLAS : L.PLAIN, hoog ? [190, 196, 198] : g2, { two: true, uv: [(u1 - u0) / 5, 1] }); }
    if (far) continue; const N = max(1, round((b - a) / 9.6)); for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N + (i ? i === N ? -.4 : 0 : .4); if (t < u0 || t >= u1) continue; for (const k of [1, -1]) { const q = K(c + k * 2.55, t); M.box(...q, PERRON - .02, .3, .3, .45, L.CONCRETE, [160, 158, 152], { rot: ROT }); M.box(...q, PERRON + .4, .11, .13, (hoog ? 16.5 : 11.7) - PERRON - .4, L.PLAIN, g2, { rot: ROT, top: false }); strip(M, K3(c + k * 2.3, t, 11.05), K3(c + k * 5, t, 11.1), .24, g2); } strip(M, K3(c - 2.6, t, 11.05), K3(c + 2.6, t, 11.05), .3, g2); } } }
/** Kiosk or waiting room on a platform, inside its register outline (looks: assumed). */
const hokje = (bag, at, kleur) => ({ id: `d2-kiosk-${bag.slice(-6)}`, bag, build(M, { b, far }) { const r = ccw(b.foot[0][0].map((v) => [v[0], v[1]]).filter((v, i, l) => dist(v, l[(i + 1) % l.length]) > .05)), z = PERRON; r.forEach((a, i) => { const pl = plane(a, r[(i + 1) % r.length]), n = max(1, round(pl.W / 3)); vlak(M, pl, 0, pl.W, z - .1, z + 2.5, 0, pl.W > 5 ? L.SHOP : L.SHOP_DOOR, dim(kleur, .8), { uv: [n, 1] }); if (!far) doos(M, pl, 0, pl.W, z + 2.5, z + 3, .15, L.PLAIN, kleur, { b: -.1 }); }); plaat(M, r, z + 3, L.PLAIN, [110, 112, 112]); } });

// Pieces: each lies within reach of the chunk that carries it, and the full chunk in the middle (x -768..-640, y 128..256) carries none of them
const grens = (s, y) => (y - 122.35 - s * .24462) / .96962, D = [[(M, f, a, b) => oud(M, f, SPOOR[0], a, b), 20], [(M, f, a, b) => oud(M, f, SPOOR[1], a, b), 49], [nieuw, 76]], NAAM = ['1', '34', '67'];
const deel = (id, at, y0, y1, bij = {}) => D.map(([fn, s], i) => ({ id: `d2-perronkap-${NAAM[i]}-${id}`, at: at[i], build: (M, { far }) => fn(M, far, grens(s, y0), grens(s, y1)), ...bij }));
export default [
  ...deel('zuid', [[-700, -60], [-725, -60], [-750, -60]], -200, 62), ...deel('midden', [[-680, 100], [-710, 100], [-740, 100]], 62, 192), ...deel('noord', [[-645, 300], [-672, 300], [-700, 300]], 192, 400),
  hokje('0796100000202212', null, [66, 74, 88]), hokje('0796100000261214', null, [58, 88, 72]), hokje('0796100001037827', null, [96, 100, 104]),
];
