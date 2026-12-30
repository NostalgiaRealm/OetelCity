// What halls, offices, schools and shops have in common: room in front of a wall, entrances, name boards, and everything on a big flat roof.
// Measured: roof lights (bright spots in the aerial photo of 2025), air units and plant rooms (laser height above the modelled roof), area of solar panels (municipal register).
// Invented: where the panels lie on the roof, colours of the units.
import { at, R, N } from '../ground.mjs';
import { inRing, ringArea, hash } from '../geo.mjs';
import { normal } from '../mesh.mjs';
import { L, SURFACE as S } from '../../../src/world/format.js';
import { VOL, lim, maal } from './kit.mjs';
import { raster, zonnepanelen } from './meten.mjs';
import { stand } from './stand.mjs';
import { dakKleur } from './dak.mjs';

const dot = (p, n) => p[0] * n[0] + p[1] * n[1];
/** Metres of free, paved ground in front of a wall at u: 0 = a neighbour, grass or water right there. A lorry needs 14 m, a van 5. */
export function ruimte(G, w, u, max = 24) { let v = 0; for (let d = 1.2; d < max; d += 1) { const [x, y] = w.P(u, d), o = at(x, y); if (o < 0) break; const id = G.ctx.roof.id[o], c = G.ctx.surf[o] & 31; if ((id >= 0 && id !== G.k) || c === S.GREEN || c === S.WATER) break; v = d; } return v; }
/** One texture unit repeated over a rectangle, a whole number of times. */
export function reeks(w, u0, u1, z0, z1, d, la, c, maat, o = {}) { if (u1 - u0 < .3 || z1 - z0 < .2) return; for (const [a, e] of w.G.nep ? [] : w.heel(u0, u1, z0, z1)) { const n = Math.max(1, Math.round((e - a) / maat)); w.vlak(a, e, z0, z1, d, la, c, { sch: Math.max(.9, w.G.sch(z0)), ...o, uv: [[0, 0], [n, 0], [n, o.rij ?? 1], [0, o.rij ?? 1]] }); } }
/** Does this wall stand on the ground? Also yes for a ground floor that is set back under an overhang or in a porch: it is not on the outline of the register, but people walk along it (no: the side of a passage, where the other side comes before the open sky). */
export const opGrond = (G, w) => w.onGround || (w.og ??= w.z0 < G.b.ground + .35 && w.z1 - w.z0 > 2 && w.W > .9 && [.25, .5, .75].filter((f) => { for (let d = .6; d < 8.1; d += .5) { const [x, y] = w.P(w.W * f, d), o = at(x, y); if (o < 0) return false; if (G.ctx.roof.id[o] < 0) return true; if (stand.open && stand.open[o] > -900) return false; } return false; }).length > 1);
/** Ground height in front of a wall. */
export const voet = (G, w, u = w.W / 2) => G.H(...w.P(u, .5));
/** Where a wall that does not stand on the ground begins: the roof below it, or its own lower edge when it hangs over. */
export const onder = (w) => Math.max(w.foot ?? -1e3, w.cut ?? -1e3, w.z0);
/** Lowest top edge over a stretch of wall. */
export const kop = (w, a = 0, e = w.W) => Math.min(w.top(a + .05), w.top((a + e) / 2), w.top(e - .05));
/** Where the address says the door is: [wall, u] of the front, or null. */
export function adresplek(G, walls) { let best = null; for (const a of G.g.adr.slice(0, 40)) { const x = a[6] - stand.rd[0], y = a[7] - stand.rd[1]; for (const w of walls) { const p = w.P(0), u = (x - p[0]) * -w.ny + (y - p[1]) * w.nx, d = Math.abs((x - p[0]) * w.nx + (y - p[1]) * w.ny); if (u < 1 || u > w.W - 1) continue; if (!best || d < best[2]) best = [w, u, d]; } } return best; }
/** Glass entrance with a canopy. br: width of the glass. */
export function ingang(G, w, m, gr, { br = 3.4, h = 2.9, luifel = true, d = .05, c = G.c.kozijn, rand = [214, 216, 212] } = {}) {
  if (G.nep) return; const a = Math.max(.15, m - br / 2), e = Math.min(w.W - .15, m + br / 2), top = Math.min(gr + h, kop(w, a, e) - .15); if (e - a < 1.5 || top - gr < 2) return; reeks(w, a, e, gr + .02, top, d, L.K_PUI, c, 5); const q = Math.min(1.1, (e - a) / 2 - .05); w.vlak((a + e) / 2 - q, (a + e) / 2 + q, gr + .02, gr + 2.35, d + .03, L.D_ENTREE, c, { sch: .96 });
  const U = w.U0; if (luifel && !(G.g.luifels ?? []).some((l) => l.kant === w.kant && l.u0 < U + e + 1 && l.u1 > U + a - 1) && top + .2 < kop(w, a, e)) w.balk(Math.max(0, a - .5), Math.min(w.W, e + .5), top + .03, top + .24, 0, 1.6, L.PLAIN, rand, { cb: rand });
}
/** Overhead door with frame. */
export function roldeur(G, w, m, gr, b, h, c, la = L.OVERHEAD) { w.vlak(m - b / 2 - .12, m + b / 2 + .12, gr - .1, gr + h + .14, .03, L.PLAIN, [92, 95, 97]); w.vlak(m - b / 2, m + b / 2, gr, gr + h, .055, la, c, { sch: .95 }); }
export function loopdeur(G, w, m, gr, c) { w.vlak(m - .55, m + .55, gr, gr + 2.2, .03, L.PLAIN, [104, 107, 109]); w.vlak(m - .48, m + .48, gr + .02, gr + 2.13, .055, L.D_STRAK, c, { sch: .95 }); }
const zonder = new Map();
/** Name board without the awning that ordinary shops may get (the bake draws it by chance out of the shop's own number). */
export function bord(G, w, p, u, gr, h, br = 6.8, d = .06) { if (G.nep) return; let n = zonder.get(p.h); if (n === undefined) { n = 1; const r = (a) => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; while (r(n) < .8 && n < 500) n++; zonder.set(p.h, n); } const oud = p.h; p.h = n; G.ctx.shopFront(p, w.P(lim(u, 1, w.W - 1), d), [-w.ny, w.nx], [w.nx, w.ny], br, gr, h); p.h = oud; }

// ---- on the roof
const opp = (r) => Math.abs(ringArea(r));
/** Connected cells above a limit: [{ u0, u1, v0, v1 (along the building), n, w: [values] }]. f(x, y) gives a value or null; st = grid in m. */
function vlekken(b, st, f, max) {
  const x0 = b.bb[0], y0 = b.bb[1], nx = Math.ceil((b.bb[2] - x0) / st), ny = Math.ceil((b.bb[3] - y0) / st); if (nx * ny > 3e6) return []; const V = new Float32Array(nx * ny).fill(-1e3), uit = [], g = b.g; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = f(x0 + (i + .5) * st, y0 + (j + .5) * st); if (v != null) V[j * nx + i] = v; }
  for (let s = 0; s < V.length; s++) { if (V[s] < -900) continue; const Q = [s], w = [V[s]]; V[s] = -1e3; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let h = 0; h < Q.length; h++) { const o = Q[h], i = o % nx, j = (o / nx) | 0, x = x0 + (i + .5) * st, y = y0 + (j + .5) * st, u = x * g.u[0] + y * g.u[1], v = x * g.voor[0] + y * g.voor[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + di, q = j + dj; if (p < 0 || q < 0 || p >= nx || q >= ny) continue; const e = q * nx + p; if (V[e] > -900) { w.push(V[e]); V[e] = -1e3; Q.push(e); } } } if (Q.length * st * st <= max) uit.push({ u0: u0 - st / 2, u1: u1 + st / 2, v0: v0 - st / 2, v1: v1 + st / 2, n: Q.length * st * st, w }); }
  return uit;
}
/** A tree that hangs over the roof gave a pavilion a blind white upper storey: a crown is rough where a plant room is flat, and nothing on a low roof is nearly as high as the building. Above 9 m trees are rare and stepped plant rooms are not, so there only a very rough top counts. */
const kruin = (q, b) => { const w = q.w, h = q.z1 - q.z0, ruw = w[Math.floor(w.length * .85)] - w[Math.floor(w.length * .3)]; return ruw > (q.z0 - b.ground < 9 ? Math.max(.75, h * .28) : Math.max(1.5, h * .5)) || (h > 1.6 && h > (q.z0 - b.ground) * .75); };
/** Air units, plant rooms and chimneys that the laser saw above the modelled roof. */
export function installaties(b, k, ctx) {
  const { id, h } = ctx.roof, l = vlekken(b, .5, (x, y) => { const o = at(x, y); if (o < 0 || id[o] !== k || h[o] < -900) return null; const d = raster.dsm[o] - h[o]; return d > .6 && d < 6 ? raster.dsm[o] : null; }, 500);
  return l.filter((q) => { const bu = q.u1 - q.u0, bv = q.v1 - q.v0; return q.n >= 1.4 && Math.min(bu, bv) > .9 && q.n > bu * bv * .5 && Math.max(bu, bv) < 9 * Math.min(bu, bv); }).map((q) => { q.w.sort((p, r) => p - r); const u = (q.u0 + q.u1) / 2, v = (q.v0 + q.v1) / 2, g = b.g, x = g.u[0] * u + g.voor[0] * v, y = g.u[1] * u + g.voor[1] * v, o = at(x, y); return { ...q, x, y, z0: o >= 0 ? h[o] : -1e3, z1: q.w[Math.floor(q.w.length * .6)] }; }).filter((q) => q.z0 > -900 && q.z1 - q.z0 > .5 && !kruin(q, b)).sort((p, q) => q.n - p.n).slice(0, 16);
}
/** Roof lights: bright spots on a darker flat roof in the aerial photo. */
function daklicht(b, F, bezet) {
  const lucht = stand.lucht; if (!lucht) return []; const uit = [], g = b.g; for (const f of F) {
    if (opp(f.ring) < 160) continue; const s = [], X = f.ring.map((p) => p[0]), Y = f.ring.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), st = Math.max(1, Math.sqrt((x1 - x0) * (y1 - y0) / 900)); for (let y = y0 + st / 2; y < y1; y += st) for (let x = x0 + st / 2; x < x1; x += st) if (inRing(x, y, f.ring)) { const c = lucht(x, y); if (c) s.push(c[0] * .3 + c[1] * .59 + c[2] * .11); } if (s.length < 30) continue; s.sort((p, q) => p - q); const M = s[s.length >> 1]; if (M > 168) continue; const T = Math.max(M + 46, 152);
    const rand = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => inRing(x + a * 1.1, y + c * 1.1, f.ring)), fb = { bb: [x0, y0, x1, y1], g }; for (const q of vlekken(fb, (x1 - x0) * (y1 - y0) > 12000 ? .5 : .25, (x, y) => { const c = lucht(x, y); return c && c[0] * .3 + c[1] * .59 + c[2] * .11 > T && inRing(x, y, f.ring) && rand(x, y) ? 1 : null; }, 160)) { const bu = q.u1 - q.u0, bv = q.v1 - q.v0; if (q.n < .7 || Math.min(bu, bv) < .7 || Math.min(bu, bv) > 5.5 || q.n < bu * bv * .5) continue; const u = (q.u0 + q.u1) / 2, v = (q.v0 + q.v1) / 2, x = g.u[0] * u + g.voor[0] * v, y = g.u[1] * u + g.voor[1] * v; if (bezet.some((e) => Math.abs(e.u - u) < (e.bu + bu) / 2 && Math.abs(e.v - v) < (e.bv + bv) / 2)) continue; uit.push({ x, y, u, v, bu: Math.max(.9, bu * .92), bv: Math.max(.9, bv * .92), z: f.z(x, y), n: q.n }); }
  } return uit.sort((p, q) => q.n - p.n).slice(0, 64);
}
/** Rows of panels on flat roofs until the registered area is used up. */
function zonneveld(b, M, F, bezet) {
  const g = b.g; let rest = zonnepanelen(b).reduce((a, p) => a + (+p.opp || 0), 0); if (rest < 6) return; const oost = Math.abs(g.u[0]) > Math.abs(g.voor[0]), e = oost ? g.u : g.voor, f = [-e[1], e[0]], z0 = f[1] > 0 ? 1 : -1; // rows run east-west, the low side of the panels faces south
  for (const v of [...F].sort((p, q) => opp(q.ring) - opp(p.ring))) { if (rest < 4 || opp(v.ring) < 30) break; const A = v.ring.map((p) => dot(p, e)), C = v.ring.map((p) => dot(p, f)), a0 = Math.min(...A), a1 = Math.max(...A), c0 = Math.min(...C), c1 = Math.max(...C), st = opp(v.ring) > 1500 ? 2.2 : 1.9, X = (a, c) => [e[0] * a + f[0] * c, e[1] * a + f[1] * c], vrij = (a, c) => [[-.9, -1], [.9, -1], [.9, 1], [-.9, 1]].every(([p, q]) => inRing(...X(a + p, c + q), v.ring)) && !bezet.some((q) => { const [x, y] = X(a, c); return Math.abs(dot([x, y], g.u) - q.u) < q.bu / 2 + 1 && Math.abs(dot([x, y], g.voor) - q.v) < q.bv / 2 + 1; });
    const mid = (c0 + c1) / 2, rijen = Math.max(0, Math.floor((c1 - c0 - 2.6) / st)); for (let i = 0; i < rijen && rest > 0; i++) { const c = mid + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * st; let s = null; for (let a = a0 + 1.2; a <= a1 + 1.8; a += 1.7) { const ok = a < a1 - 1 && rest > 0 && vrij(a, c); if (ok) { s ??= a - .85; rest -= 1.7 * 1.65; } else if (s !== null) { const t = a - .85; if (t - s > 3) { const n = Math.max(1, Math.round((t - s) / 1.05)), P = [[s, -z0], [t, -z0], [t, z0], [s, z0]].map(([w, k]) => { const p = X(w, c + k * .82); return [...p, v.z(...p) + (k * z0 < 0 ? .12 : .42)]; }), q = normal(P)[2] > 0 ? P : [P[1], P[0], P[3], P[2]]; M.poly(q, [[0, 0], [n, 0], [n, 1], [0, 1]], L.ZONPANEEL, [40, 46, 60], {}); } s = null; } } } }
}
/** Everything on the roof of a big building. o: { licht, zon, units, kleur } */
export function opGroot(b, k, ctx, { licht = true, zon = true, units = true } = {}) {
  const M = ctx.mesh, g = b.g; if (!M.map) return; const F = (g.dakvlak ?? []).filter((v) => v.plat && v.p[2] > b.ground + 2).map((v) => ({ ...v, z: (x, y) => v.p[2] - (v.n[0] * (x - v.p[0]) + v.n[1] * (y - v.p[1])) / v.n[2] })), rot = Math.atan2(g.u[1], g.u[0]), bezet = [], r = hash(b.id);
  if (units) for (const q of installaties(b, k, ctx)) { const bu = q.u1 - q.u0, bv = q.v1 - q.v0, h = q.z1 - q.z0, huis = q.n > 14 && h > 1.9, c = huis ? [[176, 180, 180], [150, 154, 154], [196, 196, 188]][r % 3] : [[196, 200, 200], [172, 176, 178], [208, 208, 202]][(r >>> 3) % 3]; bezet.push({ u: (q.u0 + q.u1) / 2, v: (q.v0 + q.v1) / 2, bu, bv }); M.box(q.x, q.y, q.z0 - .05, bu / 2, bv / 2, h + .05, huis ? L.DAMWAND : L.PLAIN, c, { rot, s: huis ? .5 : 1, tl: L.PLAIN, tc: maal(c, .8), shade: .94 }); if (!huis && Math.max(bu, bv) > 1.6) M.box(q.x, q.y, q.z1, Math.min(bu, bv) * .3, Math.min(bu, bv) * .3, .12, L.PLAIN, [84, 88, 90], { rot }); }
  const D = licht ? daklicht(b, F, bezet) : []; for (const q of D) { bezet.push(q); M.box(q.x, q.y, q.z, q.bu / 2, q.bv / 2, Math.min(q.bu, q.bv) > 1.6 ? .55 : .35, L.PLAIN, [212, 220, 220], { rot, tc: [226, 234, 234] }); }
  if (zon) zonneveld(b, M, F, bezet);
}
/** Simple version for the distance: the walls of the coarse model with one front layer per type. laag(w): { la, b, h } metres per repeat, or null for a plain wall. */
export function verGroot(b, k, { roof, far }, laag, kaal = L.BRICK) {
  const c = b.g.k.muur, hid = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] < 0 || roof.id[o] === k ? -1e3 : roof.h[o]; }, echt = b.f22.length < 26 && b.area < 1500; // the real shape when it is simple
  for (const f of echt ? b.f22 : b.f12) {
    const ring = f.rings[0], n = normal(ring); if (n[3] < (f.roof ? .8 : 1.5)) continue; if (f.roof) { const dk = dakKleur(b, ring); f.rings.length === 1 ? far.poly(ring, ring.map(() => [0, 0]), L.PLAIN, dk, { n }) : far.holed(f.rings, dk, n); continue; } if (Math.abs(n[2]) > .3) continue;
    let z0 = 1e9, z1 = -1e9; const m = [0, 0]; for (const p of ring) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); m[0] += p[0] / ring.length; m[1] += p[1] / ring.length; } const h = f.edge ? hid(m[0] + n[0] * .8, m[1] + n[1] * .8) : -1e3; if (h >= z1 - 1) continue; const base = Math.max(z0, h), ux = -n[1], uy = n[0], us = ring.map((p) => p[0] * ux + p[1] * uy), u0 = Math.min(...us), W = Math.max(...us) - u0; if (W < .8) continue;
    const q = W > 4 && f.edge && h < z0 + 1 ? laag(n[0] * b.g.voor[0] + n[1] * b.g.voor[1], W, z1 - base) : null, pts = ring.map((p) => p[2] < base ? [p[0], p[1], base - .2] : p); if (!q) { far.poly(pts, ring.map((p, i) => [(us[i] - u0) / 3.2, p[2] / 2.6]), kaal, c, { n, shade: .93 }); continue; }
    const nb = Math.max(1, Math.round(W / q.b)), nh = q.h ? Math.max(1, Math.round((z1 - base) / q.h)) : 1; far.poly(pts, ring.map((p, i) => [(us[i] - u0) / W * nb, (Math.max(p[2], base) - base) / (z1 - base) * nh]), q.la, q.c ?? c, { n, shade: .94 });
  }
}
void R; void N; void VOL;
