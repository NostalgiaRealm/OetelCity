// The railway of 's-Hertogenbosch as a graph, and the way of a train through it. Works in Node and in the browser.
//
//   import { openSpoor } from './spoor-route.mjs';
//   const S = await openSpoor();                                       // Node: public/ov/spoor.json; browser: await openSpoor('/ov/spoor.json'); or new Spoor(json)
//   const r = S.route('Utrecht', 'Eindhoven', 'Ht:3', { cars: 6, length: 162 });
//   r.L                 length of the way in metres. d = distance of the HEAD of the train from the start of the way
//   r.at(d)             { x, y, z, h, g, k, c, v }: position in world metres (y = top of the lower rail in m NAP, z = south), h heading (0 = north, PI/2 = east), g gradient (0.01 = 1 cm/m up), k curvature 1/m (+ = to the right),
//                       c cant in mm (+ = left rail higher), v allowed speed in km/h. Also for the axles further back: r.at(d - 27) ... ; before the start and after the end the track goes on straight (e: false)
//   r.limit(d)          allowed speed (km/h) while ANY part of the train is on a slower stretch
//   r.stops             [{ d, id: 'Ht:3', st, track, side: 'R'|'L' (platform side seen in the direction of travel), p0, p1 (platform edge from/to), board: true = place of a real stop board }]
//   r.crossings         [{ d, id: '45.8', name }] level crossings, r.signals [{ d, n, k: 'high'|'low', auto }] signals for this direction (real places)
//   r.legs              [{ e, dir, s0, s1, d0 }] the tracks used: edge number, direction (1 = a to b), from/to on that edge, distance where it begins
//   r.line(tol)         [[d, x, y, z], ...] points for drawing, at most tol metres (0.02) from the real curve
//
// Ends of a way ('from' and 'to'):  'Utrecht' | 'Eindhoven' | 'Tilburg' | 'Nijmegen'  (the line, about 3 to 5 km outside the city: trains appear and disappear there out of sight)
//                                   'Ht:1' 'Ht:3' 'Ht:4' 'Ht:6' 'Ht:7' (platform tracks of 's-Hertogenbosch)  'Hto:1' 'Hto:2' (Oost)  'Rs:1' 'Rs:2' (Rosmalen; 1 = towards 's-Hertogenbosch, 2 = towards Nijmegen)
//                                   'Ht', 'Hto', 'Rs' = any track of that station      'siding:404L' etc. = stabling tracks (S.sidings)
// via: one name or a list, in the order of travel. A train that stops at Oost and Rosmalen: S.route('Ht:1', 'Nijmegen', ['Hto', 'Rs']).
// options: cars (coaches, chooses the stop board; default 4), length (m, default cars * 27), far: true = stop at the far half of the platform ("b" part), dir: 1 (southbound) | -1 (northbound) for a way that starts at a platform when both are possible.
// A train that turns round (arrives from Nijmegen, leaves to Nijmegen):  const a = S.route('Nijmegen', 'Ht:1', [], o), b = S.turn(a, 'Nijmegen', ['Hto', 'Rs']);  b starts exactly where a ended, head and tail swapped.
// S.trip(from, to, via, o) does this by itself: it gives a list of ways, a new one after every turn.
//
// Way choice: shortest time at the allowed speeds; the wrong track of a double line costs three times as much and a switch set to its curved leg 4 s, so trains keep right and cross over at the switches where they really do.
//
// File public/ov/spoor.json (made by tools/ov/spoor-graaf.mjs; geometry functions: tools/lib/spoor/lijn.mjs)
//   nodes     [{ x, y, z, k: 0 end | 1 switch | 2 crossing, go: [[edge, edge], ...] = pairs of tracks that a train can run through without turning }]
//   edges     [{ a, b: nodes (a = northern end), L: length, n: ProRail name, dir: 1 | -1 normal running direction on double line (0 = both), el: 1 overhead line | .5 partly | 0 none, ms: [[from s, km/h], ...],
//               h: [[s, x, z, heading, length, k0, k1], ...] straights, arcs and transition curves, v: [[s, y, g0, g1, length], ...] gradients, c: [[s0, s1, mm0, mm1], ...] cant }]
//   platforms [{ id, st, track, p: [[edge, s0, s1], ...] from north to south, L, side: side of the platform seen southbound, d: edge of the platform to the middle of the track, h: height above the rail,
//               stops: [{ e, s, dir, cars, far }] real stop boards; cars 0 = last possible stop, far = number of coaches when only the far half is used }]
//   crossings [{ id, name, type: 'AHOB' (automatic half barriers), x, y, z, tracks: [[edge, s], ...], ... }]   signals [{ n, e, s, dir, k, auto }]   sidings [{ id, e, s0, s1, stop: end with the buffer stop }]
//   lines     { Utrecht: { in: node where trains for the city appear, out: node where they leave }, ... }
//
// Measured (ProRail): all geometry (1 cm), heights, cant, speeds, platforms, boards, signals. Derived: normal running direction (side of the signals; right-hand running south of Vught), stops without a board (train in the middle of the platform).
// The data reaches 2.6 to 5 km beyond the city, so nothing had to be extended.
import { at, speedAt, stations } from '../lib/spoor/lijn.mjs';
const WRONG = 3, CURVE = 4; // cost factor of the wrong track, seconds for a diverging switch

export class Spoor {
  constructor(j) { Object.assign(this, j); this.edges.forEach((e, i) => { e.id = i; }); this.byId = new Map(this.platforms.map((p) => [p.id, p])); this.bySiding = new Map(this.sidings.map((s) => [s.id, s])); }
  at(e, s) { return at(this.edges[e], s); }
  /** Tracks that follow after edge e driven in direction dir: [[edge, dir], ...]. */
  next(e, dir) { const E = this.edges[e], n = dir > 0 ? E.b : E.a, o = []; for (const [a, b] of this.nodes[n].go) { const x = a === e ? b : b === e ? a : -1; if (x >= 0) o.push([x, this.edges[x].a === n ? 1 : -1]); } return o; }
  #time(e, dir, s0 = 0, s1 = this.edges[e].L) { const E = this.edges[e]; let t = 0; for (let i = 0; i < E.ms.length; i++) { const a = Math.max(Math.min(s0, s1), E.ms[i][0]), b = Math.min(Math.max(s0, s1), E.ms[i + 1]?.[0] ?? E.L); if (b > a) t += (b - a) * 3.6 / E.ms[i][1]; } return t * (E.dir && E.dir !== dir ? WRONG : 1); }
  /** Cheapest way from a place on a track to another one: {legs: [[edge, dir], ...], cost} or null. */
  #search(A, B) {
    if (A.e === B.e && A.dir === B.dir && (B.s - A.s) * A.dir >= -.01) return { legs: [[A.e, A.dir]], cost: this.#time(A.e, A.dir, A.s, B.s) };
    const key = (e, d) => e * 2 + (d > 0 ? 1 : 0), best = new Map(), open = [{ e: A.e, d: A.dir, c: this.#time(A.e, A.dir, A.s, A.dir > 0 ? this.edges[A.e].L : 0), p: null }], goal = key(B.e, B.dir); let hit = null;
    while (open.length) { let i = 0; for (let k = 1; k < open.length; k++) if (open[k].c < open[i].c) i = k; const q = open.splice(i, 1)[0], k = key(q.e, q.d); if (q.p && k === goal) { hit = q; break; } if (q.p && best.has(k)) continue; if (q.p) best.set(k, q);
      const N = this.next(q.e, q.d); for (const [e, d] of N) { const g = key(e, d) === goal; let c = q.c + (g ? this.#time(e, d, d > 0 ? 0 : this.edges[e].L, B.s) : this.#time(e, d)); if (N.length > 1 && this.#curved(e, d)) c += CURVE; else if (this.#merging(q.e, q.d)) c += CURVE; open.push({ e, d, c, p: q }); } }
    if (!hit) return null; const legs = []; for (let q = hit; q; q = q.p) legs.unshift([q.e, q.d]); return { legs, cost: hit.c };
  }
  #curved(e, d) { const E = this.edges[e], h = d > 0 ? E.h.slice(0, 2) : E.h.slice(-2); return Math.max(...h.map((x) => Math.max(Math.abs(x[5]), Math.abs(x[6])))) > 1 / 1100; }
  #merging(e, d) { const E = this.edges[e], n = this.nodes[d > 0 ? E.b : E.a]; return n.k === 1 && n.go.filter((g) => g.includes(e)).length === 1 && this.#curved(e, -d); }
  /** Where the head of a train stops at a platform: {e, s, dir, board}. */
  stopAt(id, dir, { cars = 4, length = cars * 27, far = false } = {}) {
    const P = this.byId.get(id); if (!P) throw new Error(`no platform ${id}`); const l = P.stops.filter((q) => q.dir === dir), n = (q) => far ? q.far ?? 0 : q.cars, fit = l.filter((q) => n(q) >= cars).sort((a, b) => n(a) - n(b))[0] ?? (l.some((q) => q.cars) ? l.find((q) => !q.cars) : null);
    const pos = (s) => { let t = s; for (const [e, a, b] of P.p) { if (t <= b - a) return { e, s: a + t }; t -= b - a; } const q = P.p.at(-1); return { e: q[0], s: q[2] }; }, along = (e, s) => { let t = 0; for (const [i, a, b] of P.p) { if (i === e) return t + s - a; t += b - a; } return 0; };
    let u = fit ? along(fit.e, fit.s) : P.L / 2 + dir * Math.min(P.L, length) / 2; if (!fit && l.length === 1 && !l[0].cars) { const e = along(l[0].e, l[0].s); u = dir > 0 ? Math.min(u, e) : Math.max(u, e); } // a single board marks the last possible place, a short train stays nearer to the middle
    return { ...pos(Math.min(P.L, Math.max(0, u))), dir, P, u, board: !!fit };
  }
  /** Places in the graph that a name can mean, as states {e, s, dir, stop?}. */
  #places(name, role, o) {
    const L = this.lines[name]; if (L) return [L.in, L.out].map((n) => { const e = this.edges.find((E) => E.a === n || E.b === n), atA = e.a === n; return role === 'from' ? { e: e.id, s: atA ? 0 : e.L, dir: atA ? 1 : -1 } : { e: e.id, s: atA ? 0 : e.L, dir: atA ? -1 : 1 }; }); // both tracks; the wrong one costs three times as much, so it is only used when the switches leave no other way
    if (name.startsWith('siding:')) { const q = this.bySiding.get(name.slice(7)); if (!q) throw new Error(`no siding ${name}`); const out = q.stop === 'a' ? 1 : -1, d = role === 'from' ? out : -out; return [{ e: q.e, s: d > 0 ? q.s1 : q.s0, dir: d, name }]; }
    const l = this.platforms.filter((p) => p.id === name || p.st === name); if (!l.length) throw new Error(`unknown place ${name}`); return l.flatMap((p) => (o.dir && role === 'from' ? [o.dir] : [1, -1]).map((d) => this.stopAt(p.id, d, o)));
  }
  /** Tracks along the platform from the tail of a standing train to its head, so that a train never waits half on another track than its own. */
  #standing(S, length) { if (!S.P) return [[S.e, S.dir]]; const c = S.dir > 0 ? S.P.p : S.P.p.toReversed(), k = c.findIndex((q) => q[0] === S.e); let n = S.dir > 0 ? S.s - c[k][1] : c[k][2] - S.s, i = k; while (i > 0 && n < length) { i--; n += c[i][2] - c[i][1]; } return c.slice(i, k + 1).map((q) => [q[0], S.dir]); }
  route(from, to, via = [], o = {}) {
    o = { cars: 4, ...o }; o.length ??= o.cars * 27; via = Array.isArray(via) ? via : [via];
    let level = (o.start ? [o.start] : this.#places(from, 'from', o)).map((S) => ({ S, cost: 0, prev: null, legs: null })); const names = [...via, to];
    names.forEach((name, i) => { const nxt = []; for (const S of this.#places(name, i === names.length - 1 ? 'to' : 'via', o)) { const st = this.#standing(S, o.length), entry = st[0]; let best = null;
      for (const p of level) { const E = this.edges[entry[0]], A = p.S, whole = st.length > 1; const r = this.#search(A, whole ? { e: entry[0], dir: entry[1], s: entry[1] > 0 ? E.L : 0 } : { e: S.e, s: S.s, dir: S.dir }); if (!r) continue; const legs = whole ? [...r.legs, ...st.slice(1)] : r.legs, cost = p.cost + r.cost + (whole ? 5 : 0); if (!best || cost < best.cost) best = { S, cost, prev: p, legs }; }
      if (best) nxt.push(best); } if (!nxt.length) throw new Error(`no way from ${i ? names[i - 1] : from} to ${name} without turning round`); level = nxt; });
    let end = level.sort((a, b) => a.cost - b.cost)[0]; const chain = []; for (; end; end = end.prev) chain.unshift(end); return new Way(this, chain, o);
  }
  /** The same train goes back: the way starts where way r ended, with the old tail as the new head. */
  turn(r, to, via = [], o = {}) { o = { ...r.o, ...o }; const q = r.place(r.L - o.length), z = r.stops.at(-1), on = z && Math.abs(z.d - r.L) < 1; return this.route(on ? z.id : 'here', to, via, { ...o, start: { e: q.e, s: q.s, dir: -q.dir, name: 'here', ...(on ? { P: z.P, u: q.dir > 0 ? r.L - o.length - z.p0 : z.p1 - r.L + o.length } : {}) } }); }
  /** Like route(), but the train may turn round at a stop. Gives a list of ways. */
  trip(from, to, via = [], o = {}) {
    via = Array.isArray(via) ? via : [via]; try { return [this.route(from, to, via, o)]; } catch (err) { for (let i = 0; i < via.length; i++) { let a; try { a = this.route(from, via[i], via.slice(0, i), o); } catch { continue; } try { return [a, this.turn(a, to, via.slice(i + 1), o)]; } catch { /* turn at a later stop */ } } throw err; }
  }
}
class Way {
  constructor(S, chain, o) {
    this.S = S; this.o = o; this.length = o.length; this.legs = []; this.stops = []; let d = 0;
    const first = chain[0].S; if (first.P || first.name) { const back = this.#behind(first, o.length); d = 0; for (const l of back) { this.legs.push({ ...l, d0: d }); d += Math.abs(l.s1 - l.s0); } } // a train that starts at a platform stands on the track behind its head
    const push = (e, dir, s0, s1) => { const q = this.legs.at(-1); if (q && q.e === e && q.dir === dir && Math.abs(q.s1 - s0) < .02) { d += Math.abs(s1 - s0); q.s1 = s1; } else { this.legs.push({ e, dir, s0, s1, d0: d }); d += Math.abs(s1 - s0); } };
    const stop = (q) => { if (!q.P) return; const P = q.P, u = q.u ?? 0; this.stops.push({ d, id: P.id, st: P.st, track: P.track, side: (P.side === 'R') === (q.dir > 0) ? 'R' : 'L', p0: d - (q.dir > 0 ? u : P.L - u), p1: d + (q.dir > 0 ? P.L - u : u), board: !!q.board, P }); };
    if (first.P) stop(first); let at0 = first; for (const c of chain.slice(1)) { c.legs.forEach(([e, dir], i) => { const E = S.edges[e], s0 = i === 0 ? at0.s : dir > 0 ? 0 : E.L, s1 = i === c.legs.length - 1 ? c.S.s : dir > 0 ? E.L : 0; push(e, dir, s0, s1); }); at0 = c.S; stop(c.S); }
    this.L = d; const on = (e, s, dir) => { for (const l of this.legs) if (l.e === e && (dir === undefined || dir === l.dir) && (s - l.s0) * l.dir >= 0 && (l.s1 - s) * l.dir >= 0) return l.d0 + Math.abs(s - l.s0); return null; };
    this.crossings = S.crossings.flatMap((c) => c.tracks.map(([e, s]) => ({ d: on(e, s), id: c.id, name: c.name }))).filter((c) => c.d !== null).sort((a, b) => a.d - b.d); this.signals = S.signals.map((g) => ({ d: on(g.e, g.s, g.dir), n: g.n, k: g.k, auto: g.auto })).filter((g) => g.d !== null).sort((a, b) => a.d - b.d);
  }
  #behind(q, len) { const out = []; let e = q.e, dir = q.dir, s = q.s, left = len + 5; for (let i = 0; i < 12 && left > 0; i++) { const E = this.S.edges[e], room = dir > 0 ? s : E.L - s, use = Math.min(room, left); out.unshift({ e, dir, s0: s - dir * use, s1: s }); left -= use; if (left <= 0) break; const N = this.S.next(e, -dir); if (!N.length) break; const pl = q.P && N.find((n) => q.P.p.some((p) => p[0] === n[0])), n = pl ?? N.find((x) => !x[2]) ?? N[0]; e = n[0]; dir = -n[1]; s = dir > 0 ? this.S.edges[e].L : 0; } return out; }
  leg(d) { let a = 0, b = this.legs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.legs[m].d0 <= d) a = m; else b = m - 1; } return this.legs[a]; }
  place(d) { const l = this.leg(d); return { e: l.e, dir: l.dir, s: l.s0 + l.dir * Math.min(Math.abs(l.s1 - l.s0), Math.max(0, d - l.d0)) }; }
  at(d) {
    const q = this.place(d), E = this.S.edges[q.e], p = at(E, q.s); p.v = speedAt(E, q.s); if (q.dir < 0) { p.h += Math.PI; p.k = -p.k; p.g = -p.g; p.c = -p.c; } p.h %= 2 * Math.PI;
    const over = d < 0 ? d : d > this.L ? d - this.L : 0; if (over) { p.x += Math.sin(p.h) * over; p.z -= Math.cos(p.h) * over; p.y += p.g * over; p.e = false; } return p;
  }
  /** Speed limits as stretches [from d, to d, km/h]. */
  limits() { if (this._l) return this._l; const o = []; for (const l of this.legs) { const ms = this.S.edges[l.e].ms, a = Math.min(l.s0, l.s1), b = Math.max(l.s0, l.s1), q = ms.map((m, i) => [Math.max(a, m[0]), Math.min(b, ms[i + 1]?.[0] ?? 1e9), m[1]]).filter((m) => m[1] > m[0]); if (l.dir < 0) q.reverse(); for (const [x, y, v] of q) { const d0 = l.d0 + (l.dir > 0 ? x - l.s0 : l.s0 - y), d1 = d0 + y - x; if (o.at(-1)?.[2] === v) o.at(-1)[1] = d1; else o.push([d0, d1, v]); } } return this._l = o; }
  limit(d) { let v = 999; for (const [a, b, k] of this.limits()) if (b > d - this.length && a <= d) v = Math.min(v, k); return v === 999 ? this.at(d).v : v; }
  line(tol = .02, max = 60) { const o = []; for (const l of this.legs) { const a = Math.min(l.s0, l.s1), b = Math.max(l.s0, l.s1); if (b - a < 1e-3) continue; const st = stations(this.S.edges[l.e], a, b, tol, max); if (l.dir < 0) st.reverse(); st.forEach((s, i) => { if (i === 0 && o.length) return; const p = at(this.S.edges[l.e], s); o.push([+(l.d0 + Math.abs(s - l.s0)).toFixed(3), +p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]); }); } return o; }
}
let shared = null;
export async function openSpoor(url) { if (url || typeof process === 'undefined' || !process.versions?.node) return new Spoor(await (await fetch(url ?? '/ov/spoor.json')).json()); const { readFileSync } = await import(/* @vite-ignore */ 'node:fs'); return new Spoor(JSON.parse(readFileSync(new URL('../../public/ov/spoor.json', import.meta.url), 'utf8'))); }
/** route('Utrecht', 'Eindhoven', 'Ht:3', { cars: 6 }) without opening the graph yourself (Node). */
export async function route(from, to, via, o) { shared ??= await openSpoor(); return shared.route(from, to, via, o); }
