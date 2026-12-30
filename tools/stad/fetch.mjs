// Downloads the open data of the whole city into data/raw/stad/. Few requests at a time per provider, with pauses.
// Files that exist are kept (delete one to refresh it). A provider that answers 403 or 429 is left alone for the rest of the run.
// usage: node tools/stad/fetch.mjs [bgt|ahn|aerial|3dbag|bag|osm|gemeente|prorail|ndw ...]   (default: everything)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { STAD, TILES, rdBox, key, MARGIN } from './tegels.mjs';

const UA = 'opendata-fetch/1.0', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), want = new Set(process.argv.slice(2)), on = (k) => !want.size || want.has(k);
fs.mkdirSync(STAD, { recursive: true });
const logFile = path.join(STAD, `sources-${[...want].sort().join('-') || 'all'}.json`), log = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile, 'utf8')) : {};
const stopped = new Set(), turn = new Map(), t0 = Date.now(); let total = 0, files = 0;
const say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);

/** One request per second per provider (pdok.nl, 3dbag.nl ...), however many jobs run side by side. */
async function gate(host) { const k = host.split('.').slice(-2).join('.'), now = Date.now(), at = Math.max(now, turn.get(k) ?? 0); turn.set(k, at + 1000); if (at > now) await sleep(at - now); }

async function get(url, { pause = 300, tries = 5, ...opts } = {}) {
  const host = new URL(url).host;
  for (let i = 0; ; i++) {
    if (stopped.has(host)) throw new Error(`${host} left alone`);
    await sleep(pause); await gate(host); let r;
    try { r = await fetch(url, { ...opts, signal: AbortSignal.timeout(240000), headers: { 'User-Agent': UA, ...(opts.headers ?? {}) } }); if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); total += b.length; return b; } }
    catch (e) { if (i + 1 >= tries) throw e; await sleep(5000 * (i + 1)); continue; }
    if (r.status === 403 || r.status === 429) { const w = +(r.headers.get('retry-after') ?? 0); if (r.status === 429 && w > 0 && w <= 120 && i < 2) { say(host, 'asks to wait', w, 's'); await sleep(w * 1000 + 500); continue; } stopped.add(host); throw new Error(`${host} refused (${r.status}), left alone`); }
    if (i + 1 >= tries) throw new Error(`${r.status} ${url.slice(0, 200)}`);
    await sleep(6000 * (i + 1));
  }
}
const json = async (u, o) => { const b = await get(u, o); try { return JSON.parse(b); } catch { throw new Error(`no JSON from ${u.slice(0, 160)}: ${b.subarray(0, 120)}`); } };
async function save(name, src, fn) {
  const f = path.join(STAD, name); if (fs.existsSync(f)) return;
  const b = await fn(); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(`${f}.part`, b); fs.renameSync(`${f}.part`, f); files++;
  log[name] = { url: src, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex'), fetched: new Date().toISOString() };
}
const failures = [];
/** Runs jobs [{name, run}] with n at a time. A failed job does not stop the others. */
async function pool(label, jobs, n) {
  let k = 0, done = 0; const step = Math.max(1, Math.floor(jobs.length / 8));
  await Promise.all(Array.from({ length: n }, async () => { while (k < jobs.length) { const j = jobs[k++]; try { await j.run(); } catch (e) { failures.push(`${label} ${j.name}: ${e.message}`); say('FAILED', label, j.name, e.message.slice(0, 200)); } if (++done % step === 0) { say(label, `${done}/${jobs.length}`, `${(total / 1e6).toFixed(0)} MB so far`); fs.writeFileSync(logFile, JSON.stringify(log, null, 1)); } } }));
}
const RD = encodeURIComponent('http://www.opengis.net/def/crs/EPSG/0/28992');
// main rectangle in 12 parts, and the two loose corners
const main = [rdBox([-4, -2], MARGIN), rdBox([6, 6], MARGIN)], X0 = main[0][0], Y0 = main[0][1], X1 = main[1][2], Y1 = main[1][3], REG = [];
for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) REG.push([X0 + (X1 - X0) * i / 4, Y0 + (Y1 - Y0) * j / 3, X0 + (X1 - X0) * (i + 1) / 4, Y0 + (Y1 - Y0) * (j + 1) / 3]);
REG.push(rdBox([-5, 5], MARGIN), [rdBox([7, 4], MARGIN)[0], rdBox([7, 4], MARGIN)[1], rdBox([7, 5], MARGIN)[2], rdBox([7, 5], MARGIN)[3]]);
const ALL = [REG[12][0], Y0, REG[13][2], Y1];
// Added on 27 December: the east edge of Rosmalen and the land west of Bokhoven. The city-wide layers were cut off at ALL, so these tiles
// have their own pieces of them in a subfolder (osm/-6_5/, gemeente/-6_5/, .../8_2/); no railway comes near them.
REG.push([rdBox([7, 1], MARGIN)[0], rdBox([7, 1], MARGIN)[1], rdBox([7, 3], MARGIN)[2], rdBox([7, 3], MARGIN)[3]], rdBox([-6, 5], MARGIN), [rdBox([8, 2], MARGIN)[0], rdBox([8, 2], MARGIN)[1], rdBox([8, 3], MARGIN)[2], rdBox([8, 3], MARGIN)[3]]); // the last one: the halls of the Autotron
const PART = [['', ALL], ['-6_5/', rdBox([-6, 5], MARGIN)], ['8_2/', REG[16]]]; // 8_2 holds the pieces of 8_3 too

const work = [];
if (on('bgt')) { // Kadaster/PDOK, CC0
  const C = ['wegdeel', 'pand', 'onbegroeidterreindeel', 'begroeidterreindeel', 'ondersteunendwegdeel', 'scheiding_lijn', 'pand_nummeraanduiding', 'waterdeel', 'ondersteunendwaterdeel', 'vegetatieobject_punt', 'vegetatieobject_lijn', 'vegetatieobject_vlak', 'overbruggingsdeel', 'tunneldeel', 'overigbouwwerk', 'gebouwinstallatie', 'kunstwerkdeel_vlak', 'kunstwerkdeel_lijn', 'kunstwerkdeel_punt', 'scheiding_vlak', 'overigescheiding', 'straatmeubilair', 'paal', 'mast', 'bak', 'bord', 'kast', 'installatie', 'weginrichtingselement_vlak', 'weginrichtingselement_lijn', 'weginrichtingselement_punt', 'waterinrichtingselement_lijn', 'waterinrichtingselement_punt', 'functioneelgebied', 'openbareruimtelabel', 'ongeclassificeerdobject', 'spoor'];
  const jobs = []; for (const c of C) REG.forEach((b, r) => jobs.push({ name: `${c} ${r}`, run: async () => {
    if (fs.existsSync(path.join(STAD, `bgt/${c}/${r}.ok`))) return;
    let u = `https://api.pdok.nl/kadaster/bgt/ogc/v1/collections/${c}/items?f=json&limit=1000&bbox=${b.map((v) => v.toFixed(0))}&bbox-crs=${RD}&crs=${RD}`, p = 0, n = 0;
    while (u) { const cur = u, j = await json(cur); n += j.features.length; await save(`bgt/${c}/${r}_${p}.json`, cur, () => JSON.stringify({ features: j.features })); const nx = j.links?.find((l) => l.rel === 'next')?.href; u = nx && nx !== cur && j.features.length ? nx : null; p++; }
    fs.mkdirSync(path.join(STAD, `bgt/${c}`), { recursive: true }); fs.writeFileSync(path.join(STAD, `bgt/${c}/${r}.ok`), String(n)); } }));
  work.push(pool('bgt', jobs, 4));
}
if (on('ahn')) { // Rijkswaterstaat/PDOK, CC0
  const jobs = []; for (const t of TILES) for (const cov of ['dtm_05m', 'dsm_05m']) { const b = rdBox(t), u = `https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&coverageId=${cov}&format=image/tiff&subset=x(${b[0]},${b[2]})&subset=y(${b[1]},${b[3]})`; jobs.push({ name: `${cov} ${key(t)}`, run: () => save(`ahn/${cov}_${key(t)}.tif`, u, () => get(u)) }); }
  work.push(pool('ahn', jobs, 2));
}
if (on('aerial')) { // Beeldmateriaal.nl/PDOK, CC BY 4.0: a = winter 2026, s = summer 2026, 25 cm
  const jobs = []; for (const t of TILES) for (const [p, l] of [['a', '2026_orthoHR'], ['s', '2026_quickortho25']]) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const b = rdBox(t), q = [b[0] + i * 512, b[1] + j * 512, b[0] + i * 512 + 512, b[1] + j * 512 + 512], u = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=${l}&styles=&crs=EPSG:28992&bbox=${q}&width=2048&height=2048&format=image/jpeg`; jobs.push({ name: `${p} ${key(t)} ${i}${j}`, run: () => save(`t/${key(t)}/aerial/${p}_${i}_${j}.jpg`, u, async () => { const x = await get(u); if (x[0] !== 0xff) throw new Error(`no picture: ${x.subarray(0, 200)}`); return x; }) }); }
  work.push(pool('aerial', jobs, 3));
}
if (on('3dbag')) work.push((async () => { // 3DBAG by tudelft3d and 3DGI, CC BY 4.0, release v20261215 (AHN6)
  const F = []; for (const [d, area] of PART) { const u = `https://api.3dbag.nl/v20261215/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=BAG3D:tiles&outputFormat=application/json&srsName=EPSG:28992&bbox=${area.map((v) => v.toFixed(0))}`, f = `3dbag/index${d && `-${d.slice(0, -1)}`}.json`;
    await save(f, u, () => get(u)); for (const e of JSON.parse(fs.readFileSync(path.join(STAD, f))).features) if (!F.some((o) => o.properties.tile_id === e.properties.tile_id)) F.push(e); }
  await pool('3dbag', F.map((f) => ({ name: f.properties.tile_id, run: () => save(`3dbag/${f.properties.tile_id.replaceAll('/', '-')}.city.json.gz`, f.properties.cj_download, () => get(f.properties.cj_download, { pause: 800 })) })), 2);
})().catch((e) => { failures.push(`3dbag: ${e.message}`); say('FAILED 3dbag', e.message); }));
if (on('bag')) { // Kadaster/PDOK, public domain: addresses with use and floor area
  const jobs = []; for (const t of TILES) { const b = rdBox(t); jobs.push({ name: key(t), run: async () => { const out = []; for (let s = 0; ; s += 1000) { const u = `https://service.pdok.nl/lv/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject&outputFormat=application/json&srsName=EPSG:28992&count=1000&startIndex=${s}&bbox=${b},urn:ogc:def:crs:EPSG::28992`; if (fs.existsSync(path.join(STAD, `bag/${key(t)}.json`))) return; const j = await json(u); out.push(...j.features); if (j.features.length < 1000) { await save(`bag/${key(t)}.json`, u, () => JSON.stringify({ features: out })); return; } } } }); }
  work.push(pool('bag', jobs, 2));
}
if (on('osm')) { // OpenStreetMap contributors, ODbL
  const Q = (ll) => ({
    ways: `way["highway"](${ll});out tags geom;way["waterway"](${ll});out tags geom;`,
    poi: `nwr(${ll})[~"^(shop|amenity|tourism|historic|leisure|man_made|office|craft|healthcare|emergency)$"~"."];out tags center;node(${ll})["natural"="tree"];out;node(${ll})["highway"~"^(street_lamp|crossing|traffic_signals|stop|give_way|bus_stop|speed_camera|milestone|mini_roundabout)$"];out;`,
    landmarks: `nwr(${ll})["building"]["name"];out tags geom;way(${ll})["place"="square"];out tags geom;relation(${ll})["place"="square"];out tags geom;`,
    vlakken: `nwr(${ll})[~"^(leisure|landuse|natural|sport|aeroway|military)$"~"."][!"building"][!"highway"];out tags geom;`,
    gebouwen: `nwr(${ll})["building"][~"^(building:levels|building:colour|building:material|roof:shape|roof:colour|height|start_date|architect|amenity|shop|office|religion|heritage)$"~"."];out tags center;`,
    spoor: `way["railway"](${ll});out tags geom;node["railway"](${ll});out;nwr["public_transport"](${ll});out tags geom;`,
    ovroutes: `relation["route"~"^(bus|train|light_rail)$"](${ll});out body;`,
    punten: `nwr["power"](${ll});out tags geom;nwr["man_made"](${ll});out tags geom;nwr["barrier"](${ll});out tags geom;nwr["bridge"](${ll});out tags geom;nwr["tunnel"](${ll});out tags geom;nwr["building:part"](${ll});out tags geom;`,
    namen: `nwr["place"](${ll});out tags center;` }), jobs = [['', '51.6655,5.2140,51.7505,5.4165'], ['-6_5/', '51.7300,5.2063,51.7405,5.2231'], ['8_2/', '51.7025,5.4138,51.7222,5.4307']].flatMap(([d, ll]) => Object.entries(Q(ll)).filter(([k]) => !d || k !== 'ovroutes').map(([k, q]) => [d + k, q]));
  work.push(pool('osm', jobs.map(([k, q]) => ({ name: k, run: () => { const data = `[out:json][timeout:240][maxsize:1500000000];${q}`; return save(`osm/${k}.json`, `https://overpass-api.de/api/interpreter data=${data}`, async () => { for (let i = 0; ; i++) { const b = await get('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data }), pause: 3000 }), tail = b.subarray(-400).toString(); if (!/"remark"/.test(tail)) return b; if (i > 2) throw new Error(tail.slice(-200)); await sleep(20000); } }); } })), 1));
}
/** All features of an ArcGIS layer inside the city, as GeoJSON in RD. */
const arcgis = async (u, extra = {}, area = ALL) => { const out = []; for (let s = 0; ;) { const p = new URLSearchParams({ where: '1=1', geometry: area.map((v) => v.toFixed(0)).join(), geometryType: 'esriGeometryEnvelope', inSR: 28992, outSR: 28992, spatialRel: 'esriSpatialRelIntersects', outFields: '*', orderByFields: 'OBJECTID', resultOffset: s, resultRecordCount: 2000, f: 'geojson', ...extra }), j = await json(`${u}/query?${p}`, { pause: 350 }); if (j.error) throw new Error(JSON.stringify(j.error).slice(0, 200)); out.push(...j.features); s += j.features.length; if (!j.features.length || !(j.exceededTransferLimit || j.properties?.exceededTransferLimit || j.features.length >= 1000)) return out; } };
if (on('gemeente')) { // Gemeente 's-Hertogenbosch, "Stad in kaart" (open data)
  const B = 'https://geoproxy.s-hertogenbosch.nl/ags_extern/rest/services/Externvrij/', L = { speeltoestellen: 'OpenbareRuimte/MapServer/0', straatmeubilair: 'OpenbareRuimte/MapServer/4', lichtmasten: 'OpenbareRuimte/MapServer/5', bomen: 'OpenbareRuimte/MapServer/6', boomkronen: 'Boomkronen/MapServer/1', zonnepanelen: 'CO2/MapServer/1', groenedaken: 'CO2/MapServer/2', rijksmonumenten: 'Monumenten/MapServer/0', gemeentemonumenten: 'Monumenten/MapServer/1', beeldbepalend: 'Monumenten/MapServer/2', gezichten_rijk: 'Monumenten/MapServer/5', gezichten_gemeente: 'Monumenten/MapServer/6', buurten: 'Grenzen/MapServer/0', wijken: 'Grenzen/MapServer/1', kom: 'Grenzen/MapServer/4', bedrijventerreinen: 'Grenzen/MapServer/6', monumentale_bomen: 'Beschermde_bomen/MapServer/10', welstand: 'Welstand/MapServer/0', parkeergarages: 'Parkeervoorzieningen/MapServer/1', parkeerautomaten: 'Parkeervoorzieningen/MapServer/5', speelplekken: 'speelplekken/MapServer/0' };
  for (const i of [1, 2, 5, 7, 11, 15, 18, 19, 30, 32, 33, 34, 35, 45, 47, 48, 49, 50, 51, 52, 53, 54, 55, 57, 58, 60, 61, 62, 66, 67, 68, 69]) L[`voorziening_${i}`] = `Voorzieningen/MapServer/${i}`;
  work.push(pool('gemeente', PART.flatMap(([d, area]) => Object.entries(L).map(([k, l]) => ({ name: d + k, run: () => save(`gemeente/${d}${k}.json`, B + l, async () => JSON.stringify({ features: await arcgis(B + l, k === 'boomkronen' ? { maxAllowableOffset: 1.5, geometryPrecision: 1 } : {}, area) })) }))), 2));
}
if (on('prorail')) { // ProRail open geodata
  const B = 'https://mapservices.prorail.nl/arcgis/rest/services/', L = { Transfer_002: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], Energievoorzieningsysteem_005: [1, 2, 3, 4, 5, 7], Geleidingssysteem_010: [19, 21, 27, 28, 29, 33, 35, 38, 39], Afscherming_003: [0, 2, 3], Treinbeveiligingsysteem_007: [6, 9, 10, 12, 13, 14], Overwegen_003: [4, 5, 6, 9, 10, 11], Kunstwerken_gebouwen_002: [2, 3, 5, 6, 7, 8, 10, 12, 13, 14, 16, 17, 18, 22, 23, 24, 25, 26], Overige_spoorobjecten_002: [7, 8, 9, 16, 20, 21], Overige_topografie_003: [2, 3, 7, 8], ProRail_basiskaart_002: [0, 1, 2] }, jobs = [];
  for (const [s, ids] of Object.entries(L)) for (const i of ids) jobs.push({ name: `${s}/${i}`, run: () => save(`prorail/${s.replace(/_\d+$/, '')}_${i}.json`, `${B}${s}/FeatureServer/${i}`, async () => JSON.stringify({ features: await arcgis(`${B}${s}/FeatureServer/${i}`, i === 33 ? { returnZ: true } : {}) })) });
  work.push(pool('prorail', jobs, 2));
}
if (on('ndw')) { const u = 'https://data.ndw.nu/api/rest/static-road-data/traffic-signs/v4/current-state?countyCode=GM0796'; work.push(pool('ndw', [{ name: 'verkeersborden', run: () => save('ndw/verkeersborden.json', u, () => get(u, { headers: { accept: 'application/geo+json' } })) }], 1)); } // Nationaal Dataportaal Wegverkeer, open data
await Promise.all(work);
fs.writeFileSync(logFile, JSON.stringify(log, null, 1));
say(`ready: ${files} files, ${(total / 1e6).toFixed(0)} MB this run, failures ${failures.length}`); for (const f of failures) console.log('  ', f.slice(0, 300));
process.exitCode = failures.length ? 1 : 0;
