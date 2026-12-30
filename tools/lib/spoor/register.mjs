// What the register (BGT, layer spoor) knows about rails and ProRail's design geometry does not:
//   verleng(G)   the last metres of a track, up to its buffer stop
//   oudSpoor(G)  old tracks that lie loose beside the line, cut off at both ends. No train can get there, so they stay out of the graph; the bake draws them (tools/lib/spoor/oud.json)
import fs from 'node:fs';
import path from 'node:path';
import { STAD, RD0 } from '../../stad/tegels.mjs';
import { ahnAt } from './bron.mjs';
import { at, project } from './lijn.mjs';
const r3 = (v) => +v.toFixed(3), TAU = 2 * Math.PI, turn = (h) => ((h % TAU) + TAU) % TAU;
let alle = null;
/** Middle lines of all rails in the register: [{id, owner, l: [[x, z], ...]}], x east, z south. */
export function rails() {
  if (alle) return alle; const seen = new Set(), T = path.join(STAD, 't'); alle = [];
  for (const t of fs.readdirSync(T).sort()) { const f = path.join(T, t, 'bgt', 'spoor.json'); if (!fs.existsSync(f)) continue;
    for (const { geometry: g, properties: p } of JSON.parse(fs.readFileSync(f, 'utf8')).features ?? []) { if (!g || p.eind_registratie || p.functie !== 'trein' || seen.has(p.lokaal_id)) continue; seen.add(p.lokaal_id); for (const l of g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []) alle.push({ id: p.lokaal_id, owner: p.bronhouder, l: l.map(([x, y]) => [x - RD0.x, RD0.y - y]) }); } }
  return alle;
}
const afstand = (l, x, z) => { let m = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = l[i], dx = l[i + 1][0] - a, dz = l[i + 1][1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; };
/** A track that ends (going south) at least 10 m before its rails do in the register goes on straight up to their end. In 2026 one: a track of the depot south of the station, 25 m short of its buffer stop (seen on the aerial photo). */
export function verleng(G) {
  const uit = []; for (const n of G.nodes) { if (n.e.length !== 1) continue; const e = G.edges[n.e[0]]; if (e.b !== n.id) continue; const p = at(e, e.L), dx = Math.sin(p.h), dz = -Math.cos(p.h), R = rails().filter((r) => afstand(r.l, p.x, p.z) < 70); let d = 0;
    while (d < 60 && R.some((r) => afstand(r.l, p.x + dx * (d + .5), p.z + dz * (d + .5)) < .8)) d += .5;
    if (d < 10 || d >= 60) continue; const g = Math.abs(p.g) < .001 ? 0 : p.g; e.h.push([e.L, p.x, p.z, p.h, d, 0, 0]); e.v.push([e.L, p.y, g, g, d]); e.L += d; Object.assign(n, { x: p.x + dx * d, z: p.z + dz * d, y: p.y + g * d }); uit.push([e.id, r3(d)]); }
  return uit;
}
/** Two arcs from P to Q that leave P with heading a and arrive in Q with heading b (compass radians). */
function bogen([x0, z0], a, [x1, z1], b) {
  const v = [x1 - x0, z0 - z1], A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)], t = [A[0] + B[0], A[1] + B[1]], vt = v[0] * t[0] + v[1] * t[1], vv = v[0] ** 2 + v[1] ** 2, n = 2 * (1 - A[0] * B[0] - A[1] * B[1]), d = n < 1e-9 ? vv / (2 * vt) : (-vt + Math.sqrt(vt * vt + n * vv)) / n;
  const M = [x0 + (v[0] + d * (A[0] - B[0])) / 2, z0 - (v[1] + d * (A[1] - B[1])) / 2], boog = ([x, z], h, [u, w]) => { const l = Math.hypot(u - x, w - z), s = Math.atan2(u - x, z - w) - h, k = Math.atan2(Math.sin(s), Math.cos(s)); return [x, z, h, Math.abs(k) < 1e-7 ? l : l * k / Math.sin(k), 2 * Math.sin(k) / l]; };
  const p = boog([x0, z0], a, M); return [p, boog(M, a + p[3] * p[4], [x1, z1])];
}
export function oudSpoor(G) {
  const dichtbij = (x, z, r) => G.edges.some((e) => project(e, x, z, r)), los = rails().filter(({ l }) => { let n = 0, m = 0, w = 0; for (let i = 0; i + 1 < l.length; i++) { const L = Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); for (let s = 5; s < L || !n; s += 10) { const t = Math.min(1, s / L), x = l[i][0] + (l[i + 1][0] - l[i][0]) * t, z = l[i][1] + (l[i + 1][1] - l[i][1]) * t; n++; if (dichtbij(x, z, 2.5)) m++; else if (dichtbij(x, z, 15)) w++; if (s >= L) break; } } return m < n * .1 && w > n * .8; });
  const rijen = los.map((r) => ({ ids: [r.id], l: r.l })); for (let nog = true; nog;) { nog = false; for (let i = 0; i < rijen.length && !nog; i++) for (let j = 0; j < rijen.length && !nog; j++) { if (i === j) continue; const p = rijen[i].l.at(-1); for (const om of [0, 1]) { const q = om ? [...rijen[j].l].reverse() : rijen[j].l; if (Math.hypot(q[0][0] - p[0], q[0][1] - p[1]) < .1) { rijen[i].l = [...rijen[i].l, ...q.slice(1)]; rijen[i].ids.push(...rijen[j].ids); rijen.splice(j, 1); nog = true; break; } } } }
  return rijen.filter(({ l }) => l.length > 3 && l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0) > 100).map(({ l, ids }, nr) => {
    l = l.filter((p, i) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 2); const n = l.length, kk = l.slice(1).map((p, i) => Math.atan2(p[0] - l[i][0], l[i][1] - p[1])), len = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])), H = l.map((_, i) => { if (!i || i === n - 1) return null; const a = kk[i - 1], b = a + Math.atan2(Math.sin(kk[i] - a), Math.cos(kk[i] - a)); return (a * len[i] + b * len[i - 1]) / (len[i] + len[i - 1]); });
    H[0] = 2 * kk[0] - H[1]; H[n - 1] = 2 * kk[n - 2] - H[n - 2]; const e = { n: 'old', oud: 1, ids, L: 0, h: [], v: [] }; for (let i = 0; i + 1 < n; i++) for (const [x, z, h, L, k] of bogen(l[i], H[i], l[i + 1], H[i + 1])) { e.h.push([r3(e.L), r3(x), r3(z), +turn(h).toFixed(7), r3(L), +k.toFixed(9), +k.toFixed(9)]); e.L += L; }
    // height: the laser saw stones and sleepers between the rails; on the tracks beside it that is 0.19 m below the top of the rail. Smoothed over 40 m
    e.v = [[0, 0, 0, 0, e.L]]; const m = Math.ceil(e.L / 5), z = []; for (let i = 0; i <= m; i++) { const p = at(e, e.L * i / m), w = []; for (const u of [-.5, -.25, 0, .25, .5]) { const v = ahnAt('dsm', p.x + Math.cos(p.h) * u, -(p.z + Math.sin(p.h) * u)); if (v === v) w.push(v); } w.sort((a, b) => a - b); z.push(w.length > 2 ? w[w.length >> 1] + .19 : NaN); }
    const med = z.map((_, i) => { const w = z.slice(Math.max(0, i - 4), i + 5).filter((v) => v === v).sort((a, b) => a - b); return w[w.length >> 1]; }), y = med.map((_, i) => { const w = med.slice(Math.max(0, i - 4), i + 5).filter((v) => v === v); return w.reduce((a, b) => a + b, 0) / w.length; }), d = e.L / m;
    e.v = y.slice(1).map((v, i) => { const g = (v - y[i]) / d; return [r3(i * d), +y[i].toFixed(4), +g.toFixed(7), +g.toFixed(7), r3(d)]; }); e.L = r3(e.L); e.nr = nr; return e; });
}
