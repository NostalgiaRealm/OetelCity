// Willemspoort: the 185 m long wall along the main road with the two rows of parking canopies behind it. Measured (BGT, AHN): the line, the slope of
// both roofs and the three gaps in the second row. From street pictures of 2025: light concrete foot, dark upright boards, dark sloping roof panels.
import { L, plane, vlak, doos, balk, dist } from './d2-kit.mjs';

const LIJN = [[-1621.8, -449.6], [-1583.4, -487.8], [-1531.8, -542.8], [-1488.4, -577.3]], hout = [92, 70, 56], paneel = [46, 56, 70], staal = [70, 74, 78], beton = [190, 186, 176], IN = 4.4; // IN = level of the parking places
const RIJ2 = [[0, 1, 36], [0, 45, 54.2], [1, 0, 32], [1, 41, 75.4], [2, 0, 11], [2, 20, 55]], RIJ1 = [[0, 0, 54.2], [1, 0, 37.7], [1, 37.7, 75.4], [2, 0, 55.4]]; // [part of the line, from, to]
const sloot = (M, pl, a, b, o0, z0, o1, z1, far) => { const n = far ? 1 : Math.max(1, Math.round((b - a) / 5)); for (let i = 0; i < n; i++) { const u = a + (b - a) * i / n, w = a + (b - a) * (i + 1) / n; M.poly([pl.P(u, z0, -o0), pl.P(w, z0, -o0), pl.P(w, z1, -o1), pl.P(u, z1, -o1)], [[0, 0], [2, 0], [2, 2], [0, 2]], L.D2_GLAS, paneel, { two: true });
  if (!far) { for (const [o, z] of [[o0, z0], [o1, z1]]) if (o > .5) balk(M, pl.P(u + .1, IN - .1, -o), pl.P(u + .1, z, -o), .14, .14, L.PLAIN, staal); balk(M, pl.P(u + .1, z0 - .12, -o0), pl.P(u + .1, z1 - .12, -o1), .12, .16, L.PLAIN, staal); } }
  if (!far) for (const [o, z] of [[o0, z0], [o1, z1]]) balk(M, pl.P(a, z - .06, -o), pl.P(b, z - .06, -o), .12, .2, L.PLAIN, staal); };
const deel = (oost) => (M, { far, H }) => { const mijn = ([i, a, b]) => (i * 100 + (a + b) / 2 > 137.7) === oost, seg = LIJN.slice(1).map((b, i) => plane(LIJN[i], b));
  for (const r of RIJ1.filter(mijn)) { const [i, a, b] = r, pl = seg[i], n = Math.max(1, Math.round((b - a) / 9)); sloot(M, pl, a, b, -.35, 8.22, 5.7, 10.85, far);
    for (let k = 0; k < (far ? 1 : n); k++) { const u = a + (b - a) * k / (far ? 1 : n), w = a + (b - a) * (k + 1) / (far ? 1 : n), g = Math.min(H(...pl.P(u, 0, 1).slice(0, 2)), H(...pl.P(w, 0, 1).slice(0, 2))) - .4; vlak(M, pl, u, w, g, IN - .1, .22, L.CONCRETE, beton, {}); vlak(M, pl, u, w, IN - .1, 8.25, .14, L.BOARDS, hout, { uv: [(w - u) / 1.2, 1] }); if (!far) { doos(M, pl, u - .05, u + .05, IN - .1, 8.2, .2, L.PLAIN, [58, 46, 40], { b: .1 }); M.poly([pl.P(u, IN - .1, .22), pl.P(w, IN - .1, .22), pl.P(w, IN - .1, .1), pl.P(u, IN - .1, .1)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, beton, {}); } }
    if (!far) vlak(M, plane(pl.P(b, 0, 0).slice(0, 2), pl.P(a, 0, 0).slice(0, 2)), 0, b - a, IN - .1, 8.25, .02, L.BOARDS, hout, { uv: [(b - a) / 1.2, 1] }); } // inside of the wall
  for (const [i, a, b] of RIJ2.filter(mijn)) sloot(M, seg[i], a, b, 11.2, 9.2, 17, 7.5, far); };
export default [{ id: 'd2-parkeerwand-west', at: [-1592, -480], build: deel(false) }, { id: 'd2-parkeerwand-oost', at: [-1520, -551], build: deel(true) }];
