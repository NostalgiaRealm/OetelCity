// Platforms of 's-Hertogenbosch, 's-Hertogenbosch Oost and Rosmalen: surface, edge, guide line, shelters, signs and furniture.
// Measured: outline (register), edge line, height above the rail, length, place of roofs, rooms, lifts and stairs (register, height data).
// From photos: colours, paving, shape of the shelters, signs, lamps. Invented: exact place of lamps, benches, bins and signs (at the usual distances, never in the way of a door or stair).
// Main station: roof over the platforms, its columns, the footbridge, stairs and the building are not made here (district builder of the station).
import pc from 'polygon-clipping';
import { L, SURFACE as S, WALL, PROP } from '../../../src/world/format.js';
import { R, N, at } from '../ground.mjs';
import { fillPoly, bbox, inPoly, ringArea } from '../geo.mjs';
import { prorail } from './bron.mjs';
import { onderlangs } from './baan.mjs';
import { vlak, tekst, bord, paal, staaf, breedte, BLAUW, WIT, GEEL, ZWART, GRIJS, DONKER, ROOD } from './bord.mjs';

const mm = (p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]));
/** Look per station: floor and edge colours, guide line (colour, middle and width in metres from the edge). */
const STIJL = {
  Ht: { naam: "'s-Hertogenbosch", vloer: [L.PAVER, [122, 118, 113], .25], rand: [148, 144, 136], lijn: [[196, 186, 160], 2.05, .6] },
  Hto: { naam: "'s-Hertogenbosch Oost", vloer: [L.SLABS, [170, 168, 160], .3], rand: [164, 162, 156], lijn: [[182, 180, 172], 1.85, .4] },
  Rs: { naam: 'Rosmalen', vloer: [L.PAVER, [152, 118, 100], .3], rand: [156, 126, 108], lijn: [[204, 194, 170], 1.95, .6] },
};
/** Shelters in platform coordinates, measured: s along the track (m), w from the platform edge (m). kamer = closed room, lift = lift tower, trap = opening to the stairs. */
const KAPPEN = [
  { P: 'Hto:1', soort: 'oost', s: [10262.6, 10277.9], w: [1, 6.8], kamer: [10267.2, 10277.9, 3, 6.7], lift: [10262.2, 10264.8, 6.9, 9.4] },
  { P: 'Hto:2', soort: 'oost', s: [10265.3, 10280.3], w: [1, 6.8], kamer: [10269.9, 10280.3, 3.2, 6.8], lift: [10265, 10267.3, 7, 9.7] },
  { P: 'Rs:1', soort: 'rosmalen', s: [6425.3, 6448.7], w: [.4, 7.2], kamer: [6430.6, 6447.6, 3.3, 6.6] },
  { P: 'Rs:2', soort: 'rosmalen', s: [6426.3, 6437.1], w: [.3, 7.2], kamer: [6426.7, 6436.6, 3.3, 6.6] },
];

export class Perrons {
  constructor(ctx, V) {
    this.ctx = ctx; this.V = V; const near = new Set(V.E), H = ctx.HALF + 60;
    this.P = V.S.platforms.filter((p) => p.p.some(([e, s0, s1]) => { // only platforms that lie here: a track runs on through many tiles
      if (!near.has(V.S.edges[e])) return false; const n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 20)); for (let k = 0; k <= n; k++) { const q = this.uit(p, V.S.edges[e], s0 + (s1 - s0) * k / n, 1); if (Math.abs(q[0]) < H && Math.abs(q[1]) < H) return true; } return false; })); this.vlakken = [];
    prorail('Transfer_7').forEach((o, i) => { const p = o.polys[0].map((r) => r.map(([x, y]) => [x - ctx.OFF.x, y - ctx.OFF.y])), b = bbox(p[0]); if (b[0] > H || b[2] < -H || b[1] > H || b[3] < -H) return; const lijst = this.P.filter((P) => { const [e, s0, s1] = P.p[0], q = this.uit(P, V.S.edges[e], (s0 + s1) / 2, 1); return inPoly(q[0], q[1], p); }); if (lijst.length) this.vlakken.push({ id: `perron/${i}`, p, b, P: lijst, st: lijst[0].st }); });
  }
  kant(P) { return P.side === 'R' ? 1 : -1; }
  /** Distance from the middle of the track to the platform edge at this frame, from the measured outline (falls back on the mean). */
  rand(P, p) { const v = this.vlakken?.find((q) => q.P.includes(P)); if (!v) return P.d; const sg = this.kant(P), rx = p.rx * sg, ry = p.ry * sg; let best = null; for (const r of v.p) for (let i = 0; i + 1 < r.length; i++) { const [ax, ay] = r[i], [bx, by] = r[i + 1], ex = bx - ax, ey = by - ay, det = rx * ey - ry * ex; if (Math.abs(det) < 1e-9) continue; const u = ((ax - p.x) * ey - (ay - p.y) * ex) / det, t = ((ax - p.x) * ry - (ay - p.y) * rx) / det; if (t >= 0 && t <= 1 && u > 1.2 && u < 2.6 && (best === null || u < best)) best = u; } return best ?? P.d; }
  /** Point w metres inwards from the platform edge beside distance s of track e, z above the platform. */
  uit(P, e, s, w, z = 0) { const { V } = this, p = V.p(e, s), sg = this.kant(P), u = sg * ((this.vlakken ? this.rand(P, p) : P.d) + w), h = V.pt(p, sg * .75, 0)[2] + P.h; return [p.x + p.rx * u, p.y + p.ry * u, h + z]; }

  /** The same on the drawn floor: away from the edge the 4 m grid of the ground can lie up to 0.15 m lower than measured. */
  vloer(P, e, s, w, z = 0) { const q = this.uit(P, e, s, w), h = this.ctx.H(q[0], q[1]); return [q[0], q[1], (Math.abs(h - q[2]) < .3 ? h : q[2]) + z]; }

  /** Ground polygons and heights, before the ground is made. The strip of 1 m along the edge is a class of its own (YARD): behind the safety line, nobody waits there. */
  grond() {
    const { ctx, V } = this, { gp, dtm, dsm } = ctx, onder = onderlangs(gp);
    // sheds, canopies and lift shafts of the register on the platforms of the two small stations are drawn here: nobody else may draw them
    for (const o of ctx.bgt('overigbouwwerk')) if (o.polys?.length && !/bassin|bezink/.test(o.p.type)) { const b = bbox(o.polys[0][0]), x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2; if (this.opKap(x, y)) { o.p.plus_type = o.p.type = 'getekend'; for (let i = gp.length - 1; i >= 0; i--) if (gp[i].fn === 'bouwwerk' && gp[i].id === o.id) gp.splice(i, 1); } }
    // the register has the same outline (checked: equal to 0.1 m2); its points fit the neighbours exactly, so that one is used and its own item goes
    for (let i = gp.length - 1; i >= 0; i--) { const g = gp[i]; if (g.kind !== 'perron') continue; const b = bbox(g.p[0]), v = this.vlakken.find((v) => b.every((q, k) => Math.abs(q - v.b[k]) < .5)); if (v) { v.p = g.p; gp.splice(i, 1); } }
    for (const v of this.vlakken) {
      const st = STIJL[v.st], strook = [];
      const som = new Float32Array(N * N), w = new Float32Array(N * N), add = (x, y, z, k) => { const o = at(x, y); if (o >= 0) { som[o] += z * k; w[o] += k; } };
      for (const P of v.P) for (const [e0, s0, s1] of P.p) { const e = V.S.edges[e0], a = [], b = [], n = Math.ceil((s1 - s0) / 3); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; a.push(this.uit(P, e, s, -.3)); b.push(this.uit(P, e, s, 1)); } strook.push([[...a, ...b.reverse(), a[0]].map(([x, y]) => [x, y])]);
        for (let s = s0 - 1; s <= s1 + 1; s += .4) { const q = this.uit(P, e, s, 0), p = V.p(e, s), sg = this.kant(P); if (Math.abs(q[0]) > ctx.HALF + 70 || Math.abs(q[1]) > ctx.HALF + 70) continue; for (let u = -.6; u < 34; u += .4) add(q[0] + p.rx * sg * u, q[1] + p.ry * sg * u, q[2], 1 / (Math.max(0, u) + .5) ** 2); } }
      fillPoly(R, v.p, (o) => { if (!w[o]) return; const z = som[o] / w[o]; if (!onder[o]) dtm.a[o] = z; if (onder[o] || dsm.a[o] !== dsm.a[o]) dsm.a[o] = z; }); // above the street tunnel the laser saw the roof of the station or nothing: the floor of the tunnel would then stick to the platform
      const rand = pc.intersection(mm(v.p), ...[pc.union(...strook.map(mm))]), vloer = pc.difference(mm(v.p), ...strook.map(mm)); let k = 0;
      for (const [set, c] of [[vloer, [S.PEDESTRIAN, ...st.vloer]], [rand, [S.YARD, L.CONCRETE, st.rand, .15]]]) for (const p of set) if (Math.abs(ringArea(p[0])) > .3) gp.unshift({ p, level: 0, c, fn: 'perron', kind: 'perron', id: `${v.id}/${k++}` }); // first in the list: where many heights meet, the first ones keep theirs
    }
    return this.vlakken.length;
  }

  bouw() {
    const n = this.n = { randen: 0, meubels: 0, kappen: 0 }, { props } = this.ctx; this.echt = [];
    // things of the street that other parts put on a platform: the lanterns go (it has its own lamps), benches and bins keep their mapped place but get the look of the railway
    for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (p.t !== PROP.LAMP && p.t !== PROP.BENCH && p.t !== PROP.BIN) continue; const v = this.vlakken.find((q) => inPoly(p.x, p.y, q.p)); if (!v) continue; props.splice(i, 1); if (p.t !== PROP.LAMP && this.ctx.inside([p.x, p.y])) this.echt.push({ t: p.t, x: p.x, y: p.y, v }); }
    for (const P of this.P) { this.belijning(P); this.meubels(P); } this.echte(); for (const k of KAPPEN) { const P = this.P.find((p) => p.id === k.P); if (P && this.binnen(P, k)) { this.kap(P, k); n.kappen++; } } return n;
  }
  /** Is this place inside one of the shelters or lift towers of my list? */
  opKap(x, y) { for (const k of KAPPEN) { const P = this.P.find((p) => p.id === k.P); if (!P) continue; const e = this.V.S.edges[P.p[0][0]]; for (const [a, b, c, d] of [[...k.s, ...k.w], k.lift].filter(Boolean)) { const r = [[a, c - .3], [b, c - .3], [b, d + .3], [a, d + .3]].map(([s, w]) => this.uit(P, e, s, w)); if (inPoly(x, y, [[...r, r[0]].map((q) => [q[0], q[1]])])) return true; } } return false; }
  binnen(P, k) { const q = this.uit(P, this.V.S.edges[P.p[0][0]], (k.s[0] + k.s[1]) / 2, 3); return this.ctx.inside(q); }
  belijning(P) {
    const { V, ctx } = this, st = STIJL[P.st], [kleur, mid, br] = st.lijn, sg = this.kant(P), dicht = KAPPEN.filter((k) => k.P === P.id && k.kamer);
    for (const [e0, s0, s1] of P.p) { const e = V.S.edges[e0], S1 = [s0, ...V.lijst(e).filter((s) => s > s0 + .1 && s < s1 - .1), s1];
      for (let i = 0; i + 1 < S1.length; i++) { const a = S1[i], b = S1[i + 1], m = this.uit(P, e, (a + b) / 2, .5); if (!ctx.inside(m)) continue; const M = ctx.ch(m[0], m[1]).mesh, sh = this.zon(m), strip = (w0, w1, layer, col, rep, z, a, b) => { const v0 = Math.floor(a / rep), q = [[a, w0], [a, w1], [b, w1], [b, w0]].map(([s, w]) => w0 ? this.vloer(P, e, s, w, z) : this.uit(P, e, s, w, z)), uv = [[0, a / rep - v0], [1, a / rep - v0], [1, b / rep - v0], [0, b / rep - v0]]; if (sg < 0) { q.reverse(); uv.reverse(); } M.poly(q, uv, layer, col, { n: [0, 0, 1, 1], shade: sh }); };
        // the levels draw the step between bed and platform on the ground only. Above a tunnel both are decks: there the side of the platform is drawn here, down to the underside of the bed
        for (let k = 0, m = Math.max(1, Math.ceil((b - a) / 2)); k < m; k++) {
          const sa = a + (b - a) * k / m, sb = a + (b - a) * (k + 1) / m; if (![-.5, .5].some((w) => { const q = this.uit(P, e, (sa + sb) / 2, w), o = at(q[0], q[1]); return o >= 0 && ctx.niv.pidM[o] >= 0; })) continue;
          const [[A, C], [B, D]] = (sg > 0 ? [sb, sa] : [sa, sb]).map((s) => [this.uit(P, e, s, .02), this.uit(P, e, s, .4)]), bed = P.h + .26, l = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2, h = (bed + .65) / 2, laag = ([x, y, z]) => [x, y, z - bed - .65], BETON = [158, 155, 147]; // a beam of 0.4 m, so that the stones of the bed do not stick out of its back in the tunnel
          M.poly([laag(A), laag(B), B, A], [[0, 0], [l, 0], [l, h], [0, h]], L.CONCRETE, BETON, { shade: sh * .95 }); M.poly([laag(D), laag(C), C, D], [[0, 0], [l, 0], [l, h], [0, h]], L.CONCRETE, BETON, { shade: .55 }); M.poly([laag(C), laag(D), laag(B), laag(A)], [[0, 0], [l, 0], [l, .2], [0, .2]], L.CONCRETE, BETON, { shade: .5 }); ctx.segs.push({ a: [A[0], A[1]], b: [B[0], B[1]], k: WALL.FENCE, lo: A[2] - bed - .5, hi: Math.max(A[2], B[2]) - .05 });
        }
        strip(0, 1, L.PERRON_RAND, st.rand.map((c) => c * 1.1), 1.2, .012, a, b); if (!dicht.some((k) => (a + b) / 2 > k.kamer[0] && (a + b) / 2 < k.kamer[1] && mid + br / 2 > k.kamer[2] - .2)) for (let k = 0, m = Math.max(1, Math.round((b - a) / 1.2)); k < m; k++) strip(mid - br / 2, mid + br / 2, L.PERRON_LIJN, kleur.map((c) => c * 1.05), .6, .018, a + (b - a) * k / m, a + (b - a) * (k + 1) / m); this.n.randen += b - a; }
    }
  }
  zon(q) { return this.B.zonAt(q); }

  // ---- furniture. A frame: q = place on the platform, d = along the track, t = towards the track
  kader(P, e, s, w) { const p = this.V.p(e, s), sg = this.kant(P), q = this.vloer(P, e, s, w); return { q, M: this.ctx.ch(q[0], q[1]).mesh, d: [p.dx, p.dy], t: [-p.rx * sg, -p.ry * sg], rot: Math.atan2(p.dy, p.dx), sh: this.zon(q) }; }
  vrij(q, r = .8) { const { ctx } = this; return ctx.inside(q) && ctx.clear(q[0], q[1], r) && !this.obstakels().some((o) => q[0] > o[0] - r && q[0] < o[2] + r && q[1] > o[1] - r && q[1] < o[3] + r); }
  /** Stairs, escalators, lifts and displays on the platforms: nothing is put there. */
  obstakels() { if (!this.obs) { this.obs = []; const { OFF } = this.ctx; for (const [n, r] of [['Transfer_10', 1.5], ['Transfer_11', 1], ['Transfer_12', 1.6], ['Transfer_1', .6]]) for (const o of prorail(n)) { const pts = o.point ? [o.point] : (o.polys ?? []).flat(2).concat((o.lines ?? []).flat()), b = bbox(pts.map((p) => [p[0] - OFF.x, p[1] - OFF.y])); this.obs.push([b[0] - r, b[1] - r, b[2] + r, b[3] + r]); } } return this.obs; }
  stop(q, r, h = 2) { const c = this.ctx.ch(q[0], q[1]); (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((q[0] - c.cx) * 128), Math.round(-(q[1] - c.cy) * 128), Math.round(r * 128), Math.round((q[2] - .3) * 64), Math.round((q[2] + h) * 64)); }
  muur(a, b, h = 2.2) { this.ctx.segs.push({ a: [a[0], a[1]], b: [b[0], b[1]], k: WALL.PROP, lo: Math.min(a[2], b[2]) - .2, hi: Math.max(a[2], b[2]) + h }); }
  meubels(P) {
    const { V } = this, side = P.st !== 'Ht', kappen = KAPPEN.filter((k) => k.P === P.id), eiland = P.st === 'Ht' && P.id !== 'Ht:1'; let nr = 0;
    if (eiland && (P.id === 'Ht:4' || P.id === 'Ht:7')) return; // the island platforms are furnished from their other edge
    for (const [e0, s0, s1] of P.p) { const e = V.S.edges[e0];
      for (let s = Math.ceil((s0 + 3) / 7) * 7; s < s1 - 3; s += 7, nr++) { const k = Math.round(s / 7), onder = kappen.some((q) => s > q.s[0] - 2 && s < q.s[1] + 2), mid = eiland ? this.midden(P, e, s) : side ? 3.05 : 4.6; if (onder || !mid) continue; const F = this.kader(P, e, s, mid); if (!this.vrij(F.q)) continue; this.n.meubels++;
        if (side) { const c = k % 12; if (c % 4 === 1) this.lamp(F, P); else if (c === 2 || c === 8) this.bank(F); else if (c === 3) this.bak(F); else if (c === 6) this.naambord(F, P); else if (c === 11 && k % 24 === 11) this.info(F, P, F.t); }
        else { const open = !this.overdekt(F.q), c = k % 10; if (open && c % 5 === 0) this.lamp(F, P, eiland); else if (c === 1 || c === 6) { this.bank(F, 1); if (eiland) this.bank(F, -1); } else if (c === 3) this.bak(F); else if (c === 4) this.info(F, P, F.d, true); else if (c === 8) this.naambord(F, P, true); } } }
    // check-in posts and the board with timetables near the way out
    for (const k of kappen) { const e = V.S.edges[P.p[0][0]]; for (const [s, w] of k.soort === 'oost' ? [[k.s[0] + 3.2, 5.6], [k.s[0] + 4.4, 5.6]] : [[k.s[0] - 1.4, 3.6], [k.s[0] - 1.4, 4.7]]) { const F = this.kader(P, e, s, w); this.incheck(F); } this.info(this.kader(P, e, k.s[0] - 4, 3.1), P, this.kader(P, e, k.s[0] - 4, 3.1).t); }
  }
  /** Benches and bins at their mapped place. */
  echte() { for (const m of this.echt) { let b = null; for (const P of m.v.P) for (const [e, s0, s1] of P.p) for (const q of this.V.bij(m.x, m.y, 16)) if (q.e === this.V.S.edges[e] && q.s > s0 && q.s < s1 && (!b || q.d < b.d)) b = { ...q, P }; if (!b) continue; const F = this.kader(b.P, b.e, b.s, Math.max(2.6, b.d - this.rand(b.P, b.p))); if (m.t === PROP.BENCH) this.bank(F); else this.bak(F); this.n.meubels++; } }
  /** Middle of an island platform, in metres from this edge. */
  midden(P, e, s) { const p = V0(this.V, e, s), sg = this.kant(P), v = this.vlakken.find((q) => q.P.includes(P)); if (!v) return 0; const d = this.rand(P, p); let b = 0; for (let w = 1; w < 18; w += .25) { const x = p.x + p.rx * sg * (d + w), y = p.y + p.ry * sg * (d + w); if (!inPoly(x, y, v.p)) break; b = w; } return b > 4 ? b / 2 : 0; }
  overdekt(q) { const { dsm } = this.ctx; let n = 0; for (const a of [-1.5, 0, 1.5]) for (const b of [-1.5, 0, 1.5]) { const v = dsm.a[at(q[0] + a, q[1] + b)]; if (!(v < q[2] + 2.2)) n++; } return n > 4; } // no value = too dark or hidden = roof
  lamp({ q, M, d, t, rot, sh }, P, dubbel = false) {
    const [x, y, h] = q; paal(M, x, y, h, 4.35, .07, DONKER, { rot, shade: sh }); this.stop(q, .12); for (const k of dubbel ? [1, -1] : [1]) { const T = [t[0] * k, t[1] * k], o = (a, b = 0) => [x + T[0] * a + d[0] * b, y + T[1] * a + d[1] * b]; M.box(...o(.75), h + 4.22, .75, .05, .1, L.PLAIN, DONKER, { rot: rot + Math.PI / 2, shade: sh }); M.box(...o(1.1), h + 4.17, .36, .11, .05, L.PLAIN, [240, 238, 228], { rot: rot + Math.PI / 2, shade: 1 });
      const nr = (k > 0 ? P : this.V.S.platforms.find((r) => r.st === P.st && r.id === { 'Ht:3': 'Ht:4', 'Ht:6': 'Ht:7' }[P.id]) ?? P).track; M.box(...o(.5), h + 4.02, .02, .02, .2, L.PLAIN, DONKER, { rot }); bord(M, [...o(.5), h + 3.5], d, .5, .54, String(nr), .34, { zwart: true, bg: WIT, twee: true, rand: BLAUW, shade: sh }); }
  }
  /** Bench with a back; kant 1 looks at the track. */
  bank({ q, M, d, t, rot, sh }, kant = 1) { const T = [t[0] * kant, t[1] * kant], [x, y, h] = q, o = (a, b) => [x + T[0] * a + d[0] * b, y + T[1] * a + d[1] * b], K = [46, 50, 54]; M.box(...o(.38, 0), h + .42, .95, .22, .05, L.PLAIN, K, { rot, shade: sh }); M.box(...o(.16, 0), h + .56, .95, .025, .34, L.PLAIN, K, { rot, shade: sh }); for (const b of [-.75, .75]) { M.box(...o(.38, b), h, .03, .2, .42, L.PLAIN, DONKER, { rot, shade: sh * .9 }); M.box(...o(.16, b), h + .4, .025, .025, .5, L.PLAIN, DONKER, { rot, shade: sh * .9 }); } this.muur([...o(.2, -.95), h], [...o(.2, .95), h], .9); }
  bak({ q, M, rot, sh }) { M.box(q[0], q[1], q[2], .2, .2, .95, L.PLAIN, [120, 124, 126], { rot, shade: sh }); M.box(q[0], q[1], q[2] + .95, .22, .22, .06, L.PLAIN, ZWART, { rot, shade: sh }); this.stop(q, .22, 1); }
  /** Card reader: grey post with a yellow head. */
  incheck({ q, M, t, rot, sh }) { M.box(q[0], q[1], q[2], .07, .11, 1.02, L.PLAIN, GRIJS, { rot, shade: sh }); M.box(q[0], q[1], q[2] + 1.02, .09, .13, .34, L.PLAIN, GEEL, { rot, shade: sh }); vlak(M, [q[0] + t[0] * .135, q[1] + t[1] * .135, q[2] + 1.16], t, .11, .12, [40, 46, 60], { shade: sh }); this.stop(q, .14, 1.3); }
  /** Blue board with the name of the station on two posts; dwars: across the platform, readable from both sides. */
  naambord({ q, M, d, t, sh }, P, dwars = false) {
    const n = dwars ? d : t, r = [-n[1], n[0]], naam = STIJL[P.st].naam, kap = .19, w = breedte(naam, kap) + .34, [x, y, h] = q; for (const k of [-1, 1]) { const a = [x + r[0] * (w / 2 - .06) * k, y + r[1] * (w / 2 - .06) * k]; paal(M, ...a, h, 2.72, .035, P.st === 'Hto' ? WIT : DONKER, { shade: sh }); this.stop([...a, h], .08); }
    bord(M, [x + n[0] * .045, y + n[1] * .045, h + 2.3], n, w, .42, naam, kap, { twee: dwars, shade: sh });
  }
  /** Board with departure lists (yellow) and maps, under a blue strip with the name. */
  info({ q, M, d, t, sh }, P, n, twee = false) {
    const r = [-n[1], n[0]], [x, y, h] = q, w = 2.5, C = [[242, 204, 58], [242, 204, 58], [214, 220, 206]]; for (const k of [-1, 1]) { const a = [x + r[0] * w / 2 * k, y + r[1] * w / 2 * k]; paal(M, ...a, h, 2.5, .04, DONKER, { shade: sh }); } M.box(x, y, h + .72, w / 2 - .03, .03, 1.36, L.PLAIN, DONKER, { rot: Math.atan2(r[1], r[0]), shade: sh * .9 });
    for (const k of twee ? [1, -1] : [1]) { const m = [n[0] * k, n[1] * k]; C.forEach((c, i) => { const u = (i - 1) * .78, o = [x + r[0] * u + m[0] * .04, y + r[1] * u + m[1] * .04]; vlak(M, [...o, h + .8], m, .72, 1.18, c, { shade: sh }); for (let j = 0; j < 7; j++) vlak(M, [o[0] + m[0] * .004, o[1] + m[1] * .004, h + 1.82 - j * .14], m, .58, j ? .05 : .09, i === 2 ? [[150, 176, 190], [186, 164, 150]][j & 1] : [88, 82, 60], { shade: sh }); }); }
    bord(M, [x + n[0] * .02, y + n[1] * .02, h + 2.12], n, w + .08, .34, STIJL[P.st].naam, .15, { twee, shade: sh }); this.muur([x - r[0] * w / 2, y - r[1] * w / 2, h], [x + r[0] * w / 2, y + r[1] * w / 2, h]);
  }

  // ---- shelters: everything in platform coordinates (s along the track, w from the edge, z above the platform)
  kap(P, K) {
    const e = this.V.S.edges[P.p[0][0]], { ctx } = this, pt = (s, w, z) => this.uit(P, e, s, w, z), mid = pt((K.s[0] + K.s[1]) / 2, 3.5, 0), M = ctx.ch(mid[0], mid[1]).mesh;
    /** Quad through four points [s, w, z], visible from the side of the point 'van' [s, w, z]. */
    const quad = (pts, van, layer, col, uv, shade = 1) => { let q = pts.map((p) => pt(...p)), t = uv ?? [[0, 0], [1, 0], [1, 1], [0, 1]]; const o = pt(...van), c = [0, 1, 2].map((i) => (q[0][i] + q[2][i]) / 2), u = [0, 1, 2].map((i) => q[1][i] - q[0][i]), v = [0, 1, 2].map((i) => q[2][i] - q[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * (o[0] - c[0]) + n[1] * (o[1] - c[1]) + n[2] * (o[2] - c[2]) < 0) { q = [...q].reverse(); t = [...t].reverse(); } M.poly(q, t, layer, col, { shade }); };
    const doos = (s0, s1, w0, w1, z0, z1, layer, col, { m = 2.6, top = true, onder = false, tl = layer, tc = col, shade = .95 } = {}) => { const S1 = [[[s0, w0], [s1, w0], 0, -9], [[s1, w1], [s0, w1], 0, 9], [[s0, w1], [s0, w0], -9, 0], [[s1, w0], [s1, w1], 9, 0]]; for (const [a, b, ds, dw] of S1) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) / m; quad([[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [(a[0] + b[0]) / 2 + ds, (a[1] + b[1]) / 2 + dw, (z0 + z1) / 2], layer, col, [[0, z0 / m], [l, z0 / m], [l, z1 / m], [0, z1 / m]], shade); } if (top) quad([[s0, w0, z1], [s1, w0, z1], [s1, w1, z1], [s0, w1, z1]], [(s0 + s1) / 2, (w0 + w1) / 2, z1 + 5], tl, tc, [[0, 0], [(s1 - s0) / 3, 0], [(s1 - s0) / 3, (w1 - w0) / 3], [0, (w1 - w0) / 3]], 1); if (onder) quad([[s0, w0, z0], [s1, w0, z0], [s1, w1, z0], [s0, w1, z0]], [(s0 + s1) / 2, (w0 + w1) / 2, z0 - 5], tl, tc, undefined, .6); };
    const muur = (s0, s1, w0, w1) => { const c = [pt(s0, w0, 0), pt(s1, w0, 0), pt(s1, w1, 0), pt(s0, w1, 0)]; c.forEach((a, i) => this.muur(a, c[(i + 1) % 4], 3)); };
    const [s0, s1] = K.s, [w0, w1] = K.w, [k0, k1, v0, v1] = K.kamer, F = (s, w) => this.kader(P, e, s, w), stijl = K.soort;
    if (stijl === 'oost') { // flat roof with a deep dark edge and a wooden ceiling on grey steel columns; closed room of yellow brick; glass lift tower
      const Z = 3.15, T = 3.7, HOUT = [150, 116, 88]; doos(s0, s1, w0, w1, Z, T, L.BOARDS, [98, 88, 78], { m: 2, tl: L.FLATROOF, tc: [92, 92, 90] }); quad([[s0, w0, Z], [s1, w0, Z], [s1, w1, Z], [s0, w1, Z]], [(s0 + s1) / 2, 3, 0], L.BOARDS, HOUT, [[0, 0], [8, 0], [8, 3], [0, 3]], .72);
      for (let s = s0 + 1; s < s1; s += (s1 - s0 - 2) / 3) { for (const w of [2.75, w1 - .25]) { if (s > k0 && w > v0 && s < k1) continue; const f = F(s, w); paal(f.M, ...f.q, Z, .09, [150, 154, 158], { rot: f.rot }); this.stop(f.q, .12, 3); } quad([[s + 1.2, 1.7, Z - .01], [s + 2.6, 1.7, Z - .01], [s + 2.6, 1.95, Z - .01], [s + 1.2, 1.95, Z - .01]], [s, 1.8, 0], L.PLAIN, [250, 246, 232]); }
      doos(k0, k1, v0, v1, -.25, Z, L.BRICK, [204, 182, 144], { top: false }); muur(k0, k1, v0, v1); const voor = v0 - .02; for (const s of [k0 + 1.2, k1 - 1.4]) quad([[s - .5, voor, 0], [s + .5, voor, 0], [s + .5, voor, 2.15], [s - .5, voor, 2.15]], [s, 0, 1], L.PLAIN, [150, 153, 158]); for (const s of [k0 + 3.6, k0 + 5.4]) quad([[s - .6, voor, .8], [s + .6, voor, .8], [s + .6, voor, 2], [s - .6, voor, 2]], [s, 0, 1], L.PLAIN, [[232, 230, 220], [242, 204, 58]][s > k0 + 4 ? 1 : 0]);
      for (const [a, b] of [[s0 + .1, k0 - .1]]) for (let i = 0, n = Math.max(1, Math.round((b - a) / 1.3)); i < n; i++) { const p = a + (b - a) * i / n, q = a + (b - a) * (i + 1) / n; if (K.lift && q > K.lift[0] && p < K.lift[1] + 2.6) continue; for (const d of [-9, 9]) quad([[p, w1 - .1, 0], [q, w1 - .1, 0], [q, w1 - .1, 2.5], [p, w1 - .1, 2.5]], [p, w1 + d, 1], L.WIN_ONE, DONKER); }
      if (K.lift) { const [a, b, c, d] = K.lift, g = ctx.H(...pt((a + b) / 2, d + 1, 0)) - mid[2], top = 4.7; for (const [p, q, ds, dw] of [[[a, c], [b, c], 0, -9], [[b, d], [a, d], 0, 9], [[a, d], [a, c], -9, 0], [[b, c], [b, d], 9, 0]]) for (let i = 0, n = 5; i < n; i++) { const z0 = g + (top - g) * i / n, z1 = g + (top - g) * (i + 1) / n; quad([[...p, z0], [...q, z0], [...q, z1], [...p, z1]], [(p[0] + q[0]) / 2 + ds, (p[1] + q[1]) / 2 + dw, z0], L.WIN_ONE, [44, 48, 52]); }
        const o = .25, t = [(a + b) / 2, (c + d) / 2, top + .75], R4 = [[a - o, c - o], [b + o, c - o], [b + o, d + o], [a - o, d + o]]; R4.forEach((p, i) => { const q = R4[(i + 1) % 4]; quad([[...p, top], [...q, top], t, t], [(p[0] + q[0] - t[0]) , (p[1] + q[1] - t[1]), top + 3], L.LEAD, [142, 146, 150]); }); quad(R4.map((p) => [...p, top]), [t[0], t[1], 0], L.PLAIN, DONKER, undefined, .6); muur(a, b, c, d); }
    } else { // Rosmalen: dark roof with sloping sides and wooden ribs, cream ceiling, yellow steel frames, dark brick with white windows, red doors
      const D = [[w0, 2.62], [w0 + 1, 3.5], [w1 - 1.5, 3.5], [w1, 2.72]], DAK = [66, 60, 56], BRUIN = [104, 76, 60], CREME = [226, 221, 206], YEL = [238, 178, 24], STEEN = [104, 78, 68], cs = (s0 + s1) / 2;
      for (let i = 0; i < 3; i++) { const [a, z] = D[i], [b, y] = D[i + 1], l = (s1 - s0) / 2.2; quad([[s0, a, z], [s1, a, z], [s1, b, y], [s0, b, y]], [cs, (a + b) / 2 + (i - 1) * 3, 9], i === 1 ? L.FLATROOF : L.LEAD, DAK, [[0, 0], [l, 0], [l, 1], [0, 1]]); quad([[s0, a, z - .2], [s1, a, z - .2], [s1, b, y - .2], [s0, b, y - .2]], [cs, 3.5, 0], L.PLAIN, CREME, undefined, .8); }
      for (const [w, z] of [D[0], D[3]]) quad([[s0, w, z - .2], [s1, w, z - .2], [s1, w, z], [s0, w, z]], [cs, w === w0 ? -9 : 99, 3], L.PLAIN, BRUIN); for (const s of [s0, s1]) for (let i = 0; i < 3; i++) { const [a, z] = D[i], [b, y] = D[i + 1]; quad([[s, a, z - .22], [s, b, y - .22], [s, b, y], [s, a, z]], [s === s0 ? s0 - 9 : s1 + 9, 3, 3], L.PLAIN, BRUIN); }
      for (let s = s0 + .35; s < s1; s += .72) for (const [a, b] of [[D[0], D[1]], [D[3], D[2]]]) staaf(M, pt(s, a[0], a[1] + .03), pt(s, b[0], b[1] + .03), .035, BRUIN); // ribs on the slopes
      const n = Math.round((s1 - s0) / 3.6); for (let i = 0; i <= n; i++) { const s = s0 + .3 + (s1 - s0 - .6) * i / n, f = F(s, 2.35); paal(f.M, ...f.q, 3.3, .07, YEL, { rot: f.rot }); this.stop(f.q, .1, 3); staaf(M, pt(s, 2.35, 3.22), pt(s, w0 + .15, 2.5), .05, YEL); staaf(M, pt(s, 2.35, 3.24), pt(s, w1 - 1.6, 3.24), .05, YEL); }
      doos(k0, k1, v0, v1, -.25, .95, L.BRICK, STEEN, { top: false }); muur(k0, k1, v0, v1); // brick below, windows above; doors of 1 m on the side of the track
      const raam = (a, b, van) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / .85)); for (let i = 0; i < m; i++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = f(i / m), q = f((i + 1) / m); quad([[...p, .95], [...q, .95], [...q, 2.75], [...p, 2.75]], van, L.WIN_ONE, [236, 234, 226]); quad([[...p, 2.75], [...q, 2.75], [...q, 3.3], [...p, 3.3]], van, L.PLAIN, YEL.map((c) => c * .97)); } };
      raam([k0, v0], [k1, v0], [(k0 + k1) / 2, -9, 1]); raam([k0, v0], [k0, v1], [k0 - 9, 4, 1]); raam([k1, v0], [k1, v1], [k1 + 9, 4, 1]); raam([k0, v1], [k1, v1], [(k0 + k1) / 2, 99, 1]);
      for (const s of k1 - k0 > 12 ? [k0 + 4, k1 - 4] : [(k0 + k1) / 2]) { quad([[s - .55, v0 - .03, 0], [s + .55, v0 - .03, 0], [s + .55, v0 - .03, 2.35], [s - .55, v0 - .03, 2.35]], [s, 0, 1], L.PLAIN, [172, 34, 34]); quad([[s - .36, v0 - .045, 1], [s + .36, v0 - .045, 1], [s + .36, v0 - .045, 2.1], [s - .36, v0 - .045, 2.1]], [s, 0, 1], L.WIN_ONE, [172, 34, 34]); }
      for (const s of [k0 + 1.8, k1 - 1.8]) this.bank(F(s, 2.95), 1);
    }
    for (const s of [s0 + 1.5, s1 - 1.5]) { const f = F(s, 1.75), z = stijl === 'oost' ? 2.5 : 2.55; bord(f.M, [f.q[0], f.q[1], f.q[2] + z], f.d, .5, .5, String(P.track), .32, { zwart: true, bg: WIT, twee: true, rand: BLAUW }); }
    const f = F((s0 + s1) / 2, 1.9), c = [f.q[0], f.q[1], f.q[2] + 2.5]; for (const k of [1, -1]) { const m = [f.d[0] * k, f.d[1] * k]; vlak(f.M, [c[0] + m[0] * .07, c[1] + m[1] * .07, c[2]], m, .56, .56, [248, 248, 244], { layer: L.CLOCK }); } f.M.box(c[0], c[1], c[2] - .02, .06, .3, .6, L.PLAIN, ZWART, { rot: f.rot }); // clock
  }
}
const V0 = (V, e, s) => V.p(e, s);
