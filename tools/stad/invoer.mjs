// What goes into a tile: one hash per tile over everything that can change its result, so that stad.mjs bakes only what changed.
//   code       tools/bake.mjs and every file it imports or opens (tools/lib, tools/modules, water-gaps.json ...), the versions of the npm packages used
//   landmarks  only the landmark files with something in or near the tile
//   stijl      only the style rules (data/stijl) whose neighbourhood, street, area or building touches the tile
//   gevels     only the facade descriptions (data/facades) of buildings in or near the tile
//   jong       only what data/jong*.json says about new buildings in or near the tile
//   ruw        names, sizes and dates of the raw files of the tile
// Texture layers are not hashed: a tile remembers the numbers of the layers it uses, see lagen().
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { STAD, TILES, RD0, key, box, rawDir } from './tegels.mjs';
import { clip } from '../lib/geo.mjs';

export const PIJP = path.join(STAD, 'pijplijn'); // derived data of the pipeline, shared by all working copies
export const sha = (...l) => { const h = crypto.createHash('sha1'); for (const v of l) h.update(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)).update('\0'); return h.digest('hex').slice(0, 12); };
const M = 64, near = (b, t) => { const q = box(t, M); return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; }; // boxes in world metres, y = north
const jsonIn = (d) => fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(d, f)) : [];

/** All files that `start` needs: imports, dynamic imports and new URL('...', import.meta.url), followed recursively. skip(file) leaves branches out. */
export function sluiting(start, skip = () => false, ruw = new Set()) {
  const seen = new Set(), todo = [...start];
  while (todo.length) {
    const f = todo.pop(); if (seen.has(f) || skip(f) || !fs.existsSync(f)) continue;
    if (fs.statSync(f).isDirectory()) { for (const e of fs.readdirSync(f)) todo.push(path.join(f, e)); continue; }
    seen.add(f); if (!/\.m?js$/.test(f)) continue; const s = fs.readFileSync(f, 'utf8');
    for (const m of s.matchAll(/(?:RAW_CITY|STAD)\s*,\s*['"`]([\w./-]+)['"`]/g)) ruw.add(m[1]); // whole-city raw data that a module opens
    for (const re of [/(?:^|[;\s}])(?:import|export)\s*(?:[^'"();]*?\sfrom\s*)?['"](\.[^'"]+)['"]/g, /import\(\s*['"](\.[^'"]+)['"]/g, /new URL\(\s*['"](\.[^'"]+)['"]\s*,\s*import\.meta\.url/g]) for (const m of s.matchAll(re)) todo.push(path.resolve(path.dirname(f), m[1]));
  }
  return [...seen].sort();
}

/** Place of every building (box in world metres, y = north) and the tiles of every street; made once from the raw data. */
export function plaatsen() {
  const src = TILES.map((t) => { const s = fs.statSync(path.join(rawDir(t), '3dbag/pand.json')); return `${s.size}:${Math.round(s.mtimeMs)}`; }), k = sha('4', src), f = path.join(PIJP, 'plaatsen.json.gz');
  let j = null; try { j = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); } catch { /* not there yet */ }
  if (j?.k !== k) {
    console.log('[invoer] making the index of buildings and streets (once, about 20 s)'); const pand = {}, straat = {};
    for (const t of TILES) for (const e of JSON.parse(fs.readFileSync(path.join(rawDir(t), '3dbag/pand.json'), 'utf8')).features) {
      const id = e.id.split('.').pop(); if (pand[id]) continue; let r = null; for (const c of Object.values(e.CityObjects)) for (const g of c.geometry ?? []) if (g.lod === '0') r ??= g.boundaries[0][0]; if (!r) continue;
      const { scale: s, translate: d } = e.transform, b = [1e9, 1e9, -1e9, -1e9]; for (const i of r) { const v = e.vertices[i], x = v[0] * s[0] + d[0] - RD0.x, y = v[1] * s[1] + d[1] - RD0.y; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
      pand[id] = b.map((v) => Math.round(v * 10) / 10);
    }
    for (const l of Object.values(JSON.parse(fs.readFileSync(path.join(STAD, 'bag/adressen-per-pand.json'), 'utf8')))) for (const a of l) { const p = [a[6] - RD0.x, a[7] - RD0.y]; for (const t of TILES) if (near([p[0], p[1], p[0], p[1]], t)) (straat[a[0]] ??= new Set()).add(key(t)); }
    j = { k, pand, straat: Object.fromEntries(Object.entries(straat).map(([n, s]) => [n, [...s].sort()])) };
    fs.mkdirSync(PIJP, { recursive: true }); const tmp = `${f}.${process.pid}`; fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(j))); fs.renameSync(tmp, f);
  }
  return j;
}

/** Neighbourhoods and districts: [{naam, code, wijk, polys: [[outer, ...holes]]}] in world metres (y = north). */
export function gebieden(name) {
  return JSON.parse(fs.readFileSync(path.join(STAD, `gemeente/${name}.json`), 'utf8')).features.map((f) => ({ naam: f.properties.NAAM, code: f.properties.NUMMER, wijk: f.properties.WIJKCODE,
    polys: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p) => p.map((r) => r.map(([x, y]) => [x - RD0.x, y - RD0.y]))) }));
}
const touches = (ring, t) => { const [a, b, c, d] = box(t, M); return clip(clip(clip(clip(ring, -1, 0, -a), 1, 0, c), 0, -1, -b), 0, 1, d).length > 2; };

/** Texture layers as the bake numbers them: {NAME: [number, metres]}. */
export async function lagen(ROOT) { const F = await import(`${pathToFileURL(path.join(ROOT, 'src/world/format.js')).href}`); return Object.fromEntries(Object.entries(F.L).map(([n, k]) => [n, [k, F.LAYER_M[k] ?? 0]])); }
/** Names of layers that modules mention: they may be stored in data the bake cannot look into. */
export function genoemd(ROOT, L) { const s = new Set(); for (const f of sluiting([path.join(ROOT, 'tools/modules')])) if (/\.m?js$/.test(f) && !/format\.js$|lagen-/.test(f)) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bL\.([A-Z][A-Z0-9_]*)/g)) if (L[m[1]]) s.add(m[1]); return [...s].sort(); }

/** Map tile key -> {hash, parts: {code, landmarks, stijl, gevels, jong, ruw}}. ROOT is the source tree to bake from. */
export async function invoer(ROOT, tiles = TILES) {
  const P = plaatsen(), rel = (f) => path.relative(ROOT, f), H = new Map(), fileHash = (f) => { if (!H.has(f)) H.set(f, sha(fs.readFileSync(f))); return H.get(f); }, of = (l) => l.map((f) => [rel(f), fileHash(f)]);
  const T = (p) => path.join(ROOT, p), isLm = (f) => /tools[\\/]landmarks[\\/]|tools[\\/]lib[\\/](cathedral|landmarks-[^\\/]*)\.mjs$/.test(f), skip = (f) => isLm(f) || /[\\/]landmarks$|src[\\/]world[\\/]lagen-|data[\\/](facades|stijl|raw)/.test(f);
  const data = fs.existsSync(T('data')) ? fs.readdirSync(T('data')).filter((d) => !/^(facades|stijl|raw)$|^jong.*\.json$/.test(d)).map((d) => T(`data/${d}`)) : [], lock = JSON.parse(fs.readFileSync(T('package-lock.json'), 'utf8')).packages;
  const ruw = new Set(), common = sluiting([T('tools/bake.mjs'), T('tools/modules'), ...data], skip, ruw), stand = (f) => { try { const s = fs.statSync(f); return s.isDirectory() ? fs.readdirSync(f).sort().map((e) => `${e}:${Math.round(fs.statSync(path.join(f, e)).mtimeMs)}`).join() : `${s.size}:${Math.round(s.mtimeMs)}`; } catch { return '-'; } };
  const code = sha(of(common), [...ruw].filter((f) => !/^(t|slots|foto|pijplijn)\b/.test(f)).sort().map((f) => [f, stand(path.join(STAD, f))]), ['earcut', 'polygon-clipping', 'sharp', 'geotiff'].map((n) => lock[`node_modules/${n}`]?.version), process.env.OETEL_ZONDER ?? '');
  // new buildings (tools/stad/jong.mjs): the 3D model does not know them, their place comes from the register
  const jongP = new Map(), hand = Object.assign({}, ...(fs.existsSync(T('data')) ? fs.readdirSync(T('data')).filter((f) => /^jong.*\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(T(`data/${f}`), 'utf8'))) : []));
  for (const t of TILES) { const f = path.join(rawDir(t), 'bag/jong.json'); if (fs.existsSync(f)) for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).panden) { const r = e.polys.flat(2), x = r.map((p) => p[0] - RD0.x), y = r.map((p) => p[1] - RD0.y); jongP.set(e.id, [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]); } }
  const plaats = (id) => { const p = P.pand[id], q = jongP.get(id); return p && q ? [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])] : p ?? q; };
  // landmark files: which tiles do they touch?
  const { LANDMARKS } = await import(pathToFileURL(T('tools/lib/landmarks.mjs')).href), centre = ['cathedral', 'landmarks-markt', 'landmarks-stad'].map((n) => T(`tools/lib/${n}.mjs`)), files = new Map();
  for (const l of LANDMARKS) {
    const f = l.file ?? ''; if (!files.has(f)) files.set(f, { all: false, boxes: [], src: of(sluiting(f ? [T(`tools/landmarks/${f}`)] : centre, (q) => common.includes(q) || /src[\\/]world[\\/]lagen-/.test(q))) }); const e = files.get(f);
    for (const id of [l.bag, ...(l.also ?? [])]) if (id && plaats(id)) e.boxes.push(plaats(id));
    if (Array.isArray(l.at)) e.boxes.push([l.at[0] - M, l.at[1] - M, l.at[0] + M, l.at[1] + M]); else if (typeof l.at === 'function' && f) e.all = true; else if (typeof l.at === 'function') e.boxes.push([-512, -512, 512, 512]); // a computed place could be anywhere
    for (const r of l.open ?? []) e.boxes.push([Math.min(...r.map((p) => p[0])), Math.min(...r.map((p) => p[1])), Math.max(...r.map((p) => p[0])), Math.max(...r.map((p) => p[1]))]);
  }
  if (fs.existsSync(T('tools/landmarks'))) for (const f of fs.readdirSync(T('tools/landmarks')).filter((f) => f.endsWith('.mjs'))) if (!files.has(f)) { const m = await import(pathToFileURL(T(`tools/landmarks/${f}`)).href).catch(() => null); if (m?.NO_FENCE) files.set(f, { all: false, boxes: [], src: of([T(`tools/landmarks/${f}`)]) }); }
  for (const [f, e] of files) if (f) { const m = await import(pathToFileURL(T(`tools/landmarks/${f}`)).href).catch(() => null); for (const p of m?.NO_FENCE ?? []) e.boxes.push([p[0] - 1, p[1] - 1, p[0] + 1, p[1] + 1]); }
  // style rules
  const buurt = new Map(gebieden('buurten').map((b) => [b.naam.toLowerCase(), b])), rules = [];
  for (const f of jsonIn(T('data/stijl'))) { let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; } for (const r of j.regels ?? []) { const w = r.waar ?? {}, one = (v) => v == null ? [] : Array.isArray(v) ? v : [v], where = new Set(); let any = false;
    for (const n of one(w.buurt)) { any = true; const b = buurt.get(String(n).toLowerCase()); if (b) for (const t of tiles) if (b.polys.some((p) => touches(p[0], t))) where.add(key(t)); }
    for (const n of one(w.straat)) { any = true; for (const k of P.straat[n] ?? []) where.add(k); }
    if (w.vlak) { any = true; const l = typeof w.vlak[0]?.[0] === 'number' ? [w.vlak] : w.vlak; for (const p of l) for (const t of tiles) if (touches(p.map(([x, z]) => [x, -z]), t)) where.add(key(t)); }
    for (const n of one(w.pand)) { any = true; const b = plaats(n); if (b) for (const t of tiles) if (near(b, t)) where.add(key(t)); }
    rules.push({ where: any ? where : null, s: `${path.basename(f)}:${JSON.stringify(r)}` }); } if (!j.regels) rules.push({ where: null, s: JSON.stringify(j) }); }
  // facade descriptions
  const mon = new Map(); { const f = path.join(STAD, '../ref/monuments.json'); if (fs.existsSync(f)) for (const m of JSON.parse(fs.readFileSync(f, 'utf8'))) if (m.x != null) mon.set(String(m.nr), [m.x, -m.z, m.x, -m.z]); } const specs = [];
  for (const f of jsonIn(T('data/facades'))) for (const [k, s] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) { const b = plaats(k) ?? mon.get(String(s.nr ?? s.parts?.[0]?.nr ?? k.slice(3))); if (b) specs.push({ b, s: `${k}:${JSON.stringify(s)}` }); }
  const out = new Map();
  for (const t of tiles) {
    const D = rawDir(t), raw = []; for (const d of fs.readdirSync(D).sort()) if (d !== 'licht') for (const f of fs.readdirSync(path.join(D, d)).sort()) { const s = fs.statSync(path.join(D, d, f)); raw.push(`${d}/${f}:${s.size}:${Math.round(s.mtimeMs)}`); }
    { const f = path.join(PIJP, 'kleur', `${key(t)}.json`); if (fs.existsSync(f)) raw.push(`kleur:${sha(fs.readFileSync(f))}`); }
    const parts = { code, landmarks: sha([...files].filter(([, e]) => e.all || e.boxes.some((b) => near(b, t))).sort(([a], [b]) => a < b ? -1 : 1).map(([f, e]) => [f, e.src])), stijl: sha(rules.filter((r) => !r.where || r.where.has(key(t))).map((r) => r.s)), gevels: sha(specs.filter((s) => near(s.b, t)).map((s) => s.s)), jong: sha(Object.entries(hand).filter(([id]) => { const b = plaats(id); return /^\d{16}$/.test(id) && (!b || near(b, t)); }).sort(([a], [b]) => a < b ? -1 : 1)), ruw: sha(raw) };
    out.set(key(t), { hash: sha(key(t), parts), parts });
  }
  return out;
}
