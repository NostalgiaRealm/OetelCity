// Builds the game from this working copy into .werk/dist and serves it with a city made of every tile that is baked in .werk/bak. For kijk.mjs (pictures) and speel.mjs (playing).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './tegels.mjs';
export const W = path.join(ROOT, '.werk'), BAK = path.join(W, 'bak'), KIJK = path.join(W, 'kijk');
const SITE = path.join(W, 'dist'), newest = (d) => fs.readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).reduce((m, e) => Math.max(m, fs.statSync(path.join(e.parentPath, e.name)).mtimeMs), 0);
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } }, nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
let D = SITE;
/** Builds when something in src/ or index.html changed. Returns true when it built. Every state of the source has its own folder, so a run that is still busy keeps its files;
 *  two runs that start together: the second one waits for the first and uses what that one built. */
export function build() {
  const id = () => 's' + Math.round(Math.max(newest(path.join(ROOT, 'src')), fs.statSync(path.join(ROOT, 'index.html')).mtimeMs)).toString(36), lock = path.join(W, 'bouw.pid'), end = Date.now() + 180000; fs.mkdirSync(SITE, { recursive: true });
  for (;;) {
    D = path.join(SITE, id()); if (fs.existsSync(path.join(D, 'index.html'))) return false;
    try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch (e) { if (e.code !== 'EEXIST') throw e; }
    let pid = 0; try { pid = +fs.readFileSync(lock, 'utf8'); } catch { continue; } if (pid && !alive(pid)) { fs.rmSync(lock, { force: true }); continue; }
    if (Date.now() > end) { console.error(`another build in this working copy (process ${pid}) takes more than 3 minutes`); process.exit(1); } nap(300);
  }
  try {
    const tmp = D + '-bezig', r = spawnSync('npx', ['vite', 'build', '--outDir', tmp, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, OETEL_LOS: '1' } }); if (r.status) { console.error(r.stdout, r.stderr); process.exitCode = 1; throw new Error('the game does not build'); }
    fs.renameSync(tmp, D); const all = fs.readdirSync(SITE).filter((d) => /^s[0-9a-z]+(-bezig)?$/.test(d)).map((d) => [fs.statSync(path.join(SITE, d)).mtimeMs, d]).sort((a, b) => b[0] - a[0]); for (const [t, d] of all.slice(3)) if (Date.now() - t > 6e5) fs.rmSync(path.join(SITE, d), { recursive: true, force: true }); return true;
  } finally { fs.rmSync(lock, { force: true }); }
}
/** Tiles that are baked here, as stad.json (docs/city.md, "City files"). */
export function city() {
  const size = (f) => fs.existsSync(f) ? fs.statSync(f).size : 0;
  return { version: 'werk', tiles: fs.readdirSync(BAK).filter((k) => /^-?\d+_-?\d+$/.test(k) && fs.existsSync(path.join(BAK, k, 'manifest.json'))).map((k) => { const m = JSON.parse(fs.readFileSync(path.join(BAK, k, 'manifest.json'), 'utf8')), f = (n) => size(path.join(BAK, k, n)); return { t: k.split('_').map(Number), dir: `t/${k}/`, h: m.h ?? [0, 12], files: { core: f('core.ocb'), places: f('places.ocb'), far: f('far.ocb'), map: f('map.webp'), ver: f('ver.ocb') }, chunks: Array.from({ length: 64 }, (_, i) => m.chunks[`${i % 8}_${i >> 3}`] ?? 0) }; }) };
}
const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
/** Returns { url, close }. slow = milliseconds of delay per file, to see what a bad network does. old = without the city: the first version in public/world/. */
export async function serve({ slow = 0, old = false } = {}) {
  const srv = http.createServer(async (q, r) => {
    const u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0])), json = (o) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }; if (slow && u.endsWith('.ocb')) await new Promise((k) => setTimeout(k, slow));
    if (!old && u === '/stad.json') return json({ version: 'werk' }); if (!old && u === '/stad/werk/stad.json') return json(city());
    const f = u.startsWith('/stad/werk/t/') ? path.join(BAK, u.slice(13)) : [path.join(D, u === '/' ? 'index.html' : u), path.join(ROOT, 'public', u)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': M[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1'); await new Promise((k) => srv.on('listening', k)); return { url: `http://127.0.0.1:${srv.address().port}/`, close: () => { srv.closeAllConnections?.(); srv.close(); } };
}
/** Puts pictures on one sheet of small ones. list: [{ file, label }] */
export async function sheet(list, out, vw, vh) {
  const sharp = (await import('sharp')).default, ok = list.filter((v) => fs.existsSync(v.file)), c = Math.min(ok.length, ok.length > 4 ? 3 : 2), w = Math.min(760, vw), h = Math.round(w * vh / vw), r = Math.ceil(ok.length / c), safe = (s) => s.replace(/[<>&"]/g, ' ');
  const parts = await Promise.all(ok.map(async (v, i) => ({ input: await sharp(v.file).resize(w, h).composite([{ input: Buffer.from(`<svg width="${w}" height="26"><rect width="${w}" height="26" fill="#0009"/><text x="8" y="18" font-family="sans-serif" font-size="15" fill="#fff">${safe(v.label)}</text></svg>`), left: 0, top: 0 }]).png().toBuffer(), left: i % c * w, top: Math.floor(i / c) * h })));
  await sharp({ create: { width: c * w, height: r * h, channels: 3, background: '#222' } }).composite(parts).jpeg({ quality: 86 }).toFile(out);
}
