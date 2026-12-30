// Sint-Janskathedraal. Ground plan: every wall at street level is an edge of the register outline (3DBAG lod 0, api.b.foot). Heights of
// gutters, ridges, flying buttresses, pinnacles and towers were read from the AHN5 surface model along the bay lines; the west tower was
// in scaffolding in AHN5, so the parts above its parapet come from photos. Window shapes, tracery and ornament are approximations.
//
// Everything is drawn in church coordinates [u, v, z]: u = along the nave (east), v = north, z = m NAP, origin on the crossing.
import { L } from '../../src/world/format.js';
import { normal } from './mesh.mjs';
export const SINT_JAN = '0796100000237576';
const O = [329.13, -140.95], TH = .0676, CO = Math.cos(TH), SI = Math.sin(TH), PI = Math.PI, H4 = PI / 4;
// colours
const ST = [186, 180, 164], BASE = [178, 168, 145], MID = [168, 160, 144], UP = [163, 156, 141], CT = [168, 160, 143], DK = [138, 132, 120], PK = [116, 111, 102], MOSS = [122, 119, 98], LIGHT = [214, 209, 196], FIG = [152, 146, 132], SLATE = [96, 98, 108], BRICK = [158, 116, 98], BRICK2 = [138, 100, 85], COPPER = [122, 166, 146], GOLD = [226, 186, 84], IRON = [40, 42, 44], WOOD = [92, 60, 42], LEADC = [138, 144, 152], DARK = [52, 50, 48];
const lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function cathedral(M, g, api = {}) {
  const far = !!api.far;
  // ---------------------------------------------------------------- basic drawing
  const W3 = ([u, v, z]) => [O[0] + u * CO - v * SI, O[1] + u * SI + v * CO, z];
  // The numbers of the vertices below count from the corner at C0, then C1. The register starts its list at another corner in every release, so look that corner up.
  const omtrek = api.b.foot[0][0], C0 = [269.5, -152.64], C1 = [269.72, -156.98], away = (p, c) => Math.hypot(p[0] - c[0], p[1] - c[1]), k0 = omtrek.reduce((s, p, i) => away(p, C0) < away(omtrek[s], C0) ? i : s, 0);
  if (omtrek.length !== 327 || away(omtrek[k0], C0) > .2 || away(omtrek[(k0 + 1) % omtrek.length], C1) > .2) throw new Error('Sint-Jan: the register outline changed, check the vertex numbers in cathedral.mjs');
  const foot = omtrek.map((_, i) => { const [x, y] = omtrek[(k0 + i) % omtrek.length], a = x - O[0], b = y - O[1]; return [a * CO + b * SI, b * CO - a * SI]; });
  let dim = 1; // light factor for parts under a roof (inside the south porch)
  const lowSh = (z) => Math.min(1, .8 + Math.max(0, z - g) * .03);
  /** Flat polygon, turned so that it faces `out`. Without uv the texture is laid over it in metres. */
  function face(pts, out, la, col, { uv, sc = 2.6, shade } = {}) {
    let n = normal(pts); if (n[3] < 1e-5) return;
    if (dot(n, out) < 0) { pts = [...pts].reverse(); uv = uv && [...uv].reverse(); if (Array.isArray(shade)) shade = [...shade].reverse(); n = [-n[0], -n[1], -n[2]]; }
    if (!uv) { const h = Math.hypot(n[0], n[1]), t = h > .02 ? [-n[1] / h, n[0] / h, 0] : [1, 0, 0], b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; uv = pts.map((p) => [dot(p, t) / sc, dot(p, b) / sc]); }
    shade ??= pts.map((p) => lowSh(p[2])); if (dim < 1) shade = Array.isArray(shade) ? shade.map((x) => x * dim) : shade * dim;
    M.poly(pts.map(W3), uv, la, col, { shade });
  }
  const vert = (p, n, la, col, sh, uv = [0, 0]) => { const l = Math.hypot(...n) || 1, a = n[0] / l, b = n[1] / l; return M.vert(W3(p), uv, la, [a * CO - b * SI, a * SI + b * CO, n[2] / l], col, sh * dim, 0); };
  const tri = (a, b, c, ia, ib, ic, n) => { if (ia === ib || ib === ic || ia === ic) return; const m = normal([a, b, c]); if (m[3] < 1e-6) return; dot(m, n) >= 0 ? M.idx.push(ia, ib, ic) : M.idx.push(ia, ic, ib); };
  /** Net of points with a normal per point (few vertices, soft edges): bars, mouldings, ornament. */
  function net(P, N, col, { la = L.PLAIN, sh = 1, uv } = {}) {
    const S = (r, k) => typeof sh === 'function' ? sh(r, k) : sh, I = P.map((row, r) => row.map((p, k) => vert(p, N[r][k], la, Array.isArray(col[0]) ? col[r] : col, S(r, k), uv ? uv(r, k) : undefined)));
    for (let r = 0; r + 1 < P.length; r++) for (let k = 0; k + 1 < P[r].length; k++) { const n = [0, 1, 2].map((q) => N[r][k][q] + N[r + 1][k][q] + N[r][k + 1][q] + N[r + 1][k + 1][q]); tri(P[r][k], P[r + 1][k], P[r + 1][k + 1], I[r][k], I[r + 1][k], I[r + 1][k + 1], n); tri(P[r][k], P[r + 1][k + 1], P[r][k + 1], I[r][k], I[r + 1][k + 1], I[r][k + 1], n); }
  }
  /** Turned shape: prof = [[radius, z], ...]; repeat a point for a sharp edge. */
  function lathe(u, v, prof, k, col, { rot = H4, sh = 1, la, from = 0, to = 1 } = {}) {
    const seg = (i) => { const a = prof[i], b = prof[i + 1]; return b && (a[0] !== b[0] || a[1] !== b[1]) ? [b[1] - a[1], a[0] - b[0]] : null; };
    const P = [], N = []; prof.forEach(([r, z], i) => { const a = i ? seg(i - 1) : null, b = seg(i), n = [(a?.[0] ?? 0) + (b?.[0] ?? 0), (a?.[1] ?? 0) + (b?.[1] ?? 0)], l = Math.hypot(...n) || 1; P.push([]); N.push([]); for (let j = 0; j <= k; j++) { const w = rot + lerp(from, to, j / k) * 2 * PI; P[i].push([u + r * Math.cos(w), v + r * Math.sin(w), z]); N[i].push([Math.cos(w) * n[0] / l, Math.sin(w) * n[0] / l, n[1] / l]); } });
    net(P, N, col, { sh, la });
  }
  /** The same with flat sides and a texture in metres. */
  function tube(u, v, prof, k, la, col, { rot = PI / 8, sc, shade, cap, skip } = {}) {
    const R = (r, z, j) => [u + r * Math.cos(rot + j * 2 * PI / k), v + r * Math.sin(rot + j * 2 * PI / k), z];
    for (let i = 0; i + 1 < prof.length; i++) for (let j = 0; j < k; j++) { if (skip?.(j)) continue; const [a, y] = prof[i], [b, z] = prof[i + 1], m = rot + (j + .5) * 2 * PI / k, p = [R(a, y, j)]; if (a) p.push(R(a, y, j + 1)); if (b) p.push(R(b, z, j + 1)); p.push(R(b, z, j)); face(p, [Math.cos(m) * (z - y), Math.sin(m) * (z - y), a - b], la, col, { sc, shade }); }
    if (cap) { const [r, z] = prof[prof.length - 1]; face(range(k, (j) => R(r, z, j)), [0, 0, 1], la, col, { shade: 1 }); }
  }
  /** Ridge-shaped beam from p to q, w wide, d thick, lying on a surface with normal `out` (the back is left open). */
  function bar(p, q, w, d, out, col, sh = 1, end = 1) {
    const D = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], S0 = [D[1] * out[2] - D[2] * out[1], D[2] * out[0] - D[0] * out[2], D[0] * out[1] - D[1] * out[0]], l = Math.hypot(...S0) || 1, S = S0.map((x) => x / l), at = (e, a, b, k) => e.map((x, i) => x + S[i] * a * w / 2 * k + out[i] * b * d), C = [[-1, 0], [0, 1], [1, 0]];
    net(C.map(([a, b]) => [at(p, a, b, 1), at(q, a, b, end)]), C.map(([a, b]) => { const n = S.map((x, i) => x * a + out[i] * (b + .35)); return [n, n]; }), col, { sh });
  }
  const fin = (a, b, t, n, col, sh = 1) => { const i = vert(a, n, L.PLAIN, col, sh), j = vert(b, n, L.PLAIN, col, sh), k = vert(t, n, L.PLAIN, col, sh); if (i !== j && j !== k && i !== k) M.idx.push(i, j, k, i, k, j); };
  /** Upright box from a plan polygon (any winding); skip = edges without a wall. */
  function prism(p, z0, z1, la, col, { cap = true, skip = [], sc, top = p, capLa = la, capCol = col, shade } = {}) {
    const c = [0, 1].map((i) => p.reduce((s, q) => s + q[i], 0) / p.length); let A = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; A += a[0] * b[1] - a[1] * b[0]; }); const sg = A > 0 ? 1 : -1;
    p.forEach((a, i) => { if (skip.includes(i)) return; const j = (i + 1) % p.length, b = p[j]; face([[...a, z0], [...b, z0], [...top[j], z1], [...top[i], z1]], [(b[1] - a[1]) * sg, (a[0] - b[0]) * sg, .001], la, col, { sc, shade }); });
    if (cap) face(top.map((q) => [...q, z1]), [0, 0, 1], capLa, capCol, { shade: 1 }); return c;
  }
  const rectP = (u, v, a, b, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot); return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, y]) => [u + x * c - y * s, v + x * s + y * c]); };

  // ---------------------------------------------------------------- walls. Wall frame: s along a -> b, outside on the right hand
  const frame = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0], 0]; return { l, d, n, at: (s, z, o = 0) => [a[0] + d[0] * s + n[0] * o, a[1] + d[1] * s + n[1] * o, z] }; };
  const flat = (F, pts, la, col, o = 0, opt) => face(pts.map(([s, z]) => F.at(s, z, o)), F.n, la, col, opt);
  const rect = (F, s0, s1, z0, z1, la, col, o = 0, opt) => flat(F, [[s0, z0], [s1, z0], [s1, z1], [s0, z1]], la, col, o, opt);
  /** Horizontal moulding: sloped top, front, optional underside. */
  const band = (F, s0, s1, z0, z1, d, col, { under = false, la = L.STONE, slope = .5 } = {}) => { if (far) return rect(F, s0, s1, z0, z1, la, col, d); rect(F, s0, s1, z0, z1, la, col, d); face([F.at(s0, z1, d), F.at(s1, z1, d), F.at(s1, z1 + d * slope, 0), F.at(s0, z1 + d * slope, 0)], [F.n[0], F.n[1], 1], la, col, { shade: 1 }); if (under) face([F.at(s0, z0, d), F.at(s1, z0, d), F.at(s1, z0, 0), F.at(s0, z0, 0)], [0, 0, -1], la, col, { shade: .6 }); };
  /** Pointed arch from (s0, zs) over (middle, za) to (s1, zs), 2k + 1 points. */
  const arch = (s0, s1, zs, za, k) => { const w = (s1 - s0) / 2, r = Math.max(za - zs, w), R = (w * w + r * r) / (2 * w), t = Math.asin(Math.min(1, r / R)), l = range(k + 1, (i) => { const e = R >= w && r > w ? t * i / k : PI / 2 * i / k; return [s0 + R - R * Math.cos(e), zs + (za - zs) * Math.sin(e) * R / r]; }); l[k] = [s0 + w, za]; return [...l, ...l.slice(0, k).reverse().map(([s, z]) => [2 * (s0 + w) - s, z])]; };
  const glassUV = (F, a, b, z0, z1) => ([s, z]) => [.365 + .27 * (s - a) / (b - a), .012 + .54 * (z - z0) / (z1 - z0)];
  const glass = (F, a, b, sill, zs, za, A, o) => { const u1 = glassUV(F, a, b, sill, zs), u2 = glassUV(F, a, b, zs, za), W = [250, 250, 250], p = [[a, sill], [b, sill], [b, zs], [a, zs]]; flat(F, p, L.WIN_LEAD, W, o, { uv: p.map(u1), shade: .86 }); const q = [...A].reverse(); flat(F, q, L.WIN_LEAD, W, o, { uv: q.map(u2), shade: .86 }); };
  const ring = (F, s, z, r, w, k, o, col, sh = .9, a0 = 0, a1 = 2 * PI) => net([r - w, r].map((q) => range(k + 1, (i) => F.at(s + q * Math.cos(lerp(a0, a1, i / k)), z + q * Math.sin(lerp(a0, a1, i / k)), o))), [0, 1].map(() => range(k + 1, () => F.n)), col, { sh });
  /** Stone bars in a window: mullions, small arches, a rose in the head. */
  function tracery(F, a, b, sill, zs, za, o, n, col, k = 2) {
    const w = (b - a) / n, t = Math.min(.11, w * .16), zh = zs - w * .15, hh = w * .95, m = (a + b) / 2, W = b - a;
    for (let i = 1; i < n; i++) bar(F.at(a + i * w, sill, o), F.at(a + i * w, zh + hh * .3, o), t * 1.5, .13, F.n, col, .92);
    for (let i = 0; i < n; i++) { const p = arch(a + i * w + t * .4, a + (i + 1) * w - t * .4, zh, zh + hh, k), q = arch(a + i * w + t * 1.2, a + (i + 1) * w - t * 1.2, zh, zh + hh - t * 1.1, k); net([p, q].map((r) => r.map(([s, z]) => F.at(s, z, o + .1))), [p, q].map((r) => r.map(() => F.n)), col, { sh: .92 }); }
    if (n > 1) { const r = Math.min(W * (n > 2 ? .26 : .2), (za - zh - hh) * .46), z = Math.min(za - r * 1.75, zh + hh * .9 + r); ring(F, m, z, r, t * .95, 8, o + .11, col); if (n > 3) { ring(F, m, z, r * .5, t * .7, 6, o + .1, col); for (const d of [-1, 1]) ring(F, m + d * W * .29, zh + hh * 1.02, r * .52, t * .8, 5, o + .1, col); } }
  }
  /** Pointed opening in a wall piece s0..s1, z0..z1 with splayed sides, glass and tracery. */
  function opening(F, s0, s1, z0, z1, { a, b, sill, zs, za, dep = .55, inset = .28, lights = 3, k = 4, la = L.STONE, col = ST, rev = MID, hood = true, back, o = 0, trac = DK, glassO, tex }) {
    const m = (a + b) / 2;
    if (far) { rect(F, s0, s1, z0, z1, la, col, o); const A = arch(a + inset, b - inset, zs, za - inset, 2), p = [[a + inset, sill], [b - inset, sill], ...[...A].reverse()], U = (p) => p.map(([s, z]) => [(s - a - inset) / (b - a - 2 * inset), (z - sill) / (za - inset - sill)]); flat(F, p, back ? L.PLAIN : L.WIN_LEAD, back ?? DK, o + .05, { uv: U(p), shade: .85 }); return; }
    const A = arch(a, b, zs, za, k), l = A.slice(0, k + 1), r = A.slice(k);
    if (sill > z0 + .02) rect(F, s0, s1, z0, sill, la, col, o);
    flat(F, [[s0, sill], [a, sill], ...l, [m, z1], [s0, z1]], la, col, o); flat(F, [[b, sill], [s1, sill], [s1, z1], [m, z1], ...r], la, col, o);
    const si = sill + (back ? 0 : .3), B = arch(a + inset, b - inset, zs, za - inset * 1.25, k), P0 = [[a, sill], ...A, [b, sill]], P1 = [[a + inset, si], ...B, [b - inset, si]], e = P0.length - 1;
    const nr = P0.map((p, i) => { const q = P0[Math.max(0, i - 1)], t = P0[Math.min(e, i + 1)], ds = t[0] - q[0], dz = t[1] - q[1], h = Math.hypot(ds, dz) || 1, x = dz / h, y = -ds / h; return [F.d[0] * x + F.n[0] * .5, F.d[1] * x + F.n[1] * .5, y]; });
    net([P0.map(([s, z]) => F.at(s, z, o)), P1.map(([s, z]) => F.at(s, z, o - dep))], [nr, nr], rev, { sh: (q) => q ? .66 : .97 });
    if (!back) face([F.at(a, sill, o), F.at(b, sill, o), F.at(b - inset, si, o - dep), F.at(a + inset, si, o - dep)], [F.n[0], F.n[1], 1], L.STONE, rev, { shade: .9 });
    if (back) { const p = [[a + inset, si], [b - inset, si], ...[...B].reverse()]; flat(F, p, L.PLAIN, back, o - dep, { uv: p.map(() => [0, 0]), shade: .5 }); } else if (tex) { const p = [[a + inset, si], [b - inset, si], ...[...B].reverse()]; flat(F, p, L.WIN_LEAD, trac, o - dep, { uv: p.map(([s, z]) => [(s - a - inset) / (b - a - 2 * inset), (z - si) / (za - inset * 1.25 - si)]), shade: .86 }); } else glass(F, a + inset, b - inset, si, zs, za - inset * 1.25, B, glassO ?? o - dep);
    if (lights && !tex) tracery(F, a + inset, b - inset, si, zs, za - inset * 1.25, o - dep, lights, trac);
    if (hood) { const w = .17, H = P0.slice(1, -1), O2 = H.map(([s, z], i) => { const n = nr[i + 1], x = n[0] * F.d[0] + n[1] * F.d[1], h = Math.hypot(x, n[2]) || 1; return [s - x / h * w, z - n[2] / h * w]; }); const nO = H.map((_, i) => { const n = nr[i + 1]; return [-n[0] + F.n[0], -n[1] + F.n[1], -n[2]]; }); net([H.map(([s, z]) => F.at(s, z, o + .14)), O2.map(([s, z]) => F.at(s, z, o))], [H.map(() => F.n), nO], MID); }
  }
  /** Open balustrade: rail with crossing bars. */
  function balus(F, s0, s1, z, h = 1.25, o = 0, col = DK, cell = 1.05) {
    if (s1 - s0 < .25) return; if (far) return rect(F, s0, s1, z, z + h, L.PLAIN, mix(col, DARK, .25), o, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] });
    const n = Math.max(1, Math.round((s1 - s0) / cell)), w = .075, y0 = z + .02, y1 = z + h - .14; for (const e of [0, 1]) { const p = range(n + 1, (i) => [lerp(s0, s1, i / n), (i + e) & 1 ? y1 : y0]); net([-w, w].map((d) => p.map(([s, q]) => F.at(Math.max(s0, Math.min(s1, s + d)), q, o - e * .05))), [0, 1].map(() => p.map(() => F.n)), col); }
    bar(F.at(s0, z + h - .08, o - .12), F.at(s1, z + h - .08, o - .12), .17, .2, F.n, col);
  }

  // ---------------------------------------------------------------- ornament
  /** Pinnacle with crockets and finial. q: 0 plain, 1 finial, 2 crockets, 3 also little gables. */
  function pin(u, v, z, h, r = .4, { rot = 0, q = 2, col = PK } = {}) {
    if (r < .3) q = Math.min(q, 1); const R = r * Math.SQRT2, w = rot + H4; if (far) { if (q > 0 && h > 3.9) lathe(u, v, h > 6 ? [[R, z], [R, z + h * .4], [0, z + h]] : [[R, z], [0, z + h]], 4, col, { rot: w }); return; }
    const s0 = z + .4 * h, s1 = z + .88 * h, ra = R * 1.06, rb = R * .16;
    if (q > 1) { tube(u, v, [[R * .96, z], [ra, s0]], 4, L.PLAIN, col, { rot: w, shade: 1 }); tube(u, v, [[ra, s0], [rb, s1]], 4, L.PLAIN, col, { rot: w, shade: 1 }); lathe(u, v, [[rb, s1 - .04 * h], [R * .6, z + .92 * h], [0, z + h]], 4, col, { rot: w }); } else lathe(u, v, [[R, z], [R, s0], [R, s0], [rb, s1], ...(q ? [[R * .58, z + .92 * h]] : []), [0, z + h]], 4, col, { rot: w });
    if (q > 2) for (let j = 0; j < 4; j++) { const a = rot + j * PI / 2, n = [Math.cos(a), Math.sin(a)], t = [-n[1], n[0]], d = r * 1.32; face([[u + n[0] * d - t[0] * r * .9, v + n[1] * d - t[1] * r * .9, z + .36 * h], [u + n[0] * d + t[0] * r * .9, v + n[1] * d + t[1] * r * .9, z + .36 * h], [u + n[0] * r * 1.02, v + n[1] * r * 1.02, z + .56 * h]], [...n, .2], L.PLAIN, MID, { uv: [[0, 0], [0, 0], [0, 0]], shade: 1 }); }
    if (q > 1) for (let j = 0; j < 4; j++) { const a = w + j * PI / 2, n = [Math.cos(a), Math.sin(a), .25], P = (d, y) => [u + n[0] * d, v + n[1] * d, y]; for (const t of [.16, .55]) { const y = lerp(s0, s1, t), d = lerp(ra, rb, t); fin(P(d * .9, y), P(d * .8, y + .085 * h), P(d + r * .5, y + .075 * h), n, col); } }
  }
  /** Standing or seated figure. */
  const figure = (u, v, z, h, col = FIG, sit = 0) => { if (far) return; lathe(u, v, sit < 0 ? [[.36 * h, z], [.17 * h, z + .66 * h], [0, z + h]] : sit < 1 ? [[.21 * h, z], [.16 * h, z + .72 * h], [0, z + h]] : [[.22 * h, z], [.16 * h, z + .7 * h], [.055 * h, z + .79 * h], [.105 * h, z + .87 * h], [0, z + h]], sit < 0 ? 3 : 4, col, { rot: .3 }); };
  /** Steep gable of two crocketed copings over a window. */
  function wimperg(F, m, hw, z0, z1, o = .16, { col = PK, crock = 3, fin: ft = 1.5, field = 0 } = {}) {
    if (far) return; const n = F.n, sl = Math.hypot(hw, z1 - z0);
    if (field) { const t = (field - z0) / (z1 - z0), x = hw * (1 - t); flat(F, [[m - x, field], [m + x, field], [m, z1]], L.STONE, MID, o); const y = field + .35; flat(F, [[m - x * .62, y], [m + x * .62, y], [m, y + (z1 - field) * .55]], L.STONE, DK, o + .05, { shade: .62 }); }
    for (const d of [-1, 1]) { const p = F.at(m + d * hw, z0, o - .12), q = F.at(m, z1, o - .12); bar(p, q, .26, .28, n, col); for (let i = 0; i < crock; i++) { const t = (i + .6) / (crock + .2), s = m + d * hw * (1 - t), z = lerp(z0, z1, t), e = [hw / sl, (z1 - z0) / sl], N = [d * (z1 - z0) / sl, hw / sl]; fin(F.at(s + N[0] * .1, z + N[1] * .1, o), F.at(s - d * e[0] * .34 + N[0] * .1, z + e[1] * .34 + N[1] * .1, o), F.at(s + N[0] * .46 - d * .05, z + N[1] * .46 + .16, o), n, col); } }
    const c = F.at(m, 0, o); if (ft) lathe(c[0], c[1], [[.1, z1 - .1], [.3, z1 + ft * .55], [0, z1 + ft]], 3, col, { rot: 0 });
  }

  /** Gable that follows the arch and then sweeps up to a point (portals). */
  function ogee(F, a, b, zs, za, top, o, { crock = 5, col = PK } = {}) {
    if (far) return; const m = (a + b) / 2, A = arch(a, b, zs, za, 6).slice(1, 5), w = (b - a) / 2, h = top - za, S = [...A, [m - w * .2, za + h * .16], [m - w * .07, za + h * .5], [m, top]];
    for (const d of [-1, 1]) { const Q = S.map(([s, z]) => [d < 0 ? s : 2 * m - s, z]), N = Q.map((_, i) => { const p = Q[Math.max(0, i - 1)], q = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [d * (q[1] - p[1]) / l, -d * (q[0] - p[0]) / l]; }), P3 = (e, x) => Q.map(([s, z], i) => F.at(s + N[i][0] * e, z + N[i][1] * e, x)), nn = (e) => N.map(([x, z]) => [F.d[0] * x * e + F.n[0] * .5, F.d[1] * x * e + F.n[1] * .5, z * e]);
      net([P3(-.05, o - .15), P3(.12, o + .16), P3(.32, o - .15)], [nn(-1), nn(.2), nn(1)], col); for (let i = 0; i < crock; i++) { const f = (i + .7) / crock * (Q.length - 1.6), k = Math.floor(f), t = f - k, s = lerp(Q[k][0], Q[k + 1][0], t), z = lerp(Q[k][1], Q[k + 1][1], t), [x, y] = N[k]; fin(F.at(s + x * .2 - y * d * .14, z + y * .2 + x * d * .14, o), F.at(s + x * .2 + y * d * .14, z + y * .2 - x * d * .14, o), F.at(s + x * .66, z + y * .66 + .12, o), F.n, col); } }
    const c = F.at(m, 0, o); lathe(c[0], c[1], [[.1, top - .1], [.12, top + .9], [.42, top + 1.25], [0, top + 2]], 4, col, { rot: 0 });
  }
  /** Row of blind lancets: the panelling that covers the transept fronts. */
  const panels = (F, s0, s1, z0, z1, n, col = DK, o = .045) => { if (far) return; const w = (s1 - s0) / n, h = Math.min(w * .7, (z1 - z0) * .4); for (let i = 0; i < n; i++) { const a = s0 + (i + .16) * w, b = s0 + (i + .84) * w; flat(F, [[a, z0], [b, z0], [b, z1 - h], [(a + b) / 2, z1], [a, z1 - h]], L.STONE, col, o, { shade: .7 }); } };

  /** One window bay of an outside wall, from z0 up to the gutter zg, with balustrade and gable. */
  function bay(F, s0, s1, z0, { sill = 10.6, za = 18.1, zg = 19.7, marg = .3, lights = 3, dep = .55, inset, gable = 1, top = 22.1, base = BASE, col = ST, bal = 1.3, k = 3, balCol = DK, plinth = true, crock, tex, cell } = {}) {
    const m = (s0 + s1) / 2, hw = (s1 - s0) / 2 - marg, rise = Math.min(hw * 1.75, za - sill - 1.5), zs = za - rise;
    if (z0 < sill) { rect(F, s0, s1, z0, sill, L.STONE, base); if (plinth) band(F, s0, s1, z0, z0 + 1.65, .12, MID); }
    opening(F, s0, s1, sill, zg, { a: m - hw, b: m + hw, sill: sill + .001, zs, za, lights, col, dep, inset: inset ?? Math.min(.3, hw * .2), k, tex, hood: !tex });
    if (!far && z0 < sill && !tex) band(F, s0, s1, sill - .3, sill - .1, .14, MID, { under: true });
    if (bal) { if (!far) band(F, s0, s1, zg - .28, zg, .16, DK, { under: !tex }); balus(F, s0, s1, zg + .08, bal, .08, balCol, cell); }
    if (gable) wimperg(F, m, Math.min(hw + .3, (s1 - s0) / 2), zs + rise * .42, top, .2, { crock, field: tex ? 0 : za + .55, fin: tex ? 1.2 : 1.5 });
  }
  /** Buttress on the outline: vertices i..j, narrowing upwards in stages, pinnacle on top. */
  function buttress(i, j, { z = 20.4, h = 5.4, r = .42, st = [10.4, 15.4], q = 3, nic = 1, col = ST, k = [1, .84, .68], pinAt = .56, base = BASE } = {}) {
    const P = []; for (let n = i; n !== (j + 1) % 327; n = (n + 1) % 327) P.push(foot[n]); const e = P.length - 1, m = [(P[0][0] + P[e][0]) / 2, (P[0][1] + P[e][1]) / 2], at = (f) => P.map((p) => [m[0] + (p[0] - m[0]) * f, m[1] + (p[1] - m[1]) * f]), z0 = g - .6; let tip = [0, 0], d = 0; for (const p of P) { const l = Math.hypot(p[0] - m[0], p[1] - m[1]); if (l > d) { d = l; tip = p; } } { const s = P.slice(1, -1), c = [0, 1].map((a) => s.reduce((t, p) => t + p[a], 0) / s.length); tip = e > 2 ? c : tip; }
    const D = [tip[0] - m[0], tip[1] - m[1]], dl = Math.hypot(...D) || 1, dir = [D[0] / dl, D[1] / dl], rot = Math.atan2(dir[1], dir[0]), S = [[z0, st[0]], [st[0] + .45, st[1]], [st[1] + .45, z]];
    if (far) { const t = P.map((p, n) => [n, (p[0] - m[0]) * dir[0] + (p[1] - m[1]) * dir[1]]).slice(1, -1).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n]) => n).sort((a, b) => a - b), Q = [P[0], ...t.map((n) => P[n]), P[e]]; prism(Q, z0, z, L.STONE, col, { skip: [Q.length - 1] }); if (h > 4.5) pin(m[0] + D[0] * pinAt, m[1] + D[1] * pinAt, z, h, r, { rot }); return; }
    { const B = frame(P[0], P[e]); if (B.l > .3) rect(B, 0, B.l, st[0], z - .7, L.STONE, col); }
    S.forEach(([a, b], n) => { const p = at(k[n]); prism(p, a, b, L.STONE, n ? col : base, { skip: [e], cap: n === 2 }); if (n < 2) prism(p, b, S[n + 1][0], L.STONE, DK, { top: at(k[n + 1]), cap: false, skip: [e], shade: 1 }); });
    if (h) pin(m[0] + D[0] * pinAt, m[1] + D[1] * pinAt, z, h, r, { rot, q });
    if (nic) { const f = [m[0] + dir[0] * (dl * k[1] + .12), m[1] + dir[1] * (dl * k[1] + .12)]; figure(f[0], f[1], st[0] + 1.35, 1.7, MID); lathe(f[0], f[1], [[.06, st[0] + .8], [.32, st[0] + 1.34], [0, st[0] + 1.37]], 3, DK, { rot }); pin(f[0], f[1], st[0] + 3.3, 2.3, .235, { rot, q: 0 }); }
  }
  /** Row of supports between an outer pier and the high wall: two tall blocks with saddle roofs, a pinnacle and the open arch with figures. */
  function flyer(p, a, { rp = 6, up = [6.3, 8.9, 29.3], lo = [9.2, 11.4, 25.3], zw = 33.3, zp = 26.7, w = .46, top = 32.7, figs = 3, angel = true, zb = 19.8 } = {}) {
    const d = [Math.cos(a), Math.sin(a)], t = [-d[1], d[0]], at = (r, e, z) => [p[0] + d[0] * r + t[0] * e, p[1] + d[1] * r + t[1] * e, z], rot = a;
    if (far) { for (const e of [-w, w]) face([at(0, e, zw), at(rp, e, zp), at(rp, e, zp - 4.4), at(0, e, zw - 2.6)], [t[0] * e, t[1] * e, 0], L.STONE, UP); face([at(0, -w, zw), at(0, w, zw), at(rp, w, zp), at(rp, -w, zp)], [0, 0, 1], L.STONE, MOSS, { shade: 1 }); const c = at((rp + lo[1]) / 2, 0, 0), l = (lo[1] - rp) / 2; prism(rectP(c[0], c[1], l, w, rot), zb, lo[2], L.STONE, UP, { skip: [3] }); const q = at(rp + 1, 0, 0); prism(rectP(q[0], q[1], 1.2, w, rot), lo[2], up[2] - .4, L.STONE, UP); pin(q[0], q[1], up[2] - .4, top - up[2], .42, { rot }); return; }
    // open arch
    const n = far ? 1 : 3, T = range(n + 1, (i) => { const f = i / n; return [rp * f, lerp(zw, zp, f) - Math.sin(f * PI) * .35]; }), U = range(n + 1, (i) => { const f = i / n; return [rp * f, lerp(zw - 2.6, zp - 4.6, f * f) - .1]; });
    for (const e of [-w * .8, w * .8]) face([...T, ...[...U].reverse()].map(([r, z]) => at(r, e, z)), [t[0] * e, t[1] * e, 0], L.STONE, ST);
    for (let i = 0; i < n; i++) { const A = T[i], B = T[i + 1], x = w * .8; face([at(A[0], -x, A[1]), at(A[0], x, A[1]), at(B[0], x, B[1]), at(B[0], -x, B[1])], [0, 0, 1], L.STONE, MOSS, { shade: 1 }); if (!far) face([at(U[i][0], -x, U[i][1]), at(U[i][0], x, U[i][1]), at(U[i + 1][0], x, U[i + 1][1]), at(U[i + 1][0], -x, U[i + 1][1])], [0, 0, -1], L.STONE, MID, { shade: .62 }); }
    if (!far) for (let i = 0; i < figs; i++) { const f = (i + .8) / (figs + .6), q = at(rp * f, 0, lerp(zw, zp, f) - Math.sin(f * PI) * .35 - .05); figure(...q, 1, MID, -1); }
    // pier with pinnacle
    { const q = at(rp + .15, 0, 0); prism(rectP(q[0], q[1], .5, w, rot), zb, up[2] - .7, L.STONE, UP, { cap: false, skip: [1] }); pin(q[0], q[1], up[2] - .7, top - up[2] + .7, .42, { rot, q: 2 }); }
    for (const [r0, r1, z] of [up, lo]) { const c = at((r0 + r1) / 2, 0, 0), l = (r1 - r0) / 2, ze = z - .75, x = w * 1.22; prism(rectP(c[0], c[1], l, w, rot), zb, ze, L.STONE, UP, { cap: false, skip: [3] });
      for (const e of [-1, 1]) face([at(r0, e * x, ze - .1), at(r1 + .12, e * x, ze - .1), at(r1 + .12, 0, z), at(r0, 0, z)], [t[0] * e, t[1] * e, 1], L.STONE, MOSS, { shade: 1 });
      face([at(r1 + .06, -w, ze), at(r1 + .06, w, ze), at(r1 + .06, 0, z - .06)], [...d, 0], L.STONE, ST);
      if (!far) { const z1 = z === up[2] ? lo[2] - .3 : zb + 1.6; for (const e of [-1, 1]) if (r0 === up[0]) for (let i = 0; i < 2; i++) { const s0 = lerp(r0, r1, (i + .14) / 2), s1 = lerp(r0, r1, (i + .86) / 2), y = e * (w + .045); face([at(s0, y, z1), at(s1, y, z1), at(s1, y, ze - .75), at((s0 + s1) / 2, y, ze - .3), at(s0, y, ze - .75)], [t[0] * e, t[1] * e, 0], L.STONE, DK, { shade: .7 }); }
        if (angel) { const q = at(r1 - .1, 0, z - .1); lathe(q[0], q[1], [[.3, z - .3], [.38, z + 1.3], [0, z + 2]], 3, FIG, { rot }); } } }
  }
  const slope = (pts, out, col = SLATE, la = L.SLATE) => face(pts, [out[0], out[1], out[2] ?? 1], la, col, { sc: 3.2, shade: 1 });
  const wallAt = (i, j = (i + 1) % 327) => frame(foot[i], foot[j]);
  const Z0 = g - .6;

  // ================================================================ aisles, choir chapels and Sacramentskapel: walls on the outline
  const BAYS = { 21: { lights: 3 }, 26: {}, 31: {}, 36: {}, 41: {}, 46: {}, 51: {}, 202: {}, 207: {}, 212: {}, 217: {}, 267: {}, 272: {}, 277: {}, 282: {}, 287: {}, 292: {}, 297: {} };
  for (const i of [124, 128, 132, 136, 140, 143, 147, 151, 155, 159, 162, 166, 170, 174, 178, 197]) BAYS[i] = { lights: 2, marg: .34, sill: 10.2, za: 18.3, dep: .45, crock: 3 };
  for (const [k, o] of Object.entries(BAYS)) { const F = wallAt(+k); bay(F, 0, F.l, Z0, o); }
  const BIG = [[18, 21], [22, 26], [27, 31], [32, 36], [37, 41], [42, 46], [47, 51], [198, 202], [203, 207], [208, 212], [213, 217], [268, 272], [273, 277], [278, 282], [283, 287], [288, 292], [293, 297]];
  const SMALL = [[125, 128], [133, 136], [137, 140], [144, 147], [148, 151], [152, 155], [156, 159], [163, 166], [167, 170], [175, 178]], RADIAL = [[129, 132], [141, 143], [160, 162], [171, 174]];
  const rail = (i, j) => { if (far) return; const F = wallAt(i, j); band(F, 0, F.l, 19.42, 19.7, .16, DK); balus(F, 0, F.l, 19.78, 1.3, .08); };
  for (const [i, j] of BIG) { buttress(i, j, { h: 5.4 }); rail(i, j); }
  for (const [i, j] of SMALL) { buttress(i, j, { h: 4, r: .3, k: [1, .92, .84], q: 2 }); rail(i, j); }
  for (const [i, j] of RADIAL) { buttress(i, j, { h: 5, r: .4, k: [1, .95, .9] }); rail(i, j); }

  // ---------------------------------------------------------------- high walls of nave and choir
  const HW = 7.4, EAVE = 34.7, RIDGE = 44.65, clere = { sill: 25.6, za: 32.5, zg: 34.4, marg: .62, top: 36.9, bal: 1.35, lights: 3, plinth: false, tex: true, k: 2, crock: 1, cell: 1.6, col: UP };
  const NB = [-46.5, -40.75, -35.05, -29.35, -23.7, -17.95, -12.3, -7.1], CB = [7.6, 12.2, 17.4, 22.6, 27.8, 32.18];
  for (const v of [-1, 1]) for (const [B, all] of [[NB, 1], [CB, 0]]) for (let i = 0; i + 1 < B.length; i++) {
    const a = B[i], b = B[i + 1], F = v < 0 ? frame([a, -HW], [b, -HW]) : frame([b, HW], [a, HW]); if (!all && i === 4) continue;
    bay(F, 0, F.l, 23.5, { ...clere, marg: F.l < 5 ? .4 : .62 }); if (i) pin(a, v * (HW + .2), 34.3, 4.1, .27, { q: 1 });
  }
  const eave = HW - .45;
  for (const v of [-1, 1]) { slope([[-46.4, v * eave, EAVE], [-6.6, v * eave, EAVE], [-6.6, 0, RIDGE], [-46.4, 0, RIDGE]], [0, v]); slope([[6.6, v * eave, EAVE], [30.2, v * eave, EAVE], [30.2, 0, RIDGE], [6.6, 0, RIDGE]], [0, v]); }
  // west end of the nave roof: hipped towards the tower
  // ---------------------------------------------------------------- apse: seven sides of a twelve-sided polygon
  const AC = 30.2, AR = 7.66, ap = (r, k) => { const w = (k * 30 - 105) * PI / 180; return [AC + r * Math.cos(w), r * Math.sin(w)]; };
  for (let k = 0; k < 7; k++) { const a = k ? ap(AR, k) : [28, -HW], b = k < 6 ? ap(AR, k + 1) : [28, HW], F = frame(a, b); bay(F, 0, F.l, 23.5, { ...clere, marg: .42, lights: 2, k: 3 }); if (k) pin(a[0] + (a[0] - AC) * .02, a[1] * 1.02, 34.3, 4.1, .27, { q: 1 }); const ea = k ? ap(AR - .5, k) : [30.2, -eave], eb = k < 6 ? ap(AR - .5, k + 1) : [30.2, eave], m = ap(1, k + .5); slope([[...ea, EAVE], [...eb, EAVE], [32.4, 0, RIDGE]], [m[0] - AC, m[1]]); }
  for (const v of [-1, 1]) slope([[30.2, v * eave, EAVE], [30.2, 0, RIDGE], [32.4, 0, RIDGE]], [0, v]);
  if (!far) { bar([32.3, 0, RIDGE - .2], [32.3, 0, RIDGE + 3.6], .12, .12, [1, 0, 0], IRON); bar([32.3, -.9, RIDGE + 2.6], [32.3, .9, RIDGE + 2.6], .1, .1, [1, 0, 0], IRON); }

  // ---------------------------------------------------------------- flying buttresses
  for (const u of NB.slice(0, -1)) { if (u > -46) flyer([u, -HW], -PI / 2, { rp: 6, up: [6.35, 8.95, 29.3], lo: [9.2, 11.3, 25.3] }); else flyer([u, -HW], -PI / 2, { figs: 2 }); flyer([u, HW], PI / 2, { rp: 6.9, up: [7.3, 9.7, 29.9], lo: [9.9, 12, 25.6], top: 33.6 }); }
  for (const u of CB.slice(1, 5)) { flyer([u, -HW], -PI / 2, { rp: 5.8, up: [6.2, 8.4, 28.6], lo: [8.8, 10.9, 25.2], top: 32.6 }); flyer([u, HW], PI / 2, { rp: 6.2, up: [6.6, 9.4, 28.8], lo: [9.6, 11.6, 25.2], top: 32.4 }); }
  for (let k = 1; k < 7; k++) { const a = (k * 30 - 105) * PI / 180, p = ap(AR, k); flyer(p, a, { rp: 5.6, up: [6, 7.7, 28.8], lo: [8, 9.5, 24.9], top: 32.6 }); }
  for (const [u, v, a] of [[-7.1, -13.5, PI], [7.6, -13.5, 0], [-7.1, 13.7, PI], [7.6, 13.7, 0]]) flyer([u, v], a, { rp: 4.9, up: [5.4, 7.4, 29.1], lo: [7.7, 9.6, 25.2], zw: 31.5, figs: 2, top: 33, angel: false });
  if (!far) flyer([7.6, 20.3], 0, { rp: 4.6, up: [5, 6.4, 28.6], lo: [6.6, 7.6, 25], zw: 30.8, figs: 0, angel: false, top: 33.6 });

  // ---------------------------------------------------------------- low roofs of the aisles and the ambulatory
  const lean = (a, b, va, vb, za, zb) => slope([[a, va, za], [b, va, za], [b, vb, zb], [a, vb, zb]], [0, vb]);
  lean(-46, -7, -HW, -13.4, 24.7, 20.7); lean(-46, -7, HW, 14.1, 24.7, 20.3); lean(7.4, 28, -HW, -13, 24.7, 20.9); lean(7.4, 28, HW, 13.8, 24.7, 20.8);
  /** Small roof with its ridge across the aisle, hipped at the outside. */
  const tent = (a, b, v0, v1, zv, zr, hip = 1.7) => { const m = (a + b) / 2, s = Math.sign(v1 - v0), e = v1 - s * hip; slope([[a, v0, zv], [a, v1, zv], [m, e, zr], [m, v0, zr]], [-1, 0]); slope([[b, v0, zv], [b, v1, zv], [m, e, zr], [m, v0, zr]], [1, 0]); slope([[a, v1, zv], [b, v1, zv], [m, e, zr]], [0, s]); };
  const inner = (a, b, v0, zv, zr) => slope([[a, v0, zv], [b, v0, zv], [(a + b) / 2, v0, zr]], [0, -v0, 0]);
  for (let i = 0; i + 1 < NB.length; i++) { const [a, b] = [NB[i], NB[i + 1]]; tent(a, b, -13.3, -18.9, 20.2, 23.8); inner(a, b, -13.3, 20.2, 23.8); tent(a, b, 14.2, 19.9, 19.9, 23.1); inner(a, b, 14.2, 19.9, 23.1); }
  tent(-51.4, -46.7, -13.3, -18.9, 20.2, 23.6); inner(-51.4, -46.7, -13.3, 20.2, 23.6);
  for (let i = 0; i < 4; i++) { const [a, b] = [CB[i], CB[i + 1]]; tent(a, b, -12.9, i ? -18.2 : -23.9, 20.3, 23.4); inner(a, b, -12.9, 20.3, 23.4); if (i) { tent(a, b, 13.9, 20.4, 20.4, 23.4); inner(a, b, 13.9, 20.4, 23.4); } else { slope([[a, 13.9, 23.6], [b, 13.9, 21.4], [b, 29.2, 20.4], [a, 29.2, 23.4]], [1, 0]); } }
  // ambulatory with five radiating chapels
  const po = (r, w) => [AC + r * Math.cos(w * PI / 180), r * Math.sin(w * PI / 180)];
  for (let k = 0; k < 7; k++) { const a = k ? ap(AR, k) : [27.8, -HW], b = k < 6 ? ap(AR, k + 1) : [27.8, HW], A = k ? ap(13.3, k) : [27.8, -13], B = k < 6 ? ap(13.3, k + 1) : [27.8, 13.6], m = ap(1, k + .5); slope([[...a, 24.6], [...b, 24.6], [...B, 20.9], [...A, 20.9]], [m[0] - AC, m[1]]); }
  const chapelRoof = (ids, top) => { const P = ids.map((i) => typeof i === 'number' ? foot[i] : i), Z = 19.75; P.forEach((p, i) => { if (i + 1 === P.length) return; const q = P[i + 1], n = frame(p, q).n; slope([[...p, Z], [...q, Z], top], [n[0], n[1]]); }); };
  { const c60 = po(15.6, 60), c30 = po(15.2, 30), m30 = po(15.2, -30), m60 = po(14.9, -60);
    chapelRoof([po(13.6, 74), 179, 175, 174, po(13.6, 46), po(13.6, 74)], [...c60, 25.2]); chapelRoof([po(13.6, 44), 170, 167, 163, 162, po(13.6, 16), po(13.6, 44)], [...c30, 25.4]);
    chapelRoof([po(13.6, -16), 141, 137, 133, 132, po(13.6, -44), po(13.6, -16)], [...m30, 25.5]); chapelRoof([po(13.6, -46), 129, 125, 124, po(13.6, -74), po(13.6, -46)], [...m60, 25]);
    // axis chapel: longer, with a ridge
    const r0 = [43.4, .8, 25.7], r1 = [49.6, .7, 25.7], P = [po(13.6, -14), foot[143], foot[144], foot[148], foot[151], foot[152], foot[155], foot[159], foot[160], po(13.6, 14)].map((p) => [...p, 19.75]);
    slope([P[0], P[1], P[2], r1, r0], [0, -1]); slope([P[2], P[3], r1], [1, -1]); slope([P[3], P[4], r1], [1, -.4]); slope([P[4], P[5], r1], [1, 0]); slope([P[5], P[6], r1], [1, .4]); slope([P[6], P[7], r1], [1, 1]); slope([P[7], P[8], P[9], r0, r1], [0, 1]); slope([P[9], P[0], r0], [-1, 0]); }
  // Sacramentskapel: three roofs side by side; east wall stands free above the low vestry
  tent(12, 17.4, 20.3, 29.2, 20.4, 24.4, 3); tent(17.4, 22.6, 20.3, 29.2, 20.4, 24.3, 3); { const q = [[22.6, 20.3], [30.1, 20.4], [30.1, 27], [28, 29], [22.6, 29.2]], t = [26.3, 24.3, 25]; q.forEach((p, i) => { const e = q[(i + 1) % q.length]; slope([[...p, 20.4], [...e, 20.4], t], [frame(p, e).n[0], frame(p, e).n[1]]); }); }
  { const F = frame([30.3, 20.5], [30.3, 27.1]); bay(F, .4, 3.4, 10, { sill: 12.6, lights: 2, plinth: false, za: 18.3, k: 3 }); bay(F, 3.4, F.l, 10, { sill: 12.6, lights: 2, plinth: false, za: 18.3, k: 3 }); pin(30.7, 23.9, 19.7, 5.4, .42, { q: 3 }); pin(30.6, 27.2, 19.7, 5.4, .42, { q: 3 }); }
  // choir chapels behind the sacristy (south) and behind the vestry (north): above the low roofs only
  { const S = [[12.3, -19.1], [17.3, -18.9], [22.6, -18.5], [27.7, -17.9], [32.4, -17.1], [39.1, -15.7]], N = [[39.1, 17.1], [34.3, 18.7], [30.3, 20.5]];
    for (const Q of [S, N]) for (let i = 0; i + 1 < Q.length; i++) { const F = frame(Q[i], Q[i + 1]); bay(F, 0, F.l, 9.5, { sill: Q === S ? 13.4 : 12.4, plinth: false, za: 18.2, lights: Q === S && i < 4 ? 3 : 2, k: 3 }); if (i) { const n = F.n, p = Q[i]; prism(rectP(p[0] + n[0] * .5, p[1] + n[1] * .5, .5, .8, Math.atan2(F.d[1], F.d[0])), 9.5, 20.2, L.STONE, ST); pin(p[0] + n[0] * .6, p[1] + n[1] * .6, 20.2, 5, .4, { q: 3 }); } }
    slope([[27.8, -12.9, 21], [27.8, -17.6, 20], [32.4, -16.9, 20], [...po(13.6, -74), 21]], [.2, -1]); slope([[32.4, -16.9, 20], foot[124].concat(20), [...po(13.6, -74), 21]], [.4, -1]);
    slope([[27.8, 13.8, 21], [27.8, 20.4, 20], [30.3, 20.4, 20], [34.3, 18.6, 20], [...po(13.6, 74), 21]], [.2, 1]); slope([[34.3, 18.6, 20], foot[179].concat(20), [...po(13.6, 74), 21]], [.4, 1]); }

  // ================================================================ transept
  const TW = -7.1, TE = 7.6, TX = .25, TZ = 44.5, VN = 25.6, VS = -25.2;
  for (const e of [-1, 1]) { const u = e < 0 ? TW : TE; for (const [v0, v1] of [[-13.5, -HW], [-19.7, -13.5], [-24.2, -19.7], [HW, 13.7], [13.7, 20.3], [20.3, 24.6]]) { const F = e > 0 ? frame([u, v0], [u, v1]) : frame([u, v1], [u, v0]), end = v1 === -HW || v0 === HW; bay(F, 0, F.l, 19.5, { ...clere, marg: .55, gable: !end, lights: 3, k: 3 }); if (!end) { const p = v0 < 0 ? v1 : v0; pin(u + e * .2, p, 34.3, 4.1, .27, { q: 1 }); } }
    for (const s of [-1, 1]) { const x = u - e * .45; slope([[x, s * 6.2, EAVE], [x, s < 0 ? VS : VN, EAVE], [TX, s < 0 ? VS : VN, TZ], [TX, s * 6.2, TZ]], [e, 0]); } }

  // ---------------------------------------------------------------- crossing tower
  { const a = 6.25; for (const F of [frame([-a, -a], [a, -a]), frame([a, -a], [a, a]), frame([a, a], [-a, a]), frame([-a, a], [-a, -a])]) {
      const m = a; rect(F, 0, 2 * a, 33, 38, L.STONE, CT);
      if (far) { rect(F, 0, 2 * a, 38, 50.6, L.GOTHIC, CT, 0, { uv: [[0, 0], [2, 0], [2, 1], [0, 1]] }); rect(F, 0, 2 * a, 50.6, 52.2, L.STONE, DK, .15); continue; }
      for (const d of [-1, 1]) { const s0 = d < 0 ? 0 : m, c = m + d * 2.3; opening(F, s0, s0 + a, 38, 46.5, { a: c - 1.7, b: c + 1.7, sill: 38.4, zs: 43, za: 46, lights: 2, dep: .5, inset: .25, col: CT, rev: DK });
        // rose window above
        rect(F, s0, s0 + a, 46.5, 50.4, L.STONE, CT); const q = range(12, (i) => [c + 1.42 * Math.cos(i * PI / 6), 48.35 + 1.42 * Math.sin(i * PI / 6)]), U = glassUV(F, c - 1.42, c + 1.42, 46.9, 49.8); flat(F, q, L.WIN_LEAD, LIGHT, .05, { uv: q.map(U), shade: .8 }); ring(F, c, 48.35, 1.66, .3, 14, .14, CT, 1); for (let i = 0; i < 4; i++) ring(F, c + .72 * Math.cos(i * PI / 2 + H4), 48.35 + .72 * Math.sin(i * PI / 2 + H4), .66, .1, 5, .1, CT, .95); }
      bar(F.at(m, 36, 0), F.at(m, 50.4, 0), .5, .35, F.n, CT); band(F, 0, 2 * a, 50.3, 50.9, .25, DK, { under: true }); balus(F, 1.4, 2 * a - 1.4, 51, 1.35, .15); { const p = F.at(m, 0, .2); pin(p[0], p[1], 50.9, 3.9, .24); }
    }
    slope([[-a, -a, 51], [a, -a, 51], [a, a, 51], [-a, a, 51]], [0, 0], LEADC, L.LEAD);
    for (const p of [-1, 1]) for (const q of [-1, 1]) { const u = p * 5.95, v = q * 6; tube(u, v, far ? [[1.7, 33], [1.55, 52.3]] : [[1.75, 33], [1.75, 41], [1.6, 41.3], [1.6, 47], [1.5, 47.3], [1.5, 52.2]], 8, L.STONE, CT, { cap: false });
      if (far) { tube(u, v, [[1.5, 52.3], [1.5, 55.4]], 8, L.PLAIN, mix(CT, DARK, .4), {}); tube(u, v, [[1.75, 55.4], [1.4, 57], [0, 58.6]], 8, L.SLATE, SLATE, {}); continue; }
      tube(u, v, [[1.5, 52.2], [1.68, 52.4], [1.68, 52.6], [1.45, 52.7]], 8, L.STONE, DK, { shade: 1 }); tube(u, v, [[1.05, 52.6], [1.05, 55.3]], 8, L.PLAIN, DARK, { shade: .5 });
      for (let i = 0; i < 8; i++) { const w = i * H4 + PI / 8, n = [Math.cos(w), Math.sin(w), 0], b = [u + n[0] * 1.3, v + n[1] * 1.3]; bar([...b, 52.6], [...b, 55.2], .34, .16, n, CT); const z = i * H4, m = [Math.cos(z), Math.sin(z)]; if (m[0] * p > -.1 && m[1] * q > -.1 || i % 2 === 0) for (const y of [36.5, 42.6, 48.4]) { const G = frame([u + m[0] * 1.62 + m[1] * .3, v + m[1] * 1.62 - m[0] * .3], [u + m[0] * 1.62 - m[1] * .3, v + m[1] * 1.62 + m[0] * .3]); flat(G, [[0, y], [.6, y], [.6, y + 2], [.3, y + 2.6], [0, y + 2]], L.PLAIN, DARK, y > 47 ? -.08 : y > 41 ? .05 : .08, { shade: .5 }); } }
      tube(u, v, [[1.45, 55.1], [1.72, 55.3], [1.72, 55.55], [1.62, 55.6]], 8, L.STONE, CT, { shade: 1 }); tube(u, v, [[1.66, 55.55], [1.62, 56.3], [1.3, 57.2], [.7, 57.85], [0, 58.1]], 8, L.SLATE, SLATE, { shade: 1 }); lathe(u, v, [[.1, 58], [.08, 58.7], [.26, 58.95], [.08, 59.2], [0, 60]], 4, IRON);
      for (const [x, y] of [[p, 0], [0, q]]) { pin(u + x * 1.7, v + y * 1.7, 41, 9, .24, { q: 1 }); } }
    // bell-shaped roof and lantern
    tube(0, 0, far ? [[5.6, 51.1], [4.4, 54.4], [1.7, 57.6]] : [[5.7, 51.1], [5.2, 52.8], [4.4, 54.4], [3.3, 55.9], [2.1, 57.1], [1.8, 57.9]], 8, L.SLATE, SLATE, { shade: 1, sc: 3.2 });
    if (far) { tube(0, 0, [[1.5, 57.8], [1.5, 63]], 8, L.PLAIN, mix(LEADC, DARK, .3), {}); tube(0, 0, [[1.9, 63], [1.5, 64.7], [0, 66]], 8, L.SLATE, SLATE, {}); } else {
      tube(0, 0, [[1.8, 57.8], [2.15, 58], [2.15, 58.2], [1.7, 58.3]], 8, L.LEAD, LEADC, { shade: 1 }); for (let i = 0; i < 8; i++) { const w = i * H4 + PI / 8, n = [Math.cos(w), Math.sin(w), 0]; bar([n[0] * 1.45, n[1] * 1.45, 58.1], [n[0] * 1.45, n[1] * 1.45, 63.1], .28, .2, n, LEADC); bar([n[0] * 2, n[1] * 2, 58.1], [n[0] * 1.95, n[1] * 1.95, 61.6], .14, .14, n, LEADC); lathe(n[0] * 2.05, n[1] * 2.05, [[.12, 61.5], [.2, 61.9], [0, 62.9]], 4, LEADC); const F = frame([1.5 * Math.cos(w), 1.5 * Math.sin(w)], [1.5 * Math.cos(w + H4), 1.5 * Math.sin(w + H4)]); balus(F, 0, F.l, 58.2, .9, 0, LEADC, .8); rect(F, 0, F.l, 61.7, 62.05, L.PLAIN, LEADC); }
      tube(0, 0, [[1.6, 62.8], [2, 63.1], [2, 63.35], [1.9, 63.4]], 8, L.LEAD, LEADC, { shade: 1 }); tube(0, 0, [[1.95, 63.35], [1.85, 64.1], [1.45, 65], [.8, 65.7], [0, 66]], 8, L.SLATE, SLATE, { shade: 1 }); lathe(0, 0, [[.16, 65.9], [.3, 66.3], [.1, 66.6], [.07, 67.4]], 4, IRON); bar([0, 0, 66.5], [0, 0, 69.6], .13, .13, [1, 0, 0], IRON); bar([0, -.95, 68.5], [0, .95, 68.5], .12, .12, [1, 0, 0], IRON); }
  }

  // ---------------------------------------------------------------- north transept front
  /** Tall corner turret of a transept front: shaft in stages with a cluster of pinnacles. */
  function turret(u, v, r, z0, z1, top, { slits = [] } = {}) {
    const S = far ? [[r, z0], [r * .92, z1]] : [[r, z0], [r, lerp(z0, z1, .33)], [r * .93, lerp(z0, z1, .35)], [r * .93, lerp(z0, z1, .68)], [r * .86, lerp(z0, z1, .7)], [r * .86, z1]]; tube(u, v, S, 8, L.STONE, ST, { cap: true });
    if (far) return pin(u, v, z1, top - z1, r * .55, { q: 1 });
    for (const [y, f] of [[.33, 1], [.68, .93], [.985, .86]]) tube(u, v, [[r * f, lerp(z0, z1, y) - .3], [r * f + .18, lerp(z0, z1, y)], [r * f - .05, lerp(z0, z1, y) + .4]], 8, L.STONE, DK, { shade: 1 });
    for (const w of new Set(slits.map(([a]) => a))) for (const [y0, y1, f] of [[.02, .29, 1], [.37, .63, .93], [.72, .95, .86]]) { const n = [Math.cos(w), Math.sin(w)], q = r * f * Math.cos(PI / 8), t = r * f * .36, F = frame([u + n[0] * q + n[1] * t, v + n[1] * q - n[0] * t], [u + n[0] * q - n[1] * t, v + n[1] * q + n[0] * t]); panels(F, 0, F.l, lerp(z0, z1, y0), lerp(z0, z1, y1), 2); const g2 = F.at(F.l / 2, 0, .1); pin(g2[0], g2[1], lerp(z0, z1, y1) - 2.6, 4.6, .15, { q: 0 }); }
    pin(u, v, z1, top - z1, r * .4, { q: 3 }); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + H4, x = u + Math.cos(w) * r * .95, y = v + Math.sin(w) * r * .95; pin(x, y, z1 - 2.6, (top - z1) * .62 + 2.6, r * .2, { q: 1 }); bar([x, y, z1 + 1.6], [u + Math.cos(w) * r * .3, v + Math.sin(w) * r * .3, z1 + 3.2], .14, .2, [0, 0, 1], PK); }
    for (const [w, y] of slits) { const n = [Math.cos(w), Math.sin(w)], F = frame([u + n[0] * (r * .95) + n[1] * .28, v + n[1] * (r * .95) - n[0] * .28], [u + n[0] * (r * .95) - n[1] * .28, v + n[1] * (r * .95) + n[0] * .28]); flat(F, [[0, y], [.56, y], [.56, y + 1.9], [.28, y + 2.4], [0, y + 1.9]], L.PLAIN, DARK, .04, { shade: .5 }); }
  }
  /** Traceried transept gable. */
  function gable(F, m, hw, z0, z1, relief) {
    flat(F, [[m - hw, z0], [m + hw, z0], [m, z1]], L.STONE, MID); if (far) return; const B = { ...F };
    for (const d of [-1, 1]) { bar(F.at(m + d * (hw + .25), z0, 0), F.at(m, z1 + .4, 0), .5, .45, F.n, PK); const n = 4; for (let i = 0; i < n; i++) { const t = (i + .35) / n, s = m + d * hw * (1 - t), z = lerp(z0, z1, t), p = B.at(s, 0, .3); pin(p[0], p[1], z - 1.2, 4.6 - i * .15, .2, { q: 2 }); const q = (i + .85) / n, s2 = m + d * hw * (1 - q); if (i < n - 1) bar(F.at(s, z + 1.9, .2), F.at(s2, lerp(z0, z1, q) + .9, .2), .14, .18, F.n, PK); } }
    if (relief) { const c = z0 + 3.5; const q = range(16, (i) => [m + 1.9 * Math.cos(i * PI / 8), c + 1.9 * Math.sin(i * PI / 8)]); flat(F, q, L.RELIEF, LIGHT, .06, { uv: q.map(([s, z]) => [(s - m) / 4.4, (z - c) / 4.4]), shade: .8 }); ring(F, m, c, 2.3, .36, 16, .2, PK, 1); for (let i = 0; i < 5; i++) { const p = F.at(m + (i - 2) * .62, 0, .3); figure(p[0], p[1], c - 1.05 + (i === 2 ? .45 : 0), 1.7 - Math.abs(i - 2) * .12); } }
    { const p = F.at(m, 0, .1); pin(p[0], p[1], z1 - .4, 3.6, .3, { q: 2 }); }
  }
  { // outline 218..257 going west: flanking piers, deep portal between them
    const pier = (ids, z, extra) => { const P = ids.map((i) => typeof i === 'number' ? foot[i] : i); prism(P, Z0, 10.6, L.STONE, BASE, { cap: false }); prism(P, 10.6, z, L.STONE, ST); extra?.(P); };
    pier([218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, [5.2, 26], [8, 26]], 19.6); pier([243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, [-7.5, 26], [-4, 26]], 19.6);
    pier([257, 258, 259, [-7.4, 24.6]], 27); { const F = wallAt(257), G = wallAt(258); for (const [y0, y1] of [[11, 17], [18.6, 25.8]]) { panels(F, .2, F.l - .1, y0, y1, 3); panels(G, .1, G.l - .1, y0, y1, 3); } for (const [Q, z] of [[F, 17.6], [G, 17.6], [F, 26.6], [G, 26.6]]) band(Q, 0, Q.l, z, z + .4, .14, DK, { under: true }); } pin(-8.7, 25.9, 27, 7.5, .5, { q: 3 }); if (!far) pin(-9.2, 25.4, 21, 5, .25);
    for (const [u, v] of [[-7.2, 30.4], [-5, 30.4], [5.4, 30.3], [7.7, 30.3]]) { pin(u, v, 19.6, 5.6, .3); if (!far) { prism(rectP(u, v + .15, .26, .26), 10.9, 19.6, L.STONE, MID, { cap: false }); } }
    // statue niches in the piers: two high tiers of figures under canopies
    if (!far) for (const u of [-6.1, 6.55]) { const F = frame([u + .85, 30.62], [u - .85, 30.62]); opening(F, -.1, 1.8, 9.6, 19.4, { a: .15, b: 1.55, sill: 10, zs: 17.2, za: 18.4, dep: .3, inset: .14, back: DK, lights: 0 }); rect(F, .05, 1.65, 6.6, 9.5, L.STONE, MID, .04, { shade: .8 }); for (const z of [7.6, 10.7, 13.7]) for (const s of [.45, 1.25]) { const p = F.at(s, 0, z < 9 ? .28 : .05); figure(p[0], p[1], z + .45, 1.75, MID, 1); lathe(p[0], p[1], [[.05, z - .05], [.3, z + .42], [0, z + .46]], 4, MID, { rot: 0 }); lathe(p[0], p[1], [[.32, z + 2.3], [.2, z + 2.6], [0, z + 3.05]], 4, DK, { rot: 0 }); } wimperg(F, .85, 1.1, 17.4, 21, .15, { crock: 3 }); }
    // portal: arch in front, splay, tympanum with figures, two doors and the middle post
    const F = frame([5.2, 28.15], [-4.6, 28.15]), a = 1.05, b = 8.7, D = frame([3.4, 26.36], [-2.8, 26.36]), A = arch(a, b, 11.2, 17.2, 6), z1 = 19.3;
    if (far) { rect(F, 0, F.l, 10, z1, L.STONE, ST); rect(D, 0, D.l, Z0, 10, L.PLAIN, WOOD, 0, { shade: .6 }); flat(F, [[a, 10], [b, 10], ...[...arch(a, b, 11.2, 17, 2)].reverse()], L.RELIEF, MID, .05, { shade: .6 }); } else {
      const mid = (a + b) / 2, l = A.slice(0, 7), r = A.slice(6); flat(F, [[0, Z0], [a, Z0], ...l, [mid, z1], [0, z1]], L.STONE, ST); flat(F, [[b, Z0], [F.l, Z0], [F.l, z1], [mid, z1], ...r], L.STONE, ST);
      const B = arch(0, D.l, 10.6, 15.4, 6), P0 = [[a, Z0], ...A, [b, Z0]].map(([s, z]) => F.at(s, z)), P1 = [[0, Z0], ...B, [D.l, Z0]].map(([s, z]) => D.at(s, z)), e = P0.length - 1, steps = 5;
      const N = P0.map((_, i) => { const p = P0[Math.max(0, i - 1)], q = P0[Math.min(e, i + 1)], du = q[0] - p[0], dz = q[2] - p[2], h = Math.hypot(du, dz); return [-dz / h, .6, du / h]; });
      // archivolts: stepped rings between the outer arch and the doors
      for (let j = 0; j < steps; j++) { const t0 = j / steps, t1 = (j + 1) / steps, R = (t, dv) => P0.map((p, i) => { const q = P1[i]; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) + dv, lerp(p[2], q[2], t)]; }); net([R(t0, 0), R(t0 + .11, .1), R(t1 - .03, .02), R(t1, 0)], range(4, (q) => N.map((n) => q === 1 ? [n[0] * .6, 1, n[2] * .6] : n)), [ST, MID, DK, DK], { sh: .98 - t0 * .32 }); }
      // figures in the splays
      for (const [s, t] of [[-1, .22], [-1, .55], [1, .22], [1, .55]]) for (const z of [8.4, 11.2]) { const i = s < 0 ? 1 : e - 1, p = P0[i], q = P1[i], u = lerp(p[0], q[0], t) + s * -.28 * (i === 1 ? 1 : 1), v = lerp(p[1], q[1], t) + .32; figure(u, v, z, 1.7, MID, 1); }
      rect(D, 0, D.l, 10.55, 10.95, L.STONE, ST, .12); flat(D, [[0, 10.9], [D.l, 10.9], ...[...B].reverse()], L.RELIEF, MID, .03, { sc: 3, shade: .72 }); for (let i = 0; i < 7; i++) { if (i === 3) continue; const p = D.at(.9 + i * .74, 0, .3); figure(p[0], p[1], 11.15, 1.55, MID, 1); } { const p = D.at(D.l / 2, 0, .35); figure(p[0], p[1], 13.2, 1.4, MID, 1); }
      for (const [x, y] of [[0, 2.7], [3.55, 6.2]]) { rect(D, x, y, Z0, 10.55, L.DOOR, WOOD, .02, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .72 }); } rect(D, 2.7, 3.55, Z0, 10.55, L.STONE, ST, .3); face([D.at(2.7, Z0, 0), D.at(2.7, Z0, .3), D.at(2.7, 10.55, .3), D.at(2.7, 10.55, 0)], [1, 0, 0], L.STONE, MID); face([D.at(3.55, Z0, 0), D.at(3.55, Z0, .3), D.at(3.55, 10.55, .3), D.at(3.55, 10.55, 0)], [-1, 0, 0], L.STONE, MID); { const p = D.at(3.12, 0, .45); figure(p[0], p[1], 7.9, 1.8, MID, 1); }
      ogee(F, a - .45, b + .45, 11.6, 17.9, 20.3, .2, { crock: 7 }); panels(F, 1.1, 3.2, 17.3, 18.9, 4); panels(F, F.l - 3.2, F.l - 1.1, 17.3, 18.9, 4); }
    band(F, 0, F.l, 19, 19.35, .2, DK, { under: true }); balus(F, 0, F.l, 19.4, 1.3, .12); face([F.at(0, 19.35, 0), F.at(F.l, 19.35, 0), F.at(F.l, 19.35, -2.4), F.at(0, 19.35, -2.4)], [0, 0, 1], L.STONE, DK);
    // great window, frieze, gallery, gable
    const G = frame([5.9, 26], [-5.2, 26]), c = G.l / 2; opening(G, 0, G.l, 19.3, 32.2, { a: c - 4.3, b: c + 4.3, sill: 20.2, zs: 24.6, za: 30.6, dep: .9, inset: .6, lights: 0, k: 7 });
    if (!far) { const o = -.9, x0 = c - 3.7, x1 = c + 3.7; bar(G.at(c, 20.5, o), G.at(c, 27.2, o), .42, .4, G.n, ST); tracery(G, x0, c - .2, 20.5, 25.2, 29, o, 4, ST); tracery(G, c + .2, x1, 20.5, 25.2, 29, o, 4, ST); for (const d of [-1, 1]) bar(G.at(c + d * .1, 26.6, o), G.at(c + d * 1.75, 29.4, o), .22, .2, G.n, ST); { const p = G.at(c, 0, .4); pin(p[0], p[1], 19.6, 4.2, .34, { q: 3 }); } }
    rect(G, 0, G.l, 32.2, 33.7, L.STONE, ST, .05); panels(G, .2, G.l - .2, 32.4, 33.5, 14, DARK, .1); for (const d of [-1, 1]) panels(G, c + d * 4.75 - .45, c + d * 4.75 + .45, 21, 31.4, 2); if (!far) { for (const d of [-1, 1]) bar(G.at(c + d * 5.25, 20, 0), G.at(c + d * 5.25, 31.7, 0), .22, .2, G.n, MID); bar(G.at(c - 5.3, 31.55, 0), G.at(c + 5.3, 31.55, 0), .22, .2, G.n, MID); } band(G, 0, G.l, 31.9, 32.2, .2, DK, { under: true }); band(G, 0, G.l, 33.6, 34, .25, DK, { under: true }); balus(G, 0, G.l, 34.1, 1.3, .2);
    gable(frame([5.9, 25.6], [-5.2, 25.6]), c, 5, 34.1, 44.7, true);
    turret(-6.35, 25.9, 1.75, 19, 35.6, 46.9, { slits: [[PI / 2, 22], [PI / 2, 27], [PI, 27], [PI / 2, 32]] }); turret(7.1, 25.9, 1.75, 19, 35.6, 46.9, { slits: [[PI / 2, 22], [PI / 2, 27], [0, 27], [PI / 2, 32]] }); }
  // north-west corner between transept and aisle
  { const P = [foot[267], foot[266], foot[265], foot[264], foot[263], foot[262], foot[261], foot[260], foot[259], [-7.2, 24.6], [-7.2, 20], [-12, 20]]; prism(P, Z0, 19.4, L.STONE, ST, { skip: [9, 10, 11] }); pin(-11.4, 24.1, 19.4, 5.2, .4, { q: 3 }); for (const [i, j] of [[264, 263]]) { const F = wallAt(j, i); balus(F, 0, F.l, 19.4, 1.2, -.1); } }

  // ================================================================ south transept with the open porch
  { const turretS = (ids, z) => { const P = ids.map((i) => typeof i === 'number' ? foot[i] : i); prism(P, Z0, 10.6, L.STONE, BASE, { cap: false }); prism(P, 10.6, z, L.STONE, ST); };
    turretS([61, 62, 63, 64, 65, 66, 67, 68, 69, 70, [-5.6, -27.9], [-5.6, -24.1]], 21.5); turretS([[6.7, -26], 88, 89, 90, 91, [7.4, -24.6]].map((p, i) => i === 1 ? [6.7, -28.2] : p), 21.5); turretS([91, 92, 93, [7.4, -24.5]], 21.5);
    turretS([57, 58, 59, 60, 61, [-9, -23.7]], 19.6); // small pier at the corner
    { const F = wallAt(55), G = wallAt(56); rect(F, 0, F.l, Z0, 19.6, L.STONE, ST); rect(G, 0, G.l, Z0, 10.6, L.STONE, BASE); opening(G, 0, G.l, 10.6, 19.6, { a: .6, b: 2.1, sill: 11.4, zs: 15.4, za: 17, lights: 2, dep: .4, inset: .2 }); balus(F, 0, F.l, 19.7, 1.2); balus(G, 0, G.l, 19.7, 1.2); slope([[-12, -21, 19.6], [-10.2, -21, 19.6], [-10.2, -23.7, 19.6], [-7, -23.7, 19.9], [-7, -18.9, 20.1], [-12, -18.9, 20.1]], [0, 0], LEADC, L.LEAD); buttress(52, 55, { h: 5.4 }); }
    // porch: arches on two sides, iron gates between the piers, dark vault and the doors behind
    const zt = 21.2, piers = [[71, 72, 73, 74, 75, 76, 77, [-5.6, -29.5]], [78, 79, 80, 81, [.6, -29.7], [-.3, -29.7]], [82, 83, 84, 85, 86, 87, 88, [5.9, -29.7]]];
    for (const p of piers) { const P = p.map((i) => typeof i === 'number' ? foot[i] : i); prism(P, Z0, 10.6, L.STONE, BASE, { cap: false }); prism(P, 10.6, zt, L.STONE, ST); }
    for (const [u, v, h] of [[-6.7, -30.6, 5.2], [.15, -30.9, 5.6], [7, -30.6, 5.2]]) { pin(u, v, zt, h, .36, { q: 3 }); if (!far) { const s = u > 5 ? .6 : u < -5 ? -.5 : 0; prism(rectP(u + s * .2, v - .55, .3, .3, H4), 11, 17.6, L.STONE, MID, { cap: false }); pin(u + s * .2, v - .55, 17.6, 3, .26, { q: 2 }); figure(u + s * .2, v - .95, 13, 1.7); } }
    const porchArch = (F, s0, s1, a, b, zs, za) => { const A = arch(a, b, zs, za, far ? 2 : 6), h = (A.length - 1) / 2, m = (a + b) / 2, y = 6.2; flat(F, [[s0, zs - .1], [a, zs - .1], ...A.slice(0, h + 1), [m, zt], [s0, zt]], L.STONE, ST); flat(F, [[b, zs - .1], [s1, zs - .1], [s1, zt], [m, zt], ...A.slice(h)], L.STONE, ST);
      if (a > s0 + .05) { rect(F, s0, a, y, zs - .1, L.STONE, ST); rect(F, b, s1, y, zs - .1, L.STONE, ST); }
      band(F, s0, s1, zt - .3, zt, .18, DK, { under: true }); balus(F, s0, s1, zt + .1, 1.35, .1); if (far) { rect(F, a, b, Z0, zs, L.PLAIN, DARK, -.6, { shade: .4 }); flat(F, [[a, zs], [b, zs], ...[...A].reverse()], L.PLAIN, DARK, -.6, { shade: .4 }); return; }
      const P = [[a, y], ...A, [b, y]], n = P.map((p, i) => { const q = P[Math.max(0, i - 1)], t = P[Math.min(P.length - 1, i + 1)], ds = t[0] - q[0], dz = t[1] - q[1], l = Math.hypot(ds, dz) || 1; return [F.d[0] * dz / l + F.n[0] * .3, F.d[1] * dz / l + F.n[1] * .3, -ds / l]; }); net([P.map(([s, z]) => F.at(s, z, 0)), P.map(([s, z]) => F.at(s, z, -.96))], [n, n], MID, { sh: (r) => r ? .6 : .95 });
      { const back = (p) => face(p.map(([s, z]) => F.at(s, z, -.96)), F.n.map((x) => -x), L.STONE, MID, { shade: .42 }), t = 20.45; back([[s0 - .5, y], [a, y], ...A.slice(0, h + 1), [m, t], [s0 - .5, t]]); back([[b, y], [s1 + .5, y], [s1 + .5, t], [m, t], ...A.slice(h)]); }
      if (s1 - s0 > 3) { ogee(F, a - .2, b + .2, zs + .3, za + .5, zt + 2.4, .2); panels(F, s0 + .1, s0 + 1.7, zt - 2.1, zt - .5, 3); panels(F, s1 - 1.7, s1 - .1, zt - 2.1, zt - .5, 3); // cusps along the arch
        for (let i = 1; i < P.length - 1; i++) { const p = P[i], q = P[i + 1]; if (i > P.length - 3) break; const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], t = [(m - c[0]) * .16, -.42]; fin(F.at(p[0], p[1], -.2), F.at(q[0], q[1], -.2), F.at(c[0] + t[0], c[1] + t[1], -.2), F.n, DK); } }
      // iron gate, 2.6 m
      const k = Math.round((b - a) / .22); for (let i = 0; i <= k; i++) { const s = lerp(a, b, i / k); net([[-.03, 0], [.03, 0]].map(([d]) => [F.at(s + d, Z0, -.12), F.at(s + d, 8.65 + (i % 4 ? 0 : .25), -.12)]), [[F.n, F.n], [F.n, F.n]], IRON); } for (const z of [6.6, 7.6, 8.4]) rect(F, a, b, z, z + .09, L.PLAIN, IRON, -.1, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]], shade: 1 }); rect(F, a, b, Z0, 6.45, L.PLAIN, IRON, -.1, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]], shade: 1 }); };
    { const F = wallAt(77), G = wallAt(81), W = wallAt(70), E = wallAt(88); porchArch(F, 0, F.l, .25, F.l - .25, 14.6, 19.2); porchArch(G, 0, G.l, .25, G.l - .25, 14.6, 19.2); porchArch(W, 0, W.l, .06, W.l - .06, 15.6, 18.4); porchArch(E, 0, E.l, .06, E.l - .06, 15.6, 18.4); }
    slope([[-7, -26.3, 21.6], [7.4, -26.3, 21.6], [7.4, -30, 21], [-7, -30, 21]], [0, -.2], LEADC, L.LEAD); if (!far) face([[-6.4, -26.3, 20.4], [6.8, -26.3, 20.4], [6.8, -30.3, 20.4], [-6.4, -30.3, 20.4]], [0, 0, -1], L.STONE, MID, { shade: .45 });
    // inner wall of the porch with the doors and the window over them (starts above the collision height: the gates stop the player)
    if (!far) { dim = .42; const F = frame([-6.4, -26.6], [6.8, -26.6]); for (const c of [3.3, 9.9]) { opening(F, c - 3.3, c + 3.3, 7.3, 20.4, { a: c - 1.7, b: c + 1.7, sill: 12.2, zs: 16.2, za: 19, lights: 3, dep: .4, inset: .2, rev: MID, col: MID }); rect(F, c - 1.5, c + 1.5, 7.31, 11.3, L.DOOR, WOOD, .06, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .6 }); } face([[-6.4, -26.6, 7.3], [6.8, -26.6, 7.3], [6.8, -30.3, 6.3], [-6.4, -30.3, 6.3]], [0, 0, 1], L.STONE, DK, { shade: 1 }); dim = 1; }
    // front above the porch
    const G = frame([-5.6, -26.1], [5.5, -26.1]), c = G.l / 2; opening(G, 0, G.l, 21, 34.6, { a: c - 4.5, b: c + 4.5, sill: 22.4, zs: 26.6, za: 32.4, dep: .9, inset: .6, lights: 0, k: 7 });
    if (!far) { const o = -.9; bar(G.at(c, 22.6, o), G.at(c, 28.4, o), .42, .4, G.n, ST); tracery(G, c - 3.9, c - .2, 22.6, 27, 30.8, o, 3, ST); tracery(G, c + .2, c + 3.9, 22.6, 27, 30.8, o, 3, ST); const A = arch(c - 5.1, c + 5.1, 27, 33.9, 6), B = arch(c - 4.75, c + 4.75, 27, 33.3, 6); net([A, B].map((q) => q.map(([s, z]) => G.at(s, z, .22))), [A, B].map((q) => q.map(() => G.n)), DK); }
    band(G, 0, G.l, 34.2, 34.6, .22, DK, { under: true });
    if (far) rect(G, 0, G.l, 34.6, 37.2, L.STONE, MID); else { rect(G, 0, G.l, 34.6, 37.2, L.PLAIN, DARK, -.35, { shade: .45 }); for (let i = 0; i < 7; i++) { const s = lerp(.55, G.l - .55, i / 6), p = G.at(s, 0, -.05); bar(G.at(s, 34.6, -.35), G.at(s, 37, -.35), .4, .5, G.n, ST); pin(p[0], p[1], 36.9, 3.8, .2, { q: 1 }); if (i < 6) for (const d of [.33, .67]) bar(G.at(lerp(s, s + (G.l - 1.1) / 6, d), 34.6, -.35), G.at(lerp(s, s + (G.l - 1.1) / 6, d), 36.6, -.35), .13, .2, G.n, ST); } rect(G, 0, G.l, 36.6, 37.2, L.STONE, ST, .05); band(G, 0, G.l, 36.9, 37.2, .2, DK); }
    gable(frame([-5.6, -25.3], [5.5, -25.3]), c, 4.9, 37.2, 45.4, false); face([G.at(0, 37.2, .05), G.at(G.l, 37.2, .05), G.at(G.l, 37.2, -.85), G.at(0, 37.2, -.85)], [0, 0, 1], L.STONE, DK);
    if (!far) { const F = frame([-5.6, -25.3], [5.5, -25.3]); for (const [s, z, h] of [[c, 40.8, 2.3], [c - 1.7, 38.6, 1.9], [c + 1.7, 38.6, 1.9], [c, 38, 1.7]]) { const p = F.at(s, 0, .35); figure(p[0], p[1], z, h); lathe(p[0], p[1], [[.05, z - .5], [.32, z - .05], [.32, z], [0, z]], 4, MID, { rot: 0 }); lathe(p[0], p[1], [[.34, z + h + .1], [.3, z + h + .4], [0, z + h + 1.3]], 4, PK, { rot: 0 }); } figure(TX - .1, -25.2, 47, 2.2, COPPER); }
    turret(-7.1, -25.6, 1.8, 20.6, 36.2, 45.8, { slits: [[-PI / 2, 24], [-PI / 2, 30], [PI, 26], [PI, 31]] }); turret(7, -25.6, 1.75, 20.6, 36.2, 45.8, { slits: [[-PI / 2, 24], [-PI / 2, 30], [0, 26]] }); }

  // ================================================================ sacristy (south of the choir): low, steep gables over the windows
  { const zg = 10.7, zr = 14.1, bays = [[12.3, 17.2], [17.2, 22.7], [22.7, 27.9], [27.9, 33.2], [33.2, 37.3]], low = { st: [8.4, 10], z: 11, h: 4, r: .3, q: 1, nic: 0, k: [1, .9, .8] };
    const gab = (F, s0, s1, m, hw, win = true) => { flat(F, [[s0, Z0], [s1, Z0], [s1, zg], ...(m + hw < s1 ? [[m + hw, zg]] : []), [m, zr + .5], ...(m - hw > s0 ? [[m - hw, zg]] : []), [s0, zg]], L.STONE, ST); if (win && !far) { const a = m - .72, b = m + .72, A = arch(a, b, 9.6, 11, 3), p = [[a, 7.7], [b, 7.7], ...[...A].reverse()], U = glassUV(F, a, b, 7.7, 11); flat(F, p, L.WIN_LEAD, LIGHT, .045, { uv: p.map(U), shade: .8 }); tracery(F, a, b, 7.7, 9.8, 11, .05, 2, ST); const H = arch(a - .16, b + .16, 9.6, 11.2, 3); net([A, H].map((q) => q.map(([s, z]) => F.at(s, z, .12))), [A, H].map((q) => q.map(() => F.n)), MID); band(F, a - .2, b + .2, 7.4, 7.55, .12, DK); } wimperg(F, m, hw, zg - .1, zr + .7, .1, { crock: 4, fin: 1.3 }); };
    { const F = wallAt(97); rect(F, 0, .75, Z0, zg, L.STONE, ST); rect(F, 0, .96, zg, 20.2, L.STONE, ST); gab(F, .75, F.l, 3.3, 2.3); } { const F = wallAt(101); gab(F, 0, F.l, 2.4, 2.4, true); } { const F = wallAt(105); gab(F, 0, F.l, 1.6, 1.6); } { const F = wallAt(109); gab(F, 0, F.l, F.l / 2, 2.3); } { const F = wallAt(113); gab(F, 0, F.l, F.l / 2, 1.6); } { const F = wallAt(117); gab(F, 0, F.l, F.l / 2, 1.55); } { const F = wallAt(121); gab(F, 0, F.l, F.l / 2, 1.85); }
    for (const [i, j] of [[98, 101], [106, 109], [110, 113], [114, 117], [118, 121]]) if (!far) buttress(i, j, low); else { const F = wallAt(i, j); rect(F, 0, F.l, Z0, 11, L.STONE, ST); } { prism([foot[122], foot[123], foot[124], [38.6, -16]], Z0, 19.9, L.STONE, ST); }
    // roofs: saddle per bay
    for (const [a, b] of bays) { const m = (a + b) / 2, r = b > 37; for (const e of [-1, 1]) slope([[e < 0 ? a : b, -24.5, zg], [m, r ? -24.3 : -24.45, zr], [m, -17.6, zr], [e < 0 ? a : b, -17.6, zg]], [e, 0]); }
    slope([[37.3, -24.2, zg], foot[118].concat(zg), foot[121].concat(zg), foot[122].concat(zg), [37.3, -17, zr]], [1, -.3]);
    // porch
    const P = [102, 103, 104, 105].map((i) => foot[i]); prism(P, Z0, 8.7, L.STONE, ST, { skip: [3], capLa: L.LEAD, capCol: LEADC }); { const F = wallAt(103); band(F, 0, F.l, 8.4, 8.7, .1, DK); rect(F, .9, 2.4, 6.1, 8.2, L.DOOR, WOOD, .05, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .85 }); }
    // the tall chapel between transept and sacristy
    { const F = wallAt(93); rect(F, 0, F.l, Z0, 20.2, L.STONE, ST); buttress(94, 97, { z: 20.4, h: 4.6, r: .34, q: 2, nic: 0 }); balus(F, 0, F.l, 20.3, 1.2); const E = frame([12.3, -24.5], [12.3, -18.6]); bay(E, 0, E.l, 10, { sill: 13.6, plinth: false, za: 18.4, zg: 20.2, lights: 3, top: 22.4 }); pin(12.2, -24.4, 20.2, 5, .4, { q: 3 }); } }
  // ---------------------------------------------------------------- vestry (north-east): low polygon with a copper roof and an openwork balustrade
  { const z = 9.8; prism([foot[179], foot[180], foot[181], [38.3, 18]], Z0, z + 1.4, L.STONE, ST); for (const [i, j] of [[182, 185], [186, 189]]) buttress(i, j, { z: 11.2, h: 2.6, r: .24, st: [7.4, 9.6], q: 1, nic: 0, k: [1, .95, .9] }); buttress(190, 194, { z: 11.2, h: 2.6, r: .24, st: [7.4, 9.6], q: 1, nic: 0, k: [1, .95, .9] }); { const P = [194, 195, 196, 197].map((i) => foot[i]); prism([...P, [31.4, 26.4]], Z0, 19.7, L.STONE, ST, { skip: [3, 4] }); }
    for (const i of [181, 185, 189]) { const F = wallAt(i), m = F.l / 2; if (far) rect(F, 0, F.l, Z0, z, L.STONE, ST); else { opening(F, 0, F.l, Z0, z, { a: m - .75, b: m + .75, sill: 7.5, zs: 8.2, za: 9.3, lights: 2, dep: .3, inset: .15, k: 3 }); band(F, 0, F.l, 7.05, 7.2, .1, MID); for (const d of [-1, 1]) for (const [r, o] of [[1.25, 0], [.85, .35]]) ring(F, m + d * (1.2 + o * .4), 8.7, r * .5, .09, 7, .06, MID, 1, 0, PI); } band(F, 0, F.l, z - .25, z, .14, DK, { under: true }); balus(F, 0, F.l, z + .1, 1.4, .08, DK, .62); }
    const P = [[30.4, 20.5], [30.4, 26.9], foot[190], foot[186], foot[182], foot[181], [38.6, 17.4], [34.3, 18.7]]; face(P.map((p) => [...p, z]), [0, 0, 1], L.LEAD, LEADC, { shade: 1 }); tube(35.3, 22, [[2.75, z], [2.6, z + .5], [.12, 14.3]], 8, L.LEAD, COPPER, { shade: 1 }); figure(35.3, 22, 14.2, 1.6, DK); }

  // ================================================================ west front, chapels beside the tower, stair turret
  { const zt = 18.6, west = { z: 17.6, h: 0, st: [10.2, 14.6], nic: 0, k: [1, .8, .62] }, W = (i, o, s) => { const F = wallAt(i); if (o) bay(F, 0, F.l, Z0, { zg: zt, za: 16.8, bal: 1.25, gable: 0, ...o }); else { rect(F, 0, F.l, Z0, 10.6, L.STONE, BASE); rect(F, 0, F.l, 10.6, zt, L.STONE, ST); band(F, 0, F.l, zt - .28, zt, .16, DK, { under: true }); balus(F, 0, F.l, zt + .08, 1.25, .08); } s?.(F); };
    W(303, { marg: 2, lights: 3 }); W(307, null); W(311, { marg: 1.9, lights: 3 }); W(0, { marg: .75, lights: 3 });
    // blind windows beside the portal
    for (const i of [315, 323]) { const F = wallAt(i), m = F.l / 2; rect(F, 0, F.l, Z0, 10.6, L.STONE, BASE); band(F, 0, F.l, Z0, Z0 + 1.6, .12, MID); opening(F, 0, F.l, 10.6, zt, { a: m - 1.05, b: m + 1.05, sill: 10.61, zs: 14.8, za: 16.7, dep: .35, inset: .14, lights: 3, back: MID, trac: ST }); band(F, 0, F.l, zt - .28, zt, .16, DK); balus(F, 0, F.l, zt + .08, 1.25, .08); }
    { // portal in the tower
      const F = wallAt(319), m = F.l / 2; opening(F, 0, F.l, 10.3, zt, { a: m - 1.9, b: m + 1.9, sill: 10.301, zs: 13.6, za: 17.3, dep: .5, inset: .42, lights: 3, k: 6 }); rect(F, 0, m - 1.9, Z0, 10.3, L.STONE, ST); rect(F, m + 1.9, F.l, Z0, 10.3, L.STONE, ST);
      if (far) rect(F, m - 1.9, m + 1.9, Z0, 10.3, L.PLAIN, WOOD); else { for (const e of [-1, 1]) { const x = m + e * 1.9, y = m + e * 1.35; face([F.at(x, Z0, 0), F.at(y, Z0, -.3), F.at(y, 10.3, -.3), F.at(x, 10.3, 0)], [-e * F.d[0] + F.n[0], -e * F.d[1] + F.n[1], 0], L.STONE, MID, { shade: .85 }); for (const z of [11, 12.9]) { const p = F.at(m + e * 1.72, 0, .02); figure(p[0], p[1], z, 1.3, MID); } } rect(F, m - 1.35, m + 1.35, Z0, 9.7, L.DOOR, WOOD, -.3, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .78 }); rect(F, m - 1.35, m + 1.35, 9.7, 10.3, L.STONE, ST, -.3); rect(F, m - 1.9, m + 1.9, 9.5, 10.75, L.STONE, MID, -.52, { shade: .8 }); face([F.at(m - 1.9, 10.3, 0), F.at(m + 1.9, 10.3, 0), F.at(m + 1.35, 10.3, -.5), F.at(m - 1.35, 10.3, -.5)], [0, 0, 1], L.STONE, MID); }
      band(F, 0, F.l, zt - .28, zt, .16, DK); balus(F, 0, F.l, zt + .08, 1.25, .08); }
    for (const [i, j] of [[304, 307], [308, 311], [312, 315], [324, 0]]) { buttress(i, j, west); const F = wallAt(i, j); rect(F, 0, F.l, 15, zt, L.STONE, ST); band(F, 0, F.l, zt - .28, zt, .16, DK); balus(F, 0, F.l, zt + .08, 1.25, .08); } for (const [i, j] of [[316, 319], [320, 323]]) { buttress(i, j, { ...west, z: 18.3, h: 2.6, r: .26, q: 1 }); const F = wallAt(i, j); rect(F, 0, F.l, 15, zt, L.STONE, ST); balus(F, 0, F.l, zt + .08, 1.25, .08); }
    { const i = 298, j = 303; buttress(i, j, { ...west, z: 18.4, h: 4.4, r: .36, q: 2 }); const F = wallAt(i, j); balus(F, 0, F.l, zt + .4, 1.25, .08); } pin(-60, 21.4, 18.4, 4, .36, { q: 2 }); pin(-60.7, 14.7, 17.6, 3.6, .3, { q: 2 });
    face([[-60.8, -7, zt], [-60.8, 21, zt], [-60, 21, zt], [-60, -7, zt]], [0, 0, 1], L.STONE, DK);
    // north-west chapel roofs
    slope([[-59.6, 6.3, 18.8], [-59.6, 21.2, 18.8], [-56.2, 18.2, 23.7], [-55.6, 6.3, 23.8]], [-1, 0]); slope([[-51.6, 6.3, 18.3], [-52.3, 21.2, 18.2], [-56.2, 18.2, 23.7], [-55.6, 6.3, 23.8]], [1, 0]); slope([[-59.6, 21.2, 18.8], [-52.3, 21.2, 18.2], [-56.2, 18.2, 23.7]], [0, 1]); slope([[-51.6, 6.3, 18.3], [-46.5, 6.3, 21.4], [-46.5, 20, 21.2], [-52.3, 20, 18.2]], [-1, 0]);
    // south-west chapel roof between tower and turret
    slope([[-60, -8.4, 18.7], [-59.9, -12.4, 18.7], [-55, -13, 23.6], [-55, -8.4, 23.9]], [-1, 0]); slope([[-51.6, -8.4, 18.6], [-51.6, -16, 18.6], [-55, -13, 23.6], [-55, -8.4, 23.9]], [1, 0]); slope([[-56.4, -16.1, 19], [-51.6, -16.1, 18.6], [-55, -13, 23.6]], [0, -1]);
    if (!far) { const F = frame([-58.2, -10], [-58.2, -11.4]); rect(F, 0, 1.4, 20.2, 21.7, L.PLAIN, DARK, 0, { shade: .5 }); face([F.at(-.15, 21.7, .2), F.at(1.55, 21.7, .2), F.at(.7, 22.6, -.9)], [-1, 0, 1], L.SLATE, SLATE); }
    // stair turret with its spire
    {
      for (const i of [4, 11]) { const F = wallAt(i), m = F.l / 2; rect(F, 0, F.l, Z0, 10.4, L.STONE, BASE); if (far) rect(F, 0, F.l, 10.4, 26.2, L.STONE, ST); else { opening(F, 0, F.l, 10.4, 17.6, { a: m - .72, b: m + .72, sill: 10.41, zs: 14.8, za: 16.2, dep: .22, inset: .1, lights: 2, back: MID, trac: ST }); band(F, 0, F.l, 17.3, 17.6, .16, DK); opening(F, 0, F.l, 17.6, 26.2, { a: m - .72, b: m + .72, sill: 18.4, zs: 23.6, za: 25.1, dep: .22, inset: .1, lights: 2, back: MID, trac: ST }); rect(F, m - .22, m + .22, 22, 23.1, L.PLAIN, DARK, .03, { shade: .5 }); } if (i === 4) rect(F, m - .55, m + .55, Z0, 8.6, L.DOOR, WOOD, .06, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .85 }); }
      for (const [i, j] of [[1, 4], [5, 8], [8, 11], [12, 15]]) { buttress(i, j, { z: 25.4, h: 0, st: [10.4, 17.6], nic: 0, k: [1, .9, .8] }); }
      for (const [a, b] of [[foot[4], foot[1]], [foot[11], foot[8]], [foot[8], foot[5]], [foot[15], foot[12]]]) { const F = frame(b, a); if (F.l > .05) rect(F, 0, F.l, 17, 26.2, L.STONE, ST); } { const F = frame([-56.4, -16.3], [-56.4, -11.9]); rect(F, 0, F.l, 17, 26.2, L.STONE, ST); const N = frame([-56.4, -11.9], [-60.5, -11.9]); rect(N, 0, N.l, 17, 26.2, L.STONE, ST); }
      const c = [-58.4, -14.15], e = 2.62; prism(rectP(...c, e - .2, e - .2), 25.9, 26.4, L.STONE, DK); face(rectP(...c, e - .2, e - .2).map((q) => [...q, 25.9]), [0, 0, -1], L.STONE, DK, { shade: .6 }); for (const [r0, z0, r1, z1] of [[e * 1.414, 26.4, 1.75, 28.2]]) tube(...c, [[r0, z0], [r1, z1]], 4, L.SLATE, SLATE, { rot: H4, shade: 1 }); tube(...c, [[1.85, 27.8], [.08, 35.4]], 8, L.SLATE, SLATE, { shade: 1 }); if (!far) lathe(...c, [[.12, 35.2], [.24, 35.6], [.1, 36], [.18, 36.5], [0, 37.4]], 4, DK); }
    // window wall above the little south-west porch, and the porch itself
    { const F = frame([-56.4, -16.3], [-51.9, -16.3]); rect(F, 0, 1.5, Z0, 10.6, L.STONE, BASE); rect(F, 1.5, F.l, 9, 10.6, L.STONE, BASE); bay(F, 0, F.l, 10.6, { sill: 10.6, za: 17.2, zg: zt, gable: 0, marg: .7, bal: 1.25, lights: 3 }); const G = frame([-51.9, -16.3], [-51.9, -19.2]); rect(G, 0, G.l, 9, 21, L.STONE, ST);
      const P = [foot[16], foot[17], foot[18], [-51.9, -16.3]]; prism(P, Z0, 8.7, L.STONE, ST, { skip: [2, 3], cap: false }); const t = [-53.4, -16.6, 10.3]; for (const [a, b, n] of [[P[0], P[1], [-1, 0]], [P[1], P[2], [0, -1]]]) slope([[a[0] + n[0] * .15, a[1] + n[1] * .15, 8.65], [b[0] + n[0] * .15, b[1] + n[1] * .15, 8.65], t], n); { const D = wallAt(17), m = D.l / 2; rect(D, m - .6, m + .6, Z0, 8.3, L.DOOR, WOOD, .05, { uv: [[.1, .02], [.9, .02], [.9, .7], [.1, .7]], shade: .85 }); } } }

  // ================================================================ west tower
  { const uc = -53.24, vc = -1.2, a = 7, b = 7.5, C = [[uc - a, vc - b], [uc + a, vc - b], [uc + a, vc + b], [uc - a, vc + b]];
    C.forEach((p, i) => { const F = frame(p, C[(i + 1) % 4]), l = F.l, m = l / 2, bays3 = [m - 4.35, m, m + 4.35];
      rect(F, 0, l, i === 3 ? 18.6 : 17, 24.8, L.BRICK, BRICK, 0, { sc: 3 });
      const small = (z) => { if (far) { rect(F, 0, l, z - 1.4, z + 4.4, L.BRICK, BRICK, 0, { sc: 3 }); for (const c of bays3) rect(F, c - .55, c + .55, z, z + 2.6, L.PLAIN, DARK, .06, { shade: .5 }); return; } bays3.forEach((c, k) => { opening(F, k ? c - 2.175 : 0, k < 2 ? c + 2.175 : l, z - 1.4, z + 4.4, { a: c - .95, b: c + .95, sill: z - .3, zs: z + 2, za: z + 3.05, dep: .28, inset: .12, lights: 0, back: BRICK2, la: L.BRICK, col: BRICK, rev: BRICK2, hood: false, k: 2 }); const o = -.24; for (const d of [-1, 1]) { const x = c + d * .4, q = [[x - .3, z], [x + .3, z], [x + .3, z + 1.7], [x, z + 2.25], [x - .3, z + 1.7]]; flat(F, q, L.PLAIN, DARK, o, { uv: q.map(() => [0, 0]), shade: .4 }); } bar(F.at(c, z - .1, -.26), F.at(c, z + 1.9, -.26), .17, .2, F.n, LIGHT); rect(F, c - .85, c + .85, z - .3, z, L.PLAIN, LIGHT, -.2, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] }); }); };
      small(26.2); small(32); band(F, -.12, l + .12, 30.35, 30.6, .19, BRICK2, { la: L.BRICK });
      if (!far) { const n = 34; net([[35.45, .02], [36.32, .2]].map(([z, o], r) => range(n + 1, (i) => F.at(lerp(0, l, i / n), r ? z : i & 1 ? z : z + .5, r ? o : .1))), [0, 1].map(() => range(n + 1, () => F.n)), BRICK2); }
      rect(F, 0, l, 36.3, 37, L.BRICK, BRICK, .2, { sc: 3 }); band(F, -.3, l + .3, 36.9, 37.25, .34, MID, { under: true, slope: 1 });
      // belfry: three tall bays between pilasters, two louvred windows above each other
      const zb = 37.2, zt = 50.7; if (far) { rect(F, 0, l, zb, zt, L.BRICK, BRICK, -.1, { sc: 3 }); for (const c of bays3) for (const [z0, z1] of [[38.9, 43.9], [45.1, 49.6]]) { const w = c === m ? 1.35 : .8; flat(F, [[c - w, z0], [c + w, z0], [c + w, z1 - 1], [c, z1], [c - w, z1 - 1]], L.PLAIN, DARK, -.03, { shade: .5 }); } } else bays3.forEach((c, k) => { const s0 = k ? c - 2.175 : 0, s1 = k < 2 ? c + 2.175 : l; for (const [z0, z1, y0, y1] of [[zb, 44.4, 38.9, 43.9], [44.4, zt, 45.1, 49.7]]) { const W2 = k === 1 ? 1.5 : .95; opening(F, s0, s1, z0, z1, { a: c - W2, b: c + W2, sill: y0, zs: y1 - W2 * 1.3, za: y1, dep: .5, inset: .12, lights: 0, back: DARK, la: L.BRICK, col: BRICK, rev: BRICK2, hood: false, k: 3, o: -.3 }); const parts = k === 1 ? [[-1.32, -.12], [.12, 1.32]] : [[-.8, .8]]; if (k === 1) bar(F.at(c, y0, -.75), F.at(c, y1 - .7, -.75), .24, .4, F.n, BRICK2); for (const [p0, p1] of parts) for (let q = 0; q < 5; q++) { const z = y0 + .4 + q * (y1 - y0 - 1.6) / 4.4; face([F.at(c + p0, z, -.42), F.at(c + p1, z, -.42), F.at(c + p1, z + .42, -.76), F.at(c + p0, z + .42, -.76)], [F.n[0], F.n[1], 1], L.PLAIN, LEADC, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]], shade: .72 }); } } });
      if (!far) { for (const s of [m - 2.175, m + 2.175]) { bar(F.at(s, zb, -.3), F.at(s, zt, -.3), .95, .42, F.n, BRICK); const p = F.at(s, 0, .1); prism(rectP(p[0], p[1], .3, .3, Math.atan2(F.d[1], F.d[0])), 50.9, 52.7, L.STONE, DK); lathe(p[0], p[1], [[.42, 52.7], [.3, 53.3], [0, 54.2]], 4, PK); } for (const [s0, s1] of [[-.1, 1.15], [l - 1.15, l + .1]]) { rect(F, s0, s1, zb, zt, L.BRICK, BRICK, .1, { sc: 3 }); const e = s0 < 0 ? s1 : s0; face([F.at(e, zb, .1), F.at(e, zt, .1), F.at(e, zt, -.3), F.at(e, zb, -.3)], [F.d[0] * (s0 < 0 ? 1 : -1), F.d[1] * (s0 < 0 ? 1 : -1), 0], L.BRICK, BRICK2); } }
      band(F, -.3, l + .3, 50.6, 51.15, .32, MID, { under: true, slope: .1 }); balus(F, 0, m - 2, 51.2, 1.25, .12, DK, 1); balus(F, m + 2, l, 51.2, 1.25, .12, DK, 1);
      // clock in its dormer
      { const w = 1.95, z0 = 51.2, z1 = 54.9, o = .3, B = [178, 188, 196]; rect(F, m - w, m + w, z0, z1, L.PLAIN, [54, 66, 74], o, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] }); const c = 53, r = 1.5; rect(F, m - r, m + r, c - r, c + r, L.CLOCK, LIGHT, o + .06, { uv: [[0, 0], [1, 0], [1, 1], [0, 1]], shade: 1 }); for (const d of [-1, 1]) { face([F.at(m + d * w, z0, o), F.at(m + d * w, z1, o), F.at(m + d * w, z1, -3), F.at(m + d * w, z0, -3)], [F.d[0] * d, F.d[1] * d, 0], L.LEAD, LEADC); face([F.at(m + d * (w + .25), z1 + .1, o + .3), F.at(m, z1 + 1.55, o + .3), F.at(m, z1 + 1.55, -3.4), F.at(m + d * (w + .25), z1 + .1, -3.4)], [F.d[0] * d * .5, F.d[1] * d * .5, 1], L.SLATE, SLATE); if (!far) { bar(F.at(m + d * (w - .15), z0, o), F.at(m + d * (w - .15), z1, o), .36, .16, F.n, B); bar(F.at(m + d * (w + .3), z1 + .05, o), F.at(m, z1 + 1.5, o), .22, .34, F.n, B); const p = F.at(m + d * (w - .1), 0, o + .1); lathe(p[0], p[1], [[.05, z1 + .3], [.2, z1 + .7], [0, z1 + 1.1]], 4, GOLD); } } flat(F, [[m - w, z1], [m + w, z1], [m, z1 + 1.5]], L.PLAIN, B, o); if (!far) { rect(F, m - w - .2, m + w + .2, z1 - .12, z1 + .14, L.PLAIN, B, o + .3, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] }); const p = F.at(m, 0, o + .1); lathe(p[0], p[1], [[.05, z1 + 1.5], [.24, z1 + 1.95], [0, z1 + 2.5]], 4, GOLD); } }
      // corner pinnacles
      { const p = F.at(0, 0, 0); prism(rectP(p[0], p[1], .62, .62), 51, 53.4, L.STONE, DK); if (!far) { for (const [x, y] of [[-.42, -.42], [.42, -.42], [.42, .42], [-.42, .42]]) lathe(p[0] + x, p[1] + y, [[.25, 53.4], [.3, 54.2], [0, 55.2]], 4, PK); lathe(p[0], p[1], [[.4, 53.4], [.44, 54.5], [.07, 55.4], [.24, 55.6], [0, 56]], 4, PK); } else lathe(p[0], p[1], [[.8, 53.4], [0, 55.6]], 4, PK); } });
    face(C.map((p) => [...p, 50.95]), [0, 0, 1], L.LEAD, LEADC, { shade: 1 });
    // spire: slate pyramid, two open lanterns, onion, cross and cock
    const oct = (pr, la = L.SLATE, col = SLATE) => tube(uc, vc, pr, 8, la, col, { shade: 1, sc: 3 }), WT = [190, 198, 204], F8 = (r) => range(8, (i) => { const w = PI / 8 + i * H4; return frame([uc + r * Math.cos(w), vc + r * Math.sin(w)], [uc + r * Math.cos(w + H4), vc + r * Math.sin(w + H4)]); });
    oct([[5.9, 51.1], [5.35, 52.6], [3.15, 61.9]]);
    if (far) { oct([[3.4, 61.9], [3.4, 62.4]], L.PLAIN, WT); oct([[2.4, 62.4], [2.4, 65.6]], L.PLAIN, mix(WT, DARK, .55)); oct([[2.9, 65.6], [1.95, 68.2]]); oct([[1.7, 68.2], [1.7, 70.9]], L.PLAIN, mix(WT, DARK, .55)); oct([[2.1, 70.9], [.9, 72.2]]); lathe(uc, vc, [[.9, 72.2], [1.5, 73.4], [.5, 75.2], [0, 77]], 6, SLATE); } else {
      oct([[3.15, 61.8], [3.55, 62.1], [3.55, 62.4], [2.3, 62.45]], L.LEAD, WT); for (const F of F8(3.45)) balus(F, 0, F.l, 62.4, 1.1, 0, WT, .9);
      const lantern = (r, z0, z1, w) => { for (let i = 0; i < 8; i++) { const q = PI / 8 + i * H4, n = [Math.cos(q), Math.sin(q), 0]; bar([uc + n[0] * r, vc + n[1] * r, z0], [uc + n[0] * r, vc + n[1] * r, z1], w, w * .6, n, WT); } for (const F of F8(r + w * .2)) { const A = arch(w * .4, F.l - w * .4, z1 - F.l * .5, z1 - .12, 3), h = 3, m = F.l / 2; flat(F, [[0, z1 - F.l * .5], ...A.slice(0, h + 1), [m, z1 + .02], [0, z1 + .02]], L.PLAIN, WT, 0, { shade: 1 }); flat(F, [[F.l, z1 - F.l * .5], [F.l, z1 + .02], [m, z1 + .02], ...A.slice(h)], L.PLAIN, WT, 0, { shade: 1 }); } lathe(uc, vc, [[r * .45, z0], [r * .4, z0 + (z1 - z0) * .45], [r * .15, z0 + (z1 - z0) * .75], [0, z1 - .1]], 6, DARK, { sh: .55 }); };
      lantern(2.35, 62.4, 65.7, .44); oct([[2.5, 65.6], [2.95, 65.8], [2.95, 66.1], [2.75, 66.15]], L.LEAD, WT); oct([[2.85, 66.1], [2.35, 66.9], [2, 68.2]]); oct([[2, 68.1], [2.25, 68.25], [2.25, 68.5], [1.6, 68.5]], L.LEAD, WT); for (const F of F8(1.95)) balus(F, 0, F.l, 68.5, .8, 0, WT, .8); lantern(1.65, 68.5, 70.9, .32); oct([[1.75, 70.8], [2.15, 71], [2.15, 71.25], [2, 71.3]], L.LEAD, WT); oct([[2.05, 71.25], [1.3, 71.8], [.95, 72.4]]);
      for (let i = 0; i < 8; i++) { const w = PI / 8 + i * H4; for (const [r, z] of [[2.8, 66.1], [2.05, 71.25], [3.5, 63.4]]) lathe(uc + r * Math.cos(w), vc + r * Math.sin(w), [[.05, z], [.14, z + .62], [0, z + .85]], 4, i & 1 ? GOLD : WT); }
      lathe(uc, vc, [[.95, 72.4], [1.35, 72.9], [1.5, 73.4], [1.35, 73.9], [.85, 74.6], [.4, 75.2], [.22, 75.8]], 10, SLATE); lathe(uc, vc, [[.1, 75.7], [.34, 76], [.34, 76.2], [.1, 76.5]], 8, GOLD);
      bar([uc, vc, 76.3], [uc, vc, 79], .12, .12, [1, 0, 0], IRON); bar([uc, vc - .95, 77.9], [uc, vc + .95, 77.9], .11, .11, [1, 0, 0], IRON); for (const d of [-1, 1]) for (const e of [-1, 1]) { bar([uc, vc + d * .55, 77.9], [uc, vc, 77.9 + e * .55], .07, .07, [1, 0, 0], IRON); }
      { const q = [[-.7, 79.5], [-.35, 79.2], [.15, 79.05], [.45, 79.35], [.62, 79.75], [.3, 79.6], [-.2, 79.45], [-.6, 79.95]]; for (const e of [-1, 1]) face(q.map(([s, z]) => [uc + e * .03, vc + s, z]), [e, 0, 0], L.PLAIN, GOLD, { uv: q.map(() => [0, 0]), shade: 1 }); } } }
}
