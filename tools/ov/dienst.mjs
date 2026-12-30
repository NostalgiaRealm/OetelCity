// Makes public/ov/dienst.ocb (timetable, lines, stops) and public/ov/paden.ocb (the way of every bus and train) from the national open data.
//   node tools/ov/dienst.mjs [--vers]     --vers reads the big GTFS file again even when it did not change
// New timetable: put the newest http://gtfs.ovapi.nl/nl/gtfs-nl.zip in data/raw/stad/ov/ and run this. docs/ov.md tells the rest. Format: see the top of src/transit/dienst.js.
import { bomen } from './overwegen.mjs';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { encode } from '../../src/world/codec.js';
import { ROOT, RD0 } from '../stad/tegels.mjs';
import { verzamel, buiten, WERK } from './verzamel.mjs';
import { maakPaden } from './paden.mjs';
import { LIJNEN, FORMULES, SOORT } from './lijnen.mjs';
import { WISSEL, PLEK } from './correcties.mjs';

const t0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a), UIT = path.join(ROOT, 'public/ov');
const u = await verzamel({ vers: process.argv.includes('--vers'), say }), S = new Map(u.stops.map((s) => [s.id, s])), R = new Map(u.routes.map((r) => [r.route_id, r]));

// ---- the days: day 0 = the first date in the data, one bit per day
const dates = [...new Set(Object.values(u.services).flat())].sort(), iso = (s) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`, nr = (s) => Math.round(Date.parse(`${iso(s)}T00:00:00Z`) / 864e5), D0 = nr(dates[0]), DAYS = nr(dates.at(-1)) - D0 + 1;

// ---- which trips: those with a stop, or a piece of their way, inside a tile
const inside = new Map(); const raakt = (t) => { const k = t.shape || t.st.map((s) => s[0]).join(); let v = inside.get(k); if (v === undefined) { v = t.st.some((s) => buiten(S.get(s[0]).x, S.get(s[0]).y) === 0) || (u.shapes[t.shape] ?? []).some((p) => buiten(p[0], p[1]) === 0); inside.set(k, v); } return v; };
const trips = u.trips.filter(raakt); say(`trips ${u.trips.length}, in the city ${trips.length}`);

// ---- texts and stops
const texts = [''], tix = new Map([['', 0]]), txt = (s) => { s = (s ?? '').trim(); let i = tix.get(s); if (i === undefined) { i = texts.length; texts.push(s); tix.set(s, i); } return i; };
const Q = new Map(u.quays.map((q) => [q.quaycode, q])), halte = [], hix = new Map(), served = new Set(trips.flatMap((t) => t.st.map((s) => s[0])));
const num = (v) => +(+v).toFixed(2), town = (s) => { const k = s.indexOf(', '); return k > 0 ? [s.slice(k + 2), s.slice(0, k)] : [s, '']; };
const uitrusting = (q) => { // what stands at the stop, from the stop register; only what is there
  const e = {}, y = (k) => q[k] === 'true'; if (y('shelter')) e.abri = y('shelterpublicity') ? 2 : 1; if (y('passengerinformationdisplay')) e.dris = q.passengerinformationdisplaytype || 1; if (q.stopsign === 'true') e.paal = q.stopsigntype || 'standaard'; if (y('seatavailable')) e.bank = 1; if (y('leantosupport')) e.leun = 1; if (y('bins')) e.bak = 1; if (y('bicycleparking')) e.fiets = +q.numberofbicycleplaces || 1; if (y('timetableinformation')) e.tijden = 1; if (y('infounit')) e.info = 1; if (y('routenetworkmap')) e.kaart = 1; if (y('illuminatedstop')) e.licht = 1; if (y('audiobutton')) e.audio = 1; if (y('ovccharging')) e.ov = 1; if (y('guidelines')) e.lijn = 1; if (y('tactilegroundsurfaceindicator') || y('groundsurfaceindicator')) e.noppen = 1; if (y('markedkerb')) e.rand = 1; if (y('ramp')) e.helling = 1;
  if (q.quayshapetype && q.quayshapetype !== 'unknown') e.vorm = q.quayshapetype; for (const [k, n] of [['baylength', 'lengte'], ['kerbheight', 'stoep'], ['liftedpartlength', 'hoog'], ['boardingpositionwidth', 'breed'], ['embaymentwidth', 'kom'], ['bayentranceangles', 'in'], ['bayexitangles', 'uit']]) if (+q[k] > .05) e[n] = +q[k]; return e;
};
const place = (s) => { // stop of the timetable -> index in the list
  let i = hix.get(s.id); if (i !== undefined) return i; i = halte.length; hix.set(s.id, i); const train = !!s.zone?.startsWith('IFF:'), q = Q.get(WISSEL[s.id] ?? s.quay), [n, t] = train ? [s.name, ''] : town(s.name), h = { id: s.id, n, x: num(s.x), z: num(-s.y) };
  if (t) h.t = t; if (train) h.k = 1; if (s.near || q) h.b = 1; if (s.platform) h.p = s.platform; else if (q?.stopsidecode) h.p = q.stopsidecode; if (s.parent) h.g = s.parent;
  if (q) { h.q = q.quaycode.slice(5); h.x = num(q['rd-x'] - RD0.x); h.z = num(RD0.y - q['rd-y']); h.r = +q.compassdirection; h.o = q.placename; h.e = uitrusting(q); if (q.street) h.s = q.street; }
  const c = PLEK[s.id]; if (c) { h.x = c.x; h.z = -c.y; h.r = c.r; } halte.push(h); return i;
};
for (const s of u.stops) if (served.has(s.id) && s.near) place(s);
const bediend = new Set(u.stops.filter((s) => hix.has(s.id)).map((s) => s.quay)); // quays that exist but have no service in this timetable: the pole may still stand there
for (const q of u.quays) if (!bediend.has(q.quaycode) && q.quaystatus === 'available' && buiten(q['rd-x'] - RD0.x, q['rd-y'] - RD0.y) === 0) { const h = { id: `Q${q.quaycode.slice(5)}`, n: q.quayname, t: q.placetown, x: num(q['rd-x'] - RD0.x), z: num(RD0.y - q['rd-y']), b: 1, r: +q.compassdirection, q: q.quaycode.slice(5), o: q.placename, e: uitrusting(q), leeg: 1 }; if (q.stopsidecode) h.p = q.stopsidecode; if (q.street) h.s = q.street; halte.push(h); }
const NEAR = halte.length; for (const s of u.stops) if (served.has(s.id)) place(s);

// ---- lines, patterns (line, texts and stops), profiles (minutes between the stops) and trips
const lines = [], lix = new Map(), line = (r) => { const k = `${r.agency_id}|${r.route_short_name}`; let i = lix.get(k); if (i === undefined) { i = lines.length; lix.set(k, i); const train = r.route_type === '2', nm = train && /Nachttrein/.test(r.route_short_name) ? 'NT32700' : r.route_short_name, x = LIJNEN[nm] ?? {}; if (!LIJNEN[nm]) console.warn('line without a description in lijnen.mjs:', nm); lines.push({ nr: nm, naam: x.naam ?? r.route_long_name.replace(/\s+/g, ' '), wie: r.agency_id === 'NS' ? 'NS' : /RRREIS/.test(r.agency_id) ? 'Arriva (RRReis)' : 'Arriva' + (train ? '' : ' (Bravo)'), k: train ? 1 : 0, kleur: x.kleur ?? (r.route_color ? `#${r.route_color}` : FORMULES[x.f]?.kleur ?? '#6d2077'), tekst: x.tekst ?? (r.route_text_color ? `#${r.route_text_color}` : '#ffffff'), f: x.f ?? (train ? 'trein' : 'streek'), v: x.v ?? (train ? ['virm4'] : ['u12']), ...(x.via && { via: x.via }) }); } return i; };
const legs = [], gix = new Map(), pats = [], pix = new Map(), profs = [], fix = new Map(), sets = [], six = new Map(), ritten = new Map();
const leg = (a, b, t, da, db, train) => { const k = `${a}>${b}|${train ? S.get(a).platform + S.get(b).platform : `${t.shape}`}`; let i = gix.get(k); if (i === undefined) { i = legs.length; gix.set(k, i); legs.push({ a, b, train, shape: t.shape, da, db, nr: new Set() }); } legs[i].nr.add(R.get(t.route).route_short_name); return i; };
for (const t of trips) {
  const r = R.get(t.route), train = r.route_type === '2', st = t.st, isn = (s) => S.get(s[0]).near || buiten(S.get(s[0]).x, S.get(s[0]).y) < 60; let a = st.findIndex(isn), b = st.findLastIndex(isn);
  if (a < 0) { const l = u.shapes[t.shape], i = l.findIndex((p) => buiten(p[0], p[1]) === 0), j = l.findLastIndex((p) => buiten(p[0], p[1]) === 0); a = Math.max(0, st.findLastIndex((s) => s[6] <= l[i][2])); b = Math.min(st.length - 1, st.findIndex((s) => s[6] >= l[j][2])); a++; b--; } // rides through without a stop
  const w0 = Math.max(0, a - 1), w1 = Math.min(st.length - 1, b + 1), key = [t.route, t.head, t.long, train ? '' : t.shape, w0, w1, st.map((s) => `${s[0]},${s[3]},${s[4]},${s[5]}`).join(';')].join('|'); let p = pix.get(key);
  if (p === undefined) { p = pats.length; pix.set(key, p); const L = []; for (let i = w0; i < w1; i++) L.push(leg(st[i][0], st[i + 1][0], t, st[i][6], st[i + 1][6], train)); let head = t.head; pats.push({ line: line(r), dir: t.dir, long: txt(t.long), w0, w1, stops: st.map((s) => hix.get(s[0])), heads: st.map((s) => txt(head = s[3] || head)), flags: st.map((s) => s[4] | s[5] << 2), legs: L }); }
  const base = st[w0][2], pr = []; let m = base; for (let i = w0; i <= w1; i++) { const A = i === w0 ? base : st[i][1], D = st[i][2]; pr.push((A - m) / 60, (D - A) / 60); m = D; } if (pr.some((v) => v < 0 || v > 255 || v % 1)) throw new Error(`odd times in trip ${t.id}: ${pr}`);
  const pk = pr.join(); let f = fix.get(pk); if (f === undefined) { f = profs.length; fix.set(pk, f); profs.push(pr); }
  const k = `${p}|${f}|${base / 60}|${train ? t.nr : 0}`; let q = ritten.get(k); if (!q) ritten.set(k, q = { p, f, s: base / 60, nr: train ? +t.nr || 0 : 0, d: new Uint8Array(Math.ceil(DAYS / 8)) }); for (const d of u.services[t.service]) { const i = nr(d) - D0; q.d[i >> 3] |= 1 << (i & 7); }
}
const T = [...ritten.values()].sort((a, b) => a.p - b.p || a.s - b.s || a.f - b.f || a.nr - b.nr); for (const q of T) { const k = Buffer.from(q.d).toString('latin1'); let i = six.get(k); if (i === undefined) { i = sets.length; six.set(k, i); sets.push(q.d); } q.set = i; }
say(`lines ${lines.length}, stops in the city ${NEAR}, all ${halte.length}, patterns ${pats.length}, profiles ${profs.length}, trips ${T.length}, day sets ${sets.length}, legs ${legs.length}`);

// ---- the ways
fs.writeFileSync(path.join(WERK, 'legs.json'), JSON.stringify({ legs: legs.map((g) => ({ ...g, nr: [...g.nr] })), halte, hix: [...hix] }));
const paden = await maakPaden(legs, { u, S, halte, hix, say }), P = pats.flatMap((p) => [p.line, p.dir, p.long, p.stops.length, p.w0, p.w1, ...p.stops, ...p.heads, ...p.flags, ...p.legs.map((i) => paden.van[i])]);
const dagen = dates.map((d) => { const i = nr(d) - D0; let n = 0; for (const q of T) if (q.d[i >> 3] >> (i & 7) & 1) n++; return n; });

const meta = { v: 1, bomen: bomen(), bron: `OVapi GTFS NL, version ${u.feed.feed_version}`, gemaakt: new Date().toISOString().slice(0, 10), eerste: iso(dates[0]), dagen: DAYS, buitenom: 'Before the first and after the last day the same weekday of the nearest ordinary week is used; that is an assumption, not a timetable.', lijnen: lines, teksten: texts, haltes: halte, stad: NEAR, soorten: SOORT, patronen: pats.length };
fs.mkdirSync(UIT, { recursive: true }); const write = (f, m, s) => { const b = zlib.gzipSync(encode(m, s), { level: 9 }); fs.writeFileSync(path.join(UIT, f), b); say(f, `${(b.length / 1024).toFixed(0)} kB`); };
write('dienst.ocb', meta, { pat: { t: 'u16', d: P, raw: true }, prof: { t: 'u8', d: profs.flat(), raw: true }, profN: { t: 'u8', d: profs.map((p) => p.length / 2) }, sets: { t: 'u8', d: Buffer.concat(sets.map((s) => Buffer.from(s))), raw: true }, tP: { t: 'u16', d: T.map((q) => q.p) }, tF: { t: 'u16', d: T.map((q) => q.f) }, tS: { t: 'u16', d: T.map((q) => q.s) }, tD: { t: 'u16', d: T.map((q) => q.set) }, tN: { t: 'u16', d: T.map((q) => q.nr) } });
write('paden.ocb', paden.meta, paden.streams);
fs.writeFileSync(path.join(WERK, 'verslag.json'), JSON.stringify({ dates, dagen, lines: lines.map((l, i) => [l.nr, l.naam, T.filter((q) => pats[q.p].line === i).length]) }));
