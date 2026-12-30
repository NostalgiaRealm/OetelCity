// Cuts the whole-city downloads (data/raw/stad/) into one folder per 1024 m tile, with 64 m overlap: data/raw/stad/t/<tx>_<ty>/.
// The layout per tile is the one tools/lib/raw.mjs reads. usage: node tools/stad/snij.mjs [bgt|3dbag|ahn|osm|punten ...] [--only=<collection>] [--tegel=7,1;7,2]
// --tegel cuts only those (new) tiles and leaves the rest alone, except that the height rasters and addresses of their neighbours are written again:
// the 64 m overlap of a neighbour reaches into the new tile.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fromArrayBuffer } from 'geotiff';
import { STAD, TILES, RD0, TILE, MARGIN, key, has, rdBox, rawDir, tilesFor as alle } from './tegels.mjs';

const args = process.argv.slice(2), opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3), want = args.filter((a) => !a.startsWith('--')), t0 = Date.now(), say = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...a);
// WANT: the tiles to cut; ROND: these and the tiles around them
const WANT = opt('tegel') ? opt('tegel').split(';').map((s) => s.split(',').map(Number)) : TILES, wantKey = new Set(WANT.map(key)), tilesFor = (b) => alle(b).filter((t) => wantKey.has(key(t)));
for (const t of WANT) if (!has.has(key(t))) throw new Error(`tile ${key(t)} is not in tegels.mjs`);
const ROND = TILES.filter((t) => WANT.some((w) => Math.abs(w[0] - t[0]) <= 1 && Math.abs(w[1] - t[1]) <= 1));
/** Other builders read these files at any moment: never a half-written one. */
const put = (f, b) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(`${f}.part`, b); fs.renameSync(`${f}.part`, f); };
/** The pieces of a city-wide layer: the file itself and the same name in the subfolder of a tile that was added later. */
const pieces = (dir, n) => ['', ...TILES.map((t) => `${key(t)}/`)].map((d) => `${dir}/${d}${n}`).filter((f) => fs.existsSync(path.join(STAD, f)));
const read = (f) => JSON.parse(fs.readFileSync(path.join(STAD, f), 'utf8')), mm = (v) => Math.round(v * 1000) / 1000;
const bounds = (c, b = [1e9, 1e9, -1e9, -1e9]) => { if (typeof c[0] === 'number') { if (c[0] < b[0]) b[0] = c[0]; if (c[1] < b[1]) b[1] = c[1]; if (c[0] > b[2]) b[2] = c[0]; if (c[1] > b[3]) b[3] = c[1]; } else for (const e of c) bounds(e, b); return b; };
const round = (c) => typeof c[0] === 'number' ? c.map(mm) : c.map(round);
/** Appends JSON objects to per-tile files {"<list>":[...]}; memory stays small. */
class Out {
  constructor(name, list = 'features') { this.name = name; this.list = list; this.buf = new Map(); this.n = new Map(); for (const t of WANT) { const f = path.join(rawDir(t), name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(`${f}.part`, `{"${list}":[`); this.buf.set(key(t), []); this.n.set(key(t), 0); } }
  add(t, s) { const k = key(t); this.buf.get(k).push((this.n.get(k) ? ',\n' : '\n') + s); this.n.set(k, this.n.get(k) + 1); }
  flush() { for (const [k, b] of this.buf) if (b.length) { fs.appendFileSync(path.join(STAD, 't', k, `${this.name}.part`), b.join('')); this.buf.set(k, []); } }
  end() { this.flush(); let s = 0; for (const [k, n] of this.n) { const f = path.join(STAD, 't', k, this.name); fs.appendFileSync(`${f}.part`, ']}'); fs.renameSync(`${f}.part`, f); s += n; } return s; }
}
const spread = (run, list, n) => { let k = 0; return Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => { while (k < list.length) { const a = list[k++]; await new Promise((ok, no) => { const p = spawn(process.execPath, ['--max-old-space-size=6000', fileURLToPath(import.meta.url), run, `--only=${a}`, ...(opt('tegel') ? [`--tegel=${opt('tegel')}`] : [])], { stdio: 'inherit' }); p.on('exit', (c) => c ? no(new Error(`${run} ${a} failed`)) : ok()); }); } })); };

const jobs = {
  async bgt() {
    const only = opt('only'); if (!only) { const C = fs.readdirSync(path.join(STAD, 'bgt')).map((c) => [c, fs.readdirSync(path.join(STAD, 'bgt', c)).length]).sort((a, b) => b[1] - a[1]).map((e) => e[0]); await spread('bgt', C, 6); return; }
    const D = path.join(STAD, 'bgt', only), out = new Out(`bgt/${only}.json`), seen = new Set(); let old = 0;
    for (const f of fs.readdirSync(D).filter((f) => f.endsWith('.json')).sort()) {
      for (const o of JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).features) {
        const p = o.properties, g = o.geometry; if (!g) continue; if (p.eind_registratie || p.termination_date) { old++; continue; }
        const id = o.id ?? p.lokaal_id; if (seen.has(id)) continue; seen.add(id);
        for (const k in p) if (p[k] == null || k === 'tijdstip_registratie' || k === 'lv_publicatiedatum' || k === 'creation_date') delete p[k];
        const T = tilesFor(bounds(g.coordinates)); if (!T.length) continue; const s = JSON.stringify({ properties: p, geometry: { type: g.type, coordinates: round(g.coordinates) } }); for (const t of T) out.add(t, s);
      } out.flush();
    } say('bgt', only, seen.size, 'current,', old, 'ended,', out.end(), 'written');
  },
  async '3dbag'() {
    const only = opt('only'), D = path.join(STAD, '3dbag');
    if (!only) {
      for (const t of WANT) { const d = path.join(rawDir(t), '3dbag'); fs.mkdirSync(d, { recursive: true }); for (const f of fs.readdirSync(d)) if (f.startsWith('deel_')) fs.unlinkSync(path.join(d, f)); }
      // with --tegel only the files whose square touches the new tiles (100 m wider: buildings stick out)
      const near = new Set(fs.readdirSync(D).filter((f) => /^index.*json$/.test(f)).flatMap((f) => read(`3dbag/${f}`).features).filter((f) => { const b = bounds(f.geometry.coordinates); return WANT.some((t) => { const q = rdBox(t, 164); return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; }); }).map((f) => `${f.properties.tile_id.replaceAll('/', '-')}.city.json.gz`));
      await spread('3dbag', fs.readdirSync(D).filter((f) => f.endsWith('.city.json.gz') && (!opt('tegel') || near.has(f))).sort((a, b) => fs.statSync(path.join(D, b)).size - fs.statSync(path.join(D, a)).size), 6);
      let n = 0; for (const t of WANT) { const d = path.join(rawDir(t), '3dbag'), seen = new Set(), l = []; for (const f of fs.readdirSync(d).filter((f) => f.startsWith('deel_')).sort()) for (const s of fs.readFileSync(path.join(d, f), 'utf8').split('\n')) if (s) { const id = s.slice(7, s.indexOf('"', 7)); if (!seen.has(id)) { seen.add(id); l.push(s); } } fs.writeFileSync(path.join(d, 'pand.json'), `{"features":[${l.join(',\n')}]}`); n += l.length; for (const f of fs.readdirSync(d)) if (f.startsWith('deel_')) fs.unlinkSync(path.join(d, f)); }
      say('3dbag buildings written (with overlap)', n); return;
    }
    // one CityJSON file -> one feature per building. Names of release v20261215 are mapped to the ones raw.mjs and buildings.mjs use.
    const raw = fs.readFileSync(path.join(D, only)), j = JSON.parse(raw), T = j.transform, V = T ? (v) => [v[0] * T.scale[0] + T.translate[0], v[1] * T.scale[1] + T.translate[1], v[2] * T.scale[2] + T.translate[2]] : (v) => v, buf = new Map();
    for (const [id, o] of Object.entries(j.CityObjects)) {
      if (o.type !== 'Building') continue; const a = o.attributes, map = new Map(), vs = [], tr = [Math.round(V(j.vertices[o.geometry?.[0]?.boundaries[0]?.[0]?.[0] ?? 0])[0]), Math.round(V(j.vertices[o.geometry?.[0]?.boundaries[0]?.[0]?.[0] ?? 0])[1]), 0];
      const ix = (i) => { let k = map.get(i); if (k === undefined) { const p = V(j.vertices[i]); k = vs.length; map.set(i, k); vs.push([Math.round((p[0] - tr[0]) * 1000), Math.round((p[1] - tr[1]) * 1000), Math.round(p[2] * 1000)]); } return k; }, re = (b) => typeof b === 'number' ? ix(b) : b.map(re), CO = {};
      const geo = (l) => (l ?? []).filter((g) => g.lod === '0' || g.lod === '1.2' || g.lod === '2.2').map((g) => ({ lod: g.lod, type: g.type, boundaries: re(g.boundaries), ...(g.semantics && { semantics: { values: g.semantics.values, surfaces: g.semantics.surfaces.map((s) => ({ type: s.type, ...(s.b3_op_bag_lijnstuk != null && { on_footprint_edge: s.b3_op_bag_lijnstuk }), ...(s.type === 'RoofSurface' && s.b3_hellingshoek != null && { slope: Math.round(s.b3_hellingshoek * 10) / 10, azimuth: Math.round(s.b3_azimut ?? 0) }) })) } }) }));
      CO[id] = { type: 'Building', attributes: { oorspronkelijkbouwjaar: a.oorspronkelijkbouwjaar, status: a.status, b3_h_maaiveld: a.b3_z_maaiveld, b3_h_dak_50p: a.b3_z_dak_50p, b3_h_dak_70p: a.b3_z_dak_70p, b3_h_dak_min: a.b3_z_dak_min, b3_h_dak_max: a.b3_z_max, b3_h_nok: a.b3_z_nok, b3_h_gebouw: a.b3_h_gebouw, b3_opp_grond: a.b3_opp_grond, b3_opp_dak_plat: a.b3_opp_dak_plat, b3_opp_dak_schuin: a.b3_opp_dak_schuin, b3_opp_buitenmuur: a.b3_opp_buitenmuur, b3_opp_scheidingsmuur: a.b3_opp_scheidingsmuur, b3_dak_type: a.b3_dak_type, b3_bouwlagen: a.b3_bouwlagen, b3_gebouwpositie: a.b3_gebouwpositie, b3_bevat_overbouw: a.b3_bevat_overbouw, b3_is_glas_dak: a.b3_is_glas_dak, b3_kas_warenhuis: a.b3_kas_warenhuis, b3_aantal_vbo: a.b3_aantal_vbo, b3_pw_datum: a.b3_pw_datum, b3_volume_lod22: a.b3_volume_lod22 }, children: o.children, geometry: geo(o.geometry) };
      for (const c of o.children ?? []) CO[c] = { type: 'BuildingPart', parents: [id], geometry: geo(j.CityObjects[c].geometry) };
      const s = JSON.stringify({ id, CityObjects: CO, vertices: vs, transform: { scale: [.001, .001, .001], translate: tr } }), e = o.geographicalExtent ?? [...vs.reduce((b, v) => [Math.min(b[0], v[0]), Math.min(b[1], v[1]), 0, Math.max(b[3], v[0]), Math.max(b[4], v[1]), 0], [1e9, 1e9, 0, -1e9, -1e9, 0]).map((v, i) => v / 1000 + tr[i % 3])];
      for (const t of tilesFor([e[0], e[1], e[3], e[4]])) { const k = key(t); if (!buf.has(k)) buf.set(k, []); buf.get(k).push(s); }
    }
    for (const [k, l] of buf) fs.writeFileSync(path.join(STAD, 't', k, '3dbag', `deel_${only}`), l.join('\n')); say('3dbag', only, 'tiles', buf.size);
  },
  async ahn() { // heights as int16 centimetres, -32768 = no data, row 0 = south, including the margin of 64 m
    const only = opt('only'); if (!only) { await spread('ahn', ['dtm_05m', 'dsm_05m'], 2); return; }
    const n = TILE * 2, m = MARGIN * 2, M = n + 2 * m, A = new Map();
    for (const t of TILES.filter((t) => ROND.some((w) => Math.abs(w[0] - t[0]) <= 1 && Math.abs(w[1] - t[1]) <= 1))) { const b = fs.readFileSync(path.join(STAD, `ahn/${only}_${key(t)}.tif`)), img = await (await fromArrayBuffer(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).getImage(); if (img.getWidth() !== n || img.getHeight() !== n) throw new Error(`size of ${only} ${key(t)}`); const [src] = await img.readRasters(), nod = img.getGDALNoData(), o = new Int16Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = src[(n - 1 - j) * n + i]; o[j * n + i] = v === nod || v > 320 || v < -100 || v !== v ? -32768 : Math.round(v * 100); } A.set(key(t), o); }
    for (const t of ROND) { const o = new Int16Array(M * M).fill(-32768); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const s = A.get(`${t[0] + di}_${t[1] + dj}`); if (!s) continue; const i0 = di < 0 ? n - m : 0, i1 = di > 0 ? m : n, j0 = dj < 0 ? n - m : 0, j1 = dj > 0 ? m : n; for (let j = j0; j < j1; j++) o.set(s.subarray(j * n + i0, j * n + i1), (j + m + dj * n) * M + i0 + m + di * n); } put(path.join(rawDir(t), `ahn/${only}.i16`), new Uint8Array(o.buffer)); }
    say('ahn', only, A.size, 'tiles');
  },
  async osm() {
    for (const n of fs.readdirSync(path.join(STAD, 'osm')).filter((f) => f.endsWith('.json') && f !== 'ovroutes.json')) { const out = new Out(`osm/${n}`, 'elements'); let c = 0; const seen = new Set();
      for (const f of pieces('osm', n)) for (const e of read(f).elements) { const id = `${e.type}${e.id}`; if (seen.has(id)) continue; seen.add(id); const b = [1e9, 1e9, -1e9, -1e9], put = (p) => { if (p?.lat == null) return; const q = rd(p.lat, p.lon); bounds(q, b); }; put(e); put(e.center); e.geometry?.forEach(put); e.members?.forEach((q) => { put(q); q.geometry?.forEach(put); }); if (b[0] > 1e8) continue; c++; const s = JSON.stringify(e); for (const t of tilesFor(b)) out.add(t, s); }
      say('osm', n, c, out.end()); }
  },
  async punten() { // municipal, rail and road-sign layers, addresses; everything in RD
    for (const dir of ['gemeente', 'prorail']) for (const n of fs.readdirSync(path.join(STAD, dir)).filter((f) => f.endsWith('.json'))) { const L = pieces(dir, n), seen = new Set(), out = new Out(`${dir}/${n}`); for (const f of L.flatMap((l) => read(l).features)) { const g = f.geometry; if (!g?.coordinates?.length) continue; const p = f.properties; if (L.length > 1) { const id = p.OBJECTID ?? f.id ?? JSON.stringify(g.coordinates).slice(0, 80); if (seen.has(id)) continue; seen.add(id); } for (const k in p) if (p[k] == null || p[k] === '') delete p[k];
          const s = n === 'boomkronen.json' ? (() => { const b = bounds(g.coordinates); return JSON.stringify({ x: mm((b[0] + b[2]) / 2), y: mm((b[1] + b[3]) / 2), h: p.BOOMHOOGTE, d: p.KROONDIAMETER, st: p.STAMDIAMETER, s: p.BOOMSOORT }); })() : JSON.stringify({ properties: p, geometry: { type: g.type, coordinates: round(g.coordinates) } }); for (const t of tilesFor(bounds(g.coordinates))) out.add(t, s); } out.end(); }
    say('municipal and rail layers');
    { const out = new Out('ndw/verkeersborden.json'); for (const f of read('ndw/verkeersborden.json').features) { const [x, y] = rd(f.geometry.coordinates[1], f.geometry.coordinates[0]), p = f.properties; if (p.status !== 'PLACED') continue; const s = JSON.stringify({ x: mm(x), y: mm(y), code: p.rvvCode, zwart: p.blackCode, tekst: p.textSigns?.length ? p.textSigns : undefined, bearing: p.bearing, side: p.side, placement: p.placement, dir: p.drivingDirection, road: p.roadName, img: p.imageUrl }); for (const t of tilesFor([x, y, x, y])) out.add(t, s); } say('traffic signs', out.end()); }
    { // addresses by building: [street, number, letter, addition, use, floor area, x, y, id]
      const by = new Map(); for (const t of TILES) for (const f of read(`bag/${key(t)}.json`).features) { const p = f.properties; if (!/gebruik|verbouwing/i.test(p.status ?? '')) continue; for (const id of String(p.pandidentificatie).split(',')) { const k = id.trim(); if (!by.has(k)) by.set(k, new Map()); by.get(k).set(p.identificatie, [p.openbare_ruimte, p.huisnummer, p.huisletter ?? '', p.toevoeging ?? '', p.gebruiksdoel, p.oppervlakte, f.geometry.coordinates[0], f.geometry.coordinates[1]]); } }
      const all = {}; for (const [k, m] of by) all[k] = [...m.values()]; put(path.join(STAD, 'bag/adressen-per-pand.json'), JSON.stringify(all)); let n = 0;
      for (const t of ROND) { const o = {}, b = rdBox(t, MARGIN); for (const [k, l] of Object.entries(all)) if (l.some((a) => a[6] > b[0] && a[6] < b[2] && a[7] > b[1] && a[7] < b[3])) { o[k] = l; n += l.length; } put(path.join(rawDir(t), 'bag/adressen.json'), JSON.stringify(o)); }
      say('addresses', by.size, 'buildings', n); }
  },
};
/** WGS84 to RD New (Schreutelkamp & Strang van Hees), error < 0.25 m. */
function rd(lat, lon) { const f = .36 * (lat - 52.1551744), l = .36 * (lon - 5.38720621); return [155000 + 190094.945 * l - 11832.228 * f * l - 114.221 * f * f * l - 32.391 * l ** 3 - .705 * f - 2.34 * f ** 3 * l - .608 * f * l ** 3 - .008 * l * l + .148 * f * f * l ** 3, 463000 + 309056.544 * f + 3638.893 * l * l + 73.077 * f * f - 157.984 * f * l * l + 59.788 * f ** 3 + .433 * l - 6.439 * f * f * l * l - .032 * f * l + .092 * l ** 4 - .054 * f * l ** 4]; }
if (opt('only')) await jobs[want[0]](); else await Promise.all((want.length ? want : Object.keys(jobs)).map((k) => jobs[k]()));
if (!opt('only')) say('ready');
