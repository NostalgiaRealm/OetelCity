// The track itself: ballast, sleepers, rails, switches, crossings, buffer stops. Line, height and cant come from the railway's own design data (public/ov/spoor.json), measured.
// From photos: kind of sleeper, the look of switches. Invented (Dutch standard measures): profile of the ballast, rail 54E1, sleeper distance 0.6 m, length of check rails.
import { L, SURFACE as S, SUN, PROP } from '../../../src/world/format.js';
import { R, N, RES, MIN, at } from '../ground.mjs';
import { fillPoly, bbox, inPoly, ringArea } from '../geo.mjs';
import { houten } from './veld.mjs';
import { stations } from './lijn.mjs';

export const RAIL = .7535, KOP = .036; // middle of the rail head from the middle of the track, half its width: gauge 1.435 m
const BED = -.18, STEEN = [122, 113, 103], KRUIS = RAIL * 2; // top of the sleepers under the rail top; stone colour; distance between two tracks at which their inner rails cross
const TOP = [176, 172, 164], ZIJ = [84, 65, 53], VOET = [76, 60, 49], DOF = [142, 124, 108]; // running surface, side, foot; DOF = running surface of a track that is hardly used
// cross-section of a rail from the left foot over the top to the right foot: [sideways, height, colour of the face that starts here]
const PROFIEL = [[-.07, -.158, VOET], [-.012, -.14, VOET], [-KOP, -.036, ZIJ], [-KOP, 0, TOP], [KOP, 0, ZIJ], [KOP, -.036, VOET], [.012, -.14, VOET], [.07, -.158, null]];
const sl = Math.hypot(SUN[0], SUN[2]), SX = SUN[0] / sl, SY = -SUN[2] / sl, STIJG = SUN[1] / sl;
/** 1 in the sun, .75 in the shade of a building or tree (same rule as the lightmap of the ground, so track and ground get dark together). staat = cells with something that is really there, see schaduwen(). */
export const zon = (dsm, x, y, h, staat) => { for (let d = 1.5; d < 60; d += .7) { const o = at(x + SX * d, y + SY * d); if (o < 0) break; if (staat[o] && dsm.a[o] > h + d * STIJG + .3) return .75; } return 1; };
/** Buildings and mapped trees throw shade; trains, stalls and the station hall in the height scan do not. */
function schaduwen({ bld, props }) { const m = new Uint8Array(N * N); for (let o = 0; o < m.length; o++) if (bld[o]) m[o] = 1; for (const p of props) if ((p.t ?? PROP.TREE) === PROP.TREE) { const r = Math.min(4, 1 + p.size * .25), c = Math.ceil(r / RES), o = at(p.x, p.y); if (o >= 0) for (let b = -c; b <= c; b++) for (let a = -c; a <= c; a++) if (a * a + b * b <= c * c) m[o + b * N + a] = 1; } return m; }
const helder = (c, f = 1.117) => c.map((v) => Math.min(255, v * f)); // the ground is lit a little brighter than the meshes

/** Ground under the track: the 4 m grid follows the bed exactly, so that no grass or street lies on the sleepers. */
/** Cells with something below them (tunnel, underpass). The ground model belongs to the floor of the tunnel there: whoever knows the height of the street above it writes the surface model only. */
export function onderlangs(gp) { const u = new Uint8Array(N * N); for (const g of gp) if (g.level < 0) fillPoly(R, g.p, (o) => { u[o] = 1; }); return u; }

export function grondSpoor(ctx, V) {
  const { gp, dtm, dsm } = ctx, best = new Float32Array(N * N).fill(99), doel = new Float32Array(N * N), D = 7; let n = 0;
  const over = gp.filter((g) => g.level === 0 && g.fn === 'overweg'), dek = new Uint8Array(N * N); for (const g of over) fillPoly(R, g.p, (o) => { dek[o] = 1; });
  // decks, and the street above a tunnel, get their height from the surface model. It misses under the station roof, or sees the roof, wires and masts: the bed of the track is known better from the rails.
  // Only for polygons of the track itself, and on bridges not at their edges: there the levels compare neighbours to see which polygons are one deck, and a road viaduct over the track keeps its own height
  const onder = onderlangs(gp), vlak = new Int32Array(N * N); for (const [k, g] of gp.entries()) if (g.fn === 'spoorbaan' && g.level >= 0) fillPoly(R, g.p, (o) => { if (g.level > 0 || onder[o]) vlak[o] = g.level > 0 ? k + 1 : -k - 1; });
  const binnen = (o) => [1, -1, N, -N].every((q) => vlak[o + q] === vlak[o] && vlak[o + 2 * q] === vlak[o]);
  for (const e of [...V.E, ...V.oud]) for (let s = 0; s <= e.L; s += .4) { const p = V.p(e, s); if (Math.abs(p.x) > -MIN + D || Math.abs(p.y) > -MIN + D) { s += 3; continue; } for (let u = -D; u <= D; u += .4) { const o = at(p.x + p.rx * u, p.y + p.ry * u), a = Math.abs(u); if (o >= 0 && a < best[o]) { best[o] = a; doel[o] = p.h - p.c / 1500 * Math.max(-1.5, Math.min(1.5, u)); } } }
  for (let o = 0; o < N * N; o++) { const d = best[o]; if (d > D) continue; const z = dtm.a[o], t = doel[o] - .26; if (vlak[o]) { const ver = !(Math.abs(dsm.a[o] - t) < .6); if (vlak[o] < 0 ? ver || d <= 3 : !ver && d <= 3 && binnen(o)) dsm.a[o] = t; } if (onder[o] || vlak[o] > 0 || (z === z && Math.abs(z - t) > 1)) continue; // a bridge or a viaduct: the ground model belongs to what lies below it
    if (dek[o]) { dtm.a[o] = doel[o] - .015; n++; } else if (d <= 3) { dtm.a[o] = t; n++; } else if (z === z) dtm.a[o] = Math.min(z, t + (d - 3) * .35); }
  for (const g of gp) if (g.fn === 'spoorbaan') g.c = [S.YARD, L.BALLAST, STEEN, .55]; // class YARD: you can walk there, but it is no street (no kerbs, no cars)
  // the footings and abutments of a railway viaduct are no street either: the levels would compare the height of the deck with them, and lay the ledges beside the track far too low
  for (const g of gp) if (g.kind === 'brug' && g.part !== 'dek' && g.level >= 0) { const b = bbox(g.p[0]), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2, o = at(x, y); if (o >= 0 && V.bij(x, y, 9).some(({ p }) => !(p.h - dtm.a[o] < 3))) g.c = [S.YARD, ...g.c.slice(1)]; }
  // narrow strips of grass on the slope of an embankment: the levels lay every narrow strip flat, like a kerb or a traffic island, and an embankment would become a staircase. Only a 'weg' keeps its slope
  const smal = (p) => { let l = 0, A = 0; p.forEach((r, i) => { A += Math.abs(ringArea(r)) * (i ? -1 : 1); r.forEach((a, j) => { const b = r[(j + 1) % r.length]; l += Math.hypot(a[0] - b[0], a[1] - b[1]); }); }); return 2 * A / l < 2.6; };
  for (const g of gp) if (g.level === 0 && g.c[0] === S.GREEN && g.kind === 'groen' && smal(g.p) && g.p[0].filter(([x, y]) => V.bij(x, y, 10)[0]).length > g.p[0].length * .5) g.kind = 'weg';
  return n;
}

export class Baan {
  constructor(ctx, V) {
    this.ctx = ctx; this.V = V; this.n = { m: 0, wissels: 0, kruisingen: 0 }; this.lijsten = new Map(); this.staat = schaduwen(ctx);
    const idx = new Int16Array(N * N).fill(-1); ctx.gp.forEach((g, k) => { if (g.fn === 'spoorbaan' && g.col) fillPoly(R, g.p, (o) => { idx[o] = k; }); }); this.idx = idx;
    this.over = ctx.gp.filter((g) => g.level === 0 && g.fn === 'overweg').map((g) => ({ p: g.p, b: bbox(g.p[0]) }));
  }
  /** Colour of the stones here: that of the ground polygon (mean of the aerial photo). */
  steen(x, y) { const o = at(x, y), k = o < 0 ? -1 : this.idx[o]; return k < 0 ? STEEN : this.ctx.gp[k].col; }
  zon(p, u = 0) { return zon(this.ctx.dsm, p.x + p.rx * u, p.y + p.ry * u, p.h, this.staat); }
  zonAt([x, y, h]) { return zon(this.ctx.dsm, x, y, h, this.staat); }
  /** Is this place a bridge or viaduct? */
  brug(p) { const { niv, H } = this.ctx; return (niv ? niv.laag(p.x, p.y) : H(p.x, p.y)) < p.h - 1; }
  opOverweg(x, y) { return this.over.some((g) => x > g.b[0] && x < g.b[2] && y > g.b[1] && y < g.b[3] && inPoly(x, y, g.p)); }

  /** Places where the inner rails of two diverging tracks cross (the frog of a switch): [{s, side, open}] per track. */
  punten(e) {
    if (e.punten) return e.punten; const l = e.punten = [], { V } = this;
    for (const end of [0, 1]) { const s0 = end ? e.L : 0, dir = end ? -1 : 1; let prev = null; for (let t = 1; t <= Math.min(60, e.L); t += 1) { const p = V.p(e, s0 + dir * t), n = V.naast(p, 3); const q = ['L', 'R'].map((k) => [k, n[k]]).filter(([, x]) => x && this.zelfdeKnoop(e, end, x.e)); if (!q.length) { prev = null; if (t > 4 && !n.L && !n.R) break; continue; }
      for (const [k, x] of q) { if (prev?.k === k && prev.d < KRUIS && x.d >= KRUIS) { const u = t - 1 + (KRUIS - prev.d) / (x.d - prev.d); l.push({ s: s0 + dir * u, dir, side: k === 'R' ? 1 : -1, slope: x.d - prev.d, n: x.e }); } prev = { k, d: x.d }; } } }
    return l;
  }
  zelfdeKnoop(e, end, n) { const k = end ? e.b : e.a; return n.a === k || n.b === k; }

  /** Rail along track e from s0 to s1; u(s) = sideways place of its middle, w(s) = [left, right] edge of the head from there. light: only the head (blades, check rails). */
  rail(e, s0, s1, u, { w = null, licht = false, top = TOP, dz = 0, schuin = 0 } = {}) {
    const { V, ctx } = this, L0 = this.lijst(e).filter((s) => s > s0 + .05 && s < s1 - .05), S = [s0, ...L0, s1];
    if (w || schuin) { const n = Math.ceil((s1 - s0) / .8); for (let i = 1; i < n; i++) S.push(s0 + (s1 - s0) * i / n); S.sort((a, b) => a - b); }
    for (let i = 0; i + 1 < S.length; i++) { const a = V.p(e, S[i]), b = V.p(e, S[i + 1]), m = [(a.x + b.x) / 2, (a.y + b.y) / 2]; if (S[i + 1] - S[i] < .01 || !ctx.inside(m)) continue; this.stuk(ctx.ch(...m).mesh, a, b, u(a.s), u(b.s), w?.(a.s), w?.(b.s), licht, top, dz, [this.zon(a), this.zon(b)]); }
  }
  stuk(M, a, b, ua, ub, wa, wb, licht, top, dz, sh) {
    const { V } = this, P = licht ? PROFIEL.slice(2, 6) : PROFIEL, at1 = (p, u, w, [x, z]) => V.pt(p, u + (w && Math.abs(x) >= KOP - 1e-6 ? (x < 0 ? Math.max(x, w[0]) : Math.min(x, w[1])) : x), z + dz);
    for (let i = 0; i + 1 < P.length; i++) { const c = P[i][2] === TOP ? top : P[i][2], q = [at1(a, ua, wa, P[i]), at1(a, ua, wa, P[i + 1]), at1(b, ub, wb, P[i + 1]), at1(b, ub, wb, P[i])]; M.poly(q, [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, c, { shade: [sh[0], sh[0], sh[1], sh[1]] }); }
  }
  lijst(e) { let l = this.lijsten.get(e); if (!l) { const x = []; for (const q of this.punten(e)) for (const d of [-.06, -.004]) x.push(q.s + q.dir * d / q.slope); this.lijsten.set(e, l = this.V.lijst(e, x)); } return l; }

  /** One cross-section: how far the sleepers go to each side and three points of the ballast beside them. */
  snede(p) {
    const n = this.V.naast(p), brug = this.brug(p), o = { p, n };
    for (const [k, sg] of [['L', -1], ['R', 1]]) {
      const q = n[k], half = q && q.d < 2.8 ? q.d / 2 : 1.4, a = this.V.pt(p, sg * half, BED); let P;
      if (q && q.d < 2.8) P = [a, a, a];
      else if (q && q.d < 7.2 && Math.abs(q.h - p.h) < .6) { const m = [(p.x + q.p.x) / 2, (p.y + q.p.y) / 2, (p.h + q.h) / 2 - .2]; P = [a, [(a[0] + m[0]) / 2, (a[1] + m[1]) / 2, (a[2] + m[2]) / 2 - .01], m]; }
      else { const b = this.V.pt(p, sg * 1.78, BED - .02); let c; if (brug) c = this.V.pt(p, sg * 2, BED - .16); else for (let d = .1; ; d += .15) { c = this.V.pt(p, sg * (1.78 + 1.5 * d), BED - .02 - d); if (d > 1.2 || this.ctx.H(c[0], c[1]) > c[2] + .06) break; } P = [a, b, c]; }
      o[k] = { half, P };
    }
    return o;
  }
  spoor(e) {
    const { V, ctx, n } = this, S = this.lijst(e), aantal = Math.max(1, Math.round(e.L / .6)), v = (s) => s / e.L * aantal / 4, laag = houten(e) ? L.SPOOR_HOUT : L.SPOOR_BETON; let last = null;
    for (let i = 0; i + 1 < S.length; i++) {
      const a = V.p(e, S[i]), b = V.p(e, S[i + 1]), m = [(a.x + b.x) / 2, (a.y + b.y) / 2]; if (!ctx.inside(m)) { last = null; continue; }
      n.m += S[i + 1] - S[i]; const A = last?.p.s === S[i] ? last : this.snede(a), B = last = this.snede(b), c = ctx.ch(...m), col = this.steen(...m);
      // sleepers: in pieces where the shade changes on the way
      const T = [0, 1], len = S[i + 1] - S[i], k = Math.floor(len / 2); if (k > 1) { const z = Array.from({ length: k + 1 }, (_, j) => this.zon(V.p(e, S[i] + len * j / k))); for (let j = 0; j < k; j++) if (z[j] !== z[j + 1]) T.push(j / k, (j + 1) / k); T.sort((p, q) => p - q); }
      const v0 = Math.floor(v(S[i])), mix = (p, q, t) => p.map((x, j) => x + (q[j] - x) * t);
      for (let j = 0; j + 1 < T.length; j++) { const [t0, t1] = [T[j], T[j + 1]]; if (t1 - t0 < 1e-6) continue; const s0 = S[i] + len * t0, s1 = S[i] + len * t1, z0 = this.zon(V.p(e, s0)), z1 = this.zon(V.p(e, s1)), U = (X, k2, t) => (k2 === 'L' ? 1.4 - (A.L.half + (B.L.half - A.L.half) * t) : 1.4 + A.R.half + (B.R.half - A.R.half) * t) / 2.8;
        c.mesh.poly([mix(A.L.P[0], B.L.P[0], t0), mix(A.R.P[0], B.R.P[0], t0), mix(A.R.P[0], B.R.P[0], t1), mix(A.L.P[0], B.L.P[0], t1)], [[U(A, 'L', t0), v(s0) - v0], [U(A, 'R', t0), v(s0) - v0], [U(B, 'R', t1), v(s1) - v0], [U(B, 'L', t1), v(s1) - v0]], laag, helder(col), { shade: [z0, z0, z1, z1], n: [0, 0, 1, 1] }); }
      for (const k2 of ['L', 'R']) for (let j = 0; j < 2; j++) { const q = [A[k2].P[j], A[k2].P[j + 1], B[k2].P[j + 1], B[k2].P[j]]; if (Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]) < .02) continue; c.ground.poly(k2 === 'R' ? q : q.reverse(), L.BALLAST, col); }
    }
    this.rails(e);
  }
  rails(e) {
    const { V, ctx } = this, S = this.lijst(e), P = this.punten(e), dof = e.oud || /^40\d/.test(e.n) ? DOF : TOP, memo = new Map();
    const naast = (s) => { let r = memo.get(s); if (!r) memo.set(s, r = V.naast(V.p(e, s), 3)); return r; };
    for (const sg of [-1, 1]) for (let i = 0; i + 1 < S.length; i++) {
      const a = V.p(e, S[i]), b = V.p(e, S[i + 1]), m = [(a.x + b.x) / 2, (a.y + b.y) / 2]; if (!ctx.inside(m)) continue; const mid = (S[i] + S[i + 1]) / 2;
      if (P.some((q) => q.side === sg && (mid - q.s) * q.dir < 0 && (mid - q.s) * q.dir > -.06 / q.slope)) continue; // the gap of the frog, where wheel flanges cross
      const w = (s) => { const q = naast(s)[sg > 0 ? 'R' : 'L']; return q && q.d < KOP * 2 ? (sg > 0 ? [-KOP, q.d - KOP] : [KOP - q.d, KOP]) : null; }, wa = w(a.s), wb = w(b.s), blad = wa || wb;
      if (blad && Math.min(...[wa, wb].map((x) => x ? x[1] - x[0] : 1)) < .001 && Math.max(...[wa, wb].map((x) => x ? x[1] - x[0] : 1)) < .004) continue;
      this.stuk(ctx.ch(...m).mesh, a, b, sg * RAIL, sg * RAIL, wa, wb, !!blad, dof, 0, [this.zon(a), this.zon(b)]);
    }
    for (const q of P) { // wing rail beyond the frog and check rail along the other rail
      this.n.wissels += ctx.inside([V.p(e, q.s).x, V.p(e, q.s).y]) ? .5 : 0; const f = (t) => Math.max(0, Math.min(e.L, q.s + q.dir * t)), g = q.slope, span = (t0, t1, u) => { const [x, y] = [f(t0), f(t1)].sort((p, r) => p - r); if (y - x > .3) this.rail(e, x, y, u, { licht: true, top: ZIJ, schuin: 1, dz: .004 }); };
      const t = (s) => (s - q.s) * q.dir; span(-.05 / g, .13 / g, (s) => q.side * (.6365 - Math.max(0, t(s) - .09 / g) * .06)); span(-2.2, 1.6, (s) => -q.side * (.6415 - Math.max(0, Math.abs(t(s) + .3) - 1.3) * .06));
    }
  }
  /** Where the grass beside the bed, or the next strip of grass on the embankment, lies lower, the levels draw an upright edge of up to 1.5 m: an embankment would become a staircase. The stones or the grass
      simply run down there (1 : 1.2). `vloer`: where the edge is too high to step over (0.6 m, src/world/query.js), the slope is a floor of its own; that costs 10 to 20 kB per chunk, so not for the lower ones. */
  schouders(vloer) {
    const { ctx, n, V } = this, { gp, niv, inside } = ctx, soort = (g) => g.level !== 0 ? 0 : g.fn === 'spoorbaan' ? 1 : g.c[0] === S.GREEN ? 2 : 0; n.schouder = n.talud = n.klim = 0;
    // the levels put an invisible wall at every step of more than 0.5 m, as high as the highest point of the piece: on a slope it would stop the player halfway
    const muur = new Map(), weg = new Set(), vak = (x, y) => Math.round(x) * 8192 + Math.round(y), half = (s) => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2]; for (const s of ctx.segs) if (s.lo !== undefined) { const c = vak(...half(s)); muur.has(c) ? muur.get(c).push(s) : muur.set(c, [s]); }
    gp.forEach((g, k) => { const wat = soort(g); if (!wat) return;
      g.p.forEach((ring, i) => { const m = ring.length - (Math.hypot(ring[0][0] - ring.at(-1)[0], ring[0][1] - ring.at(-1)[1]) < 1e-6 ? 1 : 0), kant = (ringArea(ring) > 0 ? 1 : -1) * (i ? -1 : 1);
        for (let j = 0; j < m; j++) { const p = ring[j], q = ring[(j + 1) % m], len = Math.hypot(q[0] - p[0], q[1] - p[1]), delen = Math.max(1, Math.ceil(len / 2)); if (len < .15) continue; const u = [(q[1] - p[1]) / len * kant, -(q[0] - p[0]) / len * kant]; // outward
          for (let d = 0; d < delen; d++) { const E = [d / delen, (d + 1) / delen].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]), mid = [(E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2]; if (!inside(mid)) continue;
            const o = at(mid[0] + u[0] * .4, mid[1] + u[1] * .4), l = o < 0 ? -1 : niv.pid0[o]; if (l < 0 || l === k || !soort(gp[l]) || niv.base[o] !== l) continue;
            const Z = E.map((e) => [niv.own(k, ...e), niv.own(l, ...e)]), h = Z.map(([a, b]) => a - b), hoog = Math.max(...h); if (!(hoog > .12 && hoog < (wat === 1 ? 1.3 : 2.2) && Math.min(...h) > -.05) || !V.bij(...mid, 25)[0]) continue;
            const w = h.map((v) => .1 + 1.2 * Math.max(.05, v)), voet = E.map((e, x) => { const v = [e[0] + u[0] * w[x], e[1] + u[1] * w[x]]; return [...v, Math.min(Z[x][0], ctx.H(...v)) + .015]; }), top = E.map((e, x) => [...e, Z[x][0] + .015]), P = [top[0], voet[0], voet[1], top[1]];
            ctx.ch(...mid).ground.poly(kant > 0 ? P : P.reverse(), wat === 1 ? L.BALLAST : g.c[1], g.col ?? (wat === 1 ? STEEN : g.c[2])); n[wat === 1 ? 'schouder' : 'talud'] += len / delen;
            if (hoog > .45) { const lang = len / delen, r = [(E[1][0] - E[0][0]) / lang, (E[1][1] - E[0][1]) / lang]; 
              for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) for (const s of muur.get(vak(mid[0] + a, mid[1] + b)) ?? []) { const c = half(s), f = [c[0] - E[0][0], c[1] - E[0][1]], t = f[0] * r[0] + f[1] * r[1]; if (Math.abs(f[0] * u[0] + f[1] * u[1]) < .12 && t > -.1 && t < lang + .1) weg.add(s); }
              if (hoog < .62) continue; n.klim += lang; vloer.add([[P.map((v) => [v[0], v[1]])]], (x, y) => { const a = [x - E[0][0], y - E[0][1]], t = Math.min(1, Math.max(0, (a[0] * r[0] + a[1] * r[1]) / lang)), z = (v) => v[0][2] + (v[1][2] - v[0][2]) * t; return z(top) + (z(voet) - z(top)) * Math.min(1, Math.max(0, (a[0] * u[0] + a[1] * u[1]) / (w[0] + (w[1] - w[0]) * t))); }, wat === 1 ? S.YARD : S.GREEN); } } } }); }); for (let i = ctx.segs.length; i--;) if (weg.has(ctx.segs[i])) ctx.segs.splice(i, 1);
  }
  /** For the distance: the picture of the track on a strip that follows the ground; the rails are painted in it. */
  ver(e, farAt) {
    const { V, ctx } = this, S = stations(e, 0, e.L, .12, 100), laag = houten(e) ? L.SPOOR_HOUT : L.SPOOR_BETON; for (let i = 0; i + 1 < S.length; i++) {
      const a = V.p(e, S[i]), b = V.p(e, S[i + 1]), k = Math.max(1, Math.ceil((S[i + 1] - S[i]) / 100)), m = [(a.x + b.x) / 2, (a.y + b.y) / 2]; if (!ctx.inside(m)) continue; const l = (S[i + 1] - S[i]) / 2.4;
      farAt(...m).poly([V.pt(a, -1.4, -.04), V.pt(a, 1.4, -.04), V.pt(b, 1.4, -.04), V.pt(b, -1.4, -.04)], [[0, 0], [1, 0], [1, l], [0, l]], laag, helder(this.steen(...m)), { n: [0, 0, 1, 1] }); }
  }
  /** Buffer stop: steel frame with a red and white beam. p = frame of the track at its end, dir = 1 when a train comes from smaller s. */
  stootjuk(x, y, h, az) {
    const M = this.ctx.ch(x, y).mesh, rot = -az, ux = Math.sin(az), uy = Math.cos(az), rx = uy, ry = -ux, o = (a, b) => [x + ux * a + rx * b, y + uy * a + ry * b], IJZER = [84, 78, 72]; // az = direction in which a train runs against it
    for (const b of [-RAIL, RAIL]) { M.box(...o(.1, b), h - .16, .07, .07, 1.05, L.PLAIN, IJZER, { rot }); for (let k = 0; k < 3; k++) M.box(...o(.45 + k * .5, b), h - .16, .06, .27, .82 - k * .26, L.PLAIN, IJZER, { rot }); }
    for (let k = 0; k < 6; k++) M.box(...o(-.02, -1.05 + k * .42), h + .72, .21, .09, .34, L.PLAIN, k & 1 ? [224, 220, 210] : [186, 38, 34], { rot }); M.box(...o(-.12, 0), h + .98, .1, .06, .2, L.PLAIN, [176, 40, 36], { rot }); // the beam and its lamp
  }
}
