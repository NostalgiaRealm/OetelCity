// The buses that drive in 's-Hertogenbosch since 13 December 2026 (sources: docs/ov-bussen.md).
// MEASURED: length, width, height, wheelbase and number of door leaves from the Dutch vehicle register (RDW open data) of these very buses; overhangs from the makers' data sheets (VDL: from photos).
// FROM PHOTOS (side straightened to scale, about 5 cm): places of doors, windows and colour edges. All positions along the bus are metres BEHIND THE FRONT AXLE (negative = in front of it).
// deuren: { zijde 'r', z = middle, breed = width of the opening, bladen = moving leaves }; stoelen: rows [z, floor height, seats left, seats right, 1 = facing back]

const BRAVO = { rood: '#dc1018', wit: '#eceded', blauw: '#2a9bd6', paars: '#54308c', stijl: 'bravo' }, RRREIS = { rood: '#f1f2f0', wit: '#f1f2f0', blauw: '#1d74c4', paars: '#6a3f98', groen: '#12a05c', stijl: 'rrreis' };
const E = { breedte: 2.55, wiel: .478, elektrisch: true, kleuren: BRAVO }, deur = (z, breed, bladen = 2) => ({ zijde: 'r', z, breed, bladen });
// VDL Citea of the new generation: LF = low floor all the way (city), LE = higher behind the rear door (regional)
const CITEA = { ...E, stijl: 'citea', voor: 2.72, vervoerder: 'Bravo (Arriva)' };
const YUTONG = { ...E, stijl: 'yutong', hoogte: 3.39, voor: 2.74, vervoerder: 'Bravo (Arriva)' };

export const TYPES = {
  // Irizar ie tram 12, fleet 4761-4778: city lines 1, 2 and 4. Door widths from the register (0.80, 1.20, 1.10), places from the maker's floor plan and a photo
  ietram12: { ...E, naam: 'Irizar ie tram 12', vervoerder: 'Bravo (Arriva)', stijl: 'irizar', lengte: 12.16, hoogte: 3.4, voor: 2.8, achter: 3.4, assen: [0, 5.96], zitplaatsen: 33, vloer: .33, deuren: [deur(-1.12, .8, 1), deur(2.8, 1.2), deur(7.3, 1.1)],
    stoelen: [[.35, .58, 1, 1], [1.35, .33, 2, 2], [3.45, .33, 0, 0], [4.35, .33, 2, 2], [5.15, .55, 2, 2, 1], [6.1, .55, 2, 2], [7.1, .33, 2, 0], [7.95, .33, 2, 0], [8.8, .5, 2, 2]] },
  // VDL Citea LF-122 Electric, fleet 4701-4740: city lines 3, 5 and 7
  lf122: { ...CITEA, naam: 'VDL Citea LF-122 Electric', lengte: 12.2, hoogte: 3.24, achter: 3.13, assen: [0, 6.35], zitplaatsen: 35, vloer: .34, deuren: [deur(-1.8, .92, 1), deur(4.85, 1.28), deur(8.02, 1.24)],
    stoelen: [[.3, .6, 2, 2, 1], [1.2, .34, 2, 2], [2.05, .34, 2, 2], [2.9, .34, 2, 2], [5.9, .58, 2, 2, 1], [6.8, .58, 2, 2], [7.7, .34, 2, 0], [8.75, .55, 2, 2]] },
  // VDL Citea LF-181 Electric (articulated), fleet 3043-3046: city line 6
  lf181: { ...CITEA, naam: 'VDL Citea LF-181 Electric', lengte: 18.1, hoogte: 3.24, achter: 3.13, assen: [0, 6.35, 12.25], knik: [7.95], zitplaatsen: 53, vloer: .34, deuren: [deur(-1.8, .92, 1), deur(4.35, 1.28), deur(10.3, 1.28)],
    stoelen: [[.3, .6, 2, 2, 1], [1.2, .34, 2, 2], [2.05, .34, 2, 2], [2.9, .34, 2, 2], [5.6, .34, 2, 0], [6.4, .58, 2, 2], [9.2, .34, 2, 2], [11.45, .34, 2, 2], [12.3, .58, 2, 2, 1], [13.2, .58, 2, 2], [14.0, .45, 2, 2], [14.75, .5, 2, 2]] },
  // Volvo 7900 Electric, fleet 4852-4858: city line 8
  volvo7900e: { ...E, naam: 'Volvo 7900 Electric', vervoerder: 'Bravo (Arriva)', stijl: 'volvo', lengte: 12.0, hoogte: 3.3, voor: 2.7, achter: 3.3, assen: [0, 6.0], zitplaatsen: 35, vloer: .33, deuren: [deur(-1.27, 1.2), deur(3.17, 1.2), deur(7.78, 1.2)],
    stoelen: [[.35, .58, 1, 1, 1], [1.2, .33, 2, 2], [2.0, .33, 2, 2], [4.4, .33, 0, 2], [5.3, .56, 2, 2, 1], [6.2, .56, 2, 2], [7.1, .33, 2, 0], [7.95, .33, 2, 0], [8.7, .5, 2, 2]] },
  // Yutong U12 low entry, fleet 4501-4541: regional lines 136, 137, 140, 150, 158, 159, 335 and the school lines
  u12: { ...YUTONG, naam: 'Yutong U12', lengte: 12.17, achter: 3.43, assen: [0, 6.0], zitplaatsen: 40, vloer: .34, deuren: [deur(-1.58, 1.3), deur(3.65, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [4.9, .62, 2, 2], [5.7, .62, 2, 2], [6.5, .78, 2, 2], [7.3, .78, 2, 2], [8.1, .78, 2, 2], [8.9, .78, 2, 2]] },
  // Yutong U13, fleet 4651-4695: Bravodirect 330 and 340
  u13: { ...YUTONG, naam: 'Yutong U13', vervoerder: 'Bravodirect (Arriva)', lengte: 12.97, achter: 3.43, assen: [0, 6.8], zitplaatsen: 44, vloer: .34, deuren: [deur(-1.58, 1.3), deur(4.45, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [3.2, .34, 2, 2], [5.7, .62, 2, 2], [6.5, .62, 2, 2], [7.3, .78, 2, 2], [8.1, .78, 2, 2], [8.9, .78, 2, 2], [9.7, .78, 2, 2]] },
  // Yutong U15 (three axles), fleet 4601-4644: Bravodirect 531, 532, 536 and 540
  u15: { ...YUTONG, naam: 'Yutong U15', vervoerder: 'Bravodirect (Arriva)', lengte: 14.95, achter: 3.46, assen: [0, 7.15, 8.75], zitplaatsen: 54, vloer: .34, deuren: [deur(-1.58, 1.3), deur(5.0, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [3.2, .34, 2, 2], [4.0, .34, 2, 0], [6.3, .62, 2, 2], [7.1, .62, 2, 2], [7.9, .78, 2, 2], [8.7, .78, 2, 2], [9.5, .78, 2, 2], [10.3, .78, 2, 2], [11.1, .78, 2, 2], [11.7, .78, 2, 2]] },
  // VDL Citea LE-122 Electric in Bravo colours, fleet 9521-9562 (concession West-Brabant): line 181
  le122: { ...CITEA, naam: 'VDL Citea LE-122 Electric', lengte: 12.2, hoogte: 3.19, achter: 3.13, assen: [0, 6.35], zitplaatsen: 46, vloer: .34, deuren: [deur(-1.8, .92, 1), deur(4.2, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [3.1, .34, 2, 0], [5.4, .62, 2, 2], [6.2, .62, 2, 2], [7.0, .62, 2, 2], [7.8, .62, 2, 2], [8.6, .62, 2, 2]] },
  // VDL Citea LE-122 Electric in RRReis colours, fleet 5301-5354 (concession Achterhoek-Rivierenland): line 166
  le122rr: { ...CITEA, naam: 'VDL Citea LE-122 Electric', vervoerder: 'RRReis (Arriva)', kleuren: RRREIS, lengte: 12.2, hoogte: 3.19, achter: 3.13, assen: [0, 6.35], zitplaatsen: 42, vloer: .34, deuren: [deur(-1.8, .92, 1), deur(4.2, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [3.1, .34, 2, 0], [5.4, .62, 2, 2], [6.2, .62, 2, 2], [7.0, .62, 2, 2], [7.8, .62, 2, 2], [8.6, .62, 2, 2]] },
  // VDL Citea LE-135 Electric in snelRRReis colours, fleet 5511-5532: line 165
  le135rr: { ...CITEA, naam: 'VDL Citea LE-135 Electric', vervoerder: 'snelRRReis (Arriva)', kleuren: RRREIS, lengte: 13.5, hoogte: 3.19, achter: 3.53, assen: [0, 7.25], zitplaatsen: 50, vloer: .34, deuren: [deur(-1.8, .92, 1), deur(5.05, 1.28)],
    stoelen: [[.0, .6, 2, 2], [.8, .34, 2, 2], [1.6, .34, 2, 2], [2.4, .34, 2, 2], [3.2, .34, 2, 2], [4.0, .34, 2, 0], [6.2, .62, 2, 2], [7.0, .62, 2, 2], [7.8, .62, 2, 2], [8.6, .62, 2, 2], [9.4, .62, 2, 2], [10.0, .62, 2, 2]] },
  // Mercedes-Benz Sprinter neighbourhood bus (eight seats), fleet 6951-6982: lines 238, 239, 240 and 250
  sprinter: { naam: 'Mercedes-Benz Sprinter (buurtbus)', vervoerder: 'Bravo (Arriva)', stijl: 'sprinter', kleuren: BRAVO, lengte: 5.93, breedte: 2.02, hoogte: 2.8, voor: 1.0, achter: 1.265, assen: [0, 3.665], wiel: .345, band: .22, elektrisch: false, zitplaatsen: 8, vloer: .6,
    deuren: [deur(2.06, 1.2, 2)], stoelen: [[1.8, .6, 2, 0], [2.58, .6, 2, 0], [3.36, .6, 1, 1], [4.1, .6, 1, 1]] },
  // Volkswagen Crafter neighbourhood bus: line 237
  crafter: { naam: 'Volkswagen Crafter (buurtbus)', vervoerder: 'Bravo (Arriva)', stijl: 'crafter', kleuren: BRAVO, lengte: 5.99, breedte: 2.04, hoogte: 2.75, voor: 1.0, achter: 1.35, assen: [0, 3.64], wiel: .345, band: .22, elektrisch: false, zitplaatsen: 8, vloer: .6,
    deuren: [deur(2.06, 1.2, 2)], stoelen: [[1.8, .6, 2, 0], [2.58, .6, 2, 0], [3.36, .6, 1, 1], [4.1, .6, 1, 1]] },
};

/** Which type drives a line (fan wiki "OV in Nederland", December 2026). Key: line number; RRReis has its own numbers 165 and 166. */
export const LIJNTYPE = { 1: 'ietram12', 2: 'ietram12', 4: 'ietram12', 3: 'lf122', 5: 'lf122', 7: 'lf122', 6: 'lf181', 8: 'volvo7900e',
  136: 'u12', 137: 'u12', 140: 'u12', 150: 'u12', 158: 'u12', 159: 'u12', 335: 'u12', 635: 'u12', 639: 'u12', 640: 'u12', 650: 'u12', 330: 'u13', 340: 'u13', 531: 'u15', 532: 'u15', 536: 'u15', 540: 'u15',
  181: 'le122', 165: 'le135rr', 166: 'le122rr', 237: 'crafter', 238: 'sprinter', 239: 'sprinter', 240: 'sprinter', 250: 'sprinter' };
/** Colour of the box around the line number (timetable of the carrier; no colour there = white box). A model can change to another line while it waits for its next trip. */
export const LIJNKLEUR = { 1: '#9370b2', 2: '#8a63a8', 3: '#0068b3', 4: '#9b78b7', 5: '#4fa233', 6: '#00a0d6', 7: '#d9a300', 8: '#c8d68a', 181: '#00bcf2', 330: '#00a6de', 335: '#d6070d', 340: '#00a6de', 531: '#90d2ee', 532: '#90d2ee', 536: '#90d2ee', 540: '#90d2ee', 165: '#00becd', 166: '#00becd', 237: '#953192', 238: '#953192', 239: '#953192', 240: '#953192', 250: '#953192' };
/** Type for a line number; unknown lines get something that fits their kind (2xx neighbourhood bus, 3xx/5xx fast line, 1-20 city, other regional). */
export function typeVoorLijn(lijn, agency = 'BRAVO:ARR') {
  const n = parseInt(lijn, 10); if (LIJNTYPE[n]) return LIJNTYPE[n]; if (/RRREIS/i.test(agency)) return n > 200 && n < 300 ? 'sprinter' : 'le122rr';
  return n >= 200 && n < 300 ? 'sprinter' : n >= 500 && n < 600 ? 'u15' : n >= 300 && n < 400 ? 'u13' : n <= 20 ? 'lf122' : 'u12';
}
