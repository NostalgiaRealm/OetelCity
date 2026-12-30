// Fort Crèvecoeur (1587, rebuilt about 1735) and the discharge sluice at the mouth of the Dieze. The ramparts and moats are in the ground of the city itself (measured by the laser); here stand the things of brick on it.
// Measured: place, size and height of the powder magazine and both casemates (height model, register, aerial photos of 2021 and 2026), sluice building with its two round towers, piers and bridges (3D model, register).
// After a photograph (encyclopedia of the city): end wall of the magazine with its small window in a stone frame, straight casemate wall with a row of upright bricks and an arched door. In 2026 white tents stand over the magazine and the
// western casemate for the repairs: left out. Invented: the other end walls, panels and windows of the sluice building (no photograph found), the inside of the doors (dark).
import { L, cos, sin, PI, min, max, hypot, P, kans, mantel, flat, slab, plane, wall, roof, ring, band, balk, bar, los, hek, plaat, cone, ngon, N0 } from './d9-kit.mjs';
const STEEN = [146, 116, 102], OUD = [150, 134, 122], GRAS = [128, 138, 88], NATUUR = [196, 190, 176], DONKER = [34, 32, 30], HOUT = [112, 96, 76], CREME = [226, 214, 180], BETON = [168, 166, 158], STAAL = [84, 92, 92];

/** Frame of an object: c = middle [x, y], a = direction of its long axis. Q(s, w) = place s along the axis and w to its left. */
const stelsel = (c, a) => { const l = hypot(...a), t = [a[0] / l, a[1] / l], n = [-t[1], t[0]]; return (s, w) => [c[0] + t[0] * s + n[0] * w, c[1] + t[1] * s + n[1] * w]; };

// ---- powder magazine: a vault below a steep brick cover, sides worn by the weather, grass on the ridge
function kruithuis(M, api) {
  const Q = stelsel([-2609.2, 5078], [1, -.045]), s0 = -7.1, s1 = 7.1, W = 5.1, zg = 5.7, zv = 7.9, zt = 11.9, t = .7, om = (s) => [[s, -W, zg], [s, W, zg], [s, W, zv], [s, t, zt], [s, -t, zt], [s, -W, zv]], K = ([s, w, z]) => [...Q(s, w), z];
  for (const [s, u] of [[s1, 1], [s0, -1]]) { // end walls
    const a = Q(s, -W * u), b = Q(s, W * u), poly = om(s).map(([, w, z]) => [w * u + W, z]); if (u < 0) poly.reverse(); const oost = u > 0;
    const pl = wall(M, a, b, zg, zt, { layer: L.BRICK, col: STEEN, poly, far: api.far, holes: oost ? [{ u: W, z: 8.1, w: .95, h: 1.35, p: L.PLAIN, pc: DONKER, d: .55, rc: [84, 74, 68] }] : [] }); if (api.far) continue;
    if (oost) band(M, pl, ring({ u: W, z: 8.1, w: .95, h: 1.35 }), .2, .1, L.CONCRETE, NATUUR); // stone frame
    slab(M, pl, W - t - .1, W + t + .1, zt - .05, zt + .12, .1, GRAS, L.GRIND, { back: -.5 });
    for (let k = 0; k < 9; k++) { const w = -4 + k + .5 * kans(k, s, 1), h = .3 + .5 * kans(k, s, 2), z = zv + .5 + (zt - zv - 1.2) * (1 - Math.abs(w) / W) * kans(k, s, 3); flat(M, pl, [[W + w, z], [W + w + .5 + h * .4, z], [W + w + .4, z + h * .4], [W + w, z + h * .3]], .02, L.BRICK, [122, 98, 86], { shade: .97 }); } // broken places
  }
  for (const v of [1, -1]) { const m = om(0), A = [[s0, v * W, zv], [s1, v * W, zv], [s1, v * t, zt], [s0, v * t, zt]].map(K); roof(M, v > 0 ? [...A].reverse() : A, L.BRICK, OUD); void m; const p = Q(s0, v * W), q = Q(s1, v * W); wall(M, v > 0 ? q : p, v > 0 ? p : q, zg, zv, { layer: L.BRICK, col: STEEN, far: api.far }); }
  roof(M, [[s0, -t, zt], [s1, -t, zt], [s1, t, zt], [s0, t, zt]].map(K), L.GRIND, GRAS);
  // porch on the west side, 3.2 m wide and 9.2 m NAP high
  const p = [Q(s0 - 3.6, -1.6), Q(s0 + .2, -1.6), Q(s0 + .2, 1.6), Q(s0 - 3.6, 1.6)]; for (let i = 0; i < 4; i++) if (i !== 1) wall(M, p[i], p[(i + 1) % 4], zg, 9.05, { layer: L.BRICK, col: STEEN, far: api.far, holes: i === 3 && !api.far ? [{ u: 1.6, z: 6.35, w: 1.05, h: 1.95, k: 'seg', p: L.D_PLANK, pc: [92, 78, 62], d: .35 }] : [] });
  plaat(M, [Q(s0 - 3.7, -1.7), Q(s0 + .1, -1.7), Q(s0 + .1, 1.7), Q(s0 - 3.7, 1.7)], 9.05, 9.2, [170, 160, 146], L.CONCRETE, {}); if (api.far) return;
  // grass and bushes on the ridge and along the foot, posts with wire round it (as on the photograph)
  for (let k = 0; k < 15; k++) { const c = Q(s0 + .4 + k * .98, (kans(k, 5, 2) - .5) * 1.1), r = .5 + .35 * kans(k, 4, 1); cone(M, ngon(...c, r, 6, k), zt - .02, [c[0] + .1, c[1], zt + .16 + .26 * kans(k, 6, 3)], L.GRIND, [118 + 24 * kans(k, 7, 1), 134, 78]); }
  for (const v of [1, -1]) for (let k = 0; k < 7; k++) { const f = .08 + k * .135, w = v * (W + (t - W) * f), z = zv + (zt - zv) * f, c = Q(s1 - .3 - .25 * kans(k, v, 1), w); cone(M, ngon(...c, .42, 5, k), z - .22, [c[0] + .12, c[1], z + .22 + .2 * kans(k, v, 2)], L.GRIND, [126, 138, 82]); } // plants on the worn edge above the end wall
  const H = [[-12.5, -9.5], [11.5, -9.5], [11.5, 8.5], [-12.5, 8.5]]; for (let i = 0; i < 4; i++) { const a = Q(...H[i]), b = Q(...H[(i + 1) % 4]), l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 3); for (let k = 0; k < n; k++) { const f = (j) => { const x = a[0] + (b[0] - a[0]) * j / n, y = a[1] + (b[1] - a[1]) * j / n; return [x, y, api.H(x, y)]; }, u = f(k), v = f(k + 1); M.box(u[0], u[1], u[2] - .2, .1, .1, 1.35, L.PLAIN, HOUT); for (const z of [.55, 1]) bar(M, [u[0], u[1], u[2] + z], [v[0], v[1], v[2] + z], .025, [120, 120, 116]); } }
}

// ---- casemates: a brick vault with earth and grass on it, straight end wall with the door
function kazemat({ c, a, s0, s1, w0, w1, zg, zt, nis = [] }) {
  return (M, api) => {
    const Q = stelsel(c, a), zv = zg + 1.05, n = api.far ? 4 : 10, B = (w1 - w0) / 2, m = (w0 + w1) / 2, boog = Array.from({ length: n + 1 }, (_, k) => { const f = PI * k / n; return [m - B * cos(f), zv + (zt - zv) * sin(f) ** .8]; });
    for (let k = 0; k < n; k++) { const [p, z] = boog[k], [q, y] = boog[k + 1]; roof(M, [[...Q(s0, q), y], [...Q(s0, p), z], [...Q(s1, p), z], [...Q(s1, q), y]], L.GRIND, GRAS); }
    for (const [w, A, C] of [[w0 - .04, s0, s1], [w1 + .04, s1, s0]]) { const pl = wall(M, Q(A, w), Q(C, w), zg - .8, zv + .1, { layer: L.BRICK, col: STEEN, far: api.far }); if (!api.far) for (const s of nis) { const u = Math.abs(s - A); slab(M, pl, u - .55, u + .55, zv - .5, zv + .55, .12, NATUUR, L.CONCRETE, { back: -.6 }); flat(M, pl, [[u - .3, zv - .2], [u + .3, zv - .2], [u + .3, zv + .25], [u - .3, zv + .25]], .13, L.PLAIN, DONKER); } }
    // front: straight wall, half a metre thick, with a row of upright bricks on top and an arched door
    const deur = (W, p, q) => { const u = W * .79, x = p[0] + (q[0] - p[0]) * .79, y = p[1] + (q[1] - p[1]) * .79, l = hypot(q[0] - p[0], q[1] - p[1]), g = max(zg, api.H(x + (q[1] - p[1]) / l * .5, y - (q[0] - p[0]) / l * .5)) + .02; return { u, z: g, w: 1.1, h: min(1.8, zt - .3 - g), k: 'seg', p: L.PLAIN, pc: DONKER, d: .5, rc: [90, 76, 68] }; };
    const F = (s, u, o) => { const p = Q(s, u > 0 ? w0 - .25 : w1 + .25), q = Q(s, u > 0 ? w1 + .25 : w0 - .25), W = hypot(q[0] - p[0], q[1] - p[1]); return [wall(M, p, q, zg - .8, zt + .1, { layer: L.BRICK, col: STEEN, far: api.far, holes: o && !api.far ? [deur(W, p, q)] : [] }), W, o && !api.far ? deur(W, p, q) : null]; };
    for (const [s, u, d] of [[s0 - .5, -1, 1], [s0, 1, 0], [s1 + .5, 1, 0], [s1, -1, 0]]) { const [pl, W, g] = F(s, u, d); if (api.far || (s !== s0 - .5 && s !== s1 + .5)) continue; for (let k = 0; k * .125 < W; k++) if (k % 2 === 0) slab(M, pl, k * .125, k * .125 + .115, zt + .1, zt + .3, .02, [136 + 22 * kans(k, s, 1), 104, 90], L.BRICK, { back: -.52 }); if (g) band(M, pl, ring(g), .24, .03, L.BRICK, [124, 88, 76]); }
    for (const s of [s0 - .5, s1]) plaat(M, [Q(s, w0 - .25), Q(s + .5, w0 - .25), Q(s + .5, w1 + .25), Q(s, w1 + .25)], zt + .08, zt + .14, [128, 96, 84], L.BRICK, {});
  };
}

// ---- discharge sluice (1965): four lift gates between five piers, machine building over them, two half round towers for the winches
const D = [.995, -.0985], sluis = {
  c: [-2154, 4900], as: () => [1, 0], soffiet: [L.CONCRETE, BETON], rand: { h: .3, d: .12, col: [96, 100, 100] }, dak: () => [L.GRIND, [92, 94, 94]], muur: (i) => i.top > 12 && i.low > 9 ? [L.PLAIN, CREME] : [L.PLAIN, CREME],
  banden: (i) => i.low < 6.6 ? [[7.05, L.CONCRETE, BETON]] : null,
  gat: (i) => i.low > 9 || i.W < 3 ? [] : [...Array.from({ length: Math.floor(i.W / 4) }, (_, k, n = Math.floor(i.W / 4)) => ({ u: (k + .5) * i.W / n, z: 8.6, w: 2.2, h: .75, p: L.R_STROOK, pc: [84, 92, 96], d: .12 }))],
  na(M, pl, i) { if (i.low < 6.6 && i.W > .8) slab(M, pl, 0, i.W, 5.9, 7.08, .1, BETON, L.CONCRETE); if (i.low > 9 || i.W < 6) return; const n = Math.floor(i.W / 4); for (let k = 0; k <= n; k++) { const u = min(i.W - .1, max(.1, k * i.W / n)); slab(M, pl, u - .09, u + .09, 7.05, i.top - .1, .07, [204, 192, 158]); } },
};
function spuisluis(M, api) {
  mantel(M, api, sluis); if (api.far) return;
  // steel gate plates in the four bays on the river side, between the round noses of the piers (outline of the works: register)
  const X = (n) => -2148.12 - (n - 4900.9) * .1; for (const n of [4921.8, 4913.9, 4905.9, 4897.9]) { const pl = plane([X(n - 2.95), n - 2.95], [X(n + 2.95), n + 2.95]), W = pl.W; slab(M, pl, 0, W, 1.4, 5.5, .06, STAAL, L.PLAIN); for (const z of [2.3, 3.3, 4.3, 5.3]) slab(M, pl, 0, W, z, z + .16, .2, [66, 74, 74]); for (const f of [.03, .35, .65, .97]) slab(M, pl, W * f - .09, W * f + .09, 1.4, 5.5, .16, [72, 80, 80]); }
  // line of orange floats that keeps boats away, in the arc of the aerial photo
  const B = [[-2122.6, 4928.6], [-2125.6, 4922], [-2127.8, 4914.5], [-2128.9, 4907], [-2128.9, 4900.5], [-2128, 4896.2]], w = 2.25; for (let i = 0; i < B.length - 1; i++) { const a = B[i], b = B[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.1), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let k = 0; k < n; k++) { const s = (k + .5) * l / n, x = a[0] + t[0] * s, y = a[1] + t[1] * s; balk(M, [x - t[0] * .4, y - t[1] * .4, w], [x + t[0] * .4, y + t[1] * .4, w], .34, .34, [232, 138, 36]); } }
}
void hek; void N0; void D; void P;
export default [
  { id: 'd9-kruithuis', bag: '0796100001027287-ahn', naam: 'Kruithuis Fort Crèvecoeur', soort: 'bouwwerk', build: kruithuis },
  { id: 'd9-kazemat-west', at: [-2606.3, 5217.6], naam: 'Kazemat Fort Crèvecoeur', soort: 'bouwwerk', build: kazemat({ c: [-2606.3, 5217.6], a: [.885, -.466], s0: -7.7, s1: 6.9, w0: -4.1, w1: 3.1, zg: 6.4, zt: 9 }) },
  { id: 'd9-kazemat-oost', at: [-2496.6, 5146.6], naam: 'Kazemat Fort Crèvecoeur', soort: 'bouwwerk', build: kazemat({ c: [-2496.6, 5146.6], a: [.79, -.613], s0: -7.3, s1: 7.5, w0: -3.6, w1: 3.2, zg: 6.3, zt: 8.45, nis: [-3.4, 2.6] }) },
  { id: 'd9-spuisluis', bag: P('0796100000252939'), naam: 'Spuisluis Crèvecoeur', soort: 'bouwwerk', build: spuisluis },
];
