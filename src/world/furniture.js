// Turns the compact prop list of a chunk into geometry. Runs in the worker; output uses the city vertex format.
import { L, PROP } from './format.js';
export class Builder {
  constructor(cx, cz) { this.cx = cx; this.cz = cz; this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  quad(a, b, c, d, n, col, layer = L.PLAIN, shade = 1) { const o = this.P.length / 4; for (const p of [a, b, c, d]) { this.P.push(Math.round((p[0] - this.cx) * 256), Math.round(p[1] * 256), Math.round((p[2] - this.cz) * 256), layer); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, shade * 127); this.C.push(col[0], col[1], col[2], col[3] ?? 0); } this.U.push(0, 0, 256, 0, 256, 256, 0, 256); this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  /** Box centred on x,z with base y; rot = angle of its x axis (counter-clockwise seen from above, 0 = east). */
  box(x, y, z, w, h, d, rot, col, layer) {
    const c = Math.cos(rot), s = Math.sin(rot), P = (u, v, q) => [x + u * c + v * s, y + q, z - u * s + v * c], a = w / 2, b = d / 2, N = (u, v) => [u * c + v * s, 0, -u * s + v * c];
    this.quad(P(-a, b, 0), P(a, b, 0), P(a, b, h), P(-a, b, h), N(0, 1), col, layer); this.quad(P(a, -b, 0), P(-a, -b, 0), P(-a, -b, h), P(a, -b, h), N(0, -1), col, layer);
    this.quad(P(a, b, 0), P(a, -b, 0), P(a, -b, h), P(a, b, h), N(1, 0), col, layer); this.quad(P(-a, -b, 0), P(-a, b, 0), P(-a, b, h), P(-a, -b, h), N(-1, 0), col, layer); this.quad(P(-a, b, h), P(a, b, h), P(a, -b, h), P(-a, -b, h), [0, 1, 0], col, layer);
  }
  cone(x, y0, z, r0, y1, r1, n, col, layer, under = false) { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, m = (a + b) / 2, p = (r, t, y) => [x + r * Math.cos(t), y, z + r * Math.sin(t)], sl = (r0 - r1) / Math.max(.01, Math.hypot(y1 - y0, r0 - r1)), h = Math.sqrt(Math.max(0, 1 - sl * sl)), nn = [Math.cos(m) * h, sl, Math.sin(m) * h]; this.quad(p(r0, b, y0), p(r0, a, y0), p(r1, a, y1), p(r1, b, y1), nn, k & 1 && Array.isArray(col[0]) ? col[1] : Array.isArray(col[0]) ? col[0] : col, layer); if (under) this.quad(p(r0, a, y0), p(r0, b, y0), p(.01, b, y0 + .05), p(.01, a, y0 + .05), [0, -1, 0], Array.isArray(col[0]) ? col[0] : col, layer, .6); } }
}
/** Bicycle hoop: a bent steel tube with two posts and a top bar, three-sided (18 triangles; a solid plate looked like a gravestone). P(v, q, p): v along the hoop, q up, p across it. */
const BEND = [[-1, 0, 0], [-1, .72, 1], [1, .72, 1], [1, 0, 0]], RIB = [[0, 1], [-.87, -.5], [.87, -.5]];
function hoop(b, P, col, r = .028) {
  const k = BEND.map(([s, h, m]) => RIB.map(([p, q]) => P(s * (.32 + q * r), h + m * q * r, p * r)));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const e = (j + 1) % 3, A = k[i][j], B = k[i][e], C = k[i + 1][e], D = k[i + 1][j], u = B.map((v, c) => v - A[c]), w = D.map((v, c) => v - A[c]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; b.quad(A, B, C, D, n.map((v) => v / l), col); }
}
const PARASOL = [[[176, 40, 36], [244, 240, 232]], [[34, 84, 66], [244, 240, 232]], [236, 226, 204], [198, 122, 40], [40, 56, 92], [214, 206, 190]];
export function buildFurniture(b, props, ground) {
  const wood = [142, 100, 62], iron = [40, 46, 44], stone = [176, 168, 152], bronze = [84, 104, 88];
  for (const [t, x, z, rot, size, d] of props) {
    const y = ground(x, z), c = Math.cos(rot), s = Math.sin(rot), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    if (t === PROP.LAMP) { b.cone(x, y, z, .11, y + .8, .07, 6, iron); b.cone(x, y + .8, z, .06, y + 3.7, .045, 5, iron); b.cone(x, y + 3.7, z, .1, y + 4.15, .22, 6, [250, 236, 190]); b.cone(x, y + 4.15, z, .27, y + 4.45, .03, 6, iron); }
    else if (t === PROP.BENCH) { b.box(x, y + .4, z, 1.8, .07, .45, rot, wood); const q = at(0, -.22); b.box(q[0], y + .55, q[1], 1.8, .35, .05, rot, wood); for (const u of [-.7, .7]) { const p = at(u, 0); b.box(p[0], y, p[1], .08, .4, .4, rot, iron); } }
    else if (t === PROP.BIN) { b.cone(x, y, z, .24, y + .95, .27, 8, [62, 74, 68]); b.cone(x, y + .95, z, .29, y + 1.05, .02, 8, [36, 42, 40]); }
    else if (t === PROP.CONTAINER) { b.box(x, y, z, .7, 1.15, .7, .4, [84, 92, 92]); b.box(x, y + 1.15, z, .76, .1, .76, .4, [196, 120, 40]); }
    else if (t === PROP.BIKE_RACK) { for (let u = -size / 2; u <= size / 2; u += .7) hoop(b, (v, q, p) => { const g = at(u + p, v); return [g[0], y + q, g[1]]; }, [150, 154, 156]); }
    else if (t === PROP.FOUNTAIN) { b.cone(x, y, z, 1.5, y + .55, 1.5, 10, stone, L.STONE); b.cone(x, y + .5, z, 1.5, y + .5, .01, 10, [84, 122, 130]); b.cone(x, y, z, .3, y + 1.5, .2, 8, stone); b.cone(x, y + 1.5, z, .7, y + 1.62, .05, 8, stone); }
    else if (t === PROP.STATUE) { const big = d === 'Jeroen Bosch', h = big ? 2.6 : 1; b.box(x, y, z, big ? 2 : 1.1, h * .3, big ? 2 : 1.1, 0, stone, L.STONE); b.box(x, y + h * .3, z, big ? 1.3 : .8, h * .7, big ? 1.3 : .8, 0, stone, L.STONE); const k = big ? 1.5 : 1, Y = y + h; b.cone(x, Y, z, .34 * k, Y + 1.05 * k, .22 * k, 8, bronze); b.cone(x, Y + 1.05 * k, z, .3 * k, Y + 1.35 * k, .12 * k, 8, bronze); b.cone(x, Y + 1.35 * k, z, .13 * k, Y + 1.5 * k, .17 * k, 7, bronze); b.cone(x, Y + 1.5 * k, z, .17 * k, Y + 1.7 * k, .05 * k, 7, bronze); if (big) b.box(x + .3, Y + .85, z + .2, .5, .06, .35, .3, bronze); }
    else if (t === PROP.TERRACE) { const nx = Math.max(1, Math.floor(size / 1.9)), nz = Math.max(1, Math.floor(d / 1.8)), pc = PARASOL[(Math.abs(Math.round(x * 7 + z * 13))) % PARASOL.length];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const p = at((i - (nx - 1) / 2) * 1.9, (j - (nz - 1) / 2) * 1.8), g = ground(...p); b.box(p[0], g + .7, p[1], .7, .05, .7, rot, [196, 178, 146]); b.box(p[0], g, p[1], .07, .7, .07, rot, iron); for (const u of [-.62, .62]) { const q = [p[0] + u * c, p[1] - u * s]; b.box(q[0], g + .42, q[1], .4, .05, .4, rot, [150, 112, 74]); b.box(q[0] + Math.sign(u) * .19 * c, g + .42, q[1] - Math.sign(u) * .19 * s, .04, .42, .4, rot, [150, 112, 74]); b.box(q[0], g, q[1], .3, .42, .3, rot, [84, 70, 56]); } if ((i & 1) === 0 && (j & 1) === 0) { const k = [p[0] + .95 * c, p[1] - .95 * s]; b.cone(k[0], g, k[1], .035, g + 2.35, .035, 4, [230, 226, 216]); b.cone(k[0], g + 2.2, k[1], 1.45, g + 2.75, .03, 8, pc, L.PLAIN, true); } } }
  }
}
/** Circle colliders [radius] per prop type; terraces are passable. */
export const PROP_RADIUS = { [PROP.LAMP]: .15, [PROP.BENCH]: .55, [PROP.BIN]: .3, [PROP.CONTAINER]: .5, [PROP.FOUNTAIN]: 1.5, [PROP.STATUE]: .8, [PROP.TREE]: .28 };
