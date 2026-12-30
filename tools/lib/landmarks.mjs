// Landmarks with their own geometry. The bake replaces the register building (bag) by what build() draws.
//   id        short name for the log
//   bag       BAG id of the building it replaces (leave out for objects without a building, then give at)
//   at        [x, y] (y = north) or (api) => [x, y]; default: the middle of the building
//   keep      (face, normal, building) => true for faces of the 3DBAG model that stay and get a normal facade. Without keep the
//             whole building is replaced.
//   far       'both': the simple block stays in the distance and build() is added; otherwise only build() is drawn there
//   clearProps radius (m) within which generic statues and fountains are left out
//   open       recesses under an overhang that stay walkable: rings of [x, y north]
//   build     (M, api): draws on mesh M (see mesh.mjs: poly, box, frustum; points are [x, y north, h]). api: H(x, y) ground height,
//             dsm/dtm(x, y) measured heights, b the building (foot, f22, bb, ground), byBag, OL (OSM landmarks), far: true for the
//             distant version (leave small parts out).
// Everything that is drawn at .6 m above the ground also stops the player: there are no separate collision shapes.
//   naam       name on the map and in the search list (optional); soort: 'kerk' | 'kunst' | 'gebouw' | 'brug' | 'station' | 'molen' ... (optional)
//   also       BAG ids of further buildings that this landmark replaces
// Coordinates are WORLD metres from the Markt origin (x = RD x - 149230, y = RD y - 411175, y = north), in every city tile.
// New landmarks go in tools/landmarks/<district>-<name>.mjs, as `export default [ {...}, ... ]`; the folder is read here, nothing to register.
import fs from 'node:fs';
import { cathedral, SINT_JAN } from './cathedral.mjs';
import { MARKT } from './landmarks-markt.mjs';
import { STAD } from './landmarks-stad.mjs';

const DIR = new URL('../landmarks/', import.meta.url), MORE = [], NOF = [];
for (const f of fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.mjs')).sort() : []) { try { const m = await import(new URL(f, DIR)); MORE.push(...(m.default ?? []).map((l) => ({ ...l, file: f }))); NOF.push(...(m.NO_FENCE ?? [])); } catch (e) { console.error('LANDMARK FILE FAILED', f, e.message); } }
export const LANDMARKS = [
  { id: 'sint-jan', bag: SINT_JAN, build: (M, api) => cathedral(M, 6.05, api) },
  ...MARKT, ...STAD, ...MORE,
];
/** Middle of fence and wall lines in the BGT that stand in an open gate or in front of modelled stairs: not drawn, no collision. [x, y north] */
export const NO_FENCE = [[-43.5, 24.8], [104.3, -283.4], [12.5, 4.1], ...NOF];
