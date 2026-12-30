// De Amazones (2014): three equal arrow-shaped residential towers between De Muntel and the lake De IJzeren Vrouw.
// Measured: outline, height 48.7 NAP, place of the lift house (3D model). From photos of the architect: sand-brown brick, two white bands per storey, narrow dark upright windows, glazed round tips with
// winter gardens, curved white balconies with glass at the southern corner. Inferred: which corner has which balcony. Invented: exact number of windows per side.
import { L, plane, wall, flat, prism, plaat, platdak, ruitjes, rij, hek } from './d5-kit.mjs';
const { max, round } = Math;
const STEEN = [172, 156, 137], WIT = [240, 240, 234], RAAM = [56, 54, 54], GLAS = [150, 172, 178], N = 14;
// one outline for all three, metres east and north of the middle, counter-clockwise from the southern balcony corner; [part, points]
const ZIJDEN = [
  ['balkon', [[-7.6, -7.1], [-5, -8.4], [-4.2, -8.62], [-3.5, -8.7], [-2.8, -8.7], [-.4, -8.45]]],
  ['muur', [[-.4, -8.45], [8.4, -7.55]]], ['rond', [[8.4, -7.55], [9.1, -7.25], [9.5, -6.7], [9.6, -6.2], [10.5, -6.6], [11.5, -7], [13.1, -7.1]]],
  ['muur', [[13.1, -7.1], [21.6, -6.17]]], ['glas', [[21.6, -6.17], [24, -5.9], [24.7, -5.6], [25.15, -5], [25.2, -4.3], [24.9, -3.65], [24.4, -3.3], [22.2, -2.2]]],
  ['muur', [[22.2, -2.2], [-8, 12.7]]], ['muur', [[-8, 12.7], [-11.4, 5.7]]], ['rond', [[-11.4, 5.7], [-11.4, 5]]], ['muur', [[-11.4, 5], [-16.6, 7.6]]], ['muur', [[-16.6, 7.6], [-18.9, 2.6]]],
  ['glas', [[-18.9, 2.6], [-19.6, 1.2], [-20.4, .8], [-20.85, .2], [-20.8, -.35], [-20.35, -.8], [-18.4, -1.75]]], ['muur', [[-18.4, -1.75], [-7.6, -7.1]]],
];
const toren = (cx, cy) => (M, api) => {
  const P = ([u, v]) => [cx + u, cy + v], g = 6, top = 48.75, h = (top - g) / N, ring = ZIJDEN.flatMap(([, p]) => p.slice(0, -1)).map(P);
  if (api.far) { // brick with one broad white band per two storeys, so that the towers keep their stripes across the lake
    const r = ZIJDEN.map(([, p]) => P(p[0])); prism(M, r, g, top + .25, L.STEEN_L, STEEN, { cap: L.PLAIN, cc: [186, 184, 176] });
    r.forEach((a, i) => { const pl = plane(a, r[(i + 1) % r.length]), glas = ZIJDEN[i][0] === 'glas'; if (glas) flat(M, pl, [[0, g], [pl.W, g], [pl.W, top], [0, top]], .08, L.PLAIN, [128, 146, 152]); for (let k = 0; k < N / 2; k++) { const z = g + (2 * k + 1.75) * h; flat(M, pl, [[0, z], [pl.W, z], [pl.W, z + .95], [0, z + .95]], .16, L.PLAIN, WIT); } }); return;
  }
  for (const [soort, pts] of ZIJDEN) {
    const p = pts.map(P);
    if (soort === 'balkon') { // recess behind the round corner: dark glass on the chord, white floors, glass railing
      const a = p[0], b = p[p.length - 1], pl = wall(M, a, b, g - .5, top, { layer: L.PLASTER, col: [120, 104, 88], g }), w = pl.W;
      for (let i = 0; i < N; i++) { const z = g + i * h; flat(M, pl, [[.9, z + .05], [w - .5, z + .05], [w - .5, z + h - .5], [.9, z + h - .5]], .03, L.D4_GLAS, GLAS, { uv: [1, 1] }); if (i) { plaat(M, p, z - .42, z, L.PLAIN, WIT, { onder: [206, 206, 200], boven: [L.PLAIN, [190, 188, 182]] }); hek(M, p, z, 1.05, 'glas', WIT); } }
      plaat(M, p, top - .45, top + .25, L.PLAIN, WIT, { onder: [206, 206, 200] }); continue;
    }
    for (let i = 0; i + 1 < p.length; i++) {
      const glas = soort === 'glas', pl = wall(M, p[i], p[i + 1], g - .5, top + .25, { layer: glas ? L.PLAIN : L.STEEN_L, col: glas ? [96, 116, 124] : STEEN, g }), w = pl.W, n = soort === 'muur' ? max(1, round((w - .6) / 2.15)) : 0, us = n ? rij(.5, w - .5, n) : [];
      flat(M, pl, [[0, g - .4], [w, g - .4], [w, g + .55], [0, g + .55]], .03, L.PLAIN, [92, 88, 84]);
      for (let k = 0; k < N; k++) {
        const z = g + k * h; if (glas) flat(M, pl, [[0, z + .3], [w, z + .3], [w, z + h - .2], [0, z + h - .2]], .02, L.K_GLAS, [196, 216, 220], { uv: [max(.34, w / 1.4), 1] });
        for (const [a, b] of [[z + .62, z + .74], [z + h - .42, z + h + .02]]) flat(M, pl, [[0, a], [w, a], [w, b], [0, b]], glas ? .07 : .05, L.PLAIN, WIT); // thin sill line and broad band above the windows
        if (n) ruitjes(M, pl, us, z + .74, .92, h - 1.16, RAAM, L.R_SMAL, .03);
      }
    }
  }
  platdak(M, api, ring, top, { dak: [L.GRIND, [196, 194, 186]], rand: .25, col: WIT }); prism(M, [[-2.3, 1.2], [2.7, 1.2], [2.7, 5.9], [-2.3, 5.9]].map(P), top, 50.1, L.PLAIN, [120, 120, 118], { cap: L.PLAIN, cc: [74, 72, 70] });
};
export default [['1', '0796100000438839', 505.4, 703.4], ['2', '0796100000438838', 448.3, 785.8], ['3', '0796100000438837', 518.5, 788]].map(([n, bag, x, y]) => ({ id: `d5-amazone-${n}`, naam: `De Amazones, toren ${n}`, soort: 'gebouw', bag, build: toren(x, y) }));
