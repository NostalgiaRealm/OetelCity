// Drawing kit for the walls of one building. A type file (huis.mjs, flat.mjs, ...) gets one Gevel and draws with it; nothing here knows about types.
//   G.voor / G.achter / G.links / G.rechts   wall faces of that side (class Wand), joined where they lie in one plane, from left to right seen from outside
//   G.vakken(side, z0, z1)                    stretches of that side where a wall really shows over the whole height z0..z1: [{ w, a, b, U0, U1, d }]
//   w.raam(...), w.deur(...), w.vlak(...), w.balk(...)   parts on a wall: u0, u1 metres from the left edge of that wall, z in m NAP, d metres in front of the wall
//   G.muren(zones)                            finally draws all wall faces around the holes that the parts made
// The bake runs every building twice: first only to register the fronts (G.nep is true, nothing may be drawn), then for real. Call G.meld() equally often in both.
import { monden } from './doorgang.mjs';
import earcut, { flatten } from 'earcut';
import { clip, ringArea, inRing } from '../geo.mjs';
import { at } from '../ground.mjs';
import { L } from '../../../src/world/format.js';
import { muren, samenvoegen, onderVan } from './muren.mjs';
import { stand } from './stand.mjs';

export const lim = (v, a, b) => Math.max(a, Math.min(b, v)), VOL = [[0, 0], [1, 0], [1, 1], [0, 1]], SPIEGEL = [[1, 0], [0, 0], [0, 1], [1, 1]];
export const maal = (c, f, p = 0) => c.map((v) => lim(v * f + p, 0, 255));
/** Metres covered by one repeat of a wall layer: [along, up]. */
export const MAAT = { [L.STEEN]: [1.76, 1.5], [L.STEEN_L]: [1.76, 1.5], [L.STEEN_D]: [1.76, 1.5], [L.BRICK]: [3.2, 2.6], [L.STRIPES]: [3.2, 2.6], [L.PLASTER]: [3.2, 2.6], [L.STONE]: [2.6, 2.6], [L.CONCRETE]: [2.4, 2.7], [L.GRINDBETON]: [1.2, 2.75], [L.PANEEL]: [1.2, 1.2], [L.RABAT]: [1.12, 1.12], [L.SCHROOT]: [1.14, 1.14], [L.BOARDS]: [1.2, 1.2], [L.LEAD]: [2, 2], [L.GOLF]: [1.42, 1.42], [L.SLATE]: [1.6, 1.6], [L.TILES]: [1.6, 1.6], [L.PAN_VLAK]: [1.5, 1.32], [L.PLAIN]: [3, 3], [L.GLASBLOK]: [1.14, 1.14], [L.OFFICE]: [3, 3], [L.DAMWAND]: [2, 2], [L.SANDWICH]: [4, 2], [L.KASGLAS]: [3.2, 3.2], [L.RIET]: [2, 2], [L.GOLFDAK]: [2.2, 2.2], [L.K_GLAS]: [3.6, 3.3] };
/** Wall materials of the style files to texture layers. */
export const muurLaag = (m) => ({ baksteen: m?.voeg === 'licht' ? L.STEEN_L : m?.voeg === 'donker' ? L.STEEN_D : L.STEEN, pleister: L.PLASTER, hout: L.RABAT, schroot: L.SCHROOT, paneel: L.PANEEL, beton: L.CONCRETE, grindbeton: L.GRINDBETON, metaal: L.DAMWAND, damwand: L.DAMWAND, sandwich: L.SANDWICH, zink: L.LEAD, glas: L.K_GLAS, natuursteen: L.STONE, leien: L.SLATE, pannen: L.PAN_VLAK, tegel: L.CONCRETE }[m?.soort] ?? L.STEEN);

export class Gevel {
  constructor(b, k, ctx) {
    this.b = b; this.k = k; this.ctx = ctx; this.g = b.g; this.s = b.g.s; this.c = b.g.k; this.H = ctx.H; this.mesh = ctx.mesh; this.nep = !ctx.mesh.map; this.seed = b.st.seed; this.scheef = []; this.gemeld = 0;
    const g = b.g, K = { voor: [], achter: [], links: [], rechts: [] }; for (const w of muren(b, k, { ...ctx, huizen: true }, (ring, n) => this.scheef.push([ring, n]))) { const f = w.nx * g.voor[0] + w.ny * g.voor[1], s = w.nx * g.u[0] + w.ny * g.u[1]; K[f > .7 ? 'voor' : f < -.7 ? 'achter' : s > 0 ? 'rechts' : 'links'].push(w); }
    this.normaal = { voor: g.voor, achter: [-g.voor[0], -g.voor[1]], links: [-g.u[0], -g.u[1]], rechts: g.u };
    for (const [n, l] of Object.entries(K)) { const as = [-this.normaal[n][1], this.normaal[n][0]]; this[n] = samenvoegen(l).map((w) => new Wand(this, w, n, as)).sort((p, q) => p.U0 - q.U0); }
    this.grond0 = b.ground; this.open0 = b.f22.some((f) => f.onder); // has an underpass: a stretch of wall may have no ground floor
  }
  get alle() { return [...this.voor, ...this.achter, ...this.links, ...this.rechts]; }
  /** Shade of a wall at height z: a little darker near the ground. */
  sch(z) { return Math.min(1, .76 + Math.max(0, z - this.grond0) * .09); }
  /** Ground in front of a side (middle of its widest wall that stands on the ground). */
  grond(kant) { const w = this[kant].filter((w) => w.onGround).sort((p, q) => q.W - p.W)[0]; if (!w) return this.b.ground; const [x, y] = w.P(w.W / 2, .4); return this.H(x, y); }
  /** Stretches of a side where one wall shows over the whole height. */
  vakken(kant, z0, z1, min = .5) {
    const uit = []; for (const w of this[kant]) { if (w.W < min || (w.foot > -900 && w.foot > z0 + .25)) continue; const n = Math.max(2, Math.ceil(w.W / .12)), st = w.W / n, M = w.monden, open0 = this.open0; let a = -1; for (let i = 0; i <= n; i++) { const u = (i + .5) * st, ok = i < n && w.top(u) >= z1 - .02 && (!open0 || w.bodem(u) <= z0 + .3) && !M.some((m) => z0 < m[2] && u > m[0] - .12 && u < m[1] + .12); if (ok && a < 0) a = i; if (!ok && a >= 0) { if ((i - a) * st >= min) uit.push({ w, a: a * st, b: i * st, U0: w.U0 + a * st, U1: w.U0 + i * st, d: w.D }); a = -1; } } }
    uit.sort((p, q) => q.d - p.d); const vrij = []; // the wall in front hides the one behind it
    for (const v of uit) { let l = [[v.U0, v.U1]]; for (const f of vrij) l = l.flatMap(([a, b]) => f.U1 <= a + .05 || f.U0 >= b - .05 ? [[a, b]] : [[a, Math.min(b, f.U0)], [Math.max(a, f.U1), b]].filter(([p, q]) => q - p >= min)); for (const [a, b] of l) vrij.push({ w: v.w, a: a - v.w.U0, b: b - v.w.U0, U0: a, U1: b, d: v.d }); }
    return vrij.sort((p, q) => p.U0 - q.U0);
  }
  /** Registers a front for shops, signs and pedestrians. Returns the shops that were placed on it (second pass). */
  meld(w, { base = this.b.ground, eave = w.z1, blind = false } = {}) { const { facades, shops, facadeBase } = this.ctx; facades.push({ a: w.P(0), b: w.P(w.W), nx: w.nx, ny: w.ny, base, top: w.z1, eave, street: w.street, bld: this.k, ...(blind && { blind: true }) }); return shops?.get(facades.length - 1 + (facadeBase ?? 0)) ?? null; }
  poly(pts, uv, la, c, o = {}) { if (!this.nep) this.mesh.poly(pts, uv, la, c, { seed: this.seed, ...o }); }
  /** Draws every wall face. zones(w): [{ z, la, col }] from low to high, each up to height z (the last one to the top). */
  muren(zones) {
    if (this.nep) return; for (const w of this.alle) { let z0 = -1e3; for (const { z = 1e3, la, col } of zones(w)) { if (z <= z0) continue; let q = w.poly; if (z < 900) q = clip(q, 0, 1, z); if (z0 > -900) q = clip(q, 0, -1, -z0); if (q.length > 2 && Math.abs(ringArea(q)) > .004) w.gaatjes(q, w.gaten.filter((h) => h[2] > z0 && h[3] < z), la, col); z0 = z; } }
    for (const [ring, n] of this.scheef) { const zo = zones(null), { la, col } = zo[zo.length - 1]; this.poly(ring, ring.map((p) => [(p[0] * -n[1] + p[1] * n[0]) / 2 % 60, p[2] / 2]), la, col, { n }); }
  }
}

/** One wall face with its own coordinates. */
export class Wand {
  constructor(G, w, kant, as) { Object.assign(this, w); this.G = G; this.kant = kant; this.gaten = []; const p = w.P(0); this.U0 = p[0] * as[0] + p[1] * as[1]; this.D = p[0] * as[1] + p[1] * -as[0]; this.monden = monden(G.b, this, G.H); } get bodem() { return this._bodem ??= onderVan(this.poly); } // U: along the side, D: how far to the front
  p(u, z, d = 0) { const q = this.P(u, d); return [q[0], q[1], z]; }
  /** Flat quad parallel to the wall, d metres in front of it. */
  /** The stretches of a long thin band that have wall behind them, or null when all of it has: no floor band in the air across the mouth of a passage. */
  stukken(u0, u1, z0, z1) {
    if (u1 - u0 < 2 || z1 - z0 > .6 || (!this.G.open0 && !this.monden.length)) return null; const z = (z0 + z1) / 2, n = Math.ceil((u1 - u0) / .1), st = (u1 - u0) / n, uit = []; let a = -1, weg = false;
    for (let i = 0; i <= n; i++) { const u = u0 + (i + .5) * st, ok = i < n && this.bodem(lim(u, .02, this.W - .02)) < z + .15 && !this.monden.some((m) => z < m[2] - .05 && u > m[0] && u < m[1]); if (ok && a < 0) a = i; if (!ok) { if (i < n) weg = true; if (a >= 0 && (i - a) * st > .3) uit.push([u0 + a * st, u0 + i * st]); a = -1; } } return weg ? uit : null;
  }
  /** Other wall faces of this side in nearly the same plane: the measured shape often cuts one front into a lower and an upper face a few centimetres apart. */
  get buren() { return this._buren ??= this.G[this.kant].filter((w) => w !== this && Math.abs(w.D - this.D) < .6 && w.U0 < this.U0 + this.W && w.U0 + w.W > this.U0); }
  /** Does a lower roof stand right in front of the foot of this wall? Then what lies below that edge is out of sight inside the lower part, and not in the open air. Gives the height from
   *  which that holds: the ceiling when the lower part is itself open below (a canopy, a passage), otherwise everything (-1e3). 1e3: no such roof (one as high as the wall is its own). */
  opDak(u) { const m = this._opdak ??= new Map(), k = Math.round(u * 2); let v = m.get(k); if (v === undefined) { const [x, y] = this.P(lim(k / 2, 0, this.W), .6), o = at(x, y), r = this.G.ctx.roof; m.set(k, v = o >= 0 && r.id[o] >= 0 && r.h[o] > this.bodem(u) - 1 && r.h[o] < this.top(u) - .6 ? stand.plaf?.[o] || -1e3 : 1e3); } return v; }
  /** What is at (u, z)? 2 = wall, of this face or of one right behind or before it; 1 = out of sight inside a lower part in front; 0 = nothing: the mouth of a passage, below an overhang, above the top edge. */
  dicht(u, z) { let r = 0; for (const w of [this, ...this.buren]) { const a = this.U0 + u - w.U0; if (a < -.02 || a > w.W + .02) continue; const q = lim(a, .02, w.W - .02); if (z > w.top(q) + .03 || w.monden.some((m) => z < m[2] && a > m[0] && a < m[1])) continue; if (z > w.bodem(q) - .03) return 2; if (z > w.opDak(q)) r = 1; } return r; }
  /** Does this rectangle mostly lack a wall behind it, or does it lie wholly out of sight inside a neighbour? Then no window, door or pipe belongs there. min: how many of nine points need a wall. */
  kaal(u0, u1, z0, z1, min = 7) { let n = 0, muur = 0; for (const a of [.12, .5, .88]) for (const b of [.12, .5, .88]) { const v = this.dicht(lim(u0 + (u1 - u0) * a, .02, this.W - .02), z0 + (z1 - z0) * b); if (v) n++; if (v > 1) muur++; } return n < min || !muur; }
  /** The stretches of a row of windows with wall behind them over the whole height: the row stops where a passage, an overhang or a lower roof begins. */
  heel(u0, u1, z0, z1) {
    const n = Math.max(2, Math.ceil((u1 - u0) / .2)), st = (u1 - u0) / n, lo = z0 + Math.min(.5, (z1 - z0) / 3), uit = []; let a = -1, weg = false;
    for (let i = 0; i <= n; i++) { const u = lim(u0 + (i + .5) * st, .02, this.W - .02), ok = i < n && this.dicht(u, z1 - .12) > 1 && this.dicht(u, lo); if (ok && a < 0) a = i; if (!ok) { if (i < n) weg = true; if (a >= 0 && (i - a) * st > .8) uit.push([u0 + a * st, u0 + i * st]); a = -1; } } return weg ? uit : [[u0, u1]];
  }
  vlak(u0, u1, z0, z1, d, la, c, o = {}) { const S = this.stukken(u0, u1, z0, z1); if (S) { for (const [a, e] of S) this.vlak1(a, e, z0, z1, d, la, c, o); return; } this.vlak1(u0, u1, z0, z1, d, la, c, o); }
  vlak1(u0, u1, z0, z1, d, la, c, { uv = VOL, sch } = {}) { const G = this.G; if (d < .3 && z1 - z0 > .6 && this.kaal(u0, u1, z0, z1, 5)) return; const a = sch ?? G.sch(z0), b = sch ?? G.sch(z1); G.poly([this.p(u0, z0, d), this.p(u1, z0, d), this.p(u1, z1, d), this.p(u0, z1, d)], uv, la, c, { n: this.n, shade: [a, a, b, b] }); }
  /** The same with the texture at its true size. */
  stof(u0, u1, z0, z1, d, la, c, o = {}) { const [mu, mz] = MAAT[la] ?? [1, 1], f = Math.floor(z0 / mz) * mz, u = Math.floor(u0 / mu) * mu; this.vlak(u0, u1, z0, z1, d, la, c, { ...o, uv: [[(u0 - u) / mu, (z0 - f) / mz], [(u1 - u) / mu, (z0 - f) / mz], [(u1 - u) / mu, (z1 - f) / mz], [(u0 - u) / mu, (z1 - f) / mz]] }); }
  /** Beam or box between d0 (back) and d1 (front). zij: ends, onder, boven: which faces to draw. */
  balk(u0, u1, z0, z1, d0, d1, la, c, o = {}) { const S = this.stukken(u0, u1, z0, z1); if (S) { for (const [a, e] of S) this.balk1(a, e, z0, z1, d0, d1, la, c, o); return; } this.balk1(u0, u1, z0, z1, d0, d1, la, c, o); }
  balk1(u0, u1, z0, z1, d0, d1, la, c, { zij = true, onder = true, boven = true, voor = true, cb = c, uv, sch } = {}) {
    const G = this.G; if (G.nep || (u1 - u0 < .3 && z1 - z0 > 1 && d0 < .3 && this.kaal(u0, u1, z0, z1, 5))) return; /* a rain pipe in an opening */ const p = (u, z, d) => this.p(u, z, d), s = sch ?? G.sch((z0 + z1) / 2); if (voor) (uv ? this.vlak(u0, u1, z0, z1, d1, la, c, { uv, sch: s }) : this.stof(u0, u1, z0, z1, d1, la, c, { sch: s }));
    if (boven) G.poly([p(u0, z1, d1), p(u1, z1, d1), p(u1, z1, d0), p(u0, z1, d0)], VOL, L.PLAIN, cb, { shade: 1 }); if (onder) G.poly([p(u0, z0, d0), p(u1, z0, d0), p(u1, z0, d1), p(u0, z0, d1)], VOL, L.PLAIN, cb, { shade: .55 });
    if (zij) { G.poly([p(u1, z0, d1), p(u1, z0, d0), p(u1, z1, d0), p(u1, z1, d1)], VOL, L.PLAIN, cb, { shade: s * .84 }); G.poly([p(u0, z0, d0), p(u0, z0, d1), p(u0, z1, d1), p(u0, z1, d0)], VOL, L.PLAIN, cb, { shade: s * .84 }); }
  }
  /** Is this rectangle completely inside the wall, with a margin? */
  past(u0, u1, z0, z1, m = .03) { const q = this.poly; if (u0 < m || u1 > this.W - m) return false; for (const [u, z] of [[u0 - m, z0 - m], [u1 + m, z0 - m], [u1 + m, z1 + m], [u0 - m, z1 + m], [(u0 + u1) / 2, z1 + m]]) if (!inRing(u, z, q)) return false; for (const p of q) if (p[0] > u0 - m && p[0] < u1 + m && p[1] > z0 - m && p[1] < z1 + m) return false; for (const h of this.monden) if (u0 < h[1] + .06 && u1 > h[0] - .06 && z0 < h[2] + .06) return false; for (const h of this.gaten) if (u0 < h[1] + m && u1 > h[0] - m && z0 < h[3] + m && z1 > h[2] - m) return false; return true; }
  /** Opening with reveals t metres deep. Returns the depth at which the filling belongs: -t, or a little in front of the wall when there is no room for a hole. */
  gat(u0, u1, z0, z1, t, c, la = L.PLAIN, { onder = false } = {}) {
    if (this.G.nep) return -t; if (!this.past(u0, u1, z0, z1)) return .03; this.gaten.push([u0, u1, z0, z1]); const G = this.G, p = (u, z, d) => this.p(u, z, d), d = maal(c, .9);
    G.poly([p(u0, z0, 0), p(u0, z0, -t), p(u0, z1, -t), p(u0, z1, 0)], [[0, 0], [t, 0], [t, 1], [0, 1]], la, d, { shade: .8 }); G.poly([p(u1, z0, -t), p(u1, z0, 0), p(u1, z1, 0), p(u1, z1, -t)], [[0, 0], [t, 0], [t, 1], [0, 1]], la, d, { shade: .8 }); G.poly([p(u0, z1, -t), p(u1, z1, -t), p(u1, z1, 0), p(u0, z1, 0)], VOL, L.PLAIN, d, { shade: .5 }); if (onder) G.poly([p(u0, z0, 0), p(u1, z0, 0), p(u1, z0, -t), p(u0, z0, -t)], VOL, L.PLAIN, d, { shade: 1 });
    return -t;
  }
  /** Triangulates polygon q (u, z) with rectangular holes and adds it to the mesh. */
  gaatjes(q, holes, la, col) {
    const G = this.G, M = G.mesh, [mu, mz] = MAAT[la] ?? [3.2, 2.6], uB = Math.floor(this.U0 / mu) * mu - this.U0, zB = Math.floor(G.grond0 / mz) * mz, U = (u, z) => [(u - uB) / mu, (z - zB) / mz];
    if (!holes.length) return G.poly(q.map(([u, z]) => this.p(u, z)), q.map(([u, z]) => U(u, z)), la, col, { n: this.n, shade: q.map(([, z]) => G.sch(z)) });
    const f = flatten([q, ...holes.map(([a, b, c, d]) => [[a, c], [a, d], [b, d], [b, c]])]), t = earcut(f.vertices, f.holes, 2), id = []; const X = (i) => f.vertices[i * 2], Y = (i) => f.vertices[i * 2 + 1];
    for (let i = 0; i < f.vertices.length / 2; i++) id.push(M.vert(this.p(X(i), Y(i)), U(X(i), Y(i)), la, this.n, col, G.sch(Y(i)), G.seed));
    for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [t[i], t[i + 1], t[i + 2]], s = (X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a)); if (Math.abs(s) < 1e-7) continue; M.idx.push(id[a], id[s > 0 ? b : c], id[s > 0 ? c : b]); }
  }
  /** Window: hole with reveals, the unit (one texture layer), sill and what the style adds. o: { la, c frame colour, t depth (0 = flat on the wall), spiegel, dorpel, latei, muur } */
  raam(u0, u1, z0, z1, { la, c, t = .09, spiegel = false, dorpel = [150, 144, 134], latei = null, muur = [128, 100, 84], omlijst = null, hoog = false } = {}) {
    if (this.G.nep || this.kaal(u0, u1, z0, z1)) return; let d = .025; if (this.G.g.druk && (this.kant !== 'voor' || z0 > this.G.grond0 + 6.5)) t = 0; /* crowded block: windows at the back and high up lie flat, without a hole */ if (t > 0) d = this.gat(u0, u1, z0, z1, t, omlijst ?? muur); this.vlak(u0, u1, z0, z1, d, la, c, { uv: spiegel ? SPIEGEL : VOL, sch: Math.max(.86, this.G.sch(z0)) });
    if (omlijst) { const r = .17, e = .035, sch = { sch: 1 }; this.vlak(u0 - r, u1 + r, z1, z1 + r, e, L.PLAIN, omlijst, sch); this.vlak(u0 - r, u0, z0, z1, e, L.PLAIN, omlijst, sch); this.vlak(u1, u1 + r, z0, z1, e, L.PLAIN, omlijst, sch); }
    if (dorpel && !(t <= 0 && this.G.g.druk)) this.balk(u0 - .04, u1 + .04, z0 - .07, z0, d, .05, L.PLAIN, dorpel, { zij: false, onder: false, boven: !hoog }); if (latei) this.latei(u0, u1, z1 + (omlijst ? .17 : 0), latei);
  }
  /** Lintel above an opening: soldier course or beam, or a flat arch with light stones (latei.boog). */
  latei(u0, u1, z, l) { if (this.G.nep || (this.G.g.druk && this.kant !== 'voor')) return; if (l.boog && this.top(u0) > z + .5 && this.top(u1) > z + .5 && u0 > .2 && u1 < this.W - .2) return this.vlak(u0 - .18, u1 + .18, z, z + .46, .02, L.BOOGSTEEN, l.muur); const B = u1 - u0 + .12; if (this.top((u0 + u1) / 2) < z + .24) return; this.vlak(u0 - .06, u1 + .06, z, z + .21, .02, l.la ?? L.ROLLAAG, l.c, { uv: [[0, 0], [B, 0], [B, 1], [0, 1]] }); }
  /** Round arch: fills the two upper corners of an opening in the plane of the wall. */
  boog(u0, u1, zt, la, col, n = 4) {
    const G = this.G, r = (u1 - u0) / 2, m = u0 + r, zs = zt - r * .92, [mu, mz] = MAAT[la] ?? [3.2, 2.6], uB = Math.floor(this.U0 / mu) * mu - this.U0, zB = Math.floor(G.grond0 / mz) * mz, tri = (q) => G.poly(q.map(([u, z]) => this.p(u, z)), q.map(([u, z]) => [(u - uB) / mu, (z - zB) / mz]), la, col, { n: this.n, shade: q.map(([, z]) => G.sch(z)) });
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const p = (j) => { const a = j / n * Math.PI / 2; return [m + k * r * Math.cos(a), zs + (zt - zs) * Math.sin(a)]; }, c = [m + k * r, zt], q = [c, p(i), p(i + 1)]; if (Math.abs((q[1][0] - c[0]) * (q[2][1] - c[1]) - (q[2][0] - c[0]) * (q[1][1] - c[1])) > 1e-5) tri(k > 0 ? [c, p(i + 1), p(i)] : q); }
  }
  /** Door: frame, leaf, and a light above it when there is room. o: { la leaf layer, c leaf colour, kozijn, t } */
  deur(u0, u1, z0, z1, { la, c, kozijn, t = .1, spiegel = false, muur = [128, 100, 84], blad = 2.12 } = {}) {
    if (this.G.nep || this.kaal(u0, u1, z0, z1, 5)) return; const d = this.G.g.druk && this.kant !== 'voor' ? .02 : this.gat(u0, u1, z0, z1, t, muur, L.PLAIN, { onder: true }), f = .055, sch = Math.max(.86, this.G.sch(z0 + 1)); this.vlak(u0, u1, z0, z1, d, L.PLAIN, kozijn, { sch });
    const zb = Math.min(z1 - f, z0 + blad); this.vlak(u0 + f, u1 - f, z0 + .02, zb, d + .025, la, c, { uv: spiegel ? SPIEGEL : VOL, sch }); if (z1 - zb > .22) this.vlak(u0 + f, u1 - f, zb + f, z1 - f, d + .025, L.R_KLEIN, kozijn, { sch });
  }
}
/** Height of the ground class in front of a wall: is there room to stand? */
export const vrijVoor = (G, w, u, d = 1) => { const [x, y] = w.P(u, d), o = at(x, y); return o >= 0 && (G.ctx.roof.id[o] < 0 || G.ctx.roof.id[o] === G.k); };
