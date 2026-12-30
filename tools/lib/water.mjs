// Water: levels, open and covered parts, quay walls, vaults, portals, bank segments and the navigable mask.
import pc from 'polygon-clipping';
import { samen, samenGroep } from './samen.mjs';
import { fillPoly, triangulate, cutOnTin, splitOnTin, bbox, ringArea, open } from './geo.mjs';
import { R, N, RES, MIN, at } from './ground.mjs';
import { HALF, CHUNK } from '../config.mjs';
import { L, WALL, TIN } from '../../src/world/format.js';

export const VAULT = { spring: 1.5, crownMax: 2.7, deck: .45, parapet: .9 };

/** Locks, in world metres (names: OSM; gates: BGT; a, b: middle of the gates; la, lb: water level outside them in m NAP from the laser, used where the tile itself does not see that side).
 *  For the player they always stand open: inside the chamber the water slopes from one level to the other (invented). */
export const LOCKS = [
  { name: 'Sluis 0', a: [781.5, 68.5], b: [912.5, 116], la: 2.45, lb: 5.05 }, { name: 'Henriëttesluis', a: [-3130, -4531.5], b: [-3042.5, -4462.5], la: 1.1, lb: 2.7 },
  { name: 'Sluis Hintham', a: [3769.5, -1123.5], b: [3816, -1005], la: 2.05, lb: 4.9 }, { name: 'Sluis Empel', a: [2043.5, -5636], b: [2098, -5513], la: .7, lb: 2.05 },
];
/** Is this outline (local metres) a gate of one of these locks? */
export const lockGate = (p, OFF) => { const b = bbox(p[0]), x = (b[0] + b[2]) / 2 + OFF.x, z = -(b[1] + b[3]) / 2 - OFF.y; return LOCKS.find((l) => Math.hypot(l.a[0] - x, l.a[1] - z) < 9 || Math.hypot(l.b[0] - x, l.b[1] - z) < 9); };

export function buildWater({ water, gp, dtm, gaps, OFF, gates = [], weirs = [] }) {
  const mask = new Uint8Array(N * N), covered = new Uint8Array(N * N); // mask: index in the list of levels, 0 = no water
  // the low brick bridges of the old town are streets on a vault; every other bridge is a deck above open water (niveaus.mjs)
  const town = (p) => { const b = bbox(p[0]), x = (b[0] + b[2]) / 2 + OFF.x, y = (b[1] + b[3]) / 2 + OFF.y; return Math.abs(x) < 560 && y > -640 && y < 560; }, gracht = new Uint8Array(N * N);
  if (gp.some((g) => g.level > 0 && town(g.p))) for (const w of water) if (w.level >= 0 && w.p.plus_type === 'gracht') for (const p of w.polys) fillPoly(R, p, (o) => { gracht[o] = 1; });
  for (const g of gp) if (g.level > 0 && town(g.p)) { let n = 0, k = 0; fillPoly(R, g.p, (o) => { n++; k += gracht[o]; }); g.vault = k > n * .2; }
  const decks = gp.filter((g) => g.vault).map((g) => g.p); if (OFF.x || OFF.y) gaps = []; // the gaps are stretches of the Binnendieze in tile 0,0
  // ---- one level per connected water body: measured by the laser on the water, or just below the lowest point of the banks
  const polys = [], q = (l, p) => l.length ? l[Math.min(l.length - 1, Math.floor(l.length * p))] : NaN, num = (a, b) => a - b, who = new Int32Array(N * N).fill(-1);
  for (const w of water) { if (w.level < -1 || /greppel/.test(w.p.type)) continue; w.polys.forEach((p, k) => polys.push({ p, id: `${w.id}/${k}`, cov: w.level < 0, kind: w.p.plus_type, type: w.p.type, c: [] })); }
  polys.forEach((e, i) => fillPoly(R, e.p, (o) => { e.c.push(o); if (who[o] < 0 || polys[who[o]].cov) who[o] = i; }));
  for (const e of polys) {
    const s = [], b = new Map(); e.keys = []; let border = false; for (const o of e.c) { const v = dtm.a[o], x = Math.abs(MIN + (o % N + .5) * RES), y = Math.abs(MIN + (((o / N) | 0) + .5) * RES); if ((Math.abs(x - HALF) < .6 && y < HALF) || (Math.abs(y - HALF) < .6 && x < HALF)) border = true; if (v === v) s.push(v); for (const d of [1, -1, N, -N, 2, -2, 2 * N, -2 * N]) { const p = o + d; if (p > 0 && p < N * N && who[p] < 0 && dtm.a[p] === dtm.a[p]) b.set(p, dtm.a[p]); } }
    s.sort(num); const l = [...b.values()].sort(num); e.n = e.c.length; e.bank = q(l, .1); if (border) e.keys.push(e.id); const part = s.length / (e.n || 1), sure = s.length >= 40 && (part > .02 || s.length > 600), low = part > .1 ? .25 : part > .02 ? .15 : .08; // few points: mostly banks, boats and bridges, so only the lowest count
    e.w = e.cov ? 0 : sure ? s.length : l.length > 3 ? Math.min(39, l.length * .3) : 0; e.m = !e.w ? NaN : sure ? q(s, low) : Math.min(q(l, .05), q(s, low) + .1 || 1e9) - .1; if (e.w && e.bank < e.m) e.m = e.bank - .05; }
  // the Binnendieze is one body with one level, also where the register calls a covered part open (the laser saw the street there); north of the weir at its mouth it is river
  const B0 = (e) => { const b = bbox(e.p[0]), x = (b[0] + b[2]) / 2 + OFF.x, y = (b[1] + b[3]) / 2 + OFF.y; return Math.abs(x) < 560 && y > -640 && y < 560 && e.kind === 'gracht' && !(b[1] + OFF.y > 170 && b[0] + OFF.x < 0); }, G = polys.map((e) => ({ l: e.w ? [[e.m, e.w]] : [], w: e.w, m: e.m, keys: e.keys }));
  const up = polys.map((_, i) => i), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, med = (g) => { g.l.sort((a, b) => a[0] - b[0]); let t = g.w / 2; for (const [v, w] of g.l) if ((t -= w) <= 0) return v; return g.l.at(-1)?.[0] ?? NaN; }, join = (a, b) => { const A = G[a], B = G[b]; up[b] = a; A.l.push(...B.l); A.w += B.w; A.keys = [...A.keys, ...B.keys]; A.m = med(A); };
  const pair = new Map(), weir = (p) => weirs.some(([x, y]) => Math.hypot(x - p[1] / p[0], y - p[2] / p[0]) < 10); for (let o = N; o < N * N - 2 * N; o++) { const a = who[o]; if (a >= 0) for (const d of [1, 2, N, 2 * N]) { const b = who[o + d]; if (b < 0 || b === a) continue; const k = Math.min(a, b) * 65536 + Math.max(a, b), c = pair.get(k) ?? [0, 0, 0, null]; c[0]++; c[1] += MIN + (o % N) * RES; c[2] += MIN + ((o / N) | 0) * RES; pair.set(k, c); } }
  { let first = -1; polys.forEach((e, i) => { if (!B0(e)) return; if (e.m > 3.05) { G[i].l = []; G[i].w = 0; G[i].m = NaN; } if (first < 0) first = i; else join(root(first), i); }); }
  for (let round = 0; round < 6; round++) { // neighbours with the same level belong together; a weir or lock keeps two levels apart
    let k = 0; for (const [, x, y, c] of [...pair].map(([k, c]) => { const a = root(Math.floor(k / 65536)), b = root(k % 65536), d = Math.abs(G[a].m - G[b].m); return [d === d ? d : 5, a, b, c]; }).sort((a, b) => a[0] - b[0])) { const a = root(x), b = root(y); if (a === b) continue; const d = Math.abs(G[a].m - G[b].m); if (!(d !== d ? round > 0 : d < (Math.min(G[a].w, G[b].w) >= 40 ? .22 : (c[3] ??= weir(c)) ? .3 : 1.8))) continue; join(a, b); k++; } if (!k && round) break; }
  const level = [0], num2 = new Map(), low = q([...dtm.a].filter((v, i) => v === v && i % 97 === 0).sort(num), .02) || 2; // low: a tile without any measured water
  const bodies = [...new Set(polys.map((_, i) => root(i)))]; for (const r of bodies) { const g = G[r]; g.v = Math.round(samenGroep('water', [...new Set(g.keys)], g.m === g.m ? g.m : low, g.w || .01) * 100) / 100; if (!num2.has(g.v)) { if (level.length < 255) { num2.set(g.v, level.length); level.push(g.v); } else num2.set(g.v, level.reduce((b, v, i) => i && Math.abs(v - g.v) < Math.abs(level[b] - g.v) ? i : b, 1)); } }
  polys.forEach((e, i) => { e.lv = num2.get(G[root(i)].v); }); const spread = [bodies.length, polys.length, Math.min(...level.slice(1)), Math.max(...level.slice(1))];

  // ---- locks: the chamber and its gates become strips of 4 m that go down step by step (drawn as one slope: z)
  const locks = []; for (const L of LOCKS) {
    const a = [L.a[0] - OFF.x, -L.a[1] - OFF.y], b = [L.b[0] - OFF.x, -L.b[1] - OFF.y], len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], S = (x, y) => (x - a[0]) * u[0] + (y - a[1]) * u[1], D = (x, y) => (y - a[1]) * u[0] - (x - a[0]) * u[1]; if (![a, b].some((p) => Math.abs(p[0]) < HALF + 200 && Math.abs(p[1]) < HALF + 200)) continue;
    const side = (p, k, l) => { let v = null, w = .001; for (let d = 8; d < 60 && v == null; d += 4) for (const q of [0, 4, -4]) { const o = at(p[0] + u[0] * d * k - u[1] * q, p[1] + u[1] * d * k + u[0] * q); if (o >= 0 && who[o] >= 0 && polys[who[o]].n > 6000 && polys[who[o]].w) { v = level[polys[who[o]].lv]; w = polys[who[o]].w; break; } } return Math.round(samen('sluis', `${L.name}${k}`, v ?? l, w) * 100) / 100; };
    const la = side(a, -1, L.la), lb = side(b, 1, L.lb), chamber = polys.filter((e) => { const c = bbox(e.p[0]), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; return S(x, y) > 0 && S(x, y) < len && Math.abs(D(x, y)) < 12 && e.p[0].every((p) => S(...p) > -14 && S(...p) < len + 14); }); if (!chamber.length) continue;
    const mm = (p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000])), mine = gates.filter((p) => lockGate(p, OFF)?.name === L.name); let U; try { U = pc.union(...[...chamber.map((e) => e.p), ...mine].map((p) => [mm(p)])); } catch { continue; }
    const t = (x, y) => Math.max(0, Math.min(1, (S(x, y) - 6) / (len - 12))), z = (x, y) => la + (lb - la) * t(x, y), wide = Math.max(...chamber.map((e) => Math.max(...e.p[0].map((p) => Math.abs(D(...p)))))); for (const e of chamber) polys.splice(polys.indexOf(e), 1);
    for (let s = -16; s < len + 16; s += 4) { const q = [[s, -20], [s + 4, -20], [s + 4, 20], [s, 20]].map(([p, d]) => [Math.round((a[0] + u[0] * p - u[1] * d) * 1000) / 1000, Math.round((a[1] + u[1] * p + u[0] * d) * 1000) / 1000]), v = Math.round((la + (lb - la) * Math.max(0, Math.min(1, (s + 2 - 6) / (len - 12)))) * 100) / 100; let lv = num2.get(v); if (!lv) { lv = level.length; num2.set(v, lv); level.push(v); } for (const p of pc.intersection(U, [q])) if (Math.abs(ringArea(p[0])) > .05) polys.push({ p, id: `${L.name}/${s}/${polys.length}`, cov: false, kind: 'sluis', lv, z, c: [] }); }
    locks.push({ ...L, a, b, u, len, la, lb, wide, z }); }

  const out = []; // {p, cov, lv}
  for (const e of polys) {
    const lv = e.lv, more = { lv, id: e.id, kind: e.kind, type: e.type, z: e.z };
    if (e.cov) { out.push({ ...more, p: e.p, cov: true }); continue; }
    const bb = bbox(e.p[0]), over = decks.filter((d) => { const b = bbox(d[0]); return b[0] < bb[2] && b[2] > bb[0] && b[1] < bb[3] && b[3] > bb[1]; });
    if (!over.length) { out.push({ ...more, p: e.p, cov: false }); continue; }
    const r = (p) => p.map((g) => g.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]));
    try {
      const U = pc.union(...over.map((d) => [r(d)]));
      for (const p of pc.difference([r(e.p)], U)) if (Math.abs(ringArea(p[0])) > .05) out.push({ ...more, p, cov: false });
      for (const p of pc.intersection([r(e.p)], U)) if (Math.abs(ringArea(p[0])) > .05) out.push({ ...more, p, cov: true });
    } catch (err) { console.warn('  clipping failed, water kept open:', err.message); out.push({ ...more, p: e.p, cov: false }); }
  }
  for (const g of gaps) { // stretches that BGT does not have; built from the OSM tunnel line
    let P = []; const w = g.width / 2;
    const L1 = [], L2 = []; g.line.forEach((p, i) => { const a = g.line[Math.max(0, i - 1)], b = g.line[Math.min(g.line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; L1.push([p[0] + nx, p[1] + ny]); L2.unshift([p[0] - nx, p[1] - ny]); });
    P = [...L1, ...L2]; const near = out.filter((o) => { const a = bbox(o.p[0]), b = bbox(P); return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; });
    const rest = near.length ? pc.difference([P], ...near.map((o) => [o.p])) : [[P]];
    for (const p of rest) if (Math.abs(ringArea(p[0])) > .3) out.push({ p, cov: true, lv: polys.find(B0)?.lv ?? 1, kind: 'gracht', approx: true });
  }
  for (const e of out) fillPoly(R, e.p, (o) => { mask[o] = e.lv; covered[o] = e.cov ? 1 : 0; });
  return { polys: out, mask, covered, level, spread, locks };
}

/** Runs once the ground height H and the building raster exist. */
export function waterGeometry({ W, H, building, chunks, segs, trace, NV, gp, lines = [], OFF = { x: 0, y: 0 } }) {
  const { polys, mask, covered, level } = W, isW = (x, y) => { const o = at(x, y); return o >= 0 && mask[o] > 0; }, isC = (x, y) => { const o = at(x, y); return o >= 0 && covered[o] === 1; };
  const banks = [], portals = [];
  for (const e of polys) for (const ring of e.p) {
    const r = open(ring);
    for (let i = 0; i < r.length; i++) {
      const a = r[i], b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .02) continue;
      const n = Math.max(1, Math.ceil(len)), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len; // left side
      let run = null; const flush = () => { if (run) { (run.t[0] === 'b' ? banks : portals).push(run); run = null; } };
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, m = (t0 + t1) / 2, mx = a[0] + (b[0] - a[0]) * m, my = a[1] + (b[1] - a[1]) * m, d = .42;
        const l = isW(mx + nx * d, my + ny * d), rr = isW(mx - nx * d, my - ny * d);
        const p = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], q = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
        let t = null, flip = false;
        if (l !== rr) { t = 'b' + (e.cov ? 'c' : 'o') + (l ? 'l' : 'r'); flip = !l; }
        else if (l && e.cov) { const cl = isC(mx + nx * d, my + ny * d), cr = isC(mx - nx * d, my - ny * d); if (cl !== cr) { t = 'p' + (cl ? 'r' : 'l'); flip = cl; } }
        if (run && run.t === t && t) { if (flip) run.a = q; else run.b = q; } else { flush(); if (t) run = { t, a: flip ? q : p, b: flip ? p : q, cov: e.cov, lv: e.lv }; } // open water is left of a->b
      }
      flush();
    }
  }
  // the last centimetres in a corner, or where a vault begins, are often shorter than the half-metre cells can tell apart: there one wall stops and the next begins a hand's breadth further, a slit of light from the water to the arch. Such ends are joined
  { const c = (v) => Math.floor(v / .8), hash = (l, k) => { const m = new Map(); for (const s of l) { const q = `${c(s[k][0])},${c(s[k][1])}`; if (!m.has(q)) m.set(q, []); m.get(q).push(s); } return (p) => { const r = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of m.get(`${c(p[0]) + a},${c(p[1]) + b}`) ?? []) r.push([Math.hypot(s[k][0] - p[0], s[k][1] - p[1]), s]); return r.sort((x, y) => x[0] - y[0]); }; }, starts = hash(banks, 'a'), ends = hash(banks, 'b'), extra = [], used = new Set();
    for (const s of banks) { const l = starts(s.b); if (l.length && l[0][0] < .02) continue; const e = l.find(([d, q]) => d < .75 && q !== s && !used.has(q) && !((ends(q.a)[0]?.[0] ?? 9) < .02) && Math.abs(level[q.lv] - level[s.lv]) < .3); if (!e) continue; const q = e[1], dx = q.a[0] - s.b[0], dy = q.a[1] - s.b[1], x = s.b[0] + dx / 2, y = s.b[1] + dy / 2; if (e[0] > .3 && isW(x - dy / e[0] * .42, y + dx / e[0] * .42) && isW(x + dy / e[0] * .42, y - dx / e[0] * .42)) continue; used.add(q); const w = q.cov ? q : s; extra.push({ t: w.t, a: s.b, b: q.a, cov: w.cov, lv: w.lv }); }
    banks.push(...extra); }
  // exact distance to the banks, via a hash of the bank segments
  const G = new Map(), key = (i, j) => i * 4096 + j;
  for (const s of banks) { const n = Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / 2) + 1, seen = new Set(); for (let k = 0; k <= n; k++) { const i = Math.floor((s.a[0] + (s.b[0] - s.a[0]) * k / n + 1024) / 4), j = Math.floor((s.a[1] + (s.b[1] - s.a[1]) * k / n + 1024) / 4); const c = key(i, j); if (!seen.has(c)) { seen.add(c); if (!G.has(c)) G.set(c, []); G.get(c).push(s); } } }
  const bankDist = (x, y) => { const i = Math.floor((x + 1024) / 4), j = Math.floor((y + 1024) / 4); let d = 8; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of G.get(key(i + a, j + b)) ?? []) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l = dx * dx + dy * dy; let t = ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; d = Math.min(d, Math.hypot(x - s.a[0] - dx * t, y - s.a[1] - dy * t)); } return d; };
  const half = new Map(); // local half width, from the largest bank distance nearby
  const halfAt = (x, y) => { const k = Math.round(x) * 4096 + Math.round(y); if (half.has(k)) return half.get(k); let m = .6; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = Math.round(x) + a, Y = Math.round(y) + b; if (a * a + b * b <= 16 && isW(X, Y)) m = Math.max(m, bankDist(X, Y)); } half.set(k, m); return m; };
  const vault = (x, y, lv) => { const wl = level[lv], crown = Math.max(wl + 1.2, Math.min(H(x, y) - VAULT.deck, wl + VAULT.crownMax)), spring = Math.min(crown - .25, wl + VAULT.spring), t = 1 - Math.min(1, bankDist(x, y) / halfAt(x, y)); return spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - t * t)); };
  // daylight that reaches a covered spot: distance to open water
  const day = new Float32Array(N * N).fill(1e9), Q = [];
  for (let o = 0; o < N * N; o++) if (mask[o] && !covered[o]) { day[o] = 0; Q.push(o); }
  for (let h = 0; h < Q.length; h++) { const o = Q[h]; for (const d of [1, -1, N, -N]) { const p = o + d; if (p >= 0 && p < N * N && covered[p] && day[p] > day[o] + RES) { day[p] = day[o] + RES; Q.push(p); } } }
  const light = (x, y) => { let o = at(x, y), d = o >= 0 && mask[o] ? day[o] : 1e9; if (d > 1e8) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { o = at(x + a, y + b); if (o >= 0 && mask[o]) d = Math.min(d, day[o]); } return .3 + .55 * Math.exp(-Math.min(d, 99) / 5); };
  const brick = [150, 122, 104], inside = (p) => Math.abs(p[0]) <= HALF && Math.abs(p[1]) <= HALF;
  const ch = (x, y) => chunks[Math.min(7, Math.max(0, Math.floor((y + HALF) / CHUNK)))][Math.min(7, Math.max(0, Math.floor((x + HALF) / CHUNK)))];
  // ---- what the edge of open water is made of: a quay wall, sheet piling or a low edge of timber where the register has one (or in the old town), else earth that goes on sloping into the water
  const edge = new Uint8Array(N * N); for (const o of lines) { const t = /kademuur/.test(o.p.type) ? 1 : /damwand/.test(o.p.type) ? 2 : /walbescherming/.test(o.p.type) ? 3 : 0; if (!t || o.level < 0) continue; for (const l of o.lines) for (let i = 0; i + 1 < l.length; i++) { const n = Math.ceil(Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) / RES) + 1; for (let k = 0; k <= n; k++) for (const [a, b] of [[0, 0], [RES, 0], [-RES, 0], [0, RES], [0, -RES]]) { const p = at(l[i][0] + (l[i + 1][0] - l[i][0]) * k / n + a, l[i][1] + (l[i + 1][1] - l[i][1]) * k / n + b); if (p >= 0) edge[p] = t; } } }
  const nk = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`, norm = new Map(); for (const s of banks) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, v = [-(s.b[1] - s.a[1]) / l, (s.b[0] - s.a[0]) / l]; for (const p of [s.a, s.b]) { const k = nk(p), e = norm.get(k); if (e) { e[0] += v[0]; e[1] += v[1]; } else norm.set(k, [...v]); } } // towards the water, averaged in the corners
  const out = (p, v) => { const e = norm.get(nk(p)); if (!e) return v; const l = Math.hypot(e[0], e[1]); if (l < .3) return v; const c = Math.max(.6, (e[0] * v[0] + e[1] * v[1]) / l); return [e[0] / l / c, e[1] / l / c]; };
  const TOWN = [150, 122, 104], GREY = [150, 147, 139], RUST = [104, 88, 76], TIMBER = [112, 92, 70], CAP = [176, 172, 160], old = (x, y) => Math.abs(x + OFF.x) < 620 && Math.abs(y + OFF.y) < 720, dark = (x, y) => 1 - .5 * Math.min(1, (NV?.dark(x, y) ?? 0) * 1.15), count = { quay: 0, piling: 0, low: 0, earth: 0, none: 0 };
  const wallAt = (x, y) => { const o = at(x, y); return o >= 0 && (edge[o] === 1 || (NV && NV.base[o] >= 0 && gp[NV.base[o]].kind === 'muur' && /kade/.test(gp[NV.base[o]].part ?? ''))); };
  const between = (x, y, v) => [1, -1].every((d) => { for (let r = 1; r < 5.5; r += .5) for (const q of [-.8, -.3, .2]) if (wallAt(x - v[1] * r * d + v[0] * q, y + v[0] * r * d + v[1] * q)) return true; return false; }); // a gap of a few metres between two pieces of quay wall is wall as well
  /** Kind of edge at x, y (land side): polygon beside it, material. */
  const beside = (mx, my, v, wl) => {
    const x = mx - v[0] * .35, y = my - v[1] * .35, o = at(x, y); if (o < 0) return { m: 'none', k: -1 }; if (building[o]) return { m: 'quay', k: -1, col: TOWN, layer: L.QUAY, house: true };
    const k = NV ? NV.base[o] : -1, g = k >= 0 ? gp[k] : null, hard = edge[o] || edge[at(mx, my)] || (g?.kind === 'muur' && /kade/.test(g.part ?? '') ? 1 : 0), z = (k >= 0 ? NV.own(k, mx, my) : H(x, y)) - wl, paved = g && g.c[0] !== 7 && g.c[0] !== 8;
    if (hard === 2) return { m: 'piling', k, col: RUST, layer: L.CONCRETE }; if (hard === 1 || (!hard && z > .5 && between(mx, my, v)) || (paved && z > .5) || g?.kind === 'muur' || (old(mx, my) && z > 1.6)) return old(mx, my) ? { m: 'quay', k, col: TOWN, layer: L.QUAY } : { m: 'quay', k, col: GREY, layer: L.CONCRETE };
    if (hard === 3) return { m: 'low', k, col: TIMBER, layer: L.BOARDS }; return { m: 'earth', k, g };
  };
  for (const s of banks) {
    if (inside(s.a) && inside(s.b)) { // cut where a bridge begins or ends: below it the wall stops at the deck (finishLevels), beside it nothing passes
      const n = NV ? Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])) : 1, p = (t) => [s.a[0] + (s.b[0] - s.a[0]) * t / n, s.a[1] + (s.b[1] - s.a[1]) * t / n], under = (t) => n > 1 && NV.above(...p(t + .5)) < 1e8; let from = 0;
      // where the street goes on over a low bridge (deck level with the land, less than 1 m above the water) the edge stops boats only
      const sl = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, v = [-(s.b[1] - s.a[1]) / sl, (s.b[0] - s.a[0]) / sl], low = (t) => { if (!NV || s.cov) return false; const [x, y] = p(t + .5), e = beside(x, y, v, level[s.lv]), h = e.k >= 0 ? NV.own(e.k, x, y) : H(x - v[0] * .3, y - v[1] * .3); return [.3, .8, 1.3].some((r) => NV.dekken(x + v[0] * r, y + v[1] * r).some((d) => Math.abs(d.z - h) < .7)); };
      const soort = (t) => (under(t) ? 2 : 0) + (low(t) ? 1 : 0); let was = soort(0); for (let t = 1; t <= n; t++) { const nu = t < n ? soort(t) : -1; if (nu !== was) { segs.push({ a: from ? p(from) : s.a, b: t === n ? s.b : p(t), k: WALL.BANK | (s.cov || was & 1 ? 0 : WALL.QUAY) }); from = t; was = nu; } } }
    const wl = level[s.lv], sl = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, v = [-(s.b[1] - s.a[1]) / sl, (s.b[0] - s.a[0]) / sl];
    if (s.cov || !NV) { const P = splitOnTin(s.a, s.b, TIN, -HALF, s.cov ? 2 : 1e9); for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!inside([mx, my])) continue;
      const M = ch(mx, my).mesh, w = Math.hypot(b[0] - a[0], b[1] - a[1]), top = (p) => s.cov ? Math.min(vault(p[0], p[1], s.lv) + .35, H(p[0], p[1])) /* a little behind the vault, or light shines through the joint */ : Math.max(H(p[0], p[1]) + .02, wl - .5);
      const ta = top(a), tb = top(b), lo = wl - .6;
      M.poly([[...b, lo], [...a, lo], [...a, ta], [...b, tb]], [[0, 0], [w / 2, 0], [w / 2, (ta - lo) / 2], [0, (tb - lo) / 2]], L.QUAY, brick, { shade: s.cov ? [light(...b), light(...a), light(...a), light(...b)] : [.55, .55, .95, .95] });
    } continue; }
    const P = splitOnTin(s.a, s.b, 2, -HALF), Q = []; for (let i = 0; i + 1 < P.length; i++) { // pieces with the same material and a straight top become one
      const a = P[i], b = P[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!inside([mx, my])) continue; const e = beside(mx, my, v, wl), h = (p) => e.k >= 0 ? NV.own(e.k, p[0], p[1]) : H(p[0] - v[0] * .3, p[1] - v[1] * .3), ha = h(a), hb = h(b), q = Q.at(-1), br = [.3, .8].some((r) => NV.dekken(mx + v[0] * r, my + v[1] * r).some((d) => Math.abs(d.z - (ha + hb) / 2) < .7)); // br: the street goes on over a bridge here, so no coping across the road
      if (q && q.br === br && q.e.m === e.m && q.e.k === e.k && q.b === a && Math.hypot(b[0] - q.a[0], b[1] - q.a[1]) < 24 && q.mid.every(([x, y, z]) => Math.abs(q.ha + (hb - q.ha) * Math.hypot(x - q.a[0], y - q.a[1]) / Math.hypot(b[0] - q.a[0], b[1] - q.a[1]) - z) < .05)) { q.b = b; q.hb = hb; q.mid.push([b[0], b[1], hb]); } else Q.push({ a, b, ha, hb, e, br, mid: [[b[0], b[1], hb]] }); }
    for (const { a, b, ha, hb, e, br } of Q) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, M = ch(mx, my).mesh, w = Math.hypot(b[0] - a[0], b[1] - a[1]), sh = dark(mx + v[0], my + v[1]); if (Math.max(ha, hb) < wl - .03 || e.m === 'none') { count.none += w; continue; } count[e.m] += w;
      if ((e.m === 'earth' || e.m === 'low') && Math.max(ha, hb) > wl + 2.6) { const lo = wl - .6; M.poly([[...b, lo], [...a, lo], [...a, ha], [...b, hb]], [[0, 0], [w / 2, 0], [w / 2, (ha - lo) / 2], [0, (hb - lo) / 2]], L.CONCRETE, CAP, { shade: [.5 * sh, .5 * sh, .85 * sh, .85 * sh] }); continue; } // no grass stands upright that high: a scrap of ground beside the pier of a bridge
      if (e.m === 'earth' || e.m === 'low') { // grass or earth down into the water; with a low edge of timber in front of it
        const half = halfAt(mx, my), run = (h) => Math.max(.12, Math.min(1.1, .2 + (h - wl) * .8, half * .7)), oa = out(a, v), ob = out(b, v), ra = run(ha), rb = run(hb), a2 = [a[0] + oa[0] * ra, a[1] + oa[1] * ra], b2 = [b[0] + ob[0] * rb, b[1] + ob[1] * rb], lo = e.m === 'low' ? wl + .18 : wl - .25, [, layer, col] = e.g?.c ?? gp[e.k]?.c ?? [0, L.GRASS, [120, 140, 84]];
        M.poly([[...b2, lo], [...a2, lo], [...a, Math.max(ha, lo)], [...b, Math.max(hb, lo)]], [b2, a2, a, b].map((p) => [p[0] / 2, p[1] / 2]), layer, Array.isArray(col) ? col : [120, 140, 84], { shade: [.62 * sh, .62 * sh, sh, sh] });
        if (e.m === 'low') M.poly([[...b2, wl - .5], [...a2, wl - .5], [...a2, lo], [...b2, lo]], [[0, 0], [w / 2, 0], [w / 2, .3], [0, .3]], e.layer, e.col, { shade: .8 * sh }); continue; }
      const lo = wl - .6, ta = Math.max(ha + .02, lo + .1), tb = Math.max(hb + .02, lo + .1); M.poly([[...b, lo], [...a, lo], [...a, ta], [...b, tb]], [[0, 0], [w / 2, 0], [w / 2, (ta - lo) / 2], [0, (tb - lo) / 2]], e.layer, e.col, { shade: [.55 * sh, .55 * sh, .95 * sh, .95 * sh] });
      if (!e.house && !br && Math.min(ta, tb) > wl + .5) { const t = .1, d = .32, a2 = [a[0] - v[0] * d, a[1] - v[1] * d], b2 = [b[0] - v[0] * d, b[1] - v[1] * d], f = [a[0] + v[0] * .04, a[1] + v[1] * .04], g = [b[0] + v[0] * .04, b[1] + v[1] * .04]; // coping
        M.poly([[...g, tb - .1], [...f, ta - .1], [...f, ta + t], [...g, tb + t]], [[0, 0], [w / 2, 0], [w / 2, .1], [0, .1]], L.CONCRETE, CAP, { shade: .85 * sh }); M.poly([[...g, tb + t], [...f, ta + t], [...a2, ta + t], [...b2, tb + t]], [[0, 0], [w / 2, 0], [w / 2, .18], [0, .18]], L.CONCRETE, CAP, { shade: sh }); M.poly([[...a2, ta - .05], [...b2, tb - .05], [...b2, tb + t], [...a2, ta + t]], [[0, 0], [w / 2, 0], [w / 2, .1], [0, .1]], L.CONCRETE, CAP, { shade: .7 * sh }); }
    }
  }
  for (const s of portals) {
    if (inside(s.a) && inside(s.b)) segs.push({ a: s.a, b: s.b, k: WALL.QUAY });
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1, ex = (s.b[0] - s.a[0]) / len * .2, ey = (s.b[1] - s.a[1]) / len * .2, ox = ey / .2 * .25, oy = -ex / .2 * .25, P = splitOnTin([s.a[0] - ex, s.a[1] - ey], [s.b[0] + ex, s.b[1] + ey], TIN, -HALF, .5);
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (!inside([mx, my])) continue;
      const M = ch(mx, my).mesh, o = at(mx + ox * 4, my + oy * 4), bld = o >= 0 && building[o], w = Math.hypot(b[0] - a[0], b[1] - a[1]), up = bld ? .5 : VAULT.parapet;
      const side = (p) => bankDist(p[0], p[1]) < .08 && len > 1.5, foot = side(a) && side(b), va = foot ? level[s.lv] - .6 : vault(a[0], a[1], s.lv) - .06, vb = foot ? level[s.lv] - .6 : vault(b[0], b[1], s.lv) - .06, ha = Math.max(H(...a) + up, va), hb = Math.max(H(...b) + up, vb), u = i * w / 2;
      M.poly([[...b, vb], [...a, va], [...a, ha], [...b, hb]], [[u, vb / 2], [u + w / 2, va / 2], [u + w / 2, ha / 2], [u, hb / 2]], L.QUAY, brick, {});
      if (bld) continue;
      const a2 = [a[0] + ox, a[1] + oy], b2 = [b[0] + ox, b[1] + oy];
      M.poly([[...a, ha], [...a2, ha], [...b2, hb], [...b, hb]], [[0, 0], [0, .2], [.5, .2], [.5, 0]], L.STONE, [196, 188, 172], {});
      M.poly([[...a2, H(...a2) - .1], [...b2, H(...b2) - .1], [...b2, hb], [...a2, ha]], [[0, 0], [w / 2, 0], [w / 2, .5], [0, .5]], L.QUAY, brick, {});
    }
  }
  const sq = 32, shadow = new Set(); if (NV) for (let y = -HALF; y < HALF; y += 4) for (let x = -HALF; x < HALF; x += 4) if (NV.dark(x + 2, y + 2) > .05) shadow.add(`${Math.floor(x / sq)},${Math.floor(y / sq)}`);
  const shady = (t) => { if (!shadow.size) return false; const b = bbox(t); for (let j = Math.floor(b[1] / sq); j <= Math.floor(b[3] / sq); j++) for (let i = Math.floor(b[0] / sq); i <= Math.floor(b[2] / sq); i++) if (shadow.has(`${i},${j}`)) return true; return false; };
  let cov = 0, tot = 0;
  for (const e of polys) for (const t of triangulate(e.p)) {
    cutOnTin(t, !e.cov && shady(t) ? 4 : 32, -HALF, (c) => { const [x, y] = [c.reduce((s, p) => s + p[0], 0) / c.length, c.reduce((s, p) => s + p[1], 0) / c.length]; if (!inside([x, y])) return; const A = ringArea(c); tot += A; if (e.cov) cov += A; ch(x, y).water.poly(c.map((p) => [p[0], p[1], e.z ? e.z(p[0], p[1]) : level[e.lv]]), 0, (p) => { const l = Math.round(255 * (e.cov ? light(p[0], p[1]) / .85 : dark(p[0], p[1]))); return [l, l, l]; }); }, false);
    if (e.cov) cutOnTin(t, 1, -HALF, (c) => {
      const x = c.reduce((s, p) => s + p[0], 0) / c.length, y = c.reduce((s, p) => s + p[1], 0) / c.length; if (!inside([x, y])) return;
      const C = ch(x, y), q = c.map((p) => [p[0], p[1], vault(p[0], p[1], e.lv)]).reverse();
      for (let k = 1; k + 1 < q.length; k++) { const T = [q[0], q[k], q[k + 1]]; C.mesh.poly(T, T.map((p) => [(p[0] - C.cx) / 2, (p[1] - C.cy) / 2]), L.QUAY, brick, { shade: T.map((p) => light(p[0], p[1])), n: [0, 0, -1, 1] }); }
    }, false);
  }
  // navigable mask: water where a hull of 1.6 m wide fits, connected over more than 400 m2
  const ok = new Uint8Array(N * N); for (let j = 128; j < N - 128; j++) for (let i = 128; i < N - 128; i++) { const o = j * N + i; if (mask[o] && bankDist(MIN + (i + .5) * RES, MIN + (j + .5) * RES) >= .8) ok[o] = 1; }
  const comp = new Int32Array(N * N), comps = [];
  for (let s = 0; s < N * N; s++) { if (!ok[s] || comp[s]) continue; const id = comps.length + 1, st = [s]; comp[s] = id; let n = 0, c = 0, b = [1e9, 1e9, -1e9, -1e9]; while (st.length) { const o = st.pop(); n++; c += covered[o]; const x = MIN + (o % N) * RES, y = MIN + Math.floor(o / N) * RES; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; for (const d of [1, -1, N, -N]) { const p = o + d; if (ok[p] && !comp[p] && Math.abs(level[mask[p]] - level[mask[o]]) < .35) { comp[p] = id; st.push(p); } } } comps.push({ id, area: n / 4, covered: c / 4, b, lv: mask[s] }); }
  const good = new Set(comps.filter((c) => c.area > 400).map((c) => c.id)), boat = new Uint8Array(N * N);
  for (let o = 0; o < N * N; o++) if (good.has(comp[o])) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const p = o + b * N + a; if (mask[p] && Math.abs(level[mask[p]] - level[mask[o]]) < .35) boat[p] = 1; }
  if (trace) for (const c of comps.filter((c) => c.area > 25)) console.log('  water component', c.id, 'level', c.lv, c.area.toFixed(0), 'm2, covered', c.covered.toFixed(0), c.b.map((v) => v.toFixed(0)).join());
  return { edges: count, boat, comp, comps, bankDist, vault, openArea: tot - cov, coveredArea: cov };
}
