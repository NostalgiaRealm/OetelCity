// The old villages: churches of Bokhoven and Engelen, lock Sluis Engelen. Measured: walls and roofs (3D model), towers of the lift bridge and gates (aerial photo). After photographs (Wikimedia Commons): spires, ridge turrets, blind arches, colours.
// Heights of the spires: reckoned from a photograph. Graves: invented rows on the real churchyard.
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, P, kans, mantel, flat, slab, plane, wall, plaat, ring, band, hek, balk, bar, los, cone, ngon, beer, N0 } from './d9-kit.mjs';
const LEI = [92, 96, 104], WIT = [240, 240, 234], IJZER = [54, 56, 60], GEEL = [226, 190, 40];
const LOOD = { p: L.WIN_LEAD, pc: [96, 104, 108], d: .3, k: 'point' };
/** Slender spire with an iron cross and cock. */
function spits(M, x, y, z0, r0, z1, n = 8, haan = true) { cone(M, ngon(x, y, r0, n, PI / n), z0, [x, y, z1], L.SLATE, LEI); balk(M, [x, y, z1 - .3], [x, y, z1 + 1.7], .07, .07, IJZER); balk(M, [x - .5, y, z1 + 1], [x + .5, y, z1 + 1], .07, .07, IJZER); if (haan) balk(M, [x - .35, y, z1 + 1.85], [x + .35, y, z1 + 1.95], .06, .3, [196, 160, 70]); }
/** Open bell turret on a ridge: square foot, posts, moulding, spire. */
function ruiter(M, api, x, y, zr, h, r, top, col, kap) { M.box(x, y, zr - 1, r * 1.75, r * 1.75, h * .45 + 1, L.PLAIN, col); if (api.far) { cone(M, ngon(x, y, r, 6, 0), zr + h * .45, [x, y, top], L.SLATE, LEI); return; } for (const [a, b] of ngon(x, y, r * .82, 8, PI / 8)) balk(M, [a, b, zr + h * .45], [a, b, zr + h], .13, .13, col); M.frustum(x, y, zr + h, r * 1.05, zr + h + .16, r * 1.18, 8, L.PLAIN, col, {}); spits(M, x, y, zr + h + .14, r * 1.1, top, 8, kap); }

// ---- Sint-Antonius Abt, Bokhoven
const BB = [146, 104, 92], bk = {
  c: [-4860, 5326], as: () => [1, 0], soffiet: [L.PLAIN, [190, 180, 170]], rand: null, muur: () => [L.BRICK, BB], dak: (n, i) => i.top < 12 && n[1] ** 2 > .3 && i.b ? [L.SLATE, [104, 98, 94]] : [L.SLATE, LEI],
  gat: (i) => {
    const g = 5.6, B = i.W, u = B / 2, sac = i.y > 5333.6 && i.x > -4853.5; if (sac) return B > 5 ? [.24, .5, .76].map((t) => ({ u: t * B, z: g + 1.1, w: .75, h: 1.2, k: 'round', p: L.WIN_LEAD, pc: [110, 116, 118], d: .2 })) : [];
    if (i.n[0] > .3 && i.top > 11.9 && B > 2.4 && i.x > -4851) return [{ u, z: g + 1.5, w: B - 1.15, h: 5, k: 'round', p: L.BRICK, pc: [132, 92, 82], d: .32, uv: 'm' }];
    if (i.n[0] < -.9 && B > 3 && i.top > 17) return [{ u, z: g, w: 1.7, h: 3, k: 'point', p: L.D_PLANK, pc: [70, 58, 48], d: .4 }, { u, z: g + 4.6, w: 1.3, h: 3, ...LOOD }, { u, z: 16.2, w: .9, h: 1.7, k: 'round', p: L.PLAIN, pc: [66, 62, 58], d: .3 }];
    return B > 8 ? [.2, .5, .8].map((t) => ({ u: t * B, z: g + 2.1, w: 1.25, h: 3.3, ...LOOD })) : [];
  },
  na(M, pl, i) {
    if (!i.edge) return; if (i.n[0] > .3 && i.top > 11.9 && i.W > 2.4 && i.x > -4851) { flat(M, pl, ring({ u: i.W / 2, z: 9.6, w: .8, k: 'cirkel' }), -.3, L.WIN_LEAD, [92, 100, 106], { uv: 'one', shade: 1 }); for (const u of [0, i.W]) beer(M, pl, u, .5, i.g - .3, 10.6, .85, .12, BB); slab(M, pl, 0, i.W, 12.1, 12.35, .16, [126, 88, 78], L.BRICK); }
    if (i.W > 8 && i.top > 11) { for (const t of [.02, .35, .65, .98]) beer(M, pl, t * i.W, .5, i.g - .3, 10.2, .8, .12, BB); slab(M, pl, 0, i.W, i.g + 1, i.g + 1.12, .08, [186, 176, 160]); }
  },
};
function bokhoven(M, api) {
  mantel(M, api, bk); const [tx, ty] = [-4870.6, 5324.3], u = [.993, -.12]; M.frustum(tx, ty, 18.9, 3.15, 22.4, 1.62, 8, L.SLATE, LEI, { cap: false }); spits(M, tx, ty, 22.35, 1.66, 34.6); ruiter(M, api, -4856.2, 5326.3, 18.2, 3.6, .95, 28.2, WIT, true); if (api.far) return;
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 - .12, n = [cos(a), sin(a)], t = [-n[1], n[0]], m = [tx + n[0] * 2.45, ty + n[1] * 2.45], pl = plane([m[0] - t[0], m[1] - t[1]], [m[0] + t[0], m[1] + t[1]]), q = pl.n[0] * n[0] + pl.n[1] * n[1] > 0 ? pl : plane([m[0] + t[0], m[1] + t[1]], [m[0] - t[0], m[1] - t[1]]);
    slab(M, q, .1, 1.9, 19.9, 21.9, .02, LEI, L.SLATE, { back: -1.4 }); flat(M, q, ring({ u: 1, z: 20.1, w: 1.6, k: 'cirkel' }), .05, L.PLAIN, [44, 48, 56], { shade: 1 }); band(M, q, ring({ u: 1, z: 20.1, w: 1.5, k: 'cirkel' }), .09, .08, L.PLAIN, [214, 182, 90]); balk(M, q.P(1, 20.9, .09), q.P(1.35, 21.15, .09), .05, .05, [214, 182, 90]); balk(M, q.P(1, 20.9, .09), q.P(1, 21.5, .09), .05, .05, [214, 182, 90]); }
  // tall window in both transept fronts
  for (const [m, s] of [[[-4854.35, 5317.3], -1], [[-4856.05, 5335.1], 1]]) { const d = [u[0] * 1.2, u[1] * 1.2], a = [m[0] - d[0], m[1] - d[1]], c = [m[0] + d[0], m[1] + d[1]], pl = s < 0 ? plane(a, c) : plane(c, a), r = ring({ u: 1.2, z: 8, w: 1.5, h: 4.4, k: 'point' }); flat(M, pl, r, .06, L.WIN_LEAD, [96, 104, 108], { uv: 'one', shade: 1 }); band(M, pl, r, .22, .1, L.BRICK, [126, 88, 78]); }
  // churchyard east of the choir: rows of stones between the paths
  for (let r = 0; r < 5; r++) for (let k = 0; k < 9; k++) { const x = -4841.5 + r * 3.1, y = 5318.5 + k * 2.3, v = kans(x, y, 1); if (v < .22) continue; const g = api.H(x, y), c = [[52, 54, 58], [150, 148, 144], [196, 192, 184], [92, 90, 90]][floor(kans(x, y, 2) * 4)], h = .7 + .5 * kans(x, y, 3); M.box(x + 1, y, g - .05, 1.7, .8, .16, L.PLAIN, c, { rot: 0 }); M.box(x, y, g - .1, .14, .72, h + .1, L.PLAIN, c); if (v > .8) { M.box(x, y, g + h, .1, .12, .6, L.PLAIN, c); M.box(x, y, g + h + .28, .1, .42, .12, L.PLAIN, c); } }
}

// ---- old Saint Lambert's church, Engelen
const EB = [134, 106, 94], ek = {
  c: [-2184, 3455], as: () => [-1, 0], soffiet: [L.PLAIN, [190, 180, 170]], rand: null, muur: () => [L.BRICK, EB], dak: () => [L.SLATE, [88, 92, 98]],
  gat: (i) => i.n[0] < -.9 || i.W < 2.3 ? [] : [{ u: i.W / 2, z: max(i.g, 6.4) + 1.9, w: 1.2, h: 3.3, ...LOOD, pc: [104, 110, 112] }],
  na(M, pl, i) { if (!i.edge || i.W < 2.3 || i.n[0] < -.9) return; for (const u of [-.2, i.W + .2]) beer(M, pl, u, .42, i.g - .3, 10.9, .75, .1, EB); slab(M, pl, 0, i.W, 11.75, 12, .14, [126, 98, 86], L.BRICK); },
};
function engelen(M, api) {
  mantel(M, api, ek); ruiter(M, api, -2187.3, 3455.4, 18.2, 2.9, .8, 26.4, [92, 98, 106], true); if (api.far) return; const pl = plane([-2190.5, 3460.3], [-2190.35, 3451.3]), r = ring({ u: 4.6, z: 5.9, w: 5.2, h: 6.2, k: 'round' });
  flat(M, pl, r, .03, L.BRICK, [118, 92, 82], { shade: .9 }); band(M, pl, r, .36, .1, L.BRICK, [150, 120, 104]); slab(M, pl, 4.05, 5.15, 6.2, 8.5, .06, [64, 52, 44], L.D_PLANK); // walled-up tower arch with the entrance
  for (const [u, z] of [[.1, 12], [8.9, 12]]) slab(M, pl, u - .35, u + .35, z - 1, z + .5, .15, EB, L.BRICK, { back: -.4 }); slab(M, pl, 4.15, 4.95, 17.9, 19, .1, EB, L.BRICK, { back: -.4 });
}

// ---- Sluis Engelen: four lift towers of the road bridge, mitre gates with yellow railings, control house with glass all round
function sluis(M, api) {
  for (const [x, y] of [[-3043.6, 4476.3], [-3038.6, 4472.3], [-3054.2, 4463.1], [-3049.3, 4458.9]]) { const g = api.H(x, y); M.box(x, y, g - .5, 1.15, 1.35, 6.3, L.PLAIN, [236, 238, 238], { rot: .66 }); M.box(x, y, g + 5.8, 1.35, 1.6, .95, L.PLAIN, [196, 54, 44], { rot: .66 }); if (!api.far) { M.box(x, y, g - .1, 1.7, 1.9, 1, L.CONCRETE, [186, 184, 178], { rot: .66 }); M.box(x, y, g + 3.4, 1.2, .5, 1.5, L.PLAIN, [120, 126, 130], { rot: .66 }); } }
  if (api.far) return;
  for (const [a, m, c] of [[[-3135.1, 4526.7], [-3128.3, 4530.7], [-3125.4, 4537.6]], [[-3047.1, 4457.6], [-3039.7, 4462.7], [-3038.2, 4468.4]]]) { const z = max(api.H(...a), api.H(...c)) - .05; for (const [p, q] of [[a, m], [m, c]]) { const pl = plane(p, q), W = pl.W, r = [[0, .45], [W, .45], [W, -.45], [0, -.45]].map(([u, d]) => pl.P(u, 0, d).slice(0, 2)); plaat(M, r, z - .15, z, [92, 98, 100], L.PLAIN, { bov: [150, 152, 150] }); slab(M, pl, 0, W, -1, z - .15, .2, [52, 60, 58], L.BOARDS, { back: -.2 }); slab(M, plane(q, p), 0, W, -1, z - .15, .2, [52, 60, 58], L.BOARDS, { back: -.2 }); for (const d of [.42, -.42]) hek(M, pl, 0, W, z, d, GEEL, { h: 1.05, p: 1.3, w: .05, zij: 0 }); } }
}
/** Yellow gangway from the dike to the guide wall of the lock: lattice sides, cross beams and a grating deck. Place and length from the aerial photo; slope from the laser (7.0 m NAP at the dike, 3.5 m at three quarters). `brug: true`: the general bridge then draws no sides and no railing. */
function loopbrug(M, api) {
  const A = [-3221.2, 4537.9], B = [-3203.6, 4560.8], za = api.H(...A) + .06, zb = 2.75, pl = plane(A, B), W = pl.W, n = 12, z = (u) => za + (zb - za) * u / W; if (api.far) return;
  for (let k = 0; k <= 2 * n; k++) { const u = k * W / 2 / n; balk(M, pl.P(u, z(u) - .16, .95), pl.P(u, z(u) - .16, -.95), .1, .14, [206, 172, 40]); }
  for (let k = 0; k < n; k++) { const u = k * W / n, v = (k + 1) * W / n, q = [pl.P(u, z(u) - .06, .9), pl.P(v, z(v) - .06, .9), pl.P(v, z(v) - .06, -.9), pl.P(u, z(u) - .06, -.9)]; los(M, q, N0, L.PLAIN, [142, 146, 144]); los(M, [...q].reverse(), N0, L.PLAIN, [120, 124, 122], { shade: .8 }); } // grating
  hek(M, plane(pl.P(.1, 0, -.95), pl.P(.1, 0, .95)), 0, 1.9, z(0), 0, GEEL, { h: 1.75, p: .2, w: .04 }); // closed gate at the dike (aerial photo: yellow frame)
  for (const D of [.95, -.95]) for (let k = 0; k < n; k++) { const u = k * W / n, v = (k + 1) * W / n; balk(M, pl.P(u, z(u), D), pl.P(v, z(v), D), .12, .2, GEEL); balk(M, pl.P(u, z(u) + 1.2, D), pl.P(v, z(v) + 1.2, D), .09, .09, GEEL); bar(M, pl.P(u, z(u), D), pl.P(u, z(u) + 1.2, D), .08, GEEL); bar(M, k % 2 ? pl.P(u, z(u) + 1.2, D) : pl.P(u, z(u), D), k % 2 ? pl.P(v, z(v), D) : pl.P(v, z(v) + 1.2, D), .06, GEEL); if (k === n - 1) bar(M, pl.P(v, z(v), D), pl.P(v, z(v) + 1.2, D), .08, GEEL); }
}

// ---- Saint Lambert's church of 1933 with presbytery, Engelen (architect H.M. de Graaf). Measured: walls, roofs, dormers, place and top of the ridge turret (laser: 27.4 m NAP). After an old photograph: small windows in groups, buttresses,
// louvred turret with a slender spire, pointed window in the side chapel. Invented: number of windows per bay, colours of the bricks (black and white photograph; the aerial photo shows the grey brown roof).
const KB = [132, 96, 84], DAKB = [104, 97, 92], kerk33 = {
  c: [-2092, 3348], as: () => [1, 0], soffiet: [L.PLAIN, [196, 186, 172]], rand: null, muur: () => [L.BRICK, KB], dak: (n, i) => n[2] > .97 ? [L.GRIND, [120, 118, 114]] : [L.PAN_OH, DAKB],
  gat(i) {
    const g = max(i.g, 5.2), W = i.W, u = W / 2; if (!i.edge || W < 2.2) return []; const pastorie = i.y > 3357 && i.top < 12; // the presbytery stands north of the nave
    if (pastorie) return Array.from({ length: max(1, floor(W / 2.9)) }, (_, k, n = max(1, floor(W / 2.9))) => ({ u: (k + .5) * W / n, z: g + .95, w: 1.25, h: 1.6, p: L.R_TWEE, pc: [214, 208, 192], d: .12 }));
    if (abs(i.n[0]) > .8 && i.top > 15 && i.low < 7) return [{ u, z: g + .05, w: 1.9, h: 2.9, k: 'seg', p: L.D_PLANK, pc: [84, 58, 42], d: .4 }, ...[-1.5, 0, 1.5].map((q) => ({ u: u + q, z: g + 5.2, w: .8, h: q ? 3 : 3.8, ...LOOD }))];
    const n = max(1, floor(W / 3.6)); return Array.from({ length: n }, (_, k) => k).flatMap((k) => (W / n > 2.6 ? [-.62, 0, .62] : [0]).map((q) => ({ u: (k + .5) * W / n + q, z: g + 2.1, w: .46, h: 1.75, ...LOOD, k: 'point' }))).filter((h) => h.z + h.h < i.top - .3);
  },
  na(M, pl, i) {
    const W = i.W; if (i.low > 11 && i.top - i.low > 1.5 && W > 1.2 && W < 2.6 && abs(i.n[1]) > .8) { flat(M, pl, ring({ u: W / 2, z: i.low + .35, w: .62, h: 1.15, k: 'point' }), .04, L.PLAIN, [70, 64, 58], { shade: .9 }); return; } // louvred dormers
    if (!i.edge || W < 5 || i.top > 12.5 || i.y > 3357) return; const n = max(1, floor(W / 3.6)); for (let k = 0; k <= n; k++) beer(M, pl, min(W - .25, max(.25, k * W / n)), .45, i.g - .3, i.top - .9, .6, .1, KB); slab(M, pl, 0, W, i.g + .9, i.g + 1.02, .06, [166, 150, 136]);
  },
};
function lambertus(M, api) {
  mantel(M, api, kerk33); const x = -2097.5, y = 3347; M.box(x, y, 19.2, 1.74, 1.74, 2.9, L.SLATE, [104, 104, 108], { rot: .38 }); cone(M, ngon(x, y, 1.62, 8, PI / 8), 24.3, [x, y, 28.6], L.SLATE, LEI); plaat(M, ngon(x, y, 1.6, 8, PI / 8), 24.2, 24.32, [150, 140, 126], L.PLAIN, {}); if (api.far) { M.box(x, y, 22, 1.7, 1.7, 2.4, L.PLAIN, [120, 112, 102], { rot: .38 }); return; }
  for (let k = 0; k < 4; k++) { const a = .38 + k * PI / 2, n = [cos(a), sin(a)], t = [-n[1], n[0]], q = [x + n[0] * .86, y + n[1] * .86], pl = plane([q[0] - t[0] * .86, q[1] - t[1] * .86], [q[0] + t[0] * .86, q[1] + t[1] * .86]); slab(M, pl, 0, 1.72, 22.05, 24.35, .02, [128, 118, 106], L.PLAIN, { back: -.1 }); for (const u of [.45, 1.27]) for (let j = 0; j < 6; j++) slab(M, pl, u - .3, u + .3, 22.45 + j * .26, 22.62 + j * .26, .09, [66, 62, 58]); }
  balk(M, [x, y, 28.4], [x, y, 30.2], .07, .07, IJZER); balk(M, [x - .45, y - .18, 29.6], [x + .45, y + .18, 29.6], .07, .07, IJZER);
}

// ---- remains of Bokhoven castle (blown up in 1794, wall repaired in 1972). Measured with the laser: causeway 5.9 m NAP over the dry moat, two gate piers, height of the walls, round corner turret with its floor at 7.2 m. After a photograph (Wikimedia Commons,
// "Bokhoven poort"): piers with a moulded cap and a lantern, iron gates, coping, the arch below the causeway. After the monument register: loopholes in the wall and a corbelled turret. Invented: number of loopholes.
const KM = [140, 108, 94], DEK = [176, 164, 148];
function kasteelmuur(M, api) {
  const muur = (a, b, z0, z1, d = .4) => { const pl = plane(a, b), W = pl.W; for (const q of [plane(a, b), plane(b, a)]) wall(M, q === pl ? pl.P(0, 0, d / 2) : q.P(0, 0, d / 2), q.P(W, 0, d / 2), z0, z1, { layer: L.BRICK, col: KM, far: api.far }); if (!api.far) for (const u of [0, W]) balk(M, pl.P(u, (z0 + z1) / 2, d / 2), pl.P(u, (z0 + z1) / 2, -d / 2), .02, z1 - z0, KM); plaat(M, [pl.P(-.05, 0, d / 2 + .06), pl.P(W + .05, 0, d / 2 + .06), pl.P(W + .05, 0, -d / 2 - .06), pl.P(-.05, 0, -d / 2 - .06)].map((p) => [p[0], p[1]]), z1, z1 + .1, DEK, L.BRICK, {}); return pl; };
  const gat = (pl, u, z) => { for (const d of [.215, -.215]) { const q = [[u - .07, z], [u + .07, z], [u + .07, z + .7], [u - .07, z + .7]].map(([a, b]) => pl.P(a, b, d)); los(M, d > 0 ? q : [...q].reverse(), N0, L.PLAIN, [40, 36, 34]); } };
  // gate piers
  for (const [x, y] of [[-4839.25, 5293.75], [-4835.15, 5294.45]]) { M.box(x, y, 2.2, .95, .95, 7.15, L.BRICK, KM, { rot: -.17 }); M.box(x, y, 8.75, 1.15, 1.15, .14, L.BRICK, DEK, { rot: -.17 }); M.box(x, y, 9.3, 1.25, 1.25, .2, L.BRICK, DEK, { rot: -.17 }); if (api.far) continue; const l = [x + .13, y + .74]; balk(M, [x, y + .4, 8.62], [...l, 8.62], .06, .06, IJZER); M.box(...l, 7.95, .24, .24, .5, L.PLAIN, [238, 228, 192], { rot: -.17 }); for (const [z, w, h] of [[7.9, .3, .06], [8.45, .34, .07], [8.52, .2, .1]]) M.box(...l, z, w, w, h, L.PLAIN, IJZER, { rot: -.17 }); for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) M.box(l[0] + a * .125, l[1] + b * .125, 7.92, .035, .035, .55, L.PLAIN, IJZER); }
  // walls: along the causeway, the front along the moat with loopholes, up to the turret and round the corner
  muur([-4834.95, 5293.95], [-4834.2, 5290.6], 2, 7.45); muur([-4834.2, 5290.6], [-4833.7, 5286.8], 3, 7.45); muur([-4839.05, 5293.2], [-4838.9, 5290.1], 2.6, 7.8); const v = [muur([-4833.7, 5286.75], [-4826, 5287.65], 4.2, 8.15), muur([-4822.2, 5287.75], [-4796, 5293.85], 4, 7.65), muur([-4792.35, 5293], [-4789.9, 5283.2], 3.2, 8.2)];
  { const B = [[-4840.8, 5287.6], [-4840.4, 5284.7], [-4838, 5284.8], [-4838.7, 5288.4], [-4839.8, 5288.7]]; for (let i = 0; i < 5; i++) { const a = B[i], b = B[(i + 1) % 5]; wall(M, a, b, 2.8, 8.2, { layer: L.BRICK, col: KM, far: api.far }); } plaat(M, B, 8.2, 8.32, DEK, L.BRICK, {}); }
  if (!api.far) for (const pl of v) for (let u = 1.8; u < pl.W - 1; u += 3.1) gat(pl, u, 6.35);
  // round turret: brick drum that widens below the parapet, floor inside, loopholes; half round bulge in the front wall
  for (const [x, y, r, z0, zv, z1] of [[-4793.95, 5295.35, 1.95, 2.4, 7.2, 7.75], [-4823.75, 5288.35, 1.45, 3.4, 6.9, 7.55]]) { const n = api.far ? 8 : 16; M.frustum(x, y, z0, r * 1.02, zv - .55, r * .97, n, L.BRICK, KM, { cap: false }); M.frustum(x, y, zv - .55, r * .97, zv - .1, r + .12, n, L.BRICK, DEK, { cap: false }); M.frustum(x, y, zv - .1, r + .12, z1, r + .12, n, L.BRICK, KM, { cap: false }); plaat(M, ngon(x, y, r, n, 0), zv - .06, zv, [150, 138, 126], L.BRICK, {}); if (api.far) continue;
    for (let k = 0; k < n; k++) { const a = k * 2 * PI / n, b = (k + 1) * 2 * PI / n, f = (t, q) => [x + q * cos(t), y + q * sin(t)], p = [f(a, r - .22), f(b, r - .22), f(b, r + .18), f(a, r + .18)]; M.poly([[...p[0], z1 + .02], [...p[3], z1 + .02], [...p[2], z1 + .02], [...p[1], z1 + .02]], N0, L.BRICK, DEK); los(M, [[...p[1], zv], [...p[0], zv], [...p[0], z1 + .02], [...p[1], z1 + .02]], [[0, 0], [.3, 0], [.3, .3], [0, .3]], L.BRICK, KM, { shade: .85 }); }
    for (let k = 0; k < 5; k++) { const a = PI * (.12 + k * .19), c = [x + (r + .02) * cos(a), y + (r + .02) * sin(a)], t = [-sin(a) * .08, cos(a) * .08]; los(M, [[c[0] - t[0], c[1] - t[1], zv - 1.6], [c[0] + t[0], c[1] + t[1], zv - 1.6], [c[0] + t[0], c[1] + t[1], zv - .9], [c[0] - t[0], c[1] - t[1], zv - .9]], N0, L.PLAIN, [40, 36, 34]); } }
  if (api.far) return;
  // iron gates, standing open towards the yard; arch below the causeway on both sides
  for (const [p, d] of [[[-4838.75, 5293.7], [.35, -1.55]], [[-4835.65, 5294.35], [-.15, -1.6]]]) { const pl = plane(p, [p[0] + d[0], p[1] + d[1]]); hek(M, pl, 0, pl.W, 5.95, 0, [46, 48, 50], { h: 2.1, p: .14, w: .03 }); }
  // mouths of the culvert (register: between the gate piers and the thick block), and brick sides of the causeway (photo) in front of the general concrete face
  for (const [a, b, z] of [[[-4834.2, 5290.6], [-4834.95, 5293.95], 2.1], [[-4839.05, 5293.2], [-4838.9, 5290.1], 2.75]]) { const q = plane(a, b), s = plane(q.P(0, 0, .2), q.P(q.W, 0, .2)), r = ring({ u: s.W * .52, z, w: 1.7, h: 1.6, k: 'round' }); flat(M, s, r, .03, L.PLAIN, [38, 36, 34], { shade: .8 }); band(M, s, r, .28, .07, L.BRICK, DEK); }
  for (const [a, b] of [[[-4835.8, 5294.75], [-4836.9, 5300.4]], [[-4842.4, 5302.7], [-4840.15, 5300.2]], [[-4840.15, 5300.2], [-4839.5, 5297.6]], [[-4839.5, 5297.6], [-4838.85, 5294.3]]]) { const q = plane(a, b), d = .14; wall(M, q.P(0, 0, d), q.P(q.W, 0, d), 1.9, 5.8, { layer: L.BRICK, col: KM }); slab(M, q, 0, q.W, 5.78, 5.88, d + .06, DEK, L.BRICK, { back: 0 }); }
}
/** Lines of the register that this wall replaces (middle of each piece). */
export const NO_FENCE = [];

// ---- television mast beside the A59 (101 m, map). Place from the laser and the aerial photo; shape after two road photographs (KartaView 2020): wide lattice foot that narrows up to a platform at about 69 m, narrow lattice above it.
// Reckoned from those photographs: width at the foot (8 m) and at the platform. Invented: number of bracings, aerials, top pole.
function zendmast(M, api) {
  const x = -1973.6, y = 2718.2, g = 5.5, zp = g + 69, zl = g + 94, S = [206, 210, 212], b = (z) => z < zp ? 3.9 - 2.75 * (z - g) / (zp - g) : .8, n = api.far ? 5 : 17, H = Array.from({ length: n + 1 }, (_, k) => g + (zp - g) * (1 - (1 - k / n) ** 1.3)), c = (k, z, r = b(z)) => { const a = .42 + PI / 4 + k * PI / 2; return [x + r * 1.414 * cos(a), y + r * 1.414 * sin(a), z]; };
  const vak = (z0, z1, r0, r1, dik) => { for (let k = 0; k < 4; k++) { const p = c(k, z0, r0), q = c(k, z1, r1), r = c(k + 1, z0, r0), s = c(k + 1, z1, r1); bar(M, p, q, dik, S); bar(M, p, s, api.far ? .2 : .09, S); if (!api.far) { bar(M, r, q, .09, S); bar(M, q, s, .09, S); } } };
  for (let i = 0; i < n; i++) vak(H[i], H[i + 1], b(H[i]), b(H[i + 1]), api.far ? .45 : .22); const m = api.far ? 2 : 12; for (let i = 0; i < m; i++) vak(zp + (zl - zp) * i / m, zp + (zl - zp) * (i + 1) / m, .8, .8, api.far ? .35 : .13);
  for (const [z, r] of [[zp, 2.1], [zp + 12, 1.5]]) M.frustum(x, y, z, r, z + .2, r, 8, L.PLAIN, [170, 174, 176], {}); M.frustum(x, y, zl, .3, g + 101, .12, 6, L.PLAIN, [232, 232, 230], {}); if (api.far) return;
  for (let k = 0; k < 4; k++) M.box(...c(k, g).slice(0, 2), g - .4, 1.3, 1.3, .75, L.CONCRETE, [186, 184, 178]); hek(M, plane([x - 2, y - 1.6], [x + 2, y + .2]), 0, 4.2, zp + .2, 0, S, { p: .6 }); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + .3, z = zp - 14 + (k % 3) * 5, r = b(z) + .5; M.box(x + r * cos(a), y + r * sin(a), z, .35, .3, 2, L.PLAIN, [236, 236, 232], { rot: a }); }
}

// ---- water gauge house on the Maas at Hedel (1936): brick tower with an eight sided tent roof of red tiles and a footbridge from the dike. Measured: place, heights (laser), eight sides and bridge (aerial photo). Invented: windows, door.
function peilhuis(M, api) {
  const x = -2555.5, y = 5974.4, z0 = -.6, zk = 8.4, r = 2.45, q = ngon(x, y, r, 8, PI / 8), GB = [178, 148, 116]; q.forEach((a, k) => wall(M, a, q[(k + 1) % 8], z0, zk, { layer: L.BRICK, col: GB, g: 1.4, far: api.far, holes: api.far ? [] : k === 1 ? [{ u: .94, z: 5.7, w: .95, h: 2.05, p: L.D_PLANK, pc: [62, 88, 74], d: .15 }] : k % 2 ? [{ u: .94, z: 6.3, w: .7, h: 1.1, p: L.R_KLEIN, pc: [230, 228, 218], d: .12 }] : [] }));
  cone(M, ngon(x, y, r + .5, 8, PI / 8), zk - .1, [x, y, 12], L.PAN_OH, [186, 96, 62]); if (api.far) return; plaat(M, ngon(x, y, r + .5, 8, PI / 8), zk - .22, zk - .1, [226, 222, 210], L.PLAIN, {}); balk(M, [x, y, 11.9], [x, y, 12.8], .05, .05, IJZER);
  const pl = plane([x + .55, y + 2.2], [x + .75, y + 23]), W = pl.W; plaat(M, [pl.P(0, 0, .6), pl.P(W, 0, .6), pl.P(W, 0, -.6), pl.P(0, 0, -.6)].map((p) => [p[0], p[1]]), 5.45, 5.65, [170, 168, 160], L.CONCRETE, {}); for (const D of [.58, -.58]) hek(M, pl, 0, W, 5.65, D, [120, 128, 130], { h: 1, p: 1.6 }); for (const u of [6.5, 13]) M.box(...pl.P(u, 0, 0).slice(0, 2), 1, .3, 1, 4.5, L.CONCRETE, [160, 158, 150]);
}
const huisje = {
  c: [-3065, 4464], as: () => [0, 1], soffiet: [L.PLAIN, [206, 204, 198]], rand: { h: .35, d: .25, col: [236, 236, 232] }, muur: () => [L.BRICK, [164, 128, 104]], dak: () => [L.GRIND, [150, 148, 144]],
  gat: (i) => i.W < 1.6 ? [] : [{ u: i.W / 2, z: i.top - 2.35, w: i.W - .3, h: 1.75, p: L.R_STROOK, pc: [84, 92, 96], d: .12 }, ...(i.W > 3 && i.n[1] < -.4 ? [{ u: i.W * .75, z: max(i.g, i.b.ground) + .06, w: 1, h: 2.2, p: L.D_STRAK, pc: [60, 84, 110], d: .15 }] : [])],
};
void hypot; void min; void abs; void round; void bar; void los; void N0; void sin;
export default [
  { id: 'd9-kerk-bokhoven', bag: P('260670'), naam: 'Sint-Antonius Abtkerk', soort: 'kerk', build: bokhoven }, { id: 'd9-kerk-engelen', bag: P('236865'), naam: 'Oude Sint-Lambertuskerk', soort: 'kerk', build: engelen },
  { id: 'd9-kerk-1933', bag: P('270061'), naam: 'Sint-Lambertuskerk', soort: 'kerk', build: lambertus }, { id: 'd9-kasteelmuur', at: [-4815, 5290], naam: 'Kasteelruïne Bokhoven', soort: 'bouwwerk', build: kasteelmuur },
  { id: 'd9-zendmast', at: [-1973.6, 2718.2], naam: 'Zendmast Engelen', soort: 'bouwwerk', build: zendmast }, { id: 'd9-peilhuis', bag: '0263100000008460', naam: 'Peilhuis Hedel', soort: 'bouwwerk', build: peilhuis },
  { id: 'd9-sluis', at: [-3044, 4467], naam: 'Sluis Engelen', soort: 'bouwwerk', build: sluis }, { id: 'd9-loopbrug', at: [-3211.6, 4548.7], brug: true, build: loopbrug }, { id: 'd9-sluishuis', bag: '0796100001036941', build: (M, api) => mantel(M, api, huisje) },
];
