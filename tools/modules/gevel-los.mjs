// Things of the facade maker that belong to no building: canopies on posts of their own. (Tanks, silos and pumps: werkterrein.mjs.)
// Measured: outline (topographic map) and height (laser). Invented: colours and the number of posts.
import { L } from '../../src/world/format.js';
import { hash } from '../lib/geo.mjs';
import { LOS, TANK } from '../lib/gevel/meten.mjs';
const VOL = [[0, 0], [1, 0], [1, 1], [0, 1]], KLEUR = [[222, 222, 216], [92, 98, 102], [196, 200, 200], [70, 96, 82], [140, 146, 148]];
export default {
  naam: 'gevel-los', volgorde: 45,
  bouw(ctx) {
    let n = 0; for (const l of LOS) {
      if (!ctx.inside(l.c)) continue; n++; const M = ctx.ch(l.c[0], l.c[1]).mesh, r = l.ring, z = l.z, tank = l.tank !== undefined, d = tank ? .8 : l.opp > 40 ? .35 : .16, c = tank ? TANK[l.tank % TANK.length] : KLEUR[hash(l.id) % KLEUR.length];
      M.poly(r.map((p) => [...p, z]), r.map((p) => [p[0] / 3, p[1] / 3]), L.FLATROOF, [132, 132, 128], {}); M.poly([...r].reverse().map((p) => [...p, z - d]), r.map(() => [0, 0]), L.PLAIN, [214, 214, 208], { shade: .72 });
      let dicht = -1; if (l.loods) { let best = -1; r.forEach((a, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]), nx = (q[1] - a[1]) / len, ny = -(q[0] - a[0]) / len; let hard = 0; for (let s = .1; s < 1; s += .2) { const o = ctx.at(a[0] + (q[0] - a[0]) * s + nx * 2.5, a[1] + (q[1] - a[1]) * s + ny * 2.5), v = o >= 0 ? ctx.surf[o] & 31 : 0; if (v === 1 || v === 3 || v === 5 || v === 8) hard++; } const score = len * (1 - hard * .15); if (len > 3 && score > best) { best = score; dicht = i; } }); } // invented: an open shed has its closed side away from the yard
      // a round roof has only short edges: its posts are counted along the edge as a whole (invented, like the others)
      const dik = l.loods && l.opp > 100 ? .13 : .06, om = r.reduce((t, a, i) => t + Math.hypot(r[(i + 1) % r.length][0] - a[0], r[(i + 1) % r.length][1] - a[1]), 0), stap = Math.min(dik > .1 ? 6 : 4, om / 4), paal = (x, y) => { const gr = ctx.H(x, y); if (z - d - gr > 1.6) M.box(x, y, gr - .1, dik, dik, z - d - gr + .1, L.PLAIN, c.map((v) => v * .85), {}); }; let ver = stap;
      r.forEach((a, i) => { const q = r[(i + 1) % r.length], len = Math.hypot(q[0] - a[0], q[1] - a[1]); if (len < .12) { ver += len; return; } const nx = (q[1] - a[1]) / len, ny = -(q[0] - a[0]) / len; M.poly([[...a, z - d], [...q, z - d], [...q, z], [...a, z]], VOL, L.PLAIN, c, { shade: .95 }); if (i === dicht) { const g0 = ctx.H(...a) - .1, g1 = ctx.H(...q) - .1, u = len / 2, W = [[...a, g0], [...q, g1], [...q, z - d], [...a, z - d]]; M.poly(W, [[0, 0], [u, 0], [u, 1.4], [0, 1.4]], L.DAMWAND, [168, 172, 172], {}); M.poly([...W].reverse(), [[0, 1.4], [u, 1.4], [u, 0], [0, 0]], L.DAMWAND, [150, 154, 154], { shade: .7 }); return; } if (tank) return; if (len < 1.2) { if (ver >= stap - .3) { paal(a[0] + (q[0] - a[0]) * .5 - nx * .2, a[1] + (q[1] - a[1]) * .5 - ny * .2); ver = len / 2; } else ver += len; return; } const m = Math.max(1, Math.round(len / (dik > .1 ? 6 : 4))); for (let s = 0; s < m; s++) { const t = (s + .06) / m; paal(a[0] + (q[0] - a[0]) * t - nx * .2, a[1] + (q[1] - a[1]) * t - ny * .2); } ver = len * (1 - (m - .94) / m); });
    } return `${n} canopies`;
  },
};
