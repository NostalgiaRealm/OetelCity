// Which windows light up at night, per texture layer. The light itself: raam() in materials.js; how many are lit at what hour: core/dag.js.
import * as THREE from 'three';
import { L } from './format.js';

/** Kinds of rooms behind glass; the order is that of the chances uKans in materials.js. */
export const KAMER = { geen: 0, thuis: 1, winkel: 2, kantoor: 3, school: 4, kroeg: 5, kerk: 6, trap: 7 };
// name of the layer -> [kind, columns, rows]: columns x rows = how many different rooms one repeat of the picture shows. Not in the list: no light (greenhouses, solar panels, glass fences, leaves, letters).
const LIJST = [
  [/^(BRICK|PLASTER|STONE)_(SASH|MODERN|DOOR)$|^DOOR$|^WIN_(SASH|T|ONE|CROSS|LEAD)$|^R2?_|^D_|^DAKRAAM$/, 'thuis', 1, 1], [/^V_(RIJ|DONKER|STROOK|ACHTER)$/, 'thuis', 2, 2], [/^V_(FLAT|BALKON|GALERIJ)$|^D4_GALERIJ$/, 'thuis', 2, 1],
  [/^SHOP|^D4_PUI$/, 'winkel', 1, 1], [/^CAFE$/, 'kroeg', 1, 1], [/^OFFICE$|^WIN_BAND$|^K_|^D2_RUIT$|^D4_BAND$/, 'kantoor', 1, 1], [/^V_(KANTOOR|RASTER)$/, 'kantoor', 1, 1], [/^V_HAL$/, 'kantoor', 1, 1], [/^D2_GLAS$/, 'kantoor', 2, 4], [/^D2_KANTOOR$/, 'kantoor', 2, 1], [/^D4_GLAS$/, 'kantoor', 1, 1],
  [/^S_RAAM$/, 'school', 1, 1], [/^GOTHIC$|^KERK_R$/, 'kerk', 1, 1], [/^GLASBLOK$/, 'trap', 1, 1],
];
/** 256 x 1 texture: kind, columns, rows per layer. */
export function ramenTabel() {
  const d = new Uint8Array(256 * 4); for (const [k, l] of Object.entries(L)) { const r = LIJST.find(([q]) => q.test(k)); if (r) d.set([KAMER[r[1]], r[2], r[3], 255], l * 4); }
  const t = new THREE.DataTexture(d, 256, 1); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
