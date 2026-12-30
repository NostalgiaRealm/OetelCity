// Writes kruispunten.js: the real traffic signals and zebra crossings of the city, from the downloaded map data. Run it again when data/raw/stad is newer: node src/game/verkeer/kruispunten-maken.mjs
import fs from 'node:fs';
import path from 'node:path';
import { wgs2rd } from '../../../tools/lib/raw.mjs';
const ROOT = path.resolve(import.meta.dirname, '../../..'), R = path.join(ROOT, 'data/raw/stad'), X0 = 149230, Y0 = 411175, seinen = [], zebras = [], palen = new Map(), dm = (x, y) => [Math.round((x - X0) * 10), Math.round((Y0 - y) * 10)], wgs = (lat, lon) => { const [x, y] = wgs2rd(lat, lon); return [Math.round(x * 10), Math.round(-y * 10)]; }, mid = (g) => { while (Array.isArray(g[0])) g = g[0]; return g; };
for (const e of JSON.parse(fs.readFileSync(path.join(R, 'osm/poi.json'))).elements) { const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon; if (!lat) continue; const p = wgs(lat, lon); if (t.highway === 'traffic_signals') seinen.push(p); else if (t.highway === 'crossing' && (t['crossing:markings'] === 'zebra' || t.crossing === 'zebra' || t.crossing_ref === 'zebra')) zebras.push(p); }
for (const f of fs.readdirSync(path.join(R, 'bgt/paal'))) for (const q of JSON.parse(fs.readFileSync(path.join(R, 'bgt/paal', f))).features ?? []) if (q.properties.plus_type === 'verkeersregelinstallatiepaal' && !q.properties.eind_registratie) { const g = mid(q.geometry.coordinates), p = g[1] > 1000 ? dm(g[0], g[1]) : wgs(g[1], g[0]); palen.set(p.join(), p); }
const uit = (l) => l.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p.join()).join(' ');
fs.writeFileSync(path.join(import.meta.dirname, 'kruispunten.js'), `// Made by kruispunten-maken.mjs, do not edit. Real places in the city, world metres (x east, z south): [[x, z], ...] sorted by x.
//   SEINEN   traffic signals, ${seinen.length} (OpenStreetMap highway=traffic_signals; (c) OpenStreetMap contributors, ODbL)
//   ZEBRAS   zebra crossings, ${zebras.length} (OpenStreetMap highway=crossing with zebra markings)
//   PALEN    posts that carry a signal, ${palen.size} (BGT, type verkeersregelinstallatiepaal; the municipality has not registered all of them)
const lees = (s) => s.split(' ').map((p) => p.split(',').map((v) => v / 10));
export const SEINEN = lees('${uit(seinen)}');
export const ZEBRAS = lees('${uit(zebras)}');
export const PALEN = lees('${uit([...palen.values()])}');
`); console.log(seinen.length, zebras.length, palen.size);
