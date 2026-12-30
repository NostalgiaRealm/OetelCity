// Zuid: small public buildings that the general office fronts got wrong.
// Measured (3DBAG, AHN, aerial photo 2025): outlines, heights, roof shapes, skylights. School and club house: fronts after street photos.
// Estimated, no photo found: back fronts, all fronts of the sports hall and of the tennis pavilion (only their roofs were visible from the air).
import { L, stapel, rondom, slab, flat, plane, roof, run, grow, opbouw } from './d4-kit.mjs';

const WIT = [232, 231, 226], ROOD = [112, 32, 34], een = (n, w, x = {}) => ({ p: L.WIN_ONE, pc: WIT, rij: [n, w], ...x });
const vlak = (M, pl, u0, u1, z0, z1, d, layer, col, o = {}) => flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, col, o);

/** Hipped roof with a gutter all round. r = [a, b, c, d] counter-clockwise with long sides a-b and c-d; nok = ridge ends [near a and d, near b and c]. */
function schild(M, r, nok, zg, zn, col, { uit = .4, goot = WIT } = {}) {
  const q = grow(r, uit).map((p) => [...p, zg + .04]), [m, n] = nok.map((p) => [...p, zn]);
  run(M, q.map((p) => [p[0], p[1]]), [[-uit, zg - .22], [0, zg - .22], [0, zg + .04]], L.PLAIN, goot, { closed: true });
  for (const p of [[q[0], q[1], n, m], [q[1], q[2], n], [q[2], q[3], m, n], [q[3], q[0], m]]) roof(M, p, L.TILES, col);
}

/** Primary school of 1958 in the Platostraat: two wings of two storeys, brown brick, white windows in groups of three, dark red doors, wide white gutter. */
function school(M, api) {
  const S = [112, 93, 79], f0 = 5.6, v = 3.5, zg = 12.6, far = api.far, basis = { muur: [L.BRICK, S], f0, v };
  const groepen = (l) => l.map(([a, b, w]) => [a, b, .95, 1.95, een(3, w)]);
  const af = (l, deuren) => (pl) => { if (far) return; for (const [a, b] of l) for (const z of [f0, f0 + v]) { slab(M, pl, a, b, z + .83, z + .95, .1, [206, 202, 192], L.PLAIN); slab(M, pl, a - .1, b + .1, z + 2.9, z + 3.02, .12, [70, 70, 70], L.PLAIN); }
    for (const [u, w] of deuren) { vlak(M, pl, u - .35, u + w + .35, 5.1, 8.55, .03, L.PLAIN, [190, 186, 176]); vlak(M, pl, u, u + w, 5.15, 8.2, .05, L.DOOR, ROOD, { uv: 'one' }); vlak(M, pl, u + .1, u + w - .1, f0 + v + 1.1, f0 + v + 2.8, .03, L.WIN_ONE, WIT, { uv: 'one' }); } };
  const zuid = [[792, -1140.3], [829.6, -1151.6], [832.5, -1142.1], [795, -1130.7]], oost = [[833.3, -1132.5], [841.8, -1104.3], [832.1, -1101.4], [823.8, -1128.9]];
  const gz = [[1.2, 6.2, 1.55], [7.6, 12.6, 1.55], [14.4, 19.4, 1.55], [24.2, 29.2, 1.55], [31.4, 36.4, 1.55]], go = [[.8, 5.9, 1.55], [8.9, 14.4, 1.7], [19.2, 27.8, 2.45]];
  rondom(M, api, zuid, 5.1, zg, (i) => [{ ...basis, ramen: groepen(gz), na: af(gz, [[20.9, 1.7]]) }, { ...basis, ramen: [] }, { ...basis, ramen: [[16.4, -1, 1.1, 1.6, een(8, 1.45)]] }, { ...basis, ramen: [[3.8, 5.6, 1.1, 1.6, een(1, 1.2)]] }][i], { dak: null });
  rondom(M, api, oost, 5.1, zg, (i) => [{ ...basis, ramen: groepen(go), na: af(go, [[6.6, 1.5], [15.9, 1.7]]) }, { ...basis, ramen: [] }, { ...basis, ramen: [[1, -2, 1.1, 1.6, een(9, 1.45)]] }, { ...basis, ramen: [] }][i], { dak: null });
  schild(M, zuid, [[795.9, -1136.2], [828.7, -1146.2]], zg, 15.9, [98, 88, 80]); schild(M, oost, [[829.2, -1128.8], [836.2, -1105.3]], zg, 16, [98, 88, 80]);
  rondom(M, api, [[817.5, -1136.8], [828.9, -1140.3], [831.3, -1132.2], [823.2, -1128.7], [820.2, -1127.9]], 5.1, 12.2, (i) => [null, { ...basis, ramen: [[.8, -.8, 1, 1.7, een(2, 1.7)]] }, null, null, { ...basis, ramen: [[.8, -.8, 1, 1.7, een(3, 1.5)]] }][i], { dak: { dak: [L.FLATROOF, [100, 100, 98]] } });
  M.box(825.6, -1145.3, 15.2, .55, .4, 1.9, L.BRICK, S, { rot: -.29, s: .4 });
}

/** Club house of 1981 in the Zuiderpark: low brown brick building, black and yellow shutters. The photo shows the north and east side (the annex at the west end is on its right); the south side is estimated. */
function clubhuis(M, api) {
  const S = [104, 84, 77], GEEL = [214, 176, 34], ZW = [34, 34, 36], far = api.far, r = [[964.5, -367.5], [983.1, -367.5], [983.2, -358.8], [964.6, -358.8]], g = 4.4;
  const luik = (pl, u, z, w, h) => { vlak(M, pl, u - .08, u + w + .08, z - .08, z + h + .08, .03, L.PLAIN, ZW); vlak(M, pl, u, u + w, z, z + h, .045, L.PLAIN, GEEL); const c = [u + w / 2, z + h / 2]; flat(M, pl, [[u, z], [u + w, z], c], .06, L.PLAIN, ZW); flat(M, pl, [[u, z + h], c, [u + w, z + h]], .06, L.PLAIN, ZW); };
  const deur = (pl, u, col) => { vlak(M, pl, u - .08, u + 1.08, g, g + 2.33, .03, L.PLAIN, ZW); vlak(M, pl, u, u + 1, g + .02, g + 2.25, .05, L.DOOR, col, { uv: 'one' }); };
  rondom(M, api, r, g, 7.95, (i) => ({ muur: [L.BRICK, S], ramen: [], na: (pl) => { if (far) return;
    if (i === 2) { luik(pl, 1.4, g + 1.3, 1.1, 1.3); deur(pl, 3.4, GEEL); luik(pl, 6.2, g + .75, 1.35, 1.6); luik(pl, 9.6, g + .75, 1.35, 1.6); deur(pl, 12.6, GEEL); deur(pl, 16.2, [98, 72, 50]); }
    else if (i === 1) { luik(pl, .9, g + .7, 1.2, 1.7); luik(pl, 3.4, g + .7, 1.35, 1.9); } else if (i === 0) for (const u of [2.2, 6.4, 10.6, 14.8]) luik(pl, u, g + .75, 1.35, 1.6); } }), { dak: null });
  schild(M, r, [[967.3, -363.2], [980.6, -363.1]], 7.95, 10.4, [66, 66, 68], { uit: .45, goot: [172, 166, 150] });
  if (!far) for (const x of [970.4, 974.6]) M.frustum(x, -364.2, 9.6, .1, 11, .1, 6, L.PLAIN, [150, 152, 154]);
}

/** Sports hall of 2015 beside the school: closed walls, one curved corner, planted roof with solar panels, two long skylights. */
function sporthal(M, api) {
  const S = [150, 138, 120], far = api.far, r = [[875.3, -1280.8], [891.6, -1283.1], [908.1, -1282.9], [928, -1279.1], [938.1, -1276.2], [937.1, -1242.2], [886.8, -1243.6], [880.3, -1259.2]], RAND = [198, 192, 180];
  const f = { muur: [L.BRICK, S], ramen: [] }, pui = (a, b, z, h) => (pl, W) => vlak(M, pl, a, W - b, z, z + h, .03, L.D4_BAND, [70, 74, 78], { uv: [Math.max(1, Math.round((W - a - b) / 4)), 1] });
  rondom(M, api, r, 5, 14.3, (i) => [{ ...f, na: pui(.4, .2, 6, 2.6) }, { ...f, na: pui(.2, .2, 6, 2.6) }, { ...f, na: pui(.2, .2, 6, 2.6) }, { ...f, na: pui(.2, 4, 6, 2.6) }, f, { ...f, na: pui(2, 2, 11.6, 1.3) }, { ...f, na: pui(.4, 0, 5.6, 3) }, { ...f, na: pui(0, .6, 5.6, 3) }][i], { dak: { dak: [L.FLATROOF, [112, 88, 78]], col: RAND } });
  { const a = [938.1, -1276.2], b = [937.1, -1242.2], c = [886.8, -1243.6]; for (const [p, q] of [[a, b], [b, c]]) { stapel(M, api, p, q, 14.2, 16.1, f); const d = plane(p, q).n; stapel(M, api, [q[0] - d[0] * .5, q[1] - d[1] * .5], [p[0] - d[0] * .5, p[1] - d[1] * .5], 14, 16.1, f); } run(M, [a, b, c], [[0, 16.02], [.06, 16.02], [.06, 16.16], [-.56, 16.16], [-.56, 16.02]], L.PLAIN, RAND, {}); }
  const doos = (x0, y0, x1, y1, z0, z1, layer, col, cap) => opbouw(M, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, layer, col, cap);
  doos(907.4, -1262.8, 921.6, -1258.8, 14.1, 15.1, L.PLAIN, [210, 208, 202], [62, 72, 80]); doos(893, -1272.4, 907, -1268.4, 14.1, 15.1, L.PLAIN, [210, 208, 202], [62, 72, 80]);
  if (far) return; doos(892.2, -1258.4, 899.6, -1254.4, 14.1, 16.4, L.LEAD, [96, 98, 100]); doos(908.4, -1279.8, 914.6, -1276.8, 14.1, 15.9, L.LEAD, [96, 98, 100]);
  for (const [x0, y0, x1, y1] of [[889, -1249.4, 929.4, -1246.8], [908, -1256.6, 932.6, -1250], [887.8, -1265.4, 905.8, -1260.6], [909, -1272.2, 927, -1265.8]]) doos(x0, y0, x1, y1, 14.1, 14.42, L.PLAIN, [150, 152, 156], [46, 56, 78]);
}

/** Pavilion of the tennis club, 2013: long and low, planted roof with a white edge and a strip of skylights, glass towards the courts. */
function paviljoen(M, api) {
  const S = [138, 128, 114], far = api.far, r = [[991.2, -428.1], [1001.7, -430.6], [1008.1, -403.9], [1005.7, -403.3], [1009.1, -389.5], [995.4, -386.2], [993.6, -393.7], [994.8, -394], [992.8, -402.5], [994.9, -403.1], [990.8, -420.1], [993, -420.6]], f = { muur: [L.BRICK, S], f0: 4.3, v: 6, ramen: [] };
  const glas = (W) => ({ ...f, ramen: [[.3, -.3, .1, 2.7, { p: L.D4_BAND, pc: [72, 74, 76], n: Math.max(1, Math.round(W / 4)) }]] });
  rondom(M, api, r, 4, 8.6, (i, a, b, W) => i === 0 ? { ...f, ramen: [[3, 7, 1, 1.5, een(1, 3.4, { p: L.D4_BAND, pc: [72, 74, 76] })]] } : i === 1 || i === 3 ? { ...f, ramen: [[1.5, -1.5, 1.2, 1.3, een(i === 1 ? 6 : 3, 2.4, { p: L.D4_BAND, pc: [72, 74, 76] })]] } : i === 4 ? { ...f, na: (pl) => { if (!far) { vlak(M, pl, 5, 7.2, 4.1, 6.7, .04, L.DOOR, [72, 74, 76], { uv: 'one' }); vlak(M, pl, 7.3, 10.4, 4.3, 6.7, .03, L.D4_BAND, [72, 74, 76], { uv: [1, 1] }); } } } : i > 4 && W > 3 ? glas(W) : f, { dak: { dak: [L.FLATROOF, [104, 98, 82]], col: [234, 234, 230] } });
  const pl = plane([997.6, -396], [993.7, -419]); slab(M, pl, 0, pl.W, 8.5, 9.15, 1.7, [214, 216, 216], L.PLAIN); if (!far) M.poly([pl.P(.2, 9.17, 1.6), pl.P(pl.W - .2, 9.17, 1.6), pl.P(pl.W - .2, 9.17, .1), pl.P(.2, 9.17, .1)], [[0, 0], [6, 0], [6, 1], [0, 1]], L.WIN_ONE, [206, 210, 212], { n: [0, 0, 1, 1] });
}

export default [{ id: 'd4-platoschool', soort: 'school', bag: '0796100000274565', build: school }, { id: 'd4-clubhuis-zuiderpark', bag: '0796100000263840', build: clubhuis },
  { id: 'd4-sporthal', naam: 'Sporthal Zuid', soort: 'sport', bag: '0796100000438766', build: sporthal }, { id: 'd4-tennispaviljoen', naam: 'Paviljoen De Knotwilg', soort: 'sport', bag: '0796100000437637', build: paviljoen }];
