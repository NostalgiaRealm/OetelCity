// Parts that all buses share: wheels, seats, poles, driver's place, people, roof units, camera arms, wipers, bellows.
import { S, L, BOT, stof, metBot } from './vorm.js';

export const RUBBER = stof(0x17181a), ZWART = stof(0x0e0f11), PLASTIC = stof(0x1b1d20), ALU = stof(0xb9bdc1, S.metaal), STAAL = stof(0x8b9095, S.metaal), GRIJS = stof(0x54585d);
const las = (n) => S.licht + n;
export const LICHT = { dim: stof(0xe9eef2, las(L.dim)), dag: stof(0xe4eaf0, las(L.dag)), achter: stof(0x7c0d10, las(L.achter)), rem: stof(0x86100f, las(L.rem)), links: stof(0xb5651a, las(L.links)), rechts: stof(0xb5651a, las(L.rechts)), plafond: stof(0xf0efe9, las(L.binnen)), zij: stof(0xc06a16, las(L.zij)), deur: stof(0x4a1210, las(L.deur)) };

/** Wheel pairs on every axle. r = radius, spoor = half distance between the outer tyre walls; soort: 'staal' (white-grey steel rim), 'alu' (polished), 'dop' (closed cover of the Irizar). */
export function wielen(V, T, d, soort = 'alu', X = 1.235) {
  const n = d === 2 ? 20 : d === 1 ? 8 : 5, r = T.wiel, br = T.band ?? .275, velg = r * .62;
  T.assen.forEach((z, as) => { const b = V[T.knik && z > T.knik[0] ? 1 : 0].b; for (const s of [-1, 1]) {
    const bot = as === 0 ? (s < 0 ? BOT.wielL : BOT.wielR) : as === 1 ? BOT.as2 : BOT.as3, B = (m) => metBot(m, bot), x = s * X, i = s * (X - br), rub = B(RUBBER), met = B(soort === 'dop' ? stof(0x3a3d41, S.metaal) : soort === 'staal' ? stof(0xb4b7ba, S.metaal, .95) : ALU), dk = B(stof(0x2a2c2f, S.metaal, .8));
    const prof = d < 2 ? [[r, i, rub], [r, x, rub], [velg, x, met], [0, x + s * (as ? -.05 : .02), met]]
      : as === 0 ? [[r * .97, i, rub], [r, i + s * .03, rub], [r, x - s * .03, rub], [r * .97, x - s * .008, rub], [r * .8, x, rub], [velg + .012, x - s * .012, met], [velg - .012, x + s * .004, met], [velg - .035, x - s * .02, met], [velg * .66, x + s * .012, dk], [velg * .56, x + s * .012, met], [velg * .5, x + s * .055, met], [velg * .3, x + s * .07, met], [0, x + s * .075, met]]
      : [[r * .97, i - s * .3, rub], [r, i - s * .27, rub], [r, x - s * .03, rub], [r * .97, x - s * .008, rub], [r * .8, x, rub], [velg + .012, x - s * .012, met], [velg - .02, x + s * .002, met], [velg * .86, x - s * .1, met], [velg * .5, x - s * .13, dk], [velg * .46, x - s * .03, met], [velg * .2, x - s * .015, met], [0, x - s * .01, met]];
    // the lathe looks to +x; on the left side it runs the other way round
    b.draai(s > 0 ? prof : prof.map((p, j) => [p[0], p[1], prof[Math.max(0, j - 1)][2]]).reverse(), n, r, z);
    if (d === 2 && soort !== 'dop') for (let k = 0; k < 8; k++) { const h = (k + .5) / 8 * Math.PI * 2, q = velg * (as ? .72 : .83), w = velg * .085, yy = r + Math.cos(h) * q, zz = z + Math.sin(h) * q, xx = x - s * (as ? .108 : .012); const c = [[yy - w, zz], [yy, zz + w], [yy + w, zz], [yy, zz - w]].map(([a, e]) => [xx + s * .012, a, e]); if (s < 0) c.reverse(); b.vlak(...c, dk); } // round holes in the rim
  } });
}
/** Dark inside of a wheel arch. */
export function kuip(b, z, r, top, x1, x0, y0 = .28, n = 9) { // tub over a wheel: the same line as the arch in the skin (bogen in stijl.js), closed on the inside
  const m = stof(0x17181a, S.mat, .32), k = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.max(y0, .42 + Math.sin(a) * (top - .42)), z - Math.cos(a) * r]; }); k.unshift([y0, z - r]); k.push([y0, z + r]);
  for (const s of [-1, 1]) for (let i = 0; i < k.length - 1; i++) { const [a, c] = [k[i], k[i + 1]], q = [[s * x0, ...a], [s * x1, ...a], [s * x1, ...c], [s * x0, ...c]], w = [[s * x0, y0, z], [s * x0, ...a], [s * x0, ...c]]; if (s < 0) w.reverse(); else q.reverse(); b.vlak(...q, m); b.tri(...w.map((p) => b.p(...p, s, 0, 0, m))); }
}

/** Bus seat (or a double one, `n` = 2) facing the front, floor under it at y = 0, middle at x = 0. */
export function stoel(b, stoffen, n = 2, bijz = 0) {
  const { zit, rug, schaal, buis } = stoffen, w = .435, T = bijz ? 1.18 : 1.05; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .45, a = x - w / 2, c = x + w / 2;
    b.vlak([a, .47, .2], [c, .47, .2], [c, .485, -.22], [a, .485, -.22], zit); b.vlak([c, .39, -.24], [a, .39, -.24], [a, .485, -.22], [c, .485, -.22], zit); // seat
    b.vlak([c, .47, .17], [a, .47, .17], [a + .02, T - .17, .27], [c - .02, T - .17, .27], rug); b.vlak([c - .02, T - .17, .27], [a + .02, T - .17, .27], [a + .07, T, .29], [c - .07, T, .29], rug); // back and headrest
    b.vlak([a, .40, .22], [c, .40, .22], [c - .02, T - .16, .31], [a + .02, T - .16, .31], schaal); b.vlak([a + .02, T - .16, .31], [c - .02, T - .16, .31], [c - .07, T + .01, .32], [a + .07, T + .01, .32], schaal); b.vlak([a + .07, T, .29], [c - .07, T, .29], [c - .07, T + .01, .32], [a + .07, T + .01, .32], buis);
    b.vlak([a, .40, .22], [a + .02, T - .16, .31], [a + .02, T - .17, .27], [a, .47, .17], schaal); b.vlak([c, .40, .22], [c, .47, .17], [c - .02, T - .17, .27], [c - .02, T - .16, .31], schaal); b.vlak([a, .39, -.24], [c, .39, -.24], [c, .40, .22], [a, .40, .22], schaal); }
  b.kist(0, 0, 0, .07, .4, .3, buis, 'ob'); const W = n * .45 / 2; b.staaf([W - .015, T - .16, .3], [W - .06, T + .06, .3], .014, buis, 4); // foot, handle on the aisle side
}
/** Invented passenger or driver, sitting on y = 0 at the hips, facing the front. Simple and faceless on purpose. */
export function zittend(b, jas, broek, huid, haar, stuur) {
  const J = stof(jas, S.binnen, .6), P = stof(broek, S.binnen, .55), H = stof(huid, S.binnen, .65), K = stof(haar, S.binnen, .55);
  b.bol(0, .28, .02, .2, .32, .125, J, 8, 5); b.bol(0, .72, 0, .078, .115, .095, H, 8, 5); b.bol(0, .765, .022, .087, .095, .1, K, 8, 4); b.staaf([0, .52, .01], [0, .64, 0], .05, H, 6);
  for (const s of [-1, 1]) { b.staaf([s * .09, .05, 0], [s * .1, .06, -.42], .075, P, 6, true); b.staaf([s * .1, .06, -.42], [s * .1, -.38, -.4], .055, P, 6); b.kist(s * .1, -.45, -.45, .09, .08, .25, ZWART, 'o'); const e = stuur ? [s * .24, .28, -.2] : [s * .23, .2, -.06], h = stuur ? [s * .17, .3, -.42] : [s * .1, .12, -.27]; b.staaf([s * .19, .5, 0], e, .048, J, 5); b.staaf(e, h, .04, J, 5); b.bol(...h, .042, .042, .05, H, 5, 3); }
}
/** Steering wheel and dashboard; y = floor of the driver. */
export function stuurplek(b, x, y, z, m, w = .5, zv = z - .95) {
  const zk = Math.max(zv, z - .85); b.doos(x - w, x + w, y + .55, y + .92, zv, z - .5, m, 'o'); b.vlak([x - w, y + .92, z - .5], [x + w, y + .92, z - .5], [x + w * .8, y + 1.06, zk], [x - w * .8, y + 1.06, zk], ZWART);
  const c = [x, y + 1.0, z - .42], n = 14, r = .22, k = .45; const p = (t) => [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r * Math.sin(k), c[2] - Math.sin(t) * r * Math.cos(k)]; for (let i = 0; i < n; i++) b.staaf(p(i / n * Math.PI * 2), p((i + 1) / n * Math.PI * 2), .014, ZWART, 4); b.staaf(p(0), p(Math.PI), .016, ZWART, 4); b.staaf(c, [x, y + .8, z - .62], .035, ZWART, 6);
}
/** Yellow Dutch plate without a number: border and a few grey bars, so that it reads as a plate. Drawn as a small raised quad facing the front (s = -1) or the rear (s = 1). */
export function kenteken(b, x, y, z, s, bot = 0) {
  const g = stof(0xf2b705, S.mat, 1, bot), zw = stof(0x23211c, S.mat, 1, bot), bl = stof(0x1c4fa0, S.mat, 1, bot), q = (x0, y0, x1, y1, m, d) => { const Z = z + s * d; b.vlak(...(s > 0 ? [[x + x0, y + y0, Z], [x + x1, y + y0, Z], [x + x1, y + y1, Z], [x + x0, y + y1, Z]] : [[x - x0, y + y0, Z], [x - x1, y + y0, Z], [x - x1, y + y1, Z], [x - x0, y + y1, Z]]), m); };
  q(-.26, -.055, .26, .055, g, 0); q(-.26, -.055, -.215, .055, bl, .002); for (const [a, e] of [[-.18, -.12], [-.105, -.045], [-.015, .045], [.06, .12], [.15, .21]]) q(a, -.03, e, .03, zw, .002);
}
/** Camera arm (instead of a mirror) or a short mirror arm, at a corner of the front. s = side. */
export function camera(b, x, y, z, s, kleur = ZWART) { b.kist(x + s * .03, y, z, .08, .05, .07, kleur); b.kap(...(s > 0 ? [x + .05, x + .2] : [x - .2, x - .05]), y - .015, y + .075, z - .09, z + .07, .02, kleur); } // instead of a mirror: a small box on the side, just behind the front
export function spiegel(b, x, y, z, s, kleur = ZWART) { b.buis([[x, y, z], [x + s * .1, y + .12, z - .22], [x + s * .16, y + .05, z - .3]], .025, kleur, 6); b.doos(x + s * .16 - .1, x + s * .16 + .1, y - .38, y + .05, z - .36, z - .26, kleur); b.vlak([x + s * .16 - .085, y - .36, z - .258], [x + s * .16 + .085, y - .36, z - .258], [x + s * .16 + .085, y + .03, z - .258], [x + s * .16 - .085, y + .03, z - .258], stof(0x9fb2bf, S.ruit)); }
/** Wipers: from the foot (x, v) to the tip, just in front of the windscreen of skin h. */
export function wisser(b, h, x0, v0, x1, v1, blad = .75) { const op = (x, v, d) => { const p = h.punt(x, v), n = h.normaal(x, v); return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]; }; b.staaf(op(x0, v0, .02), op(x1, v1, .045), .012, ZWART, 4); const dx = x1 - x0, dv = v1 - v0, l = Math.hypot(dx, dv), k = blad / 2 / l; b.staaf(op(x1 - dx * k * .9, v1 - dv * k * .9, .028), op(Math.min(h.uH, Math.max(-h.uH, x1 + dx * k)), v1 + dv * k, .028), .013, ZWART, 4); }
/** Grey bellows between the two bodies, folds as a zigzag; vertices bend along (kind S.balg, u = share of the rear body). */
export function balg(b, h, n = 11, kleur = 0x6d7075) {
  const ring = (z, d) => { const y0 = h.y0 + .08, x = h.W - d, top = h.H - d; return [[-x, y0], [-x, top - .16], [-x + .16, top], [x - .16, top], [x, top - .16], [x, y0]].map(([a, c]) => [a, c, z]); }, k = 2 * n;
  for (let i = 0; i < k; i++) { const z0 = h.knik - h.balg + 2 * h.balg * i / k, z1 = h.knik - h.balg + 2 * h.balg * (i + 1) / k, a = ring(z0, i % 2 ? .02 : .1), c = ring(z1, i % 2 ? .1 : .02), m = stof(kleur, S.balg, i % 2 ? .8 : .62), w0 = 255 * i / k, w1 = 255 * (i + 1) / k; for (let j = 0; j < 5; j++) b.vlak(a[j], c[j], c[j + 1], a[j + 1], m, [[w0, 0], [w1, 0], [w1, 0], [w0, 0]]); }
}
/** Soft shadow on the road under every body. */
export function schaduw(V, T) { const m = stof(0, S.schaduw, 1, BOT.weg), z0 = -T.voor - .35, z1 = T.assen.at(-1) + T.achter + .35, w = T.breedte / 2 + .45, q = (g, a, c, u0, u1) => g.vlak([-w, .04, c], [w, .04, c], [w, .04, a], [-w, .04, a], m, [[0, u1], [255, u1], [255, u0], [0, u0]]); if (T.knik) { const f = 255 * (T.knik[0] - z0) / (z1 - z0); q(V[0].g, z0, T.knik[0], 0, f); q(V[1].g, T.knik[0], z1, f, 255); } else q(V[0].g, z0, z1, 0, 255); }
