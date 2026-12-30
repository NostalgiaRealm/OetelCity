// Plays the game in a headless browser with REAL key presses, on every tile baked in .werk/bak: for checking that you can move. Uses a browser slot.
//   node tools/stad/speel.mjs [--oud] [--stad=version] [--kwaliteit=high|medium|low] [--maat=960x540] [--traag=ms] [--blad=name] [--plek=x,z,heading] [--tijd=2026-12-27T19:00, without it always day] step ...
//   steps:  KeyW:3            hold a key for 3 s (codes: KeyW KeyA KeyS KeyD ShiftLeft Space KeyE ... ); KeyW+ShiftLeft:3 holds two
//           car | bicycle | scooter | fatbike | boat | walk      get in / out (as the number keys do)
//           at:x,z[,heading[,y]]             put the player (or his vehicle) there; heading in degrees, y = height or 'top' (default the street, also below a viaduct)
//           go:x,z[,y]                       teleport, as from the map
//           rit:x,z[,km/h]                   rides in a straight line through everything to x,z (default 100 km/h) and tells whether the city was there in time
//                                        (notLoaded must be 0; holes = frames with plain country instead of buildings somewhere within 300 m)
//           foto:name        picture in .werk/kijk/<name>.png
//           wait:2           seconds
//           net:uit | net:aan | net:nieuw    no city files any more (phone without connection) / back to normal / a new version has replaced this one
//           js:expression    evaluate in the page (engine, player); prints the result
//   After every step one line: place, height, surface, speed, tiles and chunks loaded, frames per step. --oud = the old single square of public/world/, --traag = every file this much later (bad network)
import path from 'node:path';
import fs from 'node:fs';
import { slot } from './slot.mjs';
import { build, serve, sheet, KIJK } from './site.mjs';
const a = process.argv.slice(2), opt = (k, d) => a.find((v) => v.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, steps = a.filter((v) => !v.startsWith('--')), [vw, vh] = opt('maat', '960x540').split('x').map(Number), pics = [];
const back = await slot('kijk'); build(); const srv = await serve({ slow: +opt('traag', 0), old: a.includes('--oud') }), { launch } = await import('../lib/browser.mjs'), b = await launch(), p = await b.newPage({ viewport: { width: vw, height: vh } }), t0 = Date.now(), seen = new Set(); fs.mkdirSync(KIJK, { recursive: true });
p.on('pageerror', (e) => { if (!seen.has(e.message)) { seen.add(e.message); console.log('PAGE ERROR', e.message, (e.stack ?? '').split('\n')[1] ?? ''); } }); p.on('console', (m) => { const t = m.text().slice(0, 300); if (['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall|favicon/.test(t) && !seen.has(t)) { seen.add(t); console.log(m.type(), t); } });
const state = () => p.evaluate(() => { const g = engine.modules.find((m) => m.name === 'player'), q = engine.query, s = engine.world.stats(); return `${g.vehicle?.type ?? 'walk'} x ${g.x.toFixed(1)} z ${g.z.toFixed(1)} y ${g.y.toFixed(2)} ${q.surfaceAt(g.x, g.z, g.y).name}${q.isLoaded(g.x, g.z) ? '' : ' NOT LOADED'} v ${g.speed.toFixed(1)} "${q.streetName(g.x, g.z)}" tiles ${s.tiles} chunks ${s.chunks} far ${s.far} ver ${s.ver} waiting ${s.pending + s.open} frames ${engine.frames}${g.message ? ` [${g.message}]` : ''}`; });
let bad = 0;
try {
  const q = new URLSearchParams({ debug: '', quality: opt('kwaliteit', 'high'), scale: 'fixed' }); if (opt('stad')) q.set('stad', opt('stad')); if (opt('plek')) q.set('plek', opt('plek')); if (opt('tijd')) { q.set('dag', '0'); q.set('tijd', opt('tijd')); } else q.set('dag', '1');
  await p.goto(`${srv.url}?${q}`); await p.waitForFunction(() => window.engine?.frames > 5, null, { timeout: 90000 }); console.log(`start ${((Date.now() - t0) / 1000).toFixed(1)} s:`, await state());
  for (const s of steps) {
    const [k, ...r] = s.split(':'), v = r.join(':'); let more = '';
    if (/^[A-Z]/.test(k)) { const keys = k.split('+'); for (const c of keys) await p.keyboard.down(c); await p.waitForTimeout(+(v || 1) * 1000); for (const c of keys) await p.keyboard.up(c); }
    else if (k === 'wait') await p.waitForTimeout(+v * 1000);
    else if (k === 'foto') { const f = path.join(KIJK, `${v}.png`); await p.waitForTimeout(150); await p.screenshot({ path: f }); pics.push({ file: f, label: v }); continue; }
    else if (k === 'js') more = JSON.stringify(await p.evaluate((c) => { const player = engine.modules.find((m) => m.name === 'player'); return new Function('player', 'engine', `return (${c})`)(player, engine); }, v));
    else if (k === 'net') { await p.unrouteAll(); if (v !== 'aan') await p.route('**/*.{ocb,json,webp}', (r) => { const u = new URL(r.request().url()); if (v === 'uit') return r.abort(); // nieuw:
      if (u.pathname === '/stad.json') return r.fulfill({ json: { version: 'nieuw' } }); if (u.pathname.startsWith('/stad/nieuw/')) return r.continue({ url: u.href.replace('/nieuw/', '/werk/') }); return r.fulfill({ status: 404, body: '' }); }); }
    else if (k === 'rit') { const [x, z, kmh = 100] = v.split(',').map(Number); more = JSON.stringify(await p.evaluate(([x, z, kmh]) => new Promise((ok) => {
      const g = engine.modules.find((m) => m.name === 'player'), q = engine.query, w = engine.world, r = { seconds: 0, frames: 0, notLoaded: 0, leastAhead: 999, slowest: kmh, holes: 0, longestFrame: 0, over25ms: 0 }; let last = performance.now(), px = g.x, pz = g.z; g.vehicle = null; // own position: the walls push the player aside
      const h = Math.atan2(x - px, pz - z), m = { name: 'rit', fixedUpdate(dt) { if (m.done) return; const left = Math.hypot(x - px, z - pz), a = q.loadedAhead(px, pz, h, 130), v = Math.min(kmh / 3.6, a / 2.4); if (left < 3) { m.done = true; ok(r); return; } r.leastAhead = Math.min(r.leastAhead, a); r.slowest = Math.min(r.slowest, Math.round(v * 3.6)); g.px = px; g.pz = pz; g.x = px += Math.sin(h) * v * dt; g.z = pz -= Math.cos(h) * v * dt; g.h = g.ph = g.camYaw = h; g.y = q.groundHeight(g.x, g.z); g.speed = 0; r.seconds += dt; if (!q.isLoaded(g.x, g.z)) r.notLoaded++; },
        update() { if (m.done) return; const t = performance.now(), d = t - last; last = t; if (r.frames++ > 2) { r.longestFrame = Math.max(r.longestFrame, Math.round(d)); if (d > 25) r.over25ms++; } let hole = false; w._each(w.focus, Math.min(300, w.R.far), (i, j) => { const T = w.tiles.get(w.tileOf(i, j)); if (!T || (T.show === 'none' && !T.mask[(j & 7) * 8 + (i & 7)])) hole = true; }); if (hole) r.holes++; } }; engine.register(m);
    }), [x, z, kmh])); }
    else if (k === 'at' || k === 'go') { const [x, z, h, y] = v.split(',').map((n) => n === 'top' ? 1e4 : n === '' ? undefined : +n); await p.evaluate(([k, x, z, h, y]) => { const g = engine.modules.find((m) => m.name === 'player'); y ??= undefined; if (k === 'go') { g.teleport(x, z, h ?? undefined); return; } if (g.vehicle) { Object.assign(g.vehicle, { x, z, y, h: (h || 0) * Math.PI / 180, speed: 0 }); g.enter(g.vehicle); } else g.place(x, z, (h || 0) * Math.PI / 180, y); g.camReady = false; }, [k, x, z, h, y]); const t = Date.now(); await p.waitForFunction(() => { const g = engine.modules.find((m) => m.name === 'player'); return !g.tp && !g.veil; }, null, { timeout: 60000 }); if (k === 'go') more = `${Date.now() - t} ms`; await p.waitForTimeout(300); }
    else await p.evaluate((k) => { const g = engine.modules.find((m) => m.name === 'player'); if (k === 'walk') g.exit(); else g.summon(k); }, k);
    console.log(`${s.slice(0, 60)}:`, more, await state());
  }
} catch (e) { bad = 1; console.log('FAILED', e.message.split('\n')[0]); try { console.log(await state()); } catch { /* page is gone */ } }
await b.close(); srv.close(); back(); if (opt('blad') && pics.length) { const f = path.join(KIJK, `${opt('blad')}.jpg`); await sheet(pics, f, vw, vh); console.log('sheet', f); } process.exit(bad);
