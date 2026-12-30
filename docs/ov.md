# Buses and trains: what really drives in 's-Hertogenbosch, and how the game knows it

Certainty: **[D]** in the open timetable or register, **[P]** published by the carrier, province or press, **[A]** assumption (told as such), **[?]** not found.
Research of 25 December 2026. The interface for programmers is at the top of `src/transit/dienst.js` (timetable), `src/transit/klok.js` (time) and `src/transit/index.js` (what a vehicle model must offer).

## Who drives
| | |
|---|---|
| City and regional buses | Concession Oost-Brabant, since **13 December 2026** driven by **Arriva** under the brand **Bravo** (12.5 years) [P1] |
| Lines from the Bommelerwaard and Rivierenland (165, 166; in Hedel also 266, 267, 626, 669) | **Arriva**, brand **RRReis** (Gelderland) [D] |
| Trains | **NS** (Intercity, Sprinter) and one **Arriva** night train at weekends [D] |
| Bravoflex (on demand), taxis | no timetable, not in the game |
| Long-distance and touring coaches | FlixBus calls in the city but is not in the Dutch open timetable; left out for now |
| Freight trains, empty trains | no open source with times; left out |

## The buses
All buses of the concession have no exhaust (except the small neighbourhood buses) [P1, P2]. House colours of Bravo: **red, purple and blue** areas, also inside; heart motif (we do not draw the logo). No outside mirrors but cameras on the new ones [P2].
Published for the new fleet: 130 Yutong (41 U12, 45 U13, 44 U15), Irizar ie tram: 18 of 12 m for 's-Hertogenbosch and 21 of 18 m for Tilburg; 83 existing electric VDL and Volvo buses stay; 32 Mercedes Sprinter neighbourhood buses [P1, P3].

The names are those of `src/transit/bus/types.js` (T2); which type drives which line comes from the fan wiki "OV in Nederland" and the open vehicle register (RDW), looked up by T2: **[W]**. The table that the game uses is `tools/ov/lijnen.mjs`.

| `type` | Vehicle | Lines | Certainty |
|---|---|---|---|
| `ietram12` | Irizar ie tram 12 m, electric, tram-like nose, three doors | 1, 2, 4 | type [P], lines [W] |
| `lf122`, `lf181` | VDL Citea LF-122 (12 m) and LF-181 (articulated, 18 m), electric | 3, 5, 7; articulated on 6 | [W] |
| `volvo7900e` | Volvo 7900 electric, 12 m | 8 | [W] |
| `u12`, `u13`, `u15` | Yutong U12, U13 and U15 (15 m, three axles) | regional 1xx, 335 and school lines; 330, 340; 531, 532, 536, 540. Express buses may drive 100 km/h on the motorway [P2] | type [P3], lines [W] |
| `le122`, `le122rr`, `le135rr` | VDL Citea LE-122 and LE-135 | 181; RRReis 166; RRReis 165 | [W] |
| `sprinter`, `crafter` | Mercedes-Benz Sprinter and Volkswagen Crafter, eight passenger seats, driven by volunteers | neighbourhood buses 238, 239, 240, 250; 237 | [W, P3] |

One line always gets the same type here; in reality other types help out now and then.

### Lines
Trips per day on an ordinary Monday, Saturday and Sunday (January 2027), first and last departure and the most buses at the same time; counted from the timetable [D]. Colours are the ones in the timetable [D].

| Line | Route | Formula | Colour | Mon | Sat | Sun |
|---|---|---|---|---|---|---|
| 1 | Maasoever - Centraal Station | city | #9370b2 | 98 | 68 | 64 |
| 2 | Empel - Centraal Station | BravocityGo [P2, A] | #8a63a8 | 100 | 68 | 65 |
| 3 | Maaspoort - Centraal Station - Vught | city | #0068b3 | 137 | 105 | 99 |
| 4 | Groote Wielen - Centraal Station - De Kruiskamp | BravocityGo [P2, A] | #9b78b7 | 150 | 138 | 129 |
| 5 | Rosmalen - De Herven - Centraal Station | city | #4fa233 | 71 | 65 | 61 |
| 6 | P+R De Vliert - Centraal Station | transferium | #00a0d6 | 154 | 170 | 134 |
| 7 | Hintham - Centraal Station | city | #d9a300 | 75 | 67 | 63 |
| 8 | P+R Pettelaarpark - Centraal Station - P+R Deutersestraat | transferium | #c8d68a | 159 | 174 | 136 |
| 136 | Tilburg - Waalwijk - 's-Hertogenbosch | regional | none | 67 | 55 | 33 |
| 137 | Engelen - 's-Hertogenbosch | regional | none | 42 | - | - |
| 140 | Tilburg - Oisterwijk - 's-Hertogenbosch | regional | none | 49 | 34 | 32 |
| 150 | Oss - 's-Hertogenbosch | regional | none | 60 | 32 | 30 |
| 158 | Veghel - Heeswijk-Dinther - 's-Hertogenbosch | regional | none | 90 | 51 | 32 |
| 159 | Veghel - Schijndel - 's-Hertogenbosch | regional | none | 64 | 34 | 32 |
| 181 | Gorinchem - Altena - 's-Hertogenbosch | regional, fast | #00bcf2 | 46 | - | - |
| 237, 238, 239, 240, 250 | Bokhoven; Cromvoirt; Oisterwijk; Liempde; Rosmalen - Uden | neighbourhood bus | #953192 | 14-24 | 0-16 | - |
| 330 | Tilburg - Waalwijk - 's-Hertogenbosch - Uden | Bravodirect | #00a6de | 109 | 72 | 66 |
| 335 | Wijk en Aalburg - 's-Hertogenbosch | Bravodirect | #d6070d | 62 | 34 | 32 |
| 340 | Eindhoven - 's-Hertogenbosch | Bravodirect | #00a6de | 104 | 72 | 66 |
| 531, 532, 536, 540 | Tilburg via Efteling; Tilburg via Waalwijk; Drunen; Eindhoven | Bravodirect extra | #90d2ee | 74, 73, 10, 18 | 24, -, -, - | 23, -, -, - |
| 635, 639, 640, 650 | Wijk en Aalburg; Udenhout; Boxtel; Schaijk | school lines | none | 5, 6, 2, 5 | - | - |
| 165, 166 | Druten; Well | RRReis | #00becd | 80, 58 | 46, 34 | 34, 30 |

Bus station Centraal Station: bay A is for getting off, B to J for departures [D]. There are no night buses in the timetable: the last buses leave between 00:10 and 01:00 [D].

## The trains
Since 13 December 2026 NS shows line numbers on displays and trains (IC27, S66 ...) [P5]. Every train in the data stops at 's-Hertogenbosch; there are no passing passenger trains [D].

| Line | Route | Platforms at 's-Hertogenbosch [D] | Trips Mon / Sat / Sun | Train (`type`) |
|---|---|---|---|---|
| IC27 | Alkmaar - Amsterdam - Utrecht - Eindhoven - Maastricht | 4b, 6a, 3, 6 | 48 / 40 / 46 | VIRM double-deck, 4 to 10 coaches [A] |
| IC29 | Enkhuizen - Amsterdam - Heerlen | 3, 6, 3a, 6a | 48 / - / - | VIRM [A] |
| IC39 | Enkhuizen - Amsterdam - Maastricht | 4b, 6a | 26 / 29 / 20 | VIRM [A] |
| IC31 | Dordrecht - Rotterdam - Utrecht - Venlo | 6a, 3, 3a, 6b, 6 | 69 / 64 / 63 | VIRM [A] |
| IC36 | Zwolle - Arnhem - Nijmegen - Tilburg - Roosendaal | 7a, 3b, 1, 7 | 75 / 68 / 66 | VIRM or DDZ [A] |
| IC240, IC242 | late trips Utrecht - Eindhoven, Tilburg - 's-Hertogenbosch | 3b, 4a | few | VIRM [A] |
| S65 | 's-Hertogenbosch - Eindhoven - Deurne | 6b, 4b | 78 / - / 2 | Sprinter FLIRT 3 or 4 coaches [A] |
| S66 | Arnhem - Nijmegen - Rosmalen - 's-Hertogenbosch Oost - Tilburg - Dordrecht | 7, 7a, 3a, 1 | 77 / 73 / 69 | Sprinter FLIRT 3 or 4 coaches [A] |
| S77, S79 | Den Haag, Utrecht or Tiel - 's-Hertogenbosch | 4a | 22, 55 / 71, 1 / 46, - | Sprinter SLT [A] |
| NT32700 | Arriva night train Schiphol - Maastricht and Heerlen, night of Friday and Saturday | 3a, 7b | few | electric multiple unit of Arriva Limburg (FLIRT 3) [A] |

The formation per train is not published for 2027 [?]; a photo of January 2025 shows VIRM-4 on the 2700 series. In the game trains are long in the rush hours and short in the late evening (types of `src/transit/trein/types.js`, coupled sets with a plus: `virm6+virm4`) [A]. Rosmalen and 's-Hertogenbosch Oost have two platform tracks each: 1 towards 's-Hertogenbosch, 2 towards Nijmegen [D].

## Period and holidays
The file holds every trip from **23 December 2026 to 11 December 2027** (354 days) [D], with the real differences per day: school holidays, 31 December (last trips earlier), Good Friday, King's Day (Saturday timetable), feast days (Sunday timetable),
Carnival week (8 to 12 February 2027: holiday timetable, extra RRReis trips).
After the last day the game uses the same weekday of the last ordinary week, with a Sunday timetable on 25 and 26 December and 1 January. That is an assumption; `status(t).dienst` then says `same weekday of another week`.

**New timetable:** put the newest `http://gtfs.ovapi.nl/nl/gtfs-nl.zip` (about 243 MB) in `data/raw/stad/ov/`, run `node tools/ov/dienst.mjs`, look at the numbers it prints and commit `public/ov/`. New stops need the newest stop register (`chb.xml.gz`), new roads the newest `osm/ways.json`.
A line without a description in `tools/ov/lijnen.mjs` is reported.

## The way they go
**Buses.** Every piece of road between two stops is searched in OpenStreetMap along the shape that the timetable gives (with one-way streets, bus lanes and bus gates; forbidden turns are not looked at) and then laid in the right lane of the carriageway of the BGT (surveyed to about 0.2 m): the smoothest line that keeps the wheels of that bus on the road.
At a stop the bus stands along the kerb line of the BGT, front at the pole of the stop register. 404 pieces lie in the city; in 22 of them a wheel comes more than 1 m beside the road (mostly on turning loops and mini-roundabouts, where the real ones have a paved edge to drive over). Outside the city the path is coarse.
**Bus station.** The bays A to J are measured on the aerial photo of 2026 (the register puts them on a made-up line with 5 m between them). All arriving buses stop at bay A [D].
**Trains** drive on the surveyed tracks of ProRail (`tools/ov/spoor-route.mjs`, `public/ov/spoor.json`), at the platform track of the timetable, with the speed limits and gradients of the track. Platform 4a is the north half of the platform, 4b the south half.
**Which vehicle does which trip next** is not in the open timetable. `src/transit/omloop.js` assumes: first in, first out on the same line; at the bus station from bay A round to the departure bay, if that is occupied by way of one of two waiting places on the south side (one seen on the aerial photo, one assumed); without a next trip the bus drives away empty and out of sight it goes. All [A].
**Corrections of the register** (`tools/ov/correcties.mjs`): the two sides of stop Onderwijsboulevard are swapped in the timetable; P+R Deutersestraat and Treurenburg stand at the wrong place in the register and were measured on the aerial photo. At six more stops register and timetable are more than 50 m apart (Orthen, Willem de Rijkelaan, Klokkendiep, Fluitenkruid, Grevelingen, Rivierenplein); the register is used there.

## From minutes to seconds
The timetable has whole minutes [D]. The first stop, stops where the bus waits, and trains leave exactly at :00. Every other stop is left within its minute and never early. In between the vehicle drives over its real path with normal acceleration (bus about 1 m/s²), bends (1.1 m/s² sideways)
and speed limits, spread as evenly as those minutes allow. All that is calculated, not measured. Trains stop about 40 s when the timetable has the same minute for arrival and departure.

## In the game
`src/transit/index.js` is a part of the city (`src/world/parts.js`) and is found as `world.ov`; its header says what other code may use and what a vehicle model must offer.
- **Moving.** Every vehicle near the player drives its own trip, second by second. With something in the way (the player, another bus, a closed level crossing; cars, cyclists and people through `src/game/verkeer/`) it brakes and waits, and afterwards makes up the time with shorter stops and 12 % more speed. So it can be late, never early and never lost.
- **Heights.** The path has a height of its own (terrain and surface model, the cheapest line that a road can have). The wheels stand on the ground of the city if that is within 1.5 m of it, otherwise on the path.
- **Riding along.** Stand at an open door and press the key for getting in; look around with the mouse; C = seat or behind the vehicle; get off when the doors are open. At the edge of the city you are put back at the last stop.
- **Level crossings** close for the trains themselves: red lights 27 s before the train, barriers go down from 21 s and are down 12 s before it, up again 2 to 8 s after its tail [A]. Which crossings have barriers comes from ProRail and OpenStreetMap; Loonsebaan has none in the data and got them by assumption.
- **Another moment:** `?tijd=2027-01-11T08:15` in the address, or in the page with `?debug`: `engine.world.ov.klok.zet('2027-01-11T08:15')`; `klok.tempo` makes time go faster.
- **Look at it:** `node tools/ov/film.mjs --tijd=2027-01-11T08:14:40 --stap=15 --n=12 "x,z>x2,z2,height"` makes a sheet of pictures; `"@4,1;…"` follows a vehicle of line 4 (help at the top of the file).

## Compared with the timetable
Ten stops (Orthenseweg, Aartshertogenlaan, Jeroen Bosch Ziekenhuis, Vlijmenseweg, Van Grobbendoncklaan, Hambakenweg, Maasoever, Stadion, Hertog Hendriksingel, P+R Pettelaarpark), the bus station and the stations 's-Hertogenbosch, Oost and Rosmalen, read from the GTFS file by a separate script and compared with `vertrek()`:
Monday 11 January 2027 7:00-9:30, Saturday 16 January 19:00-21:30, Sunday 17 January 11:00-13:30. 1989 departures are the same (time, line, destination); 7 differ, all of them exactly on the first second of the window.
Live departures (OVapi), Sunday 27 December 2026, twelve stops, up to 9:00: 45 the same, 2 different. Both are line 8, which the live service did not have at any stop that morning while the timetable has it from 8:27; not known which is right. Again, by day: `node tools/ov/live.mjs` (one request).

## Sources
- [D] GTFS of OVapi, feed 9796; central stop register (CHB) with positions, directions and equipment; both open data. OpenStreetMap (ODbL) and BGT (CC0) for the roads.
- [P1] bravo.info: start of the new timetable in Oost-Brabant, `https://www.bravo.info/nieuws/een-nieuwe-toekomstbestendige-busdienstregeling-gestart-oost-brabant`
- [P2] Province of Noord-Brabant, memo of 25 September 2025 on the new concession, `https://noordbrabant.bestuurlijkeinformatie.nl/Document/View/227b855c-978b-4012-ab46-f333fa4b70b9`
- [P3] Sustainable Bus: `https://www.sustainable-bus.com/news/arriva-irizar-yutong-electric-buses-east-brabant-netherlands/`
- [P4] Omroep Brabant: `https://www.omroepbrabant.nl/nieuws/6002392/`
- [P5] Treinreiziger: `https://www.treinreiziger.nl/de-nieuwe-ns-dienstregeling-2027-wat-verandert-er-op-het-spoor/`
- Bravodirect lines: `https://www.bravo.info/reizen/ik-reis-met/bus-enof-trein/bravodirect`; line map: `https://www.bravo.info/sites/d10p.bravo.info/files/documenten/Lijnennetkaarten/kaart-oost-brabant.pdf`
