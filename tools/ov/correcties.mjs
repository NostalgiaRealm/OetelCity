// Known faults in the open data, with what is right and how that was found. Key = stop code of the timetable (GTFS stop_id).

/** The timetable uses each other's quay codes: route shape and stop position in the timetable show that 7710 is the stop towards the station (north-east bound), the stop register says the opposite. */
export const WISSEL = { 4287710: 'NL:Q:63000090', 4287711: 'NL:Q:63000080' };

/** Bus station: the register has the bays on a line with 5 m between them (made up), in reality they are 6.2 m apart. Measured in the aerial picture of 2026 (6 cm per pixel): the white block line along the left edge of
 *  each platform, and the front of the bus that stands in bay E. x, y north = kerb beside the front of the bus; r = direction. Bay J fits already. */
const baai = (x, y) => ({ x, y, r: 27.9 });
export const PLEK = { 4287712: baai(-596.1, 66.5), 4287720: baai(-601.5, 67.9), 4287718: baai(-606.9, 69.4), 4287721: baai(-612.3, 70.8), 4287722: baai(-617.7, 72.2), 4287723: baai(-623.1, 73.7), 4287724: baai(-628.4, 75.1), 4287725: baai(-633.8, 76.5), 4287719: baai(-639.2, 78),
  4287764: { x: -2327.9, y: -470.8, r: 249 }, // P+R Deutersestraat: the register is 20 m too far west; seen in the aerial picture: north side of the oval loop, a bus stands there
  4287789: { x: 417.7, y: -556.5, r: 141 }, // Hertog Hendriksingel: the raised kerb with the shelter begins 6 m further back than the register says
  4287822: { x: 364.4, y: 3084.3, r: 336.5 }, // Eerste Morgendreef: shelter and raised kerb lie about 12 m further on
  4285343: { x: -2090.5, y: 4984.5, r: 137 }, // Treurenburg: the register puts it behind the roundabout, the timetable and the aerial picture (lay-by with a shelter) before it
};

/** Places at the bus station where a bus waits for its bay: along the south side of the yard, facing east. Seen in the aerial picture (a bus stands on W2); W1 is the next place in front of it. x, y north = front of the bus. */
export const WACHT = { W1: { x: -623.5, y: 26.2, r: 103.3 }, W2: { x: -637, y: 29.4, r: 103.3 } };
const A = '4287712', BAAIEN = ['4287720', '4287718', '4287721', '4287722', '4287723', '4287724', '4287725', '4287719', '4287726'], ROND = [[-590, 88], [-612, 96], [-655, 105], [-667, 60], [-671, 34]];
/** Moves at the end of a line [from, to, places it passes]: in the timetable every line arrives in bay A and leaves from another one. How the buses drive in between (round the bays, or by a waiting place) is an assumption.
 *  Other termini: the bus leaves from the place where it arrives, or the timetable gives two places and the bus goes out of sight in between. */
export const KEER = [
  ...BAAIEN.map((b) => [A, b, [...ROND, [-650, 27]]]), [A, 'W1', ROND], [A, 'W2', ROND], ['W1', BAAIEN[0]], ['W1', BAAIEN[1]], ...BAAIEN.slice(0, 4).map((b) => ['W2', b]),
];
