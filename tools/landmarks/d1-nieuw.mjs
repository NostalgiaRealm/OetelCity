// New houses on the ground of the former hospital (2019-2024), at the canal. Measured: outline, heights and roofs (BAG, 3DBAG). From street photos of April 2025: colours, window pattern, the pale concrete foot of the corner,
// French balconies with black bars. Estimated: the sides towards the courts.
import { L, pand, flat, slab, ring } from './d1-kit.mjs';
const ORANJE = [172, 100, 74], GRIJS = [152, 149, 143], BETON = [188, 181, 167], BRONS = [92, 80, 68], CREME = [226, 220, 204], ZWART = [42, 44, 46], P0 = L.PLAIN;
const hek = (M, pl, h) => { const a = h.u - h.w / 2 - .05, b = h.u + h.w / 2 + .05, z = h.z + .06, n = Math.round((b - a) / .2); slab(M, pl, a, b, z + .95, z + 1, .1, ZWART, P0, { ends: false }); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; flat(M, pl, [[u - .014, z], [u + .014, z], [u + .014, z + .96], [u - .014, z + .96]], .09, P0, ZWART); } };
/** Tolbrugstraat 143: orange brick on a concrete ground floor at the corner, light grey brick with tall windows along the canal. */
function tolbrug(M, api) {
  const frans = { p: L.R_FRANS2, pc: BRONS, hek: true }, raam = { p: L.WIN_T, pc: CREME, sill: BETON }, hekken = (pl, i) => { for (const h of i.half ?? []) if (h.hek) hek(M, pl, h); };
  pand(M, api, { samen: .5, vlak: true, wall: [L.STEEN, GRIJS], roof: [L.SLATE, [72, 74, 78]], flat: [L.SEDUM, [150, 152, 128]], bay: 2.7, minW: 1.8, edge: .5, inner: true, floors: [[.35, 1.45, 2.5, { p: L.R_FRANS2, pc: BRONS }], ...[3.7, 6.9, 10.1, 13.3].map((z) => [z, 1.45, 2.4, frans])], extra: hekken,
    sides: [{ at: (s) => s.x < 163 && s.low < 8, wall: [L.STEEN, ORANJE], bay: 3.9, plinth: [3.9, BETON, L.CONCRETE], bands: [[17.6, .22, [196, 148, 124], .05]], floors: [[4.9, 1.35, 1.6, raam], [7.9, 1.35, 2.1, raam], [11.2, 1.35, 2.1, raam], [14.5, 1.35, 2.1, raam]],
      extra: (pl, i) => { if (!i.ground || i.W < 2.4) return; const n = Math.max(1, Math.round(i.W / 4)), q = i.W / n; for (let k = 0; k < n; k++) flat(M, pl, ring({ u: (k + .5) * q, z: api.b.ground + .25, w: q - 1.1, h: 2.9 }), .09, L.K_PUI, ZWART, { uv: 'one', shade: .95 }); } },
      { at: (s) => s.x < 163, wall: [L.STEEN, ORANJE], floors: null }] });
}
export default [{ id: 'd1-tolbrugstraat-143', naam: 'Tolbrugstraat', soort: 'gebouw', bag: '0796100001033152', build: tolbrug }];
