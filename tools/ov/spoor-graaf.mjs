// Writes public/ov/spoor.json, the track graph of the city, from the ProRail data in data/raw/stad (fetch: tools/stad/haal.mjs and tools/ov/spoor-data.mjs).
//   node tools/ov/spoor-graaf.mjs
// Format and use: tools/ov/spoor-route.mjs. Building: tools/lib/spoor/graaf.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { bouwGraaf, STATIONS } from '../lib/spoor/graaf.mjs';
import { oudSpoor } from '../lib/spoor/register.mjs';
import { ROOT } from '../stad/tegels.mjs';
const G = bouwGraaf(), r = (v, n) => +v.toFixed(n), kind = (n) => n.e.length === 1 ? 0 : n.e.length === 3 ? 1 : 2, turn = (h) => ((h % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
const out = {
  about: 'Railway tracks of \'s-Hertogenbosch as a graph. Source: ProRail open data (design geometry, switches, speeds, platforms, signals, level crossings) and AHN for the platform heights. Format: tools/ov/spoor-route.mjs', made: new Date().toISOString().slice(0, 10), stations: STATIONS,
  nodes: G.nodes.map((n) => ({ x: r(n.x, 3), y: r(n.y, 3), z: r(n.z, 3), k: kind(n), go: n.go.map(([a, b]) => [a, b]) })),
  edges: G.edges.map((e) => ({ a: e.a, b: e.b, L: r(e.L, 3), n: e.n.map((s) => s.split('_')[1]).join(' ') || 'main', dir: e.dir, el: e.el, ms: e.ms.map(([s, v]) => [r(s, 1), v]), h: e.h.map(([s, x, z, h, L, k0, k1]) => [r(s, 3), r(x, 3), r(z, 3), r(turn(h), 7), r(L, 3), r(k0, 9), r(k1, 9)]), v: e.v.map(([s, y, a, b, L]) => [r(s, 3), r(y, 4), r(a, 7), r(b, 7), r(L, 3)]), ...(e.c.length ? { c: e.c.map((c) => c.map((v, i) => r(v, i < 2 ? 3 : 1))) } : {}) })),
  platforms: G.platforms, crossings: G.crossings, signals: G.signals, lines: G.lines, sidings: G.sidings,
};
const row = (v) => Array.isArray(v) ? `[\n${v.map((q) => JSON.stringify(q)).join(',\n')}\n]` : JSON.stringify(v), f = path.join(ROOT, 'public/ov/spoor.json'); fs.mkdirSync(path.dirname(f), { recursive: true });
fs.writeFileSync(f, `{\n${Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${row(v)}`).join(',\n')}\n}\n`);
const oud = oudSpoor(G); fs.writeFileSync(path.join(ROOT, 'tools/lib/spoor/oud.json'), `[\n${oud.map((e) => JSON.stringify(e)).join(',\n')}\n]\n`); // only the bake draws these
console.log(`longer than ProRail's geometry: ${JSON.stringify(G.langer)}; old tracks: ${oud.map((e) => `${e.L} m`).join(', ')}`);
console.log(`${G.edges.length} tracks, ${G.nodes.length} nodes, ${(G.edges.reduce((s, e) => s + e.L, 0) / 1000).toFixed(1)} km, ${G.platforms.length} platform tracks, ${(fs.statSync(f).size / 1024).toFixed(0)} kB -> ${f}`);
