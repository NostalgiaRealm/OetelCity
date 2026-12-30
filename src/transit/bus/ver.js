// A bus in the distance: a body of a few flat rings with the same colours and windows, under 200 triangles.
// Per maker rows from bottom to top: [height, how far the front lies back there, colours of the part above it: front, side in front, side behind, rear, z where the side changes colour].
import { S, L, BOT, stof } from './vorm.js';
import { schaduw } from './delen.js';
import { LED } from './tekst.js';

const lak = (k) => stof(k, S.lak), DK = stof(0x15181a, S.ruit), GR = lak(0x45494e);
const RIJEN = {
  citea: (H, r, w) => [[.28, 0, r, r, w, w, .35], [1.3, .02, DK, DK, DK, DK], [2.8, .18, GR, r, w, w, 2.5], [H - .13, .34]],
  yutong: (H, r, w) => [[.27, 0, r, r, w, w, .4], [1.3, .02, DK, DK, DK, DK], [3.0, .12, r, r, w, w, 2.2], [H - .13, .3]],
  volvo: (H, r, w) => [[.28, .02, r, r, w, w, .7], [1.25, .02, DK, DK, DK, DK], [2.6, .16, r, r, w, w, 2.3], [H - .2, .5]],
  irizar: (H, r, w) => [[.24, .1, r, r, w, r, .5], [.66, 0, r, DK, DK, r], [1.25, .1, DK, DK, DK, DK], [2.95, 1.0, r, r, w, w, 2.8], [H - .1, 1.35]],
  busje: (H, r, w) => [[.3, .04, GR, GR, GR, GR], [.55, 0, r, r, w, w, 1.15], [1.15, .4, DK, DK, DK, DK], [2.15, 1.6, r, r, w, w, 1.75], [H - .15, 2.2]],
};
export function ver(T, V) {
  const W = T.breedte / 2, H = T.hoogte, k = T.kleuren, zv = -T.voor, zE = T.assen.at(-1) + T.achter, R = (RIJEN[T.stijl] ?? RIJEN.busje)(H, lak(k.rood), lak(k.wit)), dak = lak(0xc3c6c8), los = T.knik?.[0], c = .24;
  const stukken = T.knik ? [[zv, los - .6, true, false], [los + .6, zE, false, true]] : [[zv, zE, true, true]];
  stukken.forEach(([z0, z1, neus, staart], i) => { const b = V[i].b, in_ = (j) => (j === R.length - 1 ? .13 : 0);
    for (let j = 0; j < R.length - 1; j++) { const [y0, d0, f, s1, s2, a, zk = 0] = R[j], [y1, d1] = R[j + 1], x0 = W - in_(j), x1 = W - in_(j + 1), za = z0 + (neus ? d0 : 0), zb = z0 + (neus ? d1 : 0), h = neus ? c : 0, e = staart ? .18 : 0;
      for (const s of [1, -1]) { const q = (p, m) => b.vlak(...(s > 0 ? p : p.map(([x, y, z]) => [-x, y, z]).reverse()), m), kant = (p, t, m) => q([[x0, y0, t[0]], [x0, y0, p[0]], [x1, y1, p[1]], [x1, y1, t[1]]], m), zs = Math.max(zk, za + h + .01, zb + h + .01);
        if (neus && s1 !== s2) { kant([za + h, zb + h], [zs, zs], s1); kant([zs, zs], [z1 - e, z1 - e], s2); } else kant([za + h, zb + h], [z1 - e, z1 - e], s2);
        if (neus) q([[x0, y0, za + h], [x0 - c, y0, za], [x1 - c, y1, zb], [x1, y1, zb + h]], f); if (staart) q([[x0 - .18, y0, z1], [x0, y0, z1 - e], [x1, y1, z1 - e], [x1 - .18, y1, z1]], a); }
      if (neus) b.vlak([x0 - c, y0, za], [-x0 + c, y0, za], [-x1 + c, y1, zb], [x1 - c, y1, zb], f); if (staart) b.vlak([-x0 + .18, y0, z1], [x0 - .18, y0, z1], [x1 - .18, y1, z1], [-x1 + .18, y1, z1], a); }
    const y = R.at(-1)[0], za = z0 + (neus ? R.at(-1)[1] : 0), x = W - .13; b.vlak([-x, y, z1 - .1], [x, y, z1 - .1], [x - .2, H, z1 - .4], [-x + .2, H, z1 - .4], dak); b.vlak([-x + .2, H, z1 - .4], [x - .2, H, z1 - .4], [x - .2, H, za + .4], [-x + .2, H, za + .4], dak); b.vlak([x, y, za], [-x, y, za], [-x + .2, H, za + .4], [x - .2, H, za + .4], R.at(-2)[2]);
    for (const s of [1, -1]) { const p = [[s * x, y, z1 - .1], [s * x, y, za], [s * (x - .2), H, za + .4], [s * (x - .2), H, z1 - .4]]; b.vlak(...(s > 0 ? p : p.reverse()), dak); } });
  if (T.knik) for (const s of [1, -1]) { const m = stof(0x5c6064, S.balg, .7), p = [[s * (W - .05), .4, los + .6], [s * (W - .05), .4, los - .6], [s * (W - .05), H - .1, los - .6], [s * (W - .05), H - .1, los + .6]], u = [[255, 0], [0, 0], [0, 0], [255, 0]]; V[0].b.vlak(...(s > 0 ? p : p.slice().reverse()), m, s > 0 ? u : u.slice().reverse()); }
  // display, lamps, wheels
  const f = V[0].b, a = V.at(-1).b, op = (y) => { let j = 0; while (j < R.length - 2 && R[j + 1][0] < y) j++; const [y0, d0] = R[j], [y1, d1] = R[j + 1]; return zv + d0 + (d1 - d0) * (y - y0) / (y1 - y0) - .02; }, yL = { citea: 2.47, yutong: 2.62, volvo: 2.28, irizar: 2.36 }[T.stijl] ?? 2.2, l = T.lengte < 8 ? .5 : .9, [X, Y, w, h] = LED.voor, u = (i, j) => [(X + w * i) / LED.w * 255, (Y + h * j) / LED.h * 255];
  f.vlak([l, yL, op(yL)], [-l, yL, op(yL)], [-l, yL + .3, op(yL + .3)], [l, yL + .3, op(yL + .3)], stof(0x0b0a08, S.led), [u(1, 1), u(0, 1), u(0, 0), u(1, 0)].map(([p, q]) => [255 * (X + w) / LED.w - p + 255 * X / LED.w, q]));
  for (const s of [1, -1]) { const x = s * (W - .3); f.vlak([x + .12, .72, op(.72)], [x - .12, .72, op(.72)], [x - .12, .88, op(.88)], [x + .12, .88, op(.88)], stof(0xe8ecee, S.licht + L.dim)); a.vlak([x - .1, .95, zE + .01], [x + .1, .95, zE + .01], [x + .1, 1.35, zE + .01], [x - .1, 1.35, zE + .01], stof(0x7a0f12, S.licht + L.achter)); }
  for (const z of T.assen) for (const s of [1, -1]) { const b = V[T.knik && z > los ? 1 : 0].b, m = stof(0x111214, S.mat, 1, BOT.weg), r = T.wiel, p = Array.from({ length: 6 }, (_, i) => b.p(s * (W + .01), r + Math.sin(i / 6 * 6.2832) * r, z + Math.cos(i / 6 * 6.2832) * r, s, 0, 0, m)); for (let i = 1; i < 5; i++) if (s > 0) b.tri(p[0], p[i + 1], p[i]); else b.tri(p[0], p[i], p[i + 1]); }
  schaduw(V, T);
}
