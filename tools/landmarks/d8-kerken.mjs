// Churches of Rosmalen: Sint-Lambertuskerk, chapel and convent of Coudewater (1938-40), Bernadettekerk in Maliskamp.
// Measured: outlines, eaves and ridges (3DBAG), top of the spire and of the lanterns (laser heights). From photos and the text of the national register: materials, bands, number and shape of the windows.
// Estimated: tracery, the backs of the convent wings.
import { L, daklijn, plane, wall, slab, flat, roof, cone, prism, shell, pand, rij, op, lantaarn, schoorsteen, plint, ngon, kolom, WIT } from './d8-kit.mjs';
const { hypot } = Math, BR = [152, 104, 86], SPEK = [160, 112, 92], TUF = [206, 184, 152], LEI = [102, 98, 98], GLAS = [150, 150, 140];

/** Sint-Lambertuskerk: 15th-century tower with a banded casing round the foot, nave of about 1700 with low aisles, twin transept gables (16th century and 1911), deep choir (1911). */
function lambertus(M, api) {
  const { far } = api, raam = (w, h, o = {}) => ({ w, h, k: 'point', r: .8, p: L.GOTHIC, pc: [190, 186, 170], d: .28, rc: TUF, ...o });
  const inToren = (x, y) => x < 4117.9 && y > 3245 && y < 3254.6 && x > 4109;
  shell(M, api, { walls: (n, f, top) => { const r = f.rings[0], x = r.reduce((a, p) => a + p[0], 0) / r.length, y = r.reduce((a, p) => a + p[1], 0) / r.length; return top > 20.5 && inToren(x, y) ? null : [L.STRIPES, SPEK]; },
    roofs: (n, f, top, low) => { const r = f.rings[0], x = r.reduce((a, p) => a + p[0], 0) / r.length, y = r.reduce((a, p) => a + p[1], 0) / r.length; return low > 25.8 && inToren(x, y) ? null : [L.SLATE, LEI]; },
    holes: (i) => {
      if (!i.ground && i.low > 12.4 && i.top < 17.4 && i.W > 12) return rij(5, i.W, { z: i.low + .75, w: 1, h: 1.15, k: 'round', p: L.WIN_LEAD, pc: GLAS, d: .2, rc: BR }).filter((h, k) => !(k & 1)); // clerestory: windows and closed niches in turn
      if (!i.ground) return [];
      if (i.W > 15) return rij(4, i.W, raam(1.75, 3.7, { z: i.g + 2.1 }), .5);
      if (i.W > 9.5 && i.top > 16) return op([i.W * .27, i.W * .74], raam(1.5, 6.4, { z: i.g + 2.4 })).concat(op([i.W * .27, i.W * .74], { z: i.top - 3.1, w: .5, h: 1.1, k: 'point', p: L.PLAIN, pc: [54, 50, 48], d: .2, rc: BR }));
      if (i.W > 3.4 && i.W < 8 && i.top > 15.4) return [{ ...raam(1.4, 6.2, { z: i.g + 2.6 }), u: i.W / 2 }];
      if (i.W > 2.2 && i.W < 2.9 && i.top > 15.4) return [{ ...raam(1.15, 6.4, { z: i.g + 2.6 }), u: i.W / 2 }]; return []; } });
  // buttresses along the aisles
  if (!far) for (const [a, b] of [[[4118.8, 3241.7], [4136.3, 3244]], [[4134.1, 3261.4], [4116.9, 3258.9]]]) { const pl = plane(a, b), g = api.H(...a); for (const k of [1, 2, 3]) { const u = .5 + (pl.W - 1) * k / 4; slab(M, pl, u - .35, u + .35, g - .4, g + 4.2, .75, SPEK, L.STRIPES); M.poly([pl.P(u - .35, g + 4.2, .75), pl.P(u + .35, g + 4.2, .75), pl.P(u + .35, g + 5.4, 0), pl.P(u - .35, g + 5.4, 0)], [[0, 0], [.3, 0], [.3, .6], [0, .6]], L.SLATE, LEI); } }
  // tower: three stages. The ground lies lower on the street side.
  const sw = [4110.8, 3245.5], se = [4118.1, 3246.6], ne = [4117, 3254], nw = [4109.7, 3252.9], r = [sw, se, ne, nw], m = [4113.9, 3249.75], g = api.H(4108.5, 3249), z1 = 14.7, z2 = 20.9, z3 = 26.8;
  const uit = (p, d) => { const l = hypot(p[0] - m[0], p[1] - m[1]); return [p[0] + (p[0] - m[0]) / l * d, p[1] + (p[1] - m[1]) / l * d]; }, V = r.map((p) => uit(p, .42));
  r.forEach((p, i) => {
    const q = r[(i + 1) % 4], a = V[i], b = V[(i + 1) % 4], west = i === 3, W = hypot(b[0] - a[0], b[1] - a[1]);
    wall(M, a, b, g - .8, z1 - .35, { layer: L.STRIPES, col: SPEK, g, far, holes: west ? [{ u: W / 2, z: g + .1, w: 2, h: 3.6, k: 'point', p: L.D_PLANK, pc: [84, 58, 42], d: .5, rc: TUF }, { u: W / 2, z: g + 4.9, w: 1.3, h: 2.2, k: 'point', p: L.WIN_LEAD, pc: GLAS, d: .3, rc: TUF }] : [] });
    M.poly([[...a, z1 - .35], [...b, z1 - .35], [...q, z1 + .15], [...p, z1 + .15]], [[0, 0], [4, 0], [4, .3], [0, .3]], L.SLATE, LEI);
    const pl = wall(M, p, q, z1 - .4, z3, { layer: L.STEEN, col: BR, far, holes: [...op([2.35, 5.05], { z: z1 + .9, w: 1.5, h: 4.7, k: 'point', p: L.STEEN, pc: BR.map((v) => v * .9), uv: null, d: .16, rc: BR }), ...op([2.35, 5.05], { z: z2 + .9, w: 1.45, h: 3.3, k: 'point', p: L.SHUTTER, pc: [74, 68, 62], uv: [1, 2], d: .38, rc: BR })] });
    slab(M, pl, -.04, pl.W + .04, z2 - .05, z2 + .22, .1, TUF); slab(M, pl, -.15, pl.W + .15, z3 - .42, z3, .16, BR.map((v) => v * .9), L.STEEN);
  });
  // spire: square at the eaves, eight sides higher up; clock faces on small gables
  const e = r.map((p) => uit(p, .5)), k0 = z3 + 2.6, top = 39.2, ach = ngon(m[0], m[1], 2.35, 8, .131 + Math.PI / 8), rr = ngon(m[0], m[1], 2.35, 8, .131 + Math.PI / 8);
  const bij = (p) => [...rr].sort((s, t) => hypot(s[0] - p[0], s[1] - p[1]) - hypot(t[0] - p[0], t[1] - p[1])).slice(0, 2), hoek = e.map(bij), draai = (p, a, b) => (a[0] - p[0]) * (b[1] - p[1]) - (a[1] - p[1]) * (b[0] - p[0]);
  e.forEach((p, i) => { const q = e[(i + 1) % 4], [a, b] = hoek[i], [c, d] = hoek[(i + 1) % 4], N = [q[0] - p[0], q[1] - p[1]], pos = (v) => (v[0] - p[0]) * N[0] + (v[1] - p[1]) * N[1], links = pos(a) > pos(b) ? a : b, rechts = pos(c) < pos(d) ? c : d; roof(M, [[...p, z3], [...q, z3], [...rechts, k0], [...links, k0]], L.SLATE, LEI); const [s, t] = draai(p, a, b) > 0 ? [a, b] : [b, a]; roof(M, [[...p, z3], [...s, k0], [...t, k0]], L.SLATE, LEI); });
  M.poly([...e].reverse().map((p) => [...p, z3]), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [120, 104, 92], { shade: .6 }); cone(M, ach, k0, [m[0], m[1], top], L.SLATE, LEI);
  if (far) return; M.box(m[0], m[1], top - .3, .05, .05, 2.1, L.PLAIN, [70, 72, 72], { top: false }); M.box(m[0], m[1], top + .75, .5, .04, .08, L.PLAIN, [70, 72, 72], { rot: 1.7 }); M.frustum(m[0], m[1], top - .25, .22, top + .15, .22, 6, L.PLAIN, [176, 150, 70], { cap: true });
  r.forEach((p, i) => { const q = r[(i + 1) % 4], pl = plane(p, q), u = pl.W / 2, z = z3 + .55, d = .12, P = (a, b, c) => pl.P(a, b, c); flat(M, pl, [[u - 1, z], [u + 1, z], [u + 1, z + 1.9], [u, z + 2.6], [u - 1, z + 1.9]], d, L.PLAIN, [70, 72, 76]); flat(M, pl, ngon(u, z + 1.05, .82, 14), d + .03, L.CLOCK, [214, 196, 130], { uv: 'one' }); for (const s of [-1, 1]) { const f = [P(u + s, z + 1.9, d), P(u + s, z, d), P(u + s, z, -.6), P(u + s, z + 1.9, -1.4)]; M.poly(s > 0 ? [f[1], f[2], f[3], f[0]] : [f[2], f[1], f[0], f[3]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [70, 72, 76], { shade: .85 }); } M.poly([P(u - 1.08, z + 1.86, d + .1), P(u, z + 2.66, d + .1), P(u, z + 2.66, -2), P(u - 1.08, z + 1.86, -2)].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], L.SLATE, LEI); M.poly([P(u, z + 2.66, d + .1), P(u + 1.08, z + 1.86, d + .1), P(u + 1.08, z + 1.86, -2), P(u, z + 2.66, -2)].reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], L.SLATE, LEI); });
  lantaarn(M, 4135.2, 3252.6, 24.9, { r: .8, h: 1.7, voet: .7, top: 2.6, col: [150, 146, 136], cap: [104, 106, 108], spits: 1.4 });
}

/** Convent of Coudewater: four wings round a court, brown brick with small white sash windows; the chapel as the fourth wing with a wide pointed gable, lantern over the choir. */
function klooster(M, api) {
  const MU = [112, 78, 72], KAP = [88, 81, 76], KOZ = [236, 234, 228], { far } = api, k = { w: 1.05, h: 1.75, p: L.R_ROEDEN, pc: KOZ, d: .12, rc: MU }, a = [4446.1, 1251.3], b = [4452.9, 1240.2], kg = plane(a, b), g = api.H(4444, 1243), m = kg.W / 2;
  const voor = (n, f) => (n[0] * kg.n[0] + n[1] * kg.n[1]) / hypot(n[0], n[1]) > .95 && f.rings[0].every((p) => { const x = p[0] - a[0], y = p[1] - a[1], u = x * kg.t[0] + y * kg.t[1]; return Math.abs(x * kg.n[0] + y * kg.n[1]) < .6 && u > -.4 && u < kg.W + .4; });
  // front of the chapel: three narrow lancets above a porch of three pointed arches
  const lijn = daklijn(api.b, kg, -.35).map(([u, z], i, l) => [i === 0 ? 0 : i === l.length - 1 ? kg.W : u, z]); wall(M, a, b, g - .5, lijn, { layer: L.STEEN, col: MU, g, far, holes: [...op([m - 1.15, m, m + 1.15], { z: g + 7.2, w: .5, h: 4.4, k: 'point', p: L.WIN_LEAD, pc: [120, 124, 122], d: .35, rc: MU }), ...op([m - 2.75, m, m + 2.75], { z: g + .05, w: 2, h: 4.1, k: 'point', p: L.PLAIN, pc: [46, 38, 36], d: .8, rc: MU })] });
  shell(M, api, { walls: (n, f) => voor(n, f) ? null : [L.STEEN, MU], roofs: () => [L.PAN_OH, KAP], holes: (i) => {
    if (!i.edge || i.W < 2 || i.top - i.g < 3) return []; const n = Math.max(1, Math.floor(i.W / 2.3)), o = [];
    for (const h of rij(n, i.W, { ...k, z: i.g + 1 }, .4)) o.push(h); if (i.top - i.g > 6) for (const h of rij(n, i.W, { ...k, h: 1.45, z: i.g + 4.4 }, .4)) o.push(h); return o.filter((h) => h.z + h.h < i.top - .25); } });
  if (far) return; const [x, y] = [4476, 1264.5]; prism(M, ngon(x, y, 2.3, 8, .4), 17, 20.6, L.STEEN, MU, { cap: L.LEAD, cc: [130, 140, 136] }); lantaarn(M, x, y, 20.4, { r: 1, h: 1.5, voet: .4, top: 1.4, col: [176, 182, 178], cap: [104, 132, 122], spits: 1.4 });
}

/** Bernadettekerk, 1934-35 (J. van der Valk): one very wide brick hall under a steep roof; porch with a tiled lean-to roof in the middle of the front, the planned tower was never built. */
function bernadette(M, api) {
  const MU = [142, 100, 84], KAP = [78, 80, 78], { far } = api;
  shell(M, api, { walls: () => [L.STEEN, MU], roofs: () => [L.PAN_OH, KAP], holes: (i) => {
    if (!i.ground) return []; if (i.W > 5 && i.W < 9 && i.top > 14 && i.A[0] < 5460) return op([i.A[1] > 2130 ? 1.5 : i.W - 1.5], { z: i.g + .05, w: 1.05, h: 2.1, p: L.D_PLANK, pc: [168, 150, 128], d: .15, rc: MU });
    if (i.W > 5 && i.W < 9 && i.A[0] < 5460) return [{ u: i.W / 2, z: i.g + .05, w: 2.2, h: 2.4, p: L.D_PLANK, pc: [150, 128, 104], d: .2, rc: MU }, ...op([i.W / 2 - 1.2, i.W / 2 + 1.2], { z: i.g + 3.8, w: 1.1, h: .65, p: L.R_KLEIN, pc: [226, 222, 210], d: .1 }), { u: i.W / 2, z: i.g + 3.9, w: .7, h: .7, k: 'circle', p: L.RELIEF, pc: [196, 176, 160], d: .06 }].filter((h) => h.z + h.h < i.top - .2);
    if (i.W > 12) return rij(Math.floor(i.W / 4.2), i.W, { z: i.g + 1.9, w: 1.6, h: 2.1, k: 'round', p: L.WIN_LEAD, pc: GLAS, d: .25, rc: MU }).filter((h) => h.z + h.h < i.top - .4); return []; } });
}
void pand; void schoorsteen; void plint; void kolom; void WIT;
export default [
  { id: 'd8-lambertuskerk', naam: 'Sint-Lambertuskerk', soort: 'kerk', bag: '0796100000236649', far: 'both', build: lambertus },
  { id: 'd8-coudewater-klooster', naam: 'Klooster en kapel Coudewater', soort: 'kerk', bag: '0796100000268664', far: 'both', build: klooster },
  { id: 'd8-bernadettekerk', naam: 'Bernadettekerk', soort: 'kerk', bag: '0796100000232767', far: 'both', build: bernadette },
];
