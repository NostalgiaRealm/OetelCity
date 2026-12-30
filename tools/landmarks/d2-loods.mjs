// Grondstoffenloods at the pond (1950): long shed under twelve concrete shells, each with a glass front to the north, now restaurants. Measured: outline
// (BAG), the shape and the 8.73 m rhythm of the shells (AHN). From photos: white edges of the shells, glass below them, brown brick ends.
import { L, plane, vlak, doos, prisma, trek, dist, min, max } from './d2-kit.mjs';

const beton = [206, 202, 190], steen = [118, 82, 66], G = 6.85, A = [-1000, -357.2], B = [-1025.9, -457.1], l = dist(A, B), t = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-t[1], t[0]], P = (d, v, z) => [A[0] + t[0] * d + n[0] * v, A[1] + t[1] * d + n[1] * v, z]; // d along the shed (from north to south), v across it (0..18 to the east)
const KROMME = [[0, 15.5], [1, 15.36], [2, 15.12], [3, 14.75], [4, 14.2], [5, 13.55], [6, 12.75], [7, 12.05], [8.73, 11.85]], STAP = 8.73, D0 = 1.9, BR = 18;
function loods(M, { far }) {
  const K = far ? [KROMME[0], KROMME[4], KROMME[8]] : KROMME, U = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = -1; i < 12; i++) { const d0 = D0 + STAP * i, pts = K.map(([d, z]) => [d0 + d, z]).filter(([d]) => d > -.9 && d < l + 1.2).map(([d, z]) => [max(0, min(l, d)), z]); if (pts.length < 2) continue;
    for (let k = 0; k + 1 < pts.length; k++) { const [a, za] = pts[k], [b, zb] = pts[k + 1]; if (b - a < .05) continue; M.poly([P(a, -.5, za), P(b, -.5, zb), P(b, BR + .5, zb), P(a, BR + .5, za)], [[0, a / 4], [0, b / 4], [4, b / 4], [4, a / 4]], L.CONCRETE, beton, {}); // shell
      for (const v of [0, BR]) { const o = v ? .5 : -.5, F = (q, layer, col, uv) => M.poly(v ? q : q.slice().reverse(), v ? uv : uv.slice().reverse(), layer, col, {}); // side: glass under the shell, its white edge
        F([P(b, v, G + .7), P(a, v, G + .7), P(a, v, za - .3), P(b, v, zb - .3)], L.D2_GLAS, [92, 98, 100], [[b / 5, 0], [a / 5, 0], [a / 5, (za - G - 1) / 5], [b / 5, (zb - G - 1) / 5]]); if (far) continue;
        F([P(b, v + o, zb - .5), P(a, v + o, za - .5), P(a, v + o, za), P(b, v + o, zb)], L.PLAIN, [226, 224, 214], U); M.poly([P(a, v, za - .5), P(b, v, zb - .5), P(b, v + o, zb - .5), P(a, v + o, za - .5)], U, L.PLAIN, beton, { two: true, shade: .7 }); } }
    if (d0 > 0) { M.poly([P(d0, BR, 11.9), P(d0, 0, 11.9), P(d0, 0, 15.4), P(d0, BR, 15.4)], [[0, 0], [3, 0], [3, .6], [0, .6]], L.D2_GLAS, [120, 126, 126], { two: true }); if (!far) for (const v of [-.25, BR + .25]) M.box(...P(d0 + .1, v).slice(0, 2), G - .3, .24, .24, 8.7, L.PLAIN, [222, 220, 210], { rot: Math.atan2(t[1], t[0]) }); } }
  for (const v of [0, BR]) { const a = P(v ? l : 0, v), b = P(v ? 0 : l, v), pl = plane(b, a); vlak(M, pl, 0, pl.W, G - .6, G + .7, .04, L.BRICK, steen, {}); }
  for (const e of [0, 1]) { const a = P(e ? l : 0, e ? 0 : BR), b = P(e ? l : 0, e ? BR : 0), pl = plane(a, b); if (e) vlak(M, pl, 0, pl.W, G - .6, 13, 0, L.BRICK, steen, {}); else vlak(M, pl, 0, pl.W, G - .6, 12.3, 0, L.BRICK, steen, {}); if (!far) { doos(M, pl, -.3, pl.W + .3, e ? 12.9 : 12.1, e ? 13.3 : 12.5, .2, L.PLAIN, [226, 224, 214], { b: -.4 }); for (let u = 2.4; u < pl.W - 2; u += 3.4) vlak(M, pl, u, u + 2, G + .2, G + 3, .04, L.D2_RUIT, [60, 66, 68], { uv: [2, 1] }); } }
  prisma(M, [[-999.3, -452.7], [-992.7, -454.4], [-984.2, -421.8], [-989.7, -420.4], [-991.3, -421.8]], G - .6, 10.6, L.BRICK, steen, { kap: [L.FLATROOF, [128, 128, 124]] }); // annex on the pond side
}
export default [{ id: 'd2-grondstoffenloods', naam: 'Grondstoffenloods', soort: 'gebouw', bag: '0796100000228002', build: loods }];
