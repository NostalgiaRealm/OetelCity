// The way of every bus between two stops, in world metres, as few points as possible (see src/transit/pad.js). The timetable gives a coarse line; route.mjs finds the roads (OpenStreetMap),
// baan.mjs the lane on the measured carriageway (BGT) and the bends that a long bus can take. Far outside the city the coarse line stays. Also the short moves at the end of a line (`keer`).
import { gelijk, glad, koers, weinig, schoon, lengte } from './glad.mjs';
import { hoogte } from './hoogte.mjs';
import { buiten } from './verzamel.mjs';
import { Net } from './net.mjs';
import { zetWegen } from './vlak.mjs';
import { routes, standplaatsen } from './route.mjs';
import { kerb, baan, ruw } from './baan.mjs';
import { KEER, WACHT } from './correcties.mjs';

const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
/** Height of the road along a line of points (about 1 m apart). The ground model (DTM) shows a deck where the bus drives under it and the ditch where the bus drives over it, so both that and the surface model (DSM) are only candidates:
 *  chosen is the cheapest chain of heights that a road can have (at most 8 % steep), with straight pieces across what fits neither. A straight piece may lie below the ground model (an underpass), not float above it, unless OpenStreetMap has a bridge there (b > 0). */
function hoogtes(p, b) {
  const D = [0]; for (let i = 1; i < p.length; i++) D.push(D[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  if (D.at(-1) > p.length * 2.5) { const q = [], c = [], nr = []; for (let i = 0; i < p.length; i++) { nr.push(q.length); q.push(p[i]); c.push(b[i]); if (i + 1 < p.length) for (let L = D[i + 1] - D[i], k = 1, m = Math.floor(L); k < m; k++) { q.push([p[i][0] + (p[i + 1][0] - p[i][0]) * k / m, p[i][1] + (p[i + 1][1] - p[i][1]) * k / m]); c.push(Math.min(b[i], b[i + 1])); } } const h = hoogtes(q, c); return nr.map((k) => h[k]); } // the coarse part outside the city has a point every 12 m
  const n = p.length, m = Math.max(2, Math.ceil(n / 2)), at = Array.from({ length: m }, (_, i) => Math.min(n - 1, i * 2)), S = [0]; for (let i = 1; i < m; i++) S.push(S[i - 1] + Math.hypot(p[at[i]][0] - p[at[i - 1]][0], p[at[i]][1] - p[at[i - 1]][1]));
  const G = at.map((i) => b[i] > 0 ? NaN : hoogte(p[i][0], p[i][1])), zweeft = (i, j, a, c) => { let t = 0; for (let k = i + 1; k < j; k++) if (G[k] < a + (c - a) * (S[k] - S[i]) / (S[j] - S[i]) - .5) t += S[k] - S[k - 1]; return t * .15; };
  const K = at.map((i) => { const l = [], c = [], g = hoogte(p[i][0], p[i][1]), brug = b[i] > 0; for (let k = Math.max(0, i - 5); k <= Math.min(n - 1, i + 5); k++) { const v = hoogte(p[k][0], p[k][1], 'dsm_05m'); if (v === v) l.push(v); } const d = l.length ? med(l) : NaN; if (g === g) c.push({ h: g, c: brug && d > g + .4 ? .3 : 0 }); if (d === d && !(Math.abs(d - g) < .4)) c.push({ h: d, c: brug ? 0 : .3 }); return c; });
  let best = null; for (let j = 0; j < m; j++) for (const q of K[j]) { q.t = q.c + S[j] * .08; q.p = null; for (let i = j - 1; i >= 0 && S[j] - S[i] < 170; i--) for (const r of K[i]) { const d = S[j] - S[i], dh = Math.abs(q.h - r.h), t = r.t + q.c + 3 * Math.max(0, dh - .08 * d - .04) + (i < j - 1 ? .2 + d * .06 : 0); if (t < q.t) { const e = t + (i < j - 1 ? zweeft(i, j, r.h, q.h) : 0); if (e < q.t) { q.t = e; q.p = r; } } } q.j = j; const e = q.t + (S[m - 1] - S[j]) * .08; if (!best || e < best.e) best = { e, q }; }
  if (!best) return new Array(n).fill(4); const L = []; for (let q = best.q; q; q = q.p) L.unshift(q); const h = new Array(n); let k = 0; for (let i = 0; i < n; i++) { while (k < L.length - 2 && at[L[k + 1].j] < i) k++; const A = L[k], B = L[Math.min(L.length - 1, k + 1)], u = at[B.j] > at[A.j] ? Math.max(0, Math.min(1, (i - at[A.j]) / (at[B.j] - at[A.j]))) : 0; h[i] = A.h + (B.h - A.h) * u; }
  const o = h.slice(); for (let i = 0; i < n; i++) { let t = 0, c = 0; for (let q = Math.max(0, i - 4); q <= Math.min(n - 1, i + 4); q++) { t += h[q]; c++; } o[i] = t / c; } return o;
}
/** Kind of bus that decides how much room a line needs in bends: distance between the axles (m) and, for an articulated bus, the hinge and the axle behind it. */
const maat = (nr) => { const l = [...nr]; return l.every((n) => /^2(3|4|5|6)\d$/.test(n)) ? { B: 3.66 } : l.includes('6') ? { B: 6.35, trailer: [7.95, 4.3] } : l.some((n) => /^5\d\d$/.test(n)) ? { B: 7.4 } : { B: 6.5 }; };

export async function maakPaden(legs, { u, halte, hix, say }) {
  const net = new Net(), paths = [], van = new Array(legs.length).fill(65535), slecht = []; zetWegen(net.middens()); let km = 0; const { out, van: vo } = routes(legs, { u, halte, hix, net, say }), S = standplaatsen(out, kerb);
  const put = (p, H, v, b) => { const o = p.map((q) => buiten(q[0], q[1]) > 150), h = hoogtes(p, b), idx = weinig(p, H, { tol: .04, hoek: .02, h, vast: (q) => o[q] !== o[q - 1] || v[q] !== v[q - 1] }); km += lengte(p) / 1000; paths.push(idx.map((q) => ({ x: p[q][0], z: -p[q][1], a: H[q], v: v[q], h: h[q] }))); return paths.length - 1; };
  for (const o of process.env.OV_KEER ? [] : out) { // OV_KEER=1: only the moves, to try them
    const A = S.get(o.a), B = S.get(o.b), buitenV = lengte(o.raw) > 1500 ? 80 : 50; let p, v, b;
    if (o.r) { const q = baan(o, net, o.A2 ?? A, o.B2 ?? B, maat(o.nr)); if (q.fout > .3 || q.R < 7) slecht.push([q.fout, q.R, o]); const voor = o.voor ? ruw(o.voor).slice(0, -1) : [], na = o.na ? ruw(o.na).slice(1) : []; p = [...voor, ...q.p, ...na]; v = [...voor.map(() => buitenV), ...q.v, ...na.map(() => buitenV)]; b = [...voor.map(() => 0), ...q.b, ...na.map(() => 0)];
      if (o.voor || o.na) { const n = p.length, at = [voor.length, voor.length + q.p.length - 1].filter((_, i) => i ? o.na : o.voor); p = verbind(p, at); if (p.length !== n) throw new Error('join'); } }
    else { p = ruw(o.raw); v = p.map(() => buitenV); b = p.map(() => 0); }
    o.pad = put(p, koers(p, o.r && !o.voor ? A.a : null, o.r && !o.na ? B.a : null), v.map((s) => Math.min(100, Math.round(s))), b);
  }
  vo.forEach((o, i) => { if (o >= 0) van[i] = out[o].pad ?? 65535; });
  // moves at the end of a line: from the stop where the bus arrives to the one where it leaves, or to a place to wait
  const keer = {}, plek = (id) => WACHT[id] ? { ...WACHT[id], a: WACHT[id].r * Math.PI / 180, ok: true, recht: 8, ruim: true } : S.get(id); for (const [x, y, via = []] of KEER) { const A = plek(x), B = plek(y); if (!A || !B) { say(`move ${x} > ${y}: no such stop`); continue; } const Q = schoon([[A.x, A.y], ...via, [B.x, B.y]]), r = [2.8, 5, 14].reduce((f, los) => f ?? net.weg({ x: A.x, y: A.y, a: A.a }, { x: B.x, y: B.y, a: B.a }, Q, [], 90, los), null); if (!r) { say(`move ${x} > ${y}: no road`); continue; } const q = baan({ P: net.punten(r) }, net, A, B, { B: 6.5 }); keer[`${x}>${y}`] = put(q.p, koers(q.p, A.a, B.a), q.v.map((s) => Math.min(25, s)), q.b); if (q.fout > .5 || q.R < 6) slecht.push([q.fout, q.R, { a: x, b: y, nr: ['move'] }]); }
  for (const [id, k] of S) { const h = halte[hix.get(id)]; h.kx = +(k.kx ?? k.x).toFixed(2); h.kz = +(-(k.ky ?? k.y)).toFixed(2); h.kr = +((k.a * 180 / Math.PI + 360) % 360).toFixed(1); }
  const nm = (id) => { const h = halte[hix.get(id)]; return h ? `${h.n}${h.p ? ' ' + h.p : ''} (${id.slice(-4)})` : id; }; for (const [f, R, o] of slecht.sort((a, b) => b[0] - a[0]).slice(0, 12)) say(`  tight: ${[...o.nr].slice(0, 4)} ${nm(o.a)} > ${nm(o.b)}: wheel ${f.toFixed(1)} m beside the road, bend ${R.toFixed(0)} m`);
  say(`paths ${paths.length}, ${Object.keys(keer).length} moves, ${km.toFixed(0)} km, points ${paths.reduce((s, p) => s + p.length, 0)}, tight places ${slecht.length}, a wheel more than 1 m beside the road in ${slecht.filter((q) => q[0] > 1).length}`); return { van, paths, keer, ...pak(paths, { keer }) };
}
/** Smooths the joins between the measured part and the coarse part outside the city. */
function verbind(p, at) { for (const k of at) { const a = Math.max(0, k - 8), b = Math.min(p.length - 1, k + 8), s = p.slice(a, b + 1), L = lengte(s); let l = 0; const g = gelijk(s, L / (s.length - 1)), q = glad(g, { stijf: 400, veer: 4000, w: () => .3 }); for (let i = 1; i < s.length - 1; i++) { l = i / (s.length - 1); p[a + i] = q[Math.min(q.length - 1, Math.round(l * (q.length - 1)))]; } } return p; }
/** The file: per path the number of points and the first point (cm), then all points as differences. */
export function pak(paths, meta = {}) {
  const N = [], O = [], D = [], A = [], V = [], H = [];
  for (const p of paths) { N.push(p.length); let x = Math.round(p[0].x * 100), z = Math.round(p[0].z * 100); O.push(x, z); p.forEach((q, i) => { const X = Math.round(q.x * 100), Z = Math.round(q.z * 100); if (Math.abs(X - x) > 32767 || Math.abs(Z - z) > 32767) throw new Error('step too long'); if (i) D.push(X - x, Z - z); x = X; z = Z; A.push(Math.round(q.a / (2 * Math.PI) * 65536) & 65535); V.push(q.v); H.push(Math.round(q.h * 10)); }); }
  return { meta: { v: 1, paden: paths.length, ...meta }, streams: { pn: { t: 'u16', d: N }, po: { t: 'i32', c: 2, d: O }, pd: { t: 'i16', c: 2, d: D }, pa: { t: 'u16', d: A }, pv: { t: 'u8', d: V }, ph: { t: 'i16', d: H } } };
}
