// Moerputtenbrug (1885-1890): railway bridge of the former Langstraat line through the nature reserve, now a footpath.
// MEASURED: axis, 36 spans of 16.6 m, width, the 35 piers and two abutments (topographic map); heights of path 7.3, girders 7.85 and pier heads 6.6 m NAP (laser). The piers were built for two tracks, so they stick
// out about 5 m on the north side. FROM PHOTOS (Wikimedia Commons 2012-2025): ochre riveted lattice girders with knee plates, rusty rails, grey sleepers, steel path between the rails, round brick piers with a stone head.
// INVENTED: number of panels per span (10), the few thin posts on the north girder.
import { L, bar, balk, los, prism, vlak, cos, sin, PI } from './d7-kit.mjs';
const A = [-3552.44, -272.55], l = 598.07, t = [-.97778, .2095], n = [t[1], -t[0]], N = 36, S = l / N; // u along the bridge from east to west, v to the north
const P = (u, v, z) => [A[0] + t[0] * u + n[0] * v, A[1] + t[1] * u + n[1] * v, z], OK = [198, 150, 88], OKL = [212, 176, 118], OKD = [172, 122, 70], ROEST = [112, 66, 46], HOUT = [126, 122, 110], STAAL = [92, 94, 94], STEEN = [150, 104, 84], KAP = [146, 142, 130];
const PAD = 7.3, TOP = 7.86, ONDER = 6.74, G = 1.72, V0 = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Horizontal strip from u0 to u1, v0 to v1. */
const strip = (M, u0, u1, v0, v1, z, col, layer = L.PLAIN, uv = V0) => los(M, [P(u0, v0, z), P(u0, v1, z), P(u1, v1, z), P(u1, v0, z)], uv, layer, col, { n: [0, 0, 1, 1] });
function pijler(M, u, far, land) {
  const v0 = -2.97, v1 = 7.17, r = land ? 1.1 : .68, L2 = [], ring = (q, cut) => { const o = [], R = r + q, C = (s) => { const e = cut ? [P(u + s * R, 2.15), P(u + s * (R - .012), 2.24), P(u + s * R, 2.33)] : []; return s > 0 ? e : e.reverse(); }; /* a notch of 1 cm just outside the deck: else the long side counts as one wall, partly without a height limit, and stops you on the bridge */ if (land) return [P(u - R, v0 - 1 - q), P(u + R, v0 - 1 - q), ...C(1), P(u + R, v1 + 1 + q), P(u - R, v1 + 1 + q), ...C(-1)].map((p) => p.slice(0, 2)); const k = far ? 2 : 6; for (let i = 0; i <= k; i++) { const a = PI + PI * i / k; o.push(P(u + R * cos(a), v0 + r + R * sin(a))); } o.push(...C(1)); for (let i = 0; i <= k; i++) { const a = PI * i / k; o.push(P(u + R * cos(a), v1 - r + R * sin(a))); } o.push(...C(-1)); return o.map((p) => p.slice(0, 2)); };
  const ccw = (q) => { let s = 0; q.forEach((p, i) => { const b = q[(i + 1) % q.length]; s += p[0] * b[1] - b[0] * p[1]; }); return s < 0 ? q.reverse() : q; };
  prism(M, ccw(ring(0, !far)), 1.3, 6.1, L.BRICK, STEEN); if (far) { prism(M, ccw(ring(.1)), 6.1, 6.6, L.PLAIN, KAP, { cap: L.PLAIN }); return; }
  const k = ccw(ring(.16)); prism(M, k, 6.12, 6.5, L.CONCRETE, KAP); vlak(M, [k], 6.12, L.PLAIN, [96, 92, 84], { down: true }); const b = ccw(ring(.04)); k.forEach((p, i) => { const j = (i + 1) % k.length; los(M, [[...p, 6.5], [...k[j], 6.5], [...b[j], 6.62], [...b[i], 6.62]], V0, L.CONCRETE, KAP); }); vlak(M, [b], 6.62, L.CONCRETE, [152, 150, 134]);
  for (const s of [-G, G]) balk(M, P(u - .3, s, 6.68), P(u + .3, s, 6.68), .5, .14, [92, 90, 84], { ends: true });
}
/** Spans k0 to k1 with the pier at the end of each. */
const deel = (k0, k1) => (M, api) => {
  for (let k = k0; k < k1; k++) { const u0 = k * S, u1 = u0 + S;
    if (k === 0) pijler(M, .2, api.far, true); pijler(M, k === N - 1 ? l - .2 : u1, api.far, k === N - 1);
    for (const s of [-G, G]) { const b = Math.sign(s);
      if (api.far) { balk(M, P(u0, s, 7.3), P(u1, s, 7.3), .4, 1.1, OK); continue; }
      balk(M, P(u0 + .03, s, TOP - .05), P(u1 - .03, s, TOP - .05), .46, .1, OKL); balk(M, P(u0 + .03, s, ONDER + .05), P(u1 - .03, s, ONDER + .05), .4, .1, OK); balk(M, P(u0, s, TOP - .19), P(u1, s, TOP - .19), .1, .18, OK); // flanges and the upper angle iron
      const m = 10, q = (S - .06) / m; for (let i = 0; i <= m; i++) { const u = u0 + .03 + i * q + (i === m ? -.06 : i ? 0 : .06), dik = i === 0 || i === m; balk(M, P(u, s, ONDER + .1), P(u, s, TOP - .1), dik ? .2 : .1, .1, OKD); if (i === m) continue;
        const h = i < m / 2; bar(M, P(u, s, h ? TOP - .16 : ONDER + .12), P(u + q, s, h ? ONDER + .12 : TOP - .16), .13, OK, { up: [n[0], n[1], 0] });
        if (i) { const w = b * -.52, c = [P(u, s + b * -.05, TOP - .14), P(u, s + b * -.05, PAD + .03), P(u, s + w, PAD + .03), P(u, s + b * -.1, TOP - .14)]; for (const r of [c, [...c].reverse()]) M.poly(r, V0, L.PLAIN, OK, { shade: .96 }); } } }
    if (api.far) continue;
    strip(M, u0, u1, -2.12, 2.12, PAD + .012, [66, 68, 62]); // dark gap below the sleepers
    for (let i = 0, m = 22; i < m; i++) { const u = u0 + (i + .5) * S / m, d = (k * 31 + i * 17) % 7; balk(M, P(u, -1.3 - d * .01, PAD + .03), P(u, 1.28 + d * .012, PAD + .03), .26, .09, HOUT.map((v) => v - 14 + d * 4), { ends: true }); }
    for (const s of [-.76, .76]) { balk(M, P(u0, s, PAD + .1), P(u1, s, PAD + .1), .075, .1, ROEST); strip(M, u0, u1, s - .09, s + .09, PAD + .082, [84, 54, 42]); }
    strip(M, u0, u1, -.62, .62, PAD + .1, STAAL, L.CONCRETE, [[0, 0], [.35, 0], [.35, S / 3.6], [0, S / 3.6]]); for (const s of [-1, 1]) los(M, [P(s > 0 ? u0 : u1, s * .62, PAD), P(s > 0 ? u1 : u0, s * .62, PAD), P(s > 0 ? u1 : u0, s * .62, PAD + .1), P(s > 0 ? u0 : u1, s * .62, PAD + .1)], V0, L.PLAIN, [60, 60, 60]);
    if (k % 3 === 1) M.box(...P(u0 + 2, G + .3, 0).slice(0, 2), ONDER + .5, .03, .03, 2, L.PLAIN, [196, 160, 110], {});
  }
};
const stuk = [[0, 2], [2, 8], [8, 14], [14, 20], [20, 26], [26, 31], [31, 36]];
export default stuk.map(([a, b], i) => ({ id: `d3-moerputtenbrug-${i + 1}`, ...(i === 3 ? { naam: 'Moerputtenbrug', soort: 'brug' } : {}), at: P((a + b) / 2 * S, 0).slice(0, 2), brug: true, build: deel(a, b) }));
