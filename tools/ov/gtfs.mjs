// Streams the national GTFS zip without unpacking it (stop_times is over a gigabyte): the central directory is read, one member is inflated and split into lines.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Members of a zip file: Map name -> {at, size, raw, method}. Zip64 is understood, because the national file may pass 4 GB one day. */
export function leden(file) {
  const fd = fs.openSync(file, 'r'), len = fs.fstatSync(fd).size, tail = Buffer.alloc(Math.min(len, 70000)); fs.readSync(fd, tail, 0, tail.length, len - tail.length);
  let e = tail.length - 22; while (e >= 0 && tail.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error(`${file} is not a zip file`);
  let n = tail.readUInt16LE(e + 10), size = tail.readUInt32LE(e + 12), at = tail.readUInt32LE(e + 16);
  if (at === 0xffffffff || n === 0xffff) { const l = tail.readUInt32LE(e - 20) === 0x07064b50 ? Number(tail.readBigUInt64LE(e - 12)) : -1, b = Buffer.alloc(56); fs.readSync(fd, b, 0, 56, l); n = Number(b.readBigUInt64LE(32)); size = Number(b.readBigUInt64LE(40)); at = Number(b.readBigUInt64LE(48)); }
  const dir = Buffer.alloc(size); fs.readSync(fd, dir, 0, size, at); const out = new Map();
  for (let i = 0, o = 0; i < n; i++) {
    const nl = dir.readUInt16LE(o + 28), xl = dir.readUInt16LE(o + 30), cl = dir.readUInt16LE(o + 32), name = dir.toString('utf8', o + 46, o + 46 + nl); let sz = dir.readUInt32LE(o + 20), raw = dir.readUInt32LE(o + 24), pos = dir.readUInt32LE(o + 42);
    for (let x = o + 46 + nl; x < o + 46 + nl + xl;) { const id = dir.readUInt16LE(x), l = dir.readUInt16LE(x + 2); if (id === 1) { let q = x + 4; if (raw === 0xffffffff) { raw = Number(dir.readBigUInt64LE(q)); q += 8; } if (sz === 0xffffffff) { sz = Number(dir.readBigUInt64LE(q)); q += 8; } if (pos === 0xffffffff) pos = Number(dir.readBigUInt64LE(q)); } x += 4 + l; }
    const h = Buffer.alloc(30); fs.readSync(fd, h, 0, 30, pos); out.set(name, { at: pos + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), size: sz, raw, method: dir.readUInt16LE(o + 10) }); o += 46 + nl + xl + cl;
  }
  fs.closeSync(fd); return out;
}
/** One CSV line to fields; quotes are rare in this file, so the quick way comes first. */
export function velden(s) {
  if (!s.includes('"')) return s.split(',');
  const o = []; let f = '', q = false; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; } else if (c === '"') q = true; else if (c === ',') { o.push(f); f = ''; } else f += c; } o.push(f); return o;
}
/** Calls cb(line as Buffer slice as latin1/utf8 string, header) for every line. want(buffer, from, to) may refuse a line before it becomes a string: that is what makes stop_times fast. */
export async function regels(zip, naam, cb, want) {
  const m = leden(zip).get(naam); if (!m) return null;
  const src = fs.createReadStream(zip, { start: m.at, end: m.at + m.size - 1, highWaterMark: 1 << 20 }), st = m.method === 0 ? src : src.pipe(zlib.createInflateRaw({ chunkSize: 1 << 20 }));
  let rest = null, head = null;
  const line = (b, a, z) => { if (z > a && b[z - 1] === 13) z--; if (z <= a) return; if (!head) { head = velden(b.toString('utf8', a, z).replace(/^\ufeff/, '')); return; } if (!want || want(b, a, z)) cb(b.toString('utf8', a, z), head); };
  for await (const c of st) { let b = rest ? Buffer.concat([rest, c]) : c, a = 0; for (;;) { const z = b.indexOf(10, a); if (z < 0) break; line(b, a, z); a = z + 1; } rest = a < b.length ? b.subarray(a) : null; }
  if (rest) line(rest, 0, rest.length); return head;
}
/** All lines of a small member as objects. */
export async function tabel(zip, naam, keep = () => true) { const o = []; await regels(zip, naam, (s, h) => { const v = velden(s), r = {}; h.forEach((k, i) => { r[k] = v[i] ?? ''; }); if (keep(r)) o.push(r); }); return o; }
