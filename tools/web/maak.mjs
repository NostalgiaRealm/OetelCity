// Makes the folder that goes on a web server: the built game, the timetable and only the current version of the city.
//   node tools/web/maak.mjs [--uit=folder] [--stad=version] [--adres=https://…/]      (default: uitgave/oetelcity, not in Git; the version in public/stad.json; the address is for the preview of a shared link)
// Text files get a packed copy (.gz) next to them, for "gzip_static" in nginx. The city files (.ocb) are packed already.
// How it is put online: docs/online.md
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { build } from 'vite';
const opt = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, ROOT = path.resolve(import.meta.dirname, '../..'), PUB = path.join(ROOT, 'public'), UIT = path.resolve(ROOT, opt('uit', 'uitgave/oetelcity')), ADRES = opt('adres', 'https://www.nostalgiarealm.com/oetelcity/');
const version = opt('stad', JSON.parse(fs.readFileSync(path.join(PUB, 'stad.json'), 'utf8')).version), STAD = path.join(PUB, 'stad', version); if (!/^[0-9a-f]{12}$/.test(version) || !fs.existsSync(path.join(STAD, 'stad.json'))) { console.error(`city version ${version} is not there; make it with: npm run bake:stad`); process.exit(1); }
const NIET = new Set(['bake.json', 'manifest.json']); // only for building
process.env.OETEL_LOS = '1'; fs.rmSync(path.join(UIT, 'assets'), { recursive: true, force: true }); await build({ root: ROOT, logLevel: 'error', build: { outDir: UIT, emptyOutDir: false } });
fs.rmSync(path.join(UIT, 'ov'), { recursive: true, force: true }); fs.cpSync(path.join(PUB, 'ov'), path.join(UIT, 'ov'), { recursive: true }); fs.writeFileSync(path.join(UIT, 'stad.json'), `${JSON.stringify({ version })}\n`);
fs.writeFileSync(path.join(UIT, 'bronnen.txt'), `${fs.readFileSync(path.join(ROOT, 'CREDITS.md'), 'utf8')}\n\n## three.js\n\n${fs.readFileSync(path.join(ROOT, 'node_modules/three/LICENSE'), 'utf8')}`);
{ const f = path.join(UIT, 'index.html'), foto = path.join(ROOT, 'tools/web/voorbeeld.jpg'), h = fs.readFileSync(f, 'utf8'), t = h.match(/<title>(.*?)<\/title>/)[1], d = h.match(/name="description" content="(.*?)"/)[1], og = { 'og:type': 'website', 'og:url': ADRES, 'og:title': t, 'og:description': d, ...(fs.existsSync(foto) ? { 'og:image': `${ADRES}voorbeeld.jpg` } : {}) };
  if (fs.existsSync(foto)) fs.copyFileSync(foto, path.join(UIT, 'voorbeeld.jpg')); fs.writeFileSync(f, h.replace('</title>', `</title>\n<link rel="canonical" href="${ADRES}">\n${Object.entries(og).map(([k, v]) => `<meta property="${k}" content="${v}">`).join('\n')}\n<meta name="twitter:card" content="summary_large_image">`)); }
for (const v of fs.existsSync(path.join(UIT, 'stad')) ? fs.readdirSync(path.join(UIT, 'stad')) : []) if (v !== version) fs.rmSync(path.join(UIT, 'stad', v), { recursive: true });
fs.cpSync(fs.realpathSync(STAD), path.join(UIT, 'stad', version), { recursive: true, filter: (f) => !NIET.has(path.basename(f)) });
const files = fs.readdirSync(UIT, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.join(e.parentPath, e.name)); let bytes = 0, n = 0; const fout = [];
for (const f of files) {
  if (f.endsWith('.gz')) continue; const b = fs.readFileSync(f), r = path.relative(UIT, f), text = /\.(html|js|css|json|txt|svg)$/.test(f); n++; bytes += b.length;
  const open = b[0] === 31 && b[1] === 139 ? zlib.gunzipSync(b) : b; if (open.includes('/home/') || open.includes('file://')) fout.push(`${r}: a path of this computer`); if (text && /[\w.+-]+@[\w-]+\.(nl|com|org|net|eu)\b/.test(open.toString('utf8'))) fout.push(`${r}: an e-mail address`);
  if (text && b.length > 1000) fs.writeFileSync(`${f}.gz`, zlib.gzipSync(b, { level: 9 })); else fs.rmSync(`${f}.gz`, { force: true });
}
if (fout.length) { console.error(`does not belong on the web:\n${fout.slice(0, 20).join('\n')}`); process.exit(1); }
console.log(`${UIT}: city ${version}, ${n} files, ${(bytes / 1e6).toFixed(1)} MB`);
