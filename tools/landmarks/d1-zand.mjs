// Het Zand: corner house Colvenierstraat 1 on the Julianaplein (1910), orange-red brick with yellow bands and a small round corner turret.
// Outline and heights: measured (BAG, 3DBAG, AHN: turret 3 m across, top 17 m above the street; 3DBAG makes a 22 m high point of it, that is cut off here).
// Colours, ground floor, balcony: street photo of September 2026. Upper storeys and the shape of the turret roof: the usual form of these houses, not seen on a photo.
import { L, pand, plane, slab, ngon, prism, cone, ball, railing } from './d1-kit.mjs';
const { min, PI } = Math, P0 = L.PLAIN, WIT = [236, 234, 226], GEEL = [214, 186, 128], LEI = [92, 96, 104], HOUT = [58, 50, 46];

function colvenier(M, api) {
  const top = 18.4, plat = (l) => l.map((f) => ({ ...f, rings: f.rings.map((r) => r.map((p) => [p[0], p[1], min(p[2], top)])) })), b = { ...api.b, f22: plat(api.b.f22), f12: plat(api.b.f12) }, g = 6.55, br = [172, 88, 62], X = -568.45, Y = -29.35;
  const w = { p: L.WIN_T, pc: [70, 74, 76], d: .14, rc: WIT, f: .09, fc: WIT, sill: [150, 142, 128], k: 'seg' }, w2 = { ...w, pc: WIT };
  pand(M, { ...api, b }, { g, wall: [L.BRICK, br], roof: [L.LEAD, [104, 106, 108]], flat: [L.LEAD, [104, 106, 108]], bay: 2.7, minW: 2, floors: [[.95, 1.5, 2.5, w], [4.9, 1.1, 2, w2], [8.5, 1.1, 1.9, w2]], plinth: [.75, [142, 134, 124]], eaves: [.35, .32, HOUT],
    bands: [[1.5, .1], [2.45, .12], [4.45, .14], [5.45, .1], [6.3, .12], [8.05, .14], [9.05, .1], [9.9, .12]].map(([z, h]) => [z, h, GEEL, .025]) });
  prism(M, ngon(X, Y, 1.5, 8, PI / 8), top - .3, top + 1.9, L.BRICK, br); prism(M, ngon(X, Y, 1.72, 8, PI / 8), top + 1.75, top + 1.95, P0, HOUT, { cap: true }); cone(M, ngon(X, Y, 1.7, 8, PI / 8), top + 1.95, [X, Y, 23.7], L.SLATE, LEI); if (api.far) return;
  ball(M, X, Y, 23.8, .16, [150, 152, 150]);
  { const q = plane([-567.95, -27.75], [-567.05, -30.05]), a = q.P(-.35, 0, .85), e = q.P(q.W + .35, 0, .85), s = q.P(-.35, 0, 0), t = q.P(q.W + .35, 0, 0), z = g + 4.35; slab(M, q, -.4, q.W + .4, z - .22, z, .9, HOUT); for (const u of [.05, q.W - .3]) { slab(M, q, u, u + .25, z - .55, z - .22, .75, HOUT); slab(M, q, u, u + .25, z - .95, z - .55, .4, HOUT); } railing(M, [s, a, e, t].map((p) => [p[0], p[1], z]), .95, [44, 46, 48], { step: .3 }); }
}
export default [{ id: 'd1-colvenierstraat-1', naam: undefined, bag: '0796100000216806', build: colvenier }];
