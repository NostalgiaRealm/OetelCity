// Around the two small stations: stairs with real steps, the wooden footbridges at Oost, bike shelters with parked bikes, ramps with red rails, information boards.
// Places in world metres [x, z] (z south), heights in m NAP. Measured: outlines (town register, 8 cm aerial photo), heights and number of landings (laser points of the stairs, bridges and roofs).
// From photos: white concrete with red tubes and dark bars, brick beside the north stairs of Rosmalen, lattice of leaning posts and crosses on the bridges, black posts with curved ribs and clear roofs over the bikes.
// Invented: the bushes that close the space below the upper flights, the V-shaped supports of the curved bridge, how many bikes stand where, the text on the boards.
import pc from 'polygon-clipping';
import { L, SURFACE as S, WALL, PROP } from '../../../src/world/format.js';
import { R, N, RES, MIN, at } from '../ground.mjs';
import { fillPoly, bbox, inPoly, ringArea, triangulate } from '../geo.mjs';
import { vlak, tekst, paal, staaf, BLAUW, WIT, GEEL, GRIJS, DONKER } from './bord.mjs';
import { hek, glasdak, SOORT, KLEUR } from './hek.mjs';

const TUBE = [186, 40, 40], BETON = [206, 203, 194], TREDE = [184, 181, 172], HOUT = [104, 92, 80], HOUT2 = [84, 75, 66], STAAL = [48, 51, 54], KLIMOP = [70, 92, 50], STEEN = [104, 78, 68];
/** Pieces of stairs from top to bottom. q = corners [upper left, upper right, lower right, lower left] for who goes down; z = height at the upper and lower edge; n = number of risers (0 = landing);
 *  kant = sides with a wall and rails (L, R, E = the lower edge); muur = beton (solid), groen (white band, bushes below), steen (brick, higher than the steps), laag (low kerb). */
export const TRAPPEN = [
  { id: 'oost-n', rail: 1, delen: [
    { q: [[1060.53, -1258.55], [1063.18, -1258.8], [1063.15, -1259.25], [1060.48, -1259]], z: [10.08, 10.08], n: 0, kant: 'L', muur: 'groen' },
    { q: [[1060.48, -1259], [1063.15, -1259.25], [1062.98, -1261.25], [1060.27, -1261]], z: [10.08, 9.07], n: 6, kant: 'L', muur: 'groen' },
    { q: [[1060.27, -1261], [1062.98, -1261.25], [1063.04, -1262.85], [1060.1, -1262.6]], z: [9.07, 9.07], n: 0, kant: 'LR', muur: 'groen' },
    { q: [[1060.1, -1262.6], [1063.04, -1262.85], [1062.61, -1267.65], [1059.55, -1267.6]], z: [9.07, 6.57], n: 15, kant: 'LR', muur: 'groen' },
    { q: [[1059.55, -1267.6], [1062.61, -1267.65], [1061.95, -1271.5], [1059.17, -1271.6]], z: [6.57, 6.57], n: 0, kant: 'L', muur: 'beton' },
    { q: [[1061.95, -1271.5], [1062.61, -1267.65], [1062.95, -1267.69], [1062.6, -1271.55]], z: [6.57, 6.57], n: 0, kant: 'LR', muur: 'beton' },
    { q: [[1062.6, -1271.55], [1062.95, -1267.69], [1066.74, -1268.08], [1066.4, -1271.91]], z: [6.57, 4.6], n: 12, kant: 'LR', muur: 'beton' },
    { q: [[1059.17, -1271.6], [1061.95, -1271.5], [1061.55, -1275.6], [1058.77, -1275.5]], z: [6.57, 4.55], n: 12, kant: 'LR', muur: 'beton' }] },
  { id: 'oost-z', rail: 1, delen: [
    { q: [[1065.52, -1236.43], [1062.43, -1236.11], [1062.45, -1235.95], [1065.57, -1236.2]], z: [10.12, 10.12], n: 0, kant: 'R', muur: 'groen' },
    { q: [[1065.57, -1236.2], [1062.45, -1235.95], [1062.61, -1234.15], [1065.74, -1234.4]], z: [10.12, 9.27], n: 5, kant: 'R', muur: 'groen' },
    { q: [[1065.74, -1234.4], [1062.61, -1234.15], [1062.74, -1232.85], [1065.88, -1233.05]], z: [9.27, 9.27], n: 0, kant: 'LR', muur: 'groen' },
    { q: [[1065.88, -1233.05], [1062.74, -1232.85], [1063.38, -1227.1], [1066.45, -1227.35]], z: [9.27, 6.57], n: 16, kant: 'LR', muur: 'groen' },
    { q: [[1066.45, -1227.35], [1063.38, -1227.1], [1063.72, -1224.1], [1066.75, -1224.4]], z: [6.57, 6.57], n: 0, kant: 'RE', muur: 'beton' },
    { q: [[1066.45, -1227.35], [1066.75, -1224.4], [1067.15, -1224.45], [1066.85, -1227.4]], z: [6.57, 6.57], n: 0, kant: 'LR', muur: 'beton' },
    { q: [[1066.85, -1227.4], [1067.15, -1224.45], [1069.95, -1224.75], [1069.65, -1227.65]], z: [6.57, 5.1], n: 9, kant: 'LR', muur: 'beton' }] },
  { id: 'brug-n', hout: 1, delen: [
    { q: [[1118.76, -1266.57], [1118.44, -1268.9], [1114.5, -1268.38], [1114.8, -1266.03]], z: [10.2, 7.7], n: 15, kant: 'LR', muur: 'groen' },
    { q: [[1114.8, -1266.03], [1114.5, -1268.38], [1113.2, -1268.21], [1113.5, -1265.85]], z: [7.7, 7.7], n: 0, kant: 'LR', muur: 'groen' },
    { q: [[1113.5, -1265.85], [1113.2, -1268.21], [1107.25, -1267.45], [1107.45, -1264.85]], z: [7.7, 3.47], n: 25, kant: 'LR', muur: 'groen' }] },
  { id: 'brug-z', hout: 1, delen: [
    { q: [[1121.84, -1242.18], [1121.49, -1244.38], [1117.25, -1243.73], [1117.5, -1241.6]], z: [10.2, 7.71], n: 15, kant: 'LR', muur: 'groen' },
    { q: [[1117.5, -1241.6], [1117.25, -1243.73], [1115.95, -1243.53], [1116.2, -1241.42]], z: [7.71, 7.71], n: 0, kant: 'LR', muur: 'groen' },
    { q: [[1116.2, -1241.42], [1115.95, -1243.53], [1109.8, -1242.79], [1110.08, -1240.22]], z: [7.71, 3.52], n: 25, kant: 'LR', muur: 'groen' }] },
  { id: 'rs-n', rail: 1, delen: [
    { q: [[4532.95, -2871.22], [4535.38, -2872.59], [4535.07, -2873.24], [4532.45, -2872]], z: [6.15, 6.15], n: 0, kant: 'LR', muur: 'steen' },
    { q: [[4532.45, -2872], [4535.07, -2873.24], [4533.74, -2876.04], [4531.09, -2874.78]], z: [6.15, 4.12], n: 12, kant: 'LR', muur: 'steen' }] },
  { id: 'rs-z', rail: 1, delen: [{ q: [[4550.49, -2857.94], [4548.42, -2856.93], [4549.31, -2855.1], [4551.38, -2856.11]], z: [6.15, 5.22], n: 6, kant: 'LR', muur: 'laag' }] },
  { id: 'rs-stalling', delen: [{ q: [[4561.34, -2890.96], [4560.26, -2890.45], [4560.8, -2889.36], [4561.87, -2889.85]], z: [4.97, 4.25], n: 4, kant: 'LR', muur: 'laag' }] },
  { id: 'rs-overweg', delen: [{ q: [[4593.5, -2904.44], [4590.98, -2904.43], [4590.96, -2902.2], [4593.5, -2902.26]], z: [4.9, 4.42], n: 3, kant: '' }] },
];
/** Bridges of wood and steel over the Bruistensingel; ids = register objects of the deck, open = [end points] of the ring where people walk on and off, steun = x of the supports (beside the piers of the railway). */
export const BRUGGEN = [
  { id: 'oost-loopbrug-noord', naam: 'Loopbrug station Oost, noordkant', at: [1093, 1260], ids: ['L0004.c11d7539706d46bc8503589a9135a088', 'L0004.e80f5c8c7e4e465cb78e1634763f7198'], open: [[1065.7, -1256.6], [1118.6, -1267.7]], steun: [1077.2, 1092.6, 1110.2], hout: true },
  { id: 'oost-loopbrug-zuid', naam: 'Loopbrug station Oost, zuidkant', at: [1095, 1243], ids: ['L0004.5577cd9455604dbcac90f85eacdf92ee', 'L0004.ede95870ccee446b8474f06fc0e335cf'], open: [[1067.2, -1239.4], [1121.7, -1243.2]], steun: [1077.2, 1092.6, 1110.2], hout: true },
  { id: 'oost-fietsbrug', naam: 'Fietsbrug Bruistensingel', at: [1090, 1228], ids: ['G0796.340be0850dc3bf87e0538d1013ac73b0', 'G0796.340be0853cb2bf87e0538d1013ac73b0', 'G0796.340be0889eabbf87e0538d1013ac73b0'], open: 'ends', steun: null },
];
/** Bike shelters: middle [x, z], length, width, direction of the long side (degrees, from east to north), single ones: the side of the white edge ('n' or 'z'). */
const STALLING = [
  ...[[1001.1, -1262.8], [1006.5, -1263.1], [1012, -1263.4], [1017.5, -1263.8], [1023, -1264.1], [1028.5, -1264.4], [1034, -1264.8], [1039.4, -1265.1], [1044.9, -1265.4]].map((m) => ({ m, l: 6.4, b: 4.5, rot: 93 })),
  { m: [1065.7, -1285.9], l: 6.4, b: 4.4, rot: 5 }, { m: [1066.1, -1280.4], l: 6.4, b: 4.4, rot: 5 },
  { m: [4541.4, -2911], l: 43.9, b: 4.5, rot: 111 }, { m: [4546.4, -2912.9], l: 44, b: 4.5, rot: 111 }, { m: [4544.5, -2848.8], l: 12.5, b: 4.5, rot: 25 }, { m: [4566, -2857.7], l: 21.8, b: 4.3, rot: 25 }, { m: [4568.3, -2852.7], l: 21.8, b: 4.4, rot: 25 },
  { m: [4548.5, -2880.9], l: 28, b: 2.4, rot: 26, wit: 'n' }, { m: [4564.2, -2861.5], l: 21.8, b: 2.2, rot: 25, wit: 'z' },
];
/** Ramps of Rosmalen: outline (register), sides with red rails. */
const HELLINGEN = [
  { p: [[4565.68, -2883.3], [4564.13, -2886.47], [4546.98, -2878.19], [4548.47, -2875.25]], rail: [[[4549.6, -2873], [4548.55, -2875.2], [4565.6, -2883.25]]] },
  { p: [[4570.07, -2871.93], [4553.94, -2864.15], [4555.01, -2861.96], [4571.95, -2870.21], [4570.92, -2872.34]], rail: [[[4552.8, -2866.4], [4553.9, -2864.2], [4570, -2871.95]], [[4555.05, -2862], [4571.9, -2870.2]]] },
];
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), ruis = (x, y, k = 0) => { const v = Math.sin(x * 12.9898 + y * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
const afst = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
const mm = (p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]));

export class Omgeving {
  constructor(ctx, vloer) {
    this.ctx = ctx; this.vloer = vloer; this.P = ([x, z]) => [x - ctx.OFF.x, -z - ctx.OFF.y]; const { P } = this, H = ctx.HALF + 60, near = (q) => q.some(([x, y]) => Math.abs(x) < H && Math.abs(y) < H);
    this.trappen = TRAPPEN.map((t) => ({ ...t, delen: t.delen.map((d) => ({ ...d, q: d.q.map(P) })) })).filter((t) => near(t.delen[0].q)); this.stalling = STALLING.map((s) => ({ ...s, m: P(s.m), rot: s.rot * Math.PI / 180 })).filter((s) => near([s.m]));
    this.hellingen = HELLINGEN.map((h) => ({ p: h.p.map(P), rail: h.rail.map((r) => r.map(P)) })).filter((h) => near(h.p)); this.bruggen = BRUGGEN.map((b) => ({ ...b, open: Array.isArray(b.open) ? b.open.map(P) : b.open, m: P([b.at[0], -b.at[1]]) })).filter((b) => near([b.m]));
  }
  /** Before the ground is made: a hole where stairs lie. Their steps are drawn in bouw(), the walking surface comes from vloer.mjs. */
  grond() {
    const { ctx } = this, { gp, dtm } = ctx; let n = 0;
    for (const t of this.trappen) {
      const Q = t.delen.map((d) => { const r = [...d.q, d.q[0]]; return mm([ringArea(d.q) > 0 ? r : [...r].reverse()]); }), alles = pc.union(...Q), bb = bbox(t.delen.flatMap((d) => d.q));
      for (let i = gp.length - 1; i >= 0; i--) { const g = gp[i]; if (g.level !== 0) continue; const b = bbox(g.p[0]); if (b[0] > bb[2] || b[2] < bb[0] || b[1] > bb[3] || b[3] < bb[1]) continue; let d; try { d = pc.difference(mm(g.p), alles); } catch { continue; } gp.splice(i, 1, ...d.filter((p) => { const A = Math.abs(ringArea(p[0])); return A > .05 && 2 * A / p[0].reduce((l, q, k) => l + len(q, p[0][(k + 1) % p[0].length]), 0) > .12; }).map((p, k) => ({ ...g, p, id: `${g.id}~${k}` }))); }
      for (const d of t.delen) { fillPoly(R, [[...d.q, d.q[0]]], (o) => { dtm.a[o] = this.loop(d, [MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES]); }); n++; }
      this.vloer.add(t.delen.map((d, i) => [i ? d.q : [...[[0, 3], [1, 2]].map(([a, b]) => lerp(d.q[a], d.q[b], -.15 / len(d.q[a], d.q[b]))), d.q[2], d.q[3]]]), (x, y) => { let m = 1e9, z = 0; for (const d of t.delen) { const a = inPoly(x, y, [d.q]) ? 0 : Math.min(...d.q.map((p, i) => afst([x, y], p, d.q[(i + 1) % 4]))); if (a < m - 1e-6) { m = a; z = this.loop(d, [x, y]); } } return z; }, S.YARD);
    }
    for (const h of this.hellingen) { const b = bbox(h.p); for (const g of gp) { if (g.level !== 0) continue; const c = bbox(g.p[0]); if (b.every((v, k) => Math.abs(v - c[k]) < .6)) g.c = [g.c[0], L.PAVER, [150, 112, 96], .15]; } }
    // narrow bridges: half the laser points in the outline are street beside them or the parapet. The height that occurs most within 2.5 m is the deck
    for (const b of this.bruggen) { const o1 = ctx.bgt('overbruggingsdeel').find((q) => q.id === b.ids[0]); if (!o1) continue; const { dsm } = ctx, cel = []; for (const p of o1.polys) fillPoly(R, p, (o) => cel.push(o)); const in1 = new Set(cel), z = cel.map((o) => { const t = new Map(); for (let j = -5; j < 6; j++) for (let i = -5; i < 6; i++) { const q = o + j * N + i, v = dsm.a[q]; if (i * i + j * j < 26 && in1.has(q) && v === v) { const k = Math.round(v / .15); t.set(k, (t.get(k) ?? 0) + 1); } } let best = null; for (const [k, m] of t) { const w = m + ((t.get(k - 1) ?? 0) + (t.get(k + 1) ?? 0)) / 2; if (!best || w > best[0]) best = [w, k * .15]; } return best?.[1]; }); cel.forEach((o, i) => { if (z[i] != null) dsm.a[o] = z[i]; }); }
    for (const b of this.bruggen) if (b.hout) for (const g of gp) if (b.ids.some((id) => `${g.id}`.startsWith(id))) g.c = [g.c[0], L.BOARDS, [128, 116, 100], 0];
    if (this.trappen.some((t) => t.id === 'oost-n')) for (const o of ctx.bgt('scheiding_lijn')) if (/cdb6c46f6f76$|5116f9fffdc4$|1873edf2f9e1$/.test(o.id)) o.p.type = 'getekend'; // walls of the stairs and of the round bed beside them: drawn here
    // roofs of the bike shelters: nobody else may draw them
    for (const naam of ['overigbouwwerk', 'gebouwinstallatie']) for (const o of ctx.bgt(naam)) { if (!o.polys?.length || o.level < 1) continue; const c = bbox(o.polys[0][0]), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; if (this.stalling.some((s) => { const dx = x - s.m[0], dy = y - s.m[1], u = Math.cos(s.rot), v = Math.sin(s.rot); return Math.abs(dx * u + dy * v) < s.l / 2 + .3 && Math.abs(dy * u - dx * v) < s.b / 2 + .3; })) o.p.type = o.p.plus_type = 'getekend'; }
    return n;
  }
  /** Is there a staircase within r metres? (world-free: tile metres) */
  bijTrap(x, y, r) { return this.trappen.some((t) => t.delen.some((d) => inPoly(x, y, [d.q]) || d.q.some((p, i) => afst([x, y], p, d.q[(i + 1) % 4]) < r))); }
  /** Walking height on a piece: half a riser below the noses of the steps. */
  loop(d, p) { const [a, b, c, e] = d.q, m0 = lerp(a, b, .5), m1 = lerp(e, c, .5), l = len(m0, m1), t = Math.max(0, Math.min(1, ((p[0] - m0[0]) * (m1[0] - m0[0]) + (p[1] - m0[1]) * (m1[1] - m0[1])) / l / l)); if (!d.n) return d.z[0]; const r = (d.z[0] - d.z[1]) / d.n; return Math.max(d.z[1], Math.min(d.z[0], d.z[0] - t * (d.n - 1) * r - r / 2)); }

  bouw(ctx, B) {
    this.ctx = ctx; this.B = B; const n = this.n = { trappen: 0, treden: 0, stallingen: 0, fietsen: 0, bruggen: 0 }, { inside } = ctx;
    // the levels see a hole at the stairs and close the end of a bridge with a railing: open it again
    for (const t of this.trappen) { const [a, b] = t.delen[0].q; for (let i = ctx.segs.length - 1; i >= 0; i--) { const s = ctx.segs[i]; if ((s.k & WALL.FENCE) && [s.a, s.b, lerp(s.a, s.b, .5)].every((p) => afst(p, a, b) < .3)) { ctx.segs.splice(i, 1); n.open = (n.open ?? 0) + 1; } } }
    for (const t of this.trappen) for (const d of t.delen) if (inside(lerp(lerp(d.q[0], d.q[2], .5), lerp(d.q[1], d.q[3], .5), .5))) this.trap(t, d);
    for (const s of this.stalling) if (inside(s.m)) this.stal(s);
    for (const h of this.hellingen) for (const r of h.rail) this.leuning(r);
    for (let i = ctx.props.length - 1; i >= 0; i--) { const p = ctx.props[i]; if (p.t === PROP.BIKE_RACK && this.stalling.some((s) => Math.hypot(p.x - s.m[0], p.y - s.m[1]) < s.l / 2 + 9)) ctx.props.splice(i, 1); } // racks of the map (one point for the whole place) make room for the real shelters
    for (const b of this.bruggen) this.brug(b); if (this.trappen.some((t) => t.id === 'oost-n')) this.bed(), this.borden();
    return n;
  }
  /** Flat piece turned so that it is seen from the side 'dir' [x, y, h]. */
  zicht(M, pts, uv, dir, layer, col, shade) { const [a, b, c] = pts, u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]), k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = uv ?? pts.map(() => [0, 0]); k[0] * dir[0] + k[1] * dir[1] + k[2] * dir[2] < 0 ? M.poly([...pts].reverse(), [...w].reverse(), layer, col, { shade }) : M.poly(pts, w, layer, col, { shade }); }

  trap(t, d) {
    const { ctx, n } = this, [a, b, c, e] = d.q, mid = lerp(lerp(a, c, .5), lerp(b, e, .5), .5), M = ctx.ch(...mid).mesh, sh = this.B.zonAt([...mid, d.z[0] + 1.2]), m0 = lerp(a, b, .5), m1 = lerp(e, c, .5), run = len(m0, m1), af = [(m1[0] - m0[0]) / run, (m1[1] - m0[1]) / run], r = d.n ? (d.z[0] - d.z[1]) / d.n : 0, w = len(a, b); n.trappen++;
    const vloer = t.hout ? L.BOARDS : L.CONCRETE, kl = t.hout ? HOUT : TREDE;
    if (!d.n) this.zicht(M, d.q.map((p) => [...p, d.z[0]]), d.q.map((p) => [p[0] / 2, p[1] / 2]), [0, 0, 1], vloer, kl, sh);
    for (let k = 0; k < d.n; k++) { const t0 = d.n > 1 ? k / (d.n - 1) : 0, t1 = (k + 1) / (d.n - 1), A = lerp(a, e, t0), Q = lerp(b, c, t0), z = d.z[0] - (k + 1) * r; n.treden++; this.zicht(M, [[...A, z], [...Q, z], [...Q, z + r], [...A, z + r]], [[0, 0], [w / 2, 0], [w / 2, r / 2], [0, r / 2]], [...af, 0], t.hout ? L.PLAIN : L.CONCRETE, t.hout ? [40, 38, 34] : kl.map((v) => v * .8), sh); if (k < d.n - 1) { const A2 = lerp(a, e, t1), Q2 = lerp(b, c, t1), g = run / (d.n - 1); this.zicht(M, [[...A, z], [...Q, z], [...Q2, z], [...A2, z]], [[0, 0], [w / 2, 0], [w / 2, g / 2], [0, g / 2]], [0, 0, 1], vloer, kl, sh); if (!t.hout) this.zicht(M, [[...A, z + r + .004], [...Q, z + r + .004], [...lerp(Q, lerp(b, c, Math.max(0, t0 - .06 / run)), 1), z + r + .004], [...lerp(A, lerp(a, e, Math.max(0, t0 - .06 / run)), 1), z + r + .004]], null, [0, 0, 1], L.PLAIN, [214, 211, 202], sh); } }
    const neus = (s) => d.n ? d.z[0] - s * (d.n - 1) * r : d.z[0], zijden = []; if (d.kant.includes('L')) zijden.push([a, e, 0, 1]); if (d.kant.includes('R')) zijden.push([b, c, 0, 1]); if (d.kant.includes('E')) zijden.push([e, c, 1, 1]);
    for (const [p, q, s0, s1] of zijden) this.zij(M, t, d, p, q, neus(s0), neus(s1), mid, sh);
  }
  /** Side of a piece of stairs: wall or band, rails, collision. za, zb = line through the noses of the steps at both ends. */
  zij(M, t, d, p, q, za, zb, mid, sh) {
    const { ctx } = this, l = len(p, q); if (l < .05) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let o = [u[1], -u[0]]; if ((mid[0] - p[0]) * o[0] + (mid[1] - p[1]) * o[1] > 0) o = [-o[0], -o[1]];
    const pt = (s, w) => [p[0] + u[0] * s + o[0] * w, p[1] + u[1] * s + o[1] * w], z = (s) => za + (zb - za) * s / l, m = Math.max(1, Math.round(l / 1.6)), grondz = (s) => Math.min(ctx.H(...pt(s, .5)), ctx.H(...pt(s, 1))) - .35;
    const [boven, uit, binnen] = { steen: [.85, .32, .02], laag: [.16, .16, .04] }[d.muur] ?? [.08, .05, .13], kleur = t.hout ? HOUT2 : d.muur === 'steen' ? STEEN : BETON, laag = t.hout ? L.PLAIN : d.muur === 'steen' ? L.BRICK : L.CONCRETE, k = laag === L.BRICK ? 2.6 : 3;
    for (let i = 0; i < m; i++) {
      const s0 = l * i / m, s1 = l * (i + 1) / m, r = .012, A = pt(i ? s0 : -r, uit), Q = pt(i < m - 1 ? s1 : l + r, uit), A1 = pt(s0, -binnen), Q1 = pt(s1, -binnen), t0 = z(s0) + boven, t1 = z(s1) + boven, g0 = grondz(s0 + .02), g1 = grondz(s1 - .02), band = d.muur === 'groen' ? .44 : 0;
      const b0 = band ? Math.max(g0, t0 - band) : g0, b1 = band ? Math.max(g1, t1 - band) : g1; this.zicht(M, [[...A, b0], [...Q, b1], [...Q, t1], [...A, t0]], [[s0 / k, b0 / k], [s1 / k, b1 / k], [s1 / k, t1 / k], [s0 / k, t0 / k]], [...o, 0], laag, kleur, sh);
      if (band && (b0 - g0 > .05 || b1 - g1 > .05)) { const A2 = pt(i ? s0 : -r, uit - .015), Q2 = pt(i < m - 1 ? s1 : l + r, uit - .015); this.zicht(M, [[...A2, g0], [...Q2, g1], [...Q2, b1 + .02], [...A2, b0 + .02]], [[s0 / 2, g0 / 2], [s1 / 2, g1 / 2], [s1 / 2, b1 / 2], [s0 / 2, b0 / 2]], [...o, 0], ...(t.hout ? [L.BOARDS, [66, 59, 52]] : [L.PLANTS, KLIMOP]), sh * .9); if (t.hout) { const c = pt(s0, uit + .04); staaf(M, [...c, g0], [...c, b0 + .1], .07, HOUT2, { shade: sh }); } }
      this.zicht(M, [[...A, t0], [...Q, t1], [...Q1, t1], [...A1, t0]], null, [0, 0, 1], L.PLAIN, kleur, sh); this.zicht(M, [[...A1, t0 - boven - .3], [...Q1, t1 - boven - .3], [...Q1, t1], [...A1, t0]], [[s0 / k, 0], [s1 / k, 0], [s1 / k, .4], [s0 / k, .4]], [-o[0], -o[1], 0], laag, kleur, sh * .95);
      ctx.segs.push({ a: pt(s0, 0), b: pt(s1, 0), k: WALL.FENCE, lo: Math.min(g0, g1) - .5, hi: Math.max(z(s0), z(s1)) + 1 });
    }
    for (const s of [0, l]) if (d.muur === 'steen' || d.muur === 'laag') { const A = pt(s, uit), A1 = pt(s, -binnen), t1 = z(s) + boven, g = grondz(s ? s - .02 : .02); this.zicht(M, [[...A, g], [...A1, g], [...A1, t1], [...A, t1]], [[0, g / k], [.12, g / k], [.12, t1 / k], [0, t1 / k]], s ? [...u, 0] : [-u[0], -u[1], 0], laag, kleur, sh); }
    if (!t.rail && !t.hout) return; const in1 = d.muur === 'steen' ? -.08 : -.04, voet = d.muur === 'steen' ? .1 : boven, e = pt(0, in1), f = pt(l, in1);
    if (t.hout) { const bay = Math.max(1, Math.round(l / 1.9)); for (let i = 0; i < bay; i++) this.vak(M, pt(l * i / bay, -.02), pt(l * (i + 1) / bay, -.02), z(l * i / bay), z(l * (i + 1) / bay), o, sh, .22, i === bay - 1); return; }
    for (const [h, dik] of [[1, .026], [.66, .02]]) staaf(M, [...e, za + h], [...f, zb + h], dik, TUBE, { shade: sh, kop: true });
    const np = Math.max(1, Math.round(l / 1.35)); for (let i = 0; i <= np; i++) { const s = l * i / np, c = pt(s, in1); paal(M, ...c, z(s) + voet - .04, 1 - voet, .02, STAAL, { shade: sh }); } if (d.muur !== 'steen' && d.muur !== 'laag' && d.z[0] > 6.6) hek(ctx, e, f, za + boven, zb + boven, .56, SOORT.spijl, KLEUR.zwart);
  }
  /** One bay of the wooden lattice: a post that leans outwards, two rails, a cross. */
  vak(M, a, b, za, zb, o, sh, uit = .42, slot = false) {
    const p = (c, z, h) => [c[0] + o[0] * uit * h / 1.5, c[1] + o[1] * uit * h / 1.5, z + h], post = (c, z) => staaf(M, p(c, z, -.6), p(c, z, 1.55), .055, HOUT2, { shade: sh, kop: true }); post(a, za); if (slot) post(b, zb);
    for (const [h, r, k] of [[1.14, .05, HOUT], [.12, .035, HOUT2], [.63, .02, HOUT2]]) staaf(M, p(a, za, h), p(b, zb, h), r, k, { shade: sh }); staaf(M, p(a, za, .12), p(b, zb, 1.14), .024, HOUT2, { shade: sh }); staaf(M, p(a, za, 1.14), p(b, zb, .12), .024, HOUT2, { shade: sh });
  }
  /** Two red tubes on dark posts along a line on the ground. */
  leuning(l) {
    const { ctx } = this; for (let i = 0; i + 1 < l.length; i++) { const L1 = len(l[i], l[i + 1]), m = Math.max(1, Math.round(L1 / 1.6)); for (let k = 0; k < m; k++) { const a = lerp(l[i], l[i + 1], k / m), b = lerp(l[i], l[i + 1], (k + 1) / m), c = lerp(a, b, .5); if (!ctx.inside(c)) continue; const M = ctx.ch(...c).mesh, ha = ctx.niv.rand(...a), hb = ctx.niv.rand(...b), sh = this.B.zonAt([...c, ha + 1]); for (const [h, r] of [[.98, .028], [.6, .022]]) staaf(M, [...a, ha + h], [...b, hb + h], r, TUBE, { shade: sh }); paal(M, ...a, ha - .2, 1.18, .03, STAAL, { shade: sh }); if (k === m - 1 && i === l.length - 2) paal(M, ...b, hb - .2, 1.18, .03, STAAL, { shade: sh }); ctx.segs.push({ a, b, k: WALL.FENCE, lo: Math.min(ha, hb) - .3, hi: Math.max(ha, hb) + 1 }); } }
  }

  /** Bike shelter: posts, curved ribs, clear roof, white edge; bikes with the front wheel to the middle. */
  stal(s) {
    const { ctx, n } = this, [mx, my] = s.m, u = [Math.cos(s.rot), Math.sin(s.rot)], v = [-u[1], u[0]], pt = (a, b) => [mx + u[0] * a + v[0] * b, my + u[1] * a + v[1] * b], enkel = !!s.wit, sg = enkel ? (s.wit === 'n') === (v[1] > 0) ? 1 : -1 : 0, half = s.b / 2; n.stallingen++;
    const baan = Math.max(1, Math.round(s.l / 3.15)), B1 = s.l / baan, kanten = enkel ? [sg] : [1, -1], as = enkel ? -sg * (half - .12) : 0, w = enkel ? s.b - .2 : half, BOOG = [[.06, 2.02], [.3, 2.27], [.58, 2.36], [.82, 2.29], [1, 2.12]], hoogte = (a, b) => ctx.H(...pt(a, b));
    for (let i = 0; i <= baan; i++) { const a = Math.max(-s.l / 2 + .08, Math.min(s.l / 2 - .08, -s.l / 2 + B1 * i)), c = pt(a, as), M = ctx.ch(...c).mesh, z = hoogte(a, as), sh = this.B.zonAt([...c, z + 2.6]); paal(M, ...c, z - .1, 2.5, .07, STAAL, { n: 6, shade: sh }); (ctx.ch(...c).bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((c[0] - ctx.ch(...c).cx) * 128), Math.round(-(c[1] - ctx.ch(...c).cy) * 128), 14, Math.round((z - .3) * 64), Math.round((z + 2.4) * 64)); for (const k of kanten) for (let j = 0; j + 1 < BOOG.length; j++) { const [w0, z0] = BOOG[j], [w1, z1] = BOOG[j + 1]; staaf(M, [...pt(a, as + k * w * w0), z + z0 - .03], [...pt(a, as + k * w * w1), z + z1 - .03], .035, STAAL, { shade: sh }); } }
    for (let i = 0; i < baan; i++) { const a0 = -s.l / 2 + B1 * i, a1 = a0 + B1, c = pt((a0 + a1) / 2, as), M = ctx.ch(...c).mesh, z0 = hoogte(a0, as), z1 = hoogte(a1, as), sh = this.B.zonAt([...c, z0 + 2.6]); staaf(M, [...pt(a0, as), z0 + 2], [...pt(a1, as), z1 + 2], .05, STAAL, { shade: sh });
      for (const k of kanten) { for (let j = 0; j + 1 < BOOG.length; j++) { const [w0, h0] = BOOG[j], [w1, h1] = BOOG[j + 1]; glasdak(ctx, pt(a0, as + k * w * w0), pt(a1, as + k * w * w0), z0 + h0, z1 + h0, w * (w1 - w0), h1 - h0, -k); } const e = [pt(a0, as + k * w), pt(a1, as + k * w)]; staaf(M, [...e[0], z0 + 2.09], [...e[1], z1 + 2.09], .055, [226, 226, 220], { shade: sh }); } }
    for (const k of kanten) { // bikes: 0.42 m apart, three out of four places taken
      const b = enkel ? 0 : k * (half * .5 + .08), rij = [pt(-s.l / 2 + .2, b - .85), pt(s.l / 2 - .2, b - .85), pt(s.l / 2 - .2, b + .85), pt(-s.l / 2 + .2, b + .85)]; for (let i = 0; i < 4; i++) { const p = rij[i], q = rij[(i + 1) % 4], z = ctx.H(...lerp(p, q, .5)); ctx.segs.push({ a: p, b: q, k: WALL.PROP, lo: z - .5, hi: z + 1.05 }); }
      const m = Math.floor((s.l - .5) / .42); for (let i = 0; i < m; i++) { const a = -s.l / 2 + .3 + i * .42, c = pt(a, b), wx = c[0] + ctx.OFF.x, wy = c[1] + ctx.OFF.y; if (ruis(Math.round(wx * 4), Math.round(wy * 4)) < .26) continue; const kop = enkel ? as : 0, d = kop > b ? 1 : -1; fiets(ctx, c, ctx.H(...c) + (i & 1 ? .16 : 0), Math.atan2(v[1] * d, v[0] * d) + (ruis(Math.round(wx * 4), Math.round(wy * 4), 1) - .5) * .12, Math.floor(ruis(Math.round(wx * 4), Math.round(wy * 4), 2) * 12)); n.fietsen++; }
    }
  }

  /** Wooden bridge: lattice on both sides, beams, underside, V-shaped supports. The deck itself is made by the levels (F3). */
  brug(b) {
    const { ctx, n } = this, { niv, inside } = ctx, o = ctx.bgt('overbruggingsdeel').find((q) => q.id === b.ids[0]); if (!o) return; let ring = o.polys[0][0]; ring = ring.slice(0, -1); if (ringArea(ring) < 0) ring.reverse(); n.bruggen++;
    if (ring.length > 60) { const h = [ring[0]]; for (const p of ring) if (len(h.at(-1), p) > 1.9) h.push(p); const sharp = ring.filter((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], c = ring[(i + 1) % ring.length], l1 = len(a, p), l2 = len(p, c); return l1 > .02 && l2 > .02 && ((p[0] - a[0]) * (c[0] - p[0]) + (p[1] - a[1]) * (c[1] - p[1])) / l1 / l2 < .7; }); b.hoeken = sharp; ring = ring.filter((p, i) => h.includes(p) || sharp.includes(p)); }
    const dek = (p) => { let z = null; for (const r of [0, .4, .9]) for (const [x, y] of r ? [[r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]) if (z == null) z = niv.hoogte(p[0] + x, p[1] + y, 1); return z; }, dicht = (p, q) => { const m = lerp(p, q, .5); if (b.open === 'ends') return !(b.hoeken?.includes(p) && b.hoeken?.includes(q) && len(p, q) > 1.5 && len(p, q) < 6); return !b.open.some((e) => len(m, e) < 1.35); };
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], l = len(p, q); if (l < .05) return; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], uit = [u[1], -u[0]], m = Math.max(1, Math.round(l / 1.95)), los = !dicht(p, q); // ring runs counter-clockwise: outside is to the right
      for (let k = 0; k < m; k++) { const a = lerp(p, q, k / m), c = lerp(p, q, (k + 1) / m), h = lerp(a, c, .5); if (!inside(h)) continue; const za = dek(a) ?? dek(h), zc = dek(c) ?? dek(h); if (za == null || zc == null) continue; const M = ctx.ch(...h).mesh, sh = this.B.zonAt([...h, za + 1]), i1 = (e, w) => [e[0] - uit[0] * w, e[1] - uit[1] * w];
        this.zicht(M, [[...a, za - .62], [...c, zc - .62], [...c, zc + .02], [...a, za + .02]], [[0, 0], [l / m / 2, 0], [l / m / 2, .3], [0, .3]], [...uit, 0], L.BOARDS, HOUT2, sh); this.zicht(M, [[...i1(a, .2), za - .62], [...i1(c, .2), zc - .62], [...i1(c, .2), zc - .3], [...i1(a, .2), za - .3]], null, [-uit[0], -uit[1], 0], L.PLAIN, HOUT2, sh * .7); this.zicht(M, [[...a, za - .62], [...c, zc - .62], [...i1(c, .2), zc - .62], [...i1(a, .2), za - .62]], null, [0, 0, -1], L.PLAIN, HOUT2, sh * .6);
        if (!los) this.vak(M, i1(a, .12), i1(c, .12), za, zc, uit, sh, .5, l > 1 && k === m - 1); (this.ver1 ??= []).push([a, c, za, zc]); } });
    for (const t of triangulate([[...ring, ring[0]]])) { const c = [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3], z = t.map((p) => dek(p) ?? dek(c)); if (!inside(c) || z.some((v) => v == null)) continue; this.zicht(ctx.ch(...c).mesh, t.map((p, i) => [p[0], p[1], z[i] - .3]), t.map((p) => [p[0] / 2, p[1] / 2]), [0, 0, -1], L.BOARDS, HOUT2, .55); }
    this.steunen(b, ring, dek);
  }
  steunen(b, ring, dek) {
    const { ctx } = this, { niv, gp, inside } = ctx, rand = (x, y, d) => { let best = null; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], ex = q[0] - p[0], ey = q[1] - p[1], det = d[0] * ey - d[1] * ex; if (Math.abs(det) < 1e-6) return; const s = ((p[0] - x) * ey - (p[1] - y) * ex) / det, t = ((p[0] - x) * d[1] - (p[1] - y) * d[0]) / det; if (t >= 0 && t <= 1 && s > 0 && (best == null || s < best)) best = s; }); return best; };
    const plekken = []; if (b.steun) { const [p, q] = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]).sort((m, n) => len(...n) - len(...m))[0], l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], v = [-u[1], u[0]]; for (const X of b.steun) { const s = (X - ctx.OFF.x - p[0]) / u[0], a = [p[0] + u[0] * s, p[1] + u[1] * s], w = rand(a[0] + v[0] * .05, a[1] + v[1] * .05, v); if (w) plekken.push({ c: [a[0] + v[0] * w / 2, a[1] + v[1] * w / 2], u, v, w: w / 2 }); } } else { // along the curve: every place that is no road, at most about 14 m apart
      const h = b.hoeken ?? []; if (h.length < 4) return; const i0 = ring.indexOf(h[0]), rot = [...ring.slice(i0), ...ring.slice(0, i0)], k = h.map((p) => rot.indexOf(p)).sort((m, n) => m - n), stuk = k.map((s, i) => rot.slice(s, (k[i + 1] ?? rot.length) + 1).concat(i === k.length - 1 ? [rot[0]] : [])), lijn = stuk.sort((m, n) => n.length - m.length)[0]; let sinds = 9, laatste = null;
      for (let i = 0; i + 1 < lijn.length; i++) { const [p, q] = [lijn[i], lijn[i + 1]], l = len(p, q); for (let s = 0; s < l; s += .5) { sinds += .5; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], v = [-u[1], u[0]], a = [p[0] + u[0] * s, p[1] + u[1] * s], w = rand(a[0] + v[0] * .05, a[1] + v[1] * .05, v) ?? 3, c = [a[0] + v[0] * w / 2, a[1] + v[1] * w / 2], vrij = [-1.3, 0, 1.3].every((e) => [-1, 0, 1].every((f) => { const g = gp[niv.pid0[at(c[0] + v[0] * e + u[0] * f, c[1] + v[1] * e + u[1] * f)]]; return g && ![S.ROAD, S.CYCLE, S.PARKING].includes(g.c[0]); })); if (vrij) { laatste = { c, u, v, w: w / 2 }; if (sinds >= 13) { plekken.push(laatste); sinds = 0; laatste = null; } } else if (laatste && sinds > 8) { plekken.push(laatste); laatste = null; sinds = 0; } } } }
    for (const { c, u, v, w } of plekken) { if (!inside(c)) continue; const M = ctx.ch(...c).mesh, z = dek(c); if (z == null) continue; const g = niv.laag(...c), D = z - .62, sp = Math.min(2.6, (D - g) * .55), sh = this.B.zonAt([...c, g + 1]) * .9; if (D - g < 1.2) continue;
      for (const k of [1, -1]) { const e = [c[0] + v[0] * (w - .25) * k, c[1] + v[1] * (w - .25) * k]; for (const r of [1, -1]) staaf(M, [e[0] + u[0] * .18 * r, e[1] + u[1] * .18 * r, g + .25], [e[0] + u[0] * sp * r, e[1] + u[1] * sp * r, D], .11, HOUT2, { shade: sh }); M.box(...e, g - .3, .55, .3, .62, L.CONCRETE, [158, 154, 146], { rot: Math.atan2(u[1], u[0]), shade: sh }); }
      for (const r of [1, -1]) staaf(M, [c[0] + v[0] * w + u[0] * sp * r, c[1] + v[1] * w + u[1] * sp * r, D - .1], [c[0] - v[0] * w + u[0] * sp * r, c[1] - v[1] * w + u[1] * sp * r, D - .1], .09, HOUT2, { shade: sh * .8 }); const e = [[c[0] + v[0] * w, c[1] + v[1] * w], [c[0] - v[0] * w, c[1] - v[1] * w]]; ctx.segs.push({ a: e[0], b: e[1], k: WALL.PROP, lo: g - .5, hi: g + 2.2 }); }
  }
  /** Low round wall with plants beside the landing of the north stairs (outline: register; height: laser points, about 1 m). */
  bed() { const { ctx } = this, p = [[1059.29, -1271.3], [1058.94, -1271.25], [1058.25, -1270.86], [1057.76, -1270.23], [1057.56, -1269.67], [1057.53, -1269.07], [1057.76, -1268.31], [1058.12, -1267.83], [1058.77, -1267.38], [1059.6, -1267.41]].map(this.P), m = this.P([1059.4, -1269.4]); if (!ctx.inside(m)) return; const M = ctx.ch(...m).mesh, H = Math.min(...p.map((q) => ctx.H(...q))), z = Math.max(5.6, H + .7), sh = this.B.zonAt([...m, z + .5]);
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], o = [(a[0] + b[0]) / 2 - m[0], (a[1] + b[1]) / 2 - m[1]], l = len(a, b), a1 = lerp(a, m, .08), b1 = lerp(b, m, .08); this.zicht(M, [[...a, H - .6], [...b, H - .6], [...b, z], [...a, z]], [[0, 0], [l / 3, 0], [l / 3, .5], [0, .5]], [...o, 0], L.CONCRETE, BETON, sh); this.zicht(M, [[...a, z], [...b, z], [...b1, z], [...a1, z]], null, [0, 0, 1], L.CONCRETE, BETON, sh); this.zicht(M, [[...a1, z - .06], [...b1, z - .06], [...m, z + .1]], [[0, 0], [l / 2, 0], [0, 1]], [0, 0, 1], L.PLANTS, KLIMOP, sh); ctx.segs.push({ a, b, k: WALL.FENCE, lo: H - .5, hi: z }); } }
  /** Shelter with travel information and a ticket machine north of Oost, board south of it. */
  borden() {
    const { ctx } = this, P = this.P, c = P([1070.95, -1266.6]); if (!ctx.inside(c)) return; const M = ctx.ch(...c).mesh, z = ctx.H(...c), rot = .09, u = [Math.cos(rot), Math.sin(rot)], n = [-u[1], u[0]], pt = (a, b) => [c[0] + u[0] * a + n[0] * b, c[1] + u[1] * a + n[1] * b], sh = this.B.zonAt([...pt(0, 1.4), z + 1]);
    M.box(...c, z + 2.5, 1.95, 1.6, .16, L.PLAIN, [150, 153, 154], { rot, shade: 1 }); M.box(...pt(0, -.2), z - .1, 1.85, .12, 2.6, L.PLAIN, [120, 126, 130], { rot, shade: sh }); for (const a of [-1.8, 1.8]) paal(M, ...pt(a, 1.4), z - .1, 2.6, .05, GRIJS, { shade: sh });
    const vel = (a, w, kl) => { const p = pt(a, -.06); vlak(M, [...p, z + .85], n, w, 1.2, kl, { shade: sh }); for (let j = 0; j < 7; j++) vlak(M, [...pt(a, -.055), z + 1.92 - j * .14], n, w * .8, .06, kl === GEEL ? [96, 84, 50] : [150, 176, 190], { shade: sh }); }; vel(.95, .82, [222, 224, 210]); vel(.05, .82, GEEL); const kop = [...pt(.5, -.05), z + 2.12]; vlak(M, kop, n, 1.75, .24, BLAUW, { shade: sh }); tekst(M, [...pt(.5, -.045), z + 2.18], n, 'Reisinformatie', .1, { bg: BLAUW, shade: sh });
    const k = pt(-1.05, .2); M.box(...k, z, .42, .34, 1.85, L.PLAIN, [34, 60, 122], { rot, shade: sh }); vlak(M, [...pt(-1.05, .545), z + .25], n, .72, 1.35, GEEL, { shade: sh }); vlak(M, [...pt(-1.05, .55), z + 1.05], n, .4, .34, [40, 48, 62], { shade: 1 }); const h = [pt(-1.9, -.35), pt(1.9, -.35), pt(1.9, -.05), pt(-1.5, .56), pt(-1.9, .56)]; h.forEach((a, i) => ctx.segs.push({ a, b: h[(i + 1) % h.length], k: WALL.PROP, lo: z - .5, hi: z + 2.4 }));
    const s = P([1070.6, -1234.1]); if (!ctx.inside(s)) return; const M2 = ctx.ch(...s).mesh, z2 = ctx.H(...s), m = [u[1], -u[0]], r = u, q = (a, b) => [s[0] + r[0] * a + m[0] * b, s[1] + r[1] * a + m[1] * b], s2 = this.B.zonAt([...q(0, .4), z2 + 1]); for (const a of [-1.35, 1.35]) paal(M2, ...q(a, 0), z2 - .1, 2.4, .06, GRIJS, { shade: s2 }); M2.box(...s, z2 + .6, 1.3, .05, 1.6, L.PLAIN, GRIJS, { rot, shade: s2 }); vlak(M2, [...q(-.62, .06), z2 + .72], m, 1.05, 1.15, GEEL, { shade: s2 }); vlak(M2, [...q(.62, .06), z2 + .72], m, 1.05, 1.15, [206, 218, 206], { shade: s2 }); for (const [a, t] of [[-.62, 'Reisinformatie'], [.62, 'Plattegrond']]) { vlak(M2, [...q(a, .06), z2 + 1.92], m, 1.2, .24, BLAUW, { shade: s2 }); tekst(M2, [...q(a, .066), z2 + 1.99], m, t, .095, { bg: BLAUW, shade: s2 }); } ctx.segs.push({ a: q(-1.35, 0), b: q(1.35, 0), k: WALL.PROP, lo: z2 - .5, hi: z2 + 2.3 });
  }
  ver(farAt) { for (const [a, b, za, zb] of this.ver1 ?? []) { const M = farAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Z = [[0, 0], [0, 0], [0, 0], [0, 0]]; if (!M) continue; M.poly([[...a, za - .62], [...b, zb - .62], [...b, zb + .02], [...a, za + .02]], Z, L.PLAIN, HOUT2, { two: true }); M.poly([[...a, za + 1.05], [...b, zb + 1.05], [...b, zb + 1.2], [...a, za + 1.2]], Z, L.PLAIN, HOUT, { two: true }); } }
}
/** A parked bike: middle, height of the ground, direction of the front wheel (radians, east to north), colour 0..11. Drawn by src/world/spoor/stalling.js; any bake module may use it. */
export function fiets(ctx, [x, y], z, richting, kleur) { const c = ctx.ch(x, y); (c.bin.fietsen ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((x - c.cx) * 128), Math.round(-(y - c.cy) * 128), Math.round(z * 64), Math.round(Math.atan2(Math.sin(richting), Math.cos(richting)) * 10000), kleur); }
