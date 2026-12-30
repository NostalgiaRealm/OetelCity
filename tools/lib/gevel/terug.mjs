// Fronts that step back. Where an upper part of a building stands further back than the part below it, the 3D model often laid one slanting plane through the lower roof, the front and the higher roof:
// a "roof" of sometimes twenty metres high. The laser tells where the front really stands: the lower roof lies in front of it, the higher one behind it.
import { normal } from '../mesh.mjs';
import { at, R } from '../ground.mjs';
import { fillPoly } from '../geo.mjs';

const HOOG = 3.2, OPP = 9; // from one storey up
/** Changes b.f22: such a face becomes an upright wall (terug: true, with windows like any front) with flat strips in front of it and behind it. A slope the laser follows stays a roof. dsm: heights of the laser per 0.5 m. Returns the m2. */
export function terug(b, dsm) {
  let m2 = 0, muren = null; b.steil = [0, 0];
  for (const f of [...b.f22]) {
    if (!f.roof || f.rings.length > 1) continue; const r = f.rings[0], n = normal(r); if (n[2] > .5 || n[2] < .02 || n[3] < OPP) continue;
    let z0 = 1e9, z1 = -1e9; for (const p of r) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); } if (z1 - z0 < HOOG || z1 < b.ground + 6.5) continue;
    // the direction of the wall: that of the outer wall that comes closest, else straight down the slope
    const hl = Math.hypot(n[0], n[1]), dal = [n[0] / hl, n[1] / hl]; muren ??= b.f22.filter((g) => !g.roof && !g.onder).map((g) => normal(g.rings[0])).filter((m) => m[3] > 6 && Math.abs(m[2]) < .1).map((m) => { const l = Math.hypot(m[0], m[1]); return [m[0] / l, m[1] / l, m[3]]; });
    let q = dal, best = 0; for (const [x, y, o] of muren) { const c = x * dal[0] + y * dal[1]; if (c > .8) { const w = Math.sqrt(Math.min(o, 200)) * (c - .7); if (w > best) { best = w; q = [x, y]; } } }
    const d = (p) => p[0] * q[0] + p[1] * q[1], D = r.map(d), d0 = Math.min(...D), d1 = Math.max(...D), helling = hl / n[2], tol = Math.max(.9, .3 * helling), C = []; let op = 0;
    fillPoly(R, [r], (o, i, j) => { const x = R.min + (i + .5) * R.res, y = R.min + (j + .5) * R.res, h = dsm[o]; if (!(h > -900)) return; const e = h - (r[0][2] - (n[0] * (x - r[0][0]) + n[1] * (y - r[0][1])) / n[2]); if (Math.abs(e) <= tol) op++; else C.push([x * q[0] + y * q[1], e > 0 ? 1 : -1]); });
    b.steil[1] += n[3]; if (op > .5 * (op + C.length) && d1 - d0 > 1) continue; // the laser follows the slope: a real steep roof
    // the front: as many low places as possible in front of it, as many high ones as possible behind it
    let F = (d0 + d1) / 2; if (C.length) { C.sort((a, c) => a[0] - c[0]); let s = 0, top = -1e9; for (const [, e] of C) s -= e; for (let i = 0; i <= C.length; i++) { if (i) s += 2 * C[i - 1][1]; if (i < C.length && i && C[i][0] - C[i - 1][0] < .01) continue; if (s > top) { top = s; F = !i ? d0 : i === C.length ? d1 : (C[i - 1][0] + C[i][0]) / 2; } } } if (F - d0 < .45) F = d0; if (d1 - F < .45) F = d1;
    const N = r.length, ring = []; r.forEach((p, i) => { const s = r[(i + 1) % N], a = D[i] - F, c = D[(i + 1) % N] - F; ring.push(p); if (a * c < 0 && Math.abs(a) > .02 && Math.abs(c) > .02) { const t = a / (a - c); ring.push([p[0] + (s[0] - p[0]) * t, p[1] + (s[1] - p[1]) * t, p[2] + (s[2] - p[2]) * t]); } });
    const naar = new Map(ring.map((p) => { const t = F - d(p); return [p, Math.abs(t) < .02 ? p : [p[0] + q[0] * t, p[1] + q[1] * t, p[2]]]; })), wand = ring.map((p) => naar.get(p)), w = normal(wand); if (w[3] < 4 || w[0] * q[0] + w[1] * q[1] < .9) continue;
    b.f22.splice(b.f22.indexOf(f), 1, { roof: false, edge: false, terug: true, rings: [wand] }); m2 += w[3]; b.steil[0] += n[3];
    ring.forEach((p, i) => { const s = ring[(i + 1) % ring.length], v = [p, s, naar.get(s), naar.get(p)].filter((e, k, l) => l.indexOf(e) === k); if (v.length < 3) return; const m = normal(v); if (m[3] > .02) b.f22.push(Math.abs(m[2]) > .5 ? { ...f, rings: [m[2] > 0 ? v : v.reverse()] } : { roof: false, edge: false, rings: [v] }); });
  }
  return m2;
}
