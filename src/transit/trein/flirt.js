// Stadler FLIRT 3: the Sprinter of NS (yellow front since 2024) and the night train of Arriva (Limburg livery). Sizes: Stadler elevation of the NS train. Colours and front: photos on Wikimedia Commons.
import { Romp, K, LAMP, stof } from './romp.js';
import { Wagen, MIDDEN, LAK, IN, RUBBER, ZWART, GRIJS, ONDER, STAAL, RUIT, VOORRUIT, draaistel, stroomafnemer, koppeling, balg, schaduw, lamp, rooster } from './delen.js';

const wand = [[.55, 1.33], [.95, 1.4], [1.35, 1.41], [2.45, 1.41], [2.95, 1.385], [3.19, 1.345], [3.42, 1.27, 1]], laag = [...wand, [3.58, 1.08], [3.69, .75], [3.72, 0]], hoog = [...wand, [3.7, 1.14], [3.92, .92], [4.02, .6], [4.05, 0]];
const grof = (s, l) => (l === 0 ? s : l === 1 ? s.filter((_, i) => ![2, 4].includes(i)) : [s[0], s[3], s[6], [s[8][0], s[8][1]], s.at(-1)]);
const NEUS = { zS: -8.85, prof: [[.55, -10.35], [.7, -10.75], [.81, -10.9], [1.28, -11.08], [1.45, -11.13], [1.78, -11.13], [2.22, -11.04], [2.38, -10.8], [2.94, -10.43], [3.43, -10.05], [3.84, -9.66], [4.0, -9.32], [4.05, -9.1]],
  plan: [[0, 0], [.2, .002], [.4, .012], [.58, .04], [.73, .09], [.85, .175], [.93, .3], [.98, .48], [1, .7], [1, 1]] };

export function flirt(key, kleur, lvl, len) {
  const W = new Wagen(lvl, len), A = key.endsWith('A'), arriva = key.startsWith('arriva'), E = A ? 11.16 : 8.5, J = len / 2, near = !lvl;
  const wit = LAK(0xe9ebec), geel = LAK(0xffc20e), blauw = LAK(arriva ? 0x2a3790 : 0x2045b0), dak = LAK(arriva ? 0xc9ced2 : 0x3f444b), grijs = LAK(0x3d4248), deur = LAK(arriva ? 0x86aede : 0xffc20e), goud = LAK(0xc9a54a), licht = arriva ? wit : LAK(0xe9ebec);
  if (A) { W.romp({ sec: grof(hoog, lvl), z0: NEUS.zS, z1: .96, basis: wit, neus: { ...NEUS, ns: [11, 5, 2][lvl], vs: [[.68, .81, 1.05, 1.28, 1.45, 1.6, 1.78, 2, 2.22, 2.38, 2.55, 2.75, 2.94, 3.2, 3.55, 3.8, 3.97], [1.45, 2.3, 3.7], [1.45, 2.3]][lvl] } }); W.R[0].wand(W.B, .96, 1, dak, 0, 3.42); W.romp({ sec: grof(laag, lvl), z0: .96, z1: E, basis: wit }); }
  else W.romp({ sec: grof(laag, lvl), z0: -E, z1: E, basis: wit });
  // ---- paint, side
  const v0 = A ? -7.72 : -E - .1, v1 = E + .1; W.vak(0, A ? -9.9 : -20, A ? 3.88 : 3.62, 20, 4.2, dak); if (A) W.vak(0, .96, 3.62, 20, 3.88, dak); // only the top is dark, the shoulders have the colour of the side
  if (arriva) { const s = A ? [[-6.9, .55], [v1, .55], [v1, 3.62], [-7.9, 3.62]] : [[v0, .55], [v1, .55], [v1, 3.62], [v0, 3.62]]; W.zij(0, s, blauw); if (near) for (const y of [1.2, 2.86]) W.vak(0, A ? -6.6 : v0, y, v1, y + .035, goud); }
  else { W.zij(0, A && lvl < 2 ? [[v1, 1.42], [v1, 3.09], ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (.5 + i / 10); return [v0 + .8 + Math.cos(a) * .8, 2.255 + Math.sin(a) * .835]; })] : [[v0, 1.42], [v1, 1.42], [v1, 3.09], [v0, 3.09]], blauw); W.vak(0, A ? .96 : v0, 3.19, v1, 3.62, blauw); if (A) W.vak(0, -10.4, 3.19, .96, 3.88, blauw); if (lvl < 2) W.vak(0, A ? -8.2 : v0, .62, v1, .71, geel); }
  if (lvl < 2) W.vak(0, A ? -8.9 : -20, .5, 20, .62, GRIJS);
  // ---- front
  if (A) { const R = W.R[0]; if (lvl === 2) { R.voor([[-1.3, 1.5], [1.3, 1.5], [1.2, 3.9], [-1.2, 3.9]], arriva ? wit : geel); R.voor([[-1.05, 2.35], [1.05, 2.35], [.8, 3.75], [-.8, 3.75]], ZWART); R.voor([[-1.4, .5], [1.4, .5], [1.4, 1.4], [-1.4, 1.4]], arriva ? wit : grijs); } else {
    const don = arriva ? wit : grijs; if (!arriva) { R.voor([[-.72, 1.72], [.72, 1.72], [1.14, 1.86], [1.27, 2.05], [1.335, 2.45], [1.3, 2.95], [1.17, 3.45], [.98, 3.8], [.8, 4.0], [-.8, 4.0], [-.98, 3.8], [-1.17, 3.45], [-1.3, 2.95], [-1.335, 2.45], [-1.27, 2.05], [-1.14, 1.86]], geel);
      const c = [[-7.95, 1.1], [-8.95, 1.12], [-9.35, 1.2], [-9.65, 1.36], [-9.95, 1.6], [-10.2, 1.78], [-10.5, 1.87], [-11.3, 1.5]]; for (let i = 1; i < c.length; i++) R.zij(0, [[c[i][0], .3], [c[i - 1][0], .3], c[i - 1], c[i]], grijs); R.voor([[-1.4, .4], [1.4, .4], [1.4, 1.38], [-1.4, 1.38]], grijs); } // dark lower front, running back under the cab door
    R.voor([[-.72, 3.4], [.72, 3.4], [.86, 3.6], [.8, 4.06], [-.8, 4.06], [-.86, 3.6]], LAK(arriva ? 0xd5d9db : 0x43484e)); // hood between the pillars
    R.voor([[0, 2.24], [1.1, 2.38], [1.17, 2.58], [1.1, 3.15], [.93, 3.74], [-.93, 3.74], [-1.1, 3.15], [-1.17, 2.58], [-1.1, 2.38]], ZWART); // black edge with windscreen and display
    R.voor([[0, 2.29], [1.07, 2.42], [1.13, 2.59], [1.06, 3.14], [.965, 3.48], [-.965, 3.48], [-1.06, 3.14], [-1.13, 2.59], [-1.07, 2.42]], VOORRUIT(lvl)); W.ledVoor(.72, 3.51, R.zf(3.51) - .012, 3.71, R.zf(3.71) - .006); lamp(W, R, 0, 3.86, .05, .11, LAMP.wit);
    R.voor([[.6, 1.36], [1.36, 1.36], [1.32, 1.9], [1.1, 1.84], [.68, 1.68]], arriva ? ZWART : don, true); const wl = stof(0xeef3f8, K.licht + LAMP.wit), rl = stof(0x7d1512, K.licht + LAMP.rood); R.voor([[.72, 1.5], [.92, 1.53], [.97, 1.7], [.78, 1.65]], wl, true); lamp(W, R, 1.12, 1.67, .07, .07, LAMP.wit); R.voor([[.99, 1.51], [1.22, 1.52], [1.22, 1.55], [.99, 1.54]], rl, true); // lamp clusters: a square field, a round lamp, red below it
    if (near && !arriva) { const D = stof(0x1c1d1f), p = [[-1.2, -10.35], [-.8, -10.75], [0, -10.9], [.8, -10.75], [1.2, -10.35]]; for (let i = 0; i < 4; i++) W.B.vlak([p[i + 1][0], .16, p[i + 1][1] - .1], [p[i][0], .16, p[i][1] - .1], [p[i][0], .56, p[i][1] + .1], [p[i + 1][0], .56, p[i + 1][1] + .1], D); } // plough
    R.voor([[-.52, .62], [.52, .62], [.6, 1.3], [-.6, 1.3]], stof(0x0a0a0b, K.mat, .5)); if (near) for (const y of [.8, .95, 1.1]) R.voor([[.72, y], [1.2, y], [1.2, y + .06], [.72, y + .06]], ZWART, true); // coupler opening, bars of the crash boxes
    R.zij(0, [[-9.86, 3.08], [-9.24, 3.12], [-9.55, 2.31], [-10.2, 2.31], [-10.3, 2.44]], ZWART); R.zij(0, [[-9.84, 3.02], [-9.33, 3.05], [-9.6, 2.37], [-10.16, 2.37], [-10.23, 2.46]], VOORRUIT(lvl));
    R.vak(0, -8.72, 1.28, -8.12, 3.04, RUBBER, .06); R.vak(0, -8.695, 1.305, -8.145, 3.015, arriva ? wit : licht, .05); W.ramen([[-8.57, -8.27]], 2.27, 2.94, .08); if (near) for (const s of [1, -1]) for (const z of [-8.82, -8.02]) W.B.staaf([s * 1.46, 1.19, z], [s * 1.43, 2.55, z], .016, STAAL, 5);
    if (near) { rooster(W, -4.45, 3.5, -2.27, 3.9, dak); W.B.staaf([-.42, 2.4, -10.86], [.2, 3.0, -10.5], .014, ZWART, 4); W.B.staaf([.02, 2.62, -10.8], [.32, 3.3, -10.32], .016, ZWART, 4); }
    W.zij(0, [[-8.2, .4], [-7.9, 1.04], [-4.3, 1.04], [-3.98, .4]], near ? null : ONDER); koppeling(W, -J, 1.02); } }
  // ---- windows and doors
  const dz = A ? [-.93, 6.28] : [-3.6, 3.6], lage = A ? [[.18, 1.57], [1.98, 3.37], [3.79, 5.18], [7.39, 8.78]] : [[-6.09, -4.7], [-.68, .71], [1.11, 2.5], [4.72, 6.11]], hoge = A ? [[9.27, 10.48]] : [[-7.79, -6.6], [6.61, 7.8]];
  if (lvl === 2) { const m = RUIT(2); W.vak(0, A ? .2 : -7.7, 1.62, A ? 10.4 : 7.7, 2.55, m); if (A) W.vak(0, -5, 1.95, -2.1, 2.7, m); } else { W.ramen(lage, 1.53, 2.6, .12); W.ramen(hoge, 1.72, 2.6, .12); if (A) W.ramen([[-5.06, -3.87], [-3.26, -2.07]], 1.87, 2.76, .12); }
  for (const z of dz) W.deur(z, .8, .69, 3.1, deur, [.185, 1.52, 2.78]); W.led(A ? 2.68 : 1.8, 2.42, .96, .17);
  if (A && lvl < 2) W.vak(0, -5.1, 2.86, -2.0, 2.92, arriva ? goud : wit); const cijfer = 0xf2f3f3; if (A) { W.beeld(0, 'een', -1.95, 2.4, .3, cijfer); W.beeld(0, 'twee', .0 + 1.77, 2.0, .26, cijfer); W.beeld(0, 'twee', 7.2, 2.2, .3, cijfer); W.beeld(0, 'fiets', 5.36, 1.2, .24, arriva ? cijfer : 0x16348c); W.nummer(-9.0, .84, .12, arriva ? 0x2a2d31 : 0xd5d8da); } else { W.beeld(0, 'twee', -2.62, 2.3, .3, cijfer); W.beeld(0, 'twee', 4.56, 2.3, .26, cijfer); W.beeld(0, 'rolstoel', -2.5, 1.2, .26, arriva ? cijfer : 0x16348c); }
  // ---- under the floor and on the roof
  const Jb = { r: .38, b: 1.35, buiten: .98, top: .8, veer: .22 }; if (lvl < 2) { const kap = (z0, z1) => W.zij(0, [[z0, .4], [z0 + .12, .9], [z1 - .12, .9], [z1, .4]], near ? null : ONDER); if (A) kap(8.95, 11.6); else { kap(-8.95, -6.05); kap(6.05, 8.95); } }
  if (A) { draaistel(W, -6.18, { b: 1.25, top: 1.0 }); draaistel(W, J, { ...Jb, half: -1 }); } else { draaistel(W, -J, { ...Jb, half: 1 }); draaistel(W, J, { ...Jb, half: -1 }); }
  W.B.vlak([-1.3, .57, A ? -9.9 : -E], [1.3, .57, A ? -9.9 : -E], [1.3, .57, E], [-1.3, .57, E], ONDER);
  if (lvl < 2) { const m = LAK(arriva ? 0xaeb4b9 : 0x5a6067), B = W.B; if (A) { B.kap(-1.02, 1.02, 3.6, 4.04, 1.75, 5.47, .12, m); B.kap(-.95, .95, 3.6, 4.16, 6.64, 7.84, .1, m); B.vlak([-1.0, 4.03, .96], [-1.05, 3.6, 1.6], [1.05, 3.6, 1.6], [1.0, 4.03, .96], dak); if (near) { for (const z of [2.6, 4.4]) B.staaf([0, 4.04, z], [0, 4.09, z], .42, ZWART, 12, true); B.kap(-.8, .8, 3.6, 3.95, 8.4, 10.3, .08, m); } } else { B.kap(-1.02, 1.02, 3.6, 3.95, -3.11, 1.17, .1, m); if (near) for (const z of [-2.2, -.2]) B.staaf([0, 3.95, z], [0, 4.0, z], .4, ZWART, 12, true); } }
  // the far shape needs the places of the pantographs too: trein.js reads there which car has one
  if (!A) { stroomafnemer(W, -7.9, 3.7, 1); stroomafnemer(W, 7.9, 3.7, -1); }
  if (A) W.R[1].wand(W.B, E, 1, GRIJS, lvl ? 0 : .72, .55, 2.9); else { W.R[0].wand(W.B, -E, -1, GRIJS, lvl ? 0 : .72, .55, 2.9); W.R[0].wand(W.B, E, 1, GRIJS, lvl ? 0 : .72, .55, 2.9); } if (lvl < 2) { balg(W, E, J, 1.24, .72, 3.38); if (!A) balg(W, -E, -J, 1.24, .72, 3.38); }
  schaduw(W, A ? -11.6 : -J, J, 1.9); W.oog(1.12, .78, A ? 1.28 : .43); if (!near) return W;
  // ---- inside: raised floor over the bogies, low between the doors; blue seats, red in first class
  const vl = IN(0x33363a, .42), pl = IN(0xd6d8d6, .5), S2 = { zit: IN(arriva ? 0x2f4f9e : 0x3a4696), rug: IN(0xb9bcbe), kop: IN(arriva ? 0x3a62b8 : 0x4a57ac) }, S1 = { zit: IN(arriva ? 0x23306b : 0x9c2433), rug: IN(0xb9bcbe), kop: IN(arriva ? 0x31408a : 0xb23343) }; W.plafond(A ? -7.8 : -E, E, 3.0, 1.33, pl, MIDDEN);
  if (A) { W.cabine(-9.0, 1.15, 1.22, -7.85, 3.6); W.vloer(-7.85, -1.85, 1.15, 1.35, vl, ONDER); W.vloer(-1.85, 8.9, .78, 1.37, vl); W.vloer(8.9, 11.4, .98, 1.35, vl, ONDER); W.B.vlak([-1.35, .78, -1.85], [1.35, .78, -1.85], [1.35, 1.15, -1.85], [-1.35, 1.15, -1.85], vl); W.coupe(-4.46, 1.15, .88, S1); W.coupe(-2.72, 1.15, .88, S1, .8); for (const z of [.95, 2.68, 4.45]) W.coupe(z, .78, .88, S2, .82); W.coupe(8.05, .78, .88, S2); W.coupe(9.95, .98, .88, S2, .8); W.schot(-1.78, 1.15, 2.95, IN(0x9fb3c0, .5), .45); }
  else { W.vloer(-8.9, -6.0, .98, 1.35, vl, ONDER); W.vloer(-6.0, 6.0, .78, 1.37, vl); W.vloer(6.0, 8.9, .98, 1.35, vl, ONDER); for (const z of [-5.4, .1, 1.85, 5.4]) W.coupe(z, .78, .88, S2, .82); W.coupe(-7.3, .98, .88, S2, .78); W.coupe(7.3, .98, .88, S2, .78); }
  for (const z of dz) { for (const s of [1, -1]) for (const e of [-.86, .86]) W.paal(s * .72, z + e, .78, 2.98); W.scherm(0, 2.82, z); }
  return W;
}
