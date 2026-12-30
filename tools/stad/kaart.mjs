// The drawn map as a pyramid of 512 px pictures (docs/city.md, "City files"): level 0..5 = 1, 2, 4, 8, 16, 32 m per pixel.
// Level 0 and 1 are drawn per city tile from the BGT, in the style of the first map; the coarser levels are made from those, with the main roads drawn over them.
// Depends only on the raw data and on which buildings are landmarks, so it is made once and kept in data/raw/stad/pijplijn/kaart/.
//   node tools/stad/kaart.mjs --werker <folder> <BAG ids of landmarks, comma separated>     draws the tile OETEL_TILE (called by stad.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import sharp from 'sharp';
import { STAD, ROOT, key, rawDir } from './tegels.mjs';
import { PIJP, sha } from './invoer.mjs';
import { slot } from './slot.mjs';

export const KAART = { size: 512, x0: -7680, z0: -9728, n: 6 }; // x0, z0: north-west corner of the pictures in world metres, chosen so that level 1 pictures are city tiles and level 5 is one picture
const PX = 512, mpp = (l) => 2 ** l, cols = (l) => 32 >> l;
const C = { grond: '#ded6c2', groen: '#b3cd92', bos: '#9dbf7d', struik: '#a9c787', gras: '#c2d6a0', akker: '#e0dab6', zand: '#ecdfb8', sport: '#a4c886', water: '#7fb6d9', oever: '#6ba5cb', rand: '#a89d88', weg: '#fffdf6', regio: '#fdeec0', snel: '#f5cf87', fiets: '#f8e3d2', voet: '#f3ecdc', park: '#efe7d6', plein: '#f1e6c8', huis: '#b4a590', huisrand: '#8b7c68', bijz: '#c4705c', bijzrand: '#8e4636', spoor: '#8f877a', dicht: '#2f7fb4', muur: '#9b8d78' };

/** Draws one city tile: level 0 (4 pictures) and level 1 (1 picture). */
async function werker(dir, landmarks) {
  const { bgt, osm } = await import('../lib/raw.mjs'), { TILE, HALF } = await import('../config.mjs'), own = new Set(landmarks), W = 1024, f = (v) => Math.round(v * 10) / 10, X = (x) => f(x + HALF), Y = (y) => f(HALF - y);
  const near = (r) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } return a < HALF + 8 && c > -HALF - 8 && b < HALF + 8 && d > -HALF - 8; };
  const ring = (r, z = 'Z') => { let s = '', px, py; r.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (x === px && y === py) return; s += `${i ? 'L' : 'M'}${x} ${y}`; px = x; py = y; }); return s + z; }, S = [`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="${W}" height="${W}" fill="${C.grond}"/>`];
  const vlak = (polys, attr) => { const l = polys.filter((p) => near(p[0])); for (let i = 0; i < l.length; i += 300) S.push(`<path fill-rule="evenodd" ${attr} d="${l.slice(i, i + 300).map((p) => p.map((r) => ring(r)).join('')).join('')}"/>`); }, lijn = (lines, attr) => { const l = lines.filter(near); for (let i = 0; i < l.length; i += 500) S.push(`<path fill="none" ${attr} d="${l.slice(i, i + 500).map((r) => ring(r, '')).join('')}"/>`); };
  const polys = (name, ok = () => true) => bgt(name).filter(ok).flatMap((o) => o.polys ?? []), kind = (o) => `${o.p.fysiek_voorkomen} ${o.p.plus_fysiek_voorkomen ?? ''}`, up = (o) => o.level >= 0;
  const G = (re) => polys('begroeidterreindeel', (o) => up(o) && re.test(o.p.fysiek_voorkomen ?? '')), gr = [[/bouwland|fruitteelt|boomteelt|boomgaard/, C.akker], [/grasland|duin/, C.gras], [/groenvoorziening/, C.groen], [/struiken|houtwal|heide|rietland|moeras|kwelder/, C.struik], [/bos$/, C.bos]];
  for (const [re, c] of gr) vlak(G(re), `fill="${c}" stroke="${c}" stroke-width=".4"`);
  vlak(polys('ondersteunendwegdeel', (o) => up(o) && /groen/.test(kind(o))), `fill="${C.groen}"`); vlak(polys('ondersteunendwaterdeel', up), `fill="${C.groen}"`); vlak(polys('onbegroeidterreindeel', (o) => up(o) && /zand/.test(kind(o))), `fill="${C.zand}"`);
  const pitch = osm('vlakken').filter((e) => /pitch|track/.test(e.tags.leisure ?? '') && e.line?.length > 3).map((e) => [e.line]); vlak(pitch, `fill="${C.sport}" stroke="#f6f3e4" stroke-width="1" stroke-opacity=".8"`);
  vlak(polys('waterdeel', up), `fill="${C.water}" stroke="${C.oever}" stroke-width=".6"`);
  const weg = (lv) => { const R = bgt('wegdeel').filter((o) => (lv ? o.level === lv : o.level === 0)), of = (re) => R.filter((o) => re.test(o.p.functie ?? '')).flatMap((o) => o.polys), brug = lv ? bgt('overbruggingsdeel').filter((o) => o.level === lv).flatMap((o) => o.polys) : []; // edge first, then all surfaces: only the outside of the whole keeps an edge
    const L = [[/^voetpad/, C.voet], [/parkeer|inrit/, C.park], [/voetgangers|woonerf/, C.plein], [/fietspad|ruiterpad/, C.fiets], [/lokale weg|OV-baan|overweg/, C.weg], [/regionale weg/, C.regio], [/autosnelweg|autoweg/, C.snel]].map(([re, c]) => [of(re), c]);
    vlak([...brug, ...L.slice(0, 4).flatMap((e) => e[0])], `fill="none" stroke="${C.rand}" stroke-width="${lv ? 2.4 : 1.2}" stroke-linejoin="round"`); vlak(L.slice(4).flatMap((e) => e[0]), `fill="none" stroke="${C.rand}" stroke-width="2.6" stroke-linejoin="round"`); vlak(brug, `fill="${C.voet}"`); for (const [l, c] of L) vlak(l, `fill="${c}" stroke="${c}" stroke-width=".5"`); };
  weg(0);
  const spoor = (lv) => { const l = bgt('spoor').filter((o) => (lv ? o.level === lv : o.level <= 0) && !/tram|sneltram/.test(o.p.functie ?? '')).flatMap((o) => o.lines ?? []); if (l.length) { lijn(l, `stroke="${C.spoor}" stroke-width="2.6"`); lijn(l, 'stroke="#f4efe2" stroke-width="1.2" stroke-dasharray="6 5"'); } }; spoor(0);
  const pand = bgt('pand').filter(up), huis = (o) => o.polys ?? []; vlak(pand.filter((o) => !own.has(o.p.bag_pnd)).flatMap(huis), `fill="${C.huis}" stroke="${C.huisrand}" stroke-width=".7"`); vlak(pand.filter((o) => own.has(o.p.bag_pnd)).flatMap(huis), `fill="${C.bijz}" stroke="${C.bijzrand}" stroke-width="1"`);
  vlak(polys('overigbouwwerk', (o) => o.level === 0 && !/bassin|bezinkbak/.test(o.p.type ?? '')), `fill="${C.huis}" fill-opacity=".6"`); lijn(bgt('scheiding_lijn').filter((o) => o.p.type === 'muur' && o.level === 0).flatMap((o) => o.lines ?? []), `stroke="${C.muur}" stroke-width=".7"`);
  lijn(osm('ways').filter((e) => e.line && /river|stream|canal/.test(e.tags.waterway ?? '') && (/^(yes|culvert|building_passage)$/.test(e.tags.tunnel ?? '') || e.tags.covered === 'yes')).map((e) => e.line), `stroke="${C.dicht}" stroke-width="2" stroke-dasharray="7 5"`);
  for (const lv of [1, 2, 3, 4]) { weg(lv); spoor(lv); }
  S.push('</svg>'); const big = await sharp(Buffer.from(S.join('')), { unlimited: true }).flatten({ background: C.grond }).raw().toBuffer({ resolveWithObject: true }), src = () => sharp(big.data, { raw: big.info });
  const [c1, r1] = [TILE[0] + 7, 6 + 4 - TILE[1] - 1]; // level 1: one picture per tile
  fs.mkdirSync(path.join(dir, '0'), { recursive: true }); fs.mkdirSync(path.join(dir, '1'), { recursive: true });
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) await src().extract({ left: i * PX, top: j * PX, width: PX, height: PX }).webp({ quality: 76, smartSubsample: true }).toFile(path.join(dir, '0', `${c1 * 2 + i}_${r1 * 2 + j}.webp`));
  await src().resize(PX, PX, { kernel: 'mitchell' }).webp({ quality: 80, smartSubsample: true }).toFile(path.join(dir, '1', `${c1}_${r1}.webp`));
}

const link = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); try { fs.linkSync(a, b); } catch (e) { if (e.code === 'EXDEV') fs.copyFileSync(a, b); else if (e.code !== 'EEXIST') throw e; } };
/** Makes the whole pyramid of the tiles in `dir` (kaart/). landmarks(t) = BAG ids of the landmarks in a tile. Returns what stad.json says about it. */
export async function kaart({ dir, tiles, landmarks, ways, say, at = 6 }) {
  const me = fileURLToPath(import.meta.url), code = sha(fs.readFileSync(me).toString().split('/** Makes the whole pyramid')[0], fs.readFileSync(path.join(ROOT, 'tools/lib/raw.mjs')), fs.readFileSync(path.join(ROOT, 'tools/lib/simplify.mjs'))); let made = 0;
  const todo = tiles.map((t) => { const D = rawDir(t), raw = ['bgt', 'osm'].flatMap((d) => fs.readdirSync(path.join(D, d)).filter((f) => d === 'osm' ? /vlakken|ways/.test(f) : /terreindeel|waterdeel|wegdeel|spoor|pand\.|overigbouwwerk|scheiding_lijn|overbrugging/.test(f)).sort().map((f) => { const s = fs.statSync(path.join(D, d, f)); return `${f}:${s.size}:${Math.round(s.mtimeMs)}`; })), lm = landmarks(t).sort(); return { t, lm, out: path.join(PIJP, 'kaart', `${key(t)}-${sha(code, raw, lm)}`) }; });
  const queue = todo.filter((e) => !fs.existsSync(e.out)); if (queue.length) say(`map: drawing ${queue.length} of ${tiles.length} tiles`);
  const back = queue.length ? await slot('bak') : () => {}; // all drawing together takes one of the shared places
  await Promise.all(Array.from({ length: at }, async () => { for (let e; (e = queue.shift());) { const tmp = `${e.out}.${process.pid}`; fs.mkdirSync(tmp, { recursive: true }); let err = ''; const code = await new Promise((ok) => { const c = spawn(process.execPath, ['--max-old-space-size=2500', me, '--werker', tmp, e.lm.join()], { env: { ...process.env, OETEL_TILE: e.t.join() }, stdio: ['ignore', 'ignore', 'pipe'] }); c.stderr.on('data', (b) => { err += b; }); c.on('exit', ok); }); if (code) throw new Error(`map of tile ${key(e.t)} failed: ${err.slice(-600)}`); try { fs.renameSync(tmp, e.out); } catch { fs.rmSync(tmp, { recursive: true, force: true }); } made++; } })); back();
  const have = Array.from({ length: KAART.n }, (_, l) => new Set()), file = (l, c, r) => path.join(dir, String(l), `${c}_${r}.webp`);
  for (const e of todo) for (const l of [0, 1]) for (const f of fs.readdirSync(path.join(e.out, String(l)))) { link(path.join(e.out, String(l), f), path.join(dir, String(l), f)); have[l].add(f.slice(0, -5)); }
  // coarser levels: four pictures become one; main roads, railways and rivers are drawn over them with a width you can still see
  let base = new Map(); for (const k of have[1]) base.set(k, await sharp(file(1, ...k.split('_'))).ensureAlpha().raw().toBuffer());
  const LN = ways(); for (let l = 2; l < KAART.n; l++) {
    const next = new Map(), m = mpp(l); for (const k of base.keys()) next.set(k.split('_').map((v) => v >> 1).join('_'), null); fs.mkdirSync(path.join(dir, String(l)), { recursive: true });
    await Promise.all([...next.keys()].map(async (k) => { const [c, r] = k.split('_').map(Number), parts = []; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = base.get(`${c * 2 + a}_${r * 2 + b}`); if (q) parts.push({ input: await sharp(q, { raw: { width: PX, height: PX, channels: 4 } }).resize(PX / 2, PX / 2, { kernel: 'mitchell' }).png().toBuffer(), left: a * PX / 2, top: b * PX / 2 }); }
      const buf = await sharp({ create: { width: PX, height: PX, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).raw().toBuffer(); next.set(k, buf);
      const X0 = KAART.x0 + c * PX * m, Z0 = KAART.z0 + r * PX * m, W = PX * m, pad = 12 * m, svg = [`<svg xmlns="http://www.w3.org/2000/svg" width="${PX}" height="${PX}"><g fill="none" stroke-linecap="round" stroke-linejoin="round">`], path1 = (kl) => LN.filter((e) => kl.includes(e.k)).map((e) => e.p.map(([x, y]) => [(x - X0) / m, (-y - Z0) / m])).filter((p) => p.some(([x, y]) => x > -pad && y > -pad && x < PX + pad && y < PX + pad)).map((p) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`).join('');
      const draw = (kl, w, c1, c0, dash = '') => { const d = path1(kl); if (!d) return; if (c0) svg.push(`<path d="${d}" stroke="${c0}" stroke-width="${w + 1.6}"/>`); svg.push(`<path d="${d}" stroke="${c1}" stroke-width="${w}"${dash && ` stroke-dasharray="${dash}"`}/>`); }, wd = (v) => ({ 2: v[0], 3: v[1], 4: v[2], 5: v[3] })[l];
      draw(['rivier'], wd([0, 1.6, 1.4, 1.2]), C.water); if (l < 5) draw(['klein'], wd([2, 1.6, 1.1, 0]), C.weg, l < 4 ? C.rand : null); draw(['spoor'], wd([2.2, 2, 1.6, 1.2]), C.spoor); if (l < 4) draw(['spoor'], 1, '#f4efe2', null, '5 4'); draw(['regio'], wd([3.6, 3, 2.2, 1.5]), C.regio, C.rand); draw(['snel'], wd([5, 4.2, 3.2, 2.4]), C.snel, '#a5834a'); svg.push('</g></svg>');
      const over = await sharp(Buffer.from(svg.join('')), { unlimited: true }).ensureAlpha().raw().toBuffer(), mask = Buffer.from(buf); // only where there is a map
      for (let i = 0; i < PX * PX; i++) { const a = over[i * 4 + 3] / 255; if (!a || !buf[i * 4 + 3]) continue; for (let q = 0; q < 3; q++) mask[i * 4 + q] = Math.round(over[i * 4 + q] * a + buf[i * 4 + q] * (1 - a)); }
      await sharp(mask, { raw: { width: PX, height: PX, channels: 4 } }).webp({ quality: 82, smartSubsample: true, alphaQuality: 90 }).toFile(file(l, c, r)); have[l].add(k); }));
    base = next; }
  const levels = have.map((s, l) => ({ mpp: mpp(l), cols: cols(l), rows: cols(l), has: Array.from({ length: cols(l) ** 2 }, (_, i) => s.has(`${i % cols(l)}_${Math.floor(i / cols(l))}`) ? 1 : 0).join('') }));
  return { made, info: { size: PX, x0: KAART.x0, z0: KAART.z0, levels } };
}
if (process.argv[2] === '--werker') await werker(process.argv[3], (process.argv[4] ?? '').split(',').filter(Boolean));
