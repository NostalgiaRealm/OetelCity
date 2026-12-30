// Paving: what every street, pavement, parking place and cycle path is made of (BGT), in the colour the aerial photos show, with the pattern along the street; and the kerbs.
// MEASURED: outline, function, material (BGT), colour (aerial photos), chequered islands (8 cm photo). SEEN on photos: patterns and sizes of the stones. INVENTED: nothing but the wear.
// For the browser (src/world/straat/): bin.hoek = direction of the pattern, 256 x 256 cells of 0.5 m per chunk, row 0 = north, value * PI / 255 = angle from east towards SOUTH.
import fs from 'node:fs';
import { loadAerial, MIN, RES, R, N } from '../lib/ground.mjs';
import { fillPoly, bbox, ringArea, open } from '../lib/geo.mjs';
import { leg } from './straat/leg.mjs';
import { M, soort, gemeten, roodheid, kleur, PATROON } from './straat/bestrating.mjs';
import { STAD } from '../stad/tegels.mjs';
import { L as LL, SURFACE as S_ } from '../../src/world/format.js';

/** The road paint measured in the 8 cm photos (straat/verf.mjs), or null. */
export const verfVan = (OFF) => { const f = `${STAD}/straat/verf/${Math.round(OFF.x / 1024)}_${Math.round(OFF.y / 1024)}.json`; return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null; };
const lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], centrum = (x, y) => Math.hypot(x - 120, y + 60) < 640; // the old town
/** What lies on a polygon of the bake, by g: {m, fn}. */
export const LIGT = new Map();

async function grond({ gp, bgt, L, OFF }) {
  const foto = [await loadAerial('a').catch(() => null), await loadAerial('s').catch(() => null)].filter(Boolean), obj = new Map(), verf = verfVan(OFF), dam = new Set(verf?.dam ?? []), W = [], cel = new Map(), n = {};
  for (const l of ['wegdeel', 'ondersteunendwegdeel']) for (const o of bgt(l)) obj.set(o.id, o.p);
  // red asphalt has parked cars and shadows on it, so the middle colour of the street says little: a street of which the 8 cm photo shows two fifths as red is red from end to end
  const vlek = new Uint8Array(N * N); for (const r of verf?.rood ?? []) fillPoly(R, r.map((q) => { const l = []; for (let i = 0; i < q.length; i += 2) l.push([q[i] / 100, q[i + 1] / 100]); return l; }), (o) => { vlek[o] = 1; });
  const roodDeel = (p) => { let k = 0, r = 0; fillPoly(R, p, (o) => { k++; r += vlek[o]; }); return k > 120 ? r / k : 0; };
  for (const g of gp) {
    if (g.kind !== 'weg' && g.kind !== 'berm') continue; const id = String(g.id ?? '').split('/')[0], p = obj.get(id); if (!p || p.fysiek_voorkomen === 'groenvoorziening' || p.fysiek_voorkomen === 'onverhard' && g.kind === 'berm') continue;
    const b = bbox(g.p[0]), x = (b[0] + b[2]) / 2 + OFF.x, y = (b[1] + b[3]) / 2 + OFF.y, { m: m0 } = soort(g.kind, p, { centrum: centrum(x, y) }), k = foto.map((f) => gemeten(f, g.p)).filter(Boolean); let m = m0, c = k.length ? [0, 1, 2].map((i) => k.reduce((s, v) => s + v[i], 0) / k.length) : null;
    const rd = c ? k.reduce((s, v) => s + roodheid(v), 0) / k.length : 0; if (m === 'asfalt' && c) { if (rd > (/fietspad/.test(p.functie) ? .075 : .1) || (/rijbaan lokale|OV-baan/.test(p.functie) && roodDeel(g.p) > .4)) m = 'rood'; else if (/fietspad|voetpad/.test(p.functie) && lum(c) > 172) m = 'beton'; } if (dam.has(id)) m = 'dambord';
    W.push({ g, m, c, x, y, a: Math.abs(ringArea(open(g.p[0]))), fn: p.functie });
  }
  // neighbours of the same material share half of their colour: a shadow or a parked car must not make a patchwork
  for (const w of W) if (w.c) { const q = `${w.m},${Math.floor(w.x / 64)},${Math.floor(w.y / 64)}`; if (!cel.has(q)) cel.set(q, [0, 0, 0, 0]); const e = cel.get(q), a = Math.min(400, w.a); for (let i = 0; i < 3; i++) e[i] += w.c[i] * a; e[3] += a; }
  for (const w of W) {
    const s = [0, 0, 0, 0]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const e = cel.get(`${w.m},${Math.floor(w.x / 64) + i},${Math.floor(w.y / 64) + j}`); if (e) for (let q = 0; q < 4; q++) s[q] += e[q]; }
    const buur = s[3] > 60 ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : null, own = w.c && w.a > 12 ? Math.min(.6, w.a / 250) : 0, c = buur ? (own ? w.c.map((v, i) => v * own + buur[i] * (1 - own)) : buur) : w.c;
    w.g.c = w.m === 'dambord' ? [w.g.c[0], L.DAMBORD, [122, 121, 117], 0] : [w.g.c[0], L[M[w.m].l], kleur(w.m, c).map(Math.round), 0]; LIGT.set(w.g, { m: w.m, fn: w.fn }); n[w.m] = (n[w.m] ?? 0) + 1;
  }
  return JSON.stringify(n);
}

/** Direction (angle in radians, east = 0, towards north) in which a polygon runs, on a grid of 2 m: long edges near a place count most. */
function loop(p) {
  const E = []; for (const r of p) { const o = open(r); o.forEach((a, i) => { const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > .15) { const h = 2 * Math.atan2(b[1] - a[1], b[0] - a[0]); E.push([a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, l, Math.cos(h), Math.sin(h)]); } }); }
  const H = new Float64Array(180); for (const e of E) { const d = Math.round(Math.atan2(e[6], e[5]) * 90 / Math.PI + 180) % 180; for (let k = -3; k < 4; k++) H[(d + k + 180) % 180] += e[4] * (4 - Math.abs(k)); } let top = 0; for (let k = 1; k < 180; k++) if (H[k] > H[top]) top = k; let c = 0, s = 0; for (const e of E) { const d = Math.atan2(e[6], e[5]) * 90 / Math.PI, v = Math.abs(((d - top) % 180 + 270) % 180 - 90); if (v < 5) { c += e[5] * e[4]; s += e[6] * e[4]; } } const hoofd = Math.atan2(s, c) / 2;
  const tot = E.reduce((q, e) => q + e[4], 0), recht = E.reduce((q, e) => { const v = Math.abs(((Math.atan2(e[6], e[5]) / 2 - hoofd) % (Math.PI / 2) + Math.PI * .75) % (Math.PI / 2) - Math.PI / 4); return q + (v < .1 ? e[4] : 0); }, 0) / tot; if (recht > .8 || E.length > 900) return () => hoofd; // straight, or a square
  const G = new Map(), stap = Math.PI / 36; return (x, y) => { const i = Math.round(x / 2), j = Math.round(y / 2), q = i * 8192 + j; let v = G.get(q); if (v !== undefined) return v; let cc = 0, ss = 0; const X = i * 2, Y = j * 2; for (const e of E) { const u = Math.max(0, Math.min(e[4], (X - e[0]) * e[2] + (Y - e[1]) * e[3])), d = Math.hypot(e[0] + e[2] * u - X, e[1] + e[3] * u - Y), w = Math.exp(-d / 2.2) * Math.min(6, e[4] + .5); cc += e[5] * w; ss += e[6] * w; } v = hoofd + Math.round((Math.atan2(ss, cc) / 2 - hoofd) / stap) * stap; G.set(q, v); return v; };
}

const KERB = [150, 146, 138];
function bouw(ctx) {
  const { gp, chunks } = ctx, P = PATROON(), hoek = new Uint8Array(N * N), vol = new Uint8Array(N * N);
  for (const g of gp) { if (!g.vis || (!P.has(g.c[1]) && g.c[1] !== LL.DAMBORD)) continue; const f = loop(g.p); fillPoly(R, g.p, (o) => { const x = MIN + (o % N + .5) * RES, y = MIN + (Math.floor(o / N) + .5) * RES, a = -f(x, y); hoek[o] = Math.round(((a % Math.PI + Math.PI) % Math.PI) / Math.PI * 255) % 255; vol[o] = 1; }); }
  for (let k = 0; k < 2; k++) { const v2 = vol.slice(); for (let o = N; o < N * N - N; o++) if (!vol[o]) for (const d of [1, -1, N, -N]) if (vol[o + d]) { hoek[o] = hoek[o + d]; v2[o] = 1; break; } vol.set(v2); }
  for (const r of chunks) for (const c of r) { const i0 = Math.round((c.cx - 64 - MIN) / RES), j0 = Math.round((c.cy + 64 - MIN) / RES), d = new Uint8Array(65536); let any = 0; for (let j = 0; j < 256; j++) { const o = (j0 - 1 - j) * N + i0; for (let i = 0; i < 256; i++) { d[j * 256 + i] = hoek[o + i]; any |= vol[o + i]; } } if (any) c.bin.hoek = { t: 'u8', c: 1, d }; }
  // the kerb strips of the bake go, better ones come
  for (const r of chunks) for (const c of r) { const m = c.ground, weg = (i) => m.pos[i * 4 + 3] === LL.CONCRETE && m.col[i * 4] === KERB[0] && m.col[i * 4 + 1] === KERB[1] && m.col[i * 4 + 2] === KERB[2], out = []; for (let k = 0; k < m.idx.length; k += 3) if (!(weg(m.idx[k]) && weg(m.idx[k + 1]) && weg(m.idx[k + 2]))) out.push(m.idx[k], m.idx[k + 1], m.idx[k + 2]); m.idx = out; }
  return banden(ctx);
}

/** Kerbs: a stone of 13 cm with its dark side to the road; along cycle paths a narrow flush stone. */
function banden({ gp, H, ch, surf, bld, at, OFF, inside }) {
  const fnR = new Uint8Array(N * N); let n = 0; for (const g of gp) if (g.level === 0) { const w = LIGT.get(g), f = w?.fn ?? '', k = /fietspad/.test(f) ? 3 : /parkeer/.test(f) ? 2 : /inrit/.test(f) ? 5 : /rijbaan|OV-baan/.test(f) ? 1 : /voetpad|voetgangers|woonerf|eiland/.test(f) ? 4 : g.c[0] === S_.PAVEMENT ? 4 : 0; fillPoly(R, g.p, (o) => { fnR[o] = k; }); }
  const strook = (l, r0, r1, dz, laag, kl, sg) => { // a strip beside a line, from r0 to r1 metres to the outside
    const nrm = l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], d1 = i ? norm(a, p) : null, d2 = i < l.length - 1 ? norm(p, b) : null, m = d1 && d2 ? [d1[0] + d2[0], d1[1] + d2[1]] : d1 ?? d2, q = Math.hypot(...m) || 1, t = [m[0] / q, m[1] / q], k = d1 ? Math.max(.6, t[0] * d1[0] + t[1] * d1[1]) : 1; return [t[1] * sg / k, -t[0] * sg / k]; });
    for (let i = 0; i + 1 < l.length; i++) for (const [a, b, na, nb] of stukken(l[i], l[i + 1], nrm[i], nrm[i + 1])) { const v = [[a, na, r0], [b, nb, r0], [b, nb, r1], [a, na, r1]].map(([p, d, r]) => [p[0] + d[0] * r, p[1] + d[1] * r]); if (!inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) continue; n += leg(sg > 0 ? [v[0], v[3], v[2], v[1]] : v, H, dz, (q, x, y) => ch(x, y).ground.poly(q, laag, kl)); }
  };
  const stukken = (a, b, na, nb) => { const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 40)), f = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; return Array.from({ length: k }, (_, i) => [f(a, b, i / k), f(a, b, (i + 1) / k), f(na, nb, i / k), f(na, nb, (i + 1) / k)]); }; // at most 40 m, so that a piece fits in its chunk
  const norm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (const g of gp) { if (g.level !== 0 || !LIGT.has(g)) continue; const w = LIGT.get(g), wie = /fietspad/.test(w.fn) ? 3 : /parkeer/.test(w.fn) ? 2 : /rijbaan|OV-baan/.test(w.fn) ? 1 : /inrit/.test(w.fn) ? 5 : 0; if (!wie) continue;
    for (const r of g.p) { const o = open(r), sg = (ringArea(o) > 0 ? 1 : -1) * (r === g.p[0] ? 1 : -1), T = o.map((a, i) => { const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .05) return -1; const nx = (b[1] - a[1]) / l * sg, ny = -(b[0] - a[0]) / l * sg; let t = 0, best = {}; for (const f of l > 3 ? [.2, .5, .8] : [.5]) { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, k = at(x + nx * .55, y + ny * .55); const u = k < 0 || bld[k] ? 0 : fnR[k], z = wie === 1 || wie === 2 ? (u === 4 ? 1 : wie === 1 && u === 3 ? 2 : wie === 1 && u === 5 ? 3 : 0) : wie === 3 ? (u === 4 || u === 0 && k >= 0 && !bld[k] && surf[k] ? 2 : 0) : u === 4 ? 2 : 0; best[z] = (best[z] ?? 0) + 1; } t = +Object.entries(best).sort((p, q) => q[1] - p[1])[0][0]; return t; });
      for (let i = 1; i < T.length + 1; i++) { const k = i % T.length; if (T[k] === -1) T[k] = T[(k - 1 + T.length) % T.length]; }
      let s = T.findIndex((t, i) => t !== T[(i - 1 + T.length) % T.length]); const rond = s < 0; if (rond) s = 0; for (let i = 0; i < T.length;) { const t = T[(s + i) % T.length]; let j = i; while (j < T.length && T[(s + j) % T.length] === t) j++; if (t > 0) { let l = []; for (let q = i; q <= j; q++) l.push(o[(s + q) % o.length]); l = dun(l, .035); if (l.length > 1 && l.reduce((q, p, z) => q + (z ? Math.hypot(p[0] - l[z - 1][0], p[1] - l[z - 1][1]) : 0), 0) > .5) { const oud = centrum(l[0][0] + OFF.x, l[0][1] + OFF.y);
          if (t === 1) { strook(l, -.06, 0, .016, LL.BAND, [70, 68, 65], sg); strook(l, 0, oud ? .16 : .13, .018, LL.BAND, oud ? [132, 133, 134] : [164, 160, 152], sg); } else if (t === 2) strook(l, -.02, .09, .016, LL.BAND, [146, 143, 136], sg); else strook(l, 0, .42, .016, LL.BAND, [158, 154, 146], sg); } } i = j; } } }
  return `${n} triangles of kerb`;
}
/** Fewer points in a line, at most tol metres beside it. */
export const dun = (l, tol) => { if (l.length < 3) return l; const a = l[0], b = l.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, k = 0; for (let i = 1; i < l.length - 1; i++) { const d = L > 1e-6 ? Math.abs((l[i][0] - a[0]) * (b[1] - a[1]) - (l[i][1] - a[1]) * (b[0] - a[0])) / L : Math.hypot(l[i][0] - a[0], l[i][1] - a[1]); if (d > m) { m = d; k = i; } } return m < tol ? [a, b] : [...dun(l.slice(0, k + 1), tol).slice(0, -1), ...dun(l.slice(k), tol)]; };
export default { naam: 'straat-vlak', volgorde: 5, grond, bouw };
