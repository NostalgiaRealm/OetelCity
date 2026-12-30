// Bakes city tiles and photographs them: the daily tool for everybody who models a part of the city.
//   node tools/stad/kijk.mjs [--bak] [--tegel=tx,ty[;tx,ty]] [--maat=1280x720] [--kwaliteit=high|medium|low] [--blad=name] view ...
//   view  name=x,h,z,yaw,pitch            WORLD coordinates in metres (x east, z SOUTH of the Markt), h above the street, yaw 0 = north, 90 = west, -90 = east, pitch in degrees (negative = down)
//         name=x,z>x2,z2[,h[,pitch]]      stand at x,z (h metres above the street, default 1.8) and look at x2,z2; pitch default 6
//                                         h as =12 is a height above NAP, ^1.8 is above the highest surface there (on a viaduct)
//   --bak    bake the tiles of the views first (needed after every change in tools/ or data/; about 30 s). Without it only the pictures are made (about 15 s), and a view in a tile that was never baked here ends with a message.
//   --blad   also puts all views on one sheet: .werk/kijk/<name>.jpg (cheap to look at)
//   --stad=version  looks at a city made by stad.mjs (a whole one or a test city) instead of your own tiles; bakes nothing
//   --tijd=2026-12-27T19:00  the moment of the pictures (clock of the city); one view can have its own hour in its name: markt@16:50=... Without it: always day.
//   --alles  also lists the landmarks in the bake log. --tegel is for baking tiles without or besides the views.
// You see every tile that was ever baked in this working copy, so bake the neighbours once to look across a border: --tegel="1,0;0,1". Everything goes to .werk/ (not in Git): .werk/bak/<tx>_<ty>, .werk/kijk/<name>.png
// To play instead of look: tools/stad/speel.mjs. RD to world: x = RDx - 149230, z = 411175 - RDy.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT, has, key } from './tegels.mjs';
import { slot } from './slot.mjs';
import { W, build, serve, sheet } from './site.mjs';
const a = process.argv.slice(2), opt = (k, d) => a.find((v) => v.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, t0 = Date.now(), say = (...m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s]`, ...m);
const views = a.filter((v) => /^[^-][^=]*=/.test(v)).map((v) => { const k = v.indexOf('='), name = v.slice(0, k), s = v.slice(k + 1); if (!s.includes('>')) { const q = s.split(','), [x, , z, yaw, pitch] = q.map(Number); return { name, x, h: q[1], z, yaw, pitch }; } const [p, q] = s.split('>'), [x, z] = p.split(',').map(Number), r = q.split(','), [tx, tz, , pitch = 6] = r.map(Number); return { name, x, h: r[2] ?? '1.8', z, yaw: Math.atan2(x - tx, z - tz) * 180 / Math.PI, pitch }; });
for (const v of views) if (![v.x, v.z, v.yaw, v.pitch].every(Number.isFinite)) { console.error(`view ${v.name}: no place in "${a.find((q) => q.startsWith(`${v.name}=`))}"; write name=x,z>x2,z2 (a street that straten.mjs does not know gives nothing)`); process.exit(1); }
const uurVan = (n) => { const h = /@(\d\d:\d\d)$/.exec(n)?.[1], t = h ? `${opt('tijd', '2026-12-27').slice(0, 10)}T${h}` : opt('tijd'); return t ? `&dag=0&tijd=${t}` : '&dag=1'; };
const force = opt('tegel')?.split(';').map((t) => t.split(',').map(Number)) ?? []; for (const v of views) v.t = [Math.floor((v.x + 512) / 1024), Math.floor((-v.z + 512) / 1024)];
const tiles = [...new Map((views.length || force.length ? [...force, ...views.map((v) => v.t)] : [[0, 0]]).map((t) => [key(t), t])).values()], dir = (t) => path.join(W, 'bak', key(t)); for (const t of tiles) if (!has.has(key(t))) { console.error('no such tile', t.join()); process.exit(1); }
if (!opt('stad') && !a.includes('--bak')) { // pictures only: say what is missing instead of silently waiting for a bake place
  const er = (t) => fs.existsSync(path.join(dir(t), 'manifest.json')), weg = tiles.filter((t) => !er(t) && !force.some((f) => key(f) === key(t))), P = path.join(ROOT, 'public/stad'), stad = fs.existsSync(P) ? fs.readdirSync(P).filter((d) => fs.existsSync(path.join(P, d, 'stad.json'))) : [];
  if (weg.length) { for (const t of weg) console.error(`tile ${t.join()} is not baked in this working copy; needed for: ${views.filter((v) => key(v.t) === key(t)).map((v) => v.name).join(', ')}`); console.error(`Add --bak to bake it${stad.length ? `, or look at the whole city with --stad=${stad.at(-1)}` : ''}.`); process.exit(1); }
  for (const v of views) { const w = v.yaw * Math.PI / 180, t = [Math.floor((v.x - Math.sin(w) * 80 + 512) / 1024), Math.floor((-(v.z - Math.cos(w) * 80) + 512) / 1024)]; if (has.has(key(t)) && !er(t)) say(`note: ${v.name} looks into tile ${t.join()}, which is not baked here: that part stays empty`); }
}
if (!opt('stad')) await Promise.all(tiles.map(async (T) => { const B = dir(T); if (!a.includes('--bak') && fs.existsSync(path.join(B, 'manifest.json'))) return;
  fs.mkdirSync(B, { recursive: true }); const back = await slot('bak'), log = path.join(W, `bak-${key(T)}.log`), fd = fs.openSync(log, 'w'), code = await new Promise((ok) => spawn(process.execPath, ['--max-old-space-size=5000', 'tools/bake.mjs'], { cwd: ROOT, env: { ...process.env, OETEL_TILE: T.join(), OETEL_OUT: B }, stdio: ['ignore', fd, fd] }).on('exit', ok)); fs.closeSync(fd); back();
  const L = fs.readFileSync(log, 'utf8').split('\n'); for (const l of L.filter((l) => /FAILED|Error|module /i.test(l) || (a.includes('--alles') && /landmark/.test(l))).slice(0, 60)) console.log(l.slice(0, 400)); if (code) { console.error(L.slice(-14).join('\n')); process.exit(1); } say(`tile ${T.join()} baked, log in .werk/${path.basename(log)};`, L.find((l) => l.includes('triangles {'))?.replace(/^\[.*?\] /, '')); }));
if (!views.length) process.exit(0);
const back = await slot('kijk'); if (build()) say('site built'); const srv = await serve();
const { launch } = await import('../lib/browser.mjs'), b = await launch(), [vw, vh] = opt('maat', '1280x720').split('x').map(Number), O = path.join(W, 'kijk'), seen = new Set(), eigen = (v) => path.join(O, `${v.name}.${process.pid}.png`) /* two runs at the same time may use the same names */; fs.mkdirSync(O, { recursive: true }); let k = 0, bad = 0;
await Promise.all([0, 1, 2].map(async () => { while (k < views.length) { const v = views[k++], p = await b.newPage({ viewport: { width: vw, height: vh } }), note = (m) => { const s = `${v.name}: ${m.slice(0, 400)}`; if (!seen.has(m)) { seen.add(m); console.log(s); } }; p.on('pageerror', (e) => note(`page error ${e.message}`)); p.on('console', (m) => m.type() === 'error' && note(m.text()));
  try { await p.goto(`${srv.url}?fly&debug${opt('stad') ? `&stad=${opt('stad')}` : ''}&quality=${opt('kwaliteit', 'high')}${uurVan(v.name)}&scale=fixed&view=${v.x},${encodeURIComponent(v.h)},${v.z},${v.yaw},${v.pitch}`); await p.waitForFunction(() => window.engine?.frames > 5 && engine.world.settled(), null, { timeout: 90000 }); await p.waitForTimeout(300); await p.screenshot({ path: eigen(v) }); } catch (e) { bad++; note(`no picture: ${e.message.split('\n')[0]}`); } await p.close(); } }));
await b.close(); srv.close(); back(); const klaar = () => { for (const v of views) if (fs.existsSync(eigen(v))) fs.renameSync(eigen(v), path.join(O, `${v.name}.png`)); };
if (opt('blad')) { const f = path.join(O, `${opt('blad')}.jpg`); await sheet(views.map((v) => ({ file: eigen(v), label: `${v.name}  ${v.x},${v.z}` })), f, vw, vh); klaar(); say('sheet', f); }
else klaar(), say('pictures in', O, views.map((v) => `${v.name}.png`).join(' ')); process.exit(bad ? 2 : 0);
