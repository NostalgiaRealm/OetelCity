// Dungense brug (1951): narrow drawbridge over the Zuid-Willemsvaart. The deck itself comes from the levels module; here stands what makes the bridge recognisable.
// Measured: place and slope of the balance beams, portal, counterweight, rows of guide piles and signal arms (AHN laser heights and aerial photo 2025). Colours from the aerial photo.
// Estimated: thickness of the parts, shape of the posts, the signal boards on the arms (the photo shows a dark board, the laser a peak of 5 m).
import { L, beam, limb, frame } from './d1-kit.mjs';

const P0 = L.PLAIN, BL = [112, 162, 198], HOUT = [92, 80, 66], WIT = [234, 234, 228], ZWART = [38, 40, 42], ROT = 1.337, C = [4436.84, -949.55], DEK = 6.71, HW = 2.02;
function brug(M, { far }) {
  const F = frame(...C, ROT), top = (u) => 12 + u * .222, B = (p, q, w, h, c = BL) => beam(M, F(...p), F(...q), w, h, c); // u along the road to the end of the leaf (north), v across
  for (const s of [-HW, HW]) {
    B([-5.1, s, top(-5.1)], [6.3, s, top(6.3)], .3, .46);
    M.box(...F(0, s), DEK - .3, .26, .2, 12 - DEK + .1, P0, BL, { rot: ROT }); if (far) continue;
    M.box(...F(0, s), DEK - .3, .42, .34, .62, P0, [176, 174, 166], { rot: ROT }); B([-1.3, s, DEK + .1], [0, s, 10.2], .16, .18);
    limb(M, F(6.1, s, top(6.1) - .2), F(6.1, s, DEK + .1), .05, .05, BL, { n: 5, cap: false }); limb(M, F(0, s - .24, 12), F(0, s + .24, 12), .24, .24, ZWART, { n: 8 });
  }
  B([0, -HW, 11.55], [0, HW, 11.55], .3, .5); B([6.1, -HW, top(6.1)], [6.1, HW, top(6.1)], .2, .26);
  M.box(...F(-4.35, 0), 10.35, .78, HW - .16, .82, P0, [204, 126, 114], { rot: ROT });
  if (!far) { B([2.4, -HW, top(2.4)], [2.4, HW, top(2.4)], .18, .24); B([-2.4, -HW, top(-2.4)], [-2.4, HW, top(-2.4)], .18, .24); for (const v of [-1.1, 0, 1.1]) M.box(...F(-4.35, v), 10.34, .8, .16, .84, P0, [226, 212, 204], { rot: ROT }); for (const s of [-1, 1]) for (const [a, b] of [[-2.4, 0], [2.4, 0], [2.4, 6.1]]) B([a, s * HW, top(a)], [b, -s * HW, top(b)], .09, .1); }
  // guide walls for the ships: two timber beams on piles with white caps
  for (const [a, b] of [[[4419.3, 932.7], [4434, 938.4]], [[4444.4, 940.6], [4460, 942]], [[4415.6, 946], [4430.5, 947.2]], [[4442, 949.7], [4456.9, 955.5]]]) {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / w, (a[1] - b[1]) / w], at = (u, d, z) => [a[0] + t[0] * u - t[1] * d, -a[1] + t[1] * u + t[0] * d, z];
    beam(M, at(0, 0, 6.05), at(w, 0, 6.05), .5, .26, HOUT); if (!far) beam(M, at(0, 0, 5.3), at(w, 0, 5.3), .3, .24, HOUT);
    const n = Math.round(w / 1.75); for (let i = 0; i <= n; i++) { const p = at(.15 + (w - .3) * i / n, i & 1 ? .36 : -.36, 0); M.frustum(p[0], p[1], 2.6, .16, 6.42, .15, far ? 4 : 6, P0, HOUT, {}); M.frustum(p[0], p[1], 6.42, .19, 6.58, .13, far ? 4 : 6, P0, WIT, {}); }
  }
  // signal arms over the lane that drives onto the bridge
  if (!far) for (const [p, q, k] of [[[4437.6, -926.5], [4442, -927.9], .84], [[4440.3, -960.5], [4435.2, -958.3], .9]]) {
    const g = 6.5, l = Math.atan2(q[1] - p[1], q[0] - p[0]), m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; limb(M, [...p, g - .4], [...p, 10.6], .1, .08, WIT, { n: 6 }); beam(M, [...p, 10.4], [...q, 10.4], .14, .14, WIT);
    M.box(...m, 10.5, .5, .05, 1.05, P0, WIT, { rot: l }); for (const s of [-1, 1]) { const o = [m[0] - Math.sin(l) * .06 * s, m[1] + Math.cos(l) * .06 * s]; M.box(...o, 10.56, .44, .02, .93, P0, ZWART, { rot: l }); for (const e of [-.21, .21]) M.box(o[0] + Math.cos(l) * e - Math.sin(l) * .02 * s, o[1] + Math.sin(l) * e + Math.cos(l) * .02 * s, 10.9, .12, .02, .24, P0, [120, 26, 24], { rot: l }); }
  }
}
export default [{ id: 'd10-dungensebrug', naam: 'Dungense brug', soort: 'brug', at: C, far: 'both', build: brug }];
