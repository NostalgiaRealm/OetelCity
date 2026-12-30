// Goes to every landmark on the map as a player does (teleport, on foot) and tells how he stands there: is there room behind him for the camera, does he see the thing he came for?
//   node tools/stad/aankomst.mjs [--stad=version] [--n=all] [--met=car|bicycle|...] [--foto=id,id,... or --foto=30 for that many spread over the list] [--uit=file.json] [--blad=name of the sheet]
//   --plek=x,z,lx,lz;x,z,lx,lz;...   pictures of viewpoints of your own: stands near x,z and looks at lx,lz (for VAN in src/game/kaart/zoek.js)
//   blocked = the camera hangs above the head because there is a wall behind it; sees = the first wall towards the landmark belongs to it, and the camera looks that way
// Every place in the city comes from public/stad/<version>/; the game itself is built from this working copy.
import fs from 'node:fs'; import path from 'node:path';
import { ROOT } from './tegels.mjs'; import { slot } from './slot.mjs'; import { build, serve, sheet, KIJK } from './site.mjs'; import { launch } from '../lib/browser.mjs';
const opt = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, V = opt('stad', JSON.parse(fs.readFileSync(path.join(ROOT, 'public/stad.json'))).version), met = opt('met', '');
const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/stad', V, 'stad.json'))).landmarks, N = +opt('n', all.length), some = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / N)) === 0), f = opt('foto', ''), T0 = Date.now();
const shots = new Set(!f ? [] : /^\d+$/.test(f) ? some.filter((_, i) => i % Math.max(1, Math.floor(some.length / +f)) === 0).map((l) => l.id) : f.split(',')), own = opt('plek', '').split(';').filter(Boolean).map((s, i) => { const [vx, vz, x, z] = s.split(',').map(Number); return { id: `plek${i}`, name: s, kind: 'gebouw', x, z, vx, vz }; }), list = own.length ? own : /^\d*$/.test(f) ? some : all.filter((l) => shots.has(l.id)); for (const o of own) shots.add(o.id);
list.sort((a, b) => Math.round(a.x / 1024) - Math.round(b.x / 1024) || a.z - b.z); // neighbours after each other: less to load
const back = await slot('kijk'); build(); const srv = await serve(), out = [], pics = [], P = Math.min(3, Math.ceil(list.length / 6)); fs.mkdirSync(KIJK, { recursive: true });
await Promise.all(Array.from({ length: P }, async (_, k) => {
  const part = list.slice(Math.floor(list.length * k / P), Math.floor(list.length * (k + 1) / P)), b = await launch(), p = await b.newPage({ viewport: shots.size ? { width: 960, height: 540 } : { width: 320, height: 180 } }); p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await p.goto(`${srv.url}?debug&dag=1&scale=fixed&quality=${shots.size ? 'high' : 'low'}&stad=${V}`); await p.waitForFunction(() => window.engine?.frames > 5, null, { timeout: 60000 }); if (met) await p.evaluate((t) => engine.modules.find((m) => m.name === 'player').summon(t), met);
  for (const l of part) {
    const r = await p.evaluate(async ({ l, foto }) => {
      const g = engine.modules.find((m) => m.name === 'player'), q = engine.query, nap = (ms) => new Promise((ok) => setTimeout(ok, ms)), t = performance.now(); let spike = 0; if (!g.teleport(l.vx ?? l.x, l.vz ?? l.z, undefined, l)) return { fout: 'outside the city' };
      while (g.tp && performance.now() - t < 20000) await nap(10); if (g.tp) return { fout: 'not loaded' }; if (foto) { while (g.veil && performance.now() - t < 20000) await nap(50); await nap(900); } const n = engine.frames; while (engine.frames < n + 3) await nap(5);
      const c = engine.camera.position, dx = l.x - g.x, dz = l.z - g.z, d = Math.hypot(dx, dz), eye = g.y + 1.45, a = q.raycast(g.x, g.z, l.x, l.z, 1, eye) * d, e = q.raycast(l.x, l.z, g.x, g.z, 1, eye) * d, yaw = Math.atan2(g.x - c.x, c.z - g.z), off = Math.abs(Math.atan2(Math.sin(yaw - Math.atan2(dx, -dz)), Math.cos(yaw - Math.atan2(dx, -dz)))) * 180 / Math.PI;
      return { x: +g.x.toFixed(1), z: +g.z.toFixed(1), h: +g.h.toFixed(2), d: +d.toFixed(1), wall: +a.toFixed(1), between: +Math.max(0, a >= d - .01 ? 0 : d - a - e).toFixed(1), off: Math.round(off), back: +Math.hypot(c.x - g.x, c.z - g.z).toFixed(1), roof: q.roof(g.x, g.z, g.y) < g.y + 6, ms: Math.round(g.zoektijd ?? 0) };
    }, { l, foto: shots.has(l.id) });
    const v = met === 'car' ? 7.5 : met ? 4.8 : 4.6; Object.assign(r, { id: l.id, name: l.name, kind: l.kind, blocked: r.back < v * .5, sees: r.between < 4 && r.off < 40 && r.d > 2 }); out.push(r);
    if (shots.has(l.id)) { const file = path.join(KIJK, `aankomst-${l.id}.png`); await p.screenshot({ path: file }); pics.push({ file, label: `${l.name} (${l.id}) ${r.d} m${r.blocked ? ' BLOCKED' : ''}` }); }
  }
  await b.close();
})); srv.close(); back?.();
const bad = out.filter((r) => r.fout), ok = out.filter((r) => !r.fout), art = ok.filter((r) => r.kind === 'kunst'), rest = ok.filter((r) => r.kind !== 'kunst'), pc = (l, t) => `${l.filter(t).length} of ${l.length}`;
console.log(`${ok.length} places in ${((Date.now() - T0) / 1000).toFixed(0)} s | camera blocked: ${pc(ok, (r) => r.blocked)} | sees it: buildings and bridges ${pc(rest, (r) => r.sees)}, works of art ${pc(art, (r) => r.sees)} | below a roof ${ok.filter((r) => r.roof).length} | longest search ${Math.max(...ok.map((r) => r.ms))} ms${bad.length ? ` | FAILED ${bad.map((r) => `${r.id} ${r.fout}`).join(', ')}` : ''}`);
for (const r of ok.filter((r) => r.blocked).slice(0, 12)) console.log(`  blocked: ${r.name} (${r.id}) at ${r.x},${r.z}`); if (opt('uit')) fs.writeFileSync(opt('uit'), JSON.stringify(out)); if (pics.length) { const s = path.join(KIJK, `${opt('blad', 'aankomst')}.jpg`); await sheet(pics.sort((a, b) => a.label.localeCompare(b.label)), s, 960, 540); console.log(s); }
process.exit(0);
