// The shapes of all vehicles, made in code: no brand, no existing model, no readable numbers on the plates. Sizes: soorten.js. Drawn by soep.js.
//   maakVoertuigen(low)          call once before soep.init()
//   VOERTUIG.hatch = { v: [close, middle, far] }       numbers of the shapes; VOERTUIG.oplegger.aan = [..] the trailer
// A car stands with its middle (between the bumpers) on 0, 0, 0 and looks to -z. Colours of the instance: 2 = paint, 3 = second colour (box, trailer, jacket). Light bits: LICHT in soep.js.
// How a body is made (koets): cross-sections along the length. Each has a floor height, a belt height and a half width; the lower edge follows the wheel arches. On top of that stands the cabin with
// sloping windows. Lights, grille and plates are laid on that skin (voor, achter, zij give the point of the skin), so they go round the corners with it.
import { Bouw, SLOT, GEWRICHT, vorm } from './soep.js';
import { SOORT } from './soorten.js';

const { VAST, LAK, LAK3, GLAS, KOPLAMP, REMLICHT, KNIPPER_L, KNIPPER_R, GLANS, C3 } = SLOT, { WIEL, STUURWIEL } = GEWRICHT;
const ZWART = 0x15171a, RUBBER = 0x1a1b1d, KUNST = 0x26292d, VELG = 0xb4b8bc, RUIT = 0x20282e, GEEL = 0xf0b90b, BLAUW = 0x3f86d6;
/** Height on a line of points [[z, y], ...], smooth where the points are. */
const lijn = (P, z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const u = (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u; } return P[P.length - 1][1]; };
const mix = (a, b, u) => a + (b - a) * u;

/**
 * plan = { L, W, y0, dek: [[z, y]] belt line from the front bumper (z = 0) to the back, onder: floor line (optional), neus, staart: how round the corners are,
 *   cabine: { voet: [z windscreen base, z rear window base], top: [z windscreen top, z rear window top], dak: [[z, y]] roof line, smal: width of the roof / width at the belt, stijl: [[z base, z top, kind], ...] posts },
 *   as: [z front axle, z rear axle], r, bak: true for an open bed, grille, scherm: dark plastic round the wheels }
 */
function koets(b, p, d) {
  const { L, r } = p, W = p.W / 2, R = r * 1.17, half = L / 2, n0 = p.neus ?? 1, n1 = p.staart ?? 1, onder = p.onder ?? [[0, p.y0 + .1], [.14, p.y0 + .02], [.7, p.y0], [L - .6, p.y0 + .02], [L - .12, p.y0 + .06], [L, p.y0 + .16]];
  const breed = (z) => W * Math.min(lijn([[0, 1 - .27 * n0], [.05, 1 - .16 * n0], [.16, 1 - .075 * n0], [.4, 1 - .02 * n0], [.85, 1]], z), lijn([[0, 1 - .2 * n1], [.05, 1 - .11 * n1], [.16, 1 - .05 * n1], [.45, 1 - .012 * n1], [.8, 1]], L - z));
  const boog = (z) => { let y = 0; for (const a of p.as) { const q = z - a; if (Math.abs(q) < R) y = Math.max(y, r + Math.sqrt(R * R - q * q)); } return y; }, T = (z) => lijn(p.dek, z), B = (z) => lijn(onder, z);
  // cross-section: heights from the floor to the belt and how wide it is there
  const rij = d > 1 ? [[0, .97], [.6, 1], [1, .93]] : d ? [[0, .95], [.3, 1], [.7, 1], [1, .93]] : [[0, .94], [.1, .975], [.32, 1], [.6, 1.004], [.72, .992], [.94, .965], [1, .925]];
  const snee = (z) => { const w = breed(z), y0 = B(z), y1 = T(z), a = boog(z); return rij.map(([f, x]) => [x * w, Math.max(mix(y0, y1, f), a), z - half]); };
  const xAt = (z, y) => { const w = breed(z), f = (y - B(z)) / Math.max(.01, T(z) - B(z)); if (f < -.01 || f > 1.01) return -1; for (let i = 1; i < rij.length; i++) if (f <= rij[i][0] + 1e-6) return w * mix(rij[i - 1][1], rij[i][1], (f - rij[i - 1][0]) / (rij[i][0] - rij[i - 1][0])); return w * rij[rij.length - 1][1]; };
  // the point of the skin that you see from the front (s = 1) or the back (-1) at x, y; past the round corner it goes on along the side, at most `om` metres
  const huid = (x, y, uit, s, om = .3) => { const ax = Math.abs(x), Zs = (m) => s > 0 ? m : L - m; let a = 0, c = 1.2; for (let i = 0; i < 18; i++) { const m = (a + c) / 2; if (xAt(Zs(m), y) >= ax) c = m; else a = m; } if (c > om) { c = om; return [Math.sign(x) * (xAt(Zs(c), y) + uit), y, Zs(c) - half]; } return [x + Math.sign(x) * uit * Math.min(1, c * 5), y, Zs(c - uit) - half]; };
  const voor = (x, y, uit = .007) => huid(x, y, uit, 1), achter = (x, y, uit = .007) => huid(x, y, uit, -1, .22), zij = (z, y, uit = .005) => [xAt(z, y) + uit, y, z - half];
  const sp = (q) => [-q[0], q[1], q[2]], tw = (a, e, f, g) => { b.quad(a, e, f, g); b.quad(sp(g), sp(f), sp(e), sp(a)); };
  const Z = new Set([0, L]); for (const q of p.dek) Z.add(q[0]); for (const q of d > 1 ? [.3] : d ? [.06, .3] : [.025, .07, .15, .28, .55]) { Z.add(q); Z.add(L - q); } if (d < 2) for (const a of p.as) { const n = d ? 5 : 10; for (let i = 0; i <= n; i++) Z.add(a - Math.cos(i / n * Math.PI) * R * .9995); }
  const S = [...Z].filter((z) => z >= 0 && z <= L).sort((a, c) => a - c).filter((z, i, l) => !i || z - l[i - 1] > .004), c = p.cabine, D = S.map(snee); b.hoek = d ? .9 : .62;
  b.stof(LAK); for (let i = 0; i + 1 < S.length; i++) {
    const P = D[i], Q = D[i + 1], m = (S[i] + S[i + 1]) / 2; for (let j = 0; j + 1 < P.length; j++) { if (p.scherm && j === 0 && d < 2) b.stof(VAST, KUNST); tw(Q[j], P[j], P[j + 1], Q[j + 1]); if (p.scherm && j === 0) b.stof(LAK); }
    if (c && m > c.voet[0] && m < c.voet[1]) continue; if (p.bak && m > p.bak[0]) continue; const e = P[P.length - 1], f = Q[Q.length - 1], k = d ? 0 : .022; // bonnet and boot lid: slightly round
    if (d) b.quad(f, e, sp(e), sp(f)); else { const g = (q, u, h) => [q[0] * u, q[1] + h, q[2]]; tw(f, e, g(e, .86, .012), g(f, .86, .012)); tw(g(f, .86, .012), g(e, .86, .012), g(e, .45, k), g(f, .45, k)); b.quad(g(f, .45, k), g(e, .45, k), g(e, -.45, k), g(f, -.45, k)); if (p.streep) { b.stof(LAK3); const h = (q, x) => [x, q[1] + k + .004, q[2]]; tw(h(f, .19), h(e, .19), h(e, .07), h(f, .07)); b.stof(LAK); } }
  }
  for (const [q, s] of [[D[0], 1], [D[D.length - 1], -1]]) for (let j = 0; j + 1 < q.length; j++) if (s > 0) b.quad(q[j], sp(q[j]), sp(q[j + 1]), q[j + 1]); else b.quad(sp(q[j]), q[j], q[j + 1], sp(q[j + 1]));
  // dark: inside of the wheel arches and the floor
  b.stof(VAST, 0x0c0d0e); const yv = p.y0 + .03; b.quad([W * .9, yv, half - .25], [-W * .9, yv, half - .25], [-W * .9, yv, -half + .25], [W * .9, yv, -half + .25]);
  if (d < 2) for (const a of p.as) { const n = d ? 4 : 8, q = (i, x) => { const t = i / n * Math.PI; return [x, r + Math.sin(t) * R, a - half - Math.cos(t) * R]; }; for (let i = 0; i < n; i++) tw(q(i + 1, W * .55), q(i, W * .55), q(i, W * .992), q(i + 1, W * .992)); tw([W * .55, yv - .02, a - half + R], [W * .55, yv - .02, a - half - R], [W * .55, r + R, a - half - R], [W * .55, r + R, a - half + R]); }
  if (c) (p.open ? kuip : cabine)(p.binnen ?? b, p, c, d, { half, W, breed, T, tw, sp });
  return { half, W, voor, achter, zij, tw, sp, T, B, xAt };
}

/** The part with the windows. */
function cabine(b, p, c, d, { half, breed, T, tw, sp }) {
  const dak = (z) => lijn(c.dak, z), wv = (z) => breed(z) * .925 - .012, wt = (z) => breed(z) * c.smal, [z0, z1] = c.voet, [t0, t1] = c.top, bol = d ? 0 : .03, om = d ? 0 : .045; // bol = the windows are slightly round
  // side: u runs along the foot and the top at the same time; posts and windows between
  const voet = (z) => [wv(z), T(z), z - half], top = (z) => [wt(z), dak(z) - (d ? .01 : .05), z - half], punt = (zv, zt, v) => { const a = voet(zv), e = top(zt); return [mix(a[0], e[0], v) + Math.sin(v * Math.PI) * bol, mix(a[1], e[1], v), mix(a[2], e[2], v)]; };
  const K = [[z0, t0, 'stijl'], ...c.stijl, [z1, t1, '']], V = d ? [0, 1] : [0, .5, 1];
  for (let i = 0; i + 1 < K.length; i++) {
    const [a, at, k] = K[i], [e, et] = K[i + 1]; const m = d || e - a < .3 ? 1 : 3;
    for (let q = 0; q < m; q++) for (let v = 0; v + 1 < V.length; v++) { const A = (u, w) => punt(mix(a, e, u), mix(at, et, u), w), u0 = q / m, u1 = (q + 1) / m; if (k === 'ruit') b.stof(GLAS, RUIT); else if (k === 'zwart') b.stof(GLANS, ZWART); else b.stof(LAK); tw(A(u1, V[v]), A(u0, V[v]), A(u0, V[v + 1]), A(u1, V[v + 1])); }
  }
  // roof with a round edge
  const Z = [t0, ...c.dak.map((q) => q[0]).filter((z) => z > t0 + .05 && z < t1 - .05), t1], rand = (z, u, h) => [wt(z) * u, dak(z) - h, z - half];
  for (let i = 0; i + 1 < Z.length; i++) { const a = Z[i], e = Z[i + 1]; b.stof(LAK); if (d) { b.quad(top(e), top(a), sp(top(a)), sp(top(e))); continue; } tw(top(e), top(a), rand(a, .955, .018), rand(e, .955, .018)); if (c.glas && i > 0) b.stof(GLAS, RUIT); tw(rand(e, .955, .018), rand(a, .955, .018), rand(a, .55, 0), rand(e, .55, 0)); b.quad(rand(e, .55, 0), rand(a, .55, 0), sp(rand(a, .55, 0)), sp(rand(e, .55, 0))); }
  // windscreen and rear window: a frame in the paint, glass in between, round to the front
  const ruit = (zv, zt, s, soort) => {
    const n = d ? 1 : 4, buig = (x) => (d ? 0 : om * (1 - (x * x)) * -s * 1.6), F = (x, v) => { const a = voet(zv), e = top(zt), y1 = e[1] + (d ? 0 : .032 * (1 - x * x) + .0); return [x * mix(a[0], e[0], v), mix(a[1], y1, v), mix(a[2], e[2], v) + buig(x) * (1 - v * .4)]; }, q = (x0, x1, v0, v1) => { if (s > 0) b.quad(F(x1, v0), F(x0, v0), F(x0, v1), F(x1, v1)); else b.quad(F(x0, v0), F(x1, v0), F(x1, v1), F(x0, v1)); };
    if (d > 1) { b.stof(GLAS, RUIT); q(-1, 1, 0, 1); return; } const g = soort === 'dicht' ? 1 : .9, h = soort === 'klein' ? .34 : .04; b.stof(LAK); q(-1, -g, 0, 1); q(g, 1, 0, 1); if (h > .05) for (let i = 0; i < n; i++) q(mix(-g, g, i / n), mix(-g, g, (i + 1) / n), 0, h); if (soort === 'dicht') return;
    b.stof(GLANS, ZWART); for (let i = 0; i < n; i++) { const a = mix(-g, g, i / n), e = mix(-g, g, (i + 1) / n); if (h < .05) q(a, e, 0, h); q(a, e, .965, 1); } b.stof(GLAS, RUIT); for (let i = 0; i < n; i++) q(mix(-g, g, i / n), mix(-g, g, (i + 1) / n), h, .965);
  };
  ruit(z0, t0, 1); ruit(z1, t1, -1, c.achter);
}

/** An open car: door tops, lining, dashboard, seats, frame of the windscreen (no glass: our glass is not transparent) and the folded hood. */
const LEER = 0xcbb48c, DONKER = 0x24262a;
function kuip(b, p, c, d, { half, breed, T }) {
  const sp = (q) => [-q[0], q[1], q[2]], tw = (a, e, f, g) => { b.quad(a, e, f, g); b.quad(sp(g), sp(f), sp(e), sp(a)); };
  const [z0, z1] = c.voet, [zt] = c.top, yt = c.dak[0][1], yv = .32, xo = (z) => breed(z) * .925, n = d ? 3 : 9, was = b.hoek, at = (x, y, z) => [x, y, z - half]; b.hoek = .6;
  for (let i = 0; i < n; i++) { const a = mix(z0, z1, i / n), e = mix(z0, z1, (i + 1) / n), k = (z, u, y) => at(xo(z) - u, y, z); b.stof(LAK); tw(k(e, 0, T(e)), k(a, 0, T(a)), k(a, .055, T(a) + .012), k(e, .055, T(e) + .012)); b.stof(VAST, DONKER); tw(k(e, .055, T(e) + .012), k(a, .055, T(a) + .012), k(a, .085, T(a) - .06), k(e, .085, T(e) - .06)); b.stof(VAST, LEER); tw(k(e, .085, T(e) - .06), k(a, .085, T(a) - .06), k(a, .13, yv), k(e, .13, yv)); b.stof(VAST, 0x35302c); tw(k(e, .12, yv), k(a, .12, yv), at(0, yv, a), at(0, yv, e)); }
  const w0 = xo(z0) - .05, w1 = xo(z1) - .05, y0 = T(z0) + .012, y1 = T(z1) + .012; b.stof(VAST, DONKER); // dashboard, footwell, back wall
  const dash = [[z0, y0], [z0 + .22, y0 - .005], [z0 + .36, y0 - .05], [z0 + .38, y0 - .16], [z0 + .3, y0 - .24], [z0 + .1, y0 - .26]]; for (let i = 0; i + 1 < dash.length; i++) b.quad(at(w0, dash[i][1], dash[i][0]), at(-w0, dash[i][1], dash[i][0]), at(-w0, dash[i + 1][1], dash[i + 1][0]), at(w0, dash[i + 1][1], dash[i + 1][0]));
  b.stof(VAST, 0x1a1a1c).quad(at(w0, yv, z0 + .1), at(-w0, yv, z0 + .1), at(-w0, y0, z0 + .1), at(w0, y0, z0 + .1)); b.stof(VAST, LEER).quad(at(w1, y1, z1), at(-w1, y1, z1), at(-w1 + .06, yv, z1 - .1), at(w1 - .06, yv, z1 - .1));
  if (!d) { b.stof(GLANS, 0xe4e0d4); for (const x of [-.44, -.28, .1]) b.staaf(at(x, y0 - .1, z0 + .372), at(x, y0 - .1, z0 + .386), x > 0 ? .03 : .055, 12, x > 0 ? .03 : .055, true); b.stof(VAST, DONKER).box(.2, .16, 1.1, 0, yv + .08, z0 + 1.0 - half).staaf(at(0, yv + .14, z0 + .72), at(0, yv + .34, z0 + .76), .012, 5).bol(.026, .026, .026, 0, yv + .35, z0 + .76 - half, 8, 5); }
  // two seats with head rests, the bench behind them
  const stoel = (x, z, w) => { b.stof(VAST, LEER); if (d) { b.box(w, .14, .46, x, .42, z - half).box(w, .55, .13, x, .7, z + .27 - half, .22); return; } b.hoek = 1; b.bol(w * .52, .08, .26, x, .42, z - half, 10, 4); b.box(w * .92, .1, .44, x, .38, z - half, 0, 'b'); for (const [y, q, r] of [[.6, .235, .5], [.8, .285, .46]]) b.bol(w * r, .19, .075, x, y, z + q - half, 10, 6); b.stof(VAST, 0x9a8460).box(w * .9, .52, .015, x, .73, z + .33 - half, .24); b.stof(VAST, LEER).bol(.12, .075, .05, x, 1.09, z + .36 - half, 8, 4); b.stof(GLANS, 0xc9cdd0); for (const e of [-1, 1]) b.staaf([x + e * .05, .96, z + .34 - half], [x + e * .05, 1.05, z + .355 - half], .008, 4); b.hoek = .6; };
  for (const s of [-1, 1]) stoel(.36 * s, z0 + 1.0, .46); b.stof(VAST, LEER); b.box(1.16, .16, .36, 0, .5, z1 - .34 - half).box(1.16, .42, .1, 0, .74, z1 - .1 - half, .2);
  // frame of the windscreen, mirror
  b.stof(GLANS, 0xd0d4d7); const P = [[w0 - .02, y0 - .01, z0 + .03], [w0 - .035, mix(y0, yt, .5), mix(z0 + .03, zt, .5)], [w0 - .1, yt - .01, zt]], k = d ? 4 : 7; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.staaf(at(P[i][0] * s, P[i][1], P[i][2]), at(P[i + 1][0] * s, P[i + 1][1], P[i + 1][2]), .022, k); const bv = (y, z, w, r) => { const m = d ? 1 : 6; for (let i = 0; i < m; i++) { const f = (t) => { const x = mix(-w, w, t), u = 1 - (x / w) ** 2; return at(x, y + u * .02, z - u * .07); }; b.staaf(f(i / m), f((i + 1) / m), r, k); } }; bv(yt - .01, zt, w0 - .1, .02); b.stof(VAST, DONKER); bv(y0 + .005, z0 + .03, w0 - .02, .016); if (!d) b.box(.2, .06, .03, 0, yt - .05, zt - .03 - half).stof(GLAS, 0x9aa6ad).box(.18, .045, .004, 0, yt - .05, zt - .013 - half);
  // the hood, folded
  b.stof(VAST, 0x3a2f2a); b.hoek = 1; for (const [z, y, r] of d ? [[z1 + .08, y1 + .05, .1]] : [[z1 + .02, y1 + .05, .075], [z1 + .13, y1 + .06, .085], [z1 + .24, y1 + .04, .07]]) b.staaf(at(-w1 + .02, y, z), at(w1 - .02, y, z), r, d ? 5 : 10, r, true); b.hoek = was;
}
/** The player's car: small, open, red with two white stripes; no existing model. In the plan of the game: axles 1.3 m before and behind the middle (SPECS.car in player.js). */
const OPEN = { L: 4.14, W: 1.75, r: .315, as: [.77, 3.37], y0: .17, neus: 1.3, staart: 1.2, open: true, streep: true, geenVin: true, wielen: { spaken: 8, kleur: 0xd9dcde, fijn: 24 }, spiegel: [.3, .09, .06],
  dek: [[0, .5], [.03, .6], [.08, .69], [.28, .78], [.75, .87], [1.18, .93], [2.1, .925], [2.9, .95], [3.4, .965], [3.84, .94], [4.02, .87], [4.1, .72], [4.14, .56]], deuren: [1.4, 2.5], grepen: [2.28],
  cabine: { voet: [1.18, 3.1], top: [1.7, 1.7], dak: [[1.7, 1.36], [1.71, 1.36]] }, licht: { kop: [.67, .8, .63, .73, 0], staart: [.6, .95, .74, .86], grille: [.36, .47, .6], onder: [.6, .27, .38], plaat: [.4, .6] } };
/** Where the driver sits and what he holds: hips, middle and tilt of the steering wheel, feet. */
export const OPENPLEK = { heup: [-.36, .53, .14], stuur: [-.36, .85, -.31], schuin: .5, straal: .175, voet: [-.36, .4, -.52] };
/** [outside, inside]: two shapes, because one shape may not have more than 12000 vertices. */
export function openAuto(d) {
  const b = new Bouw(), p = { ...OPEN, binnen: new Bouw() }, K = koets(b, p, d); aankleding(b, p, K, d); wielen(b, p, d); b.vast(); for (const s of [-1, 1]) { const [x, y, z] = K.voor(K.W * .735 * s, .68); b.hoek = 1; b.stof(GLANS, 0xd4d8da).bol(.122, .122, .07, x, y, z + .035, d ? 8 : 12, d ? 4 : 5).stof(KOPLAMP, 0xe3e8ea).bol(.1, .1, .06, x, y, z + .015, d ? 8 : 12, d ? 4 : 5); const q = K.voor(K.W * .8 * s, .5); b.stof(s < 0 ? KNIPPER_L : KNIPPER_R, 0xd98a2a).bol(.045, .032, .03, q[0], q[1], q[2], 7, 4); }
  b.hoek = .5; b.stof(GLANS, 0xd0d4d7); if (!d) for (const [f, y] of [[K.voor, .43], [K.achter, .47]]) for (let i = 0; i < 10; i++) { const u = (t) => f(K.W * mix(-.93, .93, t), y, .03); b.staaf(u(i / 10), u((i + 1) / 10), .028, 5); } return [b, p.binnen]; // thin chrome bumpers
}
/** Steering wheel: lies like a road wheel and turns like one; eigen.js puts it before the driver. */
export function stuurwiel() { const b = new Bouw(), n = 20, r = OPENPLEK.straal; b.vast(WIEL, 0, 0, 0).stof(VAST, 0x2a1d14); b.hoek = 1; const p = (t) => [0, Math.cos(t) * r, Math.sin(t) * r]; for (let i = 0; i < n; i++) b.staaf(p(i / n * Math.PI * 2), p((i + 1) / n * Math.PI * 2), .014, 6); b.stof(GLANS, 0xc9cdd0); for (const t of [Math.PI, Math.PI * .4, Math.PI * 1.6]) b.staaf([0, 0, 0], p(t), .011, 4); b.stof(VAST, 0x17181a).staaf([-.02, 0, 0], [.02, 0, 0], .045, 12, .045, true); b.vast().staaf([0, 0, 0], [.3, 0, 0], .02, 6); return b; }

/** A wheel: tyre, rim with spokes. x = middle, s = side (-1 left, 1 right). */
function wiel(b, x, r, z, w, s, d, stuur, o = {}) {
  const n = d ? 8 : o.fijn ?? 16, buiten = x + s * w / 2, binnen = x - s * w / 2; b.vast(stuur ? STUURWIEL : WIEL, x, r, z); const was = b.hoek; b.hoek = .9; b.stof(VAST, RUBBER);
  if (s > 0) b.loop(binnen, buiten - .012, r, z, r, n); else b.loop(buiten + .012, binnen, r, z, r, n); const ri = r * (o.velg ?? .7), v = buiten - s * .012;
  b.schijf(v, r, z, ri, r, n, s); if (d) { b.stof(GLANS, o.kleur ?? VELG).schijf(v - s * .012, r, z, 0, ri, 6, s); b.hoek = was; b.vast(); return; }
  b.stof(VAST, 0x0f1011).schijf(v - s * .045, r, z, 0, ri, 12, s); b.stof(GLANS, o.kleur ?? VELG); const k = o.spaken ?? 5; b.hoek = .3;
  if (o.dop) { b.schijf(v - s * .015, r, z, 0, ri * .96, 14, s); b.stof(VAST, 0x303337); for (let i = 0; i < 8; i++) { const t = (i + .5) / 8; b.schijf(v - s * .011, r, z, ri * .5, ri * .74, 1, s, t - .025, t + .025); } }
  else { b.schijf(v - s * .012, r, z, ri * .86, ri, 16, s); for (let i = 0; i < k; i++) { const t = i / k, a = .5 / k * .62; b.schijf(v - s * .02, r, z, ri * .16, ri * .9, 1, s, t - a, t + a); } b.schijf(v - s * .012, r, z, 0, ri * .24, 8, s); }
  b.hoek = was; b.vast();
}
const wielen = (b, p, d, o = {}) => { const w = p.band ?? .205, x = p.W / 2 - w / 2 - (p.in ?? .025); p.as.forEach((a, i) => { for (const s of [-1, 1]) wiel(b, x * s, p.r, a - p.L / 2, w, s, d, i === 0, { ...p.wielen, ...o }); }); };

/** Yellow plate with a few dark strokes: looks like a number, says nothing. */
function plaat(b, y, z, s, d, kleur = GEEL, x = 0) { const w = .26, h = .055; b.vast(); b.stof(VAST, kleur); const q = (x0, x1, y0, y1, e) => { const zz = z + s * e; if (s < 0) b.quad([x + x1, y + y0, zz], [x + x0, y + y0, zz], [x + x0, y + y1, zz], [x + x1, y + y1, zz]); else b.quad([x + x0, y + y0, zz], [x + x1, y + y0, zz], [x + x1, y + y1, zz], [x + x0, y + y1, zz]); }; q(-w, w, -h, h, 0); if (d) return; b.stof(VAST, 0x1d3f94); if (s < 0) q(w - .045, w, -h, h, .002); else q(-w, -w + .045, -h, h, .002); b.stof(VAST, 0x1a1a1a); for (let i = 0; i < 8; i++) { if (i === 2 || i === 5) continue; const c = (-.17 + i * .053) * (s < 0 ? -1 : 1); q(c - .015, c + .015, -.032, .032, .002); } }

/** A patch on the skin: f(x, y) gives the point; hoeken = [x0, x1, y0, y1], split so that it follows the round corner. */
function plak(b, f, [x0, x1, y0, y1], n = 4, m = 1, schuin = 0, s = 1) { const p = (i, j) => { const x = mix(x0, x1, i / n); return f(x, mix(y0, y1, j / m) + schuin * i / n); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = p(i, j), e = p(i + 1, j), g = p(i + 1, j + 1), h = p(i, j + 1); if (s > 0) b.quad(e, a, h, g); else b.quad(a, e, g, h); } }

/** Lights, grille, plates, mirrors, door lines of an ordinary car. */
function aankleding(b, p, K, d) {
  const { voor, achter, zij, W, half, tw, sp } = K, l = p.licht, n = d ? 2 : 5, was = b.hoek; b.hoek = .5;
  const paar = (f, q, kl, kr, m = n, sch = 0, s = 1) => { kr(); plak(b, f, q, m, 1, sch, s); kl(); plak(b, f, [-q[0], -q[1], q[2], q[3]], m, 1, sch, -s); };
  const kop = () => b.stof(KOPLAMP, 0xd6dde2), rood = () => b.stof(REMLICHT, 0x9c1218);
  paar(voor, [W * l.kop[0], W * l.kop[1], l.kop[2], l.kop[3]], kop, kop, n, l.kop[4] ?? .02); paar(achter, [W * l.staart[0], W * l.staart[1], l.staart[2], l.staart[3]], rood, rood, n, l.staart[4] ?? 0, -1);
  if (d < 2) {
    paar(voor, [W * l.kop[0] + .02, W * l.kop[1] - .01, l.kop[2] - .034, l.kop[2] - .006], () => b.stof(KNIPPER_L, 0xc9ccce), () => b.stof(KNIPPER_R, 0xc9ccce), n, l.kop[4] ?? .02); paar(achter, [W * l.staart[0], W * l.staart[1], l.staart[2] - .045, l.staart[2] - .008], () => b.stof(KNIPPER_L, 0xb8691c), () => b.stof(KNIPPER_R, 0xb8691c), n, l.staart[4] ?? 0, -1);
    b.stof(VAST, 0x111315); if (l.grille) plak(b, voor, [-W * l.grille[0], W * l.grille[0], l.grille[1], l.grille[2]], d ? 2 : 6); if (l.onder) plak(b, voor, [-W * l.onder[0], W * l.onder[0], l.onder[1], l.onder[2]], d ? 2 : 6); b.stof(VAST, KUNST); plak(b, achter, [-W * .78, W * .78, p.y0 + .12, p.y0 + .24], d ? 2 : 6, 1, 0, -1);
    if (!d && l.grille && !p.glad) { b.stof(GLANS, 0x3b3f44); for (let i = 1; i < 4; i++) { const y = mix(l.grille[1], l.grille[2], i / 4); plak(b, (x, y) => voor(x, y, .012), [-W * l.grille[0] * .94, W * l.grille[0] * .94, y - .006, y + .006], 4); } }
  }
  const pv = voor(0, l.plaat[0]), pa = achter(0, l.plaat[1]); plaat(b, l.plaat[0], pv[2] - .012, -1, d, p.plaat); plaat(b, l.plaat[1], pa[2] + .012, 1, d, p.plaat); if (d > 1) { b.hoek = was; return; }
  // mirrors
  const c = p.cabine, mz = c.voet[0] - half + (p.spiegel?.[0] ?? .34), my = K.T(c.voet[0] + .3) + (p.spiegel?.[1] ?? .1), mx = W + (p.spiegel?.[2] ?? .075); for (const s of [-1, 1]) { b.stof(LAK); if (d) b.box(.17, .12, .09, mx * s, my, mz); else { b.bol(.105, .07, .065, mx * s, my, mz, 8, 4); b.stof(GLAS, 0x9aa6ad); b.quad([mx * s - .085, my - .05, mz + .068], [mx * s + .085, my - .05, mz + .068], [mx * s + .085, my + .05, mz + .068], [mx * s - .085, my + .05, mz + .068]); b.stof(VAST, ZWART).box(.09, .03, .05, (mx - .1) * s, my - .035, mz); } }
  if (d) { b.hoek = was; return; }
  // seams of the doors, handles, sill, wipers, aerial
  const naad = (z, y0, y1, dz = 0) => { const N = 9; for (let i = 0; i < N; i++) { const a = mix(y0, y1, i / N), e = mix(y0, y1, (i + 1) / N), q = (y, o) => { const zz = z + dz * (y - y0) / (y1 - y0) + o; return zij(zz, y, .006); }; tw(q(a, .006), q(a, -.006), q(e, -.006), q(e, .006)); } };
  b.stof(VAST, 0x0e0f10); for (const z of p.deuren) naad(z, p.y0 + .14, K.T(z) - .015, 0); for (const z of p.grepen) { b.stof(LAK); const y = K.T(z) - .1, x = K.xAt(z, y); for (const s of [-1, 1]) b.box(.03, .028, .19, (x + .012) * s, y, z - half); }
  if (p.scherm) { b.stof(VAST, KUNST); const z0 = p.as[0] + p.r * 1.2, z1 = p.as[1] - p.r * 1.2, y = p.y0 + .06; for (const s of [-1, 1]) b.box(.03, .13, z1 - z0, (W * .985) * s, y + .06, (z0 + z1) / 2 - half); }
  b.stof(VAST, ZWART); const cz = c.voet[0] - half; for (const x of [-.42, .12]) b.staaf([x, K.T(c.voet[0]) + .035, cz - .02], [x + .42, K.T(c.voet[0]) + .085, cz + .035], .009, 3); b.stof(LAK); if (!p.geenVin) { const z = c.top[1] - .25; b.box(.03, .045, .14, 0, lijn(c.dak, z) + .015, z - half, -.25); }
  b.hoek = was;
}

// ---------------------------------------------------------------- the types (z from the front bumper, y from the road)
const auto = (s, o) => ({ L: s.l, W: s.b, r: s.r, as: [s.vo, s.vo + s.wb], y0: .17, ...o });
const PLAN = {
  hatch: (s) => auto(s, { dek: [[0, .5], [.035, .6], [.1, .69], [.3, .75], [.75, .86], [1.12, .95], [2.3, .975], [3.6, 1.0], [4.02, 1.02], [4.12, .93], [4.17, .72], [4.2, .56]], deuren: [1.3, 2.3, 3.12], grepen: [2.08, 2.92],
    cabine: { voet: [1.1, 4.03], top: [1.98, 3.7], dak: [[1.98, 1.41], [2.25, 1.455], [2.6, 1.47], [3.2, 1.45], [3.7, 1.39]], smal: .735, stijl: [[1.28, 2.04, 'ruit'], [2.26, 2.42, 'zwart'], [2.35, 2.5, 'ruit'], [3.28, 3.26, 'stijl']] }, licht: { kop: [.5, .95, .6, .71, .03], staart: [.55, .985, .8, .93], grille: [.44, .56, .66], onder: [.6, .3, .42], plaat: [.47, .56] } }),
  mini: (s) => auto(s, { neus: 1.1, dek: [[0, .52], [.03, .62], [.1, .73], [.3, .82], [.85, .96], [2.0, .98], [3.1, 1.0], [3.42, 1.0], [3.51, .9], [3.55, .68], [3.58, .55]], deuren: [1.08, 2.16], grepen: [1.94], band: .18, wielen: { dop: true },
    cabine: { voet: [.82, 3.44], top: [1.52, 3.22], dak: [[1.52, 1.43], [1.8, 1.485], [2.2, 1.5], [2.8, 1.485], [3.22, 1.43]], smal: .75, stijl: [[1.02, 1.6, 'ruit'], [2.13, 2.14, 'zwart'], [2.22, 2.22, 'ruit'], [2.98, 2.92, 'stijl']] }, licht: { kop: [.52, .93, .62, .75, .04], staart: [.7, .98, .74, .98], grille: [.36, .48, .56], onder: [.6, .3, .4], plaat: [.44, .6] } }),
  stat: (s) => auto(s, { dek: [[0, .49], [.035, .59], [.1, .68], [.3, .74], [.8, .86], [1.2, .95], [2.5, .975], [4.1, 1.0], [4.5, 1.01], [4.6, .92], [4.65, .7], [4.68, .55]], deuren: [1.36, 2.42, 3.3], grepen: [2.2, 3.1],
    cabine: { voet: [1.18, 4.5], top: [2.1, 4.2], dak: [[2.1, 1.42], [2.4, 1.465], [2.8, 1.48], [3.7, 1.455], [4.2, 1.4]], smal: .735, stijl: [[1.36, 2.16, 'ruit'], [2.38, 2.54, 'zwart'], [2.47, 2.62, 'ruit'], [3.36, 3.4, 'zwart'], [3.44, 3.47, 'ruit'], [4.1, 4.0, 'stijl']] }, licht: { kop: [.48, .95, .59, .7, .03], staart: [.5, .985, .8, .92], grille: [.42, .5, .67], onder: [.62, .28, .4], plaat: [.43, .66] } }),
  suv: (s) => auto(s, { y0: .21, scherm: true, neus: .9, dek: [[0, .6], [.03, .76], [.09, .88], [.3, .95], [.8, 1.03], [1.15, 1.08], [2.4, 1.11], [3.7, 1.14], [4.2, 1.15], [4.34, 1.05], [4.42, .8], [4.46, .62]], deuren: [1.38, 2.4, 3.24], grepen: [2.18, 3.04], band: .23,
    cabine: { voet: [1.12, 4.22], top: [1.93, 3.95], dak: [[1.93, 1.58], [2.2, 1.635], [2.6, 1.66], [3.4, 1.64], [3.95, 1.585]], smal: .75, stijl: [[1.3, 1.99, 'ruit'], [2.36, 2.48, 'zwart'], [2.45, 2.56, 'ruit'], [3.3, 3.3, 'zwart'], [3.37, 3.36, 'ruit'], [3.74, 3.62, 'stijl']] }, licht: { kop: [.52, .94, .78, .87, .025], staart: [.5, .985, .9, 1.03], grille: [.48, .62, .84], onder: [.6, .34, .48], plaat: [.55, .76] } }),
  sedan: (s) => auto(s, { y0: .15, neus: 1.1, glad: true, geenVin: true, dek: [[0, .48], [.035, .58], [.1, .66], [.3, .72], [.75, .83], [1.12, .92], [2.5, .95], [3.8, 1.0], [4.3, 1.04], [4.62, 1.02], [4.69, .85], [4.72, .55]], deuren: [1.32, 2.42, 3.4], grepen: [2.2, 3.2], band: .225, wielen: { spaken: 9, kleur: 0x6f757b },
    cabine: { glas: true, voet: [1.08, 4.3], top: [2.16, 3.5], dak: [[2.16, 1.385], [2.45, 1.43], [2.7, 1.44], [3.1, 1.42], [3.5, 1.36]], smal: .7, stijl: [[1.3, 2.2, 'ruit'], [2.38, 2.6, 'zwart'], [2.46, 2.67, 'ruit'], [3.62, 3.34, 'stijl']] }, licht: { kop: [.5, .95, .585, .67, .035], staart: [.36, .985, .87, .95], grille: null, onder: [.58, .27, .37], plaat: [.46, .66] } }),
  mpv: (s) => auto(s, { y0: .18, neus: .85, staart: .45, dek: [[0, .58], [.03, .72], [.09, .84], [.3, .93], [.88, 1.06], [2.0, 1.08], [4.2, 1.08], [4.36, 1.05], [4.41, .8], [4.45, .55]], deuren: [1.1, 2.12, 3.2], grepen: [1.9, 2.3], geenVin: true, wielen: { dop: true }, spiegel: [.32, .14, .09],
    cabine: { achter: 'klein', voet: [.86, 4.37], top: [1.66, 4.27], dak: [[1.66, 1.7], [1.95, 1.775], [2.4, 1.8], [3.6, 1.8], [4.27, 1.765]], smal: .84, stijl: [[1.06, 1.74, 'ruit'], [2.1, 2.14, 'zwart'], [2.2, 2.22, 'ruit'], [3.12, 3.12, 'stijl'], [3.3, 3.3, 'ruit'], [4.05, 4.02, 'stijl']] }, licht: { kop: [.55, .94, .76, .9, .03], staart: [.8, .985, .7, 1.03], grille: [.4, .62, .72], onder: [.6, .32, .46], plaat: [.52, .66] } }),
  busje: (s) => auto(s, { y0: .22, neus: .75, staart: .22, scherm: true, dek: [[0, .72], [.03, .92], [.08, 1.06], [.25, 1.15], [.74, 1.27], [1.6, 1.28], [5.8, 1.28], [5.88, 1.25], [5.9, .7]], deuren: [.98, 1.92, 3.2], grepen: [1.74, 2.1], geenVin: true, wielen: { dop: true }, band: .22, spiegel: [.36, .3, .13],
    cabine: { achter: 'dicht', voet: [.72, 5.86], top: [1.5, 5.8], dak: [[1.5, 2.28], [1.75, 2.44], [2.1, 2.51], [3.6, 2.52], [5.8, 2.49]], smal: .86, stijl: [[.94, 1.6, 'ruit'], [1.88, 1.9, 'stijl']] }, licht: { kop: [.58, .95, .92, 1.08, .03], staart: [.86, .985, .8, 1.2], grille: [.46, .74, .9], onder: [.62, .4, .58], plaat: [.6, .72] } }),
  pickup: (s) => auto(s, { y0: .26, scherm: true, neus: .8, staart: .25, bak: [3.72], dek: [[0, .72], [.03, .9], [.08, 1.0], [.3, 1.05], [1.0, 1.12], [1.5, 1.18], [3.68, 1.2], [3.72, 1.2], [5.24, 1.2], [5.3, 1.17], [5.32, .7]], deuren: [1.62, 2.56, 3.4], grepen: [2.36, 3.22], geenVin: true, band: .26,
    cabine: { voet: [1.46, 3.7], top: [2.16, 3.42], dak: [[2.16, 1.72], [2.4, 1.785], [2.7, 1.8], [3.1, 1.79], [3.42, 1.74]], smal: .78, stijl: [[1.64, 2.24, 'ruit'], [2.52, 2.6, 'zwart'], [2.6, 2.68, 'ruit'], [3.4, 3.24, 'stijl']] }, licht: { kop: [.56, .95, .86, .99, .02], staart: [.86, .985, .82, 1.14], grille: [.52, .72, .98], onder: [.6, .4, .56], plaat: [.6, .66] } }),
  brommob: (s) => auto(s, { y0: .17, neus: 1.1, dek: [[0, .5], [.03, .62], [.08, .74], [.22, .84], [.56, .95], [1.4, .97], [2.5, .99], [2.76, .98], [2.86, .85], [2.92, .55]], deuren: [.78, 1.78], grepen: [1.58], band: .15, wielen: { dop: true }, geenVin: true, spiegel: [.26, .1, .06],
    cabine: { voet: [.54, 2.78], top: [1.12, 2.5], dak: [[1.12, 1.42], [1.35, 1.48], [1.6, 1.5], [2.1, 1.48], [2.5, 1.42]], smal: .77, stijl: [[.72, 1.19, 'ruit'], [1.78, 1.78, 'zwart'], [1.86, 1.86, 'ruit'], [2.4, 2.3, 'stijl']] }, licht: { kop: [.52, .9, .64, .78, .03], staart: [.72, .97, .72, .9], grille: null, onder: [.5, .32, .42], plaat: [.46, .5] } }),
};
PLAN.taxi = (s) => ({ ...PLAN.sedan(s), plaat: BLAUW });

function personenauto(naam, d) {
  const s = SOORT[naam], p = PLAN[naam](s), b = new Bouw(), K = koets(b, p, d); aankleding(b, p, K, d); if (d > 1) { b.stof(VAST, RUBBER); for (const a of p.as) for (const x of [-1, 1]) b.box(.2, p.r * 1.75, p.r * 1.9, x * (p.W / 2 - .1), p.r * .93, a - p.L / 2, 0, x > 0 ? 'lbt' : 'rbt'); } else wielen(b, p, d);
  if (naam === 'taxi') { b.stof(KOPLAMP, 0xe9ecd8).box(.62, .13, .17, 0, 1.51, .0, 0, 'b'); b.stof(VAST, 0x20242a); if (d < 2) for (const e of [-.09, .09]) b.box(.34, .06, .004, 0, 1.512, e); }
  if (naam === 'pickup') { const x = K.W * .86, z0 = 3.74 - K.half, z1 = 5.2 - K.half, y = .78; b.stof(VAST, KUNST); b.quad([-x, y, z1], [x, y, z1], [x, y, z0], [-x, y, z0]); for (const e of [-1, 1]) { const q = [[x * e, y, z0], [x * e, y, z1], [x * e, 1.2, z1], [x * e, 1.2, z0]]; if (e > 0) b.quad(...q); else b.quad(...q.reverse()); } b.box(x * 2, .42, .05, 0, 1.0, z1); b.box(x * 2, .42, .04, 0, 1.0, z0); b.stof(LAK); for (const e of [-1, 1]) b.box(K.W * .1, .03, z1 - z0 + .1, e * K.W * .9, 1.2, (z0 + z1) / 2); }
  if (naam === 'busje' && !d) { b.stof(VAST, 0x0e0f10); for (const e of [-1, 1]) { b.box(.006, .02, 2.1, e * K.W * .995, 1.3, 1.6 - K.half + 1.9); } b.box(.012, 1.75, .006, 0, 1.45, K.half + .0); }
  return b;
}

/** Box of a lorry or trailer with frames, seen from outside; colour 3. */
function laadbak(b, w, y0, y1, z0, z1, d, deur = true) {
  b.stof(LAK3).box(w * 2, y1 - y0, z1 - z0, 0, (y0 + y1) / 2, (z0 + z1) / 2, 0, 'b'); if (d > 1) return; b.stof(GLANS, 0xc4c8cb); for (const s of [-1, 1]) { b.box(.05, .09, z1 - z0 + .02, s * (w - .005), y0 + .03, (z0 + z1) / 2); b.box(.05, .07, z1 - z0 + .02, s * (w - .005), y1 - .02, (z0 + z1) / 2); }
  if (d) return; for (const s of [-1, 1]) for (const z of [z0, z1]) b.box(.06, y1 - y0, .06, s * (w - .012), (y0 + y1) / 2, z + (z === z0 ? .02 : -.02)); if (deur) { b.stof(VAST, 0x3a3e42); b.box(.02, y1 - y0 - .1, .012, 0, (y0 + y1) / 2, z1 + .008); for (const x of [-.55, -.2, .2, .55]) b.staaf([x, y0 + .08, z1 + .03], [x, y1 - .08, z1 + .03], .016, 4); }
}
const achterlicht = (b, x, y, z) => { for (const s of [-1, 1]) { b.stof(REMLICHT, 0x9c1218).box(.24, .11, .03, x * s, y, z); b.stof(s < 0 ? KNIPPER_L : KNIPPER_R, 0xb8691c).box(.09, .11, .031, (x - .17) * s, y, z); } };
/** Cab of a lorry: front at z = 0 (before the shift by -half), h high. */
function cabine2(b, w, y0, h, lang, half, d) {
  const f = (z, y, x) => [x, y, z - half], rond = d ? 0 : .12, tw = (a, e, g, q) => { b.quad(a, e, g, q); const m = (v) => [-v[0], v[1], v[2]]; b.quad(m(q), m(g), m(e), m(a)); }, ym = y0 + (h - y0) * .46, yr = h - .3, z1 = .28; // ym = bottom of the windscreen, yr = its top
  const V = (y) => y < ym ? 0 : (y - ym) / (h - ym) * z1, X = (y) => w * (1 - Math.max(0, (y - ym) / (h - ym)) * .06), laag = (y) => { const z = V(y), x = X(y); return rond ? [f(z, y, x - rond), f(z + rond * .35, y, x - rond * .3), f(z + rond, y, x)] : [f(z, y, x)]; };
  b.hoek = .8; const Y = [y0, y0 + .42, ym, yr, h]; for (let i = 0; i + 1 < Y.length; i++) { const A = laag(Y[i]), E = laag(Y[i + 1]), g = i === 2 ? [GLAS, RUIT] : i === 0 ? [VAST, KUNST] : [LAK, 0xffffff]; b.stof(...g); b.quad(A[0], [-A[0][0], A[0][1], A[0][2]], [-E[0][0], E[0][1], E[0][2]], E[0]); if (i === 2) b.stof(LAK); for (let j = 0; j + 1 < A.length; j++) tw(A[j + 1], A[j], E[j], E[j + 1]);
    const a = A[A.length - 1], e = E[E.length - 1]; if (i === 2 && d < 2) { const q = (z, y) => f(z, y, mix(a[0], e[0], (y - a[1]) / (e[1] - a[1]))); const zz = [a[2] + half + .12, 1.15]; b.stof(LAK); tw(q(zz[0], a[1]), a, e, q(e[2] + half + .1, e[1])); b.stof(GLAS, RUIT); tw(q(zz[1], a[1]), q(zz[0], a[1]), q(e[2] + half + .1, e[1]), q(zz[1], e[1])); b.stof(LAK); tw(q(lang, a[1]), q(zz[1], a[1]), q(zz[1], e[1]), q(lang, e[1])); } else tw(f(lang, a[1], a[0]), a, e, f(lang, e[1], e[0])); }
  const t = laag(h), e = t[t.length - 1]; b.stof(LAK); b.quad(f(lang, h, e[0]), e, [-e[0], e[1], e[2]], f(lang, h, -e[0])); if (rond) b.quad(e, t[0], [-t[0][0], t[0][1], t[0][2]], [-e[0], e[1], e[2]]); b.stof(VAST, KUNST); b.quad(f(lang, y0, -w), f(lang, y0, w), f(lang, h, w * .94), f(lang, h, -w * .94));
  // lights, grille, steps, mirrors
  b.hoek = .4; for (const s of [-1, 1]) { b.stof(KOPLAMP, 0xd6dde2).box(.42, .15, .05, s * (w - .36), y0 + .25, -half - .005); b.stof(s < 0 ? KNIPPER_L : KNIPPER_R, 0xc98a3a).box(.08, .15, .051, s * (w - .11), y0 + .25, -half + (rond ? .05 : 0)); if (d < 2) { b.stof(VAST, ZWART).box(.09, .52, .2, s * (w + .16), yr - .35, .32 - half); b.box(.2, .03, .04, s * (w + .06), yr - .12, .32 - half); } }
  if (d < 2) { b.stof(VAST, 0x111315).box(w * 1.3, (ym - y0) * .42, .02, 0, y0 + .42 + (ym - y0 - .42) * .42, -half - .004); if (!d) { b.stof(GLANS, 0x50555a); for (let i = 0; i < 4; i++) b.box(w * 1.24, .02, .02, 0, y0 + .5 + i * (ym - y0 - .5) * .19, -half - .012); b.stof(VAST, ZWART); b.box(w * 1.86, .1, .26, 0, h - .22, .06 - half, .2); } } plaat(b, y0 + .13, -half - .02, -1, d);
}
const dubbel = (b, r, z, w, d, o = {}) => { for (const s of [-1, 1]) { wiel(b, s * (w - .17), r, z, .3, s, d, false, { velg: .56, kleur: 0xa7abae, spaken: 8, fijn: 14, ...o }); if (!d) { b.vast(WIEL, 0, r, z).stof(VAST, RUBBER); const x = s * (w - .5); if (s > 0) b.loop(x - .15, x + .15, r, z, r, 12); else b.loop(x - .15, x + .15, r, z, r, 12); b.vast(); } } };

function bakwagen(d) {
  const s = SOORT.bak, b = new Bouw(), half = s.l / 2, w = s.b / 2; cabine2(b, w - .06, .42, 2.86, 1.95, half, d); b.stof(VAST, 0x1c1e20).box(.9, .26, s.l - 1.6, 0, .82, .7); laadbak(b, w, 1.02, s.h, 2.12 - half, half, d); b.stof(VAST, KUNST).box(w * 1.9, .12, .08, 0, .5, half - .14); achterlicht(b, w - .28, .78, half - .02); plaat(b, .74, half + .005, 1, d);
  if (d > 1) { b.stof(VAST, RUBBER); for (const z of [s.vo, s.vo + s.wb]) b.box(w * 1.94, s.r * 1.8, s.r * 1.9, 0, s.r * .95, z - half, 0, 'tb'); return b; }
  if (!d) { b.stof(VAST, 0x2b2e31); for (const e of [-1, 1]) { b.box(.05, .42, 2.1, e * (w - .06), .74, 3.6 - half); b.box(.32, .5, .8, e * (w - .3), .66, 2.7 - half); } } for (const e of [-1, 1]) wiel(b, e * (w - .2), s.r, s.vo - half, .3, e, d, true, { velg: .56, kleur: 0xa7abae, spaken: 8, fijn: 14 }); dubbel(b, s.r, s.vo + s.wb - half, w, d); return b;
}
function trekkerkop(d) {
  const s = SOORT.oplegger, b = new Bouw(), half = s.lb / 2, w = s.b / 2; cabine2(b, w - .04, .44, 3.55, 2.25, half, d); b.stof(VAST, 0x1c1e20).box(.9, .28, s.lb - 1.2, 0, .86, .45); if (d > 1) { b.stof(VAST, RUBBER); for (const z of [s.vo, s.vo + s.wb]) b.box(w * 1.94, s.r * 1.8, s.r * 1.9, 0, s.r * .95, z - half, 0, 'tb'); return b; }
  b.stof(GLANS, 0x9ba0a4); for (const e of [-1, 1]) b.staaf([e * (w - .3), .72, 2.4 - half], [e * (w - .3), .72, 3.5 - half], .28, d ? 6 : 12, .28, true); b.stof(VAST, 0x111214).box(1.1, .08, .9, 0, 1.12, s.vo + s.wb - s.hinge - half); b.stof(VAST, KUNST); for (const e of [-1, 1]) b.box(.5, .04, 1.2, e * (w - .28), s.r * 2 + .06, s.vo + s.wb - half); if (!d) b.box(2.2, .5, .06, 0, 1.7, 2.32 - half);
  for (const e of [-1, 1]) wiel(b, e * (w - .2), s.r, s.vo - half, .32, e, d, true, { velg: .56, kleur: 0xa7abae, spaken: 8, fijn: 14 }); dubbel(b, s.r, s.vo + s.wb - half, w, d); return b;
}
/** Trailer; its middle on 0, the coupling 1.1 m behind its front. */
function oplegger(d) {
  const s = SOORT.oplegger, b = new Bouw(), half = s.al / 2, w = s.b / 2, as = 1.1 + s.wielas; laadbak(b, w, 1.18, s.h, -half, half, d); b.stof(VAST, 0x1c1e20).box(1.0, .2, s.al - .4, 0, 1.06, 0); b.stof(VAST, KUNST).box(w * 1.9, .13, .08, 0, .52, half - .16); achterlicht(b, w - .28, .86, half + .01); plaat(b, .8, half + .02, 1, d);
  if (d > 1) { b.stof(VAST, RUBBER).box(w * 1.94, .95, 3.6, 0, .5, as - half, 0, 'tb'); return b; } if (!d) { b.stof(VAST, 0x2b2e31); for (const e of [-1, 1]) { b.box(.04, .5, 4.6, e * (w - .05), .78, -half + 5.2); b.box(.12, .75, .12, e * .75, .6, -half + 2.6); } }
  for (const o of [-1.31, 0, 1.31]) for (const e of [-1, 1]) wiel(b, e * (w - .22), .5, as + o - half, .38, e, d, false, { velg: .56, kleur: 0xa7abae, spaken: 8, fijn: 14 }); return b;
}
/** Farm tractor: narrow bonnet, glass cab, large rear wheels. */
function trekker(d) {
  const s = SOORT.trekker, b = new Bouw(), half = s.l / 2, w = s.b / 2, za = s.vo - half, zb = s.vo + s.wb - half, fijn = d ? 8 : 16; b.hoek = .5;
  if (d < 1) { b.stof(LAK); const P = [[-half + .12, .98, 1.32, .33], [-half + .3, .9, 1.46, .38], [-half + 1.0, .86, 1.58, .42], [.35, .86, 1.66, .45]], q = (e, k) => [[e[3], e[1], e[0]], [e[3], mix(e[1], e[2], .75), e[0]], [e[3] * .72, e[2], e[0]]][k], m = (v) => [-v[0], v[1], v[2]]; for (let i = 0; i < 3; i++) { for (let k = 0; k < 2; k++) { const a = q(P[i + 1], k), e = q(P[i], k), g = q(P[i], k + 1), h = q(P[i + 1], k + 1); b.quad(a, e, g, h); b.quad(m(h), m(g), m(e), m(a)); } b.quad(q(P[i + 1], 2), q(P[i], 2), m(q(P[i], 2)), m(q(P[i + 1], 2))); } b.stof(VAST, 0x17191b).box(.6, .4, .05, 0, 1.16, -half + .13); b.stof(KOPLAMP, 0xd6dde2); for (const e of [-1, 1]) b.box(.16, .1, .05, e * .2, 1.33, -half + .16); } else { b.stof(LAK).box(.86, .7, 2.0, 0, 1.24, -half + 1.16); b.stof(KOPLAMP, 0xd6dde2).box(.6, .12, .03, 0, 1.36, -half + .14); }
  b.stof(VAST, 0x1b1d1f).box(.5, .5, 3.6, 0, .78, 0); b.box(1.5, .16, .2, 0, .62, za); // cab
  const y0 = 1.3, y1 = s.h - .12, k = d > 1 ? 0 : .06; b.stof(GLAS, RUIT).box(1.42, y1 - y0, 1.35, 0, (y0 + y1) / 2, .95, 0, 'tb'); b.stof(LAK).box(1.6, .12, 1.6, 0, y1 + .05, .95); b.box(1.5, .3, 1.42, 0, y0 - .12, .95); if (k) { b.stof(VAST, ZWART); for (const e of [-1, 1]) for (const z of [.27, .95, 1.63]) b.box(k, y1 - y0, k, e * .7, (y0 + y1) / 2, z); b.staaf([.42, 1.5, -.15], [.42, 2.6, -.15], .045, d ? 5 : 8); b.stof(SLOT.ZWAAI, 0xd98a1c).staaf([.55, y1 + .1, 1.4], [.55, y1 + .28, 1.4], .06, 6, .05, true); }
  b.stof(LAK); for (const e of [-1, 1]) { b.box(.46, .06, 1.2, e * (w - .3), s.r * 2 + .08, zb); b.box(.46, .06, .6, e * (w - .3), s.r * 1.75, zb - .78, .9); b.stof(REMLICHT, 0x9c1218).box(.16, .1, .04, e * (w - .3), 1.62, zb + .62); b.stof(e < 0 ? KNIPPER_L : KNIPPER_R, 0xb8691c).box(.08, .1, .041, e * (w - .16), 1.62, zb + .62); b.stof(LAK); }
  for (const e of [-1, 1]) { const o = { velg: .58, kleur: 0xd8c13a, dop: true, fijn }; if (d > 1) { b.stof(VAST, RUBBER).box(.42, s.r * 1.9, s.r * 1.8, e * (w - .21), s.r, zb, 0, 'tb'); b.box(.32, 1.05, 1.1, e * (w - .3), .56, za, 0, 'tb'); continue; } wiel(b, e * (w - .23), s.r, zb, .46, e, d, false, o); wiel(b, e * (w - .3), .58, za, .34, e, d, true, { ...o, fijn: d ? 8 : 14 }); if (!d) { b.vast(WIEL, 0, s.r, zb).stof(VAST, 0x222325); for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2; b.box(.4, .05, .07, e * (w - .23), s.r + Math.cos(t) * (s.r + .005), zb + Math.sin(t) * (s.r + .005), t); } b.vast(); } } plaat(b, 1.1, zb + .72, 1, d); return b;
}
/** Motorcycle with a rider in one piece (helmet, no face). */
function motor(d) {
  const s = SOORT.motor, b = new Bouw(), half = s.l / 2, za = s.vo - half, zb = za + s.wb, n = d ? 8 : 14, r = s.r; b.hoek = 1; for (const [z, st] of [[za, 1], [zb, 0]]) { b.vast(st ? STUURWIEL : WIEL, 0, r, z).stof(VAST, RUBBER).loop(-.07, .07, r, z, r, n); for (const e of [-1, 1]) { b.schijf(e * .07, r, z, r * .68, r, n, e); b.stof(GLANS, 0x6f757b); if (!d) for (let i = 0; i < 5; i++) b.schijf(e * .05, r, z, .04, r * .72, 1, e, i / 5 - .025, i / 5 + .025); else b.schijf(e * .05, r, z, 0, r * .68, 6, e); b.stof(VAST, RUBBER); } b.vast(); }
  const k = d ? 5 : 8; b.stof(GLANS, 0x8c9297); for (const e of [-1, 1]) b.staaf([e * .1, r, za], [e * .09, .95, za + .32], .028, 5); b.stof(VAST, 0x24272a).box(.3, .34, .46, 0, .5, .02); b.box(.12, .12, .5, 0, .36, .45); b.stof(GLANS, 0x8c9297).staaf([.17, .36, .1], [.19, .44, .85], .05, k, .06, true); b.stof(LAK).bol(.17, .16, .32, 0, .84, -.12, k, d ? 3 : 5); b.bol(.15, .1, .3, 0, .8, .62, k, d ? 3 : 4); b.box(.14, .03, .4, 0, .66, za + .02, .1); b.stof(VAST, ZWART).box(.24, .08, .56, 0, .83, .38); b.staaf([-.36, 1.02, -.32], [.36, 1.02, -.32], .018, 4); b.stof(KOPLAMP, 0xd6dde2).bol(.09, .09, .06, 0, .9, za + .3, k, 3); b.stof(REMLICHT, 0x9c1218).box(.14, .05, .03, 0, .82, .9); plaat(b, .62, .96, 1, 1);
  // rider
  b.stof(C3).staaf([0, .92, .28], [0, 1.36, .02], .17, k, .2, true); for (const e of [-1, 1]) { b.staaf([e * .19, 1.33, .0], [e * .3, 1.12, -.12], .06, d ? 4 : 6, .05); b.staaf([e * .3, 1.12, -.12], [e * .33, 1.03, -.32], .05, d ? 4 : 6, .045); b.stof(VAST, 0x23262b); b.staaf([e * .1, .92, .26], [e * .23, .78, -.12], .085, d ? 4 : 6, .07); b.staaf([e * .23, .78, -.12], [e * .18, .36, .1], .065, d ? 4 : 6, .05); b.box(.1, .09, .26, e * .18, .33, .04); b.stof(C3); } b.stof(LAK).bol(.135, .15, .155, 0, 1.55, -.07, k + 2, 6); b.stof(GLAS, 0x15191d); if (!d) b.bol(.115, .07, .06, 0, 1.55, -.18, 8, 4); return b;
}

export const VOERTUIG = {};
export function maakVoertuigen(low = false) {
  const zet = (naam, f) => { const n = [0, 1, 2].map((d) => { const k = low && !d ? 1 : d; return vorm(`v-${naam}-${k}`, f(k)); }); return n; };
  for (const naam of Object.keys(PLAN)) VOERTUIG[naam] = { v: zet(naam, (d) => personenauto(naam, d)) };
  VOERTUIG.bak = { v: zet('bak', bakwagen) }; VOERTUIG.oplegger = { v: zet('oplegger', trekkerkop), aan: zet('oplegger-aan', oplegger) }; VOERTUIG.trekker = { v: zet('trekker', trekker) }; VOERTUIG.motor = { v: zet('motor', motor) }; return VOERTUIG;
}
/** For tests: the loose shapes, not yet in the renderer. */
export const maak = { personenauto, bakwagen, trekkerkop, oplegger, trekker, motor, PLAN };
