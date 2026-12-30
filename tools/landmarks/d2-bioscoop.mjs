// Cinema block in the Paleiskwartier, Bordeslaan / Magistratenlaan (2018): one building in the register, three in the street. Measured: outline (BAG), roof heights (3DBAG),
// plan of the parts (aerial photo of 2026). From two photos (Wikimedia Commons, "Kinepolis Den Bosch", seen from the train; archello.com, project page of the
// hotel next door): dark red brick slab with four rows of 23 narrow windows, glass corner over four storeys, glass ground floor with a light concrete end.
// Assumed: the west and north side of the slab (same rows), the white cinema box below its edge, the front between the two.
import { L, plane, vlak, doos, gevel, glas, balk, plaat, rand, dist, min, sin, PI } from './d2-kit.mjs';
import { naam } from './d1-kit.mjs';

const O = [-934.1, -482.9], T = [.25202, .96772], N = [T[1], -T[0]], F = (u, v) => [O[0] + N[0] * u + T[0] * v, O[1] + N[1] * u + T[1] * v]; // u = east of the front on the Magistratenlaan, v = north
const steen = [L.BRICK, [93, 55, 50]], wit = [226, 226, 222], glasK = [92, 104, 110], donker = [58, 60, 64], beton = [188, 184, 174], Z = 31.4, V = 49.7, W = 15.7, BG = 12.3;

function bioscoop(M, api) {
  const far = api.far, G = min(api.H(...F(1, 5)), api.H(...F(1, 40))), wand = (a, b) => plane(F(...a), F(...b)), ring = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => F(...p));
  // rows of narrow windows: from u0, n of them; sills at 16.15, 19.55, 22.95 and 26.3 m NAP
  const rijen = (a, b, z0, u0, n) => { const A = F(...a), B = F(...b), w = dist(A, B); return gevel(M, A, B, z0, Z, far ? { muur: steen, far: 'plat', vak: 3.4, h: 3.4, raam: { w: 1.6, h: 2.4, z: .7 } } : { muur: steen, n: 1, lagen: [19.2 - z0, 3.4, 3.4, Z - 26], raam: (i, j) => Array.from({ length: n }, (_, k) => ({ du: u0 + .5 + 1.78 * k - w / 2, w: 1, z: [16.15 - z0, .35, .35, .3][j], h: 2.5, d: .34, pc: donker, rc: [74, 44, 40] })) }); };
  const kap = (r, z) => { plaat(M, r, z - .5, L.FLATROOF, [178, 180, 180]); if (!far) rand(M, r, z + .04, { uit: .05, h: .12, b: .35, col: [104, 66, 60] }); };

  // ---- brick slab along the street
  const e = rijen([0, 0], [0, V], BG, 6.6, 23), z = rijen([-W, 0], [0, 0], BG, 0, 0); rijen([0, V], [-W, V], G - .5, 2.2, 6); rijen([-W, V], [-W, 0], 17.1, 3, 25); kap(ring(-W, 0, 0, V), Z);
  vlak(M, e, 0, 6, G - .5, BG, 0, L.CONCRETE, beton, { g: G }); vlak(M, e, 41.2, V, G - .5, BG, 0, ...steen, { g: G }); vlak(M, z, 0, W, G - .5, BG, 0, L.CONCRETE, beton, { g: G });
  glas(M, e, 6, 41.2, G, BG, { d: -.45, vak: 1.6, rij: 2.13, col: donker, tint: glasK, bars: !far, dik: .07, diep: .1 }); vlak(M, e, 6, 41.2, G - .5, G + .12, -.4, L.CONCRETE, [150, 150, 146]);
  for (const [pl, u0, u1] of [[z, W - 6.6, W + .12], [e, -.12, 4]]) glas(M, pl, u0, u1, 15.9, 28.7, { d: .12, vak: 1.65, rij: 3.2, col: donker, tint: glasK, bars: !far, dik: .06, diep: .06 }); // glass corner
  if (!far) {
    for (const [pl, u0, u1] of [[z, W - 6.6, W + .12], [e, -.12, 4]]) for (let k = 0; k <= 4; k++) doos(M, pl, u0, u1, 15.75 + k * 3.2, 16.05 + k * 3.2, .17, L.PLAIN, [44, 46, 50], { b: 0 }); vlak(M, z, W - 6.6, W - 6.54, 15.9, 28.7, .13, L.PLAIN, donker);
    M.poly([e.P(6, BG, -.45), e.P(41.2, BG, -.45), e.P(41.2, BG, 0), e.P(6, BG, 0)], [[0, 0], [8, 0], [8, .2], [0, .2]], L.PLAIN, [88, 52, 47], { shade: .6 });
    for (const [pl, u] of [[z, W - 3.1], [e, 7.6]]) { naam(M, pl, 'KINEPOLIS', u, 29.25, .72, wit, .12); naam(M, pl, 'BIOSCOOP', u + .75, 30.1, .32, wit, .12); }
    for (const [u, v, a, b, h] of [[-9.5, 8, 2.2, 5.5, 1.5], [-12.5, 5, 3, 2, 1.1], [-7, 44, 5, 2, .9]]) M.box(...F(u, v), Z - .5, a, b, h, L.D2_ALU, [186, 190, 192], { rot: plane(F(0, 0), F(1, 0)).rot });
  }
  // ---- court between them: low roof with a sail
  const X = -29.7; vlak(M, wand([X, 0], [-W, 0]), 0, X * -1 - W, G - .5, 18, 0, L.D2_ALU, [198, 200, 198]); vlak(M, wand([-W, V], [X, V]), 0, X * -1 - W, G - .5, 18, 0, ...steen); plaat(M, ring(X, 0, -W, V), 17.1, L.SLABS, [150, 150, 148]);
  const zz = wand([X, 0], [-W, 0]), zn = wand([-W, V], [X, V]); for (const pl of [zz, zn]) { doos(M, pl, 0, pl.W, 17.75, 18.1, .06, L.PLAIN, wit, { b: -.3, ends: false }); vlak(M, plane(pl.Q(pl.W, -.3), pl.Q(0, -.3)), 0, pl.W, 17.1, 18, 0, L.PLAIN, [200, 200, 198]); }
  glas(M, zz, 1.2, 12.8, BG - .4, 17.2, { d: .05, vak: 1.93, rij: 2.6, col: donker, tint: glasK, bars: !far });
  { const nu = far ? 2 : 6, nv = far ? 2 : 6, p = (i, j) => { const a = i / nu, b = j / nv; return [...F(X + .3 + 13.4 * a, 1 + 17 * b), 19.1 + 2.1 * sin(PI * a) * (.55 + .45 * sin(PI * b)) + 1.1 * (1 - b) * (1 - a)]; }; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) M.poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], [[i / nu, j / nv], [(i + 1) / nu, j / nv], [(i + 1) / nu, (j + 1) / nv], [i / nu, (j + 1) / nv]], L.PLAIN, [206, 188, 156], { two: true }); // beige sail
    if (!far) { for (const [a, b] of [[0, 0], [nu, 0], [0, nv], [nu, nv]]) { const q = p(a, b); balk(M, [q[0], q[1], 17.1], q, .12, .12, L.PLAIN, [150, 152, 154]); } for (const [u, v] of [[-26, 24], [-20, 23], [-24, 34], [-19, 38], [-26, 43]]) { M.box(...F(u, v), 17.1, 2.2, 2.2, .7, L.PLAIN, [92, 94, 96], {}); M.box(...F(u, v), 17.8, 1.9, 1.9, .5, L.PLAIN, [88, 116, 66], {}); } } }
  // ---- white cinema box: louvres under a broad white edge
  const B = [[X, .4], [X, V], [-58.6, V], [-58.6, .4]], TOP = 24.2; for (let i = 0; i < 4; i++) { const a = B[(i + 3) % 4], b = B[i], pl = wand(a, b), hof = i === 1; // walls: south, east (over the court), north, west
    const pp = pl, laag = hof ? 17.1 : G - .5; if (!hof) { vlak(M, pp, 0, pp.W, laag, 9.6, 0, L.D2_ALU, [104, 108, 112], { g: G }); vlak(M, pp, -.25, pp.W + .25, 9.6, TOP - 1.3, .25, L.D2_LAMEL, [206, 208, 206]); if (!far) M.poly([pp.P(0, 9.6, 0), pp.P(pp.W, 9.6, 0), pp.P(pp.W + .25, 9.6, .25), pp.P(-.25, 9.6, .25)], [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, [150, 152, 150], { shade: .6 }); } else vlak(M, pp, -.25, pp.W + .25, laag, TOP - 1.3, .25, L.D2_LAMEL, [206, 208, 206]);
    doos(M, pp, -.4, pp.W + .4, TOP - 1.3, TOP, .42, L.PLAIN, [236, 237, 234], { b: 0 }); vlak(M, plane(pp.Q(pp.W, -.35), pp.Q(0, -.35)), 0, pp.W, 20.6, TOP, 0, L.PLAIN, [204, 206, 204]); M.poly([pp.P(0, TOP, 0), pp.P(pp.W, TOP, 0), pp.P(pp.W, TOP, -.35), pp.P(0, TOP, -.35)], [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, [236, 237, 234], {}); }
  plaat(M, ring(-58.6, .4, X, V), 20.6, L.FLATROOF, [158, 160, 160]); const hoog = ring(-54.6, 18, -34, V - 1.2); hoog.forEach((a, i) => { const b = hoog[(i + 1) % 4]; vlak(M, plane(a, b), 0, dist(a, b), 20.6, 23.7, 0, L.D2_ALU, [190, 193, 194]); }); plaat(M, hoog, 23.7, L.FLATROOF, [182, 184, 184]);
  if (!far) { const rot = plane(F(0, 0), F(1, 0)).rot; for (const [u, v, n, m] of [[-44.5, 34, 9, 13], [-50.5, 30, 2, 12]]) { const q = [[-n / 2, -m / 2], [n / 2, -m / 2], [n / 2, m / 2], [-n / 2, m / 2]].map(([a, b]) => [...F(u + a, v + b), 23.95]); M.poly(q, [[0, 0], [n / 2, 0], [n / 2, m / 2], [0, m / 2]], L.ZONPANEEL, [128, 128, 128], {}); } for (const [u, v, a, b, h] of [[-46, 7, 3, 9, 1.8], [-40, 5, 2.2, 6, 1.5], [-51.5, 6, 2.4, 7, 1.4], [-44, 13.5, 10, 2.6, 2]]) M.box(...F(u, v), 20.6, a, b, h, L.D2_ALU, [188, 191, 192], { rot }); } // solar panels, air handling
}

export default [{ id: 'd2-bioscoop', naam: 'Kinepolis', soort: 'gebouw', bag: '0796100001008806', build: bioscoop }];
