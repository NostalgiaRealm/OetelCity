// De Haverleij, castle Leliënhuyze (Sjoerd Soeters, 2005). Outlines, heights, gallery and passages: measured (3D model). Materials, windows, turrets, slate boxes, colonnade and bridge: after photographs (urbanplan.nl, the developer's project
// page, Wikimedia Commons), number and place of the windows roughly. Pale stones in the brickwork: placed by chance, as the masons did.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, ids, kans, rij, kolom, mantel, kasteel, wall, flat, slab, vlak, plane, los, balk, prism, zuil, koker, cone, ngon, balkon, hek, vaantje, N0, roof, run } from './d9-kit.mjs';
import { OPEN } from './d9-open.mjs';
const C = [-3859, 4348], STEEN = [160, 98, 76], BLEEK = [222, 196, 160], ROOD = [176, 70, 46], WIT = [234, 232, 224], LEI = [98, 100, 112], GROEN = [46, 80, 64], ZINK = [170, 178, 184], RAND = [196, 194, 188];
const VILLA = ids('209737 209775 209804 209805 219572 219573 219574 219647 219648 220256 229374 229404 239270 239887 239888 249125 249172 249173 259158 269108 279116 279117');
const RING = ids('209354 209806 209807 209808 209809 209810 209811 219199 226978 228884 229405 229406 239271 239272 239273 239990 248649 248650 248651 268642 269109 269753 276632 278619 278620 279118 279812');
// the court lies on top of the garage, 2.8 m above the alleys (laser: 6.0 against 3.2 m NAP): gallery, doors and windows of the court fronts count from there
const HOF = 6;
// corner passages: the register leaves a triangle open on the court side that ends 0.8 m from the alley; the map has stairs through it, so a way of 1.5 m wide is cut through the point (width invented)
// [point of the triangle, direction to the alley, houses, length of the way on the side of each house, side]
const ZT = HOF + 2.6, HB = .75, HOEK = [[[-3888.9, 4346.2], [-1, 0], ['209807', '209808'], [1.55, 1.55], [-1, 1]], [[-3859.8, 4316.4], [0, -1], ['239273', '269109'], [1.55, 1.55], [1, -1]], [[-3830, 4345.6], [1, 0], ['248650', '248651'], [1.45, .8], [-1, 1]]];
const langs = (h, p) => [(p[0] - h[0][0]) * h[1][0] + (p[1] - h[0][1]) * h[1][1], (p[0] - h[0][0]) * -h[1][1] + (p[1] - h[0][1]) * h[1][0]]; // [along the way, beside it]
const terug = (h, a, d) => [h[0][0] + h[1][0] * a - h[1][1] * d, h[0][1] + h[1][1] * a + h[1][0] * d];
function knip(i, p) {
  const h = HOEK.find((h) => h[2].includes(i.id)); if (!h) return null; const z0 = min(...p.map((q) => q[1])), top = max(...p.map((q) => q[1])); if (z0 > ZT - .5) return null;
  const A = langs(h, i.A), B = langs(h, i.B); let a = 0, b = 1; for (const [k, lo, hi] of [[0, -1.2, 2.3], [1, -HB, HB]]) { const d = B[k] - A[k]; if (abs(d) < 1e-6) { if (A[k] < lo || A[k] > hi) return null; continue; } const t0 = (lo - A[k]) / d, t1 = (hi - A[k]) / d; a = max(a, min(t0, t1)); b = min(b, max(t0, t1)); }
  const W = i.W, u0 = a * W < .06 ? 0 : a * W, u1 = b * W > W - .06 ? W : b * W; if (u1 - u0 < .04) return null;
  if (top < ZT + .06) return u0 === 0 && u1 === W ? [] : u0 === 0 ? [[u1, z0], [W, z0], [W, top], [u1, top]] : [[0, z0], [u0, z0], [u0, top], [0, top]];
  const boven = p.filter((q) => q[1] > ZT + .06).sort((q, r) => r[0] - q[0]); return [...(u0 > 0 ? [[0, z0], [u0, z0]] : []), [u0, ZT], [u1, ZT], ...(u1 < W ? [[u1, z0], [W, z0]] : []), ...boven];
}
/** Brick sides and ceiling of the way through the corner, half for each house. */
function hoekweg(M, api, b) {
  const h = HOEK.find((h) => h[2].includes(b.id.slice(-6))); if (!h) return; const k = h[2].indexOf(b.id.slice(-6)), s = h[4][k], lang = h[3][k], q = [terug(h, -HB - .02, s * HB), terug(h, lang, s * HB)], a = s > 0 ? q : [q[1], q[0]];
  for (const [e, f] of [a, [a[1], a[0]]]) wall(M, e, f, b.ground - .3, ZT, { layer: L.BRICK, col: STEEN }); const c = [terug(h, -HB, 0), terug(h, lang, 0), terug(h, lang, s * HB), terug(h, -HB, s * HB)].map((p) => [p[0], p[1], ZT - .01]); for (const r of [c, [...c].reverse()]) los(M, r, N0, L.PLAIN, [206, 202, 194], { shade: .72 });
}
const hoekOpen = Object.fromEntries(HOEK.flatMap((h) => h[2].map((id, k) => [id, { open: [...OPEN[id], [terug(h, -HB, 0), terug(h, h[3][k] + .1, 0), terug(h, h[3][k] + .1, h[4][k] * HB), terug(h, -HB, h[4][k] * HB)]] }])));
const veld = (M, pl, u0, u1, z0, z1, c, d = .02, layer = L.PLAIN) => flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, c, { shade: 1 });
/** Pale stones between the red ones, kept away from the openings. */
const stenen = (M, pl, i, us, gaten = []) => { const H = i.top - i.vrij, n = floor(i.W * H / 9); for (let k = 0; k < n; k++) { const a = kans(i.x, i.y, k), b = kans(i.y, i.x, k + 50), w = .28 + .5 * kans(k, i.x, 3), u = .4 + a * (i.W - .8), z = i.vrij + .5 + b * (H - 1.2); if (us.some((v) => abs(v - u) < .95) || u + w / 2 > i.W - .1 || (i.vol && !i.vol(u, w, z, z + .3)) || gaten.some((g) => abs(g.u - u) < (w + g.w) / 2 + .1 && z < g.z + g.h + .2 && z + .3 > g.z - .15)) continue; veld(M, pl, u - w / 2, u + w / 2, z, z + .13 + .12 * a, BLEEK, .012); } };
const stroken = (W) => W > 8 ? [.19, .5, .81].map((t) => t * W) : W > 5.2 ? [.27 * W, .73 * W] : W > 1.7 ? [W / 2] : [];
const raamstrook = (i, us, w = 1.05) => { const t = i.top - i.vl, z = [[.12, 2.25, { p: L.R_FRANS }], [3.25, 1.75, { p: L.R_ENKEL }]]; for (let k = 6.35; k < t - 3; k += 3) z.push([k, 1.25, { p: L.R_ENKEL }]); z.push([t - 1.5, .95, { p: L.R_KLEIN, d: .12 }]); return kolom(i, us, w, z, { pc: ROOD, d: .2 }); };
/** Parapet with openings above the windows, pale caps. */
const kantelen = (M, pl, i, us, h = .5) => { if (i.top < i.vl + 5 || i.W < 1.2) return; const e = [0, ...us.flatMap((u) => [u - .6, u + .6]), i.W]; for (let k = 0; k < e.length; k += 2) if (e[k + 1] - e[k] > .3) { slab(M, pl, e[k], e[k + 1], i.top - .05, i.top + h, .015, STEEN, L.BRICK, { back: -.26 }); slab(M, pl, e[k] - .04, e[k + 1] + .04, i.top + h, i.top + h + .09, .06, RAND, L.PLAIN, { back: -.32 }); } };
const isRing = new Set(RING);
const S = {
  id: 'lelie', c: C, naast: { z: ZT, layer: L.BRICK, col: STEEN }, knip, extra: hoekOpen, los: (M, api, b) => hoekweg(M, api, b), ids: [...VILLA, ...RING, '222955', '234380', '264760', '274708', '248602', '278571'], soffiet: [L.PLAIN, [206, 202, 194]], rand: null,
  poort: (b) => isRing.has(b.id.slice(-6)) ? HOF + 2.6 - b.ground : 3.4, laag: (b) => isRing.has(b.id.slice(-6)),
  muur: (i) => { if (isRing.has(i.id) && i.kant === 'in') i.vl = HOF; return isRing.has(i.id) && !i.edge && i.kant === 'in' && i.top < i.vl + 2.8 ? [L.PLAIN, [214, 220, 216]] : [L.BRICK, STEEN]; },
  dak: () => [L.FLATROOF, [128, 124, 116]],
  gat: (i) => {
    const ring = isRing.has(i.id); if (ring && !i.edge && i.kant !== 'in' && i.low < i.vl + .5) return []; /* side walls of the passages */ if (ring && !i.edge && i.top < i.vl + 2.8) return i.W < 1.6 ? [] : [{ u: .75, z: i.vl + .05, w: .95, h: 2.2, p: L.D_GLAS, pc: [236, 236, 230], d: .06 }, ...(i.W > 3 ? [{ u: 1.4 + (i.W - 1.6) / 2, z: i.vl + .12, w: i.W - 2, h: 2.1, p: L.R_PUI, pc: [236, 236, 230], d: .06 }] : [])];
    if (ring && i.kant === 'in' && i.edge) { const z = i.vl + 2.85, n = max(1, round(i.W / 1.55)); return [...(i.low < i.vl + 1 && i.W > 3.4 ? [{ u: i.W * .2, z: i.vl + .05, w: .95, h: 2.2, p: L.D_GLAS, pc: [236, 236, 230], d: .14 }, { u: i.W * .62, z: i.vl + .55, w: min(1.9, i.W * .3), h: 1.65, p: L.R_FRANS2, pc: ROOD, d: .16 }] : []), ...(i.W > 4 ? [{ u: i.W * .28, z, w: 1.5, h: 2.25, p: L.R_FRANS2, pc: ROOD, d: .16 }, { u: i.W * .66, z: z + .95, w: .55, h: .6, p: L.R_KLEIN, pc: ROOD }, { u: i.W * .88, z: z + .95, w: .55, h: .6, p: L.R_KLEIN, pc: ROOD }] : []), ...(z + 4.2 < i.top - 1.8 ? rij(i, z + 3.1, { w: .6, h: 1.1, stap: 2.4, p: L.R_SMAL, pc: ROOD }) : []), ...Array.from({ length: n }, (_, j) => ({ u: (j + .5) * i.W / n, z: i.top - 1.6, w: .55, h: 1.15, p: L.R_SMAL, pc: ROOD, d: .14 }))]; }
    if (i.kant === 'zij' && ring) return kolom(i, i.W > 3 ? [i.W / 2] : [], .9, [[3.3, 1.5, { p: L.R_ENKEL }], [6.4, 1.2, { p: L.R_ENKEL }], [i.top - i.vl - 1.5, .95, { p: L.R_KLEIN }]], { pc: ROOD });
    return raamstrook(i, stroken(i.W));
  },
  na(M, pl, i, api) {
    const ring = isRing.has(i.id); if (!i.edge) return; if (ring && i.kant === 'in' && i.top > i.vl + 5) {
      if (i.low > i.vl + 2) slab(M, pl, 0, i.W, i.low - .02, i.low + .26, .03, WIT); const n = i.low > i.vl + 2 ? max(1, round(i.W / 2.05)) : 0; for (let k = 0; k < n; k++) { const p = pl.P((k + .5) * i.W / n, 0, -.18); if (api.H(p[0], p[1]) < HOF - .8) continue; zuil(M, p[0], p[1], i.g - .1, i.low + .02, .14, WIT, 8); }
      if (i.W > 4) hek(M, pl, i.W * .28 - .85, i.W * .28 + .85, i.vl + 2.85, .32, [44, 44, 46], { p: .16, w: .025, h: .95 }); const m = max(1, round(i.W / 1.55)); for (let j = 0; j < m; j++) slab(M, pl, (j + .5) * i.W / m - .42, (j + .5) * i.W / m + .42, i.top - .42, i.top - .22, .05, BLEEK); stenen(M, pl, { ...i, vrij: max(i.low, i.vl + 2.6) - .1 }, [], S.gat(i)); kantelen(M, pl, i, [], .12); return; }
    if (ring && i.kant !== 'in' && i.edge) { const v = i.poly.filter((p) => abs(p[1] - HOF - 2.6) < .06).map((p) => p[0]), a = min(...v), b = max(...v), grond = (d) => { const c = pl.P((a + b) / 2, 0, d); return api.H(c[0], c[1]); }, lat = max(i.b.ground + 3.1, grond(-.9) + 2.75), hoek = HOEK.some((h) => h[2].includes(i.id)); if (!hoek && v.length > 1 && b - a > .8 && grond(.8) < i.b.ground + .5 && lat < HOF + 1.6) { const p = (u) => [i.A[0] + (i.B[0] - i.A[0]) * u / i.W, i.A[1] + (i.B[1] - i.A[1]) * u / i.W]; wall(M, p(a), p(b), lat, HOF + 2.62, { layer: L.BRICK, col: STEEN }); slab(M, pl, a, b, lat, lat + .22, .02, BLEEK, L.PLAIN, { back: -.3 }); wall(M, plane(p(b), p(a)).P(0, 0, .3), plane(p(b), p(a)).P(b - a, 0, .3), lat, HOF + 2.62, { layer: L.BRICK, col: STEEN }); } } // passage mouth: brick down to 3.1 m above the alley (invented)
    if (i.top - i.vrij < 2) return; const us = i.kant === 'zij' && ring ? (i.W > 3 ? [i.W / 2] : []) : stroken(i.W); stenen(M, pl, i, us); for (const u of us) { if (i.vrij < i.vl + 2.2 && !(ring && i.kant === 'zij') && (!i.vol || i.vol(u, 1, i.vl + .3, i.vl + 3.2))) veld(M, pl, u - .52, u + .52, i.vl + 2.42, i.vl + 3.2, ROOD, .03); slab(M, pl, u - .68, u + .68, i.top - .5, i.top - .28, .05, BLEEK); if (kans(i.x, i.y, u * 3 | 0) > .45 && i.vrij < i.vl + 6 && !(ring && i.kant === 'zij')) slab(M, pl, u - .75, u + .75, i.vl + 5.08, i.vl + 5.3, .04, BLEEK); } kantelen(M, pl, i, us, ring ? .12 : .5);
  },
};
// ---- the four corner towers: turrets with their middle and top (measured), corner that points outwards, white lift
const TOREN = {
  274708: { t: [[-3867.6, 4415], [-3850.2, 4414.7]], h: [[-3870.6, 4415], [-3846.8, 4414.9]], tip: 24.6, buiten: [-3859.5, 4428], lift: [-3862.5, 4405.2] },
  264760: { t: [[-3928.5, 4337.3], [-3928, 4355.3]], h: [[-3928.7, 4334.7], [-3928.3, 4358.5]], tip: 23.4, buiten: [-3941.5, 4347.7], lift: [-3918.9, 4350] },
  222955: { t: [[-3868.4, 4276.6], [-3852, 4276.5]], h: [[-3872.1, 4276.8], [-3848.3, 4276.7]], tip: 24.6, buiten: [-3859.3, 4263.8], lift: [-3856.6, 4286.2] },
  234380: { t: [[-3790.3, 4353.7], [-3790.2, 4337.6]], h: [[-3790.1, 4357], [-3790.1, 4334]], tip: 23.4, buiten: [-3777.4, 4344], lift: [-3799.6, 4342] },
};
function toren(M, api) {
  const { b, far } = api, T = TOREN[b.id.slice(-6)], g = b.ground, E = [], dakrand = 18.1, voet = g + 4.4; mantel(M, api, { ...S, muur: (i) => i.edge ? (E.push(i), null) : [L.BRICK, STEEN], gat: () => [], na: null, dak: (n) => n[2] < .9 ? null : [L.FLATROOF, [128, 124, 116]] });
  for (const e of E) { // the walls, cut away above the ground floor at the two corners with a turret
    const wit = hypot(e.x - T.lift[0], e.y - T.lift[1]) < 2.9, top = !wit && e.top > dakrand + .2 && T.h.some((h) => hypot(h[0] - e.x, h[1] - e.y) < 6) ? dakrand : e.top, t = [(e.B[0] - e.A[0]) / e.W, (e.B[1] - e.A[1]) / e.W], sn = [0, e.W]; let gat = null;
    for (const h of T.h) { const u = (h[0] - e.A[0]) * t[0] + (h[1] - e.A[1]) * t[1], d = abs((h[0] - e.A[0]) * t[1] - (h[1] - e.A[1]) * t[0]); if (d < .8) { const a = max(0, u - 4.3), c = min(e.W, u + 4.3); if (c - a > .1) gat = [a, c]; } }
    const stuk = (u0, u1, lo, hi) => { if (u1 - u0 < .05) return; const A = [e.A[0] + t[0] * u0, e.A[1] + t[1] * u0], B = [e.A[0] + t[0] * u1, e.A[1] + t[1] * u1], i = { ...e, vol: null, W: u1 - u0, A, B, x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, top: hi, vrij: max(lo, e.vrij) }, laag = hi < voet + .5, us = wit ? [] : i.W > 6 ? stroken(i.W) : i.W > 1.9 ? [i.W / 2] : [], holes = laag || wit ? [] : raamstrook(i, us), pl = wall(M, A, B, lo <= g + .3 ? min(e.g, lo) - .5 : lo, hi, { layer: wit ? L.PLAIN : L.BRICK, col: wit ? [226, 228, 226] : STEEN, g: e.g, far, holes }); if (far || wit) return; if (!laag) { stenen(M, pl, i, us); for (const u of us) { veld(M, pl, u - .52, u + .52, i.vl + 2.42, i.vl + 3.2, ROOD, .03); slab(M, pl, u - .68, u + .68, hi - .5, hi - .28, .05, BLEEK); } kantelen(M, pl, i, us, .35); } else slab(M, pl, 0, i.W, hi - .08, hi + .1, .05, RAND, L.PLAIN, { back: -.3 }); };
    if (gat && e.low < voet) { stuk(0, gat[0], e.low, top); stuk(...gat, e.low, voet); stuk(gat[1], e.W, e.low, top); } else stuk(0, e.W, e.low, top);
  }
  T.t.forEach((c, k) => { // turret: brick wall across the corner, balconies on red posts, slate lantern with a tall roof
    const h = T.h[k], r = [h[0] - b.x, h[1] - b.y], l = hypot(...r), n = [r[0] / l, r[1] / l], s = [-n[1], n[0]], m = [h[0] - n[0] * 3.04, h[1] - n[1] * 3.04], A = [m[0] - s[0] * 3.04, m[1] - s[1] * 3.04], B = [m[0] + s[0] * 3.04, m[1] + s[1] * 3.04], q = [m[0] + n[0] * .9, m[1] + n[1] * .9], z1 = T.tip - 4.4, z0 = z1 - 6.1, lagen = [voet, voet + 3, voet + 6].filter((z) => z < z0 - 1.9);
    const pl = wall(M, A, B, voet, dakrand, { layer: L.BRICK, col: STEEN, far, holes: far ? [] : lagen.flatMap((z) => [{ u: 3.04, z: z + .1, w: 1.8, h: 2.2, p: L.R_FRANS2, pc: ROOD, d: .15 }]) }); void pl; vlak(M, [[A, h, B].reverse()], voet + .02, L.PLAIN, [150, 142, 132]);
    const a8 = Math.atan2(n[1], n[0]) + PI / 8; koker(M, q[0], q[1], 2.35, 8, z0, z1, [L.SLATE, LEI], { rot: a8, far, gat: (j, W) => j % 2 ? [] : [{ u: W / 2, z: z0 + 3.6, w: .6, h: .95, p: L.R_KLEIN, pc: [206, 208, 206] }] }); const o = ngon(q[0], q[1], 2.35, 8, a8); M.poly([...o].reverse().map((p) => [...p, z0]), o.map(() => [0, 0]), L.PLAIN, [120, 116, 112], { shade: .75 });
    const R = ngon(q[0], q[1], 2.85, 8, a8); cone(M, R, z1 - .1, [...q, T.tip], L.SLATE, [104, 106, 118]); M.poly([...R].reverse().map((p) => [...p, z1 - .1]), R.map(() => [0, 0]), L.PLAIN, [90, 90, 94], { shade: .7 }); if (far) return; vaantje(M, q[0], q[1], T.tip - .1, 1.7, [70, 72, 76], k + .4);
    for (const z of lagen.slice(1)) { vlak(M, [o], z, L.PLAIN, [168, 160, 150]); vlak(M, [o], z - .18, L.PLAIN, [168, 160, 150], { down: true, shade: .75 }); o.forEach((p, j) => { const e = plane(p, o[(j + 1) % 8]); slab(M, e, 0, e.W, z - .18, z, .01, [180, 172, 160]); }); }
    for (const z of lagen) o.forEach((p, j) => { const v = o[(j + 1) % 8], e = plane(p, v), d = ((p[0] + v[0]) / 2 - m[0]) * n[0] + ((p[1] + v[1]) / 2 - m[1]) * n[1]; if (d > .5) hek(M, e, 0, e.W, z, -.03, [70, 70, 72], { p: .24, w: .025, zij: 0 }); });
    for (const j of [0, 1, 6, 7]) { const p = o[(j + 0) % 8]; M.frustum(q[0] + (p[0] - q[0]) * .93, q[1] + (p[1] - q[1]) * .93, voet, .075, z0, .075, 6, L.PLAIN, [180, 60, 44], { cap: false }); }
  });
  // zinc and glass strip and the slate box with green balconies at the outer corner
  const o = T.buiten, r = [o[0] - b.x, o[1] - b.y], l = hypot(...r), n = [r[0] / l, r[1] / l], s = [-n[1], n[0]], k = Math.SQRT1_2, dir = (e) => [-n[0] * k + s[0] * e * k, -n[1] * k + s[1] * e * k], links = dir(-1), rechts = dir(1), pr = plane(o, [o[0] + rechts[0] * 6, o[1] + rechts[1] * 6]), pk = plane([o[0] + links[0] * 6, o[1] + links[1] * 6], o), zb = g + 5.2, zt = b.id.endsWith('274708') || b.id.endsWith('264760') || b.id.endsWith('234380') ? 15 : 14.9;
  slab(M, pr, -.45, 5.2, zb, zt, .55, LEI, L.SLATE); slab(M, pk, 5.2, 6.02, zb, zt, .45, LEI, L.SLATE); if (far) return;
  for (let v = 0; v < 3; v++) for (const u of [1.35, 3.45]) { const z = zb + .45 + v * 3; if (z + 2.3 > zt - .1) continue; flat(M, pr, [[u - .75, z], [u + .75, z], [u + .75, z + 2.2], [u - .75, z + 2.2]], .57, L.R_FRANS2, GROEN, { uv: 'one', shade: 1 }); hek(M, pr, u - .8, u + .8, z, .7, GROEN, { p: .13, w: .025, zij: 0, h: .95 }); }
  { const u0 = 1.3, u1 = 3.7, z0 = g + 2.6, z1 = zt + 1.3; slab(M, pk, u0, u1, z0, z1, .22, ZINK, L.LEAD); for (let z = z0 + .4; z + 2.4 < z1; z += 3) flat(M, pk, [[u0 + .25, z], [u1 - .25, z], [u1 - .25, z + 2.3], [u0 + .25, z + 2.3]], .24, L.R_FRANS2, [150, 158, 164], { uv: 'one', shade: 1 }); for (let u = u0; u <= u1 + .01; u += .4) slab(M, pk, u - .04, u + .04, z0, z1 + .55, .32, ZINK, L.PLAIN, { nobot: true }); }
  hek(M, pr, 0, 5.8, zt + .1, -.1, [150, 176, 170], { dicht: [150, 176, 172], p: 2, zij: 0 }); // glass edge of the roof terrace
}
S.eigen = Object.fromEntries(Object.keys(TOREN).map((k) => [k, toren]));
// ---- bridge parapets and the two small pavilions at the round forecourt (places after the aerial photo, look after photographs)
function brug(M, api) {
  const z0 = (p) => api.H(...p); for (const [a, c, bol] of [[[-3814.6, 4391.6], [-3802.6, 4403.4], 1], [[-3811, 4386.6], [-3798.8, 4398.4], 1]]) {
    const pl = plane(a, c), n = 12, hoog = (t) => 5.5 + .9 * sin(PI * min(1, t * .95 + .05)) * bol; for (const [p, q, w] of [[a, c, 0], [c, a, 0]]) { const e = plane(p, q), m = [], om = p !== a; for (let k = 0; k <= n; k++) { const t = k / n; m.push([t * e.W, hoog(om ? 1 - t : t)]); } void w; const boog = Array.from({ length: 9 }, (_, k) => [e.W * .5 + 2.6 * cos(PI - k * PI / 8), 1.2 + 2.5 * sin(k * PI / 8)]); wall(M, p, q, 0, 0, { layer: L.BRICK, col: STEEN, d: .18, poly: [[0, 1], ...boog.slice(0, 1).map((v) => [v[0], 1]), ...boog, [boog.at(-1)[0], 1], [e.W, 1], ...[...m].reverse()] }); }
    for (let k = 0; k < n; k++) { const P = (t, d, h) => pl.P(t * pl.W, hoog(t) + h, d), t0 = k / n, t1 = (k + 1) / n; los(M, [P(t0, .28, .12), P(t1, .28, .12), P(t1, -.28, .12), P(t0, -.28, .12)], N0, L.PLAIN, WIT); for (const d of [.28, -.28]) { const q = [P(t0, d, 0), P(t1, d, 0), P(t1, d, .12), P(t0, d, .12)]; los(M, d > 0 ? q : q.reverse(), N0, L.PLAIN, WIT, { shade: .92 }); } }
  }
  for (const [x, y] of [[-3805.6, 4405.6], [-3797.2, 4397.4]]) { const g = z0([x, y]), r = PI / 4, q = ngon(x, y, 2.2, 4, r + PI / 4); prism(M, q, g - .4, g + 3.1, L.BRICK, STEEN, { g }); cone(M, ngon(x, y, 2.6, 4, r + PI / 4), g + 3, [x, y, g + 5.4], L.SLATE, LEI); }
}
export default [...kasteel(S), { id: 'd9-lelie-naam', at: [-3806, 4394], naam: 'Kasteel Leliënhuyze', soort: 'gebouw', build: (M, api) => api.far ? null : brug(M, api) }];
