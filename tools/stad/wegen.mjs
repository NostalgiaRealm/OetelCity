// Walks EVERY way of the network (roads, cycle paths, footpaths) in both directions over a baked city, with the height functions of the game itself, and lists where a car, a bicycle or a
// walker cannot go on: steps above 0.35 m, falls, water or a wall across the way, and height differences on the border of two tiles.
//   node tools/stad/wegen.mjs [--map=public/stad/<version>/t] [--soort=auto|fiets|voet] [--n=20] [--uit=file.json] [tx,ty ...]
// Cars in steps of 1 m (middle of the road and 0.8 m beside it), the rest in steps of 0.5 m. Without tiles: all of them, four processes side by side (about a minute). Places less than 9 m apart count as one.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { decode } from '../../src/world/codec.js'; import { WorldQuery, WALL, NET } from '../../src/world/query.js'; import { pack } from '../../src/world/net.js'; import { TILE, tileKey, chunkI, chunkJ } from '../../src/world/heights.js';
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), map = path.resolve(opt.map ?? '.werk/bak'), max = +(opt.n ?? 20), want = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const KINDS = [['house', WALL.BUILDING], ['quay', WALL.QUAY], ['fence', WALL.FENCE]];
const HALF = TILE / 2, dir = (tx, ty) => path.join(map, `${tx}_${ty}`), has = (tx, ty) => fs.existsSync(path.join(dir(tx, ty), 'core.ocb')), rd = (f) => decode(new Uint8Array(zlib.gunzipSync(fs.readFileSync(f)))), t0 = Date.now(), NAME = { auto: 'cars', fiets: 'cycle', voet: 'foot' };
const T = want.length ? want : fs.readdirSync(map).filter((f) => /^-?\d+_-?\d+$/.test(f) && has(...f.split('_'))).map((f) => f.replace('_', ','));

function tile(tx, ty) {
  const q = new WorldQuery(), out = [], m = { auto: 0, fiets: 0, voet: 0 }, x0 = tx * TILE, z0 = -ty * TILE;
  const core = (a, b, net) => { const c = rd(path.join(dir(a, b), 'core.ocb')), X = a * TILE, Z = -b * TILE; q.setTile({ id: tileKey(a, b), tx: a, ty: b, x: X, z: Z, hgt: Float32Array.from(c.streams.hgt, (v) => v / 256), street: c.streams.street, level: c.streams.level, streets: c.meta.streets, levels: c.meta.levels, places: null, net: net ? pack(net.net, X, Z, []) : null }, true); };
  const chunk = (a, b, i, j) => { const f = path.join(dir(a, b), 'c', `${i}_${j}.ocb`); if (!fs.existsSync(f)) return; const c = rd(f), X = a * TILE, Z = -b * TILE; c.meta.i = chunkI(X - HALF + 64) + i; c.meta.j = chunkJ(Z + HALF - 64) + j; c.meta.props = []; c.meta.pois = []; q.addChunk(c); };
  core(tx, ty, rd(path.join(dir(tx, ty), 'places.ocb')).meta); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) chunk(tx, ty, i, j);
  for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && has(tx + a, ty + b)) { core(tx + a, ty + b); for (let j = b < 0 ? 7 : 0; j <= (b > 0 ? 0 : 7); j++) for (let i = a < 0 ? 7 : 0; i <= (a > 0 ? 0 : 7); i++) chunk(tx + a, ty + b, i, j); }
  const note = (g, kind, x, z, size, e, was, is) => { const f = out.find((o) => o.g === g && o.kind === kind && Math.hypot(o.x - x, o.z - z) < 9); if (f) { f.n++; if (size > f.size) Object.assign(f, { x, z, size, was, is }); } else out.push({ g, kind, x: +x.toFixed(1), z: +z.toFixed(1), size: +size.toFixed(2), name: e.name ?? '', way: e.kind, n: 1, was, is, t: `${tx},${ty}` }); };
  const on = () => `${q.id}${q.deck ? 'd' : ''}`; // surface under the feet, d = on a deck
  for (const e of q.net.edges(7)) {
    const car = !!(e.flags & NET.CAR), g = car ? 'auto' : e.flags & NET.CYCLE ? 'fiets' : 'voet', steps = !!(e.flags & NET.STEPS), st = car ? 1 : .5, lim = steps ? .6 : .35; if (opt.soort && opt.soort !== g) continue; m[g] += e.len;
    for (const back of [false, true]) {
      const P = back ? [...e.pts].reverse() : e.pts, A = back ? e.b : e.a, B = back ? e.a : e.b; let [x, z, h0] = P[0], y0 = h0 ?? A.y; if (!q.isLoaded(x, z)) continue; let y = y0 === y0 ? q.groundHeight(x, z, y0 + .3) : q.groundHeight(x, z), was = on(), lost = false;
      for (let i = 1; i < P.length && !lost; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l = Math.hypot(dx, dz), k1 = Math.max(1, Math.ceil(l / st)); for (let k = 1; k <= k1; k++) {
        const X = P[i - 1][0] + dx * k / k1, Z = P[i - 1][1] + dz * k / k1; if (!q.isLoaded(X, Z)) { lost = true; break; } const h = q.groundHeight(X, Z, y), is = on(), wet = q.id === 9, s = h - y;
        if (wet) note(g, 'water', X, Z, 1, e, was, is); else if (Math.abs(s) > lim) note(g, s < -1.2 ? 'fall' : 'step', X, Z, Math.abs(s), e, was, is);
        if (l > .01 && !wet) { const w = car && e.width > 2.4 ? .8 : 0, ux = -dz / l * w, uz = dx / l * w; for (const o of w ? [0, 1, -1] : [0]) for (const [w, k] of KINDS) if (q.raycast(x + ux * o, z + uz * o, X + ux * o, Z + uz * o, k, y + .9, h + .9) < 1) note(g, `${w}${o ? ' beside' : ''}`, X, Z, 1, e, was, is); }
        x = X; z = Z; y = h; was = is; } }
      if (!lost && B.y === B.y && Math.abs(y - B.y) > 1) note(g, 'level', x, z, Math.abs(y - B.y), e, was, '');
      // on the border the way goes on in the next tile: the same ground there?
      if (!lost && P.length > 1 && (Math.abs(Math.abs(x - x0) - HALF) < .02 || Math.abs(Math.abs(z - z0) - HALF) < .02)) { const [ax, az] = P.at(-2), l = Math.hypot(x - ax, z - az) || 1, X = x + (x - ax) / l * .3, Z = z + (z - az) / l * .3; if (q.isLoaded(X, Z)) { const h = q.groundHeight(X, Z, y), s = Math.abs(h - y); if (s > .35) note(g, 'border', x, z, s, e, was, on()); } }
    }
  }
  return { out, m };
}

if (process.send || T.length < 4 || opt.een) { const all = []; for (const t of T) { const [tx, ty] = t.split(',').map(Number), r = tile(tx, ty); if (process.send) process.send(r); else all.push(r); } if (!process.send) report(all); }
else { const all = [], q = [...T].sort(() => .5 - Math.random()), parts = [[], [], [], []]; q.forEach((t, i) => parts[i % 4].push(t));
  await Promise.all(parts.map((p) => new Promise((ok, no) => { const c = spawn(process.execPath, ['--max-old-space-size=3000', fileURLToPath(import.meta.url), ...process.argv.slice(2).filter((a) => a.startsWith('--')), ...p], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); c.on('message', (r) => all.push(r)); c.on('exit', (e) => e ? no(new Error(`exit ${e}`)) : ok()); }))); report(all); }
function report(all) {
  const L = all.flatMap((r) => r.out), km = { auto: 0, fiets: 0, voet: 0 }; for (const r of all) for (const g in km) km[g] += r.m[g] / 1000; if (opt.uit) fs.writeFileSync(opt.uit, JSON.stringify(L));
  for (const g of ['auto', 'fiets', 'voet']) { const l = L.filter((e) => e.g === g), k = {}; for (const e of l) k[e.kind] = (k[e.kind] ?? 0) + 1; if (!km[g]) continue; console.log(`${NAME[g]}: ${km[g].toFixed(0)} km, ${l.length} places: ${Object.entries(k).sort((a, b) => b[1] - a[1]).map((a) => a.join(' ')).join(', ')}`);
    for (const e of l.filter((e) => !e.kind.endsWith('beside')).sort((a, b) => b.size - a.size).slice(0, max)) console.log(`   ${e.kind} ${e.size} at ${e.x},${e.z} (${e.n}) ${e.way} ${e.name} ${e.was}>${e.is} [${e.t}]`); }
  console.log(`${all.length} tiles, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
