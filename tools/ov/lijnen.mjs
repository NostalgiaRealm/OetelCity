// What the timetable does not tell: the formula and the kind of vehicle per line. Sources and certainty: docs/ov.md.
// v = kinds of vehicle that drive on the line, the usual one first. Buses: names of src/transit/bus/types.js (who drives where: list of the builder of the buses, from a fan wiki and the vehicle register);
// trains: names of src/transit/trein/types.js, coupled sets with a plus, front one first when the train leaves the depot.

/** Kinds of bus: L = length (m), voor = from the front bumper to the front axle (m). The trains are in src/transit/trein/types.js. */
export const SOORT = {
  ietram12: { L: 12.16, voor: 2.8, naam: 'Irizar ie tram, electric city bus with a tram-like nose' }, lf122: { L: 12.2, voor: 2.72, naam: 'VDL Citea LF-122, electric city bus' }, lf181: { L: 18.1, voor: 2.72, naam: 'VDL Citea LF-181, electric articulated bus' }, volvo7900e: { L: 12, voor: 2.7, naam: 'Volvo 7900, electric city bus' },
  u12: { L: 12.17, voor: 2.74, naam: 'Yutong U12, electric regional bus' }, u13: { L: 12.97, voor: 2.74, naam: 'Yutong U13, electric express bus' }, u15: { L: 14.95, voor: 2.74, naam: 'Yutong U15, electric express bus with three axles' },
  le122: { L: 12.2, voor: 2.72, naam: 'VDL Citea LE-122, electric regional bus' }, le122rr: { L: 12.2, voor: 2.72, naam: 'VDL Citea LE-122 in RRReis colours' }, le135rr: { L: 13.5, voor: 2.72, naam: 'VDL Citea LE-135 in RRReis colours' }, sprinter: { L: 5.93, voor: 1, naam: 'Mercedes-Benz Sprinter, neighbourhood bus with eight seats' }, crafter: { L: 5.99, voor: 1, naam: 'Volkswagen Crafter, neighbourhood bus with eight seats' },
};
/** Formulas: colour of a line without a colour of its own in the timetable. */
export const FORMULES = {
  stad: { naam: 'Bravo city bus', kleur: '#6d2077' }, stadgo: { naam: 'BravocityGo', kleur: '#6d2077' }, transfer: { naam: 'transferium bus (P+R)', kleur: '#00a0d6' }, streek: { naam: 'Bravo regional bus', kleur: '#6d2077' },
  direct: { naam: 'Bravodirect', kleur: '#00a6de' }, buurt: { naam: 'neighbourhood bus', kleur: '#953192' }, school: { naam: 'school bus', kleur: '#6d2077' }, rrreis: { naam: 'RRReis', kleur: '#00becd' }, trein: { naam: 'train', kleur: '#003082' },
};
const L = (f, ...v) => ({ f, v }), virm = L('trein', 'virm6+virm4', 'virm6', 'virm4+virm4', 'virm4'), stop = L('trein', 'flirt4+flirt3', 'flirt4', 'flirt3+flirt3', 'flirt3');
export const LIJNEN = {
  1: L('stad', 'ietram12'), 2: L('stadgo', 'ietram12'), 3: L('stad', 'lf122'), 4: L('stadgo', 'ietram12'), 5: L('stad', 'lf122'), 6: L('transfer', 'lf181'), 7: L('stad', 'lf122'), 8: L('transfer', 'volvo7900e'),
  136: L('streek', 'u12'), 137: L('streek', 'u12'), 140: L('streek', 'u12'), 150: L('streek', 'u12'), 158: L('streek', 'u12'), 159: L('streek', 'u12'), 181: L('direct', 'le122'), 335: L('direct', 'u12'),
  237: L('buurt', 'crafter'), 238: L('buurt', 'sprinter'), 239: L('buurt', 'sprinter'), 240: L('buurt', 'sprinter'), 250: L('buurt', 'sprinter'), 330: L('direct', 'u13'), 340: L('direct', 'u13'), 531: L('direct', 'u15'), 532: L('direct', 'u15'), 536: L('direct', 'u15'), 540: L('direct', 'u15'),
  635: L('school', 'u12'), 639: L('school', 'u12'), 640: L('school', 'u12'), 650: L('school', 'u12'), 165: L('rrreis', 'le135rr'), 166: L('rrreis', 'le122rr'), 266: L('buurt', 'sprinter'), 267: L('buurt', 'sprinter'), 626: L('rrreis', 'le122rr'), 669: L('rrreis', 'le122rr'), 801: L('rrreis', 'le122rr'),
  // trains: longest first (rush hours), shortest last (late evening)
  IC27: virm, IC28: virm, IC29: virm, IC30: virm, IC31: virm, IC39: virm, IC240: L('trein', 'virm6', 'virm4'), IC242: L('trein', 'virm6', 'virm4'), IC36: L('trein', 'virm6', 'ddz6', 'virm4', 'ddz4'),
  S65: stop, S66: stop, S77: L('trein', 'slt6+slt4', 'slt6', 'slt4+slt4', 'slt4'), S79: L('trein', 'slt6+slt4', 'slt6', 'slt4+slt4', 'slt4'), NT32700: { ...L('trein', 'arriva3'), naam: 'Night train Schiphol - Maastricht / Heerlen', kleur: '#00a5b5' },
};
