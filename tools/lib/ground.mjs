// Ground: surface classes, height grid, street ids, sun/sky lightmap and the draped ground mesh.
import sharp from 'sharp';
import path from 'node:path';
import { RAW, HALF, MARGIN } from '../config.mjs';
import pc from 'polygon-clipping';
import { fillPoly, triangulate, splitOnTin, inPoly, segDist, clip, ringArea, open, bbox } from './geo.mjs';
import { SURFACE as S, L, TIN, TIN_N, SUN } from '../../src/world/format.js';

export const RES = 0.5, MIN = -(HALF + MARGIN), N = (HALF + MARGIN) * 2 / RES;
export const R = { n: N, res: RES, min: MIN };
export const at = (x, y) => { const i = Math.floor((x - MIN) / RES), j = Math.floor((y - MIN) / RES); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };

/** BGT attributes -> [surface class, texture layer, base sRGB colour, weight of the aerial colour]. */
export function classify(kind, p) {
  const f = p.functie, v = p.fysiek_voorkomen, q = p.plus_fysiek_voorkomen;
  const pave = (sf) => q === 'gebakken klinkers' ? [sf, L.CLINKER, [138, 92, 76], .35] : q === 'asfalt' ? [sf, L.ASPHALT, [92, 92, 95], .3]
    : q === 'sierbestrating' ? [sf, L.COBBLE, [140, 128, 116], .4] : q === 'tegels' ? [sf, L.SLABS, [150, 147, 141], .35]
    : q === 'betonstraatstenen' ? [sf, L.PAVER, [134, 126, 120], .4] : q === 'cementbeton' || q === 'beton element' ? [sf, L.CONCRETE, [150, 148, 142], .4]
    : /gras/.test(q ?? '') ? [sf, L.GRASS, [112, 128, 84], .5] : /grind|gravel|puin|boomschors/.test(q ?? '') ? [sf, L.SAND, [160, 148, 126], .5]
    : v === 'gesloten verharding' ? [sf, L.ASPHALT, [98, 98, 100], .35] : v === 'open verharding' ? [sf, L.PAVER, [140, 126, 116], .4] : [sf, L.SAND, [150, 138, 116], .5];
  if (kind === 'weg') {
    const c = pave(/fietspad/.test(f) ? S.CYCLE : /trap/.test(f) ? S.STAIRS : f === 'voetpad' ? S.PAVEMENT : /voetgangers|woonerf/.test(f) ? S.PEDESTRIAN : /parkeer/.test(f) ? S.PARKING : S.ROAD);
    if (c[0] === S.CYCLE && c[1] === L.ASPHALT) c[2] = [150, 78, 66], c[3] = .15;
    if (c[0] === S.STAIRS) c[1] = L.SLABS;
    return c;
  }
  if (kind === 'berm') return v === 'groenvoorziening' ? [S.GREEN, L.GRASS, [96, 122, 62], .5] : pave(S.PAVEMENT);
  if (kind === 'groen') return /planten|heesters|struiken|bodembedekkers|bosplantsoen/.test(`${q} ${v}`) ? [S.GREEN, L.PLANTS, [74, 100, 52], .45] : [S.GREEN, L.GRASS, [98, 126, 62], .5];
  if (kind === 'brug') return [S.PAVEMENT, L.CONCRETE, [150, 146, 138], .2];
  if (kind === 'oever') return [S.GREEN, L.GRASS, [96, 118, 62], .5];
  if (kind === 'pand') return [S.YARD, L.CONCRETE, [120, 116, 110], .2];
  return v === 'erf' ? [S.YARD, L.PAVER, [138, 130, 120], .6] : pave(S.YARD); // onbegroeid
}

export async function loadAerial(prefix) {
  const W = HALF * 8, out = new Uint8Array(W * W * 3); // 0.25 m, row 0 = north
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const b = await sharp(path.join(RAW, `aerial/${prefix}_${i}_${j}.jpg`)).removeAlpha().raw().toBuffer();
    for (let y = 0; y < 2048; y++) out.set(b.subarray(y * 6144, y * 6144 + 6144), (((1 - j) * 2048 + y) * W + i * 2048) * 3);
  }
  return (x, y) => {
    const i = Math.floor((x + HALF) * 4), j = Math.floor((HALF - y) * 4); if (i < 0 || j < 0 || i >= W || j >= W) return null;
    const o = (j * W + i) * 3; return [out[o], out[o + 1], out[o + 2]];
  };
}
/** Robust colour of a set of samples: the mean of the 50..85 % luminance band (drops shadow and glare). */
export function robust(s) {
  if (s.length < 4) return null;
  s.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
  const a = s.slice(Math.floor(s.length * .5), Math.max(Math.floor(s.length * .5) + 1, Math.floor(s.length * .85))), c = [0, 0, 0];
  for (const p of a) for (let k = 0; k < 3; k++) c[k] += p[k] / a.length;
  return c;
}
/** Mixes a measured aerial colour into a base colour: hue from the photo, brightness mostly from the base. */
export function mixAerial(base, m, w) {
  if (!m) return base;
  const lum = (c) => .3 * c[0] + .59 * c[1] + .11 * c[2], lb = lum(base), lm = Math.max(8, lum(m));
  const conf = Math.min(1, Math.max(0, (lm - 45) / 60)), t = Math.max(lb * .82, lb + (lm * 1.12 - lb) * .5 * conf), W = w * (.35 + .65 * conf);
  return base.map((b, k) => { const c = lm + (m[k] - lm) * 1.25; return Math.max(0, Math.min(255, b + (c * t / lm - b) * W)); });
}

/** Builds the height grid (TIN_N x TIN_N, row 0 = south) from AHN: DTM on land, low DSM percentile on bridge decks. */
export function heightGrid(dtm, dsm, land, deck, openWater) {
  const h = new Float32Array(TIN_N * TIN_N).fill(NaN); let measured = 0;
  for (let j = 0; j < TIN_N; j++) for (let i = 0; i < TIN_N; i++) {
    const x = -HALF + i * TIN, y = -HALF + j * TIN, ci = Math.round((x - MIN) / RES), cj = Math.round((y - MIN) / RES);
    const near = (rad, mask, src, q) => {
      const v = []; const k = Math.ceil(rad / RES);
      for (let b = -k; b < k; b++) for (let a = -k; a < k; a++) { if ((a + .5) ** 2 + (b + .5) ** 2 > k * k) continue; const o = (cj + b) * N + ci + a; if (mask[o] && src[o] === src[o]) v.push(src[o]); }
      if (v.length < 6) return NaN;
      if (q != null) { v.sort((p, r) => p - r); return v[Math.floor(q * v.length)]; }
      let s = 0; for (const p of v) s += p; return s / v.length;
    };
    const o = cj * N + ci;
    let v = NaN;
    if (deck[o] || deck[o - 1] || deck[o - N] || deck[o - N - 1]) v = near(3, deck, dsm.a, .3);
    else if (openWater[o]) v = near(5.7, deck, dsm.a, .3);
    if (!(v === v)) v = near(2, land, dtm.a);
    if (!(v === v)) v = near(4, land, dtm.a);
    if (v === v) measured++;
    h[j * TIN_N + i] = v;
  }
  // fill gaps (under buildings, over open water) by repeated averaging from the known neighbours
  let left = 1;
  while (left) {
    left = 0; const add = [];
    for (let j = 0; j < TIN_N; j++) for (let i = 0; i < TIN_N; i++) {
      const o = j * TIN_N + i; if (h[o] === h[o]) continue;
      let s = 0, c = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= TIN_N || q >= TIN_N) continue; const w = h[q * TIN_N + p]; if (w === w) { s += w; c++; } }
      if (c) add.push([o, s / c]); else left++;
    }
    for (const [o, v] of add) h[o] = v;
  }
  // light smoothing, away from bridge decks, removes scan noise from paved surfaces
  const s = h.slice(); for (let j = 1; j < TIN_N - 1; j++) for (let i = 1; i < TIN_N - 1; i++) { const o = j * TIN_N + i, c = Math.round((-HALF + j * TIN - MIN) / RES) * N + Math.round((-HALF + i * TIN - MIN) / RES); if (deck[c] || openWater[c]) continue; const m = (h[o] * 4 + (h[o - 1] + h[o + 1] + h[o - TIN_N] + h[o + TIN_N]) * 2 + h[o - TIN_N - 1] + h[o - TIN_N + 1] + h[o + TIN_N - 1] + h[o + TIN_N + 1]) / 16; s[o] = Math.abs(m - h[o]) < .25 ? m : h[o]; }
  h.set(s);
  return { h, measured };
}
/** Height on the triangulated grid; identical to the runtime version in src/world/ground.js. */
export function tinHeight(h, x, y) {
  let fx = (x + HALF) / TIN, fy = (y + HALF) / TIN;
  fx = Math.min(Math.max(fx, 0), TIN_N - 1.0001); fy = Math.min(Math.max(fy, 0), TIN_N - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, o = j * TIN_N + i;
  const a = h[o], b = h[o + 1], c = h[o + TIN_N], d = h[o + TIN_N + 1];
  return u >= v ? a + (b - a) * u + (d - b) * v : a + (d - c) * u + (c - a) * v;
}
/** Sun visibility and sky openness on the ground, from the AHN surface model. Two bytes per 0.5 m cell. */
export function lightmap(dtm, dsm, H, skip) {
  const top = new Float32Array(N * N), base = new Float32Array(N * N); H = H.top ?? H; // the highest surface: a deck catches the light and gives shadow
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i, g = H(MIN + (i + .5) * RES, MIN + (j + .5) * RES); base[o] = g; const v = dsm.a[o]; top[o] = v === v && !skip[o] ? Math.max(v, g) : g; }
  const sun = new Uint8Array(N * N), sky = new Uint8Array(N * N);
  const sl = Math.hypot(SUN[0], SUN[2]), sx = SUN[0] / sl, sy = -SUN[2] / sl, rise = SUN[1] / sl;
  const dirs = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4 + .2), Math.sin(k * Math.PI / 4 + .2)]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, g = base[o]; let s = 1;
    for (let d = 1.5; d < 60; d += .7) { const a = Math.round(i + sx * d / RES), b = Math.round(j + sy * d / RES); if (a < 0 || b < 0 || a >= N || b >= N) break; if (top[b * N + a] > g + d * rise + .3) { s = 0; break; } }
    let k = 0; for (const [dx, dy] of dirs) { let m = 0; for (const d of [1.5, 3, 6, 11, 18]) { const a = Math.round(i + dx * d / RES), b = Math.round(j + dy * d / RES); if (a < 0 || b < 0 || a >= N || b >= N) break; const t = (top[b * N + a] - g) / d; if (t > m) m = t; } k += 1 - m / Math.sqrt(1 + m * m); }
    sun[o] = s * 255; sky[o] = 255 * k / 8;
  }
  const blur = (a) => { const t = new Uint8Array(a.length); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const o = j * N + i; t[o] = (a[o] * 4 + (a[o - 1] + a[o + 1] + a[o - N] + a[o + N]) * 2 + a[o - N - 1] + a[o - N + 1] + a[o + N - 1] + a[o + N + 1]) >> 4; } return t; };
  return { sun: blur(sun), sky: blur(blur(sky)) };
}
/** Is an n x n block of TIN cells planar enough (both diagonal halves within tol) to be drawn as two triangles? */
export function flatness(h, tol = .03) {
  const memo = new Map();
  return (i, j, n) => { const k = (n * 256 + j) * 256 + i; if (memo.has(k)) return memo.get(k); const g = (a, b) => h[(j + b) * TIN_N + i + a], A = g(0, 0), B = g(n, 0), C = g(0, n), D = g(n, n); let ok = true;
    for (let b = 0; b <= n && ok; b++) for (let a = 0; a <= n; a++) { const u = a / n, v = b / n, e = u >= v ? A + (B - A) * u + (D - B) * v : A + (D - C) * u + (C - A) * v; if (Math.abs(e - g(a, b)) > tol) { ok = false; break; } } memo.set(k, ok); return ok; };
}
/** Drapes a polygon over the height grid by clipping it down to the TIN triangles. emit(triangle or quad, chunkX, chunkY). */
export function drape(poly, H, flat, emit, lift = 0) {
  const P = (p) => [p[0], p[1], H(p[0], p[1]) + lift];
  const rec = (rings, i, j, n) => { // cell block with n x n TIN cells
    const x0 = i * TIN - HALF, y0 = j * TIN - HALF, x1 = x0 + n * TIN, y1 = y0 + n * TIN;
    const cl = (r, nx, ny, d) => clip(r, nx, ny, d);
    const c = rings.map((r) => cl(cl(cl(cl(r, -1, 0, -x0), 1, 0, x1), 0, -1, -y0), 0, 1, y1)).filter((r) => r.length > 2 && Math.abs(ringArea(r)) > 1e-5);
    if (!c.length) return;
    const outer = cl(cl(cl(cl(rings[0], -1, 0, -x0), 1, 0, x1), 0, -1, -y0), 0, 1, y1); if (outer.length < 3 || Math.abs(ringArea(outer)) < 1e-4) return;
    if (n > 1 && !flat(i, j, n)) { const h = n / 2; for (const [a, b] of [[0, 0], [h, 0], [0, h], [h, h]]) rec(c, i + a, j + b, h); return; }
    const k = x0 - y0;
    for (const s of [1, -1]) {
      const t = c.map((r) => clip(r, -s, s, -s * k)).filter((r) => r.length > 2 && Math.abs(ringArea(r)) > 1e-5); if (!t.length) continue;
      let parts = [t]; if (t.length > 1) try { parts = pc.difference([t[0]], ...t.slice(1).map((r) => [r])).map((q) => q.map(open)); } catch { parts = [[t[0]]]; }
      for (const q of parts) {
        if (q.length === 1 && Math.abs(Math.abs(ringArea(q[0])) - n * n * TIN * TIN / 2) < 1e-3) { emit((s > 0 ? [[x0, y0], [x1, y0], [x1, y1]] : [[x0, y0], [x1, y1], [x0, y1]]).map(P), i >> 5, j >> 5); continue; }
        for (const tr of triangulate(q)) if (ringArea(tr) > 4e-4) emit(tr.map(P), i >> 5, j >> 5);
      }
    }
  };
  const o = poly.map(open), b = bbox(o[0]);
  for (let j = Math.max(0, Math.floor((b[1] + HALF) / 32)); j < Math.min(32, (b[3] + HALF) / 32); j++) for (let i = Math.max(0, Math.floor((b[0] + HALF) / 32)); i < Math.min(32, (b[2] + HALF) / 32); i++) rec(o, i * 8, j * 8, 8);
}
export { fillPoly, splitOnTin, inPoly, segDist };
