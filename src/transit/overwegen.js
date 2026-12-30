// Level crossings: when they close follows from the trains themselves (their way on the track and their own clock), so a late train closes them later. Places: ProRail, by way of tools/ov/spoor-route.mjs.
// Automatic half barriers in the Netherlands: red lights and bell first, about 5 s later the barriers go down, the train comes at the earliest some 20 s after the first light. The seconds below are chosen to look like that (assumption).
import * as THREE from 'three';
import { wanneer } from './pad.js';
import { addObstacle, removeObstacle } from '../game/obstacles.js';

const ROOD = 27, ZAKT = 21, DICHT = 12, NA = 2, OP = 6; // s before the head of the train: lights, barriers start to go down, are down; s after the tail: barriers start to rise, are up
export class Overwegen {
  constructor(D, world) { this.D = D; this.world = world; this.lijst = (D.spoor?.S.crossings ?? []).map((c) => ({ ...c, rood: false, boom: 0, dicht: false, tot: [], stop: (D.meta.bomen?.[c.id] ?? []).filter((b) => b[4] === 'weg').map((b) => ({ x: b[0], z: b[1], h: b[5] })) })); this.op = new Map(this.lijst.map((c) => [c.id, c])); this.dicht = []; this.T = 0; }
  stand(id) { return this.op.get(id) ?? null; }
  /** Passages [head, tail] in seconds after the start of a trip, per crossing on its way; kept in its plan. */
  _over(P) {
    if (P.over) return P.over; const W = P.weg, L = W?.lengte ?? 100; P.over = []; if (!W) return P.over; const tijd = (s) => { let k = 0; while (k < P.n - 2 && s > P.S[k + 1]) k++; if (s >= P.S[P.n - 1]) return 1e9; const R = P.R[k], st = W.stukken[k], pace = (P.A[k + 1] - P.D[k]) / R.T; return P.D[k] + wanneer(st, R, Math.max(0, s - P.S[k])) * pace; };
    for (const c of W.r.crossings) { const s = c.d - W.d[0], op = this.op.get(c.id); if (!op) continue; if (s < 0) { if (s > -L) P.over.push([op, -1e9, tijd(s + L)]); continue; } P.over.push([op, tijd(s), tijd(s + L)]); } return P.over;
  }
  update(t, dt) {
    if ((this.T -= dt) > 0) { for (const c of this.lijst) this._zet(c, t); this._teken(t); return; } this.T = 1; for (const c of this.lijst) c.tot.length = 0; const gezien = new Set(), f = (r) => { if (gezien.has(r) || !r.plan?.weg) return; gezien.add(r); const w = this.world.ov.wagens.get(r.wagen), laat = w && w.r === r ? t - w.tau : 0; for (const [c, a, b] of this._over(r.plan)) c.tot.push([r.t0 + a + laat, r.t0 + b + laat]); };
    this.D.onderweg(t, f); this.D.onderweg(t + 30, f); for (const c of this.lijst) this._zet(c, t); this.dicht = this.lijst.filter((c) => c.dicht);
  }
  /** Barriers, lights and crosses of the crossings near the player: posts measured by ProRail, barrier length and shape derived (tools/ov/overwegen.mjs). */
  _teken(t) {
    const f = this.world.focus; for (const c of this.lijst) {
      const B = this.D.meta.bomen?.[c.id]; if (!B?.length) continue; const d = Math.hypot(c.x - f.x, c.z - f.z), er = d < 420 && this.world.query.hasTile(c.x, c.z); if (er && !c.beeld) c.beeld = maak(this.world, c, B); else if (!er && c.beeld && d > 480) { c.beeld.weg(); c.beeld = null; }
      if (c.beeld) { const g = c.beeld; for (const b of g.bomen) b.rotation.z = (1 - c.boom) * 1.45; const k = c.rood ? Math.floor(t * 1.6) % 2 : -1; g.lamp[0].visible = k === 0; g.lamp[1].visible = k === 1; }
    }
  }
  _zet(c, t) { let boom = 0, rood = false; for (const [a, b] of c.tot) { if (t < a - ROOD || t > b + NA + OP) continue; if (t < b + NA) rood = true; boom = Math.max(boom, t < a ? Math.min(1, Math.max(0, (t - a + ZAKT) / (ZAKT - DICHT))) : t < b + NA ? 1 : 1 - (t - b - NA) / OP); } if (rood !== c.rood) this.world.ov.geluid(rood ? 'overweg-aan' : 'overweg-uit', c); c.rood = rood; c.boom = boom; c.dicht = rood || boom > .3; }
}

// ---- what it looks like: Dutch half barrier, red and white, two round red lamps that flash in turn, white cross with red tips. Shapes invented after the usual type
const ROODWIT = ['#d5281c', '#f4f3ee'], mats = {}; let boomvorm = null;
function delen() { const g = [], C = new THREE.Color(); return { doos(w, h, d, x, y, z, k, rz = 0) { const b = new THREE.BoxGeometry(w, h, d).toNonIndexed(); if (rz) b.rotateZ(rz); b.translate(x, y, z); this.bij(b, k); }, bij(b, k) { const n = b.attributes.position.count, a = new Float32Array(n * 3); C.set(k); for (let i = 0; i < n; i++) C.toArray(a, i * 3); b.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.push(b); }, klaar(M) { const n = g.reduce((s, b) => s + b.attributes.position.count, 0), o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const d = new Float32Array(n * 3); let i = 0; for (const b of g) { d.set((b.index ? b.toNonIndexed() : b).attributes[k].array, i); i += b.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(d, 3)); } if (M) o.applyMatrix4(M); return o; } }; }
function maak(world, c, B) {
  mats.vast ??= new THREE.MeshLambertMaterial({ vertexColors: true }); mats.lamp ??= new THREE.MeshBasicMaterial({ color: '#ff2413' }); const groep = new THREE.Group(), bomen = [], lamp = [[], []], weg = []; groep.position.set(c.x, 0, c.z); const M = new THREE.Matrix4(), stil = [], add = (l) => { const n = l.reduce((s, g) => s + g.attributes.position.count, 0), o = new THREE.BufferGeometry(); for (const k in l[0].attributes) { const d = new Float32Array(n * 3); let i = 0; for (const g of l) { d.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(d, 3)); } return o; };
  for (const [x, z, h, len, kind, rij] of B) {
    const y = world.query.groundHeight(x, z, c.y + 1.5), paal = new THREE.Group(); paal.position.set(x - c.x, y, z - c.z); paal.rotation.y = -rij; const zij = Math.sin(h - rij) < 0 ? -1 : 1; // local -z = the way the traffic goes, so whoever comes looks at +z; the barrier lies along +x or -x
    paal.updateMatrix(); M.copy(paal.matrix); const s = delen(); s.doos(.34, 1.05, .44, 0, .52, 0, '#8d9298'); s.doos(.12, 3.1, .12, -.3 * zij, 1.55, 0, '#c9ccce'); const k = kind === 'pad' ? .8 : 1; for (const r of [.62, -.62]) { s.doos(1.15 * k, .13, .03, -.3 * zij, 2.95, .09, '#f4f3ee', r); for (const e of [-1, 1]) s.doos(.2, .135, .032, -.3 * zij + Math.cos(r) * .5 * k * e, 2.95 + Math.sin(r) * .5 * k * e, .091, '#d5281c', r); } s.doos(.78, .36, .06, -.3 * zij, 2.25, .08, '#17191b'); stil.push(s.klaar(M));
    for (const e of [0, 1]) { const g = new THREE.CircleGeometry(.12, 14).toNonIndexed(); g.translate(-.3 * zij + (e ? .2 : -.2), 2.25, .115); g.applyMatrix4(M); lamp[e].push(g); }
    const b = delen(), n = Math.max(3, Math.round(len / .55)); for (let i = 0; i < n; i++) b.doos(len / n, .11, .05, (i + .5) * len / n + .2, 0, 0, ROODWIT[i % 2]); b.doos(.7, .2, .16, -.3, 0, 0, '#55595d'); const m = new THREE.Mesh(b.klaar(), mats.vast), as = new THREE.Group(); as.position.set(0, .98, .26); as.rotation.y = zij < 0 ? Math.PI : 0; as.add(m); paal.add(as); groep.add(paal); bomen.push(m); weg.push(addObstacle(x, z, .24, 'overweg', y));
  }
  const vast = new THREE.Mesh(add(stil), mats.vast), lampen = lamp.map((l) => { const m = new THREE.Mesh(add(l), mats.lamp); m.visible = false; groep.add(m); return m; }); groep.add(vast); world.scene.add(groep);
  return { bomen, lamp: lampen, weg() { groep.removeFromParent(); groep.traverse((o) => o.geometry?.dispose()); for (const o of weg) removeObstacle(o); } };
}
