// De Gruyter Fabriek (Veemarktkade 8): the fifteen concrete shells on the top storey of the harbour wing (1953-1964) and the folded canopy along its yard side. The buildings themselves come from the register, their fronts from data/stijl/d3-rietvelden.json.
// MEASURED (laser grid turned to the building, aerial photo 2026): five bays of 12 m, three rows, shells from 20.9 to 23.1 m NAP, canopy at 9.9 m. FROM PHOTOS: white front edges, glass under the shells. INVENTED: division of that glass.
import { L, kader, roof } from './d4-kit.mjs';
import { balk, los, sin, PI } from './d7-kit.mjs';
const T = kader(-1312, 1412.6, -38.2), WIT = [232, 231, 224], N = 8;
function schalen(M, api) {
  const rows = [[-17.4, -7.6], [-29.6, -20], [-41.4, -32]], bays = [[3, 15], [15, 27], [27, 39], [39, 51], [51, 62.4]], n = api.far ? 4 : N, z0 = 20, zb = 20.9, H = 2.25;
  for (const [v0, v1] of rows) for (const [a, b] of bays) { const P = (k) => { const s = k / n; return [a + .15 + (b - a - .3) * s, zb + H * sin(PI * s)]; };
    for (let k = 0; k < n; k++) { const [u, z] = P(k), [p, q] = P(k + 1); M.poly([[...T(u, v0 - .5), z], [...T(p, v0 - .5), q], [...T(p, v1 + .5), q], [...T(u, v1 + .5), z]], [[0, 0], [.5, 0], [.5, 3], [0, 3]], L.FLATROOF, [128, 128, 124], {});
      for (const [v, s] of [[v0, 1], [v1, -1]]) { const r = [[...T(u, v), z0], [...T(p, v), z0], [...T(p, v), q], [...T(u, v), z]], uv = [[k / 2, 0], [(k + 1) / 2, 0], [(k + 1) / 2, (q - z0) / 2], [k / 2, (z - z0) / 2]]; M.poly(s > 0 ? r : [...r].reverse(), s > 0 ? uv : [...uv].reverse(), L.K_GLAS, [214, 218, 216], {}); if (!api.far) balk(M, [...T(u, v - s * .45), z - .04], [...T(p, v - s * .45), q - .04], .22, .26, WIT); } }
    if (!api.far) for (const u of [a + .15, b - .15]) balk(M, [...T(u, v0 - .4), z0 + .45], [...T(u, v1 + .4), z0 + .45], .2, .95, WIT, { ends: true }); }
}
export default [{ id: 'd3-gruyter-schalen', naam: 'De Gruyter Fabriek', soort: 'gebouw', at: T(32, -24), build: schalen }];
