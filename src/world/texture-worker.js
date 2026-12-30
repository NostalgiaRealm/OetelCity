// Draws texture layers (textures.js) off the main thread and makes their mip levels. Several of these work side by side, each on its own share.
import { textureMaker, SIZE } from './textures.js';

/** Half the size: the mean of every 2 x 2 pixels. */
function half(a, n) { const m = n >> 1, o = new Uint8Array(m * m * 4), w = n * 4; for (let y = 0, k = 0; y < m; y++) for (let x = 0; x < m; x++) for (let c = 0; c < 4; c++, k++) { const i = y * 2 * w + x * 8 + c; o[k] = (a[i] + a[i + 4] + a[i + w] + a[i + w + 4] + 2) >> 2; } return o; }
const helft = (a, n) => { const m = n >> 1, o = new Uint8Array(m * m); for (let y = 0, k = 0; y < m; y++) for (let x = 0; x < m; x++, k++) { const i = y * 2 * n + x * 2; o[k] = (a[i] + a[i + 1] + a[i + n] + a[i + n + 1] + 2) >> 2; } return o; };
self.onmessage = ({ data: { layers, size, noise } }) => {
  const m = textureMaker(); if (noise) { const n = m.noise.slice(); self.postMessage({ noise: n }, [n.buffer]); }
  for (const l of layers) { let n = SIZE, a = m.draw(l).slice(); while (n > size) { a = half(a, n); n >>= 1; } const mips = [a]; while (n > 1) { a = half(a, n); n >>= 1; mips.push(a); }
    let r = m.ruiten(), ruit = null; if (r) { n = SIZE; while (n > size >> 1) { r = helft(r, n); n >>= 1; } ruit = [r]; while (n > 1) { r = helft(r, n); n >>= 1; ruit.push(r); } } // the panes at half the size
    self.postMessage({ l, mips, ruit }, [...mips, ...(ruit ?? [])].map((b) => b.buffer)); }
};
