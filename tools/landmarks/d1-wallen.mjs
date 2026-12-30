// City walls of 's-Hertogenbosch (16th and 17th century, restored since 2000) and the walls of the Citadel: old brick with orange lichen, a slight batter, a parapet with a rounded top.
// Measured: outline (wall polygons of the register, BGT), height of the ground behind, top and foot (AHN). From photos (Commons): colours, lichen, parapet, no railing on the bastions. Estimated: parapet where trees hide it.
// The levels module already draws these walls as plain concrete up to the ground behind them; the brick here stands a few centimetres in front of it.
import { L, plane, flat, cannon, letters } from './d1-kit.mjs';
import { bgt } from '../lib/raw.mjs';
import { OFF } from '../config.mjs';
import { ringArea } from '../lib/geo.mjs';
const { hypot, min, max, abs, round, sin, cos, PI } = Math, P0 = L.PLAIN;

/** Wall polygons by the middle of their outline in world metres (x, z south) with the kind of wall. p = highest parapet above the ground behind, k = lichen 0..1. */
const O = { p: 1.05, k: .5 }, Z = { p: 1.05, k: .28 }, C = { p: .55, k: .3, col: [142, 114, 96] };
const MUREN = [[-94.83, 599.74, { ...O, k: .8 }], [27.95, 562.32, Z], [-161.8, 511.15, Z], [-302.91, 507.69, Z], [178.72, 505.58, Z], [-470.68, 606.18, O], [-538.55, 693.72, O], [-593.26, 460.91, Z], [-439.77, 228.06, Z],
  [758.02, 464.75, O], [540.64, 467.17, Z], [656.74, 466.05, Z], [736, 462.63, Z], [733.26, 456.51, Z], [782.34, 392.4, O], [849.3, 287.7, O], [496.97, 436.89, Z], [24.45, -652.04, C], [-80.7, -633.58, C], [-70.77, -676.8, C], [-57.69, -780.35, C]];

const cache = new Map();
/** Chains of wall edges with lower ground or water in front: [{x, y, z (top), g (ground behind), n}] with the low side on the right. */
export function ketens(api) {
  if (cache.has(api.dtm)) return cache.get(api.dtm); const out = [], T = (x, y) => { const v = api.dtm(x, y); return v === v && v !== undefined ? v : null; }, D = (x, y) => { const v = api.dsm(x, y); return v === v && v !== undefined ? v : null; };
  for (const o of bgt('scheiding_vlak')) for (const p of o.polys ?? []) { let R = p[0].map((q) => [q[0] + OFF.x, q[1] + OFF.y]); if (hypot(R[0][0] - R.at(-1)[0], R[0][1] - R.at(-1)[1]) < .01) R.pop(); const m = [R.reduce((s, q) => s + q[0], 0) / R.length, R.reduce((s, q) => s + q[1], 0) / R.length]; const xs = R.map((q) => q[0]), ys = R.map((q) => q[1]);
    const w = MUREN.find(([x, z]) => { const c = [(min(...xs) + max(...xs)) / 2, (min(...ys) + max(...ys)) / 2]; return hypot(m[0] - x, m[1] + z) < 7 && max(...xs) - min(...xs) + max(...ys) - min(...ys) > 28; }); if (!w) continue; if (ringArea(R) < 0) R.reverse();
    const E = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) continue; const k = max(1, round(l / 6)); for (let j = 0; j < k; j++) E.push([[a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k], [a[0] + (b[0] - a[0]) * (j + 1) / k, a[1] + (b[1] - a[1]) * (j + 1) / k]]); }
    const info = E.map(([a, b]) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], at = (f, d) => f(c[0] + n[0] * d, c[1] + n[1] * d), fr = [1.2, 2, 3, 4.5].map((d) => at(T, d)), bk = [-2.5, -3.5, -4.5, -6, -8].map((d) => at(T, d)).filter((v) => v !== null).sort((p, q) => p - q), g = bk.length ? bk[bk.length >> 1] : null, lo = fr.filter((v) => v !== null), low = lo.length ? min(...lo) : null;
      return { a, b, n, l, g, low, open: g !== null && (low === null ? true : low < g - 1.3), water: low === null }; });
    // ground behind: middle of the neighbours, top: what the laser sees on the wall itself, at most a parapet above it
    const N = info.length, gs = info.map((_, i) => { const v = []; let d = 0; for (let k = 0; k < 9; k++) { const e = info[(i + k + N) % N]; if (e.g !== null && e.open) v.push(e.g); const f = info[(i - k + N) % N]; if (f.g !== null && f.open) v.push(f.g); d += e.l; if (d > 14) break; } v.sort((p, q) => p - q); return v.length ? v[v.length >> 1] : info[i].g; });
    let run = null; const st = max(0, info.findIndex((e) => !e.open)); for (let q = 0; q <= N; q++) { const i = (st + q) % N, e = info[i]; if (q === N || !e.open) { if (run && run.pts.length > 1) out.push(run); run = null; continue; } if (!run) run = { w: w[2], pts: [{ x: e.a[0], y: e.a[1], g: gs[i], low: e.low }] }; run.pts.push({ x: e.b[0], y: e.b[1], g: gs[(i + 1) % N] ?? gs[i], low: e.low }); } }
  for (const r of out) { let s = 0; r.pts.forEach((p, i) => { if (i) s += hypot(p.x - r.pts[i - 1].x, p.y - r.pts[i - 1].y); p.s = s; }); r.len = s; const top = r.pts.map((p) => { const v = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const d = D(p.x + a * .5, p.y + b * .5); if (d !== null && d > p.g + .15 && d < p.g + r.w.p + .35) v.push(d); } v.sort((a, b) => a - b); return v.length > 3 ? v[v.length >> 1] : null; }); r.pts.forEach((p, i) => { const v = []; r.pts.forEach((q, j) => { if (top[j] !== null && abs(q.s - p.s) < 16) v.push(top[j] - q.g); }); v.sort((a, b) => a - b); p.h = v.length ? min(r.w.p, max(.3, v[v.length >> 1])) : r.w.p * .8; }); }
  cache.set(api.dtm, out); return out;
}

/** Anchor points: a landmark mesh reaches 128 m at most, so the walls are cut into pieces; every edge belongs to the nearest anchor. */
const AT = [[-537, -740], [-529, -681], [-124, -546], [-123, -607], [-63, -624], [-195, -486], [-27, -574], [34, -560], [-498, -626], [-447, -591], [-397, -558], [-343, -532], [-286, -505], [96, -549], [150, -519], [208, -494], [-418, -197], [-459, -245], [485, -468], [-537, -385], [719, -470], [768, -416], [803, -363], [612, -468], [755, -516], [835, -313], [546, -467], [-614, -488], [-650, -537], [-575, -436], [-81, 671], [12, 578], [55, 617], [24, 667], [10, 728], [-124, 712], [-94, 613]];
const near = (x, y) => { let b = 1e9, k = 0; AT.forEach((a, i) => { const d = hypot(a[0] - x, a[1] - y); if (d < b) { b = d; k = i; } }); return k; };
const ruis = (v) => { const s = sin(v * 12.9898) * 43758.5453; return s - Math.floor(s); }, golf = (s, l, k = 0) => { const a = Math.floor(s / l), f = s / l - a, g = f * f * (3 - 2 * f); return ruis(a + k) * (1 - g) + ruis(a + 1 + k) * g; };
const mix = (a, b, t) => a.map((v, i) => round(v + (b[i] - v) * t));

function muur(M, api, me) {
  const { far } = api, STEEN = [138, 116, 98], KORST = [178, 140, 78], GROEN = [98, 96, 80];
  for (const c of ketens(api)) { if (c.len < 1.5) continue; const P = c.pts, N = P.length, n = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(N - 1, i + 1)], u = [p.x - a.x, p.y - a.y], v = [b.x - p.x, b.y - p.y], q = (w) => { const l = hypot(...w) || 1; return [w[1] / l, -w[0] / l]; }, e = i ? q(u) : q(v), f = i < N - 1 ? q(v) : e, s = [e[0] + f[0], e[1] + f[1]], d = max(.35, (s[0] * s[0] + s[1] * s[1]) / 2); return [s[0] / d, s[1] / d]; }), base = c.w.col ?? STEEN;
    const pt = (i, d, z) => [P[i].x + n[i][0] * d, P[i].y + n[i][1] * d, z], lo = (p) => (p.low === null ? 1.5 : min(p.low, p.g - 2) - .7), H = (p) => p.g + p.h;
    if (far) { let a = 0; for (let i = 1; i < N; i++) { if (i < N - 1 && P[i].s - P[a].s < 22) continue; if (near((P[a].x + P[i].x) / 2, (P[a].y + P[i].y) / 2) === me) M.poly([pt(a, .1, lo(P[a])), pt(i, .1, lo(P[i])), pt(i, .1, H(P[i])), pt(a, .1, H(P[a]))], [[0, 0], [5, 0], [5, 2], [0, 2]], L.QUAY, base, {}); a = i; } continue; }
    for (let i = 0; i + 1 < N; i++) { const a = P[i], b = P[i + 1], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (near(x, y) !== me || b.s - a.s < .02) continue; const sm = (a.s + b.s) / 2 + x * .7, v = golf(sm, 9), kk = c.w.k * golf(sm, 14, 50), u0 = a.s / 3, u1 = b.s / 3, q = (e, f, d0, z0, d1, z1, col, layer = L.QUAY, sh = 1) => M.poly([pt(i, d0, e[0]), pt(i + 1, d0, f[0]), pt(i + 1, d1, f[1]), pt(i, d1, e[1])], [[u0, e[0] / 2.6], [u1, f[0] / 2.6], [u1, f[1] / 2.6], [u0, e[1] / 2.6]], layer, col, { shade: sh });
      const bat = (p, z) => .07 + .07 * max(0, p.g - z), col = mix(base, v > .5 ? [150, 122, 100] : [120, 106, 94], abs(v - .5) * 1.1), up = mix(col, KORST, kk), za = lo(a), zb = lo(b), ga = (a.low ?? 2.2) + .75, gb = (b.low ?? 2.2) + .75, ma = a.g - .7, mb = b.g - .7, ta = H(a), tb = H(b);
      const strook = (z0, z1, w0, w1, cl) => { if (z1 - z0 < .05 && w1 - w0 < .05) return; M.poly([pt(i, bat(a, z0), z0), pt(i + 1, bat(b, w0), w0), pt(i + 1, bat(b, w1), w1), pt(i, bat(a, z1), z1)], [[u0, z0 / 2.6], [u1, w0 / 2.6], [u1, w1 / 2.6], [u0, z1 / 2.6]], L.QUAY, cl, {}); };
      strook(za, min(ga, ma), zb, min(gb, mb), mix(col, GROEN, .6)); strook(min(ga, ma), ma, min(gb, mb), mb, col); strook(ma, ta, mb, tb, up);
      // rounded top of bricks on edge, inner face
      const cap = mix([126, 104, 86], KORST, min(.8, kk * 1.4)), D = [[.07, 0], [.12, .02], [.1, .11], [-.12, .2], [-.42, .2], [-.64, .1], [-.66, 0], [-.6, 0]]; for (let j = 0; j + 1 < D.length; j++) { const [d0, h0] = D[j], [d1, h1] = D[j + 1]; M.poly([pt(i, d0, ta + h0), pt(i + 1, d0, tb + h0), pt(i + 1, d1, tb + h1), pt(i, d1, ta + h1)], [[u0 * 3, j / 6], [u1 * 3, j / 6], [u1 * 3, (j + 1) / 6], [u0 * 3, (j + 1) / 6]], L.QUAY, cap, {}); }
      M.poly([pt(i, -.6, ta), pt(i + 1, -.6, tb), pt(i + 1, -.6, b.g - .25), pt(i, -.6, a.g - .25)], [[u0, ta / 2.6], [u1, tb / 2.6], [u1, (b.g - .25) / 2.6], [u0, (a.g - .25) / 2.6]], L.QUAY, mix(col, KORST, kk * .4), {});
      // patches of orange lichen, irregular, mostly high on the wall
      const l = b.s - a.s; if (l > 1.4) for (let k = 0; k < 2; k++) if (ruis(sm + k * 3.1) < c.w.k * .8) { const w = min(l * .46, .5 + ruis(sm + k) * 1.3), t0 = .5 + (ruis(sm * 2 + k) - .5) * max(0, 1 - 2 * w / l), hz = .35 + ruis(sm + 7 + k) * .7, zc = (e) => H(e) - .25 - hz - ruis(sm + 9 + k) * 1.1, r = Array.from({ length: 8 }, (_, j) => { const g = j * PI / 4, m = .45 + ruis(sm + j + k * 9) * .75, t = min(.99, max(.01, t0 + cos(g) * w * m / l)), z = zc(a) * (1 - t) + zc(b) * t + sin(g) * hz * m, p = pt(i, bat(a, z) + .015, z), o = pt(i + 1, bat(b, z) + .015, z); return [p[0] + (o[0] - p[0]) * t, p[1] + (o[1] - p[1]) * t, z]; }); M.poly(r, r.map((p) => [(p[0] + p[1]) / 3, p[2] / 2.6]), L.QUAY, mix(up, [176, 140, 78], .34), {}); }
    } }
}

/** Bastionder (2014, Van Roosmalen Van Gessel): triangle of grass on weathering steel over the entrance to the ruins below Bastion Oranje. Corners measured, heights from photos. */
function bastionder(M, api) {
  const A = [-61, -578], B = [-43, -581], C = [-60, -598], g = api.H(-55, -586), r = [A, C, B], z = [g + .95, g + 3.2, g + .95], roest = [128, 76, 52], q = (p, h) => [...p, h], P = [q(A, z[0]), q(C, z[1]), q(B, z[2])]; M.poly(P, P.map((p) => [p[0] / 4, p[1] / 4]), L.GRASS, [122, 146, 82], {});
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = r[i], b = r[j], pl = plane(a, b), W = pl.W, za = z[i], zb = z[j]; flat(M, pl, [[0, za - .62], [W, zb - .62], [W, zb + .06], [0, za + .06]], .06, P0, roest, { shade: 1 }); flat(M, pl, [[0, g - .4], [W, g - .4], [W, zb - .6], [0, za - .6]], -.35, i === 2 ? P0 : L.WIN_BAND, i === 2 ? roest : [92, 104, 108], { shade: .9 }); if (za - .62 < g + .5 || zb - .62 < g + .5) { const t = .42; flat(M, pl, za < zb ? [[0, g - .4], [W * t, g - .4], [W * t, za + (zb - za) * t - .6], [0, za - .6]] : [[W * (1 - t), g - .4], [W, g - .4], [W, zb - .6], [W * (1 - t), zb + (za - zb) * t - .6]], .04, P0, [116, 70, 50], { shade: 1 }); } if (i === 1 && !api.far) letters(M, (u, v) => pl.P(W - 8.2 + u, g + .55 + v + (za - zb) / W * (8.2 - u) * .92, .1), 'BASTIONDER', .34, [58, 40, 32]); }
}

export default [
  ...AT.map((at, i) => ({ id: 'd1-stadsmuur-' + (i + 1), at, build: (M, api) => muur(M, api, i) })),
  { id: 'd1-bastionder', naam: 'Bastionder', soort: 'gebouw', bag: '0796100000269751', far: 'both', build: bastionder },
  { id: 'd1-kanonnen-oranje', at: [-100, -600], build: (M, api) => { if (!api.far) for (const [x, y, r] of [[-131, -562, PI + .4], [-82, -625, -1.9], [-45, -606, -.7]]) cannon(M, x, y, api.H(x, y), r, [44, 48, 48]); } },
];
