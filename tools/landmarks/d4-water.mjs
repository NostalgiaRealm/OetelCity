// Houseboats in the Zuid-Willemsvaart along the Van Veldekekade. Measured: berths, length, width (address register and aerial photo of 2026, only the berths in use), water level (register + laser).
// From the aerial photo: ship or floating house, colours of deck and roof, terraces, masts. Estimated: side fronts and heights above the water.
import { L, plane, flat, prism, platdak, plaat, kader, stapel, hek, staaf } from './d4-kit.mjs';

const WL = 5.19, HOEK = -13.7, WIT = [232, 232, 226];

/** Old barge, bow at -u. s: { l, b, romp, dek, luik, stuur, mast } */
function schip(x, y, s) { return (M, api) => { const T = kader(x, y, HOEK), h = s.l / 2, b = s.b / 2, far = api.far, zk = (u) => WL + .95 + .5 * Math.max(0, (-u - h * .45) / (h * .55)) ** 2 + .3 * Math.max(0, (u - h * .6) / (h * .4)) ** 2;
  const H = [[-h, 0], [-h + 1, -b * .55], [-h + 2.6, -b * .92], [-h + 4.6, -b], [h - 3.4, -b], [h - 1.4, -b * .86], [h - .2, -b * .5], [h, 0]], ring = [...H, ...H.slice(1, -1).reverse().map(([u, v]) => [u, -v])];
  ring.forEach(([u, v], i) => { const [u2, v2] = ring[(i + 1) % ring.length], A = T(u, v), B = T(u2, v2), lo = (q) => T(q[0] * .985, q[1] * .9), a = lo([u, v]), c = lo([u2, v2]), z = zk(u), w = zk(u2); M.poly([[...a, WL - .4], [...c, WL - .4], [...B, w - .22], [...A, z - .22]], [[0, 0], [1, 0], [1, .4], [0, .4]], L.PLAIN, s.romp); M.poly([[...A, z - .22], [...B, w - .22], [...B, w], [...A, z]], [[0, 0], [1, 0], [1, .2], [0, .2]], L.PLAIN, s.rand ?? WIT); });
  M.poly(ring.map(([u, v]) => [...T(u, v), zk(u) - .12]), ring.map(([u, v]) => [u / 3, v / 3]), L.PLAIN, s.dek);
  const [l0, l1] = s.luik.u, zl = WL + .83; prism(M, T.R(l0, -b + .75, l1, b - .75), zl, zl + 1.05, L.PLAIN, s.luik.zij ?? s.romp); { const r = T.R(l0 - .1, -b + .65, l1 + .1, b - .65), t = zl + 1.05, m0 = T(l0 - .1, 0), m1 = T(l1 + .1, 0); M.poly([[...r[0], t], [...r[1], t], [...m1, t + .32], [...m0, t + .32]], [[0, 0], [l1 - l0, 0], [l1 - l0, 1], [0, 1]], L.PLAIN, s.luik.col); M.poly([[...m0, t + .32], [...m1, t + .32], [...r[2], t], [...r[3], t]], [[0, 0], [l1 - l0, 0], [l1 - l0, 1], [0, 1]], L.PLAIN, s.luik.col); }
  if (!far) for (const q of [plane(T(l0, -b + .75), T(l1, -b + .75)), plane(T(l1, b - .75), T(l0, b - .75))]) for (let u = 1; u < l1 - l0 - 1; u += 2.4) flat(M, q, [[u, zl + .35], [u + 1.1, zl + .35], [u + 1.1, zl + .85], [u, zl + .85]], .03, L.D4_BAND, [190, 196, 196], { uv: 'one' });
  const [s0, s1] = s.stuur.u, r = T.R(s0, -b * .62, s1, b * .62), zs = WL + .83, z1 = zs + 2.35; prism(M, r, zs, z1, L.PLAIN, s.stuur.col); plaat(M, T.R(s0 - .3, -b * .62 - .3, s1 + .3, b * .62 + .3), z1, z1 + .12, L.PLAIN, s.stuur.dak ?? WIT);
  if (!far) r.forEach((a, i) => { const q = plane(a, r[(i + 1) % 4]); flat(M, q, [[.25, zs + 1.15], [q.W - .25, zs + 1.15], [q.W - .25, zs + 2.05], [.25, zs + 2.05]], .03, L.D4_BAND, [176, 188, 194], { uv: 'one' }); });
  if (s.mast) { const D = [96, 70, 46]; for (const [u, hh] of s.mast) { staaf(M, [...T(u, 0), WL + .8], [...T(u, 0), WL + hh], .16, D, { r1: .08 }); if (!far) for (const v of [-b * .95, b * .95]) staaf(M, [...T(u + 1.4, v), WL + 1], [...T(u, 0), WL + hh * .86], .02, [60, 58, 54], { n: 3 }); } staaf(M, [...T(-h + .6, 0), WL + 1.5], [...T(-h - 5, 0), WL + 2.5], .13, D, { r1: .06 }); if (!far) staaf(M, [...T(s.mast[0][0], 0), WL + 2.6], [...T(s.mast[0][0] + 8, 0), WL + 3], .1, D); }
  if (!far) { hek(M, [T(-h + 2.6, -b * .9), T(-h + .3, 0), T(-h + 2.6, b * .9)], zk(-h + 1.4), .75, 'buis', [214, 214, 210]); const [X, Y] = T(-h + 2.4, 0); M.box(X, Y, WL + 1, .5, .35, .6, L.PLAIN, [70, 70, 70], { rot: T.rot }); } }; }

/** Floating house. s: { l, b, h, muur, dak, plat: terrace [u0, u1] on the hull, steiger, zon } */
function ark(x, y, s) { return (M, api) => { const T = kader(x, y, HOEK), h = s.l / 2, b = s.b / 2, z0 = WL + .45, z1 = z0 + s.h, [p0, p1] = s.plat ?? [0, 0], u0 = p0 < 0 ? -h + (p1 - p0) : -h, u1 = p0 > 0 ? h - (p1 - p0) : h, far = api.far;
  prism(M, T.R(-h, -b, h, b), WL - .4, z0, L.CONCRETE, [128, 130, 128], { cap: L.PLAIN, cc: [150, 128, 100] });
  const r = T.R(u0, -b + .1, u1, b - .1), nl = Math.max(2, Math.round((u1 - u0) / 3.1)); r.forEach((a, i) => stapel(M, api, a, r[(i + 1) % 4], z0, z1, { ...s.muur, f0: z0, v: s.h, ramen: i & 1 ? [[1, -1, .15, 2.15, { p: L.R_PUI, pc: s.kozijn ?? WIT }]] : [[.6, -.6, i ? .7 : .4, i ? 1.35 : 1.75, { rij: [nl, 1.9], p: L.R_BREED, pc: s.kozijn ?? WIT }]] }));
  platdak(M, api, r, z1, { dak: s.dak, rand: .1, col: s.rand ?? WIT, over: .25, dik: .24 });
  if (s.op) { const [a, c, d, col] = s.op; prism(M, T.R(a, -b + .9, c, b - .9), z1, z1 + d, L.PLAIN, col, { cap: L.FLATROOF, cc: [176, 178, 176] }); }
  if (!far) { if (s.zon) for (let k = 0; k < s.zon; k++) { const q = T.R(u0 + 2 + k * 1.75, -1, u0 + 3.6 + k * 1.75, 1.2); M.poly([[...q[0], z1 + .15], [...q[1], z1 + .15], [...q[2], z1 + .55], [...q[3], z1 + .55]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.ZONPANEEL, [90, 104, 130]); } if (s.plat) { const e = p0 < 0 ? [T(u0, b), T(-h, b), T(-h, -b), T(u0, -b)] : [T(u1, -b), T(h, -b), T(h, b), T(u1, b)]; hek(M, e, z0, 1, 'glas', [176, 182, 184]); } if (s.vlot) { const [a, c] = s.vlot; plaat(M, T.R(a, -b - 3.2, c, -b), WL + .1, WL + .4, L.PLAIN, [156, 126, 92]); const [X, Y] = T((a + c) / 2, -b - 1.8); M.box(X, Y, WL + .4, .8, .5, .72, L.PLAIN, [178, 170, 154], { rot: T.rot }); } } }; }

const DAK = (c) => [L.FLATROOF, c], HOUT = { muur: [L.RABAT, [150, 122, 92]] }, l = (id, x, z, build) => ({ id: `d4-boot-${id}`, soort: 'woonboot', at: [x, -z], far: 'both', build });
export default [
  l(1, 1018.5, 155.2, schip(1018.5, -155.2, { l: 21, b: 4.9, romp: [44, 46, 48], rand: [120, 88, 56], dek: [104, 82, 62], luik: { u: [-4.5, 3.6], col: [84, 72, 62], zij: [96, 78, 60] }, stuur: { u: [4.8, 7.4], col: [120, 84, 54], dak: [170, 90, 62] }, mast: [[-4.9, 14]] })),
  l(3, 1083, 169.6, schip(1083, -169.6, { l: 29, b: 6.1, romp: [58, 60, 66], rand: WIT, dek: [150, 92, 80], luik: { u: [-9.4, 1.4], col: [58, 66, 68] }, stuur: { u: [2.6, 6.2], col: WIT, dak: [198, 200, 198] } })),
  l(4, 1115.8, 178.2, schip(1115.8, -178.2, { l: 24.5, b: 4.9, romp: [104, 40, 38], rand: [128, 60, 56], dek: [118, 66, 62], luik: { u: [-4.6, 6], col: [168, 164, 158] }, stuur: { u: [6.8, 9.2], col: [236, 232, 214], dak: [240, 238, 222] } })),
  l(5, 1146.4, 185.8, schip(1146.4, -185.8, { l: 27, b: 5.6, romp: [226, 230, 232], rand: [120, 162, 180], dek: [168, 186, 190], luik: { u: [-5.2, 1.4], col: [206, 206, 200], zij: [226, 226, 220] }, stuur: { u: [3.4, 7.2], col: [226, 228, 226] } })),
  l(6, 1178.6, 193.4, ark(1178.6, -193.4, { l: 22.6, b: 6.2, h: 2.85, muur: { muur: [L.RABAT, [146, 150, 152]] }, dak: DAK([156, 164, 168]), plat: [-6.6, 0], vlot: [2, 7.5] })),
  l(7, 1204, 199, ark(1204, -199, { l: 16.2, b: 5.9, h: 2.85, muur: { muur: [L.PLAIN, [120, 124, 126]] }, dak: DAK([150, 156, 160]), zon: 5, kozijn: [70, 72, 74] })),
  l(9, 1251.6, 210.6, ark(1251.6, -210.6, { l: 21.8, b: 7.4, h: 3, muur: { muur: [L.PLAIN, [224, 224, 218]] }, dak: DAK([214, 212, 204]), zon: 9, op: [5, 10, .5, [206, 190, 160]], vlot: [-1, 6] })),
  l(10, 1277.2, 216.6, ark(1277.2, -216.6, { l: 21.6, b: 6.9, h: 2.9, muur: HOUT, dak: DAK([92, 96, 100]), rand: [84, 86, 88], kozijn: [70, 72, 74], vlot: [-3.5, 2.5] })),
  l(11, 1302.4, 222.6, ark(1302.4, -222.6, { l: 19.4, b: 6.6, h: 2.9, muur: { muur: [L.PLAIN, [230, 226, 212]] }, dak: DAK([224, 216, 198]), plat: [0.1, 2.3] })),
];

