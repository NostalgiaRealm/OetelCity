// One bus or train near the player. It drives its trip (dienst.js) on a clock of its own, `tau`, that normally equals the clock of the city. When something is in the way that clock runs slower or stands still,
// afterwards it runs a little faster (shorter stops, 12 % more speed) until the vehicle is on time again. So a vehicle can be late but never lost, and never early.
import * as THREE from 'three';
import { wrap } from './pad.js';

const OP = 1.3, REM = 1.7, HARD = 5, MARGE = 2.4, HALF = 1.275; // m/s2 to speed up, to brake calmly, to brake hard; m that stay free in front; half width of a bus
const F = {}, H = {}, P = {}, V = new THREE.Vector3(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, fx = Math.sin, fz = (h) => -Math.cos(h);

export class Wagen {
  constructor(D, r, t, world) {
    this.D = D; this.world = world; this.r = r; this.id = r.wagen; this.tau = t; this.st = {}; D.stand(r, t, this.st); this.trein = D.lijnen[D.pat[D.tP[r.i]].line].kind === 'trein'; this.type = D.soort(r); this.voor = this.trein ? 0 : D.meta.soorten[this.type]?.voor ?? 2.7;
    this.v = this.st.v; this.acc = 0; this.vrij = Infinity; this.vo = 0; this.wie = null; this.negeer = this.stopt = null; this.negeerT = 0; this.vast = 0; // vrij = free road in front (m), wie = what is there, vo = how fast that drives away from us, vast = seconds that it has been standing still for that
    this.deur = 0; this.km = 0; this.om = false; this.weg = false; this.sf = NaN; this.R = []; this.lijf = []; this.x = this.z = this.y = this.h = 0; this.mx = this.mz = 0; this.half = 6; this.rec = D.record(r, this.st, t); this.recT = 0; this.model = null; this.kijkT = Math.random() * .1; this.wachtT = 0; this.d = 0; this.lod = -1; this.steer = 0;
  }
  /** Seconds behind the timetable. */
  get laat() { return this.world.ov.t - this.tau; }

  // ---- time
  stap(t, dt) {
    for (let k = Math.max(1, Math.ceil(dt / .1)), i = 0; i < k; i++) { this._stap(t, dt / k); if (this.weg) return; }
    if ((this.recT -= dt) < 0) { this.recT = .5; this.rec = this.D.record(this.r, this.st, this.tau); this.rec.delay = Math.max(0, Math.round(t - this.tau)); }
  }
  _stap(t, dt) {
    const st = this.st, D = this.D, L = t - this.tau, was = this.v; let rho = L > .3 ? st.staat ? 1.8 : 1.12 : 1;
    if (st.staat) { this.v = 0; if (st.dicht < 1.2 && (this.vrij < MARGE + 1 || this.wachtT > 0)) rho = 0; if (this.wachtT > 0) this.wachtT -= dt; } // the driver looks whether the road is free, and waits a moment for whoever comes running
    else { const vo = this.wie instanceof Wagen ? this.vo : 0, v = clamp(Math.min(st.v * rho, Math.sqrt(vo * vo * .9 + 2 * REM * Math.max(0, this.vrij - MARGE - vo * .5))), was - HARD * dt, Math.max(st.v < 1 ? st.v * rho : 0, was + OP * dt)); this.v = v; rho = st.v > .05 ? Math.min(rho, v / st.v) : this.vrij < MARGE ? 0 : rho; this.vrij -= (v - vo) * dt; }
    this.acc += ((this.v - was) / dt - this.acc) * Math.min(1, dt * 6); this.km += this.v * dt; this.vast = !st.staat && this.v < .15 ? this.vast + dt : 0;
    this.tau = Math.min(t, this.tau + rho * dt); if (D.stand(this.r, this.tau, st)) return;
    const n = this.r.volgende; if (this.tau < this.r.tot) return; if (!n) { this.weg = true; return; } D.grens(n); if (this.tau < n.van) return; // the same vehicle goes on with its next trip
    const P = D.planVan(this.r), Q = D.planVan(n); if (this.trein) { if (P.weg && Q.weg && P.weg.zuid !== Q.weg.zuid) this.om = !this.om; } else this.sf -= P.S[P.n - 1]; this.r = n; if (!D.stand(n, this.tau, st)) { this.weg = true; return; } this.recT = 0;
  }

  // ---- place
  grond(x, z, h) { const q = this.world.query; if (!q.hasTile(x, z)) return h; const g = q.groundHeight(x, z, h + 1); return Math.abs(g - h) < 1.5 ? g : h; }
  plaats(dt) { if (this.trein) this._trein(); else this._bus(dt); }
  _bus(dt) {
    const D = this.D, B = this.model?.bodies, sf = this.st.s - this.voor, R = this.R; let ds = sf - this.sf, nieuw = false; D.plek(this.r, this.st.s, P); this.x = P.x; this.z = P.z; if (!B) { this.h = P.a; this.y = P.h; this.mx = P.x - fx(P.a) * 6; this.mz = P.z - fz(P.a) * 6; return; }
    if (!(ds > -.02 && ds < 40)) { nieuw = true; this.sf = sf - 26; ds = 26; let s = this.sf; B.forEach((b, i) => { s -= b.axles[1] - b.axles[0]; const p = D.plek(this.r, s, {}); R[i] = { x: p.x, z: p.z, y: p.h, h: p.a }; s += i ? 0 : b.axles[1] - (B[1]?.hinge ?? 0); }); }
    const n = Math.max(1, Math.ceil(ds / .7)); let hx = 0, hz = 0;
    for (let i = 1; i <= n; i++) { D.plek(this.r, this.sf + ds * i / n, F); hx = F.x; hz = F.z; for (let k = 0; k < B.length; k++) { const b = B[k], q = R[k], l = b.axles[1] - b.axles[0], dx = hx - q.x, dz = hz - q.z, d = Math.hypot(dx, dz) || 1; q.x = hx - dx / d * l; q.z = hz - dz / d * l; q.h = Math.atan2(dx, -dz); if (k + 1 < B.length) { const u = B[k + 1].hinge - b.axles[0]; hx -= dx / d * u; hz -= dz / d * u; } } } // every rear axle is pulled along, like real wheels
    this.sf = sf; const k = nieuw ? 1 : Math.min(1, dt * 12); let yv = this.grond(F.x, F.z, F.h); yv = this.yv = nieuw ? yv : this.yv + (yv - this.yv) * k; let vx = F.x, vz = F.z; this.h = R[0].h; this.steer = clamp(wrap(F.a - R[0].h) * 1.2, -.8, .8);
    for (let i = 0; i < B.length; i++) {
      const b = B[i], q = R[i], [a0, a1] = b.axles, l = a1 - a0, s = fx(q.h), c = fz(q.h), g = this.grond(q.x, q.z, F.h); q.y += (g - q.y) * k; const x = vx + s * a0, z = vz + c * a0, y = yv + (q.y - yv) * -a0 / l, o = b.obj; o.position.set(x, y, z); o.rotation.set(Math.atan2(yv - q.y, l), -q.h, 0, 'YXZ');
      const w = this.lijf[i] ??= {}; w.x = x; w.z = z; w.y = y; w.h = q.h; w.half = b.length / 2; w.breed = HALF; if (!i) { this.y = y; this.mx = x; this.mz = z; } const n1 = B[i + 1]; if (n1) { vx = x - s * n1.hinge; vz = z - c * n1.hinge; yv = y + (yv - q.y) / l * -n1.hinge; }
    }
  }
  _trein() {
    const D = this.D, m = this.model, s = this.st.s; D.plek(this.r, s, P); this.x = P.x; this.z = P.z; this.h = P.a; this.y = P.h; if (!m) { this.mx = P.x; this.mz = P.z; return; } this.punt ??= (q, o) => { D.plek(this.r, q, H); o.x = H.x; o.y = H.h; o.z = H.z; };
    if (s !== this.sf || this.om !== this.wasOm) { m.plaats(this.punt, this.om ? s - m.lengte : s, this.om ? -1 : 1); this.sf = s; this.wasOm = this.om; m.cars.forEach((c, i) => { const w = this.lijf[i] ??= {}, g = c.group; V.set(0, 0, -1).applyQuaternion(g.quaternion); w.x = g.position.x; w.z = g.position.z; w.y = g.position.y; w.h = Math.atan2(V.x, -V.z); w.half = c.length / 2; w.breed = 1.42; }); D.plek(this.r, s - m.lengte / 2, P); this.mx = P.x; this.mz = P.z; this.half = m.lengte / 2; }
  }

  // ---- what is in the way
  /** Looks along its own path. lijst = the other vehicles, S = the player {x, z, y, r} or null, dicht = closed level crossings [{x, z, stop}]. */
  zoek(lijst, S, dicht, t) {
    const T = this.trein, D = this.D, st = this.st, ver = T ? Math.min(420, 30 + this.v ** 2 / 2) : Math.min(70, 9 + this.v ** 2 / 2.4), C = []; let vrij = Infinity, wie = null; this.vrij = Infinity; this.wie = null;
    if (!T) for (const o of lijst) if (o !== this && !o.trein && !(this.negeer === o && t < this.negeerT) && o.lijf.length && Math.hypot(o.mx - this.x, o.mz - this.z) < ver + o.half + 6) C.push(o);
    const p = S && Math.hypot(S.x - this.x, S.z - this.z) < ver + 5 ? S : null, X = T ? [] : dicht.filter((c) => Math.hypot(c.x - this.x, c.z - this.z) < ver + 12); let vo = 0; if (this.stopt && !this.stopt.dicht) this.stopt = null;
    if (!C.length && !p && !X.length) return; const stap = T ? 3 : 1.4, eind = D.planVan(this.r).S.at(-1);
    for (let d = .6; d <= ver && !wie; d += stap) {
      if (!T && st.s + d > eind + 2) break; if (!D.plek(this.r, st.s + d, P)) break;
      if (p && Math.abs(p.y - P.h) < 3 && Math.hypot(p.x - P.x, p.z - P.z) < (T ? 1.6 : HALF + .12) + p.r) { wie = p; vrij = d; break; }
      for (const c of X) for (const b of c.stop) { // stops before the barrier, unless the lights turned red too late to brake; who has begun to stop keeps standing until it opens
        const dx = b.x - P.x, dz = b.z - P.z, l = dx * fx(b.h) + dz * fz(b.h); if (Math.abs(l) > .8 || Math.abs(dx * Math.cos(b.h) + dz * Math.sin(b.h)) > 8 || Math.cos(P.a - b.h) < .5 || (wie === c && vrij < d + l)) continue;
        if (this.stopt === c || this.v < 1 || this.v ** 2 < 8 * (d - MARGE)) { wie = this.stopt = c; vrij = Math.max(0, d + l); }
      }
      for (const o of C) { for (const b of o.lijf) { const dx = P.x - b.x, dz = P.z - b.z; if (Math.abs(b.y - P.h) > 3 || Math.cos(b.h - P.a) < -.35) continue; if (Math.abs(dx * fx(b.h) + dz * fz(b.h)) < b.half + .3 && Math.abs(dx * Math.cos(b.h) + dz * Math.sin(b.h)) < b.breed + HALF - .1) { wie = o; vrij = d; vo = o.v * Math.max(0, Math.cos(b.h - P.a)); break; } } if (wie) break; } // who comes the other way has a lane of his own
    }
    if (wie instanceof Wagen && ((wie.wie === this && wie.vast < this.vast && this.vast > 2) || this.vast > 40)) { this.negeer = wie; this.negeerT = t + 12; return; } // two that wait for each other: one of them goes
    this.vrij = vrij; this.wie = wie; this.vo = vo;
  }
  /** Pushes a circle {x, z, y} with radius r out of the vehicle. True when it touched. */
  duw(o, r) {
    let raak = false; for (const b of this.lijf) {
      const dx = o.x - b.x, dz = o.z - b.z; if (Math.abs(dx) + Math.abs(dz) > b.half * 1.5 + 4 || o.y > b.y + 3.2 || o.y < b.y - 1.6) continue; const s = fx(b.h), c = fz(b.h); let u = dx * s + dz * c, w = dx * -c + dz * s; const pu = b.half + r - Math.abs(u), pw = b.breed + r - Math.abs(w); if (pu <= 0 || pw <= 0) continue;
      if (pw < pu || this.v > 3) w += Math.sign(w || 1) * pw; else u += Math.sign(u || 1) * pu; o.x = b.x + s * u - c * w; o.z = b.z + c * u + s * w; raak = true;
    } return raak;
  }

  // ---- doors, lights, texts
  /** Middle of every door in world metres: cb(x, z, y (floor), side 'rechts' | 'links' seen from the driver, n). */
  deuren(cb) {
    const m = this.model; if (!m) return; let n = 0;
    if (this.trein) { for (const c of m.cars) for (const d of c.doors) for (const s of [1, -1]) { V.set(s * 1.4, .8, -d).applyQuaternion(c.group.quaternion).add(c.group.position); cb(V.x, V.z, V.y, (s > 0) !== this.om ? 'rechts' : 'links', n++, c, d, s); } return; }
    for (const d of m.doors) { const o = m.bodies[d.body].obj; V.set(d.x, .35, d.z).applyEuler(o.rotation).add(o.position); cb(V.x, V.z, V.y, d.side, n++, d); }
  }
  get open() { return this.deur > .85; }
  toon(dt, nacht) {
    const m = this.model, r = this.rec, st = this.st, wil = r.doorsOpen && st.staat ? 1 : 0; const was = this.deur; this.deur = clamp(this.deur + clamp(wil - this.deur, -dt / 1.7, dt / 1.5), 0, 1); if (was === 0 && this.deur > 0) this.world.ov.geluid('deur-open', this); if (was === 1 && this.deur < 1) this.world.ov.geluid('deur-dicht', this);
    if (!m) return; const tekst = `${r.line}|${r.destination}|${r.via}`, ver = this.d > 140; if (ver && (this.toonT = (this.toonT ?? 0) - dt) > 0 && was === this.deur) return; this.toonT = .2;
    if (this.trein) { const z = r.doorSide === 'rechts' !== this.om ? 'right' : 'left'; m.zet({ doors: { left: z === 'left' ? this.deur : 0, right: z === 'right' ? this.deur : 0 }, speed: this.v, richting: this.om ? -1 : 1, night: nacht, ...(tekst !== this.tekst && { destination: r.destination, series: r.line, via: r.via }) }); this.tekst = tekst; return; }
    if (tekst !== this.tekst) { this.tekst = tekst; m.label?.({ line: r.line, destination: r.destination, via: r.via }); } const lod = this.d < 60 ? 0 : this.d < 200 ? 1 : 2; if (lod !== this.lod) { this.lod = lod; m.detail?.(lod); }
    let blink = 0; if (!ver) { const P0 = this.D.planVan(this.r), eind = P0.S[st.k] - st.s; if (st.staat) blink = st.dicht < 5 && this.r.volgende !== undefined || st.dicht < 5 ? -1 : 0; else if (st.s - (P0.S[st.k - 1] ?? 0) < 9) blink = -1; else if (eind < 45) blink = 1; this.D.plek(this.r, st.s + 4, F); this.D.plek(this.r, st.s + 26, H); const bocht = wrap(H.a - F.a); if (!st.staat && Math.abs(bocht) > .6) blink = Math.sign(bocht); }
    const S = this.staat ??= {}; S.door = this.deur; S.side = 'rechts'; S.warn = this.deur > 0 && st.staat && st.dicht < 4.5; S.speed = this.v; S.dist = this.km; S.steer = this.steer; S.brake = this.v < .1 || this.acc < -.35; S.blink = blink; S.night = nacht; S.stop = st.staat; S.next = r.next[0]?.name ?? ''; S.inside = !!this.mee; m.set(S);
  }
}
