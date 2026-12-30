# OetelCity architecture

The municipality of 's-Hertogenbosch, 108 squares of 1024 m that stream in around the player. Three.js, Vite, plain JavaScript modules.
No physics library: the world is a height field with decks above it plus vertical walls, which the query code handles directly.
`docs/city.md` is the agreement about the whole city (tiles, files, levels, who owns what) and goes first where the two differ. Without
`public/stad.json` the game shows the first version, one square around the Markt from `public/world/`.

## Commands

| Command | Does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Development server |
| `npm run build` / `npm run preview` | Production build in `dist/` / serve it |
| `npm test` | Data and collision checks in Node, no browser |
| `npm run shots [-- name…]` | Screenshots of fixed views into `shots/` (build first) |
| `npm run perf [-- --cpu=8 --quality=low --speed=12 --routes=street,boat]` | Performance run (build first) |
| `node tools/smoke.mjs` | Load the build in Chromium, Firefox and WebKit |
| `npm run data:fetch` | Download source data into `data/raw/` (about 255 MB, not in Git) |
| `npm run data:bake` | Turn `data/raw/` into `public/world/` (about 15 s; the first time longer, for the baked light). `OETEL_OUT=<folder>` writes somewhere else, so the running game is left alone |
| `node tools/fetch-monuments.mjs` | Lists of monuments, addresses and reference photos into `data/raw/ref/` (only to look at, not in Git) |

The baked files in `public/world/` are part of the project, so gameplay work needs neither fetch nor bake.
Overwrite files in `public/world/` in place, never delete and recreate the folder: a running dev server then stops serving the blocks and
the player cannot move. If that happens, restart the dev server.

URL parameters: `quality=low|medium|high`, `scale=fixed` (no adaptive resolution), `fly` (debug camera, no gameplay), `debug` (exposes `window.engine`; always on in dev),
`stad=<version>` (another city in `public/stad/`, for test cities), `plek=x,z,heading` (start there, heading in degrees),
`view=x,height,z,yaw,pitch` (debug camera only; height above the street, `=h` above NAP, `^h` above the highest surface).

## Who owns what

| Path | Owner |
| --- | --- |
| `src/game/**` | **Gameplay/UI developer.** `src/game/index.js` is the plug-in point |
| `index.html` | Shared: loading screen and the `#app` container. UI markup and styles can go here |
| `src/core/*`, `src/main.js` | Engine and loading screen. Change only when a hook is missing |
| `src/world/**` | World: streaming, materials, queries |
| `src/debug/flycam.js` | Throwaway camera, only used with `?fly` |
| `tools/**`, `public/world/**` | Data pipeline. Never edit `public/world/` by hand |

## Plugging in gameplay

```js
// src/game/index.js
import { player } from './player.js';
export function registerGame(engine) { engine.register(player); return true; } // true = gameplay moves the camera

// src/game/player.js
export const player = {
  name: 'player',
  init(engine) { /* world around the start point is loaded; add meshes to engine.scene */ },
  fixedUpdate(dt, engine) { /* simulation, always 1/60 s */ },
  update(dt, alpha, engine) { /* once per drawn frame: interpolate with alpha, move the camera */ },
};
```

- `engine`: `scene`, `camera`, `renderer`, `world`, `query`, `time`, `paused`, `quality`, `register(module)`.
- Rendering has no frame cap. Game speed must only depend on `fixedUpdate`.
- **Call `engine.world.setFocus(x, z)` every frame** with the player position. It drives streaming.
- Standard three.js materials work: the scene has a sun, a hemisphere light and fog matching the city shaders.
- Gameplay objects have no real-time shadows. Use a blob shadow under people and vehicles.
- Draw crowds and stalls with `InstancedMesh`. Measured use by the world itself is listed under "Performance".

## Coordinates

- 1 unit = 1 m. `x` = east, `y` = up in metres above NAP, `z` = south (north is −z).
- Origin = RD New (EPSG:28992) 149230, 411175 on the Markt: `rdX = 149230 + x`, `rdY = 411175 − z`.
- The city is about 11 × 9 km; `query.inBounds(x, z, margin)` and `world.city.inside(x, z, margin)` tell where it ends.
- Tile `(tx, ty)` has its centre at `(tx · 1024, −ty · 1024)`. Chunks have numbers over the whole city: `i = 8·tx + 0…7` east, `j = 8·ty + 0…7` north.
- Heading is a compass angle in radians: 0 = north, π/2 = east. Forward = `(sin h, −cos h)`; for a mesh facing −z use `rotation.y = −h`.

## Gameplay API (`engine.query`, source `src/world/query.js`)

Levels: the city has roads above each other. Every question about ground, surface or walls takes the height `y` of the feet of whoever asks as its **last**
argument. You stand on the highest surface at most 0.6 m above `y`; walls only count at the height of the body. Without `y` you get the street, also below a
viaduct. Keep the height of everything that moves and pass it on:
`q.moveCircle(x, z, dx, dz, r, MASK.LAND, out, y); y = q.groundHeight(out.x, out.z, y);`

Ground

| Call | Returns |
| --- | --- |
| `groundHeight(x, z, y)` | Walkable height; `y = Infinity` gives the highest level |
| `groundNormal(x, z, out, y)` | Unit normal |
| `surfaceId(x, z, y)` / `surfaceAt(x, z, y)` | `SURFACE` id / `{id, name, y, bridge, waterBelow, loaded}` |
| `ceiling(x, z, y)` | Underside of the lowest deck above you, `Infinity` in the open air |
| `streetName(x, z)` | Street name or `''` |
| `isLoaded(x, z)`, `inBounds(x, z, margin)` | Do not simulate where `isLoaded` is false: there is no collision yet |
| `hasTile(x, z)`, `loadedAhead(x, z, heading, max)` | Heights and streets known here (much wider) / metres that are loaded in a direction, to limit speed |

`SURFACE`: ROAD, CYCLE, PAVEMENT, PEDESTRIAN, PARKING, STAIRS, GREEN, YARD, WATER, BUILDING.

Water

| Call | Returns |
| --- | --- |
| `waterLevel(x, z)`, `waterName(x, z)` | Water height, also in tunnels, `null` when there is none near / name of the water, `''` when it has none |
| `isBoatWater(x, z)` | True where a boat can float, covered or open |
| `isCovered(x, z)`, `headroom(x, z)` | Under a bridge, street or building, and the free height (approximate in vaulted streams, exact under bridges) |
| `boatRoutes` | `[{name, pts: [[x, z, covered], …]}]` along the middle of the water |

In a tunnel `groundHeight` is the street above. A boat must take its height from `waterLevel`.

Collision (walls are vertical and have a height)

| Call | Use |
| --- | --- |
| `moveCircle(x, z, dx, dz, r, mask, out, y)` | Walking and two-wheelers; slides, cannot tunnel |
| `resolveCircle(x, z, r, mask, out, y)` | Push a circle out of walls |
| `resolveCapsule(x, z, heading, half, r, mask, out, y)` | Cars and boats; total length `2 × (half + r)`; also returns `turn`, a small heading correction |
| `raycast(x0, z0, x1, z1, mask, ya, yb)` | 0–1 along the line; `ya`, `yb` = heights of its ends; for a follow camera |

`out` is `{x, z, hit, nx, nz}`. For a fast car, split the move into steps shorter than `r` before calling `resolveCapsule`.
Masks: `MASK.LAND` (default; quays block), `MASK.LAND_CAN_FALL_IN_WATER`, `MASK.BOAT` (banks and tunnel walls).
Building walls come from the drawn meshes: landmarks are cut at 0.6 m above the ground, other houses use their outline where the raster says
"building" on one side only. Near the end of the bake `volgen` (`tools/lib/zicht.mjs`) makes these lines follow what is drawn, seen at the height of the body:
a line in the open, before a recessed ground floor or across a passage goes away, a new one comes along the wall that is drawn behind it, and every way
into a house is closed again along the drawn wall. A real hole gets a wall that you can see; where a roof is level with the street, a railing. A fence without
anything to see goes too, unless it guards a drop. Rule: nothing may stop the player without something to see. `tools/stad/muren.mjs` counts in a baked city
where that still happens, and where one could walk into a house. The edge of the city has barriers (`src/game/edge.js`).

Places (tiles within about 1.5 km; `landmarks` of the whole city)

| Call | Returns |
| --- | --- |
| `spawns(type)`, `nearestSpawn(type, x, z)` | `{x, z, heading}` for `player`, `car`, `bicycle`, `scooter`, `fatbike`, `boat` |
| `parkingBays` | `[[x, z, heading], …]` |
| `landmark(id)`, `landmarks` | `stadhuis`, `moriaan`, `kleine-winst`, `jeroen-bosch`, `puthuis`, `olv-huisje`, `sint-jan`, `kunst-*` |
| `markt`, `inPolygon(x, z, polygon)` | Outline of the square, for market stalls and crowds |
| `net` | The path network of all loaded tiles as one: `near`, `nearest`, `next`, `route`, events when tiles come and go. Manual at the top of `src/world/net.js` |

Loaded area only (use `engine.world.onChunk(cb)` to add and remove things together with a chunk)

| Call | Returns |
| --- | --- |
| `pois(x, z, r)` | Shops, cafés and so on: `{name, cat, kind, x, z, door, facing, width, terrace}` |
| `facades(x, z, r)` | Street-facing facade edges: `{x0, z0, x1, z1, width, nx, nz, base, eave}`, for Oeteldonk flags |
| `props(x, z, r)` | Furniture and trees that are already drawn: `{type, name, x, z, rot, size}` |

The whole city: `engine.world.city` has neighbourhoods (`at(x, z)`), the search list, names and map pictures (top of `src/world/city.js`).
Trees, street furniture, trains, buses and other things that come with a chunk or a tile hook in through `src/world/parts.js`.
Going somewhere: `player.teleport(x, z, y, doel)` loads the place behind a loading screen and looks for a safe spot with room behind it for the camera. With `doel` = `{x, z, kind, top?, name?}` the player came to look at something: he stands in front of it and faces it (`src/game/aankomst.js`: distance, open space, fences, posts and trees count). The search on the map gives a `doel` for everything except streets, areas, parks, water and stops; five places have a viewpoint of their own (`VAN` in `src/game/kaart/zoek.js`).

## Data flow

```
tools/fetch.mjs   PDOK, 3DBAG, OSM  ->  data/raw/ + sources.json (URL, size, SHA-256)
tools/stad/fetch.mjs, snij.mjs, jong.mjs   the same for the whole city, cut per tile, plus the buildings newer than the laser flight  ->  data/raw/stad/
tools/bake.mjs    rasters 0.5 m, ground, water, buildings, places  ->  public/world/
tools/stad/stad.mjs   every tile, search list, map     ->  public/stad/<version>/ (docs/city.md, "City files")
src/world/worker.js   fetch, gunzip, decode, walls, trees, off the main thread  ->  typed arrays
src/world/world.js    what is needed now, load and unload  ->  meshes, query.js, net.js, parts.js  ->  gameplay
```

| `src/world/` | Does |
| --- | --- |
| `world.js` | Streams the city: a list of what is needed, most urgent first, looking 3 s ahead in the direction of travel. Drops what is behind |
| `distance.js` | Everything beyond the full chunks: `far` buildings, then the `ver` skyline, ground, fog. Swaps without holes |
| `query.js`, `heights.js`, `walls.js` | Heights, surfaces, levels and collision of what is loaded |
| `net.js`, `city.js` | The joined path network; the whole city (neighbourhoods, search, map pictures) |
| `layers.js`, `texture-worker.js`, `textures.js` | The texture array: drawn in workers, uploaded a few layers at a time |
| `parts.js`, `plug.js`, `pool.js`, `parts-worker.js` | Hook for other builders: things that come with a chunk or tile, thousands of equal things in one draw call |
| `licht.js`, `ramen.js`, `schijnwerpers.js`, `perronlampen.js`, `straat/verlampen.js` | Light in the dark, see "Day and night" |
| `dak.js` | The lowest drawn roof above every square metre, for the camera (`query.roof`) |

| Reach in metres | `low` (phones) | `medium` | `high` |
| --- | --- | --- | --- |
| Full detail, walls, surfaces | 110 | 170 | 260 |
| `far` buildings | 380 | 620 | 900 |
| `ver` skyline | 1300 | 1900 | 2600 |
| Heights, streets, network, spawns | 1000 | 1300 | 1500 |

The player can never outrun the city: vehicles slow down to what `loadedAhead` allows, and nothing is simulated where the ground is missing.

| File of a tile | Contents |
| --- | --- |
| `core.ocb` | Ground heights every 4 m, street names, water levels |
| `places.ocb` | Spawns, landmarks, parking, networks, boat routes |
| `c/i_j.ocb` | One 128 m chunk: meshes, 0.5 m surface raster, decks, walls, baked light, props, facades, POIs. `i` counts east, `j` north |
| `far.ocb`, `ver.ocb`, `map.webp` | Simple distant buildings, the skyline, and the ground picture |

`.ocb` files are gzip-compressed by the bake and decoded in the worker. A server must send them as plain files, without
`Content-Encoding`. The worker waits and retries on HTTP 429 and 503. The game contacts no other server.

The light is cached in `data/raw/lightmap-<hash>.bin`; the hash changes when heights or buildings change.

Rendering uses a few small shaders, one texture array generated in code (at most 256 layers, the most a phone is sure to hold; 256 px, on `low` 128 px) and sunlight baked per chunk from AHN heights.

## Measured and approximated

Measured: building shapes and heights (3DBAG), ground and bridge heights and tree heights (AHN), surfaces, water outlines, trees and
bins (BGT), average roof and ground colours (aerial photo), names, benches, statues and paths (OSM).

Approximated:

- **Facades.** `tools/lib/facade.mjs` draws every street front from a small description: storeys, bays, window type, bands, gable or cornice, shop,
  door, dormers. `data/facades/*.json` holds descriptions made from photos, by BAG number (fields in `data/facades/README.md`). A house without
  one gets an invented description that fits its measured width, height, roof shape and year. Shop names are real, their colours and boards are not.
- **Landmarks.** `tools/lib/landmarks.mjs` is the register; the models are in `cathedral.mjs`, `landmarks-markt.mjs` and `landmarks-stad.mjs`.
  A landmark replaces the generated front of its building (`keep` says which 3DBAG faces stay) and brings its own distant version. `open` keeps recesses walkable and `NO_FENCE` drops register fences that stand in a gate. Plans and
  heights are measured (3DBAG, AHN), ornament is simplified from photos.
- **Binnendieze.** The course comes from BGT and OSM. Seven stretches in `tools/water-gaps.json` were widened to let a boat through; two
  of them (about 24 m and 10 m) have no BGT water and follow the OSM tunnel lines. Vault shape and clearance are estimates, because
  aerial height data cannot see into tunnels.
- **Water levels.** One level per system: 2.78 m NAP for the canals, 2.34 m for the rivers. Individual measurements vary by a few decimetres.
- **Street lamps** stand where the municipality registered them (about 33,000); the models, the colour of the light and its reach are chosen. Terraces are
  placed at food and drink places.
- **Garden walls and fences** have fixed heights. Trees without a usable measurement are 4.5 m.

## Known gaps

- Passages through buildings are open where the map or a photo shows them; a few are still closed (`docs/open-punten.md`).
- Waters with another level, behind locks and weirs, are not connected for boats.
- A thin slit of light is visible beside some tunnel portals.
- No roofs and no interiors to walk on. At most three levels above the ground per 128 m.
- No sound. People, vehicles, stalls and flags belong to `src/game/`, not to the world data.
- Firefox is untested: the installed Playwright Firefox crashes on any WebGL2 page on this machine, including an empty one.

## People, map and turbo

- `src/game/people*.js`: bodies, hair, faces and clothes are combined per person (`people-cast.js` decides who walks around); drawn with instancing.
  `crowd.nearby(x, z, r)` gives the characters with a line of text.
- `src/game/map.js`: the big map with names and search.
- The fatbike's turbo is a held input (Shift, or the button on touch screens).

## Day and night

`src/core/dag.js` reads the clock of the city (`src/transit/klok.js`, the same one the timetable uses), calculates where the sun and the moon stand and
sets the shared light. The switch "Altijd dag" in the settings keeps it day. For tests: `?dag=1` (always day), `?dag=0`, `?tijd=2026-12-27T19:00`.

- **Shadows** are baked for one direction of the sun. Above 8 degrees the light is exactly that of the day; lower down only colour and strength change,
  and after sunset sky, moon and lamps are left. Disc and glow of the sun and the moon stand where they really are.
- **Lamps near the camera.** `licht.js` draws all lamps and headlights within some 380 m (190 m on `low`) into one picture seen from above (1 m per pixel). Every shader looks
  that picture up with `lamp(world position)`, so the number of lamps costs nothing per building. A lamp under a deck also lights the street above it a little.
- **Lamps far away.** `lampen.ocb` holds all lamps of the city (95 kB, made at the end of the bake by `tools/stad/lampenlijst.mjs`) and is fetched when it first
  gets dark: one draw call of points.
- **Windows.** `ramen.js` tells which texture layers show glass with a room behind it and what kind of room. The shader picks lit rooms by place, so they
  stay the same while you walk past. How many are lit at what hour is an estimate (`UREN` in `dag.js`).
- **Floodlit monuments** (`schijnwerpers.js`): only the front of the Noordbrabants Museum is documented (permit gmb-2017-47297), the other four are assumed.
- **Platforms** (`perronlampen.js`): a lamp every 13 m along the measured platforms; the distance is assumed.

Rules for new shaders:

- Add `lamp(world position)` to the light, and multiply every colour that does not depend on `hemi`, `uSky` or `uSunCol` by `uDag`, or it stays bright at night. Things that shine by themselves (displays, lamps) stay as they are.
- A new texture layer with windows needs a line in `ramen.js`; the glass is found by itself (`glass()`, `ruit()`, `vak()` or bluish pixels that are not tinted).
- `kijk.mjs` always shows day unless a view is called `name@19:00=...`; `speel.mjs` takes `--tijd=2026-12-27T19:00`.

## Camera

The follow camera (`updateCamera` in `src/game/player.js`) casts one ray along its line and two beside it against the walls, one against lamp posts, trees and
columns in the last metre, and stays below `query.roof`: canopies, passages through buildings, station roofs and vaults.

## Performance

The numbers below were measured before the detailed facades, landmarks and people were added (Git tag `prototype-1`). The world now has almost
90 % more building triangles (968,000 against 517,000), and the crowd takes more draw calls. Measure again before relying on them.

Target: at least 30 FPS at 800 × 360 CSS pixels, DPR 2 (1600 × 720), CPU throttled 8×, 100 % render scale.

World only, without the gameplay modules, measured on 2026-12-24 in headless Chromium 158 on an AMD RX 6700 XT, `low` preset, moving at
16 m/s so that chunks load and unload:

| | Street route | Binnendieze route |
| --- | --- | --- |
| Average FPS (display limit 60) | 60 | 60 |
| Frame time p95 / p99 / max | 18.4 / 19.5 / 27.6 ms | 18.5 / 20.1 / 31.6 ms |
| Main-thread time in the frame callback, p50 / p99 | 1.5 / 4.1 ms | 1.2 / 5.0 ms |
| Draw calls p50 / max | 68 / 116 | 88 / 123 |
| Triangles p50 / max | 148k / 226k | 153k / 193k |

- **The GPU was a desktop card.** The throttle slows only the CPU, so phone GPU speed is unknown until it is tried on a real phone.
- Download before the first frame: about 1.1 MB (148 KB of it JavaScript). Distant city and map add 0.6 MB right after. All world data: 8.6 MB.
- Repeating both routes (an earlier build of the same day) ended at the same number of geometries, textures and chunks, with the JS heap at 6.5 MB.
- `npm run perf -- --game=1` includes the gameplay modules. `?fly` in the URL shows the world with the debug camera only.

### Full game

`node tools/perf-game.mjs [--quality=low,high] [--cases=market,carnival,car,boat] [--alloc] [--leak]` plays the real game with an autopilot.
Same target and machine, 2026-12-24, all cases at the 60 FPS display limit:

| Preset, case | Frame p99 / max | Main thread p50 / p99 | Draw calls max | Triangles max |
| --- | --- | --- | --- | --- |
| low, market | 18.2 / 23.9 ms | 2.3 / 5.4 ms | 95 | 235k |
| low, carnival | 18.1 / 18.2 ms | 2.3 / 5.7 ms | 99 | 217k |
| low, car | 18.2 / 19.4 ms | 2.5 / 7.3 ms | 67 | 187k |
| low, boat, 81 % covered | 18.1 / 18.4 ms | 3.8 / 7.1 ms | 145 | 250k |
| high, market | 18.1 / 18.4 ms | 3.0 / 7.1 ms | 123 | 453k |
| high, carnival | 18.1 / 20.5 ms | 2.6 / 5.7 ms | 121 | 422k |
| high, car | 18.1 / 18.4 ms | 2.5 / 7.9 ms | 92 | 393k |
| high, boat, 80 % covered | 18.2 / 18.4 ms | 4.9 / 8.2 ms | 174 | 437k |

Rules that keep it there: per-agent code in `crowd.js` writes poses through a scratch array instead of creating objects, parked cars are
split into tiles so they can be culled, the UI touches the DOM only on change, and the sky is drawn last. Keep the market mesh indexed.

Known issue: the Playwright WebKit build on Linux freezes when antialiasing and anisotropic filtering are combined, which is what the
`medium` and `high` presets do. `low` (all touch devices) works. Real desktop Safari has not been tried.
