// Every train type that runs through 's-Hertogenbosch in the 2027 timetable: true lengths, pivots, doors and speeds. No three.js here: the timetable engine and tools may read it anywhere.
// Which type runs on which line, and all sources: docs/ov-treinen.md.
//   Distances in metres from the MIDDLE of the car, + = towards the A end (cars[0] is the A end of the train). Heights above the top of the rail.
//   bogies = [pivot at the A side, pivot at the B side]. Cars that share a bogie have that pivot at their very end, so neighbours stay joined on a curve.
//   doors = middles of the entrances; the same on both sides (left and right) for all these types.

/** One car: n = drawing (tekening.js), l = length, p = pivots, d = doors, t = drawn turned round (B end car = the A end car turned). */
const car = (n, l, p, d, t = false) => ({ key: n, length: l, bogies: t ? [-p[1], -p[0]] : p, doors: t ? d.map((v) => -v).reverse() : d, turned: t });

// VIRM: Talbot brochure of 1994 (elevation, plan, sections) and the current car lengths. DDZ: car lengths of DDM-2/3 and mDDM, whose three bogies stand 7.25 m apart.
const mBvk = [27.26, [10.19, -9.89], [9.82, -9.05]], ABv = [26.46, [10, -10], [9.87, -9.87]];
// FLIRT: elevation on the Stadler sheet for NS (17.6 m between the pivots of the end car). SLT: lengths from the data sheet; doors worked out from the perspective of a photo whose car lengths are known,
// pivot of the end car taken as far from its neighbour as in the middle cars (the photo agrees). DDZ doors: from two photos in the same way.
const fA = [22.85, [6.18, -11.425], [.93, -6.28]], fB = [17.5, [8.75, -8.75], [3.6, -3.6]];
const sA = [19.09, [6.045, -9.545], [-.72]], sB = [15.59, [7.795, -7.795], [2.96, -2.96]];
const dS = [26.896, [10, -10], [10, -9.75]], dB = [26.4, [10, -10], [9.75, -9.75]], dK = [21.39, [7.25, -7.25], [7.05, -8.2]];
const flirt = (n, k) => [car(`${n}A`, ...fA), ...Array.from({ length: k }, () => car(`${n}B`, ...fB)), car(`${n}A`, ...fA, true)];
const slt = (k) => [car('sltA', ...sA), ...Array.from({ length: k }, () => car('sltB', ...sB)), car('sltA', ...sA, true)];

const type = (name, kind, cars, o) => ({ name, kind, cars, length: cars.reduce((s, c) => s + c.length, 0), ...o });
const VIRM = { vmax: 160, acc: .6, dec: 1.0, door: 1.3, floor: 1.163, width: 3.02, height: 4.67 }, DDZ = { vmax: 140, acc: .55, dec: .9, door: 1.9, floor: 1.183, width: 2.78, height: 4.606 };
const FLIRT = { vmax: 160, acc: .9, dec: 1.0, door: 1.3, floor: .78, width: 2.82, height: 4.12 }, SLT = { vmax: 160, acc: .76, dec: 1.0, door: 1.3, floor: .8, width: 2.84, height: 4.21 };

export const TYPES = {
  virm4: type('VIRM-IV', 'Intercity', [car('virmK', ...mBvk), car('virmP', 27.46, ABv[1], ABv[2]), car('virmB', ...ABv), car('virmK', ...mBvk, true)], VIRM),
  virm6: type('VIRM-VI', 'Intercity', [car('virmK', ...mBvk), car('virmB', ...ABv), car('virmB', 26.96, ABv[1], ABv[2]), car('virmP', 27.46, ABv[1], ABv[2]), car('virmB', ...ABv), car('virmK', ...mBvk, true)], VIRM),
  ddz4: type('DDZ-4', 'Intercity', [car('ddzS', ...dS), car('ddzB', ...dB), car('ddzB', ...dB), car('ddzK', ...dK, true)], DDZ),
  ddz6: type('DDZ-6', 'Intercity', [car('ddzS', ...dS), ...Array.from({ length: 4 }, () => car('ddzB', ...dB)), car('ddzK', ...dK, true)], DDZ),
  flirt3: type('FLIRT 3 (NS), 3 cars', 'Sprinter', flirt('flirt', 1), FLIRT),
  flirt4: type('FLIRT 3 (NS), 4 cars', 'Sprinter', flirt('flirt', 2), FLIRT),
  slt4: type('SLT-IV', 'Sprinter', slt(2), SLT),
  slt6: type('SLT-VI', 'Sprinter', slt(4), SLT),
  arriva3: type('FLIRT 3 (Arriva Limburg), 3 cars', 'Nachttrein', flirt('arriva', 1), FLIRT),
};
