// Level crossings. Measured: posts, St Andrew's crosses and the portal of Vliertwijksestraat (railway register), roads and decks (BGT). Seen on the 8 cm aerial photos: white hatching on the foot and cycle paths, stop lines.
// From photos: shape and colours of the installation (black mast with bell, cross and two lamps, red and white boards, blue sign). Reckoned: a boom goes from its post square over the lanes for its own traffic.
// Invented: what the register types RGP, AG and 'unknown' look like (a red and white post with two lamps); the installation at Loonsebaan, where the register has no posts.
// The booms and burning lamps are drawn in the browser (src/world/spoor/overwegen.js, extra.overwegen) and follow the state that src/transit/overwegen.js reckons from the trains.
import pc from 'polygon-clipping';
import { L } from '../../../src/world/format.js';
import { bbox, inPoly } from '../geo.mjs';
import { prorail } from './bron.mjs';
import { vlak, tekst, paal, staaf, WIT, ROOD, GRIJS } from './bord.mjs';

const Z0 = [[0, 0], [0, 0], [0, 0], [0, 0]], ZW = [38, 40, 43], BLAUW = [30, 84, 172], DEK = [112, 105, 99], LICHT = [232, 232, 228], EIND = 1.62, BUITEN = 3.5; // EIND = flat part of the deck beside a track, BUITEN = there it has come down to the road
const mix = (a, b, t) => a + (b - a) * t, klem = (v, a, b) => Math.max(a, Math.min(b, v));
export class Overwegen {
  constructor(ctx, V, B) { this.ctx = ctx; this.V = V; this.B = B; this.n = { overwegen: 0, bomen: 0 }; const { OFF, HALF } = ctx; this.lijst = V.S.crossings.filter((c) => Math.abs(c.x - OFF.x) < HALF + 40 && Math.abs(-c.z - OFF.y) < HALF + 40).map((c) => this.plek(c)); }
  /** One crossing with an axis system of its own: s along the first track, u to the right of it, 0,0 = the middle. */
  plek(c) {
    const { ctx, V } = this, x = c.x - ctx.OFF.x, y = -c.z - ctx.OFF.y, p = V.p(V.S.edges[c.tracks[0][0]], c.tracks[0][1]), q = { c, x, y, r: [p.dx, p.dy], R: [p.rx, p.ry] };
    q.sporen = c.tracks.map(([e, s]) => { const e1 = V.S.edges[e], m = V.p(e1, s); return { e: e1, s, u: (m.x - x) * q.R[0] + (m.y - y) * q.R[1] }; }).sort((a, b) => a.u - b.u);
    q.weg = ctx.gp.filter((g) => g.level === 0 && /rijbaan|fietspad|voetpad|overweg|verkeerseiland|inrit|parkeer/.test(g.fn ?? '')).map((g) => ({ g, p: g.p, b: bbox(g.p[0]), k: g.fn === 'overweg' ? 'dek' : /rijbaan|inrit/.test(g.fn) ? 'auto' : /fiets|voet/.test(g.fn) ? 'lang' : '' })).filter(({ b }) => b[0] < x + 40 && b[2] > x - 40 && b[1] < y + 40 && b[3] > y - 40); return q;
  }
  xy(q, s, u) { return [q.x + q.r[0] * s + q.R[0] * u, q.y + q.r[1] * s + q.R[1] * u]; }
  su(q, x, y) { const d = [x - q.x, y - q.y]; return [d[0] * q.r[0] + d[1] * q.r[1], d[0] * q.R[0] + d[1] * q.R[1]]; }
  op(q, x, y) { let best = null; for (const w of q.weg) if (x > w.b[0] && x < w.b[2] && y > w.b[1] && y < w.b[3] && inPoly(x, y, w.p) && (!best || (w.k && !best.k))) best = w; return best; }
  /** Lanes met along a ray: [{k: 'auto' | 'lang', a, b}] in metres from the start. */
  straal(q, [x, y], d, van, tot) { const l = []; let k0 = '', a = 0; for (let t = van; t <= tot + .001; t += .2) { let k = t > tot - .1 ? '' : this.op(q, x + d[0] * t, y + d[1] * t)?.k ?? ''; if (k === 'dek') k = k0; /* on the deck: still the same road */ if (k !== k0) { if (k0) l.push({ k: k0, a, b: t }); k0 = k; a = t; } } return l; }

  /** Height of the deck: level with the rails, between the tracks in between, outside them down to the road. */
  hoogte(q, x, y) {
    const [, u] = this.su(q, x, y), T = q.sporen.map((t) => { const s = t.s + this.su(q, x, y)[0] - this.su(q, ...(() => { const m = this.V.p(t.e, t.s); return [m.x, m.y]; })())[0], p = this.V.p(t.e, klem(s, 0, t.e.L)), v = (x - p.x) * p.rx + (y - p.y) * p.ry; return { v, h: p.h - p.c / 1500 * klem(v, -1.5, 1.5) - .006 }; }), a = T[0], b = T.at(-1), H = () => this.ctx.H(x, y) + .012;
    if (a.v < 0) return -a.v <= EIND ? a.h : mix(a.h, H(), klem((-a.v - EIND) / (BUITEN - EIND), 0, 1)); if (b.v > 0) return b.v <= EIND ? b.h : mix(b.h, H(), klem((b.v - EIND) / (BUITEN - EIND), 0, 1));
    let i = 0; while (i + 2 < T.length && T[i + 1].v > 0) i++; const m = T[i], n = T[i + 1], w = m.v - n.v; return m.v <= EIND ? m.h : -n.v <= EIND ? n.h : mix(m.h, n.h, klem((m.v - EIND) / Math.max(.1, w - 2 * EIND), 0, 1));
  }
  dek(q) {
    const { ctx } = this, over = q.weg.filter((w) => w.g.fn === 'overweg'); if (!over.length) return; const S = over.flatMap((w) => w.p[0].map(([x, y]) => this.su(q, x, y)[0])), s0 = Math.min(...S) - .5, s1 = Math.max(...S) + .5, U = q.sporen.map((t) => t.u), banden = [];
    U.forEach((u, i) => { if (!i) banden.push([u - BUITEN, u - 2.5], [u - 2.5, u - EIND], [u - EIND, u - .795]); banden.push([u - .705, u + .705]); if (i + 1 < U.length) banden.push([u + .795, u + EIND], [u + EIND, U[i + 1] - EIND], [U[i + 1] - EIND, U[i + 1] - .795]); else banden.push([u + .795, u + EIND], [u + EIND, u + 2.5], [u + 2.5, u + BUITEN]); });
    const N = Math.ceil((s1 - s0) / 1.5), bocht = (s, u) => { const [x, y] = this.xy(q, s, u), i = q.sporen.reduce((b, t, i) => Math.abs(t.u - u) < Math.abs(q.sporen[b].u - u) ? i : b, 0), t = q.sporen[i], p = this.V.p(t.e, klem(t.s + s, 0, t.e.L)), v = u - t.u; return [p.x + p.rx * v, p.y + p.ry * v, x, y]; }; // follows the curve of the track
    for (const [u0, u1] of banden) if (u1 > u0 + .02) for (let i = 0; i < N; i++) {
      const a = s0 + (s1 - s0) * i / N, b = s0 + (s1 - s0) * (i + 1) / N, Q = [bocht(a, u0), bocht(a, u1), bocht(b, u1), bocht(b, u0)].map((p) => [p[0], p[1]]), B = bbox(Q);
      for (const w of q.weg) { if (!w.g.c || B[0] > w.b[2] || B[2] < w.b[0] || B[1] > w.b[3] || B[3] < w.b[1]) continue; const n = Q.filter(([x, y]) => inPoly(x, y, w.p)).length; let l; if (n === 4) l = [Q]; else { try { l = pc.intersection([[...Q, Q[0]]], w.p).map((p) => p[0].slice(0, -1)); } catch { continue; } }
        for (const P of l) { if (P.length < 3) continue; let o = 0; P.forEach((p, k) => { const r = P[(k + 1) % P.length]; o += p[0] * r[1] - r[0] * p[1]; }); if (Math.abs(o) < .02) continue; const V3 = (o < 0 ? [...P].reverse() : P).map(([x, y]) => [x, y, this.hoogte(q, x, y)]), m = V3.reduce((t, p) => [t[0] + p[0] / V3.length, t[1] + p[1] / V3.length], [0, 0]); if (!ctx.inside(m)) continue; const eigen = w.g.fn === 'overweg'; ctx.ch(...m).ground.poly(V3, eigen ? L.ASPHALT : w.g.c[1], eigen ? DEK : w.g.col ?? w.g.c[2]); } }
    }
    for (const w of over) w.p[0].forEach((a, i) => { const b = w.p[0][(i + 1) % w.p[0].length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(len / 1.2); if (len < .05 || Math.abs((b[0] - a[0]) * q.r[0] + (b[1] - a[1]) * q.r[1]) > len * .7) return; for (let j = 0; j < k; j++) { const p = [0, 1].map((e) => { const t = (j + e) / k; return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }), m = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; if (!ctx.inside(m)) continue; const h = p.map((r) => this.hoogte(q, ...r)); ctx.ch(...m).mesh.poly([[...p[0], h[0] - .3], [...p[1], h[1] - .3], [...p[1], h[1]], [...p[0], h[0]]], Z0, L.PLAIN, [96, 92, 88], { shade: .9, two: true }); } }); // the ends of the deck, towards the ballast
  }
  /** White line on the deck, cut where a rail lies. */
  streep(q, a, b, w = .11, col = LICHT) { // a, b in s, u
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / .24)), d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; let van = null; const zet = (t0, t1) => { const k = Math.max(1, Math.ceil((t1 - t0) * len / 1)); for (let i = 0; i < k; i++) { const P = [[t0 + (t1 - t0) * i / k, -1], [t0 + (t1 - t0) * (i + 1) / k, -1], [t0 + (t1 - t0) * (i + 1) / k, 1], [t0 + (t1 - t0) * i / k, 1]].map(([t, z]) => this.xy(q, mix(a[0], b[0], t) - d[1] * z * w / 2, mix(a[1], b[1], t) + d[0] * z * w / 2)); const m = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2]; if (!this.ctx.inside(m)) continue; const V3 = P.map(([x, y]) => [x, y, this.hoogte(q, x, y) + .012]); const o = (V3[1][0] - V3[0][0]) * (V3[2][1] - V3[0][1]) - (V3[2][0] - V3[0][0]) * (V3[1][1] - V3[0][1]); this.ctx.ch(...m).mesh.poly(o < 0 ? V3.reverse() : V3, Z0, L.PLAIN, col, { shade: this.B.zonAt([...m, V3[0][2]]), n: [0, 0, 1] }); } };
    for (let i = 0; i <= n; i++) { const u = mix(a[1], b[1], i / n), rail = q.sporen.some((t) => Math.abs(Math.abs(u - t.u) - .7535) < .09); if (rail) { if (van !== null && i / n > van + .01) zet(van, (i - .5) / n); van = null; } else van ??= i ? (i - .5) / n : 0; } if (van !== null && van < 1) zet(van, 1);
  }
  /** Hatching on the foot and cycle paths. */
  arcering(q) {
    const U = 4.6, soort = q.c.id === '45.8' ? 'auto' : 'lang', rij = (u) => { const l = []; for (const v of this.straal(q, this.xy(q, 0, u), q.r, -24, 24)) { if (v.k !== soort) continue; const p = l.at(-1); if (p && v.a - p.b < 1.1) p.b = v.b; else l.push({ a: v.a, b: v.b }); } return l; }, A = rij(-U), Z = rij(U); if (!A.length || A.length !== Z.length) return;
    A.forEach((p, i) => { const z = Z[i], b = Math.min(p.b - p.a, z.b - z.a); if (b < 1.2 || b > 9) return; const S = (v, u) => { const k = (u + U) / (2 * U); return mix(mix(p.a + .1, z.a + .1, k), mix(p.b - .1, z.b - .1, k), v); }, E = Math.max(...q.sporen.map((t) => Math.abs(t.u))) + 2.1, kol = b > 3.8 ? 2 : 1, n = Math.max(2, Math.round(2 * E / Math.max(1.9, b / kol))), L1 = (v0, u0, v1, u1) => this.streep(q, [S(v0, u0), u0], [S(v1, u1), u1]);
      for (let k = 0; k <= kol; k++) L1(k / kol, -E, k / kol, E); for (let j = 0; j <= n; j++) { const u = -E + 2 * E * j / n; if (!q.sporen.some((t) => Math.abs(Math.abs(u - t.u) - .7535) < .12)) L1(0, u, 1, u); if (j < n) for (let k = 0; k < kol; k++) { const w = u + 2 * E / n; L1(k / kol, u, (k + 1) / kol, w); L1((k + 1) / kol, u, k / kol, w); } } });
  }

  /** Red and white slanted stripes on a board; o = middle of the lower edge. */
  schrik(M, [x, y, z], n, w, h, sh) { const r = [-n[1], n[0]], P = (u, v) => [x + r[0] * u + n[0] * .006, y + r[1] * u + n[1] * .006, z + v]; for (const [k, c] of [[0, WIT], [.03, [150, 152, 150]]]) vlak(M, [x - n[0] * k, y - n[1] * k, z], k ? [-n[0], -n[1]] : n, w, h, c, { shade: sh }); const st = w / 4; for (let i = -1; i < 5; i++) { const u0 = -w / 2 + i * st, q = [[u0, 0], [u0 + st / 2, 0], [u0 + st / 2 + h, h], [u0 + h, h]].map(([u, v]) => [klem(u, -w / 2, w / 2), v]); if (q[1][0] - q[0][0] + q[2][0] - q[3][0] < .02) continue; M.poly(q.map(([u, v]) => P(u, v)), Z0, L.PLAIN, ROOD, { shade: sh }); } }
  schild(M, x, y, z, n, sh, blauw) { const r = [-n[1], n[0]]; for (const s of [-.5, .5]) paal(M, x + r[0] * s - n[0] * .06, y + r[1] * s - n[1] * .06, z - .2, blauw ? 1.42 : 1.05, .035, ZW, { shade: sh }); for (const v of [.3, .68]) this.schrik(M, [x, y, z + v], n, 1.16, .2, sh); if (blauw) { vlak(M, [x, y, z + 1], n, 1.16, .2, BLAUW, { shade: sh }); vlak(M, [x - n[0] * .03, y - n[1] * .03, z + 1], [-n[0], -n[1]], 1.16, .2, GRIJS, { shade: sh }); tekst(M, [x + n[0] * .008 - r[0] * .26, y + n[1] * .008 - r[1] * .26, z + 1.045], n, 'WACHT', .11, { bg: BLAUW, shade: sh }); } }
  /** Two hooded lamps, unlit; the burning ones come from the browser. */
  lampen(q, M, [x, y], z, n, sh) { const r = [-n[1], n[0]], k = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]); M.box(x + n[0] * .05, y + n[1] * .05, z - .03, .3, .03, .06, L.PLAIN, ZW, { rot: Math.atan2(r[1], r[0]), shade: sh });
    for (const s of [-.25, .25]) { const o = [x + r[0] * s + n[0] * .1, y + r[1] * s + n[1] * .1], P = (p, f, d) => [o[0] + r[0] * p[0] * f + n[0] * d, o[1] + r[1] * p[0] * f + n[1] * d, z + p[1] * f]; M.poly(k.map((p) => P(p, .2, 0)), k.map(() => [0, 0]), L.PLAIN, ZW, { shade: sh }); M.poly([...k].reverse().map((p) => P(p, .2, -.02)), k.map(() => [0, 0]), L.PLAIN, ZW, { shade: sh }); M.poly(k.map((p) => P(p, .125, .012)), k.map(() => [0, 0]), L.PLAIN, [74, 22, 20], { shade: sh }); for (let i = 7; i < 13; i++) { const a = k[i % 8], b = k[(i + 1) % 8]; if (i > 10 && i < 12) continue; const f = i < 11; if (a[1] + b[1] < -.8) continue; M.poly([P(a, .19, 0), P(b, .19, 0), P(b, .2, f ? .32 : .2), P(a, .2, f ? .32 : .2)], Z0, L.PLAIN, ZW, { shade: sh, two: true }); }
      (this.ctx.ch(x, y).extra.overwegen ??= []).push(['l', q.c.id, +(o[0] + n[0] * .03).toFixed(2), +(o[1] + n[1] * .03).toFixed(2), +z.toFixed(2), +Math.atan2(n[0], n[1]).toFixed(3), s > 0 ? 1 : 0]); } }
  kruis(M, [x, y], z, n, sh, dubbel) { const r = [-n[1], n[0]], plank = (cz, a, van, tot) => { const c = Math.cos(a), s = Math.sin(a), P = (t, w, d) => [x + r[0] * (t * c - w * s) + n[0] * d, y + r[1] * (t * c - w * s) + n[1] * d, z + cz + t * s + w * c], st = [van, Math.min(tot, van + .17), Math.max(van, tot - .17), tot]; for (let i = 0; i < 3; i++) if (st[i + 1] > st[i] + .01) { const rood = (i === 0 && van < -.3) || (i === 2 && tot > .3); M.poly([P(st[i], -.065, .09), P(st[i + 1], -.065, .09), P(st[i + 1], .065, .09), P(st[i], .065, .09)], Z0, L.PLAIN, rood ? ROOD : WIT, { shade: sh }); } M.poly([P(tot, -.065, .07), P(van, -.065, .07), P(van, .065, .07), P(tot, .065, .07)], Z0, L.PLAIN, GRIJS, { shade: sh }); };
    plank(0, .42, -.56, .56); plank(0, -.42, -.56, .56); if (dubbel) { plank(-.2, .42, -.56, 0); plank(-.2, -.42, 0, .56); } }

  /** Installation with a boom: n = side it faces, b = direction of the closed boom. */
  ahob(q, [x, y], n, b, len) {
    const { ctx } = this, M = ctx.ch(x, y).mesh, z = ctx.H(x, y), sh = this.B.zonAt([x, y, z + 2]), p = [x - n[0] * .3, y - n[1] * .3], rot = Math.atan2(b[1], b[0]); this.n.bomen++;
    M.box(x - n[0] * .15, y - n[1] * .15, z - .3, .3, .42, .36, L.CONCRETE, [150, 148, 142], { rot, shade: sh }); paal(M, x, y, z, 3.05, .055, ZW, { n: 6, shade: sh }); M.frustum(x, y, z + 3.05, .12, z + 3.27, .1, 8, L.PLAIN, ZW, { shade: sh, cap: true }); // mast, bell
    this.kruis(M, [x, y], z + 2.72, n, sh, q.sporen.length > 1); this.lampen(q, M, [x, y], z + 2.12, n, sh);
    paal(M, ...p, z, .8, .09, ZW, { n: 6, shade: sh }); M.box(...p, z + .8, .17, .13, .56, L.PLAIN, ZW, { rot, shade: sh }); // drive
    (ctx.ch(x, y).extra.overwegen ??= []).push(['b', q.c.id, +p[0].toFixed(2), +p[1].toFixed(2), +(z + 1.1).toFixed(2), +rot.toFixed(4), +len.toFixed(2)]); this.schild(M, x + n[0] * .5 - b[0] * .3, y + n[1] * .5 - b[1] * .3, z, n, sh, true); this.stop(x, y, z, .4);
  }
  stop(x, y, z, r) { const c = this.ctx.ch(x, y); (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((x - c.cx) * 128), Math.round(-(y - c.cy) * 128), Math.round(r * 128), Math.round((z - .3) * 64), Math.round((z + 3) * 64)); }
  lichtpaal(q, [x, y], n) { const M = this.ctx.ch(x, y).mesh, z = this.ctx.H(x, y), sh = this.B.zonAt([x, y, z + 2]); for (let i = 0; i < 7; i++) paal(M, x, y, z + (i ? i * .34 - .1 : -.3), i ? .34 : .54, .06, i & 1 ? WIT : ROOD, { n: 8, shade: sh }); this.lampen(q, M, [x, y], z + 2.1, n, sh); const w = this.op(q, x, y); if (!w) this.schild(M, x + n[0] * .3, y + n[1] * .3, z, n, sh, false); this.stop(x, y, z, .12); }

  /** Direction and length of the boom of a post, and the lanes it closes. */
  boom(q, P) {
    const [s, u] = this.su(q, ...P), k = u > 0 ? 1 : -1, smal = ![-4.6, 4.6].some((u) => this.straal(q, this.xy(q, 0, u), q.r, -16, 16).some((v) => v.k === 'lang')), ruim = smal ? 85 : 25;
    if (smal && this.op(q, ...P)?.k === 'auto') { let e = null; for (let g = 0; g < 360; g += 5) { const d = [Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180)], l = this.straal(q, P, d, 0, 6)[0]; if (l && l.a < .1 && (!e || l.b < e.b)) e = { b: l.b, d }; } // the post stands just inside the outline of the road: the boom points away from the nearest edge
      if (e && e.b < 2.4) { const d = [-e.d[0], -e.d[1]], w = this.straal(q, P, d, 0, 12)[0]?.b ?? 4; let n = [-d[1], d[0]]; if ((n[0] * q.R[0] + n[1] * q.R[1]) * k < 0) n = [-n[0], -n[1]]; return { d, n, van: .2, len: klem((w - e.b) / 2 + e.b, 2.2, 8.6) }; } }
    for (const eigen of [true, false]) { const d0 = (eigen ? -k : k); let best = null; for (let g = -ruim; g <= ruim; g += 5) { const a = g * Math.PI / 180, ds = d0 * Math.cos(a), du = Math.sin(a), d = [q.r[0] * ds + q.R[0] * du, q.r[1] * ds + q.R[1] * du], l = this.straal(q, P, d, 0, 15).filter((v) => eigen || v.k === 'lang'); if (!l.length || l[0].a > 4) continue; const ver = l[0].b + (l[0].a > 0 ? 0 : 2); if (!best || ver < best.ver - .05) best = { ver, d, l }; }
      if (!best) continue; const { l, d } = best; let i = 0, end = l[0].b; const half = (v) => v.b - v.a > (v.k === 'auto' ? 5 : 4.5) ? (v.a + v.b) / 2 : v.b; end = half(l[0]); while (eigen && l[i].k === 'lang' && end === l[i].b && l[i + 1] && l[i + 1].a - l[i].b < .5) { i++; end = half(l[i]); } if (!eigen) while (l[i + 1] && l[i + 1].a - l[i].b < .5) end = l[++i].b;
      let n = [-d[1], d[0]]; if ((n[0] * q.R[0] + n[1] * q.R[1]) * k < 0) n = [-n[0], -n[1]]; return { d, n, van: Math.max(.2, l[0].a), len: klem(end + .1, 2.2, 8.6) }; }
    return null;
  }
  bouw() {
    const { ctx } = this;
    for (const q of this.lijst) {
      if (ctx.inside([q.x, q.y])) this.n.overwegen++; this.dek(q); this.arcering(q); const lok = (o) => [o.point[0] - ctx.OFF.x, o.point[1] - ctx.OFF.y], palen = prorail('Overwegen_10').filter((o) => o.p.REF_OVERWEG_NAAM === q.c.id).map((o) => ({ P: lok(o), t: o.p.PAALINSTALLATIE_TYPE }));
      if (!palen.length) for (const [s, u] of [[-5.9, -5.6], [5.4, 5.6]]) palen.push({ P: this.xy(q, s, u), t: 'AHOB' }); // Loonsebaan: invented
      for (const { P, t } of palen) { if (!ctx.inside(P)) continue; const k = this.su(q, ...P)[1] > 0 ? 1 : -1, b = t === 'AHOB' ? this.boom(q, P) : null; if (!b) { this.lichtpaal(q, P, [q.R[0] * k, q.R[1] * k]); continue; } this.ahob(q, P, b.n, b.d, b.len);
        // stop line in front of the boom
        const M = ctx.ch(...P).mesh, l0 = b.van + .1, l1 = b.len - .1, W = (t, f) => { const x = P[0] + b.d[0] * t + b.n[0] * f, y = P[1] + b.d[1] * t + b.n[1] * f; return [x, y, ctx.H(x, y) + .03]; }, m = Math.max(1, Math.ceil((l1 - l0) / .7)); for (let i = 0; i < m; i++) { const a = mix(l0, l1, i / m), c = mix(l0, l1, (i + 1) / m), mid = W((a + c) / 2, 2.05); if (!this.op(q, mid[0], mid[1])?.k) continue; const V3 = [W(a, 1.9), W(c, 1.9), W(c, 2.2), W(a, 2.2)], o = (V3[1][0] - V3[0][0]) * (V3[2][1] - V3[0][1]) - (V3[2][0] - V3[0][0]) * (V3[1][1] - V3[0][1]); M.poly(o < 0 ? V3.reverse() : V3, Z0, L.PLAIN, LICHT, { shade: this.B.zonAt([V3[0][0], V3[0][1], V3[0][2]]), n: [0, 0, 1] }); } }
      if (q.c.id === '30.8') for (const o of prorail('Overwegen_6')) { const l = o.lines[0].map(([x, y]) => [x - ctx.OFF.x, y - ctx.OFF.y]), a = l[0], e = l.at(-1); if (!ctx.inside(a)) continue; const M = ctx.ch(...a).mesh, z = ctx.H(...a), k = this.su(q, ...a)[1] > 0 ? 1 : -1, n = [q.R[0] * k, q.R[1] * k], sh = this.B.zonAt([...a, z + 4]); paal(M, ...a, z - .3, 6.1, .09, GRIJS, { n: 8, shade: sh }); staaf(M, [...a, z + 5.6], [...e, z + 5.6], .06, GRIJS, { shade: sh, kop: true }); this.stop(...a, z, .12); for (const s of prorail('Overwegen_4')) { const p = lok(s), t = ((p[0] - a[0]) * (e[0] - a[0]) + (p[1] - a[1]) * (e[1] - a[1])) / ((e[0] - a[0]) ** 2 + (e[1] - a[1]) ** 2); if (t < 0 || t > 1.1 || Math.hypot(p[0] - a[0], p[1] - a[1]) > 8) continue; const m = [mix(a[0], e[0], Math.min(1, t)), mix(a[1], e[1], Math.min(1, t))]; this.lampen(q, M, m, z + 5.25, n, sh); staaf(M, [...m, z + 5.2], [...m, z + 5.6], .03, GRIJS, { shade: sh }); } }
    }
    return this.n;
  }
}
