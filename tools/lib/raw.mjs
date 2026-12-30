// Readers for the raw data. Everything is returned in LOCAL metres: x = east, y = north (RD minus origin).
import fs from 'node:fs';
import path from 'node:path';
import { fromArrayBuffer } from 'geotiff';
import pc from 'polygon-clipping';
import { simplifyShared } from './simplify.mjs';
import { RAW, ORIGIN, HALF, MARGIN } from '../config.mjs';

const json = (f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
// whole 1/1024 m: the same in every tile, and exact in the sums of the clipping library (with rounding errors in them it could go round in circles for ever)
const fijn = (v) => Math.round(v * 1024) / 1024, loc = (p) => [fijn(p[0] - ORIGIN.x), fijn(p[1] - ORIGIN.y)];

/** Current BGT objects only. geom kinds: polys = [[outer, ...holes], ...], line = [...], point = [x,y]. */
const COVER = ['waterdeel', 'ondersteunendwaterdeel', 'wegdeel', 'ondersteunendwegdeel', 'onbegroeidterreindeel', 'begroeidterreindeel', 'pand', 'scheiding_vlak', 'overbruggingsdeel'];
const cache = new Map();
export function bgt(name) {
  if (!cache.size) { // the planar cover is simplified in one go (5 cm) so that neighbours keep matching borders
    const sets = COVER.map((n) => [n, load(n)]), ref = []; for (const [, l] of sets) for (const o of l) for (const p of o.polys ?? []) p.forEach((_, i) => ref.push([p, i]));
    simplifyShared(ref.map(([p, i]) => p[i]), .05).forEach((r, k) => { ref[k][0][ref[k][1]] = r; });
    for (const [n, l] of sets) cache.set(n, l);
  }
  if (!cache.has(name)) cache.set(name, load(name).map(inStukken));
  return cache.get(name);
}
/** Canopies along a whole shopping street are cut into pieces of at most 32 m (the same ones in every tile): each piece then belongs to the house it touches and to one tile. */
function inStukken(o) {
  if (!o.polys || !/luifel|overkapping/.test(`${o.p.plus_type} ${o.p.type}`)) return o;
  o.polys = o.polys.flatMap((p) => {
    const X = p[0].map((q) => q[0]), Y = p[0].map((q) => q[1]), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Y), d = Math.max(...Y), S = 32, r = []; if (Math.max(b - a, d - c) < 40) return [p];
    for (let j = Math.floor(c / S); j * S < d; j++) for (let i = Math.floor(a / S); i * S < b; i++) { const x = i * S, y = j * S; try { r.push(...pc.intersection([p], [[[x, y], [x + S, y], [x + S, y + S], [x, y + S], [x, y]]])); } catch { return [p]; } }
    return r.map((q) => q.map((k) => k.map((v) => v.map(fijn))));
  });
  return o;
}
function load(name) {
  const out = [];
  for (const f of json(`bgt/${name}.json`).features) {
    const p = f.properties, g = f.geometry;
    if (!g || p.eind_registratie || p.termination_date) continue;
    const o = { id: p.lokaal_id, level: p.relatieve_hoogteligging ?? 0, p };
    if (g.type === 'Polygon') o.polys = [g.coordinates.map((r) => r.map(loc))];
    else if (g.type === 'MultiPolygon') o.polys = g.coordinates.map((q) => q.map((r) => r.map(loc)));
    else if (g.type === 'LineString') o.lines = [g.coordinates.map(loc)];
    else if (g.type === 'MultiLineString') o.lines = g.coordinates.map((l) => l.map(loc));
    else if (g.type === 'Point') o.point = loc(g.coordinates);
    else if (g.type === 'MultiPoint') o.point = loc(g.coordinates[0]);
    else continue;
    out.push(o);
  }
  return name === 'pand' ? metJong(out) : out;
}
/** Young buildings of the building register (tools/stad/jong.mjs): id -> { jaar, vloer, won, h, kap, vervang, bij, polys }, in local metres. */
let JONG; export function jong() {
  if (JONG) return JONG; JONG = new Map(); const f = path.join(RAW, 'bag/jong.json'); if (!fs.existsSync(f)) return JONG;
  for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).panden) { const k = e.kap, polys = e.polys.map((p) => p.map((r) => r.map(loc))), q = polys[0][0][0], dv = k && q[1] * k.u[0] - q[0] * k.u[1]; JONG.set(e.id, { ...e, polys, kap: k && { ...k, v0: k.v0 + dv, v1: k.v1 + dv } }); }
  return JONG;
}
/** The map (BGT) lags behind with new buildings: their outline from the register takes the place of the old one. */
function metJong(out) {
  const nieuw = [...jong().values()].filter((e) => e.bij), weg = new Set(nieuw.map((e) => e.id)); if (!nieuw.length) return out;
  return [...out.filter((o) => !weg.has(o.p.bag_pnd)), ...nieuw.map((e) => ({ id: `jong-${e.id}`, level: 0, p: { lokaal_id: `jong-${e.id}`, bag_pnd: e.id, relatieve_hoogteligging: 0 }, polys: e.polys }))];
}

/** WGS84 to RD New: the published RDNAPTRANS polynomial approximation (Schreutelkamp & Strang van Hees), error < 0.25 m. */
export function wgs2rd(lat, lon) {
  const f = 0.36 * (lat - 52.15517440), l = 0.36 * (lon - 5.38720621);
  const x = 155000 + 190094.945 * l - 11832.228 * f * l - 114.221 * f * f * l - 32.391 * l ** 3 - 0.705 * f
    - 2.34 * f ** 3 * l - 0.608 * f * l ** 3 - 0.008 * l * l + 0.148 * f * f * l ** 3;
  const y = 463000 + 309056.544 * f + 3638.893 * l * l + 73.077 * f * f - 157.984 * f * l * l + 59.788 * f ** 3
    + 0.433 * l - 6.439 * f * f * l * l - 0.032 * f * l + 0.092 * l ** 4 - 0.054 * f * l ** 4;
  return [x - ORIGIN.x, y - ORIGIN.y];
}
/** Corrections of the map: a way that runs through something built later goes round it, by these extra points (RD, in the direction of the way); they come where the detour is shortest. */
const OMWEG = {
  'way/49069748': [[153319.9, 414251.3], [153326.4, 414266.5]], // De Driesprong: past the terrace of number 11 (its outline is in d8-centrum.mjs), over the free pavement 4 m further west
};
export function osm(name) {
  const om = (l, id) => { const q = OMWEG[id]?.map((p) => [p[0] - ORIGIN.x, p[1] - ORIGIN.y]); if (!q || !(l?.length > 1)) return l; const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); let i = 0, best = 1e9; for (let k = 0; k + 1 < l.length; k++) { const v = d(l[k], q[0]) + d(q.at(-1), l[k + 1]) - d(l[k], l[k + 1]); if (v < best) { best = v; i = k; } } return [...l.slice(0, i + 1), ...q, ...l.slice(i + 1)]; };
  return json(`osm/${name}.json`).elements.map((e) => {
    const c = e.center ?? (e.lat != null ? e : null);
    return { id: `${e.type}/${e.id}`, tags: e.tags ?? {}, point: c && wgs2rd(c.lat, c.lon),
      line: om(e.geometry?.map((g) => wgs2rd(g.lat, g.lon)), `${e.type}/${e.id}`),
      rings: e.members?.filter((m) => m.role === 'outer' && m.geometry).map((m) => m.geometry.map((g) => wgs2rd(g.lat, g.lon))) };
  });
}
export const pand3d = () => json('3dbag/pand.json');

/** AHN raster as {n, res, min, a}: row 0 is the SOUTH edge, a[j*n+i] covers local x = min+(i+.5)*res. NaN = no data. */
export async function ahn(name) {
  const bin = path.join(RAW, `ahn/${name}.i16`);
  if (fs.existsSync(bin)) { // cut from the city download by tools/stad/snij.mjs: int16 centimetres, row 0 = south
    const b = fs.readFileSync(bin), v = new Int16Array(b.buffer, b.byteOffset, b.length / 2), n = Math.sqrt(v.length), a = new Float32Array(v.length); for (let i = 0; i < v.length; i++) a[i] = v[i] === -32768 ? NaN : v[i] / 100;
    return { n, h: n, res: (HALF + MARGIN) * 2 / n, min: -(HALF + MARGIN), a };
  }
  const b = fs.readFileSync(path.join(RAW, `ahn/${name}.tif`));
  const img = await (await fromArrayBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).getImage();
  const w = img.getWidth(), h = img.getHeight(), [src] = await img.readRasters();
  const nod = img.getGDALNoData(), a = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = src[(h - 1 - j) * w + i]; a[j * w + i] = v === nod || v > 1e4 || v < -100 ? NaN : v;
  }
  return { n: w, h, res: (HALF + MARGIN) * 2 / w, min: -(HALF + MARGIN), a, bbox: img.getBoundingBox() };
}

/** Layers of the municipality ('gemeente/lichtmasten') and ProRail ('prorail/<Service>_<nr>'), cut per tile: [{p: properties, point | lines | polys}] in local metres. */
export function laag(name) {
  const f = path.join(RAW, `${name}.json`); if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, 'utf8')).features.map((e) => { if (e.x != null) return { p: e, point: loc([e.x, e.y]) }; const g = e.geometry, o = { p: e.properties }; if (g.type === 'Point') o.point = loc(g.coordinates); else if (g.type === 'MultiPoint') o.point = loc(g.coordinates[0]); else if (g.type === 'LineString') o.lines = [g.coordinates.map(loc)]; else if (g.type === 'MultiLineString') o.lines = g.coordinates.map((l) => l.map(loc)); else if (g.type === 'Polygon') o.polys = [g.coordinates.map((r) => r.map(loc))]; else if (g.type === 'MultiPolygon') o.polys = g.coordinates.map((q) => q.map((r) => r.map(loc))); return o; });
}
/** Traffic signs (NDW): [{point, code: 'E6', bearing, side, tekst, road, ...}]. */
export const borden = () => laag('ndw/verkeersborden').map((b) => ({ ...b.p, point: b.point }));
