// The timetable of 's-Hertogenbosch in the browser (and in Node): which bus or train runs now, where exactly, and what leaves from a stop next.
// Data: public/ov/dienst.ocb and paden.ocb, made by tools/ov/dienst.mjs from the national timetable; docs/ov.md tells the sources. No three.js in here.
//
//   import { load, rittenNu, vertrek, haltes, lijnen } from '../dienst.js';      import { klok } from '../klok.js';
//   await load();                                     // once; safe to call again. In Node: await load({ map: '/path/to/public/ov' })
//   const t = klok.nu();                              // seconds since 1970; use ALWAYS the clock of klok.js (it may show another moment with ?tijd=2027-01-04T08:15)
//
// haltes() -> every stop and platform of the city, always the same array:
//   { id          number of the stop in the timetable ('4287712'), the key for vertrek(); 'Q63...' = a stop that exists but where nothing calls now
//     kind        'bus' | 'trein'
//     name, town  'Orthenseweg', "'s-Hertogenbosch"     place  name of the stop as a whole ('Centraal Station')     street
//     x, z        world metres: the pole, on the platform at the front of the bus (measured, stop register). A track of a station: the middle of the platform track, roughly
//     bearing     radians, compass: the direction in which the bus drives here (0 = north, PI/2 = east). The kerb is on the RIGHT of the bus. null for trains
//     platform    'A'..'J' at the bus station, '4b' at the railway station, otherwise ''
//     kerb        null | {x, z, bearing}: the point on the kerb line beside the front of a bus that stands here and the direction of that kerb (from the road map: more exact than x, z; use it to line up shelter, tiles and raised kerb)
//     group       same value for the stops that belong together (both sides of the road, all platforms of a station)
//     lines       ['4', '330', ...] sorted; empty = no service in this timetable (served = false)
//     code        number of the quay in the stop register, '63000240'; null for trains
//     equipment   what stands there according to the register, only what is present: abri 1|2 (2 = with advertising), dris 'vmd' (digital display), paal 'standaard'|'portaal'|'portaal-plus'|'dris-paneel'|...,
//                 bank, leun, bak (bin), fiets (number of cycle stands), tijden (timetable), info, kaart, licht (lit), audio (button that reads aloud), ov (card terminal), lijn (guide line), noppen (tactile tiles), rand (marked kerb),
//                 helling (ramp), vorm 'langshalte' (along the road) | 'haltehaven' (bay) | 'semi-haltehaven' | 'bermhalte', lengte (m that the bus stands along), stoep (kerb height, m), hoog (length of the raised part, m),
//                 breed (width, m), kom (depth of the bay, m), in / uit (length of the bay's entrance and exit, m) }
//
// vertrek(stopId, t, n = 8) -> the next n departures as a display shows them, first the soonest (stopId may also be a `group` or an array of ids: a big display for the whole station):
//   { id (of the trip), line '4', destination 'Rosmalen', via '', time (s, planned departure), klok '08:15', minutes (whole minutes until then, 0 = now: a display shows a dash or a blinking bus), delay 0,
//     platform, stop (id of the stop), kind, trainType 'Intercity' | 'Sprinter' | 'Nachttrein' | '', number (train number), color, text (colours of the line), operator, formula,
//     vehicle (kind of vehicle), here (true when it stands at the stop now), calls [names of the stops that follow] }
//   A bus drops off the list when it has driven away.
//
// rittenNu(t, area) -> all vehicles on their way at t; area = {x, z, r} (circle, metres) or nothing for the whole city:
//   { id          of this trip on this day; stays the same during the trip
//     kind        'bus' | 'trein'      line, color, text, operator, formula, number, trainType      as above
//     destination what the front of the bus shows at this moment (it changes on the way); via
//     type        kind of vehicle for maakVoertuig(type, opts): 'ietram12', 'lf181', 'u13' ... see soorten() and docs/ov.md; trains 'virm4', coupled sets with a plus: 'virm6+virm4'
//     wagen       stays the same when the same vehicle makes its next trip (assumption, see omloop.js)      empty  true on a move at the bus station or to the depot
//     x, z, heading   the NOSE of the vehicle on the road, direction in radians (compass)      y  rough height (m NAP, from the terrain): take the real one from world.ground(x, z, y + 1)
//     speed       m/s        s  metres driven on its path      path  number of the path piece, pathS metres on that piece (for axles and bogies: see pad())
//     stopped     stands at a stop      doorsOpen, doorSide 'rechts' | 'links' | null (seen from the driver; buses always rechts)      stop  id of the stop where it stands
//     next        [{ id, name, time (s), klok }] at most 4 stops that follow, the first is where it stands or goes to      last  name of the final stop
//     delay       seconds late; the timetable itself is always on time (0), src/transit/index.js gives vehicles that had to wait a delay }
//
// Other things: lijnen() all lines {nr, name, operator, kind, color, text, formula, vehicles}; soorten() the kinds of vehicle; rit(id) one trip with all stops and times; pad(number) a path piece (pad.js);
//   status() {bron, eerste, laatste, dag, dienst: 'timetable' | 'same weekday of another week'}: for a note in the menu.
//
// How times become seconds: the timetable has whole minutes. The first stop, stops where the bus waits, and all trains leave exactly at :00. Every other stop is left within its minute, never early:
// between the fixed points the bus drives as evenly as those minutes allow, with real acceleration, bends and speed limits on its path.
// After the last day of the data the same weekday of the last ordinary week is used (holidays: Sunday), before the first day that of the first ordinary week. That is an assumption, status() says so.
import { decode } from '../world/codec.js';
import { dicht, rijtijd, waar } from './pad.js';
import { dienstdag, dagnr, delen, tijd } from './klok.js';
import { Spoorweg, stel } from './spoorweg.js';
import { omloop } from './omloop.js';

const TREIN = { op: .55, af: .6, dwars: 1.0 }, BUS = { op: 1.0, af: .95, dwars: 1.1 }, PMAX = 1.45; // m/s2; a bus drives at most this much slower than it could, the rest of the time it waits at the stop
const DEURDICHT = 3; // s between closed doors and driving off
const hash = (a, b = 0) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

export class Dienst {
  constructor(d, p, spoor = null) {
    this.spoor = spoor ? new Spoorweg(spoor) : null; this.sporen = []; // path pieces of trains have numbers from 100000
    const m = this.meta = d.meta, s = d.streams; this.T = m.teksten; this.eerste = Math.round(Date.parse(`${m.eerste}T00:00:00Z`) / 864e5); this.dagen = m.dagen; this.sets = s.sets; this.setB = Math.ceil(m.dagen / 8);
    this.tP = s.tP; this.tF = s.tF; this.tS = s.tS; this.tD = s.tD; this.tN = s.tN; this.n = s.tP.length;
    this.lijnen = m.lijnen.map((l) => ({ nr: l.nr, name: l.naam, operator: l.wie, kind: l.k ? 'trein' : 'bus', color: l.kleur, text: l.tekst, formula: l.f, vehicles: l.v, via: l.via ?? '' }));
    this.pat = []; const P = s.pat; for (let i = 0; i < P.length;) { const [line, dir, long, n, w0, w1] = P.subarray(i, i + 6), a = i + 6; this.pat.push({ line, dir, long, n, w0, w1, stops: P.subarray(a, a + n), heads: this._koppen(P.slice(a + n, a + 2 * n)), flags: P.subarray(a + 2 * n, a + 3 * n), legs: P.subarray(a + 3 * n, a + 3 * n + w1 - w0) }); i = a + 3 * n + w1 - w0; }
    this.prof = []; let o = 0; for (const n of s.profN) { this.prof.push(s.prof.subarray(o, o + 2 * n)); o += 2 * n; }
    const q = p.streams; this.pp = q; this.keer = p.meta.keer ?? {}; this.pstart = new Uint32Array(q.pn.length + 1); for (let i = 0; i < q.pn.length; i++) this.pstart[i + 1] = this.pstart[i] + q.pn[i]; this.pads = new Map(); this.rijd = new Map(); this.plannen = new Map(); this.dagboek = new Map();
    // stops: which lines call there, and in which patterns
    const L = m.haltes.map(() => new Set()); this.bij = new Map();
    this.pat.forEach((a, i) => { for (let k = 0; k < a.n; k++) if (a.stops[k] < m.stad) { L[a.stops[k]].add(this.lijnen[a.line].nr); let b = this.bij.get(a.stops[k]); if (!b) this.bij.set(a.stops[k], b = []); b.push(i, k); } });
    const cmp = (a, b) => (parseInt(a.replace(/\D/g, '')) || 0) - (parseInt(b.replace(/\D/g, '')) || 0) || a.localeCompare(b);
    this.haltes = m.haltes.slice(0, m.stad).map((h, i) => ({ id: h.id, i, kind: h.k ? 'trein' : 'bus', name: h.n, town: h.t ?? '', place: h.o ?? h.n, street: h.s ?? '', x: h.x, z: h.z, bearing: h.r == null ? null : h.r * Math.PI / 180, platform: h.p ?? '', group: h.g ?? h.id, lines: [...L[i]].sort(cmp), served: L[i].size > 0, code: h.q ?? null, equipment: h.e ?? {}, kerb: h.kx === undefined ? null : { x: h.kx, z: h.kz, bearing: h.kr * Math.PI / 180 } }));
    this.perId = new Map(this.haltes.map((h) => [h.id, h])); this.groep = new Map(); for (const h of this.haltes) { const g = this.groep.get(h.group); if (g) g.push(h.id); else this.groep.set(h.group, [h.id]); }
    this.trips = new Map(); for (let i = 0; i < this.n; i++) { const l = this.trips.get(this.tP[i]); if (l) l.push(i); else this.trips.set(this.tP[i], [i]); }
  }

  // ---- days
  /** Day in the data that is used for calendar day D (days since 1970): D itself inside the period. */
  dataDag(D) {
    const a = this.eerste, b = a + this.dagen - 1; if (D >= a && D <= b) return D; const d = new Date(D * 864e5), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), week = (d.getUTCDay() + 6) % 7, ref = D > b ? this._gewoon(-1) : this._gewoon(1); // ref = a Monday
    return ref + (md === 101 || md === 1225 || md === 1226 ? 6 : week);
  }
  /** Monday of the last (-1) or first (1) ordinary week: every working day has as many trips as is usual for that weekday. */
  _gewoon(r) { const k = r < 0 ? '_gl' : '_ge'; if (this[k]) return this[k]; const n = Array.from({ length: this.dagen }, (_, i) => this.aantal(this.eerste + i)), top = (w) => { const c = new Map(); for (let i = 0; i < n.length; i++) if ((this.eerste + i + 3) % 7 === w) c.set(n[i], (c.get(n[i]) ?? 0) + 1); return [...c].sort((x, y) => y[1] - x[1])[0][0]; }, T = [0, 1, 2, 3, 4, 5, 6].map(top), ok = (m) => [0, 1, 2, 3, 4, 5, 6].every((w) => n[m - this.eerste + w] === T[w]); const M = []; for (let D = this.eerste; D + 6 < this.eerste + this.dagen; D++) if ((D + 3) % 7 === 0) M.push(D); if (r < 0) M.reverse(); return this[k] = M.find(ok) ?? M.find((m) => n[m - this.eerste + 1] === T[1]) ?? M[0]; }
  rijdt(i, dag) { const k = dag - this.eerste; return k >= 0 && k < this.dagen && (this.sets[this.tD[i] * this.setB + (k >> 3)] >> (k & 7) & 1) === 1; }
  /** Number of trips on a day of the data. */
  aantal(dag) { let n = 0; const k = dag - this.eerste, by = k >> 3, bit = 1 << (k & 7), on = this._setOn ??= new Map(); let s = on.get(dag); if (!s) { s = new Uint8Array(this.sets.length / this.setB); for (let i = 0; i < s.length; i++) s[i] = this.sets[i * this.setB + by] & bit ? 1 : 0; if (on.size > 400) on.clear(); on.set(dag, s); } for (let i = 0; i < this.n; i++) n += s[this.tD[i]]; return n; }
  /** All trips of the day of service D, sorted by start: {dag, basis (s of 00:00), ritten: [{i, t0, t1}]}. */
  dag(D) {
    let d = this.dagboek.get(D); if (d) return d; const q = this.dataDag(D), basis = dienstdag(D), ritten = [];
    for (let i = 0; i < this.n; i++) if (this.rijdt(i, q)) { const t0 = basis + this.tS[i] * 60, F = this.prof[this.tF[i]]; let m = 0; for (let k = 0; k < F.length; k++) m += F[k]; ritten.push({ i, D, id: `${D}.${i}`, t0, t1: t0 + m * 60 + 59, plan: null }); }
    d = { D, q, basis, ritten }; const extra = omloop(this, d); for (const r of extra) ritten.push(r); // s0, t1 = roughly the first and last moment that a vehicle can be seen (for searching)
    for (const r of ritten) r.s0 = Math.min(r.s0 ?? 1e18, r.keer ? 1e18 : r.t0 - 95); ritten.sort((a, b) => a.s0 - b.s0); let e = 0; for (const r of ritten) r.max = e = Math.max(e, r.t1); if (this.dagboek.size > 5) this.dagboek.delete(this.dagboek.keys().next().value); this.dagboek.set(D, d); return d;
  }

  // ---- paths and running times
  /** Path piece k as samples (pad.js). */
  pad(k) { if (k >= 100000) return this.sporen[k - 100000]; let d = this.pads.get(k); if (d) return d; const { po, pd, pa, pv, ph } = this.pp, a = this.pstart[k], b = this.pstart[k + 1], P = []; let x = po[2 * k], z = po[2 * k + 1]; for (let i = a; i < b; i++) { if (i > a) { const j = i - k - 1; x += pd[2 * j]; z += pd[2 * j + 1]; } P.push({ x: x / 100, z: z / 100, a: pa[i] / 65536 * 2 * Math.PI, v: pv[i] / 3.6, h: ph[i] / 10 }); } this.pads.set(k, d = dicht(P)); return d; }
  _rij(k) { let r = this.rijd.get(k); if (!r) this.rijd.set(k, r = rijtijd(this.pad(k), BUS)); return r; }
  /** A path piece that starts at stop id (the way out of a bay), or undefined. */
  _weg(id) { const m = this._uit ??= new Map(); if (!m.size) for (const a of this.pat) for (let w = a.w0; w < a.w1; w++) { const k = a.legs[w - a.w0], h = this.meta.haltes[a.stops[w]].id; if (k !== 65535 && !m.has(h)) m.set(h, k); } return m.get(id); }
  /** Plan (see plan()) of trip r of a day; trains and moves have their own. */
  planVan(r) { if (r.plan) return r.plan; if (r.keer) { r.maak(); return r.plan; } const a = this.pat[this.tP[r.i]]; return r.plan = (this.spoor && this.lijnen[a.line].kind === 'trein' && this._planTrein(r, a)) || this.plan(r.i); }
  /** First and last moment (van, tot) that trip r can be seen: with the time that the same vehicle waits before it. */
  grens(r) { if (r.klaar) return r; r.klaar = true; const P = this.planVan(r), n = P.n; if (r.keer) { r.van ??= r.t0; r.tot ??= r.t0 + P.D[n - 1]; return r; } r.tot ??= r.volgende ? r.t0 + P.A[n - 1] + (P.trein ? 100 : r.uit ?? 40) : r.t0 + P.D[n - 1]; if (r.van === undefined) r.van = r.vorige ? this.grens(r.vorige).tot : r.t0 + P.A[0]; return r; }
  _planTrein(r, a) {
    const type = this.soort(r), t = stel(type), H = this.meta.haltes, W = this.spoor.weg(Array.from(a.stops.subarray(a.w0, a.w1 + 1), (s) => H[s]), t, type, r.vorige ? this.planVan(r.vorige).weg : null); if (!W) return null; const key = `${W.key}|${this.tF[r.i]}`; let P = this.plannen.get(key); if (P) return P;
    if (!W.ids) { W.ids = W.stukken.map((s) => 100000 + this.sporen.push(s) - 1); W.R = W.stukken.map((s, k) => rijtijd(s, { op: t.op, af: t.af, dwars: 99, max: t.vmax / 3.6, v0: W.buiten[k] ? s.V[0] : 0, v1: W.buiten[k + 1] ? s.V[s.n - 1] : 0 })); }
    const F = this.prof[this.tF[r.i]], n = a.w1 - a.w0 + 1, A = new Float64Array(n), D = new Float64Array(n), S = new Float64Array(n); let m = 0; for (let k = 0; k < n; k++) { m += F[2 * k]; A[k] = m * 60; m += F[2 * k + 1]; D[k] = m * 60; if (k) S[k] = S[k - 1] + W.stukken[k - 1].len; }
    for (let k = 0; k < n; k++) { const T = k ? W.R[k - 1].T : 0; if (W.buiten[k]) { if (k) { A[k] = D[k - 1] + T * 1.05; D[k] = A[k]; } continue; } if (k && k < n - 1 && D[k] - A[k] < 40) A[k] = D[k] - 40; if (k && !W.buiten[k - 1]) { if (A[k] - D[k - 1] < T * 1.02) A[k] = D[k - 1] + T * 1.02; else if (A[k] - D[k - 1] > T * 1.35) A[k] = D[k - 1] + T * 1.35; if (k < n - 1 && D[k] < A[k] + 25) D[k] = A[k] + 25; } if (k === 1 && W.buiten[0]) D[0] = A[0] = A[1] - T * 1.05; } // comes in and leaves at line speed at the end of the track graph
    if (!W.buiten[0]) A[0] = D[0] - 90; if (!W.buiten[n - 1]) D[n - 1] = A[n - 1] + 100; this.plannen.set(key, P = { A, D, R: W.R, legs: W.ids, n, w0: a.w0, trein: true, weg: W, S }); return P;
  }
  /** Seconds (from the start of the trip) of arrival and departure at every stop of the window, and the pace on every piece. The same for all trips with the same pattern and profile. */
  plan(i) {
    const key = this.tP[i] * 4096 + this.tF[i]; let P = this.plannen.get(key); if (P) return P; const a = this.pat[this.tP[i]], F = this.prof[this.tF[i]], n = a.w1 - a.w0 + 1, trein = this.lijnen[a.line].kind === 'trein', A = new Float64Array(n), D = new Float64Array(n), lo = [], hi = [], C = [0], vast = []; let m = 0;
    const R = Array.from(a.legs, (k) => k === 65535 ? null : this._rij(k, trein)), stil = []; for (let k = 0; k < n; k++) { m += F[2 * k]; const arr = m * 60; m += F[2 * k + 1]; vast.push(k === 0 || F[2 * k + 1] > 0 || trein); lo.push(m * 60); hi.push(m * 60 + (vast[k] ? 0 : 59)); A[k] = arr; stil.push(trein ? 40 : k === 0 || k === n - 1 ? 0 : 12 + 10 * hash(a.stops[a.w0 + k], this.tF[i])); }
    for (let k = 1; k < n; k++) C.push(C[k - 1] + (R[k - 1] ? R[k - 1].T : Math.max(20, (lo[k] - lo[k - 1]) * .8)) + stil[k]);
    const Y = strak(C, lo, hi); for (let k = 0; k < n; k++) D[k] = Y[k];
    for (let k = 1; k < n; k++) { const T = C[k] - C[k - 1] - stil[k]; D[k] = Math.max(D[k], D[k - 1] + T * .93 + Math.min(stil[k], 8)); const room = D[k] - D[k - 1], rust = vast[k] && k < n - 1 ? Math.max(stil[k], (D[k] - A[k]) * .8) : stil[k]; let rijd = Math.max(T * .93, Math.min(T * PMAX, room - rust)); if (rijd > room) rijd = room; A[k] = D[k - 1] + rijd; } // drives, then waits for the rest of the time at the stop
    A[0] = D[0] - 90; if (n > 1 && !trein) D[n - 1] = A[n - 1] + 25; // passengers get off at the last stop
    P = { A, D, R, legs: a.legs, n, w0: a.w0, trein, S: new Float64Array(n) }; for (let k = 1; k < n; k++) P.S[k] = P.S[k - 1] + (a.legs[k - 1] === 65535 ? 0 : this.pad(a.legs[k - 1]).len); this.plannen.set(key, P); return P;
  }
  /** Where is trip r (from dag().ritten) at t? out = {k (piece; at a stop: of the stop), staat, s, v, been (path piece or -1), op (m on that piece)}; null when it is not on the road. */
  stand(r, t, out = {}) {
    this.grens(r); if (t < r.van || t >= r.tot) return null; const P = r.plan, q = t - r.t0, { A, D, n } = P; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (q <= D[m]) b = m; else a = m + 1; } // a = the stop where it stands or goes to
    if (q >= A[a] || a === 0) { out.k = a; out.staat = true; out.s = P.S[a]; out.v = 0; out.been = P.legs[a ? a - 1 : 0]; if (out.been === 65535) out.been = -1; out.op = a ? P.S[a] - P.S[a - 1] : 0; out.dicht = (a === n - 1 ? r.tot - r.t0 : D[a]) - q; out.open = q - (a ? A[a] : r.van - r.t0); return out; }
    const k = P.legs[a - 1]; out.k = a; out.staat = false; out.been = k; if (k === 65535) { out.been = -1; out.s = P.S[a]; out.op = 0; out.v = 0; return out; } const R = P.R[a - 1], pace = (A[a] - D[a - 1]) / R.T; waar(this.pad(k), R, (q - D[a - 1]) / pace, out); out.op = out.s; out.s += P.S[a - 1]; out.v /= pace; return out;
  }
  /** Calls cb(trip, state) for everything on the road at t. */
  onderweg(t, cb) { const st = this._st ??= {}, D = dagnr(t); for (let d = D - 1; d <= D; d++) { const l = this.dag(d).ritten; for (let i = this._tot(l, t) - 1; i >= 0 && l[i].max > t - 60; i--) if (l[i].t1 > t - 60 && this.stand(l[i], t, st)) cb(l[i], st); } }
  _tot(l, t) { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].s0 <= t) a = m + 1; else b = m; } return a; }

  // ---- answers
  soort(r) {
    if (r.type) return r.type; const l = this.lijnen[this.pat[this.tP[r.i]].line], v = l.vehicles; if (v.length === 1) return r.type = v[0]; // trains: long in the rush hours, short in the late evening (assumption); the same trip always gets the same train
    const m = this.tS[r.i] % 1440, w = (r.D + 4) % 7, werk = w > 0 && w < 6, spits = werk && ((m > 380 && m < 550) || (m > 930 && m < 1120)), h = hash(this.tN[r.i] || r.i, 5), n = v.length; return r.type = v[spits ? (h < .6 ? 0 : 1) : m > 1290 || m < 370 ? n - 1 - (h < .35 ? 1 : 0) : Math.min(n - 1, 1 + Math.floor(h * (n - 1)))];
  }
  _halte(i) { const h = this.meta.haltes[i]; return h.n; }
  record(r, st, t) {
    if (r.keer) return this._keer(r, st, t); const a = this.pat[this.tP[r.i]], l = this.lijnen[a.line], P = r.plan, w = a.w0 + st.k, p = st.been >= 0 ? this.pad(st.been).punt(st.op, {}) : null, trein = l.kind === 'trein', open = st.staat && !(trein && P.weg?.buiten[st.k]) && (st.k === 0 && r.vorige ? st.dicht < (trein ? 600 : 180) : st.open > (trein ? 4 : 1.5)) && st.dicht > (trein ? Math.max(6, Math.min(14, (st.open + st.dicht) * .3)) : DEURDICHT) && !(st.k === 0 && !r.vorige && st.dicht > (trein ? 600 : 80)), h = this.meta.haltes[a.stops[w]];
    return { id: r.id, wagen: r.wagen, kind: l.kind, line: l.nr, color: l.color, text: l.text, operator: l.operator, formula: l.formula, number: this.tN[r.i] || null, trainType: this.T[a.long], destination: this.T[a.heads[st.staat ? w : Math.max(0, w - 1)]], via: l.via, type: this.soort(r), x: p?.x ?? h.x, y: p?.h ?? 4, z: p?.z ?? h.z, heading: p?.a ?? 0, speed: st.v, s: st.s, path: st.been, pathS: st.op, stopped: st.staat, doorsOpen: open, doorSide: trein ? P.weg?.zij[st.k] ?? null : 'rechts', stop: st.staat ? h.id : null, next: this._verder(r, st.k), last: this._halte(a.stops[a.n - 1]), delay: 0 };
  }
  _verder(r, k0) { const a = this.pat[this.tP[r.i]], P = this.planVan(r), next = []; for (let k = k0; k < P.n && next.length < 4; k++) { const e = a.stops[a.w0 + k], T = r.t0 + (k === P.n - 1 ? P.A[k] : P.D[k]); next.push({ id: this.meta.haltes[e].id, name: this._halte(e), time: T, klok: tijd(T) }); } return next; }
  /** A move at the bus station: shows already where the bus will go, or nothing when it goes to the depot. */
  _keer(r, st) {
    const n = r.leeg ? null : r.volgende, a = this.pat[this.tP[r.i]], l = this.lijnen[a.line], p = this.pad(st.been).punt(st.op, {});
    return { id: r.id, wagen: r.wagen, kind: l.kind, line: n ? l.nr : '', color: l.color, text: l.text, operator: l.operator, formula: l.formula, number: null, trainType: '', destination: n ? this.T[a.heads[a.w0]] : 'Geen dienst', via: n ? l.via : '', type: this.soort(r), x: p.x, y: p.h, z: p.z, heading: p.a, speed: st.v, s: st.s, path: st.been, pathS: st.op, stopped: st.staat, doorsOpen: false, doorSide: 'rechts', stop: null, next: n ? this._verder(n, 0) : [], last: n ? this._halte(a.stops[a.n - 1]) : '', delay: 0, empty: true };
  }
  /** Place at s metres on the way of trip r (see S in the plan): also before its start, on the way of the trip before it. out = {x, z, a, h, v}. For axles behind the nose. */
  plek(r, s, out = {}) { const P = this.planVan(r), n = P.n; if (P.weg) return P.weg.stukken[0].punt(s, out); if (s < 0 && r.vorige && !r.vorige.plan?.weg) { const Q = this.planVan(r.vorige); if (Q.legs.length && Q.legs.at(-1) !== 65535) return this.plek(r.vorige, Q.S[Q.n - 1] + s, out); } let k = 0; while (k < n - 2 && s > P.S[k + 1]) k++; const i = P.legs[k]; if (i === undefined || i === 65535) return null; return this.pad(i).punt(s - P.S[k], out); }
  rittenNu(t, area) { const o = []; this.onderweg(t, (r, st) => { if (st.been < 0) return; const v = this.record(r, st, t); if (!area || Math.hypot(v.x - area.x, v.z - area.z) <= area.r) o.push(v); }); return o; }
  /** Departures of one stop on one day of service, sorted: [{r, k (place in the pattern), t (planned, s)}] */
  _dagvertrek(i, D) {
    const key = i * 100000 + D, m = this._dv ??= new Map(); let l = m.get(key); if (l) return l; l = []; const d = this.dag(D), by = d.per ??= new Map(); if (!by.size) for (const r of d.ritten) { if (r.keer) continue; const p = this.tP[r.i], q = by.get(p); if (q) q.push(r); else by.set(p, [r]); }
    const B = this.bij.get(i) ?? []; for (let j = 0; j < B.length; j += 2) { const a = this.pat[B[j]], k = B[j + 1]; if (k === a.n - 1 || (a.flags[k] & 3) === 1 || k < a.w0 || k > a.w1) continue; for (const r of by.get(B[j]) ?? []) { const F = this.prof[this.tF[r.i]]; let q = 0; for (let w = 0; w <= 2 * (k - a.w0) + 1; w++) q += F[w]; l.push({ r, k, t: r.t0 + q * 60 }); } }
    l.sort((x, y) => x.t - y.t || x.r.i - y.r.i); if (m.size > 900) m.clear(); m.set(key, l); return l;
  }
  vertrek(stop, t, n = 8) {
    const ids = Array.isArray(stop) ? stop : this.perId.has(stop) ? [stop] : this.groep.get(stop) ?? [], o = [], D = dagnr(t); let vol = 1e18;
    for (const id of ids) { const i = this.perId.get(id)?.i; if (i === undefined) continue; for (let d = D - 1; d <= D + 1; d++) { const l = this._dagvertrek(i, d); let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].t < t - 75) a = m + 1; else b = m; } for (let c = 0; a < l.length && c < n; a++) { const e = l[a]; if (e.t > vol) break; const P = this.planVan(e.r), weg = e.r.t0 + P.D[e.k - P.w0]; if (weg <= t) continue; c++; o.push({ e, id, weg }); } if (o.length > 4 * n) { o.sort((x, y) => x.e.t - y.e.t); o.length = n; vol = o[n - 1].e.t; } } }
    return o.sort((x, y) => x.e.t - y.e.t || x.weg - y.weg).slice(0, n).map(({ e, id, weg }) => { const a = this.pat[this.tP[e.r.i]], l = this.lijnen[a.line], h = this.perId.get(id), P = e.r.plan, k = e.k - P.w0; return { id: e.r.id, line: l.nr, destination: this.T[a.heads[e.k]], via: l.via, time: e.t, klok: tijd(e.t), minutes: Math.max(0, Math.floor((e.t - t + 30) / 60)), delay: 0, platform: h.platform, stop: id, kind: l.kind, trainType: this.T[a.long], number: this.tN[e.r.i] || null, color: l.color, text: l.text, operator: l.operator, formula: l.formula, vehicle: this.soort(e.r), here: t >= e.r.t0 + P.A[k] && t < weg, calls: Array.from(a.stops.subarray(e.k + 1), (s) => this._halte(s)) }; });
  }
  /** Half-way the timetable shortens "P+R Pettelaarpark" to "P+R", which tells nothing: show the full name that the same trip has elsewhere. Other short texts ("Den Bosch", "Den Bosch CS") stay as the carrier has them. */
  _koppen(h) { const T = this.T; return h.map((k) => T[k] === 'P+R' ? h.find((q) => T[q]?.startsWith('P+R ')) ?? k : k); }
  /** One trip: {id, line ..., stops: [{id, name, x, z, arrive, depart, platform, near (in the city), destination}]}; times only for the part in and around the city. */
  rit(id) { const [D, i] = id.split('.').map((v) => parseInt(v, 10)), r = this.dag(D).ritten.find((q) => q.i === i && !q.keer); if (!r) return null; const P = this.planVan(r), a = this.pat[this.tP[i]], l = this.lijnen[a.line]; return { id, line: l.nr, kind: l.kind, operator: l.operator, color: l.color, text: l.text, formula: l.formula, number: this.tN[i] || null, trainType: this.T[a.long], type: this.soort(r), stops: Array.from(a.stops, (s, k) => { const h = this.meta.haltes[s], w = k - a.w0, q = w >= 0 && w < P.n; return { id: h.id, name: h.n, town: h.t ?? '', x: h.x, z: h.z, platform: h.p ?? '', near: s < this.meta.stad, destination: this.T[a.heads[k]], arrive: q ? r.t0 + P.A[w] : null, depart: q ? r.t0 + P.D[w] : null }; }) }; }
  status(t) { const D = dagnr(t), q = this.dataDag(D), iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10); return { bron: this.meta.bron, eerste: this.meta.eerste, laatste: iso(this.eerste + this.dagen - 1), dag: iso(q), dienst: q === D ? 'timetable' : 'same weekday of another week', ritten: this.aantal(q) }; }
}

/** Tightest line through a tube: y(C) between lo and hi, as straight as possible (string method). C must not decrease. Gives y at every C. */
export function strak(C, lo, hi) {
  const n = C.length, y = new Float64Array(n); let a = 0; y[0] = lo[0];
  while (a < n - 1) { let sl = -1e18, sh = 1e18, il = a + 1, ih = a + 1, b = a + 1, to = -1, val = 0; for (; b < n; b++) { const d = Math.max(1e-6, C[b] - C[a]), l = (lo[b] - y[a]) / d, h = (hi[b] - y[a]) / d; if (l > sh) { to = ih; val = hi[ih]; break; } if (h < sl) { to = il; val = lo[il]; break; } if (l >= sl) { sl = l; il = b; } if (h <= sh) { sh = h; ih = b; } } if (to < 0) { const d = C[n - 1] - C[a], s = Math.max(sl, Math.min(sh, (Math.max(lo[n - 1], Math.min(hi[n - 1], y[a] + d * 1.12)) - y[a]) / Math.max(1e-6, d))); to = n - 1; val = y[a] + s * d; } for (let k = a + 1; k <= to; k++) y[k] = y[a] + (val - y[a]) * (C[k] - C[a]) / Math.max(1e-6, C[to] - C[a]); a = to; }
  return y;
}

// ---- one timetable for the whole game
let dienst = null, bezig = null;
async function bestand(naam, o) {
  if (o.map) { const [fs, zlib, path] = await Promise.all(['node:fs', 'node:zlib', 'node:path'].map((m) => import(/* @vite-ignore */ m))); const b = fs.readFileSync(path.join(o.map, naam)); return new Uint8Array(b[0] === 31 && b[1] === 139 ? zlib.gunzipSync(b) : b); }
  const r = await fetch((o.base ?? `${import.meta.env?.BASE_URL ?? './'}ov/`) + naam); if (!r.ok) throw new Error(`${naam}: ${r.status}`); const b = new Uint8Array(await r.arrayBuffer());
  return b[0] === 31 && b[1] === 139 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b; // some servers unpack it on the way
}
/** Loads the timetable. {base: 'url/of/ov/'} in the browser, {map: 'folder'} in Node. Resolves to the Dienst. */
export function load(o = {}) { return bezig ??= Promise.all([bestand('dienst.ocb', o), bestand('paden.ocb', o), bestand('spoor.json', o)]).then(([a, b, c]) => dienst = new Dienst(decode(a), decode(b), JSON.parse(new TextDecoder().decode(c)))).catch((e) => { bezig = null; throw e; }); }
export const klaar = () => !!dienst;
export const rittenNu = (t, area) => dienst ? dienst.rittenNu(t, area) : [];
export const vertrek = (stop, t, n) => dienst ? dienst.vertrek(stop, t, n) : [];
export const haltes = () => dienst ? dienst.haltes : [];
export const lijnen = () => dienst ? dienst.lijnen : [];
export const soorten = () => dienst ? dienst.meta.soorten : {};
export const rit = (id) => dienst ? dienst.rit(id) : null;
export const pad = (k) => dienst.pad(k);
export const status = (t) => dienst ? dienst.status(t) : null;
