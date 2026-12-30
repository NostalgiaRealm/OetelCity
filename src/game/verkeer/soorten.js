// The kinds of vehicles: sizes, how they drive, their colours, and where you meet them. Only data, no shapes (those are in voertuigen.js), so it also runs in Node.
//   kies(edge, place, autos) -> kind      picks a kind for a car that appears on that road (place = plek.bij(x, z))
//   SOORT.hatch = { naam, l, b, h, wb, vo, ao, r, ... }     metres: length, width, height, wheelbase, front and rear overhang, wheel radius
//     staart = from the front axle to the very end; lb = length of the front part and hinge, aas, al = coupling, distance to the point the trailer turns about (a bit in front of its wheels at 8 m: the last axle steers along, as on Dutch city trailers) and trailer length (only with a trailer); vmax in m/s; acc, rem in m/s2; T = headway in s; bocht = share of the usual speed in bends
// Sizes: usual ones for the class, not of any one model. Colours of passenger cars: counted by the RDW (open data, 27 December 2026, 10.9 million cars: grey 33.3 %, black 24.5, white 15.3, blue 12.7,
// red 6.0, green 3.2, brown 2.2, yellow .9, orange .7, beige .7, purple .4). RDW bodies: hatchback 36 %, estate 30, MPV 21, saloon 6, convertible 2. The shades and the colours of vans and lorries are chosen (the RDW does not register those).
import { plek } from './plek.js';

let bron = Math.random; const rnd = () => bron(), een = (l) => l[rnd() * l.length | 0];
/** Runs fn with random numbers from r instead of Math.random: the same car again at the same place. */
export function metZaad(r, fn) { bron = r; try { return fn(); } finally { bron = Math.random; } }
/** Weighted choice from [weight, value, weight, value, ...]. */
export function gewogen(l) { let s = 0, best = l[1]; for (let i = 0; i < l.length; i += 2) { s += l[i]; if (l[i] > 0 && rnd() * s < l[i]) best = l[i + 1]; } return best; }
const TINT = {
  grijs: [0x8e9296, 0x6d7276, 0xa9adb0, 0x54585c, 0xb8bbbd, 0x7c8288, 0x43474b], zwart: [0x17181a, 0x1d1f22, 0x141517, 0x22252a], wit: [0xe9ebec, 0xdfe2e3, 0xf0f0ec], blauw: [0x23406b, 0x1c2f52, 0x2f5f97, 0x3d7ab8, 0x5b8fb5, 0x173a5c],
  rood: [0xa31d22, 0x8a1a20, 0xc02a2a, 0x74181f], groen: [0x2f4a3a, 0x4d6b4a, 0x6f8f5c, 0x1f3b33], bruin: [0x5b4636, 0x74583f, 0x46352b], geel: [0xe0b423, 0xd9c23c], oranje: [0xd0672a, 0xc25a1e], beige: [0xc3b79d, 0xb5a78a], paars: [0x563a63, 0x6b3f6a],
};
/** The colour of a passenger car, in the real Dutch shares. */
export const autokleur = () => een(TINT[gewogen([33.3, 'grijs', 24.5, 'zwart', 15.3, 'wit', 12.7, 'blauw', 6, 'rood', 3.2, 'groen', 2.2, 'bruin', .9, 'geel', .7, 'oranje', .7, 'beige', .4, 'paars'])]);
const vrolijk = () => een([...TINT.rood, ...TINT.geel, ...TINT.oranje, ...TINT.blauw, ...TINT.groen, 0xe9ebec, 0x7fb6c4, 0xe8a9a0, 0x9cc5a1]), buskleur = () => gewogen([58, 0xeceeed, 12, 0x8e9296, 8, 0x1d1f22, 7, 0x23406b, 5, 0xa31d22, 4, 0xe0b423, 3, 0x4d6b4a, 3, 0xd0672a]);
const zeil = () => gewogen([22, 0xe6e6e2, 14, 0x24497c, 12, 0xb0282c, 10, 0x2f7a4d, 9, 0xe0b423, 8, 0x8d9298, 8, 0xd0672a, 6, 0x1e7f8f, 5, 0x5a3c78, 6, 0x22262b]);

const M = (naam, l, b, h, wb, vo, r, o = {}) => ({ naam, l, b, h, wb, vo, ao: l - wb - vo, staart: l - vo, r, lb: l, hinge: 0, aas: 0, al: 0, vmax: 40, acc: 2, rem: 2.6, T: 1.25, bocht: 1, zwaar: false, land: false, traag: 1, kleur: autokleur, kleur2: null, ...o });
export const SOORT = {
  mini: M('mini', 3.58, 1.64, 1.5, 2.36, .64, .285, { acc: 1.8, kleur: () => rnd() < .35 ? vrolijk() : autokleur() }),
  hatch: M('hatch', 4.2, 1.79, 1.47, 2.6, .84, .315),
  stat: M('stat', 4.68, 1.83, 1.48, 2.73, .9, .325),
  suv: M('suv', 4.46, 1.86, 1.66, 2.66, .87, .35),
  sedan: M('sedan', 4.72, 1.85, 1.44, 2.88, .84, .34, { acc: 2.4 }), // the electric saloon
  mpv: M('mpv', 4.45, 1.83, 1.8, 2.76, .86, .325, { acc: 1.7, kleur: () => rnd() < .3 ? buskleur() : autokleur() }), // small van or people carrier
  busje: M('busje', 5.9, 2.02, 2.52, 3.64, 1.02, .35, { acc: 1.6, T: 1.4, bocht: .92, kleur: buskleur }), // delivery van
  pickup: M('pickup', 5.32, 1.88, 1.8, 3.2, .92, .385, { acc: 1.7, bocht: .94 }),
  taxi: M('taxi', 4.72, 1.85, 1.44, 2.88, .84, .34, { kleur: () => gewogen([60, 0x17181a, 20, 0x54585c, 12, 0xdfe2e3, 8, 0x1c2f52]) }), // blue plates, sign on the roof
  bak: M('bak', 8.6, 2.5, 3.65, 4.9, 1.38, .5, { acc: 1.1, rem: 2.2, T: 1.7, bocht: .78, vmax: 24.5, zwaar: true, kleur: buskleur, kleur2: zeil }), // lorry with a box
  oplegger: M('oplegger', 16.4, 2.52, 3.95, 3.75, 1.42, .52, { lb: 6.05, hinge: .55, aas: 6.7, wielas: 8, al: 13.4, acc: .8, rem: 2.1, T: 1.9, bocht: .66, vmax: 23.6, zwaar: true, kleur: () => rnd() < .5 ? buskleur() : zeil(), kleur2: zeil }), // articulated lorry
  trekker: M('trekker', 4.7, 2.3, 2.95, 2.65, .85, .86, { acc: 1, rem: 2, T: 1.6, bocht: .8, vmax: 9.7, zwaar: true, land: true, kleur: () => een([0x2f7a35, 0x2563a8, 0xb5282a, 0x3f8f45, 0xd0672a]) }),
  brommob: M('brommob', 2.92, 1.46, 1.5, 1.98, .44, .27, { acc: 1.2, vmax: 12.5, kleur: vrolijk }), // moped car, 45 km/h
  motor: M('motor', 2.15, .8, 1.35, 1.45, .35, .31, { acc: 3, rem: 3, T: 1.1, kleur: vrolijk }),
};
SOORT.sedan.elek = SOORT.taxi.elek = true;
/** Which kind drives here: by kind of road, place and hour. */
export function kies(e, p, autos) {
  const v = plek.nu('vracht'), s = p?.soort, k = e.kind, snel = k === 'motorway' || k === 'trunk', groot = snel || k === 'primary' || k === 'secondary', werk = s === 'werk' || s === 'kantoor', klein = e.speed <= 30 || k === 'service' || k === 'living_street', eng = !e.oneway && (e.width || 4) < 4.6;
  if (k === 'track') return s === 'polder' || rnd() < .4 ? SOORT.trekker : null; const S = SOORT;
  return gewogen([14, S.mini, 25, S.hatch, 21, S.stat, 19, S.suv, 7, S.sedan, 8, S.mpv, (werk ? 9 : 5.5) * (.35 + v), S.busje, 1.3, S.pickup, p?.station ? 9 : s === 'centrum' ? 3 : .8, S.taxi,
    (snel ? 5 : groot || werk ? 4.5 : eng ? .15 : .7) * v, S.bak, (snel ? 11 : werk && !eng ? 6 : groot ? 2 : 0) * v, S.oplegger, s === 'polder' && !snel && !groot && plek.uur > 6 && plek.uur < 21 ? 6 : 0, S.trekker, klein ? 1.2 : e.speed <= 50 ? .6 : 0, S.brommob, .9, S.motor]);
}
