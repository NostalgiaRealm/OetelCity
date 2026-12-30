// Sun or shade: how much sunlight falls on a place, read from the light that was baked for the ground. People and cars take it over, so they stand in the shade of a house too.
import { chunkI, chunkJ, chunkKey, chunkX, chunkZ } from '../../world/heights.js';

const zoek = (c) => { for (const m of c.g?.children ?? []) { const d = m.material?.uniforms?.uLight?.value?.image?.data; if (d?.length === 32768) return d; } return null; };
let lk = NaN, lc = null, wereld = null;
/** 0 = shade, 1 = sun; .85 where the ground is not loaded. */
export function zon(world, x, z) {
  const i = chunkI(x), j = chunkJ(z), k = chunkKey(i, j); if (k !== lk || world !== wereld || lc?.weg) { lk = k; wereld = world; const c = world.chunks.get(k); lc = c ? c.zonlicht ??= { d: zoek(c), x: chunkX(i) - 64, z: chunkZ(j) - 64 } : null; if (!lc) { lk = NaN; return .85; } }
  if (!lc.d) return .85; const u = Math.min(127, Math.max(0, x - lc.x | 0)), v = Math.min(127, Math.max(0, z - lc.z | 0)); return lc.d[(v * 128 + u) * 2] / 255;
}
