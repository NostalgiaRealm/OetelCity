// The white front block of the big vocational college on the Onderwijsboulevard (number 3): a skin round one block of a much larger building in the register, so nothing is replaced.
// Measured: the outline and heights of the block (3D model, laser). From one photo on Wikimedia Commons: 20 white panels a floor, glass corners, five double Y-shaped columns under the long side,
// the dark window in a blue frame, two open windows, the glass ground floor and the pale strip on top. Invented: the short sides and the back (same panels).
// The upper floors stand .9 m further out than the register says: the walls of the building behind them remain, and the columns need the depth.
import { L, plane, grow, los, slab, vlak, glaswand, tekst, min } from './d7-kit.mjs';
const RING = [[-1142.8, 144.55], [-1132.6, 184.9], [-1157.55, 191.1], [-1167.85, 150.9]], UIT = .9, WIT = [226, 231, 231], PANEEL = [205, 213, 213], BETON = [186, 170, 146], BLAUW = [34, 62, 116], RUIT = [112, 146, 166], N0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
const LIJF = 7.4, TOP = 20.6, RIJ = [[8, 11.5], [12.2, 15.7], [16.4, 19.9]];
function build(M, api) {
  const { far, H } = api, R = grow(RING, UIT), g = 3.06;
  R.forEach((a, k) => {
    const pl = plane(a, R[(k + 1) % 4]), W = pl.W, z0 = k === 2 ? 14 : LIJF, q = (u0, u1, a0, a1, d, la, c, uv = N0, shade = 1) => los(M, [pl.P(u0, g + a0, d), pl.P(u1, g + a0, d), pl.P(u1, g + a1, d), pl.P(u0, g + a1, d)], uv, la, c, { shade }), E = [[.3, .3], [.7, .3], [.7, .7], [.3, .7]];
    if (far) { q(0, W, z0, TOP, 0, L.PLAIN, [212, 219, 219]); return; }
    const n = k & 1 ? 12 : 20, h = .85, p = (W - 2 * h) / n, U = (i) => h + i * p, lang = k === 0; q(0, W, z0, TOP, 0, L.PLAIN, PANEEL);
    for (const [i, [a0, a1]] of RIJ.entries()) { if (a0 < z0) continue; for (const [u0, u1] of [[0, h], [W - h, W]]) q(u0, u1, a0, a1, .03, L.WIN_ONE, RUIT, E); for (let j = 0; j <= n; j++) if (!(lang && i < 2 && j > 12 && j < 16)) q(U(j) - .07, U(j) + .07, a0, a1, .05, L.PLAIN, [238, 242, 243]); }
    for (const [a0, a1] of [[LIJF, 8], [11.5, 12.2], [15.7, 16.4], [19.9, TOP]]) if (a0 >= z0) slab(M, pl, 0, W, g + a0, g + a1, .14, WIT, L.PLAIN, { ends: false });
    M.poly([pl.P(0, g + TOP), pl.P(W, g + TOP), pl.P(W - .75, g + TOP, -.75), pl.P(.75, g + TOP, -.75)], N0, L.PLAIN, WIT, {}); q(.75, W - .75, TOP, 22.2, -.75, L.PLAIN, [200, 211, 211]);
    if (k === 2) return; // the back stands against the older building: only the top floor shows
    M.poly([pl.P(.75, g + LIJF, -.8), pl.P(W - .75, g + LIJF, -.8), pl.P(W, g + LIJF), pl.P(0, g + LIJF)], N0, L.PLAIN, BETON, { shade: .7 }); const gr = min(H(...pl.P(2, 0).slice(0, 2)), H(...pl.P(W - 2, 0).slice(0, 2))) - g;
    glaswand(M, pl, .8, W - .8, [g + gr, g + gr + 3.1, g + LIJF], { p: p * 1.02, d: -.78, col: [52, 56, 60], glas: [74, 94, 102] }); slab(M, pl, .3, W - .3, g + 6.45, g + LIJF, -.05, BETON, L.PLAIN, { back: -.7, notop: true });
    const Y = lang ? 5 : 3; for (let i = 0; i < Y; i++) for (const s of [-1, 1]) {
      const m = W / 2 + (i - (Y - 1) / 2) * 8.1, P = (u, z, d) => pl.P(m + s * u, g + z, d), f = (pts, c = BETON, shade = 1) => los(M, s > 0 ? pts : [...pts].reverse(), N0, L.PLAIN, c, { shade }), v = -.05, b = -.7, zi = 4.65, zo = 4;
      f([P(.08, gr + .6, v), P(.9, gr + .6, v), P(.9, zo, v), P(.08, zi, v)]); f([P(.08, zi, v), P(.9, zo, v), P(3.35, 6.45, v), P(1.88, 6.45, v)]); f([P(.9, gr, v), P(.9, gr, b), P(.9, zo, b), P(.9, zo, v)], BETON, .86); f([P(.9, zo, v), P(.9, zo, b), P(3.35, 6.45, b), P(3.35, 6.45, v)], BETON, .7); f([P(.08, zi, b), P(.08, zi, v), P(1.88, 6.45, v), P(1.88, 6.45, b)]); f([P(.08, gr - .2, v + .01), P(.92, gr - .2, v + .01), P(.92, gr + .6, v + .01), P(.08, gr + .6, v + .01)], [74, 76, 78]);
    }
    if (!lang) return; const [u0, u1, a0, a1] = [U(12), U(16), 7.95, 15.75]; q(u0, u1, a0, a1, .16, L.DAMWAND, [96, 98, 101], [[0, 0], [8, 0], [8, 3], [0, 3]]); // the large window with slats
    for (const [b0, b1, c0, c1] of [[u0 - .1, u0 + .28, a0, a1], [u1 - .28, u1 + .1, a0, a1], [u0, u1, a0, a0 + .3], [u0, u1, a1 - .3, a1]]) slab(M, pl, b0, b1, g + c0, g + c1, .34, BLAUW, L.PLAIN, { back: .14 }); q(u0, u1, 11.75, 12, .2, L.PLAIN, [30, 42, 66]);
    for (const [i, j] of [[0, 2], [1, 16], [1, 19]]) q(U(j) + .07, U(j + 1) - .07, ...RIJ[i], .04, L.WIN_ONE, RUIT, E); ['KONING', 'WILLEM I', 'COLLEGE'].forEach((t, i) => tekst(M, pl, t, U(2), g + 18.7 - i * .85, .62, [72, 78, 84], { d: .16, th: .13 })); // the name as plain text
  });
}
export default [{ id: 'c2-willem1', naam: 'Koning Willem I College', soort: 'school', at: [-1150.3, 167.9], build }];
