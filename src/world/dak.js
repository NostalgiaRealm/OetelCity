// The lowest roof above every square metre of a chunk, taken from the shapes that are really drawn: canopies, passages through buildings, roofs of stations. For the camera (query.roof). Runs in the worker.
import { CHUNK } from './format.js';
export const OPEN = 32767; // nothing above it
/** P, N, I = the packed city geometry (positions and heights in 1/256 m, from the middle of the chunk), foot(x, z) = height of the ground (world). Returns CHUNK x CHUNK heights in 1/256 m NAP, or OPEN. */
export function dakraster(P, N, I, foot, cx, cz) {
  const n = CHUNK, H = n * 128, r = new Int16Array(n * n).fill(OPEN), grond = new Float32Array(n * n).fill(NaN);
  for (let k = 0; k < I.length; k += 3) {
    const a = I[k] * 4, b = I[k + 1] * 4, c = I[k + 2] * 4; if (Math.abs(N[a + 1]) < 50) continue; // steep: a wall
    const ax = (P[a] + H) / 256, az = (P[a + 2] + H) / 256, bx = (P[b] + H) / 256, bz = (P[b + 2] + H) / 256, dx = (P[c] + H) / 256, dz = (P[c + 2] + H) / 256;
    const u0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - .5)), u1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, dx) - .5)), v0 = Math.max(0, Math.ceil(Math.min(az, bz, dz) - .5)), v1 = Math.min(n - 1, Math.floor(Math.max(az, bz, dz) - .5)); if (u0 > u1 || v0 > v1) continue;
    const D = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (Math.abs(D) < 1e-6) continue;
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
      const x = u + .5 - dx, z = v + .5 - dz, p = ((bz - dz) * x + (dx - bx) * z) / D, q = ((dz - az) * x + (ax - dx) * z) / D; if (p < 0 || q < 0 || p + q > 1) continue;
      const y = p * P[a + 1] + q * P[b + 1] + (1 - p - q) * P[c + 1], o = v * n + u; if (y >= r[o]) continue;
      if (grond[o] !== grond[o]) grond[o] = foot(cx - n / 2 + u + .5, cz - n / 2 + v + .5) * 256; if (y > grond[o] + 486) r[o] = y; // higher than 1.9 m above the ground
    }
  }
  return r;
}
