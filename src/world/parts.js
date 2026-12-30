// PLUG-IN HOOK for everything that is added to the city in the browser: instanced street furniture, trees, stops, displays, buses, trains ...
// Put your code in a folder of your own (src/world/straat/, src/world/groen/, src/transit/...), import it here and add it to PARTS, one line each.
// Changes: 27 Dec: the city streams (many tiles); new: far(t), replaces, t.full(), c.ox/c.oz, t.extra. Everything that worked before still does.
//
// part = {
//   name: 'straat',                        // the name your bake module uses for extra.<name>
//   replaces?: ['trees']                   // what the world must no longer draw itself because you do: 'trees' (full detail), 'farTrees' (distance), 'signs' (names on shops)
//   init?(world)                           // once, at the start: make shapes, materials and pools. May be async (fetch a timetable); load/tile/far/update start when it is ready
//   load?(c) => dispose function | void    // a chunk of 128 m appeared in full detail (within 110 / 170 / 260 m of the player, by quality)
//   tile?(t) => dispose function | void    // the data of a tile of 1024 m arrived (within 1000 / 1300 / 1500 m): heights, streets, network, places
//   far?(t) => dispose function | void     // the simple version of a tile arrived (within 380 / 620 / 900 m), t.far = { meta, streams }: for what you must see in the distance
//   update?(dt, world)                     // every drawn frame. Allocate nothing here
// }
// Chunks and tiles come and go all the time while the player moves: whatever load, tile or far makes, the function it returns must take away again.
// A part that throws is reported in the console and left out; the city goes on.
//
// c (chunk):  i, j        chunk numbers in the whole city (east, north); c.key is one number for both, use it as key for pools
//             cx, cz      its centre in world metres; x0, x1, z0, z1 its borders
//             ox, oz      the middle of its tile in world metres. BAKE DATA IS TILE-LOCAL: world x = local x (east) + c.ox, world z = c.oz - local y (north), or local z (south) + c.oz
//             group       THREE.Group at (cx, 0, cz): add your own meshes here, chunk-local coordinates. Dispose what you made yourself
//             meta, x     x = what your bake module put in extra.<name> of this chunk (undefined when it put nothing there). meta.signs, meta.pois, meta.props are in world metres already
//             streams     typed arrays: what bake modules put in bin.<name>, and whatever parts-worker.js added; streams.trees = x, y, z, height, rotation, tint per tree in world metres
//             tile        the tile it lies in (see t)
//             world, mat, quality, ground(x, z, y)
// t (tile):   tx, ty, key ('0_0'), id, x, z (centre in world metres), x0, x1, z0, z1, url (folder of its files), group (THREE.Group at (x, 0, z)), core, world, mat, quality, ground
//             places                      spawns, parking, landmarks, boat: world metres. The path network is world.query.net (net.js)
//             far                         null, or { meta, streams } of far.ocb: streams.tree = x, z in 1/32 m from the middle of the tile, height in 1/128 m; order: any
//             full(i, j)                  is that chunk (city numbers) drawn in full detail now? Then its distant version must not be there too
//
// world:      quality 'low' | 'medium' | 'high'      camera, renderer, scene      time (s, drawn time)      city (districts, search: city.js)
//             near    distance (m) of full detail      focus {x, z} the player      seen(x, z, r) is a circle on the ground in view? (cheap)
//             query   heights, surfaces, walls, network: see query.js
//             pool({...})             thousands of the same thing in one draw call, hidden behind the camera and in the distance, simpler shape far away: see pool.js. USE THIS for
//                                     everything that stands still and occurs often; a mesh per chunk and per type would cost hundreds of draw calls. A pool may be filled per chunk (c.key)
//                                     or per tile (t.key): filled in far(t) with all trees of a tile it shows the right shape at every distance and you need no load(c) for them
//             show(object, to, from)  draws an object only when the camera is between from (default 0) and to metres away. Forgets it by itself when you remove the object
//             onChunk(cb), onTile(cb) the same news for code that is not a part: see world.js
//             mat                     mat.city  baked city format (aP xyz * 256 and layer, aN normal and shade, aU, aC colour and seed); mat.prop, mat.mesh for pools
//             materials.js            HEAD, OUT, INSTANCE, make(): shader snippets, so that your own shader has the same light and haze. Ordinary three.js materials work too
//
// Heights: ground(x, z) is the street: the lowest walkable level. Under or on a bridge or viaduct give the height you are at as y: you get the level at your feet (at most 0.6 m above y).
// Things that move over the whole city (buses, trains) exist everywhere, but heights and walls are known only near the player: query.hasTile(x, z), query.isLoaded(x, z). Draw nothing outside.
// Walls and posts that stop the player: in the bake, push {a, b, k} to ctx.segs, or a circle to the stream bin.circ of the chunk, shared by all modules:
//     (ch.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(x * 128, z * 128, r * 128, y0 * 64, y1 * 64)   x, z from the chunk centre (z = south), y in m NAP; y0 = y1 = 0: any height
//   The rule stays: nothing may stop the player without something to see.
// Speed: load() runs one part per frame, keep it under 2 ms; do heavier work in the bake or in parts-worker.js. Draw calls count more than triangles: target for all parts together
//   under 60 on 'low'. Make 'low' (phones) lighter: fewer things, simpler shapes, shorter distances.
// Test: node tools/stad/kijk.mjs shows parts as the game does (every tile you ever baked); node tools/stad/speel.mjs plays with real keys.
import { ov } from '../transit/index.js';
import { haltes } from '../transit/halte/index.js';
import { draden } from './spoor/draden.js';
import { seinen } from './spoor/seinen.js';
import { overwegen } from './spoor/overwegen.js';
import { hekken } from './spoor/hekken.js';
import { stalling } from './spoor/stalling.js';
import { groen } from './groen/index.js';
import { gras } from './groen/gras.js';
import { sport } from './groen/sport.js';
import { straat } from './straat/index.js';
import { lichten } from './straat/lichten.js';
import { lampen } from './straat/lampen.js';
import { verlampen } from './straat/verlampen.js';
import { borden } from './straat/borden.js';
import { molens } from './werk/molens.js';
export const PARTS = [straat, lichten, lampen, verlampen, borden, overwegen, ov, haltes, draden, seinen, hekken, stalling, groen, gras, sport, molens];
