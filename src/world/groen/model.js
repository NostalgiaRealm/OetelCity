// Grows the example trees: stem, limbs and twigs, then leaf masses of small cards. No three.js here.
// A model has no size of its own. Axis points are in parts of the crown (x, z: crown width; s: -1 the ground, 0 crown base, 1 top), so that one model fits every measured height, width and
// crown base; what is added to an axis point keeps its proportions: leaf cards go with the mean crown size, wood with the stem radius.
//   P  x, z, s, sway     O  offset x, y, z, 1 = leaf / 0 = wood     N  normal, light (1 = outside of the crown)     U  corner of the card -1..1 (wood 0), random shift of the leaf texture     T  texture position
import { VORMEN } from './soorten.js';
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const PQ = 16384, TQ = 2048;
const { hypot, sin, cos, PI, min, max, sqrt, abs, cbrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm = (v) => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

class Vorm { // collects the vertices of one level of detail
  constructor(f, eff) { this.f = f; this.eff = eff; this.P = []; this.O = []; this.N = []; this.U = []; this.T = []; this.I = []; this.n = 0; }
  s(y) { const { H, B } = this.f; return y < B ? y / B - 1 : (y - B) / (H - B); }
  vert(p, sway, o, leaf, n, l, u, t) { const W = this.f.W; this.P.push(p[0] / W * PQ, p[2] / W * PQ, this.s(p[1]) * PQ, sway * PQ); this.O.push(o[0] * PQ, o[1] * PQ, o[2] * PQ, leaf); this.N.push(n[0] * 127, n[1] * 127, n[2] * 127, l * 127); this.U.push(u[0] * 127, u[1] * 127, u[2] * 127, u[3] * 127); this.T.push(t[0] * TQ, t[1] * TQ); return this.n++; }
  /** Leaf card: centre c, half sizes along the axes a and b (unit vectors), light(point) and normal(point). */
  card(c, a, b, ha, hb, licht, normaal, sway, r) {
    const e = this.eff, o = [r() * 2 - 1, r() * 2 - 1], id = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const d = [0, 1, 2].map((k) => (a[k] * u * ha + b[k] * v * hb) / e), q = add(c, d, e); return this.vert(c, sway, d, 1, normaal(q), licht(q), [u, v, ...o], [u * ha / e, v * hb / e]); }); this.I.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  }
  /** Round wood along points [x, y, z, r]. */
  buis(l, n, licht) {
    const f = this.f; let v = 0, vorig = null, zij = [1, 0, 0];
    for (let i = 0; i < l.length; i++) { const p = l[i], d = norm(add(l[min(l.length - 1, i + 1)], l[max(0, i - 1)], -1)); const a = norm(vorig ? add(zij, d, -(zij[0] * d[0] + zij[1] * d[1] + zij[2] * d[2])) : cross(d, abs(d[1]) > .8 ? [1, 0, 0] : [0, 1, 0])); zij = a; /* carried along, so that the bark does not twist */ const b = cross(d, a), ring = []; if (i) v += hypot(...add(p, l[i - 1], -1)) / 2.4;
      for (let k = 0; k <= n; k++) { const w = k / n * 2 * PI, c = cos(w), q = sin(w), m = [a[0] * c + b[0] * q, a[1] * c + b[1] * q, a[2] * c + b[2] * q], r = p[3] / f.r; ring.push(this.vert(p, 0, [m[0] * r, m[1] * r, m[2] * r], 0, m, licht(p), [0, 0, 0, 0], [k / n, v])); }
      if (vorig) for (let k = 0; k < n; k++) this.I.push(vorig[k], ring[k], ring[k + 1], vorig[k], ring[k + 1], vorig[k + 1]); vorig = ring; }
  }
  klaar() { const i16 = (a) => Int16Array.from(a, (v) => clamp(Math.round(v), -32768, 32767)), i8 = (a) => Int8Array.from(a, (v) => clamp(Math.round(v), -127, 127)); return { P: i16(this.P), O: i16(this.O), N: i8(this.N), U: i8(this.U), T: i16(this.T), I: Uint16Array.from(this.I), n: this.n, tris: this.I.length / 3 }; }
}

/** Grows a shape: { nabij, midden, eff }, two levels of detail that share their limbs and leaf masses. */
export function groei(naam, seed = 1) {
  const f = VORMEN[naam], r = rng(seed * 7919 + naam.length * 131 + naam.charCodeAt(0)), { H, W, B } = f, C = H - B, eff = cbrt(W * W * C), R = W / 2, nabij = new Vorm(f, eff), midden = new Vorm(f, eff), los = f.los ?? 0;
  const rr = (a, b) => a + (b - a) * r(), dir = () => { const z = r() * 2 - 1, a = r() * 2 * PI, q = sqrt(1 - z * z); return [q * cos(a), z, q * sin(a)]; }, top = f.top ?? (() => 1);
  const diep = (p) => { const t = clamp((p[1] - B) / C), q = hypot(p[0], p[2]) / (R * max(.12, top(t))); return max(q, smooth(.72, 1, t)); }; // 0 in the heart of the crown, 1 outside
  const licht = (p) => { const t = clamp((p[1] - B) / C); return (.3 + .7 * smooth(.2, .98, diep(p))) * (.74 + .26 * smooth(-.05, .35, t)); };
  const hart = [0, B + C * .45, 0], buiten = (p) => norm([p[0] / R, (p[1] - hart[1]) / (C * .5), p[2] / R]);
  const hout = (p) => p[1] < B ? .9 : .42 + .35 * smooth(.3, 1, diep(p)), sway = (p) => clamp(max(0, (p[1] - B * .6) / H) * .8 + hypot(p[0], p[2]) / R * .25);
  // ---- skeleton: a tree of nodes; every leaf mass looks for the cheapest place to grow from
  const K = [], node = (p, ouder) => { const n = { p, ouder, w: ouder ? ouder.w + hypot(...add(p, ouder.p, -1)) : 0, kids: 0, r: 0, i: K.length }; if (ouder) ouder.kids++; K.push(n); return n; };
  const stam = (tot, wik) => { let n = node([0, 0, 0]); const m = max(4, Math.round(tot / 1.3)), a = r() * 7; for (let i = 1; i <= m; i++) { const y = tot * i / m, q = smooth(.15, 1, y / H) * wik * W; n = node([cos(a + y * .5) * q * rr(.6, 1.2), y, sin(a + y * .45) * q * rr(.6, 1.2)], n); } return n; };
  const tak = (doel, op, bocht) => { // branch to a point: leaves its parent steeply (op > 0) and bends
    let best = null, kost = 1e9; for (const n of K) { if (n.p[1] < B * .72 && f.soort !== 'struik') continue; const d = add(doel, n.p, -1), l = hypot(...d), h = hypot(d[0], d[2]); const steil = d[1] - h * (op > 1 ? .9 : op * .55), k = l + n.w * .42 + (steil < 0 ? -steil * 1.5 : 0) + (n.kids > 3 ? 2 : 0) + (n.ouder ? 0 : 2); if (k < kost) { kost = k; best = n; } }
    const a = best.p, d = add(doel, a, -1), l = hypot(...d), m = max(2, min(5, Math.round(l / (eff * .13)))), u = norm([d[0], max(d[1], l * .2) + l * op * .5, d[2]]), c = add(a, u, l * .5), z = l * .09 * bocht; let n = best;
    for (let i = 1; i <= m; i++) { const t = i / m, e = i < m ? z : 0; n = node([0, 1, 2].map((k) => a[k] * (1 - t) ** 2 + 2 * c[k] * t * (1 - t) + doel[k] * t * t + rr(-e, e)), n); } return n;
  };
  const dikte = (rTop) => { const e = 2.25, som = new Float64Array(K.length); for (let i = K.length - 1; i >= 0; i--) { const n = K[i]; som[i] = max(som[i], rTop ** e); if (n.ouder) som[n.ouder.i] += som[i]; n.r = som[i] ** (1 / e); } const s = f.r / K[0].r; for (const n of K) { n.r = max(rTop * .5, n.r * s); if (n.p[1] < B) n.r = max(n.r, f.r * (1 - .28 * n.p[1] / B)); if (n.p[1] < .05) n.r *= 1.42; } };
  const teken = (V, minR, zijden) => { const kind = new Map(); for (const n of K) if (n.ouder) { const l = kind.get(n.ouder); l ? l.push(n) : kind.set(n.ouder, [n]); } // chains: always on along the thickest child
    const loop = (l, n) => { for (;;) { l.push([...n.p, n.r]); const c = (kind.get(n) ?? []).filter((q) => q.r > minR).sort((a, b) => b.r - a.r); if (!c.length) break; for (const q of c.slice(1)) loop([[...n.p, min(n.r, q.r * 1.15)]], q); n = c[0]; } if (l.length > 1) { if (l === hoofd) { const a = l[0], b = l[1]; l.splice(1, 0, [a[0] + (b[0] - a[0]) * .35, a[1] + (b[1] - a[1]) * .35, a[2] + (b[2] - a[2]) * .35, f.r]); } V.buis(l, zijden(l[0][3]), hout); } }; const hoofd = []; loop(hoofd, K[0]); };

  if (f.soort === 'spar') { // conifer: whorls of flat, hanging branches
    let n = node([0, 0, 0]); for (let i = 1; i <= 12; i++) n = node([0, H * .97 * i / 12, 0], n); for (const q of K) q.r = f.r * max(.06, 1 - q.p[1] / H) * (q.p[1] < .05 ? 1.35 : 1);
    for (const [V, lagen, per, dik] of [[nabij, f.n, f.k, 1], [midden, 8, 5, 1.55]]) for (let i = 0; i < lagen; i++) { const t = (i + rr(.1, .5)) / lagen, y = B + C * t * .98, L = R * (1 - t) ** .85 * (i % 2 ? .9 : 1.05) + .12 * R, m = max(3, Math.round(per * (1 - t * .45))), a0 = r() * 7;
      for (let k = 0; k < m; k++) { const a = a0 + (k + rr(-.2, .2)) / m * 2 * PI, val = -.42 + t * .85 + rr(-.08, .08), u = [cos(a) * cos(val), sin(val), sin(a) * cos(val)], z = [-sin(a), 0, cos(a)], l = L * rr(.85, 1.1), c = add([0, y, 0], u, l * .52);
        for (const rol of V === nabij ? [-.55, .5] : [rr(-.3, .3)]) { const w = norm(add(add([0, 0, 0], z, cos(rol)), norm(cross(z, u)), sin(rol))), hb = l * .3 * dik + .1 * eff * .3; V.card(c, u, w, l * .56, hb, (p) => .32 + .68 * smooth(.15, .95, hypot(p[0], p[2]) / (R * (1 - t) + .15 * R)), (p) => norm([p[0] / R, .55 + t * .5, p[2] / R]), .3 * t, r); } } }
    nabij.buis(K.map((q) => [...q.p, q.r]), 7, () => .6); midden.buis([K[0], K[1], K[5], K.at(-1)].map((q) => [...q.p, q.r]), 4, () => .6); return klaar(naam);
  }
  if (f.soort === 'knot') { // pollard: thick stem, knob, a head of straight shoots
    let n = null; for (const [y, q] of [[0, 1.3], [.25, 1], [B * .55, .95], [B * .8, 1.15], [B * .95, 1.5], [B * 1.08, 1.15], [B * 1.13, .3]]) { n = node([sin(y * 1.7) * .07, y, cos(y * 2.1) * .06], n); n.r = f.r * q; }
    nabij.buis(K.map((q) => [...q.p, q.r]), 9, (p) => .85); midden.buis([0, 3, 4, 5].map((i) => [...K[i].p, K[i].r]), 5, () => .85); const head = [0, B, 0];
    for (let i = 0; i < f.n; i++) { const a = i * 2.4 + rr(-.3, .3), el = .28 + 1.2 * ((i + .5) / f.n) ** .9, u = [cos(a) * cos(el), sin(el), sin(a) * cos(el)], l = (el > .9 ? C * rr(.82, 1.02) : R * rr(.85, 1.08) / max(.55, cos(el))), v = add(head, u, f.r * 1.1), e = add(add(head, u, l), [0, -1, 0], l * .1 * cos(el)); nabij.buis([[...v, .045], [...add(v, add(e, v, -1), .55), .03], [...e, .012]], 3, () => .55);
      for (const [V, m, g] of [[nabij, f.k, 1], [midden, 3, 1.9]]) for (let k = 0; k < m; k++) { const t = .3 + .72 * (k + r() * .8) / m, c = add(add(v, add(e, v, -1), t), dir(), eff * .05), zy = norm(cross(u, dir())), as = norm(add(u, dir(), .35)); V.card(c, zy, as, eff * f.ks * .36 * g, eff * f.ks * .72 * sqrt(g), (p) => .36 + .64 * smooth(.25, .95, hypot(p[0] / R, (p[1] - B) / C)), (p) => norm(add(norm(add(p, head, -1)), [0, .3, 0])), .35 + .4 * t, r); } }
    return klaar(naam);
  }
  // ---- leaf masses, evenly spread over the outline
  const M = [], rc = f.rc * eff, fy = f.fy ?? .82; const maak = (p, q = 1) => M.push({ p, r: rc * q * rr(.88, 1.14) });
  if (f.leid > .5) maak([rr(-.04, .04) * W, B + C - rc * fy * .75, rr(-.04, .04) * W], .85);
  while (M.length < f.n) { let best, hi = -1; for (let k = 0; k < 24; k++) { const kern = M.length > f.n * .82, t = rr(.05, .95), a = r() * 2 * PI, b = max(0, R * top(t) - rc * .62), q = b * (kern ? r() * .4 : sqrt(rr(.5, 1))), p = [cos(a) * q, B + rc * .45 * fy + (C - rc * 1.2 * fy) * t, sin(a) * q]; let d = 1e9; for (const m of M) d = min(d, hypot(m.p[0] - p[0], (m.p[1] - p[1]) / fy, m.p[2] - p[2])); d *= .6 + .4 * top(t); if (d > hi) { hi = d; best = p; } } maak(best, 1); }
  if (f.soort === 'struik') { node([0, 0, 0]); for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); node([cos(a) * .16, rr(.1, .3), sin(a) * .16], K[0]); } } else stam(f.leid > .5 ? B + C * f.leid * .9 : B + C * (.12 + f.leid * .5), .035 * (f.bocht ?? .5));
  for (const m of [...M].sort((a, b) => hypot(a.p[0], a.p[2]) + a.p[1] * .3 - hypot(b.p[0], b.p[2]) - b.p[1] * .3)) tak(add(m.p, [0, -m.r * fy * .35, 0]), f.op, f.bocht ?? .5);
  dikte(f.r * .06); teken(nabij, f.r * .075, (q) => q > f.r * .7 ? 9 : q > f.r * .3 ? 6 : q > f.r * .14 ? 4 : 3); teken(midden, f.r * .36, (q) => q > f.r * .6 ? 5 : 3);
  const treur = f.soort === 'treur', hang = f.hang ?? 0;
  for (const m of M) for (const [V, k, ks, ver] of [[nabij, f.k, f.ks, 1], [midden, f.soort === 'struik' ? 4 : 8, f.ks * (f.soort === 'struik' ? 2.1 : 1.68), .78]]) { const a0 = r() * 7;
    for (let i = 0; i < k; i++) { const z = 1 - 2 * (i + .5) / k, q = sqrt(1 - z * z), a = a0 + i * 2.39996, d = [cos(a) * q, z, sin(a) * q]; if (z < -.35 && r() < .5) d[1] *= -.6; const c = add(m.p, [d[0], d[1] * fy, d[2]], m.r * rr(.62, 1.02) * ver), n = norm(add(d, dir(), .85)), g = eff * ks / 2 * rr(.8, 1.25);
      let u = norm(cross(n, abs(n[1]) > .92 ? [1, 0, 0] : [0, 1, 0])), v = cross(u, n); if (hang) { v = norm(add(v, [0, -1, 0], hang * 1.5)); u = norm(cross(v, n)); } else { const w = r() * PI, x = add(u.map((e) => e * cos(w)), v, sin(w)); v = add(v.map((e) => e * cos(w)), u, -sin(w)); u = x; }
      V.card(c, u, v, g * (hang ? .82 : 1), g * (hang ? 1.25 : 1), (p) => licht(p) * (.78 + .22 * clamp((p[1] - m.p[1]) / (m.r * fy) * .5 + .5)), (p) => norm(add(add(norm(add(p, m.p, -1)), buiten(p), .7), [0, .22, 0])), sway(c), r); } }
  if (treur) for (const [V, n, br] of [[nabij, 74, 1], [midden, 26, 1.9]]) for (let i = 0; i < n; i++) { const a = i * 2.39996 + rr(-.2, .2), q = R * sqrt(rr(.32, 1)) * .96, t0 = rr(.5, .72) * (1.12 - .35 * (q / R) ** 2), y0 = B + C * t0, y1 = B + C * rr(-.02, .24) * (q / R > .7 ? 1 : 1.5), h = (y0 - y1) / 2, wd = eff * .062 * br * rr(.8, 1.3), b = a + rr(-.5, .5); V.card([cos(a) * q, (y0 + y1) / 2, sin(a) * q], [-sin(b), 0, cos(b)], [0, 1, 0], wd, h, (p) => (.42 + .58 * smooth(.35, 1, q / R)) * (.7 + .3 * clamp((p[1] - B) / C * 1.6)), (p) => norm([p[0] / R, .25, p[2] / R]), .55, r); }
  return klaar(naam);
  function klaar() { return { naam, nabij: nabij.klaar(), midden: midden.klaar(), eff, b0: B / H, H, W, r: f.r }; }
}
