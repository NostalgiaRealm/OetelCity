// Shapes of the things at a stop. Own axes: +x = the direction in which the bus drives, +z = away from the road, y = 0 on the paving. The sizes come from photos (docs/ov-haltes.md).
import * as THREE from 'three';
import { Builder } from '../../world/furniture.js';
import { cityGeometry } from '../../world/pool.js';

const STAAL = [152, 156, 158], BLAUW = [36, 54, 104], VEL = [30, 92, 176], WIT = [238, 239, 237], ZWART = [30, 33, 36], KAST = [46, 53, 58], DAK = [186, 192, 196], RUIT = [112, 128, 134];
/** Upright plate seen from the side n = [x, z] points to; (x, y, z) = its middle. */
function plaat(b, x, y, z, n, w, h, col, shade = 1) { const u = [n[1] * w / 2, -n[0] * w / 2], t = h / 2; b.quad([x - u[0], y - t, z - u[1]], [x + u[0], y - t, z + u[1]], [x + u[0], y + t, z + u[1]], [x - u[0], y + t, z - u[1]], [n[0], 0, n[1]], col, undefined, shade); }
const beide = (f) => { f(1); f(-1); }, maak = (f) => { const b = new Builder(0, 0); f(b); return cityGeometry(b); }, tint = (b, van) => { for (let i = van; i < b.C.length; i += 4) b.C[i + 3] = 255; };

/** Pole with the panel (bottom 2.03 m, top 2.63 m) and the case with the timetable. */
export const PANEEL = { x: .034, y: 2.33, w: .44, h: .6 }, TIJDEN = { x: .034, y: 1.5, w: .33, h: .467 };
export const paal = () => maak((b) => { b.cone(0, 0, 0, .036, 2.66, .036, 8, STAAL); b.box(0, 2.03, 0, .062, .6, .44, 0, [206, 210, 212]); b.box(0, 1.25, 0, .062, .5, .36, 0, STAAL);
  beide((s) => { const n = [s, 0], x = s * .033; plaat(b, x, 2.33, 0, n, .43, .59, WIT); plaat(b, x + s * .001, 2.574, 0, n, .43, .108, VEL); plaat(b, x + s * .001, 2.4, 0, n, .43, .042, ZWART); plaat(b, x + s * .001, 2.255, 0, n, .43, .24, VEL); plaat(b, x, 1.5, 0, n, .33, .467, WIT); plaat(b, x + s * .001, 1.71, 0, n, .33, .045, VEL); }); });
export const paalVer = () => maak((b) => { b.cone(0, 0, 0, .04, 2.05, .04, 4, STAAL); b.box(0, 2.03, 0, .06, .6, .44, 0, WIT); beide((s) => { plaat(b, s * .034, 2.36, 0, [s, 0], .43, .34, VEL); }); });

/** Shelter: 4.1 x 1.5 m. blauw = the common type with round blue posts, curved roof and a lit showcase at the rear end; otherwise the plain silver-grey one of the inner city. */
const boog = (z) => 2.42 + .24 * (1 - (z / .78) ** 2);
export const NAAM = { x: 2.112, y: 2.4, w: 1.02, h: .149 }, POSTER = { x: 1.98, dx: .092, y: 1.32, w: 1.12, h: 1.68 };
export const abri = (blauw) => maak((b) => {
  if (blauw) { const S = [-.78, -.5, -.2, .2, .5, .78];
    for (let i = 0; i < 5; i++) { const p = S[i], q = S[i + 1], n = [0, .95, (p + q) * .4], y0 = boog(p), y1 = boog(q); b.quad([-2.1, y1, q], [2.1, y1, q], [2.1, y0, p], [-2.1, y0, p], n, DAK); b.quad([-2.1, y0 - .03, p], [2.1, y0 - .03, p], [2.1, y1 - .03, q], [-2.1, y1 - .03, q], [0, -1, 0], [214, 222, 224]); beide((s) => { const f = s > 0 ? [[2.1, 2.3, q], [2.1, 2.3, p], [2.1, y0, p], [2.1, y1, q]] : [[-2.1, 2.3, p], [-2.1, 2.3, q], [-2.1, y1, q], [-2.1, y0, p]], g = f.map(([x, y, z]) => [x - s * .05, y, z]); b.quad(...f, [s, 0, 0], BLAUW); b.quad(g[1], g[0], g[3], g[2], [-s, 0, 0], BLAUW); }); }
    beide((s) => b.box(0, 2.34, s * .77, 4.2, .09, .05, 0, BLAUW)); for (const x of [-1.95, -.65, .65, 1.95]) b.cone(x, 0, .66, .042, 2.36, .042, 7, BLAUW); b.cone(1.95, 0, -.5, .042, 2.36, .042, 7, BLAUW);
    b.box(-1.98, 0, 0, .12, .42, 1.0, 0, BLAUW); b.box(-1.98, .4, 0, .17, 1.84, 1.24, 0, ZWART); const v = b.C.length; beide((s) => plaat(b, -1.98 + s * .087, 1.32, 0, [s, 0], 1.12, 1.68, [222, 224, 220])); tint(b, v); beide((s) => { plaat(b, -1.98 + s * .089, .78, 0, [s, 0], .9, .16, [236, 236, 230]); }); }
  else { b.box(0, 2.36, 0, 4.2, .07, 1.56, 0, RUIT); beide((s) => { b.box(0, 2.35, s * .77, 4.24, .1, .05, 0, STAAL); b.box(s * 2.08, 2.35, 0, .06, .1, 1.5, 0, STAAL); }); b.quad([-2.05, 2.345, -.74], [2.05, 2.345, -.74], [2.05, 2.345, .74], [-2.05, 2.345, .74], [0, -1, 0], [166, 180, 184]); for (const x of [-1.98, -.66, .66, 1.98]) b.box(x, 0, .66, .07, 2.36, .07, 0, STAAL); beide((s) => b.box(s * 1.98, 0, -.42, .07, 2.36, .07, 0, STAAL)); }
  b.box(0, .2, .66, 3.96, .05, .04, 0, blauw ? BLAUW : STAAL); b.box(-.15, .44, .4, 2.2, .045, .36, 0, [148, 152, 154]); for (const x of [-1.05, -.15, .75]) { b.box(x, 0, .42, .05, .44, .28, 0, STAAL); b.box(x, .48, .4, .03, .2, .32, 0, STAAL); } // bench
  b.box(1.32, 1.02, .62, .62, .86, .03, 0, STAAL); plaat(b, 1.32, 1.45, .602, [0, -1], .56, .8, WIT); plaat(b, 1.32, 1.8, .6, [0, -1], .56, .08, VEL); for (let i = 0; i < 6; i++) plaat(b, 1.32, 1.7 - i * .1, .6, [0, -1], .5, .03, [172, 182, 196]);
});
export const abriVer = (blauw) => maak((b) => { b.box(0, 2.38, 0, 4.2, blauw ? .2 : .1, 1.54, 0, blauw ? DAK : RUIT); const K = blauw ? BLAUW : STAAL; for (const x of [-1.95, 1.95]) b.box(x, 0, .62, .1, 2.38, .1, 0, K); if (blauw) { const v = b.C.length; b.box(-1.98, .1, 0, .16, 2.1, 1.2, 0, [214, 216, 212]); tint(b, v); b.box(2.08, 2.3, 0, .06, .3, 1.4, 0, BLAUW); } b.box(0, .44, .4, 2.2, .06, .36, 0, [148, 152, 154]); });
/** Panes of the shelter: back wall and the open end, ordinary three.js shape with uv in metres. zij = both ends. */
export function glas(zij) { const P = [], N = [], U = [], I = []; const ruit = (a, b, n) => { const o = P.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push(a[0], .26, a[1], b[0], .26, b[1], b[0], 2.3, b[1], a[0], 2.3, a[1]); for (let i = 0; i < 4; i++) N.push(...n); U.push(0, .26, l, .26, l, 2.3, 0, 2.3); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }; ruit([-1.93, .67], [1.93, .67], [0, 0, 1]); ruit([1.96, -.4], [1.96, .64], [1, 0, 0]); if (zij) ruit([-1.96, -.4], [-1.96, .64], [-1, 0, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

/** Display of a stop: dark case of 1.15 x 0.92 m that hangs towards the road; seen from both sides. The post is a thing of its own: at the bus station the case hangs on the portal. */
export const KAST_Z = -.655, KAST_Y = 3.1;
export const scherm = () => maak((b) => { b.box(0, KAST_Y - .47, KAST_Z, .2, .94, 1.17, 0, KAST); beide((s) => b.box(0, KAST_Y + s * .3, -.03, .07, .07, .14, 0, STAAL)); beide((s) => { const n = [s, 0], x = s * .1005, z = (u) => KAST_Z + s * (.575 - u); plaat(b, x, KAST_Y, KAST_Z, n, 1.12, .88, [38, 44, 48]); plaat(b, x + s * .001, KAST_Y - .07, z(.683), n, .776, .49, [12, 14, 13]); plaat(b, x + s * .001, KAST_Y - .075, z(.204), n, .178, .53, [222, 226, 228]); for (let i = 0; i < 4; i++) plaat(b, x + s * .002, KAST_Y + .13 - i * .076, z(.6 - (i % 3) * .03), n, .5 - (i % 3) * .06, .028, [150, 98, 22]); }); });
export const mast = () => maak((b) => { b.cone(0, 0, 0, .062, 3.62, .062, 8, STAAL); b.cone(0, 0, 0, .1, .04, .1, 8, STAAL); });
/** Bin on a post beside the pole; blue in the streets, grey at the bus station (tint). */
export const bak = () => maak((b) => { b.box(0, 0, .13, .06, .9, .05, 0, STAAL); const v = b.C.length; b.box(0, .22, -.02, .36, .72, .27, 0, [255, 255, 255]); b.box(0, .94, -.02, .38, .06, .29, 0, [235, 235, 235]); tint(b, v); plaat(b, 0, .83, -.157, [0, -1], .26, .09, [16, 18, 22]); });
export const bank = () => maak((b) => { b.box(0, .43, 0, 1.5, .045, .36, 0, [148, 152, 154]); for (const x of [-.6, 0, .6]) { b.box(x, 0, 0, .05, .43, .26, 0, STAAL); b.box(x, .47, 0, .03, .18, .32, 0, STAAL); } });

/** Case of a train display, 1 x 1 x 1 around its middle, screen on the +z side; the scale of the instance makes it the right size. hang 'roof': two rods upwards, 'post': a post down. */
export const treinkast = (paal) => maak((b) => { b.box(0, -.5, 0, 1, 1, 1, 0, [16, 44, 118]); plaat(b, 0, 0, .515, [0, 1], .95, .9, [11, 42, 120]); plaat(b, 0, -.33, .53, [0, 1], .95, .2, [206, 212, 226]); for (const [x, y, w, h] of [[-.33, .24, .22, .16], [.0, .3, .3, .07], [.03, .13, .38, .14]]) plaat(b, x, y, .53, [0, 1], w, h, [196, 206, 232]); if (paal) b.cone(0, -3.5, 0, .055, -.5, .055, 8, STAAL); else for (const x of [-.3, .3]) b.box(x, .5, 0, .025, 1.1, .12, 0, [70, 76, 82]); });
/** The large screen of the bus station on two posts, 2.4 x 1.5 m, bottom at 2 m. */
export const GROOT = { w: 2.3, h: 1.4, y: 2.78, z: .1 };
export const groot = () => maak((b) => { b.box(0, 2.03, 0, 2.44, 1.52, .18, 0, KAST); beide((s) => { b.box(s * 1.05, 0, 0, .1, 2.05, .12, 0, STAAL); plaat(b, 0, 2.78, s * .0915, [0, s], 2.3, 1.4, [22, 27, 32]); plaat(b, 0, 3.4, s * .0925, [0, s], 2.3, .16, VEL); }); });
