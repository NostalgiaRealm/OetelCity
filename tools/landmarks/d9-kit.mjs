// Toolkit of district D9 (Engelen, De Haverleij, Bokhoven): the wall and roof helpers of d7-kit.mjs plus a dresser for the castles of De Haverleij. The dresser takes the measured faces of
// the 3D model of every house, knows which side looks out over the land and which into the court, and lets the castle say what is in the wall. No landmarks in this file.
import earcut, { flatten } from 'earcut';
import { OFF } from '../config.mjs';
import { at } from '../lib/ground.mjs';
import { L, normal, PI, sin, cos, hypot, min, max, abs, round, floor, plane, wall, flat, los, slab, roof, balk, bar } from './d7-kit.mjs';
import { OPEN } from './d9-open.mjs';
export * from './d7-kit.mjs';
export { OFF };
export const N0 = [[0, 0], [0, 0], [0, 0], [0, 0]], P = (s) => s.length > 6 ? s : '0796100000' + s;
/** Number between 0 and 1 that belongs to a place (the same in every tile). */
export const kans = (x, y, s = 0) => { const v = sin(round(x * 2) * 12.9898 + round(y * 2) * 78.233 + s * 37.719) * 43758.5453; return v - floor(v); };
export const ids = (s) => s.trim().split(/\s+/);
const RV = [L.PLAIN, [210, 206, 198]];

/** A row of openings in wall i with the sill at height z (m NAP). o: w, h, stap (distance), n, rand (free edge), p, pc and everything d7-kit's wall() knows. Nothing when it does not fit. */
export function rij(i, z, o) {
  const { w, h, stap = 3, rand = .35, boven = .25, n: N, sla, ...m } = o; if (z < i.vrij + .12 || z + h > i.top - boven || i.W < w + rand * 1.4) return [];
  const n = N ?? max(1, floor((i.W - 2 * rand - w) / stap) + 1), q = i.W / n; if (q < w + .12) return [];
  return Array.from({ length: n }, (_, j) => ({ u: (j + .5) * q, z, w, h, j, n, ...m })).filter((v) => !sla?.(v.j, n, i));
}
/** Column of openings one above the other: us = positions, zs = [[z above the floor, h, more], ...]. */
export const kolom = (i, us, w, zs, o = {}) => us.flatMap((u) => u < w / 2 + .12 || u > i.W - w / 2 - .12 ? [] : zs.flatMap(([z, h, m]) => i.vl + z < i.vrij + .05 || i.vl + z + h > i.top - .2 ? [] : [{ u, z: i.vl + z, w, h, ...o, ...m }]));

/** Part of an outline [[u, z], ...] between two heights. */
export function knipZ(p, lo, hi) { for (const [g, s] of [[lo, 1], [hi, -1]]) { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], da = (a[1] - g) * s, db = (b[1] - g) * s; if (da >= 0) o.push(a); if (da * db < 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, g]); } }); p = o; if (p.length < 3) return []; } return p; }
const binnen = (r, [x, y]) => { if (!r) return true; let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** Height of the passage ceiling in the model: mostly 2.4 m above the foot, in some houses 2.0 m. */
function poortHoogte(b, doorgang) { const p = b.ground + 2.4; if (!doorgang) return p; const q = b.f22.filter((f) => !f.roof && normal(f.rings[0])[2] < -.9).map((f) => f.rings[0][0][2]).filter((z) => z > b.ground + 1.6 && z < b.ground + 3.2).sort((x, y) => x - y); return !q.length || q.some((z) => abs(z - p) < .2) ? p : q[q.length >> 1]; }
/** Measured walls and roofs of building api.b in the materials of castle S.
 *  S.muur(i, f) => [layer, colour] or null; S.gat(i) => openings; S.na(M, pl, i, api) extra parts; S.dak(n, i) => [layer, colour] or null; S.soffiet = [layer, colour]; S.poort = height of a passage (the model always has 2.4 m);
 *  S.knip(i, poly) = other outline for a wall (or [] to leave it out);
 *  S.banden(i) = [[up to height z, layer, colour], ...] other materials low in the wall; S.rand = { h, d, col } coping; S.plafond(b) cuts everything off above a height; S.c = [x, y] middle of the castle; S.as(b) = direction from the court outwards. */
export function mantel(M, api, S) {
  const { b, far } = api, k = api.bs.findIndex((q) => q.id === b.id), vl = S.vloer?.(b) ?? b.ground, doorgang = OPEN[b.id.slice(-6)], poort = poortHoogte(b, doorgang), hoog = S.poort?.(b) ?? (doorgang ? 2.4 : 0), plaf = S.plafond?.(b) ?? 1e9;
  const hid = (x, y) => { const o = at(x - OFF.x, y - OFF.y); return o < 0 || api.roof.id[o] < 0 || api.roof.id[o] === k ? -1e3 : api.roof.h[o]; };
  let as = S.as?.(b); if (!as) { const r = [b.x - S.c[0], b.y - S.c[1]], R = hypot(...r) || 1; let best = -9; for (const f of b.f22) { if (f.roof || !f.edge) continue; const n = normal(f.rings[0]); if (n[3] < 6 || abs(n[2]) > .3) continue; const d = (n[0] * r[0] + n[1] * r[1]) / R * min(1, .5 + n[3] / 60); if (d > best) { best = d; as = [n[0], n[1]]; } } as ??= [r[0] / R, r[1] / R]; }
  // a passage must leave 2.7 m above the street in it, which can lie higher than the foot of the building
  const straat = doorgang && !S.laag?.(b) ? doorgang.flat().map((p) => api.H(p[0], p[1])).sort((p, q) => p - q) : [], boven = max(b.ground + hoog, straat.length ? min(straat[floor(straat.length * .7)] + 2.7, b.ground + 6.2) : -99);
  const buurOpen = S.naast && !far ? S.ids.filter((k) => k.slice(-6) !== b.id.slice(-6) && OPEN[k.slice(-6)]).flatMap((k) => OPEN[k.slice(-6)]) : []; // S.naast = { z, layer, col }: walls beside a neighbour's passage, drawn up to z
  const zz = (z, hangt) => { if (hoog && (abs(z - poort) < .2 || (hangt && z < boven))) z = boven; return min(z, plaf); };
  // inner walls of the model end 0.2 to 1.1 m above the model's own 2.4 m: inside a passage they would hang below the raised ceiling
  const inPoort = (R, n) => { const lo = min(...R.map((p) => p[2])), l = hypot(n[0], n[1]) || 1; if (lo < b.ground + 1.6 || lo > boven) return false; const v = R.filter((p) => p[2] < lo + .3), m = [0, 1].map((j) => v.reduce((q, p) => q + p[j], 0) / v.length); return doorgang.some((r) => [.3, -.3].some((d) => binnen(r, [m[0] + n[0] / l * d, m[1] + n[1] / l * d]))); };
  for (const f of far ? b.f12 : b.f22) {
    const R0 = f.rings[0], n = normal(R0); if (n[3] < (far ? 2 : .05)) continue; const hangt = !!doorgang && !f.roof && abs(n[2]) <= .3 && inPoort(R0, n), rings = f.rings.map((r) => r.map((p) => [p[0], p[1], zz(p[2], hangt)])), R = rings[0], top = max(...R.map((p) => p[2])), low = min(...R.map((p) => p[2]));
    if (f.roof || abs(n[2]) > .3) {
      const plafond = !f.roof && n[2] < 0, s = plafond ? S.soffiet ?? RV : S.dak(n, { top, low, b, vl, opp: n[3] }); if (!s || (f.roof && low > plaf - .01)) continue; if (f.roof && R.every((p) => p[2] < api.H(p[0], p[1]) + 1)) continue;
      if (rings.length === 1) roof(M, R, s[0], s[1], plafond ? .72 : 1); else { const v = rings.flat(), g = flatten(rings), t = earcut(g.vertices, g.holes, 3); for (let i = 0; i < t.length; i += 3) { const q = [v[t[i]], v[t[i + 1]], v[t[i + 2]]]; roof(M, (normal(q)[2] < 0) !== plafond ? q.reverse() : q, s[0], s[1], plafond ? .72 : 1); } } continue;
    }
    if (top - low < .05) continue; const l = hypot(n[0], n[1]), t = [-n[1] / l, n[0] / l], us = R.map((p) => p[0] * t[0] + p[1] * t[1]), u0 = min(...us), W = max(...us) - u0; if (W < .04) continue;
    const c = R[0][0] * n[0] / l + R[0][1] * n[1] / l, A = [u0 * t[0] + c * n[0] / l, u0 * t[1] + c * n[1] / l], B = [A[0] + t[0] * W, A[1] + t[1] * W], Q = (u) => [A[0] + t[0] * u + n[0] / l * .7, A[1] + t[1] * u + n[1] / l * .7];
    let vrij = low; if (f.edge) { let lo = 1e9; const m = max(2, min(8, floor(W / 1.5) + 1)); for (let i = 0; i < m; i++) lo = min(lo, hid(...Q(W * (i + .5) / m))); if (lo >= top - .35 || lo > low + .8) { // hidden behind the neighbour, unless the neighbour has a passage there: then the part below its ceiling is seen
        const N = max(4, floor(W / .4)), vrije = []; if (buurOpen.length) for (let k = 0; k < N; k++) { const q = Q(W * (k + .5) / N); if (buurOpen.some((r) => binnen(r, q))) vrije.push(k); }
        if (vrije.length) { const wissel = (v) => v.map(([x, y]) => [y, x]), q = wissel(knipZ(wissel(knipZ(R.map((p, j) => [us[j] - u0, p[2] < low + .06 ? low - .5 : p[2]]), -99, S.naast.z)), W * vrije[0] / N, W * (vrije.at(-1) + 1) / N)); if (q.length > 2) wall(M, A, B, 0, 0, { poly: q, layer: S.naast.layer, col: S.naast.col }); }
        if (lo >= top - .35) continue; vrij = lo; } }
    const g = min(api.H(...Q(0)), api.H(...Q(W))), grond = low < b.ground + .3, d = (n[0] * as[0] + n[1] * as[1]) / l / (hypot(...as) || 1), i = { W, low, top, vrij, g, vl, grond, edge: f.edge, n: [n[0] / l, n[1] / l], x: (A[0] + B[0]) / 2, y: (A[1] + B[1]) / 2, d, kant: d > .6 ? 'uit' : d < -.6 ? 'in' : 'zij', b, far, id: b.id.slice(-6), A, B };
    if (grond && vrij === low) i.vrij = min(low, g); i.vol = (u, w, z0, z1) => [[u - w / 2, z0], [u + w / 2, z0], [u - w / 2, z1], [u + w / 2, z1], [u, (z0 + z1) / 2]].every((p) => binnen(i.poly, p)); /* is there wall: a passage cuts a notch in the outline */ const s = S.muur(i); if (!s) continue;
    const p0 = R.map((p, j) => [us[j] - u0, grond && p[2] < low + .06 && vrij === low ? min(g, low) - .5 : max(p[2], vrij > low ? vrij - .3 : -99)]), poly = i.poly = S.knip?.(i, p0) ?? p0; if (poly.length < 3) continue; const gaten = i.top - i.vrij < 1.3 ? [] : (S.gat(i) ?? []).filter((h) => i.vol(h.u, h.w * .9, h.z + .1, h.z + h.h * .75)), o = { g: grond ? g : undefined, far, uv0: u0 / 3 % 1 }, banden = S.banden?.(i); let pl;
    if (!banden) pl = wall(M, A, B, 0, 0, { poly, layer: s[0], col: s[1], holes: gaten, ...o }); else { let z0 = -99; for (const [z1, laag, kleur] of [...banden, [999, ...s]]) { const q = knipZ(poly, z0, z1), mag = gaten.filter((h) => h.z >= z0 && h.z + h.h <= z1); pl = q.length < 3 ? pl ?? plane(A, B) : wall(M, A, B, 0, 0, { poly: q, layer: laag, col: kleur, holes: mag, ...o }); z0 = z1; } }
    i.pl = pl; if (!far) { const r = S.rand; if (r && f.edge && W > .5 && R.filter((p) => p[2] > top - .12).length > 1 && top > vl + 2.6) slab(M, pl, -r.d * .8, W + r.d * .8, top - r.h * .4, top + r.h * .6, r.d, r.col, r.laag ?? L.PLAIN, { nobot: false }); S.na?.(M, pl, i, api); }
  }
  if (!far) S.los?.(M, api, b, as);
}
/** One landmark per BAG building of the castle. */
export const kasteel = (S) => S.ids.map((k) => ({ id: `d9-${S.id}-${k.slice(-6)}`, bag: P(k), ...(OPEN[k.slice(-6)] ? { open: OPEN[k.slice(-6)] } : {}), ...S.extra?.[k], build: (M, api) => (S.eigen?.[k] ?? mantel)(M, api, S) }));

/** Railing with bars on wall plane pl from u0 to u1, foot at z, d in front of the wall: rails and a bar every p metres (thin bars seen from both sides). */
export function hek(M, pl, u0, u1, z, d, col, { h = 1, p = .32, w = .035, zij = d, dicht = false } = {}) {
  const up = [pl.n[0], pl.n[1], 0]; for (const y of [z + .1, z + h]) balk(M, pl.P(u0, y, d), pl.P(u1, y, d), .05, .05, col); if (dicht) { const q = [pl.P(u0, z + .1, d), pl.P(u1, z + .1, d), pl.P(u1, z + h, d), pl.P(u0, z + h, d)]; los(M, q, N0, L.PLAIN, dicht); los(M, [...q].reverse(), N0, L.PLAIN, dicht, { shade: .8 }); } else { const n = max(1, round((u1 - u0) / p)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; bar(M, pl.P(u, z + .1, d), pl.P(u, z + h, d), w, col, { up }); } }
  if (zij > .3) for (const u of [u0, u1]) { for (const y of [z + .1, z + h]) balk(M, pl.P(u, y, .02), pl.P(u, y, d), .05, .05, col); const n = max(1, round(zij / p)); for (let i = 1; i < n; i++) bar(M, pl.P(u, z + .1, d * i / n), pl.P(u, z + h, d * i / n), w, col, { up: [pl.t[0], pl.t[1], 0] }); }
}
/** Balcony: slab with a railing. */
export const balkon = (M, pl, u0, u1, z, d, vloer, hekkleur, o = {}) => { slab(M, pl, u0, u1, z - .18, z, d, vloer); hek(M, pl, u0 + .03, u1 - .03, z, d - .05, hekkleur, o); };
/** Regular polygon tower: walls, optional cone; muur = [layer, colour]. gat(W, z0) per side => openings. */
export function koker(M, x, y, r, n, z0, z1, muur, { rot = 0, g, gat, far, cap, cc } = {}) { const q = Array.from({ length: n }, (_, k) => [x + r * cos(rot + k * 2 * PI / n), y + r * sin(rot + k * 2 * PI / n)]); q.forEach((a, k) => wall(M, a, q[(k + 1) % n], z0, z1, { layer: muur[0], col: muur[1], g, far, holes: far ? [] : gat?.(k, 2 * r * sin(PI / n)) ?? [] })); if (cap) M.poly(q.map((p) => [...p, z1]), q.map((p) => [(p[0] - x) / 2, (p[1] - y) / 2]), cap, cc, {}); return q; }
/** Round column. */
export const zuil = (M, x, y, z0, z1, r, col, n = 8) => M.frustum(x, y, z0, r, z1, r, n, L.PLAIN, col, { cap: false });
/** Flag or vane on a pole at height z. */
export function vaantje(M, x, y, z, h, col = [60, 64, 70], rot = .6) { M.frustum(x, y, z, .05, z + h, .03, 5, L.PLAIN, col, {}); const c = [cos(rot), sin(rot)], q = [[x, y, z + h - .75], [x + c[0] * .9, y + c[1] * .9, z + h - .5], [x, y, z + h - .15]]; los(M, q, N0, L.PLAIN, col); los(M, [...q].reverse(), N0, L.PLAIN, col); }
/** Solid tapering beam that leans, for buttresses: foot a, top c (points in space), w wide. */
export const schoor = (M, a, c, w, h, col, layer = L.PLAIN) => balk(M, a, c, w, h, col, { layer });
/** Brick buttress: a wedge in front of the wall, wide at the foot. */
export function beer(M, pl, u, w, z0, z1, d0, d1, col) {
  const a = u - w / 2, c = u + w / 2, q = (x, z, d) => pl.P(x, z, d), h = (z1 - z0) / 2.4; los(M, [q(a, z0, d0), q(c, z0, d0), q(c, z1, d1), q(a, z1, d1)], [[0, 0], [w / 2.4, 0], [w / 2.4, h], [0, h]], L.BRICK, col);
  los(M, [q(a, z0, 0), q(a, z0, d0), q(a, z1, d1), q(a, z1, 0)], [[0, 0], [d0 / 2.4, 0], [d1 / 2.4, h], [0, h]], L.BRICK, col, { shade: .9 }); los(M, [q(c, z0, d0), q(c, z0, 0), q(c, z1, 0), q(c, z1, d1)], [[0, 0], [d0 / 2.4, 0], [d0 / 2.4, h], [(d0 - d1) / 2.4, h]], L.BRICK, col, { shade: .9 });
}
