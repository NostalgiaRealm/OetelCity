// OSM/BGT points: shops and cafés on facades, street furniture, networks, street names, Markt polygon, parking bays.
import { winkelnaam } from './naam.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { osm, bgt } from './raw.mjs';
import { ringArea, open, segDist, hash, bbox, inPoly } from './geo.mjs';
import { N, RES, MIN, at } from './ground.mjs';
import { HALF, ORIGIN, RAW_CITY } from '../config.mjs';
import { SURFACE as S, NET, PROP, STREET_CELL } from '../../src/world/format.js';

const FOOD = /^(restaurant|cafe|pub|bar|fast_food|ice_cream|nightclub)$/, SERVICE = /^(bank|pharmacy|cinema|theatre|arts_centre|library|casino|dentist|clinic|post_office|community_centre)$/;
const mm = (v) => Math.round(v * 1000) / 1000;
/** Is a place inside this tile (m metres from its border)? Half open, so that every place belongs to exactly one tile. */
export const inside = (p, m = 0) => !!p && mm(p[0]) >= m - HALF && mm(p[1]) >= m - HALF && mm(p[0]) < HALF - m && mm(p[1]) < HALF - m;
/** The part of the segment a-b inside the tile as [t0, t1], or null. */
export function knipLijn(a, b) {
  let t0 = 0, t1 = 1; for (const k of [0, 1]) { const d = b[k] - a[k]; for (const [w, s] of [[-HALF, 1], [HALF, -1]]) { const u = (a[k] - w) * s, v = d * s; if (Math.abs(v) < 1e-9) { if (u < 0) return null; continue; } const t = -u / v; if (v > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } }
  return t1 - t0 > 1e-9 ? [t0, t1] : null;
}
/** A point of a-b, with the coordinate on the border exact and the other one in whole decimetres: the same in both tiles. */
export const opRand = (a, b, t) => { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [...p.map((v) => Math.abs(Math.abs(v) - HALF) < 1e-6 ? Math.sign(v) * HALF : Math.round(v * 10) / 10), ...(a[2] != null && b[2] != null ? [a[2] + (b[2] - a[2]) * t] : [])]; }; // third number: height, where there are several levels
const COL = [[38, 40, 44], [226, 220, 206], [34, 60, 48], [58, 62, 66], [222, 224, 224], [32, 42, 66], [44, 44, 46], [92, 34, 38], [96, 104, 92], [232, 228, 218], [74, 58, 46], [120, 122, 122], [48, 78, 88], [30, 32, 34], [158, 52, 42], [178, 142, 78], [206, 202, 192], [66, 86, 112]];

/** Shops and cafes, matched to facades. Also those just outside the tile (RAND metres): their shopfront may be on a building of this tile. */
const RAND = 40;
export function pois(facades, roof, bs) {
  const list = [];
  for (const e of osm('poi')) {
    const t = e.tags; if (!inside(e.point, -RAND)) continue;
    let cat = null, kind = null;
    if (t.shop && !/vacant|no/.test(t.shop)) cat = 'shop', kind = t.shop; else if (FOOD.test(t.amenity)) cat = 'food', kind = t.amenity; else if (SERVICE.test(t.amenity)) cat = 'service', kind = t.amenity;
    else if (/hotel|museum|guest_house|gallery|information/.test(t.tourism)) cat = 'tourism', kind = t.tourism; else if (/townhall|place_of_worship|marketplace/.test(t.amenity)) cat = 'landmark', kind = t.amenity; else if (t.office || t.craft) cat = 'office', kind = t.office ?? t.craft;
    if (cat) list.push({ id: e.id, name: winkelnaam(t), cat, kind, x: e.point[0], y: e.point[1], cuisine: t.cuisine, terrace: t.outdoor_seating === 'yes', h: hash(e.id), col: COL[hash(t.name ?? e.id) % COL.length] });
  }
  const G = new Map(); facades.forEach((f, i) => { if (!f.street || f.blind || f.top - f.base < 2.8) return; const w = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]); if (w < 2.1) return; f.cap = Math.max(1, Math.floor(w / 3.4)); const k = `${Math.floor((f.a[0] + f.b[0]) / 40)},${Math.floor((f.a[1] + f.b[1]) / 40)}`; if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  const shops = new Map(); let hit = 0;
  for (const p of list.filter((p) => p.cat !== 'landmark' && p.cat !== 'office')) {
    const o = at(p.x, p.y), own = roof.id[o]; if (bs[own]?.own) continue; let best = null; // landmarks draw their own ground floor
    const c = [Math.floor(p.x / 20), Math.floor(p.y / 20)];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of G.get(`${c[0] + a},${c[1] + b}`) ?? []) { const f = facades[i]; if ((shops.get(i)?.length ?? 0) >= f.cap) continue; const d = segDist(p.x, p.y, f.a, f.b) + (own >= 0 && f.bld !== own ? 14 : 0) - Math.min(3, Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) / 4); if (d < 32 && (!best || d < best.d)) best = { d, i }; }
    if (best) { if (!shops.has(best.i)) shops.set(best.i, []); shops.get(best.i).push(p); p.facade = best.i; hit++; }
  }
  for (const [i, l] of shops) { const f = facades[i], ux = f.b[0] - f.a[0], uy = f.b[1] - f.a[1]; l.sort((p, q) => (p.x - q.x) * ux + (p.y - q.y) * uy); }
  return { list, shops, hit };
}

export function props(dtm, dsm, surf, H) {
  const out = []; const add = (t, x, y, rot = 0, size = 0, info) => { if (inside([x, y])) out.push({ t, x, y, rot, size, info }); }, buiten = []; // buiten: trees just across the border, only for their shadow
  for (const t of bgt('vegetatieobject_punt')) { // tree height: highest AHN surface point within 2 m
    const [x, y] = t.point; if (!inside(t.point, -58)) continue; const o = at(x, y); if (surf[o] === S.BUILDING || surf[o] === S.WATER) continue; let m = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const v = dsm.a[o + b * N + a]; if (v > m) m = v; } const h = m - H(x, y), size = h > 2.5 && h < 32 ? h : 4.5; if (!inside(t.point)) buiten.push({ x, y, size }); else add(PROP.TREE, x, y, 0, size, h > 2.5 && h < 32 ? 1 : 0);
  }
  for (const t of bgt('bak')) add(/afvalbak/.test(t.p.plus_type) ? PROP.BIN : PROP.CONTAINER, ...t.point);
  const statues = [];
  for (const e of osm('poi')) { const t = e.tags; if (!inside(e.point)) continue; const o = at(...e.point), ok = surf[o] !== S.BUILDING && surf[o] !== S.WATER;
    if (t.amenity === 'bench' && ok) add(PROP.BENCH, ...e.point, t.direction ? (90 - +t.direction || 0) * Math.PI / 180 : (hash(e.id) % 4) * Math.PI / 2);
    else if (t.amenity === 'bicycle_parking' && ok) add(PROP.BIKE_RACK, ...e.point, 0, Math.min(14, Math.max(3, (+t.capacity || 12) * .4)));
    else if (t.amenity === 'fountain' || t.artwork_type === 'fountain') { if (ok) add(PROP.FOUNTAIN, ...e.point, 0, 2); }
    else if (t.tourism === 'artwork' && ok && !/mural|graffiti|painting|relief|streetart/.test(t.artwork_type ?? '')) { add(PROP.STATUE, ...e.point, 0, 2, t.name); statues.push({ name: t.name ?? 'Kunstwerk', x: e.point[0], y: e.point[1] }); } }
  return { out, statues, buiten };
}

// ---- what traffic must know of a road
const KIND = { motorway: 1, trunk: 2, primary: 3, secondary: 4, tertiary: 5, residential: 6, unclassified: 6, living_street: 7, service: 8, track: 9, busway: 10 };
export const KINDS = ['', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'service', 'track', 'busway'];
const IN = [, 100, 50, 50, 50, 50, 30, 15, 30, 30, 50], OUTSIDE = [, 100, 80, 80, 80, 60, 60, 15, 30, 30, 50]; // km/h without a sign, inside and outside the built-up area (chosen; OSM has the real one for nearly every road)
let kom; const builtUp = ([x, y]) => (kom ??= JSON.parse(fs.readFileSync(path.join(RAW_CITY, 'gemeente/kom.json'))).features.map((f) => f.geometry.coordinates).filter((c) => c.length)).some((c) => inPoly(x + ORIGIN.x, y + ORIGIN.y, c));
/** [kind, km/h, lanes] of a way, see "net.edges" in docs/city.md. Kind 10: only buses may drive there. */
function traffic(t, line) {
  const h = t.highway.replace(/_link$/, ''), bus = h === 'busway' || t.service === 'bus_lane' || (/^(yes|designated)$/.test(t.bus ?? t.psv ?? '') && (t.motor_vehicle ?? t.vehicle ?? t.access) === 'no'), kind = bus ? 10 : KIND[h] ?? 0; if (!kind) return [0, 0, 0];
  const n = parseInt(t.maxspeed), low = kind === 8 && /parking_aisle|driveway|drive-through/.test(t.service ?? ''), speed = n > 0 ? Math.min(130, n) : /walk|living/.test(t.maxspeed ?? '') || low ? 15 : (builtUp(line[line.length >> 1]) ? IN : OUTSIDE)[kind];
  return [kind, speed, Math.min(20, Math.round(+t.lanes) || (+(t['lanes:forward'] ?? 0) + +(t['lanes:backward'] ?? 0)) || 0)];
}
/** Paths and roads of this tile as nodes and edges. niv: the levels (ctx.niv, docs/city.md): with them, nodes and points on a bridge or in an underpass get their height, and roads in a tunnel take part where the bake has a lower level. */
export function network(surf, niv) {
  const nodes = [], map = new Map(), names = [], nid = new Map(), edges = [];
  const rand = (p) => Math.abs(p[0]) === HALF || Math.abs(p[1]) === HALF;
  const node = (p) => { const k = `${Math.round(p[0] * 5)},${Math.round(p[1] * 5)}`, l = map.get(k) ?? []; let i = l.find((i) => !(Math.abs(nodes[i][2] - p[2]) > 1.5)); if (i === undefined) { i = nodes.push(p) - 1; l.push(i); map.set(k, l); } else { if (nodes[i][2] == null && p[2] != null) nodes[i] = p; if (rand(p) && !rand(nodes[i])) nodes[i] = [p[0], p[1], ...nodes[i].slice(2)]; /* a corner of the road just beside the border */ } return i; }; // a bridge and the road below it are two nodes
  const name = (s) => { if (!s) return -1; if (!nid.has(s)) { nid.set(s, names.length); names.push(s); } return nid.get(s); };
  let levels = null; const ways = osm('ways').filter((w) => w.tags.highway && w.line && w.tags.indoor !== 'yes' && !/platform|traverser|construction|proposed/.test(w.tags.highway)).flatMap((w, i, list) => { if (!i) levels = niv?.wegen(list); const l = levels?.get(w); return l === false || (!niv && (+w.tags.layer < 0 || w.tags.tunnel === 'yes')) ? [] : l ? l.map((line) => ({ ...w, line, kaart: w.line })) : [w]; });
  // a line with heights has extra points, rounded to 10 cm: its place on the border comes from the line of the map, which is the same in both tiles
  const grens = (w, a, b, t) => { const p = opRand(a, b, t); let d = 1, r = p; if (w.kaart) for (let i = 0; i + 1 < w.kaart.length; i++) for (const u of knipLijn(w.kaart[i], w.kaart[i + 1]) ?? []) if (u > 0 && u < 1) { const q = opRand(w.kaart[i], w.kaart[i + 1], u), e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; r = [q[0], q[1], ...p.slice(2)]; } } return r; };
  const use = new Map(); for (const w of ways) for (const p of w.line) { const k = node(p); use.set(k, (use.get(k) ?? 0) + 1); }
  for (const w of ways) {
    const t = w.tags, h = t.highway, [kind, speed, lanes] = traffic(t, w.line), fast = kind === 1 || kind === 2, priv = kind !== 10 && /^(no|private)$/.test(t.access ?? ''); let f = 0;
    if (!(/cycleway/.test(h) || fast || kind === 10) || t.foot === 'yes') if (t.foot !== 'no') f |= NET.FOOT;
    if (/cycleway|residential|living|unclassified|tertiary|secondary|service/.test(h) ? t.bicycle !== 'no' : /yes|designated/.test(t.bicycle ?? '')) f |= NET.CYCLE;
    if (kind > 0 && kind < 9 && !/^(no|private)$/.test(t.motor_vehicle ?? '')) f |= NET.CAR; if (kind === 10) f |= NET.BUS;
    if (h === 'steps') f = NET.FOOT | NET.STEPS; if (priv) f = 0; if (!f) continue;
    let run = []; const width = { secondary: 7, tertiary: 6, residential: 4.5, unclassified: 5, pedestrian: 5, service: 3, cycleway: 2.5, footway: 2, steps: 2, path: 1.5 }[h] ?? (kind && kind < 4 ? (lanes || (/_link/.test(h) ? 1 : 2)) * 3.5 : 4), ring = t.oneway == null && (h === 'motorway' || /roundabout|circular/.test(t.junction ?? '')); // one way without saying so
    const flush = () => { if (run.length > 1) edges.push({ a: node(run[0]), b: node(run[run.length - 1]), f, n: name(t.name ?? (fast ? t.ref : null)), o: t.oneway === 'yes' || ring ? (t['oneway:bicycle'] === 'no' ? 1 : 2) : 0, w: width, p: run.slice(1, -1), kind, speed, lanes }); run = []; };
    // ways end exactly on the border; the next tile has a node at the same place, so the browser can join them
    for (let i = 0; i + 1 < w.line.length; i++) { const a = w.line[i], b = w.line[i + 1], c = knipLijn(a, b); if (!c) { flush(); continue; } if (!run.length) run.push(c[0] > 0 ? grens(w, a, b, c[0]) : a); run.push(c[1] < 1 ? grens(w, a, b, c[1]) : b); if (c[1] < 1) flush(); else if (use.get(node(b)) > 1) { flush(); run = [b]; } } flush();
  }
  // drop unused nodes
  const keep = new Map(), nn = []; for (const e of edges) for (const k of ['a', 'b']) { if (!keep.has(e[k])) { keep.set(e[k], nn.length); nn.push(nodes[e[k]]); } e[k] = keep.get(e[k]); }
  const edge = nn.flatMap(([x, y], i) => [x === -HALF && 0, x === HALF && 1, y === -HALF && 2, y === HALF && 3].filter((v) => v !== false).map((side) => [i, side])); // nodes on the border: 0 west, 1 east, 2 south, 3 north
  return { nodes: nn, edges, names, name, edge };
}
/** Nearest street name per 4 m cell (0 = none, otherwise index + 1). */
export function streetRaster(net) {
  const n = HALF * 2 / STREET_CELL, id = new Uint16Array(n * n), best = new Float32Array(n * n).fill(28);
  for (const w of osm('ways')) { if (!w.tags.highway || !w.tags.name || !w.line) continue; const k = net.name(w.tags.name) + 1;
    for (let q = 0; q + 1 < w.line.length; q++) { const a = w.line[q], b = w.line[q + 1], bb = bbox([a, b]); for (let j = Math.max(0, Math.floor((bb[1] - 28 + HALF) / STREET_CELL)); j < Math.min(n, (bb[3] + 28 + HALF) / STREET_CELL); j++) for (let i = Math.max(0, Math.floor((bb[0] - 28 + HALF) / STREET_CELL)); i < Math.min(n, (bb[2] + 28 + HALF) / STREET_CELL); i++) { const d = segDist(-HALF + (i + .5) * STREET_CELL, -HALF + (j + .5) * STREET_CELL, a, b); if (d < best[j * n + i]) { best[j * n + i] = d; id[j * n + i] = k; } } } }
  return { n, id };
}
export function rdp(p, e) { if (p.length < 3) return p; let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = segDist(p[i][0], p[i][1], p[0], p[p.length - 1]); if (d > m) { m = d; k = i; } } return m > e ? [...rdp(p.slice(0, k + 1), e).slice(0, -1), ...rdp(p.slice(k), e)] : [p[0], p[p.length - 1]]; }
/** Outline of the open space called `name` that contains the seed point. */
export function squarePolygon(seed, name, net, streets, surf) {
  const k = net.name(name) + 1, ok = (o) => { const x = MIN + (o % N + .5) * RES, y = MIN + (Math.floor(o / N) + .5) * RES, i = Math.floor((x + HALF) / STREET_CELL), j = Math.floor((y + HALF) / STREET_CELL); return i >= 0 && j >= 0 && i < streets.n && j < streets.n && streets.id[j * streets.n + i] === k && surf[o] !== S.BUILDING && surf[o] !== S.WATER; };
  const s = at(...seed), set = new Set([s]), st = [s]; while (st.length) { const o = st.pop(); for (const d of [1, -1, N, -N]) if (!set.has(o + d) && ok(o + d)) { set.add(o + d); st.push(o + d); } }
  const next = new Map(); const P = (i, j) => j * (N + 1) + i; for (const o of set) { const i = o % N, j = Math.floor(o / N); if (!set.has(o - N)) next.set(P(i, j), P(i + 1, j)); if (!set.has(o + 1)) next.set(P(i + 1, j), P(i + 1, j + 1)); if (!set.has(o + N)) next.set(P(i + 1, j + 1), P(i, j + 1)); if (!set.has(o - 1)) next.set(P(i, j + 1), P(i, j)); }
  let best = []; while (next.size) { const a = next.keys().next().value; let c = a; const l = []; while (next.has(c)) { const q = next.get(c); next.delete(c); l.push([MIN + (c % (N + 1)) * RES, MIN + Math.floor(c / (N + 1)) * RES]); c = q; } if (l.length > best.length) best = l; }
  const h = Math.floor(best.length / 2); return { ring: [...rdp(best.slice(0, h + 1), .8).slice(0, -1), ...rdp([...best.slice(h), best[0]], .8).slice(0, -1)], area: set.size / 4 };
}
/** Single parking bays from the BGT parking polygons (rows are split by plausible bay sizes). */
export function parking(weg) {
  const out = [];
  for (const w of weg) { if (w.p.functie !== 'parkeervlak' || w.level < 0) continue; const r = open(w.polys[0][0]); let L = 0, d = null; r.forEach((a, i) => { const b = r[(i + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > L) { L = l; d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; } }); if (!d) continue;
    const u = r.map((p) => p[0] * d[0] + p[1] * d[1]), v = r.map((p) => -p[0] * d[1] + p[1] * d[0]), u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), A = u1 - u0, B = v1 - v0; if (B < 1.6 || B > 7 || Math.abs(ringArea(r)) < A * B * .75) continue;
    const across = B > 3.6, n = Math.max(1, Math.round(A / (across ? 2.5 : 5.8))); for (let i = 0; i < n; i++) { const U = u0 + A * (i + .5) / n, V = (v0 + v1) / 2, x = U * d[0] - V * d[1], y = U * d[1] + V * d[0]; if (inside([x, y])) out.push([x, y, Math.atan2(d[1], d[0]) + (across ? Math.PI / 2 : 0)]); } }
  return out;
}
