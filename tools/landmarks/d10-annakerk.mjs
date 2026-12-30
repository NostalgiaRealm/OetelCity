// Hintham: Heilige Annakerk (1910, W.Th. van Aalst) with sacristy and presbytery.
// Measured: outline (BAG), heights of nave, aisles, transept, choir, apse, tower and spire (AHN: ridge 17.4, tower 23.3, needle 35.8 m above the street).
// From photos (front, Commons 2009; west side and presbytery, bossche-encyclopedie.nl) and the text of the monument register: portal, rose, gable window, side doors, round windows, tower stages, shutters.
// Estimated: windows of the east arm of the transept, of the choir and of the back of the presbytery.
import { L, plane, wall, slab, flat, band, ring, coping, pinnacle, ball, gold, roof, prism, cone, ngon, rake, stack, dakkapel } from './d1-kit.mjs';

const { cos, sin, PI, abs } = Math, HK = 1.35 * PI / 180, C = cos(HK), S = sin(HK), O = [2488.85, 1197.5];
/** Church frame: u = east along the front, v = north (the church lies at negative v). */
const T = (u, v) => [O[0] + u * C - v * S, O[1] + u * S + v * C];
const BR = [124, 80, 66], BRD = [102, 66, 55], ST = [198, 188, 166], HARD = [112, 114, 116], LEI = [88, 92, 102], GLAS = [120, 128, 138], HOUT = [96, 62, 44], LOOD = [150, 154, 158];

/** Buttress on a wall: lv = [[height, depth], ...] from the foot up; every step back is a sloping stone. */
function beer(M, pl, u, w, z0, lv, col = BR) {
  const a = u - w / 2, b = u + w / 2, P = pl.P; let z = z0;
  lv.forEach(([h, d], i) => { const e = lv[i + 1]?.[1] ?? 0, t = h + (d - e) * 1.25, q = h - z, uv = [[0, 0], [w / 3, 0], [w / 3, q / 2.6], [0, q / 2.6]], us = [[0, 0], [d / 3, 0], [d / 3, q / 2.6], [0, q / 2.6]];
    M.poly([P(a, z, d), P(b, z, d), P(b, h, d), P(a, h, d)], uv, L.BRICK, col, {}); M.poly([P(b, z, d), P(b, z, 0), P(b, t, 0), P(b, t, e), P(b, h, d)], [us[0], us[1], us[2], us[2], us[3]], L.BRICK, col, { shade: .9 }); M.poly([P(a, z, 0), P(a, z, d), P(a, h, d), P(a, t, e), P(a, t, 0)], [us[0], us[1], us[2], us[3], us[3]], L.BRICK, col, { shade: .9 });
    M.poly([P(a, h, d + .05), P(b, h, d + .05), P(b, t, e), P(a, t, e)], [[0, 0], [.4, 0], [.4, .3], [0, .3]], L.PLAIN, ST, {}); z = h; });
}
const raam = (u, z, w, h, o = {}) => ({ u, z, w, h, k: 'point', d: .32, p: L.WIN_LEAD, pc: GLAS, rc: ST, ...o });
const rond = (u, z, w, o = {}) => ({ u, z, w, h: w, k: 'circle', d: .3, p: L.WIN_LEAD, pc: GLAS, rc: ST, ...o });
/** Plank door in an opening: rectangle u0..u1, z0..z1 at depth d, with three iron hinge bands per leaf. */
function deur(M, pl, u0, u1, z0, z1, d, leaves = 1) { flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, L.SCHROOT, HOUT); const w = (u1 - u0) / leaves; for (let i = 0; i < leaves; i++) for (const t of [.14, .5, .84]) { const a = u0 + i * w + .06, z = z0 + (z1 - z0) * t; flat(M, pl, [[a, z], [a + w * .72, z], [a + w * .72, z + .07], [a, z + .07]], d + .015, L.PLAIN, [46, 44, 44]); } if (leaves > 1) flat(M, pl, [[(u0 + u1) / 2 - .03, z0], [(u0 + u1) / 2 + .03, z0], [(u0 + u1) / 2 + .03, z1], [(u0 + u1) / 2 - .03, z1]], d + .02, L.PLAIN, [70, 46, 34]); }
/** Wall with stone borders around its windows. */
function muur(M, api, a, b, z0, top, holes = [], o = {}) { const pl = wall(M, a, b, z0, top, { layer: L.BRICK, col: BR, g: o.g, holes: api.far ? [] : holes, far: api.far, poly: o.poly }); if (!api.far) for (const h of holes) if (h.rand !== 0) band(M, pl, ring(h), h.rand ?? .16, .05, L.PLAIN, ST, { plat: false }); return pl; }
const lijst = (M, pl, z, h, d, col = ST, u0 = 0, u1 = pl.W) => slab(M, pl, u0, u1, z - h, z, d, col, L.PLAIN);

function kerk(M, api) {
  const { far } = api, g = api.H(...T(0, 3)), Z = (h) => g + h, z0 = g - .7, R = (u0, v0, u1, v1) => [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)], P3 = (u, v, h) => [...T(u, v), Z(h)];
  const vak = [0, 1, 2].map((k) => -3.2 - 4.6 * k);
  // ---- aisles
  for (const s of [-1, 1]) {
    const A = T(s * 7.7, s > 0 ? -14.7 : -.9), B = T(s * 7.7, s > 0 ? -.9 : -14.7), pl = muur(M, api, A, B, z0, Z(6.1), vak.map((v) => raam(s > 0 ? v + 14.7 : -.9 - v, Z(2.1), 1.05, 3)), { g });
    if (!far) { lijst(M, pl, Z(6.12), .3, .16); slab(M, pl, 0, pl.W, z0, Z(.7), .1, HARD, L.PLAIN, {}); lijst(M, pl, Z(1.95), .14, .07); for (let k = 0; k < 4; k++) beer(M, pl, Math.min(pl.W - .32, Math.max(.32, 4.6 * k)), .62, z0, [[Z(2.2), .85], [Z(4.7), .5]]); }
    roof(M, s > 0 ? [P3(7.95, -14.7, 6.05), P3(7.95, -.75, 6.05), P3(3.9, -.75, 8.6), P3(3.9, -14.7, 8.6)] : [P3(-7.95, -.75, 6.05), P3(-7.95, -14.7, 6.05), P3(-3.9, -14.7, 8.6), P3(-3.9, -.75, 8.6)], L.SLATE, LEI);
    // front of the aisle: side door under a stone gablet, round window, sloping parapet
    const a = s > 0 ? T(7.7, -.9) : T(-3.7, -.9), b = s > 0 ? T(3.7, -.9) : T(-7.7, -.9), f = plane(a, b), top = s > 0 ? [[0, Z(6.9)], [f.W, Z(9.5)]] : [[0, Z(9.5)], [f.W, Z(6.9)]], c = s > 0 ? 1.95 : f.W - 1.95;
    wall(M, a, b, z0, top, { layer: L.BRICK, col: BR, g, far, holes: [{ u: c, z: g + .02, w: 1.5, h: 4.1, k: 'point', d: .42, p: L.PLAIN, pc: ST, rc: ST }, rond(c, Z(6), 1.25)] });
    M.poly([f.P(f.W, Z(9.3), -.4), f.P(0, Z(6.7), -.4), f.P(0, top[0][1], -.4), f.P(f.W, top[1][1], -.4)].map((p, i, l) => l[i]), [[0, 0], [1, 0], [1, .2], [0, .2]], L.BRICK, BR, { two: true });
    if (far) continue; coping(M, f, top, .1, -.42, ST); slab(M, f, 0, f.W, z0, Z(.7), .1, HARD, L.PLAIN, {}); band(M, f, ring({ u: c, z: Z(6), w: 1.25, h: 1.25, k: 'circle' }), .2, .06, L.PLAIN, ST);
    deur(M, f, c - .68, c + .68, g + .02, Z(2.75), -.4); flat(M, f, ring({ u: c, z: Z(3), w: .8, h: .85, k: 'point' }), -.4, L.WIN_LEAD, GLAS, { uv: 'one' });
    for (const q of [[[c - 1.1, Z(3.6)], [c, Z(5.15)]], [[c, Z(5.15)], [c + 1.1, Z(3.6)]]]) rake(M, f, q[0], q[1], .3, .16, ST); flat(M, f, [[c - .8, Z(3.75)], [c - .62, Z(3.35)], [c, Z(4.25)], [c + .62, Z(3.35)], [c + .8, Z(3.75)], [c, Z(4.95)]], .05, L.PLAIN, ST);
    for (const q of [c - .86, c + .86]) slab(M, f, q - .1, q + .1, z0, Z(3.35), .12, ST, L.PLAIN, {}); pinnacle(M, ...f.P(c, 0, .08).slice(0, 2), Z(5.05), .7, .08, L.PLAIN, ST);
    beer(M, f, s > 0 ? .4 : f.W - .4, .8, z0, [[Z(2.4), .8], [Z(5.4), .5]]);
  }
  for (const s of [-1, 1]) wall(M, s > 0 ? T(4, -1) : T(-4, 0), s > 0 ? T(4, 0) : T(-4, -1), z0, Z(9.4), { layer: L.BRICK, col: BR, g });
  // ---- nave: clerestory with round windows, front with rose
  for (const s of [-1, 1]) { const A = T(s * 3.95, s > 0 ? -14.8 : 0), B = T(s * 3.95, s > 0 ? 0 : -14.8), pl = muur(M, api, A, B, Z(8.3), Z(13.5), vak.map((v) => rond(s > 0 ? v + 14.8 : -v, Z(9.7), 1.75, { rand: .24 }))); if (!far) { lijst(M, pl, Z(13.5), .22, .22); lijst(M, pl, Z(13.12), .14, .1); lijst(M, pl, Z(9.2), .12, .08); for (const h of vak) { const u = s > 0 ? h + 14.8 : -h; for (const [w, hh] of [[.09, 1.7], [1.7, .09]]) slab(M, pl, u - w / 2, u + w / 2, Z(9.72 + (1.7 - hh) / 2), Z(9.72 + (1.7 + hh) / 2), -.16, ST, L.PLAIN, { back: -.3 }); } } }
  for (const s of [-1, 1]) roof(M, s > 0 ? [P3(4.25, -18.5, 13.4), P3(4.25, -.3, 13.4), P3(0, -.3, 17.4), P3(0, -18.5, 17.4)] : [P3(-4.25, -.3, 13.4), P3(-4.25, -18.5, 13.4), P3(0, -18.5, 17.4), P3(0, -.3, 17.4)], L.SLATE, LEI);
  { const a = T(4, 0), b = T(-4, 0), W = 8, c = 4, gevel = [[0, z0], [W, z0], [W, Z(14)], [c, Z(18.1)], [0, Z(14)]], nis = { u: c, z: Z(7.95), w: 4.7, h: 5.2, k: 'round', d: .34, p: L.BRICK, pc: BRD, uv: [1.6, 2], rc: BR }, top = { u: c, z: Z(14.15), w: 1.55, h: 2.35, k: 'point', d: .26, p: L.BRICK, pc: BRD, uv: [.5, .9], rc: BR };
    const f = wall(M, a, b, z0, 0, { poly: gevel, layer: L.BRICK, col: BR, g, far, holes: [nis, top, ...[-3.02, 3.02].map((q) => ({ u: c + q, z: Z(1.3), w: .7, h: 2.3, k: 'point', d: .14, p: L.BRICK, pc: BRD, uv: [.25, .9], rc: BR }))] });
    wall(M, T(-4, -.45), T(4, -.45), Z(13.4), 0, { poly: [[0, Z(13.4)], [W, Z(13.4)], [W, Z(14)], [c, Z(18.1)], [0, Z(14)]], layer: L.BRICK, col: BR });
    // rose: stone disc with a large round light, eight middle ones and eight small ones
    const rz = Z(10.72), schijf = (r, u, z, d, lay, col, n = 12) => flat(M, f, ngon(u, z, r, n, PI / n), d, lay, col); if (far) { schijf(1.95, c, rz, .16, L.PLAIN, ST); schijf(1.5, c, rz, .2, L.PLAIN, [92, 98, 108]); } else {
      schijf(1.95, c, rz, -.18, L.PLAIN, ST, 24); band(M, f, ngon(c, rz, 1.92, 24), .16, -.08, L.PLAIN, BRD, { plat: true }); schijf(.74, c, rz, -.165, L.WIN_LEAD, GLAS, 16); for (let k = 0; k < 8; k++) { const t = k * PI / 4; schijf(.36, c + 1.27 * cos(t), rz + 1.27 * sin(t), -.165, L.WIN_LEAD, GLAS, 10); schijf(.17, c + 1.62 * cos(t + PI / 8), rz + 1.62 * sin(t + PI / 8), -.165, L.PLAIN, [70, 76, 86], 7); }
      for (const [w, h] of [[.07, 1.46], [1.46, .07]]) slab(M, f, c - w / 2, c + w / 2, rz - h / 2, rz + h / 2, -.12, ST, L.PLAIN, { back: -.17 });
      for (const q of [-2.14, 2.14]) { slab(M, f, c + q - .1, c + q + .1, Z(8.05), Z(10.6), -.08, ST, L.PLAIN, { back: -.34 }); slab(M, f, c + q - .2, c + q + .2, Z(10.6), Z(10.9), .04, ST, L.PLAIN, { back: -.34 }); }
      band(M, f, ring(nis).slice(2), .2, .06, L.BRICK, BRD, { skip: (p, q) => abs(p[1] - q[1]) < .01 && p[1] > Z(8) && p[1] < Z(11) });
      flat(M, f, ring({ u: c - .33, z: Z(14.3), w: .52, h: 1.6, k: 'round' }), -.24, L.WIN_LEAD, GLAS, { uv: 'one' }); flat(M, f, ring({ u: c + .33, z: Z(14.3), w: .52, h: 1.6, k: 'round' }), -.24, L.WIN_LEAD, GLAS, { uv: 'one' }); slab(M, f, c - .68, c + .68, Z(15.75), Z(16), -.2, ST, L.PLAIN, { back: -.26 }); slab(M, f, c - .07, c + .07, Z(14.2), Z(15.8), -.18, ST, L.PLAIN, { back: -.26 }); slab(M, f, c - .85, c + .85, Z(14.02), Z(14.16), .1, HARD, L.PLAIN, {});
      coping(M, f, [[-.15, Z(14)], [c, Z(18.2)], [W + .15, Z(14)]], .14, -.5, ST); lijst(M, f, Z(7.75), .2, .14, HARD); lijst(M, f, Z(4.35), .12, .08, HARD); slab(M, f, 0, W, z0, Z(.7), .1, HARD, L.PLAIN, {});
      for (const u of [.42, W - .42]) beer(M, f, u, .84, z0, [[Z(4.4), .7], [Z(9.6), .5], [Z(12.5), .32]]);
      const k = f.P(c, 0, -.2); M.box(k[0], k[1], Z(18.1), .2, .2, .5, L.PLAIN, HARD, { rot: HK }); M.box(k[0], k[1], Z(18.6), .1, .1, 1.5, L.PLAIN, HARD, { rot: HK }); M.box(k[0], k[1], Z(19.35), .52, .09, .22, L.PLAIN, HARD, { rot: HK }); }
    if (!far) { // portal in front of it
    const d = .95, pa = T(2.5, d), pb = T(-2.5, d), pz = [[0, z0], [5, z0], [5, Z(5.6)], [2.5, Z(8)], [0, Z(5.6)]], p = wall(M, pa, pb, z0, 0, { poly: pz, layer: L.BRICK, col: BR, g, far, holes: [{ u: 2.5, z: g + .02, w: 3.5, h: 5.45, k: 'point', d: .8, p: L.PLAIN, pc: ST, rc: BRD, r: .8 }] });
    for (const s of [-1, 1]) { wall(M, s > 0 ? T(2.5, 0) : T(-2.5, d), s > 0 ? T(2.5, d) : T(-2.5, 0), z0, Z(5.6), { layer: L.BRICK, col: BR, g }); roof(M, s > 0 ? [P3(2.6, 0, 5.5), P3(2.6, d, 5.5), P3(0, d, 7.95), P3(0, 0, 7.95)] : [P3(-2.6, d, 5.5), P3(-2.6, 0, 5.5), P3(0, 0, 7.95), P3(0, d, 7.95)], L.PLAIN, HARD); }
    if (!far) { coping(M, p, [[-.12, Z(5.55)], [2.5, Z(8.05)], [5.12, Z(5.55)]], .12, -.1, ST); deur(M, p, 1.15, 3.85, g + .02, Z(3.3), -.77, 2); { const t = T(0, d - .42); M.box(t[0], t[1], g - .3, 1.74, .44, .4, L.PLAIN, HARD, { rot: HK }); }
      slab(M, p, 1.05, 3.95, Z(3.3), Z(3.52), -.68, ST, L.PLAIN, { back: -.8 }); flat(M, p, ring({ u: 2.5, z: Z(3.6), w: 1.9, h: 1.6, k: 'point' }), -.77, L.WIN_LEAD, GLAS, { uv: 'one' }); flat(M, p, [[2.44, Z(3.6)], [2.56, Z(3.6)], [2.56, Z(5.1)], [2.44, Z(5.1)]], -.75, L.PLAIN, ST);
      for (const s of [-1, 1]) for (const [q, e] of [[1.62, -.2], [1.5, -.48]]) { slab(M, p, 2.5 + s * q - .07, 2.5 + s * q + .07, g + .3, Z(3.1), e, ST, L.PLAIN, { back: e - .14 }); slab(M, p, 2.5 + s * q - .12, 2.5 + s * q + .12, Z(3.1), Z(3.36), e + .03, ST, L.PLAIN, { back: e - .2 }); }
      band(M, p, ring({ u: 2.5, z: g + .02, w: 3.5, h: 5.45, k: 'point', r: .8 }), .2, .06, L.BRICK, BRD, { skip: (q, r) => abs(q[1] - r[1]) < .001 }); pinnacle(M, ...p.P(2.5, 0, 0).slice(0, 2), Z(8), .95, .11, L.PLAIN, ST, HK); for (const u of [.3, 4.7]) beer(M, p, u, .5, z0, [[Z(2.2), .3], [Z(4.6), .16]]); } } }
  // ---- transept
  const V1 = -14.7, V0 = -22.3, VM = -18.5; for (const s of [-1, 1]) {
    const e = s > 0 ? 8.7 : -7.2, n = muur(M, api, s > 0 ? T(e, V1) : T(-3.9, V1), s > 0 ? T(3.9, V1) : T(e, V1), s > 0 ? z0 : Z(6), Z(14), []), z = muur(M, api, s > 0 ? T(3.9, V0) : T(e, V0), s > 0 ? T(e, V0) : T(-3.9, V0), z0, Z(14), []);
    if (!far) for (const q of [n, z]) lijst(M, q, Z(14), .24, .2); for (const [va, vb] of [[V1 + .3, VM], [V0 - .3, VM]]) { const u0 = s > 0 ? 0 : e, u1 = s > 0 ? e : 0; roof(M, va > vb ? [P3(u1, va, 13.85), P3(u0, va, 13.85), P3(u0, vb, 17.4), P3(u1, vb, 17.4)] : [P3(u0, va, 13.85), P3(u1, va, 13.85), P3(u1, vb, 17.4), P3(u0, vb, 17.4)], L.SLATE, LEI); }
    if (s < 0) { wall(M, T(e, V1), T(e, V0), Z(8), 0, { poly: [[0, Z(8)], [7.6, Z(8)], [7.6, Z(14)], [3.8, Z(17.9)], [0, Z(14)]], layer: L.BRICK, col: BR }); continue; }
    const f = muur(M, api, T(e, V0), T(e, V1), 0, 0, [rond(3.8, Z(9.1), 3.1, { rand: .3 }), raam(3.8, Z(14.2), .8, 1.7)], { g, poly: [[0, z0], [7.6, z0], [7.6, Z(14)], [3.8, Z(18)], [0, Z(14)]] }); if (!far) { coping(M, f, [[-.1, Z(14)], [3.8, Z(18.1)], [7.7, Z(14)]], .14, -.5, ST); lijst(M, f, Z(8.4), .16, .1); for (let k = 0; k < 4; k++) { const t = k * PI / 4, r = 1.5; flat(M, f, [[3.8 + r * cos(t) - .05 * sin(t), Z(10.65) + r * sin(t) + .05 * cos(t)], [3.8 - r * cos(t) - .05 * sin(t), Z(10.65) - r * sin(t) + .05 * cos(t)], [3.8 - r * cos(t) + .05 * sin(t), Z(10.65) - r * sin(t) - .05 * cos(t)], [3.8 + r * cos(t) + .05 * sin(t), Z(10.65) + r * sin(t) - .05 * cos(t)]], -.27, L.PLAIN, ST); } for (const u of [.42, 7.18]) beer(M, f, u, .84, z0, [[Z(6.6), .7], [Z(11.6), .4]]); }
    // two chapels
    for (const v of [V0 + .1, VM]) { const r = R(e, v, 11.4, v + 3.7), W = [2.7, 3.7, 2.7]; [0, 1, 2].forEach((i) => muur(M, api, r[i], r[i + 1], z0, Z(4.2), [raam(W[i] / 2, Z(1.6), .8, 2.1)], { g })); const m = P3(e, v + 1.85, 6.3), q = R(e, v - .15, 11.6, v + 3.85); for (const i of [0, 1, 2]) roof(M, [[...q[i], Z(4.15)], [...q[i + 1], Z(4.15)], m], L.SLATE, LEI); }
  }
  // ---- choir with side chapels, apse of five sides
  const K0 = -27.4; for (const s of [-1, 1]) {
    const hi = muur(M, api, s > 0 ? T(3.95, K0) : T(-3.95, V0), s > 0 ? T(3.95, V0) : T(-3.95, K0), Z(8.3), Z(13.3), [rond(2.55, Z(9.7), 1.75, { rand: .24 })]); if (!far) lijst(M, hi, Z(13.3), .24, .2); muur(M, api, s > 0 ? T(7.7, K0) : T(-7.7, V0), s > 0 ? T(7.7, V0) : T(-7.7, K0), z0, Z(6.3), s > 0 ? [raam(2.55, Z(2.1), 1.05, 3)] : [], { g }); wall(M, s > 0 ? T(3.9, K0) : T(-7.7, K0), s > 0 ? T(7.7, K0) : T(-3.9, K0), z0, s > 0 ? [[0, Z(8.7)], [3.8, Z(6.4)]] : [[0, Z(6.4)], [3.8, Z(8.7)]], { layer: L.BRICK, col: BR, g });
    roof(M, s > 0 ? [P3(7.9, K0 - .1, 6.2), P3(7.9, V0, 6.2), P3(3.9, V0, 8.6), P3(3.9, K0 - .1, 8.6)] : [P3(-7.9, V0, 6.2), P3(-7.9, K0 - .1, 6.2), P3(-3.9, K0 - .1, 8.6), P3(-3.9, V0, 8.6)], L.SLATE, LEI);
    roof(M, s > 0 ? [P3(4.2, K0, 13.2), P3(4.2, VM, 13.2), P3(0, VM, 17), P3(0, K0, 17)] : [P3(-4.2, VM, 13.2), P3(-4.2, K0, 13.2), P3(0, K0, 17), P3(0, VM, 17)], L.SLATE, LEI); }
  { const f = wall(M, T(-3.95, K0), T(3.95, K0), Z(8), 0, { poly: [[0, Z(8)], [7.9, Z(8)], [7.9, Z(13.6)], [3.95, Z(17.5)], [0, Z(13.6)]], layer: L.BRICK, col: BR }); if (!far) coping(M, f, [[-.1, Z(13.6)], [3.95, Z(17.6)], [8, Z(13.6)]], .12, -.4, ST);
    const ap = [[-3.9, K0], [-3.9, K0 - 3.1], [-1.65, K0 - 5.5], [1.65, K0 - 5.5], [3.9, K0 - 3.1], [3.9, K0]].map((p) => T(...p)), eave = [[-4.15, K0], [-4.15, K0 - 3.2], [-1.75, K0 - 5.78], [1.75, K0 - 5.78], [4.15, K0 - 3.2], [4.15, K0]], pt = [0, K0 - 1.9]; for (let i = 0; i < 5; i++) { const a = ap[i], b = ap[i + 1], W = Math.hypot(b[0] - a[0], b[1] - a[1]), q = muur(M, api, a, b, z0, Z(11.1), [raam(W / 2, Z(5.6), 1.15, 4.4)], { g }); if (!far) lijst(M, q, Z(11.1), .24, .2); roof(M, i === 0 ? [P3(...eave[0], 11), P3(...eave[1], 11), P3(...pt, 14.9), P3(0, K0, 14.9)] : i === 4 ? [P3(...eave[4], 11), P3(...eave[5], 11), P3(0, K0, 14.9), P3(...pt, 14.9)] : [P3(...eave[i], 11), P3(...eave[i + 1], 11), P3(...pt, 14.9)], L.SLATE, LEI); if (!far && i) beer(M, plane(a, b), .3, .6, z0, [[Z(5), .6], [Z(9), .35]]); } }
  // flat annexes round the choir
  prism(M, R(3.6, K0 - 5.2, 8, K0), z0, Z(3.4), L.BRICK, BR, { g, cap: L.FLATROOF, cc: [120, 118, 112] }); prism(M, [[2484.2, 1162.2], [2485.2, 1160.3], [2497.2, 1161.5], [2497.1, 1165.1], [2484.1, 1165.1]], z0, Z(2.7), L.BRICK, BR, { g, cap: L.FLATROOF, cc: [120, 118, 112] });
  toren(M, api, g);
}

/** Tower against the west arm of the transept: four stages, angle buttresses, balustrade with four pinnacles and an octagonal needle. */
function toren(M, api, g) {
  const { far } = api, Z = (h) => g + h, z0 = g - .7, cu = -9.9, cv = -18.45, h = 2.7, r = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => T(cu + u, cv + v)), top = 22.5, W = 2 * h;
  r.forEach((a, i) => { const b = r[(i + 1) % 4], west = i === 3, noord = i === 2, vrij = i !== 1, o = [];
    if (vrij && west) o.push({ u: h, z: g + .02, w: 2.1, h: 4.6, k: 'point', d: .6, p: L.PLAIN, pc: ST, rc: BRD }); if (vrij) o.push({ u: h, z: Z(8), w: 2.5, h: 4.7, k: 'point', d: .3, p: L.BRICK, pc: BRD, uv: [.8, 1.8], rc: BR });
    for (const s of [-.72, .72]) o.push({ u: h + s, z: Z(18.1), w: 1.02, h: 3.6, k: 'point', d: .4, p: L.SHUTTER, pc: [72, 74, 78], uv: [1, 3], rc: BRD });
    const pl = wall(M, a, b, z0, Z(top), { layer: L.BRICK, col: BR, g, far, holes: o }); if (far) return;
    for (const [z, hh, d] of [[6.8, .2, .12], [13.6, .2, .12], [17.4, .22, .14], [top, .3, .22]]) lijst(M, pl, Z(z), hh, d, HARD); if (vrij) { for (const s of [-.58, .58]) { flat(M, pl, ring(raam(h + s, Z(8.15), .92, 3.3)), -.27, L.WIN_LEAD, GLAS, { uv: 'one' }); band(M, pl, ring(raam(h + s, Z(8.15), .92, 3.3)), .1, -.22, L.PLAIN, ST, { plat: true }); } flat(M, pl, ngon(h, Z(11.75), .42, 10), -.27, L.WIN_LEAD, GLAS); band(M, pl, ngon(h, Z(11.75), .42, 10), .1, -.22, L.PLAIN, ST, { plat: true }); slab(M, pl, h - 1.3, h + 1.3, Z(7.85), Z(8.02), .1, ST, L.PLAIN, {}); }
    if (west) { deur(M, pl, h - .85, h + .85, g + .02, Z(2.8), -.58, 2); flat(M, pl, ring({ u: h, z: Z(3), w: 1.4, h: 1.4, k: 'point' }), -.58, L.WIN_LEAD, GLAS, { uv: 'one' }); band(M, pl, ring({ u: h, z: g + .02, w: 2.1, h: 4.6, k: 'point' }), .22, .06, L.PLAIN, ST, { skip: (p, q) => abs(p[1] - q[1]) < .001 }); }
    // clock: black disc with golden numerals and hands (ten past four, as in the photo)
    const cz = Z(15.55); flat(M, pl, ngon(h, cz, .98, 20), .05, L.PLAIN, [40, 40, 42]); for (let k = 0; k < 12; k++) { const t = k * PI / 6, c = cos(t), s = sin(t), q = k % 3 ? .1 : .17; flat(M, pl, [[-.035, .88 - q], [.035, .88 - q], [.035, .88], [-.035, .88]].map(([x, y]) => [h + x * c + y * s, cz - x * s + y * c]), .065, L.PLAIN, gold); } for (const [t, l, w] of [[PI * 2 * 4.17 / 12, .5, .045], [PI / 3, .76, .035]]) flat(M, pl, [[-w, -.12], [w, -.12], [w, l], [-w, l]].map(([x, y]) => [h + x * cos(t) + y * sin(t), cz - x * sin(t) + y * cos(t)]), .08, L.PLAIN, gold);
    band(M, pl, ngon(h, cz, .98, 20), .1, .07, L.PLAIN, ST);
    for (const u of [.42, W - .42]) if (vrij) beer(M, pl, u, .84, z0, [[Z(6.6), .78], [Z(13.4), .55], [Z(17.6), .3]]);
    // balustrade: posts with a rail, taller blocks as teeth
    slab(M, pl, .2, W - .2, Z(top), Z(top + .16), .12, ST, L.PLAIN, { back: -.12 }); slab(M, pl, .2, W - .2, Z(top + .72), Z(top + .86), .12, ST, L.PLAIN, { back: -.12 }); for (let k = 0; k < 9; k++) { const u = .75 + k * (W - 1.5) / 8; slab(M, pl, u - .07, u + .07, Z(top + .14), Z(top + .74), .07, ST, L.PLAIN, { back: -.07, nobot: true, notop: true }); } });
  if (!far) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = T(cu + a * (h - .1), cv + b * (h - .1)); pinnacle(M, p[0], p[1], Z(top), 2.9, .34, L.BRICK, BRD, HK + PI / 4); }
  M.poly(r.map((p) => [...p, Z(top)]), r.map((p) => [p[0] / 3, p[1] / 3]), L.LEAD, LOOD, {});
  const m = T(cu, cv), sp = ngon(m[0], m[1], 2.45, 8, HK + PI / 8), s2 = ngon(m[0], m[1], 2.02, 8, HK + PI / 8); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; roof(M, [[...sp[i], Z(top)], [...sp[j], Z(top)], [...s2[j], Z(top + 1.3)], [...s2[i], Z(top + 1.3)]], L.SLATE, LEI); } cone(M, s2, Z(top + 1.3), [...m, Z(35.2)], L.SLATE, LEI);
  if (far) return; for (let i = 0; i < 4; i++) { const t = HK + i * PI / 2, q = [m[0] + 1.18 * cos(t), m[1] + 1.18 * sin(t)]; M.box(q[0], q[1], Z(27.2), .3, .26, .7, L.PLAIN, [222, 220, 212], { rot: t }); M.frustum(q[0], q[1], Z(27.9), .46, Z(28.7), .02, 4, L.SLATE, LEI, { rot: t + PI / 4 }); }
  ball(M, m[0], m[1], Z(35.3), .24); M.box(m[0], m[1], Z(35.4), .045, .045, 1.9, L.PLAIN, [60, 62, 66], { rot: HK }); M.box(m[0], m[1], Z(36.4), .5, .04, .08, L.PLAIN, [60, 62, 66], { rot: HK }); M.box(m[0], m[1], Z(37.2), .3, .03, .26, L.PLAIN, gold, { rot: HK }); M.box(m[0] + .26 * C, m[1] + .26 * S, Z(37.4), .08, .03, .2, L.PLAIN, gold, { rot: HK });
  // stair turret with a conical roof on the north side
  const t = T(cu + 1.75, cv + h + .35), tr = ngon(t[0], t[1], 1.15, 8, HK + PI / 8); prism(M, tr, z0, Z(9.4), L.BRICK, BR, { g }); cone(M, ngon(t[0], t[1], 1.35, 8, HK + PI / 8), Z(9.35), [...t, Z(11.9)], L.SLATE, LEI);
}

/** Sacristy and presbytery (1910): two storeys of brick with cream bands, dark green shutters, gable over the left bay, dark tiled roof. */
function pastorie(M, api) {
  const { far } = api, a = [2468.2, 1175.6], b = [2453.4, 1175.2], g = api.H(2461, 1178), Z = (h) => g + h, z0 = g - .7, CR = [232, 222, 188], GR = [40, 60, 50], PAN = [84, 88, 80], MU = [136, 92, 76], pl0 = plane(a, b), W = pl0.W, Q = (u, d, h) => [...pl0.P(u, 0, d).slice(0, 2), Z(h)], us = [2.05, 6.15, 8.5, 10.9, 13.25], D = -6.1, ev = 7.55, rg = 10.5;
  const ram = (u, z, h, w = 1.15) => ({ u, z: Z(z), w, h, k: 'seg', r: .12, d: .16, p: L.R2_ROEDEN, pc: CR, rc: MU }), o = us.flatMap((u, i) => [ram(u, .8, 2.35, i ? 1.15 : 1.5), ram(u, 4.6, 2.15, i ? 1.15 : 1.5)]), G = 3.95;
  const pl = wall(M, a, b, z0, 0, { poly: [[0, z0], [W, z0], [W, Z(ev)], [G, Z(ev)], [G / 2, Z(11)], [0, Z(ev)]], layer: L.BRICK, col: MU, g, far, holes: [...o, { u: G / 2, z: Z(7.75), w: .8, h: 1.35, d: .12, p: L.R2_ROEDEN, pc: CR, rc: MU }] });
  wall(M, b, Q(W, D, 0).slice(0, 2), z0, Z(ev), { layer: L.BRICK, col: MU, g, far, holes: [{ u: 3, z: Z(4.6), w: 1, h: 1.9, d: .14, p: L.R2_ROEDEN, pc: CR, rc: MU }] }); wall(M, Q(0, D, 0).slice(0, 2), a, z0, Z(ev), { layer: L.BRICK, col: MU, g }); wall(M, Q(W, D, 0).slice(0, 2), Q(0, D, 0).slice(0, 2), z0, Z(ev + .3), { layer: L.BRICK, col: MU, g });
  roof(M, [Q(W + .35, .4, ev - .1), Q(W + .35, D - .1, ev - .1), Q(W - 2.6, D / 2, rg)], L.PAN_OH, PAN); roof(M, [Q(G / 2, .4, ev - .1), Q(W + .35, .4, ev - .1), Q(W - 2.6, D / 2, rg), Q(G / 2, D / 2, rg)], L.PAN_OH, PAN); roof(M, [Q(W + .35, D - .1, ev - .1), Q(-.2, D - .1, ev - .1), Q(-.2, D / 2, rg), Q(W - 2.6, D / 2, rg)], L.PAN_OH, PAN);
  roof(M, [Q(-.25, .35, ev - .2), Q(G / 2, .35, 11.05), Q(G / 2, D / 2, 11.05), Q(-.25, D / 2, ev - .2)].reverse(), L.PAN_OH, PAN); roof(M, [Q(G / 2, .35, 11.05), Q(G + .25, .35, ev - .2), Q(G + .25, D / 2, ev - .2), Q(G / 2, D / 2, 11.05)].reverse(), L.PAN_OH, PAN); wall(M, Q(-.1, D, 0).slice(0, 2), Q(-.1, D / 2, 0).slice(0, 2), Z(ev - .4), [[0, Z(ev)], [3.05, Z(rg)]], { layer: L.BRICK, col: MU });
  prism(M, [[2453.6, 1163.7], [2460.3, 1163.8], [2460.4, 1162], [2468.2, 1162.2], [2468.2, 1169.6], [2453.4, 1169.2]], z0, Z(7.7), L.PLASTER, [226, 224, 216], { g, cap: L.FLATROOF, cc: [122, 118, 110] });
  // sacristy: low, tiled gable roof between presbytery and church
  const s = [[2484.6, 1173.6], [2468.2, 1173.4], [2468.3, 1165.4], [2484.4, 1165.4]]; wall(M, s[0], s[1], z0, Z(3.9), { layer: L.BRICK, col: MU, g, far, holes: [{ u: 3.4, z: Z(1), w: 1.1, h: 1.7, d: .14, p: L.R2_ROEDEN, pc: CR, rc: MU }, { u: 7.2, z: Z(1), w: 1.1, h: 1.7, d: .14, p: L.R2_ROEDEN, pc: CR, rc: MU }, { u: 14.6, z: g + .02, w: 1.1, h: 2.3, d: .3, p: L.D_PLANK, pc: GR, rc: MU, k: 'seg', r: .16 }, { u: 11.4, z: Z(1), w: 1.1, h: 1.7, d: .14, p: L.R2_ROEDEN, pc: CR, rc: MU }] }); wall(M, s[2], s[3], z0, Z(3.9), { layer: L.BRICK, col: MU, g });
  const m0 = [2484.6, 1169.6, Z(5.9)], m1 = [2468.2, 1169.5, Z(5.9)]; roof(M, [[2484.6, 1173.9, Z(3.8)], [2468.2, 1173.7, Z(3.8)], m1, m0], L.PAN_OH, PAN); roof(M, [[2468.2, 1165.1, Z(3.8)], [2484.6, 1165.1, Z(3.8)], m0, m1], L.PAN_OH, [150, 122, 100]);
  if (far) return; for (const z of [3.35, 4.45, 7]) slab(M, pl, 0, W, Z(z), Z(z + .13), .03, CR, L.PLAIN, {}); slab(M, pl, 0, W, z0, Z(.45), .05, HARD, L.PLAIN, {}); us.forEach((u, i) => { for (const [z, h] of [[.8, 2.2], [4.6, 2]]) for (const q of [-1, 1]) { const w = i ? .62 : .72, c = u + q * ((i ? .575 : .75) + w / 2 + .04); slab(M, pl, c - w / 2, c + w / 2, Z(z), Z(z + h), .07, GR, L.PLAIN, { nobot: true }); } });
  rake(M, pl, [-.25, Z(ev - .2)], [G / 2, Z(11.08)], .26, .36, CR, L.PLAIN, 0); rake(M, pl, [G / 2, Z(11.08)], [G + .25, Z(ev - .2)], .26, .36, CR, L.PLAIN, 0); slab(M, pl, G + .1, W + .3, Z(ev - .22), Z(ev - .02), .45, CR, L.PLAIN, {}); for (const q of [-.85, .85]) flat(M, pl, [[G / 2 + q - .16, Z(7.85)], [G / 2 + q + .16, Z(7.85)], [G / 2 + q + .16, Z(8.6)], [G / 2 + q - .16, Z(8.6)]], .03, L.WIN_ONE, CR, { uv: 'one' });
  dakkapel(M, pl, [8.5], Z(ev + .5), { w: 1.3, h: 1.35, back: .6, pitch: 1, col: CR, top: PAN, pc: CR }); const c = Q(9.4, D / 2, 0); stack(M, c[0], c[1], Z(rg - .4), Z(rg + 1.1), .9, .5, HK, MU);
}

export default [
  { id: 'd10-annakerk', naam: 'Heilige Annakerk', soort: 'kerk', bag: '0796100000273863', build(M, api) { kerk(M, api); pastorie(M, api); } },
];
