// The white teeth on the ramps of a speed hump: a line across the street with short bars on one side. The aerial photo gives such a comb as one ragged shape with some loose bars;
// here it becomes the regular row it is. MEASURED: place, direction, width of the row, length and distance of the bars. BY RULE: bars of 15 cm, all as long as the middle one, all the same distance apart.
import fs from 'node:fs';
import { STAD } from '../../stad/tegels.mjs';
const hyp = Math.hypot, med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

/** vlak: [rings] and lijn: [{w, p}] in metres, wegen: wegzoeker(net), baan(x, y): is this the carriageway. Gives {vlak, lijn} without the pieces of the combs, and kam: [{voet: 4 points, tand: [[from, to], ...]}]. */
export function kammen(vlak, lijn, wegen, baan = () => true) {
  const K = [];
  vlak.forEach((g, i) => {
    const q = g[0], n = q.length; if (n < 12) return; const len = q.map((p, k) => hyp(q[(k + 1) % n][0] - p[0], q[(k + 1) % n][1] - p[1]));
    // the foot of the comb: the straight side, along which most of the outline runs
    let b = null; for (let e = 0; e < n; e++) { if (len[e] < .45) continue; const a = q[e], c = q[(e + 1) % n], v = [(c[0] - a[0]) / len[e], (c[1] - a[1]) / len[e]], U = q.map((p) => (p[1] - a[1]) * v[0] - (p[0] - a[0]) * v[1]), s = U.reduce((m, y) => m + y, 0) > 0 ? 1 : -1, D = U.map((y) => y * s).sort((x, y) => x - y); if (D[0] < -.6 || D[Math.floor(n * .06)] < -.25) continue; // the comb lies on one side of its foot
      let l = 0; for (let k = 0; k < n; k++) if (Math.abs(U[k]) < .2 && Math.abs(U[(k + 1) % n]) < .2) l += len[k]; if (!b || l > b.l) b = { l, v, u: [-v[1] * s, v[0] * s], a, rand: 0, T: D[Math.floor(n * .94)] }; }
    if (!b || b.l < 1.1 || b.T < .75 || b.T > 3) return; const o = [b.a[0] + b.u[0] * b.rand, b.a[1] + b.u[1] * b.rand], P = q.map((p) => [(p[0] - o[0]) * b.u[0] + (p[1] - o[1]) * b.u[1], (p[0] - o[0]) * b.v[0] + (p[1] - o[1]) * b.v[1]]), V = P.map((p) => p[1]), v0 = Math.min(...V), v1 = Math.max(...V); if (v1 - v0 < 1.4 || b.l < (v1 - v0) * .42) return;
    const m = [o[0] + b.v[0] * (v0 + v1) / 2, o[1] + b.v[1] * (v0 + v1) / 2], r = wegen(m[0], m[1], 12)[0]; if (!r || Math.abs(Math.cos(r.h) * b.v[0] + Math.sin(r.h) * b.v[1]) > .3) return; // the foot lies across the street
    let t = []; for (const f of [.4, .5, .6, .7, .8]) { const u = b.T * f, x = []; for (let k = 0; k < n; k++) { const p = P[k], c = P[(k + 1) % n]; if ((p[0] > u) !== (c[0] > u)) x.push(p[1] + (c[1] - p[1]) * (u - p[0]) / (c[0] - p[0])); } x.sort((p, c) => p - c); const y = []; for (let k = 0; k + 1 < x.length; k += 2) if (x[k + 1] - x[k] < .5) y.push((x[k] + x[k + 1]) / 2); if (y.length > t.length) t = y; }
    if (t.length < 3) return; const d = t.slice(1).map((y, k) => y - t[k]).filter((y) => y < 1.1); if (d.length < 2 || med(d) < .33) return;
    K.push({ i: [i], o, u: b.u, v: b.v, v0, v1, t, d, T: med(t.map((y) => Math.max(...P.filter((p) => Math.abs(p[1] - y) < .3).map((p) => p[0]), .8))) });
  });
  // the pieces of one row together
  for (let i = 0; i < K.length; i++) for (let j = K.length - 1; j > i; j--) { const a = K[i], b = K[j], x = b.o[0] - a.o[0], y = b.o[1] - a.o[1], s = a.v[0] * b.v[0] + a.v[1] * b.v[1]; if (a.u[0] * b.u[0] + a.u[1] * b.u[1] < .985 || Math.abs(x * a.u[0] + y * a.u[1]) > .5) continue; const dv = x * a.v[0] + y * a.v[1], om = (q) => dv + q * s, e = [om(b.v0), om(b.v1)].sort((p, q) => p - q); if (e[0] > a.v1 + 2.6 || e[1] < a.v0 - 2.6) continue; a.v0 = Math.min(a.v0, e[0]); a.v1 = Math.max(a.v1, e[1]); a.t.push(...b.t.map(om)); a.d.push(...b.d); a.i.push(...b.i); a.T = Math.max(a.T, b.T); K.splice(j, 1); }
  const los = new Set(), af = new Set(), kam = []; for (const k of K) {
    const in_ = (p) => [(p[0] - k.o[0]) * k.u[0] + (p[1] - k.o[1]) * k.u[1], (p[0] - k.o[0]) * k.v[0] + (p[1] - k.o[1]) * k.v[1]], rij = []; k.T = Math.min(2.2, k.T);
    lijn.forEach((l, i) => { const a = in_(l.p[0]), b = in_(l.p.at(-1)), m = hyp(b[0] - a[0], b[1] - a[1]); if (m > 2.8 || m < .4 || Math.abs(b[1] - a[1]) > m * .3 || Math.min(a[0], b[0]) < -.3 || Math.max(a[0], b[0]) > k.T + .6) return; rij.push([(a[1] + b[1]) / 2, i, m]); }); rij.sort((a, b) => a[0] - b[0]);
    for (let r = 0; r < 2; r++) for (const [y, i] of r ? [...rij].reverse() : rij) if (!los.has(i) && y > k.v0 - 1.4 && y < k.v1 + 1.4) { los.add(i); k.t.push(y); k.v0 = Math.min(k.v0, y - .08); k.v1 = Math.max(k.v1, y + .08); }
    k.t.sort((a, b) => a - b); const t = k.t.filter((y, i) => !i || y - k.t[i - 1] > .2); if (t.length < 4 && k.v1 - k.v0 < 2.4) continue;
    // distance and place of the bars: the regular row that fits the seen ones best
    let best = null; const d0 = med(t.slice(1).map((y, i) => y - t[i]).filter((y) => y < 1.1).concat(k.d)); for (let p = Math.max(.36, d0 * .8); p < d0 * 1.2; p += .01) { let c = 0, s = 0; for (const y of t) { c += Math.cos(y / p * 6.28319); s += Math.sin(y / p * 6.28319); } const f = hyp(c, s) / t.length; if (!best || f > best.f) best = { f, p, z: Math.atan2(s, c) / 6.28319 * p }; }
    if (best.f < .55) continue; const w = (u, v) => [k.o[0] + k.u[0] * u + k.v[0] * v, k.o[1] + k.u[1] * u + k.v[1] * v], tand = []; for (let y = best.z + Math.ceil((k.v0 - best.z - .02) / best.p) * best.p; y < k.v1 + .02; y += best.p) if (baan(...w(k.T / 2, y))) tand.push([w(.1, y), w(k.T, y)]); if (tand.length < 4 || tand.length > 40 || tand.length < (k.v1 - k.v0) / best.p * .7) continue; // beside the carriageway it is a row of cars or parking places
    kam.push({ voet: [w(0, k.v0), w(.22, k.v0), w(.22, k.v1), w(0, k.v1)], tand }); for (const i of k.i) af.add(i);
    // what else lies inside the row is a splinter of it
    vlak.forEach((g, i) => { if (!af.has(i) && g[0].every((p) => { const [u, v] = in_(p); return u > -.4 && u < k.T + .4 && v > k.v0 - .3 && v < k.v1 + .3; })) af.add(i); }); lijn.forEach((l, i) => { if (!los.has(i) && l.p.every((p) => { const [u, v] = in_(p); return u > -.4 && u < k.T + .4 && v > k.v0 - .3 && v < k.v1 + .3; })) los.add(i); });
  }
  return kam.length ? { vlak: vlak.filter((_, i) => !af.has(i)), lijn: lijn.filter((_, i) => !los.has(i)), kam } : { vlak, lijn, kam };
}

/** The rows that drempelmeet.mjs measured on the humps of the register, in the same shape as the combs of kammen(): [{voet, tand}]. */
export function gemetenRijen(OFF) {
  const f = `${STAD}/straat/drempel/${Math.round(OFF.x / 1024)}_${Math.round(OFF.y / 1024)}.json`; if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f)).map(([ax, ay, bx, by, tx, ty, n, foot]) => { const A = [ax / 100, ay / 100], B = [bx / 100, by / 100], T = [tx / 100, ty / 100], m = hyp(...T), l = hyp(B[0] - A[0], B[1] - A[1]) || 1, u = T.map((v) => v / m * .1), v = [(B[0] - A[0]) / l * .08, (B[1] - A[1]) / l * .08];
    return { voet: foot ? [[A[0] - v[0] - u[0], A[1] - v[1] - u[1]], [A[0] - v[0] + u[0], A[1] - v[1] + u[1]], [B[0] + v[0] + u[0], B[1] + v[1] + u[1]], [B[0] + v[0] - u[0], B[1] + v[1] - u[1]]] : null, tand: Array.from({ length: n }, (_, i) => { const p = [A[0] + (B[0] - A[0]) * i / (n - 1), A[1] + (B[1] - A[1]) * i / (n - 1)]; return [p, [p[0] + T[0], p[1] + T[1]]]; }) }; });
}
/** Is p inside the row k (with half a metre around it)? */
export const inRij = (k) => { const [a, t] = k.tand[0], b = k.tand.at(-1)[0], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, m = hyp(t[0] - a[0], t[1] - a[1]) || 1, v = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = [(t[0] - a[0]) / m, (t[1] - a[1]) / m]; return (p) => { const x = p[0] - a[0], y = p[1] - a[1], s = x * v[0] + y * v[1], d = x * u[0] + y * u[1]; return s > -.5 && s < l + .5 && d > -.5 && d < m + .5; }; };
