// Life on the streets, in the whole city: walkers and cyclists around the player on the path network, characters near the Markt, guests on terraces and benches.
// Who they are and how many depends on the place and the real time (verkeer/plek.js, people-cast.js), where they walk on the measured pavements (people-lopen.js, verkeer/profiel.js).
// People come and go where nobody looks: behind the camera, behind a house or far away. Everything is drawn through verkeer/soep.js; verkeer/index.js adds the cars and boats and closes the frame.
//   crowd.nearby(x, z, r)      characters with a name and something to say
//   crowd.setCarnival(on)      crowd.stand() numbers for debugging
import { NET, PROP, MASK, SURFACE, WALL } from '../world/query.js';
import { player } from './player.js';
import { push } from './obstacles.js';
import { HOLD } from './people.js';
import { makeLook, dressCarnival, kiesGroep, kiesStoet, vasteGroepen, carnaval } from './people-cast.js';
import { maakMensen, klaar, mens, fietserVer } from './people-teken.js';
import { faceTexture } from './people-faces.js';
import { weg, begin, stuur, keerom, wikkel } from './people-lopen.js';
import { maakEigen, tekenEigen } from './verkeer/eigen.js';
import { soep, vorm, nr, Bouw, SLOT } from './verkeer/soep.js';
import { FIETS, maakFietsen } from './verkeer/fietsen.js';
import { plek } from './verkeer/plek.js';
import { profiel } from './verkeer/profiel.js';
import { ruimte, WIE } from './verkeer/ruimte.js';
import { zon } from './verkeer/licht.js';
import { zebra } from './verkeer/lichten.js';

const AANTAL = { low: { mensen: 80, fietsers: 28, ver: 95, fver: 150, zitters: 24 }, medium: { mensen: 210, fietsers: 75, ver: 130, fver: 200, zitters: 60 }, high: { mensen: 400, fietsers: 120, ver: 170, fver: 250, zitters: 110 } };
const fix = {}, lijst = [], D = new Float32Array(9), REDEN = ['winkel', 'eten', 'station', 'school', 'park', 'kantoor', 'werk', 'polder', 'woon'], PI = Math.PI, W = WALL.BUILDING, OPEN = new Set([SURFACE.PAVEMENT, SURFACE.PEDESTRIAN, SURFACE.GREEN]);
const hash = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const klem = (v, a, b) => v < a ? a : v > b ? b : v;

/** One person of the fixed pool. */
const persoon = () => ({ soort: WIE.MENS, look: null, x: .1, y: .1, z: .1, h: .1, v: .1, hl: .25, hw: .25, wil: false, anim: new Float32Array(4), zon: 1, zdoel: 1, ox: .1, oz: .1, rot: .1, ex: .1, ez: .1, tx: .1, tz: .1, phase: Math.random() * 6, rol: 0, groep: null, r: null, sx: .1, sz: .1 });
const slot = (fiets) => ({ fiets, w: weg(fiets), a: { x: .1, y: .1, z: .1, h: .1 }, leden: [], tpl: null, v: .1, klok: Math.random() * .2, oud: 0, rust: 0, kijk: NaN, wacht: 0, zij: .1, zdoel: 0, vmax: 99, smal: 1, anker: null, vast: null, stil: 0, ophoud: 0, bal: null, spoor: fiets ? new Float32Array(3 * 80) : null, sn: 0, sd: .1, patrol: 0 });

export const crowd = {
  name: 'crowd', carnival: false,

  init(engine) {
    this.q = engine.query; this.engine = engine; this.laag = engine.quality === 'low'; const n = this.n = { ...(AANTAL[engine.quality] ?? AANTAL.high) };
    maakMensen(this.laag); maakFietsen(this.laag); maakEigen(); this.balVorm = vorm('bal', new Bouw().stof(SLOT.C2).bol(.11, .11, .11, 0, .11, 0, 8, 5));
    plek.init(engine); profiel.init(this.q); this.faces = faceTexture();
    this.vrij = Array.from({ length: n.mensen + n.fietsers + 24 }, persoon); this.zitters = Array.from({ length: n.zitters }, persoon); this.zittend = 0;
    this.lopers = []; this.stoeten = []; this.sloten = [[], []]; this.lopen = 0; this.fietsen = 0; this.eerst = 3; this.lx = NaN; this.lz = NaN; this.wx = NaN; this.wz = NaN; this.weegT = 0; this.weeg = [{ e: [], w: new Float32Array(4000), som: 0, doel: 0 }, { e: [], w: new Float32Array(4000), som: 0, doel: 0 }];
    this.speler = { soort: WIE.SPELER, x: .1, y: .1, z: .1, h: .1, v: .1, hl: .3, hw: .3 };
    this.zitKoppen = Array.from({ length: 64 }, (_, i) => { const L = makeLook(i % 11 === 5 ? 'child' : i % 7 === 3 ? 'old' : 'adult', undefined, { items: i % 9 === 4 ? ['scarf'] : [], armL: null, armR: null, lean: 0 }); if (L.body === 'skirt' || L.body === 'coat') L.body = 'woman'; return L; });
    this.stalPlek = []; this.zitT = 0; this.vastT = 0; this.vaste = []; this._vast();
  },
  /** The characters: at the start and when carnival is switched. */
  _vast() {
    for (const s of [...this.lopers, ...this.stoeten]) this._weg(s); carnaval(this.carnival);
    this.vaste = vasteGroepen(this.laag, this.carnival).map((tpl) => ({ tpl, slot: null, t: 0, stal: -1 }));
  },
  setCarnival(on) {
    this.carnival = on; if (!this.q) return; this._vast(); this.eerst = 2;
    for (const L of this.zitKoppen) { if (on) { L.gewoon ??= { ...L, items: [...L.items] }; dressCarnival(L); if (L.hair === 'poffer') L.hair = 'bun'; } else if (L.gewoon) Object.assign(L, L.gewoon, { items: [...L.gewoon.items] }); klaar(L); } this.zitX = NaN;
  },
  /** Characters within r metres: [{role, name, line, x, z, d}], nearest first. Children never have a role. */
  nearby(x, z, r = 4) {
    const out = []; for (const l of [this.lopers ?? [], this.stoeten ?? []]) for (const s of l) for (const p of s.leden) if (p.look.role) { const d = Math.hypot(p.x - x, p.z - z); if (d < r) out.push({ role: p.look.role, name: p.look.name, line: p.look.line, x: p.x, z: p.z, d }); } return out.sort((a, b) => a.d - b.d);
  },
  stand() { return { lopers: this.lopen, wens: Math.round(this.weeg[0].doel), fietsers: this.fietsen, fwens: Math.round(this.weeg[1].doel), zittend: this.zittend, uur: plek.uur.toFixed(2), week: plek.week, profiel: [profiel.bekend.size, profiel.rij.length], ...soep.stand() }; },

  // ---------------------------------------------------------------- how many, and where
  /** People per 100 m of this edge, in parts per reason (D). */
  _druk(e, r) {
    const n = this.nu; D.fill(0); if (r.soort === 'polder') D[7] = .5 * n.park; else if (r.soort === 'werk') D[6] = .8 * n.werk; else if (r.soort === 'kantoor') D[5] = 3.4 * n.werk; else D[8] = (r.soort === 'centrum' ? 4 : 3.2) * n.woon;
    const w = plek.winkels(e); D[0] = (30 * Math.max(w, r.markt * .8) + 1.5 * r.winkel) * n.winkel; D[1] = (9 * w + 2) * r.eten * n.eten; D[2] = 20 * r.station * n.station; D[3] = n.dag ? 16 * r.school * n.school : 0; D[4] = 3.4 * Math.max(r.park, r.sport * .6) * n.park;
    const k = e.kind, f = k === 'service' ? .3 : k === 'steps' ? .3 : k === 'track' ? .7 : k === 'cycleway' ? .35 : k === 'secondary' || k === 'busway' ? .55 : 1; let som = 0; for (let i = 0; i < 9; i++) som += D[i] *= f; return som;
  },
  _drukFiets(e, r) {
    const n = this.nu, k = e.kind, b = k === 'cycleway' ? 3 : k === 'residential' || k === 'living_street' ? 1.4 : k === 'tertiary' ? 1.5 : k === 'secondary' ? .35 : k === 'service' ? .1 : k === 'track' ? .3 : .4;
    return b * n.fiets * (1 + .8 * r.winkel + 1.6 * r.station + (n.dag ? 3 * r.school * n.school : 0) + .4 * r.eten) * (r.soort === 'polder' ? .4 : r.soort === 'werk' ? .5 : r.soort === 'centrum' ? 1.5 : 1.05);
  },
  /** Weighs all paths around the player; a busy place pulls the crowd closer around you, where you can see it. */
  _wegen(cx, cz) {
    this.nu = { woon: plek.nu('woon'), werk: plek.nu('werk'), park: plek.nu('park'), winkel: plek.nu('winkel'), eten: plek.nu('eten'), station: plek.nu('station'), school: plek.nu('school'), fiets: plek.nu('fiets'), dag: plek.schooldag };
    for (const f of [0, 1]) {
      const b = this.weeg[f], R = f ? this.n.fver : this.n.ver; this.q.net.near(cx, cz, R, f ? NET.CYCLE : NET.FOOT, b.e); let som = 0, m = 0;
      for (const e of b.e) { if (m >= b.w.length) break; const P = e.pts[e.pts.length >> 1], d = Math.hypot(P[0] - cx, P[1] - cz); let w = 0; if (d < R * 1.05 && e.len > 1.5) { const r = plek.bij(P[0], P[1]); w = (f ? this._drukFiets(e, r) : this._druk(e, r)) * Math.min(e.len, 160) / 100 * (d < R * .5 ? 1 : 1.6 - 1.2 * d / R); } som += w; b.w[m++] = som; }
      const max = f ? this.n.fietsers : this.n.mensen; if (som > max * 1.1) { const R0 = Math.max(R * .36, R * Math.sqrt(max / som)); let v = 0; som = 0; for (let i = 0; i < m; i++) { const P = b.e[i].pts[b.e[i].pts.length >> 1], d = Math.hypot(P[0] - cx, P[1] - cz) / R0, w = (b.w[i] - v) * Math.exp(-d * d * .8); v = b.w[i]; som += w; b.w[i] = som; } som = max * 1.1; const k = som / b.w[m - 1]; for (let i = 0; i < m; i++) b.w[i] *= k; }
      b.n = m; b.som = som; const dag = plek.uur > 7 && plek.uur < 22; b.doel = Math.min(max, Math.max(som, (dag ? .12 : .06) * max)); if (!som) b.doel = 0;
    }
  },
  _kiesEdge(f) { const b = this.weeg[f]; if (!b.som) return null; const r = Math.random() * b.som; let lo = 0, hi = b.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (b.w[m] < r) lo = m + 1; else hi = m; } return b.e[lo]; },
  /** May somebody appear here? Not where you look, unless it is far away or behind a house. */
  _ongezien(x, z, y, R) {
    const d2 = soep.ver(x, z); if (d2 < 196) return false; if (!soep.ziet(x, z, 2)) return true; if (d2 > R * R * .77) return true;
    return this.q.raycast(soep.cx, soep.cz, x, z, W, soep.cy, y + 1.2) < .97;
  },
  /** Can somebody stand here? y = height of the feet. */
  vrijePlek(x, z, r = .35, y) { const q = this.q; if (!q.isLoaded(x, z)) return false; const s = q.surfaceId(x, z, y); return s !== SURFACE.BUILDING && s !== SURFACE.WATER && s !== SURFACE.NONE && !q.resolveCircle(x, z, r, MASK.LAND, fix, y).hit && !push(x, z, r, y); },

  // ---------------------------------------------------------------- coming and going
  _slot(f) { const s = this.sloten[f].pop() ?? slot(!!f); s.rust = s.wacht = s.stil = s.oud = 0; s.kijk = NaN; s.zij = s.zdoel = 0; s.vmax = 99; s.smal = 1; s.anker = null; s.vast = null; s.bal = null; s.w.ax = NaN; s.ophoud = 6 + Math.random() * 20; return s; },
  _weg(s) {
    const l = s.fiets ? this.stoeten : this.lopers, i = l.indexOf(s); if (i < 0) return; l[i] = l[l.length - 1]; l.pop(); for (const p of s.leden) { p.look = null; p.groep = null; p.r = null; this.vrij.push(p); } if (s.fiets) this.fietsen -= s.leden.length; else this.lopen -= s.leden.length;
    s.leden.length = 0; if (s.tpl) s.tpl.inGebruik--; if (s.vast) s.vast.slot = null; s.tpl = null; this.sloten[s.fiets ? 1 : 0].push(s);
  },
  _vul(s, tpl) {
    s.tpl = tpl; tpl.inGebruik = (tpl.inGebruik ?? 0) + 1; s.v = tpl.v * (s.fiets ? .9 : 1); const a = s.a;
    for (const m of tpl.leden) { const p = this.vrij.pop(); if (!p) break; p.look = m.look; if (!m.look.fijn) klaar(m.look); p.ox = m.ox; p.oz = m.oz; p.rot = m.rot || 0; p.ex = p.ez = p.tx = p.tz = 0; p.groep = s; p.wil = false; p.h = a.h + p.rot; p.x = a.x - Math.cos(a.h) * 0 + Math.cos(a.h) * p.ox - Math.sin(a.h) * p.oz; p.z = a.z + Math.sin(a.h) * p.ox + Math.cos(a.h) * p.oz; p.y = a.y; p.zon = p.zdoel = zon(this.engine.world, p.x, p.z); p.rol = 0;
      if (s.fiets) { p.r = m; p.soort = WIE.FIETS; const f = FIETS[m.type]; p.hl = f.hl * m.s; p.hw = f.hw * m.s; p.wiel = Math.random() * 6; p.trap = Math.random() * 6; p.st = 0; } else { p.soort = WIE.MENS; p.hl = p.hw = .25; } s.leden.push(p); }
    if (s.fiets) { this.stoeten.push(s); this.fietsen += s.leden.length; } else { this.lopers.push(s); this.lopen += s.leden.length; }
  },
  /** One try to let a new group appear. */
  _nieuw(f, eerst) {
    const e = this._kiesEdge(f); if (!e || e.gone) return false; const q = this.q, s = this._slot(f), a = s.a, P = e.pts[e.pts.length >> 1], r = plek.bij(P[0], P[1]), R = f ? this.n.fver : this.n.ver, terug = () => { this.sloten[f].push(s); return false; };
    if (!profiel.van(e) && q.isLoaded(P[0], P[1])) return terug(); // first measure the street
    const dir = e.oneway === 2 || (f && !q.net.open(e, e.b, NET.CYCLE)) ? (f ? 1 : Math.random() < .5 ? 1 : -1) : Math.random() < .5 ? 1 : -1;
    begin(s.w, q.net, e, Math.random() * e.len, dir, Math.random() < .5 ? -1 : 1, Math.random(), a); a.y = q.groundHeight(a.x, a.z, s.w.y === s.w.y ? s.w.y + .3 : undefined); const d = Math.hypot(a.x - player.x, a.z - player.z);
    if (d > R || d < (eerst ? 4 : 12) || !q.inBounds(a.x, a.z, 2) || (!eerst && !this._ongezien(a.x, a.z, a.y, R)) || (q.isLoaded(a.x, a.z) && (q.surfaceId(a.x, a.z, a.y) === SURFACE.WATER || q.surfaceId(a.x, a.z, a.y) === SURFACE.BUILDING))) return terug();
    if (f) {
      const waarom = r.school > .3 && this.nu.dag && this.nu.school > .6 ? 'school' : r.soort === 'polder' ? 'polder' : r.soort === 'werk' || r.soort === 'kantoor' ? 'werk' : r.soort === 'centrum' ? 'centrum' : 'woon', tpl = kiesStoet(waarom, plek.uur, plek.week % 6 === 0);
      if (tpl.leden.length > this.vrij.length || this.fietsen + tpl.leden.length > this.n.fietsers + 6) return terug(); if ((tpl.leden[0].type === 'race' || tpl.leden.length > 5) && e.kind === 'pedestrian') return terug();
      s.sn = 0; s.sd = 0; const sx = Math.sin(a.h), sz = -Math.cos(a.h); for (let i = 79; i >= 0; i--) this._spoor(s, a.x - sx * i * .5, a.z - sz * i * .5, a.h); this._vul(s, tpl); return true;
    }
    let som = this._druk(e, r) * Math.random(), k = 0; while (k < 8 && (som -= D[k]) > 0) k++; let tpl = kiesGroep(plek.uur > 22 || plek.uur < 6 ? 'nacht' : REDEN[k], plek.uur); if (tpl.leden.length > this.vrij.length) return terug();
    if (tpl.gedrag === 'speel' && !this._speelveld(s, tpl)) return terug(); if (tpl.gedrag === 'praat') { s.w.u = .75; if (!this.vrijePlek(a.x, a.z, .9, a.y) || q.surfaceId(a.x, a.z, a.y) === SURFACE.ROAD) return terug(); s.ophoud = 30 + Math.random() * 60; }
    if (tpl.gedrag === 'ren' && r.winkel > .3) return terug(); this._vul(s, tpl); return true;
  },
  /** Children play on a square, a pavement or grass near a street, with room around them and no road. */
  _speelveld(s, tpl) {
    const a = s.a, q = this.q; if (!q.isLoaded(a.x, a.z)) return false;
    for (let k = 0; k < 8; k++) { const t = Math.random() * 6.28, d = Math.random() * 14, x = a.x + Math.cos(t) * d, z = a.z + Math.sin(t) * d; let ok = this.vrijePlek(x, z, 1, a.y); for (let i = 0; ok && i < 6; i++) { const X = x + Math.cos(i * 1.047) * 3, Z = z + Math.sin(i * 1.047) * 3; ok = OPEN.has(q.surfaceId(X, Z, a.y)) && this.vrijePlek(X, Z, .4, a.y); } if (ok) { a.x = x; a.z = z; s.bal = { x, z, y: 0, vx: 0, vz: 0, naar: 0, t: 0, kleur: [0xe8323c, 0xf07f1e, 0xf4f2ee, 0x3a78d8][Math.random() * 4 | 0] }; return true; } }
    return false;
  },
  /** Characters around the Markt, the Sint-Jan and the boats: there as soon as you are near and they have a free spot. */
  _vasten(cx, cz, eerst) {
    for (const v of this.vaste) {
      if (v.slot || (v.t -= .5) > 0 || this.vrij.length < v.tpl.leden.length) continue; v.t = 1 + Math.random(); const c = this._ankerPlek(v.tpl.anker, cx, cz); if (!c || Math.hypot(c[0] - cx, c[1] - cz) > Math.min(90, this.n.ver)) continue;
      const s = this._slot(0), a = s.a, q = this.q, sta = !v.tpl.v || v.tpl.patrol, ruim = v.tpl.leden.length > 1 ? 1 : .4, min = eerst ? 3 : 8; let ok = false; a.y = undefined;
      const [r0, r1] = { bosch: [5, 9], boat: [2.5, 6], terrace: [1.5, 3], sintjan: [20, 45], square: [3, 32] }[v.tpl.anker] ?? [0, 0];
      if (v.tpl.anker === 'stall') { if (!this.stalPlek.length || this.carnival) { if (!this.carnival) { this.sloten[0].push(s); continue; } v.tpl.anker = 'square'; } for (let k = 0; k < 12 && !ok && this.stalPlek.length; k++) { const i = Math.random() * this.stalPlek.length | 0, p = this.stalPlek[i]; if (this.vaste.some((o) => o.slot && o.stal === i) || !q.isLoaded(p[0], p[1])) continue; v.stal = i; a.x = p[0]; a.z = p[1]; a.h = p[2]; ok = true; } }
      else if (sta) for (let k = 0; k < 12 && !ok; k++) { const d = r0 + Math.random() * (r1 - r0), t = Math.random() * 6.28; a.x = c[0] + Math.cos(t) * d; a.z = c[1] + Math.sin(t) * d; a.h = Math.atan2(cx - a.x, a.z - cz) + (Math.random() - .5); ok = Math.hypot(a.x - cx, a.z - cz) > min && this.vrijePlek(a.x, a.z, ruim) && (eerst || this._ongezien(a.x, a.z, q.groundHeight(a.x, a.z), 90)); }
      else for (let k = 0; k < 6 && !ok; k++) { const l = q.net.near(c[0], c[1], r1 + 6, NET.FOOT, this._el ??= []), e = l[Math.random() * l.length | 0]; if (!e || e.len < 3 || !profiel.van(e)) continue; begin(s.w, q.net, e, Math.random() * e.len, Math.random() < .5 ? 1 : -1, Math.random() < .5 ? 1 : -1, Math.random(), a); s.w.ax = c[0]; s.w.az = c[1]; s.w.ar = r1; ok = Math.hypot(a.x - cx, a.z - cz) > min && this.vrijePlek(a.x, a.z, .4) && (eerst || this._ongezien(a.x, a.z, q.groundHeight(a.x, a.z), 90)); }
      if (!ok) { this.sloten[0].push(s); continue; } a.y = q.groundHeight(a.x, a.z); s.anker = c; s.vast = v; v.slot = s; s.ophoud = 1e9; this._vul(s, v.tpl);
    }
  },
  _ankerPlek(k, cx, cz) {
    const q = this.q; if (k === 'square' || k === 'stall') { const c = q.markt; if (!c?.length) return null; let x = 0, z = 0; for (const p of c) { x += p[0] / c.length; z += p[1] / c.length; } return [x, z]; }
    if (k === 'bosch' || k === 'sintjan') { const l = q.landmark(k === 'bosch' ? 'jeroen-bosch' : 'sint-jan'); return l ? [l.x, l.z] : null; } if (k === 'boat') { const s = q.nearestSpawn('boat', cx, cz); return s ? [s.x, s.z] : null; } return this.terras ? [this.terras.x, this.terras.z] : null;
  },
  /** Customer spots in front of the market stalls, read from the stall signs that decor.js builds. */
  _stallen() {
    const g = this.engine.modules.find((m) => m.name === 'decor')?.market?.children[1]?.geometry; if (!g) return; const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i + 3 < p.count; i += 4) { let x = 0, z = 0; for (let k = 0; k < 4; k++) { x += p.getX(i + k) / 4; z += p.getZ(i + k) / 4; } const a = n.getX(i), b = n.getZ(i); this.stalPlek.push([x + a * .5, z + b * .5, Math.atan2(-a, b)]); }
  },
  /** Guests on terraces and people on benches near the player. The same seat always gets the same guest. */
  _zitten(cx, cz) {
    let i = 0; const q = this.q, T = [], eet = plek.nu('eten'), park = plek.nu('park'); for (const c of q.chunks.values()) if (Math.abs(c.cx - cx) < 150 && Math.abs(c.cz - cz) < 150) for (const p of c.props ?? []) if (p[0] === PROP.TERRACE || p[0] === PROP.BENCH) { const d = Math.hypot(p[1] - cx, p[2] - cz); if (d < 85) T.push([d, p]); }
    T.sort((a, b) => a[0] - b[0]); this.terras = null;
    const zet = (x, z, h, kies, zithoogte) => { const p = this.zitters[i++], L = p.look = this.zitKoppen[kies * this.zitKoppen.length | 0], praat = hash(x, z, 3); p.x = x; p.z = z; p.h = h; p.y = q.groundHeight(x, z) + zithoogte - .9 * L.height; p.zon = zon(this.engine.world, x, z); p.anim[0] = p.anim[1] = 1.5; p.anim[2] = .55 + praat * .3; p.anim[3] = praat < .3 ? 1.25 : .55; };
    for (const [, [t, x, z, rot, size, diep]] of T) {
      const c = Math.cos(rot), s = Math.sin(rot); if (i >= this.n.zitters - 2) break;
      if (t === PROP.BENCH) { for (const u of [-.45, .45]) if (hash(x, z, u) < .3 * park) zet(x + u * c + .02 * s, z - u * s + .02 * c, Math.atan2(s, -c), hash(x, z, u + 2), .5); continue; }
      this.terras ??= { x, z }; const nx = Math.max(1, Math.floor(size / 1.9)), nz = Math.max(1, Math.floor((diep || 1.8) / 1.8)); // the same rows as furniture.js draws
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) for (const k of [-1, 1]) { if (i >= this.n.zitters || hash(x + a, z + b, k) > .15 + .65 * eet) continue; const u = (a - (nx - 1) / 2) * 1.9 + k * .6, v = (b - (nz - 1) / 2) * 1.8; zet(x + u * c + v * s, z - u * s + v * c, Math.atan2(-k * c, -k * s), hash(x + a, z + b, k + 5), .5); }
    }
    this.zittend = i;
  },

  // ---------------------------------------------------------------- every frame
  update(dt, alpha, engine) {
    const q = this.q; if (!soep.klaar) soep.init(engine.scene, this.faces); if (!this.stalPlek.length) this._stallen();
    const cx = player.x, cz = player.z, stap = engine.paused ? 0 : Math.min(dt, .1), n = this.n, v = player.vehicle; soep.begin(engine.camera); plek.tick(dt); tekenEigen(engine, dt); /* first, so there is always room for the player */ this.beurt = (this.beurt | 0) + 1;
    if (!(Math.abs(cx - this.lx) + Math.abs(cz - this.lz) < 60)) { this.eerst = 3; this.wx = NaN; } this.lx = cx; this.lz = cz; const eerst = this.eerst > 0; this.eerst -= dt; profiel.tick(eerst ? 7 : .7);
    const sp = this.speler; sp.x = cx; sp.z = cz; sp.y = player.y; sp.h = player.h ?? 0; sp.v = player.speed ?? 0; sp.hl = v ? v.spec.half + v.spec.r : .3; sp.hw = v ? v.spec.r : .3;
    if ((this.weegT -= dt) <= 0 || !(Math.abs(cx - this.wx) + Math.abs(cz - this.wz) < 25)) { this.weegT = 2; this.wx = cx; this.wz = cz; this._wegen(cx, cz); }
    if ((this.vastT -= dt) <= 0) { this.vastT = .5; this._vasten(cx, cz, eerst); }
    for (let k = 0, m = eerst ? 40 : 3; k < m; k++) { if (this.lopen < this.weeg[0].doel) this._nieuw(0, eerst); if (this.fietsen < this.weeg[1].doel) this._nieuw(1, eerst); }
    if (!this.verkeer) { ruimte.leeg(); this.meld(); }
    for (let i = this.lopers.length - 1; i >= 0; i--) this._loop(this.lopers[i], stap, cx, cz, i); for (let i = this.stoeten.length - 1; i >= 0; i--) this._fiets(this.stoeten[i], stap, cx, cz, i);
    if ((this.zitT -= dt) <= 0) { this.zitT = 2; const c = engine.world.chunks.size; if (c !== this.zitC || !(Math.abs(cx - this.zitX) + Math.abs(cz - this.zitZ) < 5)) { this._zitten(cx, cz); this.zitC = c; this.zitX = cx; this.zitZ = cz; } }
    for (let i = 0; i < this.zittend; i++) { const p = this.zitters[i]; if (soep.ziet(p.x, p.z, 1)) mens(p, soep.ver(p.x, p.z), true); }
    if (!this.verkeer) soep.end(); // verkeer/index.js does it when it is there
  },
  /** Tells everybody who looks where the people, cyclists and the player are. */
  meld() { ruimte.zet(this.speler); for (const s of this.lopers) for (const p of s.leden) ruimte.zet(p); for (const s of this.stoeten) for (const p of s.leden) ruimte.zet(p); },

  /** Is a car coming that reaches this place within a few seconds? */
  _autoKomt(x, z, y, t) { const m = ruimte.rond(x, z, 46, lijst); for (let i = 0; i < m; i++) { const o = lijst[i]; if (o.soort !== WIE.AUTO && o.soort !== WIE.BUS || o.v < .7 || Math.abs(o.y - y) > 3) continue; const dx = x - o.x, dz = z - o.z, s = Math.sin(o.h), c = -Math.cos(o.h), l = dx * s + dz * c - o.hl; if (l > -1.5 && l < o.v * t + 2 && Math.abs(dx * c - dz * s) < o.hw + 1.6 + l * .06) return true; } return false; },
  /** Somebody at the kerb looks out before stepping onto the road. After a while he wants to cross so much that cars stop for him. */
  _kijkUit(s, ver, dt) {
    const a = s.a, q = this.q; if (s.steekt > 0) { s.steekt -= dt; return false; } if (!q.isLoaded(a.x, a.z)) return false;
    const x = a.x + Math.sin(a.h) * ver, z = a.z - Math.cos(a.h) * ver, nu = q.surfaceId(a.x, a.z, a.y), dan = q.surfaceId(x, z, a.y); if (dan !== SURFACE.ROAD || nu === SURFACE.ROAD) { if (nu !== SURFACE.ROAD) this._wil(s, false); s.wacht = 0; return false; }
    const groen = this.verkeer.lichten.lopen(a.x, a.z, a.h); if (groen === false) { this._wil(s, false); s.wacht = .1; return true; } /* red: the cars need not wait for him */ if (groen === null && s.wacht < .1 && zebra(x + Math.sin(a.h) * 2, z - Math.cos(a.h) * 2, 6)) { this._wil(s, true); s.wacht = 1.5; } // signals; and on a zebra crossing you go first
    if (!this._autoKomt(x + Math.sin(a.h) * 1.5, z - Math.cos(a.h) * 1.5, a.y, s.fiets ? 2.2 : 3)) { s.steekt = s.fiets ? 2 : 4; this._wil(s, true); s.wacht = 0; return false; }
    s.wacht += dt; this._wil(s, s.wacht > 2.5); if (s.wacht > 14) { s.steekt = 5; s.wacht = 0; } return true;
  },
  _wil(s, aan) { if (s.wil === aan && s.leden[0]?.wil === aan) return; s.wil = aan; for (const p of s.leden) p.wil = aan; },

  _loop(s, dt, cx, cz, i) {
    const a = s.a, w = s.w, t = s.tpl, q = this.q, R = this.n.ver, dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz, staat = !t.v; s.oud += dt;
    if ((!staat && !t.patrol && w.e?.gone) || d2 > R * R * 1.35 || (s.vast && d2 > 12100)) return this._weg(s);
    const zien = soep.ziet(a.x, a.z, 3), v2 = soep.ver(a.x, a.z); if (!zien || v2 > 8100) { s.dt = (s.dt || 0) + dt; if ((this.beurt + i) % (zien ? 2 : 4)) { if (zien) for (const p of s.leden) mens(p, soep.ver(p.x, p.z)); return; } dt = Math.min(.25, s.dt); s.dt = 0; }
    s.klok -= dt; const kijk = s.klok <= 0; if (kijk) s.klok = .18 + Math.random() * .06; let v = t.v;
    if (kijk && (((this.lopen > this.weeg[0].doel * 1.12 + 4 || s.oud > 240) && !s.vast) || (staat && s.oud > s.ophoud * 3 && !s.vast)) && !zien && v2 > 400) return this._weg(s);
    if (staat) { if (s.bal) this._speel(s, dt, zien); } else if (t.patrol) { s.patrol += dt; v = 0; } else {
      if (s.rust > 0) { s.rust -= dt; v = 0; if (s.rust <= 0) s.kijk = NaN; } else if (kijk) {
        if ((s.ophoud -= .2) < 0) { // shop windows, or the dog has found something
          s.ophoud = 8 + Math.random() * 25; const r = plek.bij(a.x, a.z); if (t.gedrag === 'kijk' && r.winkel > .2 && w.e) { const auto = w.e.flags & NET.CAR, zij = auto ? w.kant : (w.u > .5 ? 1 : -1) * w.dir; if (auto ? w.u > .35 : Math.abs(w.u - .5) > .22) { s.rust = 3 + Math.random() * 9; q.net.at(w.e, w.dir > 0 ? w.g : w.e.len - w.g, fix); s.kijk = fix.h + zij * PI / 2; } } else if (t.gedrag === 'snuffel') s.rust = 1.5 + Math.random() * 4;
        }
        if (this.verkeer && v2 < 14400 && this._kijkUit(s, .75, .2)) s.stop = .3; if (this.verkeer?.dicht.length) for (const o of this.verkeer.dicht) { const ex = o.x - a.x, ez = o.z - a.z, e = ex * ex + ez * ez; if (e < 64 && e > 30 && ex * Math.sin(a.h) - ez * Math.cos(a.h) > 0) s.stop = .3; }
        // the player stands in the way
        const ax = cx - a.x, az = cz - a.z, l = ax * Math.sin(a.h) - az * Math.cos(a.h); if (l > 0 && l < (player.vehicle ? 3.2 : 1.3) && d2 < (player.vehicle ? 12 : 2.2) && Math.abs(ax * Math.cos(a.h) + az * Math.sin(a.h)) < .8) { s.stop = .3; s.blok = (s.blok || 0) + .2; if (s.blok > 1.6) s.zdoel = -1.4; } else { s.blok = 0; s.zdoel *= .8; }
        if (q.isLoaded(a.x, a.z)) { const id = q.surfaceId(a.x + Math.sin(a.h) * .9, a.z - Math.cos(a.h) * .9, a.y); if (id === SURFACE.WATER || id === SURFACE.BUILDING) { if (++s.stil > 6) { if (zien) { keerom(w, a); s.stil = 0; } else return this._weg(s); } } else s.stil = 0; }
      }
      if (s.stop > 0) { s.stop -= dt; v = 0; }
      s.v += klem(v - s.v, -4 * dt, 2 * dt); s.zij += (s.zdoel - s.zij) * Math.min(1, dt * 3); if (s.v > .03) stuur(w, a, dt, s.v, t.v > 2 ? 3.2 : 3.6, s.zij); const y = q.groundHeight(a.x, a.z, a.y); a.y = y;
      if (kijk && w.e && s.leden.length > 1) { const p = profiel.van(w.e); let ruim = 3; if (p) { const g = w.dir > 0 ? w.g : w.e.len - w.g; ruim = w.e.flags & NET.CAR ? Math.abs(profiel.op(p, p.stoep, 4, w.kant < 0 ? 0 : 2, g) - profiel.op(p, p.stoep, 4, w.kant < 0 ? 1 : 3, g)) || 1.6 : profiel.op(p, p.vrijR, 1, 0, g) - profiel.op(p, p.vrijL, 1, 0, g); } s.nauw = klem((ruim - .9) / 1.3, .12, 1); }
      s.smal += ((s.nauw ?? 1) - s.smal) * Math.min(1, dt * 1.5);
    }
    this._leden(s, dt, cx, cz, zien, v2, i);
  },
  /** The people of a group around the point where it is. */
  _leden(s, dt, cx, cz, zien, v2, i) {
    const a = s.a, t = s.tpl, q = this.q, voertuig = player.vehicle, ruim = voertuig ? 2.2 + Math.min(3, Math.abs(player.speed) * .3) : .8; let ax = a.x, az = a.z, ah = a.h, loopt = s.v > .05 && t.v > 0;
    if (t.patrol) { const k = Math.sin(s.patrol * .45) * 2.2, r = Math.cos(s.patrol * .45); ax += Math.sin(a.h) * k; az -= Math.cos(a.h) * k; loopt = Math.abs(r) > .35; if (r < 0) ah += PI; }
    const hx = Math.sin(ah), hz = -Math.cos(ah), ease = Math.min(1, dt * 7);
    for (let k = 0; k < s.leden.length; k++) {
      const p = s.leden[k], L = p.look; let x, z, lp = loopt, face = ah + p.rot;
      if (s.bal) { x = p.sx; z = p.sz; lp = p.ren > .2; face = p.fh; } else { const ox = p.ox * s.smal, oz = p.oz + (1 - s.smal) * k * .8; x = ax - hz * ox - hx * oz; z = az + hx * ox - hz * oz; }
      if (v2 < 14400 && (this.beurt + i * 5 + k * 3) % (v2 < 3600 ? 10 : 30) === 0 && q.isLoaded(x, z)) { // walls, stalls and other people: a small step aside that comes and goes softly
        let tx = 0, tz = 0; q.resolveCircle(x, z, .3, MASK.LAND, fix, a.y); if (fix.hit) { tx = fix.x - x; tz = fix.z - z; } if (!(s.vast?.stal >= 0)) { const o = push(x + tx, z + tz, .3, a.y); if (o) { tx += o[0]; tz += o[1]; } }
        if (v2 < 2000) { const m = ruimte.rond(x, z, .8, lijst); for (let j = 0; j < m; j++) { const o = lijst[j]; if (o.soort !== WIE.MENS || o.groep === s) continue; const ex = p.x - o.x, ez = p.z - o.z, e = ex * ex + ez * ez; if (e < .4 && e > 1e-4) { const l = Math.sqrt(e), f = (.63 - l) * .9; tx += ex / l * f; tz += ez / l * f; } } }
        if (q.surfaceId(x + tx, z + tz, a.y) === SURFACE.BUILDING) { tx = ax - x; tz = az - z; } p.tx = tx; p.tz = tz; p.zdoel = zon(this.engine.world, x, z);
      }
      const px = x + p.ex - cx, pz = z + p.ez - cz, d = Math.sqrt(px * px + pz * pz); let gx = p.tx, gz = p.tz; if (d < ruim && d > .01) { gx += px / d * (ruim - d); gz += pz / d * (ruim - d); } // people make room for the player
      p.ex += (gx - p.ex) * ease; p.ez += (gz - p.ez) * ease; x += p.ex; z += p.ez; p.x = x; p.z = z; p.v = lp ? (s.bal ? p.ren : s.v) : 0; p.h += wikkel((s.kijk === s.kijk && s.v < .3 ? s.kijk : face) - p.h) * Math.min(1, dt * 6); p.zon += (p.zdoel - p.zon) * Math.min(1, dt * 3);
      p.y = q.groundHeight(x, z, a.y); if (Math.abs(p.y - a.y) > 1.2) p.y = a.y; if (!zien) continue;
      const v = p.v, ren = v > 2; if (lp && v > .05) { p.phase += v * dt * (ren ? 2.9 : 3.5) / Math.max(.6, L.height); p.y += Math.abs(Math.sin(p.phase)) * L.bob; } else p.phase += dt * 1.6; const sw = lp && v > .05 ? Math.sin(p.phase) * (s.bal && ren ? .75 : L.swing) * Math.min(1, .3 + v) : 0, A = p.anim;
      A[0] = sw; A[1] = -sw; A[2] = (L.armL ?? (ren ? .55 - sw * .9 : -sw * .8)) + L.lean; A[3] = (L.armR ?? (ren ? .55 + sw * .9 : sw * .8)) + L.lean;
      if (t.gedrag === 'praat' && L.armR === null && Math.sin(p.phase * .35 + k * 2) > .6) A[3] = .5 + Math.sin(p.phase * 2) * .25; if (L.role === 'painter' && !lp) A[3] = HOLD.palette + Math.sin(p.phase * 2.5) * .12;
      const c2 = soep.ver(x, z); mens(p, c2); if (c2 < 2500) soep.schaduw(x, p.y, z, -p.h, .34 * L.width, .34 * L.width, 0, .1 + .28 * p.zon);
    }
  },
  /** Children and a ball: the nearest runs to it and kicks it to another, the others jog around. */
  _speel(s, dt, zien) {
    const b = s.bal, a = s.a, n = s.leden.length; b.x += b.vx * dt; b.z += b.vz * dt; const rem = Math.exp(-dt * .9); b.vx *= rem; b.vz *= rem; b.t -= dt; b.op = Math.max(0, (b.op ?? 0) - dt * 2.2);
    if (Math.hypot(b.x - a.x, b.z - a.z) > 4) { const d = Math.hypot(b.x - a.x, b.z - a.z); b.vx -= (b.x - a.x) / d * dt * 9; b.vz -= (b.z - a.z) / d * dt * 9; }
    for (let k = 0; k < n; k++) {
      const p = s.leden[k]; if (s.oud < .3 && !(p.start === s)) { p.start = s; const t = k / n * 6.28; p.sx = a.x + Math.cos(t) * 2.2; p.sz = a.z + Math.sin(t) * 2.2; p.fh = t; p.ren = 0; }
      const bij = k === b.naar, t = s.oud * .25 + k * 2.1, gx = bij ? b.x : a.x + Math.cos(t + k) * 2.4, gz = bij ? b.z : a.z + Math.sin(t * 1.3 + k * 2) * 2.4, dx = gx - p.sx, dz = gz - p.sz, d = Math.hypot(dx, dz), v = d < .35 ? 0 : bij ? 2.6 : Math.min(1.6, d * .7); p.ren += (v - p.ren) * Math.min(1, dt * 4);
      if (d > .1) { p.sx += dx / d * p.ren * dt; p.sz += dz / d * p.ren * dt; } p.fh = p.ren > .3 ? Math.atan2(dx, -dz) : Math.atan2(b.x - p.sx, p.sz - b.z);
      if (bij && d < .45 && b.t <= 0 && n > 1) { b.naar = (k + 1 + (Math.random() * (n - 1) | 0)) % n; const o = s.leden[b.naar], ex = o.sx - b.x, ez = o.sz - b.z, l = Math.hypot(ex, ez) || 1, f = Math.min(5.5, l * 1.05 + .8); b.vx = ex / l * f; b.vz = ez / l * f; b.t = .6; b.op = 1; }
    }
    if (zien && soep.ver(b.x, b.z) < 6000) { const I = soep.I; I.fill(0); I[0] = b.x; I[1] = this.q.groundHeight(b.x, b.z, a.y) + Math.abs(Math.sin(b.op * 4.7)) * b.op * .7; I[2] = b.z; I[4] = I[5] = I[6] = 1; I[17] = b.kleur; I[23] = s.leden[0].zon; soep.zet(this.balVorm); }
  },

  // ---------------------------------------------------------------- cyclists
  _spoor(s, x, z, h) { const k = (s.sn % 80) * 3; s.spoor[k] = x; s.spoor[k + 1] = z; s.spoor[k + 2] = h; s.sn++; },
  _fiets(s, dt, cx, cz, i) {
    const a = s.a, w = s.w, t = s.tpl, q = this.q, R = this.n.fver, dx = a.x - cx, dz = a.z - cz, d2 = dx * dx + dz * dz; s.oud += dt; if (w.e.gone || d2 > R * R * 1.3) return this._weg(s);
    const n = s.leden.length, staart = s.leden[n - 1], zien = soep.ziet(a.x, a.z, 3) || (n > 1 && soep.ziet(staart.x, staart.z, 3)), v2 = soep.ver(a.x, a.z); if (!zien) { s.dt = (s.dt || 0) + dt; if ((this.beurt + i) % 3) return; dt = Math.min(.2, s.dt); s.dt = 0; }
    s.klok -= dt;
    if (s.klok <= 0) {
      s.klok = .15 + Math.random() * .05; if (this.fietsen > this.weeg[1].doel * 1.15 + 4 && !zien && v2 > 900) return this._weg(s); this._voorUit(s); if (this.verkeer && this._kijkUit(s, 1.4 + s.v * .75, .17)) s.vmax = Math.min(s.vmax, s.wacht > .1 ? 0 : 99);
      if (q.isLoaded(a.x, a.z)) { const id = q.surfaceId(a.x + Math.sin(a.h) * 1.4, a.z - Math.cos(a.h) * 1.4, a.y); if (id === SURFACE.WATER || id === SURFACE.BUILDING) { if (++s.stil > 5) { if (!zien || v2 > 6400) return this._weg(s); keerom(w, a); s.stil = 0; } } else s.stil = 0; }
      if (s.v < .2) { if ((s.sta = (s.sta || 0) + .17) > 25 && !zien) return this._weg(s); } else s.sta = 0;
    }
    let v = Math.min(t.v, s.vmax, 1.7 + (t.v - 1.7) * (1 - Math.min(1, Math.abs(s.draai || 0) * 1.3))); if (w.e.kind === 'pedestrian') v = Math.min(v, 3.6); s.v += klem(v - s.v, -3.4 * dt, 1.1 * dt); if (s.v < .02 && v < .02) s.v = 0; s.zij += (s.zdoel - s.zij) * Math.min(1, dt * 1.6);
    const h0 = a.h; s.draai = s.v > 0 ? stuur(w, a, dt, s.v, Math.min(2.6, .7 + s.v * .5), s.zij) : 0; const om = dt > 0 ? wikkel(a.h - h0) / dt : 0; a.y = q.groundHeight(a.x, a.z, a.y); s.sd += s.v * dt; while (s.sd > .5) { s.sd -= .5; this._spoor(s, a.x - Math.sin(a.h) * s.sd, a.z + Math.cos(a.h) * s.sd, a.h); }
    for (let k = 0; k < n; k++) {
      const p = s.leden[k], r = p.r, f = FIETS[r.type]; let x, z, h; if (k === 0) { x = a.x; z = a.z; h = a.h; } else { // the others ride where the first one rode
        const u = Math.max(0, (r.oz - s.sd) / .5), m = Math.min(77, u | 0), g = u - m, A = ((s.sn - 1 - m + 800) % 80) * 3, B = ((s.sn - 2 - m + 800) % 80) * 3, S = s.spoor, hh = S[A + 2] + wikkel(S[B + 2] - S[A + 2]) * g; h = k && r.oz < .5 ? a.h : hh; x = r.oz < .5 ? a.x - Math.sin(a.h) * r.oz : S[A] + (S[B] - S[A]) * g; z = r.oz < .5 ? a.z + Math.cos(a.h) * r.oz : S[A + 1] + (S[B + 1] - S[A + 1]) * g; x += Math.cos(h) * r.ox; z += Math.sin(h) * r.ox; }
      const px = x + p.ex - cx, pz = z + p.ez - cz, d = Math.hypot(px, pz), ruim = player.vehicle ? 2 : 1; let gx = 0, gz = 0; if (d < ruim && d > .01) { gx = px / d * (ruim - d); gz = pz / d * (ruim - d); } p.ex += (gx - p.ex) * Math.min(1, dt * 5); p.ez += (gz - p.ez) * Math.min(1, dt * 5);
      p.x = x + p.ex; p.z = z + p.ez; const dh = wikkel(h - p.h); p.h = h; p.v = s.v; p.y = q.groundHeight(p.x, p.z, a.y); if (Math.abs(p.y - a.y) > 1.5) p.y = a.y; p.wiel = (p.wiel + s.v * dt / f.r) % 6.2832; if (f.trap && s.v > .3) p.trap = (p.trap + s.v * dt * f.trap / r.s) % 6.2832;
      const rol = klem(dt > 0 ? s.v * dh / dt * .07 : 0, -.35, .35); p.rol += (rol - p.rol) * Math.min(1, dt * 4); p.st += (klem(s.v > .3 && dt > 0 ? dh / dt / s.v * 1.1 : 0, -.6, .6) - p.st) * Math.min(1, dt * 6); if ((this.beurt + k + i) % 12 === 0) p.zdoel = zon(this.engine.world, p.x, p.z); p.zon += (p.zdoel - p.zon) * Math.min(1, dt * 4);
      if (soep.ziet(p.x, p.z, 1.5)) this._tekenFiets(p, soep.ver(p.x, p.z), s.v);
    }
  },
  _tekenFiets(p, d2, v) {
    const r = p.r, f = FIETS[r.type], L = p.look, A = p.anim, I = soep.I, S = Math.sin(p.h), C = Math.cos(p.h), op = Math.cos(p.trap) * .38, staat = v < .25; A[0] = 1.12 - op; A[1] = 1.12 + op; if (!f.trap) A[0] = A[1] = 1.42; else if (staat) A[0] = .35; A[2] = A[3] = f.stuur + L.lean;
    if (d2 < 3000) soep.schaduw(p.x, p.y, p.z, -p.h, .35, f.hl * 1.05, 0, .1 + .25 * p.zon);
    if (d2 > 2500 && f.trap && r.type !== 'bak') return fietserVer(p, r.frame); const s = r.s;
    I.fill(0); I[0] = p.x; I[1] = p.y; I[2] = p.z; I[3] = -p.h; I[4] = I[5] = I[6] = s; I[11] = p.rol; I[12] = p.wiel; I[13] = p.st; I[15] = p.trap; I[16] = I[17] = r.frame; I[18] = r.tweede; I[19] = r.tweede; I[21] = 8; I[23] = p.zon; soep.zet(f.v[d2 < 500 ? 0 : 1]); if (r.extra && d2 < 1600) soep.zet(FIETS.los[r.extra]);
    const op1 = (q, dx, dy, dz) => { q.x = p.x + C * dx - S * dz + C * dy * Math.sin(p.rol); q.z = p.z + S * dx + C * dz + S * dy * Math.sin(p.rol); }; const zx = p.x, zz = p.z, zy = p.y, back = f.zit[1] * s, hoog = f.zit[0] * s;
    p.x = zx - S * back + C * hoog * Math.sin(p.rol); p.z = zz + C * back + S * hoog * Math.sin(p.rol); p.y = zy + hoog - .9 * L.height; mens(p, d2);
    if (r.mee) for (let k = 0; k < r.mee.length; k++) { const m = r.mee[k], q = this.mee ??= persoon(); q.look = m.look; q.zon = p.zon; q.h = p.h; q.rol = p.rol; op1(q, m.x * s, m.y, m.z * s); q.x = zx + (C * m.x - S * m.z) * s; q.z = zz + (S * m.x + C * m.z) * s; q.y = zy + m.y - .9 * m.look.height + .04; q.anim[0] = q.anim[1] = 1.5; q.anim[2] = q.anim[3] = .7; mens(q, d2); }
    p.x = zx; p.z = zz; p.y = zy;
  },
  /** Who rides or walks in front of this cyclist: pass on the left when there is room, else slow down. */
  _voorUit(s) {
    const a = s.a, S = Math.sin(a.h), C = -Math.cos(a.h), v = s.v, m = ruimte.rond(a.x + S * (3 + v), a.z + C * (3 + v), 5 + v, lijst); let vm = 99, zij = 0, links = true, rechts = 0; const ver = 2.2 + v * 1.7;
    for (let i = 0; i < m; i++) { const o = lijst[i]; if (o.groep === s || Math.abs(o.y - a.y) > 2.5) continue; const dx = o.x - a.x, dz = o.z - a.z, l = dx * S + dz * C, b = dz * S - dx * C, wagen = o.soort === WIE.AUTO || o.soort === WIE.BUS; if (l < (wagen ? -o.hl - 13 : .3) || l > ver + o.hl + 4) continue; const ov = o.v * Math.cos(o.h - a.h), hc = Math.abs(Math.cos(o.h - a.h)), breed = o.hw * hc + o.hl * Math.abs(Math.sin(o.h - a.h)) + .5;
      if (wagen && hc > .7 && l < o.hl + s.leden[0].hl + .3) { if (b < 0 && -b < breed + .25 && (l > -o.hl - 1.5 || (o.soort === WIE.BUS && ov > v))) rechts = Math.max(rechts, breed + .25 + b); if (l < o.hl * .8 || b < -o.hw * .5) continue; } // a car or bus beside me, or a bus behind me: keep to the right and let it go
      if (!wagen && o.soort !== WIE.DICHT && l < ver && Math.abs(b) < breed + .1) { // two-wheelers that meet head on both keep to the right and never wait for each other; after some waiting I also pass whoever stands there
        if (s.fiets && o.soort === WIE.FIETS && Math.cos(o.h - a.h) < -.5) { rechts = Math.max(rechts, Math.min(1.1, b + breed + .1)); vm = Math.min(vm, l < 3 ? 1.7 : 3.4); continue; }
        if (s.door > 0 && o.v < .4) { vm = Math.min(vm, 1.2); rechts = Math.max(rechts, b < 0 ? Math.min(.9, breed + b) : .1); continue; }
      }
      if (wagen && s.door > 0 && o.v < .4) { vm = Math.min(vm, 1.4); rechts = Math.max(rechts, b < 0 ? Math.min(1.1, breed + b) : .1); continue; } // we have been waiting for each other: I squeeze past
      if (wagen && hc < .8 && o.v < .6) { // a car that stands with its nose near my way: round the nose when that is a small step aside
        const fx = o.x + Math.sin(o.h) * o.hl - a.x, fz = o.z - Math.cos(o.h) * o.hl - a.z, bf = fz * S - fx * C; if (l < -1) continue; if (b > bf) { if (bf > .6) continue; if (bf > -1) { zij = Math.min(zij, bf - .6); vm = Math.min(vm, 2.2); continue; } } else { if (bf < -.6) continue; if (bf < .7) { rechts = Math.max(rechts, bf + .6); vm = Math.min(vm, 2.2); continue; } }
      }
      if (b < 0 && b > -2.4 && l < ver + 4 && ov < 0) links = false; // somebody comes towards us on the left
      if (Math.abs(b) > breed + (o.wil ? .8 : .1) || l > ver) continue; const gat = l - o.hl * Math.abs(Math.cos(o.h - a.h)) - s.leden[0].hl - (wagen ? .75 : .35); if (ov < v - .3) zij = Math.min(zij, b - breed - .35); if (o.soort === WIE.DICHT) { if (gat < -1) continue; zij = 0; links = false; } if (wagen) { zij = 0; links = false; } vm = Math.min(vm, Math.max(0, ov + gat * .9)); }
    if (vm < .5) { s.geduld = (s.geduld || 0) + .18; if (s.geduld > 7) { s.door = 5; s.geduld = 0; } } else s.geduld = Math.max(0, (s.geduld || 0) - .1); if (s.door > 0) s.door -= .18;
    if (rechts > 0) { s.zdoel = Math.min(1.1, rechts + Math.max(0, s.zij)); s.vmax = vm; } else if (zij < 0 && links) { s.zdoel = Math.max(-1.7, zij); s.vmax = Math.max(vm, Math.min(2.5, s.tpl.v)); } else { s.zdoel = Math.abs(s.zdoel) < .05 ? 0 : s.zdoel * .6; s.vmax = vm; }
  },
};
