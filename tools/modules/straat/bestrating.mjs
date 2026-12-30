// What a street is paved with: BGT function and physical type -> texture layer, colour, brick pattern. Colours are MEASURED in the aerial photos (sunlit samples only);
// the photos are hazy, so the hue is amplified; the brightness stays near what the material normally has.
import { SURFACE as S, L } from '../../../src/world/format.js';
import { fillPoly, MIN, RES, R } from '../../lib/ground.mjs';

/** Materials: layer, usual colour, its usual brightness in the photo (0 = do not follow the photo's brightness). */
export const M = {
  asfalt: { l: 'ASFALT', c: [99, 98, 97], b: 143 }, zoab: { l: 'ASFALT', c: [84, 84, 86], b: 0 }, rood: { l: 'ASFALT', c: [138, 91, 80], b: 0 },
  klinker: { l: 'KEPER', c: [126, 88, 74], b: 141 }, bss: { l: 'BSSKEPER', c: [131, 124, 117], b: 153 }, rij: { l: 'PAVER', c: [128, 119, 112], b: 146 }, rijrood: { l: 'PAVER', c: [128, 92, 78], b: 140 },
  tegel: { l: 'TEGEL', c: [143, 141, 136], b: 146 }, kei: { l: 'COBBLE', c: [132, 124, 116], b: 145 }, beton: { l: 'CONCRETE', c: [150, 148, 142], b: 160 }, stelcon: { l: 'STELCON', c: [146, 144, 138], b: 158 },
  gras: { l: 'GRASTEGEL', c: [148, 145, 138], b: 0 }, grind: { l: 'PADGRIND', c: [160, 150, 130], b: 150 }, zand: { l: 'SAND', c: [156, 140, 112], b: 150 }, schors: { l: 'SAND', c: [112, 84, 60], b: 0 },
};
/** Material and surface class of a BGT road part. */
export function soort(kind, p, plek = {}) {
  const f = p.functie ?? '', v = p.fysiek_voorkomen ?? '', q = p.plus_fysiek_voorkomen ?? '', walk = /voetpad|voetgangers/.test(f), park = /parkeer/.test(f);
  const sf = kind === 'berm' ? S.PAVEMENT : /fietspad/.test(f) ? S.CYCLE : /trap/.test(f) ? S.STAIRS : f === 'voetpad' ? S.PAVEMENT : /voetgangers|woonerf/.test(f) ? S.PEDESTRIAN : park ? S.PARKING : S.ROAD;
  if (sf === S.STAIRS) return { sf, m: 'tegel' };
  const m = q === 'gebakken klinkers' ? (park || f === 'voetpad' ? 'rijrood' : 'klinker') : q === 'asfalt' ? (/autosnelweg|autoweg/.test(f) ? 'zoab' : 'asfalt') : q === 'sierbestrating' ? (plek.centrum ? 'kei' : 'rij') : q === 'tegels' ? 'tegel'
    : q === 'betonstraatstenen' ? (park || walk ? 'rij' : 'bss') : q === 'cementbeton' ? 'beton' : q === 'beton element' ? (walk ? 'tegel' : 'stelcon') : /gras/.test(q) ? 'gras' : /grind|gravel|puin|schelpen/.test(q) ? 'grind' : /boomschors/.test(q) ? 'schors' : /zand/.test(q) ? 'zand'
    : v === 'gesloten verharding' ? (/autosnelweg|autoweg/.test(f) ? 'zoab' : 'asfalt') : v === 'open verharding' ? (walk ? 'tegel' : 'bss') : v === 'half verhard' ? 'grind' : 'zand';
  return { sf, m };
}
const lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], REF = [149, 144, 137], RL = lum(REF); // a neutral grey surface looks like REF in these photos
/** Median colour of the sunlit, not green samples of a polygon in one photo, or null. */
export function gemeten(photo, p) {
  const s = []; fillPoly(R, p, (o, i, j) => { if ((i + j & 1) && s.length > 200) return; const c = photo(MIN + (i + .5) * RES, MIN + (j + .5) * RES); if (!c) return; const m = (c[0] + c[1] + c[2]) / 3; if (m > 96 && m < 214 && c[1] - (c[0] + c[2]) / 2 < 8) s.push(c); });
  if (s.length < 9) return null; const med = (k) => { const v = s.map((c) => c[k]).sort((a, b) => a - b); return v[v.length >> 1]; }; return [med(0), med(1), med(2)];
}
/** Hue of the surface compared with grey, 0 = grey: > 0 is red or brown. */
export const roodheid = (c) => c ? (c[0] / c[2]) / (REF[0] / REF[2]) - 1 : 0;
/** Game colour of material m where the photo shows colour c. */
export function kleur(m, c) {
  const { c: b, b: usual } = M[m]; if (!c) return b; const l = lum(c), k = usual ? Math.max(.84, Math.min(1.16, (l / usual) ** .8)) : 1, B = lum(b);
  const seen = c.map((v, i) => B * ((v / l) / (REF[i] / RL)) ** 2.4), w = m === 'zoab' ? .1 : m === 'rood' ? .25 : m === 'gras' ? .2 : .5; return b.map((v, i) => Math.max(20, Math.min(235, (v * (1 - w) + seen[i] * w) * k)));
}
/** The layers whose pattern follows the street. */
export const PATROON = () => new Set(Object.values(M).map((m) => L[m.l]).filter((l) => l !== L.ASFALT && l !== L.SAND && l !== L.PADGRIND));
