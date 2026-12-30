// Quick check before a delivery (about a second): do all sources load, are landmark ids unique, are the style files valid JSON, is nothing big or raw in Git?
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT } from './tegels.mjs';
let bad = 0; const no = (...a) => { bad++; console.error('CHECK', ...a); }, list = (d, x) => fs.existsSync(path.join(ROOT, d)) ? fs.readdirSync(path.join(ROOT, d), { recursive: true }).filter((f) => f.endsWith(x)).map((f) => path.join(d, f)) : [];
const js = [...list('tools', '.mjs'), ...list('src', '.js')], bits = Array.from({ length: 8 }, (_, k) => js.filter((_, i) => i % 8 === k)); // syntax of every file
await Promise.all(bits.map(async (l) => { for (const f of l) { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); if (/^<{7} |^>{7} /m.test(s)) no('merge marks in', f); } }));
const r = spawnSync(process.execPath, ['--input-type=module', '-e', `import fs from 'node:fs'; import { SourceTextModule } from 'node:vm'; for (const f of JSON.parse(fs.readFileSync(0, 'utf8'))) try { new SourceTextModule(fs.readFileSync(f, 'utf8').replace(/^#!.*/, ''), { identifier: f }); } catch (e) { console.log(f + ': ' + e.message); }`], { cwd: ROOT, input: JSON.stringify(js), encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '--experimental-vm-modules --no-warnings' } }); for (const l of r.stdout.split('\n').filter(Boolean)) no('syntax', l); if (r.status) no(r.stderr.slice(0, 400));
const err = console.error; console.error = (...a) => { no(...a); }; const { LANDMARKS } = await import('../lib/landmarks.mjs'); await import('../lib/modules.mjs'); await import('../../src/world/format.js'); console.error = err;
const ids = new Map(); for (const l of LANDMARKS) { if (ids.has(l.id)) no('landmark id twice', l.id, l.file, ids.get(l.id)); ids.set(l.id, l.file ?? 'centre'); if (!l.bag && !l.at) no('landmark without place', l.id); }
for (const f of [...list('data/stijl', '.json'), ...list('data/facades', '.json')]) try { JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { no('JSON', f, e.message); }
for (const l of spawnSync('git', ['ls-files', '-s', '--', '.'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n')) { const f = l.split('\t')[1]; if (!f || f.startsWith('public/world/')) continue; try { const n = fs.statSync(path.join(ROOT, f)).size; if (n > 4e6) no('too big for Git', f, (n / 1e6).toFixed(1), 'MB'); } catch { /* deleted */ } if (/^(data\/raw|\.werk|public\/stad\/)/.test(f)) no('does not belong in Git', f); }
if (bad) process.exit(1); console.log(`check fine: ${js.length} sources, ${LANDMARKS.length} landmarks`);
