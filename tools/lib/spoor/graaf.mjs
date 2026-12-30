// Builds the track graph of the city from ProRail's design geometry (Spoorgeometrie: every track as straights, arcs and transition curves with height and cant, 1 cm).
// All ends of the elements meet within 2 cm, so the network needs no guessing: where more than two tracks meet there is a switch or a crossing.
// Measured (ProRail): everything here. Derived: normal running direction (from the signals), platform and board positions projected on the tracks.
import { prorail, extra, ahnAt } from './bron.mjs';
import { at, onElement, reversed, project } from './lijn.mjs';
import { verleng } from './register.mjs';
const P2 = Math.PI / 2, r3 = (v) => Math.round(v * 1000) / 1000, r6 = (v) => Math.round(v * 1e6) / 1e6, r9 = (v) => Math.round(v * 1e9) / 1e9;

/** Stretches of track as ProRail keeps them ("sigmatraject"): plan, height and cant on the same distance m. */
function trajects() {
  const T = new Map(), G = (p) => { const k = p.SIGMATRAJECT_GUID; if (!T.has(k)) T.set(k, { n: null, h: [], v: [], k: [] }); return T.get(k); };
  for (const [n, k] of [[11, 'h'], [12, 'v'], [13, 'k']]) for (const f of extra(`Spoorgeometrie_${n}`)) { const t = G(f.p); t.n ??= f.p.REF_FUNC_SPOORTAK_NAAM_LANG; t[k].push(f); }
  for (const t of T.values()) for (const k of 'hvk') t[k].sort((a, b) => a.p.M_SIGMATRAJECT_BEGIN - b.p.M_SIGMATRAJECT_BEGIN);
  return [...T.values()].filter((t) => t.h.length);
}
export function bouwGraaf() {
  // ---- elements with their two ends
  const E = [], sw = new Map(prorail('Geleidingssysteem_28').concat(extra('zuid-Geleidingssysteem_28'), prorail('Geleidingssysteem_29')).map((f) => [f.p.PUIC, f]));
  for (const t of trajects()) for (const f of t.h) {
    const p = f.p, m0 = p.M_SIGMATRAJECT_BEGIN, L = p.M_SIGMATRAJECT_EIND - m0, l = f.lines[0]; if (L < 1e-3) continue;
    const c = (R, rot) => R ? (rot === 'CW' ? 1 : -1) / R : 0, h = P2 - p.ARGUMENT_BEGIN; // RD angle (counter-clockwise from east) to compass
    E.push({ t, m0, L, el: [0, l[0][0], -l[0][1], h, L, c(p.STRAAL_BEGIN, p.ROTATIE_BEGIN), c(p.STRAAL_EIND, p.ROTATIE_EIND)], A: l[0], B: l.at(-1), n: p.REF_FUNC_SPOORTAK_NAAM_LANG, sw: p.REF_WISSEL_KRUISING_PUIC, leg: p.KANTCODE, raw: l });
  }
  // ---- joints
  const cells = new Map(), J = [], joint = (p) => { const i = Math.round(p[0] * 10), j = Math.round(p[1] * 10); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of cells.get(`${i + a},${j + b}`) ?? []) if (Math.hypot(J[k].x - p[0], J[k].y - p[1]) < .03) return k; const k = J.length; J.push({ x: p[0], y: p[1], e: [] }); const c = `${i},${j}`; if (!cells.has(c)) cells.set(c, []); cells.get(c).push(k); return k; };
  const twin = new Map(); E.forEach((e, i) => { e.a = joint(e.A); e.b = joint(e.B); if (e.a === e.b && e.L < .1) return; // crumbs of a few mm at crossings
    const k = e.a < e.b ? `${e.a}_${e.b}` : `${e.b}_${e.a}`, m = onElement(e.el, e.L / 2); if (twin.get(k)?.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < .03)) return; if (!twin.has(k)) twin.set(k, []); twin.get(k).push(m); // two legs of a switch that still run on the same metre
    J[e.a].e.push([i, 0]); J[e.b].e.push([i, 1]); });
  // ---- walk from node to node; plan elements, heights and cant become lists over the whole edge
  const isNode = (k) => J[k].e.length !== 2, nodes = [], nid = new Map(), node = (k) => { if (!nid.has(k)) { nid.set(k, nodes.length); nodes.push({ x: J[k].x, z: -J[k].y, j: k }); } return nid.get(k); }, edges = [], used = new Set();
  const zAt = (t, m) => { let f = t.v[0]; for (const g of t.v) if (g.p.M_SIGMATRAJECT_BEGIN <= m + 1e-6) f = g; else break; const p = f.p, L = p.M_SIGMATRAJECT_EIND - p.M_SIGMATRAJECT_BEGIN, u = Math.min(L, Math.max(0, m - p.M_SIGMATRAJECT_BEGIN)), g0 = Math.tan(p.ARGUMENT_BEGIN), g1 = Math.tan(p.ARGUMENT_EIND); return { p, L, z: p.HOOGTE_BEGIN + g0 * u + (L > 0 ? (g1 - g0) * u * u / (2 * L) : 0), g: g0 + (L > 0 ? (g1 - g0) * u / L : 0) }; };
  for (let k = 0; k < J.length; k++) if (isNode(k)) for (const [i0, end0] of J[k].e) {
    if (used.has(i0)) continue; let i = i0, end = end0, s = 0; const e = { a: node(k), h: [], v: [], c: [], n: [], legs: [] };
    for (;;) { used.add(i); const q = E[i], fwd = end === 0, t = q.t, m1 = q.m0 + q.L;
      { const o = onElement(q.el, q.L), el = fwd ? q.el : [0, q.B[0], -q.B[1], o.h + Math.PI, q.L, -q.el[6], -q.el[5]]; e.h.push([s, el[1], el[2], el[3], q.L, el[5], el[6]]); }
      if (t.v.length) { // height: the vertical elements that overlap this piece
        const cuts = [q.m0, ...t.v.map((f) => f.p.M_SIGMATRAJECT_BEGIN).filter((m) => m > q.m0 + 1e-4 && m < m1 - 1e-4), m1], P = []; for (let c = 0; c + 1 < cuts.length; c++) { const a = zAt(t, cuts[c] + 1e-5), b = zAt(t, cuts[c + 1] - 1e-5); P.push([cuts[c] - q.m0, a.z, a.g, b.g, cuts[c + 1] - cuts[c], b.z]); }
        if (!fwd) P.reverse().forEach((p) => { [p[0], p[1], p[2], p[3]] = [q.L - p[0] - p[4], p[5], -p[3], -p[2]]; }); for (const p of P) e.v.push([s + p[0], p[1], p[2], p[3], p[4]]); }
      for (const f of t.k) { const a = Math.max(q.m0, f.p.M_SIGMATRAJECT_BEGIN), b = Math.min(m1, f.p.M_SIGMATRAJECT_EIND), l = f.p.M_SIGMATRAJECT_EIND - f.p.M_SIGMATRAJECT_BEGIN; if (b - a < 1e-3 || (!f.p.VERKANTING_BEGIN && !f.p.VERKANTING_EIND)) continue; const w = (m) => f.p.VERKANTING_BEGIN + (f.p.VERKANTING_EIND - f.p.VERKANTING_BEGIN) * (m - f.p.M_SIGMATRAJECT_BEGIN) / l; e.c.push(fwd ? [s + a - q.m0, s + b - q.m0, w(a), w(b)] : [s + m1 - b, s + m1 - a, -w(b), -w(a)]); }
      if (q.n && !e.n.includes(q.n)) e.n.push(q.n); if (q.sw) { const f = sw.get(q.sw); if (f) e.legs.push([f.p.NAAM, q.leg]); }
      s += q.L; const to = fwd ? q.b : q.a; if (isNode(to)) { e.b = node(to); break; } const nx = J[to].e.find(([o]) => o !== i); if (!nx || used.has(nx[0])) { e.b = node(to); break; } [i, end] = nx; }
    e.L = s; e.v = merge(e.v); for (let k = 1; k < e.v.length; k++) { const p = e.v[k - 1], d = e.v[k][1] - (p[1] + (p[2] + p[3]) / 2 * p[4]); if (Math.abs(d) > .01 && p[4] > 5) { p[2] += d / p[4]; p[3] += d / p[4]; } } // two measurements that do not meet (one place, 24 cm, north of Hedel): spread over the gradient before it
  e.h = mergeH(e.h); e.c.sort((a, b) => a[0] - b[0]); edges.push(e);
  }
  // a fixed order and direction, so that numbers stay the same as long as the data does
  edges.forEach((e, i) => { if (nodes[e.a].z > nodes[e.b].z) edges[i] = Object.assign(reversed(e), { n: e.n, legs: e.legs }); }); // every edge runs from north to south
  edges.sort((p, q) => nodes[p.a].z - nodes[q.a].z || nodes[p.b].z - nodes[q.b].z || nodes[p.a].x - nodes[q.a].x || p.L - q.L); edges.forEach((e, i) => { e.id = i; });
  nodes.forEach((n, i) => { n.id = i; n.e = []; }); for (const e of edges) { nodes[e.a].e.push(e.id); nodes[e.b].e.push(e.id); } for (const n of nodes) { const e = edges[n.e[0]]; n.y = at(e, e.a === n.id ? 0 : e.L).y; }
  // ---- which way a train can go: the track must run on without a kink. ProRail's tangents are exact, so 2 degrees is enough to tell a switch leg from the other rail of a crossing (6 degrees and more)
  for (const n of nodes) { n.go = []; const out = n.e.flatMap((id) => { const e = edges[id], r = []; if (e.a === n.id) r.push([id, 0, at(e, 0).h]); if (e.b === n.id) r.push([id, 1, at(e, e.L).h + Math.PI]); return r; });
    n.out = out; for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const d = Math.abs(((out[i][2] - out[j][2]) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * 180 / Math.PI; if (d < 2) n.go.push([out[i][0], out[j][0], d]); } }
  const G = { nodes, edges }; G.langer = verleng(G); snelheden(G); richtingen(G); perrons(G); overwegen(G); seinen(G); lijnen(G);
  G.check = { elements: E.length, joints: J.length, maxError: Math.max(...E.map((q) => { let m = 0, s = 0; q.raw.forEach((p, i) => { if (i) s += Math.hypot(p[0] - q.raw[i - 1][0], p[1] - q.raw[i - 1][1]); const o = onElement(q.el, Math.min(q.L, s)); m = Math.max(m, Math.hypot(o.x - p[0], -o.z - p[1])); }); return m; })) };
  return G;
}
/** Tracks near a point, nearest first: [{e, s, d, side}]. x east, z south. */
export const bij = (G, x, z, reach = 4) => G.edges.map((e) => { const p = project(e, x, z, reach); return p && { e, ...p }; }).filter(Boolean).sort((a, b) => a.d - b.d);

// ---- allowed speed: every line of layer 35 belongs to the track that it follows over its whole length
function snelheden(G) {
  for (const e of G.edges) e.ms = [];
  for (const f of prorail('Geleidingssysteem_35').concat(extra('zuid-Geleidingssysteem_35'))) {
    const v = f.p.MAXIMALE_SNELHEID; if (!v) continue; for (const l of f.lines) { const d = [0]; for (let i = 1; i < l.length; i++) d.push(d.at(-1) + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
      const pt = (u) => { const t = u * d.at(-1); let i = 1; while (i < l.length - 1 && d[i] < t) i++; const w = d[i] > d[i - 1] ? (t - d[i - 1]) / (d[i] - d[i - 1]) : 0; return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * w, -(l[i - 1][1] + (l[i][1] - l[i - 1][1]) * w)]; };
      let best = null; const Q = [.35, .6, .8, .995].map(pt); for (const e of G.edges) { let m = 0; const S = []; for (const q of Q) { const p = project(e, q[0], q[1], 1); if (!p) { m = 9; break; } m = Math.max(m, p.d); S.push(p.s); } if (m < .8 && (!best || m < best.m)) best = { e, m, S }; }
      if (!best) continue; const a = project(best.e, ...pt(0), 1.5), b = project(best.e, ...pt(1), 1.5), S = [...best.S, ...(a ? [a.s] : []), ...(b ? [b.s] : [])]; best.e.ms.push([Math.min(...S), Math.max(...S), v]); } }
  for (const e of G.edges) { // ranges to a list of changes; small holes take the speed of what follows; nothing known: what the railway allows there on both sides
    const l = e.ms.sort((a, b) => a[0] - b[0]), o = []; for (const [a, , v] of l) if (o.at(-1)?.[1] !== v) o.push([o.length ? r3(a) : 0, v]); e.ms = o; e.known = l.length > 0; }
  for (let k = 0; k < 6; k++) for (const e of G.edges) if (!e.ms.length) { const v = [e.a, e.b].flatMap((n) => G.nodes[n].e).filter((i) => i !== e.id && G.edges[i].ms.length).map((i) => Math.max(...G.edges[i].ms.map((m) => m[1]))); if (v.length) e.ms = [[0, Math.max(...v)]]; }
}
// ---- normal running direction. Dutch trains keep right and their signals stand to the right of the track, so a track with "its" signals only on one side is a one-way track; both sides = both ways (stations). +1 = a to b (southbound)
function richtingen(G) {
  for (const e of G.edges) e.dir = 0;
  for (const f of prorail('Treinbeveiligingsysteem_6')) { if (!f.point || /Vertrek/.test(f.p.SOORT_SEIN)) continue; const o = bij(G, f.point[0], -f.point[1], 5)[0]; if (!o) continue; const h = at(o.e, o.s).h * 180 / Math.PI, fwd = Math.cos((f.p.AZIMUT - h) * Math.PI / 180) > 0; (o.e.sg ??= []).push(fwd === o.side > 0 ? (fwd ? 1 : -1) : (fwd ? -1 : 1)); }
  for (const e of G.edges) { if (e.sg && e.L > 1500) { const a = e.sg.filter((v) => v > 0).length, b = e.sg.length - a; e.dir = a > 3 * b ? 1 : b > 3 * a ? -1 : 0; } delete e.sg; }
  // open line outside the signals we have: the right-hand one of two parallel tracks
  for (const e of G.edges) if (e.L > 700) { const l = [.3, .5, .7].map((u) => { const p = at(e, e.L * u); let n = null; for (const o of G.edges) if (o !== e && o.L > 700) { const q = project(o, p.x, p.z, 9); if (q && q.d > 2 && (!n || q.d < n.d)) { const t = at(o, q.s); n = { d: q.d, right: (t.x - p.x) * Math.cos(p.h) + (t.z - p.z) * Math.sin(p.h) > 0 }; } } return n; }).filter(Boolean); if (l.length < 2) continue; const r = l.filter((q) => q.right).length, v = r === 0 ? 1 : r === l.length ? -1 : 0; if (!e.dir) e.dir = v; else if (v && v !== e.dir) e.strange = true; }
  for (const e of G.edges) { if (e.n.some((n) => n.includes('_2005R_'))) e.dir = 1; if (e.n.some((n) => n.includes('_2007V_'))) e.dir = -1; } // the two tracks between the Nijmegen line and the station: over the flyover into the station, at street level out of it (signals both ways, so only a preference)
  const el = new Map(prorail('Geleidingssysteem_39').concat(extra('zuid-Geleidingssysteem_39')).map((f) => [f.p.NAAM_LANG, f.p.ELEKTRISCHE_TRACTIE])); for (const e of G.edges) e.el = e.n.some((n) => el.get(n) === 'Ja') || !e.n.some((n) => el.has(n)) ? 1 : e.n.some((n) => el.get(n) === 'Gedeeltelijk') ? .5 : 0;
}
// ---- platform tracks: chain of edges along the platform edge, side, height above the rail (AHN), and the boards where trains of n coaches stop
export const STATIONS = { Ht: "'s-Hertogenbosch", Hto: "'s-Hertogenbosch Oost", Rs: 'Rosmalen' };
function perrons(G) {
  G.platforms = [];
  for (const f of prorail('Transfer_2')) {
    const l = f.lines[0], pts = []; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 3)); for (let k = i > 1 ? 1 : 0; k <= n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, -(a[1] + (b[1] - a[1]) * k / n)]); }
    const seg = new Map(), hs = [], ds = []; let R = 0;
    for (const [x, z] of pts) { const o = bij(G, x, z, 3)[0]; if (!o) continue; const q = seg.get(o.e.id); if (q) { q[0] = Math.min(q[0], o.s); q[1] = Math.max(q[1], o.s); } else seg.set(o.e.id, [o.s, o.s]); R += Math.sign(o.side); const p = at(o.e, o.s); ds.push(o.d); for (const u of [.8, 1.4, 2]) { const h = ahnAt('dtm', x + (x - p.x) / o.d * u, -(z + (z - p.z) / o.d * u)) - p.y; if (h > .5 && h < 1.1) hs.push(h); } }
    const ids = [...seg.keys()].sort((a, b) => a - b), chain = keten(G, ids); hs.sort((a, b) => a - b); ds.sort((a, b) => a - b);
    const p = chain.map((id) => [id, r3(seg.get(id)?.[0] ?? 0), r3(seg.get(id)?.[1] ?? G.edges[id].L)]); p.forEach((q, i) => { if (i) q[1] = 0; if (i < p.length - 1) q[2] = r3(G.edges[q[0]].L); });
    G.platforms.push({ id: `${f.p.STATIONSNAAM_AFKORTING}:${f.p.DIENSTREGELPUNTSPOORNAAM}`, st: f.p.STATIONSNAAM_AFKORTING, track: f.p.DIENSTREGELPUNTSPOORNAAM, p, L: r3(p.reduce((s, q) => s + q[2] - q[1], 0)), side: R > 0 ? 'R' : 'L', d: +(ds[ds.length >> 1]).toFixed(2), h: hs.length > 20 ? +hs[hs.length >> 1].toFixed(2) : .8, stops: [] });
  }
  G.platforms.sort((a, b) => a.st.localeCompare(b.st) || a.track - b.track);
  for (const f of prorail('Treinbeveiligingsysteem_10')) { const m = /^304(.)/.exec(f.p.SOORT_BORDSEIN); if (!m || f.p.AZIMUT == null) continue; // 304a = every train stops here at the latest, b/c = trains of n coaches
    let best = null; for (const P of G.platforms) for (const [id, a, b] of P.p) { const q = project(G.edges[id], f.point[0], -f.point[1], 8); if (q && q.s > a - 25 && q.s < b + 25 && (!best || q.d < best.q.d)) best = { P, id, q }; } if (!best) continue;
    const e = G.edges[best.id], dir = Math.cos((f.p.AZIMUT * Math.PI / 180) - at(e, best.q.s).h) > 0 ? 1 : -1, w = String(f.p.WAARDE ?? '').split('/').map(Number); best.P.stops.push({ e: best.id, s: +best.q.s.toFixed(1), dir, cars: m[1] === 'A' ? 0 : w[0] || 0, ...(w[1] ? { far: w[1] } : {}) }); }
  for (const P of G.platforms) P.stops.sort((a, b) => b.dir - a.dir || (a.cars || 99) - (b.cars || 99));
}
/** Fills the holes between tracks that follow each other (north to south) with the straightest connection. */
function keten(G, ids) {
  const out = [ids[0]]; for (let i = 1; i < ids.length; i++) { const goal = ids[i], q = [[out.at(-1)]]; let hit = null; while (q.length && !hit) { const p = q.shift(), e = G.edges[p.at(-1)], n = G.nodes[e.b]; for (const [a, b] of n.go) { const o = a === e.id ? b : b === e.id ? a : -1; if (o < 0 || G.edges[o].a !== n.id || p.length > 5) continue; if (o === goal) { hit = [...p, o]; break; } q.push([...p, o]); } } if (hit) out.push(...hit.slice(1)); }
  return out;
}
// ---- level crossings, signals, ends of track, names of the directions
function overwegen(G) {
  G.crossings = []; for (const f of prorail('ProRail_basiskaart_0')) { if (f.p.OVERWEG_TYPE !== 'AHOB') continue; const [x, y] = f.point, t = bij(G, x, -y, 14); G.crossings.push({ id: f.p.NAAM, name: f.p.LOCATIEAANDUIDING, type: f.p.OVERWEG_TYPE, x: r3(x), z: r3(-y), y: r3(Math.max(...t.map((o) => at(o.e, o.s).y))), tracks: t.map((o) => [o.e.id, +o.s.toFixed(2)]) }); }
  G.crossings.sort((a, b) => a.z - b.z);
}
function seinen(G) {
  G.signals = []; for (const f of prorail('Treinbeveiligingsysteem_6')) { const o = bij(G, f.point[0], -f.point[1], 5)[0]; if (!o || /Vertrek/.test(f.p.SOORT_SEIN)) continue; const p = at(o.e, o.s); G.signals.push({ n: f.p.NAAM, e: o.e.id, s: +o.s.toFixed(1), dir: Math.cos(f.p.AZIMUT * Math.PI / 180 - p.h) > 0 ? 1 : -1, k: f.p.SEINPOSITIE === 'Laag' ? 'low' : 'high', auto: /Automatisch/.test(f.p.SOORT_SEIN) ? 1 : 0 }); }
}
function lijnen(G) {
  const E = (x, z) => { let b = null; for (const n of G.nodes) if (n.e.length === 1) { const d = Math.hypot(n.x - x, n.z - z); if (!b || d < b.d) b = { d, n }; } return b.n.id; };
  const pair = (p, q) => { const f = (n) => { const e = G.edges[G.nodes[n].e[0]]; return (e.a === n) === (e.dir > 0); }; return f(p) ? { in: p, out: q } : { in: q, out: p }; }; // 'in' = the end where trains for the city appear
  const main = new Set(); G.sidings = []; G.lines = { Utrecht: pair(E(-2330, -9231), E(-2372, -9641)), Nijmegen: pair(E(10312, -5686), E(10314, -5683)), Eindhoven: pair(E(-286, 7683), E(-290, 7684)), Tilburg: pair(E(-7325, 7405), E(-7220, 7341)) };
  for (const l of Object.values(G.lines)) { main.add(l.in); main.add(l.out); }
  for (const n of G.nodes) if (n.e.length === 1 && !main.has(n.id)) { const e = G.edges[n.e[0]], t = e.a === n.id ? 1 : -1, w = Math.min(e.L - 5, 60); G.sidings.push({ id: e.n[0].split('_')[1], e: e.id, s0: r3(t > 0 ? 3 : w), s1: r3(t > 0 ? e.L - w : e.L - 3), stop: t > 0 ? 'a' : 'b' }); } // room for parked trains: from the buffer stop to 60 m before the next switch
}
/** Joins vertical pieces that are one and the same gradient. */
function merge(v) { const o = []; for (const p of v) { const q = o.at(-1); if (q && Math.abs(q[2] - q[3]) < 1e-7 && Math.abs(p[2] - p[3]) < 1e-7 && Math.abs(q[3] - p[2]) < 2e-6 && Math.abs(q[1] + q[2] * q[4] - p[1]) < .002) q[4] += p[4]; else o.push([...p]); } return o; }
function mergeH(h) { const o = []; for (const p of h) { const q = o.at(-1); if (q && Math.abs(q[5] - q[6]) < 1e-9 && Math.abs(p[5] - p[6]) < 1e-9 && Math.abs(q[5] - p[5]) < 1e-9) { const e = onElement(q, q[4] + p[4]), f = onElement(p, p[4]); if (Math.hypot(e.x - f.x, e.z - f.z) < .004) { q[4] += p[4]; continue; } } o.push([...p]); } return o; }
