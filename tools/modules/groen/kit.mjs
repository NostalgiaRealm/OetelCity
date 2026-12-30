// Building blocks of the greenery in the bake: flat pieces on the ground (lawn, bed), hedges, wooden fences, low walls, and reading green from the aerial photo.
// Everything in tile-local metres [x, y = north]. Nothing here chooses by itself: the modules groen-*.mjs give type and colour.
import { triangulate, cutOnTin, ringArea, open, bbox, clip } from '../../lib/geo.mjs';
import { robust, mixAerial, N } from '../../lib/ground.mjs';
import { L, WALL } from '../../../src/world/format.js';
import { HALF } from '../../config.mjs';

/** Shrubs and young trees that other modules put down: { x, y, h, w, soort, k: 0..1 }. groen-bomen.mjs stores them for the browser. */
export const PLANT = [];
/** rooster(crowns): writes the grass grid, called by groen-bomen.mjs as soon as it knows where the shade is. */
export const VRIJ = new Uint8Array(N * N); // 1 = pitch, court, green, allotment: no trees, shrubs or tall grass
export const VELD = { gras: [], rooster: null };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const ruis = (c, r, k) => { const d = (r() - .5) * 2 * k; return c.map((v, i) => clamp(v + d + (r() - .5) * k * .7, 0, 255)); };
/** How green is a colour of the summer photo? 0 = paving, roof, soil .. 1 = plants. Works in shadow too, because it looks at the balance of the colours. */
export const groenheid = (c) => { if (!c) return 0; const s = c[0] + c[1] + c[2]; return s < 24 ? 0 : clamp(((2 * c[1] - c[0] - c[2]) / s - .015) / .05); };

export function kit(ctx) {
  const { H, ch, segs, summer, inside, at, bld, OFF } = ctx;
  const K = { tris: 0 };
  /** Lays a polygon [ring, ...holes] on the ground, `op` metres above it, following the slope only where there is one. */
  K.plak = (poly, laag, kleur, op = .03) => {
    const r = open(poly[0]); if (r.length < 3 || Math.abs(ringArea(r)) < .2) return; let a = 0, b = 0, c = 0, n = 0, e = 0; const z = r.map((p) => H(p[0], p[1])), q = bbox(r), mx = (q[0] + q[2]) / 2, my = (q[1] + q[3]) / 2;
    { let sx = 0, sy = 0, sz = 0; const m = r.length; r.forEach((p, i) => { sx += p[0]; sy += p[1]; sz += z[i]; }); sx /= m; sy /= m; sz /= m; let xx = 0, xy = 0, yy = 0, xz = 0, yz = 0; r.forEach((p, i) => { const X = p[0] - sx, Y = p[1] - sy, Z = z[i] - sz; xx += X * X; xy += X * Y; yy += Y * Y; xz += X * Z; yz += Y * Z; }); const d = xx * yy - xy * xy; a = d > 1e-6 ? (xz * yy - yz * xy) / d : 0; b = d > 1e-6 ? (yz * xx - xz * xy) / d : 0; c = sz - a * sx - b * sy; }
    const vlak = (x, y) => a * x + b * y + c; for (let j = Math.ceil(q[1] / 2) * 2; j <= q[3]; j += 2) for (let i = Math.ceil(q[0] / 2) * 2; i <= q[2]; i += 2) e = Math.max(e, H(i, j) - vlak(i, j)); r.forEach((p, i) => { e = Math.max(e, z[i] - vlak(p[0], p[1])); }); void n; void mx; void my;
    const put = (pts, h) => { const m = [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length]; ch(m[0], m[1]).ground.poly(pts.map((p) => [p[0], p[1], h(p[0], p[1]) + op]), laag, kleur); K.tris += pts.length - 2; };
    for (const t of triangulate(poly)) if (e < .035) put(t, vlak); else cutOnTin(t, 4, -HALF, (p) => { if (Math.abs(ringArea(p)) > .01) put(p, H); });
  };
  /** Colour of the aerial photo on a piece: { kleur, groen: part that is green 0..1, n }. */
  K.lucht = (r, stap = .5) => { const q = bbox(r), s = [], g = []; let n = 0, k = 0; for (let y = q[1] + stap / 2; y < q[3]; y += stap) for (let x = q[0] + stap / 2; x < q[2]; x += stap) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } if (!c) continue; const o = at(x, y); if (o < 0 || bld[o]) continue; const v = summer(x, y); if (!v) continue; n++; const w = groenheid(v); k += w; (w > .5 ? g : s).push(v); } return { groen: n ? k / n : 0, n, gras: robust(g), steen: robust(s) }; };
  K.graskleur = (l, r, basis = [98, 126, 62], w = .5) => ruis(mixAerial(basis, l.gras, w), r, 5);
  /** Cuts a ring to a box in the axes u (along the front) and v (outward), both from point p. */
  K.vak = (ring, p, u, v, u0, u1, v0, v1) => { const d = (n) => n[0] * p[0] + n[1] * p[1], c = clip(clip(clip(clip(open(ring), -u[0], -u[1], -(u0 + d(u))), u[0], u[1], u1 + d(u)), -v[0], -v[1], -(v0 + d(v))), v[0], v[1], v1 + d(v)); const o = []; for (const q of c) if (!o.length || Math.hypot(q[0] - o.at(-1)[0], q[1] - o.at(-1)[1]) > .03) o.push(q); return o.length > 2 ? o : null; };
  const hier = (a, b) => inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); // drawn by the tile with the middle; it stops you in both
  const stukken = (a, b, max) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / max)); return Array.from({ length: n }, (_, i) => [i / n, (i + 1) / n].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); };
  /** Hedge along a line: h high, w wide. Sides, top and ends of leaf texture; the bottom is darker. */
  K.haag = (a, b, h, w, kleur, { r = Math.random, muur = true, laag = L.HEG } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .35) return; if (!hier(a, b)) { if (muur) segs.push({ a, b, k: WALL.FENCE }); return; } const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = -uy * w / 2, ny = ux * w / 2; let s = r() * 4; if (muur) segs.push({ a, b, k: WALL.FENCE });
    const P = stukken(a, b, 9), z = (p) => H(p[0], p[1]); let hh = h * (1 + (r() - .5) * .06); P.forEach(([c, d], i) => { const M = ch((c[0] + d[0]) / 2, (c[1] + d[1]) / 2).mesh, l = len / P.length, h2 = i + 1 < P.length ? h * (1 + (r() - .5) * .06) : hh, zc = z(c), zd = z(d), T = 1.6, uv = (q, y) => [(s + q) / T, y / T], k = .86; // a little narrower at the top
      for (const t of [1, -1]) { const A = [c[0] - nx * t, c[1] - ny * t], B = [d[0] - nx * t, d[1] - ny * t], C = [d[0] - nx * t * k, d[1] - ny * t * k], D = [c[0] - nx * t * k, c[1] - ny * t * k], q = [[...A, zc - .1], [...B, zd - .1], [...C, zd + h2], [...D, zc + hh]], e = [uv(0, 0), uv(l, 0), uv(l, h2), uv(0, hh)], sh = [.55, .55, .97, .97]; M.poly(t > 0 ? q : [q[1], q[0], q[3], q[2]], t > 0 ? e : [e[1], e[0], e[3], e[2]], laag, kleur, { shade: t > 0 ? sh : [.55, .55, .97, .97] }); }
      M.poly([[c[0] - nx * k, c[1] - ny * k, zc + hh], [d[0] - nx * k, d[1] - ny * k, zd + h2], [d[0] + nx * k, d[1] + ny * k, zd + h2], [c[0] + nx * k, c[1] + ny * k, zc + hh]], [uv(0, 0), uv(l, 0), uv(l, w), uv(0, w)], laag, kleur.map((v) => Math.min(255, v * 1.08)), {}); s += l; hh = h2; K.tris += 6; });
    for (const [p, t] of [[a, 1], [b, -1]]) { const M = ch(p[0], p[1]).mesh, zz = z(p); M.poly([[p[0] + nx * t, p[1] + ny * t, zz - .1], [p[0] - nx * t, p[1] - ny * t, zz - .1], [p[0] - nx * t * .86, p[1] - ny * t * .86, zz + h * .98], [p[0] + nx * t * .86, p[1] + ny * t * .86, zz + h * .98]], [[0, 0], [w / 1.6, 0], [w / 1.6, h / 1.6], [0, h / 1.6]], laag, kleur, { shade: [.55, .55, .97, .97] }); K.tris += 2; }
  };
  /** Wooden garden fence (boards on edge), seen from both sides, with posts every 1.8 m when posts is given. */
  K.schutting = (a, b, h, kleur, { laag = L.BOARDS, muur = true, palen = null, tegel = 1.5, op = 0 } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .3) return; if (muur) segs.push({ a, b, k: WALL.FENCE }); if (!hier(a, b)) return; let s = 0;
    for (const [c, d] of stukken(a, b, 9)) { const M = ch((c[0] + d[0]) / 2, (c[1] + d[1]) / 2).mesh, l = Math.hypot(d[0] - c[0], d[1] - c[1]), zc = H(c[0], c[1]) + op, zd = H(d[0], d[1]) + op; M.poly([[...c, zc - .08], [...d, zd - .08], [...d, zd + h], [...c, zc + h]], [[s / tegel, 0], [(s + l) / tegel, 0], [(s + l) / tegel, h / tegel], [s / tegel, h / tegel]], laag, kleur, { two: true, shade: [.78, .78, 1, 1] }); s += l; K.tris += 4; }
    if (palen) { const n = Math.max(1, Math.round(len / 1.8)); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; ch(x, y).mesh.box(x, y, H(x, y) - .05, .055, .055, h + .1, L.PLAIN, palen, { rot: Math.atan2(b[1] - a[1], b[0] - a[0]) }); K.tris += 10; } }
  };
  /** Open metal fence: two rails and a post every 1.5 m. */
  K.hek = (a, b, h, kleur, { muur = true } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .3) return; if (muur) segs.push({ a, b, k: WALL.FENCE }); if (!hier(a, b)) return;
    for (const [c, d] of stukken(a, b, 9)) { const M = ch((c[0] + d[0]) / 2, (c[1] + d[1]) / 2).mesh, zc = H(c[0], c[1]), zd = H(d[0], d[1]); for (const z of [.12, h - .06]) M.poly([[...c, zc + z], [...d, zd + z], [...d, zd + z + .05], [...c, zc + z + .05]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, kleur, { two: true }); K.tris += 8; }
    const n = Math.max(1, Math.round(len / 1.5)); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; ch(x, y).mesh.box(x, y, H(x, y) - .05, .025, .025, h + .05, L.PLAIN, kleur, { top: false }); K.tris += 8; }
  };
  /** Low brick wall with a cap. */
  K.muurtje = (a, b, h, kleur, { w = .2, muur = true, dek = [168, 162, 150], laag = L.BRICK } = {}) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .3) return; if (muur) segs.push({ a, b, k: WALL.FENCE }); if (!hier(a, b)) return; const rot = Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (const [c, d] of stukken(a, b, 10)) { const x = (c[0] + d[0]) / 2, y = (c[1] + d[1]) / 2, l = Math.hypot(d[0] - c[0], d[1] - c[1]), z = Math.min(H(c[0], c[1]), H(d[0], d[1]), H(x, y)) - .1, t = Math.max(H(c[0], c[1]), H(d[0], d[1])) + h; ch(x, y).mesh.box(x, y, z, l / 2, w / 2, t - z, laag, kleur, { rot, s: .5, tl: L.CONCRETE, tc: dek }); K.tris += 10; }
  };
  if (ctx.niv?.gated) for (const f of ['haag', 'schutting', 'hek', 'muurtje']) { const teken = K[f]; K[f] = (a, b, ...rest) => { for (const l of ctx.niv.gated([a, b])) teken(l[0], l.at(-1), ...rest); }; } // an opening where a way of the map crosses the border
  K.binnen = (p) => inside(p); K.OFF = OFF;
  return K;
}
