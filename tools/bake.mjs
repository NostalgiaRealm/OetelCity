// Bakes data/raw into public/world. See docs/architecture.md.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import sharp from 'sharp';
import earcut, { flatten } from 'earcut';
import pc from 'polygon-clipping';
import { OUT, HALF, MARGIN, CHUNK, NCH, ORIGIN, OFF, TILE, RAW, RAW_REF } from './config.mjs';
import { bgt, osm, ahn } from './lib/raw.mjs';
import * as G from './lib/ground.mjs';
import { N, RES, MIN, R, at } from './lib/ground.mjs';
import { triangulate, fillPoly, inRing, bbox, ringArea, open, rng, hash, splitOnTin, cutOnTin, segDist } from './lib/geo.mjs';
import { Mesh, GroundMesh, cc, chunkOf, spreid, knip, naden, zuinig } from './lib/mesh.mjs';
import { samen, samenGroep, samenKlaar } from './lib/samen.mjs';
import { stand, voorbereiden, stijlVan } from './lib/gevel/index.mjs';
import { has as hasTile } from './stad/tegels.mjs';
import { buildWater, waterGeometry, lockGate } from './lib/water.mjs';
import { buildLevels, finishLevels, FLOORS } from './lib/niveaus.mjs';
import * as B from './lib/buildings.mjs';
import { volgen } from './lib/zicht.mjs';
import { SINT_JAN } from './lib/cathedral.mjs';
import { LANDMARKS, NO_FENCE } from './lib/landmarks.mjs';
import * as P from './lib/places.mjs';
import { readSpecs, style } from './lib/facade.mjs';
import { encode } from '../src/world/codec.js';
import { runModules } from './lib/modules.mjs';
import { maakVer } from './stad/ver.mjs';
import { SURFACE as S, L, LAYER_M, TIN_N, CELLS, FLAG_BOAT, FLAG_BRIDGE, FLAG_WATER_BELOW, WALL, PROP, NET, STREET_CELL } from '../src/world/format.js';

const t0 = Date.now(), log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const gzip = promisify(zlib.gzip), later = [], gz = (b) => zlib.gzipSync(b, { level: 9 }), rd = (v, k = 100) => Math.round(v * k) / k;
const chunks = Array.from({ length: NCH }, (_, j) => Array.from({ length: NCH }, (_, i) => ({ i, j, cx: cc(i), cy: cc(j), mesh: new Mesh(cc(i), cc(j)), ground: new GroundMesh(cc(i), cc(j)), water: new GroundMesh(cc(i), cc(j)), segs: [], props: [], signs: [], pois: [], fac: [], extra: {}, bin: {} })));
const ch = (x, y) => { const [i, j] = chunkOf(x, y); return chunks[j][i]; };

// ---- raw layers
const dtm = await ahn('dtm_05m'), dsm = await ahn('dsm_05m'); if (dtm.n !== N) throw new Error('unexpected AHN size');
const winter = await G.loadAerial('a'), summer = await G.loadAerial('s');
const gp = []; // ground polygons {p, level, c: classify()}
const addG = (name, kind) => { for (const o of bgt(name)) (o.polys ?? []).forEach((p, k) => gp.push({ p, level: o.level, c: G.classify(kind, o.p), fn: o.p.functie, id: `${o.id}/${k}`, kind, part: o.p.type_overbruggingsdeel })); }; // level -1: the road in an underpass
addG('overbruggingsdeel', 'brug'); addG('begroeidterreindeel', 'groen'); addG('onbegroeidterreindeel', 'terrein'); addG('ondersteunendwaterdeel', 'oever'); addG('ondersteunendwegdeel', 'berm'); addG('wegdeel', 'weg');
for (const o of bgt('scheiding_vlak')) for (const [k, p] of o.polys.entries()) gp.push({ p, level: o.level, kind: 'muur', part: o.p.type, id: `${o.id}/${k}`, c: [S.PAVEMENT, L.CONCRETE, [168, 160, 146], .2] });
const steiger = bgt('kunstwerkdeel_vlak').filter((o) => /steiger|sluis/.test(o.p.type) && !(/sluis/.test(o.p.type) && lockGate(o.polys[0], OFF))); // the gates of the locks for ships stand open
for (const o of steiger) for (const [k, p] of o.polys.entries()) gp.push({ p, level: Math.max(1, o.level), kind: o.p.type, id: `${o.id}/${k}`, c: [S.PAVEMENT, L.CONCRETE, [132, 112, 90], .1] });
// what the register keeps apart from its ground: without these there are holes in the world (64 hectares of dry ditches alone). Basins are drawn as a wet floor for now. Outlines of culverts and vaults are no ground
const add0 = (o, c, kind) => (o.polys ?? []).forEach((p, k) => gp.push({ p, level: o.level, kind, c, id: `${o.id}/${k}` }));
for (const o of bgt('waterdeel')) if (/greppel/.test(o.p.type)) add0(o, [S.GREEN, L.GRASS, [88, 108, 56], .5], 'greppel');
for (const o of bgt('kunstwerkdeel_vlak')) if (!/steiger|sluis|overkluizing|duiker/.test(`${o.p.type} ${o.p.plus_type}`) && (o.level === 0 || /perron/.test(o.p.type))) add0(o, /perron/.test(o.p.type) ? [S.PAVEMENT, L.SLABS, [150, 147, 141], .35] : [S.YARD, L.CONCRETE, [150, 146, 138], .3], /perron/.test(o.p.type) ? 'perron' : 'kunstwerk');
for (const o of bgt('overigbouwwerk')) if (o.level === 0) add0(o, /bassin|bezinkbak/.test(o.p.type) ? [S.YARD, L.CONCRETE, [84, 104, 106], .35] : [S.YARD, L.CONCRETE, [140, 134, 124], .4], 'bouwwerk');
const dtm0 = Float32Array.from(dtm.a); // the ground as measured: a plug-in may write the track bed into dtm, also on a viaduct
await runModules('grond', { gp, addG, bgt, osm, dtm, dsm, S, L, OFF, HALF });
log('ground polygons', gp.length);

// ---- buildings, roof raster
const pand = bgt('pand').filter((o) => o.level >= 0), bs = B.loadBuildings(), have = new Set(bs.map((b) => b.id)); let added = 0;
for (const o of pand) if (!have.has(o.p.bag_pnd)) for (const p of o.polys) { const s = [], g = []; fillPoly(R, p, (k) => { const v = dsm.a[k]; if (v === v) s.push(v); }); fillPoly(R, [p[0].map(([x, y]) => [x + 2.5, y])], (k) => { const v = dtm.a[k]; if (v === v) g.push(v); }); if (s.length < 60) continue; s.sort((a, b) => a - b); g.sort((a, b) => a - b); const gr = g.length ? g[g.length >> 1] : 6, top = s[Math.floor(s.length * .6)]; if (top - gr < 2.2) continue; have.add(o.p.bag_pnd); bs.push(B.prism(o.p.bag_pnd + '-ahn', p, gr, top)); added++; }
// A building belongs to the tile with the middle of its outline (at the edge of the city: to a tile that exists). b.outside: another tile draws it, here it only stops you.
// b.deel: it reaches so far across the border that the files cannot hold it; then every tile draws the part on its own side.
const square = (tx, ty) => [tx * 1024 - 512 - OFF.x, ty * 1024 - 512 - OFF.y, tx * 1024 + 512 - OFF.x, ty * 1024 + 512 - OFF.y], over = (b, q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1];
const ownerOf = (bb) => { const mid = (v, o) => Math.floor((Math.round((v + o) * 1000) / 1000 + 512) / 1024), c = [mid((bb[0] + bb[2]) / 2, OFF.x), mid((bb[1] + bb[3]) / 2, OFF.y)]; if (hasTile.has(c.join('_'))) return c; for (let y = c[1] - 1; y <= c[1] + 1; y++) for (let x = c[0] - 1; x <= c[0] + 1; x++) if (hasTile.has(`${x}_${y}`) && over(bb, square(x, y))) return [x, y]; return c; };
const mine = (bb) => { const o = ownerOf(bb); return o[0] === TILE[0] && o[1] === TILE[1]; }, sticksOut = (bb) => { const q = square(...ownerOf(bb)); return Math.max(q[0] - bb[0], q[1] - bb[1], bb[2] - q[2], bb[3] - q[3]); };
for (const b of bs) { b.deel = sticksOut(b.bb) > 40; /* 63 m fits; the rest is for canopies */ b.outside = b.deel ? !over(b.bb, square(...TILE)) : !mine(b.bb); }
const byBag = (id) => bs.find((b) => b.id === id);
for (const l of LANDMARKS) for (const id of [l.bag, ...(l.also ?? [])]) { const b = id && byBag(id); if (b) b.own = l; } // also: further buildings that this landmark replaces
const roof = B.roofRaster(bs); log('buildings', bs.length, 'of which AHN prisms', added);

// ---- surface raster and water
const surf = new Uint8Array(N * N), l1 = new Uint8Array(N * N);
for (const g of gp) if (g.level === 0) fillPoly(R, g.p, (o) => { surf[o] = g.c[0]; });
for (const g of gp) if (g.level > 0) fillPoly(R, g.p, (o) => { l1[o] = g.c[0]; });
// two stretches of the Binnendieze that BGT leaves out; line taken from OSM ("covered"/"tunnel" ways)
const gaps = JSON.parse(fs.readFileSync(new URL('./water-gaps.json', import.meta.url)));
const W = buildWater({ water: bgt('waterdeel'), gp, dtm, gaps, OFF, gates: bgt('kunstwerkdeel_vlak').filter((o) => /sluis/.test(o.p.type)).flatMap((o) => o.polys), weirs: [...bgt('kunstwerkdeel_vlak'), ...bgt('kunstwerkdeel_lijn')].filter((o) => /stuw|sluis|gemaal/.test(o.p.type)).map((o) => (o.lines?.[0] ?? o.polys[0][0])[0]) });
log('water bodies, polygons, lowest and highest level (m NAP)', W.spread.join(', '));
const land = new Uint8Array(N * N), deckM = new Uint8Array(N * N), openW = new Uint8Array(N * N), bld = new Uint8Array(N * N);
// a register outline is only a building where something stands above the ground; the rest is cellar, passage or open air
const lowRoof = new Uint8Array(N * N); let lowN = 0;
for (let o = 0; o < N * N; o++) if (roof.id[o] >= 0 && bs[roof.id[o]].id !== SINT_JAN) { const g = dtm.a[o]; if (roof.h[o] < (g === g ? g : bs[roof.id[o]].ground) + 1.2) { lowRoof[o] = 1; lowN++; } } // no roof in the model counts as open: nothing is drawn there
log('outline without a building above it, m2', (lowN / 4).toFixed(0));
for (let o = 0; o < N * N; o++) { bld[o] = roof.id[o] >= 0 && !lowRoof[o] ? 1 : 0; if (lowRoof[o] && !surf[o] && !W.mask[o]) surf[o] = S.PEDESTRIAN; openW[o] = W.mask[o] && !W.covered[o] ? 1 : 0; deckM[o] = l1[o] && W.mask[o] ? 1 : 0; if (l1[o] && (W.mask[o] || !surf[o])) surf[o] = l1[o]; }
for (let o = N; o < N * N - N; o++) land[o] = !bld[o] && !openW[o] && !deckM[o] && !openW[o + 1] && !openW[o - 1] && !openW[o + N] && !openW[o - N] ? 1 : 0;
const solid = (x, y) => { const o = at(x, y); return o >= 0 && bld[o] === 1; };
const roofs = [...bgt('overigbouwwerk').filter((o) => /overkapping/.test(JSON.stringify(o.p)) && o.level > 1), ...bgt('pand').filter((o) => o.level > 0).map((o) => ({ ...o, level: o.level + 1 }))].flatMap((o) => (o.polys ?? []).map((p) => ({ p, lv: o.level }))); // roofs over bridges
const NV = buildLevels({ gp, dtm, dtm0, dsm, W, bld, surf, land, openW, deckM, OFF, roofs, houses: bs, log }), { heights, measured, H } = NV; // several levels: see "Levels" in docs/city.md
for (let o = 0; o < N * N; o++) if (bld[o] && roof.h[o] > -900 && roof.h[o] < NV.floor(MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES) + 1.1) { bld[o] = 0; lowRoof[o] = 1; if (!surf[o] && !W.mask[o]) surf[o] = S.PEDESTRIAN; } // same limit as the roofs left out in buildFacades
{ // a sloping street beside a flat roof: the part of that roof more than a step above the ground stays solid, or you would sink into it
  const Q = []; for (let o = N; o < N * N - N; o++) if (bld[o] && roof.id[o] >= 0) Q.push(o);
  for (let h = 0; h < Q.length; h++) for (const d of [1, -1, N, -N]) { const o = Q[h], p = o + d; if (!lowRoof[p] || roof.id[p] !== roof.id[o] || Math.abs(roof.h[p] - roof.h[o]) > .05 || roof.h[p] < H(MIN + (p % N + .5) * RES, MIN + (Math.floor(p / N) + .5) * RES) + .3) continue; lowRoof[p] = 0; bld[p] = 1; Q.push(p); }
}
for (const p of [...LANDMARKS.flatMap((l) => l.open ?? []), ...FLOORS.map((f) => f.p[0])]) fillPoly(R, [p.map(([x, y]) => [x - OFF.x, y - OFF.y])], (o) => { if (bld[o]) { bld[o] = 0; lowRoof[o] = 1; if (!surf[o]) surf[o] = S.PEDESTRIAN; } }); // recesses under an overhang that you can walk into, and ramps that the building model takes for a roof
log('height nodes measured', measured, 'of', TIN_N * TIN_N);
const NIEUW = [-HALF, -HALF, HALF, HALF], cross = (b) => b[0] < -HALF || b[1] < -HALF || b[2] > HALF || b[3] > HALF;
for (const g of gp) { // colour of the ground from the leaf-on aerial photo. The photo ends at the border: a field that lies in two tiles gets the mean of both halves
  const b = bbox(g.p[0]); g.vis = over(b, NIEUW); if (!g.vis) continue; const id = g.id ?? `${Math.round(b[0] + OFF.x)},${Math.round(b[1] + OFF.y)},${Math.round(b[2] - b[0])}`;
  const s = []; fillPoly(R, g.p, (o, i, j) => { if (!bld[o] && ((i + j) & (s.length > 400 ? 7 : 1)) === 0) { const c = summer(MIN + (i + .5) * RES, MIN + (j + .5) * RES); if (c) s.push(c); } });
  let m = G.robust(s); if (cross(b)) m = samen('kleur', id, m, m ? s.length : 0); const c = G.mixAerial(g.c[2], m, g.c[3]), j = (hash(id) % 9) - 4; g.col = c.map((v) => Math.max(0, Math.min(255, Math.round(v + j)))); }
// where a waterway crosses the border: the middle of the water there, so that the boat routes of both tiles meet
const vaart = osm('ways').filter((w) => w.line && /river|stream|canal/.test(w.tags.waterway ?? '')); for (const w of vaart) {
  const mid = (p) => { const v = Math.abs(p[0]) === HALF ? 1 : 0, wet = (u) => [-.25, .25].every((d) => { const o = v ? at(p[0] + d, u) : at(u, p[1] + d); return o >= 0 && W.mask[o] > 0; }), c0 = Math.floor(p[v] * 2) / 2 + .25; let c = null; for (let d = 0; d <= 24 && c == null; d += .5) c = wet(c0 + d) ? c0 + d : wet(c0 - d) ? c0 - d : null; let a = c, b = c; if (c != null) { while (b - c < 90 && wet(b + .5)) b += .5; while (c - a < 90 && wet(a - .5)) a -= .5; }
    const o = v ? OFF.y : OFF.x, m = samen('vaart', `${w.id},${Math.round(p[0] + OFF.x)},${Math.round(p[1] + OFF.y)}`, c == null ? null : (a + b) / 2 + o, c == null ? 0 : 1); if (m == null) return null; const u = Math.round((m - o) * 10) / 10; return v ? [p[0], u] : [u, p[1]]; };
  w.parts = []; let run = []; const end = () => { if (run.length > 1) w.parts.push(run); run = []; }; for (let i = 0; i + 1 < w.line.length; i++) { const a = w.line[i], b = w.line[i + 1], c = P.knipLijn(a, b); if (!c) { end(); continue; } if (!run.length) run.push(c[0] > 0 ? mid(P.opRand(a, b, c[0])) : a); run.push(c[1] < 1 ? mid(P.opRand(a, b, c[1])) : b); if (c[1] < 1) end(); } end(); }
// addresses, then the types and rows of the houses. A row or a project that runs on in the next tile gets the numbers of the tile that sees most houses of it, so that it has one style
{ const f = path.join(RAW, 'bag/adressen.json'), byId = new Map(bs.map((b) => [b.id, b])); if (fs.existsSync(f)) for (const [id, l] of Object.entries(JSON.parse(fs.readFileSync(f)))) { const b = byId.get(id); if (b) { b.adr = l; b.streets = new Set(l.map((r) => r[0])); } } }
voorbereiden(); {
  const near = (r) => r.leden.filter((b) => Math.max(Math.abs(b.x), Math.abs(b.y)) > HALF - MARGIN).map((b) => b.id), pick = (o, l) => Object.fromEntries(l.map((k) => [k, o[k]])), other = new Set();
  const agree = (name, o, keys, l, n) => { const v = samenGroep(name, keys, pick(o, l), n); if (l.every((k) => v[k] === o[k] || Math.abs(v[k] - o[k]) < .01 || JSON.stringify(v[k]) === JSON.stringify(o[k]))) return false; Object.assign(o, v); return true; };
  for (const r of stand.blokken) { const keys = near(r); if (!keys.length) continue; B.roofColour(r.leden[0], winter); if (agree('rij', r, keys, ['seed', 'jaar', 'buurt', 'straat', 'br', 'goot', 'nok', 'lagen', 'plat'], r.n)) other.add(r); agree('dak', r, keys, ['dakkleur'], r.dakkleur?.measured ? r.leden.filter((b) => P.inside([b.x, b.y])).length : 0); /* the photo of a tile ends soon after its border */ }
  for (const c of new Set(stand.blokken.map((r) => r.cx).filter(Boolean))) if (agree('plan', c, c.blokken.flatMap(near), ['seed', 'kleur'], c.blokken.reduce((a, r) => a + r.n, 0))) c.blokken.forEach((r) => other.add(r));
  const small = (b) => /garage|schuur|bijgebouw/.test(b.g.soort), again = bs.filter((b) => other.has(b.g.blok) || (b.g.huis && other.has(b.g.huis.g?.blok))).sort((p, q) => small(p) - small(q)); for (const b of again) stijlVan(b); if (other.size) log('rows and projects with the style of the next tile', other.size); }
samenKlaar(); // a first round for the whole city stops here, see tools/lib/samen.mjs

// ---- landmarks and styles
const marktBuildings = [];
const OL = osm('landmarks');
const churches = OL.filter((e) => /church|chapel|cathedral/.test(e.tags.building) && e.line).map((e) => e.line);
const shopPts = osm('poi').filter((e) => e.tags.shop && e.point).map((e) => e.point);
// fronts described from photos (data/facades); the street of the address tells which side the photo shows
const specs = readSpecs(new URL('../data/facades/', import.meta.url)), rawJson = (f) => { const u = path.join(RAW_REF, f); return fs.existsSync(u) ? JSON.parse(fs.readFileSync(u)) : []; }; let described = 0;
{ const byId = new Map(bs.map((b) => [b.id, b])), mon = new Map(rawJson('monuments.json').map((m) => [m.nr, m]));
  for (const [k, s] of specs) { let b = byId.get(k); let m = mon.get(String(s.nr ?? s.parts?.[0]?.nr ?? k.slice(3))); if (m && (OFF.x || OFF.y)) m = m.x == null ? null : { ...m, x: m.x - OFF.x, z: m.z + OFF.y }; if (!b && k.startsWith('nr:') && m?.x != null && P.inside([m.x, -m.z], -40)) { const o = roof.id[at(m.x, -m.z)] ?? -1; b = o >= 0 ? bs[o] : bs.filter((q) => !q.outside && q.area > 28).map((q) => [Math.hypot(q.x - m.x, q.y + m.z) - Math.sqrt(q.area) / 2, q]).sort((p, q) => p[0] - q[0]).find((e) => e[0] < 8)?.[1]; } if (!b || b.spec) continue; b.spec = s; if (!b.outside) described++; /* a building of the next tile keeps its description too: its shops may have a door on this side */ const st = m?.adr.match(/^([^\d,]+?)\s*\d/)?.[1]; if (st) b.streets = new Set([st]); } }
bs.forEach((b) => { b.church = b.area > 150 && churches.some((r) => inRing(b.x, b.y, r)); let n = 0; for (const p of shopPts) if (Math.abs(p[0] - b.x) < 25 && Math.abs(p[1] - b.y) < 25) n++; b.st = style(b, n > 3); b.slate = !!b.own?.slate; const c = B.roofColour(b, winter); b.roofCol = c.col; b.measuredRoof = c.measured; });
log('fronts described from photos', described, 'in this tile, of', specs.size); log('roof colours from aerial', bs.filter((b) => b.measuredRoof).length);

const earcutHoled = (mesh, rings, uv, layer, col, seed, n) => { // roof face with holes, projected on the horizontal plane
  const f = flatten(rings), pts = rings.flat(), t = earcut(f.vertices, f.holes, f.dimensions), id = pts.map((p) => mesh.vert(p, uv(p), layer, n, col, 1, seed));
  for (let k = 0; k < t.length; k += 3) { const [a, b, c] = [pts[t[k]], pts[t[k + 1]], pts[t[k + 2]]], s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); mesh.idx.push(id[t[k]], id[t[k + (s > 0 ? 1 : 2)]], id[t[k + (s > 0 ? 2 : 1)]]); } };
const dummy = { poly() {}, vert: () => 0, idx: [], box() {} };
let cur = null; // the building that is being drawn. Buildings of a neighbouring tile near the border take part without being drawn: their fronts have shops and doors on this side
const rondom = new Mesh(0, 0); // those houses of the next tile, only to see where their walls stand
const ROND = [-HALF - 40, -HALF - 40, HALF + 40, HALF + 40];
const pass = (mk) => { const ctx = { H, roof, surf: ctxSurf, streetAt, dsm: lmDsm, facades: [], facadeBase: 0, shops: mk.shops, shopFront: mk.shopFront, holed: mk.holed }; bs.forEach((b, k) => { if ((b.outside && !over(b.bb, ROND)) || (b.own && !b.own.keep)) return; cur = b; const big = b.deel && !b.outside && mk.draw; ctx.mesh = b.outside ? mk.draw && over(b.bb, NIEUW) ? rondom : dummy : big ? new Mesh(cc(chunkOf(b.x, b.y)[0]), cc(chunkOf(b.x, b.y)[1])) : mk.mesh(b); ctx.holed = b.outside ? () => {} : mk.holed; B.buildFacades(b, k, ctx); if (big) ch(b.x, b.y).mesh.add(knip(ctx.mesh)); }); return ctx.facades; };
const ctxSurf = new Uint8Array(N * N); for (let o = 0; o < N * N; o++) ctxSurf[o] = bld[o] ? S.BUILDING : openW[o] ? S.WATER : surf[o];
const net = P.network(ctxSurf, NV), streets = P.streetRaster(net), lmDsm = (x, y) => dsm.a[at(x, y)], streetAt = (x, y) => net.names[streets.id[Math.floor((y + HALF) / STREET_CELL) * streets.n + Math.floor((x + HALF) / STREET_CELL)] - 1];
const first = pass({ shops: new Map(), shopFront() {}, holed() {}, mesh: () => dummy });
const poi = P.pois(first, roof, bs); log('facades', first.length, 'POIs', poi.list.length, 'on a facade', poi.hit);

// ---- buildings geometry, shopfronts
let awn = 0; const terraces = [];
const shopFront = (s, p, u, n, w, base, gh) => {
  const C = ch(p[0], p[1]), M = C.mesh, draw = !cur.outside && (!cur.deel || P.inside(p)), q = (a, d, h) => [p[0] + u[0] * a + n[0] * d, p[1] + u[1] * a + n[1] * d, h], sw = Math.min(w - .3, 6.5);
  s.front = [p[0] + n[0] * 1.2, p[1] + n[1] * 1.2]; s.n = n; s.w = w; s.base = base;
  if (s.name && draw) C.signs.push({ name: s.name, x: p[0] + n[0] * .1, y: p[1] + n[1] * .1, h: base + gh - .34, w: sw, nx: n[0], ny: n[1], col: s.col, cat: s.cat });
  const r = rng(s.h);
  if (draw && w > 2.4 && (s.cat === 'food' ? r() < .75 : r() < .38)) { awn++; // awning (approximation: presence and colour are invented)
    const aw = Math.min(w - .4, 7) / 2, hi = base + gh - .68, d = 1.35, lo = hi - .5, k = Math.max(2, Math.round(aw * 2 / .5)), c1 = s.col[0] > 200 ? [168, 44, 38] : s.col, c2 = [240, 236, 226], str = r() < .55;
    for (let i = 0; i < (str ? k : 1); i++) { const m = str ? k : 1, a = -aw + 2 * aw * i / m, b = -aw + 2 * aw * (i + 1) / m, c = i & 1 ? c2 : c1, z = [[0, 0], [1, 0], [1, 1], [0, 1]]; M.poly([q(a, d, lo), q(b, d, lo), q(b, .06, hi), q(a, .06, hi)], z, L.PLAIN, c, {}); M.poly([q(a, d, lo - .22), q(b, d, lo - .22), q(b, d, lo), q(a, d, lo)], z, L.PLAIN, c, { shade: .9 }); }
    M.poly([q(aw, d, lo), q(-aw, d, lo), q(-aw, .06, hi), q(aw, .06, hi)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, c1.map((v) => v * .6 + 70), { shade: .8 });
  }
  if (s.cat === 'food' && !/fast_food|nightclub/.test(s.kind)) { let d = 0; for (let t = 1.2; t < 7; t += .5) { const o = at(p[0] + n[0] * t, p[1] + n[1] * t); if (ctxSurf[o] !== S.PEDESTRIAN && ctxSurf[o] !== S.PAVEMENT) break; d = t; } const dep = Math.min(4.2, d - 2.6); if (dep > 1.5) terraces.push({ x: p[0] + n[0] * (dep / 2 + .9), y: p[1] + n[1] * (dep / 2 + .9), w: Math.min(w, 9), d: dep, rot: Math.atan2(u[1], u[0]), tagged: s.terrace, poi: s }); }
};
const facades = pass({ draw: true, shops: poi.shops, shopFront, mesh: (b) => ch(b.x, b.y).mesh, holed: earcutHoled });
const own = []; // landmarks with their own geometry. They are written in WORLD coordinates (metres from the Markt origin, y = north)
const wP = (p) => [p[0] + OFF.x, p[1] + OFF.y, ...p.slice(2)], wF = (f) => f.map((e) => ({ ...e, rings: e.rings.map((r) => r.map(wP)) })), wB = (b) => b && (OFF.x || OFF.y ? (b.world ??= { ...b, x: b.x + OFF.x, y: b.y + OFF.y, bb: [b.bb[0] + OFF.x, b.bb[1] + OFF.y, b.bb[2] + OFF.x, b.bb[3] + OFF.y], foot: b.foot.map((q) => q.map((r) => r.map(wP))), f22: wF(b.f22), f12: wF(b.f12) }) : b);
const lx = (f) => (x, y) => f(x - OFF.x, y - OFF.y), lmApi = { H: lx(H), roof, bs, byBag: (id) => wB(byBag(id)), dtm: lx((x, y) => dtm.a[at(x, y)]), dsm: lx((x, y) => dsm.a[at(x, y)]), OL: OFF.x || OFF.y ? OL.map((e) => ({ ...e, point: e.point && wP(e.point), line: e.line?.map(wP), rings: e.rings?.map((r) => r.map(wP)) })) : OL, foot: (id) => wB(byBag(id))?.foot };
const lmAt = (l) => { if (l.bag && !byBag(l.bag)) return null; const p = l.at ? (typeof l.at === 'function' ? l.at(lmApi) : l.at) : [byBag(l.bag).x + OFF.x, byBag(l.bag).y + OFF.y]; return p && [p[0] - OFF.x, p[1] - OFF.y]; };
const LM = []; // the landmarks that belong to this tile
const lmMesh = (l, far, quiet) => { const [i, j] = chunkOf(...lmAt(l)), m = new Mesh(cc(i) + OFF.x, cc(j) + OFF.y); try { l.build(m, { ...lmApi, b: l.bag && wB(byBag(l.bag)), far }); } catch (e) { if (!quiet) console.error('LANDMARK FAILED', l.id, e.stack?.split('\n').slice(0, 3).join(' | ')); return null; } m.cx = cc(i); m.cy = cc(j); return { m, i, j }; };
const lmSolid = new Set(); // drawn landmarks and those of a neighbour that reach into this tile: they stop you, see below
for (const l of LANDMARKS) { let p; try { p = lmAt(l); } catch { p = null; } if (!p) continue; const b = l.bag && byBag(l.bag), here = mine([...p, ...p]); if (!here && !over(b ? b.bb : [p[0] - 130, p[1] - 130, p[0] + 130, p[1] + 130], NIEUW)) continue;
  const r = lmMesh(l, false, !here); if (!r) continue; const e = [1e9, 1e9, -1e9, -1e9]; for (let k = 0; k < r.m.pos.length; k += 4) { const x = r.m.pos[k] / 256 + r.m.cx, y = r.m.cy - r.m.pos[k + 2] / 256; e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.max(e[2], x); e[3] = Math.max(e[3], y); } if (!over(e, NIEUW)) continue;
  const o = square(...ownerOf([...p, ...p])), big = Math.max(o[0] - e[0], o[1] - e[1], e[2] - o[2], e[3] - o[3]) > 60; own.push(r.m); lmSolid.add(l); if (here) LM.push(l); if (!here && !big) continue; const m = big ? knip(r.m) : r.m; chunks[r.j][r.i].mesh.add(m); l.drawn = { big }; log('landmark', l.id, 'triangles', m.tris, big ? 'part in this tile' : ''); }
const LMfar = LANDMARKS.filter((l) => l.drawn);
for (const o of bgt('gebouwinstallatie')) if (/luifel/.test(o.p.plus_type)) for (const p of o.polys) { const r = open(p[0]), c = bbox(r), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; if (!P.inside([x, y]) || LM.some((l) => !l.bag && Math.hypot(lmAt(l)[0] - x, lmAt(l)[1] - y) < 6)) continue; const z = H(x, y) + 3.65, M = ch(x, y).mesh, q = ringArea(r) > 0 ? r : [...r].reverse(), col = [150, 148, 144]; M.poly(q.map((p) => [...p, z + .22]), q.map(() => [0, 0]), L.PLAIN, col, {}); M.poly([...q].reverse().map((p) => [...p, z]), q.map(() => [0, 0]), L.PLAIN, [190, 186, 178], { shade: .85 }); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; M.poly([[...a, z], [...b, z], [...b, z + .22], [...a, z + .22]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [206, 204, 198], {}); }); } // real canopies (BGT), height assumed
for (const o of bgt('overigbouwwerk')) if (o.level === 0 && /schuur|trafo|loods/.test(`${o.p.plus_type} ${o.p.type}`)) for (const p of o.polys) { const k = bs.length; const b = B.prism(o.id, p, H(p[0][0][0], p[0][0][1]), H(p[0][0][0], p[0][0][1]) + 2.4); if (!P.inside([b.x, b.y])) continue; const M = ch(b.x, b.y).mesh; for (const f of b.f22) M.poly(f.rings[0], f.rings[0].map((q) => f.roof ? [q[0] - b.x, q[1] - b.y] : [(q[0] + q[1] - b.x - b.y) / 2, q[2] / 3]), f.roof ? L.FLATROOF : L.BRICK, f.roof ? [110, 106, 100] : [126, 88, 70], {}); fillPoly(R, p, (q) => { if (!bld[q]) { bld[q] = 1; ctxSurf[q] = S.BUILDING; } }); B.wallSegs(b, H, solid, (globalThis.__s ??= [])); }

// ---- water, walls, collision
const segs = globalThis.__s ?? [];
const WG = waterGeometry({ W, H, building: bld, chunks, segs, trace: process.argv.includes('--trace'), NV, gp, lines: bgt('scheiding_lijn'), OFF });
if (process.argv.includes('--trace')) fs.writeFileSync(path.join(OUT, '../../shots-water.bin'), Buffer.concat([W.mask, W.covered, new Uint8Array(WG.comp.buffer), WG.boat]));
log('open water m2', WG.openArea.toFixed(0), 'covered m2', WG.coveredArea.toFixed(0), 'edges m', JSON.stringify(WG.edges, (k, v) => typeof v === 'number' ? Math.round(v) : v));
bs.forEach((b) => { if (!(b.own && !b.own.keep && lmSolid.has(b.own)) && over(b.bb, NIEUW)) B.wallSegs(b, H, solid, segs); }); // also buildings of the next tile that stand partly in this one
for (const m of own) B.meshSegs(m, H, segs);
const player0 = () => { if (!OFF.x && !OFF.y) return [18, -48]; for (let k = 0; k < 4000; k++) { const x = Math.cos(k * 2.4) * Math.sqrt(k) * 7, y = Math.sin(k * 2.4) * Math.sqrt(k) * 7, o = at(x, y); if (o >= 0 && !bld[o] && !openW[o] && (surf[o] === S.ROAD || surf[o] === S.PAVEMENT)) return [x, y]; } return [0, 0]; };
// start walking from every street, or the far side of a river would never be reached
const starts = [...new Set([at(...player0()), ...net.nodes.filter((p) => P.inside(p, 2)).map((p) => at(...p))])].filter((o) => o >= 0 && !bld[o] && !openW[o]);
const closed = []; log('gaps in the walls closed from the raster, m', B.closeGaps(bld, (o) => !bld[o] && !openW[o], segs, starts, closed).toFixed(0));
// a roof level with the street (parking garage, cellar) stops you without a wall in sight: a railing makes that visible
const flush = closed.filter((s) => roof.h[s.p] < H((s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2) + 1.3); { // join the raster edges into lines, straighten them and draw a railing
  const key = (p) => p.map((v) => v.toFixed(1)).join(), ends = new Map(); for (const g of flush) for (const e of [g.a, g.b]) { const k = key(e); if (!ends.has(k)) ends.set(k, []); ends.get(k).push(g); }
  const used = new Set(), walk = (g, e) => { const l = [e]; for (;;) { const n = ends.get(key(e)).find((h) => !used.has(h)); if (!n) return l; used.add(n); e = key(n.a) === key(e) ? n.b : n.a; l.push(e); } };
  const thin = (l) => { if (l.length < 3) return l; const a = l[0], b = l.at(-1); let m = 0, k = 0; l.forEach((p, i) => { const d = segDist(p[0], p[1], a, b); if (d > m) { m = d; k = i; } }); return m < .55 ? [a, b] : [...thin(l.slice(0, k + 1)).slice(0, -1), ...thin(l.slice(k))]; };
  let rails = 0; for (const g of flush) { if (used.has(g)) continue; used.add(g); const l = thin([...walk(g, g.a).reverse(), ...walk(g, g.b)]);
    for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.6)), M = ch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).mesh, at1 = (t) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return [x, y, Math.max(H(x, y), Math.min(H(x, y) + 1.3, roof.h[g.p]))]; }; rails += len;
      for (let q = 0; q <= n; q++) { const p = at1(q / n); if (!P.inside(p)) continue; /* the rest is for the next tile */ M.box(p[0], p[1], p[2] - .1, .04, .04, 1.15, L.PLAIN, [44, 52, 46], {}); if (q < n) { const e = at1((q + 1) / n); for (const z of [.4, .7, 1]) M.poly([[p[0], p[1], p[2] + z], [e[0], e[1], e[2] + z], [e[0], e[1], e[2] + z + .06], [p[0], p[1], p[2] + z + .06]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [44, 52, 46], { two: true }); } } } }
  log('railings at roofs level with the street, m', rails.toFixed(0)); }
let fences = 0;
// height of a garden or churchyard wall from AHN: the lower part of the samples, so that a tree above it does not count
const grond = (x, y) => { const o = at(x, y), v = o < 0 ? NaN : dtm.a[o]; return v === v ? v : H(x, y); };
// Measured along the whole line around the piece, because a bent wall has short pieces. Where the points differ much (a tree or shrub over it) the lowest quarter counts, and of a wall with few points no more than 1.1 m is believed
const wallTops = (l) => { const v = []; for (let k = 0; k + 1 < l.length; k++) { const a = l[k], b = l[k + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5)); for (let i = 0; i < n; i++) { const x = a[0] + (b[0] - a[0]) * (i + .5) / n, y = a[1] + (b[1] - a[1]) * (i + .5) / n; let m = 0; for (const [p, q] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]]) { const d = dsm.a[at(x + p, y + q)] - grond(x, y); if (d < 3.2 && d > m) m = d; } v.push([x, y, m]); } } return v; };
const wallHeight = (tops, m, len, unseen = .75) => { const all = tops.filter((t) => Math.hypot(t[0] - m[0], t[1] - m[1]) < Math.max(6, len / 2 + .1)).map((t) => t[2]).sort((p, q) => p - q), v = all.filter((h) => h > .25), q = (f) => v[Math.floor(v.length * f)] ?? 0; if ((all[Math.floor(all.length * .4)] ?? 0) < .3 && v.length < all.length * .6) return unseen; const h = q(.75) - q(.2) > .7 ? Math.min(1.8, q(.25)) : q(.4); return Math.min(v.length < 8 ? 1.1 : 2.4, Math.max(.5, h)); };
const pieces = (l) => { const o = []; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20)), q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let k = 0; k < n; k++) o.push([q(k / n), q((k + 1) / n), q(.5)]); } return o; };
for (const o of bgt('scheiding_lijn')) { if (!/^(muur|hek)$/.test(o.p.type) || o.level !== 0) continue; const wall = o.p.type === 'muur'; for (const l of wall ? o.lines.flatMap(NV.free) : o.lines) { const tops = wall ? wallTops(l) : null; for (const [a, b, md] of pieces(l)) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .3 || !P.knipLijn(a, b) || at(mx, my) < 0 || bld[at(mx, my)] || NO_FENCE.some(([x, y]) => Math.hypot(x - OFF.x - md[0], y - OFF.y - md[1]) < 1) || (wall && NV.step(mx, my) > .5)) continue; // a retaining wall is drawn by tools/modules/niveaus.mjs
  const nx = -(b[1] - a[1]) / len * .5, ny = (b[0] - a[0]) / len * .5; if (wall && (bld[at(mx + nx, my + ny)] || bld[at(mx - nx, my - ny)])) continue; // wall lines on a facade are the building itself
  const pub = (k) => k >= 1 && k <= 5; if (wall && len < 6 && pub(ctxSurf[at(mx + nx, my + ny)]) && pub(ctxSurf[at(mx - nx, my - ny)])) continue;
  if (wall && [0, 1.2, -1.2].some((k) => gp[NV.base[at(mx + nx * k, my + ny * k)]]?.kind === 'muur') && wallHeight(tops, [mx, my], len, 0) < .3) continue; // the edge of a wall that is drawn as a surface already, and the laser saw nothing stick out
  const hw = wall ? wallHeight(tops, [mx, my], len) : 1.05, Q = splitOnTin(a, b, 4, -HALF); fences++; segs.push({ a, b, k: WALL.FENCE });
  for (let q = 0; q + 1 < Q.length; q++) { const c = Q[q], d = Q[q + 1], m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], M = ch(...m).mesh; if (!P.inside(m)) continue; const ha = NV.rand(...c), hb = NV.rand(...d), w = Math.hypot(d[0] - c[0], d[1] - c[1]); if (wall) M.poly([[...c, ha - .2], [...d, hb - .2], [...d, hb + hw], [...c, ha + hw]], [[0, 0], [w / 2, 0], [w / 2, .7], [0, .7]], L.BRICK, [134, 92, 74], { two: true, shade: .9 }); else for (const z of [.45, 1]) M.poly([[...c, ha + z], [...d, hb + z], [...d, hb + z + .07], [...c, ha + z + .07]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [44, 52, 46], { two: true }); } } } }
log('collision segments', segs.length, 'fences/walls', fences);

// ---- ground mesh, coloured from the leaf-on aerial photo
// A floor at level -1 below a street, whose own height nobody measured (landings and steps in the vaults of the Binnendieze), would come out at street height, through the paving: left out
const blind = (g) => { if (g.level >= 0) return false; let n = 0, m = 0; fillPoly(R, g.p, (o) => { n++; if ((NV.pid0[o] >= 0 || NV.pid1[o] >= 0) && NV.base[o] >= 0) { const x = MIN + (o % N + .5) * RES, y = MIN + (Math.floor(o / N) + .5) * RES; if (NV.H(x, y) - NV.laag(x, y) < .5) m++; } }); return n > 0 && m > n * .8; };
let blinds = 0;
// The deck of a vault with a street on it (Binnendieze): only what sticks out beside that street, or concrete and paving lie at one height and shine through each other. For real decks niveaus.mjs does the same
for (const g of gp) { if (!g.vault || g.kind !== 'brug' || g.lv !== 0) continue; const b = bbox(g.p[0]), rnd = (p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000])), l = gp.filter((h) => h.lv === 0 && (h.vault && h.kind !== 'brug' || /^(weg|berm|terrein|groen)$/.test(h.kind)) && over(b, bbox(h.p[0]))); if (l.length) try { g.show = pc.difference(rnd(g.p), ...l.map((h) => rnd(h.p))).filter((p) => Math.abs(ringArea(p[0])) > .05); } catch { /* keeps its whole outline */ } }
for (const g of gp) {
  if (!g.vis) continue; if (blind(g)) { blinds++; continue; }
  NV.drape(g, (c3, a, b, light) => chunks[b][a].ground.poly(c3, g.c[1], light ? (p) => { const f = light(p); return g.col.map((v) => Math.round(v * f)); } : g.col)); // light: darker below a deck
}
if (blinds) log('floors at level -1 without a height of their own, left out', blinds);
log('cracks closed: points of the ground moved onto the edge beside them', naden(chunks, (c) => c.ground));
const vloeren = { n: 0, m2: 0 }; for (const o of pand) for (const p of o.polys) { // floor below buildings, closes slivers between BGT and 3DBAG outlines
  const c = bbox(p[0]), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; if (!over(c, NIEUW)) continue; let wet = 0, n = 0; fillPoly(R, p, (q) => { n++; wet += openW[q]; }); if (wet > n * .3) continue;
  // It takes the height of the ground, never of a deck or an upper floor beside the building. Where the outline is partly open (a passage, an arcade, a slope) one large triangle would stick out above the street: small pieces there, and none where the street has its own surface
  const tri3 = triangulate(p).map((t) => t.map((q) => [q[0], q[1], H.onder(q[0], q[1]) - .04])); let prik = 0; for (const [a, b, d] of tri3) { const det = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(det) < .5) continue; fillPoly(R, [[a, b, d]], (q) => { if (bld[q] || NV.base[q] < 0) return; const x = MIN + (q % N + .5) * RES, y = MIN + (Math.floor(q / N) + .5) * RES, s = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / det, u = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / det; if (a[2] + (b[2] - a[2]) * s + (d[2] - a[2]) * u > NV.laag(x, y) + .02) prik++; }); }
  const S2 = prik ? 2 : 128, K2 = CHUNK / S2; if (prik) { vloeren.n++; vloeren.m2 += prik * RES * RES; }
  for (const t of tri3) cutOnTin(t, S2, -HALF, (f, i, j) => { const a = Math.floor(i / K2), b = Math.floor(j / K2); if (a < 0 || b < 0 || a >= NCH || b >= NCH) return; if (prik) { let kaal = 0; fillPoly(R, [f], (q) => { if (NV.base[q] < 0) kaal++; }); if (!kaal && Math.abs(ringArea(f)) > .3) return; } chunks[b][a].ground.poly(f.map((q) => [q[0], q[1], H.onder(q[0], q[1]) - .04]), L.PAVER, [124, 116, 108]); }, false); }
log('floors below buildings that stuck out above the street, now in small pieces', vloeren);
let kerb = 0;
for (const g of gp) if (g.level === 0 && (g.c[0] === S.ROAD || g.c[0] === S.PARKING || g.c[0] === S.CYCLE)) for (const r of g.p) { const o = open(r), ccw = ringArea(o) > 0, sg = (ccw ? 1 : -1) * (r === g.p[0] ? 1 : -1); // kerb stones between carriageway and pavement
  for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .4) continue; const nx = (b[1] - a[1]) / l * sg, ny = -(b[0] - a[0]) / l * sg;
    const Q = splitOnTin(a, b, 16, -HALF); for (let q = 0; q + 1 < Q.length; q++) { const c = Q[q], d = Q[q + 1], m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], k = at(m[0] + nx * .5, m[1] + ny * .5); if (!P.inside(m) || surf[k] !== S.PAVEMENT || bld[k]) continue; kerb++; const v = [c, d, [d[0] + nx * .13, d[1] + ny * .13], [c[0] + nx * .13, c[1] + ny * .13]].map((p) => [p[0], p[1], H(...p) + .025]), z = v.map((p) => p[2]); if (Math.max(...z) - Math.min(...z) > .3 + Math.hypot(d[0] - c[0], d[1] - c[1]) * .25) continue; /* at the mouth of a tunnel: half of it on the street above */ ch(...m).ground.poly(sg > 0 ? [v[0], v[3], v[2], v[1]] : v, L.CONCRETE, [150, 146, 138]); } } }
log('kerbs', kerb);

// ---- props, lamps, terraces
const { out: props, statues, buiten } = P.props(dtm, dsm, ctxSurf, H);
for (const l of LM) if (l.clearProps) { const [x, y] = lmAt(l); for (let i = props.length - 1; i >= 0; i--) if ((props[i].t === PROP.STATUE || props[i].t === PROP.FOUNTAIN) && Math.hypot(props[i].x - x, props[i].y - y) < l.clearProps) props.splice(i, 1); } // drawn as a landmark
const clear = (x, y, r) => { for (let a = 0; a < 8; a++) { const o = at(x + r * Math.cos(a * .785), y + r * Math.sin(a * .785)); if (o < 0 || bld[o] || openW[o]) return false; } return true; };
let lamps = 0; const lampPos = [];
for (const e of net.edges) { if (e.n < 0 || !(e.f & NET.FOOT)) continue; const l = [net.nodes[e.a], ...e.p, net.nodes[e.b]]; let d = 12; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d < len) { const x = a[0] + (b[0] - a[0]) * d / len, y = a[1] + (b[1] - a[1]) * d / len, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len, sd = lamps & 1 ? 1 : -1; d += 26; for (const o of [2.2, 3, 3.8, 4.6, 1.6]) { const X = x + nx * o * sd, Y = y + ny * o * sd, k = ctxSurf[at(X, Y)]; if ((k === S.PAVEMENT || k === S.PEDESTRIAN) && clear(X, Y, .7) && !lampPos.some((p) => Math.hypot(p[0] - X, p[1] - Y) < 14)) { const z = a[2] != null && b[2] != null ? a[2] + (b[2] - a[2]) * (d - 26) / len : H(x, y), deck = NV.dekken(X, Y).find((q) => Math.abs(q.z - z) < 1); if (!deck && Math.abs(H(X, Y) - z) > 1.2) continue; /* on a bridge at the height of the deck, not below it */ lampPos.push([X, Y]); props.push({ t: PROP.LAMP, x: X, y: Y, rot: 0, size: 4, ...(deck && { h: deck.z }) }); lamps++; break; } } } d -= len; } }
for (const t of terraces) props.push({ t: PROP.TERRACE, x: t.x, y: t.y, rot: t.rot, size: t.w, d: t.d, tagged: t.tagged });
// everything that lives in a file of its own: street furniture, markings, greenery, railways, viaducts (tools/modules/, see docs/city.md)
const mctx = { OFF, HALF, TILE, H, at, dtm, dsm, winter, summer, bgt, osm, gp, bs, byBag, roof, surf: ctxSurf, bld, openW, W, net, streets, streetAt, niv: NV, ch, chunks, segs, props, lampPos, clear, inside: P.inside, knipLijn: P.knipLijn, own, LM, api: lmApi, facades, fars: null, farData: { extra: {}, bin: {} } };
await runModules('bouw', mctx);
const WANDLAAG = new Set(['BRICK', 'PLASTER', 'STONE', 'CONCRETE', 'BOARDS', 'STEEN', 'STEEN_L', 'STEEN_D', 'GRINDBETON', 'PANEEL', 'RABAT', 'SCHROOT', 'GOLF', 'DAMWAND', 'SANDWICH'].map((k) => L[k]));
const gatlijst = [], gatwand = { wand: (l) => WANDLAAG.has(l), zet: ({ a, b, top, stof }) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, p = [a[0] - ux * .3 + uy * .03, a[1] - uy * .3 - ux * .03], q = [b[0] + ux * .3 + uy * .03, b[1] + uy * .3 - ux * .03], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!P.inside(m)) return; if ([.1, .5, .9].every((e) => [.5, -.5].every((t) => { const o = at(a[0] + (b[0] - a[0]) * e + uy * t, a[1] + (b[1] - a[1]) * e - ux * t); return o >= 0 && ctxSurf[o] === S.BUILDING; }))) return; /* house on both sides: nobody sees it */ const { laag = L.BRICK, kleur = [134, 92, 74], s = .5 } = stof ?? {}, zp = H(...p) - .15, zq = H(...q) - .15, w = l + .6; if (top < Math.max(zp, zq) + 1.6) return; if (l >= 4) gatlijst.push([Math.round(m[0] + OFF.x), Math.round(-m[1] - OFF.y), +l.toFixed(1), +(top - zp).toFixed(1)]);
  ch(...m).mesh.poly([[...q, zq], [...p, zp], [...p, top], [...q, top]], [[0, 0], [w * s, 0], [w * s, (top - zp) * s], [0, (top - zq) * s]], laag, kleur, { shade: [.62, .62, .85, .85] }); } }; // seen from the left side of a-b, a little behind the line
const hekken = chunks.flat().flatMap((c) => { const o = [], h = c.bin.hekwerk?.d ?? [], g = c.bin.gaas?.d ?? []; for (let k = 0; k < h.length; k += 8) o.push([c.cx + h[k] / 64, c.cy - h[k + 1] / 64, c.cx + h[k + 3] / 64, c.cy - h[k + 4] / 64, Math.min(h[k + 2], h[k + 5]) / 64, (Math.max(h[k + 2], h[k + 5]) + h[k + 6]) / 64]);
  for (let k = 0; k < g.length; k += 7) { const x = c.cx + g[k] / 128, y = c.cy - g[k + 1] / 128, a = g[k + 3] / 1000, u = Math.cos(a) * g[k + 4] / 256, v = Math.sin(a) * g[k + 4] / 256; o.push([x - u, y - v, x + u, y + v, g[k + 2] / 64, g[k + 2] / 64 + g[k + 5] / 128]); } return o; }); // fences and nets that the browser draws
log('house walls follow what is drawn, m', JSON.stringify(volgen({ H, meshes: [...chunks.flat().map((c) => c.mesh), ...own, rondom], lijnen: hekken, segs, raster: closed.filter((s) => !flush.includes(s)), bld, surf: ctxSurf, R, vloer: S.PAVEMENT, HUIS: S.BUILDING, teken: gatwand, WAND: WALL.BUILDING, HEK: WALL.FENCE, log: process.env.ZICHT_LOG && ((l) => fs.writeFileSync(process.env.ZICHT_LOG, JSON.stringify(l))) })));
if (gatlijst.length) log('walls missing over 4 m or more, closed with brick (a model that faces inwards?) [x, z, m, height]', JSON.stringify(gatlijst.sort((a, b) => b[2] - a[2]).slice(0, 40)));
for (let i = props.length - 1; i >= 0; i--) if (!P.inside([props[i].x, props[i].y])) { if (props[i].t === PROP.TREE) buiten.push(props[i]); props.splice(i, 1); } // things of the next tile; trees there still cast their shadow here
for (const p of props) ch(p.x, p.y).props.push(p);
const count = {}; for (const p of props) count[p.t] = (count[p.t] ?? 0) + 1; log('props by type', JSON.stringify(count), 'awnings', awn);
for (const p of poi.list) if (P.inside([p.x, p.y])) ch(p.x, p.y).pois.push(p);

// ---- far geometry
class Far extends Mesh { holed(r, c, n) { earcutHoled(this, r, () => [0, 0], L.PLAIN, c, 0, n); } }
const fars = chunks.map((r) => r.map((c) => new Far(c.cx, c.cy)));
bs.forEach((b, k) => { if (b.outside) return; const [i, j] = chunkOf(b.x, b.y); if (b.own && b.own.far !== 'both') return; if (b.area <= 18) return; if (!b.deel) { B.buildFar(b, k, { roof, far: fars[j][i] }); return; } const m = new Far(cc(i), cc(j)); B.buildFar(b, k, { roof, far: m }); fars[j][i].add(knip(m)); });
const lmFar = []; for (const l of LMfar) { const r = lmMesh(l, true); if (r) { if (l.drawn.big) r.m = knip(r.m); fars[r.j][r.i].add(r.m); lmFar.push({ m: r.m, l }); } }

await runModules('ver', { ...mctx, fars, farAt: (x, y) => { const [i, j] = chunkOf(x, y); return fars[j][i]; } });
// ---- lightmap
// only things that exist in the scene cast baked shadows: buildings and mapped trees, not the stalls and vans in the scan
const ownRoofSkip = new Uint8Array(N * N).fill(1); for (let o = 0; o < N * N; o++) if (bld[o]) ownRoofSkip[o] = 0;
for (const p of [...props, ...buiten]) if ((p.t ?? PROP.TREE) === PROP.TREE) { const r = Math.min(4, 1 + p.size * .25), c = Math.ceil(r / RES), o = at(p.x, p.y); for (let b = -c; b <= c; b++) for (let a = -c; a <= c; a++) if (a * a + b * b <= c * c && ownRoofSkip[o + b * N + a] !== undefined) ownRoofSkip[o + b * N + a] = 0; }
// the slowest step; kept in data/raw/ (not in Git) as long as its inputs stay the same
const lmCache = path.join(RAW, 'licht'); fs.mkdirSync(lmCache, { recursive: true });
const lmKey = crypto.createHash('sha1').update('grens 1').update(new Uint8Array(heights.buffer ?? Float32Array.from(heights).buffer)).update(ownRoofSkip).update(NV.key).update(G.lightmap.toString()).digest('hex').slice(0, 12), lmFile = path.join(lmCache, `${lmKey}.bin`);
let LMp; try { const b = zlib.gunzipSync(fs.readFileSync(lmFile)); LMp = { sun: b.subarray(0, N * N), sky: b.subarray(N * N) }; } catch { /* not there, or just thrown away by another bake */ }
if (!LMp) { for (const f of fs.readdirSync(lmCache).map((f) => { try { return [path.join(lmCache, f), fs.statSync(path.join(lmCache, f)).mtimeMs]; } catch { return ['', 0]; } }).sort((p, q) => q[1] - p[1]).slice(8)) if (f[0]) fs.rmSync(f[0], { force: true }); /* 1 MB each: only the newest ones stay */ LMp = G.lightmap(dtm, dsm, H, ownRoofSkip); const tmp = `${lmFile}.${process.pid}`; fs.writeFileSync(tmp, zlib.gzipSync(Buffer.concat([LMp.sun, LMp.sky]), { level: 1 })); fs.renameSync(tmp, lmFile); }
log('lightmap done');

// ---- boat routes along the OSM waterways, routed through the measured water mask
const astar = (a, b) => { const st = at(...a), en = at(...b), D = new Map([[st, 0]]), prev = new Map(), heap = [[0, st]], hx = en % N, hy = Math.floor(en / N); const push = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
  while (heap.length) { const [, o] = pop(); if (o === en) { const r = [o]; let p = o; while (prev.has(p)) r.push(p = prev.get(p)); return r.reverse(); } const d = D.get(o); if (D.size > 400000) return null; for (const [q, c] of [[1, 1], [-1, 1], [N, 1], [-N, 1], [N + 1, 1.414], [N - 1, 1.414], [1 - N, 1.414], [-N - 1, 1.414]]) { const p = o + q; if (!WG.comp[p]) continue; const bd = bdist(p), e = d + c * (1 + 2.5 / (bd * bd)); if (e < (D.get(p) ?? 1e18)) { D.set(p, e); prev.set(p, o); push([e + Math.hypot(p % N - hx, Math.floor(p / N) - hy), p]); } } } return null; };
const bdc = new Map(), bdist = (o) => { if (!bdc.has(o)) bdc.set(o, Math.max(.3, WG.bankDist(MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES))); return bdc.get(o); };
const snap = (p) => { const o = at(...p); if (o < 0) return null; let b = null; for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) { const k = o + y * N + x; if (WG.comp[k]) { const d = x * x + y * y - Math.min(9, bdist(k) ** 2 * 4); if (!b || d < b.d) b = { d, k }; } } return b && [MIN + (b.k % N + .5) * RES, MIN + (Math.floor(b.k / N) + .5) * RES]; };
const NAAMLOOS = OFF.x || OFF.y ? '' : 'Binnendieze'; /* water without a name: the Binnendieze in the old town, elsewhere simply without */ const boat = []; let failed = 0; const binnen = (p) => p.map((v) => Math.max(-HALF + .1, Math.min(HALF - .1, v))); // a point on the border itself has no cell
for (const w of vaart) for (const run of w.parts) { // run: the way inside this tile, from border to border; null = no water at the border there
  const long = []; run.forEach((p, i) => { if (!p) return; const q = run[i - 1]; if (q && i > 1) { const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 60); for (let k = 1; k < n; k++) long.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]); } if (!i || i === run.length - 1 || i % 6 === 0 || (q && Math.hypot(p[0] - long.at(-1)[0], p[1] - long.at(-1)[1]) > 40)) long.push(p); });
  const rand = (p) => Math.abs(p[0]) === HALF || Math.abs(p[1]) === HALF, save = () => { if (pts.length > 1) boat.push({ name: w.tags.name, pts }); pts = []; }; let pts = [];
  for (let i = 0; i + 1 < long.length; i++) { const a = snap(long[i]), b = snap(long[i + 1]), r = a && b && astar(a, b); if (!r) { failed++; save(); continue; } const q = r.map((o) => [MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES]); if (!pts.length && rand(long[i])) pts.push(long[i]); pts.push(...(pts.length ? q.slice(1) : q)); if (rand(long[i + 1])) { pts.push(long[i + 1]); save(); } } save(); }
// routes in the same open water that do not touch (the line of a harbour or a side arm stops short of the main one): joined over the water. Other levels, so locks and weirs, stay apart
let joined = 0; { const G = new Map(), cel = (p) => at(...binnen(p)), touch = (a, b) => [a.pts[0], a.pts.at(-1)].some((p) => b.pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1));
  for (const b of boat) { const c = WG.comp[cel(b.pts[b.pts.length >> 1])]; if (!c) continue; if (!G.has(c)) G.set(c, []); G.get(c).push(b); }
  for (const l of G.values()) { let sets = l.map((b) => [b]); for (let k = 0; k < sets.length; k++) for (let q = k + 1; q < sets.length; q++) if (sets[k].some((a) => sets[q].some((b) => touch(a, b) || touch(b, a)))) { sets[k].push(...sets.splice(q, 1)[0]); q = k; }
    const size = (t) => t.reduce((n, b) => n + b.pts.length, 0); sets.sort((a, b) => size(b) - size(a)); while (sets.length > 1) { let best = null; for (let k = 1; k < sets.length; k++) for (const a of sets[k]) for (let i = 0; i < a.pts.length; i += i + 4 < a.pts.length ? 4 : 1) for (const b of sets[0]) for (let j = 0; j < b.pts.length; j += j + 4 < b.pts.length ? 4 : 1) { const d = Math.hypot(a.pts[i][0] - b.pts[j][0], a.pts[i][1] - b.pts[j][1]); if (!best || d < best.d) best = { d, k, a, p: a.pts[i], q: b.pts[j] }; }
      const r = best.d < 400 && astar(binnen(best.p), binnen(best.q)); if (r && r.length * RES < best.d * 4 + 60) { const link = { name: best.a.name, pts: [best.p, ...r.slice(1, -1).map((o) => [MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES]), best.q] }; boat.push(link); sets[0].push(link); joined++; } else if (best.d >= 400) break; sets[0].push(...sets.splice(best.k, 1)[0]); } } }
let bl = 0, bc = 0; for (const b of boat) { const s = P.rdp(b.pts, .45), out = []; for (let i = 0; i + 1 < s.length; i++) { const l = Math.hypot(s[i + 1][0] - s[i][0], s[i + 1][1] - s[i][1]), n = Math.ceil(l / 6); for (let k = 0; k < n; k++) out.push([s[i][0] + (s[i + 1][0] - s[i][0]) * k / n, s[i][1] + (s[i + 1][1] - s[i][1]) * k / n]); } out.push(s[s.length - 1]); b.pts = out.map((p) => [rd(p[0], 10), rd(-p[1], 10), W.covered[at(...binnen(p))] ? 1 : 0]); for (let i = 0; i + 1 < out.length; i++) { const l = Math.hypot(out[i + 1][0] - out[i][0], out[i + 1][1] - out[i][1]); if (b.name === 'Binnendieze' || !b.name) { bl += l; if (b.pts[i][2]) bc += l; } } }
// where a route begins or ends halfway another one, that one gets a point too: the browser joins them there
for (const b of boat) for (const e of [b.pts[0], b.pts.at(-1)]) for (const c of boat) { if (c === b || c.pts.some((p) => Math.hypot(p[0] - e[0], p[1] - e[1]) < .3)) continue; const i = c.pts.findIndex((p, i) => i && segDist(e[0], e[1], c.pts[i - 1], p) < 1.2); if (i > 0) c.pts.splice(i, 0, [e[0], e[1], c.pts[i][2]]); }
log('boat routes', boat.length, 'joined', joined, 'failed links', failed, 'Binnendieze route m', bl.toFixed(0), 'covered', bc.toFixed(0));

// ---- spawns, Markt, landmarks
const centre = !OFF.x && !OFF.y, markt = centre ? P.squarePolygon([20, -45], 'Markt', net, streets, ctxSurf) : { ring: [[0, 0], [1, 0], [1, 1], [0, 1]], area: 0 }; log('Markt polygon', markt.ring.length, 'points', markt.area, 'm2');
const bays = P.parking(bgt('wegdeel')).filter(([x, y]) => !bld[at(x, y)]);
const head = (dx, dy) => rd(Math.atan2(dx, dy), 1000); // compass heading in radians: 0 = north, clockwise
const near = (a) => a.sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z)), sp = (x, y, dx, dy, k) => ({ x: rd(x), z: rd(-y), heading: head(dx, dy), ...k });
const along = (flag, sf, step, r) => { const o = []; for (const e of net.edges) { if (!(e.f & flag) || e.f & NET.STEPS || (flag === NET.CAR && e.kind < 4)) continue; const l = [net.nodes[e.a], ...e.p, net.nodes[e.b]]; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (sf.includes(ctxSurf[at(x, y)]) && clear(x, y, r) && !o.some((p) => Math.hypot(p.x - x, p.z + y) < step)) o.push(sp(x, y, b[0] - a[0], b[1] - a[1], { street: net.names[e.n] })); } } return near(o); };
const cyc = along(NET.CYCLE, [S.CYCLE, S.ROAD, S.PEDESTRIAN], 30, 1.5), boats = []; for (const b of boat) b.pts.forEach((p, i) => { const q = b.pts[i + 1]; if (q && !p[2] && WG.bankDist(p[0], -p[1]) > 1.3 && !boats.some((s) => Math.hypot(s.x - p[0], s.z - p[1]) < 45)) boats.push({ x: p[0], z: p[1], heading: head(q[0] - p[0], -(q[1] - p[1])), y: W.level[W.mask[at(...binnen([p[0], -p[1]]))]], water: b.name ?? NAAMLOOS }); });
const player = (centre ? [[18, -48], [25, -45], [15, -50], [10, -52], [30, -40]] : Array.from({ length: 900 }, (_, k) => [Math.cos(k * 2.4) * k * .55, Math.sin(k * 2.4) * k * .55])).find(([x, y]) => clear(x, y, 3) && ctxSurf[at(x, y)] !== S.GREEN) ?? [18, -48];
const spawns = { player: [sp(...player, -.6, .8)], car: along(NET.CAR, [S.ROAD], 45, 2).slice(0, 40), bicycle: cyc.slice(0, 40), scooter: cyc.filter((_, i) => i % 2).slice(0, 25), fatbike: cyc.filter((_, i) => i % 3 === 2).slice(0, 20), boat: near(boats).slice(0, 25) };
const lmk = (id, name, x, y, k) => ({ id, name, x: rd(x), z: rd(-y), y: rd(H(x, y)), ...k }), top = (id) => { const b = byBag(id); let z = 0; if (b) for (const f of b.f22) for (const p of f.rings[0]) z = Math.max(z, p[2]); return rd(z); }, foot = (id) => byBag(id)?.foot[0][0].map((p) => [rd(p[0]), rd(-p[1])]);
const bk = (id) => byBag(id) ?? { x: 0, y: 0 }, fnd = (n) => OL.find((e) => e.tags.name === n), mid = (l) => { const c = bbox(l); return [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]; };
const landmarks = !centre ? statues.map((s, i) => lmk(`kunst-${i}`, s.name, s.x, s.y, { art: true })) : [
  lmk('stadhuis', "Stadhuis 's-Hertogenbosch", bk('0796100000229342').x, bk('0796100000229342').y, { soort: 'gebouw', bag: '0796100000229342', top: top('0796100000229342'), footprint: foot('0796100000229342') }),
  lmk('moriaan', 'De Moriaan', bk('0796100000239579').x, bk('0796100000239579').y, { soort: 'gebouw', bag: '0796100000239579', top: top('0796100000239579'), footprint: foot('0796100000239579') }),
  lmk('kleine-winst', 'De Kleine Winst', bk('0796100000229335').x, bk('0796100000229335').y, { soort: 'gebouw', bag: '0796100000229335', top: top('0796100000229335'), footprint: foot('0796100000229335') }),
  lmk('jeroen-bosch', 'Standbeeld Jeroen Bosch', ...osm('poi').find((e) => e.tags.name === 'Jeroen Bosch' && e.tags.tourism === 'artwork').point, { soort: 'kunst' }),
  lmk('puthuis', 'Puthuis', ...mid(fnd('Puthuis').line)), lmk('olv-huisje', 'Onze-Lieve-Vrouwehuisje', ...mid(fnd('Onze-Lieve-Vrouwehuisje').line)),
  lmk('sint-jan', 'Sint-Janskathedraal', 322, -141, { soort: 'kerk', bag: SINT_JAN, top: 76, footprint: foot(SINT_JAN) }),
  ...statues.map((s, i) => lmk(`kunst-${i}`, s.name, s.x, s.y, { art: true })).filter((s) => s.name !== 'Jeroen Bosch')];

for (const l of LM) if (l.naam && !landmarks.some((k) => k.id === l.id)) { const [x, y] = lmAt(l), b = l.bag && byBag(l.bag); landmarks.push(lmk(l.id, l.naam, x, y, { ...(l.soort && { soort: l.soort }), ...(b && { bag: l.bag, top: top(l.bag), footprint: foot(l.bag) }) })); }

// ---- write
fs.mkdirSync(path.join(OUT, 'c'), { recursive: true }); // files are overwritten in place: a running dev server loses track of a folder that is deleted and made again
const stats = { files: {}, tris: { mesh: 0, ground: 0, water: 0, far: 0 }, verts: 0 };
for (const s of segs) { const c = P.knipLijn(s.a, s.b); if (!c) continue; const q = (t) => [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], e = c[0] > 0 || c[1] < 1 ? { ...s, a: q(c[0]), b: q(c[1]) } : s; const m = Math.ceil(Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) / 96) || 1, w = (k) => [e.a[0] + (e.b[0] - e.a[0]) * k / m, e.a[1] + (e.b[1] - e.a[1]) * k / m]; for (let k = 0; k < m; k++) { const f = m > 1 ? { ...e, a: k ? w(k) : e.a, b: k < m - 1 ? w(k + 1) : e.b } : e; ch((f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2).segs.push(f); } /* the game looks for walls one chunk around itself: a longer line is unknown at its far end */ } // walls end at the border, the next tile has the rest
log('decks and wall heights', JSON.stringify(finishLevels(NV, chunks)));
const loose = [spreid(chunks, (c) => c.mesh), spreid(chunks, (c) => c.ground), spreid(fars.map((r) => r.map((m) => ({ mesh: m }))), (c) => c.mesh)]; log('triangles moved to the chunk where they lie', loose.map((e) => e[0]).join('/')); if (loose.some((e) => e[1])) console.error('WARNING pieces too far from this tile, clamped:', loose.map((e) => e[1]).join('/'), 'near x,z', [...new Set(loose.flatMap((e) => e[2]))].slice(0, 6).map((k) => { const [x, y] = k.split(',').map(Number); return `${x + OFF.x},${-y - OFF.y}`; }).join(' '));
facades.forEach((f) => { f.street && Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]) > 2 && P.inside([(f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2]) && ch((f.a[0] + f.b[0]) / 2, (f.a[1] + f.b[1]) / 2).fac.push(f); });
// numbers of the texture layers in this tile (stad.mjs bakes again when one of them gets another number) and its height range
const used = new Set(), range = [1e9, -1e9], note = (pos) => { for (let i = 0; i < pos.length; i += 4) { used.add(pos[i + 3]); const y = pos[i + 1] / 256; if (y < range[0]) range[0] = y; if (y > range[1]) range[1] = y; } };
const buf = (m, k) => (note(m.pos), { [k + 'P']: { t: 'i16', c: 4, d: m.pos }, [k + 'C']: { t: 'u8', c: 4, d: m.col }, [k + 'I']: { t: m.pos.length > 262140 ? 'u32' : 'u16', c: 1, d: m.idx } });
const BUDGET = 3e5, GZ = { level: 9, memLevel: 6 }; let grof = []; // bytes of a chunk file; memLevel 6 packs 2 % better than the usual 8, because every stream gets a code table of its own
for (const row of chunks) for (const c of row) {
  const q = (v, o) => Math.max(-32768, Math.min(32767, Math.round((v - o) * 128))), sr = new Uint8Array(CELLS * CELLS), sun = new Uint8Array(128 * 128), sky = new Uint8Array(128 * 128);
  const i0 = (128 + c.i * CELLS), j1 = 128 + (c.j + 1) * CELLS - 1; // row 0 = north
  for (let r = 0; r < CELLS; r++) for (let k = 0; k < CELLS; k++) { const o = (j1 - r) * N + i0 + k; sr[r * CELLS + k] = (NV.low[o] || ctxSurf[o]) | (WG.boat[o] ? FLAG_BOAT : 0) | (W.mask[o] ? FLAG_WATER_BELOW : 0) | (W.covered[o] && !bld[o] ? FLAG_BRIDGE : 0); }
  for (let r = 0; r < 128; r++) for (let k = 0; k < 128; k++) { const o = (j1 - 2 * r) * N + i0 + 2 * k; sun[r * 128 + k] = (LMp.sun[o] + LMp.sun[o + 1] + LMp.sun[o - N] + LMp.sun[o - N + 1]) >> 2 & 0xf0; sky[r * 128 + k] = LMp.sky[o] & 0xf8; }
  const cyr = c.cy, sg = c.segs.flatMap((s) => [q(s.a[0], c.cx), q(-s.a[1], -cyr), q(s.b[0], c.cx), q(-s.b[1], -cyr)]);
  const meta = { i: c.i, j: c.j, signs: c.signs.map((s) => [s.name, rd(s.x), rd(s.h), rd(-s.y), rd(s.w), rd(s.nx, 1000), rd(-s.ny, 1000), s.col, s.cat === 'food' ? 1 : 0]), pois: c.pois.map((p) => ({ id: p.id, name: p.name, cat: p.cat, kind: p.kind, x: rd(p.x), z: rd(-p.y), ...(p.cuisine && { cuisine: p.cuisine }), ...(p.terrace && { terrace: true }), ...(p.front && { door: [rd(p.front[0]), rd(-p.front[1])], facing: head(p.n[0], p.n[1]), width: rd(p.w) }) })), props: c.props.filter((p) => p.t !== PROP.TREE).map((p) => [p.t, rd(p.x), rd(-p.y), rd(p.rot), rd(p.size ?? 0), ...(p.d ? [rd(p.d), p.tagged ? 1 : 0] : p.info || p.h != null ? [p.info ?? 0] : []), ...(p.h != null ? [...(p.d ? [] : [0]), rd(p.h)] : [])]), ...(Object.keys(c.extra).length && { x: c.extra }) };
  const trees = c.props.filter((p) => p.t === PROP.TREE);
  zuinig(c.mesh); zuinig(c.ground);
  const pak = (sg) => encode(meta, { ...buf(c.mesh, 'b'), bN: { t: 'i8', c: 4, d: c.mesh.nrm }, bU: { t: 'i16', c: 2, d: c.mesh.uv }, ...buf(c.ground, 'g'), ...buf(c.water, 'w'), surf: { t: 'u8', d: sr, raw: 1 }, sun: { t: 'u8', d: sun, raw: 1 }, sky: { t: 'u8', d: sky, c: 1 }, seg: { t: 'i16', c: 4, d: sg }, segK: { t: 'u8', d: c.segs.map((s) => s.k), raw: 1 }, tree: { t: 'i16', c: 3, d: trees.flatMap((p) => [q(p.x, c.cx), q(-p.y, -cyr), Math.round(p.size * 128)]) }, fac: { t: 'i16', c: 6, d: c.fac.flatMap((f) => [q(f.a[0], c.cx), q(-f.a[1], -cyr), q(f.b[0], c.cx), q(-f.b[1], -cyr), Math.round(f.base * 128), Math.round(f.eave * 128)]) }, ...c.bin });
  const k = `${c.i}_${c.j}`; stats.files[k] = 0; stats.tris.mesh += c.mesh.tris; stats.tris.ground += c.ground.idx.length / 3; stats.tris.water += c.water.idx.length / 3; stats.verts += (c.mesh.pos.length + c.ground.pos.length) / 4;
  later.push((async () => { let z = await gzip(pak(sg), GZ); if (z.length > BUDGET) { const was = z.length; zuinig(c.mesh, true); z = await gzip(pak(sg.map((v) => Math.round(v / 4) * 4)), GZ); /* walls you bump into: steps of 3 cm */ grof.push(`${k} ${Math.round(was / 1000)} -> ${Math.round(z.length / 1000)} kB`); } fs.writeFileSync(path.join(OUT, 'c', `${k}.ocb`), z); stats.files[k] = z.length; })());
}
await Promise.all(later); if (grof.length) log('chunks above the budget written with coarser numbers:', grof.join(', '));
{ // core: heights, street names, water level index, far geometry
  const n = HALF * 2 / 4, lv = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (const r of [0, 4, 24]) { const m = new Map(); for (let b = -r; b < 8 + r; b += r > 4 ? 2 : 1) for (let a = -r; a < 8 + r; a += r > 4 ? 2 : 1) { const w = W.mask[(128 + j * 8 + b) * N + 128 + i * 8 + a]; if (w) m.set(w, (m.get(w) ?? 0) + 1); } if (m.size) { v = [...m].sort((p, q) => q[1] - p[1])[0][0]; break; } } lv[j * n + i] = v; } // the water body that fills most of the cell, or else the nearest
  const f = { pos: [], nrm: [], uv: [], col: [], idx: [] }, ranges = [];
  for (const row of fars) for (const m of row) { ranges.push([f.pos.length / 4, m.pos.length / 4, f.idx.length, m.idx.length]); for (const k of ['pos', 'nrm', 'uv', 'col']) for (const v of m[k]) f[k].push(v); for (const v of m.idx) f.idx.push(v); stats.tris.far += m.tris; }
  const s = { hgt: { t: 'i16', c: 1, d: Array.from(heights, (v) => Math.round(v * 256)) }, street: { t: 'u16', d: streets.id }, level: { t: 'u8', d: lv }, fP: { t: 'i16', c: 4, d: f.pos }, fN: { t: 'i8', c: 4, d: f.nrm }, fU: { t: 'i16', c: 2, d: f.uv }, fC: { t: 'u8', c: 4, d: f.col }, fI: { t: 'u16', d: f.idx } };
  const split = (keys) => Object.fromEntries(keys.map((k) => [k, s[k]]));
  fs.writeFileSync(path.join(OUT, 'core.ocb'), gz(encode({ streets: net.names, levels: W.level }, split(['hgt', 'street', 'level']))));
  for (const k of Object.keys(mctx.farData.bin)) if (/^(f[PNUCI]|tree)$/.test(k)) throw new Error(`ctx.farData.bin.${k}: the bake uses this name itself`);
  fs.writeFileSync(path.join(OUT, 'far.ocb'), gz(encode({ ranges, extra: mctx.farData.extra }, { ...mctx.farData.bin, ...split(['fP', 'fN', 'fU', 'fC', 'fI']), tree: { t: 'i16', c: 3, d: props.filter((p) => p.t === PROP.TREE).flatMap((p) => [Math.round(p.x * 32), Math.round(-p.y * 32), Math.round(p.size * 128)]) } })));
}
const r1 = (p) => [rd(p[0], 10), rd(-p[1], 10)];
fs.writeFileSync(path.join(OUT, 'places.ocb'), gz(encode({ net: { nodes: net.nodes.map((p) => p[2] == null ? r1(p) : [...r1(p), rd(p[2])]), edges: net.edges.map((e) => [e.a, e.b, e.f, e.n, e.o, e.w, e.p.flatMap(r1), e.p.some((p) => p[2] != null) ? e.p.map((p) => p[2] == null ? null : rd(p[2])) : 0, e.speed, e.kind, e.lanes]), edge: net.edge, kinds: P.KINDS }, boat: boat.map((b) => ({ name: b.name ?? NAAMLOOS, pts: b.pts })), spawns, parking: bays.map(([x, y, a]) => [rd(x, 10), rd(-y, 10), head(Math.cos(a), Math.sin(a))]), markt: markt.ring.map(r1), landmarks }, {})));
{ // map picture, 1 px = 1 m; also the texture of the far ground
  const w = 1024, o = Buffer.alloc(w * w * 3), colr = new Float32Array(N * N * 3); for (const g of gp) if (g.col) fillPoly(R, g.p, (k) => { colr[k * 3] = g.col[0]; colr[k * 3 + 1] = g.col[1]; colr[k * 3 + 2] = g.col[2]; });
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const k = (128 + (w - 1 - j) * 2) * N + 128 + i * 2; let c = [colr[k * 3], colr[k * 3 + 1], colr[k * 3 + 2]]; const s = .62 + .38 * LMp.sun[k] / 255; if (roof.id[k] >= 0) c = bs[roof.id[k]].roofCol.map((v) => v * .95); else if (openW[k]) c = [70, 104, 112]; else if (!c[0]) c = [128, 122, 114]; const f = roof.id[k] >= 0 || openW[k] ? 1 : s; for (let q = 0; q < 3; q++) o[(j * w + i) * 3 + q] = Math.min(255, c[q] * f); }
  await sharp(o, { raw: { width: w, height: w, channels: 3 } }).webp({ quality: 72 }).toFile(path.join(OUT, 'map.webp'));
  // the very simple version for the horizon, see tools/stad/ver.mjs
  const colour = (x, y) => { const k = at(x, y); if (k < 0 || (roof.id[k] >= 0 && bld[k])) return null; if (openW[k]) return [70, 104, 112]; if (!colr[k * 3]) return null; const s = .62 + .38 * LMp.sun[k] / 255; return [colr[k * 3] * s, colr[k * 3 + 1] * s, colr[k * 3 + 2] * s]; };
  const V = maakVer({ colour, H, bs, landmarks: lmFar, props: props.filter((p) => p.t === PROP.TREE) }); fs.writeFileSync(path.join(OUT, 'ver.ocb'), gz(encode(V.meta, V.streams))); stats.tris.ver = V.tris;
}
for (const f of fs.readdirSync(path.join(OUT, 'c'))) if (f.endsWith('.ocb') && !(f.slice(0, -4) in stats.files)) fs.unlinkSync(path.join(OUT, 'c', f)); // blocks of an older map
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ version: 1, origin: { epsg: 28992, ...ORIGIN }, half: HALF, chunk: CHUNK, levels: W.level, h: range.map((v) => rd(v, 10)), chunks: stats.files }));
fs.writeFileSync(path.join(OUT, 'bake.json'), JSON.stringify({ tile: TILE, tris: stats.tris, verts: stats.verts, mem: Math.round(process.resourceUsage().maxRSS / 1024), layers: Object.fromEntries(Object.entries(L).filter(([, k]) => used.has(k)).map(([n, k]) => [n, [k, LAYER_M[k] ?? 0]])) })); // for tools/stad/stad.mjs, not read by the game
const tot = fs.readdirSync(OUT, { recursive: true }).map((f) => path.join(OUT, f)).filter((f) => fs.statSync(f).isFile()).reduce((a, f) => a + fs.statSync(f).size, 0);
log('triangles', JSON.stringify(stats.tris), 'vertices', stats.verts, 'total MB', (tot / 1e6).toFixed(2)); for (const f of ['core.ocb', 'far.ocb', 'ver.ocb', 'places.ocb', 'map.webp', 'manifest.json']) console.log('  ', f, fs.statSync(path.join(OUT, f)).size); const cs = Object.values(stats.files).sort((a, b) => a - b); console.log('   chunk bytes min/median/max', cs[0], cs[32], cs[63]);
