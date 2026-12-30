# Trains in 's-Hertogenbosch, timetable 2027

Which trains call at 's-Hertogenbosch, 's-Hertogenbosch Oost and Rosmalen since 13 December 2026, with which stock, and how the models in `src/transit/trein/` were made. The timetable itself comes from the engine (`docs/ov.md`). Checked on 25 and 27 December 2026.

## What runs

Numbers: trains at 's-Hertogenbosch on Tuesday 12 January 2027, both directions, counted in the national timetable file (GTFS, OVapi, version of 24 December 2026). Stock: the Dutch Wikipedia pages of the types and the page of each line on wiki.ovinnederland.nl agree.

| Line (series) | Route | Stock | Trains |
|---|---|---|---|
| IC27 (2700, 12900) | (Den Helder –) Alkmaar – Amsterdam – Utrecht – **Ht** – Eindhoven – Maastricht / Heerlen | VIRM | 48 |
| IC29 (2900) | Enkhuizen – Heerlen, Monday to Friday by day | VIRM | 48 |
| IC31 (3100) | Dordrecht – Rotterdam – Schiphol – Utrecht – **Ht** – Venlo | VIRM | 69 |
| IC36 (3600) | Zwolle – Arnhem – Nijmegen – **Ht** – Tilburg – Breda – Roosendaal (– Vlissingen) | DDZ-4 and DDZ-6, now and then VIRM | 75 |
| IC39 (3900) | Enkhuizen – Maastricht, early, evening, weekend | VIRM | 26 |
| S65 (6500, 16500) | (Oss –) **Ht** – Eindhoven – Deurne | FLIRT of NS | 78 |
| S66 (6600) | Arnhem – Nijmegen – Oss – **Rosmalen – Ht Oost – Ht** – Tilburg – Breda – Dordrecht | FLIRT of NS | 77 |
| S77 (7700) | Den Haag – Utrecht – **Ht**, early, evening, weekend | SLT | 22 |
| S79 (7900) | Bodegraven – Utrecht – **Ht** | SLT | 55 |
| IC240, IC242 | night trains on Friday and Saturday to Eindhoven and Tilburg | VIRM, FLIRT of NS | – |
| Night train (32710) | Maastricht – **Ht** – Schiphol, Arriva, some Saturdays and Sundays | FLIRT of Arriva | – |

- Does **not** run here: ICNG, ICMm, SNG. No other passenger operator. Every passenger train stops at 's-Hertogenbosch.
- **Formations** per train are not published. What the engine uses is an assumption (docs/ov.md), except that line IC36 is run by both lengths of DDZ. Which length the Arriva night train has is unknown: three cars assumed.
- **Freight** does pass here, but no open source gives times or locomotives for this line, so there is none.
- Line numbers (IC27, S66) are on the displays since 13 December 2026.

## Sizes (m)

| Type | Cars | Length | Width, height | km/h | Source of the shape |
|---|---|---|---|---|---|
| VIRM-IV / VI | 4 / 6 | 108.4 / 161.9 | 3.02, 4.67 | 160 | Talbot elevations, plan and cross-section (1994) |
| DDZ-4 / 6 | 4 / 6 | 101.1 / 153.9 | 2.78, 4.61 | 140 | data sheets, section in the Talbot brochure, photos |
| FLIRT 3 of NS | 3 / 4 | 63.2 / 80.7 | 2.82, 4.12 | 160 | Stadler elevation and plan |
| SLT-IV / VI | 4 / 6 | 69.4 / 100.5 | 2.84, 4.21 | 160 | data sheet, photos |
| FLIRT 3 of Arriva | 3 | 63.2 | 2.82, 4.12 | 160 | same body as NS; livery from photos |

- **Measured in drawings:** lengths, pivots, wheels, doors, windows, floors and the outline of the nose of VIRM and FLIRT; lengths, widths, heights and floors of DDZ and SLT.
- **Worked out from photos:** nose, windows and door places of SLT and DDZ (perspective of a photo in which the car lengths are known, about 0.2 m accurate), all liveries, seat colours, roof boxes, lamps, couplers.
- **Invented:** passengers and driver, dirt, inside walls and stairs, seat numbers and places in detail, small parts under the floor, roof height of the boxes on the SLT. Unit numbers are from the real series, picked at random.
- **Two liveries of the VIRM** run side by side: VIRMm-1 (grey cab; 81 units) and the later rebuild (blue cab, diagonal edges). The model picks one per unit. The logo of the company is left out on purpose, and so are the lion on the Arriva train and all words.
- The yellow front of the NS FLIRT (since 2024) is on photos of 2023 and July 2026; first class at both ends is seen on a photo too.

## Look at the models

`node tools/stad/slot.mjs kijk node src/transit/trein/proef/kijk.mjs --blad=name "a=virm4:voor" "b=flirt3:zij0" "c=slt4:perron1:doors=1"` (help at the top of the file). In the game: `node tools/ov/film.mjs --tijd=2027-01-12T08:30:20 "@S66;-673,-144;24,14,2.4"`; good moments that day: 08:22 (IC36, IC31), 08:27 (IC27, S65, S79), 08:34:44 Oost, 08:38:30 Rosmalen (S66).

How it is built: `types.js` sizes, `flirt.js` `virm.js` `slt.js` `ddz.js` the drawings, `tekening.js` turns a drawing into arrays, `voorraad.js` keeps the shapes and lets the worker `bouwer.js` draw the near and middle ones, `trein.js` is the vehicle.

## Sources

- Timetable: OVapi GTFS `gtfs-nl.zip`; plan of NS for 2027, pages 32–35: https://www.rover.nl/images/PDFs/Locov_2026-26829.01_Bijlage_Adviesaanvraag_Dienstregeling_2027.pdf
- Stock per line: https://wiki.ovinnederland.nl/wiki/Lijn_IC27_Alkmaar_-_Maastricht and the pages of IC29, IC31, IC36, IC39, S65, S66, S77, S79 and treinserie 32710; line numbers: https://dutchreview.com/news/dutch-trains-get-number-and-new-schedule-01122026/
- Types, nl.wikipedia.org: Verlengd interregiomaterieel, Dubbeldekker Zonering, MDDM, Dubbeldeksaggloregiomaterieel, NS FLIRT, Arriva FLIRT, Sprinter Lighttrain, Intercity Nieuwe Generatie, Sprinter Nieuwe Generatie, Station 's-Hertogenbosch
- FLIRT: https://web.archive.org/web/20231029170824/https://www.stadlerrail.com/media/pdf/f3nsreiz0818e[1].pdf
- VIRM: https://web.archive.org/web/20240801214940/https://www.lokmalanders.de/media/cb2cf7d08f05be3fffff800ffffffff1.pdf and http://www.nsfinancialservices.ie (VIRM_74570856.pdf, SLT_.pdf, copies of 2007 on web.archive.org)
- SLT: https://web.archive.org/web/20250425155742/https://zdmira.com/images/pdf/dm2009-03_37-41.pdf
- Photos (only looked at): Wikimedia Commons, categories DD-IRM, Dubbeldekker Zonering, Sprinter Lighttrain, Stadler FLIRT of Nederlandse Spoorwegen, Stadler FLIRT of Arriva Personenvervoer Nederland
