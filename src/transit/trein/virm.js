// VIRM, the double-deck Intercity of NS: end car (K), middle coach (B) and the coach with the pantographs (P). Shape: Talbot elevations, plan and cross-section of 1994. Two liveries that run side by side in 2026:
// 'm1' = VIRMm-1 (grey cab, blue band along the lower windows) and 'nu' = the later rebuild (blue cab and front entrance, diagonal edge, dark blue doors). Colours from photos on Wikimedia Commons.
import { K, LAMP, stof } from './romp.js';
import { Wagen, LAK, IN, RUBBER, ZWART, ONDER, STAAL, RUIT, VOORRUIT, draaistel, stroomafnemer, koppeling, balg, schaduw, lamp, rooster } from './delen.js';

const zij = [[2.4, 1.508, 1], [3.6, 1.32], [3.89, 1.17, 1]], top = [[4.2, .94], [4.43, .74], [4.57, .55], [4.65, .3], [4.67, 0]], plat = [[4.14, 1.02], [4.28, .6], [4.32, 0]], bak = [[.26, .95], [.58, 1.313, 1]];
const HOOG = [...bak, ...zij, ...top], LAAG = [...bak, ...zij, ...plat], KOP = [[.25, 1.16], [.45, 1.285], [1, 1.358], ...zij, ...top];
const grof = (s, l) => (l === 0 ? s : s.filter((q, i) => i === 0 || i === s.length - 1 || q[2] || (l === 1 && (q[0] > 4.4 && q[0] < 4.5 || q[0] === 4.14 || q[0] === 1)) || (l === 2 && (q[0] === 4.43 || q[0] === 4.28))));
const NEUS = { zS: -9.3, yL: 2.9, yH: 4.0, prof: [[.25, -12.95], [.5, -13.08], [.88, -13.02], [1.22, -13.1], [1.47, -13.22], [1.78, -13.24], [1.92, -13.3], [2.1, -13.2], [2.74, -12.9], [3.43, -12.5], [3.8, -12.24], [4.06, -11.93], [4.2, -11.55], [4.265, -11.1], [4.31, -10.15], [4.5, -9.6], [4.67, -9.35]],
  plan: [[0, 0], [.3, .004], [.52, .018], [.7, .045], [.83, .085], [.92, .14], [.975, .21], [1, .3], [1, .5], [1, .75], [1, 1]], planH: [[0, 0], [.28, .01], [.52, .035], [.72, .08], [.86, .15], [.95, .25], [.99, .38], [1, .55], [1, .72], [1, .87], [1, 1]] };

export function virm(key, kleur, lvl, len) {
  const W = new Wagen(lvl, len), k = key === 'virmK', p = key === 'virmP', near = !lvl, m1 = kleur === 'm1', J = len / 2, E = k ? 13.44 : 13.03 + (len - 26.46) / 2;
  const geel = LAK(0xffc00c), blauw = LAK(m1 ? 0x2254ac : 0x2157b2), grijs = LAK(0x484d55), dak = LAK(m1 ? 0x4b5057 : 0x35588f), wit = 0xf2f3f3;
  if (k) { W.romp({ sec: grof(KOP, lvl), z0: -9.3, z1: -8.6, basis: geel, neus: { ...NEUS, ns: [12, 5, 2][lvl], vs: [[.75, 1.22, 1.47, 1.78, 1.92, 2.1, 2.7, 3.0, 3.3, 3.78, 4.06, 4.265, 4.31, 4.5], [1.9, 2.7, 4.27, 4.32], [1.9]][lvl] } }); W.romp({ sec: grof(HOOG, lvl), z0: -8.6, z1: 8.37, basis: geel }); W.R[1].wand(W.B, 8.37, 1, dak, 0, 3.89); W.romp({ sec: grof(LAAG, lvl), z0: 8.37, z1: E, basis: geel }); }
  else if (p) { W.romp({ sec: grof(LAAG, lvl), z0: -E, z1: -8.5, basis: geel }); W.romp({ sec: grof(HOOG, lvl), z0: -8.5, z1: 8.5, basis: geel }); W.R[1].wand(W.B, -8.5, -1, dak, 0, 3.89); W.R[1].wand(W.B, 8.5, 1, dak, 0, 3.89); W.romp({ sec: grof(LAAG, lvl), z0: 8.5, z1: E, basis: geel }); }
  else W.romp({ sec: grof(HOOG, lvl), z0: -E, z1: E, basis: geel });
  const deuren = k ? [-9.815, 9.05] : [-9.87, 9.87], R = W.R[0];
  // ---- paint
  W.vak(0, -20, 3.93, 20, 4.8, dak);
  if (m1) {
    if (k) { W.zij(0, [[-8.3, 1.02], [-7.55, 1.02], [-8.15, 2.24], [-9.2, 2.24], [-9.2, 1.02]].slice(0, 4), blauw); W.zij(0, [[-9.0, 2.24], [-8.2, 2.24], [-7.35, 1.02], [-9.0, 1.02]], blauw); W.zij(0, [[-8.25, 1.02], [7.3, 1.02], [8.2, 2.24], [-8.25, 2.24]], blauw); W.vak(0, -10.7, 1.02, -8.95, 3.22, blauw); W.vak(0, -6.75, 3.1, 7.15, 3.93, blauw, .2); W.vak(0, 9.75, 1.95, E + .1, 2.96, blauw); }
    else { W.zij(0, [[-7.3, 1.02], [7.3, 1.02], [8.2, 2.24], [-8.2, 2.24]], blauw); W.vak(0, -7.3, 3.1, 7.3, 3.93, blauw, .2); for (const s of [1, -1]) W.vak(0, Math.min(s * 10.6, s * (E + .1)), 1.95, Math.max(s * 10.6, s * (E + .1)), 2.96, blauw); }
  } else {
    if (k) { W.zij(0, [[-9.0, .98], [-8.75, .98], [-5.6, 3.93], [-9.0, 3.93]], blauw); W.vak(0, -11.12, .98, -8.9, 3.93, blauw); W.zij(0, [[-.4, .2], [8.4, .2], [8.4, .98], [1.2, .98]], blauw); } else W.zij(0, [[-8.4, .2], [8.4, .2], [7.2, .62], [-7.2, .62]], blauw);
  }
  // ---- front
  if (k) {
    const kap = m1 ? grijs : blauw, laag = m1 ? 2.12 : 2.62; if (lvl === 2) { R.voor([[-1.5, 2.5], [1.5, 2.5], [1.5, 4.5], [-1.5, 4.5]], kap); R.voor([[-1.05, 2.75], [1.05, 2.75], [.95, 3.65], [-.95, 3.65]], ZWART); }
    else {
      R.zij(0, [[-13.6, laag], [-12.45, laag], [-11.75, m1 ? 3.0 : 2.5], [-11.0, m1 ? 3.93 : 1.9], [-11.0, 3.95], [-13.6, 3.95]].filter((_, i) => m1 || i !== 3), kap); R.zij(0, [[-13.6, 3.93], [-9.3, 3.93], [-9.3, 4.8], [-13.6, 4.8]], m1 ? grijs : blauw); if (!m1) R.vak(0, -12.0, 1.95, -11.1, 3.95, kap);
      if (m1) { R.voor([[-1.2, 2.04], [1.2, 2.04], [1.36, 2.3], [-1.36, 2.3]], ZWART); R.voor([[-.72, 1.98], [.72, 1.98], [1.2, 2.05], [-1.2, 2.05]], ZWART); }
      R.voor([[-1.12, 2.7], [1.12, 2.7], [1.03, 3.76], [-1.03, 3.76]], ZWART); R.voor([[-1.05, 2.77], [1.05, 2.77], [.97, 3.68], [-.97, 3.68]], VOORRUIT(lvl));
      lamp(W, R, 0, 2.46, .11, .11, LAMP.wit, stof(0x9da2a6, K.metaal), 14); lamp(W, R, .85, 1.94, .085, .1, LAMP.wit, stof(0x2a2b2c), 12); lamp(W, R, .47, 1.92, .085, .1, LAMP.rood, stof(0x2a2b2c), 12);
      R.voor([[-.72, .62], [.72, .62], [.86, 1.55], [.78, 1.64], [-.78, 1.64], [-.86, 1.55]], stof(0x0a0a0b, K.mat, .5)); R.voor([[-1.4, .2], [1.4, .2], [1.4, .33], [-1.4, .33]], ONDER); R.vak(0, -13.4, .2, -11.5, .33, ONDER); koppeling(W, -J, 1.02, 'bsi');
      R.zij(0, [[-11.98, .15], [-11.75, .98], [-8.5, .98], [-8.5, .15]], near ? null : ONDER); if (near) for (const s of [1, -1]) W.B.staaf([s * .15, 2.72, -12.95], [s * .62, 3.02, -12.72], .016, ZWART, 4); if (near) for (const x of [-.75, .1]) { W.B.staaf([x, 2.7, -12.97], [x + .5, 2.9, -12.84], .014, ZWART, 4); W.B.staaf([x + .1, 2.8, -12.9], [x + .85, 2.95, -12.8], .017, ZWART, 4); }
      R.vak(0, -11.76, 1.1, -11.19, 3.1, RUBBER, .06); R.vak(0, -11.735, 1.125, -11.215, 3.075, geel, .05); R.ruit(1, -11.6, 2.0, -11.35, 2.71, near ? .08 : 0, RUIT(lvl), RUBBER); R.ruit(-1, -11.6, 2.0, -11.35, 2.71, near ? .08 : 0, RUIT(lvl), RUBBER); if (near) for (const s of [1, -1]) for (const z of [-11.87, -11.08]) W.B.staaf([s * 1.43, 1.15, z], [s * 1.54, 2.42, z], .016, STAAL, 5);
    }
  }
  // ---- openings under the floor: the coach hangs low between its bogies
  const uit = near ? null : ONDER, a = k ? 7.03 : 7.55; W.zij(0, [[a, .15], [a + .85, 1.0], [20, 1.0], [20, .15]], uit); if (k) W.R[1].zij(0, [[-7.66, .15], [-8.54, .98], [-9, .98], [-9, .15]], uit); else W.zij(0, [[-a, .15], [-a - .85, 1.0], [-20, 1.0], [-20, .15]], uit);
  const B = W.B, za = k ? -7.66 : -a; B.vlak([-.95, .262, za], [.95, .262, za], [.95, .262, a], [-.95, .262, a], ONDER); for (const [z, q] of [[a, 1], [za, -1]]) { const v = [[-.95, .262, z], [.95, .262, z], [1.36, 1.0, z + q * .85], [-1.36, 1.0, z + q * .85]]; B.vlak(...(q > 0 ? v : v.reverse()), ONDER); B.vlak([-1.36, .99, q > 0 ? z + .85 : (k ? -11.8 : -E)], [1.36, .99, q > 0 ? z + .85 : (k ? -11.8 : -E)], [1.36, .99, q > 0 ? E : z - .85], [-1.36, .99, q > 0 ? E : z - .85], ONDER); }
  // ---- windows
  const om = (l) => l.map(([x, y]) => [-y, -x]), bov = k ? om([[5.86, 6.42], [3.93, 5.43], [2.0, 3.5], [.07, 1.57], [-1.89, -.39], [-3.81, -2.3], [-5.74, -4.25]]) : om([[-6.97, -5.48], [-5.05, -3.57], [-3.11, -1.62], [-1.1, .38], [1.06, 2.53], [3.18, 4.65], [5.28, 6.76]]), ond = k ? om([[5.88, 6.45], [3.93, 5.43], [2.0, 3.5], [.07, 1.57], [-1.86, -.37], [-3.82, -2.33]]) : om([[-6.03, -5.5], [-5.05, -3.57], [-3.11, -1.62], [-1.1, .38], [1.06, 2.53], [3.18, 4.65], [5.28, 6.76]]);
  if (lvl === 2) { const g = RUIT(2); W.vak(0, k ? -6.4 : -6.8, 3.28, k ? 5.7 : 6.9, 3.76, g); W.vak(0, k ? -6.4 : -6.8, 1.2, k ? 3.8 : 6, 1.9, g); } else { W.ramen(bov, 3.24, 3.77, .11); W.ramen(ond, 1.16, 1.92, .11); W.ramen(k ? [[10.91, 12.3]] : [[-11.97, -11.42], [11.42, 11.97]], 2.0, 2.8, .1); }
  const dk = m1 ? geel : k ? null : blauw; for (const z of deuren) { if (near && m1) W.vak(0, z - .78, 1.02, z + .78, 3.2, blauw); W.deur(z, .68, 1.02, 3.1, dk ?? (z < 0 ? geel : blauw), [.17, 1.98, 2.86], { tree: .2 }); }
  if (k) { W.led(11.6, 3.05, 1.0, .18); if (lvl < 2) { const g = LAK(m1 ? 0x575c63 : 0x3a5688); rooster(W, -11.0, 3.96, -8.95, 4.2, g); for (const [x, y] of [[8.6, 9.3], [9.55, 11.05], [11.75, 13.3]]) rooster(W, x, 3.74, y, 4.12, g); if (near) for (const [x, y, u, v] of [[6.15, 1.11, 6.99, 2.17], [4.19, 1.11, 5.78, 2.17]]) { const r = m1 ? blauw : geel; W.vak(0, x, y, u, v, RUBBER); W.vak(0, x + .015, y + .015, u - .015, v - .015, r); } B.kap(-.85, .85, 4.2, 4.56, 8.9, 10.9, .1, dak); B.kap(-.75, .75, 4.2, 4.5, 11.3, 13.1, .1, dak); } }
  else { W.led(-11.7, 3.03, .9, .16); W.led(11.7, 3.03, .9, .16); if (lvl < 2) { const g = LAK(m1 ? 0x575c63 : 0x3a5688); if (!p) for (const s of [-1, 1]) rooster(W, Math.min(s * 9.2, s * 11.4), 3.96, Math.max(s * 9.2, s * 11.4), 4.26, g); if (p) { for (const s of [-1, 1]) B.kap(-.7, .7, 4.2, 4.5, Math.min(s * 8.8, s * 9.7), Math.max(s * 8.8, s * 9.7), .08, dak); } } }
  // the far shape needs the places of the pantographs too: trein.js reads there which car has one
  if (p) { stroomafnemer(W, -11.6, 4.3, 1); stroomafnemer(W, 11.6, 4.3, -1); }
  const c1 = m1 ? wit : 0x17418f; for (const s of [1, -1]) { W.beeld(s, 'twee', k ? -1.75 : -4.95 + .06, 1.55, .3, c1); W.beeld(s, 'twee', k ? -1.75 : 3.34, 3.5, .28, c1); W.beeld(s, 'twee', k ? 5.99 - .05 : 7.18, 3.5, .28, c1); if (!k) W.beeld(s, 'fiets', 9.53, 1.5, .24, m1 ? 0x1d4692 : wit); if (k) W.beeld(s, 'rolstoel', 8.71, 1.5, .22, m1 ? 0x1d4692 : wit); }
  if (k) W.nummer(-12.25, .98, .13, 0x23262a);
  // ---- running gear, ends
  const T = { b: 1.375, top: 1.0, buiten: 1.02 }; draaistel(W, k ? -10.19 : -10, T); draaistel(W, k ? 9.89 : 10, T); const L = W.R.at(-1); L.wand(B, E, 1, m1 ? grijs : dak, lvl ? 0 : .66, 1.0, 3.1); if (!k) R.wand(B, -E, -1, m1 ? grijs : dak, lvl ? 0 : .66, 1.0, 3.1); if (lvl < 2) { balg(W, E, J + .03, 1.05, 1.02, 3.32); if (!k) balg(W, -E, -J - .03, 1.05, 1.02, 3.32); }
  schaduw(W, k ? -13.6 : -J, J, 1.95); { const [a, b] = bov[k ? 3 : 4]; W.oog(1.09, 2.444, (a + b) / 2 + .58); } if (!near) return W;
  // ---- inside: two decks between the stairs, entrances over the bogies
  const vl = IN(0x34373c, .42), pl = IN(0xdcdedc, .5), wa = IN(0xc4c8ca, .48), S2 = { zit: IN(0x27509a), rug: IN(0x3b3f45), kop: IN(0x2d5aab) }, S1 = { zit: IN(0xa02632), rug: IN(0x3b3f45), kop: IN(0xb52f3c) }, zu = k ? 6.6 : 7.35, zt = k ? 6.1 : 6.6, hier = (l) => l.filter(([x, y]) => y - x > 1).map(([x, y]) => (x + y) / 2);
  W.vloer(k ? -8.55 : -8.4, k ? 7.9 : 8.4, 2.444, 1.48, vl, pl); W.vloer(-zt - .9, zt + .9, .356, 1.0, vl); W.plafond(-zt - .9, zt + .9, 2.37, 1.44, pl, .62); W.plafond(k ? -8.2 : -8.4, 8.3, 4.44, .7, pl, .45); W.vloer(k ? -11.2 : -E, -zt - .8, 1.163, 1.36, vl); W.vloer(zt + .8, E, 1.163, 1.36, vl); for (const [x, y] of [[k ? -11.0 : -E, -8.4], [k ? 7.9 : 8.4, E]]) W.plafond(x, y, 3.16, 1.36, pl, .4);
  for (const z of hier(bov)) W.coupe(z, 2.444, .87, !k && z < -3.5 ? S1 : S2, .8); for (const z of hier(ond)) W.coupe(z, .356, .84, S2, .8); for (const s of [-1, 1]) { W.schot(s * (zu + .3), .36, 2.36, wa, .36); W.schot(s * (zu + 1.55), 2.45, 4.0, wa, .36); for (const x of [-.62, .62]) for (const e of [-.8, .8]) W.paal(x, deuren[s > 0 ? 1 : 0] + e, 1.163, 3.14); }
  for (const z of deuren) W.scherm(0, 3.0, z + (z < 0 ? .95 : -.95));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z0 = s * (zu + .35 + i * .24), z1 = z0 + s * .24, y = 1.163 + (i + 1) * .21; B.vlak(...((q) => (s > 0 ? q : q.reverse()))([[-1.3, y, z1], [-.42, y, z1], [-.42, y, z0], [-1.3, y, z0]]), vl); } // stairs up
  if (k) W.cabine(-11.35, 1.35, 1.32, -11.05, 3.8); return W;
}
