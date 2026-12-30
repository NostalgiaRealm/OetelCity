# OetelCity: is da wà

The Dutch city of 's-Hertogenbosch (Den Bosch) as an open world you can walk, cycle, drive and sail through in your browser. The city is built from open map data and drawn with Three.js.

> **This is just a fun project. It is a work in progress and completely unfinished.** There is no story, no missions and no sound. Expect bugs, wrong houses, odd bits of road and invented details, and expect things to change without notice.

**Play it:** <https://www.nostalgiarealm.com/oetelcity/> (free, nothing to install, texts in Dutch only)

| | |
| --- | --- |
| ![Red car between the market stalls on the Markt, with a brass band and shop fronts](docs/images/markt.jpg) | ![Red car beside St. John's Cathedral, seen from the Parade](docs/images/sint-jan.jpg) |
| ![Small boat on the Binnendieze between old houses](docs/images/binnendieze.jpg) | ![Scooter between the round Bolwoningen houses](docs/images/bolwoningen.jpg) |

## What you can see

- The whole municipality, about 113 km² in 108 squares of 1 km, from the old town to Rosmalen, Empel, Engelen and Bokhoven. Only Nuland and Vinkel are left out.
- Buildings with their real outline, height and roof, and about 1,770 models made by hand, such as St. John's Cathedral, the station and the Bolwoningen.
- Streets with their real paving, trees, water, bridges, street furniture, traffic signs and lamp posts.
- Buses and trains on the real timetable of today, with displays at the stops that count down.
- Traffic, cyclists, parked cars, boats, market stalls, terraces and people of all ages. There are more or fewer of them by place, hour and day of the week.
- Day, dusk and night by the real clock, with lit windows and street lamps.

## What you can do

- Walk, drive a car, cycle, ride a scooter or a fatbike (hold Shift for turbo, up to 80 km/h) and sail a small boat.
- Get on a bus or train at a stop and ride along.
- Open the map, search for a street or place, look up departures, and click anywhere to go there.
- Walk past Bossche characters who have something to say.
- Switch on carnival (Oeteldonk) or permanent daylight in the settings.

There is no violence in the game.

| | Keyboard and mouse |
| --- | --- |
| Move and steer | W A S D or the arrow keys |
| Run, turbo on the fatbike | Shift |
| Brake | Space |
| Get in or out | E or F |
| Car, bicycle, scooter, fatbike, boat | 1 to 5 |
| Look around, camera distance | drag with the mouse, C |
| Map | M |
| Put me back | R |
| Controls, settings, hide everything on screen | H, Esc, F9 |

Touch screens get buttons on the screen, and a controller works too. For another moment, add for example `?tijd=2026-12-27T19:00` to the address.

## What is real and what is invented

- **Measured, from open data:** outlines, heights and roofs of buildings, streets, paving, trees, water, railway, lamp posts, signs, stops and the timetable.
- **Made after photos:** the models made by hand and the look of many streets.
- **Invented to fit the size and age of the building:** doors, windows, gardens and wall colours for which there was no photo. That happens most in Empel, De Groote Wielen, the newer parts of Engelen, Boschveld and many post-war streets.
- Buildings newer than the 3D model of 2024 have their outline, size and use from the building register. Their height and roof are calculated, not measured.
- The people are invented, historical or fictional. No living person is portrayed.

## Sources

| Source | Used for |
| --- | --- |
| [3DBAG](https://3dbag.nl) | building shapes and building years |
| BGT, BAG and Kadastrale kaart (Kadaster, via [PDOK](https://www.pdok.nl)) | streets, paving, greenery, water, bridges, addresses, plots |
| [AHN](https://www.ahn.nl) | ground height, bridge decks, tree heights |
| Aerial photos (Beeldmateriaal Nederland, via PDOK) | colours of roofs, ground and many walls |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | names of streets and shops, paths, benches, waterways |
| [Municipality of 's-Hertogenbosch, open data](https://www.s-hertogenbosch.nl/opendata/) | trees, lamp posts, street furniture, playgrounds, monuments, artworks |
| [ProRail](https://mapservices.prorail.nl) | tracks, platforms, signals, overhead line |
| [NDW](https://docs.ndw.nu/producten/verkeersborden/) | traffic signs |
| NDOV and [OVapi](http://gtfs.ovapi.nl) | timetable and stops |
| RVO, Basisregistratie Gewaspercelen | which crop grows on which field |

**Photos were only looked at.** They helped to see what a street or building looks like: street photos from Panoramax and KartaView, photos on Wikimedia Commons, and pictures on sites of architects, local history and house agents. Not all of those are open data, so none of them is in this repository or in the game. All textures are drawn by code when the game starts. Nothing comes from Google Maps or Street View.

Licences, required credits and what was changed: [CREDITS.md](CREDITS.md).

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/NostalgiaRealm/OetelCity.git
cd OetelCity
npm install
```

The finished city files are too large for Git, so they are a separate download of about 550 MB. In the folder `OetelCity`:

```bash
curl -L -o stad.tar https://github.com/NostalgiaRealm/OetelCity/releases/download/stad-70cb6f6ea682/oetelcity-stad-70cb6f6ea682.tar
tar -xf stad.tar
npm run dev
```

Then open the address it shows, normally <http://localhost:5173/>. Without that download the game also starts, but then you only get the first prototype: one square around the Markt.

`npm run build` makes a static site in `dist/`. The game itself asks nothing from other sites while you play.

### Build the city from the raw data

`npm run bake:stad` turns the raw data into city files. That takes about 35 minutes on the computer it was made on, and the raw data (23 GB) is not included. `node tools/stad/fetch.mjs` downloads most of it. Going from an empty folder to a complete city has never been tried in one go, so expect to puzzle. Start with [docs/architecture.md](docs/architecture.md) and [docs/city.md](docs/city.md).

## State of testing

The city was tried with real key presses in headless Chromium: on foot, by car, fatbike and boat, and teleporting. The web version was also started in Firefox and WebKit, in low quality.

**Not tested since the whole city came in:** the automatic tests (`npm test` and the browser tests), frame rate, Safari on a Mac or iPhone, a real phone and a real controller. The first prototype ran at 60 frames per second on a desktop with an RX 6700 XT; the city is much heavier.

## Known problems

- No sound, and Dutch texts only.
- A script went over every road and path. It found 544 places on 1,120 km where a car can touch or hit something it should not, 226 on 344 km of cycle path, and 1,061 on 572 km of footpath.
- WebKit on Linux freezes in medium and high quality.
- The rest of the list, with places: [docs/open-punten.md](docs/open-punten.md).

## More documents

- [CREDITS.md](CREDITS.md): all sources and licences
- [docs/architecture.md](docs/architecture.md): how the game and the build of the city work
- [docs/city.md](docs/city.md): the squares, the files and the rules for building districts
- [docs/city-data.md](docs/city-data.md): what is in the raw data
- [docs/ov.md](docs/ov.md): buses and trains, with [stops](docs/ov-haltes.md), [buses](docs/ov-bussen.md) and [trains](docs/ov-treinen.md)
- [docs/verder.md](docs/verder.md): where the project stands
- [docs/online.md](docs/online.md): putting it on a web server

The code, comments and documents are in English with Dutch names here and there. They were written while building, so they are working notes more than a manual.

## Licence and rights

- **Code:** no licence has been chosen yet. You can read it here, but that does not give permission to reuse it.
- **City files:** they hold data from OpenStreetMap and are available under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The other sources keep their own licences and credits, see [CREDITS.md](CREDITS.md).
- Shop and brand names belong to their owners and are only there as plain text.

This is a hobby project by [Nostalgia Realm](https://www.nostalgiarealm.com), made with the help of AI. The municipality, the transport companies and the other sources have nothing to do with it.
