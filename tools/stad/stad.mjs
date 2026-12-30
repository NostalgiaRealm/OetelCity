// Bakes the whole city, tile by tile, and makes the city-wide files. Formats: docs/city.md, "City files".
const HELP = `node tools/stad/stad.mjs [options]     bakes what changed, makes a complete new version in public/stad/<version>/ and points public/stad.json to it

  --tegel=tx,ty;tx,ty   only these tiles  } a small TEST CITY: version "proef-...", public/stad.json is left alone,
  --vlak=x,z,x,z        only the tiles that touch this box (world metres, z south)  } open the game with ?stad=<version>
  --proef               the whole city as a test: public/stad.json is left alone
  --droog               bake nothing, only tell which tiles would be baked and why
  --opnieuw             bake every tile again, also when nothing changed (makes a new version)
  --toch                point public/stad.json to the new version although a part (landmark, module) failed
  --opruimen            delete all versions except the one in public/stad.json and the one made now (alone: only clean up)

Stop it whenever you like (Ctrl-C): the next run goes on where it was. It has its own places in slot.mjs (seven tiles at the same time, as long as 6 GB of memory stays free), so others can go on baking theirs.
Unchanged tiles are taken over from older versions. Logs: .werk/stad/log/<tile>.log; the table of the last run: .werk/stad/tabel.txt. The whole city takes about 10 to 15 minutes.`;
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn } from 'node:child_process';
import { ROOT, TILES, key, has, box, tilesFor, RD0 } from './tegels.mjs';
import { slot } from './slot.mjs';
import { invoer, lagen, genoemd, sluiting, sha, PIJP } from './invoer.mjs';
import { samenvoegen } from '../lib/samen.mjs';
import { decode, encode } from '../../src/world/codec.js';

const a = process.argv.slice(2), opt = (k) => a.find((v) => v.startsWith(`--${k}=`))?.slice(k.length + 3), on = (k) => a.includes(`--${k}`), wrong = a.filter((v) => !/^--(tegel=|vlak=|proef$|droog$|opnieuw$|toch$|opruimen$|help$)/.test(v));
if (on('help') || wrong.length) { if (wrong.length) console.error('unknown option', wrong.join(' ')); console.log(HELP); process.exit(wrong.length ? 1 : 0); }
const t0 = Date.now(), say = (...m) => console.log(`[${Math.floor((Date.now() - t0) / 60000)}:${String(Math.floor((Date.now() - t0) / 1000) % 60).padStart(2, '0')}]`, ...m), PUB = path.join(ROOT, 'public/stad'), W = path.join(ROOT, '.werk/stad'), LOG = path.join(W, 'log'), POINT = path.join(ROOT, 'public/stad.json'), mb = (n) => (n / 1e6).toFixed(1);
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }, write = (f, s) => { const tmp = `${f}.${process.pid}`; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(tmp, s); fs.renameSync(tmp, f); }, dirs = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];
const files = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)), alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
fs.mkdirSync(LOG, { recursive: true });

/** Deletes old versions; only on request, because a browser may still be reading one. */
function opruimen(keep) {
  let n = 0; for (const v of dirs(PUB)) { if (keep.has(v)) continue; const s = files(path.join(PUB, v)).reduce((q, f) => { const st = fs.statSync(f); return q + (st.nlink > 1 ? 0 : st.size); }, 0); fs.rmSync(path.join(PUB, v), { recursive: true, force: true }); n++; say('deleted version', v, `${mb(s)} MB`); }
  if (!n) say('no old versions to delete');
}
if (on('opruimen') && a.length === 1) { opruimen(new Set([read(POINT)?.version])); process.exit(0); }

// ---- which tiles
let tiles = TILES; const proef = !!(opt('tegel') || opt('vlak') || on('proef'));
if (opt('tegel')) tiles = opt('tegel').split(';').filter(Boolean).map((s) => s.split(',').map(Number)); else if (opt('vlak')) { const [x0, z0, x1, z1] = opt('vlak').split(',').map(Number); tiles = tilesFor([RD0.x + Math.min(x0, x1), RD0.y - Math.max(z0, z1), RD0.x + Math.max(x0, x1), RD0.y - Math.min(z0, z1)], 0); }
for (const t of tiles) if (!has.has(key(t))) { console.error('there is no tile', key(t)); process.exit(1); } if (!tiles.length) { console.error('no tiles there'); process.exit(1); }

// ---- freeze the sources: people keep working while this runs, and all tiles must come from the same state
const BRON = path.join(W, `bron-${process.pid}`); for (const d of dirs(W)) if (/^bron-\d+$/.test(d) && !alive(+d.slice(5))) fs.rmSync(path.join(W, d), { recursive: true, force: true });
fs.mkdirSync(path.join(BRON, 'data'), { recursive: true }); for (const d of ['tools', 'src']) fs.cpSync(path.join(ROOT, d), path.join(BRON, d), { recursive: true });
for (const d of fs.readdirSync(path.join(ROOT, 'data'))) if (d !== 'raw') fs.cpSync(path.join(ROOT, 'data', d), path.join(BRON, 'data', d), { recursive: true }); for (const f of ['package.json', 'package-lock.json']) fs.copyFileSync(path.join(ROOT, f), path.join(BRON, f));
for (const [f, to] of [['node_modules', 'node_modules'], ['data/raw', 'data/raw'], ['public', 'public']]) fs.symlinkSync(fs.realpathSync(path.join(ROOT, f)), path.join(BRON, to));
const kids = new Set(); process.on('exit', () => { for (const c of kids) c.kill(); for (const f of fs.existsSync(path.join(W, 'samen')) ? fs.readdirSync(path.join(W, 'samen')) : []) if (f.endsWith(`-${process.pid}.json`)) fs.rmSync(path.join(W, 'samen', f)); fs.rmSync(BRON, { recursive: true, force: true }); });

const run = async (t, env, log) => { // one bake in a child process, inside the shared places
  const back = await slot('bak'), t1 = Date.now(), fd = fs.openSync(log, 'w'), code = await new Promise((ok) => { const c = spawn(process.execPath, ['--max-old-space-size=5000', 'tools/bake.mjs'], { cwd: BRON, env: { ...process.env, OETEL_TILE: t.join(), ...env }, stdio: ['ignore', fd, fd] }); kids.add(c); c.on('exit', (q) => { kids.delete(c); ok(q ?? 1); }); }); fs.closeSync(fd); back();
  return { code, s: (Date.now() - t1) / 1000, L: fs.readFileSync(log, 'utf8').split('\n') }; };
const fourAt = (l, f) => Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = l.shift()) !== undefined;) await f(j); })), oops = (L, code) => L.find((l) => /Error/.test(l))?.slice(0, 200) ?? `exit ${code}`;

// ---- what changed
const IN = await invoer(BRON, tiles);
// first round: every tile writes down what it measures on its borders; the tiles then agree on one value (tools/lib/samen.mjs). Kept per tile, so a second run does only what changed
const SD = path.join(PIJP, 'samen'), sf = (t) => path.join(SD, `${key(t)}-${IN.get(key(t)).hash}.json`), ask = tiles.filter((t) => !fs.existsSync(sf(t))); fs.mkdirSync(SD, { recursive: true });
if (ask.length && !on('droog')) { say(`first round, borders of ${ask.length} tiles`); await fourAt([...ask], async (t) => { const tmp = `${sf(t)}.${process.pid}`, r = await run(t, { OETEL_SAMEN: `schrijf:${tmp}`, OETEL_OUT: W }, path.join(LOG, `${key(t)}-rand.log`)); if (r.code || !fs.existsSync(tmp)) say(`${key(t)} borders FAILED: ${oops(r.L, r.code)}`); else fs.renameSync(tmp, sf(t)); }); }
const deal = samenvoegen(Object.fromEntries(tiles.map((t) => [key(t), read(sf(t)) ?? {}]))), SF = (t) => path.join(W, 'samen', `${key(t)}-${process.pid}.json`); for (const t of tiles) { const k = key(t), j = JSON.stringify(deal[k]), h = IN.get(k); write(SF(t), j); h.parts.grens = sha(j); h.hash = sha(h.hash, h.parts.grens); }
for (const t of tiles) for (const f of fs.readdirSync(SD).filter((f) => f.startsWith(`${key(t)}-`) && f.endsWith('.json')).map((f) => ({ f, t: fs.statSync(path.join(SD, f)).mtimeMs })).sort((p, q) => q.t - p.t).slice(12)) fs.rmSync(path.join(SD, f.f), { force: true }); // old ones
const LAAG = await lagen(BRON), named = genoemd(BRON, LAAG), stad = sha(sluiting(['stad', 'zoek', 'kaart'].map((f) => path.join(BRON, `tools/stad/${f}.mjs`)), (f) => /lagen-/.test(f)).map((f) => fs.readFileSync(f))), code = sha(stad, LAAG, tiles.map((t) => [key(t), IN.get(key(t)).hash]));
let version = (proef ? 'proef-' : '') + code; if (on('opnieuw')) { let k = 2; while (fs.existsSync(path.join(PUB, `${version}-${k}`, 'stad.json'))) k++; version = `${version}-${k}`; }
const DIR = path.join(PUB, version), tdir = (v, t) => path.join(PUB, v, 't', key(t)), old = dirs(PUB).filter((v) => v !== version).map((v) => ({ v, t: fs.statSync(path.join(PUB, v)).mtimeMs })).sort((p, q) => q.t - p.t).map((e) => e.v);
const same = (b) => b && Object.entries(b.layers).every(([n, l]) => LAAG[n]?.[0] === l[0] && LAAG[n][1] === l[1]), whole = (v, t) => { const b = read(path.join(tdir(v, t), 'bake.json')); return b?.hash && fs.existsSync(path.join(tdir(v, t), 'manifest.json')) ? b : null; };
const job = tiles.map((t) => { const h = IN.get(key(t)); if (whole(version, t)?.hash === h.hash) return { t, how: 'ready' }; if (!on('opnieuw')) for (const v of old) { const b = whole(v, t); if (b?.hash === h.hash && same(b)) return { t, how: 'same', from: v }; }
  const last = old.map((v) => whole(v, t)).find(Boolean), why = !last ? 'new' : last.hash === h.hash ? (on('opnieuw') ? 'asked' : 'layer numbers') : Object.keys(h.parts).filter((p) => h.parts[p] !== last.parts?.[p]).join('+') || 'changed'; return { t, how: 'bake', why }; });
const count = (h) => job.filter((j) => j.how === h).length; say(`version ${version}: ${tiles.length} tiles, ${count('bake')} to bake, ${count('same')} unchanged, ${count('ready')} already there`);
if (on('droog')) { const W2 = {}; for (const j of job) if (j.how === 'bake') (W2[j.why] ??= []).push(key(j.t)); for (const [w, l] of Object.entries(W2)) console.log(`  ${w}: ${l.join(' ')}`); process.exit(0); }
if (fs.existsSync(path.join(DIR, 'stad.json')) && !count('bake')) say('this version is already complete');

// ---- tiles
const link = (from, to) => { fs.mkdirSync(to, { recursive: true }); for (const f of files(from)) { const q = path.join(to, path.relative(from, f)); fs.mkdirSync(path.dirname(q), { recursive: true }); fs.linkSync(f, q); } }, put = (tmp, dst) => { fs.mkdirSync(path.dirname(dst), { recursive: true }); try { fs.renameSync(tmp, dst); } catch { fs.rmSync(tmp, { recursive: true, force: true }); } };
if (fs.existsSync(path.join(DIR, 't'))) for (const d of dirs(path.join(DIR, 't'))) { const m = d.match(/\.(\d+)\.tmp$/); if (m && !alive(+m[1])) fs.rmSync(path.join(DIR, 't', d), { recursive: true, force: true }); }
for (const j of job) if (j.how === 'same') { const dst = tdir(version, j.t), tmp = `${dst}.${process.pid}.tmp`; link(tdir(j.from, j.t), tmp); put(tmp, dst); }
const queue = job.filter((j) => j.how === 'bake'), total = queue.length, bad = []; let ready = 0, busy = 0;
const bake = async (j) => {
  const k = key(j.t), dst = tdir(version, j.t), tmp = `${dst}.${process.pid}.tmp`; fs.mkdirSync(tmp, { recursive: true });
  const { code, s, L } = await run(j.t, { OETEL_OUT: tmp, OETEL_SAMEN: `lees:${SF(j.t)}` }, path.join(LOG, `${k}.log`)); busy += s; ready++; const warn = L.filter((l) => /FAILED|WARNING|clipping failed/.test(l)).map((l) => l.replaceAll(BRON, '').trim().slice(0, 200));
  if (code) { fs.rmSync(tmp, { recursive: true, force: true }); bad.push({ k, why: oops(L, code) }); say(`${k} FAILED after ${s.toFixed(0)}s: ${bad.at(-1).why}`); return; }
  const b = read(path.join(tmp, 'bake.json')), h = IN.get(k); for (const n of named) b.layers[n] ??= LAAG[n]; write(path.join(tmp, 'bake.json'), JSON.stringify({ ...b, hash: h.hash, parts: h.parts, s: Math.round(s), warn })); put(tmp, dst);
  say(`${ready}/${total} ${k} ${s.toFixed(0)}s${warn.length ? ` ${warn.length} warnings: ${warn[0].slice(0, 110)}` : ''}${ready < total ? `, about ${Math.ceil((total - ready) * busy / ready / 4 / 60)} min to go` : ''}`); };
await fourAt(queue, bake);

// ---- table
const rows = tiles.map((t) => { const b = whole(version, t); if (!b) return { k: key(t), how: 'FAILED' }; const d = tdir(version, t), M = read(path.join(d, 'manifest.json')), size = files(d).filter((f) => !f.endsWith('bake.json')).reduce((q, f) => q + fs.statSync(f).size, 0), big = Math.max(...Object.values(M.chunks)); return { k: key(t), how: job.find((j) => j.t === t).how, b, M, size, big }; });
const K = (n) => Math.round((n ?? 0) / 1000), head = ['tile', 'done', 'sec', 'MB', 'build k', 'ground k', 'water k', 'far k', 'horizon', 'max chunk kB', 'mem MB', 'remarks'], line = (r) => [r.k, r.how, ...(r.b ? [r.b.s, mb(r.size), K(r.b.tris.mesh), K(r.b.tris.ground), K(r.b.tris.water), K(r.b.tris.far), r.b.tris.ver ?? '', K(r.big), r.b.mem ?? '', [...(r.b.tris.mesh > 1e6 ? ['many building triangles'] : []), ...(r.b.tris.ground > 350e3 ? ['many ground triangles'] : []), ...(r.big > 3e5 ? ['big chunk'] : []), ...r.b.warn].join('; ').slice(0, 160)] : ['', '', '', '', '', '', '', '', '', bad.find((e) => e.k === r.k)?.why ?? ''])].map(String);
const good = rows.filter((r) => r.b), sum = (f) => good.reduce((q, r) => q + f(r), 0), T = [head, ...rows.map(line), ['total', `${good.length}`, `${sum((r) => r.b.s)}`, mb(sum((r) => r.size)), K(sum((r) => r.b.tris.mesh)), K(sum((r) => r.b.tris.ground)), K(sum((r) => r.b.tris.water)), K(sum((r) => r.b.tris.far)), '', K(Math.max(...good.map((r) => r.big))), Math.max(...good.map((r) => r.b.mem ?? 0)), `${sum((r) => r.b.warn.length)} warnings`].map(String)], wid = head.map((_, i) => i === 11 ? 0 : Math.max(...T.map((r) => r[i].length))), table = T.map((r) => r.map((c, i) => i < 2 || i === 11 ? c.padEnd(wid[i]) : c.padStart(wid[i])).join('  ').trimEnd()).join('\n');
write(path.join(W, 'tabel.txt'), `${version}\n${table}\n`); console.log(table);
if (bad.length) { say(`${bad.length} tiles failed (${bad.map((e) => e.k).join(' ')}); fix them and run this again, the rest is kept. Logs in .werk/stad/log/`); process.exit(1); }

// ---- city-wide files
const { lampenlijst } = await import('./lampenlijst.mjs'), { kaart } = await import('./kaart.mjs'), Z = await import('./zoek.mjs'), { osm: _o, wgs2rd } = await import('../lib/raw.mjs'), raw = await import('./tegels.mjs');
const gun = (f) => decode(zlib.gunzipSync(fs.readFileSync(f))), P = new Map(tiles.map((t) => [key(t), { p: gun(path.join(tdir(version, t), 'places.ocb')).meta, c: gun(path.join(tdir(version, t), 'core.ocb')).meta }])), r2 = (v) => Math.round(v * 100) / 100;
const { buurten, wijken } = Z.wijkenBuurten(), landmarks = tiles.flatMap((t) => P.get(key(t)).p.landmarks.filter((l) => !(l.art && l.name === 'Kunstwerk')).map((l) => ({ id: l.art ? `${l.id}-${key(t)}` : l.id, name: l.name, kind: l.art ? 'kunst' : l.soort ?? 'gebouw', x: r2(l.x + t[0] * 1024), z: r2(l.z - t[1] * 1024), y: l.y, ...(l.top && { top: l.top }) })));
const chunk = new Map(), surf = (x, y) => { const i = Math.floor((x + 512) / 128), j = Math.floor((y + 512) / 128), tx = i >> 3, ty = j >> 3, k = `${tx}_${ty}/c/${i & 7}_${j & 7}`; if (!P.has(`${tx}_${ty}`)) return 10; if (!chunk.has(k)) chunk.set(k, gun(path.join(DIR, 't', `${k}.ocb`)).streams.surf); return chunk.get(k)[(255 - Math.floor((y + 512 - j * 128) * 2)) * 256 + Math.floor((x + 512 - i * 128) * 2)] & 31; };
const vrij = (x, y) => [1, 2, 3, 4].includes(surf(x, y)) && Array.from({ length: 8 }, (_, k) => surf(x + 1.4 * Math.cos(k * .785), y + 1.4 * Math.sin(k * .785))).every((s) => s !== 9 && s !== 10);
const seek = Z.zoekBuurt(buurten), player = Z.startplaatsen({ buurten, tiles, vrij, net: (t) => { const e = P.get(key(t)); return { ...e.p.net, names: e.c.streets }; } }); { const m = P.get('0_0')?.p.spawns.player[0]; if (m) player.unshift({ x: m.x, z: m.z, heading: m.heading, n: seek(m.x, -m.z), street: 'Markt' }); }
const zoek = Z.zoeklijst({ wijken, buurten, tiles, landmarks: landmarks.map((l) => ({ ...l, y: -l.z })) }), namen = Z.namenlijst(tiles), gz = (o) => zlib.gzipSync(encode(o.meta, o.streams), { level: 9 }); write(path.join(DIR, 'zoek.ocb'), gz(zoek)); write(path.join(DIR, 'namen.ocb'), gz(namen)); say(`search list: ${zoek.n} entries (${zoek.per}); ${namen.n} lines with a name; ${player.length} starting places; ${landmarks.length} landmarks`);
const own = new Map(), { LANDMARKS } = await import(path.join(BRON, 'tools/lib/landmarks.mjs')), { plaatsen } = await import('./invoer.mjs'), pand = plaatsen().pand; for (const l of LANDMARKS) for (const id of [l.bag, ...(l.also ?? [])]) { const b = pand[id]; if (b) for (const t of tiles) { const q = box(t, 64); if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) { if (!own.has(key(t))) own.set(key(t), []); own.get(key(t)).push(id); } } }
const ways = () => { const L = []; for (const f of ['ways', 'spoor']) for (const d of ['', ...tiles.map((t) => `${key(t)}/`)] /* a tile that was added later has a piece of its own */) for (const e of read(path.join(raw.STAD, `osm/${d}${f}.json`))?.elements ?? []) { const t = e.tags ?? {}, h = t.highway ?? '', k = /^(motorway|trunk)$/.test(h) ? 'snel' : /^(primary|secondary)$/.test(h) ? 'regio' : /^(tertiary)$/.test(h) ? 'klein' : /^(river|canal)$/.test(t.waterway ?? '') ? 'rivier' : t.railway === 'rail' && !t.service ? 'spoor' : null; if (k && e.geometry) L.push({ k, p: e.geometry.map((g) => wgs2rd(g.lat, g.lon)) }); } return L; };
const map = await kaart({ dir: path.join(DIR, 'kaart'), tiles, landmarks: (t) => own.get(key(t)) ?? [], ways, say });
// the lamps for the lights in the distance at night. Made again in every run, also when all tiles were there already. The city works without it, so a fault does not stop the rest, but it is no complete version either
const mist = []; let lampen = 0; try { lampen = await lampenlijst(DIR); if (gun(path.join(DIR, 'lampen.ocb')).meta.n !== lampen) throw new Error('the file does not hold what was put in'); if (!lampen && !proef) throw new Error('not a single lamp in the city'); say(`lamps in the distance: ${lampen}`); } catch (e) { lampen = 0; fs.rmSync(path.join(DIR, 'lampen.ocb'), { force: true }); mist.push(`lampen.ocb: ${e.message}`); say(`FAILED lampen.ocb: ${e.message}`); }
const bx = tiles.map((t) => box(t)), info = { version, made: new Date().toISOString().slice(0, 19), tile: 1024, chunk: 128, origin: { epsg: 28992, x: RD0.x, y: RD0.y }, box: [Math.min(...bx.map((b) => b[0])), -Math.max(...bx.map((b) => b[3])), Math.max(...bx.map((b) => b[2])), -Math.min(...bx.map((b) => b[1]))],
  tiles: rows.map((r, i) => { const d = tdir(version, tiles[i]), sz = (f) => fs.statSync(path.join(d, f)).size; return { t: tiles[i], dir: `t/${r.k}/`, h: r.M.h, levels: r.M.levels, files: { core: sz('core.ocb'), places: sz('places.ocb'), far: sz('far.ocb'), map: sz('map.webp'), ver: sz('ver.ocb') }, chunks: Array.from({ length: 64 }, (_, k) => r.M.chunks[`${k % 8}_${k >> 3}`] ?? 0), bytes: r.size }; }),
  districts: wijken.map((w) => ({ name: w.naam, code: w.code, at: Z.plat([w.at]), rings: w.rings.map(Z.plat) })), neighbourhoods: buurten.map((b) => ({ name: b.naam, code: b.code, d: b.d, at: Z.plat([b.at]), rings: b.polys.flatMap((p) => p.map(Z.plat)) })), landmarks, spawns: { player }, lampen, map: map.info, layers: Object.fromEntries(Object.entries(LAAG).map(([n, [k]]) => [n, k])) };
write(path.join(DIR, 'stad.json'), JSON.stringify(info)); const all = files(DIR).filter((f) => !f.endsWith('bake.json')), bytes = all.reduce((q, f) => q + fs.statSync(f).size, 0), fail = sum((r) => r.b.warn.filter((w) => /FAILED/.test(w)).length);
say(`version ${version} complete: ${all.length} files, ${mb(bytes)} MB (map ${mb(files(path.join(DIR, 'kaart')).reduce((q, f) => q + fs.statSync(f).size, 0))} MB, stad.json ${K(fs.statSync(path.join(DIR, 'stad.json')).size)} kB)`);
if (proef) { say(`test city, public/stad.json not touched: open the game with ?stad=${version}`); if (mist.length) process.exitCode = 1; }
else if ((fail || mist.length) && !on('toch')) { say(`NOT made the current version: ${[...(fail ? [`${fail} parts FAILED (see the table)`] : []), ...mist].join('; ')}. Fix this, or run again with --toch`); process.exitCode = 1; }
else { write(POINT, `${JSON.stringify({ version, made: info.made, tiles: tiles.length, bytes })}\n`); say('public/stad.json now points to', version); }
if (on('opruimen')) opruimen(new Set([version, read(POINT)?.version]));
