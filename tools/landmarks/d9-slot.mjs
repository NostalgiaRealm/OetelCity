// De Haverleij, Slot Haverleij: the square walled estate in the middle (plan by Rob Krier with other architects, 2003-2007). Measured: outlines, heights, passages (3D model), place of the steel gate (aerial photo). After photographs (urbanplan.nl, the
// developer's project page, a walker's blog): brown brick, buttresses under a light band on the south-east side, main gate with the steel arch, its red and white panels and round windows, tall windows of the gate blocks, light fronts of the oval court,
// crenellated entrance of the school. The other two gates and the corner blocks: heights measured, windows after the main gate.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, P, ids, kans, kasteel, wall, flat, slab, plane, plaat, beer, hek, balk, bar, los, cone, ngon, prism, N0 } from './d9-kit.mjs';
const C = [-3335, 4400], E1 = [.6494, .7604], E2 = [-.7604, .6494], WIT = [240, 238, 232], STEEN = [214, 204, 186], ZWART = [66, 68, 72], ROOD = [186, 48, 44], sg = Math.sign;
const BRUIN = [[146, 118, 108], [126, 108, 104], [156, 112, 98], [140, 116, 106]];
/** Outward direction of the side of the square on which a building stands. */
const zijde = (b) => { const x = b.x - C[0], y = b.y - C[1], a = x * E1[0] + y * E1[1], c = x * E2[0] + y * E2[1]; return abs(a) > abs(c) ? E1.map((v) => v * sg(a)) : E2.map((v) => v * sg(c)); };
const raam = (i, u, z, w, h, o) => z > max(i.vrij, i.g) - .02 && z + h < i.top - .2 && u - w / 2 > .12 && u + w / 2 < i.W - .12 ? [{ u, z, w, h, pc: WIT, d: .15, ...o }] : [];
const DAK = [L.GRIND, [150, 146, 140]], KOZIJN = [L.PLAIN, [206, 198, 186]];

// ---- houses in the wall
const MUURHUIS = ids(`278225 209142 278411 258305 258306 218755 228450 228451 219073 272377 208943 218756 238429 241044 218622 268136 248124 278116 228339 211573 228340 258175 268137 218623 280878 248125 228341 278117
 258176 260962 268138 248030 221461 218506 277997 218507 208759 258050 241090 218508 248055 218547 258250 258085 278029 218548 278030 218549 248056 248057 228269 268055 208781 236131 248018 248019 238396 258031 258032 218555
 258090 251100 258091 248061 278039 268063 278104 209083 278349 278348 206853 228591 218883 238540 258453 208873 208874 208872 218636 258195 228358 208771 249683 238234 258353 258352 228496 238470 228495 268292 228494`);
const ZB = 10.1, zo = (b) => { const a = zijde(b); return a[0] * E2[0] + a[1] * E2[1] < -.9; };
const kleur = (b) => BRUIN[floor(kans(b.x, b.y, 3) * 4)], DEUR = [[52, 92, 148], [150, 44, 42], [232, 232, 226], [58, 74, 66]];
const huis = {
  id: 'slot', c: C, ids: MUURHUIS, as: zijde, soffiet: KOZIJN, rand: { h: .16, d: .06, col: STEEN }, dak: () => DAK,
  muur: (i) => zo(i.b) && i.edge && i.W < 1.2 && i.kant !== 'in' ? null : [L.BRICK, i.kant === 'uit' && zo(i.b) ? [128, 106, 100] : i.kant === 'uit' ? BRUIN[0] : kleur(i.b)],
  gat: (i) => {
    const B = i.W, v = i.b.ground, r = (...a) => raam(i, ...a); if (B < 1.4) return [];
    if (i.kant === 'uit' && zo(i.b) && i.edge) return [...r(B / 2, max(v, i.g) + .1, B - .7, 3.4, { p: L.R_PUI, pc: ZWART, d: .35 }), ...r(B / 2, 8.35, B - .8, 1.45, { p: L.R_DRIE }), ...[11.2, 14.3].flatMap((z) => [-1.15, 0, 1.15].flatMap((k) => r(B / 2 + k, z, .7, 1.55, { p: L.R_SMAL })))];
    if (i.kant === 'uit') return [...r(B * .5, i.low + .12, min(3.2, B - .8), 2.3, { p: L.R_DRIE }), ...[1, 2, 3].flatMap((k) => (B > 3.4 ? [.27, .73] : [.5]).flatMap((t) => r(t * B, v + k * 3.05 + .55, B > 3.4 ? 1.5 : 1.2, 1.7, { p: L.R_TWEE })))];
    if (i.kant === 'zij') return B > 4 && i.edge ? [1, 2].flatMap((k) => r(B * .4, v + k * 3.05 + .8, .9, 1.4, { p: L.R_ENKEL })) : [];
    const s = max(v, i.g), n = max(1, round(B / 1.75)), q = B / n, dn = floor(kans(i.b.x, i.b.y, 5) * n); return Array.from({ length: n }, (_, j) => (j + .5) * q).flatMap((u, j) => [...(j === dn ? r(u, s + .05, 1.02, 2.75, { p: L.D_RAAM, pc: DEUR[floor(kans(i.b.x, i.b.y, 6) * 4)] }) : r(u, s + .45, 1.1, 2.25, { p: L.R_ROEDEN })), ...[1, 2].flatMap((k) => r(u, s + k * 3.05 + .45, 1.1, 2.05, { p: L.R_ROEDEN }))]);
  },
  na(M, pl, i) {
    if (!i.edge) { if (i.kant === 'uit' && i.low < i.b.ground + 8.4 && i.W > 2) hek(M, pl, 0, i.W, i.low + .05, 3.4, [96, 100, 102], { zij: 0, p: .4, h: .95 }); return; }
    if (i.kant === 'uit' && zo(i.b) && i.W > 3) {
      const u = i.W + .25, k = [128, 106, 100]; beer(M, pl, u, .5, i.g - .5, ZB, 1.05, .26, k); slab(M, pl, -.05, i.W + .5, ZB - .1, ZB + .12, .3, STEEN); for (const x of i.top > 15 ? [u, i.W * .75, i.W * .5, i.W * .25, 0] : [u]) slab(M, pl, x - .17, x + .17, ZB + .12, i.top + .5, .2, k, L.BRICK, { back: -.12 }); return; }
    if (i.kant === 'in' && i.vrij < i.b.ground + 3 && i.W > 3.5) { const s = max(i.b.ground, i.g), t = kans(i.b.x, i.b.y, 8); if (t < .45) for (let z = s + .5; z < i.top - .6; z += .62) for (const [a, c] of tussen(huis.gat(i), i.W, z, .07)) flat(M, pl, [[a, z], [c, z], [c, z + .07], [a, z + .07]], .015, L.PLAIN, STEEN, { shade: 1 }); else slab(M, pl, 0, i.W, s + 3.05, s + 3.2, .06, STEEN); }
    if (i.kant === 'uit' && i.W > 2) slab(M, pl, 0, i.W, i.b.ground + 3.1, i.b.ground + 3.24, .05, STEEN);
  },
};
/** Free pieces of a wall at height z between its openings (light courses do not run over windows). */
function tussen(gaten, W, z, h) { const g = gaten.filter((o) => o.z < z + h && o.z + o.h > z).map((o) => [o.u - o.w / 2, o.u + o.w / 2]).sort((a, c) => a[0] - c[0]), out = []; let a = 0; for (const [p, q] of [...g, [W, W]]) { if (p - a > .15) out.push([a, p]); a = max(a, q); } return out; }

// ---- apartment blocks at the gates and corners
const HOOFD = ids('248881 258912'), BLOK = [...HOOFD, ...ids('228321 248060 242519 262513 247911 228765 280928 208788')], ROSE = [148, 120, 110];
const NO = ids('228321 248060'), noord = (i) => NO.includes(i.id), voor = (i) => noord(i) && i.edge && i.W > 3.6 && i.top > i.b.ground + 21 && i.n[0] * E1[0] + i.n[1] * E1[1] > .8;
const blok = {
  id: 'slotblok', c: C, ids: BLOK, as: zijde, soffiet: KOZIJN, rand: { h: .2, d: .1, col: STEEN }, dak: () => DAK, poort: (b) => HOOFD.includes(b.id.slice(-6)) ? 7.55 : b.ground < 4 ? 5.6 : 2.9, // the streets inside lie 2.5 m higher than the land outside
  muur: (i) => [L.BRICK, noord(i) ? [146, 78, 70] : i.top < i.b.ground + 7.2 ? [158, 128, 116] : ROSE],
  gat: (i) => {
    const B = i.W, v = i.b.ground, r = (...a) => raam(i, ...a), hoofd = HOOFD.includes(i.id); if (B < 1.15) return [];
    if (hoofd && i.top < v + 11.6 && i.low > v + 5) return r(B / 2, v + 9.1, .9, .9, { k: 'cirkel', p: L.PLAIN, pc: [44, 48, 52], d: .3 }); // pier of the gate: round window over the side passage
    if (i.low < v + 1 && i.top < v + 7.2) return B > 3 ? Array.from({ length: floor(B / 3.1) }, (_, j, a) => (j + .5) * B / floor(B / 3.1)).flatMap((u) => r(u, max(i.g, v) + 1.5, 1.7, 1.6, { p: L.R_ROEDEN, pc: ZWART })) : [];
    if (voor(i)) { const n = max(2, round(B / 2.1)), q = B / n; return [0, 1, 2, 3, 4, 5, 6].flatMap((k) => Array.from({ length: n }, (_, j) => (j + .5) * q).flatMap((u) => k === 0 ? r(u, v + 1.6, .8, .8, { p: L.R_KLEIN }) : k === 6 ? r(u, i.top - 2.5, q - .5, 1.9, { p: L.R_TWEE }) : r(u, v + .4 + k * 3.05, q - .55, 2.35, { p: L.R_PUI, pc: ZWART, d: 1.3, vak: k !== 5 }))); }
    const H = i.top - v, st = 2.92, z0 = v + (hoofd ? 5.5 : H % st > 2.3 ? 0 : H % st), n = max(1, round(B / 2)), q = B / n, o = [], bocht = !i.edge && i.low < v + 6 && B > 3 && hoofd;
    if (B > 2.1 && B < 3.4 && i.edge && i.kant !== 'in') { for (let z = z0; z < i.top - 2.4; z += st) o.push(...r(B / 2, z + .25, B - .9, 2.2, { p: L.R_PUI, pc: ZWART, d: 1, loggia: 1 })); return o; }
    for (let j = 0; j < n; j++) { const u = (j + .5) * q; if (bocht) { o.push(...r(u, z0 + .35, min(1.5, q - .5), 1.5, { p: L.R_TWEE }), ...r(u, z0 + 3, min(1.6, q - .4), 2.4, { p: L.R_ROEDEN }), ...r(u, z0 + 5.46, min(1.6, q - .4), 2.4, { p: L.R_ROEDEN }), ...r(u, z0 + 2 * st + 2.95, min(1.5, q - .5), 1.35, { p: L.R_TWEE })); continue; }
      for (let z = z0; z < i.top - 2.2; z += st) o.push(...r(u, z + .45, min(1.45, q - .45), 1.9, { p: q > 1.7 ? L.R_TWEE : L.R_ENKEL })); }
    return o;
  },
  na(M, pl, i) {
    const v = i.b.ground; if (!i.edge && i.low < v + 6 && i.W > 3) for (const z of [v + 8.35, v + 14.2]) slab(M, pl, 0, i.W, z - .07, z + .07, .05, STEEN);
    if (!i.edge) return; if (i.top > v + 12 && !noord(i)) { const n = round((i.top - v) / 2.92); for (let k = 2; k < n; k += 2) { const z = i.top - k * 2.92; if (z > i.vrij + 1) for (const [a, c] of tussen(blok.gat(i), i.W, z - .07, .14)) slab(M, pl, a, c, z - .07, z + .07, .05, STEEN); } }
    if (noord(i) && i.W > 1) for (let z = max(i.vrij, i.g) + 1; z < i.top - .6; z += 1.52) for (const [a, c] of tussen(blok.gat(i), i.W, z, .34)) slab(M, pl, a, c, z, z + .34, .02, [190, 148, 124], L.BRICK);
    for (const o of blok.gat(i)) if (o.vak) { const a = o.u - o.w / 2, c = o.u + o.w / 2, lo = o.z + .02, hi = lo + .92, h = (lo + hi) / 2; for (const [p, k] of [[[[a, lo], [o.u, h], [a, hi]], ZWART], [[[c, lo], [c, hi], [o.u, h]], ZWART], [[[a, lo], [c, lo], [o.u, h]], WIT], [[[a, hi], [o.u, h], [c, hi]], WIT]]) flat(M, pl, p, -.06, L.PLAIN, k, { shade: 1 }); }
    for (const o of blok.gat(i)) if (o.loggia) hek(M, pl, o.u - o.w / 2, o.u + o.w / 2, o.z, -.08, [90, 94, 96], { zij: 0, p: .2, w: .025, h: 1 });
  },
};
blok.extra = { 258912: { naam: 'Slot Haverleij', soort: 'gebouw' } };

// ---- oval court: the fronts that look at its middle have two storeys in light stone round tall white windows
const OV = [-3403.5, 4371.8], OVAAL = ids('208991 228497 238473 248278 218493 228500 238475 238140 257956 222922 268233 280925 218884 248365');
const ovaal = {
  id: 'ovaal', c: OV, ids: OVAAL, as: (b) => [b.x - OV[0], b.y - OV[1]], soffiet: KOZIJN, rand: { h: .16, d: .06, col: STEEN }, dak: () => DAK, muur: () => [L.BRICK, [146, 118, 110]],
  gat: (i) => { const B = i.W, v = max(i.b.ground, i.g), r = (...a) => raam(i, ...a); if (B < .9) return []; const n = max(1, round(B / 1.45)), q = B / n, w = min(1.05, q - .28);
    return Array.from({ length: n }, (_, j) => (j + .5) * q).flatMap((u, j) => i.kant === 'in' ? [...r(u, v + .06, w, 2.55, { p: j % 3 === 1 ? L.D_RAAM : L.R_FRANS }), ...r(u, v + 3.15, w, 2.35, { p: L.R_ROEDEN }), ...r(u, v + 6.9, w * .9, 1.45, { p: L.R_ROEDEN })] : i.kant === 'zij' && B < 6 ? [] : [0, 1, 2].flatMap((k) => r(u, v + k * 3.05 + .55, w, 1.9, { p: L.R_ROEDEN }))); },
  na(M, pl, i) { if (i.kant !== 'in' || !i.edge || i.W < .9) return; const v = max(i.b.ground, i.g), g = ovaal.gat(i), a = .04; for (const [z0, z1] of [[v, v + .06], [v + 2.61, v + 3.15], [v + 5.5, v + 5.85]]) slab(M, pl, 0, i.W, z0, z1, a, [226, 218, 200]); let u = 0; for (const o of [...g.filter((k) => k.z < v + 1), { u: i.W, w: 0 }]) { const e = o.u - o.w / 2; if (e - u > .03) slab(M, pl, u, e, v, v + 5.6, a, [226, 218, 200]); u = o.u + o.w / 2; } bar(M, pl.P(.06, v, .1), pl.P(.06, i.top - .3, .1), .09, WIT); },
};

// ---- primary school on the square
const school = {
  id: 'slotschool', c: [-3300, 4395], ids: ['242518'], as: () => [-.785, .62], soffiet: KOZIJN, rand: { h: .2, d: .08, col: STEEN }, dak: () => DAK, muur: () => [L.BRICK, [140, 104, 96]],
  gat: (i) => { const B = i.W, r = (...a) => raam(i, ...a), n = max(1, floor(B / 2.05)), poort = i.top > 16 && i.kant === 'uit'; if (B < 1.6) return []; if (poort) return [...r(B / 2, 5.05, 3, 5, { p: L.K_PUI, d: .4 }), ...[-3.75, -2.25, -.75, .75, 2.25, 3.75].flatMap((k) => r(B / 2 + k, 12.2, .95, 2.4, { p: L.R_ROEDEN }))]; return Array.from({ length: n }, (_, j) => (j + .5) * B / n).flatMap((u) => [5.9, 9.4, 12.6].flatMap((z) => r(u, z, 1.15, 1.75, { p: L.R_ROEDEN }))); },
  na(M, pl, i) { if (!i.edge || i.W < 2) return; const poort = i.top > 16 && i.kant === 'uit'; if (poort) { for (let k = 0; k < 7; k++) slab(M, pl, k * i.W / 6.45, k * i.W / 6.45 + .95, i.top, i.top + .95, .06, [140, 104, 96], L.BRICK, { back: -.5 }); for (let k = 0; k < 6; k++) { const u = i.W * .08 + k * i.W * .168; balk(M, pl.P(u, 13.9, .05), pl.P(u, 18.2, 1.9), .07, .07, WIT); } } else for (const z of [8.75, 12.1]) if (z < i.top - 1 && z > i.vrij) slab(M, pl, 0, i.W, z, z + .14, .05, STEEN); },
};
school.extra = { 242518: { naam: 'Basisschool Haverleij', soort: 'school' } };

// ---- steel gate between the two main blocks: four fields with an arch, crosses, pinnacles and red and white panels, in front of and behind a walkway of 2.4 m
function stalen(M, api) {
  const A = [-3455.38, 4329], B = [-3448.87, 4323.84], pl = plane(A, B), W = pl.W, q = W / 4, z0 = 9.35, d1 = -2.4;
  if (api.far) { for (const [a, b] of [[A, B], [B, A]]) { const p = plane(a, b); flat(M, p, [[0, z0], [W, z0], [W, 13.35], [0, 13.35]], a === A ? 0 : 2.4, L.PLAIN, [96, 106, 110]); } return; }
  plaat(M, [pl.P(0, 0, .1), pl.P(W, 0, .1), pl.P(W, 0, d1 - .1), pl.P(0, 0, d1 - .1)].map((p) => [p[0], p[1]]), z0, z0 + .3, ZWART, L.PLAIN, { bov: [150, 146, 140] }); plaat(M, [pl.P(0, 0, .15), pl.P(W, 0, .15), pl.P(W, 0, d1 - .15), pl.P(0, 0, d1 - .15)].map((p) => [p[0], p[1]]), 13.3, 13.42, [84, 90, 94], L.PLAIN, {});
  const boog = (u) => 10.75 + 1.3 * Math.sqrt(max(0, 1 - ((u - W / 2) / (W / 2 + .15)) ** 2));
  for (const [a, b, d] of [[A, B, 0], [B, A, -d1]]) {
    const p = plane(a, b), D = d; for (let k = 0; k <= 4; k++) { const u = min(W - .08, max(.08, k * q)); slab(M, p, u - .08, u + .08, z0 - .15, 13.5, D + .12, ZWART, L.PLAIN, { back: D - .05 }); M.frustum(...p.P(u, 0, D + .03).slice(0, 2), 13.5, .09, 14.6, .005, 5, L.PLAIN, ZWART, { cap: false }); }
    for (const z of [z0 + .3, 10.75, 12.15, 13.3]) slab(M, p, 0, W, z - .05, z + .06, D + .09, ZWART, L.PLAIN, { back: D - .03 });
    for (let k = 0; k < 4; k++) { // white panel with a red hourglass
      const u0 = k * q + .1, u1 = u0 + q - .2, lo = z0 + .38, hi = 10.68, m = (u0 + u1) / 2, h = (lo + hi) / 2; for (const [r, c] of [[[[u0, lo], [m, h], [u0, hi]], WIT], [[[u1, lo], [u1, hi], [m, h]], WIT], [[[u0, lo], [u1, lo], [m, h]], ROOD], [[[u0, hi], [m, h], [u1, hi]], ROOD]]) flat(M, p, r, D + .04, L.PLAIN, c, { shade: 1 });
      balk(M, p.P(u0, 12.24, D + .05), p.P(u1, 13.22, D + .05), .04, .04, ZWART); balk(M, p.P(u0, 13.22, D + .05), p.P(u1, 12.24, D + .05), .04, .04, ZWART); flat(M, p, [[u0, 12.2], [u1, 12.2], [u1, 13.25], [u0, 13.25]], D, L.PLAIN, [104, 114, 118], { shade: 1 }); }
    for (let k = 0; k < 14; k++) { const a0 = k * W / 14, a1 = a0 + W / 14, y0 = boog(a0), y1 = boog(a1); flat(M, p, [[a0, y0], [a1, y1], [a1, 12.15], [a0, 12.15]], D, L.PLAIN, [98, 108, 112], { shade: 1 }); balk(M, p.P(a0, y0, D + .05), p.P(a1, y1, D + .05), .1, .1, ZWART); }
  }
  // small bridge with the same panel over each side passage in the piers
  for (const u0 of [-2.75, W + .75]) for (const [p, a, d] of [[pl, u0, -.05], [plane(B, A), W - u0 - 2, 2.35]]) { const lo = 7.75, hi = 8.55, m = a + 1, h = (lo + hi) / 2; slab(M, p, a, a + 2, 7.3, lo, d, [226, 224, 216], L.PLAIN, { back: d - .2 }); for (const [r, c] of [[[[a, lo], [m, h], [a, hi]], WIT], [[[a + 2, lo], [a + 2, hi], [m, h]], WIT], [[[a, lo], [a + 2, lo], [m, h]], ROOD], [[[a, hi], [m, h], [a + 2, hi]], ROOD]]) flat(M, p, r, d, L.PLAIN, c, { shade: 1 }); }
  // tall pinnacles on the brick piers, lamps on the front, small red and white bridge over each side passage
  for (const [[x, y], s] of [[A, -1], [B, 1], [[-3450.59, 4333.07], -1], [[-3444, 4327.84], 1]]) { const c = [x + s * .32 * (B[0] - A[0]) / W - pl.n[0] * .1, y + s * .32 * (B[1] - A[1]) / W - pl.n[1] * .1]; cone(M, ngon(...c, .26, 6, 0), 13.4, [...c, 15.3], L.PLAIN, ZWART); }
  for (const u of [.35, W - .35]) { balk(M, pl.P(u, 9.3, .1), pl.P(u, 9.3, .75), .05, .05, ZWART); M.frustum(...pl.P(u, 0, .75).slice(0, 2), 8.75, .26, 9.25, .1, 8, L.PLAIN, [150, 156, 160], {}); }
}
/** Dark lattice bridge between the two towers of the north-east gate (photograph; place between the measured walls, height from the photo). */
function rooster(M, api) {
  const A = [-3236.77, 4502.1], B = [-3242.18, 4506.4]; if (api.far) return; const pl = plane(A, B), W = pl.W, r = [[0, .1], [W, .1], [W, -1.5], [0, -1.5]].map(([u, d]) => pl.P(u, 0, d).slice(0, 2)); plaat(M, r, 9.6, 9.8, ZWART, L.PLAIN, { bov: [150, 146, 140] });
  for (const p of [pl, plane(B, A)]) { const D = p === pl ? .05 : 1.55; for (const z of [9.75, 11.05]) balk(M, p.P(0, z, D), p.P(W, z, D), .12, .14, ZWART); for (let k = 0; k < 6; k++) { const a = k * W / 6, c = a + W / 6; balk(M, p.P(a, 9.8, D), p.P(c, 11, D), .05, .05, ZWART); balk(M, p.P(a, 11, D), p.P(c, 9.8, D), .05, .05, ZWART); bar(M, p.P(a, 9.75, D), p.P(a, 11.05, D), .09, ZWART); } }
}
void P; void PI; void cos; void sin; void hypot; void abs; void wall; void prism; void N0;
export default [...kasteel(huis), ...kasteel(blok), ...kasteel(ovaal), ...kasteel(school), { id: 'd9-slotpoort', at: [-3452, 4326.5], build: stalen }, { id: 'd9-slotpoort-noord', at: [-3239.5, 4504], build: rooster }];
