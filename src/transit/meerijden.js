// The player rides along: stand at an open door, press the key for getting in, look around freely, get off at a stop when the doors are open.
// The game knows walking and vehicles of its own; a bus is a vehicle that drives itself. This puts itself around five functions of the player and changes nothing else.
import * as THREE from 'three';
import { player } from '../game/player.js';
import { input } from '../game/input.js';
import { WALL } from '../world/query.js';

const E = new THREE.Vector3(), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Meerijden {
  constructor(ov) {
    this.ov = ov; this.yaw = this.pitch = 0; this.idle = 9; this.halte = ''; const me = this; this.v = { type: 'ov', spec: { label: 'Bus', max: 30, half: 6, r: 1.3, base: 6, cam: 9, up: 3.5, seat: null }, mesh: new THREE.Object3D(), x: 0, y: 0, z: 0, h: 0, speed: 0, steer: 0 };
    const p = player, was = {}; for (const k of ['near', 'enter', 'exit', 'drive', 'draw', 'cast', 'updateCamera', 'summon', 'teleport']) was[k] = p[k]; const mee = () => p.vehicle === me.v;
    p.near = function () { return me.deur() ?? was.near.call(p); };
    p.enter = function (v) { if (v === me.v) me.erin(); else was.enter.call(p, v); };
    p.exit = function () { return mee() ? me.eruit() : was.exit.call(p); };
    p.drive = function (dt) { if (!mee()) was.drive.call(p, dt); };
    p.draw = function (v, ...a) { if (v !== me.v) was.draw.call(p, v, ...a); };
    p.cast = function (v, ...a) { if (v === me.v) this.shadow.visible = false; else was.cast.call(p, v, ...a); };
    p.updateCamera = function (dt, x, y, z, h) { if (!mee()) { was.updateCamera.call(p, dt, x, y, z, h); me.oog(x, y + 1.45, z); return; } const i = input.state, dx = input.drag.x, dy = input.drag.y; input.drag.x = input.drag.y = 0; me.yaw += dx * .006 + i.lookX * dt * 2.6 + i.x * dt * 1.6; me.pitch = clamp(me.pitch + dy * .004 + i.lookY * dt * 1.6, -.7, .8); me.idle = dx || dy || i.lookX || i.lookY || i.x ? 0 : me.idle + dt; };
    p.summon = function (t) { if (mee()) p.say('Je kunt uitstappen als de deuren open zijn.'); else was.summon.call(p, t); };
    let tekst = p.prompt; Object.defineProperty(p, 'prompt', { configurable: true, enumerable: true, get: () => mee() ? (me.ov.mee?.open ? 'Uitstappen' : '') : tekst, set: (v) => { tekst = v; } }); // only when the doors are open
    p.teleport = function (...a) { if (mee()) me.los(); return was.teleport.apply(p, a); };
  }
  /** The open door within reach, as a "vehicle" to get into, or null. */
  deur() {
    if (player.vehicle) return null; let best = 1.9, wie = null; for (const w of this.ov.wagens.values()) { if (!w.open || w.r.keer || w.d > w.half + 40) continue; w.deuren((x, z, y, kant) => { if (kant !== w.rec.doorSide) return; const d = Math.hypot(x - player.x, z - player.z); if (d < best && Math.abs(y - player.y) < 1.6) { best = d; wie = w; } }); if (wie === w && w.st.dicht < 3 && !w.gewacht) { w.gewacht = true; w.wachtT = 5; } } // the driver waits a moment
    if (!wie || !wie.rec.next[1]) return null; const r = wie.rec, v = this.v; v.w = wie; v.x = wie.mx; v.z = wie.mz; v.y = wie.y; v.h = wie.h; v.spec.label = wie.trein ? `${r.trainType || 'Trein'} naar ${r.destination}` : `Bus ${r.line} naar ${r.destination}`; return v;
  }
  erin() { const w = this.v.w, p = player; if (!w || w.weg) return; this.ov.mee = w; w.mee = true; p.vehicle = this.v; p.speed = p.fall = 0; this.yaw = 0; this.pitch = 0; this.halte = ''; this.klaar = false; this.v.spec.label = w.trein ? w.rec.line : `Bus ${w.rec.line}`; this.plaatsen(); p.px = p.x; p.pz = p.z; p.py = p.y; }
  los() { const w = this.ov.mee; if (w) w.mee = false; this.ov.mee = null; if (player.vehicle === this.v) player.vehicle = null; player.camReady = false; }
  /** Gets off at the door nearest to the seat. nood = the vehicle disappears: back to the last stop. */
  eruit(nood = false) {
    const w = this.ov.mee, p = player; if (!w) return true;
    if (!nood && !w.open) { p.say(w.st.staat ? 'De deuren zijn dicht.' : `Wacht tot de volgende halte: ${w.rec.next[0]?.name ?? ''}.`); return false; }
    let best = 1e9, at = null; if (w.open) w.deuren((x, z, y, kant) => { if (kant !== w.rec.doorSide) return; const d = Math.hypot(x - this.v.x, z - this.v.z), s = kant === 'rechts' ? 1 : -1; if (d >= best) return; for (const m of [.9, .6, 1.3, 1.8]) { const px = x + Math.cos(w.h) * m * s, pz = z + Math.sin(w.h) * m * s, g = p.q.groundHeight(px, pz, y + .3); if (Math.abs(g - y) < 1.3 && p.free(px, pz, .3, g)) { best = d; at = { x: px, z: pz, y: g, h: w.h + s * Math.PI / 2 }; break; } } });
    if (at) { this.los(); p.place(at.x, at.z, at.h, at.y); return true; } if (!nood) { p.say('Hier is geen plek om uit te stappen.'); return false; }
    const h = this.laatst; this.los(); if (h) p.teleport(h.x, h.z); p.say('De rit gaat de stad uit. Je bent terug bij de laatste halte.', 5); return true;
  }
  plaatsen() { const w = this.ov.mee, v = this.v, p = player; v.x = p.x = w.mx; v.z = p.z = w.mz; v.h = p.h = p.ph = w.h; v.y = p.y = w.y; v.speed = p.speed = w.v; }
  update(dt) {
    const w = this.ov.mee, p = player; if (!w || !p.engine || p.vehicle !== this.v) return; const px = p.x, pz = p.z; this.plaatsen(); if (Math.hypot(p.x - px, p.z - pz) > 60) { p.px = p.x; p.pz = p.z; } p.camYaw = w.h + this.yaw;
    const n = w.rec.next, volg = w.st.staat ? n[0] : n[0], q = p.q; if (w.st.staat) { const h = this.ov.D.haltes.find((x) => x.id === w.rec.stop); if (h) this.laatst = h; } else if (volg && volg.name !== this.halte) { this.halte = volg.name; p.say(`Volgende halte: ${volg.name}`, 5); }
    const eind = w.st.staat && w.rec.next.length <= 1 && (!w.r.volgende || w.r.volgende.keer); if (eind && w.open && w.st.dicht < 5) { p.say('Eindpunt. Iedereen uitstappen.', 4); this.eruit(); return; } if (!q.inBounds(p.x, p.z, 90)) { this.eruit(true); return; }
    // ---- the eyes: on a seat, or behind the vehicle (key C changes it)
    if (this.idle > 6) { const f = Math.exp(-dt); this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)) * f; this.pitch *= f; } const cam = p.engine.camera, s = w.model?.seats?.[0]; if (s && p.zoom <= 1.01) { const o = w.model.bodies ? w.model.bodies[s.body].obj : w.model.cars[s.body].group; E.set(s.x, s.y, s.z).applyQuaternion(o.quaternion).add(o.position); cam.position.copy(E); const h = w.h + (s.look ?? 0) + this.yaw; cam.lookAt(E.x + Math.sin(h), E.y - Math.tan(this.pitch) - .04, E.z - Math.cos(h)); this.klaar = false; return; }
    const h = w.h + this.yaw, k = Math.min(1, dt * 8), hs = this.camH = this.klaar ? this.camH + Math.atan2(Math.sin(h - this.camH), Math.cos(h - this.camH)) * k : h, L = Math.min(w.half, 9), dist = (L + 7) * (p.zoom < 1 ? .8 : p.zoom * .85), up = 3.4 + this.pitch * dist + dist * .16; let x = p.x, z = p.z; const y = p.y + 1.8;
    if (w.trein) { const c = w.lijf[w.om ? w.lijf.length - 1 : 0], a = Math.sin(this.yaw) < 0 ? 1 : -1; if (c) { x = c.x + Math.cos(w.h) * 2.6 * a; z = c.z + Math.sin(w.h) * 2.6 * a; } } // a long train: beside its first coach
    let tx = x - Math.sin(hs) * dist, tz = z + Math.cos(hs) * dist, ty = y + up;
    const t = q.raycast(x, z, tx, tz, WALL.BUILDING, y, ty); if (t < 1) { const m = Math.max(.3, t - .05); tx = x + (tx - x) * m; tz = z + (tz - z) * m; ty += (1 - m) * 3; } ty = Math.max(ty, q.groundHeight(tx, tz, ty) + .5); cam.position.set(tx, ty, tz); cam.lookAt(x, y + .3, z); this.klaar = true;
  }
  /** Keeps the eyes behind a player on foot or in a car out of the buses and trains: they come closer, as they do for a wall. */
  oog(x, y, z) {
    const c = player.engine.camera.position; let t = 1; for (const w of this.ov.wagens.values()) {
      if (Math.hypot(w.mx - x, w.mz - z) > w.half + 40 && !w.trein) continue; for (const b of w.lijf) {
        const dx = x - b.x, dz = z - b.z; if (Math.abs(dx) + Math.abs(dz) > b.half * 1.5 + 30) continue; const s = Math.sin(b.h), q = Math.cos(b.h), ex = c.x - x, ez = c.z - z; let a = 0, e = 1;
        for (const [p, d, lo, hi] of [[dx * s - dz * q, ex * s - ez * q, -b.half - .15, b.half + .15], [dx * q + dz * s, ex * q + ez * s, -b.breed - .15, b.breed + .15], [y - b.y, c.y - y, 0, w.trein ? 4.7 : 3.3]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) e = -1; continue; } const m = (lo - p) / d, n = (hi - p) / d; a = Math.max(a, Math.min(m, n)); e = Math.min(e, Math.max(m, n)); }
        if (a > 0 && a <= e) t = Math.min(t, a);
      }
    }
    if (t < 1) { t = Math.max(.12, t - .06); c.set(x + (c.x - x) * t, y + (c.y - y) * t + (1 - t) * 1.1, z + (c.z - z) * t); player.engine.camera.lookAt(x, y - (1 - t) * .3, z); }
  }
}
