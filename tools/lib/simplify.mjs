// Simplifies polygon rings so that borders shared by two polygons stay identical (no cracks).
// A vertex is fixed when it does not have exactly two neighbours over all rings; chains between fixed
// vertices are simplified in a direction-independent way.
import { segDist, open } from './geo.mjs';
const key = (p) => Math.round(p[0] * 1000) * 4194304 + Math.round(p[1] * 1000);
function rdp(p, e, keep, a, b) { let m = 0, k = 0; for (let i = a + 1; i < b; i++) { const d = segDist(p[i][0], p[i][1], p[a], p[b]); if (d > m) { m = d; k = i; } } if (m > e) { keep[k] = 1; rdp(p, e, keep, a, k); rdp(p, e, keep, k, b); } }
export function simplifyShared(rings, tol) {
  const nb = new Map(); const add = (a, b) => { let s = nb.get(a); if (!s) nb.set(a, s = new Set()); s.add(b); };
  const R = rings.map((r) => { const o = open(r).filter((p, i, a) => key(p) !== key(a[(i + 1) % a.length])); const k = o.map(key); k.forEach((v, i) => { const n = k[(i + 1) % k.length]; add(v, n); add(n, v); }); return { o, k }; });
  return R.map(({ o, k }) => {
    const n = o.length; if (n < 5) return [...o, o[0]];
    let fix = k.map((v, i) => nb.get(v).size !== 2 ? i : -1).filter((i) => i >= 0);
    if (!fix.length) { let a = 0, b = 0; k.forEach((v, i) => { if (v < k[a]) a = i; if (v > k[b]) b = i; }); fix = [a, b].sort((p, q) => p - q); }
    else if (fix.length === 1) { let b = -1; k.forEach((v, i) => { if (i !== fix[0] && (b < 0 || v > k[b])) b = i; }); fix = [fix[0], b].sort((p, q) => p - q); }
    const out = [];
    fix.forEach((s, q) => { const e = fix[(q + 1) % fix.length], len = (e - s + n) % n || n; let c = []; for (let i = 0; i <= len; i++) c.push(o[(s + i) % n]); const rev = key(c[0]) > key(c[len]); if (rev) c.reverse(); const keep = new Uint8Array(len + 1); keep[0] = keep[len] = 1; rdp(c, tol, keep, 0, len); c = c.filter((_, i) => keep[i]); if (rev) c.reverse(); out.push(...c.slice(0, -1)); });
    return out.length > 2 ? [...out, out[0]] : [...o, o[0]];
  });
}
