// The roads as a directed graph (OpenStreetMap), and the way a bus takes between two stops: the cheapest way that stays close to the line in the timetable. World metres, y north.
import fs from 'node:fs';
import path from 'node:path';
import { STAD } from '../stad/tegels.mjs';
import { rd } from './verzamel.mjs';

const HARD = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|busway|road)(_link)?$/, SOFT = /^(pedestrian|track|footway|cycleway)$/, yes = (v) => /^(yes|designated|official|permissive|only)$/.test(v ?? ''), no = (v) => /^(no|private|use_sidepath)$/.test(v ?? '');
const G = 40; // grid cell (m)
export const SNEL = { motorway: 100, trunk: 80, primary: 80, secondary: 50, tertiary: 50, unclassified: 50, residential: 30, living_street: 15, service: 25, busway: 40, pedestrian: 15 };

export class Net {
  constructor() {
    this.ways = []; this.X = []; this.Y = []; this.uit = []; this.E = []; this.grid = new Map(); const node = new Map(), id = (g) => { const k = `${g.lat},${g.lon}`; let i = node.get(k); if (i === undefined) { i = this.X.length; node.set(k, i); const p = rd(g.lat, g.lon); this.X.push(p[0]); this.Y.push(p[1]); this.uit.push([]); } return i; };
    this.lijn = new Map(); for (const r of JSON.parse(fs.readFileSync(path.join(STAD, 'osm/ovroutes.json'), 'utf8')).elements) { const nr = r.tags?.ref; if (!nr) continue; const s = this.lijn.get(nr) ?? this.lijn.set(nr, new Set()).get(nr); for (const m of r.members ?? []) if (m.type === 'way' && !/platform|stop/.test(m.role)) s.add(m.ref); }
    const all = new Set([...this.lijn.values()].flatMap((s) => [...s]));
    for (const e of JSON.parse(fs.readFileSync(path.join(STAD, 'osm/ways.json'), 'utf8')).elements) {
      const t = e.tags ?? {}, h = t.highway, bus = yes(t.bus) || yes(t.psv) || h === 'busway' || t.service === 'bus' || all.has(e.id); if (!h || !(HARD.test(h) || (SOFT.test(h) && bus)) || t.area === 'yes') continue;
      const shut = (no(t.access) || no(t.motor_vehicle) || no(t.vehicle)) && !bus, one = t.oneway === '-1' ? -1 : t.oneway === 'yes' || t.oneway === '1' || t.junction === 'roundabout' || /^motorway/.test(h) ? 1 : 0, ow = (t['oneway:bus'] === 'no' || t['oneway:psv'] === 'no' || /opposite/.test(t.busway ?? '')) ? 0 : one, cls = h.replace('_link', '');
      const lanes = +t.lanes || 0, back = one ? 0 : +t['lanes:backward'] || (lanes > 1 ? Math.floor(lanes / 2) : 1), w = this.ways.length; let v = parseFloat(t.maxspeed); if (!(v > 0)) v = SNEL[cls] ?? 50;
      this.ways.push({ id: e.id, t, cls, one, bus, busway: h === 'busway', lanes, vo: one ? lanes || 0 : +t['lanes:forward'] || (lanes > 1 ? lanes - back : 1), ach: back, v, hoog: (parseInt(t.layer) || 0) || (t.bridge && t.bridge !== 'no' ? 1 : 0), brug: !!t.bridge && t.bridge !== 'no', tunnel: !!t.tunnel && t.tunnel !== 'no', shut, f: (bus ? .85 : 1) * (shut ? 8 : 1) * (cls === 'service' && !bus ? 1.6 : 1) * (SOFT.test(h) ? 1.5 : 1) });
      const P = e.geometry.map(id); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(this.X[b] - this.X[a], this.Y[b] - this.Y[a]); if (L < .01) continue; if (ow >= 0) this.#edge(a, b, L, w, i - 1, 1); if (ow <= 0) this.#edge(b, a, L, w, i - 1, -1); }
    }
  }
  /** Middle lines of all roads, for vlak.mjs. */
  middens() { const seen = new Set(), o = []; for (const e of this.E) { const k = e.a < e.b ? `${e.a},${e.b}` : `${e.b},${e.a}`; if (seen.has(k)) continue; seen.add(k); o.push({ l: [[this.X[e.a], this.Y[e.a]], [this.X[e.b], this.Y[e.b]]] }); } return o; }
  #edge(a, b, L, w, i, dir) { const k = this.E.length, ax = this.X[a], ay = this.Y[a], bx = this.X[b], by = this.Y[b]; this.E.push({ k, a, b, L, w, i, dir, h: Math.atan2(bx - ax, by - ay) }); this.uit[a].push(k); const n = Math.ceil(L / G); let last = ''; for (let q = 0; q <= n; q++) { const c = `${Math.floor((ax + (bx - ax) * q / n) / G)},${Math.floor((ay + (by - ay) * q / n) / G)}`; if (c === last) continue; last = c; const l = this.grid.get(c); if (l) l.push(k); else this.grid.set(c, [k]); } }
  bij(x, y, r = G) { const o = new Set(), n = Math.ceil(r / G), i = Math.floor(x / G), j = Math.floor(y / G); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const k of this.grid.get(`${i + a},${j + b}`) ?? []) o.add(k); return o; }
  opE(k, x, y) { const e = this.E[k], ax = this.X[e.a], ay = this.Y[e.a], dx = this.X[e.b] - ax, dy = this.Y[e.b] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (e.L * e.L))); return { s: u * e.L, d: Math.hypot(ax + dx * u - x, ay + dy * u - y) }; }
  /** Way from place A to B ({x, y, a: heading or null}) along the line Q ([[x, y], ...]); lijnen = numbers that drive it, los = how far A and B may lie from the road (m). {e: [edges], s0, s1, kosten} or null. */
  weg(A, B, Q, lijnen = [], ver = 70, los = 40) {
    const near = new Map(), C = new Map(), member = lijnen.map((n) => this.lijn.get(n)).filter(Boolean); for (let i = 1; i < Q.length; i++) { const L = Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]), n = Math.max(1, Math.ceil(L / 25)); for (let q = 0; q <= n; q++) for (const k of this.bij(Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * q / n, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * q / n, ver)) near.set(k, 1); }
    const dq = (x, y) => { let b = 1e9; for (let i = 1; i < Q.length; i++) { const ax = Q[i - 1][0], ay = Q[i - 1][1], dx = Q[i][0] - ax, dy = Q[i][1] - ay, l = dx * dx + dy * dy, u = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0, d = (ax + dx * u - x) ** 2 + (ay + dy * u - y) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
    const prijs = (k) => { let c = C.get(k); if (c === undefined) { const e = this.E[k], w = this.ways[e.w], d = (dq(this.X[e.a], this.Y[e.a]) + dq(this.X[e.b], this.Y[e.b]) + 2 * dq((this.X[e.a] + this.X[e.b]) / 2, (this.Y[e.a] + this.Y[e.b]) / 2)) / 4; const m = member.length && member.some((s) => s.has(w.id)); C.set(k, c = (1 + (Math.min(d, 90) / 8) ** 2) * w.f * (m ? .55 : 1)); } return c; };
    const ends = (P) => { const o = []; for (const k of this.bij(P.x, P.y, 45)) { const q = this.opE(k, P.x, P.y), e = this.E[k]; if (q.d > los) continue; const da = P.a == null ? 0 : Math.abs(Math.atan2(Math.sin(e.h - P.a), Math.cos(e.h - P.a))); if (da > 1.1) continue; o.push({ k, s: q.s, c: q.d * 2.5 + (q.d > 6 ? (q.d - 6) ** 2 : 0) + da * 25 }); } return o; };
    const from = ends(A), to = new Map(ends(B).map((q) => [q.k, q])), best = new Map(), open = []; let hit = null; // binary heap on cost
    const push = (q) => { let i = open.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (open[p].c <= q.c) break; open[i] = open[p]; i = p; } open[i] = q; }, pop = () => { const t = open[0], q = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].c < open[c].c) c++; if (open[c].c >= q.c) break; open[i] = open[c]; i = c; } open[i] = q; } return t; };
    for (const q of from) { const z = to.get(q.k); if (z && z.s > q.s) push({ k: q.k, c: q.c + (z.s - q.s) * prijs(q.k) + z.c, p: null, s0: q.s, end: z.s }); push({ k: q.k, c: q.c + (this.E[q.k].L - q.s) * prijs(q.k), p: null, s0: q.s }); }
    while (open.length) { const q = pop(); if (q.end !== undefined) { hit = q; break; } if (best.has(q.k)) continue; best.set(q.k, q); const e = this.E[q.k]; for (const n of this.uit[e.b]) { if (!near.has(n) || best.has(n)) continue; const f = this.E[n], t = Math.abs(Math.atan2(Math.sin(f.h - e.h), Math.cos(f.h - e.h))), c = q.c + (t > 2.6 ? 500 : t > 1.9 ? 80 : t > .6 ? 6 : 0), z = to.get(n), p = prijs(n); if (z) push({ k: n, c: c + z.s * p + z.c, p: q, end: z.s }); push({ k: n, c: c + f.L * p, p: q }); } }
    if (!hit) return null; const e = []; let s0 = 0; for (let q = hit; q; q = q.p) { e.unshift(q.k); s0 = q.s0 ?? s0; } return { e, s0, s1: hit.end, kosten: hit.c };
  }
  /** Close points along a way: {x, y, h, w (way), dir, e, s (length so far)} about every metre, corners kept. */
  punten(r) { const o = []; let s = 0; r.e.forEach((k, n) => { const e = this.E[k], a = n ? 0 : r.s0, b = n === r.e.length - 1 ? r.s1 : e.L, m = Math.max(1, Math.round((b - a))); const dx = (this.X[e.b] - this.X[e.a]) / e.L, dy = (this.Y[e.b] - this.Y[e.a]) / e.L; for (let i = n ? 1 : 0; i <= m; i++) { const u = a + (b - a) * i / m; o.push({ x: this.X[e.a] + dx * u, y: this.Y[e.a] + dy * u, h: e.h, w: e.w, dir: e.dir, e: k, s: s + u - a }); } s += b - a; }); return o; }
}
