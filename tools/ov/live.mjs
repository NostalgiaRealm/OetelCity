// Compares the timetable of the game with the live departures of the buses (OVapi, open data), twelve stops in one request. A free service: only now and then, and not at night (nothing drives).
//   node tools/ov/live.mjs [stop[:bay] ...]
import { fileURLToPath } from 'node:url';
import { load, haltes, vertrek } from '../../src/transit/dienst.js';
import { lees, tijd } from '../../src/transit/klok.js';
await load({ map: fileURLToPath(new URL('../../public/ov/', import.meta.url)) }); const arg = process.argv.slice(2), namen = arg.length ? arg : ['Centraal Station:D', 'Centraal Station:F', 'Centraal Station:H', 'Orthenseweg', 'Aartshertogenlaan', 'J. Bosch Ziekenhuis', 'Vlijmenseweg', 'Van Grobbendoncklaan', 'Hambakenweg', 'Maasoever', 'Stadion', 'Hertog Hendriksingel'];
const H = namen.map((n) => { const [naam, bay] = n.split(':'), h = haltes().find((h) => h.kind === 'bus' && h.name === naam && (!bay || h.platform === bay) && h.served && h.code); return h ? { ...h, ids: haltes().filter((q) => q.code === h.code).map((q) => q.id) } : console.log('no such stop:', n); }).filter(Boolean); // several stops of the timetable may share one code
const r = await fetch(`http://v0.ovapi.nl/tpc/${H.map((h) => h.code).join(',')}/departures`, { headers: { 'user-agent': 'opendata-fetch/1.0' } }); if (!r.ok) { console.log('refused:', r.status, '- try again in 10 minutes'); process.exit(1); }
const live = await r.json(), nu = lees(new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' }).replace(' ', 'T').slice(0, 16)) + 60, sleutel = (t, l) => `${tijd(t)} ${l}`; let gelijk = 0, anders = 0;
for (const h of H) {
  const P = Object.values(live[h.code]?.Passes ?? {}).map((p) => ({ t: lees(String(p.TargetDepartureTime).slice(0, 16)), l: String(p.LinePublicNumber), s: String(p.TripStopStatus), d: String(p.DestinationName50) })).filter((p) => p.t >= nu); if (!P.length) { console.log(`${h.name}${h.platform ? ' ' + h.platform : ''}: nothing live`); continue; }
  const eind = Math.max(...P.map((p) => p.t)), M = vertrek(h.ids, nu, 90).filter((v) => v.time <= eind), a = new Map(P.map((p) => [sleutel(p.t, p.l), p])), b = new Map(M.map((v) => [sleutel(v.time, v.line), v])), mis = [...a.keys()].filter((k) => !b.has(k)), extra = [...b.keys()].filter((k) => !a.has(k));
  gelijk += a.size - mis.length; anders += mis.length + extra.length; console.log(`${h.name}${h.platform ? ' ' + h.platform : ''} ${tijd(nu)}-${tijd(eind)}: ${a.size - mis.length} the same${mis.length ? `; only live: ${mis.slice(0, 6).join(', ')}` : ''}${extra.length ? `; only in the game: ${extra.slice(0, 6).join(', ')}` : ''}`);
}
const l8 = Object.values(live).some((v) => Object.values(v.Passes ?? {}).some((p) => String(p.LinePublicNumber) === '8')); console.log(`${gelijk} departures the same, ${anders} different${l8 ? '' : '; line 8 is not in the live service at all'}`);
