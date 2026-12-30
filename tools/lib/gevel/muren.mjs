// The outer walls of a building from the 3D model: wall faces with their own coordinates (u: metres along the wall from left to right seen from outside,
// z: metres NAP, d: metres in front of the wall), without the parts that stand against a neighbour.
import { clip } from '../geo.mjs';
import { at } from '../ground.mjs';
import { normal } from '../mesh.mjs';
import { SURFACE as S } from '../../../src/world/format.js';
import { stand } from './stand.mjs';
import { inDoorgang } from './doorgang.mjs';
import { voet } from './voet.mjs';

const lim = (v, a, b) => Math.max(a, Math.min(b, v));

/** Wall faces: { W width, P(u, d) -> [x, y], poly [[u, z]], n, nx, ny, u0, e, z1 top, foot, cut, blind, above, onGround, street, canal, top(u) }. scheef(ring, n) gets the leaning faces. */
export function muren(b, k, ctx, scheef) {
  const { H, roof, surf } = ctx, hid = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] < 0 || roof.id[o] === k ? -1e3 : roof.h[o]; }, walls = [];
  for (const f of b.f22) {
    if (f.roof || f.onder) continue; const n = normal(f.rings[0]); if (n[3] < .05 || (b.own && !b.own.keep(f, n, b))) continue;
    const ring = f.rings[0]; if (Math.abs(n[2]) > .3) { scheef?.(ring, n); continue; }
    const hl = Math.hypot(n[0], n[1]), nx = n[0] / hl, ny = n[1] / hl, ux = -ny, uy = nx; let u0 = 1e9, u1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of ring) { const u = p[0] * ux + p[1] * uy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const W = u1 - u0; if (W < .015) continue; /* a step of 2 cm between two fronts counts: without it there is a slit from the ground to the roof */ const e = ring[0][0] * nx + ring[0][1] * ny, P = (u, d = 0) => [(u0 + u) * ux + (e + d) * nx, (u0 + u) * uy + (e + d) * ny];
    let poly = ring.map((p) => [p[0] * ux + p[1] * uy - u0, p[2]]), blind = !f.edge, cut = -1e3; const onGround = f.edge && z0 < b.ground + .3;
    const top0 = topVan(poly);
    if (f.edge) { // hidden behind the neighbour?
      let lo = 1e9, vol = true; const m = lim(Math.ceil(W / 1.5), 2, 8); for (let i = 0; i < m; i++) { const u = W * (i + .5) / m, h = hid(...P(u, .7)); lo = Math.min(lo, h); if (h < top0(u) - .4) vol = false; }
      const weg = lo >= z1 - .35 || (ctx.huizen && vol);
      if (weg || lo > z0 + .8) for (const p of strookjes(b, poly, W, u0, e, nx, ny, weg ? 1e9 : lo - .3)) { // a strip of it that stays in sight: a wall of its own, without windows
        const a = Math.min(...p.map((q) => q[0])), zs = p.map((q) => q[1]), v0 = Math.min(...zs), og = onGround && v0 < z0 + .06, g = Math.min(H(...P(a)), z0) - .5, q = p.map(([u, z]) => [u - a, og && z < z0 + .06 ? g : z]);
        walls.push({ W: Math.max(...q.map((r) => r[0])), P: (u, d = 0) => P(u + a, d), poly: q, n, nx, ny, u0: u0 + a, e, z0: v0, z1: Math.max(...zs), foot: v0, cut: -1e3, blind: true, above: false, onGround: og, street: false, canal: false, edge: true, top: topVan(q) });
      }
      if (weg || lo > z0 + .8) for (const [a, c, zt] of inDoorgang(k, W, P)) { // the side of a passage below the neighbour
        const g = Math.min(H(...P((a + c) / 2, .5)), z0) - .5, q = clip(clip(clip(poly, -1, 0, -a), 1, 0, c), 0, 1, zt + .02).map(([u, z]) => [u - a, z < z0 + .06 ? g : z]); if (q.length < 3) continue;
        walls.push({ W: c - a, P: (u, d = 0) => P(u + a, d), poly: q, n, nx, ny, u0: u0 + a, e, z0, z1: zt, foot: z0, cut: -1e3, blind: true, above: false, onGround: false, street: false, canal: false, edge: true, top: topVan(q) });
      }
      if (weg) continue; if (lo > z0 + .8) { cut = lo - .3; blind = true; poly = clip(poly, 0, -1, -cut); if (poly.length < 3) continue; }
    }
    const mid = P(W / 2, 2.2), so = at(mid[0], mid[1]), cls = so < 0 ? 0 : surf[so] & 31, street = cls >= 1 && cls <= 5, canal = cls === S.WATER;
    if (onGround) { const g = Math.min(H(...P(0)), H(...P(W)), H(...P(W / 2)), z0) - .5; poly = poly.map((p) => p[1] < z0 + .06 ? [p[0], g] : p); } else if (cut < -900) { const g = voet(b, f, n, H, P, W, z0); if (g !== null) poly = poly.map((p) => p[1] < z0 + .06 ? [p[0], g] : p); }
    // above a lower building in front, the wall still has its upper-floor windows when it looks out over a street within 26 m
    const foot = f.edge ? cut : z0; let above = false;
    if (foot > -900 && W > 1.8 && z1 - foot > 2.6) { above = f.edge && hid(...P(W / 2, 7)) < cut - 1; for (let d = 2; d < 26 && !above; d++) { const [x, y] = P(W / 2, d); if (hid(x, y) > foot + 1.2) break; const o = at(x, y), c = o < 0 ? 0 : surf[o] & 31; if (c >= 1 && c <= 5) above = true; } above ||= !!f.terug; }
    walls.push({ W, P, poly, n, nx, ny, u0, e, z0, z1, foot, cut, blind, above, onGround, street, canal, edge: f.edge, top: topVan(poly) });
  }
  return walls;
}
/** What stays in sight of a party wall that is left out: the front or the upper storey of the neighbour may lie a little further back. The raster of roof heights has cells of half a
 *  metre and steps over such a strip (you looked right through the house there); the neighbour's own face in the same plane tells it exactly. Gives polygons [[u, z], ...] below max. */
const RAND = new WeakMap(), rand = (b) => { let r = RAND.get(b); if (!r) RAND.set(b, r = b.f22.filter((f) => !f.roof && f.edge).map((f) => ({ n: normal(f.rings[0]), ring: f.rings[0] })).filter(({ n }) => n[3] > .05 && Math.abs(n[2]) < .3)); return r; };
function strookjes(b, poly, W, u0, e, nx, ny, max) {
  const naast = [], us = poly.map((p) => p[0]); for (const j of b.g?.buren?.keys() ?? []) for (const { n, ring } of rand(stand.bs[j])) if (n[0] * nx + n[1] * ny < -.95 && ring.every((p) => Math.abs(p[0] * nx + p[1] * ny - e) < .25)) { const q = ring.map((p) => [p[0] * -ny + p[1] * nx - u0, p[2]]); naast.push(topVan(q)); for (const p of q) if (p[0] > 0 && p[0] < W) us.push(p[0]); }
  if (!naast.length) { const p = max < 1e8 ? clip(poly, 0, 1, max) : poly; return p.length > 2 ? [p] : []; } us.sort((p, q) => p - q); // nobody stands against it: a corner of 10 cm, or a shed with a narrow gap beside it
  const top = topVan(poly), onder = onderVan(poly), lo = (u) => Math.max(onder(u), ...naast.map((t) => t(u))), uit = []; let o = null, t = null; const klaar = () => { if (o && o[o.length - 1][0] - o[0][0] > .015) { const a = Math.max(us[0], o[0][0] - .05), c = Math.min(us[us.length - 1], o[o.length - 1][0] + .05); o[0][0] = t[0][0] = a; o[o.length - 1][0] = t[t.length - 1][0] = c; uit.push([...o, ...t.reverse()]); } o = t = null; }; // 5 cm on behind the neighbour's front: the two outlines do not meet to the centimetre
  for (let i = 1; i < us.length; i++) { const a = us[i - 1], c = us[i]; if (c - a < .006) continue; const l0 = lo(a + .002), l1 = lo(c - .002), h0 = Math.max(l0, Math.min(max, top(a + .002))), h1 = Math.max(l1, Math.min(max, top(c - .002))); if (h0 - l0 + h1 - l1 < .6) { klaar(); continue; } o ??= []; t ??= []; o.push([a, l0], [c, l1]); t.push([a, h0], [c, h1]); }
  klaar(); return uit;
}
/** Height of the upper edge of a wall polygon at u. */
export const topVan = (poly) => (u) => { let t = -1e3; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], c = poly[i]; if (Math.abs(a[0] - c[0]) < 1e-5) { if (Math.abs(a[0] - u) < 1e-5) t = Math.max(t, a[1], c[1]); continue; } if (u >= Math.min(a[0], c[0]) - 1e-6 && u <= Math.max(a[0], c[0]) + 1e-6) t = Math.max(t, a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0])); } return t; };
export const onderVan = (poly) => (u) => { let t = 1e3; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], c = poly[i]; if (Math.abs(a[0] - c[0]) < 1e-5) { if (Math.abs(a[0] - u) < 1e-5) t = Math.min(t, a[1], c[1]); continue; } if (u >= Math.min(a[0], c[0]) - 1e-6 && u <= Math.max(a[0], c[0]) + 1e-6) t = Math.min(t, a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0])); } return t; };

/** Joins faces that lie in one plane next to each other (the register cuts a front where a neighbour begins). */
export function samenvoegen(walls, tol = .12) {
  const uit = []; for (const w of [...walls].sort((p, q) => q.W - p.W)) {
    const v = uit.find((v) => { if (v.nx * w.nx + v.ny * w.ny < .996 || v.onGround !== w.onGround || v.blind !== w.blind || Math.abs(v.cut - w.cut) > .3) return false; const a = w.P(0), c = w.P(w.W), off = (p) => Math.abs((p[0] - v.P(0)[0]) * v.nx + (p[1] - v.P(0)[1]) * v.ny), s = (p) => p[0] * -v.ny + p[1] * v.nx - v.u0; if (Math.max(off(a), off(c)) > tol) return false; const x0 = s(a), x1 = s(c); return Math.abs(x0 - v.W) < .08 || Math.abs(x1) < .08; });
    if (!v) { uit.push(w); continue; }
    // both keep their real place: x0..x1 is where w lies along v (adding up the widths moved it a few cm, and opened a slit at the joint)
    const s = (p) => p[0] * -v.ny + p[1] * v.nx - v.u0, x0 = s(w.P(0)), x1 = s(w.P(w.W)), links = x1 < v.W / 2, k = (x1 - x0) / w.W, shift = links ? Math.max(0, -x0) : 0, W = Math.max(v.W, x1) + shift, u0 = v.u0 - shift;
    const nw = w.poly.map(([u, z]) => [x0 + shift + u * k, z]), A = links ? nw : v.poly, B = links ? v.poly.map(([u, z]) => [u + shift, z]) : nw;
    const e = v.e, nx = v.nx, ny = v.ny, P = (u, d = 0) => [(u0 + u) * -ny + (e + d) * nx, (u0 + u) * nx + (e + d) * ny], poly = kolommen(A, B);
    Object.assign(v, { W, u0, P, poly, z0: Math.min(v.z0, w.z0), z1: Math.max(v.z1, w.z1), foot: Math.min(v.foot, w.foot), street: v.street || w.street, above: v.above || w.above, top: topVan(poly), schuif: (v.schuif ?? 0) + shift });
  }
  return uit;
}
/** Two polygons that lie side by side become one. The edge they share may lean a few cm (the corners of the 3D model are not exactly above each other), so an end of the lower
 *  chain is the lowest corner near that end, not the outermost one: with the outermost corner the outline ran up the leaning edge and down again, and left a wedge open. */
function kolommen(A, B) {
  const keten = (p) => {
    const us = p.map((q) => q[0]), a = Math.min(...us), b = Math.max(...us), eps = Math.min(.09, (b - a) / 3), laagst = (ok, kant) => { let k = -1; p.forEach((q, i) => { if (ok(q[0]) && (k < 0 || q[1] < p[k][1] - .02 || (q[1] < p[k][1] + .02 && (q[0] - p[k][0]) * kant > 0))) k = i; }); return k; };
    const l = laagst((u) => u <= a + eps, -1), r = laagst((u) => u >= b - eps, 1), o = [], t = []; for (let i = l; ; i = (i + 1) % p.length) { o.push(p[i]); if (i === r) break; } for (let i = r; ; i = (i + 1) % p.length) { t.push(p[i]); if (i === l) break; } return [o, t.slice(1, -1)]; }; // lower chain left to right, upper chain right to left (counter-clockwise)
  const [ao, at0] = keten(A), [bo, bt] = keten(B), uit = [...ao, ...bo, ...bt, ...at0], r = []; for (const p of uit) { const q = r[r.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > .004) r.push(p); } return r;
}
