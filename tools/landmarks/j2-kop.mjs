// Gasthuiskwartier block F (Chirurgijnstraat 25, Tolbrugstraat 1-105; ready in 2026) on the ground of the former hospital: nine fronts round a raised court.
// Measured: outline (building register), storey heights, widths and windows of the Tolbrugstraat side and the plan of every storey (drawings with the noise permit of 2023), roofs (aerial photo of 2026).
// From photos of the finished building: colours, ribs, bands, mansard roof, galleries. From the developer's picture: the orange front with yellow bands and its bay window, the light front with
// studs and balconies, the dark and the red front behind it. Invented: colour and windows of the two pointed gables.
import { L, kader, wall, plane, flat, slab, stapel, platdak, plaat, hek, balkon, roof, grow, run } from './d4-kit.mjs';

const P0 = L.PLAIN, S = 18.3, V = [0, 5.75, 8.9, 12, 15.1, S], T = kader(58.12, 178.88, 55.2); // u along the Tolbrugstraat to the north-east, v = 0 the front, negative into the block
const PAARS = [98, 78, 82], PAARS2 = [84, 66, 70], ROODBR = [124, 78, 66], ZAND = [186, 178, 162], GRIJSB = [152, 141, 126], ORANJE = [166, 98, 76], GEEL = [204, 178, 98], LICHT = [190, 188, 181], WITB = [222, 217, 204], STEENG = [176, 176, 172], ZINK = [150, 153, 156], LEI = [66, 69, 74], BRONS = [126, 112, 96], ANTR = [58, 58, 60], OLIJF = [142, 136, 118], ROOD = [172, 92, 70], PLAAT = [116, 114, 118], HOUT = [168, 124, 82], GEVEL = [176, 150, 122];
const FR = { p: L.R_FRANS2, uv: 'one' }, DAK = { dak: [L.GRIND, [186, 176, 158]], rand: .5, over: .06 };

/** Openings of one storey: centres us, sill s and height h above floor k. */
const rij = (us, k, s, w, h, o = {}) => us.map((u) => ({ u, z: G0 + V[k] + s, w, h, ...o })); let G0 = 5;
/** Bars in front of French windows. */
const spijlen = (M, pl, hs, col, h = 1.05) => { for (const e of hs) hek(M, [pl.P(e.u - e.w / 2 - .04, 0, .09).slice(0, 2), pl.P(e.u + e.w / 2 + .04, 0, .09).slice(0, 2)], e.z, h, 'spijl', col); };
const steen = (M, pl, u0, u1, z0, z1, d, c, o = {}) => slab(M, pl, u0, u1, G0 + z0, G0 + z1, d, c, o.l ?? P0, { nobot: !o.bot, ends: o.ends ?? false, notop: o.notop, back: o.back });

/** A: red-brown brick with double ribs, a raised middle and two storeys that stand back behind a terrace. */
function ribben(M, api) {
  const a = T(68.1, 0), b = T(51.8, 0), W = 16.3, us = [1.7, 3.35, 5.6, 7.3, 9.45, 11.1, 13.4, 15], far = api.far, top = [[0, G0 + 15.55], [3.95, G0 + 15.55], [3.95, G0 + 16.8], [12.35, G0 + 16.8], [12.35, G0 + 15.55], [W, G0 + 15.55]], ra = { p: L.WIN_ONE, pc: ANTR, vlak: true };
  const pl = wall(M, a, b, G0 - 1, top, { layer: L.STEEN, col: ROODBR, far, g: G0, holes: far ? [] : [...[1, 2, 3].flatMap((k) => rij(us, k, .1, 1.2, 2.3, ra)), ...rij([1.85, 4], 0, 0, 1.35, 4, { p: L.SCHROOT, pc: [74, 68, 64], d: .3, uv: [1, 2] }), ...rij([6.75, 10.05], 0, 0, 2.25, 4, { p: L.K_PUI, pc: ANTR, d: .3 }), ...rij([12.7, 15], 0, 0, 1.25, 4, { p: L.WIN_ONE, pc: ANTR, d: .3 })] });
  if (far) { for (const k of [1, 2, 3]) flat(M, pl, [[.6, G0 + V[k] + .1], [W - .6, G0 + V[k] + .1], [W - .6, G0 + V[k] + 2.4], [.6, G0 + V[k] + 2.4]], .1, L.OFFICE, ROODBR, { uv: [8, 1] }); }
  else { steen(M, pl, 0, W, 4.15, 5, .12, ROODBR, { l: L.STEEN }); steen(M, pl, 0, W, 5, 5.12, .16, [84, 52, 46]);
    for (const [u, w, h] of [[.45, .4, 15.55], [2.52, .26, 15.55], [3.95, .34, 16.8], [4.65, .34, 16.8], [6.45, .26, 16.8], [7.95, .34, 16.8], [8.65, .34, 16.8], [10.28, .26, 16.8], [11.85, .34, 16.8], [12.5, .34, 15.55], [14.2, .26, 15.55], [15.9, .4, 15.55]]) slab(M, pl, u - w / 2, u + w / 2, G0 + 5.12, G0 + h, .16, ROODBR, L.STEEN, { nobot: true });
    for (const [u, w] of [[.45, .9], [2.92, .75], [5.3, .6], [8.4, 1], [11.6, .9], [13.85, .95], [15.95, .6]]) slab(M, pl, u - w / 2, u + w / 2, G0 - .5, G0 + 1.3, .05, [112, 112, 114], L.STONE, { nobot: true }); }
  // roof terrace, and the two storeys behind it
  const vloer = [L.TEGEL, [176, 176, 172]]; M.poly([T(51.8, -12.2), T(68.1, -12.2), T(68.1, -.3), T(51.8, -.3)].map((p) => [...p, G0 + 15.1]), [[0, 0], [8, 0], [8, 6], [0, 6]], ...vloer, {});
  for (const [p, q, h] of [[[51.8, -.3], [55.75, -.3], 15.55], [[55.75, -.3], [64.15, -.3], 16.8], [[64.15, -.3], [68.1, -.3], 15.55]]) { const w = plane(T(...p), T(...q)); flat(M, w, [[0, G0 + 15.1], [w.W, G0 + 15.1], [w.W, G0 + h], [0, G0 + h]], 0, L.STEEN, ROODBR); M.poly([T(p[0], -.3), T(q[0], -.3), T(q[0], .06), T(p[0], .06)].map((e) => [...e, G0 + h + .03]), [[0, 0], [1, 0], [1, .1], [0, .1]], P0, ANTR, {}); }
  const k4 = (w) => ({ muur: [L.STEEN, ROODBR], ramen: w, f0: G0 + S - 3.1, v: 3.2 }), pui = [[.4, 3.4, .1, 2.35, { p: L.D4_PUI, pc: ANTR, n: 1 }], [4.2, -.6, .1, 2.35, { p: L.D4_PUI, pc: ANTR, n: 1 }]];
  const kap = (u0, v0, u1, v1, z0, z1, f) => { const c = [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)]; stapel(M, api, c[1], c[2], z0, z1, { muur: [L.STEEN, ROODBR] }); stapel(M, api, c[2], c[3], z0, z1, f); platdak(M, api, c, z1, { ...DAK, col: ANTR }); };
  kap(51.8, -12.2, 59.8, -3, G0 + 15.1, G0 + S + .1, k4(pui)); kap(51.8, -12.2, 59.8, -6.9, G0 + S, G0 + 22, { ...k4(pui), f0: G0 + S }); if (!far) { hek(M, [T(59.75, -6.9), T(59.75, -3.05), T(51.8, -3.05)], G0 + S + .1, 1, 'spijl', ANTR); hek(M, [T(68, -12.1), T(68, -.35), T(64.2, -.35)], G0 + 15.5, .75, 'spijl', ANTR); }
  M.box(...T(59.6, -8.2), G0 + 15.1, 1.05, .8, 7.8, L.STEEN, ROODBR, { rot: T.rot });
}

/** B: light brick on a stone ground floor, wide windows, a slate mansard with six deep dormers. */
function mansarde(M, api) {
  const a = T(51.8, 0), b = T(27.7, 0), W = 24.1, us = [0, 1, 2, 3, 4, 5].map((i) => 2.16 + i * 3.96), far = api.far, hs = far ? [] : [...rij(us, 1, .15, 2.6, 2.25, { p: L.R_DRIE, pc: BRONS, d: .22 }), ...[2, 3, 4].flatMap((k) => rij(us, k, .65, 2.6, 1.75, { p: L.R_DRIE, pc: BRONS, vlak: k > 2, d: .22 }))], win = far ? [] : [1.95, 5.05, 8.95, 12.05, 15.15, 19.05, 22.15].map((u, i) => ({ u, z: G0 + (i === 1 || i === 5 ? 0 : .5), w: 2.2, h: i === 1 || i === 5 ? 4.5 : 4, p: L.K_PUI, pc: BRONS, d: .3 }));
  const pl = stapel(M, api, a, b, G0 - .4, G0 + 18.2, { muur: [L.STEEN_L, ZAND], ...(far ? { ramen: [[1, -1, .5, 1.9, { p: L.D4_BAND, pc: BRONS, n: 6 }]], f0: G0 + 5.75, v: 3.1 } : { v: 99 }), holes: [...hs, ...win], rc: [150, 143, 130] });
  if (!far) { // stone ground floor: separate slabs round the shop windows
    let u0 = 0; for (const h of [...win, { u: W + 1.1, w: 2.2 }]) { const u1 = Math.min(W, h.u - 1.1); if (u1 > u0 + .05) slab(M, pl, u0, u1, G0 - .5, G0 + 4.5, .07, STEENG, L.STONE, { nobot: true, notop: true }); if (h.z > G0 + .2) slab(M, pl, h.u - 1.1, h.u + 1.1, G0 - .5, G0 + .5, .07, STEENG, L.STONE, { ends: false, nobot: true }); u0 = h.u + 1.1; } slab(M, pl, 0, W, G0 + 4.5, G0 + 5.7, .07, STEENG, L.STONE, { ends: false });
    for (const k of [2, 3, 4]) steen(M, pl, 0, W, V[k] + .53, V[k] + .6, .05, BRONS); steen(M, pl, 0, W, 18.2, 18.42, .22, [206, 202, 192], { bot: true }); steen(M, pl, .18, .3, .3, 18.2, .14, [212, 210, 204], { ends: true }); }
  // mansard: steep slates in front, flat behind
  const q = (u, v, h) => [...T(u, v), G0 + h], v1 = -1.35, z1 = 22.3; roof(M, [q(51.8, .1, 18.42), q(27.7, .1, 18.42), q(27.7, v1, z1), q(51.8, v1, z1)], L.PAN_VLAK, LEI); M.poly([q(27.7, -12.2, z1), q(51.8, -12.2, z1), q(51.8, v1, z1), q(27.7, v1, z1)], [[0, 0], [8, 0], [8, 3], [0, 3]], ...DAK.dak, {});
  { const w = plane(T(51.8, -12.2), T(51.8, .1)); flat(M, w, [[0, G0 + 15.1], [w.W, G0 + 15.1], [w.W, G0 + 18.42], [w.W - 1.45, G0 + z1], [0, G0 + z1]], .01, L.STEEN_L, ZAND); }
  if (!far) for (const u of us) { const A = u - 1.15, B = u + 1.15, z0 = G0 + 18.45, zt = G0 + 21.1, d = (z) => .1 - (z - G0 - 18.42) * 1.45 / 3.88, P = pl.P, D = .12; for (const [x, k] of [[A, 1], [B, -1]]) { const f = [P(x, z0, D), P(x, zt, D), P(x, zt, d(zt)), P(x, z0, d(z0))]; M.poly(k > 0 ? f : [...f].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], P0, ZINK, { shade: .9 }); M.poly(k > 0 ? [P(x + .1, zt - .1, D), P(x + .1, z0, D), P(x + .1, z0, -.75), P(x + .1, zt - .1, -.75)] : [P(x - .1, z0, D), P(x - .1, zt - .1, D), P(x - .1, zt - .1, -.75), P(x - .1, z0, -.75)], [[0, 0], [1, 0], [1, 1], [0, 1]], P0, ZINK, { shade: .72 }); flat(M, pl, [[k > 0 ? x : x - .1, z0], [k > 0 ? x + .1 : x, z0], [k > 0 ? x + .1 : x, zt], [k > 0 ? x : x - .1, zt]], D, P0, ZINK); }
    flat(M, pl, [[A, zt - .1], [B, zt - .1], [B, zt], [A, zt]], D, P0, ZINK); M.poly([P(A, zt, D), P(B, zt, D), P(B, zt, d(zt)), P(A, zt, d(zt))], [[0, 0], [1, 0], [1, 1], [0, 1]], P0, ZINK, {}); flat(M, pl, [[A + .1, z0], [B - .1, z0], [B - .1, zt - .1], [A + .1, zt - .1]], -.75, L.R_FRANS2, BRONS, { uv: 'one', shade: .85 }); flat(M, pl, [[A + .1, z0], [B - .1, z0], [B - .1, z0 + 1], [A + .1, z0 + 1]], .06, L.D4_HEKGLAS, [196, 206, 208], { uv: [2, 1] }); }
}

/** C: narrow grey-beige front with a balcony over the full width on every storey. */
function balkons(M, api) {
  const a = T(27.7, 0), b = T(19.6, 0), W = 8.1, far = api.far, G = [L.STEEN, GRIJSB], hs = far ? [] : [...[1, 2, 3, 4].flatMap((k) => [{ u: 2.4, z: G0 + V[k] + .05, w: 3.1, h: 2.45, p: L.R_PUI, pc: BRONS, vlak: true }, { u: 5.85, z: G0 + V[k] + .02, w: 3.3, h: 2.65, p: L.R_PUI, pc: BRONS, d: 1.5, rc: HOUT, rs: .7 }]), ...[1.1, 2.9, 5.4, 7.2].flatMap((u) => [{ u, z: G0 + S + .05, w: u > 2 && u < 6 ? 1.45 : 1, h: 4.1, p: L.R_HOOG, pc: BRONS, vlak: true }, { u, z: G0, w: u > 2 && u < 6 ? 1.45 : 1, h: 4.6, p: L.D_GLAS, pc: BRONS, d: .35 }])];
  const pl = stapel(M, api, a, b, G0 - .4, G0 + 23.75, { muur: G, v: far ? 3.1 : 99, f0: G0 + 5.75, ramen: far ? [[.8, -.8, .1, 2.4, { p: L.D4_BAND, pc: BRONS, n: 2 }]] : [], holes: hs });
  for (const k of [1, 2, 3, 4, 5]) if (far) steen(M, pl, .3, W - .3, V[k] - .2, V[k] + 1, .9, OLIJF); else balkon(M, pl, .35, W - .3, G0 + V[k], k === 5 ? .45 : 1.05, { soort: 'spijl', h: 1.05, col: OLIJF, plaat: [186, 180, 166], dik: .28 });
  if (!far) { steen(M, pl, 0, W, 23.45, 23.8, .08, ANTR); steen(M, pl, 0, W, 4.75, 5.1, .06, WITB); steen(M, pl, 3.95, 4.15, .1, 23.4, .1, GRIJSB, { l: L.STEEN, ends: true }); } platdak(M, api, [T(19.6, -12.2), T(27.7, -12.2), T(27.7, 0), T(19.6, 0)], G0 + 23.75, { ...DAK, col: ANTR });
  const w = plane(T(27.7, -12.2), T(27.7, 0)); flat(M, w, [[0, G0 + 18], [w.W, G0 + 18], [w.W, G0 + 23.75], [0, G0 + 23.75]], .01, ...G);
}

/** D: the purple-brown head: ribs and pale bands, loggias between brick piers on the square, stepping down at the corner. */
function kop(M, api) {
  const far = api.far, B = [L.STEEN, PAARS], a = T(19.6, 0), W = 19.6, vs = [1.95, 5.13, 8.35, 11.53, 14.74], hoek = 16.9, k5 = vs.slice(0, 3), fr = { p: L.R_FRANS2, pc: BRONS };
  // Tolbrugstraat: the high part, the terrace part and the low corner bay in one wall
  const top = [[0, G0 + 23.5], [10.7, G0 + 23.5], [10.7, G0 + 18.95], [hoek, G0 + 18.95], [hoek, G0 + 13.05], [W, G0 + 13.05]], hs = far ? [] : [...[1, 2, 3, 4].flatMap((k) => rij(vs, k, .1, 1.9, 2.25, { ...fr, vlak: k > 1, d: .2 })), ...rij(k5, 5, .1, 1.9, 3, { ...fr, vlak: true }), { u: 1.75, z: G0, w: 1.85, h: 4.6, p: L.D_GLAS, pc: BRONS, d: .4 }, ...[4.75, 7.6, 10.3, 13.3].map((u) => ({ u, z: G0 + .65, w: 1.65, h: 2.6, p: L.SCHROOT, pc: ANTR, d: .55, uv: [1, 1] })), { u: 18, z: G0, w: 1.7, h: 4.7, p: L.WIN_ONE, pc: WITB, d: .25 }, ...[1, 2].map((k) => ({ u: 17.95, z: G0 + V[k] + .6, w: 1.75, h: 2.15, p: L.R_PUI, pc: BRONS, d: 1.3, rc: [122, 92, 68], rs: .75, shade: .62 }))];
  const pl = wall(M, a, T(0, 0), G0 - 1, top, { layer: L.STEEN, col: PAARS, far, g: G0, holes: hs }); if (far) for (const k of [1, 2, 3, 4]) flat(M, pl, [[.6, G0 + V[k] + .1], [16, G0 + V[k] + .1], [16, G0 + V[k] + 2.4], [.6, G0 + V[k] + 2.4]], .1, L.OFFICE, PAARS, { uv: [5, 1] });
  if (!far) { for (const k of [1, 2, 3, 4]) { steen(M, pl, 0, k > 2 ? hoek : W, V[k] + 2.42, V[k] + 2.6, .2, WITB, { bot: true }); spijlen(M, pl, rij(vs, k, .1, 1.9, 2), BRONS); } spijlen(M, pl, [...rij(k5, 5, .1, 1.9, 2), ...[1, 2].flatMap((k) => rij([17.95], k, .6, 1.75, 1))], BRONS); steen(M, pl, 0, W, 5, 5.2, .2, WITB, { bot: true }); steen(M, pl, 0, 10.7, V[5] + 2.42, V[5] + 2.6, .2, WITB, { bot: true }); steen(M, pl, 0, 10.7, 23.3, 23.55, .2, WITB, { bot: true });
    for (const h of hs.filter((h) => h.p === L.SCHROOT)) slab(M, pl, h.u - .95, h.u + .95, h.z + 2.6, h.z + 2.76, .06, WITB, P0, {}); for (const [u, z] of [[.18, 23.7], [3.3, 23.7], [3.8, 23.7], [6.5, 23.7], [7, 23.7], [9.95, 23.7], [10.45, 23.7], [13.15, 20.1], [16.65, 20.1], [19.3, 13.4]]) { slab(M, pl, u - .2, u + .2, G0 + 5.2, G0 + z, .16, PAARS2, L.STEEN, { nobot: true }); if (z < 23) M.box(...pl.P(u, 0, -.12).slice(0, 2), G0 + z, .3, .34, .12, P0, WITB, { rot: pl.rot }); } }
  // the square: piers and loggias, 3.1 m deep, seen through as openings with a brown ceiling
  const D = [[0, .55], [3, .6], [6.05, .6], [9.1, .6], [12.1, .5]], A = T(0, 0), C = T(0, -12.25), sq = plane(A, C), zt = (i) => i ? 20.3 : 13.4;
  const op = far ? [] : [0, 1, 2, 3].flatMap((i) => { const u0 = D[i][0] + (i ? D[i][1] / 2 : D[i][1]), u1 = D[i + 1][0] - .3, u = (u0 + u1) / 2, w = u1 - u0; return [{ u, z: G0, w, h: 4.85, p: L.K_PUI, pc: [206, 198, 180], d: .5 }, ...[1, 2, 3, 4].filter((k) => i || k < 3).map((k) => ({ u, z: G0 + V[k] + .6, w, h: 2.2, p: L.R_PUI, pc: BRONS, d: 1.6, rc: [122, 92, 68], rs: .75, shade: .7 }))]; });
  wall(M, A, C, G0 - 1, [[0, G0 + 13.05], [2.95, G0 + 13.05], [2.95, G0 + 18.95], [12.25, G0 + 18.95]], { layer: L.STEEN, col: PAARS, far, g: G0, holes: op });
  if (far) for (const k of [1, 2, 3, 4]) flat(M, sq, [[k > 2 ? 3.3 : .6, G0 + V[k] + .6], [11.8, G0 + V[k] + .6], [11.8, G0 + V[k] + 2.7], [k > 2 ? 3.3 : .6, G0 + V[k] + 2.7]], .1, L.D4_BAND, [72, 60, 54], { uv: [1, 1] });
  else { for (const h of op) if (h.z > G0 + 1) hek(M, [sq.P(h.u - h.w / 2, 0, -.06).slice(0, 2), sq.P(h.u + h.w / 2, 0, -.06).slice(0, 2)], h.z, .5, 'spijl', BRONS); for (const k of [0, 1, 2, 3, 4, 5]) steen(M, sq, k > 2 ? 2.95 : 0, 12.25, k ? V[k] + .42 : 4.85, k ? V[k] + .58 : 5.2, k ? .1 : .06, k ? WITB : [206, 198, 180], { bot: true });
    D.forEach(([u, w], i) => { const e = i ? w / 2 : 0; slab(M, sq, Math.max(0, u - e), Math.min(12.25, u + (i ? e : w)), G0 - .5, G0 + zt(i), .3, PAARS2, L.STEEN, { nobot: true }); M.box(...sq.P(Math.min(12, Math.max(.3, u)), 0, .02).slice(0, 2), G0 + zt(i), .36, .36, .14, P0, WITB, { rot: sq.rot }); }); hek(M, [sq.P(3, 0, -.1), sq.P(12.2, 0, -.1)].map((p) => p.slice(0, 2)), G0 + 18.95, .85, 'spijl', BRONS); hek(M, [T(.15, -2.9), T(.15, -.15), T(2.7, -.15)], G0 + 13.05, .3, 'spijl', BRONS); hek(M, [T(2.85, -.15), T(8.8, -.15)], G0 + 18.95, .85, 'spijl', BRONS); }
  const vl = [L.TEGEL, [212, 208, 198]], pv = (r, z) => M.poly(r.map((p) => [...T(...p), G0 + z]), r.map((p) => [p[0] / 2, p[1] / 2]), ...vl, {}); pv([[0, -3], [2.75, -3], [2.75, 0], [0, 0]], 12.05); pv([[0, -12.2], [8.9, -12.2], [8.9, 0], [2.75, 0], [2.75, -3], [0, -3]], 18.35);
  const W2 = (p, q, z0, z1, f = {}) => stapel(M, api, T(...p), T(...q), G0 + z0, G0 + z1, { muur: B, ...f }); W2([2.75, 0], [2.75, -3], 12, 18.95); W2([2.75, -3], [0, -3], 12, 18.95); W2([8.9, 0], [8.9, -12.2], S, 23.5, { f0: G0 + S, v: 6, ramen: [[1, 6.4, .1, 2.6, { p: L.D4_PUI, pc: BRONS, n: 2 }], [7.6, 11.4, .1, 2.6, { p: L.D4_PUI, pc: BRONS, n: 1 }]] });
  W2([0, -12.2], [8.9, -12.2], S, 18.95); platdak(M, api, [T(8.9, -12.2), T(19.6, -12.2), T(19.6, 0), T(8.9, 0)], G0 + 23.5, { ...DAK, col: WITB });
}

/** Court on the first floor: grey fronts with coral doors, galleries with bronze bars on both sides, planters on the deck. */
function hof(M, api) {
  const far = api.far, r = [[18.2, -20.6], [60.2, -20.6], [68.2, -13.7], [68.2, -12.2], [18.2, -12.2]], g = [L.PANEEL, PLAAT]; M.poly(r.map((p) => [...T(...p), G0 + 5.75]), r.map((p) => [p[0] / 2, p[1] / 2]), L.TEGEL, [168, 170, 170], {});
  const f = (n) => ({ muur: g, f0: G0 + 5.75, v: 3.13, ramen: [[.3, -.3, .05, 2.3, { p: L.V_GALERIJ, pc: [150, 146, 142], n }]] });
  for (const [p, q, z, n] of [[[8.9, -12.2], [19.6, -12.2], 23.5, 0], [[19.6, -12.2], [27.7, -12.2], 23.75, 2], [[27.7, -12.2], [51.8, -12.2], 22.3, 6], [[51.8, -12.2], [59.8, -12.2], 22, 2], [[59.8, -12.2], [68.1, -12.2], 15.6, 2]]) stapel(M, api, T(...p), T(...q), G0 + (n ? 5.7 : 18.3), G0 + z, n ? f(n) : { muur: g });
  stapel(M, api, T(60.2, -20.6), T(18.2, -20.6), G0 + 5.7, G0 + 19.1, f(11)); stapel(M, api, T(18.2, -20.6), T(18.2, -12.2), G0 + 5.7, G0 + 19.1, f(2));
  if (far) return; for (let k = 2; k <= 5; k++) { const z = G0 + V[k], u1 = k > 4 ? 60 : 68; plaat(M, [T(18.2, -13.75), T(u1, -13.75), T(u1, -12.2), T(18.2, -12.2)], z - .22, z, P0, [184, 182, 176]); hek(M, [T(19.6, -13.7), T(u1, -13.7)], z, 1.05, 'spijl', BRONS); if (k > 4) continue; plaat(M, [T(18.2, -20.6), T(60.2, -20.6), T(60.2, -19.1), T(19.7, -19.1), T(19.7, -13.75), T(18.2, -13.75)], z - .22, z, P0, [184, 182, 176]); hek(M, [T(60.2, -19.15), T(19.7, -19.15), T(19.7, -13.7)], z, 1.05, 'spijl', BRONS); }
  for (const u of [24, 33.5, 41.5, 50]) { const c = T.R(u, -17.4, u + 6.4, -15.2); wall(M, c[0], c[1], G0 + 5.7, G0 + 6.2, { layer: P0, col: [140, 82, 56] }); wall(M, c[1], c[2], G0 + 5.7, G0 + 6.2, { layer: P0, col: [140, 82, 56] }); wall(M, c[2], c[3], G0 + 5.7, G0 + 6.2, { layer: P0, col: [140, 82, 56] }); wall(M, c[3], c[0], G0 + 5.7, G0 + 6.2, { layer: P0, col: [140, 82, 56] }); M.poly(c.map((p) => [...p, G0 + 6.2]), [[0, 0], [3, 0], [3, 1], [0, 1]], L.PLANTS, [104, 112, 74], {}); }
  // slanted end towards the back gardens: ground floor wall and the open steel edge of the galleries
  stapel(M, api, T(60.2, -20.5), T(68.2, -13.7), G0 - .5, G0 + 6.8, { muur: [L.STEEN, ROODBR] }); stapel(M, api, T(68.2, -13.7), T(68.2, 0), G0 - .5, G0 + 15.55, { muur: [L.STEEN, ROODBR] });
}

/** E: orange brick with yellow bands and a bay window of open loggias over four storeys (15.5 m). */
function oranje(M, api) {
  const far = api.far, a = T(0, -12.3), b = T(6.9, -26.3), B = [L.STEEN, ORANJE], zt = 19.3, us = [1.55, 3.7, 11.75, 13.95], pl = plane(a, b), W = pl.W, w = { p: L.R_FRANS, pc: ANTR };
  const hs = far ? [] : [...[1, 2, 3, 4].flatMap((k) => rij(us, k, .15, 1.3, 2.15, { ...w, vlak: k > 1, d: .22 })), ...[[1.4, 1], [3.6, 1.7], [11.5, 1.75], [14, 1]].map(([u, q]) => ({ u, z: G0 + 1.05, w: q, h: 3.35, p: L.WIN_CROSS, pc: ANTR, d: .28 })), ...[6.7, 8.75].map((u) => ({ u, z: G0, w: 1.1, h: 4.3, p: L.D_KLASSIEK, pc: [58, 60, 62], d: .5 }))];
  wall(M, a, b, G0 - 1, G0 + zt, { layer: L.STEEN, col: ORANJE, far, g: G0, holes: hs }); if (far) for (const k of [1, 2, 3, 4]) for (const [p, q] of [[.8, 4.5], [11, 14.7]]) flat(M, pl, [[p, G0 + V[k] + .15], [q, G0 + V[k] + .15], [q, G0 + V[k] + 2.3], [p, G0 + V[k] + 2.3]], .1, L.D4_BAND, ANTR, { uv: [1, 1] });
  // bay: three sides with open loggias, corbelled out below and raised above the parapet
  const e = [[5.05, 0], [6.1, 1.55], [9.55, 1.55], [10.6, 0]].map(([u, d]) => pl.P(u, 0, d).slice(0, 2)), smal = e.map((p, i) => { const c = pl.P(7.8, 0, 0); return i % 3 ? [p[0] + (c[0] - p[0]) * .16, p[1] + (c[1] - p[1]) * .16] : p; });
  for (let i = 0; i < 3; i++) { const l = plane(e[i], e[i + 1]), n = i === 1 ? 2 : 1, q = l.W / n, o = far ? [] : [1, 2, 3, 4].flatMap((k) => Array.from({ length: n }, (_, j) => ({ u: (j + .5) * q, z: G0 + V[k] + .2, w: i === 1 ? 1.4 : 1.1, h: 2.45, p: L.R_PUI, pc: ANTR, d: i === 1 ? 1.35 : .5, rc: [206, 190, 166], rs: .72, shade: .72 }))); wall(M, e[i], e[i + 1], G0 + 5.2, G0 + 20.9, { layer: L.STEEN, col: ORANJE, holes: o });
    M.poly([[...smal[i], G0 + 4.6], [...smal[i + 1], G0 + 4.6], [...e[i + 1], G0 + 5.2], [...e[i], G0 + 5.2]], [[0, 0], [1, 0], [1, .2], [0, .2]], L.STEEN, ORANJE, { shade: .7 });
    if (!far) { for (const h of o) hek(M, [l.P(h.u - h.w / 2, 0, -.06), l.P(h.u + h.w / 2, 0, -.06)].map((p) => p.slice(0, 2)), h.z, 1, 'spijl', ANTR); for (const k of [1, 2, 3, 4]) { for (const z of [-.42, -.2]) slab(M, l, 0, l.W, G0 + V[k] + z, G0 + V[k] + z + .1, .02, GEEL, P0, { ends: false, notop: true, nobot: true }); steen(M, l, 0, l.W, V[k] - .02, V[k] + .1, .07, WITB); } } }
  M.poly([...smal].reverse().map((p) => [...p, G0 + 4.6]), smal.map(() => [0, 0]), P0, [150, 84, 60], { shade: .7 }); run(M, far ? e : grow([...e, pl.P(10.6, 0, -2.2).slice(0, 2), pl.P(5.05, 0, -2.2).slice(0, 2)], 0).slice(0, 4), [[0, G0 + 19.6], [.12, G0 + 19.7], [.12, G0 + 20], [.24, G0 + 20.1], [.24, G0 + 20.4], [.36, G0 + 20.5], [.36, G0 + 20.95], [0, G0 + 20.95]], P0, [172, 88, 60]);
  { const t = [...e, pl.P(10.6, 0, -2.2).slice(0, 2), pl.P(5.05, 0, -2.2).slice(0, 2)]; M.poly(t.map((p) => [...p, G0 + 20.95]), t.map((p) => [p[0] / 4, p[1] / 4]), P0, [150, 84, 62], {}); for (const [i, j] of [[3, 4], [4, 5], [5, 0]]) wall(M, t[i], t[j], G0 + 18.3, G0 + 20.95, { layer: L.STEEN, col: ORANJE }); }
  if (far) return; for (const [p, q] of [[0, 5.05], [10.6, W]]) { for (const k of [1, 2, 3, 4]) { for (const z of [-.42, -.2, 1.75, 1.97]) for (const [x, y] of z > 1 ? (p ? [[p, 11], [12.5, 13.2], [14.7, q]] : [[p, .8], [2.3, 2.95], [4.45, q]]) : [[p, q]]) flat(M, pl, [[x, G0 + V[k] + z], [y, G0 + V[k] + z], [y, G0 + V[k] + z + .1], [x, G0 + V[k] + z + .1]], .025, P0, GEEL); } steen(M, pl, p, q, zt - .2, zt + .06, .1, [168, 88, 62]); }
  spijlen(M, pl, [1, 2, 3, 4].flatMap((k) => rij(us, k, .15, 1.3, 2)), ANTR, 1); flat(M, pl, [[0, G0 + 3.3], [.85, G0 + 3.3], [.85, G0 + 3.4], [0, G0 + 3.4]], .025, P0, GEEL); for (const [p, q] of [[0, 6.1], [7.3, 8.15], [9.35, W]]) steen(M, pl, p, q, -.5, 1, .08, STEENG, { l: L.STONE });
}

/** F: light grey brick with rows of studs, a deep slot with balconies between two flat parts (14.5 m). */
function noppen(M, api) {
  const far = api.far, a = T(6.9, -26.3), b = T(20, -32.55), pl = plane(a, b), W = pl.W, B = [L.STEEN_L, LICHT], u0 = 5, u1 = 9.6, w = { p: L.R_TWEE, pc: [104, 104, 104] };
  const hs = far ? [] : [...[1, 2, 3, 4].flatMap((k) => rij([2.9, 11.9], k, .55, 1.85, 1.85, { ...w, vlak: k > 1, d: .25 })), { u: 2.7, z: G0 + .7, w: 2.2, h: 3.9, p: L.WIN_ONE, pc: ANTR, d: .3 }, { u: 12, z: G0 + .7, w: 2.2, h: 3.9, p: L.WIN_ONE, pc: ANTR, d: .3 }, { u: 7.3, z: G0, w: 2.6, h: 4.6, p: L.K_PUI, pc: ANTR, d: .5 }, { u: (u0 + u1) / 2, z: G0 + 5.75, w: u1 - u0, h: 13, p: P0, pc: [120, 118, 112], d: 1.7, rc: [150, 148, 142], rs: .85 }];
  wall(M, a, b, G0 - 1, G0 + 19.3, { layer: B[0], col: B[1], far, g: G0, holes: hs });
  if (far) { for (const k of [1, 2, 3, 4]) { for (const u of [2.9, 11.9]) flat(M, pl, [[u - .95, G0 + V[k] + .55], [u + .95, G0 + V[k] + .55], [u + .95, G0 + V[k] + 2.4], [u - .95, G0 + V[k] + 2.4]], .1, L.D4_BAND, ANTR, { uv: 'one' }); slab(M, pl, u0, u1, G0 + V[k] - .2, G0 + V[k] + 1, 1.2, LICHT); } return; }
  for (const k of [1, 2, 3, 4]) { flat(M, pl, [[u0 + .3, G0 + V[k] + .05], [u1 - .3, G0 + V[k] + .05], [u1 - .3, G0 + V[k] + 2.5], [u0 + .3, G0 + V[k] + 2.5]], -1.66, L.D4_PUI, ANTR, { uv: [1, 1], shade: .8 }); balkon(M, pl, u0 + .02, u1 - .02, G0 + V[k], 1.35, k === 1 ? { soort: 'dicht', h: 1, col: LICHT, layer: L.STEEN_L, plaat: LICHT, dik: .5, in: -1.7 } : { soort: 'spijl', h: 1.05, col: [206, 204, 194], plaat: [206, 204, 196], dik: .25, in: -1.7 });
    for (const [p, q] of [[.35, u0 - .1], [u1 + .2, W - .3]]) for (let j = 0; j < 2; j++) { const n = Math.round((q - p) / .72), z = G0 + V[k] + (k === 4 ? 3.35 : 2.75) + j * .42; for (let i = 0; i < n; i++) { const u = p + (i + (j ? .75 : .25)) * (q - p) / n; flat(M, pl, [[u - .09, z], [u + .09, z], [u + .09, z + .2], [u - .09, z + .2]], .05, P0, [208, 206, 198]); } }
    for (const [p, q] of [[0, u0], [u1, W]]) steen(M, pl, p, q, V[k] - .28, V[k] - .22, .02, [150, 148, 142]); }
  steen(M, pl, 0, u0, 19.1, 19.36, .08, [214, 212, 204]); steen(M, pl, u1, W, 19.1, 19.36, .08, [214, 212, 204]);
}

/** G: two pointed gables with a terrace storey behind them; the roofs are 4 m deep and stand on the flat roof. Shape measured, front invented. */
function gevels(M, api) {
  const far = api.far, B = [L.STEEN, GEVEL], a = [20, -32.55], b = [36.2, -33.55], n = 2, A = T(...a), pl = plane(A, T(...b)), W = pl.W, q = W / n, zg = 18.4, zn = 22.6, dp = 4.1;
  for (let i = 0; i < n; i++) { const c = pl.P(i * q, 0).slice(0, 2), e = pl.P((i + 1) * q, 0).slice(0, 2), m = q / 2, us = [1.7, 4.05, 6.4], fr = { p: L.R_FRANS, pc: BRONS }, h = far ? [] : [...[1, 2, 3].flatMap((k) => rij(us, k, .12, 1.25, 2.25, { ...fr, vlak: k > 1, d: .22 })), ...rij(us, 4, .12, 1.25, 2.3, { p: L.R_PUI, pc: BRONS, d: 1.1, rs: .7, shade: .75 }), { u: m, z: G0 + 18.7, w: 1.25, h: 2, p: L.R_FRANS, pc: BRONS, d: .22 }, { u: 2.2, z: G0 + .3, w: 2.6, h: 4.1, p: L.K_PUI, pc: ANTR, d: .3 }, { u: 5.9, z: G0 + .3, w: 2.6, h: 4.1, p: L.K_PUI, pc: ANTR, d: .3 }];
    const l = wall(M, c, e, G0 - 1, [[0, G0 + zg], [m, G0 + zn], [q, G0 + zg]], { layer: B[0], col: B[1], far, g: G0, holes: h }), P = (u, z, d) => l.P(u, G0 + z, d);
    if (far) for (const k of [1, 2, 3, 4]) flat(M, l, [[.9, G0 + V[k] + .15], [q - .9, G0 + V[k] + .15], [q - .9, G0 + V[k] + 2.4], [.9, G0 + V[k] + 2.4]], .1, L.D4_BAND, BRONS, { uv: [1, 1] });
    roof(M, [P(m, zn, -.25), P(m, zn, -dp), P(0, zg, -dp), P(0, zg, -.25)].reverse(), L.PAN_VLAK, LEI); roof(M, [P(m, zn, -.25), P(m, zn, -dp), P(q, zg, -dp), P(q, zg, -.25)], L.PAN_VLAK, LEI); M.poly([P(q, zg - .1, -dp), P(0, zg - .1, -dp), P(m, zn, -dp)], [[0, 0], [2, 0], [1, 1]], P0, ZINK, {});
    if (far) continue; for (const [x, y] of [[0, m], [m, q]]) { const z = (u) => (u < m - .001 ? zg + (zn - zg) * u / m : zn - (zn - zg) * (u - m) / m) + .02; M.poly([P(x, z(x), .08), P(y, z(y), .08), P(y, z(y) + .12, .08), P(x, z(x) + .12, .08)], [[0, 0], [1, 0], [1, .1], [0, .1]], P0, [206, 208, 206], {}); M.poly([P(x, z(x) + .12, .08), P(y, z(y) + .12, .08), P(y, z(y) + .12, -.3), P(x, z(x) + .12, -.3)], [[0, 0], [1, 0], [1, .1], [0, .1]], P0, [206, 208, 206], {}); }
    spijlen(M, l, [1, 2, 3, 4].flatMap((k) => rij(us, k, .12, 1.25, 2)), ANTR, 1); steen(M, l, 0, q, 4.75, 5.05, .08, WITB, { bot: true }); steen(M, l, 0, q, -.5, .3, .06, STEENG, { l: L.STONE }); if (i) steen(M, l, -.06, .06, .3, 18.4, .1, [150, 152, 152], { ends: true }); }
}

/** H: dark brown brick with large corner windows; its ground floor fills the bend of the street, with a green roof on it. */
function donker(M, api) {
  const far = api.far, B = [L.STEEN, PAARS2], r = [[36.2, -33.55], [39.2, -33.7], [46.8, -34.2], [46.9, -38], [49.9, -40.1]], z = G0 + 19.1;
  for (let i = 0; i < 4; i++) { const a = T(...r[i]), b = T(...r[i + 1]), W = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(W / 3.4)); const pl = stapel(M, api, a, b, G0 + (i ? 5.7 : -.4), z, { muur: B, f0: G0 + 5.75, v: 3.13, ramen: W > 2.5 ? [[.45, -.45, .15, 2.3, { p: L.R_PUI, pc: BRONS, n, d: far ? 0 : .16 }]] : [], lijn: [70, 54, 56] }); if (!far) steen(M, pl, 0, W, 19, 19.25, .08, [70, 60, 60]); }
  const g = [[39.2, -33.7], [40.7, -34.3], [49.4, -39.4], [49.9, -40.1]]; for (let i = 0; i < 3; i++) stapel(M, api, T(...g[i]), T(...g[i + 1]), G0 - .4, G0 + 6, { muur: B, v: 9, f0: G0, ramen: i === 1 ? [[.5, -.5, .25, 4.2, { p: L.K_PUI, pc: ANTR, n: 3, d: far ? 0 : .3 }]] : [] }); const t = [...g, [46.9, -38], [46.8, -34.2]]; M.poly(t.map((p) => [...T(...p), G0 + 5.8]), t.map((p) => [p[0] / 3, p[1] / 3]), L.SEDUM, [138, 112, 92], {});
  { const w = plane(T(60.2, -33), T(60.2, -20.5)); flat(M, w, [[0, G0 - .6], [w.W, G0 - .6], [w.W, z], [0, z]], 0, L.STEEN, [118, 72, 62]); if (!far) for (const k of [2, 3, 4]) flat(M, w, [[8, G0 + V[k] + .6], [9.2, G0 + V[k] + .6], [9.2, G0 + V[k] + 2.2], [8, G0 + V[k] + 2.2]], .02, L.WIN_ONE, ANTR, { uv: 'one' }); }
  stapel(M, api, T(49.9, -40.1), T(60.2, -33), G0 + 15, z, { muur: B, f0: G0 + 15.1, v: 3.1, ramen: [[1, -1, .1, 2.3, { p: L.D4_PUI, pc: ANTR, n: 3 }]] });
}

/** I: red corner building of four storeys at the Lintermansstraat: pale frames, open corner balconies, a roof terrace. */
function rood(M, api) {
  const far = api.far, B = [L.STEEN, ROOD], r = [[49.9, -40.1], [52.4, -46.2], [51.8, -46.5], [53.3, -50], [56.9, -48.6], [56.6, -48], [60.2, -46.5], [63.9, -45.2], [67.4, -43.5], [67.7, -44.1], [70.9, -42.8], [70.8, -42.1], [66.1, -30.6], [60.2, -33]], z = G0 + 16.2, H = 5.75;
  r.forEach((p, i) => { if (i === 13) return; const a = T(...p), b = T(...r[(i + 1) % r.length]), W = Math.hypot(a[0] - b[0], a[1] - b[1]), hoek = i === 3 || i === 2 || i === 9, achter = i >= 11; if (W < 1.2) { stapel(M, api, a, b, G0 - .4, z, { muur: B }); return; }
    const us = W < 4 ? [W / 2] : [W * .27, W * .73], h = far ? [] : achter ? [1, 2, 3].flatMap((k) => rij(us, k, .6, 1.3, 1.6, { p: L.R_ENKEL, pc: WITB, vlak: true })) : [...[1, 2, 3].flatMap((k) => rij(us, k, hoek ? .55 : .12, hoek ? W - 1.1 : 1.15, hoek ? 2.2 : 2.3, hoek ? { p: L.R_PUI, pc: WITB, d: 1.5, rc: [150, 96, 76], rs: .72, shade: .7 } : { p: L.R_FRANS, pc: WITB, vlak: k > 1, d: .2 })), ...us.map((u) => ({ u, z: G0 + 1.6, w: W < 4 ? W - 1 : 1.5, h: 3.1, p: L.K_PUI, pc: WITB, d: .25 }))];
    const pl = wall(M, a, b, G0 - 1, z, { layer: B[0], col: B[1], far, g: G0, holes: h }); if (far) { for (const k of [1, 2, 3]) flat(M, pl, [[.4, G0 + V[k] + .3], [W - .4, G0 + V[k] + .3], [W - .4, G0 + V[k] + 2.4], [.4, G0 + V[k] + 2.4]], .1, L.D4_BAND, WITB, { uv: [Math.max(1, us.length), 1] }); return; }
    if (!achter) { spijlen(M, pl, [1, 2, 3].flatMap((k) => rij(us, k, hoek ? .55 : .12, hoek ? W - 1.2 : 1.15, 1)), ANTR, hoek ? .55 : 1); steen(M, pl, 0, W, H - .45, H - .15, .07, WITB, { bot: true }); } steen(M, pl, 0, W, 16, 16.25, .08, WITB); });
  M.poly([[49.9, -40.1], [52.4, -46.2], [51.8, -46.5], [53.3, -50], [56.9, -48.6], [60.2, -46.5], [62.6, -45.6], [60.2, -33]].map((p) => [...T(...p), G0 + 15.15]), [[0, 0], [2, 3], [2, 3], [3, 5], [5, 4], [6, 4], [7, 3], [6, 0]], L.TEGEL, [170, 166, 160], {}); M.poly([[60.2, -33], [62.6, -45.6], [67.4, -43.5], [70.9, -42.8], [66.1, -30.6]].map((p) => [...T(...p), G0 + 15.6]), [[0, 0], [1, 3], [2, 3], [3, 3], [2, 0]], L.SEDUM, [136, 122, 96], {});
  { const w = plane(T(60.2, -33), T(62.6, -45.6)); slab(M, w, 0, w.W, G0 + 15.1, G0 + 16.2, .1, ROOD, L.STEEN, { back: -.1, nobot: true, rug: true }); }
}

/** Flat roofs of the south-east wing, with ducts as on the aerial photo. */
function daken(M, api) {
  const r = [[0, -12.25], [6.9, -26.3], [20, -32.55], [36.2, -33.55], [46.8, -34.2], [46.9, -38], [49.9, -40.1], [60.2, -33], [60.2, -20.6], [18.2, -20.6], [18.2, -12.25]].map((p) => T(...p)); platdak(M, api, r, G0 + 19.1, { ...DAK, col: [206, 206, 200] }); if (api.far) return;
  const buis = [212, 214, 214], b = (u, v, x, y, z, h, c = buis) => M.box(...T(u, v), G0 + z, x, y, h, P0, c, { rot: T.rot }), k = 18.6, h = 23, m = 21.8; for (const [u, v, x, y] of [[13.5, -15.5, 1.6, .22], [16.6, -18.5, .22, 1.6], [24, -21.5, 2, .22], [21, -23.4, .6, .8], [36, -22.5, .5, .9], [43, -22, 2.4, .22], [45, -25, .9, .22], [55, -23.6, .9, .7], [55.5, -28.6, 3.8, .22], [55.5, -29.6, 3.8, .22], [54.5, -33, 3, .22]]) b(u, v, x, y, k, .55);
  b(57, -25.8, 1.5, 1.1, k, .9, ANTR); for (const [u, v, x, y] of [[12, -7.7, .9, .8], [16.5, -8, 3, .22], [15.5, -10.9, 3.6, .22], [19, -9.4, .22, 1.6]]) b(u, v, x, y, h, .6); for (const [u, v, x, y] of [[36, -8.4, .7, .7], [31.5, -8.4, 2.6, .22], [33.6, -10.2, .22, 1.7], [44.3, -8.4, .8, .7], [46.3, -10.2, .22, 1.7], [40, -10, .22, 1.7]]) b(u, v, x, y, m + .5, .55); for (const [u, v] of [[52.6, -8.4], [54, -10.6]]) b(u, v, .6, .6, 21.6, .6);
}

function build(M, api) {
  G0 = 5.3; for (const f of [ribben, mansarde, balkons, kop, hof, oranje, noppen, gevels, donker, rood, daken]) f(M, api);
}
export default [{ id: 'j2-gasthuiskwartier', naam: 'Kop van de Tolbrug', soort: 'gebouw', bag: '0796100001044456', build }];
