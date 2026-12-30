// Shared places for heavy jobs, so that several people (or agents) can work on one computer: at most N bakes and N browsers at the same time.
// Locks are files with a process id in OETEL_SLOTS (default: data/raw/stad/slots). As a command: node tools/stad/slot.mjs bak|kijk <command ...>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { STAD } from './tegels.mjs';
const DIR = process.env.OETEL_SLOTS ?? path.join(STAD, 'slots'), MAX = { bak: 4, groot: 7, kijk: 4 }, NEED = { bak: 4.5, groot: 6, kijk: 4 }; // GB of free memory before a job may start; groot = tiles of a whole-city bake, so that these never hold up the small ones
const free = () => +(fs.readFileSync('/proc/meminfo', 'utf8').match(/MemAvailable:\s+(\d+)/)?.[1] ?? 0) / 1048576, held = new Set();
process.on('exit', () => { for (const f of held) try { fs.unlinkSync(f); } catch { /* gone already */ } }); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
/** Waits for a free place and returns the function that gives it back. */
export async function slot(kind) {
  if (kind === 'bak' && /[\\/]stad\.mjs$/.test(process.argv[1] ?? '')) kind = 'groot';
  fs.mkdirSync(DIR, { recursive: true }); const t = Date.now(); let told = false;
  for (;;) {
    if (free() > NEED[kind]) for (let i = 0; i < MAX[kind]; i++) {
      const f = path.join(DIR, `${kind}-${i}`);
      try { const pid = +fs.readFileSync(f, 'utf8'); let alive = true; try { process.kill(pid, 0); } catch (e) { alive = e.code === 'EPERM'; } if (!alive || (!pid && Date.now() - fs.statSync(f).mtimeMs > 5000)) fs.unlinkSync(f); } catch { /* free */ }
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); held.add(f); await new Promise((r) => setTimeout(r, 150)); if (told) console.log(`[slot] ${kind} after ${((Date.now() - t) / 1000).toFixed(0)}s`); return () => { held.delete(f); try { fs.unlinkSync(f); } catch { /* gone already */ } }; } catch { /* taken */ }
    }
    if (!told && Date.now() - t > 8000) { told = true; console.log(`[slot] waiting for a ${kind} place (free memory ${free().toFixed(1)} GB)`); }
    await new Promise((r) => setTimeout(r, 700 + Math.random() * 600));
  }
}
if (process.argv[1]?.endsWith('slot.mjs')) { if (process.argv.length < 4) { console.log('node tools/stad/slot.mjs bak|kijk <command ...>'); process.exit(1); } const [kind, ...cmd] = process.argv.slice(2), back = await slot(kind), r = spawnSync(cmd[0], cmd.slice(1), { stdio: 'inherit' }); back(); process.exit(r.status ?? 1); }
