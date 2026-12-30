// Chunk container: "OCB1", u32 header length, JSON header, then streams. The whole file is gzip-compressed.
// Each stream is delta coded per component and split into byte planes, which roughly halves the gzip size.
const TYPES = { i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, u32: Uint32Array, i32: Int32Array, f32: Float32Array };

/** streams: {name: {t: 'i16', c: components, d: typed array, raw?: true}} */
export function encode(meta, streams) {
  const head = { ...meta, s: {} }, parts = []; let off = 0;
  for (const [k, { t, c = 1, d, raw }] of Object.entries(streams)) {
    const arr = d instanceof TYPES[t] ? d : TYPES[t].from(d);
    let bytes;
    if (raw) bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    else {
      const w = arr.BYTES_PER_ELEMENT, n = arr.length, del = new TYPES[t](n);
      for (let i = 0; i < n; i++) del[i] = i < c ? arr[i] : arr[i] - arr[i - c];
      const src = new Uint8Array(del.buffer); bytes = new Uint8Array(n * w);
      const items = n / c;
      let o = 0; for (let q = 0; q < c; q++) for (let b = 0; b < w; b++) for (let i = 0; i < items; i++) bytes[o++] = src[(i * c + q) * w + b];
    }
    head.s[k] = [t, c, arr.length, off, raw ? 1 : 0]; parts.push(bytes); off += bytes.length;
  }
  const h = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(8 + h.length + off);
  out.set([79, 67, 66, 49]); new DataView(out.buffer).setUint32(4, h.length, true); out.set(h, 8);
  let p = 8 + h.length; for (const b of parts) { out.set(b, p); p += b.length; }
  return out;
}
export function decode(u8) {
  if (u8[0] !== 79 || u8[1] !== 67 || u8[2] !== 66 || u8[3] !== 49) throw new Error('not an OCB1 file');
  const hl = new DataView(u8.buffer, u8.byteOffset).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + hl))), base = 8 + hl, out = {};
  for (const [k, [t, c, n, off, raw]] of Object.entries(head.s)) {
    const T = TYPES[t], w = T.BYTES_PER_ELEMENT, src = u8.subarray(base + off, base + off + n * w), arr = new T(n);
    if (raw) new Uint8Array(arr.buffer).set(src);
    else {
      const dst = new Uint8Array(arr.buffer), items = n / c;
      let o = 0; for (let q = 0; q < c; q++) for (let b = 0; b < w; b++) for (let i = 0, p = q * w + b, st = c * w; i < items; i++, p += st) dst[p] = src[o++];
      for (let i = c; i < n; i++) arr[i] += arr[i - c];
    }
    out[k] = arr;
  }
  delete head.s;
  return { meta: head, streams: out };
}
