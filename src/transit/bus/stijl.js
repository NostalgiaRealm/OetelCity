// How every type looks: outline of the body, front and rear, windows, doors, colour planes, roof. Interior: binnen.js.
// Numbers are metres: (z, v) on the sides, (x, v) on front and rear; z behind the front axle, v = height (above the roof edge measured along the curve), x to the right side of the bus.
// Read from photos that were straightened to scale (docs/ov-bussen.md); the names of makers and carriers, the heart and the slogans are left out on purpose. Rear ends: see the note there.
import { S, L, BOT, Bouw, Huid, stof, metBot, rond } from './vorm.js';
import * as D from './delen.js';
import { binnen } from './binnen.js';
import { LED } from './tekst.js';
import { ver } from './ver.js';

const lak = (k) => stof(k, S.lak), GLAS = stof(0x0c1013, S.glas, .7), RUIT = stof(0x11171a, S.glas, .5), DONKER = stof(0x090b0d, S.ruit), BAND = stof(0x0b0c0e, S.ruit), RUB = stof(0x121315), NAAD = stof(0x3a3c3f), GRIJS = stof(0x45494e, S.lak);
/** Surface that shows a part of the LED canvas between u0 and u1. Seen from outside u runs from right to left, so the text is laid on mirrored. */
const led = (h, deel, u0, v0, u1, v1) => ({ ...stof(0x0b0a08, S.led), uv: (u, v) => { if (u < u0 - 1) u += 2 * h.U; const [X, Y, W, H] = LED[deel]; return [(X + .5 + (W - 1) * (u1 - u) / (u1 - u0)) / LED.w * 255, (Y + .6 + (H - 1.2) * (v1 - v) / (v1 - v0)) / LED.h * 255]; } });
const ledZij = (h, z0, v0, z1, v1) => h.vak(1, z0, v0, z1, v1, led(h, 'zij', h.uZ(z0), v0, h.uZ(z1), v1));

/** All meshes of a type at level d (2 near, 1 middle, 0 far = ver.js): a list of rigid bodies { b: solid, g: glass }. */
export function bouw(T, d) { const V = [{ b: new Bouw(), g: new Bouw() }]; if (T.knik) V.push({ b: new Bouw(), g: new Bouw() }); if (!d) { ver(T, V); return V; } STIJL[T.stijl](T, d, V); D.schaduw(V, T); return V; }
const huid = (T, d, o) => new Huid({ W: T.breedte / 2, zv: -T.voor, za: T.assen.at(-1) + T.achter, yr: T.hoogte - o.Ry, nh: [1, 2, 6][d], nd: [1, 1, 4][d], stap: [2, 1.2, .34][d], strook: [9, 1, .2][d], knik: T.knik?.[0] ?? null, ...o });
const achteras = (T) => T.assen.at(-1), eind = (T) => achteras(T) + T.achter;
const deurBot = (T, i, k) => BOT.deur + T.deuren.slice(0, i).reduce((n, q) => n + q.bladen, 0) + k;

/** Doors: a dark field up to the window line, moving leaves with one tall glass each. */
function deuren(T, d, h, y0, y1, o = {}) {
  T.deuren.forEach((q, i) => { const s = 1, a = q.z - q.breed / 2 - .03, e = q.z + q.breed / 2 + .03, n = q.bladen; h.vak(s, a - .07, y0 - .02, e + .07, y1 + .06, BAND); if (!d) return;
    for (let k = 0; k < n; k++) { const bot = deurBot(T, i, k), z0 = a + (e - a) * k / n + (k ? 0 : .006), z1 = a + (e - a) * (k + 1) / n - (k === n - 1 ? .006 : 0); if (d < 2) { h.vak(s, z0 + .05, y0 + .1, z1 - .05, y1 - .06, DONKER); continue; } h.vak(s, z0, y0, z1, y1, metBot(stof(o.kader ?? 0x1a1c1f, S.mat), bot)); h.vak(s, z0 + .05, y0 + .1, z1 - .05, y1 - .06, metBot(stof(0x0c1013, S.glas, .6), bot), .03); }
    if (d === 2) h.vak(s, a - .07, y0 - .02, e + .07, y0 - .002, D.ALU); });
}
/** Glass panes between dark posts; panes give way to doors on the right side. */
function ruiten(T, d, h, s, lijst, y0, y1, r = .03) { for (const [a, e, b0 = y0, b1 = y1] of lijst) h.vak(s, a, b0, e, b1, d === 2 ? GLAS : DONKER, d === 2 ? r : 0); }
/** Panes of about `maat` metres between a and e. */
const verdeel = (a, e, maat, post = .09) => { const n = Math.max(1, Math.round((e - a) / maat)), w = (e - a) / n; return Array.from({ length: n }, (_, i) => [a + i * w + post / 2, a + (i + 1) * w - post / 2]); };
/** Panes on the right side: the stretches between the doors. */
const tussen = (T, a, e, maat) => { const v = []; let p = a; for (const q of T.deuren) { const l = q.z - q.breed / 2 - .12, r = q.z + q.breed / 2 + .12; if (l - p > .35) v.push(...verdeel(p, Math.min(l, e), maat)); p = Math.max(p, r); } if (e - p > .35) v.push(...verdeel(p, e, maat)); return v; };
/** Round wheel arches with a rubber edge, dark inside. */
function bogen(T, d, h, V, r = .575, top = 1.12, rand = RUB) {
  T.assen.forEach((z) => { const n = [3, 5, 14][d], p = (k) => { const l = [[z + r * k, h.y0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; l.push([z + Math.cos(a) * r * k, Math.max(h.y0, .42 + Math.sin(a) * ((top - .42) * (k > 1 ? 1.045 : 1)))]); } l.push([z - r * k, h.y0]); return l; };
    if (d === 2) h.zij(0, p(1.05), rand); h.zij(0, p(1), d === 2 ? null : stof(0x0b0b0c, S.mat, .5)); if (d === 2) D.kuip(V[T.knik && z > T.knik[0] ? 1 : 0].b, z, r, top, h.W - .01, h.W - .62); });
}
/** Bends the skin, closes roof and floor, adds wheels, bellows, plate and interior. */
function af(T, d, h, V, o) {
  h.leg(V); h.deksel(V, h.v1, o.dak ?? stof(0xc9cbcc, S.lak), 1, h.kruin || .03); h.deksel(V, h.y0, stof(0x0a0a0b, S.mat, .4), -1); D.wielen(V, T, d, o.wiel, o.X); if (T.knik && d) D.balg(V[0].b, h, d === 2 ? 11 : 4); if (!d) return;
  if (o.plaat != null) D.kenteken(V[0].b, 0, o.plaat, h.punt(0, o.plaat)[2] - .02, -1); if (o.plaatA != null) D.kenteken(V.at(-1).b, 0, o.plaatA, h.punt(h.U, o.plaatA)[2] + .012, 1); if (d === 2) binnen(T, V, h, o);
}
/** Round lamp or disc on the skin: n-sided, middle (x, v) on the front. */
const rondje = (x, v, r, n = 10, hr = 1) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return [x + Math.cos(a) * r, v + Math.sin(a) * r * hr]; });
const pictos = (h, x, v, d) => { if (d === 2) for (let i = 0; i < 3; i++) { h.voor(rondje(x - i * .14, v, .06, 8), stof(0x2148a0, S.lak)); h.voor(rondje(x - i * .14, v, .022, 4, 1.7), stof(0xf4f4f4)); } };
const zijlampen = (T, h, d, z0, z1, v) => { if (d === 2) for (let z = z0; z < z1; z += 2.1) for (const s of [-1, 1]) { const q = s > 0 && T.deuren.find((q) => Math.abs(q.z - z) < q.breed / 2 + .2), p = q ? q.z + q.breed / 2 + .2 : z; h.vak(s, p, v, p + .11, v + .035, D.LICHT.zij); } }; // a lamp that would sit on a door moves behind it
/** Overlapping colour planes low behind the last axle: the colours and the place of the real ones, not the heart that they form there. */
function vlakken(h, T, s, a, e, y1, k, d) { if (!d || e - a < .3) return; const w = (e - a) / 3.4, q = (x, c, y0, yb) => { const p = [[a + x * w, y0], [a + (x + 1) * w, y0], [a + (x + 1.45) * w, yb], [a + (x + .45) * w, yb]].map(([z, v]) => [Math.min(z, e), v]); h.zij(s, p, lak(c)); }; q(0, k.blauw, h.y0, y1); q(.95, k.paars, h.y0, y1); q(1.9, k.rood, h.y0, y1); }
/** The RRReis line (photos of 5331 and 2425, simplified): a ribbon that waves along front and sides, green, blue and purple, with rings in it. */
function lint(h, d, f, pts, ringen) {
  if (!d) return; const K = [lak(0x12a05c), lak(0x1d74c4), lak(0x6a3f98)], n = d === 2 ? 4 : 1, b = .032, L = []; // Catmull-Rom through the points [z, v, colour]
  for (let i = 0; i < pts.length - 1; i++) { const [a, p, q, e] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]]; for (let j = 0; j < n; j++) { const t = j / n, g = (k) => .5 * (2 * p[k] + (q[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * q[k] - e[k]) * t * t + (3 * p[k] - a[k] - 3 * q[k] + e[k]) * t ** 3); L.push([g(0), g(1), p[2]]); } } L.push(pts.at(-1));
  const N = L.map((p, i) => { const a = L[Math.max(0, i - 1)], e = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]); return [-(e[1] - a[1]) / l * b, (e[0] - a[0]) / l * b]; }); for (let i = 0; i < L.length - 1; i++) { const [p, q, v, w] = [L[i], L[i + 1], N[i], N[i + 1]]; f([[p[0] - v[0], p[1] - v[1]], [q[0] - w[0], q[1] - w[1]], [q[0] + w[0], q[1] + w[1]], [p[0] + v[0], p[1] + v[1]]], K[p[2]]); }
  if (d === 2) for (const [z, y, r, k] of ringen) for (let i = 0; i < 10; i++) { const P = (g, R) => [z + Math.cos(g / 10 * 6.2832) * R, y + Math.sin(g / 10 * 6.2832) * R]; f([P(i, r - b), P(i, r + b), P(i + 1, r + b), P(i + 1, r - b)], K[k]); }
}
/** Units on the roof: [from, to, height, half width, colour]. */
const dakkisten = (V, h, T, d, lijst) => { if (d) for (const [a, e, hh, w = .9, c = 0x9a9ea2] of lijst) V[T.knik && a > T.knik[0] ? 1 : 0].b.kap(-w, w, h.H - .02, h.H + hh, a, e, .05, stof(c, S.lak)); };

// Rear ends, seen from behind (x to the right side of the bus). Shapes, lamps, window and display from photos of the same types in other cities (Bordeaux, Warsaw, Luxembourg, Malmö, Biarritz);
// which colour the panels have here was not photographed: white as the side, on the Irizar red as its front (assumed).
const WITTE = stof(0xb9bec2, S.ruit), REFL = stof(0x8d1012, S.ruit), kwart = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
function achterkant(h, d, o) {
  const N = d === 2, A = (p, m, b) => h.achter(p, m, b), vlakje = (x0, y0, x1, y1, m, r_ = 0, b = false) => A(N && r_ ? rond(x0, y0, x1, y1, r_) : kwart(x0, y0, x1, y1), m, b), [p0, p1, px, pr] = o.paneel, [w0, w1, wx] = o.raam, [d0, d1, dx0, dx1, nx] = o.scherm, dh = d1 - d0 - .04;
  vlakje(-px, p0, px, p1, BAND, pr); vlakje(-wx, w0, wx, w1, N ? stof(0x101417, S.glas, .74) : DONKER, .07); if (d) { vlakje(dx0, d0, dx1, d1, stof(0x151719, S.ruit)); vlakje(nx, d0 + .02, nx + dh * 3, d1 - .02, led(h, 'achter', h.U - nx - dh * 3, d0 + .02, h.U - nx, d1 - .02)); }
  if (o.bumper) A(o.bumper, stof(0x17181a)); if (!N) { A(o.lamp, D.LICHT.achter, true); return; }
  for (const [y, x] of o.naden ?? []) vlakje(-x, y, x, y + .008, NAAD); for (const [a, b] of o.kieren ?? []) A([a, [a[0] + .008, a[1]], [b[0] + .008, b[1]], b], NAAD, true); if (o.hoog) A(o.hoog, D.LICHT.rem, true); if (o.refl) vlakje(...o.refl, REFL, 0, true);
  A(o.lamp, o.rond ? BAND : D.LICHT.achter, true); if (o.rond) for (const [k, v] of o.rond[1].entries()) { const m = [D.LICHT.rem, D.LICHT.rechts, WITTE, D.LICHT.achter][k]; A(rondje(o.rond[0], v, .056, 10), m, m === D.LICHT.rechts ? D.LICHT.links : true); }
  else { A(o.lamp.map(([x, v]) => [o.kern[0] + (x - o.kern[0]) * .74, o.kern[1] + (v - o.kern[1]) * .82]), BAND, true); const deel = (a, b, m, n) => A(o.lamp.map(([x, v]) => [o.kern[0] + (x - o.kern[0]) * .56, o.kern[1] + Math.max(a, Math.min(b, (v - o.kern[1]) * .7))]), m, n); deel(.03, .4, D.LICHT.rem, true); deel(-.4, -.03, D.LICHT.rechts, D.LICHT.links); }
}
// ---------------------------------------------------------------- VDL Citea, new generation
function citea(T, d, V) {
  const k = T.kleuren, rr = k.stijl === 'rrreis', a2 = achteras(T), zE = eind(T), rood = lak(k.rood), h = huid(T, d, { rv: .33, zS: -2.3, boogV: .1, ra: .17, boogA: .03, helV: (y) => (y < 1 ? 0 : (y - 1) * .1), helA: (y) => (y < 1.4 ? 0 : (y - 1.4) * .05), y0: .28, Ry: T.hoogte - 2.8, Rx: .27, kV: 1.55, kA: .6, yV: d === 2 ? [1, 1.9, 2.6] : d ? [1.9] : [], val: d === 2 ? .015 : 0, basis: lak(k.wit) }), W = h.uH, top = h.v1;
  // colour planes, then the dark window band all around the front
  if (!rr) { h.zij(0, [[-3, .2], [-.15, .2], [.95, 1.35], [-3, 1.35]], rood); h.zij(0, [[-3, 2.8], [2.35, 2.8], [2.72, top], [-3, top]], rood); }
  h.zij(0, [[-3, 1.35], [zE - .42, 1.35], [zE - .42, 2.7], [zE - .5, 2.8], [-3, 2.8]], BAND);
  vlakken(h, T, -1, a2 + .62, a2 + 2.25, 1.18, k, rr ? 0 : d); if (!rr && T.deuren.length === 2) vlakken(h, T, 1, a2 + .62, a2 + 2.25, 1.18, k, d); else if (!rr) vlakken(h, T, 1, a2 + .6, T.deuren.at(-1).z - .75, 1.18, k, d); if (rr) { const f = (s) => (p, m) => h.zij(s, p, m), a = a2, D2 = T.deuren[1].z;
    lint(h, d, f(-1), [[-2.3, .7, 1], [-1.7, .58, 1], [-1.1, .86, 1], [-.72, .7, 1]], [[-1.45, .9, .15, 1]]); lint(h, d, f(-1), [[.72, .62, 0], [1.3, .86, 0], [1.75, .6, 1], [2.6, .92, 1], [3.5, .58, 1], [4.3, .8, 2], [a - .75, .66, 2]], [[1.5, .98, .15, 0], [3.05, .62, .16, 1], [4.6, 1.0, .14, 2]]);
    lint(h, d, f(1), [[.72, .66, 1], [1.4, .9, 1], [2.1, .62, 2], [D2 - .95, .8, 2]], [[1.75, .98, .15, 1]]); }
  h.voor([[-2, .2], [2, .2], [2, 1.12], [-2, 1.12]], rood); // front mask, up to the smile-shaped edge of the windscreen
  h.voor([[-W - .3, 1.1], [0, .97], [W + .3, 1.1], [W + .36, 2.8], [-W - .36, 2.8]], BAND); h.voor([[-W - .3, 2.8], [W + .3, 2.8], [W + .24, 3.02], [-W - .24, 3.02]], BAND); h.voor([[-W - .26, 3.0], [W + .26, 3.0], [W + .26, top], [-W - .26, top]], GRIJS);
  h.voor(d ? rond(-W - .14, 1.16, W + .14, 2.58, d === 2 ? .07 : 0) : [[-W, 1.16], [W, 1.16], [W, 2.58], [-W, 2.58]], d === 2 ? RUIT : DONKER); if (d) h.voor([[-1.06, 2.64], [1.06, 2.64], [1.06, 2.93], [-1.06, 2.93]], led(h, 'voor', -1.06, 2.64, 1.06, 2.93));
  h.strip((v) => W + .2 + (v < 2.35 ? .1 : 0), (v) => W + .38, 2.2, 3.05, d ? 3 : 1, rood); h.strip((v) => W + .24, () => h.uS, 3.05, top, 1, rood); // the red "ears"
  h.voor([[.8, .7], [.95, .66], [1.24, .7], [1.3, .82], [1.28, .98], [1.12, .93]], stof(0x101214, S.ruit), true); h.voor([[.8, .7], [.84, .68], [1.13, .905], [1.29, .955], [1.28, .985], [1.12, .935]], D.LICHT.dag, true); // slanting lights with the white line
  if (d === 2) { for (const [x, v] of [[1.2, .8], [1.04, .765]]) h.voor(rondje(x, v, .05), D.LICHT.dim, true); h.voor([[1.24, .7], [1.3, .72], [1.3, .8], [1.24, .77]], D.LICHT.rechts, D.LICHT.links); h.voor([[-.8, .655], [.8, .655], [.8, .672], [-.8, .672]], ALU2); h.voor([[-.15, .84], [.15, .84], [.22, .975], [-.22, .975]], BAND); h.voor(rondje(1.02, .47, .05, 6), stof(0x17181a), true); pictos(h, .72, .56, d); }
  if (d) h.voor([[-.98, .2], [.98, .2], [.9, .42], [-.9, .42]], stof(0x141517));
  if (rr) lint(h, d, (p, m) => h.voor(p, m), [[-.02, .6, 0], [-.3, .54, 0], [-.55, .66, 1], [-.82, .56, 1], [-W - .3, .6, 1], [-h.uS, .7, 1]], [[-.02, .74, .1, 0], [-.7, .74, .09, 1]]);
  deuren(T, d, h, .33, 2.5); if (d) h.vak(1, -1.28, .4, -.95, 2.42, d === 2 ? GLAS : DONKER, d === 2 ? .03 : 0); // fixed pane behind the front door
  ruiten(T, d, h, -1, [[-2.32, -.95, 1.16, 2.45], ...verdeel(-.85, zE - .55, 1.62)], 1.42, 2.47); ruiten(T, d, h, 1, tussen(T, -.8, zE - .55, 1.7).filter((q) => q[0] > -.9), 1.42, 2.47); if (d) ledZij(h, 1.2, 2.2, 2.45, 2.4);
  if (rr) { const a = a2; for (const s of [1, -1]) lint(h, d, (p, m) => h.zij(s, p, m), [[a + .72, .62, 2], [a + 1.1, .78, 2], [a + 1.35, 1.3, 1], [a + 1.0, 1.75, 1], [a + 1.4, 2.2, 1], [a + 1.9, 1.95, 0], [a + 2.2, 2.35, 0]], [[a + 1.62, 1.2, .17, 2], [a + 1.75, 2.42, .14, 0]]); }
  h.achter(kwart(-1.45, 1.3, 1.45, 2.85), lak(k.wit)); achterkant(h, d, { paneel: [1.47, 3.08, 1.2, .14], raam: [1.86, 2.42, 1.08], scherm: [2.54, 2.82, -.68, .64, -.66], hoog: rondje(1.02, 2.8, .045, 8), lamp: [[.92, .84], [1.2, .87], [1.33, 1.3], [1.08, 1.23]], kern: [1.13, 1.05], refl: [1.05, .55, 1.2, .59], naden: [[.84, .95]], kieren: [[[.93, .84], [1.05, 1.46]]], bumper: [[-1.3, .2], [1.3, .2], [1.3, .3], [.85, .5], [-.85, .5], [-1.3, .3]] }); if (d === 2) h.achter([[-.22, 1.48], [-.15, 1.35], [.15, 1.35], [.22, 1.48]], BAND);
  zijlampen(T, h, d, 1.0, zE - 1, .47); bogen(T, d, h, V, .565, 1.12, lak(rr ? k.wit : 0xdfe0e0)); dakkisten(V, h, T, d, [[-1.4, .9, .07, .8, 0x565a5f], [1.4, 4.0, .1, .92], [4.4, 7.0, .08, .9, 0x8c9094], ...(T.knik ? [[9.6, 13.4, .1, .92]] : [])]);
  af(T, d, h, V, { wiel: 'alu', plaat: .37, plaatA: .45, dak: stof(0xb9bcbe, S.lak) }); if (d === 2) { for (const s of [-1, 1]) D.camera(V[0].b, s * 1.265, 2.5, -2.14, s); D.wisser(V[0].b, h, .2, 1.03, -.62, 1.22, .85); D.wisser(V[0].b, h, .95, 1.1, .35, 1.3, .85); }
}
const ALU2 = stof(0xd7dadd, S.metaal);

// ---------------------------------------------------------------- Yutong U12, U13, U15
function yutong(T, d, V) {
  const k = T.kleuren, a2 = achteras(T), zE = eind(T), rood = lak(k.rood), h = huid(T, d, { rv: .28, zS: -2.36, boogV: .1, ra: .28, boogA: .05, helV: (y) => (y < 1 ? 0 : (y - 1) * .055), helA: (y) => (y < 1 ? 0 : (y - 1) * .06), y0: .27, Ry: .38, Rx: .36, kV: 1.15, kA: 1.6, yV: d === 2 ? [1, 2] : [], val: d === 2 ? .01 : 0, basis: lak(k.wit) }), W = h.uH, top = h.v1, yr = h.yr;
  h.zij(0, [[-3, .2], [-.25, .2], [.87, 1.36], [-3, 1.36]], rood); h.zij(0, [[-3, 2.9], [2.1, 2.9], [2.35, top], [-3, top]], rood); h.zij(0, [[-3, 1.3], [-2.36, 1.3], [-2.36, 3.2], [-3, 3.2]], rood); // front and first part of the roof edge
  const r = .3, za = zE - .32; h.zij(0, d ? [[-2.38, 1.36], [za, 1.36], [za, 2.72], [za - .1, 2.9], [za - r, yr], [-2.1, yr], [-2.32, 2.86], [-2.38, 2.66]] : [[-2.38, 1.36], [za, 1.36], [za, yr], [-2.38, yr]], BAND); h.vak(-1, -2.38, 1.07, -1.0, 1.4, BAND); // window band; the driver looks out a bit lower
  vlakken(h, T, 0, a2 + .66, a2 + 2.3, 1.16, k, d);
  h.voor([[-1, .2], [1, .2], [1, top], [-1, top]].map(([x, v]) => [x * (h.uS + .02), v]), rood); // red frame around a big dark windscreen
  const x1 = W + .23; h.voor(d ? [[-.95, .88], [.95, .88], [1.08, .99], [x1, 1.06], [x1, 2.84], [x1 - .05, 3.0], [x1 - .19, 3.07], [-x1 + .19, 3.07], [-x1 + .05, 3.0], [-x1, 2.84], [-x1, 1.06], [-1.08, .99]] : [[-x1, .95], [x1, .95], [x1, 3.05], [-x1, 3.05]], BAND);
  h.voor(d === 2 ? rond(-x1 + .05, 1.16, x1 - .05, 2.56, .08) : [[-x1 + .05, 1.16], [x1 - .05, 1.16], [x1 - .05, 2.56], [-x1 + .05, 2.56]], d === 2 ? RUIT : DONKER); if (d) h.voor([[-1.0, 2.63], [1.0, 2.63], [1.0, 2.91], [-1.0, 2.91]], led(h, 'voor', -1.0, 2.63, 1.0, 2.91));
  if (d === 2) { h.voor([[-.93, .865], [.93, .865], [.93, .882], [-.93, .882]], ALU2); h.voor([[.93, .865], [1.07, .98], [1.07, 1.0], [.93, .885]], ALU2, true); h.voor([[-.2, .64], [.2, .64], [.26, .75], [-.26, .75]], RUB); pictos(h, .98, 1.02, 0); h.voor([[-.18, 3.17], [.18, 3.17], [.13, 3.27], [-.13, 3.27]], stof(0x7d0c10, S.lak)); }
  h.voor(rond(1.02, .46, 1.21, .92, d === 2 ? .07 : 0), D.LICHT.dag, true); h.voor(rond(1.045, .487, 1.185, .893, d === 2 ? .055 : 0), stof(0x0d0e10, S.ruit), true); if (d === 2) { h.voor(rondje(1.115, .8, .05), D.LICHT.dim, true); h.voor(rondje(1.115, .68, .045), stof(0x767c82, S.metaal), true); h.voor(rondje(1.115, .565, .04), D.LICHT.rechts, D.LICHT.links); } else if (d) h.voor([[1.06, .7], [1.17, .7], [1.17, .86], [1.06, .86]], D.LICHT.dim, true);
  deuren(T, d, h, .3, 2.45); ruiten(T, d, h, -1, [[-2.3, -1.06, 1.16, 2.62], ...verdeel(-.95, za - .1, 1.45)], 1.44, 2.62); ruiten(T, d, h, 1, tussen(T, -.86, za - .1, 1.5).filter((q) => q[0] > -.9), 1.44, 2.62); if (d) ledZij(h, .0, 2.3, 1.25, 2.5);
  if (d === 2) for (let z = 1.2; z < zE - .6; z += 1.45) h.vak(0, z, .3, z + .008, 1.34, NAAD);
  h.achter(kwart(-1.4, 1.36, 1.4, 1.7), lak(k.wit)); h.achter(kwart(-1.5, 1.7, 1.5, 2.9), BAND); achterkant(h, d, { paneel: [1.7, 3.16, 1.16, .2], raam: [1.8, 2.46, 1.04], scherm: [2.77, 3.03, -.58, .57, -.1], hoog: kwart(.8, 3.04, 1.0, 3.09), lamp: [[1.0, .7], [1.2, .55], [1.25, .57], [1.25, 1.32], [1.17, 1.35], [1.0, 1.02]], kern: [1.12, .95], naden: [[.79, 1.0], [.43, 1.2]] }); if (d === 2) { h.achter(kwart(-.6, 1.615, .6, 1.64), ALU2); h.achter([[.6, 1.615], [.73, 1.69], [.7, 1.69], [.58, 1.635]], ALU2, true); }
  zijlampen(T, h, d, .95, zE - 1, .43); bogen(T, d, h, V, .585, 1.08); dakkisten(V, h, T, d, [[-1.5, 1.1, .05, .78, 0xa9acae], [1.6, 4.1, .07, .88, 0x8f9396], [4.6, zE - 1.6, .06, .85, 0xa9acae]]);
  af(T, d, h, V, { wiel: 'alu', plaat: .46, plaatA: .6, dak: stof(0xcfd1d2, S.lak) }); if (d === 2) { for (const s of [-1, 1]) D.camera(V[0].b, s * 1.255, 2.62, -2.3, s); D.wisser(V[0].b, h, -.25, 1.0, .55, 1.2, .9); D.wisser(V[0].b, h, .5, 1.0, -.62, 1.13, .9); }
}

// ---------------------------------------------------------------- Irizar ie tram 12
const lijn = (t) => (v) => { let i = 1; while (i < t.length - 1 && t[i][0] < v) i++; const [a, b] = [t[i - 1], t[i]], f = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * f; };
function irizar(T, d, V) {
  const k = T.kleuren, zE = eind(T), rood = lak(k.rood), wit = lak(k.wit), zilver = lak(0xaeb2b6), licht = lak(0x3aa5d8);
  const hel = lijn([[.2, .1], [.45, .02], [.75, 0], [1.2, .08], [1.6, .17], [2.0, .3], [2.35, .47], [2.65, .68], [2.9, .92], [3.1, 1.12], [3.4, 1.3]]);
  const h = huid(T, d, { rv: .26, zS: -.95, boogV: .33, ra: .3, zE: zE - .55, boogA: .1, helV: hel, helA: lijn([[.3, .08], [.8, 0], [1.5, 0], [2.2, .08], [2.8, .24], [3.2, .4]]), y0: .24, yr: 3.12, Ry: .2, Rx: .22, kV: 2.4, kA: 1.2, kruin: d === 2 ? .09 : 0, yV: d === 2 ? [.45, .75, 1.2, 1.6, 2, 2.35, 2.65, 2.95] : [.75, 1.9, 2.75], yA: d === 2 ? [1, 2.2, 3] : d ? [2] : [], val: d === 2 ? .01 : 0, stap: [1.2, 1, .26][d], basis: BAND }), W = h.uH, top = h.v1, yr = h.yr;
  // side: white skirt and roof edge around one dark glass plane, thin light blue line, red at the front
  h.zij(0, [[-3, .2], [zE, .2], [zE, .62], [-3, .62]], wit); h.zij(0, [[-3, 2.97], [zE, 2.97], [zE, top], [-3, top]], wit); h.zij(0, [[-3, .2], [.72, .2], [.42, .62], [-3, .62]], rood); h.zij(0, [[-3, 2.97], [2.65, 2.97], [3.05, yr], [-3, yr]], rood); if (d === 2) { h.zij(0, [[-3, .32], [zE, .32], [zE, .36], [-3, .36]], licht); h.zij(0, [[-3, yr - .035], [zE, yr - .035], [zE, yr + .015], [-3, yr + .015]], licht); }
  const naZ = (t) => (v) => Math.min(h.uS, h.uZ(t(v), 1, v)), bin = lijn([[.24, -1.7], [.36, -2.0], [.5, -2.25], [.7, -2.38], [1.1, -2.34], [1.9, -2.1], [2.5, -1.75], [2.95, -1.3], [3.2, -.96], [3.4, -.95]]); // inner edge of the silver arch, seen from the side
  h.voor([[-2, .2], [2, .2], [2, top], [-2, top]].map(([x, v]) => [Math.sign(x) * (W + .02), v]), rood); if (d === 2) h.strip((v) => naZ(bin)(v) - .02, (v) => naZ(bin)(v) + .03, .3, yr, 16, licht); h.strip(() => W - .07, naZ(bin), h.y0, top, d === 2 ? 14 : 4, zilver);
  h.zij(0, [[-3, .2], [-.9, .2], [-1.3, .3], [-3, .3]], zilver); h.zij(0, [[-.98, yr + .015], [zE, yr + .015], [zE, top], [-.98, top]], lak(0xd5d7d8)); // arch goes on as roof edge and skirt edge
  // rear corner of the arch
  h.strip(() => h.uE + .12, () => h.uA + .08, h.y0, top, d === 2 ? 6 : 2, lak(0xd5d7d8));
  // front: red mask with a V, one tall windscreen with the display in its top, red cap above it
  const glasV = (v) => W - .09 - Math.max(0, v - 2.4) * .16; h.strip(() => 0, glasV, 1.24, 2.98, d === 2 ? 7 : 2, BAND); if (d) { h.voor([[-glasV(1.24), 1.24], [0, 1.16], [glasV(1.24), 1.24]], BAND); h.strip(() => 0, (v) => glasV(v) - .05, 1.28, 2.2, d === 2 ? 4 : 1, d === 2 ? RUIT : DONKER); h.voor([[-.86, 2.36], [.86, 2.36], [.86, 2.65], [-.86, 2.65]], led(h, 'voor', -.86, 2.36, .86, 2.65)); }
  if (d === 2) { const v = [[0, .66], [.45, .8], [W - .1, 1.12]]; for (let i = 1; i < v.length; i++) h.voor([v[i - 1], v[i], [v[i][0], v[i][1] + .012], [v[i - 1][0], v[i - 1][1] + .012]], stof(0x7e0b10, S.lak), true); h.voor([[-.13, .56], [.13, .56], [.12, .66], [-.12, .66]], RUB); pictos(h, W - .14, .78, d); for (const s of [1, -1]) h.voor(rondje(s * .52, 3.13, .055, 8), stof(0x111214)); h.voor([[-W + .1, .33], [W - .1, .33], [W - .25, .4], [-W + .25, .4]], stof(0x9d0d13, S.lak)); }
  for (const [i, v] of [1.07, .87, .68].entries()) { h.voor(rondje(W + .1, v, .062, d === 2 ? 12 : 6), stof(0x111315, S.ruit), true); const m = i === 1 ? D.LICHT.dim : null; if (d === 2) h.voor(rondje(W + .1, v, i === 1 ? .045 : .036), m ?? (i ? stof(0x8c9298, S.metaal) : D.LICHT.rechts), m ?? (i ? stof(0x8c9298, S.metaal) : D.LICHT.links)); else if (m) h.voor(rondje(W + .1, v, .05, 6), m, true); }
  deuren(T, d, h, .3, 2.55); const onder = (l) => l.map(([a, e]) => [a, e, .74, 1.32]); const hoekruit = (s, z1, v0, v1) => h.zij(s, [[z1, v0], [z1, v1], [bin(v1) + .13, v1], [bin((v0 + v1) / 2) + .11, (v0 + v1) / 2], [bin(v0) + .11, v0]], d === 2 ? GLAS : DONKER); hoekruit(-1, -1.42, 1.36, 2.35); ruiten(T, d, h, -1, [[-1.34, -.78, 1.36, 2.6], ...verdeel(-.68, zE - .62, 1.44, .07)], 1.38, 2.9); const rl = tussen(T, -.55, zE - .62, 1.5); hoekruit(1, -1.64, .85, 2.3); ruiten(T, d, h, 1, rl, 1.38, 2.9);
  if (d) { const vrij = (l) => l.filter(([a, e]) => T.assen.every((z) => e < z - .66 || a > z + .66)); if (d === 2) { ruiten(T, d, h, -1, onder(vrij(verdeel(-.68, zE - .62, 1.44, .07))), .74, 1.32); ruiten(T, d, h, 1, onder(vrij(rl)), .74, 1.32); } if (d === 2) h.vak(0, -.5, 1.345, zE - .6, 1.355, stof(0x55595d)); ledZij(h, .9, 2.42, 2.1, 2.62); }
  // the wheels are half hidden behind covers in the colours of the side
  for (const z of T.assen) { const n = d === 2 ? 14 : 5, ring = (r) => { const p = [[z + r, h.y0], ...Array.from({ length: n + 1 }, (_, i) => [z + Math.cos(Math.PI * i / n) * r, .5 + Math.sin(Math.PI * i / n) * r]), [z - r, h.y0]]; return p; }; if (d === 2) h.zij(0, ring(.6), RUB); h.zij(0, ring(.55), BAND); h.zij(0, [[z - .54, .2], [z + .54, .2], [z + .54, .56], [z - .54, .56]], z ? wit : (s) => (s ? rood : rood)); if (d === 2) h.zij(0, [[z - .54, .32], [z + .54, .32], [z + .54, .36], [z - .54, .36]], licht); if (d === 2) h.zij(0, Array.from({ length: 10 }, (_, i) => [z + Math.cos(i / 10 * 6.2832) * .075, .72 + Math.sin(i / 10 * 6.2832) * .075]), D.ALU); }
  vlakken(h, T, -1, T.assen[1] + .8, T.assen[1] + 2.3, 1.3, k, d); h.achter(kwart(-1.02, .2, 1.02, 1.75), rood); achterkant(h, d, { paneel: [1.7, 3.2, 1.0, .2], raam: [1.8, 2.62, .92], scherm: [2.7, 2.94, -.72, .5, -.7], lamp: [[1.1, .74], [1.26, .74], [1.26, 1.43], [1.1, 1.43]], rond: [1.18, [1.36, 1.17, .98, .81]], naden: [[.62, 1.0], [1.55, 1.0]] }); if (d === 2) zijlampen(T, h, d, 1.1, zE - 1, .5);
  dakkisten(V, h, T, d, [[.2, 3.2, .06, .85, 0xb4b7b9], [3.7, 6.6, .06, .85, 0xb4b7b9], [7.1, 8.4, .1, .8, 0x8f9396]]); af(T, d, h, V, { wiel: 'dop', X: 1.2, plaat: .38, plaatA: .5, dak: lak(0xdfe1e2) });
  if (d === 2) { for (const s of [-1, 1]) D.camera(V[0].b, s * 1.27, 2.42, -1.5, s); D.wisser(V[0].b, h, .72, 1.18, -.2, 1.34, .9); D.wisser(V[0].b, h, -.72, 1.18, .1, 1.24, .9); }
}

// ---------------------------------------------------------------- Volvo 7900 Electric
function volvo(T, d, V) {
  const k = T.kleuren, a2 = achteras(T), zE = eind(T), rood = lak(k.rood), licht = lak(0xe3e4e2), h = huid(T, d, { rv: .42, zS: -2.05, boogV: .12, ra: .25, boogA: .06, helV: (y) => (y < 1 ? .03 * (1 - y) : (y - 1) * .1), helA: (y) => (y < 1.2 ? 0 : (y - 1.2) * .07), y0: .28, Ry: .68, Rx: .3, kV: 1.5, kA: 1.3, yV: d === 2 ? [1, 1.9] : [], val: d === 2 ? .01 : 0, basis: licht }), W = h.uH, top = h.v1;
  h.zij(0, [[-3, .2], [.12, .2], [1.25, 1.31], [-3, 1.31]], rood); h.zij(0, [[-3, 2.6], [2.2, 2.6], [2.62, top], [-3, top]], rood); h.zij(0, [[-3, 1.31], [zE - .85, 1.31], [zE - .3, 1.58], [zE - .22, 2.6], [-3, 2.6]], BAND); vlakken(h, T, -1, a2 + .7, a2 + 2.3, 1.14, k, d);
  h.voor([[-2, .2], [2, .2], [2, top], [-2, top]].map(([x, v]) => [Math.sign(x) * (h.uS - .02), v]), rood); h.strip((v) => 0, (v) => W + .3 - Math.max(0, 1.25 - v) * .55, 1.0, 2.62, d === 2 ? 7 : 2, BAND); h.voor([[-.74, .7], [.74, .7], [W + .16, 1.0], [-W - .16, 1.0]], BAND); // windscreen that runs down in a dark V
  h.voor(d === 2 ? rond(-W - .2, 1.24, W + .2, 2.24, .07) : [[-W - .1, 1.24], [W + .1, 1.24], [W + .1, 2.24], [-W - .1, 2.24]], d === 2 ? RUIT : DONKER); if (d) h.voor([[-1.0, 2.3], [1.0, 2.3], [1.0, 2.57], [-1.0, 2.57]], led(h, 'voor', -1.0, 2.3, 1.0, 2.57));
  if (d === 2) { h.voor([[-.72, 2.88], [.72, 2.88], [.6, 3.06], [-.6, 3.06]], stof(0xb90d14, S.lak)); h.voor([[-.6, .915], [.6, .915], [.6, .925], [-.6, .925]], ALU2); for (const x of [.98, 1.12]) h.voor(rondje(x, .42, .048), stof(0x9c1217, S.lak), true); pictos(h, -W - .22, .8, 0); }
  h.voor([[.86, .6], [1.02, .56], [1.2, .98], [1.13, 1.04]], stof(0x141618, S.ruit), true); if (d === 2) { for (let i = 0; i < 5; i++) h.voor(rondje(1.145 - i * .042, .99 - i * .07, .018, 6), D.LICHT.dag, true); h.voor(rondje(.955, .64, .05), D.LICHT.dim, true); h.voor(rondje(1.06, .66, .036), D.LICHT.rechts, D.LICHT.links); } else if (d) h.voor(rondje(.98, .66, .07, 6), D.LICHT.dim, true);
  deuren(T, d, h, .32, 2.46); ruiten(T, d, h, -1, [[-2.1, -.95, 1.12, 2.42], ...verdeel(-.85, zE - 1.0, 1.5)], 1.38, 2.48); ruiten(T, d, h, 1, tussen(T, -.45, zE - .5, 1.6).filter((q) => q[0] > -.6), 1.38, 2.48); if (d) ledZij(h, .3, 2.24, 1.45, 2.43);
  h.achter(kwart(-1.45, 1.5, 1.45, 2.62), licht); achterkant(h, d, { paneel: [1.51, 2.7, 1.12, .1], raam: [1.6, 2.3, 1.04], scherm: [2.4, 2.65, -.54, .64, -.52], hoog: rondje(1.0, 2.92, .055, 8), lamp: [[1.12, .8], [1.22, .72], [1.28, .76], [1.28, 1.42], [1.22, 1.5], [1.12, 1.38]], rond: [1.2, [1.33, 1.17, 1.0, .86]], refl: [.98, .36, 1.1, .4], naden: [[.6, 1.1], [1.44, 1.1]] });
  zijlampen(T, h, d, 1.4, zE - 1, .45); bogen(T, d, h, V, .59, 1.12); dakkisten(V, h, T, d, [[-1.2, 1.8, .03, .8, 0x7f8386], [3.2, 6.4, .03, .85, 0x8f9396]]);
  af(T, d, h, V, { wiel: 'staal', plaat: .53, plaatA: .77, dak: stof(0xbfc1c1, S.lak) }); if (d === 2) { for (const s of [-1, 1]) D.camera(V[0].b, s * 1.265, 2.36, -2.0, s); D.wisser(V[0].b, h, .85, 1.12, .1, 1.32, .85); D.wisser(V[0].b, h, -.1, 1.02, -.8, 1.3, .85); }
}

// ---------------------------------------------------------------- neighbourhood buses: Volkswagen Crafter (photo of 6937) and Mercedes Sprinter, with a display box on the roof and a double glass door
function busje(T, d, V) {
  const k = T.kleuren, zE = eind(T), rood = lak(k.rood), wit = lak(k.wit), vw = T.stijl === 'crafter', grijs = stof(0x1d1f21), H = T.hoogte - .14, hel = lijn(vw ? [[.3, .05], [.62, 0], [1.0, .05], [1.1, .16], [1.29, .92], [1.7, 1.24], [2.12, 1.6], [2.32, 1.9], [2.6, 2.4]] : [[.3, .05], [.62, 0], [.95, .06], [1.08, .22], [1.26, .86], [1.7, 1.2], [2.14, 1.56], [2.34, 1.88], [2.6, 2.4]]);
  const h = huid(T, d, { rv: .3, zS: -.52, boogV: .09, ra: .12, boogA: .02, helV: hel, helA: (y) => (y < 1 ? 0 : (y - 1) * .05), y0: .27, yr: H - .24, Ry: .24, Rx: .24, kV: 1.4, kA: .6, yV: d === 2 ? [.62, 1.0, 1.1, 1.29, 1.5, 1.7, 1.9, 2.12, 2.32] : [1.05, 1.28, 2.12], val: d === 2 ? .075 : 0, yB: 1.15, basis: wit }), W = h.uH, top = h.v1, F = h.uS;
  h.zij(0, [[-2, .2], [.9, .2], [1.95, top], [-2, top]], rood); h.voor([[-F, .2], [F, .2], [F, top], [-F, top]], rood); h.zij(0, [[.36, .2], [zE, .2], [zE, .5], [.36, .5]], grijs); // red front, white behind the slanting line, dark sill
  h.voor([[-F, .2], [F, .2], [F, .62], [-F, .62]], grijs); h.zij(0, [[-1, .2], [-.4, .2], [-.4, .62], [-1, .62]], grijs); h.voor(vw ? [[-.62, .66], [.62, .66], [.7, 1.0], [-.7, 1.0]] : [[-.44, .62], [.44, .62], [.56, 1.0], [-.56, 1.0]], stof(0x101113, S.ruit)); if (d === 2) for (const v of vw ? [.74, .83, .92] : [.7, .77, .84, .91]) h.voor([[-.6, v], [.6, v], [.6, v + .014], [-.6, v + .014]], stof(vw ? 0x34373a : 0x74797d, S.metaal)); // grille without a badge
  h.voor(vw ? [[.66, .7], [W + .2, .76], [W + .24, 1.0], [.72, 1.0]] : [[.6, .7], [.9, .68], [W + .26, .84], [W + .24, 1.03], [.66, .98]], stof(0x16181a, S.ruit), true); h.voor([[.71, .78], [.84, .79], [.84, .94], [.73, .94]], D.LICHT.dim, true); h.voor([[.72, .96], [W + .2, .965], [W + .2, .985], [.72, .98]], D.LICHT.dag, true); if (d === 2) { h.voor([[W + .14, .82], [W + .2, .83], [W + .2, .94], [W + .14, .94]], D.LICHT.rechts, D.LICHT.links); h.voor(rondje(W, .44, .05), stof(0x6d7276, S.metaal), true); h.voor([[-.5, .36], [.5, .36], [.5, .39], [-.5, .39]], NAAD); }
  h.strip(() => 0, (v) => F - .2 - (v - 1.3) * .1, 1.31, 2.1, d === 2 ? 5 : 1, BAND); h.strip(() => 0, (v) => F - .26 - (v - 1.3) * .1, 1.36, 2.05, d === 2 ? 5 : 1, d === 2 ? RUIT : DONKER);
  for (const s of [1, -1]) { h.zij(s, [[.1, 1.27], [1.26, 1.27], [1.28, 2.1], [.86, 2.1], [.42, 1.66]], BAND); h.zij(s, [[.2, 1.31], [1.2, 1.31], [1.22, 2.05], [.9, 2.05], [.48, 1.64]], d === 2 ? GLAS : DONKER); const a = s > 0 ? T.deuren[0].z + .72 : 1.5; h.vak(s, a, 1.22, zE - .1, 2.16, BAND, d === 2 ? .06 : 0); ruiten(T, d, h, s, verdeel(a + .04, zE - .15, 1.15), 1.27, 2.11); if (d === 2) { for (const z of [1.33, ...(s < 0 ? [2.75] : [])]) h.vak(s, z, .5, z + .008, 2.2, NAAD); h.vak(s, 1.08, 1.12, 1.24, 1.16, grijs); } }
  if (d) deuren(T, d, h, .3, 2.24); h.achter([[-.8, 1.24], [.8, 1.24], [.78, 2.12], [-.78, 2.12]], d === 2 ? GLAS : DONKER); h.achter([[W - .02, .85], [W + .1, .85], [W + .1, 1.45], [W - .02, 1.45]], D.LICHT.achter, true); if (d === 2) { h.achter([[W - .02, 1.2], [W + .1, 1.2], [W + .1, 1.32], [W - .02, 1.32]], D.LICHT.rem, true); h.achter([[W - .02, .98], [W + .1, .98], [W + .1, 1.1], [W - .02, 1.1]], D.LICHT.rechts, D.LICHT.links); h.achter([[-.005, .55], [.005, .55], [.005, 2.4], [-.005, 2.4]], NAAD); } h.achter([[-1, .2], [1, .2], [1, .5], [-1, .5]], grijs);
  bogen(T, d, h, V, .42, .8, grijs); af(T, d, h, V, { wiel: 'staal', X: T.breedte / 2 - .1, plaat: .5, plaatA: .62, dak: wit });
  const b = V[0].b, zk = h.voorZ(2.3, 0) - .02, y0 = 2.3, y1 = T.hoogte + .02, x = .72, kast = (r, m, z, uv) => b.vlak([x - r, y0 + r, z], [-x + r, y0 + r, z], [-x + r, y1 - r, z], [x - r, y1 - r, z], m, uv); const zkant = [[y0, zk], [y1, zk], [y1, zk + .7], [H - .01, zk + .75]]; for (const s of [1, -1]) b.vlak(...(s > 0 ? zkant.slice().reverse() : zkant).map(([y, z]) => [s * x, y, z]), wit); b.vlak([-x, y1, zk + .7], [x, y1, zk + .7], [x, y1, zk], [-x, y1, zk], wit); b.vlak([-x, H - .01, zk + .75], [x, H - .01, zk + .75], [x, y1, zk + .7], [-x, y1, zk + .7], wit); // display box above the windscreen
  kast(.03, stof(0x0a0a0b, S.ruit), zk - .012); kast(.075, stof(0x0b0a08, S.led), zk - .016, [[0, 1], [1, 1], [1, 0], [0, 0]].map(([p, q]) => [(LED.voor[0] + LED.voor[2] * p) / LED.w * 255, (LED.voor[1] + LED.voor[3] * q) / LED.h * 255]));
  for (const s of [-1, 1]) { const X = s * (T.breedte / 2 + .13); b.kist(X, 1.3, .22, .19, .31, .12, D.ZWART); b.kist(X - s * .1, 1.3, .26, .2, .08, .1, D.ZWART); if (d === 2) b.vlak([X - .08, 1.32, .282], [X + .08, 1.32, .282], [X + .08, 1.59, .282], [X - .08, 1.59, .282], stof(0x9fb2bf, S.ruit)); }
}
const STIJL = { citea, yutong, irizar, volvo, sprinter: busje, crafter: busje };
