// Lays thin things (paint, kerbs) on the street with as few triangles as the ground allows: a flat stretch is one piece, over a hump it is divided until it follows.
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** poly: convex, counter-clockwise, [x, y] per point. hoogte(x, y) = height of the road. uit(points [x, y, z], x, y of the middle) draws one piece. Returns the triangles. */
export function leg(poly, hoogte, dz, uit, tol = .014, diep = 0) {
  const n = poly.length, h = poly.map((p) => hoogte(p[0], p[1])); let lang = 0, k = 0, fout = 0, cx = 0, cy = 0, ch = 0;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > lang) { lang = l; k = i; } cx += a[0] / n; cy += a[1] / n; ch += h[i] / n; }
  const a = poly[k], b = poly[(k + 1) % n], ha = h[k], hb = h[(k + 1) % n]; if (lang > 1.2) { for (const t of lang > 9 ? [.12, .25, .37, .5, .63, .75, .88] : [.25, .5, .75]) fout = Math.max(fout, Math.abs(hoogte(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - ha - (hb - ha) * t)); if (n > 3 || lang > 3) fout = Math.max(fout, Math.abs(hoogte(cx, cy) - ch) * .7); }
  if ((fout > tol || lang > 48) && diep < 9 && lang > .9) { // through the middle of the longest side, to the opposite side
    const m = mid(a, b); let q = -1, best = 1e9; for (let i = 0; i < n; i++) { if (i === k) continue; const c = poly[i], d = poly[(i + 1) % n], e = mid(c, d), w = Math.abs(Math.hypot(e[0] - a[0], e[1] - a[1]) - Math.hypot(e[0] - b[0], e[1] - b[1])) - Math.hypot(d[0] - c[0], d[1] - c[1]) * .5; if (w < best) { best = w; q = i; } }
    const o = mid(poly[q], poly[(q + 1) % n]), A = [m], B = [o]; for (let i = (k + 1) % n; ; i = (i + 1) % n) { A.push(poly[i]); if (i === q) break; } A.push(o); for (let i = (q + 1) % n; ; i = (i + 1) % n) { B.push(poly[i]); if (i === k) break; } B.push(m); return leg(A, hoogte, dz, uit, tol, diep + 1) + leg(B, hoogte, dz, uit, tol, diep + 1);
  }
  if (Math.max(...h) - Math.min(...h) > .3 + lang * .25) return 0; // from a street onto a deck
  uit(poly.map((p, i) => [p[0], p[1], h[i] + dz]), cx, cy); return n - 2;
}
