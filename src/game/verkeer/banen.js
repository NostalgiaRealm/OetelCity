// Lanes: turns the car edges of the path network into lines that a car can follow. No three.js and nothing of the browser in here, so it also runs in Node.
//   const b = new Banen(net, profiel | null)
//   b.van(e, dir)          the lanes of edge e in that direction, [0] = the right one; [] when you may not drive there
//   b.keuzes(lane)         where this lane leads: connections [{ naar, ... }] over the junction at its end; [] at a dead end
//   b.dood(lane)           does it lead nowhere within a few streets?
//   b.raakt(c, d)          do two connections over the same junction get in each other's way?
//   b.voorrang(c, d)       does c go before d by the rules (main road, roundabout, from the right, oncoming traffic when turning left)?
// A lane and a connection are both a `stuk`: { len, n, ds, X, Z, H (heading), V (m/s, what the bend allows), K (1/radius, right is positive), autos: [] who is on it, kruis: false | true }. at(stuk, s, out) gives a point on it.
// Lanes stop short of the junction, a smooth curve joins them. Widths and the middle of the road come from the measured asphalt (profiel.js) when that is loaded and plausible, else from the map.
const PI = Math.PI, TAU = PI * 2, CAR = 4, KLEIN = 15; // KLEIN: a shorter piece of road inside a crossing is not a place to stop: the cars go over it in one curve
export const wikkel = (a) => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
/** Who goes first where two roads meet: the higher rank. The same rank: whoever comes from the right. */
const RANG = { motorway: 9, trunk: 8, primary: 7, secondary: 6, tertiary: 5, residential: 3, unclassified: 3, living_street: 2, busway: 3, service: 1, track: 1 };
export const rang = (e) => e.rotonde ? 20 : (RANG[e.kind] ?? 1) + (e.kind === 'residential' && e.speed >= 50 ? .5 : 0);
const LAT = 2.3; // m/s2 sideways in a bend

export function at(b, s, o) { const f = Math.max(0, Math.min(b.n - 1.0001, s / b.ds)), i = f | 0, u = f - i; o.x = b.X[i] + (b.X[i + 1] - b.X[i]) * u; o.z = b.Z[i] + (b.Z[i + 1] - b.Z[i]) * u; o.h = b.H[i] + wikkel(b.H[i + 1] - b.H[i]) * u; if (s > b.len) { o.x += Math.sin(o.h) * (s - b.len); o.z -= Math.cos(o.h) * (s - b.len); } else if (s < 0) { o.x += Math.sin(o.h) * s; o.z -= Math.cos(o.h) * s; } return o; }
const wx = new Float64Array(512), wz = new Float64Array(512), OPLEGGER = 8.2; // OPLEGGER: from the front wheels of an articulated lorry to the wheels of its trailer, as one bar that cuts the corner just as much
/** Headings, length and speed in the bends from the points; first puts the points at equal distances (a car would jump otherwise). */
function maakAf(b, h0, h1) {
  const { X, Z, n } = b; let len = 0; for (let g = 0; g < 2; g++) { len = 0; wx[0] = X[0]; wz[0] = Z[0]; for (let i = 1; i < n; i++) { len += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); wx[i] = X[i]; wz[i] = Z[i]; } const st = len / (n - 1); let k = 1, d = 0, l = Math.hypot(wx[1] - wx[0], wz[1] - wz[0]); for (let i = 1; i < n - 1; i++) { const q = i * st; while (d + l < q && k < n - 1) { d += l; k++; l = Math.hypot(wx[k] - wx[k - 1], wz[k] - wz[k - 1]); } const u = l ? Math.min(1, (q - d) / l) : 0; X[i] = wx[k - 1] + (wx[k] - wx[k - 1]) * u; Z[i] = wz[k - 1] + (wz[k] - wz[k - 1]) * u; } } b.len = len; b.ds = len / (n - 1) || .01;
  for (let i = 0; i < n; i++) { const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1); b.H[i] = Math.atan2(X[q] - X[p], Z[p] - Z[q]); } if (h0 !== undefined) { b.H[0] = h0; b.H[n - 1] = h1; }
  for (let i = 0; i < n; i++) { const p = Math.max(0, i - 2), q = Math.min(n - 1, i + 2), g = wikkel(b.H[q] - b.H[p]) / Math.max(.5, (q - p) * b.ds), k = Math.abs(g); b.K[i] = g; b.V[i] = k < 1e-3 ? 99 : Math.max(2.2, Math.sqrt(LAT / k)); } b.vmin = 99; for (let i = 0; i < n; i++) if (b.V[i] < b.vmin) b.vmin = b.V[i];
}
const stuk = (n) => ({ n, len: 0, ds: 1, X: new Float32Array(n), Z: new Float32Array(n), H: new Float32Array(n), V: new Float32Array(n), K: new Float32Array(n), autos: [], weg: false });

export class Banen {
  constructor(net, profiel = null) { this.net = net; this.profiel = profiel; this.m = new Map(); this.k = new Map(); this.nr = 0; this.a = {}; this.b = {}; this.off = net.on((w, l) => this._anders(w, l)); }
  /** Tiles came or went: forget everything that was worked out about the junctions they touch. */
  _anders(wat, l) {
    if (wat === 'remove') for (const e of l) this._weg(e); const n = new Set(); for (const e of l) for (const k of [e.a, e.b]) if (this.k.has(k)) n.add(k); for (const k of [...n]) for (const o of this.k.get(k)?.tros?.l ?? []) { n.add(o.n); if (o.n2) n.add(o.n2); }
    for (const m of n) { const k = this.k.get(m); this.k.delete(m); for (const v of k?.l ?? []) { const r = this.m.get(v.e); if (!r) continue; r.r = [null, null, null, null]; r.vak = [undefined, undefined]; for (const q of r.l) for (const b of q ?? []) { b.stop = b.dood = b.samen = undefined; if (b.naarKnoop === m || b.naarKnoop === k.n2 || b.naarKnoop === k.n) { for (const c of b.uit ?? []) c.weg = true; b.uit = null; } } } }
  }
  _weg(e) { const v = this.m.get(e); if (!v) return; this.m.delete(e); for (const l of v.l) for (const b of l ?? []) { b.weg = true; for (const c of b.uit ?? []) c.weg = true; } }
  mag(e, dir) { return (e.flags & CAR) !== 0 && !e.gone && e.len > .3 && (e.oneway === 0 || dir > 0); }
  /** Car edges at a node, with the direction in which they leave it. */
  knoop(n) {
    let k = this.k.get(n); if (k) return k; k = { n, n2: null, l: [], tros: null, kruising: false }; const los = (n) => { let i = 0; for (const e of n.edges) if (e.flags & CAR && !e.gone && e.len > .3) i++; return i === 1 && !n.spot; };
    if (los(n)) for (const e of this.net.near(n.x, n.z, 3.4, CAR, this.lk ??= [])) for (const o of [e.a, e.b]) if (o !== n && !k.n2 && Math.hypot(o.x - n.x, o.z - n.z) < 3.4 && !n.edges.includes(e) && los(o)) k.n2 = o; // the levels of the bake leave gaps of up to 3 m in a road at the edge of a bridge: both ends are one place
    for (const n of k.n2 ? [k.n, k.n2] : [k.n]) for (const e of n.edges) if (e.flags & CAR && !e.gone && e.len > .3) for (const eind of e.a === e.b ? [0, 1] : [e.a === n ? 0 : 1]) { const P = e.pts; let i = eind ? P.length - 2 : 1, q = eind ? P[P.length - 1] : P[0]; while (i > 0 && i < P.length - 1 && Math.hypot(P[i][0] - q[0], P[i][1] - q[1]) < 2.5) i += eind ? -1 : 1; k.l.push({ e, eind, h: Math.atan2(P[i][0] - q[0], q[1] - P[i][1]), w: this.breed(e) }); }
    k.kruising = k.l.length > 2; k.rotonde = k.l.some((v) => this._rotonde(v.e)); this.k.set(n, k); if (k.n2) this.k.set(k.n2, k); return k;
  }
  /** Junctions so close together that the cars on one are in the way of the other share one list of who comes: { l: junctions, komt: [] }. */
  tros(k) {
    if (k.tros) return k.tros; const t = k.tros = { l: [k], komt: [] };
    for (let i = 0; i < t.l.length && t.l.length < 40; i++) for (const v of t.l[i].l) if (v.e.len < 26) { const o = this.knoop(v.eind ? v.e.a : v.e.b); if (!o.tros) { o.tros = t; t.l.push(o); } } return t;
  }
  /** Total width of the lanes (m). */
  breed(e) { const l = e.lanes || 0, snel = e.speed >= 70 ? 3.5 : 3.1; return e.oneway ? Math.max(1, l) * snel + (l < 2 ? .6 : 0) : l > 2 ? l * snel : Math.max(l === 2 ? 5.6 : 3, e.width || 4); }
  /** A roundabout is a loop of one-way edges that keeps turning left without sharp corners. */
  _rotonde(e) {
    if (e.rotonde !== undefined) return e.rotonde; if (!e.oneway || e.len > 120) return e.rotonde = false; const lus = [e]; let c = e, tot = e.len, draai = 0, scherp = 0;
    const kop = (f, eind) => { const P = f.pts, i = eind ? P.length - 2 : 0; return Math.atan2(P[i + 1][0] - P[i][0], P[i][1] - P[i + 1][1]); }, bocht = (f) => { let s = 0; for (let i = 2; i < f.pts.length; i++) { const P = f.pts; s += wikkel(Math.atan2(P[i][0] - P[i - 1][0], P[i - 1][1] - P[i][1]) - Math.atan2(P[i - 1][0] - P[i - 2][0], P[i - 2][1] - P[i - 1][1])); } return s; };
    for (let k = 0; k < 24; k++) {
      draai += bocht(c); let best = null, bh = 9; for (const f of c.b.edges) if (f !== c && f.a === c.b && f.oneway && f.flags & CAR && f.len > .3) { const h = wikkel(kop(f, false) - kop(c, true)); if (h < bh) { bh = h; best = f; } }
      if (!best) return e.rotonde = c.b.spot ? undefined : false; draai += bh; scherp = Math.max(scherp, Math.abs(bh)); if (best === e) break; if (lus.includes(best) || (tot += best.len) > 330) return e.rotonde = false; lus.push(best); c = best; if (k === 23) return e.rotonde = false;
    }
    const ja = Math.abs(draai + TAU) < .7 && scherp < 1.05 && tot > 25; if (ja) for (const f of lus) f.rotonde = true; return e.rotonde = ja;
  }
  /** How far a lane stays away from the node at its end: past the corner of the widest road it meets. */
  _terug(e, eind) {
    const k = this.knoop(eind ? e.b : e.a), ik = k.l.find((v) => v.e === e && v.eind === eind); if (!ik) return 0; if (k.l.length < 2) return ik.e.oneway ? 1 : 5.5; let t = k.l.length === 2 ? 2.5 : 1.5;
    for (const v of k.l) { if (v === ik) continue; const f = Math.abs(wikkel(v.h - ik.h)); if (f < .35) { t = Math.max(t, 9); continue; } if (f > 2.75) continue; t = Math.max(t, (v.w / 2 + ik.w / 2 * Math.max(0, Math.cos(f))) / Math.max(.35, Math.sin(f)) + (k.rotonde ? .4 : 1.2)); }
    return Math.min(t, 13);
  }
  _strook(e, dir) { const l = e.lanes || 0; return e.oneway ? Math.max(1, Math.min(5, l)) : Math.max(1, dir > 0 ? Math.ceil(l / 2) : Math.floor(l / 2)); }
  /** One-way roads: how far (m) to the left runs the line of the traffic that comes the other way? Measured every 6 m; 99 = far away. */
  _tegen(e) {
    const v = this._rec(e); if (v.tegen) return v.tegen; const n = Math.max(2, Math.round(e.len / 6) + 1), l = v.tegen = new Float32Array(n).fill(99), o = {}, near = this.nb ??= [];
    this.net.near((e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2, Math.hypot(e.box[2] - e.box[0], e.box[3] - e.box[1]) / 2 + 12, CAR, near); const kan = near.filter((f) => f !== e && f.oneway && !f.rotonde && f.len > 2);
    for (let i = 0; i < n; i++) { this.net.at(e, e.len * i / (n - 1), o); const S = Math.sin(o.h), C = Math.cos(o.h); for (const f of kan) { const b = f.box; if (o.x < b[0] - 12 || o.x > b[2] + 12 || o.z < b[1] - 12 || o.z > b[3] + 12) continue; for (let q = 1; q < f.pts.length; q++) { const p = f.pts[q - 1], r = f.pts[q], dx = r[0] - p[0], dz = r[1] - p[1], L = Math.hypot(dx, dz); if (!L || (dx * S - dz * C) / L > -.85) continue; const u = Math.max(0, Math.min(1, ((o.x - p[0]) * dx + (o.z - p[1]) * dz) / (L * L))), ex = p[0] + dx * u - o.x, ez = p[1] + dz * u - o.z, lat = ex * C + ez * S; if (lat < .1 && lat > -12 && Math.abs(ex * S - ez * C) < 3) l[i] = Math.min(l[i], -lat); } } }
    return l;
  }
  /** Offset of lane k of n to the right of the line a to b. */
  _dwars(e, dir, k, n, t) {
    const L = e.oneway ? n : this._strook(e, 1) + this._strook(e, -1), nom = this.breed(e); let c = 0, B = nom; const p = this.profiel?.van(e);
    if (p) { const l = this.profiel.op(p, p.rijL, 1, 0, t), r = this.profiel.op(p, p.rijR, 1, 0, t), b = r - l; if (b > Math.max(2.6, L * 2.1) && b < L * 3.9 + 2.4 && Math.abs(l + r) < 5) { c = (l + r) / 2; B = b; } else if (b > L * 2.1) { const half = nom / 2; c = Math.max(Math.min(0, r - half), Math.min(l + half, 0)) || 0; if (Math.abs(c) > 2.5) c = 0; } }
    const lb = Math.min(3.7, B / L); if (e.oneway && !e.rotonde) { const g = this._tegen(e), f = Math.max(0, Math.min(g.length - 1.001, t / e.len * (g.length - 1))), i = f | 0, d = g[i] + (g[i + 1] - g[i]) * (f - i); if (d < 30) c = Math.max(c, n * lb / 2 - d / 2 + .15); } return e.oneway ? c + ((n - 1) / 2 - k) * lb : c + dir * (L / 2 - k - .5) * lb; // all lanes of both directions side by side, counted from the right-hand edge
  }
  _rec(e) { let v = this.m.get(e); if (!v) this.m.set(e, v = { l: [null, null], t: null, tegen: null, r: [null, null, null, null], vak: [undefined, undefined] }); return v; }
  /** Roads that run on nearly straight at an end of edge e: uit = where you can go, otherwise where you come from. From right to left: [{ e, dir, n: lanes }]. */
  _recht(e, dir, uit) {
    const v = this._rec(e), i = (dir > 0 ? 0 : 1) + (uit ? 2 : 0); if (v.r[i]) return v.r[i]; const eind = (dir > 0) === uit ? 1 : 0, k = this.knoop(eind ? e.b : e.a), ik = k.l.find((w) => w.e === e && w.eind === eind), o = []; if (!ik) return v.r[i] = o;
    for (const w of k.l) { if (w === ik || w.e === e) continue; const d = uit ? (w.eind ? -1 : 1) : (w.eind ? 1 : -1), h = uit ? wikkel(w.h - ik.h - PI) : wikkel(w.h + PI - ik.h); if (Math.abs(h) < .6 && this.mag(w.e, d)) o.push({ e: w.e, dir: d, n: this._strook(w.e, d), h: uit ? -h : h }); } return v.r[i] = o.sort((a, b) => a.h - b.h);
  }
  /** A road with more lanes than the road straight on: rs lanes are only for turning right, ls only for turning left, over = lanes that are left over and slide together. null = nothing special. (Turning lanes are not in the network: the usual Dutch layout.) */
  _vakken(e, dir) {
    const v = this._rec(e), i = dir > 0 ? 0 : 1; if (v.vak[i] !== undefined) return v.vak[i]; v.vak[i] = null; const n = this._strook(e, dir), k = this.knoop(dir > 0 ? e.b : e.a), ik = k.l.find((w) => w.e === e && w.eind === (dir > 0 ? 1 : 0)); if (n < 2 || !ik || !k.kruising || e.rotonde || this._recht(e, dir, true).length > 1) return null;
    const l = []; for (const w of k.l) { const d = w.eind ? -1 : 1, h = wikkel(w.h - ik.h - PI); if (w.e !== e && this.mag(w.e, d) && Math.abs(h) < 2.3) l.push({ e: w.e, h, n: this._strook(w.e, d), r: rang(w.e) }); } if (!l.length) return null;
    const recht = l.reduce((m, a) => Math.abs(a.h) < Math.abs(m.h) ? a : m), over = n - recht.n; if (over <= 0 || recht.e.rotonde) return null; let nr = 0, nl = 0; for (const a of l) if (a !== recht && a.r >= 3 && a.r >= rang(e) - 3.5) { if (a.h > recht.h) nr = Math.max(nr, a.n); else nl = Math.max(nl, a.n); }
    let ls = Math.min(nl, Math.ceil(over / 2)); const rs = Math.min(nr, over - ls); ls = Math.min(nl, over - rs); return !ls && !rs ? null : v.vak[i] = { rs, ls, over: over - ls - rs, e: recht.e };
  }
  /** A road splits: lane k of the q-th branch (from the right) goes on from this lane of the road with n lanes. */
  _splits(uit, q, k, n) { let k0 = 0; if (uit.length === 1) return n <= uit[0].n ? Math.min(k, n - 1) : k + n - uit[0].n; if (q === uit.length - 1) k0 = n - uit[q].n; else for (let i = 0; i < q; i++) k0 += uit[i].n; return Math.max(0, Math.min(n - 1, k0 + k)); }
  /** The map draws a road that splits, joins or gets a lane more from one point, as if all lanes start in the middle. Sideways shift of lane k at its start and its end, so that it lies in line with the lane it continues. */
  _schuif(e, dir, k, n) {
    const o = [0, 0]; if (e.rotonde) return o; const off = (f, d, q, m, begin) => d * this._dwars(f, d, q, m, (d > 0) === begin ? 0 : f.len), van = this._recht(e, dir, false), naar = this._recht(e, dir, true);
    const binnen = (f, node) => f.len < KLEIN && this.knoop(node).kruising; // small pieces inside a crossing are skipped (keuzes)
    if (van.length === 1 && !van[0].e.rotonde && !(van[0].e.oneway && !e.oneway) && !binnen(van[0].e, dir > 0 ? e.a : e.b)) { const a = van[0], uit = this._recht(a.e, a.dir, true), q = uit.findIndex((w) => w.e === e && w.dir === dir), vk = this._vakken(a.e, a.dir); if (vk ? vk.e === e && !this.profiel?.van(e) : q >= 0 && !(uit.length === 1 && a.n > n)) o[0] = off(a.e, a.dir, vk ? Math.min(a.n - 1, k + vk.rs + vk.over) : this._splits(uit, q, k, a.n), a.n, false) - off(e, dir, k, n, true); } // one of the two sides moves, never both
    if (naar.length === 1 && !naar[0].e.rotonde && !this._vakken(e, dir) && !binnen(naar[0].e, dir > 0 ? e.b : e.a)) { const b = naar[0], ins = this._recht(b.e, b.dir, false); if (ins.length > 1 || n > b.n || (e.oneway && !b.e.oneway)) { let r = 0; for (const w of ins) { if (w.e === e) break; r += w.n; } o[1] = off(b.e, b.dir, n <= b.n ? k + Math.min(r, b.n - n) : Math.max(0, k - n + b.n), b.n, true) - off(e, dir, k, n, false); } }
    for (let i = 0; i < 2; i++) if (Math.abs(o[i]) > 9) o[i] = 0; return o;
  }
  van(e, dir) {
    const v = this._rec(e), i = dir > 0 ? 0 : 1; if (v.l[i]) return v.l[i]; if (!this.mag(e, dir)) return v.l[i] = [];
    this._rotonde(e); const n = this._strook(e, dir), l = v.l[i] = []; for (let k = 0; k < n; k++) { const b = this._lijn(e, dir, k, n, null); b.id = ++this.nr; b.uit = null; l.push(b); } return l;
  }
  _lijn(e, dir, k, n, oud) {
    const v = this._rec(e); let t = v.t; if (!t) { let a = this._terug(e, 0), b = this._terug(e, 1); const max = e.len * .86; if (a + b > max) { const s = max / (a + b); a *= s; b *= s; } t = v.t = [a, b]; }
    const L = e.len - t[0] - t[1], st = e.speed > 60 ? 4 : 2, m = Math.max(3, Math.min(400, Math.round(L / st) + 1)), b = oud?.n === m ? oud : Object.assign(oud ?? {}, stuk(m), { autos: oud?.autos ?? [] }), A = this.a, B = this.b, net = this.net, S = this._schuif(e, dir, k, n), D0 = Math.max(8, Math.min(e.len * .95, Math.abs(S[0]) * e.speed * .3)), D1 = Math.max(8, Math.min(e.len * .95, Math.abs(S[1]) * e.speed * .3)), zacht = (u) => u >= 1 ? 0 : u <= 0 ? 1 : 1 - u * u * (3 - 2 * u);
    for (let i = 0; i < m; i++) { const q = t[0] + L * i / (m - 1); net.at(e, q - 1.6, A); const ax = A.x, az = A.z; net.at(e, q + 1.6, A); const h = Math.atan2(A.x - ax, az - A.z), mx = (A.x + ax) / 2, mz = (A.z + az) / 2; net.at(e, q, B); const u = dir > 0 ? q : e.len - q, d = this._dwars(e, dir, k, n, q) + dir * (S[0] * zacht(u / D0) + S[1] * zacht((e.len - u) / D1)), j = dir > 0 ? i : m - 1 - i, r = q > 1.6 && q < e.len - 1.6 ? .6 : 0; b.X[j] = B.x * (1 - r) + mx * r + Math.cos(h) * d; b.Z[j] = B.z * (1 - r) + mz * r + Math.sin(h) * d; }
    for (let g = 0; g < 2; g++) { let px = b.X[0], pz = b.Z[0]; for (let i = 1; i < m - 1; i++) { const x = b.X[i], z = b.Z[i]; b.X[i] = (px + 2 * x + b.X[i + 1]) / 4; b.Z[i] = (pz + 2 * z + b.Z[i + 1]) / 4; px = x; pz = z; } }
    maakAf(b); b.e = e; b.dir = dir; b.k = k; b.aantal = n; b.kruis = false; b.v = e.speed / 3.6; b.rang = rang(e); b.naarKnoop = dir > 0 ? e.b : e.a; b.vanKnoop = dir > 0 ? e.a : e.b; b.gemeten = !!this.profiel?.van(e); b.stop = b.krap = undefined; return b;
  }
  /** The asphalt has been measured: puts the lanes in their exact place. Returns the lanes and the curves that moved and have cars on them: those must shift softly. */
  ververs(e) { const v = this.m.get(e), uit = [], mee = new Set(), boog = (c) => { this._boog(c); if (c.autos.length) mee.add(c); }; if (!v) return uit; for (const l of v.l) for (const b of l ?? []) if (!b.gemeten) { this._lijn(e, b.dir, b.k, b.aantal, b); uit.push(b); } if (uit.length) for (const n of [e.a, e.b]) for (const k of this.tros(this.knoop(n)).l) for (const w of k.l) for (const l of this.m.get(w.e)?.l ?? []) for (const b of l ?? []) { b.stop = b.samen = b.over = undefined; for (const c of b.uit ?? []) { c.bots = c.vlak = c.over = null; c.sleep = undefined; } } for (const b of uit) { if (b.autos.length) mee.add(b); for (const c of b.uit ?? []) boog(c); for (const k of this.tros(this.knoop(b.vanKnoop)).l) for (const w of k.l) for (const d of [1, -1]) for (const o of this.m.get(w.e)?.l[d > 0 ? 0 : 1] ?? []) for (const c of o.uit ?? []) if (c.naar === b) boog(c); } return mee; }

  /** Smooth curve between two lanes. */
  _boog(c) {
    const A = c.van, B = c.naar, i = A.n - 1, x0 = A.X[i], z0 = A.Z[i], h0 = A.H[i], x3 = B.X[0], z3 = B.Z[0], h3 = B.H[0], ax = Math.sin(h0), az = -Math.cos(h0), bx = Math.sin(h3), bz = -Math.cos(h3), dx = x3 - x0, dz = z3 - z0, ch = Math.hypot(dx, dz), k = ax * bz - az * bx, f = Math.abs(wikkel(h3 - h0)); let p = ch / 3, q = ch / 3;
    if (Math.abs(k) > .15) { const a = (dx * bz - dz * bx) / k, b = -(az * dx - ax * dz) / k, K = 4 / 3 * Math.tan(f / 4) / Math.max(.05, Math.tan(Math.min(1.5, f / 2))); if (a > .3 && b > .3 && a < ch * 3 && b < ch * 3) { p = a * K; q = b * K; } else p = q = ch * .45; }
    if (c.keer) p = q = 6.2; // about 4.6 m deep
    const n = Math.max(4, Math.min(48, Math.round(ch * (1 + f * .12) / 1.1) + 1)); if (c.n !== n) Object.assign(c, stuk(n), { autos: c.autos ?? [] }); const x1 = x0 + ax * p, z1 = z0 + az * p, x2 = x3 - bx * q, z2 = z3 - bz * q;
    for (let j = 0; j < n; j++) { const t = j / (n - 1), u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; c.X[j] = a * x0 + b * x1 + d * x2 + e * x3; c.Z[j] = a * z0 + b * z1 + d * z2 + e * z3; } maakAf(c, h0, h3); c.draai = wikkel(h3 - h0); if (Math.abs(c.draai) < .35 && !A.e.rotonde && !B.e.rotonde) { const v = Math.min(A.v, B.v); c.vmin = v; for (let j = 0; j < n; j++) { c.V[j] = Math.min(v, Math.max(4.5, c.V[j] * 1.5)); if (c.V[j] < c.vmin) c.vmin = c.V[j]; } } // straight on: a small step aside is hardly a bend
    c.bots = c.vlak = null; c.sleep = undefined; if (c.vrij) B.door = c; return c;
  }
  _verbind(b, naar, k, vrij = false) { return this._boog({ van: b, naar, kruis: true, knoop: k, v: Math.min(b.v, naar.v), rang: b.rang, id: ++this.nr, vrij }); }
  keuzes(b) {
    if (b.uit) return b.uit; const k = this.knoop(b.naarKnoop), h = b.H[b.n - 1], uit = b.uit = []; let alles = [];
    for (const v of k.l) { if (v.e === b.e && v.e.a !== v.e.b) continue; const dir = v.eind ? -1 : 1; const l = this.van(v.e, dir); if (l.length) alles.push({ v, l, d: wikkel(v.h - h) }); }
    const ruim = alles.filter((a) => Math.abs(a.d) < 2.3); alles = ruim.length ? ruim : alles.filter((a) => Math.abs(a.d) < 2.8); if (!alles.length) { const t = this.van(b.e, -b.dir); if (t.length && k.l.length < 2) uit.push(this._boog({ van: b, naar: t[t.length - 1], kruis: true, knoop: k, v: 3, rang: b.rang, id: ++this.nr, vrij: false, keer: true })); return uit; } // a dead end: turn there; no turning round where a road splits in two
    // on a road with more lanes the right lane goes right or straight on, the left one left or straight on; where a road joins or leaves, the lanes keep their order
    const vk = this._vakken(b.e, b.dir), n = b.aantal, recht = (vk && alles.find((a) => a.v.e === vk.e)) ?? alles.reduce((m, a) => Math.abs(a.d) < Math.abs(m.d) ? a : m), M = recht.l.length, rechts = alles.some((a) => a.d > recht.d); let erbij = 0, erin = 0; // erbij = lanes that join from the right, erin = lanes of the road that I join from the right
    if (b.e.oneway) for (const v of k.l) if (v.e !== b.e && v.e !== recht.v.e && this.mag(v.e, v.eind ? 1 : -1) && Math.abs(wikkel(v.h + PI - h)) < .7) { if (Math.sin(v.h - h) > 0) erbij += this._strook(v.e, v.eind ? 1 : -1); else erin += this._strook(v.e, v.eind ? 1 : -1); }
    const uitl = b.e.oneway && !b.e.rotonde ? this._recht(b.e, b.dir, true) : [], splits = uitl.length > 1; if (splits) { let best = null, bd = 99; for (let q = 0; q < uitl.length; q++) { const a = alles.find((w) => w.v.e === uitl[q].e); if (!a) continue; for (let j = 0; j < a.l.length; j++) { const d = Math.abs(this._splits(uitl, q, j, n) - b.k); if (d < bd) { bd = d; best = [a, j]; } if (!d && (j < 1 || this._splits(uitl, q, j - 1, n) !== b.k)) uit.push(this._verbind(b, a.l[j], k)); } } if (!uit.length && best) uit.push(this._verbind(b, best[0].l[best[1]], k)); }
    for (const a of alles) {
      if (splits && Math.abs(a.d) < .6) continue; const m = a.l.length, doel = [];
      if (vk) { if (a === recht) { if (b.k >= vk.rs && b.k < n - vk.ls) doel.push(Math.max(0, b.k - vk.rs - vk.over)); } else if (a.d > recht.d ? (vk.rs ? b.k < vk.rs : b.k === 0) : (vk.ls ? b.k >= n - vk.ls : b.k === n - 1)) doel.push(a.d > recht.d ? Math.min(m - 1, b.k) : Math.max(0, m - n + b.k)); }
      else if (a === recht) { if (rechts && b.k < n - M && k.kruising && n > 1) continue; const i = n <= M ? b.k + Math.min(erbij, M - n) : Math.max(0, b.k - (n - M)); doel.push(i); if (b.k === n - 1) for (let q = i + 1; q < M - erin; q++) doel.push(q); }
      else if (a.d > recht.d) { if (b.k > 0 && n > 1) continue; doel.push(0); } else { if (b.k < n - 1) continue; doel.push(m - 1); }
      for (const i of doel) uit.push(this._verbind(b, a.l[Math.min(m - 1, i)], k, !k.kruising && n <= M && !k.l.some((v) => v.e.a === v.e.b)));
    }
    if (!uit.length) for (const a of alles) uit.push(this._verbind(b, a.l[Math.min(a.l.length - 1, b.k)], k));
    if (k.kruising && !b.e.rotonde && uit.some((c) => this._klein(c.naar))) { // a crossing of roads with two carriageways, or two side streets close together: one smooth curve from the stop line to the road behind it all
      const h = b.H[b.n - 1], begin = [...uit]; let goed = null; for (const ruim of [false, true]) { // ruim: the lane I would turn into only leads back again: then the lanes beside it too
        const heel = new Map(), bij = (naar, w, som, c) => { const o = heel.get(naar); if (!o || som < o.som) heel.set(naar, { w, som, c }); }; for (const c of begin) { const l = this._klein(c.naar) ? (ruim ? this.van(c.naar.e, c.naar.dir) : [c.naar]).flatMap((n) => this.keuzes(n).filter((d) => !d.keer)) : []; if (!l.length) bij(c.naar, c.draai, Math.abs(c.draai), c); for (const d of l) bij(d.naar, c.draai + d.draai, Math.abs(c.draai) + Math.abs(d.draai), null); }
        const l = [...heel], g = l.filter(([n, o]) => Math.abs(o.w) < 2.5 && Math.abs(wikkel(n.H[0] - h)) < 2.4 && n.e !== b.e); goed = g.length ? g : goed ?? l; if (g.length) break; }
      uit.length = 0; for (const [n, o] of goed) uit.push(o.c ?? this._verbind(b, n, k));
    }
    return uit;
  }
  _klein(b) { return b.e.len < KLEIN && !b.e.rotonde && this.knoop(b.naarKnoop).l.length > 1; }
  /** Does this lane lead nowhere within a few streets? */
  dood(b, n = 7) { if (b.dood !== undefined) return b.dood; if (!n) return false; if (b.naarKnoop?.spot && this.knoop(b.naarKnoop).l.length < 2) return false; /* the road goes on in a tile that is not here yet */ const d = this.keuzes(b).every((c) => c.keer || this.dood(c.naar, n - 1)); if (n === 7 || !d) b.dood = d; return d; }
  /** Does this lane lead through a bend that is too tight for an articulated lorry, with no other way to go? */
  krap(b, n = 7) { if (b.krap !== undefined) return b.krap; let r = b.vmin < 5.2 && !b.e.oneway; if (!r && n) { const l = this.keuzes(b); r = l.length > 0 && l.every((c) => c.vmin < 4.4 || this.krap(c.naar, n - 1)); } if (r || n === 7) b.krap = r; return r; }
  raakt(c, d) { return !!this.zone(c, d); }
  /** The stretch [from, to] of connection c (m from its start) where somebody on connection d is in the way; null = they never meet. dik = how many of the two are lorries (wider than a car). */
  zone(c, d, dik = 0) {
    if (c === d || c.van === d.van || (c.knoop !== d.knoop && (c.naar === d.van || d.naar === c.van))) return null; const m = c.bots ??= new Map(), sleutel = d.id * 3 + dik; let r = m.get(sleutel); if (r !== undefined) return r; r = null;
    const naast = c.van.e === d.van.e && c.van.dir === d.van.dir ? (dik > 1 ? 7.8 : dik ? 4.4 : 2.9) : dik > 1 ? 7.8 : dik ? 6.4 : 4.6, p = this._vlak(c), q = this._vlak(d); let a = -1, b = -1; /* side by side from two lanes of one road: only when their ways cross */ for (let i = 0; i < p.length; i += 2) for (let j = 0; j < q.length; j += 2) { const x = p[i] - q[j], z = p[i + 1] - q[j + 1]; if (x * x + z * z < naast) { if (a < 0) a = i; b = i; break; } }
    const s = (i) => (i >>= 1) < c.n ? i * c.ds : c.len + (i - c.n) * c.naar.ds; if (a >= 0) r = [Math.max(0, s(a) - .8), s(b) + .8]; if (c.naar === d.naar) r = [r ? r[0] : Math.max(0, c.len - 3), Math.max(c.len, r ? r[1] : 0)]; m.set(sleutel, r); return r;
  }
  /** The points of a connection, with the lane behind it when that is too short to wait on. */
  _vlak(c) { if (c.vlak) return c.vlak; const v = []; for (const b of c.naar.len < 9 ? [c, c.naar] : [c]) for (let i = 0; i < b.n; i++) v.push(b.X[i], b.Z[i]); return c.vlak = Float32Array.from(v); }
  /** Where cycle paths and footpaths with a zebra cross lane b: metres from its start. Nobody stands still there when it can be helped. */
  over(b) {
    if (b.over) return b.over; const l = b.over = [], m = b.n >> 1; for (const e of this.net.near(b.X[m], b.Z[m], b.len / 2 + 4, 2, this.lo ??= [])) { if (e.flags & CAR || (e.kind !== 'cycleway' && e.kind !== 'path') || e.len < 2) continue; const P = e.pts; for (let i = 1; i < P.length; i++) { const px = P[i - 1][0], pz = P[i - 1][1], dx = P[i][0] - px, dz = P[i][1] - pz; for (let j = 1; j < b.n; j++) { const ex = b.X[j] - b.X[j - 1], ez = b.Z[j] - b.Z[j - 1], k = ex * dz - ez * dx; if (Math.abs(k) < 1e-6 || Math.abs(k) < .5 * Math.hypot(ex, ez) * Math.hypot(dx, dz)) continue; const u = ((px - b.X[j - 1]) * dz - (pz - b.Z[j - 1]) * dx) / k, v = ((px - b.X[j - 1]) * ez - (pz - b.Z[j - 1]) * ex) / k; if (u >= 0 && u < 1 && v >= -.02 && v <= 1.02) l.push((j - 1 + u) * b.ds); } } } return l.sort((x, y) => x - y);
  }
  /** Two lanes that slide into one: from how many metres on is lane b in the way of the lane beside it? { met: the other lane, van: s } or null. */
  samen(b) {
    if (b.samen !== undefined) return b.samen; b.samen = null; if (b.kruis || b.aantal < 2) return null; const l = this.van(b.e, b.dir); for (const o of [l[b.k + 1], l[b.k - 1]]) { if (!o) continue; let i = b.n - 1; for (; i >= 0; i--) { const j = Math.round(i / (b.n - 1) * (o.n - 1)), dx = o.X[j] - b.X[i], dz = o.Z[j] - b.Z[i]; if (Math.abs(dx * Math.cos(b.H[i]) + dz * Math.sin(b.H[i])) > 2.45) break; } if (i < b.n - 1 && (!b.samen || i * b.ds < b.samen.van)) b.samen = { met: o, van: Math.max(0, i * b.ds) }; } return b.samen;
  }
  /** The way of the wheels of a trailer over connection c (x, z, ...): it cuts the corner. Only for turns between roads where such lorries come. */
  _sleep(c) {
    if (c.sleep !== undefined) return c.sleep; c.sleep = null; if (c.vrij || c.keer || Math.abs(c.draai) < .5 || c.van.rang < 4.4 || c.naar.rang < 4.4) return null; const v = [], O = OPLEGGER, P = {}; let ax = NaN, az = 0;
    for (const [b, van, tot] of [[c.van, Math.max(0, c.van.len - 14), c.van.len], [c, 0, c.len], [c.naar, 0, Math.min(c.naar.len, 16)]]) for (let s = van; s < tot; s += 1) { at(b, s, P); if (ax !== ax) { ax = P.x - Math.sin(P.h) * O; az = P.z + Math.cos(P.h) * O; } const dx = ax - P.x, dz = az - P.z, d = Math.hypot(dx, dz) || 1; ax = P.x + dx / d * O; az = P.z + dz / d * O; v.push(ax, az); } return c.sleep = Float32Array.from(v);
  }
  /** How far before the end of lane b you must stop to stay clear of everybody who crosses there (more than its length: already on the piece before it). */
  stop(b) {
    if (b.stop !== undefined) return b.stop; b.stop = 0; const l = [], keten = [b]; for (const k of this.tros(this.knoop(b.naarKnoop)).l) for (const v of k.l) for (const o of this.van(v.e, v.eind ? 1 : -1)) if (o !== b && !(this._klein(o) && this.knoop(o.vanKnoop).kruising)) for (const c of this.keuzes(o)) l.push(c);
    let p = b, tot = b.len; while (tot < 40) { const q = p.kruis ? p.van : p.door; if (!q || keten.includes(q)) break; keten.push(q); tot += q.len; p = q; } // only over bends, where there is one way to come from
    const near = l.filter((c) => !(c.van.e === b.e && c.van.dir === b.dir) && !keten.includes(c) && !keten.includes(c.naar) && !keten.includes(c.van)); let d = 0, max = 0; for (const q of keten) { for (let i = q.n - 1; i >= 0; i--) { const s = d + (q.n - 1 - i) * q.ds; if (s > 40) break; const x = q.X[i], z = q.Z[i]; if (near.some((c) => { for (let j = 0; j < c.n; j++) if ((c.X[j] - x) ** 2 + (c.Z[j] - z) ** 2 < 4.4) return true; const t = this._sleep(c); if (t) for (let j = 0; j < t.length; j += 2) if ((t[j] - x) ** 2 + (t[j + 1] - z) ** 2 < 5.3) return true; return false; })) max = s + .8; else if (s > max + 6) break; } d += q.len; }
    const sm = this.samen(b); if (sm) max = Math.max(max, b.len - sm.van + 1); return b.stop = max;
  }
  voorrang(c, d) {
    const a = c.van, b = d.van; if (Math.abs(a.rang - b.rang) >= .4) return a.rang > b.rang; const f = wikkel(a.H[a.n - 1] - b.H[b.n - 1]);
    if (Math.abs(f) < .6) return a.aantal !== b.aantal ? a.aantal > b.aantal : (Math.abs(c.draai) - Math.abs(d.draai) || c.id - d.id) < 0; // two roads that join: the one that goes straight on
    if (Math.abs(f) > 2.4) return d.draai < -.5 && c.draai > -.5; return f < 0; // oncoming: who turns left waits; otherwise whoever comes from the right goes first
  }
}
