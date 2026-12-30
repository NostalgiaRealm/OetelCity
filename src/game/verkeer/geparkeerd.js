// Parked cars. Two kinds of places:
//   bays      the measured parking bays of the city (places.parking, from the BGT), per loaded chunk
//   kerbs     streets of houses without bays where the measured asphalt is wide enough: one side, or both. What the cars take is taken off the asphalt in profiel.js, so that the traffic drives round them
// How full: by kind of place and hour (invented, after what is usual): home zones at night, offices by day, shops in the afternoon. The same bay gets the same car when you come back at that hour.
// Never near a junction, a zebra or a path that crosses, never on a cycle path; not along the kerb where a bus line runs. One draw call per detail level (world.pool), solid for the player through duw().
import * as THREE from 'three';
import { chunkKey, chunkI, chunkJ, chunkX, chunkZ } from '../../world/heights.js';
import { SURFACE as S } from '../../world/query.js';
import { make, INSTANCE, HEAD } from '../../world/materials.js';
import { player } from '../player.js';
import { poolStof, poolVorm } from './soep.js';
import { VOERTUIG } from './voertuigen.js';
import { SOORT, gewogen, metZaad } from './soorten.js';
import { plek } from './plek.js';
import { profiel } from './profiel.js';
import { zon } from './licht.js';
import { zebra } from './lichten.js';

const TOT = { high: [12, 58, 260, 1], medium: [0, 40, 170, .85], low: [0, 26, 100, .5] }; // closest, middle and simple shape up to so many metres; share of the cars
const KIND = ['mini', 'hatch', 'stat', 'suv', 'sedan', 'mpv', 'busje', 'pickup', 'taxi', 'brommob'], CEL = 8, BREED = 2.05, NIET = new Set([S.BUILDING, S.WATER, S.STAIRS, S.CYCLE]), RAND = new Set([S.PAVEMENT, S.PEDESTRIAN, S.GREEN]), o = {}, buurt = [];
const hash = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }, ck = (x, z) => (Math.floor(x / CEL) + 8192) * 32768 + Math.floor(z / CEL) + 8192, mix = (a, b, f) => a + (b - a) * f;

/** The share of the parking places that is taken at such a place, now. */
export function bezet(p) {
  const u = plek.uur, w = plek.week, dag = w > 0 && w < 6, op = (a, b, c, d) => Math.max(0, Math.min(1, (u - a) / (b - a), (d - u) / (d - c))), werk = dag ? op(7, 9, 16.3, 18.4) : op(9, 11, 15, 17) * .15;
  const thuis = .93 - .38 * werk - (dag ? 0 : .13 * op(11, 13, 16, 18)), winkel = .16 + .76 * Math.min(1, plek.nu('winkel')); let v = p.soort === 'kantoor' || p.soort === 'werk' ? .07 + .84 * werk : p.soort === 'polder' ? .4 : p.soort === 'centrum' ? Math.max(.62, winkel) : thuis;
  v = mix(v, winkel, p.winkel * .7); v = mix(v, .3 + .65 * (dag ? op(6, 8.5, 17, 20) : op(9, 12, 18, 22)), p.station * .8); v = mix(v, .35 + .57 * op(7, 9.5, 16, 20), p.zorg * .7); v = mix(v, .14 + .7 * (dag ? op(18, 19, 21.5, 23) : op(9, 11, 15, 17)), p.sport * .6); v = mix(v, .08 + .8 * (plek.schooldag ? op(7.7, 8.4, 15.6, 17) : 0), p.school * .4);
  return Math.max(.06, Math.min(.95, v));
}
const kies = (p, dwars) => { const s = p.soort, werk = s === 'werk'; return gewogen([15, 0, 27, 1, 22, 2, 18, 3, s === 'kantoor' ? 11 : 6, 4, 9, 5, (werk ? 13 : 3.5) * (dwars ? .5 : 1), 6, werk ? 2.5 : 1, 7, p.station ? 5 : .3, 8, .8, 9]); };

export class Geparkeerd {
  constructor(engine) {
    this.W = engine.world; this.q = engine.query; const n = this.n = TOT[engine.quality] ?? TOT.high; this.cel = new Map(); this.van = new Map(); this.vakken = new WeakMap(); this.rij = []; this.net = this.q.net; this.t = 0; this.aantal = 0;
    this.pool = this.W.pool({ name: 'parked', levels: [0, 1, 2].filter((d) => n[d] > 0).map((d) => { const l = KIND.map((k) => VOERTUIG[k].v[d]); return { geo: poolVorm(l), to: n[d], mat: poolStof(l) }; }) });
    const vlak = new THREE.BufferGeometry(); vlak.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); vlak.setIndex([0, 1, 2, 0, 2, 3]); // the soft dark spot under a car, as soep.schaduw
    this.vlek = this.W.pool({ name: 'parked shadow', order: 3, levels: [{ geo: vlak, to: Math.min(110, n[2]), mat: make({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: `${INSTANCE} varying vec2 vQ; varying float vD; ${HEAD} void main(){ vQ = position.xz; vec4 w = modelMatrix * vec4(place(position), 1.), v = viewMatrix * w; vD = length(v.xyz); gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vQ; varying float vD; ${HEAD} void main(){ vec2 q = max(abs(vQ) - .45, 0.) / .55; float a = .52 * (1. - smoothstep(0., 1., length(q))) * (1. - smoothstep(uFogR.x * .3, uFogR.x, vD)); if (a < .01) discard; gl_FragColor = vec4(0., 0., 0., a); }` }) }] });
    this.W.onChunk((what, i, j) => { const k = chunkKey(i, j); this._leeg(k); const at = this.rij.findIndex((r) => r[0] === k); if (at >= 0) this.rij.splice(at, 1); if (what === 'load') this.rij.push([k, i, j]); });
    profiel.na = (e, p) => this._langs(e, p); this.net.on((what, l) => { if (what === 'remove') for (const e of l) this._leeg(e); });
  }
  /** The streets where buses drive, from the paths of src/transit (dienst.js: pp = points of all legs, in centimetres): the buses there would brush the parked cars. */
  _buswegen(D) {
    const { pn, po, pd } = D.pp, G = this.bus = new Set(); let j = 0; for (let k = 0; k < pn.length; k++) { let x = po[2 * k] / 100, z = po[2 * k + 1] / 100; for (let i = 1; i < pn[k]; i++, j++) { const u = pd[2 * j] / 100, v = pd[2 * j + 1] / 100, n = Math.ceil(Math.hypot(u, v) / 6) || 1; if (n < 400) for (let a = 0; a <= n; a++) G.add(ck(x + u * a / n, z + v * a / n)); x += u; z += v; } }
    for (const e of [...this.van.keys()]) if (typeof e === 'object' && this._bus(e)) this._leeg(e);
  }
  _bus(e) { if (!this.bus) return false; let n = 0, m = 0; for (let t = 8; t < e.len - 6; t += 8) { this.net.at(e, t, o); n++; if ([[-4, -4], [4, -4], [-4, 4], [4, 4]].some(([a, b]) => this.bus.has(ck(o.x + a, o.z + b)))) m++; } return m > n * .3; }
  /** Every frame. */
  tick(dt) {
    if (!this.bus && this.W.ov?.D?.pp) try { this._buswegen(this.W.ov.D); } catch (e) { this.bus = new Set(); console.warn('no bus streets', e); }
    this.t += dt; if (Math.hypot(player.x - this.lx, player.z - this.lz) > 80 || this.lx === undefined) this.t = 0; this.lx = player.x; this.lz = player.z;
    for (let n = this.t < 3 ? 6 : 1; n > 0 && this.rij.length; n--) { const [k, i, j] = this.rij.shift(), x = chunkX(i), z = chunkZ(j); this._zet(k, this._vakken(i, j)); for (const e of this.net.near(x, z, 60, 4, buurt)) if (e.kind === 'residential') profiel.van(e); } // streets have to be measured before you can see them
  }
  /** The bays in a chunk: [x, z, heading, across the road?]. */
  _vakken(i, j) {
    const p = this.q.tiles.get(this.W.tileOf(i, j))?.places, uit = []; if (!p?.parking) return uit; let m = this.vakken.get(p);
    if (!m) { this.vakken.set(p, m = new Map()); const L = p.parking, naast = (a, b) => b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 3.7 && Math.abs(Math.sin(a[2] - b[2])) < .2; L.forEach((b, n) => { const k = chunkKey(chunkI(b[0]), chunkJ(b[1])), l = m.get(k), v = [b[0], b[1], b[2], naast(b, L[n - 1]) || naast(b, L[n + 1])]; if (l) l.push(v); else m.set(k, [v]); }); }
    const q = this.q; for (const [x, z, h, dwars] of m.get(chunkKey(i, j)) ?? []) {
      const pl = plek.bij(x, z), r = hash(x, z, 1); if (r > bezet(pl) * this.n[3]) continue; const y = q.groundHeight(x, z); if (NIET.has(q.surfaceId(x, z, y))) continue; if (this._bij(x, z, 2.05)) continue;
      const s = Math.sin(h), c = Math.cos(h); let a = h; if (dwars) { if (hash(x, z, 2) < .5) a += Math.PI; } else { const id = (f) => q.surfaceId(x + c * f, z + s * f, y); if (id(2.2) === S.ROAD && id(-2.2) !== S.ROAD) a += Math.PI; if (hash(x, z, 2) < .1) a += Math.PI; } // along the road: with the traffic, the road on the left
      const l = (hash(x, z, 3) - .5) * (dwars ? .35 : .7), b = (hash(x, z, 4) - .5) * .22; uit.push(this._auto(x + s * l + c * b, z - c * l + s * b, a + (hash(x, z, 5) - .5) * .05, y, pl, dwars));
    } return uit;
  }
  _auto(x, z, h, y, pl, dwars) { let n = 6; return metZaad(() => hash(x, z, n++), () => { const k = kies(pl, dwars), t = SOORT[KIND[k]]; return { x, z, h, y, k, kleur: t.kleur(), s: Math.sin(h), c: Math.cos(h), hl: t.l / 2, hw: t.b / 2 }; }); }
  /** Cars along the kerb of a street that has just been measured (p: see profiel.js). */
  _langs(e, p) {
    if (e.kind !== 'residential' || e.len < 36 || e.speed > 50 || e.rotonde || !p.stoep || this.van.has(e) || e.pts.some((v) => v.length > 2) || this._bus(e)) return; const net = this.net, q = this.q; net.at(e, e.len / 2, o); const pl = plek.bij(o.x, o.z); if (pl.soort === 'polder' || (this.t > 5 && Math.hypot(player.x - o.x, player.z - o.z) < 60)) return; // not while you look at it
    let vak = 0, n = 0; for (let t = 6; t < e.len; t += 9) { net.at(e, t, o); n++; if (this._vakBij(o.x, o.z, 12)) vak++; } if (vak > n * .2) return;
    const nodig = e.oneway ? 3.1 : 4.5, uit = [], vol = bezet(pl) * this.n[3], ruim = (t) => profiel.op(p, p.rijR, 1, 0, t) - profiel.op(p, p.rijL, 1, 0, t), bak = p.rijL.slice(), bakR = p.rijR.slice();
    net.at(e, e.len / 2, o); const kant = Math.cos(o.h) + Math.sin(o.h) * .3 > 0 ? 1 : -1; let mid = 0; for (let t = 10; t < e.len - 9; t += 6) mid += ruim(t) / Math.ceil((e.len - 19) / 6); const twee = mid > nodig + BREED * 2; if (mid < nodig + BREED) return;
    for (const s of twee ? [kant, -kant] : [kant]) {
      const A = s > 0 ? p.rijR : p.rijL; let van = NaN, tot = NaN; const staan = []; for (let t = 9 + hash(e.a.x, e.a.z, s) * 3; t < e.len - 9; t += 5.9) {
        if (Math.min(ruim(t - 3), ruim(t), ruim(t + 3)) < nodig + BREED * (twee ? 2 : 1) - .1) continue; const r = Math.min(Math.abs(profiel.op(p, A, 1, 0, t - 2)), Math.abs(profiel.op(p, A, 1, 0, t + 2))); net.at(e, t, o); const cx = Math.cos(o.h) * s, cz = Math.sin(o.h) * s, x = o.x + cx * (r - 1.08), z = o.z + cz * (r - 1.08), h = o.h, y = q.groundHeight(x, z);
        if (q.surfaceId(x, z, y) !== S.ROAD || !RAND.has(q.surfaceId(o.x + cx * (r + .9), o.z + cz * (r + .9), y)) || zebra(x, z, 9) || this._pad(x, z, h) || this._bij(x, z, 3)) continue; van = van === van ? Math.min(van, t) : t; tot = t; if (hash(x, z, 1) > vol) continue;
        staan.push(this._auto(x, z, h + (s < 0 && !e.oneway ? Math.PI : 0) + (hash(x, z, 2) - .5) * .04, y, pl, false));
      }
      if (staan.length < 2) continue; uit.push(...staan); const D = s > 0 ? bakR : bak; for (let i = 0; i < p.n; i++) { const t = i * p.stap, f = Math.max(0, Math.min(1, (t - van + 15) / 11, (tot + 15 - t) / 11)); D[i] -= s * BREED * f; }
    }
    if (uit.length) { p.rijL.set(bak); p.rijR.set(bakR); this._zet(e, uit); }
  }
  /** Does a foot or cycle path cross the road here? */
  _pad(x, z, h) { for (const f of this.net.near(x, z, 5.5, 3, buurt)) { if (f.flags & 4) continue; for (let i = 1; i < f.pts.length; i++) { const p = f.pts[i - 1], r = f.pts[i], dx = r[0] - p[0], dz = r[1] - p[1], L = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / L)); if (Math.hypot(p[0] + dx * u - x, p[1] + dz * u - z) < 5 && Math.abs(Math.sin(Math.atan2(dx, -dz) - h)) > .5) return true; } } return false; }
  _vakBij(x, z, r) { const p = this.q.tiles.get(this.W.tileOf(chunkI(x), chunkJ(z)))?.places; if (!p?.parking) return false; let m = this.vakken.get(p); if (!m) { this._vakken(chunkI(x), chunkJ(z)); m = this.vakken.get(p); } for (const dx of [-r, r]) for (const dz of [-r, r]) for (const b of m?.get(chunkKey(chunkI(x + dx), chunkJ(z + dz))) ?? []) if ((b[0] - x) ** 2 + (b[1] - z) ** 2 < r * r) return true; return false; }
  _bij(x, z, r) { for (const c of this.cel.get(ck(x, z)) ?? []) if (Math.hypot(c.x - x, c.z - z) < r) return true; return false; }
  _zet(key, l) {
    this._leeg(key); if (!l.length) return; this.van.set(key, l); this.aantal += l.length; const pk = typeof key === 'object' ? `e${key.id}` : key, W = this.W;
    for (const c of l) { c.cel = []; for (const dx of [-3, 3]) for (const dz of [-3, 3]) { const k = ck(c.x + dx, c.z + dz); if (c.cel.includes(k)) continue; c.cel.push(k); const m = this.cel.get(k); if (m) m.push(c); else this.cel.set(k, [c]); } }
    this.pool.set(pk, l.length, (i, u) => { const c = l[i]; u.x = c.x; u.y = c.y; u.z = c.z; u.rot = -c.h; u.data = c.k + zon(W, c.x, c.z) * .9; u.r = (c.kleur >> 16) / 255; u.g = (c.kleur >> 8 & 255) / 255; u.b = (c.kleur & 255) / 255; });
    this.vlek.set(pk, l.length, (i, u) => { const c = l[i]; u.x = c.x; u.y = c.y + .03; u.z = c.z; u.rot = -c.h; u.sx = c.hw + .28; u.sy = 1; u.sz = c.hl + .25; });
  }
  _leeg(key) { const l = this.van.get(key); if (!l) return; this.van.delete(key); this.aantal -= l.length; const pk = typeof key === 'object' ? `e${key.id}` : key; this.pool.clear(pk); this.vlek.clear(pk); for (const c of l) for (const k of c.cel) { const m = this.cel.get(k), i = m.indexOf(c); if (m.length === 1) this.cel.delete(k); else m.splice(i, 1); } }
  /** Brings a circle out of the parked cars: [dx, dz] or null. */
  duw(x, z, r, y) {
    const l = this.cel.get(ck(x, z)); if (!l) return null; for (const o of l) { if (y !== undefined && Math.abs(o.y - y) > 2.2) continue; const dx = x - o.x, dz = z - o.z, a = dx * o.c + dz * o.s, b = dx * o.s - dz * o.c, pa = o.hw + r - Math.abs(a), pb = o.hl + r - Math.abs(b); if (pa <= 0 || pb <= 0) continue; if (pa < pb) { const m = a < 0 ? -pa : pa; return [o.c * m, o.s * m]; } const m = b < 0 ? -pb : pb; return [o.s * m, -o.c * m]; } return null;
  }
}
