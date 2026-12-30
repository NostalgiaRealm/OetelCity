// Extra ProRail layers for the railway (open data, CC BY 4.0), on top of what tools/stad/fetch.mjs brings: the tracks south of the city as far as the junction
// at Vught and beyond, hectometre posts, relay cabinets, cable troughs, balises, point machines, and the design geometry (curves, gradients, cant).
// Result: data/raw/stad/r1-spoor/<Service>_<nr>.json, GeoJSON in RD. Files that exist are kept. One request per second.   usage: node tools/ov/spoor-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { STAD, rdBox, MARGIN } from '../stad/tegels.mjs';
const DIR = path.join(STAD, 'r1-spoor'), B = 'https://mapservices.prorail.nl/arcgis/rest/services/', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(DIR, { recursive: true });
const sw = rdBox([-5, -2], MARGIN), ne = rdBox([7, 6], MARGIN), CITY = [sw[0], sw[1], ne[2], ne[3]], SOUTH = [145500, 403500, 151500, sw[1] + 200], WIDE = [CITY[0] - 1500, 403500, CITY[2] + 2500, CITY[3] + 2500];
const LAYERS = [
  ['Geleidingssysteem_010', [28, 33, 35, 38, 39], SOUTH, 'zuid-'], ['Kunstwerken_gebouwen_002', [6, 7], SOUTH, 'zuid-'], // tracks beyond the southern edge of the city
  ['Geleidingssysteem_010', [3, 11, 12, 13, 15, 22, 26], CITY], ['ProRail_basiskaart_002', [3, 4], CITY], ['Treinbeveiligingsysteem_007', [21, 25, 32, 42], CITY], ['Overige_spoorobjecten_002', [11, 13, 15], CITY],
  ['Kabelsituatie_002', [4, 14, 21], CITY], ['Wisselverwarming_en_gas_002', [3], CITY], ['Spoorgeometrie_006', [5, 6], CITY], ['Spoorgeometrie_006', [11, 12, 13], WIDE],
];
async function query(url, box, extra) {
  const out = [];
  for (let s = 0; ;) {
    const q = new URLSearchParams({ where: '1=1', geometry: box.map((v) => v.toFixed(0)).join(), geometryType: 'esriGeometryEnvelope', inSR: 28992, outSR: 28992, spatialRel: 'esriSpatialRelIntersects', outFields: '*', orderByFields: 'OBJECTID', resultOffset: s, resultRecordCount: 2000, f: 'geojson', ...extra });
    await sleep(1000); const r = await fetch(`${url}/query?${q}`, { headers: { 'user-agent': 'opendata-fetch/1.0' }, signal: AbortSignal.timeout(120000) });
    if (r.status === 403 || r.status === 429) { console.error('refused', r.status, '- stopping here'); process.exit(1); }
    const j = await r.json(); if (j.error) throw new Error(JSON.stringify(j.error).slice(0, 200));
    out.push(...j.features); s += j.features.length; if (!j.features.length || !(j.exceededTransferLimit || j.properties?.exceededTransferLimit || j.features.length >= 1000)) return out;
  }
}
for (const [svc, ids, box, pre = ''] of LAYERS) for (const i of ids) {
  const f = path.join(DIR, `${pre}${svc.replace(/_\d+$/, '')}_${i}.json`); if (fs.existsSync(f)) continue;
  try { const l = await query(`${B}${svc}/FeatureServer/${i}`, box, i === 33 ? { returnZ: true } : {}); fs.writeFileSync(f, JSON.stringify({ features: l })); console.log(path.basename(f), l.length); } catch (e) { console.error('FAILED', svc, i, e.message); }
}
