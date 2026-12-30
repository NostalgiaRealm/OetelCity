// Noise barriers and guard rails of the roads. MEASURED: lines (BGT), height of the barriers (laser data). SEEN on photos: along the A2 high grey-brown walls that look like stacked stone (z -5190 .. -4480) and
// yellow-green screens (z -5900 .. -5190), a yellow screen on the edge of the A2 viaduct over the canal. INVENTED: the look of the other barriers, distance between the posts.
// What this module takes gets type 'getekend', so that the bake does not draw its plain wall there (the barriers of the railway belong to tools/modules/spoor.mjs).
import { L, WALL } from '../../src/world/format.js';

const LIJN = [], RAIL = [];
const STIJL = { steen: [[132, 124, 112], [120, 113, 103], [143, 134, 120]], geel: [[188, 186, 74], [166, 178, 78], [202, 190, 82]], beton: [[150, 148, 140], [142, 141, 134], [156, 152, 142]] }, GEELRAND = [[[2991.6, 657], [3016, 534]], [[3096, 553.5], [3071, 677]]]; // world x, z
function grond({ bgt }) {
  LIJN.length = RAIL.length = 0; for (const o of bgt('scheiding_lijn')) if (/geluidsscherm/.test(o.p.type)) { LIJN.push(...(o.lines ?? []).map((l) => ({ l, lv: o.level }))); o.p.type = 'getekend'; }
  for (const o of bgt('weginrichtingselement_lijn')) if (/geleideconstructie/.test(`${o.p.plus_type} ${o.p.type}`)) RAIL.push(...(o.lines ?? []).map((l) => ({ l, lv: o.level })));
}
/** Points every step metres along a line, only inside the tile; cb(a, b, direction, number). */
function stappen(l, stap, inside, cb) { let k = 0; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]); if (m < .2) continue; const n = Math.max(1, Math.round(m / stap)); for (let q = 0; q < n; q++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = f(q / n), r = f((q + 1) / n); k++; if (inside([(p[0] + r[0]) / 2, (p[1] + r[1]) / 2])) cb(p, r, Math.atan2(b[1] - a[1], b[0] - a[0]), k); } } }

function bouw(ctx) {
  const { OFF, H, at, niv, dsm, dtm, ch, inside, segs } = ctx; let n = 0, r = 0; const FAR = ctx.straatVer = [];
  const voet = (x, y, lv) => (lv > 0 ? niv.hoogte(x, y, 2) ?? niv.hoogte(x, y, 1) : null) ?? niv.hoogte(x, y, 0) ?? H(x, y);
  /** The deck beside a line that runs along its edge. */
  const dekbij = (x, y, h) => { for (const d of [0, .4, -.4, .9, -.9, 1.5, -1.5]) { const v = niv.hoogte(x - Math.sin(h) * d, y + Math.cos(h) * d, 1); if (v !== null) return v; } return null; };
  /** The register gives many barriers on a bridge level 0. With a deck along one side only, high above the street, such a piece stands on the edge of that deck. */
  const opDek = (a, b) => { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / m, ny = (b[0] - a[0]) / m, g = niv.hoogte(x, y, 0) ?? H(x, y), z = (d) => { const v = niv.hoogte(x + nx * d, y + ny * d, 1); return v !== null && v > g + 2.4; }; for (const d of [.5, 1, 1.5]) if (z(d) !== z(-d)) return true; return false; };
  /** All pieces of a line with the level they stand on: on the deck as they are, on the street with an opening for every road that crosses. */
  const plaats = (l, lv, stap, cb) => { if (lv > 0) return stappen(l, stap, inside, (a, b, h, k) => cb(a, b, h, k, lv)); stappen(l, stap, inside, (a, b, h, k) => { if (opDek(a, b)) { hoog++; cb(a, b, h, k, 1); } }); for (const q of niv.gated(l)) stappen(q, stap, inside, (a, b, h, k) => { if (!opDek(a, b)) cb(a, b, h, k, 0); }); }; let hoog = 0;
  for (const { l, lv: laag0 } of LIJN) {
    const hs = []; for (const p of l) for (let k = -2; k < 3; k++) { const o = at(p[0] + k * .5, p[1]); if (o >= 0) { const v = dsm.a[o] - dtm.a[o]; if (v > 1 && v < 9) hs.push(v); } } hs.sort((a, b) => a - b); const mh = hs.length > 3 ? Math.max(2, Math.min(6, hs[Math.floor(hs.length * .7)])) : 3;
    plaats(l, laag0, 4, (a, b, h, k, lv) => {
      const X = (a[0] + b[0]) / 2 + OFF.x, Z = -((a[1] + b[1]) / 2 + OFF.y), langsA2 = X > -400 && X < 900 && Z < -4400 && Z > -7000, st = langsA2 && Z > -5190 ? 'steen' : langsA2 && Z > -5920 ? 'geel' : 'beton', kl = STIJL[st][(k * 7 + (Math.round(X) & 3)) % 3], za = (lv > 0 ? dekbij(a[0], a[1], h) : null) ?? voet(a[0], a[1], lv), zb = (lv > 0 ? dekbij(b[0], b[1], h) : null) ?? voet(b[0], b[1], lv); if (Math.abs(za - zb) > 1.5) return;
      const m = ch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).mesh, d = st === 'steen' ? .28 : .09, nx = -Math.sin(h) * d, ny = Math.cos(h) * d, w = Math.hypot(b[0] - a[0], b[1] - a[1]), hh = st === 'geel' ? Math.max(3, mh) : mh, laag = st === 'steen' ? L.STONE ?? L.CONCRETE : L.CONCRETE, lean = st === 'steen' ? .45 : 0; n++;
      for (const s of [1, -1]) { const p = s > 0 ? [b, a, za, zb] : [a, b, zb, za], [q, t] = p, zq = q === a ? za : zb, zt = t === a ? za : zb, tx = lean ? nx * lean : nx, ty = lean ? ny * lean : ny; const rows = st === 'beton' ? 1 : st === 'geel' ? 2 : 1; for (let i = 0; i < rows; i++) { const f0 = i / rows, f1 = (i + 1) / rows, c = i ? STIJL[st][(k + i) % 3] : kl, e = (f) => [nx + (tx - nx) * f, ny + (ty - ny) * f], [e0, e1] = [e(f0), e(f1)]; m.poly([[q[0] + s * e0[0], q[1] + s * e0[1], zq - .3 * (1 - f0) + hh * f0], [t[0] + s * e0[0], t[1] + s * e0[1], zt - .3 * (1 - f0) + hh * f0], [t[0] + s * e1[0], t[1] + s * e1[1], zt + hh * f1], [q[0] + s * e1[0], q[1] + s * e1[1], zq + hh * f1]], [[0, 0], [w * .5, 0], [w * .5, hh * .5 / rows], [0, hh * .5 / rows]], laag, c); } }
      const tx = lean ? nx * lean : nx, ty = lean ? ny * lean : ny; m.poly([[a[0] - tx, a[1] - ty, za + hh], [b[0] - tx, b[1] - ty, zb + hh], [b[0] + tx, b[1] + ty, zb + hh], [a[0] + tx, a[1] + ty, za + hh]], [[0, 0], [1, 0], [1, .2], [0, .2]], L.CONCRETE, kl.map((v) => Math.min(255, v + 14)));
      if (st !== 'steen') m.box(a[0], a[1], za - .2, .09, .13, hh + .3, L.CONCRETE, st === 'geel' ? [92, 100, 96] : [118, 118, 114], { rot: h }); segs.push(lv > 0 ? { a, b, k: WALL.FENCE, lo: Math.min(za, zb) - .5, hi: Math.max(za, zb) + hh } : { a, b, k: WALL.FENCE }); FAR.push([a, b, za, zb, hh, kl]);
    });
  }
  for (const [p, q] of GEELRAND) { const a = [p[0] - OFF.x, -p[1] - OFF.y], b = [q[0] - OFF.x, -q[1] - OFF.y]; stappen([a, b], 3, inside, (c, d, h) => { const za = dekbij(c[0], c[1], h), zb = dekbij(d[0], d[1], h); if (za === null || zb === null) return; const m = ch((c[0] + d[0]) / 2, (c[1] + d[1]) / 2).mesh, u = [[0, 0], [1.5, 0], [1.5, .5], [0, .5]]; m.poly([[...c, za - .7], [...d, zb - .7], [...d, zb + 1.15], [...c, za + 1.15]], u, L.CONCRETE, [214, 184, 44], { two: true }); n++; }); }
  // guard rail: a folded steel beam on posts, on both sides of the post where the line runs between two roads
  for (const { l, lv: laag0 } of RAIL) plaats(l, laag0, 4, (a, b, h, k, lv) => {
    const za = (lv > 0 ? dekbij(a[0], a[1], h) : null) ?? voet(a[0], a[1], lv), zb = (lv > 0 ? dekbij(b[0], b[1], h) : null) ?? voet(b[0], b[1], lv); if (Math.abs(za - zb) > 1.2) return; const m = ch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).mesh, nx = -Math.sin(h), ny = Math.cos(h), kl = [170, 174, 175], w = Math.hypot(b[0] - a[0], b[1] - a[1]); r++;
    const P = (p, z, e, y) => [p[0] + nx * e, p[1] + ny * e, z + y]; for (const s of [1, -1]) { const [p, q, zp, zq] = s > 0 ? [b, a, zb, za] : [a, b, za, zb]; for (const [e0, y0, e1, y1, f] of [[.05, .43, .09, .5, .8], [.09, .5, .04, .59, 1], [.04, .59, .09, .68, .8], [.09, .68, .05, .75, 1]]) m.poly([P(p, zp, s * e0, y0), P(q, zq, s * e0, y0), P(q, zq, s * e1, y1), P(p, zp, s * e1, y1)], [[0, 0], [w, 0], [w, .1], [0, .1]], L.PLAIN, kl.map((v) => Math.round(v * f))); }
    m.box(a[0], a[1], za - .1, .03, .05, .8, L.PLAIN, [140, 144, 146], { rot: h, top: false }); segs.push(lv > 0 ? { a, b, k: WALL.FENCE, lo: Math.min(za, zb) - .5, hi: Math.max(za, zb) + 1 } : { a, b, k: WALL.FENCE });
  });
  return `${n} panels of noise barrier, ${r} pieces of guard rail, ${hoog} moved up to the deck they stand on`;
}
function ver({ straatVer, farAt }) { for (let i = 0; i < (straatVer?.length ?? 0); i += 2) { const p = straatVer[i], q = straatVer[i + 1], naast = q && Math.hypot(p[1][0] - q[0][0], p[1][1] - q[0][1]) < .1, a = p[0], b = naast ? q[1] : p[1]; farAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).poly([[...a, p[2]], [...b, naast ? q[3] : p[3]], [...b, (naast ? q[3] : p[3]) + p[4]], [...a, p[2] + p[4]]], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, p[5], { two: true }); if (q && !naast) i--; } }
export default { naam: 'straat-schermen', volgorde: 60, grond, bouw, ver };
