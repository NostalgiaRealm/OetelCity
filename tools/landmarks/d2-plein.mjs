// Leonardo da Vinciplein: the water table, a low slab of natural stone with a film of water. Place, outline and the joints measured on the aerial
// photo of 2026; its height above the square (45 cm, to sit on) is assumed. It takes the place of the ordinary fountain that the map data gives.
import { L, prisma, plaat, offset } from './d2-kit.mjs';

const T = [[-796.4, 181.4], [-797.7, 174.3], [-785.6, 171.3], [-783.9, 178.4]], mid = [-790.9, 176.4];
function tafel(M, { H, far }) { const g = H(...mid), z = g + .45, on = offset(T, -.3); if (far) { prisma(M, T, g - .1, z, L.STONE, [176, 176, 170], { kap: [L.SLABS, [150, 162, 166]] }); return; }
  prisma(M, on, g - .3, g + .16, L.STONE, [92, 94, 94]); prisma(M, T, g + .16, z, L.STONE, [188, 187, 180], { kap: [L.SLABS, [184, 184, 178]] }); // dark foot set back, the slab above it
  plaat(M, offset(T, -.45), z + .012, L.SLABS, [128, 146, 152]); } // wet part of the top
export default [{ id: 'd2-watertafel', naam: 'Watertafel', soort: 'kunst', at: mid, clearProps: 9, build: tafel }];
