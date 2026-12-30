// Care home Grevelingen beside the Rijnstraat: blocks of 1975 in brown-grey brick with loggias, southern wing of 2013 with rows of square windows, stair towers.
// Measured (3DBAG, AHN): outlines and heights of every roof. From street photos of April 2025: colours, storeys, windows and loggias on the east side, the closed south wall. Estimated: the west side.
import { L, stapel, rondom, slab, flat, ccw } from './d4-kit.mjs';

const BR = [116, 101, 92], DAK = { dak: [L.FLATROOF, [122, 114, 104]], col: [150, 132, 116] }, GRIJS = [178, 184, 186], steen = { muur: [L.BRICK, BR], v: 2.92, f0: 6.75 };
/** Loggias with open grey railings between brick ends, glass behind them. */
const loggia = (W, o = {}) => ({ ...steen, ramen: [[.9, -.9, .05, 2.4, { p: L.D4_PUI, pc: [222, 222, 218], n: Math.max(1, Math.round(W / 4)) }]], balkons: [[.7, -.7, 1.45, { soort: 'spijl', h: 1.05, col: GRIJS, rail: [206, 210, 210], plaat: [122, 116, 108], k: [1, 9] }]], ...o });

function zorg(M, api) {
  const far = api.far, g = 6.3, dicht = { ...steen, ramen: [] }, raam = (W) => ({ ...steen, ramen: [[1, -1, .85, 1.45, { p: L.WIN_ONE, pc: [70, 66, 62], rij: [Math.max(1, Math.round(W / 3.4)), 1.7] }]] });
  const oost = (a, b) => b[1] - a[1] > Math.abs(b[0] - a[0]) * 1.5, west = (a, b) => a[1] - b[1] > Math.abs(b[0] - a[0]) * 1.5; // direction of an edge of a counter-clockwise outline
  const deel = (r, z, van, f) => rondom(M, api, ccw(r), g, z, (i, a, b, W) => ({ ...(W < 2.2 ? dicht : f(a, b, W)), van }), { dak: DAK });
  // blocks of 1975
  deel([[1395, 42.5], [1400, 20.3], [1417.3, 22.6], [1413.4, 42.7], [1411.7, 50.2], [1396.6, 46.4], [1397.3, 43]], 21.8, undefined, (a, b, W) => oost(a, b) ? loggia(W, { f0: 9.95 }) : west(a, b) ? loggia(W) : dicht);
  deel([[1400.7, 16.3], [1402.9, 8.3], [1406.8, 10.4], [1404.3, 20.7], [1400, 20.3]], 21.8, undefined, (a, b, W) => raam(W));
  deel([[1408.5, -9.8], [1418.3, -7.3], [1417.4, -3.6], [1425, -1.6], [1421.6, 13.2], [1417.3, 12.9], [1408.4, 5.3], [1405.3, 5.8]], 19.1, undefined, (a, b, W) => oost(a, b) ? loggia(W) : west(a, b) ? loggia(W, { f0: 9.95 }) : dicht);
  deel([[1406.8, 10.4], [1408.4, 5.3], [1417.1, 12.2], [1417.5, 15.5], [1414.6, 23.5], [1404.3, 20.7]], 24.7, 9, () => dicht); deel([[1414.2, 8.3], [1411.1, 11], [1409.5, 10.3], [1410.3, 6.7]], 28.2, 19, () => dicht); deel([[1408.5, 37.4], [1407, 40.3], [1404.6, 39.9], [1405.5, 36.8]], 25.2, 21.7, () => dicht);
  // low entrance part with a pale grey band along the roof
  const band = (pl, W) => slab(M, pl, -.1, W + .1, 8.75, 9.95, .18, [196, 202, 204], L.PLAIN), laag = (a, b, W) => ({ ...steen, f0: 6.55, v: 9, ramen: W > 3 ? [[.6, -.6, .1, 2.05, { p: L.D4_BAND, pc: [214, 216, 214] }]] : [], na: band });
  deel([[1414, 42.8], [1417.3, 22.6], [1419.6, 20.3], [1426.8, 21.9], [1425.2, 29.4], [1427.1, 29.9], [1425.5, 37.3], [1427.4, 37.7], [1425.7, 45.4]], 9.9, undefined, laag);
  deel([[1398.6, 4], [1395.3, 3.3], [1398.7, -12], [1408.5, -9.8], [1405.3, 5.8], [1404.9, 8.6], [1402.9, 8.3], [1400.6, 19.7], [1398.2, 19.4], [1399, 16], [1398, 15.8], [1398.7, 7.9], [1397.8, 7.7]], 10, undefined, laag);
  // southern wing, 2013: every window in a shallow field with a relief panel below
  const F0 = 6.7, V = 2.86, rij = (W, n) => ({ ...steen, f0: F0, v: V, ramen: [[1.2, -1.2, .95, 1.5, { p: L.WIN_ONE, pc: [58, 56, 54], rij: [n, 1.65] }]], na: (pl, w) => { if (far) return; for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) { const u = 1.2 + (i + .5) * (w - 2.4) / n; flat(M, pl, [[u - .82, F0 + k * V + .22], [u + .82, F0 + k * V + .22], [u + .82, F0 + k * V + .88], [u - .82, F0 + k * V + .88]], .02, L.PLAIN, [96, 84, 76]); } } });
  const z = 18.7, H = [[1423.8, -40.2], [1433.2, -38.2], [1426, -5.4], [1411.4, -9.2], [1412, -12.1], [1413.8, -19.2], [1419, -42]];
  rondom(M, api, H, g, z, (i, a, b, W) => i === 0 ? { ...steen, f0: F0, v: V, ramen: [[W - 3.6, W - .8, .75, 1.7, { p: L.WIN_ONE, pc: [58, 56, 54], n: 1 }]] } : i === 1 ? rij(W, 12) : i === 2 ? { ...dicht, van: 15 } : i === 5 ? { ...steen, f0: F0, v: V, ramen: [[.5, -.5, .1, 2.5, { p: L.D4_GLAS, pc: [70, 74, 78] }]] } : dicht, { dak: DAK });
  deel([[1410, -20], [1413.8, -19.2], [1412, -12.1], [1408.5, -12.9]], 17.8, undefined, () => dicht); deel([[1417.8, -8], [1419.4, -17.2], [1423, -17], [1420.8, -7.2]], 21.5, 18.6, () => dicht); deel([[1412.7, -15.7], [1413.6, -17.4], [1416.3, -17.2], [1415.5, -13.7]], 19.9, 18.6, () => dicht);
  { const a = [1419.1, -43.8], b = [1424.5, -42.6]; stapel(M, api, a, b, g, 18.7, dicht); stapel(M, api, b, [1423.8, -40.2], g, 18.7, dicht); stapel(M, api, [1418.6, -41.6], a, g, 18.7, dicht); M.poly([[...a, 18.7], [...b, 18.7], [1423.8, -40.2, 18.7], [1418.6, -41.6, 18.7]], [[0, 0], [1.4, 0], [1.4, .7], [0, .7]], L.FLATROOF, DAK.dak[1], {}); }
}

export default [{ id: 'd4-grevelingen', bag: '0796100000270602', also: ['0796100000438646'], naam: 'Grevelingen', soort: 'zorg', build: zorg }];
