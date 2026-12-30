// Traffic: the cars that drive around the player. banen.js = lanes, autos.js = how they drive, lichten.js = whose turn it is, soorten.js = kinds and colours, voertuigen.js = shapes.
// This file joins them to the game: numbers per quality level, heights, drawing, being solid for the player, the horn, buses and level crossings of src/transit.
// For others (engine.world.verkeer):
//   verkeer.autos.l                 all cars: { x, y, z (middle), h, v, hl, hw (half length and width), t (kind, see soorten.js), kleur }
//   verkeer.raakt(x, z, r, y)       the car, trailer or null that a circle on that place touches (for buses that look whether the road is free: .v = its speed)
//   verkeer.lichten                 signals, see lichten.js
//   verkeer.geluid                  false = no horn
import { player } from '../player.js';
import { crowd } from '../crowd.js';
import { bewegend } from '../obstacles.js';
import { WALL } from '../../world/query.js';
import { soep, deel } from './soep.js';
import { plek } from './plek.js';
import { profiel } from './profiel.js';
import { ruimte, WIE } from './ruimte.js';
import { zon } from './licht.js';
import { donker, straal } from '../../world/licht.js';
import * as soorten from './soorten.js';
import { maakVoertuigen, VOERTUIG } from './voertuigen.js';
import { Autos } from './autos.js';
import { Geparkeerd } from './geparkeerd.js';
import { Boten } from './boten.js';
import { maakBoten } from './boten-vormen.js';
import { toeter } from './geluid.js';

const AANTAL = { low: { max: 40, R: 240, dicht: 0, half: 70 }, medium: { max: 95, R: 340, dicht: 24, half: 90 }, high: { max: 165, R: 430, dicht: 30, half: 120 } }; // cars at most, within so many metres; closest shape and middle shape to so many metres
const lijst = [], P = {}, DICHT = [], TIJD = [.8, 1.8, 2.8, 3.8, 5, 6.5], klem = (v, a, b) => v < a ? a : v > b ? b : v, W = WALL.BUILDING;

export const verkeer = {
  name: 'verkeer', geluid: true, proef: { soep, deel, VOERTUIG, SOORT: soorten.SOORT }, // proef: for test scripts
  init(engine) {
    this.engine = engine; this.q = engine.query; this.n = AANTAL[engine.quality] ?? AANTAL.high; maakVoertuigen(engine.quality === 'low'); maakBoten(engine.quality === 'low'); crowd.verkeer = this; engine.world.verkeer = this;
    this.autos = new Autos({ net: this.q.net, profiel, ruimte, plek, soorten, max: this.n.max, R: this.n.R }); this.lichten = this.autos.lichten; this.autos.mag = (x, z, y, d) => this._ongezien(x, z, y, d); this.eerst = 3; this.lx = NaN; this.lz = NaN; this.weegT = 0; this.meetT = 0; this.bussen = []; this.dicht = []; this.beurt = 0; this.ms = 0;
    bewegend((x, z, r, y) => this._duw(x, z, r, y) ?? this.park?.duw(x, z, r, y) ?? this.boten?.duw(x, z, r, y) ?? null); this.park = this.boten = null;
  },
  /** May a car appear or disappear here? */
  _ongezien(x, z, y, d) {
    if (this.eerst > 0) return d > 20; if (d > this.n.R * .86) return true; if (d < 30) return false; if (!soep.ziet(x, z, 9)) return true; if (y !== y) y = this.q.groundHeight(x, z);
    return this.q.raycast(soep.cx, soep.cz, x, z, W, soep.cy, y + 1.4) < .96;
  },
  update(dt, alpha, engine) {
    const t0 = performance.now(); this.park ??= new Geparkeerd(engine); this.park.tick(dt); /* only now: all shapes exist */ this.boten ??= new Boten(engine); this.boten.tick(engine.paused ? 0 : dt); const a = this.autos, cx = player.x, cz = player.z, stap = engine.paused ? 0 : Math.min(dt, .1); this.beurt++;
    if (!(Math.abs(cx - this.lx) + Math.abs(cz - this.lz) < 80)) { this.eerst = 2.5; this.weegT = 0; } this.lx = cx; this.lz = cz; this.eerst -= dt; ruimte.leeg(); crowd.meld(); this._bussen(engine.world.ov); a.meld();
    a.cx = cx; a.cz = cz; if ((this.weegT -= dt) <= 0) { this.weegT = 2.5; a.drukte = plek.nu('auto'); a.werk = plek.nu('werk'); a.wegen(cx, cz); } a.vul(this.eerst > 0 ? 24 : 2);
    a.speler = crowd.speler; if (stap) try { a.stap(stap, cx, cz); } catch (e) { console.error('traffic: starting again', e); while (a.l.length) try { a.weg(a.l[0]); } catch { a.l.shift(); } } /* never stop the game */ if ((this.meetT -= dt) <= 0) { this.meetT = .4; for (const c of a.l) for (const b of c.pad) if (!b.kruis && !b.gemeten && profiel.van(b.e)) a.ververs(b.e); }
    for (let i = 0; i < a.l.length; i++) this._teken(a.l[i], i, engine.world); this._toeter(dt); this.boten.teken(); soep.end(); this.ms += (performance.now() - t0 - this.ms) * .05;
  },
  /** Buses (and what else src/transit drives on the road) are obstacles for everybody. */
  _bussen(ov) {
    const B = this.bussen, K = this.autos.komt; let n = 0; K.n = 0; this.dicht.length = 0; if (!ov?.wagens) return;
    for (const w of ov.wagens.values()) {
      if (w.trein || w.weg) continue; if (!w.zietAuto) { w.zietAuto = true; const kijk = w.zoek; w.zoek = (lijst, S, dicht, t) => { kijk.call(w, lijst, S, dicht, t); this._busKijkt(w, t); }; } // src/transit looks out for other buses, the player and crossings; cars, cyclists and people are added here
      for (const l of w.lijf) { const o = B[n] ??= { soort: WIE.BUS, x: .1, y: .1, z: .1, h: .1, v: .1, hl: .1, hw: .1, bus: null }; n++; o.x = l.x; o.y = l.y; o.z = l.z; o.h = l.h; o.v = w.v; o.hl = l.half; o.hw = l.breed; o.bus = w; ruimte.zet(o); }
      if (w.lijf.length && w.v > 1.5) for (let k = 0; k < 6 && K.n < K.x.length; k++) { const T = TIJD[k]; if (!w.D.plek(w.r, w.st.s + w.v * T, P)) break; const i = K.n++; K.x[i] = P.x; K.z[i] = P.z; K.t[i] = T; K.w[i] = w; } // where it will be, for whoever wants to cross
    }
    n = 0; for (const c of ov.overwegen) if (c.dicht && Math.abs(c.x - this.lx) + Math.abs(c.z - this.lz) < 900) { const o = DICHT[n] ??= { soort: WIE.DICHT, x: .1, y: .1, z: .1, h: 0, v: 0, hl: 5, hw: 5 }; n++; o.x = c.x; o.y = c.y; o.z = c.z; this.dicht.push(o); ruimte.zet(o); }
  },
  /** The free way of a bus, as far as cars, cyclists and people are concerned. */
  _busKijkt(w, t) {
    if (!w.lijf.length) return; const ver = Math.min(70, 9 + w.v ** 2 / 2.4, w.vrij), D = w.D; if (!D.plek(w.r, w.st.s + ver / 2, P)) return; const n = ruimte.rond(P.x, P.z, ver / 2 + 6, lijst); let m = 0; for (let i = 0; i < n; i++) { const o = lijst[i]; if (o.soort < WIE.SPELER && !((o.baas ?? o) === w.door && t < w.doorT)) lijst[m++] = o; } if (!m) return;
    for (let d = .6; d <= ver; d += 1.2) {
      if (!D.plek(w.r, w.st.s + d, P)) return; const T = Math.min(2.5, d / Math.max(3, w.v)); for (let i = 0; i < m; i++) {
        const o = lijst[i], cos = Math.cos(o.h - P.a), auto = o.soort === WIE.AUTO; if (Math.abs(o.y - P.h) > 3 || (auto && cos < -.35)) continue; const s = Math.sin(o.h), c = Math.cos(o.h), v = Math.abs(cos) < .75 ? o.v * T : 0, dx = P.x - o.x - s * v, dz = P.z - o.z + c * v; if (Math.abs(dx * s - dz * c) > o.hl + .3 + (auto ? 0 : 1.2 * (1 - Math.abs(cos))) || Math.abs(dx * c + dz * s) > o.hw + 1.275 + (auto ? .02 : .2)) continue;
        const b = o.baas ?? o; if (w.vast > (b.wie?.bus === w ? 5 : 40)) { w.door = b; w.doorT = t + 14; if (auto && this.autos.mag(o.x, o.z, o.y, Math.hypot(o.x - this.lx, o.z - this.lz))) this.autos.weg(b); return; } w.vrij = d; w.wie = o; return; // they wait for each other: the bus goes
      }
    }
  },
  // ---------------------------------------------------------------- drawing
  _teken(c, i, world) {
    const q = this.q, d2 = soep.ver(c.x, c.z), t = c.t, ver = d2 > 14400; if (c.yf !== c.yf) { const e = c.pad[0].e, y = e ? q.net.at(e, c.pad[0].dir > 0 ? c.s : e.len - c.s, this.o ??= {}).y : NaN; c.yf = q.groundHeight(c.fx, c.fz, y === y ? y + .3 : undefined); c.yr = q.groundHeight(c.rx, c.rz, c.yf + .3); c.pf = c.yf; c.pr = c.yr; c.lz = zon(world, c.x, c.z); }
    if (!ver || (this.beurt + i) % 4 === 0) { const y = ver && !q.isLoaded(c.x, c.z) ? this._netHoogte(c, q.net) : NaN; if (y === y) { c.pf = c.pr = y; if (Math.abs(y - c.yf) > 1.5) c.yf = c.yr = y; } else { c.pf = q.groundHeight(c.fx, c.fz, c.yf + .25); c.pr = q.groundHeight(c.rx, c.rz, c.yr + .25); } } // the levels of bridges are only there close by: further away the network tells how high the road is
    const st = Math.min(1, .25 + c.v * .02); c.yf += klem(c.pf - c.yf, -.6, .6) * st; c.yr += klem(c.pr - c.yr, -.6, .6) * st;
    const m = t.wb + t.vo - t.lb / 2, helling = (c.yf - c.yr) / t.wb; c.y = c.yr + helling * m; if ((this.beurt + i) % 6 === 0) c.lz = zon(world, c.x, c.z); if (!soep.ziet(c.x, c.z, t.l * .7 + 1)) return;
    const V = VOERTUIG[t.naam], k = d2 < this.n.dicht ** 2 ? 0 : d2 < this.n.half ** 2 ? 1 : 2, I = soep.I; c.zon += ((c.lz ?? 1) - c.zon) * .12; const duik = klem(-c.a * .0045, -.02, .03); // nose down when braking
    I.fill(0); I[0] = c.x; I[1] = c.y; I[2] = c.z; I[3] = -c.h; I[4] = I[5] = I[6] = 1; I[7] = Math.atan(helling) - duik; I[11] = klem(c.dh * c.v * .5, -.03, .03); I[12] = c.wiel; I[13] = c.stuur; I[17] = c.kleur; I[18] = c.kleur2; I[19] = c.kleur2;
    I[21] = (c.a < -.7 || c.v < .1 ? 1 : 0) | (c.knip < 0 ? 2 : c.knip > 0 ? 4 : 0) | (c.nr % 5 < 3 || donker() ? 8 : 0) | (t.land ? 16 : 0); I[23] = c.zon; soep.zet(V.v[k]); if (d2 < 32400) soep.schaduw(c.x, c.y + .03, c.z, -c.h, c.hw + .28, c.hl + .25, helling, .5);
    if (d2 < 32400 && donker()) { const s = Math.sin(c.h), q = -Math.cos(c.h), e = t.l * .5; straal(c.x + s * e, c.y, c.z + q * e, c.h, 28, 1.7, 1.58, 1.3); if (d2 < 6400) straal(c.x - s * e, c.y, c.z - q * e, c.h + Math.PI, 6, c.a < -.7 || c.v < .1 ? .55 : .20, .02, .01); } // headlights and rear lights on the road
    if (V.aan) { const a = c.aan, hx = c.rx + Math.sin(c.h) * t.hinge, hz = c.rz - Math.cos(c.h) * t.hinge, y1 = c.yr + helling * t.hinge; if (c.pa !== c.pa || c.leeft < .1 || (this.beurt + i) % 3 === 0) { const y = q.groundHeight(c.ax, c.az, (c.pa ?? c.yr) + .3); c.pa = c.pa === c.pa && c.leeft > .1 ? c.pa + klem(y - c.pa, -.3, .3) : y; } const h2 = (y1 - c.pa) / t.aas, mid = t.aas + 1.1 - t.al / 2; a.y = c.pa + h2 * mid; I[0] = a.x; I[1] = a.y; I[2] = a.z; I[3] = -a.h; I[7] = Math.atan(h2); I[11] = 0; I[13] = 0; soep.zet(V.aan[k]); if (d2 < 32400) soep.schaduw(a.x, a.y + .03, a.z, -a.h, a.hw + .3, a.hl + .3, h2, .5); }
  },
  /** Height of the road under a car by the network, NaN = on the ground. */
  _netHoogte(c, net) { const b = c.pad[0], o = this.o ??= {}, y = (b, f) => net.at(b.e, b.dir > 0 ? f * b.e.len : (1 - f) * b.e.len, o).y; if (b.e) return y(b, c.s / b.len); const p = y(b.van, 1), q = y(b.naar, 0), f = c.s / b.len; return p === p && q === q ? p + (q - p) * f : p === p ? p : q; },
  // ---------------------------------------------------------------- the player
  raakt(x, z, r, y) { const n = ruimte.rond(x, z, r + 9, lijst); for (let i = 0; i < n; i++) { const o = lijst[i]; if (o.soort !== WIE.AUTO || (y !== undefined && Math.abs(o.y - y) > 2.4)) continue; const s = Math.sin(o.h), c = Math.cos(o.h), dx = x - o.x, dz = z - o.z; if (Math.abs(dx * c + dz * s) < o.hw + r && Math.abs(dx * s - dz * c) < o.hl + r) return o; } return null; },
  /** Keeps the player out of the cars. */
  _duw(x, z, r, y) {
    const o = this.raakt(x, z, r, y); if (!o) return null; const s = Math.sin(o.h), c = Math.cos(o.h), dx = x - o.x, dz = z - o.z, a = dx * c + dz * s, l = dx * s - dz * c, pa = o.hw + r - Math.abs(a), pl = o.hl + r - Math.abs(l); if (pa < pl) { const m = a < 0 ? -pa : pa; return [c * m, s * m]; } const m = l < 0 ? -pl : pl; return [s * m, -c * m];
  },
  _toeter(dt) { this.hoorn = (this.hoorn ?? 0) - dt; if (this.hoorn > 0) return; for (const c of this.autos.l) if (c.blok > 4) { this.hoorn = 5 + Math.random() * 5; c.blok = 1.5; if (this.geluid) toeter(Math.sqrt(soep.ver(c.x, c.z)), c.t.zwaar ? .7 : c.t.naam === 'motor' || c.t.naam === 'brommob' ? 1.5 : 1); return; } },
  stand() { const a = this.autos; return { autos: a.l.length, wens: Math.round(a.weeg.doel), som: Math.round(a.weeg.som), vast: a.tel.vast, nieuw: a.tel.nieuw, ms: +this.ms.toFixed(2), banen: a.banen.m.size }; },
};

