// Walls and posts of one chunk as typed arrays with a grid of 8 m, so that a collision question costs no memory and little time. Made in the worker. No three.js.
import { CHUNK, WALL, PROP } from './format.js';
import { PROP_RADIUS } from './furniture.js';

export const GRID = 8;
/**
 * meta.props in world metres, s = streams of the chunk, cx, cz = its centre, foot(x, z) = where a thing without a height of its own stands, tall = are there several levels here?
 * Returns { n, P: ax, az, bx, bz, r per item (m from the centre; posts have a = b and r > 0), Y: from, to (m NAP, infinite = no limit), K: kind, x0, z0, w, h, start, items: the grid }
 */
export function walls(meta, s, cx, cz, foot, tall) {
  const nS = s.segK.length, Z = s.segZ, T = s.tree ?? [], C = s.circ ?? [], props = meta.props.filter((p) => PROP_RADIUS[p[0]]), n = nS + props.length + T.length / 3 + C.length / 5;
  const P = new Float32Array(n * 5), Y = new Float32Array(n * 2), K = new Uint8Array(n); let k = 0, x0 = -CHUNK / 2, z0 = -CHUNK / 2, x1 = CHUNK / 2 - .01, z1 = CHUNK / 2 - .01;
  const put = (a, b, c, d, r, kind, lo, hi) => { P.set([a, b, c, d, r], k * 5); Y[k * 2] = lo; Y[k * 2 + 1] = hi; K[k++] = kind; const m = r + .01; x0 = Math.min(x0, a - m, c - m); x1 = Math.max(x1, a + m, c + m); z0 = Math.min(z0, b - m, d - m); z1 = Math.max(z1, b + m, d + m); };
  for (let i = 0; i < nS; i++) { const lo = Z ? Z[i * 2] : -32768, hi = Z ? Z[i * 2 + 1] : 32767; put(s.seg[i * 4] / 128, s.seg[i * 4 + 1] / 128, s.seg[i * 4 + 2] / 128, s.seg[i * 4 + 3] / 128, 0, s.segK[i], lo === -32768 ? -Infinity : lo / 64, hi === 32767 ? Infinity : hi / 64); }
  const post = (x, z, r, y, h) => { if (y === undefined && tall) y = foot(cx + x, cz + z); put(x, z, x, z, r, WALL.PROP, y === undefined ? -Infinity : y - .5, y === undefined ? Infinity : y + h); };
  for (const p of props) post(p[1] - cx, p[2] - cz, PROP_RADIUS[p[0]], p[7], 3);
  for (let i = 0; i < T.length; i += 3) post(T[i] / 128, T[i + 1] / 128, PROP_RADIUS[PROP.TREE], undefined, 4);
  for (let i = 0; i < C.length; i += 5) { const free = !C[i + 3] && !C[i + 4]; if (free) post(C[i] / 128, C[i + 1] / 128, C[i + 2] / 128, undefined, 3); else put(C[i] / 128, C[i + 1] / 128, C[i] / 128, C[i + 1] / 128, C[i + 2] / 128, WALL.PROP, C[i + 3] / 64, C[i + 4] / 64); }
  x0 = Math.floor(x0 / GRID) * GRID; z0 = Math.floor(z0 / GRID) * GRID; const w = Math.floor((x1 - x0) / GRID) + 1, h = Math.floor((z1 - z0) / GRID) + 1, start = new Uint32Array(w * h + 1);
  const each = (cb) => { for (let i = 0; i < k; i++) { const o = i * 5, m = P[o + 4] + .01, u0 = Math.floor((Math.min(P[o], P[o + 2]) - m - x0) / GRID), u1 = Math.floor((Math.max(P[o], P[o + 2]) + m - x0) / GRID), v0 = Math.floor((Math.min(P[o + 1], P[o + 3]) - m - z0) / GRID), v1 = Math.floor((Math.max(P[o + 1], P[o + 3]) + m - z0) / GRID); for (let v = Math.max(0, v0); v <= Math.min(h - 1, v1); v++) for (let u = Math.max(0, u0); u <= Math.min(w - 1, u1); u++) cb(v * w + u, i); } };
  each((c) => { start[c + 1]++; }); for (let c = 0; c < w * h; c++) start[c + 1] += start[c]; const at = start.slice(), items = new Uint16Array(start[w * h]); each((c, i) => { items[at[c]++] = i; });
  return { n: k, P, Y, K, x0, z0, w, h, start, items };
}
