// The player: walking, car, bicycle, scooter, fatbike and boat, plus the chase camera.
// Simulation runs in fixedUpdate (60 Hz); drawing interpolates between the last two steps. What the player and the vehicles look like is in verkeer/eigen.js: it reads view, vehicle, vehicles[type].pose and shadow.
import { MASK, WALL, SURFACE } from '../world/query.js';
import { input } from './input.js';
import { push } from './obstacles.js';
import { achter, kijkplek } from './aankomst.js';
import { loading } from '../core/loading.js';

export const SPECS = {
  car: { label: 'Auto', max: 17, back: 5, acc: 6, brake: 14, base: 2.6, steer: 0.62, half: 1.15, r: 0.9, cam: 7.5, up: 3.0 },
  bicycle: { label: 'Fiets', max: 6.5, back: 1.2, acc: 2.4, brake: 7, base: 1.1, steer: 0.75, half: 0.55, r: 0.32, cam: 4.8, up: 2.4 },
  scooter: { label: 'Scooter', max: 12.5, back: 1.2, acc: 4.2, brake: 10, base: 1.25, steer: 0.65, half: 0.55, r: 0.36, cam: 5.2, up: 2.4 },
  fatbike: { label: 'Fatbike', max: 9, turbo: 80 / 3.6, back: 1.2, acc: 4, brake: 8, base: 1.2, steer: 0.7, half: 0.6, r: 0.38, cam: 4.8, up: 2.4 },
  boat: { label: 'Boot', max: 4.2, back: 1.6, acc: 1.4, brake: 2.5, base: 3.2, steer: 0.75, half: 1.6, r: 0.75, cam: 7, up: 2.8 },
};
export const VEHICLE_TYPES = Object.keys(SPECS);
const REACH = 48, GRID = 0.6; // teleport: search radius and cell size (m)
const FAR = 84, WIDE = 0.9; // the same for who comes to look at something: the front of a deep building is further from its middle
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const fx = (h) => Math.sin(h), fz = (h) => -Math.cos(h);
const AUTO = { l: 2.35, b: 1.1, h: 1.5 }; // the player's car for the camera: half length and half width with a hand's breadth around it, height of the roof (m)
const LAAG = -0.17; // tilt of the camera for somebody who came to look at something
const AWAY = 1e7; // place of a vehicle that is not in the city yet

/** Name of the water at x,z for a message. */
const water = (q, x, z) => { const n = q.waterName(x, z); return n ? `de ${n.replace(/^de /i, '')}` : 'het water'; };

/** A path or a jetty less than 0.6 m above the water: no boat fits below it (one low bridge on a boat route has 0.64 m, (381,373), and has to stay open). */
export const lowDeck = (q, x, z) => q.isCovered(x, z) && q.groundHeight(x, z) - (q.waterLevel(x, z) ?? -99) < 0.6;

export const player = {
  name: 'player',
  x: 0, y: 0, z: 0, h: 0, speed: 0, fall: 0, // y = height of the feet: it tells on which level the player is where roads cross (see query.js, LEVELS)
  vehicle: null, vehicles: {}, nat: false, natT: 0, diep: 0, camYaw: 0, camPitch: 0, zoom: 1, lookIdle: 9, shadow: { visible: true, y: 0, k: 1 }, message: '', messageT: 0, prompt: '',

  init(engine) {
    this.engine = engine; const q = this.q = engine.query;
    const start = engine.world.start ?? q.spawns('player')[0] ?? { x: 0, z: 0, heading: 0 }, at = this.spot(start.x, start.z, null, start.y) ?? start;
    this.place(at.x, at.z, start.heading ?? at.h ?? 0, at.y);
    for (const type of VEHICLE_TYPES) {
      const s = q.nearestSpawn(type, start.x, start.z);
      this.vehicles[type] = { type, spec: SPECS[type], x: s?.x ?? AWAY, z: s?.z ?? AWAY, h: s?.heading ?? 0, speed: 0, steer: 0 }; if (s) this.vehicles[type].y = type === 'boat' ? q.waterLevel(s.x, s.z) ?? 0 : q.groundHeight(s.x, s.z);
      this.draw(this.vehicles[type]);
    }
    this.say(matchMedia('(pointer: coarse)').matches ? 'Welkom in OetelCity. Tik op ? voor de besturing.' : 'Welkom in OetelCity. Druk op H voor de besturing.', 6);
  },
  /** Puts the player somewhere on foot. y = height, default the street. */
  place(x, z, h, y) { this.x = this.px = x; this.z = this.pz = z; this.h = this.ph = this.camYaw = h; this.y = this.py = this.q.groundHeight(x, z, y); this.speed = this.fall = 0; },
  say(text, seconds = 3) { this.message = text; this.messageT = seconds; },

  // ---- getting in and out
  near() {
    let best = null, bd = 1e9;
    for (const t of VEHICLE_TYPES) { const v = this.vehicles[t], d = Math.hypot(v.x - this.x, v.z - this.z) + (Math.abs((v.y ?? this.y) - this.y) > 4 ? 99 : 0), max = v.type === 'boat' ? 8 : v.type === 'car' ? 3.2 : 2.2; if (d < max && d < bd) { best = v; bd = d; } }
    return best;
  },
  enter(v) { this.vehicle = v; this.x = this.px = v.x; this.z = this.pz = v.z; this.h = this.ph = this.camYaw = v.h; this.speed = this.fall = 0; this.y = this.py = v.y = this.level(v.x, v.z, v.y); },
  level(x, z, y) { return this.vehicle?.type === 'boat' ? this.q.waterLevel(x, z) ?? this.y : this.q.groundHeight(x, z, y); },
  /** Is there room for a circle with its feet at height y (default: on the street)? */
  free(x, z, r = 0.35, y) { const s = this.q.surfaceId(x, z, y); return s !== SURFACE.WATER && s !== SURFACE.BUILDING && s !== SURFACE.NONE && !this.q.resolveCircle(x, z, r, MASK.LAND, this.probe ??= {}, y).hit && !push(x, z, r, y); },
  /** Follows the ground: steps and slopes at once, from a height it falls. */
  settle(dt, ground) { if (ground > this.y - 0.65) { this.y = ground; this.fall = 0; } else { this.fall = Math.min(25, this.fall + 9.8 * dt); this.y = Math.max(ground, this.y - this.fall * dt); } },
  exit() {
    const v = this.vehicle; if (!v) return true;
    const side = [Math.cos(v.h), Math.sin(v.h)], reach = v.type === 'boat' ? 14 : v.type === 'car' ? 1.6 : 0.9;
    for (let d = v.type === 'boat' ? 1.5 : reach; d <= reach + 3; d += 0.5) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, x = v.x - side[0] * d * Math.cos(a) + fx(v.h) * d * Math.sin(a), z = v.z - side[1] * d * Math.cos(a) + fz(v.h) * d * Math.sin(a);
      const g = v.type === 'boat' ? this.q.groundHeight(x, z) : this.q.groundHeight(x, z, this.y); if (Math.abs(g - this.y) > (v.type === 'boat' ? 4 : 0.8) || !this.free(x, z, 0.35, g)) continue; // same level, not over the edge of a bridge
      v.speed = 0; v.y = this.y; this.vehicle = null; this.place(x, z, v.h, g); return true;
    }
    this.say(v.type === 'boat' ? 'Hier kun je niet aanleggen. Vaar een stukje verder.' : 'Geen ruimte om uit te stappen.');
    return false;
  },
  /** Brings a vehicle to the player and gets in. The boat waits on the water: you go to the boat. */
  summon(type) {
    const v = this.vehicles[type]; if (!v || this.vehicle === v) return;
    if (type === 'boat') {
      const s = this.q.nearestSpawn('boat', this.x, this.z); if (!s) { this.say('Hier is geen vaarwater in de buurt.'); return; }
      this.leave(); if (Math.hypot(s.x - this.x, s.z - this.z) > 25) this.camReady = false; v.x = s.x; v.z = s.z; v.h = s.heading; v.speed = 0; this.enter(v); this.y = this.py = v.y = this.q.waterLevel(s.x, s.z) ?? this.y; this.say(`Je ligt op ${water(this.q, s.x, s.z)}.`); return;
    }
    let x = this.x, z = this.z, y = this.y;
    const fits = this.free(x, z, v.spec.r, y) && !this.q.resolveCapsule(x, z, this.h, v.spec.half + 1, v.spec.r, MASK.LAND, this.probe ??= {}, y).hit; // over its whole length, with a metre to spare
    if (this.vehicle?.type === 'boat' || !fits) { const s = this.spot(x, z, v.spec, this.vehicle?.type === 'boat' ? undefined : y) ?? this.q.nearestSpawn(type, x, z); if (s) { x = s.x; z = s.z; y = s.y; this.h = s.h ?? s.heading; } }
    const h = this.h; this.leave(); v.x = x; v.z = z; v.h = h; v.y = y; v.speed = 0; this.enter(v);
  },
  leave() { const old = this.vehicle; if (!old) return; old.speed = 0; this.vehicle = null; old.y = this.y; if (old.type !== 'boat') { old.x -= Math.cos(old.h) * 1.4; old.z -= Math.sin(old.h) * 1.4; this.draw(old); } },

  // ---- simulation
  fixedUpdate(dt) {
    this.px = this.x; this.py = this.y; this.pz = this.z; this.ph = this.h;
    if (this.tp || this.veil) return;
    if (this.q.isLoaded(this.x, this.z)) this.waited = 0; else { this.waited = (this.waited ?? 0) + dt; if (this.waited > 1.5 && this.engine.world.failed <= 2) this.say('Even wachten, dit stuk van de stad komt eraan…', 1); if (this.engine.world.failed > 2) this.say(`Dit stuk van de stad laadt niet, daarom sta je stil. ${import.meta.env?.DEV ? 'Herstart de server en ververs de pagina.' : 'Is er nog internet? Zodra het lukt kun je verder.'}`, 2); return; }
    if (this.vehicle) { this.drive(dt); this.droog(dt); } else this.walk(dt);
  },
  /** A car or a bicycle that ended up in the water is back on the nearest street after a moment, otherwise nobody could get it or its driver out. */
  droog(dt) {
    const v = this.vehicle; if (!v || v.type === 'boat' || this.q.surfaceId(v.x, v.z, this.y) !== SURFACE.WATER) { this.natT = 0; return; }
    if ((this.natT += dt) > 1.2) { this.natT = 0; if (this.opnieuw()) this.say('Uit het water, terug op straat.'); }
  },
  /** Back to the nearest free place (key R). */
  opnieuw() {
    const t = this.vehicle?.type ?? 'player', s = t === 'boat' ? this.q.nearestSpawn(t, this.x, this.z) : this.spot(this.x, this.z, this.vehicle?.spec, this.y) ?? this.q.nearestSpawn(t, this.x, this.z); if (!s) return false;
    const h = s.h ?? s.heading; if (this.vehicle) { Object.assign(this.vehicle, { x: s.x, z: s.z, y: s.y, h, speed: 0 }); this.enter(this.vehicle); } else this.place(s.x, s.z, h, s.y); return true;
  },
  walk(dt) {
    const i = input.state, amount = Math.min(1, Math.hypot(i.x, i.y));
    const target = amount * (i.run ? 5.5 : 1.9);
    this.speed += (target - this.speed) * Math.min(1, dt * 10);
    if (amount > 0.05) this.h = lerpAngle(this.h, this.camYaw + Math.atan2(i.x, i.y), Math.min(1, dt * 12));
    const q = this.q, nat = q.surfaceId(this.x, this.z, this.y) === SURFACE.WATER, v = this.speed * (nat ? 0.6 : 1); if (nat && !this.nat) this.say('Je ligt in het water. Zwem naar de kant.', 4); this.nat = nat;
    // whoever is in the water (from a bridge that has no deck, or put there) swims slowly, and the edge does not hold them back: they climb out where they reach it
    const o = q.moveCircle(this.x, this.z, fx(this.h) * v * dt, fz(this.h) * v * dt, 0.32, nat ? WALL.BUILDING | WALL.PROP : MASK.LAND, this.moved ??= {}, this.y);
    let { x, z } = o; const p = push(x, z, 0.32, this.y); if (p) { x += p[0]; z += p[1]; }
    if (q.inBounds(x, z, 2) && q.isLoaded(x, z) && (nat || q.surfaceId(x, z, this.y) !== SURFACE.WATER)) { this.x = x; this.z = z; }
    const wet = q.surfaceId(this.x, this.z, this.y) === SURFACE.WATER; this.settle(dt, wet ? q.waterLevel(this.x, this.z) ?? this.y : q.groundHeight(this.x, this.z, this.y + (nat ? 1 : 0)));
  },
  drive(dt) {
    const v = this.vehicle, s = v.spec, i = input.state, q = this.q, boat = v.type === 'boat';
    const braking = i.brake || (i.padA && !s.turbo), boost = !!s.turbo && i.boost && !braking && i.y > -0.05 && v.speed > -0.1;
    const gas = boost ? 1 : i.y, was = v.speed;
    if (braking) v.speed -= Math.sign(v.speed) * Math.min(Math.abs(v.speed), s.brake * dt);
    else if (boost) v.speed += (v.speed < s.max ? 8 : 6.5) * dt;
    else if (gas > 0.05) v.speed += (v.speed < 0 ? s.brake : s.acc) * gas * dt;
    else if (gas < -0.05) v.speed += (v.speed > 0 ? s.brake : s.acc * 0.6) * gas * dt;
    else v.speed *= Math.exp(-(boat ? 0.45 : 0.7) * dt);
    // above the normal top speed without turbo: ease back down instead of dropping at once
    const top = boost ? s.turbo : was > s.max ? Math.max(s.max, Math.min(was, v.speed) - 4 * dt) : s.max;
    v.speed = Math.max(-s.back, Math.min(top, v.speed));
    // never faster than the city loads: slow down for what is not there yet
    const safe = q.loadedAhead(v.x, v.z, v.speed < 0 ? v.h + Math.PI : v.h, 130) / 2.4; if (Math.abs(v.speed) > safe) v.speed = Math.sign(v.speed) * Math.max(safe, Math.abs(v.speed) - 2 * s.brake * dt);
    // up a bank that is far too steep it only crawls (never quite stops, so nobody gets stuck in a ditch)
    if (!boat && Math.abs(v.speed) > 1.5) { const f = Math.sign(v.speed) * 1.5, up = (q.groundHeight(v.x + fx(v.h) * f, v.z + fz(v.h) * f, this.y + 1.5) - this.y) / 1.5, most = Math.max(1.5, s.max * (1.5 - up)); if (up > 0.5 && Math.abs(v.speed) > most) v.speed = Math.sign(v.speed) * Math.max(most, Math.abs(v.speed) - s.brake * dt); }
    // less steering lock at speed, so fast vehicles stay controllable
    let lock = s.steer / (1 + Math.max(0, Math.abs(v.speed) - 3) * 0.11);
    if (s.turbo && v.speed > s.max) { // turbo: limit the turn rate, from what it is at the normal top speed down to 1.5 rad/s
      const usual = s.max / s.base * Math.tan(s.steer / (1 + (s.max - 3) * 0.11)), t = Math.min(1, (v.speed - s.max) / (s.turbo - s.max));
      lock = Math.min(lock, Math.atan((usual + (1.5 - usual) * t) * s.base / v.speed));
    }
    v.steer += (i.x * lock - v.steer) * Math.min(1, dt * (boat ? 2.5 : 8));
    if (s.turbo && v.speed > s.max) v.steer = Math.max(-lock, Math.min(lock, v.steer));
    v.h += v.speed / s.base * Math.tan(v.steer) * dt;
    // a boat can still turn slowly while nearly stopped, so it never gets stuck against a wall
    if (boat && Math.abs(v.speed) < 0.8) v.h += i.x * 0.45 * dt;
    // collision is a position test: move in steps of at most half the radius, so nothing passes through a wall
    const steps = Math.max(1, Math.ceil(Math.abs(v.speed) * dt / (s.r * 0.5))), h = dt / steps;
    let hit = false;
    for (let n = 0; n < steps; n++) {
      let x = v.x + fx(v.h) * v.speed * h, z = v.z + fz(v.h) * v.speed * h;
      const c = q.resolveCapsule(x, z, v.h, s.half, s.r, boat ? MASK.BOAT : MASK.LAND, this.capsule ??= {}, this.y);
      if (c.hit) {
        const head = Math.abs(c.nx * fx(v.h) + c.nz * fz(v.h));
        x = c.x; z = c.z; v.h += c.turn;
        if (!hit) { hit = true; v.speed *= 1 - Math.min(0.9, head * (boat ? 0.25 : 0.5)); }
      }
      if (!boat) for (let e = -1; e <= 1; e += 2) { const o = e * s.half, p = push(x + fx(v.h) * o, z + fz(v.h) * o, s.r, this.y); if (p) { x += p[0]; z += p[1]; v.speed *= 0.93; } }
      if (!q.isLoaded(x, z) && q.inBounds(x, z, 2)) { v.speed = 0; break; }
      const ok = boat ? q.isBoatWater(x, z) && (!lowDeck(q, x, z) || lowDeck(q, v.x, v.z)) : q.inBounds(x, z, 2) && q.surfaceId(x, z, this.y) !== SURFACE.WATER;
      if (!ok) { v.speed *= -0.2; break; }
      v.x = x; v.z = z;
    }
    this.x = v.x; this.z = v.z; this.h = v.h; this.speed = v.speed; if (boat) this.y = this.level(v.x, v.z); else this.settle(dt, q.groundHeight(v.x, v.z, this.y)); v.y = this.y;
  },

  // ---- going somewhere else at once (from the map, or by others)
  /** Goes to any place in the city: loads it when needed behind a friendly screen, then puts the player on a safe spot. y = height, default the highest level there. False outside the city.
   *  doel = { x, z, kind, top?, name? }: came to look at that, so in front of it and facing it. When x,z is another place than doel, he stands there. */
  teleport(x, z, y, doel) {
    if (!this.q.inBounds(x, z, 2)) return false; const w = this.engine.world;
    this.tp = { x, z, y, doel, r: doel ? FAR : REACH, t: 0, tries: 0 }; this.speed = 0; if (this.vehicle) this.vehicle.speed = 0;
    if (!w.ringReady(this.tp.r, x, z)) { const a = w.city.at(x, z); loading.show(a.neighbourhood ? `Naar ${a.neighbourhood}` : 'Even onderweg…', a.district && a.district !== a.neighbourhood ? a.district : 'Den Bosch laden…'); w.jump(x, z); this.veil = 0.01; }
    return true;
  },
  arrive(dt) {
    const t = this.tp, q = this.q, w = this.engine.world; t.t += dt; if (this.veil) loading.progress(w.progress(t.r, t.x, t.z) * 0.9);
    if (!w.ringReady(t.r, t.x, t.z)) { if (t.t > 8 && !t.told) { t.told = true; loading.line('Het duurt wat langer dan normaal. Is er nog internet?'); } if (t.t > 40) { this.tp = null; this.veil = 0; loading.hide(); w.jump(this.x, this.z); this.say('Laden mislukt. Probeer het nog eens.'); } return; }
    // open boat water: into the boat (a street over a tunnel is just a street); who came to look at a ship or a water gate stands on the bank
    if (!t.doel && q.surfaceId(t.x, t.z, t.y ?? Infinity) === SURFACE.WATER && q.isBoatWater(t.x, t.z) && this.moor(t.x, t.z)) return this.arrived();
    const type = this.vehicle && this.vehicle.type !== 'boat' ? this.vehicle.type : null, spec = type && SPECS[type];
    const t0 = performance.now(), spot = this.spot(t.x, t.z, spec, t.y, t.doel); this.zoektijd = performance.now() - t0; // ms, for tools/stad/aankomst.mjs
    if (!spot) { // nothing open nearby (deep inside a block, or wide water): go to the nearest street instead
      const n = q.net.nearest(t.x, t.z, 7, 600), s = n ?? q.nearestSpawn('bicycle', t.x, t.z);
      if (s && t.tries++ < 2) { t.x = s.x; t.z = s.z; t.y = undefined; t.t = 0; w.jump(t.x, t.z); return; }
      this.tp = null; this.veil = 0; loading.hide(); this.say('Daar is geen plek om te staan.'); return;
    }
    if (type) { const v = this.vehicle; v.x = spot.x; v.z = spot.z; v.h = spot.h; v.y = spot.y; v.speed = 0; this.enter(v); this.draw(v); }
    else { if (this.vehicle) { this.vehicle.speed = 0; this.vehicle = null; } this.place(spot.x, spot.z, spot.h, spot.y); }
    this.arrived(spot.kijk);
  },
  /** kijk = direction in which there is something to see: the camera hangs lower there, so that it looks up along the building instead of down at the paving. */
  arrived(kijk) {
    const name = this.tp?.doel?.name; this.tp = null; this.camReady = false; this.camPitch = 0; this.lookIdle = 9; if (this.laag = kijk !== undefined) { this.camYaw = kijk; this.camPitch = LAAG; }
    this.say(`Naar ${name || (this.vehicle?.type === 'boat' && this.q.waterName(this.x, this.z)) || this.q.streetName(this.x, this.z) || this.engine.world.city?.at(this.x, this.z).neighbourhood || 'Den Bosch'}`);
  },
  /** Puts the player in the boat at the nearest place where it fits. */
  moor(x, z) {
    const q = this.q, v = this.vehicles.boat, s = v.spec; let h = v.h, best = 1e9;
    for (const r of q.boatRoutes) for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], d = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z); if (d < best) { best = d; h = Math.atan2(b[0] - a[0], a[1] - b[1]); } }
    for (let d = 0; d <= 10; d += 0.5) for (let k = 0, n = d ? Math.ceil(d * 8) : 1; k < n; k++) {
      const px = x + Math.cos(k / n * Math.PI * 2) * d, pz = z + Math.sin(k / n * Math.PI * 2) * d;
      if (!q.isBoatWater(px, pz) || !q.isBoatWater(px + fx(h) * s.half, pz + fz(h) * s.half) || !q.isBoatWater(px - fx(h) * s.half, pz - fz(h) * s.half) || q.resolveCapsule(px, pz, h, s.half, s.r, MASK.BOAT).hit) continue;
      this.leave(); v.x = px; v.z = pz; v.h = h; v.speed = 0; this.enter(v); this.y = this.py = q.waterLevel(px, pz) ?? this.y; this.draw(v);
      return true;
    }
    return false;
  },
  /** How a vehicle fits at a place: { h, c } = heading and what is wrong with it in metres (no room to drive off, a wall where the camera has to be), or null. h: direction of the street, tried first. */
  inpassen(spec, x, z, y, h) {
    let best = null; const q = this.q;
    for (let t = 0; t < 8; t++) {
      const a = h + t * Math.PI / 4, ok = (d) => { const u = x + fx(a) * d, v = z + fz(a) * d; return Math.abs(q.groundHeight(u, v, y) - y) < 0.8 && this.free(u, v, spec.r, y); };
      if (q.resolveCapsule(x, z, a, spec.half, spec.r, MASK.LAND, this.probe ??= {}, y).hit || !ok(0) || !ok(spec.half) || !ok(-spec.half)) continue;
      const c = ([2.5, 5, 7.5].every((d) => ok(spec.half + d)) ? 0 : 8) + (achter(q, x, z, y, a, spec.cam * this.zoom, spec.up * this.zoom) < 1 ? 5 : 0); if (!best || c < best.c) best = { h: a, c }; if (!c) break;
    }
    return best;
  },
  /** Nearest free spot to x,z that can be reached on foot from a street, so never a closed yard. spec: room for that vehicle. y: height, default the highest level there.
   *  doel: what he came to look at (see teleport). Returns { x, z, y, h, kijk? }. */
  spot(x, z, spec, y, doel) {
    const look = doel && Math.hypot(doel.x - x, doel.z - z) < 1, reach = look ? FAR : REACH, grid = look ? WIDE : GRID;
    const q = this.q, R = Math.ceil(reach / grid), W = R * 2 + 1, seen = new Uint8Array(W * W), want = Math.min(y ?? Infinity, q.groundHeight(x, z, Infinity)), K = [], H = [], Y = [];
    const add = (i, j, h, from) => { // from = the height we come from: only steps, no jumps between levels
      if (i < 0 || j < 0 || i >= W || j >= W) return; const k = j * W + i; if (seen[k] === 3) return; const px = x + (i - R) * grid, pz = z + (j - R) * grid, low = q.groundHeight(px, pz), g = from === undefined ? low : q.groundHeight(px, pz, from); if (from !== undefined && Math.abs(g - from) > 0.8) return;
      const bit = g > low + 1.5 ? 2 : 1; if (seen[k] & bit) return; seen[k] |= bit; if (q.inBounds(px, pz, 2) && this.free(px, pz, 0.35, g)) { K.push(k); H.push(h); Y.push(g); }
    };
    for (const e of q.net.near(x, z, reach)) for (let s = 0; s + 1 < e.pts.length; s++) { // seeds: the streets
      const a = e.pts[s], b = e.pts[s + 1];
      if (Math.min(a[0], b[0]) > x + reach || Math.max(a[0], b[0]) < x - reach || Math.min(a[1], b[1]) > z + reach || Math.max(a[1], b[1]) < z - reach) continue;
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / grid) || 1, h = Math.atan2(b[0] - a[0], a[1] - b[1]);
      for (let m = 0; m <= n; m++) add(Math.round((a[0] + (b[0] - a[0]) * m / n - x) / grid) + R, Math.round((a[1] + (b[1] - a[1]) * m / n - z) / grid) + R, h, a.length > 2 && b.length > 2 ? a[2] + (b[2] - a[2]) * m / n : undefined);
    }
    for (let n = 0; n < K.length; n++) { const k = K[n], i = k % W, j = (k - i) / W; add(i + 1, j, H[n], Y[n]); add(i - 1, j, H[n], Y[n]); add(i, j + 1, H[n], Y[n]); add(i, j - 1, H[n], Y[n]); }
    const cam = { dist: (spec ? spec.cam : 4.6) * this.zoom, up: (spec ? spec.up : 2.3) * this.zoom };
    if (look) {
      const open = K.map((k, n) => { const i = k % W, j = (k - i) / W; return { x: x + (i - R) * grid, z: z + (j - R) * grid, y: Y[n], h: H[n], grof: i % 2 === 0 && j % 2 === 0 }; });
      const s = kijkplek(q, open, doel, { dist: cam.dist, up: cam.up + LAAG * cam.dist }, spec && ((px, pz, g, h) => this.inpassen(spec, px, pz, g, h))); if (s) return s;
    }
    // the nearest first; the wrong level, the middle of the road (on foot) or a corner without room for the camera only when there is nothing else
    const cost = K.map((k, n) => { const i = k % W - R, j = Math.floor(k / W) - R; return Math.hypot(i, j) * grid + (Math.abs(Y[n] - want) > 2 ? 60 : 0); });
    const order = K.map((_, n) => n).sort((a, b) => cost[a] - cost[b]); let best = null, bc = 1e9, tried = 0, looked = 0;
    for (const n of order) {
      if (cost[n] >= bc || (best && ++tried > (spec ? 600 : 4000))) break; const k = K[n], px = x + (k % W - R) * grid, pz = z + (Math.floor(k / W) - R) * grid, h = H[n], g = Y[n];
      if (spec) { const f = this.inpassen(spec, px, pz, g, h); if (f && cost[n] + f.c < bc) { bc = cost[n] + f.c; best = { x: px, z: pz, y: g, h: f.h }; } continue; } // room to drive off is worth 8 m
      let c = cost[n] + (q.surfaceId(px, pz, g) === SURFACE.ROAD ? 12 : 0); if (c >= bc) continue;
      if (++looked > 250 || ![0, 4, 1, 7, 3, 5, 2, 6].some((t) => achter(q, px, pz, g, h + t * Math.PI / 4, cam.dist, cam.up) === 1)) c += 6; if (c < bc) { bc = c; best = { x: px, z: pz, y: g, h }; }
    }
    if (best && !spec) { // on foot: look along the street, but not at a wall and not with a wall behind him: the direction with the most room (up to 8 m)
      const room = (a) => { let d = 1; while (d < 9 && this.free(best.x + fx(a) * d, best.z + fz(a) * d, 0.35, best.y)) d++; return d + 10 * achter(q, best.x, best.z, best.y, a, cam.dist, cam.up); }; let most = 0, to = best.h;
      for (const t of [0, 4, 1, 7, 3, 5, 2, 6]) { const a = best.h + t * Math.PI / 4, r = room(a); if (r > most) { most = r; to = a; } } best.h = to;
    }
    if (best && doel) { const a = Math.atan2(doel.x - best.x, best.z - doel.z); if (achter(q, best.x, best.z, best.y, a, cam.dist, cam.up) > 0.6) { best.kijk = a; if (!spec) best.h = a; } }
    return best;
  },

  // ---- drawing
  /** How a vehicle stands on the road or the water, for verkeer/eigen.js: pitch along the slope, lean in a bend. zicht = that part of the city is there. */
  draw(v, x = v.x, z = v.z, h = v.h, y) {
    const boat = v.type === 'boat', q = this.q, p = v.pose ??= { zicht: false, x: 0, y: 0, z: 0, h: 0, helling: 0, rol: 0 };
    p.zicht = q.hasTile(x, z); if (!p.zicht) return;
    p.x = x; p.z = z; p.h = h; p.y = y ?? (boat ? q.waterLevel(x, z) ?? 0 : q.groundHeight(x, z, v.y)); p.helling = 0;
    if (!boat) { const d = v.spec.base / 2; p.helling = Math.atan2(q.groundHeight(x + fx(h) * d, z + fz(h) * d, p.y) - q.groundHeight(x - fx(h) * d, z - fz(h) * d, p.y), v.spec.base); if (Math.abs(p.helling) > 0.6) p.helling = 0; }
    p.rol = v.type === 'bicycle' || v.type === 'scooter' || v.type === 'fatbike' ? -v.steer * Math.min(1, Math.abs(v.speed) / 8) * 0.6 : 0;
  },
  update(dt, alpha) {
    // paused (map or settings) or on the way somewhere: drop the gameplay keys
    if (this.engine.paused || this.tp || this.veil) { input.take('use'); input.take('reset'); input.take('zoom'); input.take('nextVehicle'); input.take('prevVehicle'); for (const t of VEHICLE_TYPES) input.take(t); }
    if (input.take('use')) { if (this.vehicle) this.exit(); else { const v = this.near(); if (v) this.enter(v); } }
    for (const t of VEHICLE_TYPES) if (input.take(t)) this.summon(t);
    const cycle = (input.take('nextVehicle') ? 1 : 0) - (input.take('prevVehicle') ? 1 : 0);
    if (cycle) { const i = this.vehicle ? VEHICLE_TYPES.indexOf(this.vehicle.type) : cycle > 0 ? -1 : 0; this.summon(VEHICLE_TYPES[(i + cycle + VEHICLE_TYPES.length) % VEHICLE_TYPES.length]); }
    if (input.take('reset')) this.opnieuw();
    if (input.take('zoom')) this.zoom = this.zoom >= 1.7 ? 0.7 : this.zoom + 0.5;

    if (this.tp) { this.engine.world.setFocus(this.tp.x, this.tp.z); this.arrive(dt); }
    else if (this.veil) { this.veil += dt; if (this.engine.world.viewReady(this.x, this.z) || this.veil > 6) { this.veil = 0; loading.hide(); } else loading.progress(0.95); }
    const x = this.px + (this.x - this.px) * alpha, y = this.py + (this.y - this.py) * alpha, z = this.pz + (this.z - this.pz) * alpha, h = lerpAngle(this.ph, this.h, alpha);
    const w = this.view ??= {}; this.diep += ((!this.vehicle && this.nat ? 1.15 : 0) - this.diep) * Math.min(1, dt * 7); w.x = x; w.y = y - this.diep; w.z = z; w.h = h; // in the water up to the shoulders
    if (!this.tp) this.engine.world.setFocus(x, z);
    const v = this.vehicle;
    if (v) this.draw(v, x, z, h, y);
    if ((this.parkT = (this.parkT ?? 0) - dt) < 0) { this.parkT = 1; for (const o of Object.values(this.vehicles)) if (o !== v) this.draw(o); } // others: seen only where the city is loaded
    this.cast(v, x, y, z, h);
    const n = !v && this.near();
    this.prompt = n ? `Instappen: ${n.spec.label}` : v && Math.abs(v.speed) < 1 ? 'Uitstappen' : '';
    if (this.messageT > 0 && (this.messageT -= dt) <= 0) this.message = '';
    if (input.modal) input.drag.x = input.drag.y = 0; // the map is open: the camera stays put
    else this.updateCamera(dt, x, y, z, h);
  },
  /** Where (0 to 1) the line from x,z to tx,tz comes above the player's own parked car; 1 = nowhere. */
  langsAuto(x, z, tx, tz, y) {
    const a = this.vehicles.car; if (!a || a === this.vehicle || Math.hypot(a.x - x, a.z - z) > 9 || Math.abs((a.y ?? y) - y) > 2) return 1;
    const s = fx(a.h), c = -fz(a.h), px = x - a.x, pz = z - a.z, ex = tx - x, ez = tz - z; let from = 0, to = 1;
    for (const [p, d, m] of [[px * s - pz * c, ex * s - ez * c, AUTO.l], [px * c + pz * s, ex * c + ez * s, AUTO.b]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p) > m) return 1; continue; } const u = (-m - p) / d, w = (m - p) / d; from = Math.max(from, Math.min(u, w)); to = Math.min(to, Math.max(u, w)); }
    return from < to ? from : 1;
  },
  /** Where the soft shadow under the feet or the vehicle lies: on the ground of the level where the player is. k = weaker when the player falls. */
  cast(v, x, y, z) { const s = this.shadow; s.visible = v?.type !== 'boat' && !(this.nat && !v); if (!s.visible) return; s.y = this.q.groundHeight(x, z, y); s.k = 1 - Math.min(0.7, Math.max(0, y - s.y) / 12); },
  updateCamera(dt, x, y, z, h) {
    const i = input.state, q = this.q, v = this.vehicle, cam = this.engine.camera, boat = v?.type === 'boat';
    const dx = input.drag.x, dy = input.drag.y; input.drag.x = input.drag.y = 0;
    this.camYaw += dx * 0.006 + i.lookX * dt * 2.6;
    this.camPitch = Math.max(-0.5, Math.min(0.9, this.camPitch + dy * 0.004 + i.lookY * dt * 1.6));
    this.lookIdle = dx || dy || i.lookX || i.lookY ? 0 : this.lookIdle + dt;
    if (v && this.lookIdle > 1.2 && Math.abs(v.speed) > 0.6) { this.camYaw = lerpAngle(this.camYaw, v.speed < -1.5 ? h + Math.PI : h, Math.min(1, dt * 3)); this.camPitch *= Math.exp(-dt); }
    else if (this.laag && !v && (this.lookIdle < 1.2 || Math.hypot(i.x, i.y) > 0.1)) { if (this.lookIdle < 1.2 || Math.abs(this.camPitch *= Math.exp(-dt * 1.5)) < 0.01) this.laag = false; } // walks on: back to the ordinary height
    let covered = boat && q.isCovered(x, z), dist = (v ? v.spec.cam : 4.6) * this.zoom, up = (v ? v.spec.up : 2.3) * this.zoom + this.camPitch * dist;
    const eye = boat ? 1.0 : 1.45;
    // also stay low while the spot behind the boat is still under a street, or the camera ends up inside the paving
    if (boat && !covered) for (let k = 1; k <= 4 && !covered; k++) covered = q.isCovered(x - fx(this.camYaw) * dist * k / 4, z - fz(this.camYaw) * dist * k / 4);
    if (covered) { dist = Math.min(dist, 3.6); up = Math.min(1.7, q.headroom(x, z) - 0.2, q.headroom(x - fx(this.camYaw) * dist, z - fz(this.camYaw) * dist) - 0.2); }
    let tx = x - fx(this.camYaw) * dist, tz = z - fz(this.camYaw) * dist;
    // keep the camera out of walls
    const masker = boat ? MASK.BOAT : WALL.BUILDING, hoog = y + Math.max(0.6, up), zx = fz(this.camYaw) * 0.28, zz = -fx(this.camYaw) * 0.28; // also a hand's breadth beside it: a thin column right in front of the camera fills the picture
    const t = Math.min(q.raycast(x, z, tx, tz, masker, y + eye, hoog), q.raycast(x, z, tx + zx, tz + zz, masker, y + eye, hoog), q.raycast(x, z, tx - zx, tz - zz, masker, y + eye, hoog));
    // a post or a column in the last metre before the camera: stand in front of it. Further away it is thin enough to look past
    const s = Math.min(t, 1), p = Math.max(0, s - 1.1 / dist), e = boat ? 1 : q.raycast(x + (tx - x) * p, z + (tz - z) * p, x + (tx - x) * s, z + (tz - z) * s, WALL.PROP, y + eye, hoog), vrij = e < 1 ? p + (s - p) * e - 0.04 : t;
    if (vrij < 1) { const k = Math.max(0.12, vrij - 0.06); tx = x + (tx - x) * k; tz = z + (tz - z) * k; if (!covered) up += (1 - k) * 1.5; }
    let ty = boat && covered ? y + Math.max(0.6, up) : Math.max(y + (boat ? Math.max(0.6, up) : up), q.groundHeight(tx, tz, boat ? undefined : y + Math.max(0, up)) + 0.4); // a boat in the open: above the bank behind it
    // your own parked car between the head and the camera: look over its roof instead of into it
    if (!v) { const f = this.langsAuto(x, z, tx, tz, y); if (f < 1) ty = Math.max(ty, Math.min(y + 4.6, y + eye + (AUTO.h + 0.3 - eye) / Math.max(f, 0.05)), y + AUTO.h + 1.1); }
    // below a deck, a canopy or a passage: the line from the head to the camera has to stay under it
    for (let k = 1; k <= 4; k++) { const f = k / 4, c = q.roof(x + (tx - x) * f, z + (tz - z) * f, y) - 0.3; if (c < y + eye + (ty - y - eye) * f) ty = Math.max(y + 0.5, y + eye + (c - y - eye) / f); }
    const smooth = this.camReady ? 1 - Math.exp(-dt * 14) : 1; this.camReady = true;
    cam.position.x += (tx - cam.position.x) * smooth; cam.position.y += (ty - cam.position.y) * smooth; cam.position.z += (tz - cam.position.z) * smooth;
    cam.lookAt(x, y + eye, z);
  },
};
