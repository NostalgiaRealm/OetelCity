// Values that two neighbouring tiles must agree on: ground heights on their border, the colour of a field that lies in both, the level of a canal.
// A tile that is baked on its own uses what it measures itself. For the city, stad.mjs lets every tile first write down its own values (OETEL_SAMEN=schrijf:<file>; the bake
// stops at samenKlaar()), takes the weighted mean of everything with the same name and key, and then bakes the tiles with the result (OETEL_SAMEN=lees:<file>).
//   const level = samen('water', bodyId, measured, samples);   key: something that is the same in both tiles (a register id, WORLD coordinates); value: a number or a list of numbers.
// Call it before samenKlaar() in tools/bake.mjs, only for things that lie on or across the border, and use the value it returns.
import fs from 'node:fs';
const [, mode, file] = (process.env.OETEL_SAMEN ?? '').match(/^(schrijf|lees):(.+)$/) ?? [], table = mode === 'lees' ? JSON.parse(fs.readFileSync(file, 'utf8')) : null, own = {};
export function samen(name, key, value, weight = 1) { if (mode === 'schrijf') { (own[name] ??= {})[key] = [value, weight]; return value; } return table?.[name]?.[key] ?? value; }
/** The same for something that runs on through many tiles, such as the water between two weirs: keys = everything with which it touches or crosses a border (register ids).
 *  All tiles that are linked by such keys, also by way of other tiles, get one number: the weighted median. No keys: it stays inside this tile and keeps its own value.
 *  The value may also be an object (the style numbers of a row of houses): then all get the one with the greatest weight, so give the number of houses or metres a tile sees of it. */
export function samenGroep(name, keys, value, weight = 1) { if (!keys.length) return value; if (mode === 'schrijf') { ((own[`#${name}`] ??= {}).l ??= []).push([keys, value, weight]); return value; } return table?.[`#${name}`]?.[keys[0]] ?? value; }
export function samenKlaar() { if (mode === 'schrijf') { fs.writeFileSync(file, JSON.stringify(own)); process.exit(0); } }
/** Weighted means of what the tiles wrote: [{key of the tile: {name: {key: [value, weight]}}}] => per tile only the keys that another tile has too. */
export function samenvoegen(parts) {
  const T = new Map(); for (const p of Object.values(parts)) for (const [n, l] of Object.entries(p)) if (n[0] !== '#') for (const [k, [v, w]] of Object.entries(l)) { const q = `${n}|${k}`; let e = T.get(q); if (!e) T.set(q, e = { n: 0, w: 0, s: null }); e.n++; if (v == null || !(w > 0)) continue; e.w += w; const a = Array.isArray(v) ? v : [v]; e.list = Array.isArray(v); e.s ??= a.map(() => 0); a.forEach((x, i) => { e.s[i] += x * w; }); }
  // groups: everything that is linked by a shared key gets one value
  const up = new Map(), root = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; }, G = new Map(), val = new Map(), groups = Object.values(parts).flatMap((p) => Object.entries(p).filter(([n]) => n[0] === '#').flatMap(([n, l]) => l.l.map((e) => [n, ...e])));
  for (const [n, ks] of groups) ks.forEach((k, i) => { const q = `${n}|${k}`; if (!up.has(q)) up.set(q, q); if (i) up.set(root(q), root(`${n}|${ks[0]}`)); });
  for (const [n, ks, v, w] of groups) if (v != null && w > 0) { const k = root(`${n}|${ks[0]}`); G.set(k, [...G.get(k) ?? [], [v, w]]); }
  for (const [k, l] of G) { if (typeof l[0][0] === 'object') { val.set(k, l.map((e) => [e[1], JSON.stringify(e[0]), e[0]]).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1))[0][2]); continue; }
    l.sort((a, b) => a[0] - b[0]); let t = l.reduce((a, e) => a + e[1], 0) / 2; for (const [v, w] of l) if ((t -= w) <= 0) { val.set(k, v); break; } }
  const grp = (n, l) => Object.fromEntries(l.l.flatMap(([ks]) => { const v = val.get(root(`${n}|${ks[0]}`)); return v === undefined ? [] : ks.map((k) => [k, v]); }));
  const r = (e) => { const m = e.s.map((x) => Math.round(x / e.w * 256) / 256); return e.list ? m : m[0]; };
  return Object.fromEntries(Object.entries(parts).map(([t, p]) => [t, Object.fromEntries(Object.entries(p).map(([n, l]) => [n, n[0] === '#' ? grp(n, l) : Object.fromEntries(Object.keys(l).filter((k) => { const e = T.get(`${n}|${k}`); return e.n > 1 && e.w > 0; }).map((k) => [k, r(T.get(`${n}|${k}`))]))]))]));
}
