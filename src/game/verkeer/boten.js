// Boats: they sail the boat routes of the network (NET.BOAT: the waterways of OSM through the middle of the measured water) and lie along the banks.
// Which boats where is invented, after the kind of water: open sightseeing boats by day on the Binnendieze, all the same way round the loop that the network makes there; barges on the Maas, the Maximakanaal and the
// Zuid-Willemsvaart beyond it, and in the harbours; motor boats, rowing boats and canoes on the rest. Keep to the right where there is room, wait behind another boat, give way to the player.
// The sightseeing boats have a line of their own through the narrow vaults (vaarweg.js). The player's boat pushes every boat that is not a ship along or aside, so nobody can lock the player in.
//   boten.tick(dt)      moves them; boten.teken() draws them (between soep.begin and soep.end); boten.duw(x, z, r, y) solid; boten.stand() numbers for tests
import { chunkKey, chunkI, chunkJ, chunkX, chunkZ } from '../../world/heights.js';
import { NET, MASK } from '../../world/format.js';
import { soep } from './soep.js';
import { BOOT } from './boten-vormen.js';
import { VOERTUIG } from './voertuigen.js';
import { mens } from '../people-teken.js';
import { player, lowDeck } from '../player.js';
import { plek } from './plek.js';
import { gewogen } from './soorten.js';
import { zon } from './licht.js';
import { donker } from '../../world/licht.js';
import { lussen, glad, vrijeLijn, voegAan, keert, DRAAG } from './vaarweg.js';

const N = { high: [16, 560, 26], medium: [10, 420, 14], low: [6, 280, 8] }; // moving boats, up to so many metres (ships 1.7 times), moored boats per kilometre of bank
const SCHIP = /^(Maas|M[áa]ximakanaal|Diezekanaal|Industriehavens?|Rietveldenhaven)$/, HAVEN = /haven/, VAART = /^(Zuid.Willemsvaart|Dieze|Oude Dieze|Drongelens kanaal)$/;
/** The ships that tools/landmarks/d1-haven.mjs has put in the old harbour and the marina, from the aerial of 2026: [x, z of the stern, x, z of the bow, width]. Solid here; no boats of my own in that harbour. */
const AANGELEGD = [[-234.8, -464.3, -223.6, -482.6, 4.6], [-245, -447.4, -236, -461.2, 3.8], [-257.8, -421.6, -243, -445, 5], [-260.7, -394.7, -257.5, -419.2, 5.1], [-264.6, -352.8, -262, -390, 5.5]], JACHTEN = [[-201.2, -531.5, 1.1, 7.6], [-224.6, -487, 1.05, 6.5], [-254, -411.5, 1.5, 8], [-251, -585.5, 2, 7], [-245.3, -591.8, 2, 8.5], [-238.8, -598, 2, 9], [-235.9, -600.8, 2, 9.5], [-231.7, -603.7, 2, 10], [-229, -606.9, 2, 9.5], [-221.6, -611.3, 1.93, 9.5], [-217, -612.7, 1.93, 8], [-213.6, -614.8, 1.93, 9], [-210, -618, 1.93, 10], [-205.7, -620.7, 1.93, 8.5], [-201.3, -623.2, 1.93, 10.5], [-187, -632.7, 1.93, 12], [-181, -635.8, 1.93, 11.5]];
const LAK = { rondvaart: [0x1f4a35, 0x23282c, 0x5a2a20], roei: [0x2f6b4a, 0xf0ece0, 0x8a4a24, 0x2c5f94, 0xb8322a], kajak: [0xd8432a, 0xf0b81e, 0x2f8a4e, 0x2a6fb8, 0xe87820], sloep: [0x1d2f4a, 0xf0ece0, 0x2c4a3a, 0x8f1f1f, 0x4a4f55, 0x3f6f8f], jacht: [0xf3f1ea, 0xf3f1ea, 0x1d2f4a, 0xe6dcc4], schip: [0x17191c, 0x1d3150, 0x1f3d33, 0x5a2320, 0x33424e] };
const TWEE = { roei: [0xd9caa4, 0xe8e4d8, 0x9a7a52], kajak: [0xf0b81e, 0xf4f2ec, 0x1c1e21], schip: [0x1d3150, 0x5a2320, 0x2b6b50, 0x3a3f44] }, een = (l) => l[Math.random() * l.length | 0], hash = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const bij = [], p = {}, o = {}, dicht = [], draai = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export class Boten {
  static BOOT = BOOT; static LAK = LAK; // for test scripts
  constructor(engine) {
    this.W = engine.world; this.q = engine.query; this.net = this.q.net; this.n = N[engine.quality] ?? N.high; this.l = []; this.vast = new Map(); this.lus = new Map(); this.schepen = [...AANGELEGD.map(([a, b, c, d, w]) => ({ x: (a + c) / 2, z: (b + d) / 2, h: Math.atan2(c - a, b - d), t: { l: Math.hypot(c - a, d - b), b: w }, y: 2.2 })), ...JACHTEN.map(([x, z, r, l]) => ({ x, z, h: Math.PI / 2 - r, t: { l, b: l * .34 }, y: 2.2 }))]; this.rij = []; this.t = 0; this.wacht = 0; this.versie = -1; this.crowd = engine.modules.find((m) => m.name === 'crowd');
    this.W.onChunk((what, i, j) => { const k = chunkKey(i, j), at = this.rij.findIndex((r) => r[0] === k); if (at >= 0) this.rij.splice(at, 1); this.vast.delete(k); if (what === 'load') this.rij.push([k, i, j]); });
  }
  /** What sails here: 'tour', 'schip', 'vaart' or 'klein'. */
  water(e) { return this.lus.has(e) ? 'tour' : SCHIP.test(e.name) || (e.name === 'Zuid-Willemsvaart' && e.pts[0][0] > 4300) || (e.name === 'Dieze' && e.pts[0][1] < -1500) ? 'schip' : VAART.test(e.name) && e.kind !== 'vault' ? 'vaart' : 'klein'; }
  _lussen() { this.versie = this.net.version; lussen(this.net, this.lus); }
  /** Every frame. */
  tick(dt) {
    dt = Math.min(dt, .1); if (Math.hypot(player.x - this.lx, player.z - this.lz) > 80 || this.lx === undefined) this.t = 0; this.lx = player.x; this.lz = player.z; this.t += dt;
    if (this.versie !== this.net.version && (this.wacht -= dt) <= 0) { this.wacht = .8; this._lussen(); }
    if (this.rij.length) { const [k, i, j] = this.rij.shift(); this._ligplaatsen(k, i, j); }
    if ((this.nieuwT = (this.nieuwT ?? 0) - dt) <= 0) { this.nieuwT = this.t < 4 ? .12 : 1.2; this._nieuw(); }
    const [, R] = this.n; for (let i = this.l.length; i--;) { const b = this.l[i]; this._vaar(b, dt, i); const d = Math.hypot(b.x - player.x, b.z - player.z), ver = R * (b.t.schip ? 1.7 : 1); if (b.weg || d > ver + 90 || (b.sta > 25 && !this._zicht(b, d))) this.l.splice(i, 1); }
    this._speler(dt);
  }
  _zicht(b, d) { return d < (b.t.schip ? 900 : 260) && this.W.seen(b.x, b.z, b.t.l / 2 + 2, b.y); }
  /** Which kind of boat is wanted here now. */
  _soort(w) { const u = plek.uur, dag = u > 9 && u < 18.6, licht = u > 7 && u < 21.5, mooi = plek.week === 0 || plek.week === 6 ? 1.5 : 1; if (w === 'tour') return dag ? 'rondvaart' : null; if (w === 'schip') return gewogen([3, 'vracht', 2, 'zand', 1.3, 'bakken', licht ? 1.3 * mooi : .1, 'jacht', licht ? .5 * mooi : 0, 'sloep']); if (!licht) return Math.random() < .15 ? 'sloep' : null; return w === 'vaart' ? gewogen([2, 'jacht', 3 * mooi, 'sloep', 1.2, 'roei', 1.6 * mooi, 'kajak']) : gewogen([2, 'roei', 2 * mooi, 'kajak', .8, 'sloep']); }
  _nieuw() {
    if (this.l.length >= this.n[0]) return; const R = this.n[1], E = this.net.near(player.x, player.z, R * 1.7, NET.BOAT, bij); if (!E.length) return; let som = 0; for (const e of E) som += Math.min(e.len, 400); let r = Math.random() * som, e = E[0]; for (const c of E) if ((r -= Math.min(c.len, 400)) <= 0) { e = c; break; }
    const w = this.water(e), s = this._soort(w); if (!s) return; const t = BOOT[s], at = Math.random() * e.len; this.net.at(e, at, p); const d = Math.hypot(p.x - player.x, p.z - player.z); if (d > R * (t.schip ? 1.7 : 1) || d < t.l / 2 + 14) return; const y = this.q.waterLevel(p.x, p.z); if (y == null) return;
    if (this.t > 5 && this._zicht({ t, x: p.x, z: p.z, y }, d)) return; let zelfde = 0; const plaats = w === 'tour' ? 105 : t.schip ? 420 : 120; for (const b of this.l) { const a = Math.hypot(b.x - p.x, b.z - p.z); if (a < (b.t.l + t.l) / 2 + 20 || (b.w === w && a < plaats)) return; if (b.w === w) zelfde++; } if (zelfde >= (w === 'tour' ? 6 : 9) || (t.l > 5 && w === 'klein' && !this._breed(p, 3.2))) return;
    const terug = w === 'tour' ? this.lus.get(e) < 0 : Math.random() < .5, K = t.schip ? 'schip' : s, looks = this.crowd?.zitKoppen, b = { soort: s, t, w, x: p.x, z: p.z, y, h: draai(p.h + (terug ? Math.PI : 0)), v: t.snel * .8, wil: t.snel * (.85 + Math.random() * .3), pad: [], s: 0, off: 0, doel: 0, e, terug, lak: een(LAK[K]), twee: een(TWEE[K] ?? [0xd9caa4, 0x6e5a40, 0xc8ccd0]), sta: 0, rol: Math.random() * 6, slag: Math.random() * 6, zon: 1, meetT: 0, gasten: [], auto: Math.random() < .8 ? een([0x9aa0a4, 0x23364f, 0xf0efea, 0x8f1f1f]) : 0, wijkt: 0, max: 9, ruw: w === 'tour' ? [] : null };
    this._pad(b, e, terug); b.s = terug ? e.len - at : at; if (b.ruw) { this._lijn(b); while (b.werk) this._werk(b); if (b.pad.length < 20 || b.s > b.pad[b.pad.length - 1][2] - 12 || keert(b.pad, b.s + 70)) return; } if (looks) for (const z of t.zit) if (z === t.zit[0] || Math.random() < (w === 'tour' ? .86 : .6)) b.gasten.push({ zit: z, look: looks[Math.random() * looks.length | 0], x: 0, y: 0, z: 0, h: 0, rol: 0, zon: 1, anim: new Float32Array([1.5, 1.5, .5 + Math.random() * .3, Math.random() < .25 ? 1.25 : .55]) });
    if (this.t < 5) { this._meet(b); b.off = b.doel; } this.l.push(b);
  }
  /** Is there water on both sides over so many metres? */
  _breed(p, r) { const c = Math.cos(p.h), s = Math.sin(p.h); return !this.q.isLoaded(p.x, p.z) || (this.q.isBoatWater(p.x + c * r, p.z + s * r) && this.q.isBoatWater(p.x - c * r, p.z - s * r)); }
  _pad(b, e, terug) { if (b.ruw) { voegAan(b.ruw, e.pts, terug, b.s + 12); b.e = e; b.terug = terug; b.was = [...(b.was ?? []).slice(-3), e]; return; } const P = b.pad, L = e.pts; let s = P.length ? P[P.length - 1][2] : 0; for (let i = 0; i < L.length; i++) { const q = L[terug ? L.length - 1 - i : i], l = P[P.length - 1]; if (l) { const d = Math.hypot(q[0] - l[0], q[1] - l[1]); if (d < .05) continue; s += d; } P.push([q[0], q[1], s]); } b.e = e; b.terug = terug; }
  /** On to the next stretch of water, as straight on as possible (small boats sometimes turn off); at the end small boats turn round, ships stop. */
  _verder(b) {
    const n = b.terug ? b.e.a : b.e.b, P = b.ruw ?? b.pad, L = P.length, h0 = Math.atan2(P[L - 1][0] - P[L - 2][0], -(P[L - 1][1] - P[L - 2][1])); let best = null, hoog = -9;
    for (const e of n.edges) { if (e === b.e || !(e.flags & NET.BOAT) || e.gone) continue; const terug = e.a !== n, w = this.water(e); if (b.was?.includes(e) && n.edges.length > 2) continue; if (w === 'tour' ? b.w !== 'tour' || (this.lus.get(e) < 0) !== terug : b.w === 'tour' || (b.w === 'schip') !== (w === 'schip')) continue; const q = e.pts, a = q[terug ? q.length - 1 : 0], c = q[terug ? q.length - 2 : 1], k = Math.cos(Math.atan2(c[0] - a[0], -(c[1] - a[1])) - h0) + (b.t.schip ? 0 : Math.random() * .9); if (k > hoog && (k > -.3 || !b.t.schip)) { hoog = k; best = e; } }
    if (best) { this._pad(b, best, best.a !== n); return true; } b.eind = true; return false;
  }
  /** A sightseeing boat: 80 m of route ahead, with the corners off and clear of the walls. The new line is worked out over some frames while the boat still sails the old one; the metres stay the same. */
  _lijn(b) {
    const R = b.ruw, q = this.q; for (let k = 0; k < 12 && !b.eind && R[R.length - 1][2] < b.s + 80; k++) this._verder(b); let i = 0; while (i < R.length - 2 && R[i + 1][2] < b.s - 50) i++; if (i) R.splice(0, i);
    b.nieuw = glad(R); b.los = this._los(b.nieuw); b.werk = vrijeLijn(q, b.nieuw, q.waterLevel(b.x, b.z) ?? b.y, b.t.l / 2, b.t.b / 2);
  }
  _werk(b) { for (let k = 0; k < 80; k++) if (b.werk.next().done) { b.pad = b.nieuw; b.werk = b.nieuw = null; return; } }
  _los(P) { let n = 0; for (const p of P) if (!this.q.isLoaded(p[0], p[1])) n++; return n; }
  _op(b, s, uit) { const P = b.pad; let i = 1; while (i < P.length - 1 && P[i][2] < s) i++; const a = P[i - 1], c = P[i], f = Math.max(0, Math.min(1, (s - a[2]) / (c[2] - a[2] || 1))); uit.x = a[0] + (c[0] - a[0]) * f; uit.z = a[1] + (c[1] - a[1]) * f; return uit; }
  /** What lies still within r metres of x, z. */
  _stil(x, z, r) { dicht.length = 0; const kijk = (b) => { if (Math.hypot(b.x - x, b.z - z) < r + b.t.l / 2) dicht.push(b); }; for (const b of this.schepen) kijk(b); for (const l of this.vast.values()) for (const b of l) kijk(b); return dicht; }
  _vrij(x, z, m) { if (!this.q.isBoatWater(x, z) || lowDeck(this.q, x, z)) return false; for (const b of dicht) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.h), s = Math.sin(b.h); if (Math.abs(dx * c + dz * s) < b.t.b / 2 + m && Math.abs(dx * s - dz * c) < b.t.l / 2 + m + 1) return false; } return true; }
  /** The free water across the route a little ahead, and from that the place to sail: right of the middle where there is room. */
  _meet(b) {
    const q = this.q, t = b.t, hw = t.b / 2, tot = t.schip ? 34 : 14; if (b.ruw) { b.zon = q.isCovered(b.x, b.z) ? 0 : zon(this.W, b.x, b.z); b.doel = 0; if (!b.werk && b.los && this._los(b.pad) < b.los) this._lijn(b); if (b.wijkt <= 0) return; } // it keeps to its line, unless it gives way
    this._op(b, b.s + (this.t < 5 ? 0 : t.schip ? 20 : t.l / 2 + b.v * 2), p); if (!q.isLoaded(p.x, p.z)) { b.doel = t.schip ? (b.e.name === 'Maas' ? 14 : 6) : b.w === 'tour' ? 0 : b.w === 'klein' ? 1.1 : 3; return; } /* not loaded: right of the middle, by the kind of water */
    const c = Math.cos(b.h), s = Math.sin(b.h); this._stil(p.x, p.z, tot); let L = 0, R = 0, van = NaN, best = -1; for (let k = -tot; k <= tot + .5; k += .5) { const vrij = k <= tot && this._vrij(p.x + c * k, p.z + s * k, .3); if (vrij) { if (van !== van) van = k; } else if (van === van) { const tel = k - .5 - van + (b.off >= van && b.off <= k ? 3 : 0) - Math.min(Math.abs(van), Math.abs(k)) * (van <= 0 && k >= 0 ? 0 : .5); if (k - van > t.b * .7 && tel > best) { best = tel; L = van; R = k - .5; } van = NaN; } }
    if (best < 0 || (b.ruw && R - L < 5.2)) { b.doel = 0; return; } const mid = (L + R) / 2, rand = t.schip ? 2 : .5; b.doel = R - L < t.b * 2 + 1.6 ? mid : Math.max(L + hw + rand, Math.min(R - hw - rand, b.wijkt > 0 ? 99 : Math.max(mid, hw + .7))); b.zon = q.isCovered(b.x, b.z) ? 0 : zon(this.W, b.x, b.z);
  }
  _vaar(b, dt, nr) {
    const t = b.t, hl = t.l / 2, tour = !!b.ruw; let P = b.pad; b.wijkt -= dt; if (tour) { if (b.werk) this._werk(b); else if (!b.eind && b.s + 40 > P[P.length - 1][2]) this._lijn(b); P = b.pad; } if ((b.meetT -= dt) <= 0) { b.meetT = .6 + Math.random() * .3; this._meet(b); this._voor(b, nr); }
    if (!tour && !b.eind && b.s + hl + 6 > P[P.length - 1][2]) { this._verder(b); if (P.length > 60) { let i = 0; while (P[i + 2][2] < b.s - hl - 5) i++; if (i) P.splice(0, i); } }
    const rest = P[P.length - 1][2] - b.s - (t.schip ? hl + 4 : 2.5); let wil = Math.min(b.wil, b.max); if (b.eind && rest < 12) { wil = Math.min(wil, Math.max(0, rest * .25)); if (rest < 1 && !t.schip && b.w !== 'tour') { b.eind = false; b.pad = []; const e = b.e, terug = !b.terug; b.s = 0; this._pad(b, e, terug); b.off = -b.off; b.s = 2.5; } }
    this._op(b, b.s - hl * DRAAG, p); const ax = p.x, az = p.z; this._op(b, b.s + hl * DRAAG, p); const mx = (ax + p.x) / 2, mz = (az + p.z) / 2; let doel = p.x === ax && p.z === az ? b.h : Math.atan2(p.x - ax, -(p.z - az)); const dh = draai(doel - b.h), vlug = t.schip ? .05 : t.l > 5 && !tour ? .35 : .6; b.h = draai(b.h + Math.max(-vlug * dt, Math.min(vlug * dt, dh * dt * (tour ? 4 : 1.6)))); const recht = Math.cos(dh); wil *= recht > .8 ? 1 : Math.max(.12, recht);
    if (tour && wil > 0) { const bx = p.x, bz = p.z; this._op(b, b.s + hl * DRAAG + 2.5, p); if (p.x !== bx || p.z !== bz) wil *= Math.max(.35, 1 - Math.abs(draai(Math.atan2(p.x - bx, -(p.z - bz)) - doel)) * .9); } // slowly through a corner
    b.v += Math.max(-(t.schip ? .12 : .5) * dt, Math.min((t.schip ? .05 : .3) * dt, wil - b.v)); if (b.v < 0 && b.s < hl + 1) b.v = 0; b.s += b.v * dt; b.sta = Math.abs(b.v) < .08 ? b.sta + dt : 0; const zij = b.doel - b.off, m = (t.schip ? .22 : .3) * dt; b.off += Math.max(-m, Math.min(m, zij));
    const x0 = b.x, z0 = b.z; if (tour) { p.x = mx; p.z = mz; } else this._op(b, b.s, p); const c = Math.cos(b.h), s = Math.sin(b.h); if (!t.schip) { const f = Math.min(1, dt * (tour ? 7 : 1.8)), x = p.x + c * b.off, z = p.z + s * b.off; b.x += (x - b.x) * f; b.z += (z - b.z) * f; if (Math.hypot(x - b.x, z - b.z) > 9) { b.x = x; b.z = z; } } else { b.x = p.x + c * b.off; b.z = p.z + s * b.off; }
    const y = this.q.waterLevel(b.x, b.z); if (y != null) b.y += (y - b.y) * Math.min(1, dt * (Math.abs(y - b.y) > 3 ? 99 : .8)); b.rol += dt * 1.1; b.slag += dt * (b.soort === 'kajak' ? 3.2 : 2.1) * Math.max(.0, Math.min(1, b.v / .8)); b.dx = b.x - x0; b.dz = b.z - z0;
  }
  /** Who is in the way? Follow another boat; stop for the player, after a while sail back a little. */
  _voor(b, nr) {
    const c = Math.cos(b.h), s = Math.sin(b.h), hl = b.t.l / 2, hw = b.t.b / 2; let max = 9; const kijk = (x, z, l, w, v, zelf) => { const dx = x - b.x, dz = z - b.z, voor = dx * s - dz * c, zij = Math.abs(dx * c + dz * s), gat = voor - hl - l; if (voor < 0 || zij > hw + w + .3 || gat > (b.t.schip ? 60 : 10)) return false; max = Math.min(max, Math.max(0, Math.max(0, v) + (gat - (b.t.schip ? 15 : 2.2)) * (b.t.schip ? .06 : .3))); return true; };
    for (let i = 0; i < this.l.length; i++) { const a = this.l[i]; if (i === nr) continue; const met = Math.cos(a.h - b.h); if (met > .2) kijk(a.x, a.z, a.t.l / 2, a.t.b / 2, a.v * met); else if (kijk(a.x, a.z, a.t.l / 2, a.t.b / 2, 0)) { b.wijkt = 6; if (i > nr) max = Math.max(max, b.wil * .4); } }
    const v = player.vehicle; if (v?.type === 'boat' && kijk(player.x, player.z, 1.8, .85, Math.max(0, v.speed * Math.cos(v.h - b.h)))) { b.wijkt = 6; if (max < .2) b.speler = (b.speler ?? 0) + .75; if (b.speler > 3) max = -.8; } else b.speler = Math.max(0, (b.speler ?? 0) - 1); b.max = max;
  }
  /** Moored boats along the banks of a chunk (invented places; only where the water is wide enough and nothing lies over it). */
  _ligplaatsen(k, i, j) {
    const cx = chunkX(i), cz = chunkZ(j), q = this.q, uit = []; for (const e of [...this.net.near(cx, cz, 66, NET.BOAT, bij)]) {
      const haven = HAVEN.test(e.name), w = this.water(e), dicht = (haven ? .55 : w === 'vaart' ? (e.name === 'Dieze' ? .4 : .2) : w === 'klein' ? .05 : w === 'tour' ? .06 : .015) * this.n[2] / 26, stap = haven ? 15 : 12;
      for (let t = 6 + hash(e.pts[0][0], e.pts[0][1], 1) * 6; t < e.len - 6; t += stap) { this.net.at(e, t, o); if (chunkI(o.x) !== i || chunkJ(o.z) !== j || (e.name === 'Dieze' && o.z < -340 && o.z > -520) || (o.z < -520 && o.z > -680 && Math.abs(o.x + 215) < 70)) continue; for (const s of [-1, 1]) {
        if (hash(o.x, o.z, 2 + s) > dicht) continue; const c = Math.cos(o.h) * s, z = Math.sin(o.h) * s; let r = 1; while (r < 40 && q.isBoatWater(o.x + c * (r + .5), o.z + z * (r + .5))) r += .5; if (r >= 40) continue; const g = hash(o.x, o.z, 5 + s), soort = haven && g < .5 ? ['vracht', 'zand', 'bakken'][g * 6 | 0] : w === 'klein' || w === 'tour' ? (g < .8 ? 'roei' : 'sloep') : g < .5 ? 'jacht' : g < .85 ? 'sloep' : 'roei', T = BOOT[soort], ruim = w === 'tour' ? 4.2 : w === 'klein' ? 2.4 : T.schip ? 7 : 4.5, nat = (x, z) => q.isLoaded(x, z) ? q.isBoatWater(x, z) : q.waterLevel(x, z) != null; if (r - T.b < ruim) continue;
        const a = r - T.b / 2 - .35, x = o.x + c * a, zz = o.z + z * a, h = o.h + (hash(o.x, o.z, 8 + s) < .5 ? Math.PI : 0), f = T.l / 2 + .4, sx = Math.sin(o.h), sz = -Math.cos(o.h); if (!(T.schip ? [-1, -.6, -.3, 0, .3, .6, 1] : [-1, 0, 1]).every((n) => nat(x + sx * f * n, zz + sz * f * n) && nat(x + sx * f * n + c * T.b * .4, zz + sz * f * n + z * T.b * .4)) || q.headroom(x, zz) < 3 || q.isCovered(x, zz)) continue; const y = q.waterLevel(x, zz); if (y == null || [uit, ...this.vast.values()].some((l) => l.some((b) => Math.hypot(b.x - x, b.z - zz) < (b.t.l + T.l) / 2 + .8))) continue;
        const L = LAK[T.schip ? 'schip' : soort], M = TWEE[T.schip ? 'schip' : soort] ?? [0xd9caa4, 0x2c5f94, 0xc8ccd0]; uit.push({ soort, t: T, x, z: zz, y, h, v: 0, lak: L[hash(o.x, o.z, 11 + s) * L.length | 0], twee: M[hash(o.x, o.z, 14 + s) * M.length | 0], rol: hash(o.x, o.z, 17) * 6, slag: 1.4, zon: zon(this.W, x, zz), gasten: null, off: 0, auto: T.schip && g < .4 ? 0x9aa0a4 : 0 });
      } }
    } if (uit.length) this.vast.set(k, uit);
  }
  /** Draws all boats in view with the people in them. */
  teken() { const t = performance.now() / 1000, laat = donker(); for (const b of this.l) this._een(b, t, laat); for (const l of this.vast.values()) for (const b of l) this._een(b, t, false); }
  _een(b, t, laat) {
    const T = b.t, hl = T.l / 2; if (!soep.ziet(b.x, b.z, hl + 2)) return; const d2 = soep.ver(b.x, b.z), grens = T.schip ? 160 : 34, ver = T.schip ? 1500 : 460; if (d2 > ver * ver) return; const I = soep.I, wieg = T.schip ? 0 : Math.sin(b.rol + t * .5) * .012, y = b.y + (T.schip ? 0 : Math.sin(b.rol * 1.3 + t * .9) * .012);
    I.fill(0); I[0] = b.x; I[1] = y; I[2] = b.z; I[3] = -b.h; I[4] = I[5] = I[6] = 1; I[7] = T.schip ? 0 : Math.min(.03, b.v * .008); I[11] = wieg; I[15] = b.slag; I[16] = I[17] = b.lak; I[18] = b.twee; I[21] = laat ? 9 : 0; I[23] = b.zon; soep.zet((b.gasten || !T.leeg ? T.v : T.leeg)[d2 < grens * grens ? 0 : 1]);
    if (b.v > .5 && d2 < (T.schip ? 90000 : 14400)) { I[7] = I[11] = 0; I[1] = b.y; soep.zet(T.golf); }
    const s = Math.sin(b.h), c = Math.cos(b.h); if (b.auto && T.schip && d2 < 640000) { const z = hl - 6.2; I[0] = b.x - s * z; I[1] = b.y + 3.68; I[2] = b.z + c * z; I[3] = -b.h - Math.PI / 2; I[17] = b.auto; I[21] = 0; soep.zet(VOERTUIG.stat.v[d2 < 14400 ? 1 : 2]); }
    if (!b.gasten || d2 > 28900) return; const roeit = b.soort === 'roei' || b.soort === 'kajak'; for (const g of b.gasten) { const z = g.zit; g.x = b.x + c * z[0] - s * z[1]; g.z = b.z + s * z[0] + c * z[1]; g.y = y + z[2] - .9 * g.look.height; g.h = b.h + z[3]; g.zon = b.zon; g.rol = wieg; if (roeit && z === T.zit[0]) { const a = Math.sin(b.slag); g.anim[0] = g.anim[1] = 1.3; g.anim[2] = 1.05 + a * .3; g.anim[3] = 1.05 + (b.soort === 'kajak' ? -a : a) * .3; } mens(g, d2, true); }
  }
  /** Brings a circle out of the boats: [dx, dz] or null. */
  duw(x, z, r, y, vast) { let uit = null; const kijk = (b) => { if (!uit && (y === undefined || Math.abs(b.y - y) <= 1.6)) uit = this._uit(b, x, z, r); }; for (const b of this.l) if (!vast || b.t.schip) kijk(b); for (const b of this.schepen) kijk(b); if (!uit) for (const [dx, dz] of [[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]]) { const l = this.vast.get(chunkKey(chunkI(x + dx), chunkJ(z + dz))); if (l) for (const b of l) kijk(b); } return uit; }
  _uit(b, x, z, r) { const dx = x - b.x, dz = z - b.z, hl = b.t.l / 2, hw = b.t.b / 2; if (Math.abs(dx) + Math.abs(dz) > (hl + r) * 1.5) return null; const c = Math.cos(b.h), s = Math.sin(b.h), a = dx * c + dz * s, v = dx * s - dz * c, smal = v > hl * .4 ? Math.max(.1, 1 - (v - hl * .4) / (hl * .6)) : 1, pa = hw * smal + r - Math.abs(a), pv = hl + r - Math.abs(v); if (pa <= 0 || pv <= 0) return null; if (pa < pv) { const m = a < 0 ? -pa : pa; return [c * m, s * m]; } const m = v < 0 ? -pv : pv; return [s * m, -c * m]; }
  /** The player's own boat does not ask obstacles.js (player.js), it is kept out of the others here. A ship stays where it is; any other boat that sails gives way: along its own route (forwards or back, so never into a
   *  wall) and sideways where there is water. Only what is left of the push is for the player. A boat that is jammed and still in the way after 1.6 s lets the player through. */
  _speler(dt) {
    const v = player.vehicle; if (v?.type !== 'boat') return; const q = this.q, sx = Math.sin(v.h), sz = -Math.cos(v.h); let raakt = false;
    for (const b of this.l) {
      if (b.t.schip || Math.abs(b.y - player.y) > 1.6 || Math.hypot(b.x - v.x, b.z - v.z) > b.t.l / 2 + 3.4) { b.klem = 0; b.door = 0; continue; } if (b.door > 0) { b.door -= dt; continue; } let rest = 0;
      for (let e = -1; e <= 1; e += 2) {
        const f = this._uit(b, v.x + sx * 1.4 * e, v.z + sz * 1.4 * e, .75); if (!f) continue; raakt = true; const c = Math.cos(b.h), s = Math.sin(b.h), hl = b.t.l / 2, hw = b.t.b / 2, P = b.pad, m = 5 * dt; let langs = -(f[0] * s - f[1] * c), opzij = -(f[0] * c + f[1] * s); b.wijkt = 5;
        const ds = Math.max(P[0][2] + hl + .3 - b.s, Math.min(P[P.length - 1][2] - hl - .3 - b.s, Math.max(-m, Math.min(m, langs)))); if (langs * ds > 0) { b.s += ds; b.x += s * ds; b.z -= c * ds; langs -= ds; if (ds < 0) b.v = Math.min(b.v, 0); }
        if (Math.abs(opzij) > .001) { const d = Math.max(-m, Math.min(m, opzij)), x = b.x + c * d, z = b.z + s * d; if (!q.resolveCapsule(x, z, b.h, hl - hw, hw, MASK.BOAT, o, b.y).hit) { b.x = x; b.z = z; b.off += d; b.doel = b.off; opzij -= d; } }
        const x = v.x - s * langs - c * opzij, z = v.z + c * langs - s * opzij; rest += Math.abs(langs) + Math.abs(opzij); if (q.isBoatWater(x, z)) { v.x = x; v.z = z; }
      }
      b.klem = rest > .004 ? (b.klem ?? 0) + dt : Math.max(0, (b.klem ?? 0) - dt * .5); if (b.klem > 1.6) { b.klem = 0; b.door = 8; }
    }
    if (raakt) v.speed += (Math.max(-1.5, Math.min(2.4, v.speed)) - v.speed) * Math.min(1, dt * 4); // it is heavy work
    for (let e = -1; e <= 1; e += 2) { const f = this.duw(v.x + sx * 1.4 * e, v.z + sz * 1.4 * e, .75, player.y, true); if (f) { const x = v.x + f[0], z = v.z + f[1]; if (q.isBoatWater(x, z)) { v.x = x; v.z = z; } v.speed *= .9; } }
  }
  stand() { const m = {}; for (const b of this.l) m[b.soort] = (m[b.soort] ?? 0) + 1; let vast = 0; for (const l of this.vast.values()) vast += l.length; return { varend: this.l.length, m, vast, lus: this.lus.size }; }
}
