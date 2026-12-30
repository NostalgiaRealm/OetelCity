// Finds for every piece between two stops the roads the bus takes (net.mjs), from the coarse line in the timetable. The part far outside the city keeps the line of the timetable.
import { deel, schoon, dichtst, lengte } from './glad.mjs';
import { buiten } from './verzamel.mjs';
import { PLEK } from './correcties.mjs';
const BAAI = new Set([...Object.keys(PLEK), '4287726']); // bays of the bus station: straight in over the full length of the bus
const VER = 350; // m outside the tiles where the real roads end
/** Place and direction of the bus at a stop: beside the pole, driving direction from the register; without a register: on the line of the timetable. */
export function plek(h, line) { const y = -h.z; if (h.r != null && h.b) { const a = h.r * Math.PI / 180; return { x: h.x - Math.cos(a) * 2.6, y: y + Math.sin(a) * 2.6, a, px: h.x, py: y }; } const c = dichtst(line, h.x, y); return { x: c.x, y: c.y, a: c.a, px: h.x, py: y, los: true }; }
/** legs -> [{a, b, raw, voor (line before the roads begin), na, r (way in the net) | null, A, B, nr: Set, van: [leg numbers]}] without doubles. */
export function routes(legs, { u, halte, hix, net, say }) {
  const out = [], by = new Map(), van = new Array(legs.length).fill(-1); let slecht = 0;
  const cum = new Map(), shape = (id) => { let c = cum.get(id); if (!c) { const D = u.shapes[id], sh = D.map((p) => [p[0], p[1]]), S = [0]; for (let i = 1; i < sh.length; i++) S.push(S[i - 1] + Math.hypot(sh[i][0] - sh[i - 1][0], sh[i][1] - sh[i - 1][1])); cum.set(id, c = { D, sh, S }); } return c; };
  const at = ({ D, S }, d) => { let k = D.findIndex((p) => p[2] >= d); if (k < 0) return S.at(-1); if (k === 0) return 0; const a = D[k - 1], b = D[k]; return S[k - 1] + (b[2] > a[2] ? (d - a[2]) / (b[2] - a[2]) : 0) * (S[k] - S[k - 1]); };
  legs.forEach((g, i) => {
    if (g.train) return; const c = shape(g.shape), raw = deel(schoon(c.sh), at(c, g.da), at(c, g.db)), key = `${g.a}>${g.b}`, list = by.get(key) ?? by.set(key, []).get(key); const twin = list.find((o) => Math.abs(lengte(o.raw) - lengte(raw)) < 40 && raw.every((p) => dichtst(o.raw, p[0], p[1]).d < 12) && o.raw.every((p) => dichtst(raw, p[0], p[1]).d < 12)); if (twin) { van[i] = twin.i; for (const n of g.nr) twin.nr.add(n); return; }
    const o = { i: out.length, a: g.a, b: g.b, raw, nr: new Set(g.nr), voor: null, na: null, r: null, A: plek(halte[hix.get(g.a)], raw), B: plek(halte[hix.get(g.b)], raw) }; list.push(o); van[i] = o.i; out.push(o);
  });
  const mis = []; for (const o of out) {
    const L = lengte(o.raw), S = []; for (let s = 0; ; s += 25) { const e = Math.min(s, L); S.push(e); if (e >= L) break; } const pt = (s) => deel(o.raw, Math.max(0, s - .5), Math.min(L, s + .5))[0], in0 = S.findIndex((s) => { const p = pt(s); return buiten(p[0], p[1]) < VER; }), in1 = S.findLastIndex((s) => { const p = pt(s); return buiten(p[0], p[1]) < VER; }); if (in0 < 0) { o.voor = o.raw; continue; }
    const end = (s, p) => { const q = dichtst(o.raw, ...p); return { x: q.x, y: q.y, a: dichtst(o.raw, ...pt(Math.max(1, Math.min(L - 1, s)))).a, los: true, rand: true }; }, rand = (i, d) => { let n = 0; for (; n < 30 && S[i + n * d] !== undefined; n++) { const p = pt(S[i + n * d]); if (!buiten(p[0], p[1])) break; } return n; }, m0 = rand(in0, 1), m1 = rand(in1, -1); let mid;
    for (let t = 0; t <= Math.max(m0, m1) && !o.r; t += 2) { // the map data may end a little earlier than the margin around the city: then start further inside
      const t0 = Math.min(t, m0), t1 = Math.min(t, m1), a = in0 || t0 ? S[in0 + t0] : 0, b = in1 < S.length - 1 || t1 ? S[in1 - t1] : L; if (b - a < 60 && t) break; mid = a || b < L ? deel(o.raw, a, b) : o.raw; o.voor = o.na = null; delete o.A2; delete o.B2; if (a) { o.voor = deel(o.raw, 0, a); o.A2 = end(a, mid[0]); } if (b < L) { o.na = deel(o.raw, b, L); o.B2 = end(b, mid.at(-1)); }
      const A = o.A2 ?? o.A, B = o.B2 ?? o.B; o.mid = mid; o.r = net.weg(A, B, mid, [...o.nr]) ?? net.weg({ ...A, a: null }, { ...B, a: null }, mid, [...o.nr], 160);
    }
    if (!o.r) { slecht++; mis.push(`${[...o.nr].join('/')} ${halte[hix.get(o.a)]?.n} (${o.a.slice(-4)}) > ${halte[hix.get(o.b)]?.n} (${o.b.slice(-4)}) ${(lengte(mid) / 1000).toFixed(1)} of ${(L / 1000).toFixed(1)} km${o.A2 ? ' from outside' : ''}${o.B2 ? ' to outside' : ''}`); o.voor = o.raw; o.na = null; continue; }
    const m = net.punten(o.r); o.P = m; o.lengte = m.at(-1).s; o.scheef = Math.max(...mid.map((p) => { let d = 1e9; for (let k = 0; k < m.length; k += 4) d = Math.min(d, (m[k].x - p[0]) ** 2 + (m[k].y - p[1]) ** 2); return Math.sqrt(d); })); o.ratio = o.lengte / Math.max(1, lengte(mid));
  }
  say(`ways: ${out.length} different, ${slecht} without a road${mis.map((m) => '\n    ' + m).join('')}`); return { out, van };
}
/** Place of the bus at every stop, from the roads that lead to it: Map(stop id -> kerb()). */
export function standplaatsen(out, kerb) {
  const c = new Map(), put = (id, A, P, i) => { const l = []; for (let k = Math.max(0, i - 6); k <= Math.min(P.length - 1, i + 6); k++) l.push(P[k].h); const h = Math.atan2(l.reduce((s, v) => s + Math.sin(v), 0), l.reduce((s, v) => s + Math.cos(v), 0)), d = Math.hypot(P[i].x - A.x, P[i].y - A.y), q = { x: P[i].x, y: P[i].y, h, d, e: P[i].e, A, n: 1 }; const o = c.get(id) ?? c.set(id, []).get(id), t = o.find((v) => v.e === q.e); if (t) t.n++; else o.push(q); };
  for (const o of out) { if (!o.r) continue; if (!o.B2) put(o.b, o.B, o.P, o.P.length - 1); if (!o.A2) put(o.a, o.A, o.P, 0); }
  const uit = new Map(), paal = new Map(); // two stop codes at one pole (arrive and leave) get one place
  for (const [id, l] of c) { const q = l.sort((a, b) => (a.d - Math.min(3, a.n)) - (b.d - Math.min(3, b.n)))[0], k = `${Math.round(q.A.px / 2)},${Math.round(q.A.py / 2)},${Math.round((q.A.a ?? 9) * 4)}`; let v = paal.get(k); if (!v) paal.set(k, v = { ...kerb(q.A, q), weg: q.d, wegen: l.length, ...(BAAI.has(id) && { recht: 24 }) }); uit.set(id, v); }
  return uit;
}
