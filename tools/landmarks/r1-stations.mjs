// The two small stations as names on the map. Their shelters stand in the building register; here they are taken away from the makers of houses, because
// tools/lib/spoor/perron.mjs draws them together with the platforms. Only the distant version (a plain block) and a small hatch on the roof come from this file.
import { L } from '../../src/world/format.js';
import { BRUGGEN } from '../lib/spoor/station.mjs';
const HAL = (o) => ({ id: o.id, bag: o.bag, naam: o.naam, soort: 'station', clearProps: 6, build(M, api) {
  const [x, y] = o.mid, h = o.h; if (api.far) { M.box(x, y, h, o.len / 2, o.br / 2, o.hoog, L.PLAIN, o.kleur, { rot: o.rot }); return; }
  M.box(x, y, h + o.hoog, .45, .3, .16, L.PLAIN, [120, 122, 122], { rot: o.rot }); // hatch: invented
} });
// middle, direction, sizes and heights measured (register outline, height data); h = platform, m NAP
export default [
  HAL({ id: 'station-oost', bag: '0796100000230999', naam: "Station 's-Hertogenbosch Oost", mid: [1059.4, 1240], rot: .08, len: 15, br: 5.6, h: 10.1, hoog: 3.7, kleur: [150, 130, 104] }),
  HAL({ id: 'station-rosmalen', bag: '0796100000244299', naam: 'Station Rosmalen', mid: [4526.9, 2866], rot: .449, len: 23.4, br: 6.8, h: 6.2, hoog: 3.5, kleur: [104, 80, 70] }),
  // the three wooden bridges beside station Oost: this claims their decks, so that the general bridge leaves out its own sides and railings; they are drawn by tools/lib/spoor/station.mjs
  ...BRUGGEN.map((b) => ({ id: b.id, naam: b.naam, soort: 'brug', at: b.at, bgt: b.ids, build(M) { M.box(...b.at, 9.35, .12, .12, .12, L.PLAIN, [84, 75, 66]); } })), // (a landmark without any face is left out; this small block hides between the beams)
];
