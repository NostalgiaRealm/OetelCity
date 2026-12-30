// Sprinter Lighttrain (SLT) of NS: end car (A) and middle car (B), joined over shared bogies. Lengths, width, height, doors: data sheet. Nose, windows, places of the doors and colours: photos on Wikimedia Commons,
// worked out from the known car lengths in the picture.
import { K, LAMP, stof } from './romp.js';
import { Wagen, LAK, IN, RUBBER, ZWART, GRIJS, ONDER, STAAL, RUIT, VOORRUIT, draaistel, stroomafnemer, koppeling, balg, schaduw, lamp, rooster } from './delen.js';

const SEC = [[.5, 1.33], [.85, 1.41], [1.3, 1.42], [2.75, 1.42], [3.1, 1.39], [3.4, 1.3], [3.62, 1.16, 1], [3.82, .95], [3.98, .66], [4.06, .3], [4.08, 0]], KOP = [[.22, 1.12], [.5, 1.33], ...SEC.slice(1)];
const grof = (s, l) => (l === 0 ? s : s.filter((q, i) => i === 0 || i === s.length - 1 || q[2] || q[0] === 3.1 || q[0] === 3.98 || (l === 1 && (q[0] === .85 || q[0] === .5))));
const NEUS = { zS: -6.35, yL: 2.6, yH: 3.7, prof: [[.22, -9.0], [.5, -9.3], [.8, -9.45], [1.15, -9.52], [1.6, -9.5], [2.0, -9.36], [2.47, -9.02], [3.0, -8.46], [3.5, -7.88], [3.85, -7.42], [4.0, -7.1], [4.08, -6.6]],
  plan: [[0, 0], [.24, .006], [.45, .025], [.63, .065], [.78, .13], [.89, .215], [.96, .33], [.99, .47], [1, .62], [1, .8], [1, 1]], planH: [[0, 0], [.25, .012], [.48, .045], [.68, .11], [.83, .21], [.93, .34], [.98, .5], [1, .66], [1, .8], [1, .9], [1, 1]] };

export function slt(key, kleur, lvl, len) {
  const W = new Wagen(lvl, len), A = key === 'sltA', near = !lvl, J = len / 2, E = J - .22, B = W.B, wit = LAK(0xe6e9ea), blauw = LAK(0x2465b8), geel = LAK(0xffb400), dak = LAK(0x8f969c), grijs = LAK(0x3b4148), cijfer = 0xf2f3f3;
  if (A) W.romp({ sec: grof(KOP, lvl), z0: NEUS.zS, z1: E, basis: wit, neus: { ...NEUS, ns: [12, 5, 2][lvl], vs: [[.65, 1.0, 1.15, 1.45, 1.6, 1.8, 2.0, 2.2, 2.47, 2.9, 3.25, 3.75, 3.9], [1.5, 2.45, 3.4], [1.5, 2.4]][lvl] } }); else W.romp({ sec: grof(SEC, lvl), z0: -E, z1: E, basis: wit });
  const R = W.R[0], v0 = A ? -5.9 : -E - .1, v1 = E + .1; W.vak(0, A ? -6.4 : -20, 3.62, 20, 4.2, dak); W.vak(0, A ? -7.6 : v0, .74, v1, .92, geel); W.vak(0, A ? -7.0 : v0, .4, v1, .74, GRIJS);
  if (A && lvl < 2) W.zij(0, [[-7.45, 1.5], [v1, 1.5], [v1, 3.02], [-7.35, 3.02], [-7.62, 2.85], [-8.25, 2.28], [-8.25, 2.18]], blauw); else W.vak(0, A ? -7.6 : v0, 1.5, v1, 3.02, blauw);
  if (A) {
    if (lvl === 2) { R.voor([[-1.2, 1.7], [1.2, 1.7], [1.1, 3.95], [-1.1, 3.95]], blauw); R.voor([[-.95, 2.45], [.95, 2.45], [.95, 3.8], [-.95, 3.8]], ZWART); R.voor([[-1.4, .2], [1.4, .2], [1.4, 1.5], [-1.4, 1.5]], grijs); } else {
      R.zij(0, [[-9.7, .1], [-7.0, .1], [-7.55, .74], [-8.55, 1.32], [-9.7, 1.5]], grijs); R.voor([[-1.05, .2], [1.05, .2], [1.12, 1.4], [.8, 1.52], [-.8, 1.52], [-1.12, 1.4]], grijs); // dark lower front
      const U = (x, y0, y1) => [[-x * .5, y0], [x * .5, y0], [x * .8, y0 + .14], [x * .96, y0 + .4], [x, y0 + .8], [x * .985, 3.3], [x * .93, y1], [-x * .93, y1], [-x * .985, 3.3], [-x, y0 + .8], [-x * .96, y0 + .4], [-x * .8, y0 + .14]]; R.voor(U(1.31, 1.68, 3.96), blauw); R.voor(U(1.14, 1.82, 3.88), wit);
      R.voor([[-.9, 2.42], [.9, 2.42], [1.05, 2.56], [1.03, 3.86], [-1.03, 3.86], [-1.05, 2.56]], ZWART); R.voor([[-.87, 2.47], [.87, 2.47], [1.0, 2.59], [.98, 3.56], [-.98, 3.56], [-1.0, 2.59]], VOORRUIT(lvl)); W.ledVoor(.62, 3.6, R.zf(3.6) - .014, 3.79, R.zf(3.79) - .006);
      lamp(W, R, .72, 2.14, .105, .13, LAMP.wit, stof(0xc4c9cc, K.metaal), 14); lamp(W, R, .47, 2.13, .045, .06, LAMP.rood, null, 10); lamp(W, R, 0, 3.94, .04, .09, LAMP.wit, stof(0xc4c9cc, K.metaal), 12);
      R.voor([[-.72, .55], [.72, .55], [.84, 1.3], [.76, 1.42], [-.76, 1.42], [-.84, 1.3]], stof(0x0a0a0b, K.mat, .5)); if (near) for (const y of [.62, .76, .9]) R.voor([[.86, y], [1.08, y + .02], [1.08, y + .08], [.86, y + .06]], ZWART, true);
      R.vak(0, -7.36, .98, -6.44, 2.98, RUBBER, .05); R.vak(0, -7.335, 1.0, -6.465, 2.955, blauw, .04); W.ramen([[-7.06, -6.76]], 2.12, 2.84, .09); if (near) for (const s of [1, -1]) for (const z of [-7.42, -6.38]) B.staaf([s * 1.45, 1.1, z], [s * 1.45, 2.5, z], .016, STAAL, 5);
      if (near) { B.staaf([0, 2.38, -9.12], [.12, 3.15, -8.32], .016, ZWART, 4); B.staaf([.0, 2.7, -8.8], [.22, 3.4, -8.02], .018, ZWART, 4); for (const s of [1, -1]) for (let i = 0; i < 5; i++) R.vak(s, -6.2 + i * .34, 3.68, -6.0 + i * .34, 3.82, ZWART); }
      W.zij(0, [[-7.75, .1], [-7.6, .86], [-4.45, .86], [-4.2, .1]], near ? null : ONDER); koppeling(W, -J, 1.02); } }
  if (A) W.zij(0, [[-4.3, .1], [20, .1], [20, .5], [-4.3, .5]], near ? null : ONDER);
  // ---- windows and doors
  const dz = A ? [.72] : [-2.96, 2.96], ramen = A ? [[-5.35, -3.35], [-2.75, -.75], [2.1, 3.3], [3.75, 4.9], [5.35, 6.5], [7.0, 8.2]] : [[-7.2, -6.1], [-5.65, -4.4], [-1.5, -.15], [.15, 1.5], [4.4, 5.65], [6.1, 7.2]];
  if (lvl === 2) W.vak(0, A ? -5.3 : -7.2, 1.7, A ? 8.2 : 7.2, 2.58, RUIT(2)); else W.ramen(ramen, 1.62, 2.62, .07); for (const z of dz) W.deur(z, .92, .8, 3.02, geel, [.2, 1.4, 2.66]); W.led(A ? 2.5 : -.85, 2.83, 1.05, .15);
  if (A) { if (lvl < 2) W.vak(0, -5.4, 2.74, -.7, 2.8, wit); W.beeld(0, 'een', -3.05, 2.3, .3, cijfer); W.beeld(0, 'twee', 3.52, 2.3, .3, cijfer); W.nummer(-6.0, 1.2, .1, 0x2a2d31); } else { W.beeld(0, 'twee', -5.87, 2.3, .28, cijfer); W.beeld(0, 'twee', 5.87, 2.3, .28, cijfer); W.beeld(0, 'fiets', 0, 1.2, .24, 0x1f5bab); W.beeld(0, 'rolstoel', 1.8, 1.2, .24, 0x1f5bab); }
  // ---- running gear, roof, ends
  const Jb = { r: .425, b: 1.4, buiten: .98, top: .78, veer: .22 }; if (lvl < 2) { const kap = (z0, z1) => W.zij(0, [[z0, .3], [z0 + .1, .82], [z1 - .1, .82], [z1, .3]], near ? null : ONDER); if (A) kap(J - 2.4, J + .4); else { kap(-J - .4, -J + 2.4); kap(J - 2.4, J + .4); } }
  if (A) { draaistel(W, -6.045, { b: 1.15, r: .425, top: .8 }); draaistel(W, J, { ...Jb, half: -1 }); } else { draaistel(W, -J, { ...Jb, half: 1 }); draaistel(W, J, { ...Jb, half: -1 }); } B.vlak([-1.3, .52, A ? -8.6 : -E], [1.3, .52, A ? -8.6 : -E], [1.3, .52, E], [-1.3, .52, E], ONDER);
  if (lvl < 2) { const m = LAK(0x9aa0a5), n = LAK(0x7d848a); if (A) { B.kap(-.92, .92, 3.7, 4.2, -5.4, -.6, .14, m); B.kap(-.92, .92, 3.7, 4.2, .2, 7.6, .14, n); } else { B.kap(-.92, .92, 3.7, 4.2, -4.1, -.4, .14, n); B.kap(-.92, .92, 3.7, 4.2, .2, 4.2, .14, m); } if (near) for (const z of A ? [-4, -2, 2, 4] : [-3, 2]) B.staaf([0, 4.2, z], [0, 4.24, z], .36, ZWART, 12, true); }
  // the far shape needs the places of the pantographs too: trein.js reads there which car has one
  if (!A) stroomafnemer(W, 6.2, 4.02, -1);
  R.wand(B, E, 1, GRIJS, lvl ? 0 : 1.0, .5, 2.95); if (!A) R.wand(B, -E, -1, GRIJS, lvl ? 0 : 1.0, .5, 2.95); if (lvl < 2) { balg(W, E, J, 1.33, .62, 3.5, .3, 2); if (!A) balg(W, -E, -J, 1.33, .62, 3.5, .3, 2); }
  schaduw(W, A ? -9.7 : -J, J, 1.9); W.oog(1.12, .85, A ? 3.12 : -.4); if (!near) return W;
  // ---- inside: one open space through the whole train, wide gangways
  const vl = IN(0x3b4046, .42), pl = IN(0xdfe1df, .5), S2 = { zit: IN(0x2a55a0), rug: IN(0xc3c7ca), kop: IN(0x1f2f55) }, S1 = { zit: IN(0xa12a33), rug: IN(0xc3c7ca), kop: IN(0x5f1b22) }; W.plafond(A ? -6.3 : -E, E, 3.03, 1.36, pl, .6);
  if (A) { W.cabine(-7.15, 1.15, 1.25, -6.28, 3.7); W.vloer(-6.28, -.4, 1.055, 1.38, vl, ONDER); W.vloer(-.4, E, .85, 1.38, vl); W.coupe(-4.4, 1.055, .9, S1, .82); W.coupe(-1.75, 1.055, .9, S1, .82); for (const z of [2.7, 4.5]) W.coupe(z, .85, .9, S2, .8); W.coupe(6.4, .95, .9, S2, .8); W.coupe(8.05, 1.0, .9, S2, .72); }
  else { W.vloer(-E, E, .85, 1.38, vl); for (const z of [-6.65, -4.95, -.85, .85, 4.95, 6.65]) W.coupe(z, Math.abs(z) > 6 ? 1.0 : .85, .9, S2, Math.abs(z) > 6 ? .72 : .8); W.vloer(-E, -5.9, 1.0, 1.36, vl); W.vloer(5.9, E, 1.0, 1.36, vl); }
  for (const z of dz) for (const s of [1, -1]) for (const e of [-.96, .96]) { W.paal(s * .7, z + e, .85, 3.0); W.paal(s * 1.05, z + e, .85, 3.0); if (s > 0 && e > 0) W.scherm(0, 2.86, z); } return W;
}
