// Tools for the landmarks of district D8 (Rosmalen, Maliskamp, Kruisstraat, Coudewater). No landmarks in this file.
// The walls-with-openings toolkit is that of district D4; added here: a listed building on its measured 3DBAG shape with openings described per FRONT (so that it does not matter in how
// many pieces the 3D model cuts a wall), chimneys, wall anchors, shutters, lanterns on a ridge and a railing.
// All coordinates are WORLD metres: x east, y NORTH, z height NAP; walls run from a to b with the outside on the right.
import { L, plane, ring, flat, slab, wall, shell, run, roof, ngon, cone, prism, kolom, voet } from './d4-kit.mjs';
export * from './d4-kit.mjs';
const { hypot, min, max, abs, PI, cos, sin } = Math;

export const WIT = [236, 234, 226], ZWART = [44, 46, 48], GROEN = [38, 66, 50], STEEN = [198, 190, 172], LEI = [92, 96, 104], RIETK = [134, 118, 92];

/** n equal openings spread over W, centre to centre; m = margin at both ends. */
export const rij = (n, W, o, m = 0) => Array.from({ length: n }, (_, i) => ({ ...o, u: m + (W - 2 * m) * (i + .5) / n }));
/** Openings at the given places. */
export const op = (us, o) => us.map((u) => ({ ...o, u }));

/**
 * Listed building on its measured shape.
 * muur, dak: [layer, colour]; muren(n, face, top, low) / daken(n, face, top, low) may give another material (null = leave out).
 * gevels: [{ a, b, z0?, o: [openings, z above the ground], na(pl, W, g) }]: a front as a line on the outline; an opening is cut in the piece of wall that holds it.
 * los: true for a face whose openings may also lie above a lower roof.
 */
export function pand(M, api, { muur, dak, muren, daken, gevels = [], b = api.b, marge = .7 }) {
  const G = gevels.map((q) => ({ ...q, vl: [], pl: plane(q.a, q.b), g: q.z0 ?? min(api.H(...q.a), api.H(...q.b)) })), klaar = new Set();
  shell(M, api, { b, walls: (n, f, top, low) => { const s = muren?.(n, f, top, low); return s === null ? null : [...(s ?? muur).slice(0, 2), true]; }, roofs: (n, f, top, low) => { const s = daken?.(n, f, top, low); return s === null ? null : s ?? dak; },
    holes: (i) => {
      const out = []; for (const [j, q] of G.entries()) {
        const { pl } = q; if (i.n[0] * pl.n[0] + i.n[1] * pl.n[1] < .96 * hypot(i.n[0], i.n[1])) continue;
        const rel = [(i.A[0] - pl.a[0]), (i.A[1] - pl.a[1])], off = rel[0] * pl.n[0] + rel[1] * pl.n[1], u0 = rel[0] * pl.t[0] + rel[1] * pl.t[1]; if (abs(off) > marge) continue;
        q.vl.push({ off, r: i.f.rings[0].map((p) => [(p[0] - pl.a[0]) * pl.t[0] + (p[1] - pl.a[1]) * pl.t[1], p[2]]) });
        for (const [k, h] of (q.o ?? []).entries()) { const u = h.u - u0, z = q.g + h.z, key = `${j}:${k}`; if (klaar.has(key) || u - h.w / 2 < .04 || u + h.w / 2 > i.W - .04 || z + h.h > i.top - .02 || z < i.cut - .4) continue;
          const R = i.f.rings[0], bin = [[u - h.w / 2, z + h.h], [u + h.w / 2, z + h.h]].every(([uu, zz]) => binnenVlak(R, i, uu, zz)); if (!bin) continue; klaar.add(key); out.push({ sill: undefined, ...h, u, z }); }
      } return out; } });
  // an opening that lies over a seam between two pieces of the measured wall is laid on the wall instead of cut
  for (const [j, q] of G.entries()) for (const [k, h] of (q.o ?? []).entries()) { if (klaar.has(`${j}:${k}`)) continue; let off = -9; const z = q.g + h.z, vol = [-1, 0, 1].every((s) => [.04, .5, .98].every((t) => { const u = h.u + s * (h.w / 2 - .03), zz = z + h.h * t; return q.vl.some((v) => { const vb = min(...v.r.map((p) => p[1])); if (!inVlak(v.r, u, vb < q.g + .8 ? max(zz, vb + .02) : zz)) return false; off = max(off, v.off); return true; }); })); if (!vol) continue; klaar.add(`${j}:${k}`); flat(M, q.pl, ring({ ...h, z }), off + .03, h.p ?? L.WIN_ONE, h.pc ?? WIT, { uv: h.uv ?? 'one' }); }
  if (!api.far) for (const [j, q] of G.entries()) q.na?.(q.pl, q.pl.W, q.g, (k) => klaar.has(`${j}:${k}`));
}
const inVlak = (P, u, z) => { let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && u < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c = !c; return c; };
const binnenVlak = (R, i, u, z) => { const l = hypot(i.B[0] - i.A[0], i.B[1] - i.A[1]), t = [(i.B[0] - i.A[0]) / l, (i.B[1] - i.A[1]) / l], P = R.map((p) => [(p[0] - i.A[0]) * t[0] + (p[1] - i.A[1]) * t[1], p[2]]); let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && u < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) c = !c; return c; };

/** Chimney of brick with a slightly wider top. */
export function schoorsteen(M, x, y, z0, z1, hx = .45, hy = .32, rot = 0, col = [150, 100, 78], layer = L.BRICK) { M.box(x, y, z0, hx, hy, z1 - z0 - .3, layer, col, { rot, top: false }); M.box(x, y, z1 - .3, hx + .07, hy + .07, .3, layer, col.map((v) => v * .86), { rot, tl: L.PLAIN, tc: [70, 66, 62] }); }
/** Pair of shutters beside a window: h as an opening with z above g. */
export function luiken(M, pl, g, h, col, { w = h.w / 2, layer = L.PLAIN, d = .06 } = {}) { for (const s of [-1, 1]) { const u = h.u + s * (h.w / 2 + w / 2 + .03); slab(M, pl, u - w / 2, u + w / 2, g + h.z, g + h.z + h.h, d, col, layer, { nobot: true }); } }
/** Red and white (or other) diamond shutters: two triangles in a second colour. */
export function zandlopers(M, pl, g, h, c1, c2, { w = h.w / 2 } = {}) { luiken(M, pl, g, h, c1, { w }); for (const s of [-1, 1]) { const u = h.u + s * (h.w / 2 + w / 2 + .03), z = g + h.z, a = u - w / 2 + .05, b = u + w / 2 - .05, m = z + h.h / 2; flat(M, pl, [[a, z + .06], [b, z + .06], [u, m]], .075, L.PLAIN, c2); flat(M, pl, [[u, m], [b, z + h.h - .06], [a, z + h.h - .06]], .075, L.PLAIN, c2); } }
/** Wall anchors: small dark irons at the given places. */
export function ankers(M, pl, us, z, col = [40, 40, 42]) { for (const u of us) slab(M, pl, u - .035, u + .035, z - .32, z + .32, .04, col, L.PLAIN, { nobot: true }); }
/** Plinth along a front. */
export const plint = (M, pl, g, h, col, { u0 = 0, u1 = pl.W, d = .05, layer = L.PLAIN } = {}) => slab(M, pl, u0, u1, g - .4, g + h, d, col, layer, { nobot: true });
/** Cornice or gutter board. */
export const lijst = (M, pl, z, h, d, col, { u0 = 0, u1 = pl.W } = {}) => { slab(M, pl, u0 - d, u1 + d, z - h * .4, z, d, col); slab(M, pl, u0 - d * .5, u1 + d * .5, z - h, z - h * .4, d * .5, col, L.PLAIN, { notop: true }); };
/** Open lantern on a ridge: base, posts, small cornice, pointed or curved cap with ball. */
export function lantaarn(M, x, y, z, { r = 1, h = 2.2, voet = .8, top = 2, col = WIT, cap = LEI, n = 8, rot = PI / 8, layer = L.LEAD, spits = 1.2 } = {}) {
  prism(M, ngon(x, y, r * 1.08, n, rot), z - .6, z + voet, layer, col, { cap: L.PLAIN, cc: col }); const p = ngon(x, y, r * .86, n, rot); for (const q of p) kolom(M, q[0], q[1], z + voet, z + voet + h, r * .12, col, { n: 4, rot });
  M.frustum(x, y, z + voet, r * .3, z + voet + h, r * .3, 6, L.PLAIN, [96, 92, 84]); // the bell in the shade
  M.frustum(x, y, z + voet + h, r * .9, z + voet + h + .28, r * 1.18, n, L.PLAIN, col, { rot, cap: true }); M.poly(ngon(x, y, r * .95, n, rot).reverse().map((q) => [...q, z + voet + h]), p.map(() => [0, 0]), L.PLAIN, col, { shade: .55 });
  M.frustum(x, y, z + voet + h + .28, r * 1.12, z + voet + h + .28 + top * .45, r * .62, n, L.LEAD, cap, { rot }); M.frustum(x, y, z + voet + h + .28 + top * .45, r * .62, z + voet + h + .28 + top, .05, n, L.LEAD, cap, { rot }); const e = z + voet + h + .28 + top; M.box(x, y, e - .1, .035, .035, spits, L.PLAIN, [90, 92, 90], { top: false }); M.box(x, y, e + spits * .55, .3, .03, .05, L.PLAIN, [90, 92, 90], { rot: .6 });
}
/** Straight tapering post between two 3D points, square. */
export function balk(M, p, q, r, col, layer = L.PLAIN, r1 = r) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d), t = d.map((v) => v / l), s0 = abs(t[2]) > .97 ? [1, 0, 0] : [t[1], -t[0], 0], sl = hypot(...s0), s = s0.map((v) => v / sl), u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
  const c = (m, rr) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => m.map((v, k) => v + s[k] * a * rr + u[k] * b * rr)), A = c(p, r), B = c(q, r1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; M.poly([A[j], A[i], B[i], B[j]], [[0, 0], [r, 0], [r, l / 2], [0, l / 2]], layer, col, { shade: i & 1 ? .88 : 1 }); }
}
/** Height of the measured roof at a place (world), -99 where there is none. */
export function dakhoogte(b, x, y) { let h = -99; for (const f of b.f22) { if (!f.roof) continue; const r = f.rings[0]; let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; if (!c) continue; let n = [0, 0, 0]; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); } if (abs(n[2]) < 1e-6) continue; h = max(h, r[0][2] - (n[0] * (x - r[0][0]) + n[1] * (y - r[0][1])) / n[2]); } return h; }
/** Roof line along a front: [[u, z], ...], only the points where it bends. */
export function daklijn(b, pl, d = -.3, n = 48) { const l = Array.from({ length: n + 1 }, (_, i) => { const u = .06 + (pl.W - .12) * i / n, p = pl.P(u, 0, d); return [u, dakhoogte(b, p[0], p[1])]; }).filter((p) => p[1] > -50), dp = (a) => { if (a.length < 3) return a; const [p, q] = [a[0], a.at(-1)]; let m = 0, k = 0; a.forEach((r, i) => { const z = p[1] + (q[1] - p[1]) * (r[0] - p[0]) / (q[0] - p[0] || 1), e = abs(r[1] - z); if (e > m) { m = e; k = i; } }); return m < .16 ? [p, q] : [...dp(a.slice(0, k + 1)), ...dp(a.slice(k)).slice(1)]; }; return dp(l); }
/** Band over a whole front, only where the measured building is higher than the band (a front can have a lower part). */
export function strook(M, api, pl, W, z0, z1, d, col, layer = L.PLAIN) {
  const n = max(2, Math.ceil(W / .5)); let s = -1; for (let i = 0; i <= n; i++) { let o = false; if (i < n) { const p = pl.P(W * (i + .5) / n, 0, -.25); o = dakhoogte(api.b, p[0], p[1]) > z1 - .2; } if (o && s < 0) s = i; if (!o && s >= 0) { slab(M, pl, W * s / n, W * i / n, z0, z1, d, col, layer); s = -1; } }
}
/** Overhanging roof edge with a coloured verge board on a gable: pts [u, z] from eave over the ridge to the other eave. */
export function windveer(M, pl, pts, d, col, dak, { h = .26, props = false } = {}) {
  const R = [[0, 0]]; pts.forEach((p, i) => { if (i && p[0] - pts[i - 1][0] < .15 && abs(p[1] - pts[i - 1][1]) > .3) R.push([i, i]); else R.at(-1)[1] = i; }); const los = R.length > 1 ? R.filter(([p, q]) => pts[q][0] - pts[p][0] < 1) : []; // beside a step in the roof line no loose bit of board
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; if (b[0] - a[0] < .15 || los.some(([p, q]) => i >= p && i < q)) continue; const P = (p, k, z = 0) => pl.P(p[0], p[1] + z, k), q = [[0, 0], [2, 0], [2, .3], [0, .3]]; roof(M, [P(a, d, .1), P(b, d, .1), P(b, -.05, .1), P(a, -.05, .1)], ...dak); M.poly([P(a, -.05), P(b, -.05), P(b, d), P(a, d)], q, L.PLAIN, col, { shade: .7 }); M.poly([P(a, d, -h), P(b, d, -h), P(b, d, .12), P(a, d, .12)], q, L.PLAIN, col); if (d > .15) M.poly([P(b, d - .05, -h), P(a, d - .05, -h), P(a, d - .05, .08), P(b, d - .05, .08)], q, L.PLAIN, col, { shade: .8 }); }
  if (props) { const p = pts[0], q = pts.at(-1); for (const s of [.18, .82]) { const u = p[0] + (q[0] - p[0]) * s, k = pts.findIndex((t) => t[0] > u), a = pts[k - 1], b = pts[k], z = a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); balk(M, pl.P(u, z - 1, .02), pl.P(u, z - .2, d - .04), .045, col); } }
}
/** Awning: slope from the wall at z over d metres, h down, with a valance; two colours give stripes, rond = quarter-round hood. */
export function markies(M, pl, u0, u1, z, d, h, cols, { rond = false } = {}) {
  const n = cols.length > 1 ? max(3, Math.round((u1 - u0) / .24)) : 1, pr = rond ? [[0, 0], [.5, .06], [.85, .4], [1, 1]] : [[0, 0], [1, 1]], S = (i) => u0 + (u1 - u0) * i / n, q = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < n; i++) { const c = cols[i % cols.length]; for (let k = 0; k + 1 < pr.length; k++) { const [a, b] = [pr[k], pr[k + 1]]; M.poly([pl.P(S(i), z - b[1] * h, b[0] * d), pl.P(S(i + 1), z - b[1] * h, b[0] * d), pl.P(S(i + 1), z - a[1] * h, a[0] * d + .02), pl.P(S(i), z - a[1] * h, a[0] * d + .02)], q, L.PLAIN, c, { two: true }); } M.poly([pl.P(S(i), z - h - .22, d), pl.P(S(i + 1), z - h - .22, d), pl.P(S(i + 1), z - h, d), pl.P(S(i), z - h, d)], q, L.PLAIN, c, { two: true, shade: .94 }); }
  for (const u of [u0, u1]) { const r = [...pr.map(([a, b]) => pl.P(u, z - b * h, a * d)), pl.P(u, z - h, 0)]; for (let k = 1; k + 1 < r.length; k++) M.poly([r[0], r[k], r[k + 1]], q.slice(0, 3), L.PLAIN, cols[0], { two: true, shade: .9 }); }
}
/**
 * Old house, farm or villa by itself: on every side of the measured outline windows in bays, a door in the front, attic windows in the gables, and as asked shutters, cornice, verge boards and chimneys.
 * voor = compass direction in degrees that the front faces; woon/langs = length of the house part of a farm; openings that do not fit under the measured roof line are left out by pand().
 */
export function oudhuis(M, api, { muur, dak, daken, muren, voor = 180, bay = 2.6, z = [.85, 4], h = [1.85, 1.55], w = 1.1, raam = {}, deur = {}, luik, luiklaag = L.PLAIN, zand, kroon, veer, veerd = .28, plintcol, band, schoorsteenkleur, zolder = true, na, grens = 1.9, ramen = () => true, woon, langs = false } = {}) {
  const b = api.b, g = b.ground, r = voet(b, .3), E = r.map((a, i) => { const q = r[(i + 1) % r.length], pl = plane(a, q); return { a, b: q, pl, W: pl.W, dir: (Math.atan2(pl.n[0], pl.n[1]) * 180 / PI + 360) % 360 }; }), dd = (e) => abs(((e.dir - voor) % 360 + 540) % 360 - 180), F = E.filter((e) => dd(e) < 40).sort((p, q) => q.W - p.W)[0] ?? [...E].sort((p, q) => q.W - p.W)[0];
  // farm: woon metres of house behind the front gable (langs: from the left end of a long front), the rest is stable with small windows
  const ri = langs ? [(F.b[0] - F.a[0]) / F.W, (F.b[1] - F.a[1]) / F.W] : [-F.pl.n[0], -F.pl.n[1]], stal = (e, u) => { if (!woon) return false; const q = e.pl.P(u, 0, 0); return (q[0] - F.a[0]) * ri[0] + (q[1] - F.a[1]) * ri[1] > woon; };
  const base = { p: L.R2_ROEDEN, pc: WIT, d: .13, rc: muur[1], ...raam }, D = { w: 1.15, h: 2.35, z: .05, p: L.D_KLASSIEK, pc: [52, 74, 60], d: .2, rc: muur[1], ...deur };
  const gevels = E.filter((e) => e.W > grens && ramen(e)).map((e) => {
    const n = max(1, Math.floor((e.W - .5) / bay)), us = Array.from({ length: n }, (_, i) => e.W * (i + .5) / n), hb = us.map((u, i) => i).filter((i) => !stal(e, us[i])), k = e === F ? hb[hb.length >> 1] : -1, o = [];
    us.forEach((u, i) => { if (stal(e, u)) { o.push(e.W > 14 && i % 4 === 1 ? { ...base, u, z: .05, w: 1.15, h: 2.05, p: L.STALDEUR, pc: [54, 62, 56], deur: true } : { ...base, u, z: z[0] + .5, w: .74, h: .66, p: L.R2_ROEDEN }); return; } o.push(i === k ? { ...D, u, deur: true } : { ...base, u, z: z[0], w, h: h[0] }); if (z[1]) o.push({ ...base, u, z: z[1], w, h: h[1] }); });
    const l = daklijn(b, e.pl), zt = max(-99, ...l.map((p) => p[1])), hoog = l.filter((p) => p[1] > zt - .35), top = l.length ? [(hoog[0][0] + hoog.at(-1)[0]) / 2, zt] : [0, 0], laag = l.length ? min(l[0][1], l.at(-1)[1]) : 0, gable = top[1] - laag > 1.6 && top[0] > .8 && top[0] < e.W - .8; if (gable && zolder) for (const s of [-.75, .75]) o.push({ ...base, u: top[0] + s, z: laag - g + .35, w: .8, h: 1.15 });
    return { a: e.a, b: e.b, z0: g, o, na: (pl, W, gg, ok) => {
      o.forEach((q, i) => { if (!ok(i) || q.deur || q.w < .9) return; if (luik) zand ? zandlopers(M, pl, gg, q, luik, zand) : luiken(M, pl, gg, q, luik, { layer: luiklaag }); slab(M, pl, q.u - q.w / 2 - .08, q.u + q.w / 2 + .08, gg + q.z - .1, gg + q.z, .09, [170, 166, 158]); });
      if (plintcol) plint(M, pl, gg, .45, plintcol); if (band) for (const zz of band.z) strook(M, api, pl, W, gg + zz, gg + zz + (band.h ?? .16), .03, band.col); if (veer && gable) windveer(M, pl, l, veerd, veer, daken ? dak : dak); else if (kroon && !gable) { const e = Array.from({ length: 9 }, (_, i) => { const p = pl.P(W * (i + 1) / 10, 0, -.06); return dakhoogte(b, p[0], p[1]); }).filter((z) => z > -50).sort((p, q) => p - q); if (e.length > 5 && e[7 - (9 - e.length)] - e[1] < .4) lijst(M, pl, e[e.length >> 1] + .04, .4, .24, kroon); } if (e === F) na?.(pl, W, gg, ok); } }; });
  pand(M, api, { muur, dak, daken, muren, gevels }); if (api.far || !schoorsteenkleur) return;
  // chimneys on the highest ridge ends
  let best = null; for (const f of b.f22) if (f.roof) for (let i = 0; i < f.rings[0].length; i++) { const p = f.rings[0][i], q = f.rings[0][(i + 1) % f.rings[0].length], l = hypot(q[0] - p[0], q[1] - p[1]); const z = (p[2] + q[2]) / 2 + min(l, 8) * .05; if (abs(p[2] - q[2]) < .6 && l > 1.5 && (!best || z > best.s)) best = { s: z, p, q, l }; } if (best) for (const t of best.l > 5 ? [.12, .88] : [.5]) schoorsteen(M, best.p[0] + (best.q[0] - best.p[0]) * t, best.p[1] + (best.q[1] - best.p[1]) * t, best.p[2] - .5, best.p[2] + 1.1, .42, .3, Math.atan2(best.q[1] - best.p[1], best.q[0] - best.p[0]), schoorsteenkleur, L.STEEN);
}
export const max2 = max, cs = (a) => [cos(a), sin(a)]; void run; void roof; void wall;
