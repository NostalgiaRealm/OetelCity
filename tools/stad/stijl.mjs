// What does the facade maker think of a building? node tools/stad/stijl.mjs x,z | 0796100000123456 | "Straat 12"  (world metres, a BAG number or an address)
//   --lijst=tx,ty   the blocks of a tile per street: type, year, homes, width, storeys, matched rules       --controle   checks all style files for unknown words and register numbers that do not exist
import fs from 'node:fs';
import path from 'node:path';
const a = process.argv.slice(2), opt = Object.fromEntries(a.filter((v) => v.startsWith('--')).map((v) => { const [k, w] = v.slice(2).split('='); return [k, w ?? true]; })), vraag = a.find((v) => !v.startsWith('--')), T = 'data/raw/stad/t';
if (!vraag && !opt.lijst && !opt.controle) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 2).join('\n').replace(/^\/\/ ?/gm, '')); process.exit(); }
if (opt.controle) { const { leesStijlen } = await import('../lib/gevel/stijlen.mjs'); const { regels, fouten } = leesStijlen(new URL('../../data/stijl/', import.meta.url));
  // register numbers that no building of the city has: such a rule never does anything
  const pand = new Set(); for (const d of fs.readdirSync(T)) { const f = path.join(T, d, '3dbag/pand.json'); if (fs.existsSync(f)) for (const m of fs.readFileSync(f, 'latin1').matchAll(/Pand\.(\d{16})/g)) pand.add(m[1]); } if (pand.size) for (const r of regels) for (const p of r.waar.pand ?? []) if (!pand.has(String(p))) fouten.push(`${r.bron}: there is no building ${p} in the city`);
  console.log(`${regels.length} rules`, fouten.length ? `, ${fouten.length} remarks:\n` + fouten.join('\n') : ', no remarks'); if (!vraag && !opt.lijst) process.exit(fouten.length ? 1 : 0); }
let tegel = opt.lijst, zoek = null; const punt = /^-?[\d.]+,-?[\d.]+$/.test(vraag ?? '') ? vraag.split(',').map(Number) : null;
if (punt) tegel = `${Math.floor((punt[0] + 512) / 1024)},${Math.floor((-punt[1] + 512) / 1024)}`;
else if (vraag) { const m = /^(.+?)\s+(\d+)\s*(\w*)$/.exec(vraag); for (const d of fs.readdirSync(T)) { const f = path.join(T, d, 'bag/adressen.json'); if (!fs.existsSync(f)) continue; for (const [id, l] of Object.entries(JSON.parse(fs.readFileSync(f)))) if (id === vraag || (m && l.some((r) => r[0].toLowerCase() === m[1].toLowerCase() && +r[1] === +m[2] && (!m[3] || `${r[2]}${r[3]}`.toLowerCase() === m[3].toLowerCase())))) { const x = l[0][6] - 149230, y = l[0][7] - 411175; tegel = `${Math.floor((x + 512) / 1024)},${Math.floor((y + 512) / 1024)}`; zoek = id; break; } if (zoek) break; } if (!zoek) { console.log('not found:', vraag); process.exit(1); } }
process.env.OETEL_TILE = tegel; const { RAW, OFF } = await import('../config.mjs'), B = await import('../lib/buildings.mjs'), { stand, voorbereiden, maker } = await import('../lib/gevel/index.mjs'), { inPoly } = await import('../lib/geo.mjs'), { osm } = await import('../lib/raw.mjs');
const bs = B.loadBuildings(), byId = new Map(bs.map((b) => [b.id, b])); for (const [id, l] of Object.entries(JSON.parse(fs.readFileSync(path.join(RAW, 'bag/adressen.json'))))) if (byId.has(id)) byId.get(id).adr = l;
void osm; B.roofRaster(bs); voorbereiden(); const hex = (c) => c ? '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('') : '-', f1 = (v) => (+v).toFixed(1);
if (opt.lijst) {
  const S = new Map(); for (const k of stand.blokken) { const g = k.leden[0].g; if (!g.nadr) continue; const n = `${k.buurt} | ${k.straat}`; if (!S.has(n)) S.set(n, []); S.get(n).push(k); }
  for (const [n, l] of [...S].sort()) { const c = new Map(); for (const k of l) { const g = k.leden[0].g, t = `${g.soort} ${k.jaar} ${k.lagen} st ${k.plat ? 'flat' : 'pitched'} ${f1(k.br)} m [${g.regels.map((r) => r.bron.replace(/\.json rule /, ':')).join(' ') || '-'}]`; const e = c.get(t) ?? [0, 0]; e[0]++; e[1] += k.n; c.set(t, e); } console.log(`${n}: ` + [...c].sort((p, q) => q[1][1] - p[1][1]).slice(0, 5).map(([t, e]) => `${e[0]}x (${e[1]}) ${t}`).join(' ; ')); }
  const t = {}; for (const b of bs) t[b.g.soort] = (t[b.g.soort] ?? 0) + 1; console.log(JSON.stringify(t));
}
if (vraag) {
  const b = zoek ? byId.get(zoek) : bs.find((b) => b.foot.some((p) => inPoly(punt[0] - OFF.x, -punt[1] - OFF.y, p))) ?? [...bs].sort((p, q) => Math.hypot(p.x + OFF.x - punt[0], -p.y - OFF.y - punt[1]) - Math.hypot(q.x + OFF.x - punt[0], -q.y - OFF.y - punt[1]))[0], g = b.g, k = g.k, s = g.s, B0 = g.blok, m = maker(b), kompas = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2(g.voor[0], g.voor[1]) / (Math.PI / 4)) & 7];
  console.log(`${b.id}  ${g.straat ? `${g.straat} ${g.nrs.slice(0, 4).join(', ')}${g.nrs.length > 4 ? ' ...' : ''}` : '(no address)'}  at ${f1(g.c[0] + OFF.x)},${f1(-g.c[1] - OFF.y)}  neighbourhood ${g.buurt}`);
  console.log(`type ${g.soort}${g.hoek ? ' (end house)' : ''}, ${g.woon} homes of ${g.nadr} addresses, built ${b.year}, block of ${B0.n} (usual year ${B0.jaar}), number ${g.i + 1} from the left; drawn by ${m ? m.soorten.join('/') : 'the old general fronts (facade.mjs)'}`);
  console.log(`front looks ${kompas}; ${f1(g.br)} m wide, ${f1(g.dp)} m deep, eaves ${f1(g.goot)} m, top ${f1(g.nok)} m, ${g.lagen} storeys, ${g.plat ? 'flat' : 'pitched'} roof`);
  console.log(`matched rules: ${g.regels.map((r) => r.bron).join(', ') || 'none (catalogue only)'}`); console.log(`colours: wall ${hex(k.muur)} second ${k.muur2.map(hex).join(' ') || '-'} frame ${hex(k.kozijn)} moving ${hex(k.draai)} door ${hex(k.deur)} garage ${hex(k.garage)} roof ${hex(k.dak)}`);
  const kort = (v) => JSON.stringify(v, (q, w) => Array.isArray(w) && typeof w[0] === 'number' && w.length === 3 ? hex(w) : w); console.log('style: ' + kort(s));
}
