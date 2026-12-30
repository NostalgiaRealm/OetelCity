// Driving cars. Every car follows a chain of lanes (banen.js), keeps its distance, slows down for bends, gives way by the Dutch rules and stops for people, cyclists and the player.
// No three.js and nothing of the browser in here: the same code runs in Node for the checks. Drawing: index.js. The kinds of vehicles: voertuigen.js.
//   const a = new Autos({ net, profiel, q, ruimte, plek, soorten, max, R })
//   a.mag = (x, z, y, afstand) => boolean      may a car appear or disappear here (nobody sees it)?
//   a.wegen(x, z)                              where the traffic is wanted, every few seconds; a.vul(n) lets at most n new cars try to appear
//   a.stap(dt, x, z)                           moves everybody; x, z = the player
// How a car thinks, about 8 times a second (denk): how fast may I drive here and in the next bend; who drives in front of me on my path; may I cross the next junction; who else is in my way.
// How it moves, every frame (rij): the "intelligent driver model" with those answers. A junction works with a list per node of who comes and when: whoever has the right of way goes,
// the others wait until there is a gap; whoever has been let in (vast) always gets to the other side first. Nobody enters a junction that he cannot leave.
import { Banen, at, wikkel } from './banen.js';
import { WIE } from './ruimte.js';
import { Lichten } from './lichten.js';

const lijst = [], P = {}, Q = {}, P2 = {}, N = 26, PX = new Float32Array(N), PZ = new Float32Array(N), PH = new Float32Array(N), VN = 17, VS = 2, klem = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random;
const DICHT = { motorway: 20, trunk: 16, primary: 15, secondary: 14, tertiary: 10, residential: 1.7, living_street: .6, service: .3, track: .12, busway: 0 }; // cars per km of lane at a normal busy hour (chosen)
let nummer = 0;

export class Autos {
  constructor(o) { Object.assign(this, { max: 110, R: 420, mag: () => true }, o); this.banen = new Banen(this.net, this.profiel); this.lichten = new Lichten(this.banen); this.lang = []; this.l = []; this.vrij = []; this.nu = 0; this.weeg = { e: [], w: new Float32Array(3000), n: 0, som: 0, doel: 0 }; this.tel = { weg: 0, vast: 0, nieuw: 0 }; this.komt = { n: 0, x: new Float32Array(90), z: new Float32Array(90), t: new Float32Array(90), w: [] }; } // komt = where the buses will be in a few seconds
  // ---------------------------------------------------------------- how many and where
  dichtheid(e) { const r = this.plek?.bij(e.pts[e.pts.length >> 1][0], e.pts[e.pts.length >> 1][1]), k = DICHT[e.kind] ?? 1; if (!k) return 0; const s = e.kind === 'residential' && e.speed >= 50 ? 1.7 : 1; return k * s * (this.drukte ?? 1) * (!r ? 1 : r.soort === 'polder' && e.kind === 'residential' ? .5 : r.soort === 'werk' || r.soort === 'kantoor' ? 1.5 * (this.werk ?? 1) : r.soort === 'centrum' ? .8 : 1); }
  wegen(cx, cz) {
    const b = this.weeg; this.net.near(cx, cz, this.R, 4, b.e); let som = 0, m = 0; for (const e of b.e) { if (m >= b.w.length) break; const p = e.pts[e.pts.length >> 1], d = Math.hypot(p[0] - cx, p[1] - cz); som += e.len < 9 ? 0 : this.dichtheid(e) * Math.min(e.len, 500) / 1000 * Math.max(1, e.oneway ? e.lanes || 1 : Math.max(2, e.lanes || 2)) * (d < this.R * .35 ? 1.8 : d < this.R * .7 ? 1.1 : .8); b.w[m++] = som; } b.n = m; b.som = som; b.doel = Math.min(this.max, som);
  }
  vul(k) { const b = this.weeg; for (let i = 0; i < k && this.l.length < b.doel; i++) this._nieuw(); }
  _nieuw() {
    const b = this.weeg; if (!b.som) return false; const r = rnd() * b.som; let lo = 0, hi = b.n - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (b.w[m] < r) lo = m + 1; else hi = m; } const e = b.e[lo]; if (!e || e.gone) return false;
    const l = this.banen.van(e, e.oneway || rnd() < .5 ? 1 : -1); if (!l.length) return false; const baan = l[Math.min(l.length - 1, rnd() * l.length * (rnd() < .4 ? .6 : 1) | 0)]; if (baan.len < 7) return false; const t = this.soorten.kies(e, this.plek?.bij(e.pts[0][0], e.pts[0][1]), this); if (!t) return false;
    const s = Math.min(baan.len - 1.5, t.staart + rnd() * (baan.len - t.staart)); if (s < 2) return false; at(baan, s, P); const d = Math.hypot(P.x - this.cx, P.z - this.cz); if (d > this.R || d < 16 || !this.mag(P.x, P.z, NaN, d) || (this.banen.dood(baan) && (t.zwaar || rnd() < .9)) || (t.hinge && this.banen.krap(baan))) return false; const v = Math.min(baan.v * .85, t.vmax, Math.sqrt(9 + 3 * (baan.len - s))); let vv = v;
    for (const j of baan.autos) { const g = j.s - s; if (g > -(6 + t.l + j.v * 1.1) && g < 6 + j.t.l + v * 1.1) return false; if (g > 0 && g < 60) vv = Math.min(vv, j.v + 2); }
    const n = this.ruimte.rond(P.x, P.z, 12, lijst); for (let i = 0; i < n; i++) if ((lijst[i].soort === WIE.AUTO || lijst[i].soort === WIE.BUS) && Math.hypot(lijst[i].x - P.x, lijst[i].z - P.z) < 5 + (t.l + lijst[i].hl * 2) / 2 && (Math.abs(wikkel(lijst[i].h - P.h)) < 2.4 || this.banen.breed(e) < 5)) return false;
    if (s < t.staart + 2) for (const w of this.banen.tros(this.banen.knoop(baan.vanKnoop)).komt) if (w.vast) return false; // not on a junction that somebody is crossing
    const c = this.vrij.pop() ?? this._leeg(); c.t = t; c.nr = ++nummer; c.kleur = t.kleur?.() ?? 0x8d9298; c.kleur2 = t.kleur2?.() ?? 0xe8e6e0; c.f = .9 + rnd() * .17; c.hl = t.lb / 2; c.hw = t.b / 2; c.pad.length = 0; c.pad.push(baan); c.vorig = null; c.s = s; c.u = c.ud = c.bij = 0; c.vn = 0; c.houT = -9; c.hou = 0; c.houC = null; c.v = Math.min(vv, baan.V[Math.min(baan.n - 1, s / baan.ds | 0)]); c.a = 0; c.klok = rnd() * .12; c.wacht = c.blok = c.sta = c.toet = c.wissel = c.knoop = 0; c.nk = null; c.leeft = 0; c.gl = c.gs = c.go = 1e3; c.vl = c.vo = 0; c.vm = c.v; c.wiel = 0; c.stuur = 0; c.knip = 0; c.oud = null; c.thuis = false; c.nek = 0; c.zon = 1; c.pa = NaN; c.y = NaN;
    at(baan, s, Q); c.fx = Q.x; c.fz = Q.z; at(baan, s - t.wb, Q); c.rx = Q.x; c.rz = Q.z; c.yf = c.yr = NaN; c.h = Math.atan2(c.fx - c.rx, c.rz - c.fz); c.ah = c.h; baan.autos.push(c); this._plaats(c, 0); this.l.push(c); this.tel.nieuw++; return true;
  }
  _leeg() { const c = { soort: WIE.AUTO, x: .1, y: .1, z: .1, h: .1, v: .1, hl: .1, hw: .1, pad: [], eis: [], groep: null, wil: false, rood: false, wie: null, door: null, lj: null, nk: null, houC: null, aan: { soort: WIE.AUTO, x: .1, y: .1, z: .1, h: .1, v: .1, hl: .1, hw: .1, baas: null } }; c.aan.baas = c; for (let i = 0; i < 4; i++) c.eis.push({ c, k: null, b: null, vast: false, zeker: false, ta: .1, tb: .1, s: .1, d: .1, w: 1.1, x: .1 }); return c; }
  weg(c) { const i = this.l.indexOf(c); if (i < 0) return; this.l[i] = this.l[this.l.length - 1]; this.l.pop(); this._uit(c.pad[0], c); if (c.oud) this._uit(c.oud, c); c.oud = null; for (const q of c.eis) this._los(q); c.pad.length = 0; c.vorig = null; this.vrij.push(c); }
  _uit(b, c) { const i = b ? b.autos.indexOf(c) : -1; if (i >= 0) { b.autos[i] = b.autos[b.autos.length - 1]; b.autos.pop(); } }
  _los(q) { if (!q.k) return; const l = q.k.komt, i = l.indexOf(q); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } q.k = q.b = null; q.vast = q.zeker = false; }
  _meld(q, k, b) { if (q.k !== k) { this._los(q); q.k = k; k.komt.push(q); } if (q.b !== b) { q.b = b; q.vast = q.zeker = false; } }

  // ---------------------------------------------------------------- the way ahead
  /** Chooses where to go after the last lane of the chain. */
  _kies(c) {
    const b = c.pad[c.pad.length - 1], l = this.banen.keuzes(b); if (!l.length) return false; let som = 0, best = null; const zwaar = c.t.zwaar, land = c.t.land;
    for (const k of l) { const n = k.naar, e = n.e, d = Math.abs(k.draai); let w = (.12 + Math.max(0, Math.cos(d)) ** 2) * (n.rang > 15 ? 2 : (n.rang + .6) ** 1.25); if (this.banen.dood(n)) w *= zwaar ? .002 : .012; if (c.t.hinge && ((n.vmin < 5.5 && !e.oneway) || this.banen.krap(n) || k.vmin < 4 || (n.rang < 4.5 && b.rang > 4.4))) w *= .03; if (e.kind === 'service') w *= b.e.kind === 'service' ? .5 : .03; if (e.kind === 'track' && !land) w *= .02; if (zwaar && n.rang < 3.4) w *= .06; if (land && n.rang > 6.5) w *= .02; if (c.pad.length > 1 && e === c.pad[0].e) w *= .2; som += w; if (rnd() * som < w) best = k; }
    // on a roundabout everybody leaves it again after one round at most
    if (b.e.rotonde) { c.nek++; const uit = l.find((k) => !k.naar.e.rotonde); if (uit && rnd() < .3 + c.nek * .12) best = uit; } else c.nek = 0; c.pad.push(best, best.naar); return true;
  }

  // ---------------------------------------------------------------- thinking
  _denk(c) {
    const t = c.t, v = c.v, pad = c.pad, ver = Math.max(36, v * v / 4 + v * 2 + 22); let tot = -c.s; for (const b of pad) tot += b.len; while (tot < ver && pad.length < 11) { if (!this._kies(c)) break; tot += pad[pad.length - 1].len + pad[pad.length - 2].len; }
    // speed: the limit, the bends ahead
    let vm = Math.min(t.vmax, pad[0].v * c.f), d0 = -c.s; c.gl = 1e3; c.vl = 0;
    for (let i = 0; i < pad.length && d0 < ver; i++) { const b = pad[i], stap = Math.max(1, Math.round(2.2 / b.ds)); for (let k = Math.max(0, d0 < 0 ? (c.s - t.wb * .6) / b.ds | 0 : 0); k < b.n; k += stap) { const d = Math.max(0, d0 + k * b.ds), vl = Math.min(b.V[k] * t.bocht, b.v * c.f); if (vl < vm) { const m = Math.sqrt(vl * vl + 3.2 * d); if (m < vm) vm = m; } } d0 += b.len; }
    c.vm = vm; if (c.knoop > 0) { c.knoop -= .12; c.vm = Math.min(vm, 1.8); if (c.knoop <= 0) c.nk = null; } else if (c.sta > 8 && c.v < .1 && !c.rood && pad[0].kruis) { const j = c.gl < 3 ? c.lj : c.go < 3 && c.wie ? c.wie.baas ?? c.wie : null; if (j?.pad && j.v < .1 && !pad.includes(j.pad[0]) && this._kring(j, c)) { c.knoop = 4; c.nk = j; } } // cars that wait for each other in a ring on a crossing: one of them squeezes past
    this._voor(c, ver); this._kruising(c); this._binnen(c); if (this.lang.length) this._lang(c); if (c.vl < 1.5 && c.gl < 30) this._vrijhouden(c); this._ruim(c); this._inhalen(c);
    c.knip = 0; let d = -c.s; for (let i = 0; i < pad.length && d < 12 + v * 2.6; i++) { const b = pad[i]; d += b.len; if (b.kruis && Math.abs(b.draai) > .5 && !(b.vrij) && !(b.van.e.rotonde && b.naar.e.rotonde) && !(b.naar.e.rotonde && b.draai > 0 && i > 0)) { c.knip = b.draai > 0 ? 1 : -1; break; } } if (Math.abs(c.u - c.ud) > .5) c.knip = c.ud < c.u ? -1 : 1; if (c.wissel) c.knip = c.wissel;
  }
  /** The car in front on my own path. */
  _voor(c, ver) {
    const pad = c.pad; let d = -c.s, best = 1e3, vl = 0; c.lj = null; const neem = (g, j) => { if (g < best && j !== c.nk) { best = g; vl = j.v; c.lj = j; } };
    for (let i = 0; i < pad.length && d < ver; i++) {
      const b = pad[i]; for (const j of b.autos) if (j !== c) { const g = d + j.s - j.t.staart - c.t.vo; if (i ? true : j.s > c.s || (j.s === c.s && j.nr < c.nr)) neem(g, j); }
      if (!b.kruis && b.aantal > 1) { const sm = this.banen.samen(b); if (sm) { const v = b.len - sm.met.len; for (const j of sm.met.autos) { const p = j.s + v; if (j !== c && p - j.t.staart > sm.van - 3 && (i || p > c.s + .2 || (p > c.s - .2 && j.nr < c.nr))) neem(d + p - j.t.staart - c.t.vo, j); } } } // two lanes become one: whoever is ahead there drives in front of me
      if (b.kruis) for (const k of b.van.uit ?? []) if (k !== b) { for (const j of k.autos) if (j !== c && (i || j.s > c.s + .3 || (j.s > c.s - .3 && j.nr < c.nr))) { const r = j.s - j.t.staart; if (r < 3.5) neem(d + r - c.t.vo, j); } if (k.naar !== b.naar) for (const j of k.naar.autos) { const r = k.len + j.s - j.t.staart; if (r < 3.5 && j.vorig === k) neem(d + r - c.t.vo, j); } } // somebody who turns off is still in my way with his tail
      if (b.kruis && b.knoop.kruising) for (const o of this.banen.tros(b.knoop).komt) { if (!o.vast || !o.b || o.b === b || o.c === c || o.b.naar !== b.naar || o.c.pad[0] === b.naar) continue; const j = o.c; let r = -j.s, p = 0; while (p < j.pad.length && j.pad[p] !== o.b) r += j.pad[p++].len; if (p >= j.pad.length) continue; const g = d + b.len - r - o.b.len, z = this.banen.zone(b, o.b, c.t.zwaar + j.t.zwaar); if (z && (g > .5 || (g > -.5 && j.nr < c.nr))) neem(Math.max(g - j.t.staart - c.t.vo, d + z[0] - c.t.vo - .5), j); } // whoever comes onto my next road before me: I join behind him
      d += b.len; if (best < 1e3 && best < d - 20) break;
    }
    c.gl = best; c.vl = vl;
  }
  /** A queue in front of me: not on top of a cycle path. */
  _vrijhouden(c) { let d = -c.s; for (const b of c.pad) { if (d > c.gl) return; for (const s of this.banen.over(b)) { const g = d + s - c.t.vo - 1.7; if (g > -.4 && g < c.gl && c.gl < g + 3.4 + c.t.l && g > c.v * c.v / 9 - .3) { if (g < c.gs) c.gs = Math.max(.1, g); return; } } d += b.len; } }
  /** May I cross the next junction? If not, c.gs = distance to the place where I wait. */
  _kruising(c) {
    const pad = c.pad, t = c.t, B = this.banen, v = c.v; c.gs = 1e3; c.door = null; let d = -c.s, i = 0; if (pad[0].kruis) { this._klokt(c, pad[0], 0, pad[0].len - c.s); d += pad[0].len; i = 1; }
    const staart = !pad[0].kruis && c.vorig?.kruis && c.s < t.staart, erin = pad[0].kruis || staart; if (erin) for (const q of c.eis) if (q.vast) { q.zeker = true; if (q.b === c.vorig) { q.ta = this.nu; q.s = q.b.len + c.s; q.w = Math.max(.6, v); q.x = v < .5 ? 2 : 0; q.tb = this.nu + (v < .5 ? 4 : (t.staart - c.s) / v); } } // once on the crossing I go on to the other side
    let D = d; for (let k = i; k + 1 < pad.length; k += 2) { D += pad[k].len; const b = pad[k + 1]; if (!b.vrij) this._klokt(c, b, Math.max(0, D - t.vo), b.len); D += b.len; } // everybody knows when I come
    while (i + 1 < pad.length && pad[i + 1].vrij) { d += pad[i].len + pad[i + 1].len; i += 2; } // a bend is not a junction
    if (i + 1 >= pad.length) { if (i < pad.length && !B.keuzes(pad[i]).length) { c.gs = d + pad[i].len - t.vo - .3; if (c.gs < 2 && c.v < .3) c.thuis = true; } return; }
    d += pad[i].len - t.vo - B.stop(pad[i]); const eerste = pad[i + 1], al = c.eis.find((q) => q.b === eerste), rem = v * v / 6.4 + v * .15 + .3; if (d < -.6 || d > v * v / 4.4 + 24 || (al?.vast && (al.zeker || (d < rem && !(v < .4 && c.go < 3 && c.wie?.soort === WIE.AUTO))))) return; // past the line or too late to stop: go on
    if (v < .4 && c.go < 3 && c.wie?.soort === WIE.AUTO) { c.gs = Math.max(.1, d); for (const q of c.eis) if (!q.zeker) q.vast = false; return; } // somebody stands in my way: he goes first
    const licht = this.lichten.stand(eerste.van, this.nu); if (licht === 'rood' || (licht === 'geel' && d > rem)) { c.gs = Math.max(.1, d); c.rood = true; for (const q of c.eis) if (!q.zeker) q.vast = false; return; } c.rood = false;
    // the whole crossing at once: also the next junction when there is no room to wait in between
    let ok = true, j = i; D = d + B.stop(pad[i]); const keten = this._keten ??= []; keten.length = 0;
    for (let m = 0; m < 4 && j + 2 < pad.length; m++) {
      const b = pad[j + 1], naar = pad[j + 2], q = this._eis(c, b); if (!q) break; keten.push(q); this._klokt(c, b, Math.max(0, D), b.len); if (ok && !this._magIn(c, q, b, d)) ok = false;
      const rij = this._staart(naar, c); if (ok && rij.r < t.l + 1.2 && rij.v < 2.5) { ok = false; c.door = rij.c; } // no room on the other side
      if (j + 3 >= pad.length || pad[j + 3].vrij || naar.len - B.stop(naar) > t.l + 1) break; D += b.len + naar.len; j += 2;
    }
    if (ok) { if (d < rem + v * .5 + 1) { for (const q of keten) q.vast = true; c.wacht = 0; } } else { c.gs = d; for (const q of keten) q.vast = false; if (c.v < .6 && d < 5) c.wacht += .12; for (let m = 1; m < keten.length; m++) this._los(keten[m]); }
    const laag = eerste.van.rang; let hoog = 0; for (const w of eerste.knoop.l) if (w.e !== eerste.van.e) hoog = Math.max(hoog, w.e.rotonde ? 20 : this._rang(w.e)); const kijk = licht === 'groen' ? 99 : hoog > laag + .4 ? 5 : hoog > laag - .4 && laag < 5 ? 7.5 : 99; c.vm = Math.min(c.vm, Math.sqrt(kijk * kijk + 3.2 * Math.max(0, d)));
  }
  /** On the crossing already: whoever is first at the place where our ways meet goes first. Just before it: somebody is still there after all, then I brake. */
  _binnen(c) {
    const op = c.pad[0].kruis, b = op ? c.pad[0] : c.pad[1], q = c.eis.find((q) => q.b === b), p = op ? c.s : c.s - c.pad[0].len; if (!b || !q?.k || !q.vast) return; for (const o of q.k.komt) {
      if (o === q || o.c === c || !o.vast || !o.b || o.b.naar === b.naar) continue; const j = o.c, dik = c.t.zwaar + j.t.zwaar, z = this.banen.zone(b, o.b, dik); if (!z) continue; const g = z[0] - p - c.t.vo - .4; if (g < -.6) continue; const y = this.banen.zone(o.b, b, dik); if (o.s > y[1] + j.t.staart) continue; // I am there already; he has gone
      const daar = j.pad[0] === o.b || j.vorig === o.b, er = (daar ? o.s + j.t.vo : -o.d) > y[0] - .01, a0 = q.ta + Math.max(0, op ? g : z[0]) / q.w, b0 = o.ta + Math.max(0, y[0] - o.s) / o.w; if (!op && (!er || !daar || o.ta + Math.max(0, y[1] - o.s + j.t.staart) / o.w + .2 < a0)) continue; if ((!er && (j.v < .2 || b0 > a0 + .05 || (b0 > a0 - .05 && j.nr > c.nr))) || (j.v < .3 && c.v < .5 && (!er || j.sta > 4) && this._kring(j, c))) continue; c.gs = Math.min(c.gs, Math.max(.1, g)); c.door = j;
    }
  }
  /** A lorry needs more than its own half of the road in a tight bend: its rear wheels and its trailer cut the corner. This writes down where its two halves will be over the next 32 m (x, z, heading, each 2 m); vn = how many of them count, 0 on a straight road. */
  _veeg(w) {
    const t = w.t, pad = w.pad, V = w.veeg ??= new Float32Array(VN * 6); let rx = w.rx, rz = w.rz, ax = w.ax, az = w.az, bij = w.bij, k = 0, d = -w.s, n = 0, h0 = w.h, krom = t.hinge ? Math.abs(wikkel(w.ah - w.h)) : 0; w.vn = 0; if (t.hinge && ax === undefined) return;
    for (; n < VN; n++) {
      const s = n * VS; while (k < pad.length - 1 && s - d > pad[k].len) { d += pad[k].len; k++; } if (s - d > pad[k].len + 1) break; at(pad[k], s - d, Q); krom = Math.max(krom, Math.abs(wikkel(Q.h - h0))); if (n) bij += klem(this._ruimte(w, k, s - d) - bij, -.5, .5); const fx = Q.x + Math.cos(Q.h) * (w.u + bij), fz = Q.z + Math.sin(Q.h) * (w.u + bij);
      let dx = rx - fx, dz = rz - fz, e = Math.hypot(dx, dz) || 1; rx = fx + dx / e * t.wb; rz = fz + dz / e * t.wb; const h = Math.atan2(fx - rx, rz - fz), S = Math.sin(h), C = Math.cos(h), m = t.wb + t.vo - t.lb / 2, hx = rx + S * t.hinge, hz = rz - C * t.hinge, i = n * 6; V[i] = rx + S * m; V[i + 1] = rz - C * m; V[i + 2] = h; if (!t.hinge) { V[i + 3] = V[i]; V[i + 4] = V[i + 1]; V[i + 5] = h; continue; } dx = ax - hx; dz = az - hz; e = Math.hypot(dx, dz) || 1; ax = hx + dx / e * t.aas; az = hz + dz / e * t.aas; const ah = Math.atan2(hx - ax, az - hz), q = t.al / 2 - 1.1;
      V[i + 3] = hx - Math.sin(ah) * q; V[i + 4] = hz + Math.cos(ah) * q; V[i + 5] = ah;
    } if (krom > .07) w.vn = Math.min(n, Math.max(1, Math.ceil(Math.min(w.gs, w.gl + 4) / VS) + 1));
  }
  /** Oncoming and crossing traffic at such a bend: whoever can still stop waits before the place the lorry needs; if there is somebody on it already, the lorry waits. */
  _lang(c) {
    const t = c.t; if (this.lang.includes(c)) { this._veeg(c); if (c.houT > this.nu - .35 && c.sta < 14 && c.hou < c.gs) c.gs = c.hou; }
    for (const w of this.lang) {
      if (w === c || !w.vn || (c.vn && c.nr < w.nr) || (w.x - c.x) ** 2 + (w.z - c.z) ** 2 > 3000 || Math.abs(w.y - c.y) > 2.6) continue; const V = w.veeg, D = Math.min(30, c.v * c.v / 5 + c.v * 1.5 + 6); let k = 0, d = -c.s, p0 = NaN, p1 = 0, i0 = VN, ps = NaN; const pad = c.pad, b0 = c.vorig, voor = (w.x - c.fx) * Math.sin(c.h) - (w.z - c.fz) * Math.cos(c.h) > 1; // voor: the lorry is ahead of me
      for (let s = -t.staart + .5; s < D; s += 1.6) {
        while (k < pad.length - 1 && s - d > pad[k].len) { d += pad[k].len; k++; } let b = pad[k], r = s - d; if (r < 0 && b0) { b = b0; r += b0.len; } if (r < 0 || r > b.len || (!b.kruis && this.banen.breed(b.e) < 5.6)) continue; at(b, r, Q); const x = Q.x + Math.cos(Q.h) * c.u, z = Q.z + Math.sin(Q.h) * c.u; let raak = VN;
        for (let i = 0; i < w.vn && raak === VN; i++) for (let j = 0; j < 6; j += 3) { const o = i * 6 + j, dx = x - V[o], dz = z - V[o + 1]; if (dx * dx + dz * dz > 80) continue; const h = V[o + 2], mee = Math.cos(h - Q.h) > .5; if (mee && (!voor || ps === ps || s < t.vo + 1)) continue; const S = Math.sin(h), C = Math.cos(h); if (Math.abs(dx * C + dz * S) < w.hw + c.hw + .2 && Math.abs(dx * S - dz * C) < (j ? w.t.al : w.t.lb) / 2 + .6) { if (mee) { ps = s; continue; } raak = i; break; } }
        if (raak < VN) { if (p0 !== p0) p0 = s; p1 = s; if (raak < i0) i0 = raak; }
      }
      if (ps - t.vo - 1 < c.gl) { c.gl = ps - t.vo - 1; c.vl = w.v; } // he turns off in the lane beside me: I stay behind his trailer
      if (p0 !== p0) continue; const g = p0 - t.vo - 1; if (g > 0 && (p1 + t.staart) / Math.max(2, c.v) + 1 < i0 * VS / Math.max(2, w.v)) continue; // I am past it long before he comes
      if (g > .1 && c.v * c.v / 6.4 < g + .3) { if (g < c.gs && c.sta < 14) { c.gs = g; c.door = w; } } else if (i0 && (i0 * VS - 1.2 > w.v * w.v / 5 || (w.houC === c && w.houT > this.nu - .5))) { const h = Math.max(.1, i0 * VS - 1.2); if (!(w.houT > this.nu - .12) || h < w.hou) { w.hou = h; w.houC = c; } w.houT = this.nu; }
    }
  }
  /** How far a driver swings out at s metres on lane k of his chain. A lorry with a trailer takes half of what the trailer cuts off; its bend is measured over 9 m, so that a small kink in the map does not make it swing. */
  _ruimte(c, k, s) {
    const t = c.t; let b = c.pad[k]; if (!t.hinge) { const q = b.K[Math.max(0, Math.min(b.n - 1, Math.round(s / b.ds)))]; return q < 0 ? Math.min(.8, -q * t.wb * t.wb * .4) : 0; }
    const h = at(b, Math.max(0, s - 1), P2).h; s += 8; while (s > b.len && c.pad[k + 1]) { s -= b.len; b = c.pad[++k]; } return klem(-wikkel(at(b, Math.min(s, b.len), P2).h - h) / 9 * (t.aas * t.aas + t.wb * t.wb) * .25, -1.2, 1.2);
  }
  /** Writes down when I am on connection b: d metres to go, l metres long. */
  _klokt(c, b, d, l) { const q = c.eis.find((q) => q.b === b); if (!q) return; const v = Math.min(b.vmin * c.t.bocht, b.v, Math.max(3, c.v + (d + l) * .25)) * .9; q.ta = this.nu + this._tijd(c, d); q.w = Math.max(1.8, v); q.x = c.v < 1 ? .8 : 0; q.s = b.len - l; q.d = d; q.tb = q.ta + (l + c.t.staart) / q.w + q.x; }
  _rang(e) { return this.banen.m.get(e)?.l[0]?.[0]?.rang ?? this.banen.m.get(e)?.l[1]?.[0]?.rang ?? 0; }
  _eis(c, b) { let q = c.eis.find((q) => q.b === b) ?? c.eis.find((q) => !q.k); if (!q) return null; this._meld(q, this.banen.tros(b.knoop), b); return q; }
  /** Seconds before I have driven d metres from now. */
  _tijd(c, d) { if (d <= 0) return 0; const a = c.t.acc * .8, v = c.v, top = Math.max(4, Math.min(c.vm, 14)); if (v >= top) return d / v; const s = (top * top - v * v) / (2 * a); return s > d ? (Math.sqrt(v * v + 2 * a * d) - v) / a : (top - v) / a + (d - s) / top; }
  _magIn(c, q, b, d) {
    if (this.komt.n && this._busKomt(c, q, b)) return false;
    for (const o of q.k.komt) {
      if (o === q || o.c === c || !o.b || (o.c.houC === c && o.c.houT > this.nu - .35)) continue; const j = o.c, dik = c.t.zwaar + j.t.zwaar, z = this.banen.zone(b, o.b, dik); if (!z || (o.b.naar === b.naar && o.vast && j.pad[0] === b.naar)) continue; const y = this.banen.zone(o.b, b, dik); if (o.s > y[1] + j.t.staart) continue; // he has already gone past the place where our ways meet
      const a0 = q.ta + Math.max(0, z[0] - q.s) / q.w, a1 = q.ta + Math.max(0, z[1] - q.s + c.t.staart) / q.w + q.x, b0 = o.ta + Math.max(0, y[0] - o.s) / o.w, b1 = o.ta + Math.max(0, y[1] - o.s + j.t.staart) / o.w + o.x; // when I am there, when he is there
      if (o.vast) { if (b0 - this.nu > .2 && a1 + .9 < b0 && b.naar !== o.b.naar) continue; if (o.b.naar === b.naar && a0 > b1 + .2) continue; if (o.b.naar !== b.naar && a0 > b1 + .5) continue; c.door = j; return false; }
      if (a1 + (o.b.naar === b.naar ? 1.8 : 1.1) < b0 || b1 + .4 < a0) continue; // there is a gap
      let voor = this.banen.voorrang(o.b, b); const pl = q.k.plan; if (pl) { const ik = pl.fase.has(b.van.e.id * 2 + (b.van.dir > 0 ? 1 : 0)), hij = pl.fase.has(o.b.van.e.id * 2 + (o.b.van.dir > 0 ? 1 : 0)); if (ik !== hij) voor = ik; } // signals: whoever is already past his own light clears the junction first
      if (o.b.naar === b.naar && b.van.e.oneway && o.b.van.e.oneway && b.van.e.speed >= 70 && o.b.van.e.speed >= 70) voor = o.ta < q.ta - .15 || (o.ta < q.ta + .15 && j.nr < c.nr); // joining a motorway: one by one
      if (voor && c.wacht - j.wacht > 9 && j.v < 15 && o.ta - this.nu > 1.4) voor = false; else if (!voor && j.wacht - c.wacht > 9 && c.v < 15 && d > c.v * c.v / 5 + 4) voor = true; // courtesy: whoever has waited for long is let in
      if (voor && j.v < .5 && ((c.wacht > 4 && c.wacht > j.wacht + .5) || this._kring(j, c))) voor = false; if (voor) { c.door = j; return false; }
    } return true;
  }
  /** Does a bus come across my way over the junction while I am on it? Not the one behind me. */
  _busKomt(c, q, b) {
    const K = this.komt, m = b.n >> 1, r = b.len / 2 + 4, ta = q.ta - this.nu - 1.6, tb = q.tb - this.nu + .7, S = Math.sin(c.h), C = Math.cos(c.h); for (let i = 0; i < K.n; i++) {
      const dx = K.x[i] - b.X[m], dz = K.z[i] - b.Z[m]; if (dx * dx + dz * dz > r * r || K.t[i] < ta || K.t[i] > tb) continue; const w = K.w[i], ex = w.mx - c.x, ez = w.mz - c.z; if (ex * S - ez * C < 0 && Math.cos(w.h - c.h) > .6) continue; for (let k = 0; k < b.n; k += 2) if ((K.x[i] - b.X[k]) ** 2 + (K.z[i] - b.Z[k]) ** 2 < 10) return true;
    } return false;
  }
  /** Does j wait, by way of others, for me? Then nobody would ever go: I go. */
  _kring(j, c) { for (let i = 0; i < 9 && j; i++) { if (j.v > .5) return false; j = j.gs < 3 && j.door ? j.door : j.gl < 4 ? j.lj : j.go < 3 && j.wie ? j.wie.baas ?? (j.wie.pad ? j.wie : null) : null; if (j === c) return true; } return false; }
  /** The free room at the start of a lane. */
  _staart(b, c) { let r = 1e3, v = 0, w = null; for (const j of b.autos) if (j !== c && j.s - j.t.staart < r) { r = j.s - j.t.staart; v = j.v; w = j; } this.st ??= { r: 0, v: 0, c: null }; this.st.r = r; this.st.v = v; this.st.c = w; return this.st; }
  /** People, cyclists, the player, buses and things on the road in front of me. */
  _ruim(c) {
    const t = c.t, v = c.v, D = Math.min(46, v * 2.6 + 9); c.go = 1e3; c.vo = 0; let wie = null; const m = this.ruimte.rond(c.fx + Math.sin(c.h) * D * .5, c.fz - Math.cos(c.h) * D * .5, D * .5 + 6, lijst); let ud = 0, naast = 99, rechts = 0, gemeten = false, n = 0; c.cap = 99; const SH = Math.sin(c.h), CH = Math.cos(c.h);
    const pad = c.pad, dw = t.b / 2;
    for (let i = 0; i < m; i++) {
      const o = lijst[i]; const auto = o.soort === WIE.AUTO; if (o === c || o.baas === c || (o.y === o.y && c.y === c.y && Math.abs(o.y - c.y) > 2.6)) continue; const ex = o.x - c.fx, ez = o.z - c.fz; if (ex * ex + ez * ez > (D + 6) * (D + 6)) continue;
      if (!auto) { const lo = ex * SH - ez * CH; if (lo < t.vo && o.soort !== WIE.DICHT) { if (lo > -(t.l - t.vo) - o.hl) { const la = ex * CH + ez * SH; if (la > 0 && la < 5) naast = Math.min(naast, c.u + la - o.hw - dw - .3); else if (la < 0 && o.soort === WIE.BUS && Math.cos(o.h - c.h) < -.6) rechts = Math.max(rechts, c.u + la + o.hw + dw + .32); } continue; } } // beside me or behind me: not in my way, only do not lean on it
      if (!gemeten) { gemeten = true; let k = 0, d = -c.s, i2 = 0; for (n = 0; n < N; n++) { const s = n * 2; while (k < pad.length - 1 && s - d > pad[k].len) { d += pad[k].len; k++; } if (s > D + 2) break; at(pad[k], s - d, Q); PX[n] = Q.x; PZ[n] = Q.z; PH[n] = Q.h; } }
      const s = Math.sin(o.h), k = -Math.cos(o.h), mens = o.soort === WIE.MENS, fiets = o.soort === WIE.FIETS;
      for (let p = 0; p < n; p++) {
        const S = Math.sin(PH[p]), C = Math.cos(PH[p]), cos = s * S + k * -C; if (auto && (cos < -.6 || p > 6 || (o.baas ?? o).wie === c || ((o.baas ?? o).door === c && o.v < 2) || (c.nk && (o.baas ?? o) === c.nk))) break; const dwars = !auto && Math.abs(cos) < .8 && o.v > .2, tt = dwars ? Math.min(2.6, p * 2 / Math.max(2.5, v)) : 0, dx = o.x + s * o.v * tt - PX[p], dz = o.z + k * o.v * tt - PZ[p], lon = dx * S - dz * C, hc = Math.abs(cos), hs = Math.sqrt(Math.max(0, 1 - cos * cos)), ol = o.hl * hc + o.hw * hs; if (Math.abs(lon) > ol + 1) continue;
        const lat = dx * C + dz * S, ow = o.hw * hc + o.hl * hs; let marge = mens ? .3 : fiets ? .35 : auto ? .05 : .25; if (o.wil && v * v / 7 + 1 < p * 2 - t.vo) marge = 1.7;
        if (o.soort === WIE.BUS && cos < -.6 && lat < 0 && p < 14) rechts = Math.max(rechts, lat + ow + dw + .32); const vrij = Math.abs(lat - c.u) - ow - dw; if (vrij > marge) continue; const g = p * 2 + lon - ol - t.vo; if (g < (o.soort === WIE.DICHT ? -.5 : -3.5)) break; const vo = dwars ? 0 : Math.max(0, o.v * cos);
        // pass a cyclist or something that stands still, when the other half of the road is free
        const kan = !dwars && !auto && cos > -.3 && lat > -.4 && (fiets || o.soort === WIE.STIL || (o.soort === WIE.BUS && o.v < .2) || (o.soort === WIE.SPELER && c.blok > 6)) && vo < pad[0].v * .8; if (kan) { const u = lat - ow - dw - (fiets ? .75 : .45); if (u > -3.6 && this._linksVrij(c, u, g + 8 + (v - vo) * 2)) { ud = Math.min(ud, u); c.cap = Math.min(c.cap, vo + 4.5); if (lat - ow - dw - c.u > .3 || g > (v - vo) * Math.abs(u - c.u) * 1.1 + 3) break; } }
        if (g < c.go) { c.go = g; c.vo = vo; wie = o; } break;
      }
    }
    // an oncoming car on a narrow road: both keep right
    const b = pad[0]; if (!b.kruis && !b.e.oneway && !ud) { const breed = this.banen.breed(b.e); if (breed < 6.3) for (const o of this.banen.van(b.e, -b.dir)) for (const j of o.autos) { const g = b.len - j.s - c.s; if (g > -8 && g < 12 + (v + j.v) * 1.8) { const mis = c.hw + j.hw + .4 - this._naast(b, o, c.s); if (mis > 0) { ud = Math.max(ud, j.v < .3 ? mis - Math.max(0, j.u) : mis / 2); c.cap = Math.min(c.cap, 7.5); } } } }
    if (rechts > 0 && ud >= 0) { ud = Math.max(ud, Math.min(.9, rechts)); c.cap = Math.min(c.cap, 6); } // a bus comes the other way through a narrow street
    if (naast < 90) ud = Math.min(ud, Math.max(naast, c.u - .5)); if (c.oud) ud = 0; c.ud = ud; if (c.cap < c.vm) c.vm = Math.max(1.5, c.cap); c.wie = wie; if (wie?.soort === WIE.SPELER && c.go < 7 && v < .4) c.blok += .12; else c.blok = Math.max(0, c.blok - .3);
  }
  /** Distance between two opposite lanes. */
  _naast(b, o, s) { at(b, s, P); at(o, b.len - s, Q); return Math.abs((Q.x - P.x) * Math.cos(P.h) + (Q.z - P.z) * Math.sin(P.h)); }
  /** Is there room to the left for a moment (u metres over, d metres long)? */
  _linksVrij(c, u, d) {
    const b = c.pad[0]; if (b.kruis || b.len - c.s < 14 || b.e.rotonde) return false; if (u > -.35) return true;
    if (b.k < b.aantal - 1) { const l = this.banen.van(b.e, b.dir)[b.k + 1]; for (const j of l.autos) if (j.s > c.s - c.t.l - 4 - j.v && j.s - j.t.staart < c.s + d) return false; return true; } if (b.e.oneway) return u > -1.1;
    const t = d / Math.max(2, c.v - 0) + 2; for (const l of this.banen.van(b.e, -b.dir)) for (const j of l.autos) { const g = b.len - j.s - c.s; if (g > -4 && g < d + 10 + j.v * Math.min(7, t)) return false; } return b.len - c.s > d * .7 + 6;
  }
  /** Overtaking on roads with more lanes, and back to the right again. */
  _inhalen(c) {
    const b = c.pad[0]; if (c.oud) { if (Math.abs(c.u) < 1) { this._uit(c.oud, c); c.oud = null; } if (Math.abs(c.u) < .3) c.wissel = 0; return; } c.wissel = 0;
    if (b.kruis || b.aantal < 2 || b.len - c.s < 25 + c.v * 2.2 || c.s < c.t.staart + 2 || c.v < 5 || c.leeft < 3 || c.nieuwe > this.nu) return; const l = this.banen.van(b.e, b.dir); let k = -1;
    if (b.k < b.aantal - 1 && c.gl < 14 + c.v * 2 && c.vl < Math.min(c.vm, c.t.vmax) - 1.6 && !(c.t.zwaar && b.k > 0)) k = b.k + 1; else if (b.k > 0 && rnd() < .2) k = b.k - 1; if (k < 0) return; const n = l[k], terug = k < b.k; let s = c.s * n.len / b.len; at(b, c.s, P); for (let i = 0; i < 3; i++) { at(n, s, Q); s += (P.x - Q.x) * Math.sin(Q.h) - (P.z - Q.z) * Math.cos(Q.h); }
    for (const j of n.autos) { const g = j.s - j.t.staart - s - c.t.vo, a = s - c.t.staart - j.s - j.t.vo; if (g > -c.t.l - j.t.l && g < (terug ? 25 + c.v * 2.5 : 6 + c.v * .7) && !(g > 6 && !terug && j.v > c.v + 1)) return; if (a > -j.t.l - c.t.l && a < 5 + j.v * .5 + Math.max(0, j.v - c.v) * 3) return; }
    at(b, c.s, P); at(n, s, Q); const u = (P.x - Q.x) * Math.cos(Q.h) + (P.z - Q.z) * Math.sin(Q.h) + c.u; for (const q of c.eis) if (q.vast) return; for (const q of c.eis) this._los(q);
    c.oud = b; c.pad.length = 1; c.pad[0] = n; n.autos.push(c); c.s = s; c.u = u; c.ud = 0; c.wissel = k > b.k ? -1 : 1; c.nieuwe = this.nu + 5;
  }

  // ---------------------------------------------------------------- driving
  _versnel(c, v0, g, vl, s0, T) { const t = c.t, v = c.v, w = s0 + Math.max(0, v * T + v * (v - vl) / (2 * Math.sqrt(t.acc * t.rem))), q = g > .05 ? w / g : 30; return t.acc * (1 - q * q); }
  _rij(c, dt) {
    const t = c.t, v0 = Math.max(.1, c.vm); let v = c.v, a = v <= v0 ? t.acc * (1 - (v / v0) ** 4) : -Math.min(3.2, (v - v0) * 1.3 + .2); if (v > 14) a = Math.min(a, t.acc * .55);
    a = Math.min(a, this._versnel(c, v0, c.gl, c.vl, 1.9, t.T), this._versnel(c, v0, c.gs, 0, .3, .25), this._versnel(c, v0, c.go, c.vo, c.wie?.soort === WIE.SPELER ? 2.2 : 1.5, .7)); if (c.gl < .6 || c.go < .35 || c.gs < .1) a = -9; a = klem(a, -9, t.acc);
    c.a += klem(a - c.a, -40 * dt, 9 * dt); if (a < -4) c.a = Math.min(c.a, a); v = Math.max(0, v + c.a * dt); if (v < .06 && a <= 0) v = 0;
    let ds = v * dt; const ruimte = Math.min(c.gl - .35, c.wie?.soort === WIE.SPELER || v < 2.5 ? c.go - .1 : 99, v < 3 ? c.gs + .2 : 99); if (ds > ruimte) { ds = Math.max(0, ruimte); v = Math.min(v, dt > 0 ? ds / dt : 0); }
    if (ds > 0 && this.speler && this._speler(c, ds)) { ds = 0; v = 0; c.a = 0; } // never into the player
    if (c.bij) { const b = c.pad[0]; ds /= klem(1 - b.K[Math.max(0, Math.min(b.n - 1, Math.round(c.s / b.ds)))] * c.bij, 1, 3); } // who swings out drives the longer way round
    c.v = v; c.gl -= ds - c.vl * dt; c.go -= ds - c.vo * dt; c.gs -= ds; c.s += ds; const mv = Math.min(1.5, .15 + v * .16); if (v > .2) c.u += klem(c.ud - c.u, -mv * dt, mv * dt); if (c.oud === null && c.ud === 0 && Math.abs(c.u) < .01) c.u = 0;
    while (c.s > c.pad[0].len) { if (c.pad.length < 2 && !this._kies(c)) { c.s = c.pad[0].len; c.v = 0; break; } const b = c.pad.shift(); c.s -= b.len; this._uit(b, c); if (c.oud) { this._uit(c.oud, c); c.oud = null; } c.vorig = b; c.pad[0].autos.push(c); }
    for (const q of c.eis) if (q.b && q.vast) { if (c.pad[0] !== q.b && !c.pad.includes(q.b) && !(c.s + (c.vorig === q.b ? 0 : c.vorig ? c.vorig.len : 99) < t.staart + .2)) this._los(q); } else if (q.b && !c.pad.includes(q.b)) this._los(q);
    this._plaats(c, ds);
  }
  /** Would the front of the car touch the player (or the vehicle of the player) after ds more metres? */
  _speler(c, ds) {
    const o = this.speler, dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > (c.hl + o.hl + 3) ** 2 || Math.abs((o.y ?? c.y) - c.y) > 2.4) return false; const S = Math.sin(c.h), C = Math.cos(c.h), k = Math.max(0, o.hl - o.hw), r = Math.max(o.hw, .3), ex = Math.sin(o.h) * k, ez = -Math.cos(o.h) * k;
    for (let i = k > .05 ? -1 : 0; i <= (k > .05 ? 1 : 0); i++) { const x = dx + ex * i, z = dz + ez * i, l = x * S - z * C - c.hl; if (l > -.35 && l < r + ds + .1 && Math.abs(x * C + z * S) - c.hw < r + .04) return true; } return false;
  }
  /** Front axle on the path, rear axle behind it as with real wheels. */
  _plaats(c, ds) {
    const t = c.t, b = c.pad[0]; at(b, c.s, P); const bij = this._ruimte(c, 0, c.s), mb = ds * .3; c.bij += klem(bij - c.bij, -mb, mb); const ox = c.fx, oz = c.fz; c.fx = P.x + Math.cos(P.h) * (c.u + c.bij); c.fz = P.z + Math.sin(P.h) * (c.u + c.bij);
    let dx = c.rx - c.fx, dz = c.rz - c.fz; const d = Math.hypot(dx, dz) || 1; c.rx = c.fx + dx / d * t.wb; c.rz = c.fz + dz / d * t.wb; const h = Math.atan2(c.fx - c.rx, c.rz - c.fz); c.dh = wikkel(h - c.h); c.h = h; const m = t.wb + t.vo - t.lb / 2; c.x = c.rx + Math.sin(h) * m; c.z = c.rz - Math.cos(h) * m; // middle of the body, between the bumpers
    if (ds > .001) { const st = wikkel(Math.atan2(c.fx - ox, oz - c.fz) - h); c.stuur += (klem(st, -.6, .6) - c.stuur) * .25; c.wiel = (c.wiel + ds / t.r) % 6.2832; }
    if (t.hinge) { const hx = c.rx + Math.sin(h) * t.hinge, hz = c.rz - Math.cos(h) * t.hinge; if (c.ax === undefined || c.leeft < .05) { c.ax = hx - Math.sin(h) * t.aas; c.az = hz + Math.cos(h) * t.aas; } dx = c.ax - hx; dz = c.az - hz; const e = Math.hypot(dx, dz) || 1; c.ax = hx + dx / e * t.aas; c.az = hz + dz / e * t.aas; c.ah = Math.atan2(hx - c.ax, c.az - hz); const a = c.aan, m = t.al / 2 - 1.1; a.h = c.ah; a.x = hx - Math.sin(a.h) * m; a.z = hz + Math.cos(a.h) * m; a.y = c.y; a.v = c.v; a.hl = t.al / 2; a.hw = c.hw; }
  }
  /** Puts all cars and trailers where everybody can find them. */
  meld() { const R = this.ruimte; for (const c of this.l) { R.zet(c); if (c.t.hinge) R.zet(c.aan); } }
  stap(dt, cx, cz) {
    this.lang.length = 0; for (const c of this.l) if (c.t.hinge || (c.t.zwaar && c.t.wb > 4.4)) this.lang.push(c); this.nu += dt; this.lichten.nu = this.nu; this.cx = cx; this.cz = cz; const R2 = (this.R + 45) ** 2;
    for (let i = this.l.length - 1; i >= 0; i--) {
      const c = this.l[i], dx = c.x - cx, dz = c.z - cz, d2 = dx * dx + dz * dz; c.leeft += dt; if (c.pad[0].weg || d2 > R2) { this.weg(c); continue; } c.klok -= dt; if (c.klok <= 0) {
        c.klok = d2 > 40000 ? .2 : .11 + rnd() * .02; for (let k = c.pad.length - 1; k > 0; k--) if (c.pad[k].weg) c.pad.length = k; if (c.pad[c.pad.length - 1].kruis) { if (c.pad.length < 2) { this.weg(c); continue; } c.pad.length--; } this._denk(c);
        if (c.v < .3) { if (!c.rood) c.sta += c.klok; if ((c.sta > 40 || c.thuis || this.l.length > this.weeg.doel * 1.1 + 3) && this.mag(c.x, c.z, c.y, Math.sqrt(d2))) { if (c.sta > 40 && !c.thuis) this.tel.vast++; this.weg(c); continue; } } else { c.sta = 0; if (this.l.length > this.weeg.doel * 1.2 + 4 && d2 > 2500 && this.mag(c.x, c.z, c.y, Math.sqrt(d2))) { this.weg(c); continue; } }
      }
      this._rij(c, dt);
    }
  }
  /** The streets have been measured: lanes and curves shift to their exact place. Every car on them stays where it is, takes the nearest point of its new line and moves over softly. */
  ververs(e) {
    for (const b of this.banen.ververs(e)) for (const c of b.autos) if (c.pad[0] === b) {
      for (let k = 0; k < 3; k++) { at(b, c.s, P); c.s += (c.fx - P.x) * Math.sin(P.h) - (c.fz - P.z) * Math.cos(P.h); } at(b, c.s, P); c.u = klem((c.fx - P.x) * Math.cos(P.h) + (c.fz - P.z) * Math.sin(P.h) - c.bij, -3, 3);
    }
  }
}
