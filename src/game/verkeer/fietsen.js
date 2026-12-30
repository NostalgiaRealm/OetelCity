// Two-wheelers: shapes for soep.js. No brands; all measures are those of ordinary bicycles. Facing -z, the road at y = 0, the middle between the wheels at z = 0.
// Colour 2 = frame, colour 3 = second colour (box, bag, seat), the rest is black rubber, steel and leather. What moves: wheels, handlebars, pedals.
//   FIETS[type] = { zit: [height, z] of the hips, stuur: angle of the arms to the handlebars, trap: radians of the cranks per metre (0 = motor), r: wheel radius, hl: half length, hw: half width }
import { Bouw, SLOT as S, GEWRICHT as G, vorm } from './soep.js';

const RUBBER = 0x1b1b1d, STAAL = 0xb4b8bd, ZWART = 0x232326, LEER = 0x3c2a1e;
let fijn = false; // the player's own ones: always close to the camera, so with rounder wheels and tubes
/** A wheel with a round tyre: n corners, sp spokes. stuur = the front one. */
function wiel(b, z, r, dik, n, sp, stuur, velg = STAAL) {
  if (fijn) { n = 26; sp += 5; }
  b.vast(stuur ? G.STUURWIEL : G.WIEL, 0, r, z).stof(S.VAST, RUBBER); const w = dik / 2, ri = r - dik * .95;
  b.loop(-w * .55, w * .55, r, z, r, n); b.schijf(w * .8, r, z, ri, r - dik * .16, n, 1); b.schijf(-w * .8, r, z, ri, r - dik * .16, n, -1);
  b.stof(S.VAST, velg); for (let i = 0; i < sp; i++) { const a = i / sp * Math.PI, y = Math.cos(a) * ri, q = Math.sin(a) * ri, c = -Math.sin(a) * .007, d = Math.cos(a) * .007; b.quad([0, r + y + c, z + q + d], [0, r + y - c, z + q - d], [0, r - y - c, z - q - d], [0, r - y + c, z - q + d]); }
  b.box(.1, .05, .05, 0, r, z, 0, 'lr');
}
const spat = (b, z, r, van, tot, n, w, kleur, slot = S.VAST) => { b.stof(slot, kleur); for (let i = 0; i < n; i++) { const a = van + (tot - van) * i / n, c = van + (tot - van) * (i + 1) / n, p = (x, t) => [x, r + Math.cos(t) * (r + .035), z + Math.sin(t) * (r + .035)]; b.quad(p(-w, a), p(-w, c), p(w, c), p(w, a)); } };
const trap = (b, y, z, l = .17, n = true) => { b.vast(G.TRAPPER, 0, y, z).stof(S.VAST, STAAL); for (const s of [-1, 1]) { b.box(.02, l, .025, s * .075, y + s * l / 2, z, 0, 'tb'); b.stof(S.VAST, ZWART).box(.09, .022, .07, s * .13, y + s * l, z).stof(S.VAST, STAAL); } if (n) b.stof(S.VAST, ZWART).schijf(.062, y, z, 0, .085, 8, 1); b.vast(); };
const licht = (b, y, z, voor) => voor ? b.stof(S.KOPLAMP, 0xf4f2e6).box(.05, .05, .02, 0, y, z - .03, 0, 'a').stof(S.VAST, ZWART).box(.055, .055, .05, 0, y, z, 0, 'v') : b.stof(fijn ? S.REMLICHT : S.VAST, 0xc21e1e).box(.06, .045, .03, 0, y, z, 0, 'v');

/** City bicycle. laag = low step-through, accu = battery under the rack. d = 0 close, 1 some way off. */
function stads(d, laag, accu) {
  const b = new Bouw(), n = d ? 9 : 13, t = d ? 3 : fijn ? 7 : 4, A = [0, .34, .55], V = [0, .34, -.55], T = [0, .29, .07], Z = [0, .8, .26], K = [0, .84, -.38];
  wiel(b, .55, .34, .045, n, d ? 3 : 6, false); wiel(b, -.55, .34, .045, n, d ? 3 : 6, true);
  b.vast(); spat(b, .55, .34, -.55, 1.9, d ? 3 : 6, .028, ZWART); b.stof(S.LAK);
  const r = accu ? .032 : .02; b.staaf(T, Z, .018, t); b.staaf(T, [0, .74, -.42], r, t); if (laag) b.staaf([0, .52, .16], [0, .8, -.4], .016, t); else b.staaf([0, .78, .24], K, .018, t); b.staaf([.03, .28, .07], [.05, .34, .55], .012, 3).staaf([0, .74, .25], [.05, .34, .55], .011, 3);
  b.staaf([0, .7, -.43], [0, .92, -.355], .022, t); // head tube
  b.stof(S.VAST, ZWART).box(.03, .1, .42, .055, .3, .27, .06, 'l'); // chain guard
  b.stof(S.VAST, LEER).box(.17, .055, .24, 0, .945, .27).box(.07, .045, .1, 0, .94, .11, 0, 'a').stof(S.VAST, STAAL).staaf(Z, [0, .92, .27], .013, 3);
  b.stof(S.VAST, ZWART).box(.13, .015, .4, 0, .735, .6).staaf([.055, .73, .72], [.055, .36, .56], .008, 3).staaf([-.055, .73, .72], [-.055, .36, .56], .008, 3); if (accu) b.box(.13, .07, .34, 0, .69, .58);
  licht(b, .62, .81, false); trap(b, .29, .07, .165, !d);
  b.vast(G.STUUR, 0, 0, -.5); spat(b, -.55, .34, -1.25, .75, d ? 3 : 5, .028, ZWART); b.stof(S.LAK).staaf([.045, .34, -.55], [.02, .74, -.43], .012, 3).staaf([-.045, .34, -.55], [-.02, .74, -.43], .012, 3);
  b.stof(S.VAST, STAAL).staaf([0, .9, -.36], [0, 1.06, -.33], .014, 3).staaf([-.1, 1.07, -.36], [.1, 1.07, -.36], .013, 3); for (const s of [-1, 1]) { b.staaf([s * .1, 1.07, -.36], [s * .26, 1.06, -.2], .012, 3); b.stof(S.VAST, ZWART).staaf([s * .26, 1.06, -.2], [s * .29, 1.055, -.08], .018, 4).stof(S.VAST, STAAL); }
  licht(b, .88, -.45, true); return b;
}
function race(d) {
  const b = new Bouw(), n = d ? 9 : 14, t = d ? 3 : 4, T = [0, .27, .04]; wiel(b, .5, .34, .028, n, d ? 2 : 5, false, 0x3a3c40); wiel(b, -.5, .34, .028, n, d ? 2 : 5, true, 0x3a3c40);
  b.vast().stof(S.LAK).staaf(T, [0, .8, .22], .017, t).staaf(T, [0, .74, -.36], .024, t).staaf([0, .76, .2], [0, .8, -.35], .017, t).staaf([.03, .27, .05], [.04, .34, .5], .011, 3).staaf([0, .72, .19], [.04, .34, .5], .009, 3).staaf([0, .7, -.37], [0, .84, -.34], .02, t);
  b.stof(S.VAST, ZWART).staaf([0, .8, .22], [0, .95, .25], .012, 3).box(.13, .035, .26, 0, .97, .24); trap(b, .27, .04, .17, !d);
  b.vast(G.STUUR, 0, 0, -.45).stof(S.LAK).staaf([.03, .34, -.5], [.015, .72, -.37], .012, 3).staaf([-.03, .34, -.5], [-.015, .72, -.37], .012, 3).stof(S.VAST, ZWART).staaf([0, .84, -.34], [0, .88, -.44], .014, 3).staaf([-.2, .88, -.45], [.2, .88, -.45], .013, 3);
  for (const s of [-1, 1]) b.staaf([s * .2, .88, -.45], [s * .21, .87, -.56], .014, 3).staaf([s * .21, .87, -.56], [s * .21, .75, -.54], .014, 3).staaf([s * .21, .75, -.54], [s * .21, .74, -.42], .014, 3); return b;
}
function fat(d) {
  const b = new Bouw(), n = d ? 8 : 12, t = d ? 3 : fijn ? 8 : 4, r = .27; wiel(b, .52, r, .12, n, d ? 2 : 4, false, 0x4a4d52); wiel(b, -.52, r, .12, n, d ? 2 : 4, true, 0x4a4d52);
  b.vast().stof(S.LAK).staaf([0, .3, .05], [0, .72, -.36], .045, t).staaf([0, .3, .05], [0, .68, .2], .03, t).staaf([.07, .3, .06], [.09, .27, .52], .02, 3).staaf([-.07, .3, .06], [-.09, .27, .52], .02, 3).staaf([0, .62, .16], [0, .66, -.33], .026, t).staaf([0, .62, -.38], [0, .84, -.33], .032, t);
  b.box(.1, .13, .34, 0, .53, .02).stof(S.VAST, ZWART).box(.22, .1, .66, 0, .76, .34).box(.19, .03, .3, 0, .59, .52); licht(b, .66, .7, false); trap(b, .29, .05, .15, !d);
  b.vast(G.STUUR, 0, 0, -.47).stof(S.VAST, ZWART).staaf([.085, r, -.52], [.06, .74, -.36], .022, t).staaf([-.085, r, -.52], [-.06, .74, -.36], .022, t).box(.16, .05, .08, 0, .74, -.36).staaf([0, .8, -.34], [0, 1.0, -.3], .02, 3).staaf([-.33, 1.04, -.24], [.33, 1.04, -.24], .018, 4).stof(S.KOPLAMP, 0xf4f2e6).box(.12, .12, .03, 0, .84, -.42).stof(S.VAST, ZWART).box(.13, .13, .05, 0, .84, -.385); return b;
}
/** Bakfiets: the box in front of the rider, wheel in front of the box. */
function bak(d) {
  const b = new Bouw(), n = d ? 9 : 13, t = d ? 3 : 4; wiel(b, .78, .33, .05, n, d ? 3 : 6, false); wiel(b, -1.12, .25, .05, n, d ? 2 : 5, true);
  b.vast(); spat(b, .78, .33, -.5, 1.9, d ? 3 : 5, .03, ZWART); b.stof(S.LAK).staaf([0, .29, .28], [0, .8, .48], .02, t).staaf([0, .29, .28], [0, .3, -.95], .035, t).staaf([0, .55, .38], [0, .86, -.02], .025, t).staaf([0, .3, -.05], [0, .95, 0], .024, t).staaf([.03, .29, .28], [.05, .33, .78], .014, 3).staaf([0, .72, .46], [.05, .33, .78], .012, 3);
  b.stof(S.VAST, LEER).box(.17, .06, .25, 0, .95, .49).stof(S.VAST, STAAL).staaf([0, .8, .48], [0, .93, .5], .013, 3).stof(S.VAST, ZWART).box(.14, .015, .4, 0, .73, .84); licht(b, .62, 1.05, false); trap(b, .29, .28, .165, !d);
  const w0 = .27, w1 = .35, y0 = .3, y1 = .78, z0 = -.86, z1 = -.12, zz = -.98, p = [[-w0, y0, z0], [w0, y0, z0], [w0, y0, z1], [-w0, y0, z1]], q = [[-w1, y1, zz], [w1, y1, zz], [w1, y1, z1 + .02], [-w1, y1, z1 + .02]]; b.hoek = .2; b.stof(S.C3); for (let i = 0; i < 4; i++) b.quad(p[(i + 1) % 4], p[i], q[i], q[(i + 1) % 4]); b.stof(S.C3, 0x8a8a8a); for (let i = 0; i < 4; i++) b.quad(p[i], p[(i + 1) % 4], [q[(i + 1) % 4][0] * .95, y1, q[(i + 1) % 4][2] * .97], [q[i][0] * .95, y1, q[i][2] * .97]); b.quad(p[3], p[2], p[1], p[0]).stof(S.VAST, 0x3c4048).box(.56, .04, .2, 0, .5, -.28); b.hoek = .7;
  b.stof(S.KOPLAMP, 0xf4f2e6).box(.07, .05, .02, 0, .72, -1.0); b.stof(S.VAST, STAAL).staaf([0, .95, 0], [0, 1.06, .02], .015, 3); b.vast(G.STUUR, 0, 0, .02).staaf([-.27, 1.07, .06], [.27, 1.07, .06], .014, 3).stof(S.VAST, ZWART); for (const s of [-1, 1]) b.staaf([s * .27, 1.07, .06], [s * .3, 1.06, .18], .019, 4);
  b.vast(G.STUUR, 0, 0, -1.12).stof(S.LAK); for (const s of [-1, 1]) b.staaf([s * .045, .25, -1.12], [s * .03, .56, -.98], .014, 3); return b;
}
/** Motor scooter with step-through; zak = courier's box on the back. */
function scooter(d, zak) {
  const b = new Bouw(), n = d ? 8 : 12, r = .24; wiel(b, .62, r, .11, n, d ? 2 : 4, false, 0x6a6e74); wiel(b, -.62, r, .11, n, d ? 2 : 4, true, 0x6a6e74);
  // side view of the body: leg shield, floor, seat hump, tail; rounded a little in width
  const zij = [[-.44, .3, .2], [-.5, .62, .2], [-.4, .92, .19], [-.33, .9, .2], [-.3, .36, .21], [-.06, .3, .2], [.08, .34, .2], [.13, .66, .17], [.62, .74, .15], [.86, .7, .1], [.8, .5, .13], [.5, .36, .17], [.05, .2, .15]], m = [[-.37, .3], [-.42, .62], [-.36, .9], [-.36, .9], [-.36, .34], [-.06, .25], [.2, .3], [.3, .62], [.55, .68], [.7, .66], [.68, .54], [.4, .4], [.1, .22]];
  b.vast().stof(S.LAK); b.hoek = .9; for (let i = 0; i < zij.length; i++) { const [z0, y0, w0] = zij[i], [z1, y1, w1] = zij[(i + 1) % zij.length], [mz0, my0] = m[i], [mz1, my1] = m[(i + 1) % m.length]; b.quad([-w0, y0, z0], [-w1, y1, z1], [w1, y1, z1], [w0, y0, z0]); b.quad([w0, y0, z0], [w1, y1, z1], [w1 * .96, my1, mz1], [w0 * .96, my0, mz0]); b.quad([-w1, y1, z1], [-w0, y0, z0], [-w0 * .96, my0, mz0], [-w1 * .96, my1, mz1]); }
  b.hoek = .5; b.stof(S.VAST, ZWART).box(.27, .09, .6, 0, .77, .4, -.06).box(.34, .02, .3, 0, .325, -.14); b.stof(S.VAST, 0x8a8e94).staaf([.16, .3, .45], [.17, .34, .85], .05, 5, .05, true); licht(b, .6, .88, false); b.stof(S.VAST, fijn ? 0xf0b90b : 0x2f6fd0).box(.12, .1, .01, 0, .48, .87); // blue plate: 25 km/h; the player's goes 45: yellow
  if (zak) b.stof(S.C3).box(.44, .42, .44, 0, 1.07, .74).stof(S.VAST, ZWART).box(.4, .03, .4, 0, .845, .72);
  b.vast(G.STUUR, 0, 0, -.55).stof(S.LAK).box(.16, .05, .34, 0, .5, -.62).stof(S.VAST, STAAL).staaf([.075, r, -.62], [.05, .5, -.55], .022, 4).staaf([-.075, r, -.62], [-.05, .5, -.55], .022, 4).stof(S.LAK).box(.2, .12, .14, 0, .97, -.4).stof(S.KOPLAMP, 0xf4f2e6).box(.13, .08, .02, 0, .97, -.475).stof(S.VAST, ZWART); for (const s of [-1, 1]) b.staaf([s * .1, 1.0, -.38], [s * .33, 1.02, -.3], .02, 4).staaf([s * .22, 1.03, -.34], [s * .3, 1.2, -.36], .006, 3).box(.1, .07, .015, s * .32, 1.22, -.36); return b;
}
/** Motorcycle: tank, engine, seat. */
function motor(d) {
  const b = new Bouw(), n = d ? 9 : 14, r = .31; wiel(b, .72, r, .16, n, d ? 3 : 5, false, 0x5a5e64); wiel(b, -.74, r, .12, n, d ? 3 : 5, true, 0x5a5e64);
  b.vast().stof(S.LAK).bol(.17, .15, .3, 0, .86, -.12, d ? 6 : 9, d ? 4 : 6).box(.16, .1, .3, 0, .82, .76, .35).stof(S.VAST, 0x4a4d52).box(.3, .34, .42, 0, .46, -.05).box(.36, .1, .2, 0, .62, -.12).stof(S.VAST, ZWART).box(.24, .1, .66, 0, .82, .42, .05).staaf([.07, .4, .1], [.09, .31, .72], .03, 4).staaf([-.07, .4, .1], [-.09, .31, .72], .03, 4).staaf([0, .8, .55], [0, .6, .1], .03, 4).stof(S.VAST, 0xa8acb2).staaf([.17, .34, .05], [.2, .42, .82], .05, d ? 5 : 7, .055, true); licht(b, .84, .93, false); b.stof(S.VAST, 0xe8b820).box(.2, .15, .01, 0, .6, .96);
  b.vast(G.STUUR, 0, 0, -.62).stof(S.VAST, STAAL).staaf([.09, r, -.74], [.08, .95, -.48], .025, 4).staaf([-.09, r, -.74], [-.08, .95, -.48], .025, 4).stof(S.LAK).box(.14, .04, .4, 0, .655, -.76).stof(S.KOPLAMP, 0xf4f2e6).schijf(0, .86, -.62, 0, .01, 3, 1).box(.17, .16, .03, 0, .88, -.63).stof(S.VAST, ZWART).box(.19, .18, .1, 0, .88, -.57); for (const s of [-1, 1]) b.staaf([s * .05, 1.02, -.46], [s * .37, 1.04, -.3], .018, 4).staaf([s * .3, 1.05, -.35], [s * .36, 1.2, -.38], .006, 3).box(.12, .07, .015, s * .38, 1.22, -.38); return b;
}
/** Things for on the bicycle: child seat behind the rider, crate in front, panniers, courier's bag on the back of the rider. */
const kinderzitje = () => new Bouw().vast().stof(S.C3).box(.3, .06, .28, 0, .8, .56).box(.3, .42, .06, 0, 1.0, .7, .12).box(.04, .22, .24, -.15, .9, .57).box(.04, .22, .24, .15, .9, .57);
const krat = () => { const b = new Bouw().vast(G.STUUR, 0, 0, -.5).stof(S.C3); b.box(.4, .02, .3, 0, .82, -.6); for (const [w, l, x, z] of [[.4, .02, 0, -.75], [.4, .02, 0, -.45], [.02, .3, -.2, -.6], [.02, .3, .2, -.6]]) b.box(w, .2, l, x, .92, z); return b; };
const tassen = () => new Bouw().vast().stof(S.C3).box(.13, .32, .36, -.15, .55, .62, .04).box(.13, .32, .36, .15, .55, .62, .04).stof(S.C3, 0xb0b0b0).box(.15, .1, .37, -.15, .7, .62).box(.15, .1, .37, .15, .7, .62);

/** The player's own ones, with what you only see from close by. Colour 2 = frame, 3 = second colour. Their contact points with the road are those of the game (SPECS.base in player.js). */
export const EIGEN = {
  bicycle: { zit: [1.03, .25], romp: .1, hand: [.285, 1.075, -.13], as: -.5, trap: { y: .29, z: .07, l: .165, x: .115, rad: 1.2 }, r: .34 },
  fatbike: { zit: [.9, .3], romp: .2, hand: [.29, 1.06, -.24], as: -.47, trap: { y: .29, z: .05, l: .15, x: .115, rad: .6 }, r: .27 },
  scooter: { zit: [.88, .2], romp: .14, hand: [.29, 1.04, -.31], as: -.55, voet: [.12, .335, -.2], r: .24 },
};
export function eigenFietsen() {
  fijn = true; const f = stads(0, true, false), v = fat(0), m = scooter(0, false); fijn = false;
  // city bicycle: crate in front, coat guard, bell, lock, carrier struts
  f.vast().stof(S.VAST, 0x1d1f22); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -.5 + i * .3, p = (r, t) => [s * .034, .34 + Math.cos(t) * r, .55 + Math.sin(t) * r]; f.quad(p(.2, a), p(.355, a), p(.355, a + .3), p(.2, a + .3)); }
  f.stof(S.VAST, STAAL); for (const s of [-1, 1]) f.staaf([s * .055, .73, .45], [s * .055, .36, .56], .008, 5).staaf([s * .062, .738, .41], [s * .062, .738, .8], .009, 5); f.stof(S.VAST, 0x2a2c30).staaf([-.05, .53, .33], [.05, .53, .33], .022, 6, .022, true);
  f.vast(G.STUUR, 0, 0, -.5).stof(S.GLANS, 0xd8dadc).bol(.028, .022, .028, -.17, 1.09, -.29, 9, 5).stof(S.VAST, ZWART).staaf([0, .8, -.44], [0, .8, -.62], .012, 5); const kr = (y, w, d) => { for (const [a, e, x, z] of [[w, .016, 0, -.63 - d / 2], [w, .016, 0, -.63 + d / 2], [.016, d, -w / 2, -.63], [.016, d, w / 2, -.63]]) f.box(a, .05, e, x, y, z); };
  f.stof(S.C3).box(.4, .02, .3, 0, .82, -.63); for (const y of [.86, .94, 1.02]) kr(y, .4, .3); for (const x of [-1, 1]) for (const z of [-1, 1]) f.box(.03, .23, .03, x * .19, .93, -.63 + z * .14);
  // fatbike: studs on the tyres, a real battery with its light, display, wide mudguards
  for (const z of [-.52, .52]) { v.vast(z < 0 ? G.STUURWIEL : G.WIEL, 0, .27, z).stof(S.VAST, 0x232427); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, y = .27 + Math.cos(a) * .268, q = z + Math.sin(a) * .268; v.box(.05, .014, .022, (i % 2 ? .028 : -.028), y, q, a, 'b'); } }
  v.vast().stof(S.VAST, 0x17181a).box(.115, .16, .38, 0, .53, .02, .16).stof(S.C3).box(.118, .03, .3, 0, .56, .02, .16).stof(S.KOPLAMP, 0x3fae5a).box(.12, .014, .05, 0, .605, .13, .16).stof(S.VAST, 0x1b1c1f); for (let i = 0; i < 5; i++) { const p = (t) => [.27 + Math.cos(t) * .33, .52 + Math.sin(t) * .33], [y0, z0] = p(-.35 + i * .32), [y1, z1] = p(-.35 + (i + 1) * .32); v.quad([-.07, y0, z0], [-.07, y1, z1], [.07, y1, z1], [.07, y0, z0]); }
  v.vast(G.STUUR, 0, 0, -.47).stof(S.GLANS, 0x101214).box(.09, .012, .06, 0, 1.075, -.27, .4); for (const s of [-1, 1]) v.stof(S.VAST, 0x0f1011).staaf([s * .22, 1.045, -.24], [s * .335, 1.045, -.24], .024, 8, .024, true);
  // scooter: indicators, chrome, floor mat
  for (const s of [-1, 1]) { const k = s < 0 ? S.KNIPPER_L : S.KNIPPER_R; m.vast().stof(k, 0xd98a2a).bol(.035, .03, .02, s * .15, .6, -.505, 7, 4).bol(.03, .028, .02, s * .12, .6, .87, 7, 4); m.vast(G.STUUR, 0, 0, -.55).stof(S.GLANS, 0xd0d3d6).staaf([s * .22, 1.03, -.34], [s * .3, 1.22, -.36], .008, 5).stof(S.VAST, 0x17181a).staaf([s * .22, 1.012, -.335], [s * .335, 1.022, -.298], .024, 8, .024, true); }
  m.vast(G.STUUR, 0, 0, -.55).stof(S.GLANS, 0xc9cdd0).staaf([-.09, .97, -.478], [.09, .97, -.478], .012, 5); return { bicycle: f, fatbike: v, scooter: m };
}
/** Side stand, down when nobody rides. */
export const standaard = () => new Bouw().vast().stof(S.VAST, 0x6c7075).staaf([-.05, .27, .28], [-.2, .0, .34], .011, 5).box(.05, .012, .05, -.2, .008, .34);

export const FIETS = {
  stads: { bouw: (d) => stads(d, true, false), zit: [.99, .25], stuur: .6, trap: 1.2, r: .34, hl: .9, hw: .32 },
  heren: { bouw: (d) => stads(d, false, false), zit: [.99, .25], stuur: .66, trap: 1.2, r: .34, hl: .9, hw: .32 },
  elek: { bouw: (d) => stads(d, true, true), zit: [.99, .25], stuur: .6, trap: .95, r: .34, hl: .9, hw: .32 },
  race: { bouw: race, zit: [1.0, .22], stuur: .7, trap: .95, r: .34, hl: .85, hw: .25 },
  fat: { bouw: fat, zit: [.86, .3], stuur: .98, trap: .6, r: .27, hl: .85, hw: .35 },
  bak: { bouw: bak, zit: [1.0, .47], stuur: .57, trap: 1.3, r: .33, hl: 1.3, hw: .4 },
  scooter: { bouw: (d) => scooter(d, false), zit: [.86, .22], stuur: .95, trap: 0, r: .24, hl: .95, hw: .38 },
  koerier: { bouw: (d) => scooter(d, true), zit: [.86, .2], stuur: .95, trap: 0, r: .24, hl: 1, hw: .38 },
  motor: { bouw: motor, zit: [.9, .3], stuur: .91, trap: 0, r: .31, hl: 1.05, hw: .42 },
};
/** Makes the shapes: FIETS[type].v = [close, some way off]. */
export function maakFietsen(laag) {
  for (const [k, f] of Object.entries(FIETS)) f.v = [laag ? 1 : 0, 1].map((d) => vorm(`fiets-${k}-${d}`, f.bouw(d)));
  FIETS.los = { zitje: vorm('fiets-zitje', kinderzitje()), krat: vorm('fiets-krat', krat()), tas: vorm('fiets-tas', tassen()) }; Object.defineProperty(FIETS, 'los', { enumerable: false });
}
