// Every street lamp of the city in one small file, for the lights in the distance at night (src/world/straat/verlampen.js). stad.mjs calls it at the end of a bake.
// By hand, for a version that was made before this existed: node tools/stad/lampenlijst.mjs public/stad/<version>
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { promisify } from 'node:util'; import { decode, encode } from '../../src/world/codec.js';
const uitpak = promisify(zlib.gunzip); // outside the main thread: several files at the same time
/** Writes <dir>/lampen.ocb and returns the number of lamps. Streams: x, z in half metres (world), y in decimetres NAP (foot), t = type and h = height of the post in decimetres. */
export async function lampenlijst(dir) {
  const L = [], W = []; for (const k of fs.readdirSync(path.join(dir, 't'))) { if (!/^-?\d+_-?\d+$/.test(k)) continue; /* a tile that is still being made: 7_1.1234.tmp */ const c = path.join(dir, 't', k, 'c'); if (fs.existsSync(c)) for (const f of fs.readdirSync(c)) if (f.endsWith('.ocb')) W.push([k.split('_').map(Number), path.join(c, f)]); }
  await Promise.all(Array.from({ length: 12 }, async () => { for (let w; (w = W.pop());) { const [[tx, ty], f] = w, l = decode(await uitpak(await fs.promises.readFile(f))).meta.x?.lampen; if (l) for (const [x, y, z, , t, h] of l) L.push([Math.round((x + tx * 1024) * 2), Math.round((-y - ty * 1024) * 2), Math.round(z * 10), t, Math.round(h * 10)]); } }));
  L.sort((a, b) => (a[0] >> 8) - (b[0] >> 8) || a[1] - b[1] || a[0] - b[0] || a[2] - b[2]); const s = (i, t) => ({ t, d: L.map((l) => l[i]) });
  fs.writeFileSync(path.join(dir, 'lampen.ocb.deel'), zlib.gzipSync(encode({ n: L.length }, { x: s(0, 'i16'), z: s(1, 'i16'), y: s(2, 'i16'), t: s(3, 'u8'), h: s(4, 'u8') }), { level: 9 })); fs.renameSync(path.join(dir, 'lampen.ocb.deel'), path.join(dir, 'lampen.ocb')); return L.length;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) { const dir = process.argv[2], f = path.join(dir, 'stad.json'), s = JSON.parse(fs.readFileSync(f)); s.lampen = await lampenlijst(dir); fs.writeFileSync(`${f}.deel`, JSON.stringify(s)); fs.renameSync(`${f}.deel`, f); console.log(`${s.lampen} lamps, ${(fs.statSync(path.join(dir, 'lampen.ocb')).size / 1000).toFixed(0)} kB`); }
