// Boats: shapes for soep.js. Bow to -z, the water line at y = 0, middle at z = 0. No names, no brands; ordinary sizes, all shapes invented.
//   BOOT[kind] = { l, b: length and width, v: [near, far] shapes, golf: shape of the wake, zit: [[x, z, height of the hips, heading, stands?]], snel: m/s }
// Colour 2 = paint of the hull, colour 3 = second colour. Oars and paddles turn round the rowlock (joint TRAPPER).
import { Bouw, SLOT as S, GEWRICHT as G, vorm } from './soep.js';

const { min } = Math;
export const BOOT = {
  rondvaart: { l: 7.8, b: 1.95, snel: 1.25, zit: [[.25, 3.2, .62, 0], ...[-2.3, -1.35, -.4, .55, 1.5].flatMap((z) => [[-.43, z, .5, 0], [.43, z, .5, 0]])] },
  roei: { l: 3.9, b: 1.36, snel: 1.0, zit: [[0, .25, .36, Math.PI], [0, 1.45, .36, 0]] }, kajak: { l: 4.5, b: .62, snel: 1.5, zit: [[0, .25, .1, 0]] },
  sloep: { l: 6.3, b: 2.25, snel: 1.8, zit: [[.35, .75, .62, 0], [-.55, 2.3, .52, 0], [.5, 2.35, .52, 0], [-.72, 1.4, .52, Math.PI / 2], [0, -1.7, .5, Math.PI]] },
  jacht: { l: 9.8, b: 3.2, snel: 2.2, zit: [[.6, 3.5, 1.05, 0], [-.6, 3.7, 1.05, 0]] },
  vracht: { l: 67, b: 8.2, snel: 2.8, zit: [], schip: 1 }, zand: { l: 67, b: 8.2, snel: 2.6, zit: [], schip: 1 }, bakken: { l: 67, b: 8.2, snel: 2.8, zit: [], schip: 1 },
};
const HOUT = 0xa87843, ZWART = 0x1c1e21, WIT = 0xeeece4;

/** Lines of a hull from bow to stern: [z, half width at the top, height, half width at the water]. scherp: how much of the length the bow takes. */
const lijn = (l, w, hb, hm, hs, n, scherp, spiegel, kop = .45, onder = .84) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) ** 1.5, g = Math.max(.03, w / 2 * Math.min(1, (t / scherp) ** .6) * (1 - (1 - spiegel) * Math.max(0, (t - .7) / .3) ** 2)); return [(t - .5) * l, g, hm + (hb - hm) * Math.max(0, 1 - t / kop) ** 2 + (hs - hm) * Math.max(0, (t - .65) / .35) ** 2, g * (t < scherp ? onder * t / scherp + .1 * (1 - t / scherp) : onder)]; });
/** Skin of the hull; vloer = height of the floor of an open boat, or null: a closed deck. */
function romp(b, L, { rand = .07, randkleur = HOUT, vloer = null, dek = 0xb8b4a8, band = 0 } = {}) {
  const n = L.length - 1; for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [z0, g0, h0, w0] = L[i], [z1, g1, h1, w1] = L[i + 1]; b.stof(S.LAK).quad([s * w0, -.2, z0], [s * w1, -.2, z1], [s * g1, h1, z1], [s * g0, h0, z0]);
    if (band) b.stof(S.VAST, ZWART).quad([s * (g0 + .04), h0 - band, z0], [s * (g1 + .04), h1 - band, z1], [s * (g1 + .04), h1, z1], [s * (g0 + .04), h0, z0]);
    const a0 = Math.max(0, g0 - rand), a1 = Math.max(0, g1 - rand); if (vloer === null) { b.stof(S.VAST, dek).tri([0, h0, z0], [s * g0, h0, z0], [s * g1, h1, z1]).tri([0, h0, z0], [s * g1, h1, z1], [0, h1, z1]); continue; }
    b.stof(S.VAST, randkleur).quad([s * g0, h0 + .015, z0], [s * g1, h1 + .015, z1], [s * a1, h1 + .015, z1], [s * a0, h0 + .015, z0]); const f0 = Math.max(0, Math.min(a0, w0 + (g0 - w0) * (vloer + .2) / (h0 + .2) - rand)), f1 = Math.max(0, Math.min(a1, w1 + (g1 - w1) * (vloer + .2) / (h1 + .2) - rand)); /* inside of the skin at the floor */ b.stof(S.C3).quad([s * f0, vloer, z0], [s * f1, vloer, z1], [s * a1, h1, z1], [s * a0, h0, z0]); b.stof(S.VAST, 0x7a6248).tri([0, vloer, z0], [s * f0, vloer, z0], [s * f1, vloer, z1]).tri([0, vloer, z0], [s * f1, vloer, z1], [0, vloer, z1]);
  }
  const [z, g, h, w] = L[n]; b.stof(S.LAK).quad([-w, -.2, z], [w, -.2, z], [g, h, z], [-g, h, z]); if (vloer !== null) b.stof(S.C3).quad([g - rand, h, z - .06], [-(g - rand), h, z - .06], [-(g - rand) * .86, vloer, z - .06], [(g - rand) * .86, vloer, z - .06]).stof(S.VAST, randkleur).quad([-g, h + .015, z], [g, h + .015, z], [g, h + .015, z - .09], [-g, h + .015, z - .09]); return b;
}
const vlag = (b, x, y, z, k = 1) => { b.stof(S.VAST, WIT).staaf([x, y, z], [x, y + 1.15 * k, z + .22 * k], .015 * k, 3); [0xae1c28, 0xf4f4f0, 0x21468b].forEach((c, i) => { const o = 1.1 - i * .17, p = (a, dz) => [x, y + a * k, z + (.2 + dz) * k]; b.stof(S.VAST, c).quad(p(o - .17, 0), p(o - .25, .62), p(o - .08, .62), p(o, 0)); }); };
const lantaarn = (b, w, y, z, za, ya) => { b.stof(S.REMLICHT, 0xb01818).box(.1, .1, .14, -w, y, z).stof(S.KOPLAMP, 0x1c8a3c).box(.1, .1, .14, w, y, z).stof(S.KOPLAMP, 0xf4f0dc).box(.1, .12, .1, 0, ya, za); }; // red on port, green on starboard, white behind
const riem = (b, s, z, y, van, tot, r, blad) => { b.vast(G.TRAPPER, 0, y, z).stof(S.VAST, 0xc9a56c).staaf([s * van, y - r * .3, z], [s * tot, y + r, z], .022, 4).stof(S.VAST, blad).box(.42, .02, .15, s * (tot + .1), y + r, z).vast(); };

function rondvaart(d) {
  const b = new Bouw(); romp(b, lijn(7.8, 1.95, .66, .47, .54, d ? 5 : 11, .3, .84), { vloer: .1, rand: .08 }); for (const z of [-2.12, -1.17, -.22, .73, 1.68]) { b.stof(S.VAST, HOUT).box(1.66, .05, .34, 0, .45, z, 0, 'b'); if (!d) b.stof(S.VAST, 0x6f5232).box(.06, .33, .28, -.6, .27, z, 0, 'tb').box(.06, .33, .28, .6, .27, z, 0, 'tb'); }
  b.stof(S.VAST, HOUT).box(1.4, .5, .5, 0, .33, 3.35, 0, 'b'); if (!d) { b.stof(S.VAST, ZWART).staaf([0, .62, 3.8], [-.12, .86, 2.75], .02, 4).box(.24, .5, .2, 0, .3, 3.98); lantaarn(b, .32, .68, -3.4, 3.8, .74); for (const s of [-1, 1]) for (const z of [-1.6, 1.2]) b.stof(S.VAST, 0x2a2c30).staaf([s * 1.02, .06, z], [s * 1.02, .38, z], .06, 5, .06, true); } return b;
}
function roei(d, leeg) {
  const b = new Bouw(); romp(b, lijn(3.9, 1.36, .52, .38, .42, d ? 4 : 9, .36, .72), { vloer: .06, rand: .05 }); b.stof(S.VAST, HOUT); for (const z of [-1.0, .3, 1.5]) b.box(1.14, .04, .24, 0, .3, z, 0, 'b'); for (const s of [-1, 1]) if (leeg) b.stof(S.VAST, 0xc9a56c).staaf([s * .22, .35, 1.6], [s * .1, .42, -1.2], .022, 4); else riem(b, s, -.15, .5, .12, 2.05, .42, 0xd8c39a); return b;
}
function kajak(d) {
  const b = new Bouw(), L = Array.from({ length: d ? 5 : 9 }, (_, i, a) => { const t = i / ((d ? 5 : 9) - 1), g = .31 * Math.sin(Math.PI * Math.max(.02, Math.min(.98, t))) ** .7; return [(t - .5) * 4.5, g, .2 + .06 * Math.abs(t - .5) * 2, g * .7]; }); romp(b, L, { dek: 0xffffff }); b.stof(S.VAST, ZWART).box(.42, .05, .75, 0, .23, .2, 0, 'b');
  b.vast(G.TRAPPER, 0, .62, -.3).stof(S.VAST, 0x2b2d31).staaf([-1.0, .62 + .3, -.3], [1.0, .62 - .3, -.3], .018, 4).stof(S.C3).box(.36, .02, .17, -1.1, .62 + .33, -.3).box(.36, .02, .17, 1.1, .62 - .33, -.3).vast(); return b;
}
function sloep(d) {
  const b = new Bouw(); romp(b, lijn(6.3, 2.25, .98, .7, .74, d ? 5 : 11, .4, .86), { vloer: .16, rand: .11, randkleur: 0xd9caa4 }); b.stof(S.VAST, 0xe6dcc4).box(1.7, .34, .55, 0, .33, 2.55, 0, 'b').box(.45, .34, 1.7, -.76, .33, 1.45, 0, 'b').box(.45, .34, 1.7, .76, .33, 1.45, 0, 'b').box(1.1, .32, .5, 0, .32, -1.75, 0, 'b');
  b.stof(S.C3).box(.62, .72, .34, .35, .5, .1, 0, 'b').stof(S.GLAS, 0x26323a).box(.6, .24, .03, .35, .98, -.02, -.35); if (!d) { b.stof(S.VAST, ZWART).staaf([.35, .86, .3], [.35, .92, .36], .15, 10, .15, true); lantaarn(b, .5, .92, -2.6, 2.95, .84); vlag(b, 0, .7, 3.05); for (const s of [-1, 1]) for (const z of [-.9, 1.6]) b.stof(S.VAST, 0x1d2c4c).staaf([s * 1.2, .1, z], [s * 1.2, .5, z], .08, 6, .08, true); } return b;
}
function jacht(d) {
  const b = new Bouw(); romp(b, lijn(9.8, 3.2, 1.5, 1.12, 1.08, d ? 6 : 13, .42, .88), { dek: 0xd9d4c6, band: .12 }); b.stof(S.VAST, 0xf3f1ea).box(2.45, .5, 5.0, 0, 1.36, -.6, 0, 'b'); b.stof(S.GLAS, 0x26323a).box(2.3, .5, 3.6, 0, 1.84, -.1, 0, 'tb').quad([-1.15, 1.6, -1.9], [1.15, 1.6, -1.9], [1.0, 2.09, -1.45], [-1.0, 2.09, -1.45]); b.stof(S.VAST, 0xf3f1ea).box(2.55, .09, 4.0, 0, 2.13, -.05);
  b.stof(S.C3).box(2.5, .06, 1.7, 0, 2.2, 2.6); for (const s of [-1, 1]) b.stof(S.VAST, 0xc4c8cb).staaf([s * 1.15, 1.1, 3.35], [s * 1.15, 2.2, 3.35], .025, 3); b.stof(S.VAST, 0xe6dcc4).box(2.2, .4, .5, 0, 1.3, 4.2, 0, 'b').stof(S.VAST, HOUT).box(1.9, .02, 2.2, 0, 1.13, 3.0, 0, 'b');
  if (!d) { b.stof(S.VAST, 0xf3f1ea); for (const s of [-1, 1]) for (const z of [-1.2, .1, 1.3]) b.box(.03, .5, .07, s * 1.16, 1.84, z); b.stof(S.GLANS, 0xc9cdd0); for (const s of [-1, 1]) { const P = [[.15, 2.05, -4.75], [s * 1.05, 1.95, -3.4], [s * 1.5, 1.78, -1.6]]; P[0][0] *= s; b.staaf(P[0], P[1], .018, 4).staaf(P[1], P[2], .018, 4); for (const p of P) b.staaf([p[0], p[1] - .62, p[2]], p, .015, 3); } lantaarn(b, 1.2, 1.95, -1.6, 4.8, 1.6); vlag(b, .9, 1.1, 4.8, 1.2); b.stof(S.VAST, 0xd7dadc).staaf([0, 2.17, .6], [0, 3.0, .75], .03, 4); for (const s of [-1, 1]) for (const z of [-1.5, .8, 3.0]) b.stof(S.VAST, 0x1d2c4c).staaf([s * 1.68, .3, z], [s * 1.68, .85, z], .1, 6, .1, true); } return b;
}
/** Inland cargo vessel, half loaded. lading: closed hatches, sand or containers. */
function schip(d, lading) {
  const b = new Bouw(), L = 67, W = 8.2, z0 = -L * .5 + 6, z1 = L * .5 - 15, m = (z0 + z1) / 2, len = z1 - z0; romp(b, lijn(L, W, 2.9, 1.55, 2.0, d ? 8 : 16, .075, .9, .12, 1), { dek: 0x6e7470, band: .22 }); b.stof(S.VAST, 0x9aa0a0).box(W * .8, .95, len, 0, 2.0, m, 0, 'b');
  if (lading === 'zand') { for (let i = 0; i < 7; i++) b.stof(S.VAST, i % 2 ? 0xc6ab74 : 0xbfa269).staaf([0, 2.3, z0 + len * (i + .5) / 7], [0, 3.6 + (i * 5 % 3) * .2, z0 + len * (i + .5) / 7], 3.2, d ? 6 : 10, .3); b.stof(S.VAST, 0xc2a76e).box(W * .76, .06, len - .6, 0, 2.5, m, 0, 'b'); }
  else if (lading === 'bakken') { const K = [0x2c4f7c, 0x8c3a24, 0x3b6b4a, 0x9a9da0, 0xc66a1e, 0xd9d6cc, 0x6a2330, 0x3a8f9a]; for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) for (let y = 0; y < 2; y++) { if (y && (i * 2 + k) % 3 === 1) continue; b.stof(S.VAST, K[(i * 5 + k * 3 + y * 7) % 8]).box(2.7, 2.55, len / 3 - .5, (k - .5) * 2.9, 2.55 + 1.27 + y * 2.6 - .6, z0 + len * (i + .5) / 3, 0, 'b'); } }
  else for (let i = 0, n = d ? 1 : 11; i < n; i++) { const z = z0 + len * (i + .5) / n, h = len / n - (d ? 0 : .14); b.stof(S.VAST, 0xb9bfc0).box(W * .82, .22, h, 0, 2.55, z, 0, 'b').box(W * .5, .2, h, 0, 2.75, z, 0, 'b'); }
  const a = z1 + 1; b.stof(S.VAST, WIT).box(6.4, 1.7, 9.4, 0, 2.7, a + 7.2, 0, 'b'); b.stof(S.C3).box(6.6, .14, 9.8, 0, 3.6, a + 7.2); b.stof(S.VAST, WIT).box(4.4, 1.1, 3.4, 0, 4.15, a + 3.6, 0, 'b').stof(S.GLAS, 0x26323a).box(4.3, .95, 3.3, 0, 5.15, a + 3.6, 0, 'tb').stof(S.VAST, WIT).box(4.9, .16, 4.0, 0, 5.7, a + 3.6); // living quarters, wheelhouse
  if (!d) { b.stof(S.GLAS, 0x26323a); for (const s of [-1, 1]) for (const z of [3.6, 6.0, 8.4, 10.8]) b.box(.04, .62, 1.0, s * 3.21, 2.95, a + z); b.stof(S.VAST, WIT); for (const s of [-1, 1]) for (const z of [1.98, 5.2]) b.box(.1, .95, .1, s * 2.14, 5.15, a + z); b.stof(S.VAST, 0xd7dadc).staaf([0, 5.75, a + 4.6], [0, 8.0, a + 4.6], .06, 5).box(1.7, .12, .18, 0, 6.5, a + 4.6).staaf([0, 2.7, -L / 2 + 2.6], [0, 6.0, -L / 2 + 2.6], .06, 5).box(1.5, .55, .9, 0, 3.1, -L / 2 + 3.2); for (const s of [-1, 1]) { b.staaf([s * 3.1, 4.5, a + 5.6], [s * 3.1, 4.5, a + 11.9], .03, 3); for (const z of [5.6, 7.7, 9.8, 11.9]) b.staaf([s * 3.1, 3.65, a + z], [s * 3.1, 4.5, a + z], .025, 3); b.stof(S.VAST, ZWART).box(.35, .5, .5, s * 2.6, 2.6, -L / 2 + 3.6).stof(S.VAST, 0xd7dadc); } lantaarn(b, 2.5, 5.5, a + 1.9, L / 2 - .4, 3.0); vlag(b, 0, 2.1, L / 2 - .5, 2.2); } return b;
}
/** The player's boat: a small open one as they sail on the Binnendieze, with an electric outboard. The tiller turns with the motor (joint STUUR). Its size is that of the game (SPECS.boat in player.js). */
export const EIGENBOOT = { l: 4.8, b: 1.62, motor: 2.44, helm: [.05, .74, 2.02], zit: [-.2, .5, 1.72] };
export function eigenboot() {
  const b = new Bouw(), M = EIGENBOOT; romp(b, lijn(M.l, M.b, .68, .47, .52, 15, .33, .82), { vloer: .1, rand: .075, band: .05 }); b.stof(S.VAST, HOUT);
  for (const z of [-1.15, -.15, .8]) b.box(1.36 - (z < -1 ? .1 : 0), .045, .3, 0, .39, z); b.box(1.2, .045, .42, 0, .4, 1.76).box(.46, .04, .5, 0, .5, -1.98); b.stof(S.VAST, 0x6f5232); for (const z of [-1.15, -.15, .8, 1.76]) for (const s of [-1, 1]) b.box(.05, .28, .24, s * .48, .24, z, 0, 'tb'); // benches with their feet, fore deck
  b.stof(S.VAST, 0x8d6c45); for (const x of [-.42, -.21, 0, .21, .42]) b.box(.17, .012, 3.3, x, .112, .1, 0, 'b'); b.stof(S.C3); for (const z of [-1.15, -.15, .8]) b.box(1.1, .035, .26, 0, .43, z); // floor boards, cushions
  b.stof(S.VAST, 0xd8cfb8); for (let i = 0; i < 3; i++) b.staaf([-.13 + i * .02, .535, -1.98], [.13 - i * .02, .535, -1.98], .055 - i * .012, 7); for (const s of [-1, 1]) for (const z of [-.75, 1.25]) b.stof(S.VAST, 0x2b2d31).staaf([s * .86, .1, z], [s * .86, .4, z], .055, 7, .055, true); // rope, fenders
  b.stof(S.VAST, 0x2b2d31).box(.2, .3, .06, 0, .42, M.l / 2 + .02).stof(S.KOPLAMP, 0xf4f0dc).box(.1, .09, .06, 0, .63, -2.2).stof(S.VAST, 0x2b2d31).box(.13, .12, .07, 0, .63, -2.155); // transom plate, lamp in front
  b.vast(G.STUUR, 0, 0, M.motor).stof(S.VAST, 0x33363b).staaf([0, .5, M.motor], [0, -.3, M.motor + .04], .035, 7).stof(S.VAST, 0x1b1d20).box(.17, .2, .27, 0, .7, M.motor + .02).stof(S.C3).box(.175, .05, .275, 0, .73, M.motor + .02).stof(S.VAST, 0x1b1d20).staaf([0, .72, M.motor - .1], [0, .74, 2.12], .016, 6).staaf([0, .74, 2.14], [0, .745, 1.98], .025, 8, .022, true); return b.vast();
}
/** The wake behind the player's boat, seen from close by: loose flakes of foam that get smaller. It repeats every GOLFSTAP metres, so eigen.js can let it drift away behind the boat. */
export const GOLFSTAP = .9;
export function eigengolf() {
  const b = new Bouw(), y = .035, rij = [[-.26, .3, .05], [.04, .34, .07], [.27, .26, .05], [-.1, .2, .035], [.17, .22, .035], [-.36, .16, .03]]; b.stof(S.VAST, 0x9db1b4);
  const vlok = (x, z, l, w, s) => b.tri([x, y, z - l * .5], [x + w, y, z + l * .1], [x - w * .8, y, z + l * .16]).tri([x + w, y, z + l * .1], [x + s, y, z + l * .5], [x - w * .8, y, z + l * .16]);
  for (let k = 0; k < 6; k++) { const m = 1 - k / 6; rij.forEach(([x, l, w], i) => vlok(x * (1 + k * .16), 2.55 + k * GOLFSTAP + i * .149, l * m, w * m, x * .08)); } // behind the propeller
  // the two ripples from the bow: strokes of unequal length that overlap, hardly lighter than the water (a row of equal strokes looks like the marking of a road)
  const STREEP = [[0, .5, .05, 0], [.16, .3, .024, .07], [.38, .56, .042, .015], [.62, .26, .026, -.05], [.7, .42, .03, .05]];
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) STREEP.forEach(([dz, l, w0, uit], i) => { const z = -1.7 + k * GOLFSTAP + dz + (s > 0 ? .13 : 0), m = min(1, (k + .4) / 2.5) * (1 - k / 9), x = .3 + (z + 2.3) * .36 + uit, w = w0 * m * 1.3, q = l * .36; b.stof(S.VAST, i % 2 ? 0x8fa6a8 : 0x778f91); b.quad([s * x, y, z], [s * (x + q * .5 + w * .3), y, z + l * .5], [s * (x + q * .5 - w), y, z + l * .5], [s * (x - w * .2), y, z]); b.quad([s * (x + q * .5 + w * .3), y, z + l * .5], [s * (x + q), y, z + l], [s * (x + q - w * .2), y, z + l], [s * (x + q * .5 - w), y, z + l * .5]); });
  return b;
}
/** Foam: two thin lines from the bow and a little water that boils behind the stern. */
function golf(l, w, k, ver) { const b = new Bouw(), y = ver > 1 ? .03 : .07; b.stof(S.VAST, 0xa3b6b8); for (const s of [-1, 1]) { b.tri([s * w * .12, y, -l * .5], [s * w * .75, y, l * .1], [s * (w * .75 - k), y, l * .1]).tri([s * w * .56, y, -l * .2], [s * w * (.56 + .7 * ver), y, l * (.95 * ver - .2)], [s * (w * (.56 + .7 * ver) - k), y, l * (.95 * ver - .2)]).tri([s * w * .14, y, l * .5], [s * w * .36, y, l * .5], [s * w * .42, y, l * .5 + w * .8]).tri([s * w * .02, y, l * .5], [s * w * .1, y, l * .5], [s * w * .08, y, l * .5 + w * 1.2]); } return b; }

/** Makes all shapes; call it before soep.init. low: no fine shapes. */
export function maakBoten(low) {
  const M = { rondvaart, roei, kajak, sloep, jacht, vracht: (d) => schip(d, 'luik'), zand: (d) => schip(d, 'zand'), bakken: (d) => schip(d, 'bakken') };
  for (const [k, f] of Object.entries(M)) { const o = BOOT[k], ver = vorm(`boot-${k}-1`, f(1)); o.v = [low ? ver : vorm(`boot-${k}-0`, f(0)), ver]; o.golf = o.schip && k !== 'vracht' ? BOOT.vracht.golf : vorm(`golf-${k}`, golf(o.l, o.b, o.schip ? .3 : .06, o.schip ? .55 : 1.1)); }
  const l = vorm('boot-leeg-1', roei(1, true)); BOOT.roei.leeg = [low ? l : vorm('boot-leeg-0', roei(0, true)), l]; // moored: oars inside
}
