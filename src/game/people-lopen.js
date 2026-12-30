// The way of walkers and cyclists over the path network: walkers on the pavement they are on (measured, see verkeer/profiel.js) and round the corner along the houses,
// cyclists on the right of the cycle path or the road. A way is a row of points about 3 m apart; who follows it turns towards the next point, so nobody ever jumps.
//   const w = weg(fiets)                     empty way (kept for ever by its owner; nothing is allocated while walking)
//   begin(w, net, edge, g, dir, kant, u)     g metres after the start of the edge in the direction of travel; kant -1 left / 1 right pavement (seen from a to b); u 0..1 across it
//   stuur(w, a, dt, v, draai)                moves a = { x, z, h } along the way; returns the angle still to turn
//   w.x0, w.z0 the point ahead, w.e the edge
import { NET } from '../world/query.js';
import { profiel } from './verkeer/profiel.js';

let net = null; const A = {}, B = {}, C = {}, PI = Math.PI;
export const wikkel = (a) => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
export const weg = (fiets = false) => ({ fiets, e: null, dir: 1, g: .1, kant: 1, u: .5, uit: .1, ne: null, ndir: 1, nkant: 1, nin: .1, hk: false, hx: .1, hz: .1, x0: .1, z0: .1, x1: .1, z1: .1, y: NaN, ax: NaN, az: .1, ar: .1 });

/** Offset to the right of the line a to b at t metres from a. */
function naast(w, e, dir, kant, u, t) {
  const p = profiel.van(e), auto = (e.flags & NET.CAR) !== 0;
  if (w.fiets) {
    if (auto) { const half = e.width / 2 + 1.6; if (!p) return dir * (e.width / 2 - .6); const l = Math.max(-half, profiel.op(p, p.rijL, 1, 0, t)), r = Math.min(half, profiel.op(p, p.rijR, 1, 0, t)); if (r - l < 1) return dir * .5; const m = r - l < 3.2 ? .5 : .65 + u * .3; return dir > 0 ? r - m : l + m; }
    if (!p) return e.oneway === 2 ? (u - .5) * .8 : dir * e.width * .25; const l = profiel.op(p, p.padL, 1, 0, t), r = profiel.op(p, p.padR, 1, 0, t); return (l + r) / 2 + (e.oneway === 2 ? (u - .5) * Math.max(0, r - l - 1) : dir * Math.max(.35, (r - l) * .25));
  }
  if (!p) return auto ? kant * (e.width / 2 + .9 + u * .8) : dir * (u - .5) * e.width * .6;
  if (auto) {
    let d = profiel.stoep(p, t, kant, u); if (d === d) return d; d = profiel.stoep(p, t, -kant, u); if (d === d) return d; // pavement on one side only
    const r = profiel.op(p, kant > 0 ? p.rijR : p.rijL, 1, 0, t); return r - kant * (.35 + u * .5); // none at all: along the edge of the road
  }
  const l = profiel.op(p, p.vrijL, 1, 0, t) + .35, r = profiel.op(p, p.vrijR, 1, 0, t) - .35; return r <= l ? (l + r) / 2 : l + (r - l) * (dir > 0 ? u : 1 - u);
}
function punt(w, e, dir, kant, u, g, o) { const t = dir > 0 ? g : e.len - g; net.at(e, t, o); const d = naast(w, e, dir, kant, u, t); o.x += Math.cos(o.h) * d; o.z += Math.sin(o.h) * d; if (dir < 0) o.h += PI; return o; }

const LOOP = { service: .22, cycleway: .3, track: .6, tertiary: .7, secondary: .5, busway: 0 }, FIETS = { cycleway: 3, tertiary: 1, secondary: .5, residential: 1, living_street: .8, service: .12, track: .4 };
function kies(w, e, node, h) {
  const mask = w.fiets ? NET.CYCLE : NET.FOOT, T = w.fiets ? FIETS : LOOP; let som = 0, best = null; const ver = w.ax === w.ax ? Math.hypot(node.x - w.ax, node.z - w.az) : 0;
  for (const n of node.edges) {
    if (n === e || !net.open(n, node, mask) || n.len < .05) continue; const P = n.pts, k = n.a === node ? 1 : P.length - 2, q = n.a === node ? P[0] : P[P.length - 1], x = P[k][0] - q[0], z = P[k][1] - q[1], c = (x * Math.sin(h) - z * Math.cos(h)) / (Math.hypot(x, z) || 1), o = net.other(n, node);
    let g = (T[n.kind] ?? (w.fiets ? .5 : 1)) * (w.fiets ? .06 + .94 * ((1 + c) / 2) ** 2.5 : .3 + .7 * Math.max(0, c)); if (o.edges.length < 2 && !o.spot) g *= .04; if (n.flags & NET.STEPS) g *= .4;
    if (w.ax === w.ax && ver > w.ar && Math.hypot(o.x - w.ax, o.z - w.az) > ver) g *= .01; som += g + 1e-6; if (Math.random() * som < g + 1e-6) best = n;
  }
  return best ?? e;
}
/** Chooses the next edge and where the two lines beside the road meet: that is the corner. */
function bocht(w) {
  const e = w.e, node = w.dir > 0 ? e.b : e.a; punt(w, e, w.dir, w.kant, w.u, e.len, A); const n = w.ne = kies(w, e, node, A.h); w.ndir = n === e ? -w.dir : n.a === node ? 1 : -1; w.nkant = w.kant; w.hk = false; w.uit = e.len; w.nin = 0;
  if (n === e) return;
  punt(w, n, w.ndir, w.kant, w.u, 0, B); if (!w.fiets && n.flags & NET.CAR) { punt(w, n, w.ndir, -w.kant, w.u, 0, C); if ((C.x - A.x) ** 2 + (C.z - A.z) ** 2 < (B.x - A.x) ** 2 + (B.z - A.z) ** 2) { w.nkant = -w.kant; B.x = C.x; B.z = C.z; B.h = C.h; } }
  const ax = Math.sin(A.h), az = -Math.cos(A.h), bx = Math.sin(B.h), bz = -Math.cos(B.h), k = ax * bz - az * bx, dx = B.x - A.x, dz = B.z - A.z; if (Math.abs(k) < .3) { w.nin = Math.min(1.5, n.len * .4); return; }
  const s = (dx * bz - dz * bx) / k, r = (az * dx - ax * dz) / k; if (Math.abs(s) > 13 || Math.abs(r) > 13) return; w.hk = true; w.hx = A.x + ax * s; w.hz = A.z + az * s; w.uit = Math.min(e.len, e.len + s); w.nin = Math.max(0, Math.min(n.len * .8, r));
}
/** The next point of the way. */
function verder(w) {
  w.x0 = w.x1; w.z0 = w.z1; if (!w.ne) bocht(w); const stap = w.fiets ? 4 : 3;
  if (w.g + stap < w.uit) { w.g += stap; punt(w, w.e, w.dir, w.kant, w.u, w.g, A); } else if (w.hk) { w.hk = false; w.g = w.uit; w.x1 = w.hx; w.z1 = w.hz; return; } else { w.e = w.ne; w.dir = w.ndir; w.kant = w.nkant; w.g = w.nin; w.ne = null; punt(w, w.e, w.dir, w.kant, w.u, w.g, A); }
  w.x1 = A.x; w.z1 = A.z;
}
export function begin(w, network, e, g, dir, kant, u, a) {
  net = network; w.e = e; w.dir = dir; w.kant = kant; w.u = u; w.g = Math.min(e.len, g); w.ne = null; w.hk = false; punt(w, e, dir, kant, u, w.g, A); a.x = A.x; a.z = A.z; a.h = A.h; w.y = A.y; w.x0 = w.x1 = A.x; w.z0 = w.z1 = A.z; verder(w); verder(w);
}
/** Turns round on the spot. */
export function keerom(w, a) { w.g = Math.max(0, w.e.len - w.g); w.dir = -w.dir; w.ne = null; w.hk = false; punt(w, w.e, w.dir, w.kant, w.u, Math.min(w.e.len, w.g + 1), A); w.x1 = A.x; w.z1 = A.z; verder(w); }
/** One step along the way with speed v; draai = how fast somebody can turn (rad/s). zij = how far he keeps to the side for something (right = +). */
export function stuur(w, a, dt, v, draai, zij = 0) {
  const ver = w.fiets ? 1.6 + v * .32 : .75; let dx, dz, c = Math.cos(a.h), s = Math.sin(a.h);
  for (let k = 0; k < 5; k++) { dx = w.x0 - a.x; dz = w.z0 - a.z; const d2 = dx * dx + dz * dz; if (d2 > ver * ver && (dx * s - dz * c > 0 || d2 > 36)) break; if (w.e.gone) return 0; verder(w); }
  if (zij) { dx += c * zij; dz += s * zij; }
  const r = wikkel(Math.atan2(dx, -dz) - a.h), m = draai * dt, h = a.h + Math.max(-m, Math.min(m, r * Math.min(1, dt * (w.fiets ? 5 : 7)))), q = v * dt * (w.fiets ? 1 : Math.max(.2, Math.cos(r))); a.h = h; a.x += Math.sin(h) * q; a.z -= Math.cos(h) * q; return r;
}
