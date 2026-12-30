// The tracks around one tile, in the coordinates of the bake: x east, y NORTH, both from the middle of the tile, h = m NAP.
// Everything here depends on the graph only, never on the tile, so two neighbouring tiles cut the same track in the same pieces.
import { at, stations } from './lijn.mjs';
const CEL = 16;
/** Tracks with wooden sleepers; the others have concrete ones. Read from the 8 cm aerial photo of 2026 (sleepers darker or lighter than the stones), so not certain for each track. The old sidings east of the station (40x) are all wood. */
const HOUT = new Set('227AL 3BL 2001L 2003V 2005R 2001R 2121L 2133L 2211R 2215R 2215L 2223V 2231V main 16V'.split(' '));
export const houten = (e) => !!e.oud || /^40\d/.test(e.n) || HOUT.has(e.n);

export class Veld {
  /** oud: tracks that no train can reach (oud.json). They are drawn, but nothing looks for them: signals, wires and fences belong to the tracks in use. */
  constructor(S, OFF, HALF, rand = 80, oud = []) {
    this.S = S; this.OFF = OFF; this.HALF = HALF; this.cel = new Map(); this.E = []; this.memo = new Map();
    const R = HALF + rand;
    for (const e of S.edges) { let hit = false; for (let s = 0; ; s += 4) { const t = Math.min(s, e.L), p = at(e, t), x = p.x - OFF.x, y = -p.z - OFF.y; if (Math.abs(x) < R && Math.abs(y) < R) { hit = true; const k = `${Math.floor(x / CEL)},${Math.floor(y / CEL)}`; let l = this.cel.get(k); if (!l) this.cel.set(k, l = []); l.push(e, t); } if (t === e.L) break; } if (hit) this.E.push(e); }
    this.oud = oud.filter((e) => { for (let s = 0; s <= e.L; s += 4) { const p = at(e, s); if (Math.abs(p.x - OFF.x) < R && Math.abs(-p.z - OFF.y) < R) return true; } return false; }).map((e) => ({ ...e, id: 9e4 + e.nr }));
  }
  /** Frame at distance s of track e: x, y, h = rail top in the middle of the track, (dx, dy) along, (rx, ry) to the right, c = cant in mm (+ = left rail higher). */
  p(e, s) { const q = at(e, s); return { e, s, x: q.x - this.OFF.x, y: -q.z - this.OFF.y, h: q.y + Math.abs(q.c) / 2000, c: q.c, k: q.k, g: q.g, dx: Math.sin(q.h), dy: Math.cos(q.h), rx: Math.cos(q.h), ry: -Math.sin(q.h) }; }
  /** Point u metres right of the middle of the track, dz above the plane through both rail tops. */
  pt(p, u, dz) { return [p.x + p.rx * u, p.y + p.ry * u, p.h - p.c / 1500 * u + dz]; }
  /** Nearest point of every track within reach: [{e, s, p, d: distance, u: sideways from (x, y) as seen along that track, + = the point lies to its right}]. */
  bij(x, y, reach = 8, not = null) {
    const best = new Map(), r = Math.ceil(reach / CEL), i0 = Math.floor(x / CEL), j0 = Math.floor(y / CEL), o = [];
    for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { const l = this.cel.get(`${i},${j}`); if (l) for (let k = 0; k < l.length; k += 2) { if (l[k] === not) continue; const q = this.q(l[k], l[k + 1]), d = (q.x - x) ** 2 + (q.y - y) ** 2, b = best.get(l[k]); if (!b || d < b[0]) best.set(l[k], [d, l[k + 1]]); } }
    for (const [e, [d0, s0]] of best) { if (Math.sqrt(d0) > reach + 4) continue; let s = s0, q; for (let i = 0; i < 5; i++) { q = this.p(e, s); const t = (x - q.x) * q.dx + (y - q.y) * q.dy, n = Math.min(e.L, Math.max(0, s + t)); if (Math.abs(n - s) < 1e-3) break; s = n; } q = this.p(e, s); const d = Math.hypot(q.x - x, q.y - y); if (d <= reach) o.push({ e, s, p: q, d, u: (x - q.x) * q.rx + (y - q.y) * q.ry }); }
    return o.sort((a, b) => a.d - b.d);
  }
  q(e, s) { const k = e.id * 1e5 + s; let q = this.memo.get(k); if (!q) this.memo.set(k, q = this.p(e, s)); return q; }
  /** Tracks beside p: L and R = {d: sideways distance (0 where a switch begins), h: rail height there, e, s} or null. */
  naast(p, reach = 7.5) {
    let L = null, R = null;
    for (const n of this.bij(p.x, p.y, reach, p.e)) {
      const vx = n.p.x - p.x, vy = n.p.y - p.y, a = vx * p.dx + vy * p.dy; let u = vx * p.rx + vy * p.ry;
      const eind = n.s < 1e-3 ? 1 : n.s > n.e.L - 1e-3 ? -1 : 0; if (eind && Math.abs(a) > .05 + Math.abs(u) * .4) continue; // the track ends before or after us, it does not run beside us
      const ons = p.s < 1e-3 ? 1 : p.s > p.e.L - 1e-3 ? -1 : 0; if (eind && ons && Math.abs(u) < .05 && (n.p.dx * p.dx + n.p.dy * p.dy) * eind * ons < 0) continue; // the same track going on after a switch
      if (Math.abs(p.h - n.p.h) > 1.2) continue; // above or below us
      if (Math.abs(u) < .06) u = this.#kant(p, n) * Math.max(1e-4, Math.abs(u)); // at the tip of a switch: look where the other track goes
      const o = { d: Math.abs(u), u, h: n.p.h, e: n.e, s: n.s, p: n.p }; if (u > 0) { if (!R || o.d < R.d) R = o; } else if (!L || o.d < L.d) L = o;
    }
    return { L, R };
  }
  #kant(p, n) { for (const t of [4, -4, 9, -9, 16, -16]) { const a = p.s + t; if (a < 0 || a > p.e.L) continue; const q = this.p(p.e, a), same = q.dx * n.p.dx + q.dy * n.p.dy > 0 ? 1 : -1, b = n.s + t * same; if (b < 0 || b > n.e.L) continue; const m = this.p(n.e, b), u = (m.x - q.x) * q.rx + (m.y - q.y) * q.ry; if (Math.abs(u) > .01) return Math.sign(u); } return 1; }
  /** Distances at which track e gets a cross-section: close together in curves and where another track is near. extra = more places (borders of crossings, platforms ...). */
  lijst(e, extra = []) {
    const S0 = stations(e, 0, e.L, .006, 24), S = new Set(S0); for (let i = 0; i + 1 < S0.length; i++) { const a = S0[i], b = S0[i + 1]; if (b - a < 3.2) continue; const m = Math.ceil((b - a) / 3); let near = false; for (let k = 0; k <= m && !near; k++) { const q = this.p(e, a + (b - a) * k / m); if (Math.abs(q.x) > this.HALF + 60 || Math.abs(q.y) > this.HALF + 60) continue; const n = this.naast(q, 3.6); near = !!(n.L || n.R); } if (near) for (let k = 1; k < m; k++) S.add(a + (b - a) * k / m); }
    for (const s of extra) if (s > .02 && s < e.L - .02) S.add(s); const l = [...S].sort((a, b) => a - b); return l.filter((s, i) => !i || s - l[i - 1] > .02);
  }
}
