// Jacob Catsstraat: the row of offices and halls that you pass when you enter Zuid from the viaduct over the canal.
// Measured (3DBAG, AHN, aerial photo 2025): outlines and heights. From street photos of April 2025: west and north fronts, colours, windows. Estimated: the back fronts, the pattern of the dark corner.
import { L, stapel, rondom, slab, flat, plane, ccw, balkon } from './d4-kit.mjs';

const WIT = [232, 231, 226], DAK = { dak: [L.FLATROOF, [92, 92, 92]], col: [206, 206, 200] }, een = (n, w, x = {}) => ({ p: L.WIN_ONE, pc: WIT, rij: [n, w], ...x });
const vlak = (M, pl, u0, u1, z0, z1, d, layer, col, o = {}) => flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, col, o);

/** Number 21-27: orange-red brick, three storeys with seven columns of white square windows, white band along the roof, round glass entrance. */
function hoek21(M, api) {
  const R = [144, 84, 66], r = [[1493.1, -345.5], [1501.8, -347.5], [1508.8, -316.3], [1500, -314.3]], band = (pl, W) => slab(M, pl, -.06, W + .06, 13.72, 14.42, .07, WIT, L.PLAIN), f = { muur: [L.BRICK, R], f0: 5.95, v: 2.62 };
  rondom(M, api, r, 5.6, 14.4, (i, a, b, W) => [
    { ...f, ramen: [], na: band }, { ...f, ramen: [[.4, -.4, .95, 1.25, een(7, 1.8)]], na: band }, { ...f, ramen: [[1, -1, .95, 1.25, een(2, 1.8)]], na: band },
    { ...f, ramen: [[.15, 13.6, .95, 1.25, een(3, 1.85)], [13.6, 18.2, .95, 1.25, een(1, 1.85, { k: [1, 2] })], [18.2, W - .3, .95, 1.25, een(3, 1.5)]], na: (pl, w) => { band(pl, w); if (!api.far) for (const u of [13.4, 18.4]) slab(M, pl, u - .06, u + .06, 9.3, 11.9, .1, [190, 190, 186], L.PLAIN); } }][i], { dak: DAK });
  { const q = [[1502, -334], [1503.3, -328.8], [1499.6, -328.3], [1498.7, -333]]; rondom(M, api, ccw(q), 14.3, 16.5, { muur: [L.LEAD, [88, 90, 92]], ramen: [] }, { dak: DAK }); }
  // entrance: half round porch of glass between white posts under a white roof
  const pl = plane(r[3], r[0]), c = 15.9, R0 = 2.5, uit = (rr, t) => [c - rr * Math.cos(t), .62 * rr * Math.sin(t)], n = api.far ? 4 : 10, P = (rr, k) => uit(rr, Math.PI * k / n), z0 = 5.75, z1 = 8.75;
  for (let k = 0; k < n; k++) { const a = P(R0, k), b = P(R0, k + 1), A = P(R0 + .75, k), B = P(R0 + .75, k + 1); M.poly([pl.P(a[0], z0, a[1]), pl.P(b[0], z0, b[1]), pl.P(b[0], z1, b[1]), pl.P(a[0], z1, a[1])], [[0, 0], [1, 0], [1, 1], [0, 1]], L.WIN_ONE, WIT, {});
    M.poly([pl.P(A[0], z1, A[1]), pl.P(B[0], z1, B[1]), pl.P(B[0], z1 + .42, B[1]), pl.P(A[0], z1 + .42, A[1])], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, WIT, {}); M.poly([pl.P(c, z1 + .42, 0), pl.P(A[0], z1 + .42, A[1]), pl.P(B[0], z1 + .42, B[1])], [[0, 0], [1, 0], [1, 1]], L.PLAIN, [200, 200, 196], { n: [0, 0, 1, 1] }); M.poly([pl.P(c, z1, 0), pl.P(B[0], z1, B[1]), pl.P(A[0], z1, A[1])], [[0, 0], [1, 0], [1, 1]], L.PLAIN, WIT, { shade: .7 }); }
}

/** Number 17: small red-brown office house, white band along the roof, white door with a balcony above it. */
function nr17(M, api) {
  const R = [114, 69, 59], f = { muur: [L.BRICK, R], f0: 5.8, v: 3.05 }, band = (pl, W) => slab(M, pl, -.05, W + .05, 11.25, 12.12, .08, WIT, L.PLAIN), r = [[1489.8, -354.5], [1503.6, -357.6], [1504.9, -351.4], [1491.3, -347.8]];
  rondom(M, api, r, 5.5, 12.1, (i) => [{ ...f, ramen: [[1, -1, .9, 1.5, een(4, 1.5)]], na: band }, { ...f, ramen: [[1, -1, .9, 1.5, een(2, 1.4)]], na: band }, { ...f, van: 9.3, ramen: [], na: (pl, W) => { band(pl, W); if (!api.far) vlak(M, pl, W - 2.4, W - 1.9, 10, 10.9, .02, L.WIN_ONE, WIT, { uv: 'one' }); } },
    { ...f, ramen: [[4.4, 6.2, .75, 1.75, een(1, 1.6)]], na: (pl, W) => { band(pl, W); vlak(M, pl, .9, 3.3, 5.8, 8.75, .03, L.PLAIN, [226, 222, 210]); if (api.far) return; vlak(M, pl, 1.35, 2.85, 5.85, 8.1, .05, L.DOOR, [214, 208, 194], { uv: 'one' }); vlak(M, pl, 1.1, 3.1, 8.95, 11.1, .03, L.R_FRANS2 ?? L.WIN_ONE, WIT, { uv: 'one' }); balkon(M, pl, .8, 3.4, 8.95, .8, { soort: 'dicht', h: .9, col: WIT, plaat: WIT }); } }][i], { dak: DAK });
  rondom(M, api, [[1491.3, -347.8], [1504.9, -351.4], [1505.7, -348.3], [1493.4, -345.6]], 5.5, 9.3, (i) => [null, { ...f, ramen: [] }, null, { ...f, ramen: [], na: (pl, W) => { vlak(M, pl, .3, W - .3, 5.7, 8.4, .03, L.SHUTTER, [90, 92, 94]); slab(M, pl, 0, W, 8.7, 9.32, .06, WIT, L.PLAIN); } }][i], { dak: DAK });
}

/** Number 15: low white shop building with wide windows. */
function nr15(M, api) {
  const f = { muur: [L.PLASTER, [230, 230, 226]], f0: 5.55, v: 9 }, pui = (W) => [[.8, -.8, .45, 2.35, { p: L.D4_BAND, pc: WIT, n: Math.max(1, Math.round(W / 7)) }]];
  rondom(M, api, [[1491.5, -361.1], [1488.4, -374.8], [1526.1, -383.1], [1529.1, -369.6]], 5.2, 9.1, (i, a, b, W) => i === 2 ? { ...f, ramen: [] } : { ...f, ramen: pui(W) }, { dak: { dak: DAK.dak, col: [222, 222, 218] } });
}

/** Block with the sports club, 1990: brown-grey brick and pale sheets, dark rounded corner with the entrance; beside it the light grey number 11 and a low white hall. */
function sport(M, api) {
  const S = [128, 112, 96], steen = { muur: [L.BRICK, S], f0: 5.35, v: 2.75 }, plaat = { muur: [L.GOLF, [184, 190, 184]], ramen: [] }, rood = [150, 40, 44], far = api.far, g = 5.2;
  const raam = (n, k, h = 1.5) => [.5, -.5, .75, h, een(n, 1.35, { k, pc: [222, 214, 204] })], lijst = (pl, W) => slab(M, pl, 0, W, 8.05, 8.3, .3, [196, 188, 174], L.PLAIN);
  const a = [1485.7, -387.6], b = [1479.7, -391.3], hoek = [a, [1482.9, -387.75], [1480.8, -388.9], b], C = [1477.2, -402.3];
  // north front: dark open ground floor, sheets above; 5 m of brick with windows beside the corner
  const n0 = [1520.4, -395.3], n1 = [1490.6, -388.7]; rondom(M, api, ccw([n0, a, b, C, [1504, -408.4], [1500.9, -422.7], [1517.4, -426.4], [1523.2, -401.2]]), g, 13.5, () => null, { dak: DAK });
  stapel(M, api, n0, n1, 8.2, 13.5, plaat); { const pl = stapel(M, api, n0, n1, g, 8.2, { muur: [L.PLAIN, [74, 74, 76]], ramen: [[.6, -.6, .5, 1.9, { p: L.D4_BAND, pc: [96, 98, 100] }]] }); if (!far) for (let i = 0; i <= 6; i++) slab(M, pl, i * (pl.W - .3) / 6, i * (pl.W - .3) / 6 + .3, g, 8.2, .25, [170, 168, 160], L.PLAIN); }
  stapel(M, api, n1, a, g, 13.5, { ...steen, ramen: [[1.4, 3.4, .75, 1.5, een(1, 1.3, { k: [1, 2], pc: [222, 214, 204] })]], na: lijst });
  hoek.slice(0, -1).forEach((p, i) => { const q = hoek[i + 1], pl = stapel(M, api, p, q, g, 13.5, { muur: [L.PLAIN, [50, 50, 54]], ramen: [] }); if (far) return; const m = 2, w = pl.W / m; for (let x = 0; x < m; x++) for (let y = 0; y < 6; y++) vlak(M, pl, x * w + .12, (x + 1) * w - .12, 8.5 + y * .82, 8.5 + y * .82 + .7, .03, L.PLAIN, [[196, 194, 188], [84, 84, 86], [150, 148, 144], [112, 112, 112], [224, 222, 216]][(x * 2 + y * 3 + i * 4) % 5]);
    vlak(M, pl, .1, pl.W - .1, g + .1, 7.9, .04, L.D4_BAND, rood, { uv: [1, 1] }); });
  stapel(M, api, b, C, g, 13.5, { ...steen, ramen: [raam(4, [0, 0], 1.25), raam(4, [1, 2])], na: lijst });
  stapel(M, api, [1504, -408.4], [1485.9, -404.2], 9, 13.5, plaat); stapel(M, api, [1500.9, -422.7], [1504, -408.4], 9, 13.5, plaat); stapel(M, api, [1523.2, -401.2], n0, g, 13.5, plaat); stapel(M, api, [1517.4, -426.4], [1523.2, -401.2], 10.5, 13.5, plaat); stapel(M, api, [1500.9, -422.7], [1517.4, -426.4], 10.4, 13.5, plaat);
  for (const [q, z, w] of [[[[1523.2, -401.2], [1517.4, -426.4], [1530.6, -429.4], [1536.3, -404.2]], 10.5, [[1536.3, -404.2], [1523.2, -401.2]]], [[[1530.6, -429.4], [1537, -430.1], [1542.5, -405.6], [1536.3, -404.2]], 7.9, [[1542.5, -405.6], [1536.3, -404.2]]], [[[1570.1, -438.2], [1575.8, -412.9], [1542.5, -405.6], [1536.9, -430.8]], 10.5, null], [[[1550.3, -407.1], [1562.8, -410.1], [1564, -405.4], [1551.3, -402.5]], 7.9, null]]) {
    rondom(M, api, ccw(q), g, z, () => null, { dak: DAK }); if (w) stapel(M, api, w[0], w[1], g, z, { ...steen, ramen: [[1, -1, .6, 1.8, { p: L.D4_BAND, pc: WIT, k: [0, 0] }]] }); }
  const dock = (pl, W) => { for (let u = 3; u < W - 4; u += 7.5) vlak(M, pl, u, u + 3.6, g + .1, g + 3.4, .04, L.GOLF, [120, 126, 128]); };
  stapel(M, api, [1575.8, -412.9], [1542.5, -405.6], g, 10.5, { ...plaat, na: dock }); stapel(M, api, [1570.1, -438.2], [1575.8, -412.9], g, 10.5, { ...plaat, na: dock }); stapel(M, api, [1536.9, -430.8], [1570.1, -438.2], 9, 10.5, plaat);
  stapel(M, api, [1564, -405.4], [1551.3, -402.5], g, 7.9, { ...steen, ramen: [[1, -1, .7, 1.5, een(3, 1.6)]] }); stapel(M, api, [1551.3, -402.5], [1550.3, -407.1], g, 7.9, { ...steen, ramen: [] }); stapel(M, api, [1562.8, -410.1], [1564, -405.4], g, 7.9, { ...steen, ramen: [] });
  // number 11: three storeys, light grey plaster with dark windows
  rondom(M, api, ccw([C, [1474.3, -415.1], [1483, -417], [1485.9, -404.2]]), g, 13.5, (i, p, q) => { const west = Math.abs(p[0] - 1477.2) < .1 && Math.abs(q[0] - 1474.3) < .1, grijs = { muur: [L.PLASTER, [204, 206, 204]], f0: 5.35, v: 2.75 }; return west ? { ...grijs, ramen: [[2.2, -.6, .8, 1.5, een(4, 1.45, { k: [1, 2], pc: [86, 90, 94] })], [6.6, -.8, .35, 2.1, { p: L.D4_BAND, pc: [70, 88, 84], k: [0, 0] }]], na: (pl) => vlak(M, pl, 2.2, 3.3, 5.4, 7.6, .03, L.DOOR, [96, 98, 100], { uv: 'one' }) } : { ...grijs, van: 8.3, ramen: [] }; }, { dak: DAK });
  // low white hall at the bend
  rondom(M, api, ccw([[1474, -416.6], [1467.2, -446.7], [1498.8, -453.8], [1505.5, -423.7]]), 5, 10.6, (i, p, q, W) => { const west = p[0] < 1475 && q[0] < 1475; return { muur: [L.PLASTER, [222, 222, 218]], f0: 5.3, v: 2.6, ramen: west ? [[1, -1, .8, 1.3, een(8, 1.5, { k: [1, 1], pc: [110, 114, 116] })]] : [], van: west || p[1] < -440 && q[1] < -440 ? 5 : 8.5 }; }, { dak: DAK });
}

export default [
  { id: 'd4-jacobcats21', bag: '0796100000274138', build: hoek21 }, { id: 'd4-jacobcats17', bag: '0796100000244355', build: nr17 }, { id: 'd4-jacobcats15', bag: '0796100000220014', build: nr15 },
  { id: 'd4-jacobcats11', bag: '0796100000259533', also: ['0796100000269425', '0796100000269443'], build: sport },
];
