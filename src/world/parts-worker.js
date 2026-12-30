// Work of parts (parts.js) that is too heavy for the main thread. Runs in the worker while a chunk is unpacked, before load() gets it. No three.js and no DOM here.
// { name, prepare({ meta, x, streams, ground(x, z), i, j, cx, cz, ox, oz }) }  may add typed arrays to streams (they are handed over without a copy) and data to meta.
//   Names as in parts.js: x = extra.<name> of your bake module, ox, oz = middle of the tile in world metres (bake data is tile-local), ground in world metres.
//   Example: turn the packed positions of streams.lampen into a Float32Array streams.lampF with world positions and heights.
export const PREPARE = [];
