// Central stop register (CHB): stop places and quays in the city with position, bearing and equipment. Streams the XML, because the whole country is several hundred megabytes.
import fs from 'node:fs';
import zlib from 'node:zlib';
const leaf = /<(?:\w+:)?([\w-]+)(?:\s[^>]*)?>([^<]*)<\/(?:\w+:)?\1>/g, SKIP = new Set(['validfrom', 'mutationdate', 'ID']);
/** All leaf elements of a piece of XML as an object; the first value wins, dates are left out. */
export function bladen(s) { const o = {}; for (const m of s.matchAll(leaf)) if (!SKIP.has(m[1]) && !(m[1] in o)) o[m[1]] = m[2].trim().replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'); return o; }
/** [{code, place, ...}] for quays inside the RD box, or whose code is in `extra`. */
export async function perrons(file, box, extra = new Set()) {
  const out = []; let rest = '';
  const one = (b) => {
    const k = b.indexOf('quays>'), head = bladen(k < 0 ? b : b.slice(0, b.lastIndexOf('<', k)) + b.slice(b.lastIndexOf('quays>') + 6)); if (k < 0) return;
    for (const m of b.matchAll(/<(?:\w+:)?quay>([\s\S]*?)<\/(?:\w+:)?quay>/g)) { const q = bladen(m[1]), x = +q['rd-x'], y = +q['rd-y']; if (!extra.has(q.quaycode) && !(x > box[0] && x < box[2] && y > box[1] && y < box[3])) continue; out.push({ ...q, place: head.stopplacecode, placename: head.publicname, placetown: head.town, placetype: head.stopplacetype }); }
  };
  for await (const c of fs.createReadStream(file).pipe(zlib.createGunzip({ chunkSize: 1 << 20 })).setEncoding('utf8')) { rest += c; let z; const e = /<\/(?:\w+:)?stopplace>/g; let a = 0; while ((z = e.exec(rest))) { one(rest.slice(a, z.index)); a = z.index + z[0].length; } if (a) rest = rest.slice(a); }
  return out;
}
