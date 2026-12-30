// From the roads a bus takes to the line it drives: the right lane on the measured carriageway (BGT), turning lanes before a junction, close along the kerb at a stop,
// and wide enough in bends to keep the rear wheels on the road. The line is that of the middle of the FRONT AXLE. World metres, y north.
import { afstand, naarBinnen, rand } from './vlak.mjs';
import { glad, schoon, gelijk, koers, dichtst, lengte } from './glad.mjs';
const med = (l) => { const s = l.filter((v) => v === v).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; }, HALF = 1.275, RMIN = 10; // RMIN: smallest bend for the front axle (m)
const draai = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Place of the bus at a stop: its middle 1.275 + 0.2 m from the kerb, front bumper beside the pole. The register gives the pole to a metre or worse, so the kerb comes from the road surface (BGT): the bus is
 *  parked as close and as parallel as it can along the right-hand edge of the road that the timetable follows. c = place on the middle line of that road ({x, y, h}).
 *  The left side may stick out .6 m: the map draws the platforms of the bus station that much too wide.
 *  Gives {x, y, a, kx, ky (kerb beside the front), ver (m from the kerb to the pole), ok} */
export function kerb(A, c, lang = 12) {
  if (A.rand) return { x: A.x, y: A.y, a: A.a, ok: true };
  let best = null; for (const [ruim, mee] of [[false, 0], [false, 4], [false, 8], [false, -4], [false, 12], [true, 0], [true, 5]]) { // mee: metres further along the road, where the pole is at a junction
    for (let g = -20; g <= 20; g += 1) { const a = c.h + g * Math.PI / 180, rx = Math.cos(a), ry = -Math.sin(a), fx = Math.sin(a), fy = Math.cos(a), l = (A.px - c.x) * fx + (A.py - c.y) * fy + mee, x0 = c.x + fx * l, y0 = c.y + fy * l; // x0, y0: beside the pole on the middle line
      let van = NaN; for (const t of [0, .7, 1.4, 2.1, -.7, -1.4, 2.8, 3.5]) { let ok = true; for (let b = 1; b <= lang && ok; b += 2.2) ok = afstand(x0 + rx * t - fx * b, y0 + ry * t - fy * b, ruim) > .15; if (ok) { van = t; break; } } if (van !== van) continue;
      let t = van, m = 0; for (; t < van + 12; t += .1) { let ok = true, s = 0, n = 0; for (let b = .5; b <= lang; b += 1.15) { const d = afstand(x0 + rx * (t + .1) - fx * b, y0 + ry * (t + .1) - fy * b, ruim); if (!(d > .08)) { ok = false; break; } s += Math.min(d, 1.6); n++; } if (!ok) break; m = s / n; }
      if (t >= van + 12) continue; let links = 0; for (let b = 1; b <= lang; b += 2.2) if (!(afstand(x0 + rx * (t - 2.6) - fx * b, y0 + ry * (t - 2.6) - fy * b, ruim) > -.6)) links++; const cost = m + Math.abs(g) * .025 + links * .5 + (ruim ? .5 : 0) + Math.abs(mee) * .04; if (!best || cost < best.cost) best = { cost, a, t, x0, y0, ruim, links }; }
    if (best && best.cost < .75) break; }
  if (!best || best.links > 3) { const rx = Math.cos(c.h), ry = -Math.sin(c.h), l = (A.px - c.x) * Math.sin(c.h) + (A.py - c.y) * Math.cos(c.h); return { x: c.x + rx * 1.6 + Math.sin(c.h) * l, y: c.y + ry * 1.6 + Math.cos(c.h) * l, a: c.h, ruim: true, ok: false, ver: NaN, hoek: 0, langs: 0 }; }
  const { a, t, x0, y0 } = best, rx = Math.cos(a), ry = -Math.sin(a), kx = x0 + rx * (t + .15), ky = y0 + ry * (t + .15); return { x: kx - rx * (HALF + .2), y: ky - ry * (HALF + .2), a, kx, ky, ruim: best.ruim, ok: true, ver: (A.px - kx) * rx + (A.py - ky) * ry, langs: (A.px - kx) * Math.sin(a) + (A.py - ky) * Math.cos(a), hoek: draai(a - (A.a ?? a)) };
}
/** Lanes from the right for a bus that goes left (-1), straight on (0) or right (1) at the next junction. */
function strook(w, dir, turn) {
  const raw = dir > 0 ? w.t['turn:lanes:forward'] ?? w.t['turn:lanes'] : w.t['turn:lanes:backward'] ?? (w.one ? w.t['turn:lanes'] : undefined), n = Math.max(1, dir > 0 ? w.vo || 1 : w.ach || 1), bl = w.t['bus:lanes'] ?? w.t['access:lanes']; let k = 0; if (n < 2) return 0;
  if (raw) { const L = raw.split('|').map((s) => s.split(';')), want = turn < 0 ? /left/ : turn > 0 ? /right/ : /through|none|^$/, ok = L.map((l, i) => l.some((s) => want.test(s)) ? i : -1).filter((i) => i >= 0); if (ok.length) k = L.length - 1 - ok.at(-1); } else if (turn < 0) k = n - 1;
  if (bl && !turn) { const i = bl.split('|').findIndex((s) => /designated|yes/.test(s)); if (i >= 0) k = bl.split('|').length - 1 - i; } return Math.min(k, n - 1);
}
/** The wanted line along the net points P: lane by lane. Gives [{x, y, h, w (trust 0..1), v, b (bridge/tunnel), W}] */
export function doelen(P, net) {
  const n = P.length, R = new Array(n), L = new Array(n), H = new Array(n);
  for (let i = 0; i < n; i++) { let sx = 0, sy = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { sx += Math.sin(P[k].h); sy += Math.cos(P[k].h); } H[i] = Math.atan2(sx, sy); }
  // the next corner that matters for the choice of a lane: where the bus leaves its road with a real change of direction
  const turn = new Int8Array(n), naar = new Float64Array(n).fill(1e9); let next = 1e9, dirn = 0; for (let i = n - 1; i >= 0; i--) { if (i < n - 2 && P[i].e !== P[i + 1].e) { let a = 0; const j = Math.min(n - 1, i + 14), b = Math.max(0, i - 10); a = draai(P[j].h - P[b].h); if (Math.abs(a) > .6 && Math.abs(draai(P[Math.min(n - 1, i + 4)].h - P[Math.max(0, i - 3)].h)) > .3) { next = P[i].s; dirn = Math.sign(a); } } turn[i] = next < 1e8 && next - P[i].s < 90 ? dirn : 0; naar[i] = next - P[i].s; }
  for (let i = 0; i < n; i++) { const p = P[i], w = net.ways[p.w], nx = Math.cos(H[i]), ny = -Math.sin(H[i]); let x = p.x, y = p.y, off = 0, d = afstand(x, y); if (d !== d) { R[i] = L[i] = NaN; continue; } if (d <= .1) for (let t = .5; t <= 4; t += .5) { if (afstand(p.x + nx * t, p.y + ny * t) > .3) { off = t; break; } if (afstand(p.x - nx * t, p.y - ny * t) > .3) { off = -t; break; } } x += nx * off; y += ny * off; if (afstand(x, y) <= .1) { R[i] = L[i] = NaN; continue; } R[i] = off + rand(x, y, nx, ny, 16); L[i] = rand(x, y, -nx, -ny, 16) - off; void w; }
  // only widths that fit the number of lanes count: beside a junction, on a bridge over another road or where the map has a gap the measured edge is not that of this road
  const lanes = (p) => { const w = net.ways[p.w], f = Math.max(1, p.dir > 0 ? w.vo || 0 : w.ach || 0), b = w.one ? 0 : Math.max(1, p.dir > 0 ? w.ach : w.vo); return [w, f, b]; };
  for (let i = 0; i < n; i++) { const [w, f, b] = lanes(P[i]), rm = w.one ? (w.lanes ? 2.1 * w.lanes + 1.6 : 5.4) : 3.7 * f + 2.4, lm = w.one ? rm : 3.7 * b + 2.4; if (!(R[i] > .9 && R[i] < rm)) R[i] = NaN; if (!(L[i] > .9 && L[i] < lm)) L[i] = NaN; }
  const o = []; for (let i = 0; i < n; i++) {
    const p = P[i], w = net.ways[p.w], a = Math.max(0, i - 35), b = Math.min(n - 1, i + 35), same = []; for (let k = a; k <= b; k++) if (P[k].w === p.w || (net.ways[P[k].w].lanes === w.lanes && net.ways[P[k].w].one === w.one && Math.abs(draai(H[k] - H[i])) < .25)) same.push(k);
    const fwd = Math.max(1, p.dir > 0 ? w.vo || 0 : w.ach || 0), back = w.one ? 0 : Math.max(1, p.dir > 0 ? w.ach : w.vo), rm = med(same.map((k) => R[k])), lm = med(same.map((k) => L[k])), W = R[i] + L[i], max = 3.9 * (w.one && !w.lanes ? 2.2 : fwd + back) + 3;
    const goed = W === W && W > 2.4 && W < max && Math.abs(R[i] - rm) < .8 && Math.abs(L[i] - lm) < 1.5, r = goed ? R[i] : rm === rm ? rm : w.one ? 3.3 * fwd / 2 + .2 : 3.1 * fwd, l = goed ? L[i] : lm === lm ? lm : w.one ? 3.3 * fwd / 2 + .2 : 3.1 * back, tot = Math.min(r + l, max + 2);
    const nf = w.one && !w.lanes ? Math.max(1, Math.round(tot / 3.6)) : fwd, half = tot * nf / (nf + back), strip = /lane/.test(w.t['cycleway:right'] ?? w.t['cycleway:both'] ?? w.t.cycleway ?? '') || /lane/.test(w.t[`cycleway:${p.dir > 0 ? 'right' : 'left'}`] ?? '') ? Math.min(1.6, Math.max(0, half - 2.7)) : 0, lane = (half - strip) / nf, k = nf > 1 ? Math.min(nf - 1, strook(w, p.dir, turn[i])) : 0;
    let pos = strip + (k + .5) * lane; if (k === 0) pos = Math.max(1.5, Math.min(strip + 2.1, pos)); if (r + l < 3.4) pos = (r + l) / 2; const t = r - pos; o.push({ x: p.x + Math.cos(H[i]) * t, y: p.y - Math.sin(H[i]) * t, h: H[i], w: goed ? 1 : rm === rm ? .08 : afstand(p.x, p.y) === afstand(p.x, p.y) ? .05 : .5, gat: !(afstand(p.x, p.y) > 0), v: w.v, b: w.brug || w.hoog > 0 ? 1 : w.tunnel || w.hoog < 0 ? -1 : 0, W: r + l, one: w.one, s: p.s });
  }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 6), b = Math.min(n - 1, i + 6), q = Math.abs(draai(P[b].h - P[a].h)); if (q > .45 && net.ways[P[i].w].t.junction !== 'roundabout') { const c = Math.max(0, i - 22), d = Math.min(n - 1, i + 22); let t = 0; for (let k = c + 3; k <= d; k += 3) t += draai(P[k].h - P[k - 3].h); o[i].w = Math.min(o[i].w, Math.abs(t) > 2.3 ? .3 : .05); } } return o;
}
/** Middle of the rear axle for every point of a front-axle line (wheelbase B): the real following of wheels without slip. trailer: [hinge behind the front axle, distance hinge to last axle] */
export function volg(p, B, trailer, a0) {
  const n = p.length, r = new Array(n), t = trailer ? new Array(n) : null; let x = p[0][0] - Math.sin(a0) * B, y = p[0][1] - Math.cos(a0) * B, u = 0, v = 0; if (trailer) { u = p[0][0] - Math.sin(a0) * (trailer[0] + trailer[1]); v = p[0][1] - Math.cos(a0) * (trailer[0] + trailer[1]); }
  for (let i = 0; i < n; i++) { let dx = p[i][0] - x, dy = p[i][1] - y, l = Math.hypot(dx, dy) || 1; x = p[i][0] - dx / l * B; y = p[i][1] - dy / l * B; r[i] = [x, y, Math.atan2(dx, dy)]; if (trailer) { const hx = p[i][0] - dx / l * trailer[0], hy = p[i][1] - dy / l * trailer[0]; dx = hx - u; dy = hy - v; l = Math.hypot(dx, dy) || 1; u = hx - dx / l * trailer[1]; v = hy - dy / l * trailer[1]; t[i] = [u, v, Math.atan2(dx, dy)]; } } return { r, t };
}
/** One piece from stop to stop. o from route.mjs, A and B = kerb() of both stops (or null at the edge of the city). bus = {B: wheelbase, trailer}. Gives {p, H, v, b, fout: worst wheel beside the road (m), R: smallest radius} */
export function baan(o, net, A, B, bus = { B: 6.2 }) {
  let D = doelen(o.P, net); const a0 = A.a, a1 = B.a; if (D.length < 6) D = Array.from({ length: 7 }, (_, i) => ({ ...D[Math.min(D.length - 1, Math.round(i / 6 * (D.length - 1)))] }));
  const n0 = D.length, S = D.at(-1).s || 1, near = (i) => Math.min(o.A2 ? 1e9 : D[i].s, o.B2 ? 1e9 : S - D[i].s); // distance to a stop along the road
  let q = D.map((d) => [d.x, d.y]); q[0] = [A.x, A.y]; q[n0 - 1] = [B.x, B.y]; const W0 = D.map((d, i) => { const s = near(i); return d.w * (s < 6 ? 0 : s < 26 ? ((s - 6) / 20) ** 2 : 1); });
  // stand straight along the kerb: the last metres before the stop and the first ones after it
  const recht = (P, s, voor) => [P.x + Math.sin(P.a) * (voor ? s : -s), P.y + Math.cos(P.a) * (voor ? s : -s)]; for (let i = 1; i < n0 - 1; i++) { const s0 = D[i].s, s1 = S - D[i].s; if (!o.A2 && s0 < 2.5) { q[i] = recht(A, s0, true); W0[i] = 6; } else if (!o.B2 && s1 < Math.min(B.recht ?? 7, S / 3)) { q[i] = recht(B, s1, false); W0[i] = B.recht ? 12 : s1 < 4 ? 6 : 1.5; } }
  const off = q.map(() => [0, 0]), krom = new Float64Array(n0).fill(1), snel = D.map((d) => d.v >= 60 ? 9 : d.v >= 50 ? 3 : 1); let p = q, fout = 0, foutAt = 0; const ruim = (i) => (A.ruim && D[i].s < 30) || (B.ruim && S - D[i].s < 30);
  const gat = D.map((_, i) => { for (let k = Math.max(0, i - 4); k <= Math.min(n0 - 1, i + 4); k++) if (D[k].gat && D[k].s > 12 && S - D[k].s > 12) return true; return false; }), los = o.P && afstand(...q[n0 >> 1]) !== afstand(...q[n0 >> 1]);
  for (let it = 0; it < 32; it++) {
    const T = q.map((v, i) => [v[0] + off[i][0], v[1] + off[i][1]]), W = W0.map((w, i) => { const m = Math.hypot(off[i][0], off[i][1]); return Math.max(w, m > .05 ? Math.min(1.5, .15 + m * .6) : 0) + 1e-4; }); T[0] = q[0]; T[n0 - 1] = q[n0 - 1];
    let tempo = null; if (it) { const l = new Float64Array(n0), c = new Float64Array(n0 + 1); for (let i = 0; i + 1 < n0; i++) { l[i] = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) || 1e-3; c[i + 1] = c[i] + l[i]; } tempo = { g: snel.map((s, i) => 8 + 120 * s * s * krom[i] / 25), d: p.slice(1).map((v, i) => { const a = Math.max(0, i - 14), b = Math.min(n0 - 1, i + 15), f = (c[b] - c[a]) / (b - a) / l[i]; return [(v[0] - p[i][0]) * f, (v[1] - p[i][1]) * f]; }) }; }
    p = glad(T, { w: (i) => W[i], tempo, stijf: 0, buig: snel.map((s, i) => 120 * s * s * krom[i]), veer: 2500, a0, a1 }); for (let i = 2; i < n0 - 2; i++) { const ax = p[i][0] - p[i - 2][0], ay = p[i][1] - p[i - 2][1], bx = p[i + 2][0] - p[i][0], by = p[i + 2][1] - p[i][1], k = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) / Math.max(.3, (Math.hypot(ax, ay) + Math.hypot(bx, by)) / 2) * RMIN; if (k > 1) for (let j = Math.max(1, i - 2); j <= Math.min(n0 - 2, i + 2); j++) krom[j] = Math.min(400, krom[j] * Math.min(2, k ** .8)); }
    if (los) { if (it > 12) break; continue; } const { r, t } = volg(p, bus.B, bus.trailer, a0); fout = 0; const d = q.map(() => [0, 0, 0]); // wheels beside the road push the line back
    const wiel = (x, y, h, z, m, i, k) => { const X = x + Math.cos(h) * z * m, Y = y - Math.sin(h) * z * m, s = afstand(X, Y, ruim(i)); if (s !== s || s > .12 || s < -3 || gat[i]) return; const e = Math.min(1.5, .12 - s), g = naarBinnen(X, Y, ruim(i)); if (near(i) > 9 && e - .12 > fout) { fout = e - .12; foutAt = i; } for (let j = Math.max(1, i - k); j <= Math.min(n0 - 2, i + 2); j++) { d[j][0] += g[0] * e; d[j][1] += g[1] * e; d[j][2]++; } };
    for (let i = 1; i < n0 - 1; i++) { const h = Math.atan2(p[Math.min(n0 - 1, i + 1)][0] - p[i - 1][0], p[Math.min(n0 - 1, i + 1)][1] - p[i - 1][1]); if (S - D[i].s > 1.5 || o.B2) for (const z of [-1, 1]) { wiel(p[i][0], p[i][1], h, z, 1.12, i, 2); if (D[i].s > 7 || o.A2) { wiel(r[i][0], r[i][1], r[i][2], z, 1.2, i, 7); if (t && D[i].s > 14) wiel(t[i][0], t[i][1], t[i][2], z, 1.2, i, 11); } } }
    if (fout < .04 && it > 3) break; for (let i = 1; i < n0 - 1; i++) if (d[i][2]) { off[i][0] += d[i][0] / d[i][2] * .8; off[i][1] += d[i][1] / d[i][2] * .8; } else { off[i][0] *= .985; off[i][1] *= .985; }
  }
  const H = koers(p, a0, a1); let k = 0, kAt = 0; for (let i = 2; i < n0 - 2; i++) { const c = Math.abs(draai(H[i + 1] - H[i - 1])) / Math.max(.2, Math.hypot(p[i + 1][0] - p[i - 1][0], p[i + 1][1] - p[i - 1][1])); if (c > k) { k = c; kAt = i; } } return { p, H, v: D.map((d) => d.v), b: D.map((d) => d.b), fout, bij: p[foutAt], R: 1 / Math.max(k, 1e-4), Rs: [kAt, n0 - 1 - kAt], D };
}
/** Rough line outside the city: right half of the road, smoothed. */
export function ruw(l, naast = 2.5) { let p = gelijk(schoon(l), 12); const q = p.map((v, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], h = Math.atan2(b[0] - a[0], b[1] - a[1]); return [v[0] + Math.cos(h) * naast, v[1] - Math.sin(h) * naast]; }); return q.length > 6 ? glad(q, { stijf: 3000, veer: 1e5, w: () => 1 }) : q; }
export { dichtst, lengte };
