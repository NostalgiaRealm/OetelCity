# Where the whole city stands (27 December 2026)

The whole city is finished and on `main`: `npm run dev`. Tiles: `public/stad/70cb6f6ea682/`, 108 squares, 548 MB (not in Git; `npm run bake:stad` makes them again). Before it: tag `voor-de-hele-stad` (the history and its tags are not on GitHub). Online since 27 December 2026 at <https://www.nostalgiarealm.com/oetelcity/>: [online.md](online.md).

## What is in it
- Data: all open data of the municipality and the national registers (`data/raw/stad/`, not in Git) cut into 108 tiles, photo index, fact sheets per district ([city-data.md](city-data.md)).
- Every district had its own builder, most of them two to four rounds: Binnenstad, station area and Paleiskwartier, West, Zuid, Muntel and Vliert, Noord and Orthen, Maaspoort, Rosmalen, Engelen with Haverleij and Bokhoven, Hintham and Aawijk, Empel and De Groote Wielen. The four squares of the Autotron and the west of Bokhoven are in.
- Buildings newer than the 3D model come from the building register (`tools/stad/jong.mjs`), with models by hand for the largest.
- Buses and trains on the real timetable, stops with displays that follow that timetable, traffic, parked cars, boats, people, day and night by the real clock.

## Checks on this version
| Check | Result |
| --- | --- |
| `tools/stad/wegen.mjs`: every road and path meets a step, wall or fence | cars 544 places on 1,120 km, cycle 226 on 344 km, foot 1,061 on 572 km (first count: 1,699, 437 and 2,266) |
| `tools/stad/muren.mjs`: something stops you but nothing is there to see | houses 280 of 2,495,032 m, nearly all in pieces of at most a few metres, fences 1,098 of 2,358,246 m, quays 0 |
| the same: places where you walk into a house | 40, of which the largest were tried with real keys: you stop at the wall |
| `tools/stad/hangraam.mjs`: windows and doors without a wall behind them | 0 of 789,534 (version before it: 74) |
| `tools/stad/aankomst.mjs`: arriving at a landmark from the map | camera blocked at 0 of 444 (before: 210), building or bridge in sight at 315 of 325 (before: 4), work of art at 118 of 119 (before: 0) |
| addresses without a building | 726 of 94,268, mostly garages, courtyards and building sites |

What is still wrong or missing: [open-punten.md](open-punten.md). What was not tested: "Tested" in [README.md](../README.md). No tests or performance runs since then.

## Working on it
1. `bash tools/stad/nieuw.sh <name>` makes a working copy with branch `stad-<name>`. Ownership of files: table in `docs/city.md`. Deliver with `bash tools/stad/lever.sh "what you did"`.
2. `node tools/stad/stad.mjs --droog` tells which squares a change touches. Changes to `src/` that the bake does not use touch none.
3. A new version online: `npm run publiceer`.
The municipal design policy pages refuse automated reading (403): do not use them.
