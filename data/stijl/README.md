# Styles per neighbourhood
What the houses in a neighbourhood, street or building look like. The facade maker works out the type, block, front side, storeys and year of every building from the registers and gives it a
look that fits its type and era; a style adds or corrects what only your eyes can tell: brick colour, window shape, panels, balconies, doors, roof tiles. Photos are the source. One file per
district part: `d7-abdijenbuurt.json`. All fields are optional: write only what you have SEEN; everything you leave out follows from type and era.

```json
{ "naam": "Abdijenbuurt", "bronnen": ["what you looked at"],
  "regels": [ {
    "waar": { "buurt": ["Abdijenbuurt"], "straat": ["Abdij van Berne"], "vlak": [[x, z], [x, z], [x, z]], "pand": ["0796100000123456"],
              "nummer": [1, 45], "even": false, "jaar": [1978, 1990], "type": ["rij"], "lagen": [2, 3], "dak": "schuin" },
    "kans": 0.6,
    "stijl": {
      "muur":  { "soort": "baksteen", "kleur": ["#8a5a44", "#7d4f3d"], "voeg": "licht" },
      "muur2": { "soort": "paneel", "kleur": ["#e8e6df"], "plek": "boven" },
      "dak":   { "soort": "pan", "kleur": ["#6d3b30"] },
      "kozijn": ["#f4f3ee"], "draai": ["#2f5d46"], "deur": ["#24463a", "#7a1f1f"], "garage": ["#e8e6df"],
      "travee": 5.4, "spiegel": true, "ramen": "breed",
      "begane": ["deur", "raam-smal", "raam-breed"], "boven": ["raam-breed", "raam"], "achter": ["achterdeur", "schuifpui"], "achterboven": ["raam", "raam"], "zij": "klein",
      "balkon": { "soort": "galerij", "hek": "spijlen", "kleur": "#d8d8d4", "plek": "voor" },
      "luifel": "deur", "dakkapel": { "voor": 0.1, "achter": 0.5 }, "dakraam": 0.4, "dakrand": "wit", "schoorsteen": true,
      "extra": ["rollaag", "spekband", "penant"], "voortuin": "heg" } } ] }
```

## Which rule wins
Per field the most specific matching rule: `pand` > `straat` (also with `nummer`) > `vlak` > `buurt` > nothing; among equals the later one (files in order of name).
A whole block (one terrace, one flat) always gets one look: place, year and house number are judged by the majority of its houses, so a corner house with its address round the corner simply joins in.
`kans` (0..1) is the share of the BLOCKS that get this rule. Several colours in a list: every block takes one; a front door (`deur`) is chosen per house, the first colour most often.

## Check your work
- `node tools/stad/stijl.mjs x,z` prints the building at that place: id, address, type, block, year, storeys, front side, which rules matched and the resulting style. Also with a BAG number or `"Straat 12"`.
- `node tools/stad/stijl.mjs --lijst=tx,ty` lists the blocks of a tile per street: years, types, sizes, matched rules. `--controle` checks all style files for unknown words.

## `waar`
- `buurt`: official name (list in the fact sheets). `straat`: street of the address. `vlak`: polygon in world metres. `pand`: BAG number (also of garages). `nummer`: house numbers from, to; `even`: true or false.
- `type`: rij (terraced, end houses included), hoek (only the end houses), tweekap, vrijstaand, boven-beneden, portiek, galerij, appartementen, toren, winkel, kantoor, hal, school, zorg, sport, kerk, boerderij, stal, kas, trafo, tank (shop of a petrol
  station), parkeer (car park with decks), garage, schuur, bijgebouw. Short: `huis` = rij, tweekap, vrijstaand; `flat` = portiek, galerij, appartementen, toren.
- `lagen`: number of full storeys in the front wall. `dak`: schuin or plat.

## `stijl`
Colours: `#rrggbb`, one or a list, as the thing looks in daylight in a photo (not in shadow).
- `muur.soort`: baksteen, pleister (also painted brick), hout (horizontal boards), schroot (vertical boards), paneel, beton, grindbeton, metaal or damwand (steel sheet with ribs), sandwich (smooth steel panels), zink, glas (glass skin of an office), natuursteen, leien, pannen, tegel. `voeg`: licht, donker.
- `muur2`: a second material, one or a list. `plek`: boven (all upper storeys), begane (ground floor), top (only the highest storey), topgevel (gable triangle), kopgevel (end walls), achter (the whole back),
  borstwering (panels below the windows), tussen (between the windows of a storey), plint, erker, dakkapel, uitbouw (lower parts in front or behind),
  trap (strip of the stairwell over the full height of a flat), kantoor (the office part of a hall),
  hoog (the tallest part of an office, as a skin of glass in this colour).
- `dak.soort`: pan (S-shaped tile), pan-vlak (flat modern tile), lei, bitumen, grind, metaal, zink, riet, golfplaat, groen, glas (greenhouse). Without a colour the measured one from the aerial photo is used (its winter haze taken out), which is usually right.
- `kozijn` fixed window frame, `draai` moving parts (`null` = the colour of the frame; left out = as the general style of that year), `deur` front door, `garage` garage and storage doors. `travee`: width of one house or bay in metres (measured by default).
- `ramen`: the usual window: groot (one big pane), klep (big pane with vent light on top), breed (fixed pane beside a casement), staand (tall casement), schuif (sash; before 1920 slender and tall, after 1885 mostly one pane below and one above), roeden (small panes),
  strook (glass strip over the whole width; at an office: window bands), vierkant, frans (down to the floor), glasinlood (1930s: vent lights with leaded glass on top).
- `begane` / `boven` / `achter` (ground floor at the back) / `achterboven`: the parts of ONE house from left to right, seen from outside. With `spiegel: true` every second house of the row is mirrored, so
  that front doors sit in pairs. Parts: deur, raam, raam-breed, raam-smal, raam-frans, raam-klein, raam-hoog (tall landing window), strook, erker (bay), garage, garage-dubbel, berging, winkel, entree (hall of a flat),
  trap (stairwell glass), schuifpui, tuindeur (double), achterdeur, keukenraam, balkondeur, loggia, blind. For flats this is one bay (`travee`).
- `zij` (end walls): blind, klein (a small window here and there), raam.
- `balkon.soort`: geen, balkon, doorlopend, loggia, galerij, frans. loggia = a real recess: the balcony door and the wide window beside it in `boven`/`achterboven` turn into it by themselves (or write the part `loggia`). Balconies also work on houses, at every `balkondeur`, `schuifpui` or `tuindeur` above the ground floor. `hek`: spijlen, paneel, glas, beton, steen. `plek`: voor, achter, beide.
- `luifel`: geen, deur (small roof above the front door), doorlopend (along the whole row), portiek (recessed front door), afdak (sloping roof along the front).
- `dakkapel`: `{ "kleur": "#f0efe9" }`. Dormers come from the 3D model and the height scan, exactly where they are; the older share (a number, or `voor` and `achter`) is accepted but not used. `dakraam`: share with roof windows. Solar panels and green roofs come from open data.
- `dakrand` (eaves, gutter, roof edge): wit, donker, zink, hout, beton, steen, geen or a colour; with `overstek: 0.6` a wide overhang in metres. `boeihoogte: 1.8` = height of the fascia of a flat roof in metres (a shop with a wide coloured band). `schoorsteen`: true, false, hoog; used where the height scan shows no chimneys.
- `extra`: rollaag (soldier course above windows), spekband (two light bands per storey), speklagen (light brick courses over the whole wall, as around 1900), siermetselwerk (bands of patterned brick), erker, penant (brick piers between houses; a strook stops at the piers; at an office: piers in front of the window bands make a grid), latei (concrete lintel), luiken (shutters), glasinlood, boog (before 1920: flat arches with light stones above windows and doors; later: round arch over a recessed door), trap (front steps),
  betonband (visible floors), zonwering (awnings), hoekblokken, carport, kopramen, neggekant (light surround of the windows).
- `voortuin`: tegels, gras, heg, hek, muurtje, geen (used for the greenery).

The facade maker (owner: C2) keeps this file up to date; new fields appear here first. Unknown words are ignored and reported by `--controle`.
