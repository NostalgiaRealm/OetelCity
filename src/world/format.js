// Constants shared by the offline bake (tools/) and the runtime (src/). Changing anything here needs a re-bake.
// World axes: x = east, y = up (metres above NAP), z = south (z = -north). Origin = the Markt.
import { GEVEL } from './lagen-gevel.js';
import { STRAAT } from './lagen-straat.js';
import { BIJZONDER } from './lagen-bijzonder.js';
export const HALF = 512, CHUNK = 128, NCH = 8;
export const POS_SCALE = 1 / 256;     // int16 vertex positions, relative to the chunk centre
export const UV_SCALE = 1 / 256;      // int16 facade UVs, in bays / storeys
export const TIN = 4;                 // ground height grid spacing (m); 257 x 257 nodes
export const TIN_N = (HALF * 2) / TIN + 1;
export const H_SCALE = 1 / 256;       // int16 ground heights
export const CELL = 0.5;              // surface raster cell (m); 256 x 256 per chunk
export const CELLS = CHUNK / CELL;
export const STREET_CELL = 4;         // street-name raster cell (m)

/** Surface classes (low 5 bits of the surface raster). */
export const SURFACE = { NONE: 0, ROAD: 1, CYCLE: 2, PAVEMENT: 3, PEDESTRIAN: 4, PARKING: 5, STAIRS: 6, GREEN: 7, YARD: 8, WATER: 9, BUILDING: 10 };
export const SURFACE_NAMES = ['none', 'road', 'cyclepath', 'pavement', 'pedestrian', 'parking', 'stairs', 'green', 'yard', 'water', 'building'];
export const FLAG_BOAT = 0x20;        // part of the network a boat can sail
export const FLAG_BRIDGE = 0x40;      // walkable deck above water
export const FLAG_WATER_BELOW = 0x80; // water underneath (tunnel, bridge) or open water

/** Collision segment kinds (bit mask). */
export const WALL = { BUILDING: 1, QUAY: 2, BANK: 4, FENCE: 8, PROP: 16 };
/** Ready-made masks. LAND: walker/car/bike. BOAT: at water level (building footprints do not block boats). */
export const MASK = { LAND: 1 | 2 | 8 | 16, LAND_CAN_FALL_IN_WATER: 1 | 8 | 16, BOAT: 4 };

/** Layers of the generated texture array. */
export const L = {
  BRICK: 0, BRICK_SASH: 1, BRICK_MODERN: 2, PLASTER: 3, PLASTER_SASH: 4, SHOP: 5, SHOP_DOOR: 6, BRICK_DOOR: 7, PLASTER_DOOR: 8,
  OFFICE: 9, STONE: 10, GOTHIC: 11, STONE_SASH: 12, TILES: 13, SLATE: 14, FLATROOF: 15, ASPHALT: 16, CLINKER: 17, PAVER: 18,
  SLABS: 19, COBBLE: 20, GRASS: 21, PLANTS: 22, SAND: 23, CONCRETE: 24, QUAY: 25, PLAIN: 26, SHUTTER: 27,
  // one whole window or door per quad (uv 0..1): the vertex colour paints the frame, the glass keeps its own colour
  WIN_SASH: 28, WIN_T: 29, WIN_ONE: 30, WIN_CROSS: 31, WIN_LEAD: 32, DOOR: 33, SHOP_OLD: 34, WIN_BAND: 40, CAFE: 41,
  STRIPES: 35, RELIEF: 36, LEAD: 37, BOARDS: 38, CLOCK: 39,
};
/** Metres covered by one texture repeat, for layers mapped from world position. */
export const LAYER_M = { 16: 4, 17: 1.6, 18: 1.6, 19: 1.8, 20: 1.6, 21: 5, 22: 3, 23: 4, 24: 4 };
/** Further layers are added by name in src/world/lagen-*.js; they are numbered here, after the 42 above, in the order of those files. */
export const EXTRA = [];
for (const set of [GEVEL, STRAAT, BIJZONDER]) for (const [name, d] of Object.entries(set)) { if (name in L) throw new Error(`texture layer ${name} exists twice`); L[name] = 42 + EXTRA.length; if (d.m) LAYER_M[L[name]] = d.m; EXTRA.push([name, d]); }
export const LAYERS = 42 + EXTRA.length; if (LAYERS > 256) console.error(`${LAYERS} texture layers, 256 is the most a phone can hold: reuse a layer`);
/** The different repeats; the worker stores the number of the repeat in aC.a of the ground, so that the shader needs no table per layer. */
export const REPEATS = [...new Set(Object.values(LAYER_M))]; if (REPEATS.length > 32) console.error('more than 32 different texture repeats (m) for the ground');

/** Prop types in the chunk prop list (positions measured unless listed as approximated in docs/architecture.md). */
export const PROP = { TREE: 0, LAMP: 1, BENCH: 2, BIN: 3, BIKE_RACK: 4, TERRACE: 5, STATUE: 6, FOUNTAIN: 7, PARASOL: 8, CONTAINER: 9 };
export const PROP_NAMES = ['tree', 'lamp', 'bench', 'bin', 'bikeRack', 'terrace', 'statue', 'fountain', 'parasol', 'container'];

/** Network edge flags. */
export const NET = { FOOT: 1, CYCLE: 2, CAR: 4, STEPS: 8, BUS: 16, BOAT: 32 }; // BUS: a lane for buses only (roads for cars are for buses too). BOAT: water routes, added by the browser from places.boat
export const SUN = [-0.42, 0.62, 0.66]; // direction towards the sun (south-west, about 38 degrees up); lightmaps are baked with it
