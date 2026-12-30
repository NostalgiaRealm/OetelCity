// Post mill of Rosmalen (1732, Molenstraat): white boarded sides, black front and back, mossy curved roof, white base with a dark sloping skirt, stair and tail pole at the back.
// Measured: base outline (register), heights and direction (laser heights: ridge about 23, highest sail tip 30, the mill stands about 9 degrees west of north). From a photo: colours and shape.
// Estimated: width of the body, lattice of the sails. The sails stand crosswise (resting position), so that nobody walks into them.
import { L, wall, slab, roof, flat, prism, balk, hek, grow } from './d8-kit.mjs';
const { cos, sin, PI, hypot } = Math, WITV = [238, 237, 231], DONKER = [58, 54, 50], KAP = [104, 98, 74], HOUT = [92, 80, 68], HEKW = [196, 190, 176];

function molen(M, api) {
  const g = 6.9, c = [3987.95, 2302.95], A = .15, r = [cos(A), sin(A)], b = [-sin(A), cos(A)], P = (u, v, z) => [c[0] + r[0] * u + b[0] * v, c[1] + r[1] * u + b[1] * v, z], Q = (u, v) => P(u, v, 0).slice(0, 2);
  const o = [[3984.4, 2301.9], [3987.5, 2299.1], [3988.8, 2299.2], [3991.5, 2302.4], [3991.4, 2303.7], [3988.3, 2306.4], [3986.9, 2306.3], [3984.3, 2303.2]], { far } = api;
  o.forEach((p, i) => { const q = o[(i + 1) % 8], lang = !(i & 1); wall(M, p, q, g - .7, 9.75, { layer: L.PLASTER, col: WITV, g, far, holes: !lang ? [] : i === 4 ? [{ u: 2.05, z: g, w: 1.05, h: 2, p: L.D_PLANK, pc: [60, 62, 58], d: .14 }] : [{ u: 2.05, z: g + 1.25, w: .5, h: .6, p: L.R_KLEIN, pc: [90, 88, 82], d: .16 }] }); });
  const s = grow(o, .28), t = o.map((p) => { const l = hypot(p[0] - c[0], p[1] - c[1]); return [c[0] + (p[0] - c[0]) * 1.35 / l, c[1] + (p[1] - c[1]) * 1.35 / l]; }); s.forEach((p, i) => { const j = (i + 1) % 8; roof(M, [[...p, 9.6], [...s[j], 9.6], [...t[j], 11.95], [...t[i], 11.95]], L.SLATE, [86, 78, 72]); });
  M.poly([...s].reverse().map((p) => [...p, 9.6]), s.map((p) => [p[0] / 3, p[1] / 3]), L.PLAIN, DONKER, { shade: .6 });
  // post and beams under the body
  const mid = Q(0, 0); M.frustum(mid[0], mid[1], 11.7, .55, 12.6, .55, 8, L.BOARDS, HOUT, { rot: A }); for (const u of [-1.2, 1.2]) balk(M, P(u, -2.9, 12.35), P(u, 3, 12.35), .16, DONKER);
  const z0 = 12.5, ze = 18.6, w = 2.02, v0 = -2.9, v1 = 3, prof = [[-w, ze], [-1.62, 20.75], [-.75, 22.3], [0, 22.75], [.75, 22.3], [1.62, 20.75], [w, ze]], top = prof.map(([u, z]) => [u + w, z]);
  const voor = wall(M, Q(-w, v0), Q(w, v0), z0, top, { layer: L.BOARDS, col: DONKER, far, holes: [{ u: w, z: 14.4, w: .6, h: .8, p: L.PLAIN, pc: [30, 30, 30], d: .08 }] }), oost = wall(M, Q(w, v0), Q(w, v1), z0, ze, { layer: L.BOARDS, col: WITV, far }), achter = wall(M, Q(w, v1), Q(-w, v1), z0, top, { layer: L.BOARDS, col: DONKER, far, holes: [{ u: w, z: z0 + .15, w: .95, h: 1.95, p: L.D_PLANK, pc: [120, 112, 98], d: .1 }, { u: w, z: 17.2, w: .8, h: 1, p: L.D_PLANK, pc: [120, 112, 98], d: .1 }] }), west = wall(M, Q(-w, v1), Q(-w, v0), z0, ze, { layer: L.BOARDS, col: WITV, far });
  M.poly([Q(-w, v0), Q(-w, v1), Q(w, v1), Q(w, v0)].map((p) => [...p, z0]), [[0, 0], [2, 0], [2, 1.4], [0, 1.4]], L.BOARDS, HOUT, { shade: .55 });
  if (!far) for (const pl of [oost, west]) { for (const u of [0, pl.W - .2]) slab(M, pl, u, u + .2, z0, ze, .05, DONKER, L.BOARDS, { nobot: true }); flat(M, pl, [[1.6, 15.1], [2, 15.1], [2, 15.6], [1.6, 15.6]], .02, L.PLAIN, [34, 34, 34]); }
  // curved roof with a small overhang
  const pr = prof.map(([u, z], i) => i === 0 ? [u - .22, z - .1] : i === 6 ? [u + .22, z - .1] : [u * 1.04, z + .1]); for (let i = 0; i < 6; i++) { const [a, d] = [pr[i], pr[i + 1]]; roof(M, [P(d[0], v0 - .3, d[1]), P(d[0], v1 + .3, d[1]), P(a[0], v1 + .3, a[1]), P(a[0], v0 - .3, a[1])], L.SLATE, KAP); M.poly([P(a[0], v0 - .3, a[1]), P(a[0], v1 + .3, a[1]), P(d[0], v1 + .3, d[1]), P(d[0], v0 - .3, d[1])], [[0, 0], [2, 0], [2, 1], [0, 1]], L.PLAIN, HOUT, { shade: .5 }); }
  // sails: axle leaning back, red hub, four stocks with lattice on one side and a wind board on the other
  const N0 = P(0, v0 + .3, 19), N1 = P(0, v0 - 1.05, 18.85), T = .12, up = [b[0] * sin(T), b[1] * sin(T), cos(T)], R = 11.3; balk(M, N0, N1, .24, [70, 66, 60]); const S = (q, e, l) => { const a = PI / 4 + .06 + q * PI / 2, ca = cos(a), sa = sin(a), x = ca * l - sa * e, y = sa * l + ca * e; return [N1[0] + r[0] * x + up[0] * y, N1[1] + r[1] * x + up[1] * y, N1[2] + up[2] * y]; };
  for (let q = 0; q < 4; q++) { balk(M, S(q, 0, 0), S(q, 0, R), .17, DONKER, L.PLAIN, .075); if (far) { M.poly([S(q, 0, 2.2), S(q, 0, R), S(q, 1.75, R), S(q, 1.75, 2.2)], [[0, 0], [9, 0], [9, 1.7], [0, 1.7]], L.GAAS, HEKW, { two: true }); continue; }
    for (let k = 0; k <= 18; k++) { const l = 2.1 + k * (R - 2.2) / 18; balk(M, S(q, -.32, l), S(q, 1.8, l), .028, HEKW); } for (const e of [.62, 1.22, 1.8]) balk(M, S(q, e, 2.1), S(q, e, R - .1), .026, HEKW);
    M.poly([S(q, -.36, 2.1), S(q, -.05, 2.1), S(q, -.05, R - .1), S(q, -.36, R - .1)], [[0, 0], [.3, 0], [.3, 9], [0, 9]], L.PLAIN, [150, 146, 134], { two: true }); }
  if (far) return; M.box(N1[0], N1[1], 18.55, .34, .34, .62, L.PLAIN, [170, 40, 34], { rot: A });
  // stair at the back with tail pole and props
  const ze0 = 12.55, n = 15, l0 = v1 + .1, l1 = 7.3, zg = api.H(...Q(0, 7.4)); for (const u of [-.62, .62]) { balk(M, P(u, l0, ze0), P(u, l1, zg + .1), .07, HOUT); balk(M, P(u, l0, ze0 + 1), P(u, l1, zg + 1.05), .035, HOUT); } for (let k = 0; k < n; k++) { const f = (k + .5) / n, z = ze0 + (zg - ze0) * f, v = l0 + (l1 - l0) * f, p = Q(0, v); M.box(p[0], p[1], z, .6, .13, .05, L.PLAIN, HOUT, { rot: A }); }
  balk(M, P(0, v1 - .3, 12.2), P(0, 9.2, zg + 1.05), .16, HOUT, L.PLAIN, .11); for (const u of [-1.7, 1.7]) balk(M, P(u, v1, 17.6), P(0, 8.4, zg + 1.3), .06, HOUT); for (const u of [-.55, .55]) balk(M, P(u, 9.2, zg - .1), P(0, 9.1, zg + 1.2), .07, HOUT); void voor; void achter; void hek; void prism;
}
export default [{ id: 'd8-standerdmolen', naam: 'Standerdmolen Rosmalen', soort: 'molen', bag: '0796100000248154', far: 'both', build: molen }];
