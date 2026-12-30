// Tools for the landmarks of district D11 (Empel, De Groote Wielen). No landmarks in this file.
// The walls-with-openings toolkit is that of D4 and D8; added here: whole modern buildings on their measured shape with the same storeys and bays all round, rows of new homes that the
// height scan does not know yet, wavy balcony slabs, thin railings. World metres: x east, y NORTH, z height NAP; walls run from a to b with the outside on the right.
import { L, wall, slab, flat, plane, roof, pand, voet } from './d8-kit.mjs';
export * from './d8-kit.mjs';
const { hypot, max, min, round, floor, abs, sin, PI } = Math;

export const DONKER = [58, 60, 63], ROOM = [226, 218, 200], BAKROOD = [150, 86, 66], WITTIG = [232, 230, 224];

/** Modern building on its measured shape: every side of the outline gets storeys (height v, first floor at p) and bays.
 *  ramen(k, W, i) => null (standard window) or a list of [share of the bay from, to, sill, height, {p, pc, d}] for storey k on side i; geen: sides without windows. */
export function modern(M, api, { muur, dak = [L.FLATROOF, [120, 118, 114]], muren, daken, v = 3.4, p = 0, lagen = 9, bay = 3.6, ramen, pane = {}, geen = [], min: mn = 2.4, na, extra, b = api.b, marge = .5 }) {
  const r = voet(b), g = b.ground, gevels = r.map((a, i) => { const c = r[(i + 1) % r.length], W = hypot(c[0] - a[0], c[1] - a[1]); if (W < mn || geen.includes(i)) return { a, b: c, o: [], na: na && ((pl, w, G) => na(pl, w, G, i)) }; const n = max(1, round(W / bay)), q = W / n, o = [];
    for (let k = 0; k < lagen; k++) for (const [f0, f1, s, h, x = {}] of ramen?.(k, W, i) ?? [[.14, .86, .9, 1.7]]) for (let j = 0; j < n; j++) o.push({ u: (j + (f0 + f1) / 2) * q, w: (f1 - f0) * q, z: (k ? p : 0) + k * v + s, h, p: L.WIN_ONE, pc: DONKER, d: .12, ...pane, ...x });
    return { a, b: c, o, na: na && ((pl, w, G) => na(pl, w, G, i)) }; });
  pand(M, api, { muur, dak, muren, daken, gevels, b, marge }); extra?.(r, g);
}

/** Outline with waves: sticks out between d - amp and d + amp, corners rounded; steps of about st metres. */
export function golf(r, d, amp, len = 9, st = 1.3, faze = 0) {
  const o = []; let s = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], pl = plane(p, q), n = max(2, round(pl.W / st)); for (let k = 0; k <= n; k++) { const u = pl.W * k / n, e = d + amp * sin(faze + (s + u) * 2 * PI / len) * min(1, min(u, pl.W - u) / 2.5 + .15), t = pl.P(u, 0, e); o.push([t[0], t[1]]); }
    s += pl.W; const nx = r[(i + 2) % r.length], p2 = plane(q, nx), m = [pl.n[0] + p2.n[0], pl.n[1] + p2.n[1]], l = hypot(...m) || 1; o.push([q[0] + m[0] / l * d * 1.12, q[1] + m[1] / l * d * 1.12]); }); return o;
}
/** Railing of thin rails (two-sided strips) along a closed or open line; rails: heights above z. */
export function dunhek(M, pts, z, col, { rails = [.35, .7, 1.05], dik = .05, dicht = true, palen = 0, inn = .06, two = true } = {}) {
  const n = pts.length; for (let i = 0; i < (dicht ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], W = hypot(b[0] - a[0], b[1] - a[1]); if (W < .05) continue; const pl = plane(a, b), q = (u, h) => pl.P(u, z + h, -inn);
    for (const h of rails) M.poly([q(0, h - dik / 2), q(W, h - dik / 2), q(W, h + dik / 2), q(0, h + dik / 2)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { two, shade: .95 });
    if (palen && i % palen === 0) M.poly([q(0, 0), q(dik, 0), q(dik, rails.at(-1)), q(0, rails.at(-1))], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, col, { two, shade: .9 }); }
}

// ---- rows of new homes, each an outline of its own
const schoon = (r) => { let A = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) r = [...r].reverse(); return r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (hypot(b[0] - a[0], b[1] - a[1]) || 1) > .15; }); };
/** Compact numbers (decimetres from O) back to an outline, counter-clockwise without superfluous points. */
export const uitpak = (l, O) => schoon(Array.from({ length: l.length / 2 }, (_, i) => [O[0] + l[2 * i] / 10, O[1] + l[2 * i + 1] / 10]));
/** Parts of the side a-b that no neighbour covers: [[u0, u1], ...]. */
export function vrij(a, b, anderen) {
  const pl = plane(a, b); let l = [[0, pl.W]]; for (const r of anderen) r.forEach((p, i) => { const q = r[(i + 1) % r.length], f = (P) => [(P[0] - a[0]) * pl.t[0] + (P[1] - a[1]) * pl.t[1], (P[0] - a[0]) * pl.n[0] + (P[1] - a[1]) * pl.n[1]], A = f(p), B = f(q); if (abs(A[1]) > .3 || abs(B[1]) > .3) return; const lo = min(A[0], B[0]), hi = max(A[0], B[0]); l = l.flatMap(([s, e]) => hi <= s + .1 || lo >= e - .1 ? [[s, e]] : [[s, lo], [hi, e]].filter(([x, y]) => y - x > .3)); }); return l;
}
/** Outlines that touch each other, as blocks (lists of numbers). */
export function blokken(R) { const id = R.map((_, i) => i), find = (i) => id[i] === i ? i : id[i] = find(id[i]); for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) { if (hypot(R[i][0][0] - R[j][0][0], R[i][0][1] - R[j][0][1]) > 45) continue; const t = R[i].some((a, k) => { const b = R[i][(k + 1) % R[i].length], W = hypot(b[0] - a[0], b[1] - a[1]), l = vrij(a, b, [R[j]]); return W > 1 && l.reduce((s, [x, y]) => s + y - x, 0) < W - .8; }); if (t) id[find(i)] = find(j); } const m = new Map(); R.forEach((_, i) => { const k = find(i); m.has(k) ? m.get(k).push(i) : m.set(k, [i]); }); return [...m.values()]; }
export { wall as _wall, slab as _slab, flat as _flat, roof as _roof }; void floor;

/** Skin round a flat-roofed building on its measured shape. banden(i, W, h, a, b) gives for side i (length W, h = height of the roof there above the ground) the bands from bottom to top:
 *  { z1: top above the ground (leave out: up to the roof), muur: [layer, colour], stroken: { w, cols }: upright strips in turn, v, f0 (height of the first sill floor in the band),
 *    ramen: [[share of the bay from, to, sill, height, {p, pc}], ...], bay, lijst: colour of a ledge on top }. The measured model draws the roofs and the walls between two roofs. */
export function huid(M, api, banden, { dak = [L.FLATROOF, [120, 118, 114]], binnen = [L.PLAIN, [176, 176, 172]], rand = [208, 208, 204], stap = .5 } = {}) {
  const b = api.b, r = voet(b), g = b.ground, far = api.far;
  pand(M, api, { muur: binnen, dak, gevels: [], b });
  const hoog = (x, y) => { let h = -99; for (const f of b.f22) { if (!f.roof) continue; const q = f.rings[0]; let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y) && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; if (c) h = max(h, q.reduce((s, p) => s + p[2], 0) / q.length); } return h; };
  r.forEach((a, i) => { const c = r[(i + 1) % r.length], pl = plane(a, c), W = pl.W; if (W < .3) return; const n = max(1, round(W / stap)), hs = Array.from({ length: n }, (_, k) => { const u = W * (k + .5) / n; let h = -99; for (const d of [-.5, -1.1, -1.8]) { const p = pl.P(u, 0, d); h = max(h, hoog(p[0], p[1])); } return h; });
    for (let k = 1; k < n; k++) if (hs[k] < 0) hs[k] = hs[k - 1]; const stukken = []; for (let k = 0; k < n; k++) { const s = stukken.at(-1); if (s && abs(s.h - hs[k]) < .45) { s.h = max(s.h, hs[k]); s.u1 = W * (k + 1) / n; } else stukken.push({ u0: W * k / n, u1: W * (k + 1) / n, h: hs[k] }); }
    for (const s of stukken) { if (s.h < g + 1 || s.u1 - s.u0 < .2) continue; const A = pl.P(s.u0, 0, .05), B = pl.P(s.u1, 0, .05), w = s.u1 - s.u0, top = s.h + .12; let z = min(api.H(A[0], A[1]), api.H(B[0], B[1])) - .4;
      for (const q of banden(i, w, s.h - g, A, B)) { const z1 = q.z1 === undefined ? top : min(top, g + q.z1); if (z1 - z < .1) continue; const m = max(1, round(w / (q.bay ?? 3.6))), t = w / m, Z = z, p2 = plane(A, B);
        if (q.stroken && !far) { const k2 = max(1, round(w / q.stroken.w)), e = w / k2, C = q.stroken.cols; for (let k = 0; k < k2; k++) { const col = C[(k * (q.stroken.sprong ?? 1) + i) % C.length], P = p2.P(k * e, 0), Q = p2.P((k + 1) * e, 0); wall(M, P, Q, Z, z1, { layer: col.length > 3 ? col[3] : q.muur[0], col: col.slice(0, 3), g }); } } else wall(M, A, B, Z, z1, { layer: q.muur[0], col: q.muur[1], g });
        const v = q.v ?? 3.5, f0 = g + (q.f0 ?? 0); if (w > 1.6) for (let k = 0; k < 12; k++) for (const [e0, e1, si, h, x = {}] of q.ramen ?? []) { const lo = f0 + k * v + si; if (lo < Z - .05 && k) continue; if (lo < Z - .4 || lo + h > z1 + .02) continue; if (far && (e1 - e0) * t * h < 4) continue; for (let j = 0; j < m; j++) { if (x.om && (j + k) % x.om) continue; flat(M, p2, [[(j + e0) * t, lo], [(j + e1) * t, lo], [(j + e1) * t, lo + h], [(j + e0) * t, lo + h]], far ? .12 : x.d ?? .03, x.p ?? L.WIN_ONE, x.pc ?? DONKER, { uv: x.uv ?? 'one', shade: .97 }); } }
        if (q.lijst) slab(M, p2, 0, w, z1 - .18, z1 + .02, q.uit ?? .12, q.lijst, L.PLAIN, {}); z = z1; }
      if (!far) slab(M, p2_(A, B), 0, w, top - .12, top + .06, .06, rand, L.PLAIN, { back: -.3 }); } });
}
const p2_ = (a, b) => plane(a, b);
