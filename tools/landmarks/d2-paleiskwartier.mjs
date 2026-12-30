// Paleiskwartier: courthouse, bank tower and glass tower, on their measured shapes (3DBAG). From photos: colours, window rhythm, dormers, arches.
// Assumed: windows on sides that no photo shows (same rhythm as the seen side).
import { vierkant, L, plane, vlak, doos, pand, ccw, dist, dim, max, min, round, PI, sin, cos } from './d2-kit.mjs';

const steen = [208, 200, 184], glasb = [84, 104, 124];
const cirkel = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + r * cos(i * 2 * PI / n), y + r * sin(i * 2 * PI / n)]);
/** A wall with a level top (no gable, no stepped edge). */
const recht = (i) => vierkant(i.shape.map((p) => [((p[0] - i.A[0]) * (i.B[0] - i.A[0]) + (p[1] - i.A[1]) * (i.B[1] - i.A[1])) / i.W, p[2]]), i.W, min(...i.shape.map((p) => p[2])), i.top); // the same rule as in pand()

/** Height of the top of a wall at u. */
const hoogste = (i, pl, u) => { const P = i.shape.map((p) => [(p[0] - pl.a[0]) * pl.t[0] + (p[1] - pl.a[1]) * pl.t[1], p[2]]); let z = -1e9; P.forEach((a, k) => { const b = P[(k + 1) % P.length], lo = min(a[0], b[0]), hi = max(a[0], b[0]); if (u >= lo && u <= hi) z = max(z, hi - lo < 1e-6 ? max(a[1], b[1]) : a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])); }); return z; };
/** Parts of a stepped wall with a level top: [from, to, height]. */
const trappen = (i, pl) => { const R = []; for (let u = .25; u < pl.W; u += .5) { const z = hoogste(i, pl, u), l = R[R.length - 1]; if (l && Math.abs(l[2] - z) < .12) l[1] = u + .25; else R.push([u - .25, u + .25, z]); } return R.filter((r) => r[1] - r[0] > 6); };

/** Paleis van Justitie (1998): orange brick on a stone base, long barrel roofs with rows of white dormers, round gables. */
function justitie(M, api) {
  const far = api.far, baksteen = [194, 130, 88], VAK = 2.62;
  pand(M, api, { farMin: 45, rand: false, dakK: (z, n) => n[2] > .9 && z < 14 ? [L.FLATROOF, [126, 124, 120]] : [L.LEAD, [112, 117, 124]],
    gevel: (i) => ({ muur: [L.BRICK, baksteen], plat: true, vak: VAK, marge: .4, lagen: i.ground && i.edge ? [4.2, ...Array(max(1, round((i.top - i.g - 4.7) / 3.85))).fill(3.85)] : undefined, h: 3.85, kroon: .5,
      raam: (k, j) => i.W < 2.4 || (!i.edge && k % 2) ? null : { w: 1.42, h: j || !i.ground ? 2.45 : 2.1, z: j || !i.ground ? .75 : 1.15, pc: [214, 210, 200] },
      na(pl) {
        if (far) return; const vol = recht(i), G = i.g, steenrand = i.edge && i.ground, ruit = (u, z, w, h) => vlak(M, pl, u - w / 2, u + w / 2, z, z + h, .06, L.D2_RUIT, [214, 210, 200], { uv: 'one' });
        if (steenrand) for (const [z0, z1] of [[G - .4, G + 1.1], [G + 3.3, G + 4.2]]) vlak(M, pl, 0, pl.W, z0, z1, .06, L.STONE, steen, {}); // stone base, between the windows of the ground floor
        const front = (a, b, top, eigen) => { const n = max(1, round((b - a - .8) / VAK)), bw = (b - a - .8) / n; if (steenrand) for (let k = 0; k <= n; k++) vlak(M, pl, max(a, a + .4 + k * bw - (bw - 1.42) / 2), min(b, a + .4 + k * bw + (bw - 1.42) / 2), G + 1.1, G + 3.3, .06, L.STONE, steen, {});
          if (eigen) { const m = max(1, round((top - G - 4.7) / 3.85)), hh = (top - .5 - G - 4.2) / m; for (let k = 0; k < n; k++) { const u = a + .4 + (k + .5) * bw; if (steenrand) ruit(u, G + 1.15, 1.42, 2.1); for (let j = 0; j < m; j++) ruit(u, G + 4.2 + j * hh + .75, 1.42, min(2.45, hh - 1)); } }
          if (b - a > 6) doos(M, pl, a, b, top - .45, top + .05, .35, L.PLAIN, [214, 208, 194], { ends: false });
          if (i.edge && b - a > 25) for (let u = a + .4 + VAK / 2; u < b - .8; u += VAK) { doos(M, pl, u - .8, u + .8, top + .05, top + 2.05, -.25, L.PLAIN, [230, 230, 226], { b: -2.4, bot: false }); vlak(M, pl, u - .6, u + .6, top + .3, top + 1.9, -.22, L.D2_RUIT, [214, 214, 210], { uv: 'one' }); } };
        const boog = (a, b, top) => { const m = (a + b) / 2, c = cirkel(m, top - 3.6, .85, 10); for (let z = G + 5; z < top - 7; z += 3.85) ruit(m, z, 1, 2.1); M.poly(c.map(([u, z]) => pl.P(u, z, .06)), c.map(([u, z]) => [(u - m) / 2 + .5, (z - top + 3.6) / 2 + .5]), L.D2_RUIT, [226, 224, 216], {}); }; // round gable: narrow windows in the middle and a round one on top
        if (vol) return front(0, pl.W, i.top); if (pl.W <= 18) { if (pl.W > 7 && i.top > G + 14) boog(0, pl.W, i.top); return; }
        const R = trappen(i, pl), los = []; let u = 0; for (const r of [...R, [pl.W, pl.W, 0]]) { if (r[0] - u > 7) los.push([u, r[0]]); u = r[1]; } // long side in steps: every level its own front, a gable between them
        for (const [a, b, z] of R) front(a, b, z, true); for (const [a, b] of los) if (b - a < 20) boog(a, b, hoogste(i, pl, (a + b) / 2));
      } }) });
}

/** Bank tower (1995): red brick, dark glass strips in the corners, crossed barrel roofs with glass arches and a round copper lantern. */
function banktoren(M, api) {
  const far = api.far, koper = [122, 160, 142];
  pand(M, api, { farMin: 14, rand: (z) => z < 45 && { h: .3, uit: .15, col: [196, 178, 156] }, dakK: (z) => z > 44 ? [L.LEAD, koper] : [L.FLATROOF, [122, 118, 112]],
    gevel: (i) => i.low > 50 ? { muur: [L.LEAD, koper] } : { muur: [L.BRICK, [176, 100, 80]], plat: true, vak: 3.5, marge: i.W > 14 ? 3.4 : .5, h: 3.62, kroon: i.top > 40 && i.W > 6 ? 4.2 : .7, raam: { w: 2.1, h: 1.95, z: .95, pc: [84, 74, 70] },
      na(pl) {
        if (!far && !recht(i) && i.top > 30 && i.W > 2.6) { const n = max(1, round((pl.W - .4) / 3.5)), b = (pl.W - .4) / n; for (let k = 0; k < n; k++) for (let z = i.g + .95; z < 44; z += 3.62) { const u = .2 + (k + .5) * b; if (z > i.low - .1 && min(hoogste(i, pl, u - 1.1), hoogste(i, pl, u + 1.1)) > z + 2.5) vlak(M, pl, u - 1.05, u + 1.05, z, z + 1.95, .04, L.D2_RUIT, [84, 74, 70], { uv: 'one' }); } } // side below an arch: the same grid of windows
        if (i.W < 6 || far) return; const top = i.top > 45 ? 44.5 : i.top - 1.2, m = pl.W / 2;
        if (i.W > 14) for (const u of [.9, pl.W - 3.1]) vlak(M, pl, u, u + 2.2, i.g + 5, min(top, 37), .05, L.D2_GLAS, glasb, { uv: [.5, 4] });
        if (i.top <= 45) return; const r = min(6.2, m - .8), B = Array.from({ length: 9 }, (_, k) => [m + r * cos(PI * k / 8), 47.6 + r * .72 * sin(PI * k / 8)]);
        if (r > 2.4) M.poly(B.map(([u, z]) => pl.P(u, z, .08)), B.map(([u, z]) => [u / 6, z / 6]), L.D2_GLAS, [70, 84, 96], {});
        vlak(M, pl, m - 1.7, m + 1.7, 37, 44, .06, L.D2_GLAS, glasb, { uv: [.75, 1.75] }); doos(M, pl, 0, pl.W, 46.7, 47.2, .3, L.PLAIN, [204, 192, 172], { ends: false });
      } } });
  const c = [-761.6, 216.4], n = far ? 8 : 18, T = (z0, r0, z1, r1, l, k) => M.frustum(...c, z0, r0, z1, r1, n, l, k, { s: .4 }); // lantern (its lettering is left out)
  T(51.5, 5, 57.2, 5, L.LEAD, koper); T(57.2, 6, 59.2, 6, L.PLAIN, [216, 218, 212]); T(59.2, 5.6, 61, 3.6, L.LEAD, koper); T(61, 3.6, 61.9, .3, L.LEAD, koper); M.box(...c, 61.8, .06, .06, 5, L.PLAIN, [90, 94, 96], {});
  if (!far) for (let k = 0; k < 18; k++) { const a = k * PI / 9; M.box(c[0] + 5.06 * cos(a), c[1] + 5.06 * sin(a), 51.6, .09, .12, 5.5, L.PLAIN, dim(koper, .72), { rot: a, top: false }); }
}

/** Riva (2000): slim oval office tower with a slanting top, a skin of light louvres. */
function riva(M, api) {
  pand(M, api, { rand: false, dakK: [L.LEAD, [150, 156, 152]], gevel: (i) => ({ muur: [i.W > 3 ? L.D2_GLAS : L.D2_KANTOOR, i.W > 3 ? [150, 158, 154] : [172, 180, 170]] }) });
  if (api.far) return; const r = ccw(api.b.foot[0][0].map((v) => [v[0], v[1]]));
  r.forEach((a, k) => { const b = r[(k + 1) % r.length]; if (k % 2 || dist(a, b) < .3) return; const pl = plane(a, b), t = api.dsm(a[0] - pl.n[0] * 1.5, a[1] - pl.n[1] * 1.5); if (t > 30) doos(M, pl, -.06, .06, api.H(...a) + 4, min(t, 54), .3, L.PLAIN, [196, 202, 194], { top: false, bot: false }); });
}

/** Apartment tower at the pond (2014): light bands and piers in a strict grid. */
function pondtoren(M, api) {
  const wit = [218, 219, 214];
  pand(M, api, { rand: { op: .5, h: .4, uit: .15, col: wit }, dakK: [L.FLATROOF, [140, 142, 142]],
    gevel: (i) => ({ muur: [L.PLAIN, wit], h: 3.12, vak: 5.4, kroon: .6, raam: i.W < 2 ? null : (k, j, q) => ({ w: q.bw - .55, h: j || !i.ground ? 2.05 : 2.6, z: .72, uv: [round(q.bw / 1.8), 1], d: j < 9 ? .32 : .04, pc: [126, 134, 140], rc: [206, 207, 203] }) }) });
}

export default [
  { id: 'd2-paleis-van-justitie', naam: 'Paleis van Justitie', soort: 'gebouw', bag: '0796100000257152', build: justitie },
  { id: 'd2-banktoren', bag: '0796100000247523', build: banktoren },
  { id: 'd2-riva', naam: 'Riva', soort: 'gebouw', bag: '0796100000231385', build: riva },
  { id: 'd2-jheronimustoren', naam: 'Jheronimustoren', soort: 'gebouw', bag: '0796100000434078', build: pondtoren },
];
