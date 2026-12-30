# Open points

Rewritten on 27 December 2026 for the final build of the whole city; everything that was solved is gone from this list (the old list is only in the local history, not on GitHub). Places are world x,z with z south. "Looked" = seen in pictures of the trial build that evening.

## Streets, traffic, boats
- Cars can still touch at (2074,-3128), (2181,-2913), (288,-4208) and on the narrow service road (480,-3960).
- Tour boats: 0.9 m from a moored ship at (-258,-392); the hull touches the vault at (36,345) by at most 0.36 m; they block the player for a while at (108,344), (61,324), (54,331).
- Paint: combined arrows are rough; at the Bruistensingel the hatched triangle (1087,-1097), the white block (1088,-1081) and the row of teeth beside it are missing. Lane lines in the shadow of trees are derived from the lines around them, not measured.
- Not drawn: gutters, advertising columns and cycle signposts (no register has them).
- A triangle of concrete lies on the street at (-4836,-5301).
- Shop signs use the names of OpenStreetMap as plain text; some moved to another front when the fronts were turned (not all looked at).
- Floodlit at night by assumption, without a photo, except the Noordbrabants Museum: the other monuments that light up.

## Levels, steps, ground
- `tools/stad/wegen.mjs` lists every place where a road, cycle path or footpath meets a step, a wall or a fence; the counts of the final build are in [verder.md](verder.md).
- Steps higher than a cyclist takes: (-615,-213) 0.52 m, (-3876,-4363) 0.49 m, (-4035,-3720), (-2482,-6001), (4099,-598). On foot: (-653,-9) 0.35 m, jetty to stairs (470,0) 0.75 m.
- Not walkable: the ramp and patios of the Provinciehuis, x 1767 to 1789, z 1204 to 1243.
- Low bridges that are still closed: footbridges (4935,-5182), (4964,-5195), (5020,-5398). Decks 0.4 to 1.3 m off the street: (4919,-5174), (4933,-5075), (4801,-5325), (4859,-5240).
- Small faults in the ground: slit under the back of the Citadel rampart wall (12,-684) to (25,-664); torn edge strips along the tunnel ramp (-517,-150); dark tip beside the white line (-6451,-5538).
- Side passages of 1.2 m in Leliënhuyze: walkers stick at (-3844,-4330).

## Buildings
- 24 houses inside the town walls have no front on their address side; ten of them are ordinary houses: Water en Vuurplein 2, 3, 4, 15, 16, Achter de Tolbrug 12, Zuid Willemsvaart 1/3 and 201, Sint Geertruikerkhof 1, van Berckelstraat 3-7.
- Houses on the border of two squares can face another way in each of them: (94,-4575), (539,-3827) (12 of 6,887 counted).
- Against the photo: garden wall of Baselaarsstraat 8 (718,311) too high; Rietveldenweg 64 misses its red office part; college block with upper floors 0.9 m too far out.
- Not in the facade maker: carports, louvre windows, party walls above the roof, a storey count in the style files (tall old houses get three floors instead of two), curved gables.
- New blocks: garden walls in front of Buitenplaats 163 (4318,-1292) not finished; the block of 15 homes (4591,-1384) is plain; roof shapes unknown at (4548..4619,-1282..-1338) and (4651..4660,-1338..-1378); white slivers at (-1280,-158); a dark wedge on the ground at (-1538,-815).
- Mammoet 30 and other halls: long walls without windows, because no photo shows them.
- Hotel The Den and the cinema block beside it (Paleiskwartier) follow photos; assumed, because no photo shows them: the north and west sides of the hotel, the west and north sides of the brick slab of the cinema, the white box below its edge.
- Shop signs stay above an arcade where the shop front itself now stands further back: "Jumbo City" at (-295,-106).
- Buildings newer than the laser survey of 2024: outline, floor area and use come from the register (BAG); height and roof are calculated from the floor area, not measured.
- Canopies without a building hang at 3.65 m.
- The check that keeps windows out of openings also takes away about a hundred good ones, mostly on low links between two buildings: (-774,-2934), (-631,354).

## Not built, for want of a photo
- Artworks: Naald (368,-4278), Drie Zebra's (-79,-4413), Regenboog (82,-3879), Borstels (186,-4441), De Schans (-342,-4132), Vlinders (3850,-4046), eight in the centre. At (4955,-94) a general's statue stands where De Katapult belongs.
- De Waterpoort (-197,-568), Claraklooster (470,183), Mariabrug, Hinthamereinde 21, fronts of Smalle Haven 147, 149-151, 169, 179, 227, 229-231 and Koningsweg 9-15, 43, 73-99, Hintham 26-40 and 96-122.
- Few or no free street photos: Empel, De Groote Wielen, the newer parts of Engelen, Boschveld, many post-war streets. Colours and windows there are partly invented.
- Marina clubhouses, houseboats in the Industriehaven, the canal lock (2100,-5530) (only from the base map).

## Railway and buses
- The lifts of the station do not work. No freight trains: their timetable is not public. The number of carriages of a train is assumed.
- Overhead line: masts beside the old track have no arms.
- The posters and the text of the notices at the stops are invented.

## Technical
- `tools/bake.mjs` without `OETEL_OUT` overwrites `public/world/`.
- Not tested: see "Tested" in [README.md](../README.md).
