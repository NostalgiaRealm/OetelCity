// Ground height (AHN terrain model, m NAP) anywhere in the city, for the height hints along the paths. A tile is read when it is needed; the last few stay in memory.
import fs from 'node:fs';
import path from 'node:path';
import { rawDir, has, key, TILE, MARGIN } from '../stad/tegels.mjs';
const N = (TILE + 2 * MARGIN) * 2, mem = new Map();
function tegel(k, t, soort) { let a = mem.get(k); if (a === undefined) { const f = path.join(rawDir(t), `ahn/${soort}.i16`); a = null; if (fs.existsSync(f)) { const b = fs.readFileSync(f); a = new Int16Array(b.buffer, b.byteOffset, b.length / 2); } } else mem.delete(k); mem.set(k, a); if (mem.size > 14) mem.delete(mem.keys().next().value); return a; }
/** Height at x, y (y north) or NaN: no data (water, building, bridge) or outside the city. soort: dtm_05m (ground) or dsm_05m (with everything on it). */
export function hoogte(x, y, soort = 'dtm_05m') { const t = [Math.floor((x + TILE / 2) / TILE), Math.floor((y + TILE / 2) / TILE)], k = key(t); if (!has.has(k)) return NaN; const a = tegel(`${soort} ${k}`, t, soort); if (!a) return NaN; const i = Math.floor((x - t[0] * TILE + TILE / 2 + MARGIN) * 2), j = Math.floor((y - t[1] * TILE + TILE / 2 + MARGIN) * 2), v = a[j * N + i]; return v === -32768 ? NaN : v / 100; }
/** Heights along a close line; gaps (bridges, tunnels) are bridged with a straight line. */
export function langs(p) { const h = p.map((q) => hoogte(q[0], q[1])), n = h.length; let i = 0; while (i < n) { if (h[i] === h[i]) { i++; continue; } let j = i; while (j < n && h[j] !== h[j]) j++; const a = i ? h[i - 1] : j < n ? h[j] : 4, b = j < n ? h[j] : a; for (let k = i; k < j; k++) h[k] = a + (b - a) * (k - i + 1) / (j - i + 1); i = j; } return h; }
