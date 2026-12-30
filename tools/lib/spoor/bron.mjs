// Raw railway data of the whole city in WORLD metres: [x east, y NORTH] from the Markt origin, whatever tile is baked. Used by the track graph (tools/ov) and by the bake.
//   prorail('Geleidingssysteem_28')   layers fetched for the city (data/raw/stad/prorail)
//   extra('Spoorgeometrie_11')        layers fetched by tools/ov/spoor-data.mjs (data/raw/stad/r1-spoor)
// Each returns [{p: properties, point | lines | polys}], like laag() in tools/lib/raw.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { STAD, RD0 } from '../../stad/tegels.mjs';
const loc = (p) => p.length > 2 ? [p[0] - RD0.x, p[1] - RD0.y, p[2]] : [p[0] - RD0.x, p[1] - RD0.y], cache = new Map();
function read(f) {
  if (cache.has(f)) return cache.get(f); const out = [];
  if (fs.existsSync(f)) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).features) {
    const g = e.geometry, o = { p: e.properties }; if (!g?.coordinates?.length) continue;
    if (g.type === 'Point') o.point = loc(g.coordinates); else if (g.type === 'MultiPoint') o.point = loc(g.coordinates[0]); else if (g.type === 'LineString') o.lines = [g.coordinates.map(loc)]; else if (g.type === 'MultiLineString') o.lines = g.coordinates.map((l) => l.map(loc));
    else if (g.type === 'Polygon') o.polys = [g.coordinates.map((r) => r.map(loc))]; else if (g.type === 'MultiPolygon') o.polys = g.coordinates.map((q) => q.map((r) => r.map(loc))); else continue;
    out.push(o);
  }
  cache.set(f, out); return out;
}
export const prorail = (name) => read(path.join(STAD, 'prorail', `${name}.json`));
export const extra = (name) => read(path.join(STAD, 'r1-spoor', `${name}.json`));

// ---- heights of the whole city: AHN per tile, 0.5 m, loaded when needed. x east, y north; NaN where nothing was measured (water, tunnels, outside the city)
const grids = new Map();
export function ahnAt(name, x, y) { // name: 'dtm' | 'dsm'
  const tx = Math.floor((x + 512) / 1024), ty = Math.floor((y + 512) / 1024), k = `${tx}_${ty}/ahn/${name}_05m.i16`;
  if (!grids.has(k)) { const f = path.join(STAD, 't', k); let a = null; if (fs.existsSync(f)) { const b = fs.readFileSync(f); a = new Int16Array(b.buffer, b.byteOffset, b.length / 2); } grids.set(k, a); }
  const a = grids.get(k); if (!a) return NaN; const n = Math.sqrt(a.length), v = a[Math.floor((y - ty * 1024 + 576) * 2) * n + Math.floor((x - tx * 1024 + 576) * 2)]; return v === undefined || v === -32768 ? NaN : v / 100;
}
