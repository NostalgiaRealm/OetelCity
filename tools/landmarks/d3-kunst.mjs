// Untitled sculpture on the Kruiskampsingel: seated mother with child, grey stone, simple round forms, on a flat slab. FROM A PHOTO (Wikimedia Commons); place from the municipal list; size estimated (1.5 m).
import { L, bol, assen } from './d4-kit.mjs';
function beeld(M, api) { const [x, y] = [-3172.2, 1481.2], z = api.H(x, y), r = 2.5, S = [150, 150, 144], B = (du, dv, h, a, b, c, hel = 0, rot = r) => bol(M, [x + Math.cos(r) * du - Math.sin(r) * dv, y + Math.sin(r) * du + Math.cos(r) * dv, z + h], ...assen(rot, a, b, c, hel), S, { n: api.far ? 5 : 9, m: api.far ? 3 : 6, layer: L.RELIEF });
  const F = (du, z0, r0, z1, r1) => M.frustum(x + Math.cos(r) * du, y + Math.sin(r) * du, z + z0, r0, z + z1, r1, api.far ? 6 : 14, L.RELIEF, S, { rot: r, s: .3 });
  M.box(x, y, z - .2, .85, .7, .42, L.CONCRETE, [168, 166, 158], { rot: r }); F(-.14, .2, .54, .85, .44); F(-.14, .85, .44, 1.28, .29); F(-.14, 1.28, .29, 1.42, .1); B(-.1, 0, 1.56, .17, .15, .19); // cloak from the shoulders to the foot, head
  B(.26, 0, .5, .46, .44, .33); F(.3, .72, .19, 1.06, .12); B(.3, 0, 1.16, .1, .095, .11); for (const v of [.27, -.27]) B(.1, v, 1.0, .33, .085, .1, -.35); }
export default [{ id: 'd3-beeld-kruiskampsingel', naam: 'Beeld Kruiskampsingel', soort: 'kunst', at: [-3172.2, 1481.2], clearProps: 4, build: beeld }];
