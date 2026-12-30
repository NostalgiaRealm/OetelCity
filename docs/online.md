# OetelCity on a web server

Address: <https://www.nostalgiarealm.com/oetelcity/>. Everything for it is in `tools/web/`.

| File | What it does |
| --- | --- |
| `maak.mjs` | makes the web folder `uitgave/oetelcity` (not in Git): the built game, `ov/`, `bronnen.txt` (credits, licences) and only the city version of `public/stad.json`. Stops when a file holds a path of this computer or an e-mail address |
| `publiceer.sh` | runs `maak.mjs` and sends the folder with rsync |
| `oetelcity.conf` | the nginx route |
| `install-on-server.sh` | the one step with sudo on the server, only the first time (or when `oetelcity.conf` changed) |
| `controle.mjs` | asks the public address for files and compares them with the web folder: content, type, caching, missing files |
| `druk.mjs` | plays the web folder from a local server that refuses, stalls or cuts off answers on purpose |
| `voorbeeld.jpg` | picture for a shared link |

## A new version

```bash
npm run publiceer
```

It sends the files with a name of their own first (city version, scripts), then the timetable, and last `stad.json` and `index.html`, which point at them. So nobody gets half a version. The city version
before the new one stays, for pages that are still open; older ones go. Scripts of older versions stay. A page that no longer finds its city asks for `stad.json` and starts again by itself on the same spot (`onStale` in `src/main.js`).

Going back: check out the older commit (its city version must still be in `public/stad/`, or be baked again) and publish that.

When `oetelcity.conf` changed: copy the kit again and run the install script once more. It keeps the game that is there.

## The source on GitHub

<https://github.com/NostalgiaRealm/OetelCity> shows the files of `main`, one commit per update, without the local history. After committing on `main`:

```bash
bash tools/web/github.sh "what changed"
```

Never push `main` itself. A new city version also needs a release `stad-<version>` with `oetelcity-stad-<version>.tar` (the folder `public/stad/<version>/` and `public/stad/CREDITS.md`), and the new version in the download command in the README.

## What the server has to do

- Serve files as they are. A missing file has to be a real 404, never a web page with 200, and must not be kept (`no-store`).
- `stad/<version>/` and `assets/` never change: keep them for a year (`immutable`). All other files: `no-cache`.
- Types: `text/javascript` for `.js`, `application/json`, `image/webp`, and `application/octet-stream` for `.ocb`. The `.ocb` files are gzip files by themselves: no `Content-Encoding` for them.
- The folder works at any address; all paths inside are relative. The address with a slash at the end is needed.
- A cold start on the Markt in low quality takes about 60 requests. A host with a low limit makes loading slow, not impossible: the game waits after 429, 502, 503, 504, a broken line or an answer that stops halfway, and asks again
  (`src/core/haal.js`: `Retry-After`, otherwise 1, 2, 4, 8, 16, 30 seconds). Not covered: `index.html` and the scripts, which the browser loads itself, and the pictures of the big map, which are asked for again after a while.

## Licence

The city files hold data from OpenStreetMap and are offered under the ODbL 1.0, see `CREDITS.md`. The credits screen in the game (Instellingen, Bronnen) links to `bronnen.txt`.

## The card on Ready to Play

Since 28 December 2026 the game has a card on <https://www.nostalgiarealm.com/ready-to-play/>, in English, Dutch, Spanish and German. Texts, picture, script and undo: `maintenance/add-oetelcity/` in the website project (not in this repository).

A new version of the game does not change the card. The card has to change when the game gets sound or another language, or loses a vehicle: it says "Dutch only!", "There is no sound yet", and names car, bicycle, scooter, fatbike and boat.
