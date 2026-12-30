// Grid arithmetic and heights, shared by the browser, the worker and the tools. No three.js.
import { HALF, TIN, TIN_N, CHUNK, CELL, CELLS } from './format.js';

export const TILE = HALF * 2; // a tile is 1024 m, 8 x 8 chunks; tile (0, 0) has the Markt in its middle
/** Tile numbers of a world position (tx east, ty NORTH). */
export const tileX = (x) => Math.floor((x + HALF) / TILE), tileY = (z) => Math.floor((HALF - z) / TILE);
/** Chunk numbers in the whole city (i east, j NORTH): i = tx * 8 + local i. */
export const chunkI = (x) => Math.floor((x + HALF) / CHUNK), chunkJ = (z) => Math.floor((HALF - z) / CHUNK);
/** One number per chunk / tile, usable as Map key. */
export const chunkKey = (i, j) => (j + 512) * 1024 + i + 512, tileKey = (tx, ty) => (ty + 64) * 128 + tx + 64;
/** Middle of a chunk in world metres. */
export const chunkX = (i) => -HALF + (i + .5) * CHUNK, chunkZ = (j) => HALF - (j + .5) * CHUNK;

/** Ground height (m NAP) on the triangulated 4 m grid of one tile; x, z relative to the middle of that tile. Matches the drawn ground to within 3 cm. */
export function heightAt(h, x, z) {
  let fx = (x + HALF) / TIN, fy = (HALF - z) / TIN; const m = TIN_N - 1.0001;
  fx = fx < 0 ? 0 : fx > m ? m : fx; fy = fy < 0 ? 0 : fy > m ? m : fy;
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * TIN_N + i, a = h[o], b = h[o + 1], c = h[o + TIN_N], d = h[o + TIN_N + 1];
  return u >= v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
}

// ---- decks: walkable surfaces above the ground (docs/city.md, "Levels")
export const SOLID = 255, CLASS = 31, REPLACES = 32; // thickness "down to the ground"; bits of dkS: surface class, "this piece takes the place of the ground"
/** Decks of a chunk from its streams: [{S: class and flags per 0.5 m, H: heights 1/128 m, T: thickness 1/32 m or null, n: nodes per side}], or null. */
export function decksOf(s) { let o = null; for (let k = 0; k < 4; k++) if (s[`d${k}S`] && s[`d${k}H`]) (o ??= []).push({ S: s[`d${k}S`], H: s[`d${k}H`], T: s[`d${k}T`] ?? null, n: Math.round(Math.sqrt(s[`d${k}H`].length)) }); return o; }
const cellOf = (u, w) => Math.min(CELLS - 1, Math.max(0, w / CELL | 0)) * CELLS + Math.min(CELLS - 1, Math.max(0, u / CELL | 0));
/** Class and flags of deck d at u, w metres east and south of the north-west corner of the chunk (0 = nothing there). */
export const deckBits = (d, u, w) => d.S[cellOf(u, w)];
/** Height of its top there; NaN where a node is missing. */
export function deckAt(d, u, w) {
  const { H, n } = d, k = (n - 1) / CHUNK, m = n - 1.0001; let fx = u * k, fz = w * k; fx = fx < 0 ? 0 : fx > m ? m : fx; fz = fz < 0 ? 0 : fz > m ? m : fz;
  const c = fx | 0, r = fz | 0, a = fx - c, v = 1 - fz + r, o = r * n + c, nw = H[o], ne = H[o + 1], sw = H[o + n], se = H[o + n + 1]; if (nw === -32768 || ne === -32768 || sw === -32768 || se === -32768) return NaN;
  return (a >= v ? sw + (se - sw) * a + (ne - se) * v : sw + (ne - nw) * a + (nw - sw) * v) / 128;
}
/** Thickness of deck d (m) there; Infinity = solid down to the ground (upper ground behind a retaining wall). */
export function deckThick(d, u, w) { if (!d.T) return .8; const n = d.n, k = (n - 1) / CHUNK, v = d.T[Math.min(n - 1, Math.max(0, Math.round(w * k))) * n + Math.min(n - 1, Math.max(0, Math.round(u * k)))]; return v === SOLID ? Infinity : v / 32; }
/** Where something without a height of its own stands (tree, bench): the ground, the piece that replaces it, or the upper ground behind a retaining wall; never a bridge.
 *  h, tx, tz: heights and middle of the tile; decks, x0, z0: decks and north-west corner of the chunk. */
export function footAt(h, tx, tz, decks, x0, z0, x, z) {
  const g = heightAt(h, x - tx, z - tz); if (!decks) return g; let y = NaN, up = -Infinity; const u = x - x0, w = z - z0;
  for (const d of decks) { const b = deckBits(d, u, w); if (!b) continue; const t = deckAt(d, u, w); if (t !== t) continue; if (b & REPLACES) { if (!(y >= t)) y = t; } else if (t > up && deckThick(d, u, w) === Infinity) up = t; }
  return Math.max(y === y ? y : g, up);
}
