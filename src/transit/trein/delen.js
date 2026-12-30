// Parts that all trains share: a coach under construction (Wagen), bogies, pantograph, coupler, bellows, seats, people, displays and pictograms.
// Every part takes the level of detail: 0 near, 1 middle, 2 far. Invented here: people, dirt, the small things under the floor. Sizes of wheels and frames: data sheets and drawings (docs/ov-treinen.md).
import { BEELD, beeldUv, Bouw, stof, rond, K, LAMP, BOT, Romp } from './romp.js';

export const LAK = (c) => stof(c, K.lak), IN = (c, s = .5) => stof(c, K.binnen, s), las = (n) => K.licht + n;
export const RUBBER = stof(0x141517), ZWART = stof(0x0d0e10), STAAL = stof(0x8d9196, K.metaal), ONDER = stof(0x2c2b2a, K.mat, .75), FRAME = stof(0x47423c, K.mat, .8), GRIJS = stof(0x5b5f64), DAK = LAK(0x4c5056);
const WIEL = stof(0x4b453e, K.mat, .75), LOOPVLAK = stof(0x9b958c, K.metaal, .8), VEER = stof(0x24221f, K.mat, .7), BINNENLICHT = stof(0xfffaf0, las(LAMP.binnen), .5);
/** Side windows: near real glass (dark tint of insulated glass), farther away an opaque pane that shines a little when the lights inside are on. */
export const RUIT = (lvl) => (lvl ? stof(0x1a2126, K.ruit) : stof(0x10181c, K.glas, .5)), VOORRUIT = (lvl) => (lvl ? stof(0x12171b, K.ruit) : stof(0x0c1216, K.glas, .42));
const LEDUV = { voor: [0, 0, 255, 141.7], zij: [0, 141.7, 178.5, 255] }, LEDSTOF = stof(0x0b0a08, K.led);

export const MIDDEN = 10;
export class Wagen {
  constructor(lvl, len) { this.lvl = lvl; this.len = len; this.B = new Bouw(); this.G = new Bouw(); this.R = []; this.assen = []; this.pantos = []; this.ogen = []; this.wie = 0; this.gok = 1; this.cab = -99; } // cab: in front of this z the inside of the skin is dark
  /** Fixed "random" numbers: every build of a drawing is the same. */
  kans() { this.gok = this.gok * 16807 % 2147483647; return (this.gok % 9973) / 9973; }
  romp(o) { const r = new Romp(o); this.R.push(r); return r; }
  zij(s, Q, m) { for (const r of this.R) r.zij(s, Q, m); return this; }
  vak(s, z0, y0, z1, y1, m, r) { return this.zij(s, r && this.lvl < 2 ? rond(z0, y0, z1, y1, r) : [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], m); }
  /** Windows [[z0, z1], ...] on both sides between two heights. */
  ramen(l, y0, y1, r = .1, s = 0) { const g = RUIT(this.lvl); for (const [a, b] of l) { const z0 = Math.min(a, b), z1 = Math.max(a, b); if (!this.lvl) this.vak(s, z0 - .03, y0 - .03, z1 + .03, y1 + .03, RUBBER, r + .03); this.vak(s, z0, y0, z1, y1, g, this.lvl ? 0 : r); } return this; }
  x(y) { return this.R[0].breed(y); }
  /** Flat sticker on the side s, seen the right way round; uv = [u0, v0, u1, v1]. */
  plak(s, z0, y0, z1, y1, m, uv = [0, 0, 255, 255], d = .008) { const a = s * (this.x(y0) + d), b = s * (this.x(y1) + d), [u0, v0, u1, v1] = uv, [p, q] = s > 0 ? [z1, z0] : [z0, z1]; this.B.vlak([a, y0, p], [a, y0, q], [b, y1, q], [b, y1, p], m, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }
  beeld(s, n, z, y, h, kleur) { if (this.lvl) return; const w = h * 128 / 96 / 2, m = stof(kleur, K.beeld), [u0, v0] = beeldUv(BEELD[n], 0, 0), [u1, v1] = beeldUv(BEELD[n], 1, 1); for (const t of s ? [s] : [1, -1]) this.plak(t, z - w, y - h / 2, z + w, y + h / 2, m, [u0, v0, u1, v1]); }
  nummer(z, y, h, kleur) { if (this.lvl) return; for (const t of [1, -1]) this.plak(t, z - h, y - h / 2, z + h, y + h / 2, stof(kleur, K.nummer)); }
  /** LED display on the side (a dark frame with text), middle at z, y. */
  led(z, y, b = 1.1, h = .17) { if (this.lvl > 1) return; for (const s of [1, -1]) { this.plak(s, z - b / 2 - .04, y - h / 2 - .03, z + b / 2 + .04, y + h / 2 + .03, ZWART, undefined, .006); this.plak(s, z - b / 2, y - h / 2, z + b / 2, y + h / 2, LEDSTOF, LEDUV.zij, .012); } }
  ledVoor(w, y0, z0, y1, z1) { if (this.lvl > 1) return; const [u0, v0, u1, v1] = LEDUV.voor; this.B.vlak([w, y0, z0], [-w, y0, z0], [-w, y1, z1], [w, y1, z1], LEDSTOF, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]); }
  /** Sliding double door on both sides: middle z, half width of the opening, sill and top; ruit = [half width, from, to] of the pane in a leaf. The leaves are loose parts near by. */
  deur(z, h, y0, y1, kleur, ruit, { rand = ZWART, tree = .14, knop = 0x1f9d3a, enkel = 0, banden = [] } = {}) { // banden = [[from, to, colour], ...] paint across the leaves
    const L = this.lvl, g = RUIT(L), dl = h / (enkel ? .5 : 1); if (L === 2) { this.vak(0, z - h, y0, z + h, y1, kleur); for (const [p, q, m] of banden) this.vak(0, z - h, p, z + h, q, m); return; }
    for (const s of [1, -1]) for (const k of enkel ? [1] : [-1, 1]) {
      const a = enkel ? z - h : k < 0 ? z - dl : z, b = a + dl, m = (a + b) / 2, r = this.R.find((q) => (q.neus ? -99 : q.zS - .01) <= a && q.z1 >= b - .01) ?? this.R[0]; if (L) { r.vak(s, a, y0, b, y1, kleur); for (const [p, q, m] of banden) r.vak(s, a, p, b, q, m); r.vak(s, m - ruit[0], ruit[1], m + ruit[0], ruit[2], g); r.vak(s, (k < 0 ? b - .025 : a), y0, (k < 0 ? b : a + .025), y1, rand); continue; }
      r.vak(s, a, y0, b, y1, null); const q = (r.zS > a - .01 ? new Romp({ sec: r.sec, z0: a - .5, z1: b + .5, basis: kleur }) : r).blad(s, a, y0, b, y1, kleur); for (const [c, d, m] of banden) q.vak(s, a, c, b, d, m); q.vak(s, a, y0, a + .018, y1, RUBBER); q.vak(s, b - .018, y0, b, y1, RUBBER); q.ruit(s, m - ruit[0], ruit[1], m + ruit[0], ruit[2], .09, g, RUBBER, .03); q.leg(this.B, this.G, { bot: k < 0 ? (s > 0 ? BOT.rv : BOT.lv) : s > 0 ? BOT.ra : BOT.la, dx: .008 });
    }
    if (L) return; const B = this.B, t = stof(0x3a3c3f), b2 = h + .02; for (const s of [1, -1]) { const x = s * this.x(y0), x1 = s * (this.x(y0) + .07); B.doos(Math.min(x, x1), Math.max(x, x1), y0 - .06, y0 - .015, z - b2, z + b2, t); // sill
      if (tree) { B.doos(Math.min(x, x + s * tree) - (s < 0 ? 0 : .3), Math.max(x, x + s * tree) + (s < 0 ? .3 : 0), y0 - .16, y0 - .12, z - h, z + h, { ...STAAL, b: s > 0 ? BOT.tredeR : BOT.tredeL }); }
      this.plak(s, z + h + .1, 1.62, z + h + .17, 1.69, stof(knop, las(LAMP.deur)), undefined, .012); // button beside the door; shines when the doors are free
      for (const y of [y1 - .02]) B.vlak(...(s > 0 ? [[x * .985, y, z + h], [x * .985, y, z - h], [x * .8, y - .12, z - h], [x * .8, y - .12, z + h]] : [[x * .985, y, z - h], [x * .985, y, z + h], [x * .8, y - .12, z + h], [x * .8, y - .12, z - h]]), IN(0xc9ccca, .45)); }
  }
  /** Ends the coach: the skin goes into the meshes. */
  klaar() { for (const r of this.R) r.leg(this.B, this.G, { los: this.lvl === 2, cab: this.cab }); return this; }

  // ---- inside (near only)
  vloer(z0, z1, y, w, m, plafond) { const B = this.B; B.vlak([-w, y, z1], [w, y, z1], [w, y, z0], [-w, y, z0], m); if (plafond) B.vlak([-w, y - .06, z0], [w, y - .06, z0], [w, y - .06, z1], [-w, y - .06, z1], plafond); }
  plafond(z0, z1, y, w, m, lijn = .5) { const B = this.B; B.vlak([-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1], m); if (lijn) for (const x of lijn > 9 ? [0] : [-lijn, lijn]) { const b = x ? .06 : .13; B.vlak([x - b, y - .012, z0 + .1], [x + b, y - .012, z0 + .1], [x + b, y - .012, z1 - .1], [x - b, y - .012, z1 - .1], BINNENLICHT); } } // lijn: place of the two light lines; MIDDEN = one band in the middle
  /** Wall across the coach with a passage in the middle. */
  schot(z, y0, y1, m, gang = .4) { const B = this.B, W = Math.min(this.x(y0), this.x(Math.min(y1, 2.4))) - .03, w1 = this.x(y1) - .03; for (const s of [1, -1]) { const p = [[s * gang, y0, z], [s * W, y0, z], [s * w1, y1, z], [s * gang, y1, z]]; B.vlak(...(s > 0 ? p : p.reverse()), m); } }
  /** Double seat; ry = 0 looks forward (-z). People on it at random. */
  bank(x, y, z, terug, K0, n = 2) {
    const B = this.B, { zit, rug, kop } = K0; B.op(x, y, z, () => { const w = n * .235; B.doos(-w, w, .36, .47, -.24, .2, zit, 'oa'); B.doos(-w * .3, w * .3, 0, .36, -.05, .12, rug, 'ob');
      for (let i = 0; i < n; i++) { const c = (i - (n - 1) / 2) * .47, a = c - .215, b = c + .215, h = 1.1; B.vlak([b, .45, .16], [a, .45, .16], [a + .02, h - .2, .27], [b - .02, h - .2, .27], zit); B.vlak([b - .02, h - .2, .26], [a + .02, h - .2, .26], [a + .05, h, .27], [b - .05, h, .27], kop); B.vlak([a, .36, .22], [b, .36, .22], [b - .05, h, .33], [a + .05, h, .33], rug); B.vlak([a + .05, h, .27], [a + .05, h, .33], [b - .05, h, .33], [b - .05, h, .27], rug); for (const [e, f] of [[a, a + .05], [b, b - .05]]) { const p = [[e, .36, .16], [e, .36, .22], [f, h, .33], [f, h, .27]]; B.vlak(...(e < c ? p : p.reverse()), rug); } } }, terug ? Math.PI : 0);
    for (let i = 0; i < n; i++) { const X = x + (terug ? -1 : 1) * (i - (n - 1) / 2) * .47; if (this.kans() < .5 && !this.ogen.some((o) => Math.abs(o.x - X) < .3 && Math.abs(o.z - z) < .3)) this.mens(X, y + .47, z, terug); }
  }
  /** Simple invented passenger, seated. The shader picks clothes, skin and hair for every train anew and leaves out the seats that stay empty. */
  mens(x, y, z, terug, wie = this.wie++ % 250) {
    const B = this.B, m = (deel) => stof(0x777777, K.mens, .5), u = wie, J = m(), P = (px, py, pz, nx, ny, nz, d) => B.p(px, py, pz, nx, ny, nz, J, u, d);
    B.op(x, y, z, () => {
      const ring = (r, d) => r.map(([yy, rx, rz, cz]) => Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI * 2 + .3; return P(Math.cos(a) * rx, yy, cz + Math.sin(a) * rz, Math.cos(a), .2, Math.sin(a), d); })), strook = (k) => { for (let j = 0; j < k.length - 1; j++) for (let i = 0; i < 5; i++) { B.tri(k[j][i], k[j + 1][i + 1], k[j][i + 1]); if (j < k.length - 2 || !k.punt) B.tri(k[j][i], k[j + 1][i], k[j + 1][i + 1]); } };
      const q = this.kans() * .05; strook(ring([[0, .18, .13, .05], [.36, .215, .125, .07], [.56, .07, .07, .08]], 0)); strook(ring([[.54, .055, .055, .08], [.66 + q, .078, .095, .06], [.77 + q, .07, .085, .065]], 2)); const haar = ring([[.69 + q, .082, .08, .095], [.79 + q, .08, .092, .08], [.84 + q, .001, .001, .085]], 3); haar.punt = true; strook(haar); // trunk, head, hair
      const v = (d, n, ...h) => { const k = h.map((p) => P(...p, ...n, d)); B.tri(k[0], k[1], k[2]); B.tri(k[0], k[2], k[3]); }, w = .165, onder = y < .9 ? -.2 : -.45; v(1, [0, 1, 0], [-w, .15, 0], [w, .15, 0], [w, .15, -.44], [-w, .15, -.44]); v(1, [0, 0, -1], [w, onder, -.46], [-w, onder, -.46], [-w, .15, -.44], [w, .15, -.44]); // lap and shins
      for (const s of [-1, 1]) { v(1, [s, 0, 0], [s * w, onder, -.46], [s * w, onder, -.34], [s * w, .15, -.3], [s * w, .15, -.44]); v(1, [s, 0, 0], [s * w, 0, -.34], [s * w, 0, 0], [s * w, .15, 0], [s * w, .15, -.4]); v(0, [0, 1, -.3], [s * .27, .24, .02], [s * .19, .24, .02], [s * .12, .2, -.27], [s * .2, .2, -.27]); v(0, [s, .2, 0], [s * .19, .5, .13], [s * .19, .5, .02], [s * .275, .22, -.03], [s * .265, .22, .1]); v(0, [0, .2, -1], [s * .275, .22, -.03], [s * .19, .5, .02], [s * .12, .42, 0], [s * .16, .2, -.05]); } // sides of the legs, arms on the lap
    }, terug ? Math.PI : 0);
  }
  /** Facing seats at a window: middle z, both sides; x = middle of the double seat. */
  coupe(z, y, x, K0, p = .84, n = 2) { for (const s of [1, -1]) { this.bank(s * x, y, z + p - .22, false, K0, n); this.bank(s * x, y, z - p + .22, true, K0, n); } }
  /** Seat of the player: call before the seats are placed. look: 0 = forwards, clockwise. */
  oog(x, y, z, terug = false) { this.ogen.push({ x, y: y + 1.2, z, look: terug ? Math.PI : 0 }); }
  /** Screen under the ceiling with line and destination on both faces. */
  scherm(x, y, z, b = .8) { const h = b / 8, B = this.B, [u0, v0, u1, v1] = LEDUV.voor, uv = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; B.doos(x - b / 2 - .03, x + b / 2 + .03, y - h / 2 - .03, y + h / 2 + .03, z - .03, z + .03, IN(0x1b1d20)); for (const s of [1, -1]) B.vlak([x - s * b / 2, y - h / 2, z + s * .033], [x + s * b / 2, y - h / 2, z + s * .033], [x + s * b / 2, y + h / 2, z + s * .033], [x - s * b / 2, y + h / 2, z + s * .033], LEDSTOF, uv); }
  paal(x, z, y0, y1, r = .017) { this.B.staaf([x, y0, z], [x, y1, z], r, stof(0xd8dadb, K.metaal, .55), 5); }
  /** Drivers' desk, chair and driver (the driver shows only at the end that leads). */
  cabine(z, y, w, zw, y1) {
    this.cab = zw + .01; const wb = Math.min(w * .9, this.R[0].breed(y1) - .05), B = this.B, D = IN(0x1d2125, .3), L = IN(0x4b5157, .3); this.vloer(z - 1.0, zw, y, w - .05, IN(0x2b2d30, .35)); B.doos(-w + .25, w - .25, y, y + .78, z - 1.0, z - .62, D, 'o'); B.vlak([-w + .25, y + .78, z - .62], [w - .25, y + .78, z - .62], [w - .3, y + 1.0, z - 1.05], [-w + .3, y + 1.0, z - 1.05], D); B.vlak([-w, y, zw], [w, y, zw], [wb, y1, zw], [-wb, y1, zw], L); B.vlak([w, y, zw + .02], [-w, y, zw + .02], [-wb, y1, zw + .02], [wb, y1, zw + .02], IN(0xc9ccca, .5));
    for (const x of [-.3, .1, .45]) B.vlak([x, y + .84, z - .74], [x + .3, y + .84, z - .74], [x + .3, y + .98, z - 1.0], [x, y + .98, z - 1.0], stof(0x2c4a63, K.binnen, .5)); B.doos(-.25, .25, y + .36, y + .46, z - .25, z + .2, D); B.doos(-.24, .24, y + .46, y + 1.12, z + .2, z + .3, D, 'o'); this.mens(0, y + .47, z, false, 255);
  }
}

/** One wheelset: two wheels, axle, axle boxes and springs; turns with bone BOT.as + n. */
function wielstel(W, z, r, lvl, buiten = 1.02) {
  const B = W.B, bot = BOT.as + W.assen.length; W.assen.push([z, r]); const n = lvl ? 8 : 14, A = { ...WIEL, b: bot }, T = { ...LOOPVLAK, b: bot }; if (lvl === 2) return;
  for (const s of [1, -1]) { const p = [[r, .69, T], [r, .815, T], [r * .86, .815, A], ...(lvl ? [] : [[r * .78, .775, A]]), [0, .775, A]]; if (s < 0) { const q = p.map(([a, b]) => [a, -b]).reverse(); p.slice().reverse().forEach(([, , m], i) => { if (i) q[i - 1][2] = m; }); B.draai(q, n, r, z); } else B.draai(p, n, r, z); if (!lvl) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; B.staaf([s * .78, r + Math.cos(a) * r * .55, z + Math.sin(a) * r * .55], [s * .80, r + Math.cos(a) * r * .55, z + Math.sin(a) * r * .55], .035, { ...ZWART, b: bot }, 4, true); } }
  if (!lvl) { B.staaf([-.7, r, z], [.7, r, z], .085, A, 6); for (const s of [1, -1]) { B.staaf([s * .84, r, z], [s * (buiten + .09), r, z], .125, FRAME, 8, true); B.doos(s > 0 ? buiten - .14 : -buiten - .02, s > 0 ? buiten + .02 : -buiten + .14, r - .15, r + .17, z - .17, z + .17, FRAME); } }
}
/** Bogie around z; b = half the wheelbase; half = 1 / -1: only the half behind / before z (cars that share a bogie each draw their own half). */
export function draaistel(W, z, { b = 1.35, r = .46, half = 0, buiten = 1.02, veer = .24, top = .98 } = {}) {
  const B = W.B, lvl = W.lvl, k = half ? [half] : [-1, 1]; for (const q of k) wielstel(W, z + q * b, r, lvl, buiten); if (lvl === 2) { const z0 = half > 0 ? z : z - b - .4, z1 = half < 0 ? z : z + b + .4; B.doos(-1, 1, .12, .95, z0, z1, FRAME, 'ob'); return; }
  const h = r + .24; for (const s of [1, -1]) { const x0 = s * (buiten - .12), x1 = s * (buiten + .03); for (const q of k) { const p = [[0, .5], [.5, .5], [b - .28, h], [b + .42, h - .02]], d = .17; for (let i = 0; i < 3; i++) { const [a, ya] = p[i], [c, yc] = p[i + 1], za = z + q * a, zc = z + q * c, om = s * q > 0; const f = (...v) => B.vlak(...(om ? v : v.reverse()), FRAME); f([x1, yc - d / 2, zc], [x1, ya - d / 2, za], [x1, ya + d / 2, za], [x1, yc + d / 2, zc]); f([x0, yc + d / 2, zc], [x1, yc + d / 2, zc], [x1, ya + d / 2, za], [x0, ya + d / 2, za]); if (!lvl) f([x0, yc - d / 2, zc], [x0, ya - d / 2, za], [x1, ya - d / 2, za], [x1, yc - d / 2, zc]); }
      if (!lvl) { for (const e of [-.3, .3]) B.staaf([s * buiten, h - .3, z + q * (b + e)], [s * buiten, h - .02, z + q * (b + e)], .06, VEER, 6); B.staaf([s * (buiten + .05), .55, z + q * .35], [s * (buiten + .05), top - .1, z + q * .75], .035, STAAL, 5); } }
    if (!lvl && half <= 0) B.staaf([s * (buiten - .04), .55, z], [s * (buiten - .04), top, z], veer, VEER, 9); }
  if (!lvl) { if (half <= 0) B.doos(-buiten, buiten, .42, .66, z - .22, z + .22, FRAME); for (const q of k) for (const s of [1, -1]) B.doos(s > 0 ? .66 : -.83, s > 0 ? .83 : -.66, .13, .2, z + q * (b + .5), z + q * (b + .62), FRAME); } // cross beam, sand pipes
}

export const PANTO = { a: 1.35, b: 1.65, c: .3, voet: .34 };
/** Single-arm pantograph on the roof: foot at z, y; the knee points to dir. The arms are loose parts, moved by trein.js. */
export function stroomafnemer(W, z, y, dir) {
  const n = BOT.panto + 3 * W.pantos.length, v = PANTO.voet; W.pantos.push({ z, y: y + v, dir }); if (W.lvl === 2) return; const B = W.B, m = stof(0x6a6e73, K.metaal), I = stof(0x6b2f22), k = W.lvl ? 3 : 5, onder = { ...m, b: n }, boven = { ...m, b: n + 1 }, kop = { ...m, b: n + 2 }, strip = { ...stof(0x2a2a2b), b: n + 2 };
  for (const s of [1, -1]) { B.staaf([s * .5, y + v - .06, z - .55], [s * .5, y + v - .06, z + .75], .03, m, k); if (!W.lvl) for (const e of [-.45, .65]) { B.staaf([s * .5, y, z + e], [s * .5, y + v - .08, z + e], .045, I, 6); B.staaf([s * .5, y + .1, z + e], [s * .5, y + .14, z + e], .075, I, 6, true); } } B.staaf([-.55, y + v, z], [.55, y + v, z], .035, m, k); if (!W.lvl) B.staaf([-.5, y + v - .06, z + .75], [.5, y + v - .06, z + .75], .03, m, 4);
  B.staaf([0, 0, 0], [0, 0, PANTO.a], .045, onder, k + 1); if (!W.lvl) B.staaf([.12, -.05, .1], [.08, -.06, PANTO.a - .05], .018, onder, 4); B.staaf([-.2, 0, 0], [.2, 0, 0], .03, boven, k); for (const s of [1, -1]) B.staaf([s * .16, 0, 0], [s * .3, 0, PANTO.b], .022, boven, k); // lower arm, knee, upper arm
  for (const e of W.lvl ? [0] : [-.17, .17]) { B.doos(-.6, .6, .02, .055, e - .03, e + .03, strip); for (const s of [1, -1]) B.buis([[s * .6, .04, e], [s * .82, .01, e], [s * .97, -.14, e]], .02, kop, k); } if (!W.lvl) for (const s of [1, -1]) B.staaf([s * .42, 0, -.19], [s * .42, 0, .19], .02, kop, 4);
}
/** Automatic coupler, head at z, looking to the front. */
export function koppeling(W, z, y = 1.0, soort = 'schar') {
  const B = W.B; if (W.lvl === 2) return; const m = stof(0x5d5b57, K.metaal, .8), d = stof(0x302e2c); B.doos(-.2, .2, y - .2, y + .17, z, z + .3, m); if (W.lvl) return; B.staaf([0, y, z + .3], [0, y, z + 1.1], .09, d, 6); if (soort === 'bsi') { B.staaf([-.1, y, z - .13], [-.1, y, z], .07, m, 8, true); B.staaf([.1, y, z - .012], [.1, y, z], .085, ZWART, 8, true); } else { B.staaf([.09, y, z - .1], [.09, y, z], .065, m, 8, true); B.staaf([-.09, y, z - .012], [-.09, y, z], .075, ZWART, 8, true); } B.doos(-.28, .28, y + .17, y + .33, z + .02, z + .24, d); for (const s of [1, -1]) B.buis([[s * .2, y - .05, z + .1], [s * .32, y - .22, z + .15], [s * .28, y - .3, z + .7]], .025, d, 4);
}
/** Half of the bellows between two cars: from the body end z0 to the middle of the gap z1; w = half width, y0..y1. */
export function balg(W, z0, z1, w, y0, y1, r = .25, plooien = 3) {
  const B = W.B, D = stof(0x2d2f32, K.mat, .7), uit = (x, y, z) => [x, y, z], n = W.lvl ? 1 : plooien, dz = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + dz * i, c = a + dz / 2, e = a + dz, s1 = W.lvl ? 0 : .05, ring = (z, d) => [[w - d, y0], [w - d, y1 - r], [w - r - d * .4, y1 - d], [-w + r + d * .4, y1 - d], [-w + d, y1 - r], [-w + d, y0]].map(([x, y]) => uit(x, y, z)); const l = W.lvl ? [ring(a, .02), ring(e, .02)] : [ring(a, s1), ring(c, 0), ring(e, s1)]; for (let q = 0; q < l.length - 1; q++) for (let j = 0; j < 5; j++) { const v = [l[q][j], l[q + 1][j], l[q + 1][j + 1], l[q][j + 1]]; B.vlak(...(dz > 0 ? v.reverse() : v), q ? D : { ...D, s: 150 }); } }
  if (!W.lvl) { const g = .68, f = IN(0x3a3c3f, .3); B.vlak([-g, y0 + .25, Math.max(z0, z1)], [g, y0 + .25, Math.max(z0, z1)], [g, y0 + .25, Math.min(z0, z1)], [-g, y0 + .25, Math.min(z0, z1)], f); }
}
/** Soft shadow on the track (goes with the glass). */
export function schaduw(W, z0, z1, w) { const m = stof(0, K.schaduw, 1); W.G.vlak([-w, -.12, z1], [w, -.12, z1], [w, -.12, z0], [-w, -.12, z0], m, [[0, 255], [255, 255], [255, 0], [0, 0]]); }
/** Round or oblong lamp on the nose: looked up on the skin, so it follows its shape. */
export function lamp(W, r, x, y, h, w, soort, rand, hoeken = 10) { const n = W.lvl ? 6 : hoeken, e = (k) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + Math.PI / n; return [x + Math.cos(a) * w * k, y + Math.sin(a) * h * k]; }); if (rand && !W.lvl) r.voor(e(1.25), rand, true); r.voor(e(1), stof(soort === LAMP.rood ? 0x7d1512 : 0xe8edf0, las(soort)), true); }
/** Louvres on the side: dark field with thin light bars. */
export function rooster(W, z0, y0, z1, y1, kleur, donker = stof(0x17191b), n = 5) { W.vak(0, z0, y0, z1, y1, donker); if (!W.lvl) for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + .35) / n; W.vak(0, z0, y, z1, y + (y1 - y0) / n * .4, kleur); } }
