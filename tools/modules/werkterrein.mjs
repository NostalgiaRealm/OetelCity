// Yards and farmyards: storage tanks, feed silos, settling tanks, pumps of petrol stations.
// Measured: place and outline (topographic map), height (laser). Wind turbines: src/world/werk/molens.js.
// Seen on photos: the feed factory in De Rietvelden (grey-white steel with ring seams), farm silos. Invented: colours, ladders, where the pumps stand under their canopy.
import { L } from '../../src/world/format.js';
import { hash, ringArea } from '../lib/geo.mjs';
import { at } from '../lib/ground.mjs';
import { LOS, TANK } from '../lib/gevel/meten.mjs';

const VOL = [[0, 0], [1, 0], [1, 1], [0, 1]], TAU = Math.PI * 2;
/** Round body with straight or sloping walls. */
function ton(M, x, y, r0, r1, z0, z1, n, la, c, { mu = 4, mz = 2, shade = 1 } = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, U = Math.max(1, Math.round(TAU * Math.max(r0, r1) / mu)), p = (t, r, z) => [x + Math.cos(t) * r, y + Math.sin(t) * r, z], u0 = i / n * U, u1 = (i + 1) / n * U, v = (z1 - z0) / mz; const q = r1 < .02 ? [p(a, r0, z0), p(b, r0, z0), p(a, 0, z1)] : r0 < .02 ? [p(a, 0, z0), p(b, r1, z1), p(a, r1, z1)] : [p(a, r0, z0), p(b, r0, z0), p(b, r1, z1), p(a, r1, z1)]; M.poly(q, q.length === 3 ? [[u0, 0], [u1, 0], [u0, v]] : [[u0, 0], [u1, 0], [u1, v], [u0, v]], la, c, { shade }); } }
function dingen(ctx) {
  if (ctx.werk) return ctx.werk; const uit = []; for (const o of ctx.bgt('overigbouwwerk')) { const m = /opslagtank|voedersilo|bezinkbak/.exec(`${o.p.type} ${o.p.plus_type}`)?.[0]; if (!m) continue; for (const p of o.polys ?? []) {
    const R = p[0], A = Math.abs(ringArea(R)); if (A < 1) continue; const c = [0, 1].map((k) => (Math.min(...R.map((q) => q[k])) + Math.max(...R.map((q) => q[k]))) / 2); if (!ctx.inside(c)) continue; const r = Math.sqrt(A / Math.PI), gr = ctx.H(c[0], c[1]), h = []; for (let a = 0; a < 16; a++) for (const f of [.15, .4, .65, .85]) { const k = at(c[0] + Math.cos(a * .393) * r * f, c[1] + Math.sin(a * .393) * r * f); if (k >= 0) h.push(ctx.dsm[k] - ctx.dtm[k]); } h.sort((p, q) => p - q); uit.push({ m, c, r, gr, id: hash(o.id ?? `${c}`), h: h.length ? h[Math.floor(h.length * .7)] : 0, top: h.length ? h[h.length - 1] : 0, bi: R.length < 8 }); } }
  return (ctx.werk = uit);
}
const STAAL = [[214, 215, 208], [196, 200, 200], [226, 226, 220], [178, 184, 184], [206, 200, 184]], SILO = [[222, 216, 196], [206, 210, 206], [120, 140, 122], [232, 230, 220], [190, 184, 168]];
export default {
  naam: 'werkterrein', volgorde: 46,
  bouw(ctx) {
    const t = {}; for (const d of dingen(ctx)) {
      const M = ctx.ch(d.c[0], d.c[1]).mesh, [x, y] = d.c; t[d.m] = (t[d.m] ?? 0) + 1; if (d.m === 'bezinkbak') { ton(M, x, y, d.r, d.r, d.gr - .2, d.gr + 1.1, 20, L.CONCRETE, [176, 172, 160], { mu: 2.4, mz: 2.7 }); M.box(x, y, d.gr + 1.15, d.r, .5, .12, L.PLAIN, [150, 154, 154], { rot: d.id % 6 }); continue; }
      if (d.m === 'voedersilo') { // on legs, cone below and above
        const r = Math.min(d.r, 1.9), h = d.h > 4 && d.h < 22 ? d.h : 6.4, c = SILO[d.id % SILO.length], z = d.gr, n = 9; for (let i = 0; i < 4; i++) M.box(x + Math.cos(i * 1.571 + .78) * r * .82, y + Math.sin(i * 1.571 + .78) * r * .82, z - .1, .05, .05, 2.5, L.PLAIN, [140, 144, 144], {}); ton(M, x, y, .25, r, z + .9, z + 2.3, n, L.PLAIN, c, { shade: .84 }); ton(M, x, y, r, r, z + 2.3, z + h - r * .5, n, L.SANDWICH, c); ton(M, x, y, r, .2, z + h - r * .5, z + h, n, L.PLAIN, c); continue; }
      const h = Math.max(2.2, Math.min(32, d.h > 1.6 ? d.h : d.r > 3 ? 7 : 3.4)), c = STAAL[d.id % STAAL.length], n = d.r > 6 ? 22 : d.r > 2.5 ? 14 : 9; ton(M, x, y, d.r, d.r, d.gr - .2, d.gr + h, n, L.SANDWICH, c); ton(M, x, y, d.r, .1, d.gr + h, d.gr + h + d.r * .14, n, L.PLAIN, c.map((v) => v * .94)); if (h > 4 && d.r > 1.6) { const a = d.id % 6, p = (s, e, z) => [x + Math.cos(a) * (d.r + e) - Math.sin(a) * s, y + Math.sin(a) * (d.r + e) + Math.cos(a) * s, z]; for (const s of [-.24, .2]) M.poly([p(s, .14, d.gr), p(s + .05, .14, d.gr), p(s + .05, .14, d.gr + h + .9), p(s, .14, d.gr + h + .9)], VOL, L.PLAIN, [120, 124, 124], {}); for (let z = .8; z < h; z += .8) M.poly([p(-.24, .14, d.gr + z), p(.25, .14, d.gr + z), p(.25, .14, d.gr + z + .06), p(-.24, .14, d.gr + z + .06)], VOL, L.PLAIN, [120, 124, 124], {}); if (d.r > 3) for (const [u, v] of [[.55, .62], [1.02, 1.09]]) { const nn = Math.min(16, n); ton(M, x, y, d.r - .1, d.r - .1, d.gr + h + u, d.gr + h + v, nn, L.PLAIN, [150, 154, 154]); } }
    }
    // pumps under the canopy of a petrol station
    let pomp = 0; for (const l of [...LOS, ...ctx.bs.flatMap((b) => b.g?.luifels ?? [])]) { if (l.tank === undefined || !ctx.inside(l.c)) continue; let a = 0, best = 0; l.ring.forEach((p, i) => { const q = l.ring[(i + 1) % l.ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len > best) { best = len; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); const u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], U = l.ring.map((p) => p[0] * u[0] + p[1] * u[1]), V = l.ring.map((p) => p[0] * v[0] + p[1] * v[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), nu = Math.max(1, Math.round((u1 - u0) / 7)), nv = Math.max(1, Math.min(3, Math.floor((v1 - v0) / 6.2))), M = ctx.ch(l.c[0], l.c[1]).mesh, kl = TANK[l.tank % TANK.length];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = u0 + (i + .5) * (u1 - u0) / nu, q = v0 + (j + .5) * (v1 - v0) / nv, x = u[0] * p + v[0] * q, y = u[1] * p + v[1] * q, gr = ctx.H(x, y); pomp++; M.box(x, y, gr - .05, 2, .55, .2, L.CONCRETE, [196, 192, 180], { rot: a }); M.box(x, y, gr + .15, .42, .26, 1.7, L.PLAIN, [226, 228, 224], { rot: a }); M.box(x, y, gr + 1.2, .3, .275, .42, L.PLAIN, [40, 46, 52], { rot: a }); M.box(x, y, gr + 1.85, .5, .3, .3, L.PLAIN, kl, { rot: a }); M.box(x + u[0] * 1.5, y + u[1] * 1.5, gr, .12, .12, Math.max(1, l.z - gr), L.PLAIN, [214, 216, 212], { rot: a }); } }
    return { ...t, pompen: pomp };
  },
  ver(ctx) { for (const d of dingen(ctx)) { const F = ctx.farAt(d.c[0], d.c[1]); if (!F) continue; if (d.m === 'opslagtank' && d.r > 2.5) { const h = Math.max(2.2, Math.min(32, d.h > 1.6 ? d.h : 7)); ton(F, d.c[0], d.c[1], d.r, d.r, d.gr, d.gr + h, 8, L.PLAIN, STAAL[d.id % STAAL.length]); ton(F, d.c[0], d.c[1], d.r, .1, d.gr + h, d.gr + h + d.r * .14, 8, L.PLAIN, STAAL[d.id % STAAL.length]); } } },
};
