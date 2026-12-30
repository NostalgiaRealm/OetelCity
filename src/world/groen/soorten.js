// Tree shapes and species, shared by the bake (tools/modules/groen-bomen.mjs) and the browser.
// A species gives a shape, a leaf texture, a leaf colour, a bark and a usual size. Leaf colours are chosen from knowledge of the species, corrected per tree with the aerial photo.
/** Bark: [colour, 0 = ridged | 1 = smooth with spots]. */
export const SCHORS = { grof: [[112, 100, 84], 0], donker: [[84, 74, 64], 0], grijs: [[142, 138, 126], 1], plataan: [[168, 160, 130], 1], berk: [[226, 222, 212], 1], den: [[158, 108, 76], 0], kers: [[116, 82, 68], 1], wilg: [[126, 114, 94], 0], jong: [[134, 124, 106], 1] };
export const SCHORSEN = Object.keys(SCHORS);
/**
 * The shapes. H, W, B = height, crown width and height of the crown base (m) of the example that is grown; r = stem radius (m). top(t) = outline: half width of the crown at height t (0 base .. 1 top), 1 = widest.
 * leid: how far the stem runs on through the crown (0..1). n, rc, k, ks = leaf masses: number, radius (part of the crown), cards per mass, size of a card. op = branches rise (1) or hang (-1). los: 0 dense .. 1 open.
 */
const ei = (m, a = 1, b = 1) => (t) => t < m ? Math.pow(Math.sin(Math.PI / 2 * (.18 + .82 * t / m)), a) : Math.pow(Math.cos(Math.PI / 2 * Math.min(1, (t - m) / (1.02 - m))), b);
export const VORMEN = {
  eik: { H: 17, W: 14, B: 3.6, r: .42, top: ei(.38, .7, .55), leid: .35, n: 17, rc: .17, k: 27, ks: .105, op: .45, bocht: .9, blad: 'BLAD_EIK' },
  moeraseik: { H: 17, W: 9.5, B: 3.4, r: .27, top: ei(.28, .7, .8), leid: .95, n: 18, rc: .16, k: 25, ks: .115, op: .15, bocht: .3, blad: 'BLAD_EIK' },
  linde: { H: 16, W: 9.5, B: 3.2, r: .29, top: ei(.34, .6, .62), leid: .85, n: 18, rc: .18, k: 27, ks: .115, op: .5, bocht: .4, blad: 'BLAD_ROND' },
  plataan: { H: 21, W: 15, B: 5.2, r: .46, top: ei(.42, .55, .5), leid: .5, n: 17, rc: .18, k: 27, ks: .115, op: .55, bocht: .7, blad: 'BLAD_HAND' },
  es: { H: 17, W: 11, B: 4.2, r: .29, top: ei(.48, .7, .55), leid: .55, n: 15, rc: .17, k: 22, ks: .12, op: .75, bocht: .5, los: .5, blad: 'BLAD_VEER' },
  esdoorn: { H: 14, W: 10, B: 3, r: .28, top: ei(.4, .5, .5), leid: .6, n: 16, rc: .19, k: 27, ks: .115, op: .6, bocht: .4, blad: 'BLAD_HAND' },
  kastanje: { H: 17, W: 13, B: 3, r: .42, top: ei(.36, .5, .5), leid: .7, n: 17, rc: .19, k: 27, ks: .125, op: .3, bocht: .7, blad: 'BLAD_KASTANJE' },
  berk: { H: 14, W: 6.6, B: 2.8, r: .15, top: ei(.34, .6, .85), leid: 1, n: 14, rc: .17, k: 21, ks: .125, op: .7, bocht: .4, los: .8, hang: .55, blad: 'BLAD_FIJN' },
  populier: { H: 25, W: 12, B: 7, r: .42, top: ei(.45, .6, .55), leid: .9, n: 17, rc: .17, k: 24, ks: .11, op: .7, bocht: .35, los: .35, blad: 'BLAD_FIJN' },
  zuilpopulier: { H: 25, W: 4.6, B: 1.6, r: .36, top: ei(.3, .5, .6), leid: 1, n: 17, rc: .12, k: 22, ks: .1, op: 1.6, bocht: .1, blad: 'BLAD_FIJN' },
  zuil: { H: 10.5, W: 3.6, B: 2, r: .13, top: ei(.3, .5, .62), leid: 1, n: 12, rc: .16, k: 23, ks: .12, op: 1.2, bocht: .1, blad: 'BLAD_ROND' },
  wilg: { H: 16, W: 13, B: 3.2, r: .42, top: ei(.46, .6, .5), leid: .3, n: 16, rc: .17, k: 25, ks: .12, op: .8, bocht: .8, los: .4, hang: .3, blad: 'BLAD_WILG' },
  knotwilg: { H: 6.5, W: 5.6, B: 2.4, r: .33, soort: 'knot', n: 26, k: 9, ks: .15, blad: 'BLAD_WILG' },
  treurwilg: { H: 14, W: 13, B: 1.4, r: .42, top: ei(.62, .22, .5), leid: .35, n: 15, rc: .17, k: 15, ks: .13, op: .9, bocht: .8, soort: 'treur', blad: 'BLAD_WILG' },
  els: { H: 14, W: 6.8, B: 2.8, r: .19, top: ei(.3, .6, .8), leid: 1, n: 15, rc: .17, k: 25, ks: .125, op: .35, bocht: .25, blad: 'BLAD_ROND' },
  beuk: { H: 22, W: 15.5, B: 3.8, r: .46, top: ei(.4, .5, .55), leid: .6, n: 19, rc: .175, k: 28, ks: .105, op: .5, bocht: .5, blad: 'BLAD_ROND' },
  den: { H: 17, W: 7.4, B: 9, r: .2, top: ei(.55, .5, .5), leid: .9, n: 11, rc: .22, fy: .55, k: 21, ks: .15, op: .3, bocht: .9, los: .4, blad: 'NAALD' },
  spar: { H: 14, W: 6, B: 1.2, r: .19, soort: 'spar', n: 15, k: 7, ks: .2, blad: 'NAALD' },
  sierboom: { H: 6.8, W: 5.8, B: 1.9, r: .12, top: ei(.45, .5, .5), leid: .2, n: 11, rc: .2, k: 23, ks: .15, op: .7, bocht: .6, blad: 'BLAD_ROND' },
  bol: { H: 5, W: 3.6, B: 2.2, r: .09, top: ei(.5, .5, .5), leid: .3, n: 11, rc: .23, k: 18, ks: .19, op: .9, bocht: .2, blad: 'BLAD_ROND' },
  jong: { H: 5.6, W: 2.9, B: 2, r: .05, top: ei(.36, .6, .7), leid: .95, n: 8, rc: .23, k: 17, ks: .21, op: .8, bocht: .2, los: .3, blad: 'BLAD_ROND' },
  struik: { H: 3.4, W: 3.6, B: .25, r: .05, top: ei(.4, .25, .5), leid: 0, n: 12, rc: .23, k: 18, ks: .19, op: .9, bocht: .4, soort: 'struik', blad: 'BLAD_ROND' },
};
/** Grown examples: [shape, seed]. The number of an example is stored per tree; at most 32 (pictures for the distance). */
export const MODELLEN = [['eik', 1], ['eik', 2], ['moeraseik', 1], ['linde', 1], ['linde', 2], ['plataan', 1], ['plataan', 2], ['es', 1], ['es', 2], ['esdoorn', 1], ['esdoorn', 2], ['kastanje', 1], ['berk', 1], ['berk', 2], ['populier', 1], ['populier', 2], ['zuilpopulier', 1], ['zuil', 1], ['wilg', 1], ['knotwilg', 1], ['treurwilg', 1], ['els', 1], ['els', 2], ['beuk', 1], ['den', 1], ['den', 2], ['spar', 1], ['sierboom', 1], ['bol', 1], ['jong', 1], ['struik', 1], ['struik', 2]];
export const MODEL_VAN = {}; MODELLEN.forEach(([v], i) => (MODEL_VAN[v] ??= []).push(i));
export const BLADEREN = ['BLAD_ROND', 'BLAD_EIK', 'BLAD_HAND', 'BLAD_KASTANJE', 'BLAD_VEER', 'BLAD_FIJN', 'BLAD_WILG', 'NAALD'];

const R = (re, vorm, kleur, schors = 'grof', blad, o = {}) => ({ re, vorm, kleur, schors, blad: blad ?? VORMEN[vorm].blad, ...o });
/** First match wins. Names as in the tree register ("Quercus robur 'Fastigiata'"). */
export const SOORTEN = [
  // forms of any species: columns, globes, weeping and dark red varieties
  R(/Fastigiata|Frans Fontaine|Columnar|Columella|Green Pillar|Green Column|Slender|Koster|Amanogawa|Sunset Boul|Spire|Obelisk|Rosthornii|Regal Prince|Dawyck(?!.*Purple)|Princeton Sentry|Lobel|Erecta|Pyramidalis|Olmsted|Umineko/i, 'zuil', [86, 114, 50]),
  R(/Globosum|Umbraculifera|Nana|Globe|Globosa|Bessoniana|Mop|Boule/i, 'bol', [94, 124, 52], 'jong'),
  R(/Crimson King|Faassen|Royal Red|Schwedleri/i, 'esdoorn', [84, 50, 46]), R(/Fagus.*(Purp|Atrop|Atropunicea|Swat|Riversii|Rohan)|Dawyck Purple/i, 'beuk', [86, 50, 48], 'grijs'),
  R(/Prunus.*(Nigra|Pissardii|Royal Burgundy|Trailblazer|Atropurpurea)|Malus.*(Liset|Royalty|Eleyi|Profusion|Rudolph|Red|Aldenham|Almey)/i, 'sierboom', [98, 58, 56], 'kers'),
  R(/Chrysocoma|sep.*lcr?alis|babylonica|Tristis/i, 'treurwilg', [128, 148, 64], 'wilg'), R(/Pendula'|Pendulum|Youngii/i, 'sierboom', [98, 122, 56], 'grijs'),
  R(/Quercus (palustris|rubra|coccinea|shum|ellips|imbric|phellos|borealis|splendens)/i, 'moeraseik', [88, 116, 48], 'grijs'), R(/Liquidambar/i, 'moeraseik', [90, 120, 50], 'grof', 'BLAD_HAND'), R(/Quercus ilex/i, 'esdoorn', [66, 80, 50], 'donker', 'BLAD_ROND'), R(/Quercus/i, 'eik', [80, 104, 44]),
  R(/Tilia (tomentosa|petiol|mongol)/i, 'linde', [106, 126, 78], 'grijs'), R(/Tilia (cordata|platyph|americana|henry)/i, 'linde', [94, 124, 54]), R(/Tilia/i, 'linde', [100, 130, 52]),
  R(/Platanus/i, 'plataan', [108, 136, 60], 'plataan'), R(/Robinia/i, 'es', [112, 138, 66], 'donker'), R(/Gleditsia/i, 'es', [126, 150, 62], 'donker'), R(/Styphnol|Sophora|Koelreut|Gymnoc|Albizia|Phellod|Tetrad|Cladras/i, 'es', [98, 128, 54]), R(/Juglans|Pterocarya|Ailanthus|Carya|Sorbus auc|Rhus|Toona/i, 'es', [94, 124, 52], 'grof'), R(/Fraxinus ang/i, 'es', [84, 112, 50], 'grof'), R(/Fraxinus/i, 'es', [94, 122, 54]),
  R(/Acer (saccharin|freeman)/i, 'populier', [110, 132, 80], 'grijs', 'BLAD_HAND', { hoog: .9 }), R(/Acer (campest|ginnala|tatar|monsp|buerg)/i, 'esdoorn', [92, 118, 50]), R(/Acer pseudo/i, 'esdoorn', [84, 110, 48]), R(/Acer (rubr|cappad|platan)/i, 'esdoorn', [92, 120, 50]), R(/Acer negundo/i, 'esdoorn', [122, 142, 72], 'jong', 'BLAD_VEER'), R(/Acer (palmat|japon|griseum|davidii)/i, 'sierboom', [104, 108, 50], 'jong', 'BLAD_HAND'), R(/Acer/i, 'esdoorn', [90, 118, 50]),
  R(/Aesculus/i, 'kastanje', [76, 104, 42]), R(/Castanea/i, 'kastanje', [90, 118, 48]), R(/Catalpa|Paulownia/i, 'esdoorn', [120, 146, 62], 'grijs', 'BLAD_KASTANJE'),
  R(/Betula nigra/i, 'berk', [102, 126, 58], 'kers'), R(/Betula/i, 'berk', [108, 132, 60], 'berk'), R(/Populus nigra 'Ital|Populus.*(Italica|simonii)/i, 'zuilpopulier', [90, 118, 50]), R(/Populus (canesc|x canesc|alba|tremul)/i, 'populier', [116, 132, 92], 'grijs'), R(/Populus/i, 'populier', [100, 126, 56]),
  R(/Salix (caprea|cinerea|aurita|purp|elae|dasy)/i, 'struik', [106, 122, 76], 'wilg'), R(/Salix/i, 'wilg', [122, 138, 92], 'wilg'), R(/Alnus/i, 'els', [78, 104, 48], 'donker'), R(/Fagus|Nothofagus/i, 'beuk', [84, 112, 46], 'grijs'),
  R(/Carpinus|Ostrya/i, 'linde', [94, 120, 50], 'grijs'), R(/Corylus colurna/i, 'els', [86, 112, 50]), R(/Ulmus|Zelkova|Celtis/i, 'linde', [86, 112, 48]), R(/Liriodendron|Ginkgo|Cercidiph|Nyssa|Davidia/i, 'els', [114, 140, 58], 'grijs'),
  R(/Pyrus call|Pyrus.*Chant/i, 'zuil', [86, 116, 48]), R(/Pinus/i, 'den', [92, 108, 70], 'den'), R(/Metaseq|Taxodium|Larix/i, 'spar', [122, 146, 72], 'den'), R(/Cedrus|Picea pungens|Abies conc/i, 'spar', [96, 114, 92], 'donker'), R(/Taxus|Ilex|Buxus|Prunus laur|Prunus lus|Photinia/i, 'struik', [58, 76, 42], 'donker'), R(/Picea|Abies|Pseudots|Tsuga|Thuja|Chamaec|Cupress|Sequoia|Juniper|Calocedr/i, 'spar', [70, 92, 54], 'donker'),
  R(/Corylus|Sambucus|Cornus|Euonym|Syringa|Viburn|Rhamnus|Ligustr|Crataegus mono|Hamamel|Cotin/i, 'struik', [88, 114, 50]), R(/Sorbus (aria|interm|thur|lat)/i, 'sierboom', [112, 126, 82], 'grijs'), R(/Prunus (avium|padus|serotina|mahal)/i, 'esdoorn', [88, 114, 48], 'kers', 'BLAD_ROND'), R(/Prunus/i, 'sierboom', [92, 116, 50], 'kers'),
  R(/Malus|Pyrus|Crataegus|Amelanch|Magnolia|Mespilus|Cydonia|Morus|Cercis|Parrotia|Laburnum|Sorbus|Halesia|Ficus/i, 'sierboom', [96, 120, 54], 'grijs'),
];
const GEHEUGEN = new Map();
/** Species name -> entry of SOORTEN, or null when it says nothing. */
export function soort(naam) { if (!naam || /^(none|nan|0|onbekend|weet .*|\?)$/i.test(naam)) return null; let s = GEHEUGEN.get(naam); if (s === undefined) { s = SOORTEN.find((e) => e.re.test(naam)) ?? null; GEHEUGEN.set(naam, s); } return s; }
/** Example of a shape by name, for trees whose species is not known. */
export const vormSoort = (vorm, kleur, schors = 'grof', blad) => ({ vorm, kleur, schors, blad: blad ?? VORMEN[vorm].blad });
