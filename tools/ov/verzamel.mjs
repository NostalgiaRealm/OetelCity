// Step 1 of the timetable: everything about the city out of the national files (GTFS, stop register), kept in .werk/ov/ so that later steps are quick.
// Coordinates in the result are world metres with y = NORTH (like the bake); the browser files use z = -y.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, STAD, TILES, TILE, RD0 } from '../stad/tegels.mjs';
import { regels, tabel, velden } from './gtfs.mjs';
import { perrons } from './chb.mjs';

export const OV = path.join(STAD, 'ov'), WERK = path.join(ROOT, '.werk/ov');
/** Distance (m) from a point to the modelled city: 0 inside a tile. */
export function buiten(x, y) { let d = 1e9; for (const [tx, ty] of TILES) { const a = Math.max(tx * TILE - TILE / 2 - x, 0, x - tx * TILE - TILE / 2), b = Math.max(ty * TILE - TILE / 2 - y, 0, y - ty * TILE - TILE / 2), q = Math.hypot(a, b); if (q < d) { d = q; if (!q) break; } } return d; }
/** WGS84 to RD New minus the origin of the city; the polynomial of Schreutelkamp & Strang van Hees, error below 0.25 m (same as tools/lib/raw.mjs, which depends on one tile). */
export function rd(lat, lon) {
  const f = .36 * (lat - 52.15517440), l = .36 * (lon - 5.38720621);
  return [155000 + 190094.945 * l - 11832.228 * f * l - 114.221 * f * f * l - 32.391 * l ** 3 - .705 * f - 2.34 * f ** 3 * l - .608 * f * l ** 3 - .008 * l * l + .148 * f * f * l ** 3 - RD0.x,
    463000 + 309056.544 * f + 3638.893 * l * l + 73.077 * f * f - 157.984 * f * l * l + 59.788 * f ** 3 + .433 * l - 6.439 * f * f * l * l - .032 * f * l + .092 * l ** 4 - .054 * f * l ** 4 - RD0.y];
}
const sec = (s) => { const a = s.split(':'); return +a[0] * 3600 + +a[1] * 60 + +a[2]; };
/** {feed, agencies, routes, services: {id: [dates]}, stops, quays, shapes, trips: [{id, route, service, head, nr, long, dir, shape, st: [[stop, arr, dep, headsign, pickup, dropoff, dist]]}]} */
export async function verzamel({ zip = path.join(OV, 'gtfs-nl.zip'), marge = 400, vers = false, say = console.log } = {}) {
  const st = fs.statSync(zip), sleutel = `${st.size}-${Math.round(st.mtimeMs)}-${marge}-2`, uit = path.join(WERK, 'uittreksel.json');
  if (!vers && fs.existsSync(uit)) { const j = JSON.parse(fs.readFileSync(uit, 'utf8')); if (j.sleutel === sleutel) return j; }
  const stops = await tabel(zip, 'stops.txt'), near = new Set(), byId = new Map();
  for (const s of stops) { [s.x, s.y] = rd(+s.stop_lat, +s.stop_lon); byId.set(s.stop_id, s); if (s.location_type !== '1' && buiten(s.x, s.y) <= marge) near.add(s.stop_id); }
  say(`stops ${stops.length}, in the city ${near.size}`);
  const keep = new Map(); let cur = null, buf = [], hit = false, n = 0; const flush = () => { if (hit) keep.set(cur, buf); buf = []; hit = false; };
  await regels(zip, 'stop_times.txt', (l) => { n++; const a = l.indexOf(','), id = l.slice(0, a); if (id !== cur) { flush(); cur = id; } buf.push(l); const b = l.indexOf(',', a + 1); if (near.has(l.slice(b + 1, l.indexOf(',', b + 1)))) hit = true; }); flush();
  say(`stop times ${n}, trips through the city ${keep.size}`);
  const trips = (await tabel(zip, 'trips.txt', (r) => keep.has(r.trip_id))).map((t) => ({ id: t.trip_id, rt: t.realtime_trip_id, route: t.route_id, service: t.service_id, head: t.trip_headsign, nr: t.trip_short_name, long: t.trip_long_name, dir: +t.direction_id, shape: t.shape_id, block: t.block_id,
    st: keep.get(t.trip_id).map(velden).sort((a, b) => a[1] - b[1]).map((v) => [v[2], sec(v[4]), sec(v[5]), v[3], +v[6] || 0, +v[7] || 0, +v[9] || 0]) }));
  const R = new Set(trips.map((t) => t.route)), S = new Set(trips.map((t) => t.service)), H = new Set(trips.map((t) => t.shape)), used = new Set(trips.flatMap((t) => t.st.map((s) => s[0])));
  const routes = await tabel(zip, 'routes.txt', (r) => R.has(r.route_id)), agencies = await tabel(zip, 'agency.txt'), [feed] = await tabel(zip, 'feed_info.txt'), services = {}, shapes = {};
  for (const c of await tabel(zip, 'calendar.txt', (r) => S.has(r.service_id)) ?? []) { const w = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], day = (s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6)); for (let d = day(c.start_date); d <= day(c.end_date); d += 864e5) if (c[w[new Date(d).getUTCDay()]] === '1') (services[c.service_id] ??= []).push(new Date(d).toISOString().slice(0, 10).replace(/-/g, '')); }
  for (const c of await tabel(zip, 'calendar_dates.txt', (r) => S.has(r.service_id))) { const l = services[c.service_id] ??= []; if (c.exception_type === '1') l.push(c.date); else { const i = l.indexOf(c.date); if (i >= 0) l.splice(i, 1); } }
  await regels(zip, 'shapes.txt', (l) => { const v = l.split(','); if (H.has(v[0])) { const p = rd(+v[2], +v[3]); (shapes[v[0]] ??= []).push([+v[1], Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100, +v[4]]); } }); for (const s of Object.values(shapes)) { s.sort((a, b) => a[0] - b[0]); for (const p of s) p.shift(); }
  const list = stops.filter((s) => used.has(s.stop_id)).map((s) => ({ id: s.stop_id, name: s.stop_name, x: Math.round(s.x * 100) / 100, y: Math.round(s.y * 100) / 100, platform: s.platform_code, parent: s.parent_station, parentName: byId.get(s.parent_station)?.stop_name ?? '', quay: s.stop_ifopt, zone: s.zone_id, near: near.has(s.stop_id) }));
  const bx = [1e9, 1e9, -1e9, -1e9]; for (const [tx, ty] of TILES) { bx[0] = Math.min(bx[0], tx * TILE - TILE / 2); bx[1] = Math.min(bx[1], ty * TILE - TILE / 2); bx[2] = Math.max(bx[2], tx * TILE + TILE / 2); bx[3] = Math.max(bx[3], ty * TILE + TILE / 2); }
  const quays = await perrons(path.join(OV, 'chb.xml.gz'), [bx[0] + RD0.x - marge, bx[1] + RD0.y - marge, bx[2] + RD0.x + marge, bx[3] + RD0.y + marge], new Set(list.filter((s) => s.near).map((s) => s.quay)));
  say(`trips ${trips.length}, routes ${routes.length}, services ${S.size}, shapes ${H.size}, quays ${quays.length}`);
  const out = { sleutel, feed, agencies, routes, services, stops: list, quays, shapes, trips }; fs.mkdirSync(WERK, { recursive: true }); fs.writeFileSync(uit, JSON.stringify(out)); return out;
}
if (process.argv[1]?.endsWith('verzamel.mjs')) { const t = Date.now(); await verzamel({ vers: true }); console.log(`${((Date.now() - t) / 1000).toFixed(1)} s`); }
