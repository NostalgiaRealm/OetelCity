# Credits and data licences

The game must show the attributions marked **required** somewhere the player can open (credits screen or menu).

| Source | Used for | Licence | Credit |
| --- | --- | --- | --- |
| [3DBAG](https://3dbag.nl) v20261215 | Building shapes, building year | CC BY 4.0 | **Required:** "© 3DBAG by tudelft3d and 3DGI", with a link to <https://docs.3dbag.nl/en/copyright/>. Modified: party walls removed, facades, colours and shopfronts added |
| [PDOK Luchtfoto RGB](https://www.pdok.nl) 2025 and 2026, 8 cm and 25 cm layers (Beeldmateriaal Nederland) | Roof and ground colours only; the photo itself is not shipped | CC BY 4.0 | **Required:** "Luchtfoto: Beeldmateriaal Nederland / PDOK, CC BY 4.0". Modified: reduced to average colours |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | Shop and café names, benches, statues, street names, path networks, waterway lines, tunnel gaps | ODbL 1.0 | **Required:** "© OpenStreetMap contributors", with a link to <https://www.openstreetmap.org/copyright> |
| [BGT](https://www.pdok.nl) (Kadaster and municipalities) | Roads, paving type, greenery, water, bridges, walls, trees, bins, canopies | CC0 1.0 (stated by the API) | Not required, appreciated |
| [AHN](https://www.ahn.nl) DTM and DSM 0.5 m | Ground height, water level, bridge decks, tree heights, baked shadows, cathedral dimensions | CC0 1.0 (stated by the WCS) | Not required, appreciated |
| [BAG](https://www.pdok.nl) (Kadaster), addresses and buildings | Matching addresses to buildings; outlines, year and floor area of buildings newer than 3DBAG | CC0 1.0 / public domain | Not required |
| [Wikipedia, lists of monuments in 's-Hertogenbosch](https://nl.wikipedia.org) | Finding addresses and photos of monuments; nothing from it is shipped | CC BY-SA 4.0 | Not needed while nothing is shipped |
| [Wikimedia Commons](https://commons.wikimedia.org) photos | Looked at to describe and model fronts; no photo is shipped or used as a texture | Differs per photo | Not needed while nothing is shipped |
| Sites of architects, builders and local history: [archello.com](https://archello.com), [archdaily.com](https://www.archdaily.com), [benthemcrouwel.com](https://www.benthemcrouwel.com), [bna.nl](https://www.bna.nl), [am.nl](https://www.am.nl), [bossche-encyclopedie.nl](https://www.bossche-encyclopedie.nl) and others | Looked at to model the buildings they show; nothing of them is shipped | All rights with their makers | Not needed while nothing is shipped |
| [Municipality of 's-Hertogenbosch, open data](https://www.s-hertogenbosch.nl/opendata/) | Tree crowns and tree register, lamp posts, street furniture, play equipment, monuments, artworks, neighbourhood borders, solar panels, facilities, areas of the design policy | CC0 1.0 (stated by data.overheid.nl for the portal) | Not required, appreciated |
| [ProRail map services](https://mapservices.prorail.nl) | Tracks, switches, overhead line, signals, platforms, stairs, level crossings, travel information displays | CC BY 4.0 (data.overheid.nl); the service asks for a source line | **Required:** "Spoordata: ProRail, CC BY 4.0". Modified: simplified and turned into 3D |
| [NDW traffic signs](https://docs.ndw.nu/producten/verkeersborden/) | Position, code and text of traffic signs | CC0 1.0 | Not required |
| [Timetable data of the Dutch transport companies](http://gtfs.ovapi.nl) (GTFS, made from NDOV open data) | Lines, stops, routes and times of buses and trains | Free to use, no impersonation of the companies | Appreciated: "Dienstregeling: NDOV / OVapi" |
| [CHB, central stop register](http://data.ndovloket.nl) (NDOV Loket) | Position, direction and equipment of bus stops | Open data of NDOV Loket | Appreciated |
| [Panoramax](https://panoramax.fr) street photos | Looked at while modelling; no photo is shipped or used as a texture | CC BY-SA 4.0 | Not needed while nothing is shipped |
| Sales photos and brochures of house agents | Looked at for the look of houses in streets without open photos, mostly in Rosmalen, Maaspoort, Hambaken, Hintham and Aawijk; nothing of them is shipped | All rights with their makers | Not needed while nothing is shipped |
| [three.js](https://threejs.org) | Rendering | MIT | Licence text ships with the package |

Notes

- **ODbL share-alike.** Some of the city files are partly derived from OpenStreetMap: `places.ocb` (names of streets, path networks,
  waterways, benches, shops) and the points of interest in `c/*.ocb` of every square, and `namen.ocb` and `zoek.ocb` of the whole city.
  These derived databases are available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/): anyone may download and
  reuse them. With the game on a web server they are at `stad/<version>/`, where `<version>` is in `stad.json` and
  `stad/<version>/stad.json` lists the squares. Format of an `.ocb` file: gzip; inside it "OCB1", the length of the header (32 bits,
  little endian), a JSON header with names and texts, then the streams that the header lists under `s` (number columns, delta coded per
  component and split into byte planes; `decode` in `src/world/codec.js`).
- **Aerial photo licence.** Checked on 2026-12-24 in the Nationaal Georegister, records `a301ddc7-c26f-42d8-b367-509ae5ae47d0` (WMS) and
  `c82a783a-9a58-4761-a809-b4c5d90dcd35` (WMTS): CC BY 4.0, attribution required. The WMS capabilities themselves only say "None".
- Shop and brand names come from OpenStreetMap and belong to their owners. Boards are drawn as plain text, without logos.
- All textures are generated in code (`src/world/textures.js`). No Google imagery or data, no Poly Haven textures and no EZ-Tree code are used.
- Development only, not shipped: Vite, sharp, geotiff, earcut, polygon-clipping, playwright-core.

Exact download URLs, sizes and SHA-256 hashes are written to `data/raw/sources.json` by `npm run data:fetch`.

## Green, gardens and fields
- Kadastrale kaart (Kadaster, via PDOK), CC BY 4.0: outlines of the plots, for the gardens. **Required** credit: "Percelen: Kadaster, CC BY 4.0".
- Basisregistratie Gewaspercelen 2025 (RVO, via PDOK), public domain (CC0): which crop grows on which field.
- KartaView (contributors, CC BY-SA 4.0), Panoramax and Wikimedia Commons: only looked at while modelling, nothing of them is in the game.
