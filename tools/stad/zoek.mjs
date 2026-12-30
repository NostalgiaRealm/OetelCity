// City-wide lists: neighbourhoods with shared simplified outlines, the search list (zoek.ocb), names along lines for the map (namen.ocb) and a starting place per neighbourhood.
// Formats: docs/city.md, "City files". Everything here works in world metres with y = north; the files get z = -y.
import fs from 'node:fs';
import path from 'node:path';
import { STAD, TILES, box, key } from './tegels.mjs';
import { gebieden } from './invoer.mjs';
import { wgs2rd } from '../lib/raw.mjs';
import { simplifyShared } from '../lib/simplify.mjs';
import { inRing, bbox, ringArea, open } from '../lib/geo.mjs';
import { rdp } from '../lib/places.mjs';
import { winkelnaam } from '../lib/naam.mjs';

const osmStad = (n) => { const f = path.join(STAD, `osm/${n}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).elements : []; };
const flat = (r) => r.flatMap(([x, y]) => [Math.round(x), Math.round(-y)]);
/** Is a place inside one of the baked tiles? */
export const binnen = (tiles) => { const S = new Set(tiles.map(key)); return (x, y) => S.has(`${Math.floor((x + 512) / 1024)}_${Math.floor((y + 512) / 1024)}`); };

/** Neighbourhoods and districts with simplified outlines (tol metres) that share their borders; adressen gives the middle where people live. */
export function wijkenBuurten(tol = 5) {
  const B = gebieden('buurten'), W = gebieden('wijken').sort((a, b) => a.code < b.code ? -1 : 1), k = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
  const ref = []; for (const b of B) for (const p of b.polys) p.forEach((_, i) => ref.push([p, i]));
  simplifyShared(ref.map(([p, i]) => p[i].map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10])), tol).forEach((r, i) => { ref[i][0][ref[i][1]] = open(r); });
  const adr = new Map(B.map((b) => [b, []])), seek = zoekBuurt(B); for (const l of Object.values(JSON.parse(fs.readFileSync(path.join(STAD, 'bag/adressen-per-pand.json'), 'utf8')))) for (const a of l) { const p = [a[6] - 149230, a[7] - 411175], i = seek(...p); if (i >= 0) adr.get(B[i]).push(p); }
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1], buurten = B.map((b) => {
    const l = adr.get(b), big = b.polys.map((p) => p[0]).sort((p, q) => Math.abs(ringArea(q)) - Math.abs(ringArea(p)))[0]; let at = l.length > 20 ? [med(l.map((p) => p[0])), med(l.map((p) => p[1]))] : null; if (!at || !b.polys.some((p) => inRing(...at, p[0]))) at = midden(big);
    return { ...b, d: W.findIndex((w) => w.code === (b.wijk ?? b.code.slice(0, 2))), at, homes: l.length }; });
  // a district is the outline of its neighbourhoods: the edges that only one of them has
  const wijken = W.map((w, i) => { const E = new Map(); for (const b of buurten) if (b.d === i) for (const p of b.polys) for (const r of p) r.forEach((a, q) => { const c = r[(q + 1) % r.length], back = `${k(c)}>${k(a)}`; if (E.has(back)) E.delete(back); else E.set(`${k(a)}>${k(c)}`, [a, c]); });
    const from = new Map([...E.values()].map((e) => [k(e[0]), e])), rings = []; while (from.size) { let e = from.values().next().value; const r = []; while (e) { from.delete(k(e[0])); r.push(e[0]); e = from.get(k(e[1])); } if (r.length > 2 && Math.abs(ringArea(r)) > 2000) rings.push(r); }
    const mine = buurten.filter((b) => b.d === i), n = mine.reduce((a, b) => a + b.homes, 0), at = n ? mine.reduce((a, b) => [a[0] + b.at[0] * b.homes / n, a[1] + b.at[1] * b.homes / n], [0, 0]) : midden(rings[0]);
    return { naam: w.naam, code: w.code, at, rings }; });
  return { buurten, wijken };
}
/** (x, y) => index of the neighbourhood, or -1. */
export function zoekBuurt(B) {
  const L = B.map((b, i) => ({ i, p: b.polys, b: bbox(b.polys.flatMap((p) => p[0])) })), G = new Map();
  for (const e of L) for (let i = Math.floor(e.b[0] / 256); i <= Math.floor(e.b[2] / 256); i++) for (let j = Math.floor(e.b[1] / 256); j <= Math.floor(e.b[3] / 256); j++) { const k = `${i},${j}`; if (!G.has(k)) G.set(k, []); G.get(k).push(e); }
  return (x, y) => { for (const e of G.get(`${Math.floor(x / 256)},${Math.floor(y / 256)}`) ?? []) if (x >= e.b[0] && x <= e.b[2] && y >= e.b[1] && y <= e.b[3] && e.p.some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)))) return e.i; return -1; };
}
/** The point of a ring that is farthest from its edge, on a coarse grid: a good place for a name. */
export function midden(r) {
  const b = bbox(r), s = Math.max(b[2] - b[0], b[3] - b[1]) / 24, edge = (x, y) => { let m = 1e9; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], c = r[i], dx = c[0] - a[0], dy = c[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; };
  let best = null; for (let y = b[1] + s / 2; y < b[3]; y += s) for (let x = b[0] + s / 2; x < b[2]; x += s) if (inRing(x, y, r)) { const d = edge(x, y); if (!best || d > best.d) best = { d, p: [x, y] }; } return best?.p ?? r[0];
}

export const SOORTEN = ['wijk', 'buurt', 'plaats', 'bijzonder', 'station', 'straat', 'park', 'water', 'onderwijs', 'sport', 'zorg', 'cultuur', 'eten', 'winkel', 'dienst', 'kunst', 'halte'];
function soort(t) { // OSM tags -> kind, the first that fits
  const a = t.amenity ?? '', l = t.leisure ?? '', o = t.tourism ?? '';
  if (/^(station|halt)$/.test(t.railway ?? '')) return 'station'; if (t.highway === 'bus_stop') return 'halte';
  if (o === 'artwork' || t.historic === 'memorial' || t.historic === 'monument') return 'kunst';
  if (/school|university|college|kindergarten|childcare/.test(a)) return 'onderwijs';
  if (/^(hospital|clinic|doctors|dentist|pharmacy|veterinary|nursing_home|social_facility)$/.test(a) || t.healthcare) return 'zorg';
  if (/^(place_of_worship|theatre|cinema|library|arts_centre|community_centre|townhall|exhibition_centre|events_venue|conference_centre)$/.test(a) || /^(museum|gallery|attraction|zoo|theme_park)$/.test(o) || /^(castle|fort|church|windmill|city_gate|citywalls|manor)$/.test(t.historic ?? '') || t.man_made === 'windmill') return 'cultuur';
  if (/^(park|nature_reserve|garden)$/.test(l) || t.landuse === 'cemetery' || t.landuse === 'forest' || t.natural === 'wood') return 'park';
  if (/^(sports_centre|stadium|pitch|track|swimming_pool|fitness_centre|golf_course|marina|ice_rink|sports_hall|bowling_alley|horse_riding|water_park)$/.test(l)) return 'sport';
  if (/^(restaurant|cafe|pub|bar|fast_food|ice_cream|nightclub|biergarten)$/.test(a)) return 'eten'; if (t.shop && !/vacant|^no$/.test(t.shop)) return 'winkel';
  if (/^(water|beach)$/.test(t.natural ?? '') || l === 'bathing_place') return 'water';
  if (t.landuse === 'allotments') return 'park'; if (t.place === 'square' || t.landuse === 'military' || (/^(industrial|retail|commercial)$/.test(t.landuse ?? '') && /terrein|passage|centrum|kwartier|kade|haven|fabriek|brand/i.test(t.name))) return 'plaats'; if (t.man_made === 'bridge') return 'bijzonder';
  if (t.landuse === 'industrial' || t.landuse === 'commercial' || /^(bank|post_office|police|fire_station|fuel|courthouse|car_wash|car_rental|parking|recycling|crematorium|casino)$/.test(a) || /^(hotel|hostel|guest_house|motel|camp_site|information)$/.test(o) || t.office || t.craft) return 'dienst';
  return null;
}
const GEEN_WEG = /platform|construction|proposed|traverser|raceway|traffic_island/;

/** Search list. landmarks: [{name, kind, x, y}] of the bake. */
export function zoeklijst({ wijken, buurten, landmarks, tiles }) {
  const inT = binnen(tiles), seek = zoekBuurt(buurten), out = [], near = new Map();
  const add = (naam, kind, x, y, b, dist = 150) => { naam = naam?.replace(/\s+/g, ' ').trim(); if (!naam || naam.length > 80 || !inT(x, y)) return; const k = kind === 'straat' || kind === 'halte' ? `${kind}|${naam.toLowerCase()}` : naam.toLowerCase(), l = near.get(k) ?? []; if (l.some((p) => Math.hypot(p[0] - x, p[1] - y) < dist)) return; l.push([x, y]); near.set(k, l); out.push({ naam, k: SOORTEN.indexOf(kind), b: b ?? seek(x, y), x, y }); };
  for (const w of wijken) add(w.naam, 'wijk', ...w.at, -1); buurten.forEach((b, i) => add(b.naam, 'buurt', ...b.at, i));
  for (const l of landmarks) add(l.name, l.kind === 'kunst' ? 'kunst' : l.kind === 'station' ? 'station' : 'bijzonder', l.x, l.y);
  const P = (e) => { if (e.lat != null) return wgs2rd(e.lat, e.lon); if (e.center) return wgs2rd(e.center.lat, e.center.lon); if (e.geometry?.length) { const r = open(e.geometry.map((g) => wgs2rd(g.lat, g.lon))); return r.length > 2 ? midden(r) : r[0]; } const m = (e.members ?? []).filter((m) => m.role === 'outer' && m.geometry?.length > 3).map((m) => open(m.geometry.map((g) => wgs2rd(g.lat, g.lon)))).sort((p, q) => Math.abs(ringArea(q)) - Math.abs(ringArea(p)))[0]; if (m) return midden(m); const b = e.bounds; return b && wgs2rd((b.minlat + b.maxlat) / 2, (b.minlon + b.maxlon) / 2); };
  for (const e of osmStad('namen')) if (/^(city|town|village|hamlet|suburb|locality|island|square)$/.test(e.tags?.place ?? '')) { const p = P(e); if (p) add(e.tags.name, 'plaats', ...p, undefined, 1500); }
  const seen = new Set(); for (const n of ['spoor', 'landmarks', 'poi', 'vlakken', 'punten']) for (const e of osmStad(n)) { const t = e.tags; if (!t?.name || seen.has(`${e.type}${e.id}`)) continue; seen.add(`${e.type}${e.id}`); const s = soort(t); if (!s) continue; const p = P(e); if (p) add(t.shop || t.amenity ? winkelnaam(t) : t.name, s, ...p, undefined, s === 'halte' ? 400 : s === 'water' || s === 'park' ? 900 : 150); }
  { const V = new Map(); for (const w of osmStad('ways')) if (w.tags?.name && /^(river|canal|stream)$/.test(w.tags.waterway ?? '') && w.geometry) { if (!V.has(w.tags.name)) V.set(w.tags.name, []); V.get(w.tags.name).push(...w.geometry.map((g) => wgs2rd(g.lat, g.lon)).filter((p) => inT(...p))); } // rivers and streams: once, at the middle
    for (const [n, l] of V) if (l.length > 1) { const c = [0, 1].map((q) => l.reduce((a, p) => a + p[q], 0) / l.length); add(n, 'water', ...l.reduce((a, q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(a[0] - c[0], a[1] - c[1]) ? q : a), undefined, 1500); } }
  // streets: one entry per neighbourhood, at the point of the street nearest to the middle of that part
  const S = new Map(); for (const w of osmStad('ways')) { const t = w.tags, n = t?.name; if (!w.geometry || !(t.highway && !GEEN_WEG.test(t.highway) && n)) continue; const l = w.geometry.map((g) => wgs2rd(g.lat, g.lon));
    for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 25)); for (let q = 0; q < m; q++) { const x = a[0] + (b[0] - a[0]) * (q + .5) / m, y = a[1] + (b[1] - a[1]) * (q + .5) / m; if (!inT(x, y)) continue; const k = `${n}|${seek(x, y)}`; if (!S.has(k)) S.set(k, []); S.get(k).push([x, y, L / m]); } } }
  for (const [k, l] of S) { const i = k.lastIndexOf('|'), T = l.reduce((a, p) => a + p[2], 0); if (T < 15) continue; const c = l.reduce((a, p) => [a[0] + p[0] * p[2] / T, a[1] + p[1] * p[2] / T], [0, 0]), p = l.reduce((a, q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(a[0] - c[0], a[1] - c[1]) ? q : a); add(k.slice(0, i), 'straat', p[0], p[1], +k.slice(i + 1), 0); }
  out.sort((a, b) => a.k - b.k || a.naam.localeCompare(b.naam, 'nl') || a.b - b.b); const names = [], id = new Map(), nr = (n) => { if (!id.has(n)) { id.set(n, names.length); names.push(n); } return id.get(n); };
  return { n: out.length, per: SOORTEN.map((s, k) => `${s} ${out.filter((e) => e.k === k).length}`).join(', '), meta: { v: 1, names, kinds: SOORTEN }, streams: { n: { t: 'u16', d: out.map((e) => nr(e.naam)) }, k: { t: 'u8', d: out.map((e) => e.k) }, b: { t: 'u8', d: out.map((e) => e.b + 1) }, p: { t: 'i16', c: 2, d: out.flatMap((e) => [Math.round(e.x), Math.round(-e.y)]) } } };
}

/** Lines with a name, joined end to end, for names on the map. */
export function namenlijst(tiles) {
  const near = new Set(tiles.flatMap((t) => { const b = box(t); return [`${b[0]},${b[1]}`]; })), hit = (l) => l.some(([x, y]) => near.has(`${Math.floor((x + 512) / 1024) * 1024 - 512},${Math.floor((y + 512) / 1024) * 1024 - 512}`)), G = new Map(), k = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const cls = (t) => { const h = t.highway ?? ''; if (h && GEEN_WEG.test(h)) return -1; if (/^(motorway|trunk)/.test(h)) return 0; if (/^(primary|secondary)/.test(h)) return 1; if (/^tertiary/.test(h)) return 2; if (/^(residential|unclassified|living_street|pedestrian|service|busway)/.test(h)) return 3; if (h) return 4; if (/^(river|canal|stream|drain|ditch)$/.test(t.waterway ?? '')) return 5; if (/^(rail|light_rail)$/.test(t.railway ?? '')) return 6; return -1; };
  for (const w of [...osmStad('ways'), ...osmStad('spoor').filter((e) => e.type === 'way')]) { const t = w.tags ?? {}, c = cls(t), n = c === 0 ? (t.ref ?? t.name)?.replace(/\s+/g, '') : t.name; if (c < 0 || !n || !w.geometry || /_link$/.test(t.highway ?? '')) continue; const l = w.geometry.map((g) => wgs2rd(g.lat, g.lon)); if (!hit(l)) continue; const q = `${c}|${n}`; if (!G.has(q)) G.set(q, []); G.get(q).push(l); }
  const names = [], id = new Map(), n = [], cl = [], o = [], p = [];
  for (const [q, L] of G) { const c = +q[0], naam = q.slice(2), ends = new Map(), used = new Set(); for (const l of L) for (const e of [l[0], l.at(-1)]) { const j = k(e); if (!ends.has(j)) ends.set(j, []); ends.get(j).push(l); }
    for (const l of L.sort((a, b) => b.length - a.length)) { if (used.has(l)) continue; used.add(l); let r = [...l]; for (const side of [1, 0]) for (;;) { const e = side ? r.at(-1) : r[0], d = side ? [r.at(-1)[0] - r.at(-2)[0], r.at(-1)[1] - r.at(-2)[1]] : [r[0][0] - r[1][0], r[0][1] - r[1][1]]; let best = null; // go on in the straightest direction
        for (const m of ends.get(k(e)) ?? []) { if (used.has(m)) continue; const w = k(m[0]) === k(e) ? m : [...m].reverse(), v = [w[1][0] - w[0][0], w[1][1] - w[0][1]], s = (d[0] * v[0] + d[1] * v[1]) / (Math.hypot(...d) * Math.hypot(...v) || 1); if (s > .5 && (!best || s > best.s)) best = { s, m, w }; } if (!best) break; used.add(best.m); r = side ? [...r, ...best.w.slice(1)] : [...best.w.slice(1).reverse(), ...r]; }
      let len = 0; for (let i = 1; i < r.length; i++) len += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (len < 25) continue; r = rdp(r, 1.5); if (!id.has(naam)) { id.set(naam, names.length); names.push(naam); } n.push(id.get(naam)); cl.push(c); o.push(p.length / 2); for (const [x, y] of r) p.push(Math.round(x), Math.round(-y)); } }
  return { n: n.length, meta: { v: 1, names }, streams: { n: { t: 'u16', d: n }, k: { t: 'u8', d: cl }, o: { t: 'u32', d: o }, p: { t: 'i16', c: 2, d: p } } };
}

/** A place on a street near the middle of every neighbourhood: {x, z, heading, n, street}. net(t) reads the network of a tile, vrij(x, y) says whether you can stand there. */
export function startplaatsen({ buurten, tiles, net, vrij }) {
  const inT = binnen(tiles), seek = zoekBuurt(buurten), P = buurten.map(() => []);
  for (const t of tiles) { const N = net(t), [ox, oy] = [t[0] * 1024, t[1] * 1024]; if (!N) continue; for (const [a, b, f, n, , , f3] of N.edges) { if (n < 0 || !(f & 1) || f & 8) continue; const l = [N.nodes[a]]; for (let i = 0; i < f3.length; i += 2) l.push([f3[i], f3[i + 1]]); l.push(N.nodes[b]); for (let i = 0; i + 1 < l.length; i++) { const p = l[i], q = l[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 6) continue; const x = (p[0] + q[0]) / 2 + ox, y = -(p[1] + q[1]) / 2 + oy, k = seek(x, y); if (k >= 0) P[k].push({ x, y, dx: q[0] - p[0], dy: -(q[1] - p[1]), street: N.names[n], car: f & 4 ? 1 : 0, L }); } } }
  return buurten.map((b, i) => { if (!P[i].length) return null; const l = P[i].map((p) => [Math.hypot(p.x - b.at[0], p.y - b.at[1]) * (p.car ? 1 : 1.3) - Math.min(40, p.L), p]).sort((a, c) => a[0] - c[0]).slice(0, 60).map((e) => e[1]), p = l.find((p) => inT(p.x, p.y) && vrij(p.x, p.y)); if (!p) return null; let h = Math.atan2(p.dx, p.dy); const to = Math.atan2(b.at[0] - p.x, b.at[1] - p.y); if (Math.cos(h - to) < 0) h += Math.PI; h = Math.atan2(Math.sin(h), Math.cos(h)); return { x: Math.round(p.x * 100) / 100, z: Math.round(-p.y * 100) / 100, heading: Math.round(h * 1000) / 1000, n: i, street: p.street }; }).filter(Boolean);
}
export const plat = flat;
