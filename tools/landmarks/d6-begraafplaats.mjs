// Graves of the cemetery of Orthen (1858). Measured on the 8 cm aerial photo of 2026: where the rows lie, how long they are and which way they run; only rows that the trees do not hide.
// Invented: the single stone (size, colour, a gap here and there). No names. Where no row could be measured (under the trees) tools/modules/groen-sport.mjs keeps its own
// even grid; `graven` (the rows, [x, y north]) tells it where to leave that out.
import { L, P, hypot, round } from './d6-kit.mjs';

const STEEN = [[54, 56, 60], [62, 60, 62], [84, 88, 92], [122, 120, 116], [150, 146, 138], [198, 194, 186], [96, 78, 72]], KANS = [.26, .46, .62, .78, .88, .95, 1], toeval = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/** Row from a to b (world x, z), graves side by side every pas metres; the stones stand on the line, the slabs lie to the right of a -> b. dubbel: a second row, back to back. */
function rij(M, api, [ax, az], [bx, bz], pas, dubbel) {
  const W = hypot(bx - ax, bz - az), n = round(W / pas), t = [(bx - ax) / W, -(bz - az) / W], r = [t[1], -t[0]], rot = Math.atan2(t[1], t[0]);
  for (const s of dubbel ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const q = round(ax * 7 + az * 13) + i * 3.1 + s * 57, w = toeval(q); if (w < .1) continue; // an empty place
    const u = (i + .5) * W / n, x = ax + t[0] * u + r[0] * s * .16, y = -az + t[1] * u + r[1] * s * .16, z = api.H(x, y), c = STEEN[KANS.findIndex((k) => toeval(q + .37) <= k)], b = .34 + .16 * toeval(q + .71), h = .6 + .55 * toeval(q + .13);
    M.box(x, y, z - .05, b, .07, h + .05, L.STONE, c, { rot }); const S = (du, d) => [x + t[0] * du + r[0] * s * d, y + t[1] * du + r[1] * s * d, z + .07], k = c.map((v) => Math.min(235, v * 1.12)); // stone and slab
    const p = [S(-.42, .1), S(-.42, 1.95), S(.42, 1.95), S(.42, .1)]; M.poly(s > 0 ? p : p.reverse(), [[0, 0], [1, 0], [1, .5], [0, .5]], L.STONE, k, {}); }
}
/** From far away a row is one low grey bar. */
const balk = (M, api, [ax, az], [bx, bz]) => { const x = (ax + bx) / 2, y = -(az + bz) / 2; M.box(x, y, api.H(x, y) - .1, hypot(bx - ax, bz - az) / 2, .12, .85, L.STONE, [124, 122, 118], { rot: Math.atan2(az - bz, bx - ax) }); };
const veld = (pas, lijst, dubbel) => { const l = lijst.map(P), f = (M, api) => { for (const [a, b] of l) if (api.far) balk(M, api, a, b); else rij(M, api, a, b, pas, dubbel); }; f.rijen = l.map((r) => r.map(([x, z]) => [x, -z])); return f; };
const samen = (...f) => Object.assign((M, api) => f.forEach((g) => g(M, api)), { rijen: f.flatMap((g) => g.rijen) });
const graf = (id, at, build) => ({ id, at, build, graven: build.rijen });

export default [
  // west: beside the lane to the chapel, around the bishops' chapel, along the Orthenseweg
  graf('d6-graven-west', [75, 1590], samen(veld(1.15, ['19.4,-1628 29.4,-1631', '20,-1624 31,-1627', '20.5,-1620 32,-1623', '22,-1616 32.5,-1619', '24,-1612 32.5,-1614.5', '92.9,-1591.6 101.2,-1569.2', '96.5,-1591.6 104.7,-1568', '33.5,-1582 37.6,-1570.4', '37.6,-1585.7 41.8,-1576.9', '41.2,-1586.9 46.5,-1571.6', '51.8,-1557.5 55.3,-1548', '49.4,-1543.4 53,-1530.4', '63.5,-1549.2 68.2,-1532.2', '67,-1550.4 72.4,-1533.9', '71.2,-1551.6 75.9,-1536.3', '75.3,-1552.8 80.6,-1537.5', '73.5,-1640.4 75.9,-1631.6', '77.6,-1642.2 80.6,-1632.8', '113,-1651 126,-1655', '114,-1648 128,-1653', '115,-1636 128,-1640', '116,-1632 128,-1636', '119,-1627 129,-1631']))),
  // middle: the hedged fields south of the lime lane
  graf('d6-graven-midden', [200, 1490], veld(1.12, ['160,-1518.8 165,-1502.5', '163.8,-1520 169,-1502.5', '166.8,-1521 172.2,-1503', '169.5,-1521.8 175.5,-1505', '181.8,-1521.5 187.2,-1501', '186.5,-1525 192.5,-1502', '189.5,-1526 195,-1503', '193.5,-1527.5 199.5,-1505.5', '197,-1528.5 201.5,-1508', '202.5,-1526.5 208,-1508', '206,-1528.5 211.5,-1510', '210,-1531 215,-1511', '213,-1535.5 219,-1513', '215.5,-1533 221,-1514', '220,-1535 225,-1518', '221.5,-1535.5 227,-1519', '255.5,-1450.6 261.4,-1435.9', '259,-1450 266,-1437', '262.5,-1451 269.6,-1437.6', '265.5,-1450 271.4,-1438.2', '250.2,-1444.7 257.2,-1431.8', '245.5,-1441.8 252,-1428.8', '239,-1437.6 244.9,-1424.1', '122,-1462 142,-1466', '123,-1457 143,-1461', '125,-1452 144,-1456'])),
  // east: the newer fields with hedges and light gravel paths, stones back to back
  graf('d6-graven-oost', [310, 1480], samen(veld(1.2, ['271.9,-1495.9 295.5,-1504.7', '266,-1490.6 296,-1499.4', '275.5,-1509.4 290.8,-1516.5', '293,-1521.8 313,-1527.6', '307.8,-1518.2 319,-1522.4', '309,-1513.5 322.5,-1518.8', '309.6,-1508.2 323.7,-1513']),
    veld(1.45, ['274.9,-1472.4 292.5,-1476.5', '277.2,-1465.3 294.9,-1470.6', '278.4,-1460.6 296,-1465.5', '280.2,-1455.3 297.8,-1460.6', '282.8,-1448.8 300.2,-1454.7', '284.9,-1443.5 301.9,-1449.4', '287.2,-1438.5 303.7,-1444.4', '294.3,-1475.6 309,-1480.6', '297.2,-1468.8 311.9,-1474.1', '299.6,-1462.4 322.5,-1470', '301.9,-1456.5 324.3,-1464.1', '303.7,-1451.2 326,-1458.8', '306.1,-1445.9 328.4,-1453.5', '325,-1475 343,-1481', '327,-1469 345,-1475', '329,-1463 347,-1469', '331.5,-1457.5 349,-1463.5'], true))),
];
