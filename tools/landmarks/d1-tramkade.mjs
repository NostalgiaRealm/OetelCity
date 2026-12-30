// Tramkade: the old flour and feed mill on the Dieze (Mengfabriek 1909, Werkwarenhuis, painted silos, Kaaihallen, loading gantry, crane).
// Measured: outlines and heights (3DBAG, BGT tanks, AHN), positions of the bridges and the crane (AHN + aerial 2026).
// From photos (municipal area passport 2024, street art pages): materials, windows, colours. Invented: the paintings on the silos are our own
// abstract compositions in the colours of the real ones; small installations are simplified.
import { L, shell, wall, plane, slab, flat, pane, rows, roof, run, cornice, prism, beam, strip, truss, railing, drum, deck, mid, inRing, rake, naam, letters, ngon, ring, blob } from './d1-kit.mjs';
const { cos, sin, hypot, PI, max, min, round, floor, abs } = Math;
const dark = [112, 86, 77], yellow = [178, 157, 116], red = [138, 90, 72], sheet = [206, 208, 206], cream = [214, 207, 188], beige = [198, 192, 166], rust = [140, 72, 52], steel = [92, 100, 104], frameW = [222, 222, 214], bit = [74, 75, 78];

// ==== Mengfabriek: five storeys around a narrow yard, water tower in the corner, boiler house (street side) and the yellow store (north)
function mengfabriek(M, api) {
  const { far } = api, g = 6.45, berg = (x, y) => y > 798.2 - (x + 305) * -.0 && inRing(x, y, [[-306, 799], [-301.2, 789.1], [-283.6, 797.4], [-273.3, 801.2], [-286.9, 826.5], [-301.6, 810]]);
  const part = (f) => { const [x, y] = mid(f), t = max(...f.rings[0].map((p) => p[2])); return t > 27 ? 'toren' : t > 18 ? 'hoofd' : berg(x, y) ? 'berg' : t > 14.5 && t < 15 ? 'berg' : 'ketel'; };
  const arch = { k: 'seg', q: .5, p: L.WIN_SASH, pc: frameW, rc: [92, 70, 62], d: .22, sill: [120, 108, 98] };
  shell(M, api, {
    walls: (n, f) => { const p = part(f); if (p === 'hoofd') { const [x, y] = mid(f); return n[1] > .5 && x < -284 ? [L.CONCRETE, [150, 146, 138]] : [L.BRICK, dark]; } return p === 'berg' ? [L.BRICK, yellow] : [L.BRICK, p === 'ketel' ? [128, 86, 72] : dark]; },
    roofs: (n, f, top) => top > 30 ? [L.SLATE, [112, 104, 96]] : part(f) === 'ketel' && n[2] < .95 ? [L.LEAD, [212, 212, 206]] : [L.FLATROOF, bit],
    holes: ({ W, g: gr, n, f, top, low, x, y, edge }) => {
      const p = part(f); if (W < 1.6) return [];
      if (p === 'hoofd') { const k = max(1, round(W / 4.5)), l = []; if (n[1] > .5 && x < -284) return rows(W, 0, max(1, round(W / 4.8)), [[21.4, 1.1, 1.3, { p: L.WIN_ONE, pc: frameW, d: .15 }]], .8); // concrete silo wing
        for (const [z, h] of [[21.55, 2.15], [17.6, 2.45], [13.8, 2.45]]) for (let i = 0; i < k; i++) for (const s of [-.82, .82]) if (z > low - .5) l.push({ u: (i + .5) * W / k + s, z, w: 1.12, h, ...arch });
        if (low < 9) for (let i = 0; i < k; i++) { l.push({ u: (i + .5) * W / k, z: 9.95, w: 2.7, h: 2.65, ...arch, p: L.WIN_BAND, r: .5 }); l.push(i % 3 === 1 ? { u: (i + .5) * W / k, z: gr + .05, w: 1.9, h: 2.5, d: .3, p: L.DOOR, pc: [58, 62, 66] } : { u: (i + .5) * W / k, z: gr + .5, w: 2.3, h: 1.9, d: .25, p: L.WIN_BAND, pc: [70, 72, 74] }); }
        return l; }
      if (p === 'berg' && edge && top < 15.2) { const k = max(1, round(W / 4.15)); return [...rows(W, 0, k, [[11.3, 3, 2, { p: L.WIN_BAND, pc: frameW, d: .12, sill: [186, 180, 164] }]], .4), ...rows(W, gr, k, [[.35, 3.3, 2.6, { p: L.WIN_BAND, pc: [66, 74, 86], d: .12 }]], .4)]; }
      if (p === 'ketel' && edge) return rows(W, gr, max(1, round(W / 3.6)), [[1.1, 1.5, 2.3, { k: 'seg', q: .5, p: L.WIN_BAND, pc: [200, 200, 192], d: .2, sill: [120, 108, 98] }]], .6);
      return [];
    } });
  if (far) return;
  // pilasters, frieze and gutter of the main block; the four outer walls
  const V = [[-289.54, 759.92], [-261.33, 771.9], [-273.66, 800.94], [-283.73, 797.23]]; for (let i = 0; i < 3; i++) { const pl = plane(V[i], V[i + 1]), k = max(1, round(pl.W / 4.5)), lo = i === 2 ? 14.9 : g; for (let b = 0; b <= k; b++) { const u = min(pl.W - .32, max(.32, b * pl.W / k)); slab(M, pl, u - .32, u + .32, lo, 24.3, .14, dark, L.BRICK, { nobot: true }); } for (let b = 0; b < k; b++) slab(M, pl, b * pl.W / k, (b + 1) * pl.W / k, 24.05, 24.95, .14, [104, 80, 72], L.BRICK, { ends: false }); if (lo < 9) slab(M, pl, 0, pl.W, 13.15, 13.4, .08, [96, 72, 64], L.BRICK, { ends: false }); }
  run(M, V, [[0, 24.95], [.42, 25.05], [.42, 25.4], [0, 25.42]], L.PLAIN, [214, 214, 208]);
  for (const [x, y] of [[-267.6, 786.3], [-283.4, 762.9], [-279.6, 799.2]]) { M.box(x, y, 25.2, .55, .55, 1.9, L.BRICK, dark, { rot: -.41, s: .35 }); M.box(x, y, 27.1, .66, .66, .16, L.PLAIN, [150, 142, 130], { rot: -.41 }); }
  { const c = [-277.55, 782.2], r = 2.75, a = Math.atan2(771.9 - 759.92, 28.21), F = (u, v) => [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)], q = [F(-r, -r), F(r, -r), F(r, r), F(-r, r)]; // water tower: round windows, tooth frieze, overhanging pointed roof
    for (let i = 0; i < 4; i++) { const pl = plane(q[i], q[(i + 1) % 4]); flat(M, pl, ring({ u: pl.W / 2, z: 32.1, w: 1.5, k: 'circle' }), .1, L.PLAIN, [146, 128, 114]); flat(M, pl, ring({ u: pl.W / 2, z: 32.25, w: 1.2, k: 'circle' }), .14, L.WIN_ONE, frameW, { uv: 'one' }); for (let u = .3; u < pl.W; u += .7) slab(M, pl, u, u + .35, 35.1, 35.75, .16, dark, L.BRICK, { notop: true }); slab(M, pl, 0, pl.W, 35.75, 36.1, .2, [104, 80, 72], L.BRICK); }
    const e = [F(-3.4, -3.4), F(3.4, -3.4), F(3.4, 3.4), F(-3.4, 3.4)]; e.forEach((p, i) => { const s = e[(i + 1) % 4]; roof(M, [[...p, 35.95], [...s, 35.95], [...c, 39.7]], L.SLATE, [112, 104, 96]); }); M.poly([...e].reverse().map((p) => [...p, 35.93]), e.map(() => [0, 0]), L.PLAIN, [180, 176, 166], { shade: .7 }); M.box(c[0], c[1], 39.5, .06, .06, .9, L.PLAIN, steel, {}); }
  // rim of the yellow store
  run(M, [[-273.66, 800.94], [-287.33, 825.67], [-300.78, 809.79]], [[0, 14.55], [.3, 14.62], [.3, 14.9], [0, 14.92]], L.PLAIN, [196, 192, 180]); { const pl = plane([-273.66, 800.94], [-287.33, 825.67]); slab(M, pl, 0, pl.W, 9.75, 10.15, .06, [176, 170, 156], L.PLAIN, { ends: false }); slab(M, pl, 0, pl.W, g - .3, g + .35, .08, [120, 116, 108]); }
  // steel canopy and pipes at the foot of the gantry
  { const pl = plane([-261.33, 771.9], [-273.66, 800.94]); M.poly([pl.P(13.2, 14.6, 3.4), pl.P(20.6, 14.6, 3.4), pl.P(20.6, 16.2, .1), pl.P(13.2, 16.2, .1)], [[0, 0], [4, 0], [4, 2], [0, 2]], L.LEAD, [128, 130, 126], { two: true }); for (const u of [13.4, 17, 20.4]) { beam(M, pl.P(u, g, 3.2), pl.P(u, 14.5, 3.2), .18, .18, steel); beam(M, pl.P(u, 11.2, 0), pl.P(u, 11.2, 3.2), .16, .16, steel); } M.poly([pl.P(13.2, 11.3, 3.4), pl.P(20.6, 11.3, 3.4), pl.P(20.6, 11.3, 0), pl.P(13.2, 11.3, 0)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [96, 98, 96], { two: true }); railing(M, [pl.P(13.2, 11.3, 3.4), pl.P(20.6, 11.3, 3.4)], 1.1, steel); }
}

// ==== Loading gantry over the quay: two lattice arms joined above the water
function gantry(M, { far, H }) {
  const col = [84, 96, 100], a = [[-267.4, 792.3], [-242.1, 801.7]], b = [[-261.6, 786.7], [-239.5, 795.9]], z = 11.9, h = 1.3;
  if (far) { for (const [p, q] of [a, b]) beam(M, [...p, z + .6], [...q, z + .6], .5, 1.1, col); return; }
  truss(M, [...a[0], z], [...a[1], z], 1.15, h, 9, col, { floor: [104, 106, 104] }); truss(M, [...b[0], z], [...b[1], z], .9, h, 8, col, { floor: null }); truss(M, [...a[1], z], [...b[1], z], .8, h, 3, col, { floor: null });
  railing(M, [[a[0][0], a[0][1], z + h], [a[1][0], a[1][1], z + h]], 1.05, col);
  for (const [t, foot] of [[.3, 0], [.53, 0], [.63, 0]]) for (const [p, q] of [a, b]) { const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; beam(M, [x, y, H(x, y) - .4], [x, y, z], .28, .28, col); if (t > .6) { const X = p[0] + (q[0] - p[0]) * .93, Y = p[1] + (q[1] - p[1]) * .93; beam(M, [x, y, z - 4.6], [X, Y, z], .16, .16, col); } }
  for (const t of [.3, .63]) { const e = [a, b].map(([p, q]) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); strip(M, [...e[0], z - 1], [...e[1], z - 4.5], .16, col, [.93, .36, 0]); strip(M, [...e[0], z - 4.5], [...e[1], z - 1], .16, col, [.93, .36, 0]); }
}

// ==== Werkwarenhuis: brick store with an overhang, white metering tower, front building, and the pellet silo on legs you walk under
const pellet = [[-307.45, 761.28], [-301.39, 776.58], [-308.88, 779.5], [-307.53, 783.24], [-314.71, 786.09], [-322.08, 766.91]];
function werkwarenhuis(M, api) {
  const { far, H } = api, inP = (x, y) => inRing(x, y, [[-307.2, 760.6], [-300.8, 776.9], [-308.2, 779.8], [-307, 783.6], [-314.9, 786.8], [-318.7, 777.2], [-319.4, 777.4], [-322.8, 766.7]]);
  const kind = (f) => { const [x, y] = mid(f), t = max(...f.rings[0].map((p) => p[2])); return inP(x, y) && t > 20 ? null : t > 30 ? 'toren' : t > 21 ? 'grijs' : y < 779.5 && x < -329 ? 'voor' : t < 15.2 ? 'laag' : 'pak'; };
  shell(M, api, {
    walls: (n, f) => { const k = kind(f); return !k ? null : k === 'toren' ? [L.BOARDS, sheet] : k === 'grijs' ? [L.BOARDS, [186, 188, 184]] : k === 'laag' ? [L.BOARDS, [170, 172, 168]] : [L.BRICK, k === 'voor' ? [126, 84, 70] : red]; },
    roofs: (n, f) => kind(f) ? [L.FLATROOF, [92, 92, 90]] : null,
    holes: ({ W, g, low, top, f, n, edge }) => { const k = kind(f); if (!edge || W < 2) return []; if (k === 'pak') return [...rows(W, 0, max(1, round(W / 3.9)), [[14.1, 2.6, 1, { p: L.WIN_BAND, pc: [206, 206, 198], d: .14, sill: [150, 142, 130] }]], .5), ...(low < 8 ? rows(W, g, max(1, round(W / 5.5)), [[.1, 3.6, 3.7, { p: L.WIN_BAND, pc: [52, 54, 58], d: .2 }]], .8) : [])]; if (k === 'voor') return low < 8 ? rows(W, g, max(1, round(W / 4.2)), [[.7, 3.1, 2.1, { p: L.WIN_BAND, pc: [214, 212, 204], d: .14 }], [4, 3.1, 1.6, { p: L.WIN_BAND, pc: [214, 212, 204], d: .14 }], [7, 3.1, 1.6, { p: L.WIN_BAND, pc: [214, 212, 204], d: .14 }]], .5) : []; return []; } });
  const o = { layer: L.BOARDS, col: [196, 200, 198], far }; // pellet silo: closed boxes on a steel table, open steel frame above the cladding
  for (let i = 0; i < 6; i++) { const a = pellet[i], b = pellet[(i + 1) % 6]; wall(M, a, b, 11.8, i === 3 || i === 5 || i === 4 ? 26 : 24, o); }
  M.poly(pellet.map((p) => [...p, 24.2]), pellet.map((p) => [p[0] / 4, p[1] / 4]), L.PLAIN, [104, 88, 78], {}); if (far) return; M.poly([...pellet].reverse().map((p) => [...p, 11.8]), pellet.map(() => [0, 0]), L.PLAIN, [96, 98, 98], { shade: .7 });
  const T = (u, v) => [-322.08 + .932 * u + .363 * v, 766.91 - .359 * u + .932 * v]; // u along the short side (to the east), v to the north
  for (let u = .5; u < 16; u += 5) for (let v = .5; v < 20.5; v += 4.9) { const p = T(u, v); if (!inRing(...p, pellet)) continue; beam(M, [...p, H(...p) - .2], [...p, 11.9], .32, .32, [120, 124, 122]); beam(M, [...p, 24.1], [...p, 30], .22, .22, rust); const q = T(u + 2.5, v + 2.4); if (inRing(...q, pellet)) M.frustum(q[0], q[1], 10, .35, 11.8, 1.6, 4, L.PLAIN, [128, 130, 128], { rot: .42, shade: .8 }); }
  for (const z of [26.9, 29.9]) { for (let u = .5; u < 16; u += 5) { const a = T(u, .5), b = T(u, u > 11 ? 10 : 20.2); beam(M, [...a, z], [...b, z], .2, .26, rust); } for (let v = .5; v < 20.5; v += 4.9) { const a = T(.5, v), b = T(v > 15 ? 6 : 15.5, v); beam(M, [...a, z], [...b, z], .18, .24, z < 28 ? [176, 170, 150] : rust); } }
  for (const [u, v] of [[.5, .5], [.5, 10.3], [10.5, .5]]) { const a = T(u, v), b = T(u + (v < 1 && u > 5 ? 5 : 0), v + (u < 5 ? 4.9 : 0)); strip(M, [...a, 26.9], [...b, 29.9], .14, rust, u < 5 ? [-.93, .36, 0] : [-.36, -.93, 0]); }
  // overhang with the terrace, awning-like shade and the letters-free sign band of the front building
  { const p = plane([-341.89, 780.57], [-337.56, 778.9]); slab(M, p, 0, p.W, 6.3, 6.9, .1, [110, 108, 102]); }
  for (const [x, y, z, r] of [[-314.6, 813.9, 36.1, 2.1], [-303.6, 826.5, 38.5, .9], [-309.2, 828.6, 36.2, 1.1]]) M.box(x, y, z, r, r * .8, 2.2, L.BOARDS, [170, 172, 170], { rot: -.37, tl: L.PLAIN });
  { const e = [[-300.6, 822.87, 36.2], [-304.5, 813.7, 36.2], [-305.3, 811, 36.2], [-309.6, 809.7, 36.2]]; railing(M, e, 1.1, steel, { step: 2.4 }); beam(M, [-322.4, 812.6, 36], [-322.4, 812.6, 41.6], .12, .12, steel); beam(M, [-321, 812.6, 39.6], [-323.8, 812.6, 39.6], .1, .1, steel); }
}

// ==== Soy-meal silo (1965): concrete table, corrugated tower, red steel frame beside it
function schroten(M, api) {
  const { far, H } = api, r = [[-293.3, 843.15], [-305.19, 852.34], [-312.17, 843.43], [-300.21, 834.18]], g = 6.4;
  for (let i = 0; i < 4; i++) { const W = hypot(r[(i + 1) % 4][0] - r[i][0], r[(i + 1) % 4][1] - r[i][1]); wall(M, r[i], r[(i + 1) % 4], 11.4, 28.4, { layer: L.BOARDS, col: [204, 208, 208], far }); wall(M, r[i], r[(i + 1) % 4], g - .5, 11.4, { layer: L.BRICK, col: [132, 92, 76], g, far, holes: rows(W, g, 3, [[2.4, 2.9, 1.7, { p: L.WIN_BAND, pc: [120, 100, 86], d: .1 }], ...(i === 3 ? [[.1, 2.4, 2, { p: L.SHUTTER, pc: [150, 44, 40], d: .08 }]] : [])], .5) }); }
  deck(M, r, 28.4, bit, { rim: far ? 0 : .3, rc: [214, 216, 214] }); if (far) return;
  const a = [-311, 842.3], b = [-303, 836.3], c = [-306.2, 832], d = [-314.2, 838.1], z = [11, 16, 20.5, 25.2]; // steel frame with pipes between this silo and the tower
  for (const p of [a, b, c, d]) beam(M, [...p, p === a || p === b ? 9.8 : H(...p)], [...p, 25.4], .3, .3, rust);
  for (const h of z) { for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) beam(M, [...p, h], [...q, h], .22, .3, rust); M.poly([a, b, c, d].reverse().map((p) => [...p, h]), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [96, 60, 50], { two: true }); }
  M.box(-307, 836.2, 16.1, 1.6, 1.2, 3.4, L.BOARDS, [84, 128, 100], { rot: .65, tl: L.PLAIN }); drum(M, -309.6, 837.8, 16.1, 25.2, .5, 7, L.PLAIN, [196, 186, 160], {}); drum(M, -311.6, 838.9, 11, 20.4, .35, 6, L.PLAIN, [206, 178, 96], {});
  M.box(-309.4, 846.6, 6.2, 5.2, 1.1, 3.6, L.BOARDS, [188, 192, 190], { rot: .91 });
}

// ==== The 21 silos: three rows of seven steel drums, 6.1 m wide; galleries on top; elevator tower at the end. The outer rows are painted.
const NE = [[-360.06, 892.73], [-354.97, 888.54], [-349.85, 884.28], [-344.86, 880.08], [-339.75, 875.8], [-334.67, 871.6], [-329.6, 867.41]], MI = [[-364.14, 887.67], [-359.06, 883.48], [-353.93, 879.22], [-348.94, 875.03], [-343.83, 870.74], [-338.75, 866.55], [-333.68, 862.35]], SW = [[-368.4, 882.67], [-363.31, 878.48], [-358.19, 874.22], [-353.2, 870.02], [-348.09, 865.74], [-343.01, 861.54], [-337.94, 857.34]];
const paper = [222, 216, 202], pick = (l, v) => l[((floor(v) % l.length) + l.length) % l.length], wob = (k, z, s) => sin(k * 1.7 + z * 9 + s) + sin(k * .9 - z * 14 + s * 2);
/** Our own compositions: k = facet counted from the middle of the visible side (-8..8), z = 0..1 */
const ART = {
  bands: (c) => (k, z, s) => pick(c, (k * .55 + z * 11 + wob(k, z, s) * .7)), waves: (a, b) => (k, z, s) => sin(z * 46 + sin(k * .75 + s) * 2.6 + k * .5) > 0 ? a : b,
  drips: (bg, c) => (k, z, s) => { const top = .62 + .1 * sin(k * 2.1 + s), low = .08 + .3 * abs(sin(k * 3.7 + s)); return z < top && z > low && abs(k) < 6 ? pick(c, k * .8 + 30 + (z > .45 ? 1 : 0)) : bg; },
  shape: (bg, c) => (k, z, s) => { const w = 5.2 * Math.sqrt(max(0, 1 - ((z - .5) / .43) ** 2)) + wob(k, z, s) * .5; return abs(k) < w ? pick(c, k * .5 + z * 8 + wob(z * 3, k * .1, s) + 40) : bg; },
  gems: (bg, c) => (k, z, s) => { const u = floor((k + 30) / 2.01), v = floor(z * 9); return (u * 7 + v * 5 + floor(s * 3)) % 4 && z > .12 && z < .93 ? pick(c, u * 3 + v * 2 + ((k + z * 18 | 0) & 1) + s) : bg; },
};
const north = [ART.gems([232, 230, 222], [[40, 74, 150], [236, 232, 220], [220, 190, 60], [60, 120, 180]]), ART.shape([40, 44, 78], [[150, 90, 190], [60, 170, 190], [30, 30, 44], [220, 220, 226]]), ART.shape(paper, [[226, 200, 188], [206, 90, 80], [236, 226, 214]]), ART.shape(paper, [[44, 70, 66], [120, 60, 110], [70, 130, 80], [24, 28, 32]]), ART.shape([28, 30, 38], [[226, 120, 60], [80, 180, 130], [190, 60, 120], [240, 200, 90], [60, 90, 170]]), ART.drips([42, 78, 150], [[232, 110, 40], [190, 40, 110], [240, 180, 50], [150, 40, 90]]), ART.waves([28, 28, 30], [236, 234, 228])];
const south = [ART.shape([40, 190, 170], [[34, 90, 66], [146, 160, 50], [236, 226, 206], [24, 60, 54]]), ART.gems([222, 60, 50], [[40, 60, 120], [240, 140, 40], [60, 170, 90], [200, 40, 50], [40, 120, 200]]), ART.gems(paper, [[120, 96, 140], [206, 200, 212], [84, 160, 146], [70, 60, 90]]), ART.shape(paper, [[190, 50, 90], [226, 150, 160], [120, 40, 70]]), ART.shape(paper, [[60, 180, 160], [200, 70, 120], [236, 222, 214]]), ART.shape(paper, [[150, 110, 80], [110, 80, 60], [206, 190, 170]]), null];
function silos(M, api) {
  const { far, H } = api, zt = 25.2, n = far ? 8 : 20, out = Math.atan2(.769, .639), g = 6.45;
  const row = (l, art, dir) => l.forEach(([x, y], i) => { const f = art?.[i], z0 = min(g, H(x, y)) - .3; drum(M, x, y, z0, zt, 3.05, n, L.PLAIN, [214, 209, 196], { cc: [176, 160, 140], rot: far ? 0 : dir, rings: f && !far ? 17 : 1, paint: f && (far ? () => f(0, .5, i) : (k, z) => { const q = k + .5 - (k + .5 > n / 2 ? n : 0); return abs(q) <= 7.6 ? f(q * .8, z, i) : [214, 209, 196]; }) }); if (!far) { M.frustum(x, y, zt, 3.1, zt + .35, 1.6, 8, L.PLAIN, [184, 170, 150], { cap: true }); } });
  row(NE, north, out); row(MI, null, 0); row(SW, south, out + PI);
  const top = [196, 194, 186], side = [104, 106, 108], gal = (a, b) => { const p = plane(a, b), W = p.W, w = 1.15, e = 25.5, z = 27.7; for (const s of [1, -1]) { const q = s > 0 ? [p.P(-1.6, 0, w), p.P(W + 1, 0, w)] : [p.P(W + 1, 0, -w), p.P(-1.6, 0, -w)]; wall(M, q[0], q[1], e, z, { layer: L.BOARDS, col: side }); roof(M, [[...q[0].slice(0, 2), z], [...q[1].slice(0, 2), z], [...(s > 0 ? p.P(W + 1, 28.5) : p.P(-1.6, 28.5))], [...(s > 0 ? p.P(-1.6, 28.5) : p.P(W + 1, 28.5))]], L.LEAD, top); } const c = [p.P(-1.6, e, -w), p.P(-1.6, e, w), p.P(-1.6, z, w), p.P(-1.6, 28.5), p.P(-1.6, z, -w)]; M.poly(c, c.map((q, i) => [i / 5, q[2] / 2]), L.BOARDS, side, {}); };
  gal(NE[0], NE[6]); gal(MI[0], MI[6]); gal(SW[0], SW[6]); gal(SW[0], NE[0]);
  const head = [[-325.4, 866.2], [-328.6, 870.1], [-338.9, 857.6], [-335.6, 853.6]]; prism(M, head, 27.4, 33.6, L.BOARDS, beige, { cap: L.PLAIN, cc: [206, 204, 194] }); // head house across the rows
  const foot = [[-323.67, 859.17], [-326.68, 861.65], [-331.95, 855.23], [-328.93, 852.76]]; prism(M, foot, g - .4, 30.9, L.BOARDS, beige, { g, cap: L.FLATROOF, cc: bit }); if (far) return;
  { const p = plane(foot[3], foot[0]); for (const z of [9.6, 15, 20.5, 26]) for (const u of [2, 6.2]) pane(M, p, u, z, 1.2, 1, L.WIN_BAND, [150, 146, 130]); pane(M, p, 4.1, g, 2, 2.4, L.SHUTTER, [120, 118, 108]); }
  beam(M, [-334.4, 855.6, 33.6], [-334.4, 855.6, 39.4], .14, .14, steel); beam(M, [-335.6, 855.6, 37.6], [-333.2, 855.6, 37.6], .1, .1, steel);
  // open roof girders between the silos and the halls, on a beam along the silos
  { const a = [-364.9, 875.1], b = [-336.2, 848.7]; beam(M, [...a, 8.9], [...b, 8.9], .2, .35, steel); for (let i = 0; i < 9; i++) { const t = i / 8.2, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], x = -372.2 + i * 4.18, y = 838.75 + (-329.39 - x) / 46.31 * 17.66; beam(M, [...p, H(...p) - .2], [...p, 8.9], .2, .2, steel); truss(M, [...p, 8.3], [x, y, 8.3], .1, .95, 7, [120, 116, 108], { floor: null, rail: true, t: .13 }); } }
  // small tank, conveyor to the soy-meal silo, wide low conveyor, and the one to the quay
  drum(M, -341.56, 851.12, 9.4, 19, 1.45, 9, L.PLAIN, [206, 200, 184], { rings: 1 }); for (const [u, v] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) beam(M, [-341.56 + u, 851.12 + v, 6.3], [-341.56 + u, 851.12 + v, 9.5], .16, .16, steel);
  truss(M, [-324.6, 857.4, 24.5], [-311.4, 847.4, 25.2], 1.3, 2, 7, rust); truss(M, [-327.2, 852.6, 8.5], [-309.6, 838.6, 8.5], 2.2, 1.3, 8, steel, { floor: [128, 130, 128] }); truss(M, [-325.4, 861.2, 9.4], [-318, 871.5, 8.6], 1.3, 1.4, 5, steel); for (const [x, y] of [[-319.2, 869.8], [-321.3, 846.9]]) beam(M, [x, y, H(x, y) - .3], [x, y, 8.7], .25, .25, steel);
}

// ==== Kaaihallen: two gabled sheds, KAAIHALLEN in big letters on the western roof
function kaaihallen(M, api) {
  const { far } = api, g = 6.5, P = [-397.03, 801.72], Q = [-375.7, 856.41], S = [-350.82, 783.71], R = [-329.39, 838.75], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ze = 11.7, zr = 15.4;
  const s = [0, .25, .5, .75, 1].map((t) => lerp(P, S, t)), n = [0, .25, .5, .75, 1].map((t) => lerp(Q, R, t)), zs = [ze, zr, ze, zr, ze], W = hypot(S[0] - P[0], S[1] - P[1]), top = zs.map((z, i) => [W * i / 4, z]);
  const door = (u, w, h, c) => ({ u, z: g, w, h, d: .12, p: L.SHUTTER, pc: c });
  wall(M, P, S, g - .5, top, { layer: L.BOARDS, col: cream, g, far, holes: [door(9, 4.6, 4.4, [92, 104, 116]), door(17, 3.2, 3.4, [58, 60, 66]), door(33, 5, 4.4, [92, 104, 116]), { u: 40, z: g, w: 2.4, h: 2.6, d: .1, p: L.WIN_BAND, pc: [60, 62, 66] }] });
  wall(M, R, Q, g - .5, top.map(([u, z]) => [u, z]), { layer: L.BOARDS, col: cream, g, far, holes: [door(12, 4.6, 4.4, [92, 104, 116]), door(37, 4.6, 4.4, [92, 104, 116])] });
  const lw = hypot(Q[0] - P[0], Q[1] - P[1]); wall(M, Q, P, g - .5, ze, { layer: L.BOARDS, col: cream, g, far, holes: [door(14, 4.4, 4.2, [70, 72, 78]), door(44, 4.4, 4.2, [92, 104, 116])] }); wall(M, S, R, g - .5, ze, { layer: L.BOARDS, col: [204, 198, 180], g, far, holes: [door(20, 4.2, 4, [70, 72, 78]), door(41, 4.2, 4, [120, 60, 50])] });
  const rc = [[214, 216, 218], [236, 236, 236], [78, 80, 84], [148, 150, 152]]; for (let i = 0; i < 4; i++) roof(M, [[...s[i], zs[i]], [...s[i + 1], zs[i + 1]], [...n[i + 1], zs[i + 1]], [...n[i], zs[i]]], L.LEAD, rc[i]); if (far) return;
  { const c = (u, v, o = .08) => { const a = lerp(P, Q, v), b = lerp(s[1], n[1], v); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, ze + (zr - ze) * u + o]; }; // letters read from the west: the top points to the ridge, the text runs from north to south
    letters(M, (a, b) => c(.22 + b / 11.6, .785 - a * .655 / lw), 'KAAIHALLEN', 6.2, [40, 42, 48]); for (let k = 0; k < 9; k++) M.poly([c(.04, .02 + k * .02, .06), c(.9, .02 + k * .02, .06), c(.9, .037 + k * .02, .06), c(.04, .037 + k * .02, .06)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [52, 72, 96], {}); }
  for (const [a, b] of [[Q, P], [S, R]]) { const pl = plane(a, b); for (let u = 4; u < pl.W - 4; u += 6.1) { strip(M, pl.P(u, g + .2, .1), pl.P(u + 2.4, g + 2.4, .1), .24, [92, 78, 66], [...pl.n, 0]); strip(M, pl.P(u + 2.4, g + 2.4, .1), pl.P(u, g + 4.7, .1), .24, [92, 78, 66], [...pl.n, 0]); } }
  for (const [x, y, r, z0, z1] of [[-338.4, 828.6, 1.75, 12.6, 20.6], [-339.6, 825.3, 1.75, 12.6, 20.6]]) { drum(M, x, y, z0, z1, r, 9, L.LEAD, [208, 204, 190], {}); M.frustum(x, y, z1, r + .05, z1 + 1.1, .3, 9, L.PLAIN, [196, 190, 174], { cap: true }); }
  M.box(-347.1, 804.2, 13.4, 2.5, 2.2, 10.1, L.BOARDS, [206, 206, 200], { rot: 1.2, tl: L.PLAIN }); truss(M, [-344.8, 803, 16.6], [-325.4, 796.1, 17.1], 1.1, 1.5, 9, [150, 152, 150]); truss(M, [-351, 785.8, 9.6], [-341, 781.4, 10], 1, 1.3, 5, [150, 152, 150]);
}

// ==== Bridges with the mill, and the quay crane with its yellow cabin
function bruggen(M, { far }) { truss(M, [-306.6, 808.2, 20.9], [-279.4, 799.4, 20.6], 1.7, 2.2, far ? 3 : 12, rust, { roofCol: null }); truss(M, [-308.4, 782.4, 24.2], [-292.6, 776, 24.9], 2.3, 2.5, far ? 2 : 7, rust); if (!far) truss(M, [-311, 789.3, 12.6], [-303, 785.8, 12.6], 1.6, 1.4, 4, steel); }
function kraan(M, { far, H }) {
  const x = -303.7, y = 867.1, z = 9.2, y2 = [206, 160, 44], wt = [224, 224, 218]; drum(M, x, y, 2, z, 2.1, 10, L.CONCRETE, [186, 182, 172], {}); drum(M, x, y, z, z + .9, 1.5, 8, L.PLAIN, steel, {}); const a = Math.atan2(867.1 + 1 - 882.4, x + 301.4); // boom points north-east, over the water
  M.box(x, y, z + .9, 2.2, 1.5, 2.5, L.BOARDS, wt, { rot: 1.42, tl: L.PLAIN }); if (far) return; M.box(x + 1.4, y + 1.2, z + 1, 1.2, .8, 2.2, L.WIN_BAND, y2, { rot: 1.42, tl: L.PLAIN, tc: y2, s: .45 });
  const b = [x + .3, y + 1.8, z + 2.4], e = [x + 2.2, y + 14.4, z + 9.6]; for (const s of [.45, -.45]) { beam(M, [b[0] + s, b[1], b[2]], [e[0] + s * .3, e[1], e[2]], .12, .12, wt); beam(M, [b[0] + s, b[1], b[2] + 1], [e[0] + s * .3, e[1], e[2] + .2], .1, .1, wt); for (let k = 0; k < 12; k++) { const f = (t, h) => [b[0] + s + (e[0] + s * .3 - b[0] - s) * t, b[1] + (e[1] - b[1]) * t, b[2] + (e[2] - b[2]) * t + h * (1 - .8 * t)]; strip(M, f(k / 12, k & 1 ? 1 : 0), f((k + 1) / 12, k & 1 ? 0 : 1), .07, wt, [1, 0, 0]); } }
  beam(M, [x - .2, y - .8, z + 3.4], [x, y - .2, z + 7.2], .16, .16, wt); strip(M, [x, y - .2, z + 7.2], e, .05, steel, [1, 0, 0]); strip(M, [x, y - .2, z + 7.2], [x - .3, y - 2, z + 3.4], .05, steel, [1, 0, 0]); strip(M, e, [e[0], e[1], 5], .04, steel, [1, 0, 0]); M.box(e[0], e[1], 4.1, .5, .3, .9, L.PLAIN, [96, 72, 48], {});
  drum(M, -311.27, 876.73, 1.6, 8.8, 1.9, 10, L.CONCRETE, [176, 168, 152], { cc: [196, 190, 176] }); drum(M, -311.27, 876.73, 8.1, 8.5, 2.3, 10, L.PLAIN, rust, { cc: rust }); M.box(-315.3, 873.6, 5.6, 1.6, 2.1, 2.7, L.LEAD, [176, 180, 170], { rot: .9 });
}
// ==== The painted fire brigade hut on the bank and the striped hut on the jetty
function hutje(M, { far, H }) { const c = [-259.55, 803.6], rot = .395, z = min(H(...c), 6.1) - .4, h = 7.7, pl = (i) => { const e = [[-3.8, -1.35], [3.8, -1.35], [3.8, 1.35], [-3.8, 1.35]].map(([u, v]) => [c[0] + u * cos(rot) - v * sin(rot), c[1] + u * sin(rot) + v * cos(rot)]); return plane(e[i], e[(i + 1) % 4]); }; for (let i = 0; i < 4; i++) { const p = pl(i); flat(M, p, [[0, z], [p.W, z], [p.W, h], [0, h]], 0, L.BRICK, [226, 222, 214]); if (!far) for (let u = -3; u < p.W; u += .9) { const q = [[u, 5], [u + .45, 5], [u + 2.6, h], [u + 2.15, h]].map(([a, b]) => [min(p.W, max(0, a)), b]); flat(M, p, q, .02, L.PLAIN, [206, 44, 44]); } } const q = [0, 1, 2, 3].map((i) => pl(i).P(0, h)); M.poly(q, [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, bit, {});
}

export default [
  { id: 'd1-mengfabriek', naam: 'Mengfabriek', soort: 'gebouw', bag: '0796100001007344', build: mengfabriek },
  { id: 'd1-laadbrug', at: [-255, 792], build: gantry },
  { id: 'd1-werkwarenhuis', naam: 'Werkwarenhuis', soort: 'gebouw', bag: '0796100000273990', open: [pellet], build: werkwarenhuis },
  { id: 'd1-schrotensilo', bag: '0796100001007346', build: schroten },
  { id: 'd1-silos', naam: 'Tramkadesilo’s', soort: 'gebouw', bag: '0796100001029171', build: silos },
  { id: 'd1-kaaihallen', naam: 'Kaaihallen', soort: 'gebouw', bag: '0796100000234940', build: kaaihallen },
  { id: 'd1-luchtbruggen', at: [-297, 795], build: bruggen },
  { id: 'd1-havenkraan', bag: '0796100001021823', build: kraan },
  { id: 'd1-brandweerhuisje', bag: '0796100001018554', build: hutje },
];
