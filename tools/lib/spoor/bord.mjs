// Signs, posts and other small things of the railway, made of flat faces. x east, y north, h = m NAP. Directions are unit vectors [x, y].
import { L } from '../../../src/world/format.js';
import { glyph } from '../../../src/world/letters.js';
export const BLAUW = [22, 52, 118], WIT = [232, 231, 226], GEEL = [236, 186, 28], ZWART = [34, 36, 38], GRIJS = [152, 156, 158], DONKER = [52, 56, 60], ROOD = [178, 36, 32];
const Z = [[0, 0], [0, 0], [0, 0], [0, 0]], V01 = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Upright panel, seen from the side n points to. (x, y, h) = middle of its lower edge, r = to the right for who reads it. */
export function vlak(M, [x, y, h], n, w, hh, col, { layer = L.PLAIN, uv = V01, shade = 1 } = {}) { const r = [-n[1], n[0]], a = [x - r[0] * w / 2, y - r[1] * w / 2], b = [x + r[0] * w / 2, y + r[1] * w / 2]; M.poly([[...a, h], [...b, h], [...b, h + hh], [...a, h + hh]], layer === L.PLAIN ? Z : uv, layer, col, { shade }); }
/** Width in metres of a text with capitals of 'kap' metres. */
export const breedte = (s, kap) => [...s].reduce((t, c) => t + glyph(c).w, 0) * kap / 100;
/** A text on an upright face, seen from n; o = middle of the text on the baseline. The background gets the colour bg. */
export function tekst(M, [x, y, h], n, s, kap, { zwart = false, bg = BLAUW, shade = 1, links = false } = {}) {
  const r = [-n[1], n[0]], k = kap / 100; let u = links ? 0 : -breedte(s, kap) / 2; for (const c of s) { const g = glyph(c), w = g.w * k, a = [x + r[0] * u, y + r[1] * u], b = [x + r[0] * (u + w), y + r[1] * (u + w)]; u += w; if (c === ' ') continue; M.poly([[...a, h + g.lo * k], [...b, h + g.lo * k], [...b, h + g.hi * k], [...a, h + g.hi * k]], [[g.u0, g.v0], [g.u1, g.v0], [g.u1, g.v1], [g.u0, g.v1]], zwart ? L.LETTER_ZWART : L.LETTER_WIT, bg, { shade }); }
}
/** Flat sign with a text on one or both sides; o = middle of its lower edge. */
export function bord(M, [x, y, h], n, w, hh, s, kap, { zwart = false, bg = BLAUW, twee = false, dik = .04, rand = GRIJS, shade = 1 } = {}) {
  M.box(x, y, h, w / 2, dik / 2, hh, L.PLAIN, rand, { rot: Math.atan2(n[0], -n[1]), shade: shade * .92 });
  for (const q of twee ? [1, -1] : [1]) { const m = [n[0] * q, n[1] * q], p = (d) => [x + m[0] * d, y + m[1] * d]; vlak(M, [...p(dik / 2 + .006), h + .015], m, w - .03, hh - .03, bg, { shade }); if (s) tekst(M, [...p(dik / 2 + .012), h + (hh - kap) / 2], m, s, kap, { zwart, bg, shade }); }
}
/** Post: square (4 faces) or round (n faces). */
export function paal(M, x, y, h, hoog, r, col, { n = 4, shade = .95, rot = 0, r1 = r } = {}) { M.frustum(x, y, h, r * (n === 4 ? 1.414 : 1), h + hoog, r1 * (n === 4 ? 1.414 : 1), n, L.PLAIN, col, { rot: rot + (n === 4 ? Math.PI / 4 : 0), shade, cap: true }); }
/** Straight bar between two points in space, square section 2r. */
export function staaf(M, a, b, r, col, { layer = L.PLAIN, shade = 1, kop = false } = {}) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); if (l < 1e-3) return; const t = d.map((v) => v / l), s = Math.hypot(t[0], t[1]) > .05 ? [t[1], -t[0], 0] : [1, 0, 0], m = Math.hypot(...s), u = s.map((v) => v / m), w = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
  const P = (p, i) => { const [c, e] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return p.map((v, k) => v + (u[k] * c + w[k] * e) * r); };
  for (let i = 0; i < 4; i++) M.poly([P(a, i + 1), P(a, i), P(b, i), P(b, i + 1)], Z, layer, col, { shade }); if (kop) { M.poly([P(b, 3), P(b, 2), P(b, 1), P(b, 0)], Z, layer, col, { shade }); }
}
