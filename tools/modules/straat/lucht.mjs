// Fetches the 8 cm aerial photo of every piece of road in the city, to MEASURE the road markings from (tools/modules/straat/verf.mjs). Only the road surface is kept,
// everything else is black. Goes to data/raw/stad/straat/lucht/ (not in Git, never in the game). Beeldmateriaal Nederland / PDOK, CC BY 4.0.
//   node tools/modules/straat/lucht.mjs [--jaar=2026] [--tegel=tx,ty ...]      one request per second, can be stopped and started again
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { TILES, STAD, key, has, rdBox, rawDir } from '../../stad/tegels.mjs';
import { fillPoly, bbox } from '../../lib/geo.mjs';

export const BLOK = 204.8, PX = 2500, RES = BLOK / PX; // 5 x 5 blocks per tile, 8.2 cm per pixel (the service gives at most 2500 pixels)
export const lucht = (t, i, j, jaar) => path.join(STAD, 'straat/lucht', key(t), `${jaar}_${i}_${j}.jpg`);
const KEEP = /rijbaan|fietspad|parkeer|OV-baan|overweg|inrit|woonerf|voetgangersgebied/;

/** Road polygons of a tile in RD coordinates (outer ring and holes). */
export function wegvlakken(t) {
  const out = [], add = (name, ok) => { for (const f of JSON.parse(fs.readFileSync(path.join(rawDir(t), `bgt/${name}.json`), 'utf8')).features) { const p = f.properties, g = f.geometry; if (!g || p.eind_registratie || p.termination_date || !ok(p)) continue; for (const q of g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) out.push({ p, rings: q }); } };
  add('wegdeel', (p) => KEEP.test(p.functie)); add('ondersteunendwegdeel', (p) => p.functie === 'verkeerseiland' && !/groen/.test(p.fysiek_voorkomen)); return out;
}
if (process.argv[1]?.endsWith('lucht.mjs')) {
  const opt = (k) => process.argv.filter((v) => v.startsWith(`--${k}=`)).map((v) => v.slice(k.length + 3)), jaar = opt('jaar')[0] ?? '2026', want = opt('tegel').length ? opt('tegel').map((s) => s.split(',').map(Number)).filter((t) => has.has(key(t))) : [...TILES].sort((a, b) => Math.hypot(a[0] - 1, a[1] - 1.5) - Math.hypot(b[0] - 1, b[1] - 1.5));
  let last = 0, n = 0, bytes = 0; const t0 = Date.now(), failed = [];
  const get = async (u) => { for (let k = 0; k < 5; k++) { const w = last + 1000 - Date.now(); if (w > 0) await new Promise((r) => setTimeout(r, w)); last = Date.now(); try { const r = await fetch(u, { headers: { 'user-agent': 'opendata-fetch/1.0' }, signal: AbortSignal.timeout(60000) }); if (r.status === 403) { console.error('refused, stopping'); process.exit(1); } if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b[0] === 0xff) return b; } else if (r.status === 429) await new Promise((q) => setTimeout(q, 1000 * Math.min(120, +(r.headers.get('retry-after') || 40)))); } catch { /* again */ } await new Promise((r) => setTimeout(r, 2500 * (k + 1))); } return null; };
  for (const t of want) {
    const V = wegvlakken(t), [x0, y0] = rdBox(t); fs.mkdirSync(path.dirname(lucht(t, 0, 0, jaar)), { recursive: true });
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const f = lucht(t, i, j, jaar); if (fs.existsSync(f)) continue; const a = x0 + i * BLOK, b = y0 + j * BLOK, here = V.filter((v) => { const q = v.bb ??= bbox(v.rings[0]); return q[0] < a + BLOK && q[2] > a && q[1] < b + BLOK && q[3] > b; }); if (!here.length) continue;
      const img = await get(`https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=${jaar}_orthoHR&styles=&crs=EPSG:28992&bbox=${[a, b, a + BLOK, b + BLOK].map((v) => v.toFixed(1)).join()}&width=${PX}&height=${PX}&format=image/jpeg`); if (!img) { failed.push(`${key(t)}/${i}_${j}`); continue; }
      const raw = await sharp(img).removeAlpha().raw().toBuffer(), m = new Uint8Array(PX * PX), G = 7; // rows run north to south; the mask is 7 pixels (0.6 m) wider than the road
      for (const v of here) fillPoly({ n: PX, res: RES, min: 0 }, v.rings.map((r) => r.map(([x, y]) => [x - a, b + BLOK - y])), (o) => { m[o] = 1; });
      const w = new Uint8Array(PX * PX), z = new Uint8Array(PX * PX); for (let y = 0; y < PX; y++) { let e = -99; for (let x = 0; x < PX + G; x++) { if (x < PX && m[y * PX + x]) e = x; if (x >= G && x - e <= 2 * G) w[y * PX + x - G] = 1; } } for (let x = 0; x < PX; x++) { let e = -99; for (let y = 0; y < PX + G; y++) { if (y < PX && w[y * PX + x]) e = y; if (y >= G && y - e <= 2 * G) z[(y - G) * PX + x] = 1; } }
      for (let o = 0; o < PX * PX; o++) if (!z[o]) raw[o * 3] = raw[o * 3 + 1] = raw[o * 3 + 2] = 0;
      const out = await sharp(raw, { raw: { width: PX, height: PX, channels: 3 } }).jpeg({ quality: 88, chromaSubsampling: '4:2:0' }).toBuffer(); fs.writeFileSync(`${f}.part`, out); fs.renameSync(`${f}.part`, f); n++; bytes += out.length;
      if (n % 50 === 0) console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${n} blocks, ${(bytes / 1e6).toFixed(0)} MB, tile ${key(t)}`);
    }
  }
  console.log('ready', n, 'blocks', (bytes / 1e6).toFixed(0), 'MB', failed.length ? `failed ${failed.join(' ')}` : '');
}
