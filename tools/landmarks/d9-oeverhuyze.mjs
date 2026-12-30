// De Haverleij, castle Oeverhuyze (Sjoerd Soeters, 2023). Measured: outlines, stepped heights, passages (3D model), colours of brick and coping (aerial photo). Windows and the octagonal corners of the apartment block: after the bird's-eye drawings on the
// developer's project page, as no photographs of the finished houses were found.
import { L, PI, hypot, min, max, floor, round, abs, ids, kans, mantel, kasteel, flat, slab, plane, hek } from './d9-kit.mjs';
const C = [-4138, 4725], STEEN = [170, 142, 116], LICHT = [226, 214, 194], KOZ = [84, 80, 76], ALLE = ids('035248 035251 035254 035257 035260 035263 035266 035239 035242 035245 035269 035272 035275 035278 035281 035284 035287 035290 035293 035296 035299 035302 035305 035308 035311 035314 035317 035320 035323 035326 035329 035332 035335 035338 035341 035375 035406 035409 035412 035415 035418 035421 035424 035427 035430 035433 035436 035439 035442 035445 035448 035451 035454 035457 035460 035463 035466 035469').map((k) => '0796100001' + k);
const S = {
  id: 'oever', c: C, ids: ALLE, soffiet: [L.PLAIN, [208, 198, 184]], poort: () => 3, rand: { h: .42, d: .06, col: LICHT }, muur: () => [L.BRICK, STEEN], dak: (n) => n[2] < .85 ? [L.SLATE, [104, 108, 116]] : [L.GRIND, [158, 152, 142]],
  gat: (i) => {
    const B = i.W, flat = i.id === '035375', r = (u, z, w, h, o) => i.vl + z > i.vrij - .02 && i.vl + z + h < i.top - .3 && u - w / 2 > .12 && u + w / 2 < B - .12 ? [{ u, z: i.vl + z, w, h, pc: KOZ, d: .17, ...o }] : []; if (B < 1.35) return [];
    if (flat) { const n = max(1, round(B / 2.2)); return [0, 3.15, 6.3, 9.45, 12.6, 15.75].flatMap((z) => Array.from({ length: n }, (_, j) => r((j + .5) * B / n, z + .45, min(1.25, B / n - .5), 1.9, { p: L.R_TWEE })).flat()); }
    if (i.kant === 'in') return [...r(B * .24, .06, 1.05, 2.3, { p: L.D_PLANK, pc: [66, 60, 54] }), ...r(B * .68, .5, min(1.9, B * .4), 1.75, { p: L.R_TWEE }), ...[3.3, 6.3, 9.4].flatMap((z) => B > 3.6 ? [.28, .72].flatMap((k) => r(k * B, z + .55, 1.15, 1.7, { p: L.R_TWEE })) : r(B / 2, z + .55, 1.15, 1.7, { p: L.R_TWEE }))];
    if (i.kant === 'zij') return B > 3.4 ? [3.3, 6.3, 9.4].flatMap((z) => r(B * .5, z + .65, .95, 1.5, { p: L.R_ENKEL })) : [];
    return [...r(B * .5, .08, min(3.4, B - 1.2), 2.4, { p: L.R_DRIE }), ...[3.3, 6.3, 9.4].flatMap((z) => B > 3.6 ? [.26, .74].flatMap((k) => r(k * B, z + .35, 1.3, 1.95, { p: L.R_TWEE })) : r(B / 2, z + .35, 1.2, 1.95, { p: L.R_TWEE }))];
  },
  na(M, pl, i) { if (i.edge && i.W > 1.3 && i.top > i.vl + 5) { for (const z of [3.2, 6.25, 9.35]) if (i.vl + z > i.vrij + .3 && i.vl + z < i.top - 1.2 && (i.id === '035375' || z < 4)) slab(M, pl, 0, i.W, i.vl + z - .1, i.vl + z + .12, .05, LICHT); } if (i.id === '035375' && i.W > 1 && i.top > i.vl + 14 && i.edge) for (let u = .35; u < i.W - .5; u += 1.5) slab(M, pl, u, min(i.W, u + .85), i.top + .25, i.top + .95, .06, STEEN, L.BRICK, { back: -.26 }); },
};
S.extra = { '0796100001035375': { naam: 'Kasteel Oeverhuyze', soort: 'gebouw' } };
export default kasteel(S);
