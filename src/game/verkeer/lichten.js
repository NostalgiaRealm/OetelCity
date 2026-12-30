// Whose turn is it: traffic signals and zebra crossings. Where they are is real (kruispunten.js, from OpenStreetMap); the order and the seconds of green are chosen.
// Nothing is drawn here. Whoever draws real signals (src/world/straat/lichten.js, S1) has two ways to join in:
//   1. ask us:   verkeer.lichten.lampen(x, z, r) -> [{ x, z, y, h, stand, id }]   a lamp for every approach within r metres: right of the stop line, h = driving direction, stand = 'rood' | 'geel' | 'groen' (now), links = the same for its left-hand lanes when they have a signal of their own, else null
//   2. decide:   lichten.bron = (edge, dir, seconds) => 'rood' | 'geel' | 'groen' | null (no signal there) | undefined (do as you like)
// Inside: stand(lane, seconds) for the end of a lane of banen.js, null = no signal, the rules of the road count; lopen(x, z, h) for somebody who wants to walk or cycle across: true = green, false = red, null = no signal.
import { SEINEN, ZEBRAS } from './kruispunten.js';
import { rang } from './banen.js';
const GEEL = 3, LEEG = 2.2, C = 64, NIETS = [];
/** Looks up points near a place without going through all of them. */
function rooster(l) { const m = new Map(); for (const p of l) { const k = Math.floor(p[0] / C) * 4096 + Math.floor(p[1] / C); let c = m.get(k); if (!c) m.set(k, c = []); c.push(p); } return (x, z, r, uit) => { uit.length = 0; for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) for (const p of m.get(i * 4096 + j) ?? NIETS) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) uit.push(p); return uit; }; }
const seinen = rooster(SEINEN), zebras = rooster(ZEBRAS), l1 = [], l2 = [], l3 = [];
/** Is there a zebra crossing within r metres? */
export const zebra = (x, z, r) => zebras(x, z, r, l3).length > 0;

export class Lichten {
  constructor(banen) { this.b = banen; this.bron = null; this.nu = 0; this.uit = []; this.van = new Map(); }
  stand(baan, nu) {
    if (this.bron) { const r = this.bron(baan.e, baan.dir, nu); if (r !== undefined) return r; }
    const p = this.plan(this.b.tros(this.b.knoop(baan.naarKnoop))); if (!p) return null; const f = p.fase.get(baan.e.id * 2 + (baan.dir > 0 ? 1 : 0)); return f === undefined ? null : this._kleur(p, f[Math.min(baan.k, f.length - 1)], nu);
  }
  _kleur(p, f, nu) { let t = (nu + p.begin) % p.duur; for (let i = 0; i < p.groen.length; i++) { const g = p.groen[i]; if (t < g) return i === f ? 'groen' : 'rood'; if (t < g + GEEL) return i === f ? 'geel' : 'rood'; t -= g + GEEL + LEEG; if (t < 0) return 'rood'; } return 'rood'; }
  /** The junction a signal belongs to: the biggest one close by. */
  _hoort(s) {
    const oud = this.van.get(s); if (oud && this.b.k.get(oud.l[0].n)?.tros === oud) return oud; let best = null, w = 0; for (const e of this.b.net.near(s[0], s[1], 46, 4, l2)) for (const n of [e.a, e.b]) { const d = Math.hypot(n.x - s[0], n.z - s[1]); if (d > 46) continue; const k = this.b.knoop(n); if (!k.kruising || k.rotonde) continue; let g = 0; for (const v of k.l) g += rang(v.e); if (g / (12 + d) > w) { w = g / (12 + d); best = k; } }
    const t = best ? this.b.tros(best) : null; this.van.set(s, t); return t;
  }
  /** The turns (radians, left is negative) of every way through the group of junctions from lane b. */
  _door(b, t, d = 0, uit = [], n = 0) { for (const c of this.b.keuzes(b)) { const w = d + c.draai; if (n < 5 && c.naar.e.len < 26 && this.b.knoop(c.naar.naarKnoop).tros === t) this._door(c.naar, t, w, uit, n + 1); else uit.push(w); } return uit; }
  _sein(t) { for (const k of t.l) if (k.kruising) for (const s of seinen(k.n.x, k.n.z, 46, [])) if (this._hoort(s) === t) return true; return false; }
  /** The phases of a group of junctions: the main road with whoever comes from opposite, then the roads across. null = no signals here. */
  plan(tros) {
    if (tros.plan !== undefined) return tros.plan; tros.plan = null; const B = this.b, l = []; if (tros.l.length >= 40 || tros.l.some((k) => k.rotonde) ) return null; const echt = this._sein(tros);
    for (const k of tros.l) for (const v of k.l) { const d = v.eind ? 1 : -1, o = B.knoop(v.eind ? v.e.a : v.e.b); if (o.tros === tros && v.e.len < 26) continue; if (!B.mag(v.e, d)) continue; const r = B.van(v.e, d); if (r.length) l.push({ e: v.e, d, h: v.h + Math.PI, n: r.length, rang: r[0].rang, baan: r[0], y: k.n.y, f: 0 }); }
    if (!echt) { let g = 0, v = 0; const top = l.filter((a) => a.rang >= 5); for (const a of top) { g += a.n; v = Math.max(v, a.e.speed); } if (g < 5 || v < 70 || v >= 90 || !top.some((a) => top.some((b) => Math.abs(Math.sin(a.h - b.h)) > .6))) return null; } // not on the map, but nobody crosses a big fast road without signals
    if (l.length < 2) return null; const H = l.reduce((m, a) => a.rang * 10 + a.n > m.rang * 10 + m.n ? a : m).h, fase = new Map(), groen = [], bij = (a, k, f) => { const key = a.e.id * 2 + (a.d > 0 ? 1 : 0); let r = fase.get(key); if (!r) fase.set(key, r = new Array(a.n).fill(f)); if (k === undefined) r.fill(f); else r[k] = f; a.f = r; };
    // Dutch signals keep the directions apart: both sides straight on and to the right together, then both to the left; without a lane of its own for turning left every side gets a turn of its own
    for (const as of [0, 1]) {
      const g = l.filter((a) => (Math.abs(Math.sin(a.h - H)) < .64 ? 0 : 1) === as); if (!g.length) continue; const heen = g.filter((a) => Math.cos(a.h - g[0].h) > 0), terug = g.filter((a) => Math.cos(a.h - g[0].h) <= 0), linksaf = (b) => { const u = this._door(b, tros); return u.length > 0 && u.every((d) => d < -.6); }, links = (a) => B.van(a.e, a.d).filter(linksaf).length, enkel = (a) => B.van(a.e, a.d).some((b) => { const u = this._door(b, tros); return u.some((d) => d < -.6) && u.some((d) => d >= -.6); }), n = (r) => Math.max(1, ...r.map((a) => a.n));
      if (!heen.length || !terug.length) { for (const a of g) bij(a, undefined, groen.length); groen.push(Math.min(16, 8 + 2.5 * n(g))); }
      else if (g.some(enkel)) for (const r of [heen, terug]) { for (const a of r) bij(a, undefined, groen.length); groen.push(Math.min(14, 7 + 2.5 * n(r))); }
      else { const L = g.some((a) => links(a) > 0); for (const a of g) { bij(a, undefined, groen.length); if (L) for (const b of B.van(a.e, a.d)) if (linksaf(b)) bij(a, b.k, groen.length + 1); } groen.push(Math.min(18, 9 + 2.5 * n(g))); if (L) groen.push(9); }
    }
    if (groen.length < 2) groen.push(8); return tros.plan = { fase, groen, duur: groen.reduce((s, g) => s + g + GEEL + LEEG, 0), begin: Math.abs(tros.l[0].n.x * 7 + tros.l[0].n.z * 3) % 60, l }; // nobody across: still 8 s for people on foot
  }
  /** Somebody at x, z wants to cross in direction h: is it green for him? */
  lopen(x, z, h) {
    const s = seinen(x, z, 40, l1); if (!s.length) return null; let best = null, d = 1e9; for (const p of s) { const t = this._hoort(p), q = t && this.plan(t); if (!q) continue; for (const a of q.l) { const b = a.baan, i = b.n - 1, e = (b.X[i] - x) ** 2 + (b.Z[i] - z) ** 2; if (e < d && Math.abs(Math.sin(b.H[i] - h)) > .5) { d = e; best = a; this.q = q; } } }
    if (d > 625) return null; for (const f of best.f) if (this._kleur(this.q, f, this.nu) !== 'rood' || this._kleur(this.q, f, this.nu + 4) !== 'rood') return false; return true;
  }
  lampen(x, z, r) {
    const seen = new Set(), uit = []; for (const s of seinen(x, z, r + 30, [])) { const t = this._hoort(s); if (!t || seen.has(t)) continue; seen.add(t); const p = this.plan(t); if (p) for (const a of p.l) { const b = a.baan, d = Math.max(0, b.len - Math.min(b.len, this.b.stop(b))), i = Math.min(b.n - 1, Math.round(d / b.ds)), h = b.H[i]; if (Math.hypot(b.X[i] - x, b.Z[i] - z) < r) uit.push({ x: b.X[i] + Math.cos(h) * 2.6, z: b.Z[i] + Math.sin(h) * 2.6, y: a.y, h, stand: this._kleur(p, a.f[0], this.nu), links: a.f.at(-1) !== a.f[0] ? this._kleur(p, a.f.at(-1), this.nu) : null, id: a.e.id * 2 + (a.d > 0 ? 1 : 0) }); } } return uit;
  }
}
