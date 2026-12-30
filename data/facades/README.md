# Facade descriptions

One JSON object per file; key = BAG building id (16 digits), or `nr:<monument number>` when the building is not known.
Written by looking at reference photos (Wikimedia Commons, linked from the Dutch monument lists). The photos are not in the game or in Git.

| field | meaning |
|---|---|
| `nr` | monument number of the photo that was used |
| `wall` | `brick`, `stripes` (brick with light stone bands), `plaster`, `stone` |
| `col` | wall colour in neutral daylight, `#rrggbb` |
| `trim` | cornice, bands, window heads (default off-white) |
| `frame` | window frames (default white) |
| `bays` | windows next to each other on the first floor, whole front |
| `floors` | storeys up to the cornice, ground floor included, gable or roof not included |
| `hs` | relative storey heights from the ground up, only when clearly different, e.g. `[1.3,1,0.8]` |
| `win` | `sash` (many small panes), `t` (top light with casements or large panes below), `one` (undivided), `cross` (stone cross window), `lead` (leaded glass), `band` (wide steel-framed strip) |
| `head` | window tops: `flat` (default), `seg` (slightly curved), `round`, `point` |
| `ww`, `wh` | window width as part of a bay, height as part of a storey (first floor), e.g. 0.6 and 0.68 |
| `orn` | any of `lintel`, `ped` (small pediment or hood above windows), `surround`, `shutters`, `balcony`, `quoins`, `pilasters`, `bands` (between storeys), `brackets` (under the cornice) |
| `shut` | colour of the shutters |
| `top` | `cornice` (straight, roof behind), `parapet`, `step`, `bell`, `neck`, `spout`, `point` (plain gable) |
| `gwin` | windows per row in the gable, from the bottom up, e.g. `[2,1]` |
| `dormers` | dormers on the front roof slope |
| `gf` | ground floor: `shop`, `shopold` (classic wooden front), `arch` (arched shop windows), `house` (door and windows), `gate` |
| `gcol` | colour of the shopfront or ground floor when it differs |
| `door`, `dcol` | bay of the front door from the left (0 = first) and its colour, for `house` and `gate` |
| `parts` | several fronts in one building, from left to right: a list of the fields above, each with `w` (relative width) |
| `note` | anything striking that the fields cannot express |
