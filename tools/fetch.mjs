// Downloads all raw source data into data/raw/. One request at a time, with a pause in between.
// Stops for good on 403/429. Files that already exist are kept (delete them to refresh).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { RAW, ORIGIN, HALF, MARGIN } from './config.mjs';

const UA = 'opendata-fetch/1.0';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(RAW, { recursive: true });
const logFile = path.join(RAW, 'sources.json');
const log = fs.existsSync(logFile) ? JSON.parse(fs.readFileSync(logFile, 'utf8')) : {};
let total = 0;

async function get(url, opts = {}, tries = 4) {
  for (let i = 0; ; i++) {
    await sleep(1200);
    let res;
    try { res = await fetch(url, { ...opts, headers: { 'User-Agent': UA, ...(opts.headers || {}) } }); }
    catch (e) { if (i + 1 >= tries) throw e; await sleep(15000); continue; }
    if (res.status === 403 || res.status === 429) throw new Error(`provider refused (${res.status}), stopping: ${url}`);
    if (res.ok) { const b = Buffer.from(await res.arrayBuffer()); total += b.length; return b; }
    if (i + 1 >= tries) throw new Error(`${res.status} ${url}`);
    console.log(`  ${res.status}, retrying in 30 s`); await sleep(30000);
  }
}
async function save(name, urls, fn) {
  const file = path.join(RAW, name);
  if (fs.existsSync(file)) return console.log('keep ', name);
  const buf = await fn();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buf);
  log[name] = { url: urls, bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex'), fetched: new Date().toISOString() };
  fs.writeFileSync(logFile, JSON.stringify(log, null, 1));
  console.log('saved', name, buf.length);
}
const m = HALF + MARGIN;
const bb = [ORIGIN.x - m, ORIGIN.y - m, ORIGIN.x + m, ORIGIN.y + m];
const RD = 'http://www.opengis.net/def/crs/EPSG/0/28992';

async function paged(first, onPage) {
  let url = first, n = 0;
  const features = [];
  while (url) {
    const j = JSON.parse(await get(url));
    onPage?.(j);
    features.push(...j.features);
    const next = j.links?.find((l) => l.rel === 'next')?.href;
    url = next && next !== url && j.features.length ? next : null;
    if (++n % 10 === 0) console.log('   page', n, features.length);
  }
  return features;
}

// --- BGT (Kadaster/PDOK, CC0) ---
const BGT = ['waterdeel', 'ondersteunendwaterdeel', 'wegdeel', 'ondersteunendwegdeel', 'onbegroeidterreindeel', 'begroeidterreindeel',
  'overbruggingsdeel', 'tunneldeel', 'pand', 'overigbouwwerk', 'gebouwinstallatie', 'kunstwerkdeel_vlak', 'kunstwerkdeel_lijn',
  'scheiding_lijn', 'scheiding_vlak', 'overigescheiding', 'vegetatieobject_punt', 'straatmeubilair', 'paal', 'mast', 'bak', 'bord',
  'installatie', 'weginrichtingselement_vlak', 'functioneelgebied', 'openbareruimtelabel', 'ongeclassificeerdobject'];
for (const c of BGT) {
  const u = `https://api.pdok.nl/kadaster/bgt/ogc/v1/collections/${c}/items?f=json&limit=1000&bbox=${bb}&bbox-crs=${encodeURIComponent(RD)}&crs=${encodeURIComponent(RD)}`;
  await save(`bgt/${c}.json`, u, async () => Buffer.from(JSON.stringify({ features: await paged(u) })));
}
// --- AHN (CC0): bare ground (DTM) and surface (DSM) at 0.5 m ---
for (const cov of ['dtm_05m', 'dsm_05m']) {
  const u = `https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage&coverageId=${cov}&format=image/tiff&subset=x(${bb[0]},${bb[2]})&subset=y(${bb[1]},${bb[3]})`;
  await save(`ahn/${cov}.tif`, u, () => get(u));
}
// --- Aerial photo (Beeldmateriaal.nl/PDOK, CC BY 4.0), 4 tiles at 0.25 m ---
for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
  const b = [ORIGIN.x - HALF + i * HALF, ORIGIN.y - HALF + j * HALF, ORIGIN.x + i * HALF, ORIGIN.y + j * HALF];
  const u = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=2025_orthoHR&styles=&crs=EPSG:28992&bbox=${b}&width=2048&height=2048&format=image/jpeg`;
  await save(`aerial/a_${i}_${j}.jpg`, u, () => get(u));
}
for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { // leaf-on flight, used for ground colour
  const b = [ORIGIN.x - HALF + i * HALF, ORIGIN.y - HALF + j * HALF, ORIGIN.x + i * HALF, ORIGIN.y + j * HALF];
  const u = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=2025_ortho25&styles=&crs=EPSG:28992&bbox=${b}&width=2048&height=2048&format=image/jpeg`;
  await save(`aerial/s_${i}_${j}.jpg`, u, () => get(u));
}
// --- OpenStreetMap (ODbL) ---
const ll = '51.6842,5.2955,51.6945,5.3120';
const Q = {
  ways: `way["highway"](${ll});out tags geom;way["waterway"](${ll});out tags geom;`,
  poi: `nwr(${ll})[~"^(shop|amenity|tourism|historic|leisure|man_made|office|craft)$"~"."];out tags center;node(${ll})["natural"="tree"];out;node(${ll})["highway"="street_lamp"];out;`,
  landmarks: `nwr(${ll})["building"]["name"];out tags geom;way(${ll})["place"="square"];out tags geom;relation(${ll})["place"="square"];out tags geom;`,
};
for (const [k, q] of Object.entries(Q)) {
  const u = 'https://overpass-api.de/api/interpreter', data = `[out:json][timeout:90];${q}`;
  await save(`osm/${k}.json`, `${u} data=${data}`, () => get(u, { method: 'POST', body: new URLSearchParams({ data }) }));
}
// --- 3DBAG (CC BY 4.0) CityJSON features ---
{
  const u = `https://archive.3dbag.nl/v20250903/api/features/collections/pand/items?bbox=${bb}&limit=100`;
  await save('3dbag/pand.json', u, async () => {
    // every result page has its OWN coordinate transform, so store it with each feature
    const features = await paged(u, (j) => { for (const f of j.features) f.transform = j.metadata.transform; });
    return Buffer.from(JSON.stringify({ features }));
  });
}
console.log(`downloaded this run: ${(total / 1e6).toFixed(1)} MB`);
