# The buses of 's-Hertogenbosch: which ones drive here, how they look, how they are made

Situation since the new concessions of 13 December 2026. Lines, numbers of trips and timetable: `docs/ov.md`. Data per type: `src/transit/bus/types.js`.
Marks: **[R]** vehicle register RDW (open data), **[M]** maker's data sheet or seat plan, **[W]** OV fan wiki, **[P]** press release or news, **[F]** seen or measured on photos (about 5 cm), **[A]** assumption, **[V]** invented.

## Who drives
- **City and region: concession Oost-Brabant**, 13 December 2026 to 2039, Arriva under the brand Bravo, with Van Driel and Kupers as sub-contractors [P][W]. All buses are battery-electric, only the neighbourhood vans are not. Depots: 's-Hertogenbosch, Uden, Tilburg, Kaatsheuvel [W].
- **Line 181** belongs to West-Brabant (Bravo, Arriva), **165 and 166** to Achterhoek-Rivierenland (RRReis, Arriva) [W].
- **Neighbourhood buses** (237-240, 250): vans with 8 passenger seats and volunteers at the wheel [W].
- There are no night buses in the timetable. FlixBus calls at 's-Hertogenbosch, but stands in no open timetable and the place could not be confirmed: not in the game. For the on-demand service Bravoflex no vehicle could be found: not in the game.

## The types
| key | make and type | lines | length x height [R][M] | axles from the front axle [R] | doors [F] | seats | fleet numbers [W] |
|---|---|---|---|---|---|---|---|
| `ietram12` | Irizar ie tram 12 | 1, 2, 4 | 12.16 x 3.40 | 5.96 | 1+2+2 | 33 | 4761-4778 |
| `lf122` | VDL Citea LF-122 Electric | 3, 5, 7 | 12.20 x 3.24 | 6.35 | 1+2+2 | 35 | 4701-4740 |
| `lf181` | VDL Citea LF-181 Electric, articulated | 6 | 18.10 x 3.24 | 6.35 + 5.90 | 1+2+2 | 53 | 3043-3046 |
| `volvo7900e` | Volvo 7900 Electric (2020) | 8 | 12.00 x 3.30 | 6.00 | 2+2+2 | 35 | 4852-4858 |
| `u12` | Yutong U12 | 136, 137, 140, 150, 158, 159, 335, 6xx | 12.17 x 3.39 | 6.00 | 2+2 | 40 | 4501-4541 |
| `u13` | Yutong U13 | 330, 340 | 12.97 x 3.39 | 6.80 | 2+2 | 44 | 4651-4695 |
| `u15` | Yutong U15, three axles | 531, 532, 536, 540 | 14.95 x 3.39 | 7.15 + 1.60 | 2+2 | 54 | 4601-4644 |
| `le122` | VDL Citea LE-122 Electric | 181 | 12.20 x 3.19 | 6.35 | 1+2 | 46 | 9521-9562 |
| `le122rr` | the same in RRReis colours | 166 | 12.20 x 3.19 | 6.35 | 1+2 | 42 | 5301-5354 |
| `le135rr` | VDL Citea LE-135 Electric, RRReis | 165 | 13.50 x 3.19 | 7.25 | 1+2 | 50 | 5511-5532 |
| `sprinter` | Mercedes-Benz Sprinter | 238, 239, 240, 250 | 5.93 x 2.80 | 3.67 | 2 | 8 | 6951-6982 |
| `crafter` | Volkswagen Crafter | 237 | 5.99 x 2.75 | 3.64 | 2 | 8 | |

Width 2.55 m, tyres 275/70 R22.5 [R][M]. Which type drives which line comes from the wiki [W]; in reality they change now and then (a U13 was photographed on 531). The game always takes the usual one.
The Irizar ie tram 18 (4779-4799) drives in Tilburg only and is not modelled.

## Livery
- **Bravo:** red front (about #dc1018), the red runs back in a slanting line behind the front wheel and along the roof edge to a third of the length; behind that white; one dark band of windows. Low behind the last wheel overlapping planes in light blue, purple and red [F]. In reality these form a heart, the sign of the brand: here only slanted planes in the same colours.
- **Irizar:** other division: a silver arch from the headlights over the front to the roof edge, a thin light blue line along its inside and along the skirt, dark glass down to the skirt, covers over the wheels, a red mask with a V-shaped fold in front [F].
- **RRReis:** white, with a ribbon in green, blue and purple with rings along front and sides, at the rear over the windows [F]; the course is simplified.
- **Vans:** the Crafter after a photo of 6937 (RRReis colours: white), with the display in a box on the roof and a glass double door. In Bravo colours red in front and white behind, after an older neighbourhood bus (6725) [F]. No photo of the new Sprinters 6951-6982 was found; they are drawn like the Crafter with another nose [A].
- Left out: all names and signs (Bravo, RRReis, makers), slogans, web addresses, fleet numbers. Number plates have the right shape and colour but only blocks instead of characters.

## Displays
Front, right side and rear, LED [F]. VDL and Volvo: everything amber, number large, destination and "via" in two lines, without "via" one large line. Yutong: number in dark digits on a bright box in the line colour. Irizar: white digits on a box in the line colour, text orange-red. Colours of the lines from the timetable (OVapi). The font is our own.

## Charging
Irizar: more than 615 kWh, charged with a plug (Combo 2) in the depot [P]. On the photos of the other types there is no pantograph and no rails on the roof either, so there are none on the models; the bus station has no charging masts as far as could be found [F]. Roof equipment (batteries, air conditioning) lies behind the roof edge; its exact place is assumed [A].

## Measured, assumed, invented
- Measured: length, height, axles [R][M]; window line, doors, colour borders, lamps and front of Irizar, LF-122, LE-135, U12, U13 and Volvo on photos straightened to scale [F]. Seat rows of the U12 from the maker's plan [M]. Inside in red, purple and blue [P].
- Assumed: second door of U13 and U15 (from the U12), seat rows of the other types, overhangs of the vans.
- Rear ends: window, number display, lamps, plate and joints from photos of the same types in other cities [F]. In this livery no rear was found on a photo: white like the sides, on the Irizar red below the window like its front [A]. Rear of the vans [V].
- The red strip inside above the doors that blinks while they close is invented [V].
- Driver, passengers, which seat has which colour, and dirt are invented [V]. Nobody is based on a real person.

## In the game
`src/transit/bus/`: `bus.js` (what the engine uses; explanation at the top), `types.js` (data), `stijl.js` (outside per maker), `binnen.js` (inside), `ver.js` (far away), `vorm.js` (from a flat drawing of the skin to a rounded body), `delen.js` (wheels, seats, people, lamps), `tekst.js` (displays), `materiaal.js` (light, paint, glass).
No picture files: the colour borders are edges of the shapes. One bus costs 2 draw calls (articulated 4) at every distance, with 7,400 to 13,000 triangles near by, 1,230 to 1,860 from 60 m and about 100 from 200 m; shapes and materials are shared per type. The near shape of a type is built once, in a quiet moment; until then the bus shows its middle level.
Look at them: `node tools/stad/slot.mjs kijk node src/transit/bus/bladen.mjs name "u13;foto" 'lf122;deur;{"door":1}'` makes a sheet; views and states stand at the top of `bladen.mjs`. In the city: `tools/ov/film.mjs` (see `docs/ov.md`).

## Sources
- RDW open data: `opendata.rdw.nl` (`m9d7-ebf2`, `3huj-srit`), by number plate.
- Makers: Irizar ie tram (data sheet), Yutong U12 and U15 (en.yutong.com, with seat plan), EPD of the U13 (environdec.com), Volvo 7900 Electric (data sheet 2019), Busworld and Urban Transport Magazine on the new Citea.
- Press and news: Arriva press release of 13 December 2026, Omroep Brabant, sustainable-bus.com, bus-news.com.
- OV fan wiki `wiki.ovinnederland.nl`: pages on the concessions, types and lines, with photos of 3044, 3046, 4655, 4665, 4674, 4726, 4733, 4737, 4771, 4795, 4852, 4857, 2425, 2565, 5331, 6937, 8328, 9432. Wikimedia Commons: 3060, 4725, 4858, 6725, 8201; rear ends: VDL Citea LF-181 nos. 2362 and 2387 in Bordeaux (July 2026), `Yutong_U12_bus_in_Warsaw.jpg`, `Luxembourg,_Volvo_7900_Electric_(7).jpg`, a Volvo 7900 Electric in Malmö (24 February 2020), `BHNS-T1_(back),_Biarritz,_in_2019.jpg` (Irizar ie tram). Photos were only looked at, none is in the game.
- Line colours: timetable of OVapi (GTFS).
