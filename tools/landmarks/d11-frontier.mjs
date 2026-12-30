// Het Frontier, the shopping centre of De Groote Wielen on the lake (2023-2024): black ribbed plinth with shops under a park on the roof, two blocks of flats with wavy balconies all round,
// a steel tower with plants, a lookout like a ship's bow and a footbridge between the two roofs.
// Measured: outlines and roof heights (land register, 3D model), places of the paths on the roof (topographic register). From pictures: materials, balconies, windows. Invented: plants, bay sizes.
import { L, balk, ccw, dunhek, flat, golf, grow, plaat, plane, prism, rondom, slab, wall } from './d11-kit.mjs';
const { hypot, max, min } = Math;
const ZWART2 = [48, 49, 52], CREME = [228, 219, 200], SLAB = [50, 51, 54], PAD = [200, 186, 160], GROEN2 = [124, 142, 84], WIT2 = [234, 233, 228];
const Z0 = 6.4, vloer = (M, r, z, layer, col, s = 4) => M.poly(r.map((p) => [p[0], p[1], typeof z === 'function' ? z(p) : z]), r.map((p) => [(p[0] - r[0][0]) / s, (p[1] - r[0][1]) / s]), layer, col, { n: [0, 0, 1] });

/** Shop floor behind glass under a black ribbed band. ring: outline of the building, luif: outline of the band, zt(p): top of the band. */
function plint(M, api, ring, luif, zt, dicht = () => false) {
  const g = api.H(...ring[0]);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], W = hypot(b[0] - a[0], b[1] - a[1]); if (W < .05) return; const z = (p) => Z0 + max(0, zt(p) - 9.1) * .8, n = max(1, Math.round(W / 4.2)), q = W / n, d = dicht(a, b), lo = min(api.H(...a), api.H(...b)) - .5, pl = wall(M, a, b, lo, [[0, z(a)], [W, z(b)]], { layer: d ? L.GOLF : L.PLAIN, col: ZWART2, g });
    if (d || W < 1.4) return; const G = (api.H(...a) + api.H(...b)) / 2; for (let k = 0; k < n; k++) { const t = z([a[0] + (b[0] - a[0]) * (k + .5) / n, a[1] + (b[1] - a[1]) * (k + .5) / n]) - .15, deur = k % 3 === 1; flat(M, pl, [[k * q + .1, G + (deur ? .04 : .25)], [(k + 1) * q - .1, G + (deur ? .04 : .25)], [(k + 1) * q - .1, t], [k * q + .1, t]], .03, deur ? L.SHOP_DOOR ?? L.SHOP : L.SHOP, [206, 208, 206], { uv: 'one', shade: .96 }); } });
  luif.forEach((a, i) => { const b = luif[(i + 1) % luif.length], W = hypot(b[0] - a[0], b[1] - a[1]); if (W < .05) return; const lo = (p) => Z0 + max(0, zt(p) - 9.1) * .8, pl = plane(a, b); wall(M, a, b, 0, 0, { layer: L.GOLF, col: [58, 59, 62], poly: [[0, lo(a)], [W, lo(b)], [W, zt(b)], [0, zt(a)]], shade: 1 }); if (!api.far) { M.poly([pl.P(0, zt(a), .06), pl.P(W, zt(b), .06), pl.P(W, zt(b) + .14, .06), pl.P(0, zt(a) + .14, .06)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, WIT2); M.poly([pl.P(0, zt(a) + .14, .06), pl.P(W, zt(b) + .14, .06), pl.P(W, zt(b) + .14, -.35), pl.P(0, zt(a) + .14, -.35)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, WIT2); } });
  const under = [...luif].reverse(); M.poly(under.map((p) => [p[0], p[1], Z0 + max(0, zt(p) - 9.1) * .8]), under.map((p) => [p[0] / 4, p[1] / 4]), L.PLAIN, [226, 226, 222], { n: [0, 0, -1], shade: .8 });
}
/** Block of flats on the plinth: cream walls, glass, and on every floor a dark slab that waves round the building with thin black rails. */
function toren(M, api, T, z0, n, v, zt, faze = 0) {
  const W = grow(T, -1.75), far = api.far;
  rondom(M, api, W, z0, z0 + n * v, (i, a, b, w) => { const m = max(2, Math.round(w / 5.2)), q = w / m, l = []; for (let k = 0; k < m; k++) l.push([k * q + .5, k * q + q * .62, .06, 2.4, { p: L.WIN_BAND, pc: [92, 94, 97], n: 2 }], [k * q + q * .74, k * q + q - .35, .75, 1.7, { p: L.WIN_ONE, pc: [84, 86, 90] }]); return { muur: [L.PLASTER, CREME], v, ramen: l }; }, { dak: false });
  for (let k = 0; k <= n; k++) { const dak = k === n, r = golf(W, dak ? 1.6 : 1.45, far ? .25 : .42, 10.5, far ? 5 : 2.3, faze), z = z0 + k * v; if (!k) continue; plaat(M, r, z - (dak ? .1 : .3), z + (dak ? .4 : .02), L.PLAIN, dak ? [196, 197, 198] : SLAB, { onder: [150, 148, 143], boven: dak ? [L.FLATROOF, [92, 93, 94]] : [L.PLAIN, [120, 119, 116]] }); if (!dak && !far) dunhek(M, r, z, ZWART2, { rails: [.4, 1.05], dik: .06, palen: 2, two: false }); }
  if (!far) dunhek(M, golf(W, 1.45, .42, 10.5, 2.3, faze), z0, ZWART2, { rails: [.4, 1.05], dik: .06, palen: 2, two: false });
  const c = T.reduce((s, p) => [s[0] + p[0] / T.length, s[1] + p[1] / T.length], [0, 0]), top = z0 + n * v + .4, rot = plane(T[1], T[2]).rot; M.box(c[0], c[1], top, 3.2, 2.1, max(.6, zt - top), L.STRIPES, [150, 152, 154], { rot }); M.box(c[0] + 6 * Math.cos(rot), c[1] + 6 * Math.sin(rot), top, 1.2, 1.6, .7, L.PLAIN, [176, 178, 180], { rot });
}

// ---- Bastion: the long building with the high tower
const BA = [[3790.1, 5186.4], [3788.6, 5189], [3775.6, 5198.5], [3763, 5207.7], [3747.7, 5218.8], [3689, 5192.8], [3671.2, 5185], [3659.5, 5177.8], [3663.5, 5175.6], [3668.4, 5177.8], [3676.9, 5158.7], [3687.7, 5163.4], [3695.8, 5145.1], [3726.1, 5158.6], [3723.5, 5164.4], [3763.1, 5181.8], [3775.5, 5182.6], [3787.8, 5183.5], [3789.4, 5184.5]];
const BL = [[3792.6, 5186.6], [3790.4, 5190.4], [3776.8, 5200.1], [3764.2, 5209.3], [3748, 5221.1], [3688.2, 5194.7], [3670.4, 5186.8], [3658, 5179.2], [3659, 5176.6], [3663.5, 5175.4], [3668.4, 5177.6], [3676.9, 5158.5], [3687.7, 5163.2], [3695.8, 5144.9], [3726.3, 5158.5], [3723.7, 5164.3], [3763.2, 5181.5], [3775.5, 5180.9], [3788, 5181.4], [3791.2, 5183.2]];
const BT = [[3678.3, 5188.8], [3687.3, 5166.3], [3715.8, 5180.2], [3705.7, 5200.8]], boeg = (p) => 9 + 3 * max(0, min(1, (p[0] - 3764) / 11));
function bastion(M, api) {
  plint(M, api, ccw(BA), BL, boeg, (a, b) => (a[0] + b[0]) / 2 < 3700 && (a[1] + b[1]) / 2 < 5180);
  vloer(M, BL.map((p) => p), (p) => boeg(p), L.GRASS, GROEN2, 5);
  const op = (d) => (p) => boeg(p) + d;
  vloer(M, [[3757.3, 5212.4], [3756.4, 5199.2], [3755.5, 5186.8], [3745.1, 5179.7], [3734.4, 5172.2], [3721.5, 5166.5], [3722.8, 5163.9], [3742.6, 5172.6], [3752.6, 5177.6], [3761.8, 5181.4], [3764, 5186], [3760.8, 5198], [3760.8, 5210]], .05 + 9, L.PLAIN, PAD); vloer(M, [[3764, 5182.2], [3775, 5182.8], [3787.6, 5184.6], [3788.6, 5186.4], [3787.6, 5188.6], [3775, 5198], [3772.4, 5196], [3779, 5190.6], [3777.4, 5186.6], [3764, 5186.4]], op(.05), L.PLAIN, PAD);
  toren(M, api, BT, 9, 9, 3.02, 38.4);
  if (api.far) { prism(M, ecovorm(), 9, 30.6, L.STRIPES, [92, 100, 84]); return; }
  dunhek(M, BL.slice(0, 7).map((p) => p), 0, ZWART2, { rails: [], dicht: false }); for (const l of [BL.slice(4, 8), [...BL.slice(13), BL[0], BL[1], BL[2], BL[3], BL[4]]]) for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], pl = plane(a, b), W = pl.W; for (const h of [.6, 1.05]) M.poly([pl.P(0, boeg(a) + h, -.5), pl.P(W, boeg(b) + h, -.5), pl.P(W, boeg(b) + h + .06, -.5), pl.P(0, boeg(a) + h + .06, -.5)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, ZWART2, { two: true }); const n = Math.round(W / 2.2); for (let k = 0; k <= n; k++) { const u = W * k / n, z = boeg(a) + (boeg(b) - boeg(a)) * k / n, p = pl.P(u, z, -.5); M.box(p[0], p[1], z, .03, .03, 1.1, L.PLAIN, ZWART2, { rot: pl.rot, top: false }); } }
  // bushes in the beds of the register
  for (const [x, y, r] of [[3711.5, 5194], [3714, 5176.6], [3728, 5194.6], [3745, 5207.5], [3746.5, 5197.6], [3694, 5164.6], [3719, 5167], [3704, 5158], [3766, 5203]].map((p) => [...p, 2.6])) for (const [dx, dy, s] of [[0, 0, 1], [2.4, 1.1, .8], [-2.3, -1, .75], [.6, -2, .6]]) M.frustum(x + dx, y + dy, 8.9, r * s * .8, 8.9 + 1.3 * s, r * s * .42, 7, L.GRASS, [104, 122, 70], { rot: dx, cap: true });
  ecotoren(M);
  // terrace of the restaurant at the foot of the bow
  for (let i = 0; i < 6; i++) parasol(M, api, 3777 + (i % 3) * 5, 5176.5 - (i > 2 ? 4.6 : 0));
}
const ecovorm = () => [[3763, 5190.8], [3766.8, 5186.3], [3772, 5191.9], [3768.7, 5195.6]];
/** Open steel tower with plant boxes on every floor and a lift in the middle. */
function ecotoren(M) {
  const r = ccw(ecovorm()), z0 = 9, n = 8, v = 2.7, S = [64, 67, 70]; for (const p of r) M.box(p[0], p[1], z0, .13, .13, n * v, L.PLAIN, S, { rot: .7 });
  const kern = grow(r, -1.5); prism(M, kern, z0, z0 + n * v + .6, L.WIN_BAND, [96, 104, 108], { cap: L.FLATROOF, cc: [90, 92, 94] });
  for (let k = 1; k <= n; k++) { const z = z0 + k * v; r.forEach((a, i) => { const b = r[(i + 1) % 4], pl = plane(a, b); slab(M, pl, 0, pl.W, z - .16, z, .06, S, L.PLAIN, { back: -.12 }); if (k < n && (i + k) % 4 !== 0) { slab(M, pl, .3, pl.W - .3, z, z + .45, -.1, [88, 70, 52], L.PLAIN, { back: -.7 }); slab(M, pl, .15, pl.W - .15, z + .4, z + 1.15 + .3 * ((i * 3 + k) % 3), .2, (k + i) % 2 ? [98, 124, 66] : [116, 136, 74], L.GRASS, { back: -.85 }); } if (k % 2 === i % 2) balk(M, [...a, z - v], [...b, z - .1], .045, S); }); }
}
function parasol(M, api, x, y) { const z = api.H(x, y); M.box(x, y, z, .04, .04, 2.5, L.PLAIN, [150, 150, 146], { top: false }); M.frustum(x, y, z + 2.25, 2.1, z + 2.85, .1, 4, L.PLAIN, [226, 214, 192], { rot: .5 }); M.box(x, y, z, .6, .6, .74, L.PLAIN, [120, 96, 72], { rot: .5 }); for (const [a, b] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) M.box(x + a, y + b, z, .22, .22, .46, L.PLAIN, [58, 60, 62], { rot: .5 }); }

// ---- Ravelijn: the building north of the square, with the low block of flats
const RA = [[3791.9, 5225.4], [3790.4, 5240.7], [3768.5, 5249.1], [3768.2, 5254], [3763.8, 5298.2], [3746.5, 5296.6], [3746, 5294], [3752.6, 5231.2], [3769.8, 5226.4], [3786.6, 5221.6], [3789.2, 5221.5], [3791, 5222.8]];
const RL = [[3793.9, 5225.6], [3792.2, 5242.1], [3769.9, 5250.4], [3769.4, 5254.2], [3765, 5299.4], [3744.6, 5297.6], [3744.2, 5294], [3750.8, 5229.6], [3769.2, 5224.4], [3786.2, 5219.5], [3790, 5219.4], [3792.8, 5221.8]];
const RT = [[3766, 5246.2], [3760.5, 5228.2], [3787, 5220.7], [3789.3, 5240.2]];
function ravelijn(M, api) {
  plint(M, api, RA, RL, () => 9.1, (a, b) => (a[0] + b[0]) / 2 > 3762 && (a[1] + b[1]) / 2 > 5250); vloer(M, RL, 9.1, L.GRASS, GROEN2, 5);
  vloer(M, [[3757.6, 5297], [3757.4, 5262], [3756.8, 5228.6], [3759.8, 5227.8], [3763.4, 5247], [3763.4, 5262], [3760.6, 5297]], 9.15, L.PLAIN, PAD); toren(M, api, RT, 9.1, 3, 3.0, 19.6, 1.5);
  // footbridge between the two roofs
  const A = [[3756.5, 5219.6], [3760, 5219.6], [3761, 5226.8], [3757.4, 5227.8]], brug = [[3756.6, 5210.8], [3760.4, 5208], [3761.4, 5227.4], [3757.6, 5228.6]]; void A; plaat(M, brug, 8.45, 9.12, L.PLAIN, ZWART2, { onder: [206, 206, 202], boven: [L.PLAIN, PAD] }); if (api.far) return;
  for (const [a, b] of [[brug[3], brug[0]], [brug[1], brug[2]]]) dunhek(M, [a, b], 9.1, ZWART2, { rails: [.35, .7, 1.1], dicht: false, dik: .07, inn: .1 });
  const l = [RL[2], RL[3], RL[4], RL[5], RL[6], RL[7]]; dunhek(M, l, 9.1, ZWART2, { rails: [.6, 1.05], dik: .06, dicht: false, inn: .5 });
  for (const [x, y] of [[3750.5, 5272], [3752, 5288], [3754.5, 5241]]) for (const [dx, dy, s] of [[0, 0, 1], [.8, 2.6, .8], [-.6, -2.5, .75]]) M.frustum(x + dx, y + dy, 9, 2 * s, 9 + 1.4 * s, 1.1 * s, 7, L.GRASS, [104, 122, 70], { rot: dy, cap: true });
}

export default [
  { id: 'd11-frontier-bastion', naam: 'Het Frontier', soort: 'gebouw', bag: '0796100001039049', far: 'both', open: [[[3788.6, 5189], [3792.6, 5186.6], [3790.4, 5190.6], [3748, 5221.3], [3688, 5194.9], [3658, 5179.4], [3659.5, 5177.8], [3689, 5192.8], [3747.7, 5218.8]], [[3763.1, 5181.8], [3775.5, 5180.8], [3788, 5181.3], [3792.6, 5186.4], [3790.1, 5186.4], [3787.8, 5183.5]]], build: bastion },
  { id: 'd11-frontier-ravelijn', naam: 'Het Frontier, Ravelijn', soort: 'gebouw', bag: '0796100001039048', far: 'both', open: [[[3793.9, 5225.6], [3792.2, 5242.1], [3769.9, 5250.4], [3768.5, 5249.1], [3790.4, 5240.7], [3791.9, 5225.4]], [[3752.6, 5231.2], [3746, 5294], [3744.2, 5294], [3750.8, 5229.6], [3769.2, 5224.4], [3790, 5219.4], [3793.9, 5225.6], [3791.9, 5225.4], [3786.6, 5221.6]]], build: ravelijn },
];
