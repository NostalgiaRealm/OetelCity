# Bus stops and travel information

What stands at a stop, where that comes from, and how the displays work. The timetable behind it: `src/transit/dienst.js`.

## Files
| file | what |
|---|---|
| `tools/modules/haltes.mjs` | bake: raised kerb, white blocks, tactile tiles, places of pole, shelter, display, bin, bench, cycle stands; collision |
| `tools/modules/haltes/station.mjs` | bake: bus station on the Stationsplein, platforms A to I, the concrete portal with its signs |
| `tools/modules/haltes/kader.mjs` | the frame of one stop: metres along the kerb and away from it |
| `src/transit/halte/index.js` | the part of the city (`world.haltes`): pools of things, what is drawn near the player |
| `src/transit/halte/vorm.js`, `doek.js`, `punten.js`, `vel.js`, `lijst.js` | shapes, drawings on canvas, dot letters, the shared textures, departure lists |

## Departure list for a phone, a map or a board
`world.haltes.bij(x, z, { straal: 80, n: 12 })` gives everything that leaves from the stop near x, z, with real delays of vehicles near the player: name, bays, clock and rows `{ line, destination, via, klok, minutes, late, here, platform, color, text … }`. All fields: top of `lijst.js`. It returns null when there is no stop within `straal` metres.

## Where it comes from
**Measured**
- Which stops there are, their place, kerb height (187 of them 18 cm, 64 of them 12 cm), length and width of the raised part, tactile tiles, guide line, marked kerb, shelter with or without advertising, bench, bin, cycle stands, display: stop register CHB (NDOV Loket, open data) in `public/ov/dienst.ocb`.
- Where the kerb runs: the road surfaces of the BGT. The raised kerb follows them exactly; its length comes from the register and it is laid where the map has pavement beside the kerb, as near as possible to the pole. A cycle lane between road and pavement counts as carriageway.
- Shelters: outline from the BGT (building installation "luifel", 3.1 to 7 m long, beside a stop, not against a house; the general bake does not draw these any more), otherwise the middle of the outline in OpenStreetMap. Stops with a shelter in the register but without a measured place get one 3.5 m behind the pole, the middle value of the measured ones.
- Portal of the bus station: AHN laser. Top 10.6 m above the paving, slab 2.4 m wide, underside of the lower beam 6.7 m. The bays: aerial photo 2026 (Beeldmateriaal). The BGT draws the platforms about 0.9 m too wide on the east side; they are cut to 1.85 m (the register says 1.7 to 2.5 m).
- Displays of the railway stations: place, direction, size and kind from ProRail (`public/ov/displays-trein.json`). Rosmalen and Oost have no displays above the platform, only a list on a post.

**From photos** (looked at, not used in the game)
| what | photo |
|---|---|
| display on a post, stop panel, blue bin, grey shelter | Wikimedia Commons, "Arriva Bravo VDL Citea SLF-120 Electric 9504 17-10-2021", Robbie Klinkenberg, CC BY-SA 4.0 |
| blue shelter with showcase and name on the end | "Abri Eimeren", Andre Engels, CC BY-SA 4.0; "Halte De Vliert-III", Spoorjan, CC BY-SA 3.0; KartaView, Zuid Willemsvaart, 11 April 2025 |
| portal and hanging signs of the bus station | "Arriva 0910 te 's-Hertogenbosch", Lijn 45, CC BY-SA 4.0 |
| list display on a post at Oost | "Station 's-Hertogenbosch Oost (2024)-5" and "-7", Sneeuwvlakte, CC BY-SA 4.0 |

Sizes from these photos are derived from things of a known size in the same picture: about 5 cm uncertain.

**By rule**: the pole stands 0.6 m from the kerb at the nose of the bus, the tactile field at the front door, the display between pole and shelter, 1.55 m from the kerb. Everything is tested against the map: nothing on the carriageway, on a cycle path, in water or in a wall. A stop whose point in the register lies in front of a side road moves along the kerb to its pavement. A shelter in the verge gets a slab of tiles. Where the register has a raised kerb and the map only a verge, the platform gets length and width from the register. Stops without any bus in the timetable are drawn only when there is a kerb beside their point in the register; the others are out of use or misplaced. What found no free place is named in the bake log (`geenplek`). White road paint that the photo analysis of the streets found on a raised kerb or in the bus station (light kerbs, patches of sun) is taken out there.

**Invented**: posters, the free lines on the displays (`world.haltes.regels`), the look of the timetable sheet, place of bench and bin on the platforms of the bus station, that the display hangs on the post of the portal there, and the large overview of all bays on the square (no source shows one). The layout of the train screens follows what is usual in the Netherlands; no free photo of the screens of this station was found. Logos of companies are left out.

## Displays
| kind | shows |
|---|---|
| bus stop (LED, both sides) | next five buses: line, direction, minutes, from 60 minutes the time, bus symbol when it stands there; clock; a last line that changes every 10 s: a delay of 2 minutes or more, the letter of the bay, or a free line |
| overview of the bus station | next ten buses of all bays with bay letter |
| train, above the platform | next train of that track (part a or b): time, delay, kind, direction, via, the train after it, clock where ProRail lists one |
| train, hall and list on a post | next trains of the station with track and delay |
| advertising screen on the platform | one of the invented posters |

The timetable sheet on the pole is the real timetable of today of that stop, readable from close by.

## How it stays cheap
Things that stand still are instances in pools with a simple shape from 34 m (low) or 60 m. All texts together are two draw calls: one texture of 2048 x 2048 (1024 on low) with fixed places for panels, names, screens, and one small texture with a byte per LED. Four times a second the nearest things are chosen; only a text that changed is drawn again, at most three per turn. Texts exist up to 34 m (panel), 85 m (bus display) and 90 m (train screen) on high quality; less on medium and low (`VER` in `index.js`).
