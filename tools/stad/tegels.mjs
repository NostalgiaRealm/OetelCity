// The city is a grid of 1024 m tiles. Tile (0,0) is the square around the Markt; tx counts east, ty counts north.
// World coordinates: x = RD x - 149230, y (north) = RD y - 411175. Tile (tx,ty) covers tx*1024-512 .. tx*1024+512.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const RD0 = { x: 149230, y: 411175 }, TILE = 1024, MARGIN = 64;
export const STAD = path.join(ROOT, 'data/raw/stad'); // whole-city downloads; per tile under t/<tx>_<ty>/
export const TILES = [];
for (let ty = -2; ty <= 6; ty++) for (let tx = -4; tx <= 6; tx++) TILES.push([tx, ty]);
TILES.push([-5, 5], [7, 4], [7, 5], [7, 1], [7, 2], [7, 3], [-6, 5], [8, 2], [8, 3]); // Bokhoven, Kruisstraat, east edge of Rosmalen, west of Bokhoven, halls of the Autotron
export const key = (t) => `${t[0]}_${t[1]}`;
export const has = new Set(TILES.map(key));
/** RD bounding box of a tile, optionally with a margin. */
export const rdBox = ([tx, ty], m = 0) => [RD0.x + tx * TILE - TILE / 2 - m, RD0.y + ty * TILE - TILE / 2 - m, RD0.x + tx * TILE + TILE / 2 + m, RD0.y + ty * TILE + TILE / 2 + m];
/** World box (x0, y0, x1, y1; y = north) of a tile. */
export const box = ([tx, ty], m = 0) => [tx * TILE - TILE / 2 - m, ty * TILE - TILE / 2 - m, tx * TILE + TILE / 2 + m, ty * TILE + TILE / 2 + m];
export const rawDir = (t) => path.join(STAD, 't', key(t));
/** Tiles whose box (with margin) touches the RD box b = [x0, y0, x1, y1]. */
export function tilesFor(b, m = MARGIN) {
  const o = [], i0 = Math.floor((b[0] - m - RD0.x + TILE / 2) / TILE), i1 = Math.floor((b[2] + m - RD0.x + TILE / 2) / TILE), j0 = Math.floor((b[1] - m - RD0.y + TILE / 2) / TILE), j1 = Math.floor((b[3] + m - RD0.y + TILE / 2) / TILE);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (has.has(`${i}_${j}`)) o.push([i, j]);
  return o;
}
