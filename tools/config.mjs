// Shared constants of the offline pipeline. RD New (EPSG:28992) metres, heights in m NAP.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** City tile that is baked, OETEL_TILE=tx,ty (1024 m, see tools/stad/tegels.mjs). Tile 0,0 is the square around the Markt. */
export const TILE = (process.env.OETEL_TILE ?? '0,0').split(',').map(Number);
/** World coordinates (metres from the Markt origin) = local tile coordinates + OFF. */
export const OFF = { x: TILE[0] * 1024, y: TILE[1] * 1024 };
export const RAW = path.join(ROOT, 'data/raw/stad/t', `${TILE[0]}_${TILE[1]}`), RAW_CITY = path.join(ROOT, 'data/raw/stad'), RAW_REF = path.join(ROOT, 'data/raw/ref');
// The bake overwrites public/world/: a mistyped option (or --help) must not start it.
if (/[\\/]bake\.mjs$/.test(process.argv[1] ?? '') && process.argv.slice(2).some((a) => a !== '--trace')) { console.log('tools/bake.mjs takes only --trace. It bakes one tile (OETEL_TILE=tx,ty) and writes to public/world/, or to OETEL_OUT. The whole city: npm run bake:stad'); process.exit(process.argv.includes('--help') ? 0 : 1); }
export const OUT = process.env.OETEL_OUT ? path.resolve(process.env.OETEL_OUT) : path.join(ROOT, 'public/world'); // OETEL_OUT: bake to another folder to try something out
/** World origin in RD: the Markt (PDOK Locatieserver gives POINT(149231.237 411174.664)). */
export const ORIGIN = { x: 149230 + OFF.x, y: 411175 + OFF.y };
export const HALF = 512;          // world is a square of 1024 m, +-512 m around the origin
export const CHUNK = 128;         // chunk edge in metres (8 x 8 chunks)
export const NCH = (HALF * 2) / CHUNK;
export const MARGIN = 64;         // extra raster margin so shadows and lookups work at the edge
