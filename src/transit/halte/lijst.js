// What leaves from the stop near a place: for the displays, and for a phone, map or sign that somebody else makes.
//
//   world.haltes.bij(x, z, { straal = 80, n = 12 })  ->  null when there is no stop within `straal` metres, otherwise
//   { name, place, town, kind: 'bus' | 'trein', group, distance (m), x, z            the nearest pole or platform
//     lines: ['1', '6', ...]                                                          all lines of this stop, both sides of the road
//     stops: [{ id, platform: 'A' | '3b' | '', street, x, z, lines, towards: ['Centraal Station', ...] }]      the poles or platforms that belong together, the nearest first
//     rows:  [{ line, destination, via, klok: '08:15' (planned), minutes (until it really leaves), late (whole minutes, 0 = on time), here (it stands at the stop), platform, stop (id), kind, trainType, color, text, calls }] }
//   `straal` is measured to the pole. All rows of the whole group are in one list, the soonest first; filter on `stop` for one side of the road.
import { klok } from '../klok.js';

/** Real delay in seconds of a trip, known for the vehicles near the player (src/transit/index.js); others run on time. */
export function laat(ov, id) { if (ov?.wagens) for (const w of ov.wagens.values()) if (w.rec?.id === id) return w.rec.delay ?? 0; return 0; }
/** Departures of stops (ids or a group) with their real delay, the soonest first. */
export function vertrekken(D, ov, ids, t, n) {
  return D.vertrek(ids, t, n + 2).map((r) => { const d = laat(ov, r.id), s = r.time + d - t; return { ...r, late: Math.floor(d / 60), minutes: Math.max(0, Math.floor(s / 60)), sec: s }; }).sort((a, b) => a.sec - b.sec).slice(0, n);
}
export function bij(D, ov, x, z, { straal = 80, n = 12, t = klok.nu() } = {}) {
  let h = null, d = straal; for (const q of D.haltes) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; h = q; } } if (!h) return null;
  const S = D.haltes.filter((q) => q.group === h.group).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)), rows = vertrekken(D, ov, h.group, t, n), kort = ({ line, destination, via, klok: k, minutes, late, here, platform, stop, kind, trainType, color, text, calls }) => ({ line, destination, via, klok: k, minutes, late, here, platform, stop, kind, trainType, color, text, calls });
  return { name: h.name, place: h.place, town: h.town, kind: h.kind, group: h.group, distance: d, x: h.x, z: h.z, lines: [...new Set(S.flatMap((q) => q.lines))], stops: S.map((q) => ({ id: q.id, platform: q.platform, street: q.street, x: q.x, z: q.z, lines: q.lines, towards: [...new Set(D.vertrek(q.id, t, 12).map((r) => r.destination))] })), rows: rows.map(kort) };
}
/** All departures of one stop on the day of moment t, per line and direction: [{nr, kleur, tekst, naar, uren: Map(hour of the service day, [minutes])}]. */
export function dag(D, ids, t) {
  const k = klok.delen(t), van = t - ((k.uur < 4 ? k.uur + 20 : k.uur - 4) * 3600 + k.min * 60 + k.sec), G = new Map();
  for (const id of ids) for (const r of D.vertrek(id, van, 500)) { if (r.time > van + 86400) break; const key = `${r.line}|${r.destination}`; let g = G.get(key); if (!g) G.set(key, g = { nr: r.line, kleur: r.color, tekst: r.text, naar: r.destination, uren: new Map(), n: 0 }); const [u, m] = r.klok.split(':').map(Number), uur = u < 4 ? u + 24 : u; if (!g.uren.has(uur)) g.uren.set(uur, []); g.uren.get(uur).push(m); g.n++; }
  for (const g of G.values()) g.uren = new Map([...g.uren].sort((a, b) => a[0] - b[0])); return [...G.values()].sort((a, b) => b.n - a.n);
}
