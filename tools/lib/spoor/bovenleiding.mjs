// Overhead line, 1500 V. Measured (railway register): place and number of every post, both ends of every beam, arm and stay; which tracks have a wire.
// From photos: plain steel sections (no lattice), stubs under the beams, brown ribbed insulators, feeder cables on top, bands on posts on a platform.
// Usual Dutch measures, checked against the height data where it shows them: contact wire 5.5 m above the rail, beam at about 7.5 m (yard 8 m). Invented: zigzag, sag, weights.
// The wires themselves are drawn in the browser (src/world/spoor/draden.js) from the stream bin.draad: one record per span.
import { L } from '../../../src/world/format.js';
import { bbox, inPoly } from '../geo.mjs';
import { prorail } from './bron.mjs';
import { project } from './lijn.mjs';
import { vlak, tekst, staaf, WIT } from './bord.mjs';

export const DRAAD = 5.5, KABEL = 1.35; // contact wire above the rail, messenger cable above the contact wire (at a support)
const STAAL = [156, 160, 150], ISO = [92, 56, 40], BETON = [150, 148, 140], VER = 95; // VER = longest span that is still one span
const Z = [[0, 0], [0, 0], [0, 0], [0, 0]];

export class Bovenleiding {
  constructor(ctx, V, B, perrons) {
    this.ctx = ctx; this.V = V; this.B = B; this.perrons = perrons; this.n = { masten: 0, liggers: 0, steunen: 0, overspanningen: 0 };
    const { OFF, HALF } = ctx, lok = (p) => [p[0] - OFF.x, p[1] - OFF.y], bij = (p, m = 200) => Math.abs(p[0]) < HALF + m && Math.abs(p[1]) < HALF + m;
    this.palen = prorail('Energievoorzieningsysteem_1').map((o) => ({ q: lok(o.point), naam: o.p.NAAM ?? '' })).filter((o) => bij(o.q)); this.steun = new Map();
    const lijn = (n, soort) => prorail(n).flatMap((o, i) => (o.lines ?? []).map((l) => ({ id: `${soort}${i}`, soort, a: lok(l[0]), b: lok(l.at(-1)), p: o.p }))).filter((o) => bij(o.a));
    this.liggers = lijn('Energievoorzieningsysteem_3', 'balk'); this.armen = lijn('Energievoorzieningsysteem_2', 'arm'); this.schoren = lijn('Energievoorzieningsysteem_4', 'schoor');
    for (const o of this.palen) { o.t = this.spoor(o.q); o.h = o.t?.p.h ?? ctx.H(...o.q); o.top = 7.8; }
    for (const g of this.liggers) { g.len = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]); g.kr = this.kruisingen(g, .9); g.rail = g.kr.length ? Math.max(...g.kr.map((k) => k.p.h)) : this.spoor(g.a)?.p.h; if (g.rail === undefined) continue; g.hoog = g.len > 14 ? .45 : .3; g.onder = g.rail + (g.len > 14 ? 7.55 : 7.25); g.paal = [g.a, g.b].map((q) => this.paal(q)); for (const p of g.paal) if (p) { p.top = Math.max(p.balk ? p.top : 0, g.onder + g.hoog + .14 - p.h); p.balk = true; } }
    for (const g of this.liggers) if (g.rail !== undefined) for (const k of g.kr) this.zet(k, g);
    for (const g of this.armen) { const pa = this.paal(g.a), pb = this.paal(g.b), p = pa ?? pb; if (!p) continue; const eind = pa ? g.b : g.a, k = this.spoor(eind, 2.2); if (k) { p.arm = true; this.zet(k, { ...g, post: p }); } }
    // posts without a beam or arm in the register, at the usual distance from a track with a wire: they get an arm (invented)
    for (const p of this.palen) if (!p.balk && !p.arm && p.t && p.t.d < 3.4 && p.t.e.el) this.zet(this.spoor(p.q, 3.6), { id: `los${p.naam}`, soort: 'arm', post: p, los: true });
    this.spannen();
  }
  /** Nearest electrified track: { e, s, p, u, d }. */
  spoor(q, reach = 14) { let b = null; const { V } = this, { OFF } = this.ctx; for (const e of V.S.edges) { if (!e.el) continue; const r = project(e, q[0] + OFF.x, -(q[1] + OFF.y), reach); if (r && (!b || r.d < b.d)) b = { e, s: r.s, d: r.d, u: r.side }; } if (b) b.p = V.p(b.e, b.s); return b; }
  paal(q) { let b = null; for (const p of this.palen) { const d = Math.hypot(p.q[0] - q[0], p.q[1] - q[1]); if (d < .9 && (!b || d < b.d)) b = { p, d }; } return b?.p; }
  /** Tracks below a beam: where its line crosses the middle of the track. Two legs of a switch closer than 0.6 m share one support. */
  kruisingen(g, over) {
    const { V } = this, { OFF } = this.ctx, d = [(g.b[0] - g.a[0]) / g.len, (g.b[1] - g.a[1]) / g.len], X = (t) => [g.a[0] + d[0] * t + OFF.x, -(g.a[1] + d[1] * t + OFF.y)], o = [];
    for (const e of V.S.edges) { if (!e.el || !project(e, ...X(g.len / 2), g.len / 2 + 2)) continue; const f = (t) => project(e, ...X(t), 8); let p = null; for (let t = -over; t <= g.len + over + .01; t += 1) { const r = f(t); if (p && r && p.r.side * r.side <= 0 && Math.abs(p.r.side - r.side) < 1.6) { const m = p.t + (t - p.t) * Math.abs(p.r.side) / (Math.abs(p.r.side) + Math.abs(r.side) || 1), q = f(m); if (q && q.d < .3 && q.s > .01 && q.s < e.L - .01) o.push({ e, s: q.s, t: m, p: V.p(e, q.s) }); break; } p = r && { r, t }; } }
    o.sort((a, b) => a.t - b.t || a.e.id - b.e.id); for (let i = 1; i < o.length; i++) if (o[i].t - o[i - 1].t < .6) o[i].met = o[i - 1].met ?? o[i - 1]; return o;
  }
  zet(k, g) { const l = this.steun.get(k.e.id) ?? this.steun.set(k.e.id, []).get(k.e.id); l.push(k.met?.st ?? (k.st = { k, g, id: `${g.id}/${k.e.id}`, p: k.p, s: k.s, e: k.e })); if (k.met) { const st = k.met.st; st.ook = (st.ook ?? []).concat([[k.e.id, k.s]]); } }
  op(st, e) { return st.e.id === e ? st.s : st.ook.find((o) => o[0] === e)[1]; }
  /** Pairs of supports that follow each other along a track, also through switches. */
  spannen() {
    const S = this.V.S, paren = this.paren = new Map(), eind = [];
    for (const [e, l] of this.steun) l.sort((a, b) => this.op(a, e) - this.op(b, e)).forEach((st, i) => { st.nr ??= i; });
    const zoek = (st, e, s, dir, weg, diep) => { // walks from distance s on track e until the next support
      const l = this.steun.get(e.id) ?? [], v = dir > 0 ? l.find((o) => this.op(o, e.id) > s + .5 && o !== st) : [...l].reverse().find((o) => this.op(o, e.id) < s - .5 && o !== st);
      if (v) { const w = weg + Math.abs(this.op(v, e.id) - s); if (w < VER && w > 4) { const key = [st.id, v.id].sort().join('|'); if (!paren.has(key)) paren.set(key, { a: st, b: v, w }); } return; }
      const rest = dir > 0 ? e.L - s : s; if (weg + rest > VER || diep > 5) return; const n = S.nodes[dir > 0 ? e.b : e.a]; for (const [i, j] of n?.go ?? []) { const f = i === e.id ? j : j === e.id ? i : -1; if (f < 0) continue; const F = S.edges[f]; if (!F.el) continue; const na = F.a === (dir > 0 ? e.b : e.a); zoek(st, F, na ? 0 : F.L, na ? 1 : -1, weg + rest, diep + 1); }
    };
    for (const [e, l] of this.steun) for (const st of l) for (const d of [1, -1]) zoek(st, S.edges[e], this.op(st, e), d, 0, 0);
  }
  /** Sideways place of the contact wire at a support: to the outside of a curve, otherwise left and right in turn (it must not wear a groove in the pantograph). */
  zig(st) { const k = st.p.k ?? 0; return Math.abs(k) > 1 / 3500 ? -Math.sign(k) * Math.min(.3, Math.abs(k) * 225) : st.nr & 1 ? .2 : -.2; }

  bouw() { const { ctx } = this; for (const p of this.palen) if (ctx.inside(p.q)) this.mast(p); for (const g of this.liggers) if (g.rail !== undefined && ctx.inside(this.mid(g))) this.ligger(g); const gehad = new Set(); for (const l of this.steun.values()) for (const st of l) if (!gehad.has(st)) { gehad.add(st); if (ctx.inside([st.p.x, st.p.y])) this.ophanging(st); } for (const s of this.schoren) this.schoor(s); this.draden(); return this.n; }
  mid(g) { return [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2]; }
  /** Foot of a post: the ground, or the side of the deck on a viaduct. */
  voet(p) { const h = this.ctx.H(...p.q); return h < p.h - 2.6 ? p.h - .9 : Math.min(h, p.h + 1.2); }
  /** Unit vectors [along the track, towards the track] at a post. */
  assen(p) { const t = p.t?.p; if (!t) return [[0, 1], [1, 0]]; const s = Math.sign(p.t.u) || 1; return [[t.dx, t.dy], [-t.rx * s, -t.ry * s]]; }
  mast(p) {
    const { ctx, B } = this, [x, y] = p.q, M = ctx.ch(x, y).mesh, h0 = p.voet = this.voet(p), top = p.h + p.top, [d, t] = this.assen(p), rot = Math.atan2(d[1], d[0]), sh = B.zonAt([x, y, h0 + 4]), o = (a, b = 0) => [x + t[0] * a + d[0] * b, y + t[1] * a + d[1] * b]; this.n.masten++;
    for (const k of [.125, -.125]) M.box(...o(k), h0, .13, .012, top - h0, L.PLAIN, STAAL, { rot, shade: sh }); for (const k of [1, -1]) { const a = o(-.115 * k, .006 * k), b = o(.115 * k, .006 * k); M.poly([[...b, h0], [...a, h0], [...a, top], [...b, top]], Z, L.PLAIN, STAAL.map((v) => v * .9), { shade: sh * .92 }); } // flanges and web of an H section
    const plat = this.perrons?.vlakken.some((v) => inPoly(x, y, v.p)); if (plat) for (const k of [1.15, 1.6, 2.05]) M.box(x, y, h0 + k, .138, .145, .24, L.PLAIN, [226, 226, 220], { rot, shade: sh, top: false }); else if (ctx.H(x, y) > p.h - 2.6) M.box(x, y, h0 - .3, .36, .36, .42, L.CONCRETE, BETON, { rot, shade: sh });
    const [km, nr] = String(p.naam).split('/'); if (nr) { const q = o(.142), z = h0 + (plat ? 2.5 : 1.9); vlak(M, [...q, z], t, .26, .34, WIT, { shade: sh }); const w = o(.147); tekst(M, [...w, z + .19], t, km, .115, { zwart: true, bg: WIT, shade: sh }); tekst(M, [...w, z + .04], t, nr, .115, { zwart: true, bg: WIT, shade: sh }); }
    const c = ctx.ch(x, y); (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((x - c.cx) * 128), Math.round(-(y - c.cy) * 128), 26, Math.round((h0 - .3) * 64), Math.round((h0 + 4) * 64));
  }
  /** Beam: horizontal H section. */
  ligger(g) {
    const { ctx, B } = this, m = this.mid(g), M = ctx.ch(...m).mesh, d = [(g.b[0] - g.a[0]) / g.len, (g.b[1] - g.a[1]) / g.len], n = [d[1], -d[0]], b = g.hoog > .4 ? .15 : .13, z0 = g.onder, z1 = z0 + g.hoog, sh = B.zonAt([...m, z0]), P = (t, u, z) => [g.a[0] + d[0] * t + n[0] * u, g.a[1] + d[1] * t + n[1] * u, z], A = -.12, E = g.len + .12, f = (pts, s = sh, c = STAAL) => M.poly(pts, Z, L.PLAIN, c, { shade: s }); this.n.liggers++;
    for (const [z, k] of [[z0, 0], [z1 - .03, 1]]) { f([P(A, b, z + .03), P(E, b, z + .03), P(E, -b, z + .03), P(A, -b, z + .03)]); if (!k) f([P(A, -b, z), P(E, -b, z), P(E, b, z), P(A, b, z)], sh * .7); f([P(A, b, z), P(E, b, z), P(E, b, z + .03), P(A, b, z + .03)]); f([P(E, -b, z), P(A, -b, z), P(A, -b, z + .03), P(E, -b, z + .03)]); }
    f([P(A, .008, z0 + .03), P(E, .008, z0 + .03), P(E, .008, z1 - .03), P(A, .008, z1 - .03)], sh * .92, STAAL.map((v) => v * .92)); f([P(E, -.008, z0 + .03), P(A, -.008, z0 + .03), P(A, -.008, z1 - .03), P(E, -.008, z1 - .03)], sh * .92, STAAL.map((v) => v * .92));
  }
  /** Everything between a beam or post and the wires of one track. */
  ophanging(st) {
    const { ctx, B } = this, { p, g } = st, M = ctx.ch(p.x, p.y).mesh, sh = B.zonAt([p.x, p.y, p.h + 6]), P = (u, z) => [p.x + p.rx * u, p.y + p.ry * u, p.h + z], zz = this.zig(st), iso = (a, b, t0, len = .3) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = (t) => a.map((v, i) => v + (b[i] - v) * t / l); staaf(M, q(t0), q(t0 + len), .05, ISO, { shade: sh, kop: true }); }; this.n.steunen++;
    let u, post = null; if (g.soort === 'arm') post = g.post; else for (const q of g.paal) if (q) { const a = (q.q[0] - p.x) * p.rx + (q.q[1] - p.y) * p.ry; if (Math.abs(a) < 3.6 && (!post || Math.abs(a) < Math.abs((post.q[0] - p.x) * p.rx + (post.q[1] - p.y) * p.ry))) post = q; }
    if (post) { u = (post.q[0] - p.x) * p.rx + (post.q[1] - p.y) * p.ry; u -= Math.sign(u) * .13; } else { const t = st.k.t < g.len / 2 ? 1 : -1, b = this.V.naast(p, 5); let s = Math.sign(((g.b[0] - g.a[0]) * p.rx + (g.b[1] - g.a[1]) * p.ry) * t) || 1; const nb = s > 0 ? b.R : b.L; u = s * Math.min(1.75, nb ? Math.abs(nb.d) / 2 : 1.75); if (Math.abs(u) < 1) { s = -s; u = s * 1.75; } staaf(M, P(u, DRAAD + .28), [p.x + p.rx * u, p.y + p.ry * u, g.onder], .06, STAAL, { shade: sh }); }
    const boven = DRAAD + KABEL, a = P(u, boven + .14), b = P(-Math.sign(u) * .1, boven + .03); staaf(M, a, b, .022, STAAL, { shade: sh }); iso(a, b, post ? .5 : .2); // to the messenger cable
    const c = P(u, DRAAD + .42), e = P(zz + Math.sign(u) * .75, DRAAD + .3), f = P(zz, DRAAD + .02); staaf(M, c, e, .02, STAAL, { shade: sh }); staaf(M, e, f, .014, STAAL, { shade: sh }); iso(c, e, post ? .5 : .15); // holds the contact wire sideways
    if (g.soort === 'arm') staaf(M, [post.q[0], post.q[1], post.h + post.top - .15], P(u * .35, boven + .1), .014, STAAL, { shade: sh });
    else { const v = [p.x + p.rx * Math.sign(-u) * .7, p.y + p.ry * Math.sign(-u) * .7], z = g.onder + g.hoog; M.frustum(...v, z, .055, z + .3, .04, 5, L.PLAIN, ISO, { shade: sh, cap: true }); st.voeding = [...v, z + .32]; }
  }
  /** Stay from a post to its anchor, with the weights that keep the wires tight. */
  schoor(s) {
    const a = this.paal(s.a), b = this.paal(s.b), p = a ?? b; if (!p || !this.ctx.inside(p.q)) return; const [x, y] = a ? s.b : s.a, [px, py] = p.q, M = this.ctx.ch(px, py).mesh, h = this.ctx.H(x, y), z = h < p.h - 2.6 ? p.h - .9 : h, l = Math.hypot(x - px, y - py) || 1, d = [(px - x) / l, (py - y) / l], sh = this.B.zonAt([px, py, p.h + 3]), v = p.voet ?? this.voet(p);
    const druk = /Druk/.test(s.p.BOVENLEIDING_SCHOOR_TYPE); staaf(M, [x, y, z + .1], [px, py, p.h + 6.7], druk ? .07 : .022, STAAL, { shade: sh }); if (this.ctx.inside([x, y])) this.ctx.ch(x, y).mesh.box(x, y, z - .3, .3, .3, .45, L.CONCRETE, BETON, { rot: Math.atan2(d[1], d[0]), shade: sh });
    if (!druk && !p.gewicht) { p.gewicht = true; const q = [px + d[0] * .36, py + d[1] * .36]; M.frustum(...q, v + 2.1, .15, v + 3.3, .15, 7, L.CONCRETE, BETON, { shade: sh, cap: true }); staaf(M, [...q, v + 3.3], [...q, p.h + 6.9], .012, STAAL, { shade: sh }); staaf(M, [...q, p.h + 6.9], [px, py, p.h + 6.9], .05, STAAL, { shade: sh }); }
  }
  /** One record per span in the chunk of its middle: both ends (1/64 m, from the chunk centre, z south) and the kind: 0 contact wire + messenger cable, 1 feeder cable. */
  draden() {
    const { ctx } = this, zet = (a, b, soort) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (!ctx.inside(m)) return; const c = ctx.ch(...m), q = (p) => [(p[0] - c.cx) * 64, p[2] * 64, -(p[1] - c.cy) * 64].map(Math.round); (c.bin.draad ??= { t: 'i16', c: 7, d: [] }).d.push(...q(a), ...q(b), soort); this.n.overspanningen++; };
    // The feeder cable runs above the beams: where a bridge or the station passage lies there it would cross the floor at knee height. In reality it is led around; here it stops.
    const vloer = (a, b) => { for (let i = 1; i < 16; i++) { const [x, y, z] = a.map((v, k) => v + (b[k] - v) * i / 16); if (ctx.niv?.dekken(x, y).some((d) => d.z > z - 2.6 && d.z - d.t < z + .3)) { this.n.voedingWeg = (this.n.voedingWeg ?? 0) + 1; return true; } } return false; };
    for (const { a, b } of this.paren.values()) { const P = (st) => { const u = this.zig(st), { p } = st; return [p.x + p.rx * u, p.y + p.ry * u, p.h + DRAAD]; }, V = (st) => { if (st.g.soort !== 'balk') return null; const { p, g } = st, u = this.voedKant(st); return [p.x + p.rx * u, p.y + p.ry * u, g.onder + g.hoog + .32]; }, va = V(a), vb = V(b); zet(P(a), P(b), 0); if (va && vb && !vloer(va, vb)) zet(va, vb, 1); }
  }
  /** Side of the feeder cable on top of the beam: the same rule as in ophanging, also for supports in the next tile. */
  voedKant(st) { const { p, g } = st; let post = null, best = 9; for (const q of g.paal) if (q) { const a = (q.q[0] - p.x) * p.rx + (q.q[1] - p.y) * p.ry; if (Math.abs(a) < 3.6 && Math.abs(a) < best) { best = Math.abs(a); post = a; } } if (post !== null) return -Math.sign(post) * .7; const t = st.k.t < g.len / 2 ? 1 : -1, b = this.V.naast(p, 5); let s = Math.sign(((g.b[0] - g.a[0]) * p.rx + (g.b[1] - g.a[1]) * p.ry) * t) || 1; const nb = s > 0 ? b.R : b.L; if (Math.min(1.75, nb ? Math.abs(nb.d) / 2 : 1.75) < 1) s = -s; return -s * .7; }
  /** Posts and beams for the distance. */
  ver(farAt) {
    const { ctx } = this, box = (M, a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), t = d.map((v) => v / l), s = Math.abs(t[2]) > .9 ? [[1, 0, 0], [0, 1, 0]] : [[t[1], -t[0], 0], [0, 0, 1]], P = (q, i) => { const [c, e] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return q.map((v, k) => v + (s[0][k] * c + s[1][k] * e) * r); }; for (let i = 0; i < 4; i++) { const q = [P(a, i + 1), P(a, i), P(b, i), P(b, i + 1)]; M.poly(Math.abs(t[2]) > .9 && t[2] > 0 ? q : q, Z, L.PLAIN, STAAL, {}); } };
    for (const p of this.palen) if (ctx.inside(p.q)) box(farAt(...p.q), [...p.q, p.voet ?? this.voet(p)], [...p.q, p.h + p.top], .13); for (const g of this.liggers) if (g.rail !== undefined && ctx.inside(this.mid(g))) box(farAt(...this.mid(g)), [...g.a, g.onder + g.hoog / 2], [...g.b, g.onder + g.hoog / 2], g.hoog / 2);
  }
}
