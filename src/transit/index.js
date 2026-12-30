// Buses and trains in the game: makes the vehicles near the player, moves them on their real path and timetable, opens doors, waits for whoever is in the way, closes level crossings, lets the player ride along.
// Part of the city (PARTS in src/world/parts.js), so no game file knows about it. Other code reaches it as world.ov (in the page with ?debug: engine.world.ov):
//   ov.klok          the clock (klok.js); ov.klok.zet('2027-01-04T08:15') to see another moment, also ?tijd=2027-01-04T08:15 in the address
//   ov.wagens        Map of the vehicles near the player: .rec = the record of rittenNu() with its real delay, .x .y .z .h nose, .v speed, .model, .deur 0..1
//   ov.overweg(id)   level crossing '45.8': { dicht: true from the first red light until the road is free, rood: lights flash, boom: 0 up .. 1 down }; ov.overwegen = all of them {id, name, x, y, z, ...}
//   ov.geluid(what, thing)   is called for everything that should make a sound; replace it by your own function. what = 'deur-open', 'deur-dicht', 'hoorn' (thing = vehicle), 'overweg-aan', 'overweg-uit' (thing = crossing)
//   ov.mee           the vehicle in which the player rides, or null
// Cars, cyclists and people in the way: src/game/verkeer/index.js looks for them. It reads w.lijf (parts: x, y, z, h, half, breed), w.v, w.D.plek(w.r, w.st.s + metres, out), w.vast and wraps w.zoek(...) to set w.vrij (free metres) and w.wie. Keep those names.
// Pieces: wagens.js one vehicle (time, way, braking, wheels), meerijden.js boarding and riding, overwegen.js level crossings, doos.js a plain stand-in bus. Timetable: dienst.js, omloop.js, spoorweg.js, klok.js, pad.js.
//
// ---- What a model must offer. bus/bus.js (T2) exports the following; trains have an agreement of their own, at the top of trein/trein.js (T3)
//        maakVoertuig(type, opts) -> vehicle      (may also be async)
//        type  'ietram12', 'lf181', 'u13' ...: see soorten() in dienst.js and docs/ov.md
//        opts  { line, destination, via, color, text (line colours), formula, operator, number, trainType, id, seed (0..1, fixed per vehicle), quality 'low'|'medium'|'high', world }
//      vehicle = {
//        length, width, height        metres; length from nose to tail
//        bodies: [{ obj, length, nose, axles: [front, rear], hinge }]      the rigid parts, from front to back
//            obj     THREE.Object3D with its own axes: -z forwards, +x right, y = 0 on the road / on top of the rail, x = 0 in the middle, z = 0 HALFWAY its length. Only the engine moves obj.
//            nose    metres from the nose of the whole vehicle to the front of this part (0 for the first)
//            axles   z of the two points that carry it: front axle and rear axle (bus), the two bogie centres (train); negative = in front of the middle.
//                    With two rear axles take the driven one. Bogie centres lie exactly on the track; the front axle of a bus follows its path, the others follow like real wheels do.
//            hinge   only for the rear part of an articulated BUS: z on the part in front where it is hung up; axles[0] is then the z of the hinge on this part itself
//        doors:  [{ body, x, z, width, side: 'rechts'|'links' }]            middle of the door opening on the floor of part `body`; getting on and off happens here
//        seats:  [{ body, x, y, z, look }]                                  eye points of a passenger, look = direction in radians, 0 = forwards, clockwise; the first is where you end up after boarding
//        set(s)      every frame when it is near, less often far away. s = { door: 0..1 (open), side: 'rechts'|'links', warn: true while the doors are closing or about to (you let the lights blink),
//                    speed (m/s), dist (m driven, for the wheels), steer (radians, front wheels, right = positive), brake: bool, blink: -1 | 0 | 1 (indicator left / right), night: 0..1, stop: bool, next: name of the next stop, inside: bool (the player rides along) }
//        label({ line, destination, via })     the text on the front changes (also on the way)
//        detail(n)   optional: 0 = close (under 60 m), 1 = to 200 m, 2 = further
//        steered: [{ body, z }]                optional: more axles that you turn yourself
//        dispose()   free what was made for this vehicle only (share shapes and materials between vehicles)
//      }
//   The engine puts the vehicle in the scene, sets position and rotation of every obj, keeps it solid for the player and closes the doors in time.
import { klok } from './klok.js';
import { load } from './dienst.js';
import { volhouden } from '../core/haal.js';
import { Wagen } from './wagens.js';
import { Overwegen } from './overwegen.js';
import { Meerijden } from './meerijden.js';
import { player } from '../game/player.js';
import * as doos from './doos.js';
export { klok } from './klok.js';
export * from './dienst.js';

const VER = { low: [300, 520, 14], medium: [520, 850, 18], high: [800, 1200, 32] }; // m for buses, m for trains, most vehicles at the same time
export const ov = {
  name: 'ov', D: null, klok, wagens: new Map(), t: 0, zoekT: 0, mee: null, spaar: new Map(), overwegen: [], geluid() {}, overweg(id) { return this.sluit?.stand(id) ?? null; },
  async init(world) { this.world = world; world.ov = this; const bus = Object.values(import.meta.glob('./bus/bus.js'))[0], [D, b, t] = await Promise.all([volhouden(load), bus && volhouden(bus).catch((e) => (console.warn('bus models', e), null)), volhouden(() => import('./trein/trein.js'))]); this.bus = b ?? doos; this.trein = t; this.D = D; this.sluit = new Overwegen(D, world); this.overwegen = this.sluit.lijst; this.rijden = new Meerijden(this); this.t = klok.nu(); },

  update(dt, world) {
    const D = this.D; if (!D) return; const t = klok.nu(), T = t - this.t; this.t = t; if (!(T >= 0 && T < 4)) { for (const w of [...this.wagens.values()]) this._weg(w); this.vers = true; this.zoekT = 0; } // somebody set the clock, or the page was asleep: start again at the right places
    if ((this.zoekT -= dt) <= 0) { this.zoekT = .6; this._zoek(t); } const S = this._speler(), cam = world.camera.position, lijst = this.lijst ??= []; lijst.length = 0; for (const w of this.wagens.values()) lijst.push(w);
    for (const w of lijst) { if ((w.kijkT -= dt) < 0) { w.kijkT = .1; const had = w.wie; w.zoek(lijst, S, this.sluit.dicht, t); if (S && w.wie === S && had !== S && w.v > 4) this.geluid('hoorn', w); } w.stap(t, Math.min(4, Math.max(0, T))); w.d = Math.hypot(w.mx - cam.x, w.mz - cam.z); if (w.weg) { this._weg(w); continue; } try { w.plaats(dt); w.toon(dt, world.night ?? 0); this._zicht(w, world.query); } catch (e) { if (!w.fout) console.error('vehicle', w.type, e); w.fout = true; } }
    this.sluit.update(t, dt); this._duw(S); this.rijden.update(dt);
  },
  /** Which vehicles are near enough to be there: every 0.6 s. */
  _zoek(t) {
    const D = this.D, f = this.world.focus; if (Math.hypot(f.x - (this.fx0 ?? 1e9), f.z - (this.fz0 ?? 1e9)) > 120) this.vers = true; this.fx0 = f.x; this.fz0 = f.z; // vers = the player has just arrived here (or the clock was set): everything may appear at once
    const [rb, rt, max] = VER[this.world.quality] ?? VER.medium, K = [], p = {}, near = (r, s) => { const q = D.plek(r, s, p); return q ? Math.hypot(q.x - f.x, q.z - f.z) : 1e9; };
    D.onderweg(t, (r, st) => { if (st.been < 0) return; const spoor = r.plan.trein, d = spoor ? Math.min(near(r, st.s), near(r, st.s - 80), near(r, st.s - 160)) : near(r, st.s); if (d < (spoor ? rt : rb)) K.push({ r, d, spoor }); }); K.sort((a, b) => a.d - b.d); let nieuw = this.world.quality === 'low' ? 2 : 5;
    for (const w of this.wagens.values()) if (w.d > (w.trein ? rt : rb) + 90 && w !== this.mee) this._weg(w);
    for (const { r, d } of K.slice(0, max)) { if (this.wagens.has(r.wagen)) continue; if (!nieuw) break; const st = {}; D.stand(r, t, st); D.plek(r, st.s, p); if (d < 170 && this.world.seen(p.x, p.z, 7, p.h + 2) && !this.vers) { const w = this.wacht ??= new Map(), n = (w.get(r.wagen) ?? 0) + 1; w.set(r.wagen, n); if (n < 25) continue; } nieuw--; this._maak(r, t); } // never out of nothing before the eyes of the player (unless he keeps looking there for 15 s)
    if (nieuw) this.vers = false; else this.zoekT = .1; if (this.wacht?.size > 60) this.wacht.clear();
  },
  _maak(r, t) {
    const w = new Wagen(this.D, r, t, this.world), k = w.type, oud = this.spaar.get(k)?.pop(), q = w.rec, opts = { line: q.line, destination: q.destination, via: q.via, color: q.color, text: q.text, formula: q.formula, operator: q.operator, number: q.number, trainType: q.trainType, id: w.id, seed: [...w.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7) / 997, quality: this.world.quality, world: this.world };
    try { w.model = oud ?? (w.trein ? this.trein.maakVoertuig(k.split('+'), { ...opts, seed: Math.round(opts.seed * 997) }) : this.bus.maakVoertuig(k, opts)); } catch (e) { console.error('model', k, e); if (w.trein) return; w.model = doos.maakVoertuig(k, opts); }
    if (!oud && w.model.then) { const m = w.model; w.model = null; m.then((x) => { w.model = x; if (w.weg) this._berg(w); else this._bij(w); }).catch((e) => { console.error('model', k, e); }); } else this._bij(w); this.wagens.set(w.id, w); this.wacht?.delete(w.id);
  },
  _bij(w) { w.half = (w.model.length ?? w.model.lengte) / 2; for (const o of this._delen(w)) { o.visible = true; if (!o.parent) this.world.scene.add(o); } },
  /** Nothing is drawn where the city is not loaded: the vehicle would float in the air. */
  _zicht(w, q) { if (!w.model) return; if (w.trein) { for (const c of w.model.cars) { const p = c.group.position; c.group.visible = q.hasTile(p.x, p.z); } } else { const v = q.hasTile(w.mx, w.mz); if (v !== w.zicht) { w.zicht = v; for (const b of w.model.bodies) b.obj.visible = v; } } },
  _delen: (w) => !w.model ? [] : w.trein ? w.model.cars.map((c) => c.group) : w.model.bodies.map((b) => b.obj),
  _weg(w) { w.weg = true; this.wagens.delete(w.id); if (this.mee === w) this.rijden.eruit(true); this._berg(w); },
  /** A model that is no longer needed waits for the next vehicle of its kind. */
  _berg(w) { if (!w.model) return; const l = this.spaar.get(w.type) ?? this.spaar.set(w.type, []).get(w.type); for (const o of this._delen(w)) o.visible = false; if (l.length < 3) l.push(w.model); else { for (const o of this._delen(w)) o.removeFromParent(); w.model.dispose?.(); } w.model = null; },

  _speler() { const p = player; if (!p.engine || this.mee) return null; const S = this.S ??= {}; S.x = p.x; S.z = p.z; S.y = p.y; S.r = p.vehicle ? p.vehicle.type === 'car' ? 1.3 : p.vehicle.type === 'boat' ? 0 : .6 : .35; S.boot = p.vehicle?.type === 'boat'; return S.boot ? null : S; },
  /** Buses and trains are solid: whoever walks or drives into them is put back, and a parked car of the player is pushed aside. */
  _duw(S) {
    if (!player.engine) return; const o = this.o ??= {}, v = player.vehicle; for (const w of this.lijst) {
      if (w.weg || w.d > w.half + 60) continue; if (S) for (const e of v?.type === 'car' ? [1.15, -1.15] : [0]) { o.x = S.x + Math.sin(player.h) * e; o.z = S.z - Math.cos(player.h) * e; o.y = S.y; const x = o.x, z = o.z; if (w.duw(o, v ? v.spec.r : .32)) { player.x = S.x += o.x - x; player.z = S.z += o.z - z; if (v) { v.x = player.x; v.z = player.z; v.speed *= .9; } } }
      for (const k in player.vehicles) { const a = player.vehicles[k]; if (a === v || k === 'boat' || Math.abs(a.x - w.x) + Math.abs(a.z - w.z) > w.half * 2 + 30) continue; o.x = a.x; o.z = a.z; o.y = a.y ?? w.y; if (w.duw(o, a.spec.r)) { a.x = o.x; a.z = o.z; player.draw(a); } }
    }
  },
};
