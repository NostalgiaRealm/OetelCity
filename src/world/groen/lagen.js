// Texture layers of the greenery, drawn in code (see lagen-straat.js, which adds them to the list).
// Leaf layers BLAD_* and NAALD are carpets of leaves that repeat on all sides. A = how high a leaf lies (0 gap, .45 deep, .7, 1 on top), not a tint: the shader (materiaal.js) lets the
// carpet end raggedly at the edge of a card by asking for higher and higher leaves. RGB is detail around 127 for the leaf colour of the tree.
const PI = Math.PI, { sin, cos, abs, max, min, hypot, atan2, floor } = Math;
/** Metres of leaf carpet in one texture repeat. */
export const BLAD_M = { BLAD_ROND: 1.15, BLAD_EIK: 1.35, BLAD_HAND: 1.7, BLAD_KASTANJE: 1.9, BLAD_VEER: 1.35, BLAD_FIJN: 1.05, BLAD_WILG: 1.2, NAALD: 1.2 };
/** Outline of a leaf: is (x 0..1 along the leaf, y across, in leaf lengths) inside? Returns > 0 inside. */
const VORM = {
  rond: (x, y) => .37 * sin(PI * min(1, max(0, x)) ** .72) * (1 - .25 * x) - abs(y),
  smal: (x, y) => .085 * sin(PI * min(1, max(0, x)) ** .8) ** .8 - abs(y),
  fijn: (x, y) => (x < .28 ? x * 1.35 : (1 - x) * .53) - abs(y),
  eik: (x, y) => { const s = sin(PI * min(1, max(0, x)) ** 1.25); return (.29 * s ** .8) * (.74 + .26 * cos(x * 25)) - abs(y); },
  omgekeerd: (x, y) => .17 * sin(PI * min(1, max(0, x)) ** 1.9) - abs(y),
  hand: (x, y) => { const X = x - .36, a = abs(atan2(y, X)), d = hypot(X, y), k = a / PI, lob = abs(cos(a * 3.2)) ** 1.1, punt = abs(cos(a * 9.6)) * .05; return k > .8 ? .1 - d : .2 + (.42 - .3 * k) * lob + punt * lob - d; }, // five pointed lobes
};
/** Takes light and dark patches out of a picture that repeats every few metres: from a height the repetition would show as a woven pattern over a whole meadow. */
function effen(C, sterk, R = 13) {
  const S = 256, B = Float32Array.from(C), T = new Float32Array(C.length), n = R * 2 + 1;
  for (let keer = 0; keer < 2; keer++) for (const as of [0, 1]) { for (let i = 0; i < S; i++) for (let q = 0; q < 3; q++) { const o = (j) => ((as ? (j & 255) * S + i : i * S + (j & 255)) * 3) + q; let som = 0; for (let j = -R; j <= R; j++) som += B[o(j)]; for (let j = 0; j < S; j++) { T[o(j)] = som / n; som += B[o(j + R + 1)] - B[o(j - R)]; } } B.set(T); }
  for (let q = 0; q < 3; q++) { let m = 0; for (let i = q; i < B.length; i += 3) m += B[i]; m /= S * S; for (let i = q; i < C.length; i += 3) C[i] *= 1 + sterk * (m / Math.max(1, B[i]) - 1); }
}
function tapijt(k, { soort, leng, lagen, takken = 0, hangend = false, veer = 0, waaier = 0, dicht = false }) {
  const S = 256, C = new Float32Array(S * S * 3).fill(46), A = new Float32Array(S * S), f = VORM[soort], { rnd } = k;
  const zet = (x, y, c, r, g, b, a) => { const o = ((y & 255) << 8) | (x & 255); C[o * 3] += (r - C[o * 3]) * c; C[o * 3 + 1] += (g - C[o * 3 + 1]) * c; C[o * 3 + 2] += (b - C[o * 3 + 2]) * c; A[o] += (max(a, A[o]) - A[o]) * c; };
  const blad = (cx, cy, h, l, v, warm, a, schaduw = true) => { const c = cos(h), s = sin(h), R = l * 1.05 | 0; // one leaf, first the shadow it throws on what lies below
    if (schaduw) for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) { const u = (x * c + y * s) / l, w = (-x * s + y * c) / l; if (u < -.05 || u > 1.05) continue; const d = f(u, w); if (d > -.02) { const o = (((cy + y + l * .13) & 255) << 8) | ((cx + x - l * .07) & 255); const q = .62; C[o * 3] *= q; C[o * 3 + 1] *= q; C[o * 3 + 2] *= q; } }
    const fx = cx - floor(cx), fy = cy - floor(cy); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const X = x - fx, Y = y - fy, u = (X * c + Y * s) / l, w = (-X * s + Y * c) / l; if (u < -.06 || u > 1.06) continue; const d = f(u, w) * l + .5; if (d <= 0) continue; const nerf = abs(w) * l < .55 && l > 11 ? 1.22 : 1, half = w > 0 ? 1.07 : .93, g = v * nerf * half * (.9 + .2 * u); zet(floor(cx) + x, floor(cy) + y, min(1, d), 127 * g * (1 + warm * .16), 127 * g * (1 + warm * .03), 127 * g * (1 - warm * .22), a); } };
  const steel = (x, y, h, l, a, br = .9) => { for (let t = 0; t < l; t += .5) { const X = x + cos(h) * t, Y = y + sin(h) * t; for (let q = -br; q <= br; q += .5) zet(floor(X - sin(h) * q), floor(Y + cos(h) * q), .8, 96, 82, 64, a); } };
  lagen.forEach(([n, v, a], L) => { for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, g = v * (.82 + rnd() * .36), w = rnd() * 1.6 - .7, l = leng * (.78 + rnd() * .44);
    if (takken && i < takken) { const h = hangend ? PI / 2 + (rnd() - .5) * .35 : rnd() * 2 * PI, t = leng * (hangend ? 4.4 : 2.6); steel(x, y, h, t, a); const m = hangend ? 13 : 7; for (let j = 0; j < m; j++) { const q = (j + .6) / m * t, z = j & 1 ? 1 : -1; blad(x + cos(h) * q, y + sin(h) * q, h + z * (hangend ? .42 : .95) + (rnd() - .5) * .3, l * (1 - .3 * j / m), g * (.92 + rnd() * .16), w, a, L > 0); } continue; }
    if (veer) { const h = rnd() * 2 * PI, t = l; steel(x, y, h, t, a, .5); for (let j = 0; j < veer; j++) { const q = (j / veer) * t, z = j & 1 ? 1 : -1; blad(x + cos(h) * q, y + sin(h) * q, h + (j === veer - 1 ? 0 : z * 1.12), t * .36, g * (.94 + rnd() * .12), w, a, L > 0 && j % 3 === 0); } continue; }
    if (waaier) { const h = rnd() * 2 * PI; for (let j = 0; j < waaier; j++) { const z = (j - (waaier - 1) / 2) / waaier; blad(x, y, h + z * 5.1, l * (1 - abs(z) * .75), g * (.9 + rnd() * .2), w, a, L > 0); } continue; }
    blad(x, y, hangend ? PI / 2 + (rnd() - .5) * 1.3 : rnd() * 2 * PI, l, g, w, a, L > 0);
  } });
  if (dicht) effen(C, .75);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, q = (i) => max(0, min(255, C[o * 3 + i])); k.px(x, y, q(0), q(1), q(2), dicht ? 255 : max(0, min(255, A[o] * 255))); }
}
/** Ground cover drawn as short strokes. n strokes of l pixels, tint(i) gives [r, g, b] factors around 1; ondergrond(x, y) is what shows between them. */
function strepen(k, { n, l, ondergrond, tint, breed = 0 }) {
  const S = 256, C = new Float32Array(S * S * 3); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = ondergrond(x, y), o = (y * S + x) * 3; C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2]; }
  for (let i = 0; i < n; i++) { const x = k.rnd() * S, y = k.rnd() * S, h = k.rnd() * 2 * PI, m = l * (.5 + k.rnd()), c = tint(i, x, y), b = (k.rnd() - .5) * 1.4; for (let t = 0; t < m; t += .7) { const a = h + b * t / m, v = .72 + .5 * t / m; for (let q = 0; q <= breed; q++) { const o = (((floor(y + sin(a) * t + q) & 255) << 8) | (floor(x + cos(a) * t) & 255)) * 3; C[o] = c[0] * v; C[o + 1] = c[1] * v; C[o + 2] = c[2] * v; } } }
  effen(C, breed ? .7 : .88);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = (y * S + x) * 3, q = (i) => max(0, min(255, C[o + i])); k.px(x, y, q(0), q(1), q(2), 255); }
}
/** Four kinds of upright plants, 128 px each, foot at the bottom: tall grass | reed / maize | grain. RGB = colour ratio around 127, A = plant. */
function sprieten(k) {
  const S = 256, C = new Float32Array(S * S * 3).fill(110), A = new Float32Array(S * S), r = k.rnd, zet = (vx, vy, x, y, c, a = 1) => { x = floor(x); y = floor(y); if (x < 3 || x > 124 || y < 2 || y > 127) return; const o = (vy * 128 + y) * S + vx * 128 + x; for (let i = 0; i < 3; i++) C[o * 3 + i] = c[i] * a + C[o * 3 + i] * (1 - a); A[o] = max(A[o], a); };
  for (let y = 0; y < 128; y++) for (let x = 0; x < S; x++) { const v = 1 - y / 127, [a, b] = x < 128 ? [[54, 60, 36], [116, 124, 76]] : [[66, 52, 30], [150, 124, 74]], o = ((128 + y) * S + x) * 3; for (let i = 0; i < 3; i++) C[o + i] = a[i] + (b[i] - a[i]) * v * v; } // between maize and grain: dark at the foot, tops of the rows behind above. The bake puts these two pictures on the sides of a field too
  /** Blade: from the foot x0, height h (px), bend sideways (px at the top), width b at the foot. */
  const halm = (vx, vy, x0, h, bocht, b, c, y0 = 127) => { for (let t = 0; t <= 1; t += .5 / h) { const x = x0 + bocht * t * t, y = y0 - h * (t - abs(bocht) / h * .25 * t * t), w = b * (1 - t * .85) / 2, v = .62 + .5 * t; for (let q = -w; q <= w + .01; q += .5) zet(vx, vy, x + q, y, c.map((e) => e * v * (q > 0 ? 1.08 : .94))); } };
  const kl = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), G = [112, 128, 92], D = [150, 138, 92];
  for (let i = 0; i < 250; i++) { const x = 64 + (r() - .5) * (r() < .6 ? 62 : 104), rn = 1 - .72 * (abs(x - 64) / 60) ** 1.5, h = (30 + r() * r() * 88) * rn; halm(0, 0, x, h, (r() - .5) * 26 + (x - 64) * .42 * h / 100, 2.4, kl(G, D, r() * r() * .9)); if (h > 74 && r() < .6) for (let q = 0; q < 12; q++) zet(0, 0, x + (r() - .5) * 5, 127 - h - q * .8 + 8, [168, 150, 112]); } // grass with ears
  for (let i = 0; i < 9; i++) { const x = 30 + r() * 68, y = 62 + r() * 40, c = [[230, 226, 210], [236, 214, 92], [180, 130, 190], [226, 110, 96]][i % 4]; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 5) zet(0, 0, x + a, y + b, c); }
  for (let i = 0; i < 46; i++) { const x = 64 + (r() - .5) * (r() < .5 ? 66 : 112), h = (82 + r() * 38) * (1 - .3 * (abs(x - 64) / 60) ** 2), w = (r() - .5) * 12, c = kl([104, 122, 86], [130, 131, 98], r() * .6); halm(1, 0, x, h, w, 2, c); for (let j = 0; j < 5; j++) { const t = .22 + j * .16, z = (i + j) & 1 ? 1 : -1, y0 = 127 - h * t; halm(1, 0, x + w * t * t, 24 + r() * 14, z * (13 + r() * 12), 3.4, c.map((v) => v * (.86 + r() * .22)), y0); } if (r() < .55) for (let q = 0; q < 40; q++) zet(1, 0, x + w + (r() - .3) * 7 * sin(q / 40 * PI), 127 - h - 3 + q * .4, [126, 110, 95]); } // reed with plumes
  for (let p = 0; p < 7; p++) { const x = 10 + p * 18 + r() * 5, h = 100 + r() * 14, c = [104, 130, 78]; halm(0, 1, x, h, (r() - .5) * 6, 4.4, c); for (let j = 0; j < 11; j++) { const z = j & 1 ? 1 : -1, y0 = 120 - h * .8 * j / 11, l = 22 + r() * 14, m = z * (15 + r() * 9); for (let t = 0; t <= 1; t += .02) { const X = x + m * t * 1.25, Y = y0 - l * (t - 1.25 * t * t) * 1.5, w = 5.4 * sin(PI * min(1, t * .8 + .2)) / 2; for (let q = -w; q <= w; q += .5) zet(0, 1, X, Y + q, c.map((v) => v * (.78 + .34 * (abs(q) < .6 ? 1.3 : .8) * (1 - t * .3)) * (.94 + .02 * j))); } } for (let q = 0; q < 5; q++) halm(0, 1, x, 9 + r() * 4, (q - 2) * 3, 1, [176, 158, 104], 127 - h); } // maize with leaves and tassel
  for (let i = 0; i < 300; i++) { const x = 4 + r() * 120, h = 74 + r() * 30, w = (r() - .5) * 12, c = kl([170, 146, 88], [186, 158, 92], r()); halm(1, 1, x, h, w, 1.5, c); for (let q = 0; q < 14; q++) { zet(1, 1, x + w + (q & 1 ? 1 : -1) * r() * 1.6, 127 - h - q * .8 + 4, [190, 156, 92].map((v) => v * (.8 + r() * .4))); if (q % 4 === 0) halm(1, 1, x + w, 8, (r() - .5) * 8, .6, [196, 170, 110], 127 - h - q * .6); } } // grain
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, q = (i) => max(0, min(255, C[o * 3 + i])); k.px(x, y, q(0), q(1), q(2), A[o] * 255); }
}
const g = (v, w = 0) => [v * (1 + w), v * (1 + w * .25), v * (1 - w)]; // grey value with a warm (+) or cool (-) touch
export const GROEN = {
  BLAD_ROND: { draw: (k) => tapijt(k, { soort: 'rond', leng: 20, takken: 14, lagen: [[430, .52, .45], [260, .84, .72], [170, 1.16, 1]] }) }, // lime, beech, alder, elm, cherry
  BLAD_EIK: { draw: (k) => tapijt(k, { soort: 'eik', leng: 24, takken: 16, lagen: [[420, .52, .45], [250, .86, .72], [150, 1.18, 1]] }) },
  BLAD_HAND: { draw: (k) => tapijt(k, { soort: 'hand', leng: 25, lagen: [[330, .52, .45], [190, .85, .72], [120, 1.17, 1]] }) }, // plane, maple, sweet gum
  BLAD_KASTANJE: { draw: (k) => tapijt(k, { soort: 'omgekeerd', leng: 27, waaier: 7, lagen: [[90, .52, .45], [52, .86, .72], [32, 1.18, 1]] }) },
  BLAD_VEER: { draw: (k) => tapijt(k, { soort: 'rond', leng: 40, veer: 11, lagen: [[110, .56, .45], [66, .88, .72], [40, 1.18, 1]] }) }, // ash, robinia, honey locust, walnut
  BLAD_FIJN: { draw: (k) => tapijt(k, { soort: 'fijn', leng: 13, takken: 26, lagen: [[1500, .56, .45], [820, .88, .72], [420, 1.2, 1]] }) }, // birch, poplar
  BLAD_WILG: { draw: (k) => tapijt(k, { soort: 'smal', leng: 23, takken: 60, hangend: true, lagen: [[230, .58, .45], [190, .9, .72], [150, 1.2, 1]] }) },
  NAALD: { draw: (k) => { // sprays of needles
    const S = 256, C = new Float32Array(S * S).fill(44), A = new Float32Array(S * S), lijn = (x, y, h, l, v, a) => { for (let t = 0; t < l; t += .6) { const o = ((floor(y + sin(h) * t) & 255) << 8) | (floor(x + cos(h) * t) & 255); C[o] = v * (.8 + .4 * t / l); A[o] = max(A[o], a); } };
    for (const [n, v, a] of [[460, 74, .45], [210, 112, .72], [100, 156, 1]]) for (let i = 0; i < n; i++) { const x = k.rnd() * S, y = k.rnd() * S, h = k.rnd() * 2 * PI, l = 26 + k.rnd() * 16, g = v * (.85 + k.rnd() * .3); for (let t = 0; t < l; t += 1.15) for (const z of [-1, 1]) { const r = 8.5 * (1 - .45 * t / l); lijn(x + cos(h) * t, y + sin(h) * t, h + z * (.95 - .4 * t / l) + (k.rnd() - .5) * .25, r, g, a); } lijn(x, y, h, l, 70, a); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = y * S + x, v = C[o]; k.px(x, y, v, v, v * .94, A[o] * 255); } } },
  /** Clipped hedge, 1.6 m per repeat; tint = vertex colour. */
  HEG: { draw: (k) => tapijt(k, { soort: 'rond', leng: 10, dicht: true, lagen: [[1500, .5, .45], [1100, .86, .72], [700, 1.2, 1]] }) },
  /** Mown lawn, meadow with herbs, forest floor with old leaves and moss, planted bed (soil between low plants). */
  GAZON: { m: 2.2, draw: (k) => strepen(k, { n: 9000, l: 7, ondergrond: (x, y) => g(84 + k.nz(x, y) * .1), tint: (i, x, y) => g(118 + k.nz(x, y) * .13 + (k.rnd() - .5) * 50, (k.rnd() - .45) * .24 + max(0, k.nz(x + 80, y * 2)) * .002) }) },
  WEIDE: { m: 3.2, draw: (k) => strepen(k, { n: 12000, l: 7, ondergrond: (x, y) => g(88 + k.nz(x, y) * .14), tint: (i, x, y) => { const d = k.nz(x * 2, y * 2), h = k.nz(x + 130, y + 60); return h > 40 && i & 1 ? g(136 + k.rnd() * 28, .18) : d < -40 ? g(100 + k.rnd() * 30, -.06) : g(120 + d * .2 + (k.rnd() - .5) * 46, (k.rnd() - .4) * .22); } }) },
  BOSGROND: { m: 4, draw: (k) => strepen(k, { n: 5200, l: 7, breed: 1, ondergrond: (x, y) => g(80 + k.nz(x, y) * .22, .08), tint: (i, x, y) => { const m = k.nz(x * 2 + 50, y * 2); return m > 24 ? [70 + k.rnd() * 30, 128 + k.rnd() * 40, 62] : i % 23 === 0 ? g(186, .12) : g(98 + k.rnd() * 60, .08 + k.rnd() * .16); } }) },
  BED: { m: 2, draw: (k) => tapijt(k, { soort: 'rond', leng: 15, dicht: true, lagen: [[260, .56, .45], [210, .9, .72], [120, 1.24, 1]] }) },
  /** Upright plants, see sprieten(). */
  SPRIET: { draw: sprieten },
  /** Wire netting: 1 m wide, meshes of 6 cm; for fences and goals. */
  GAAS: { draw: (k) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const a = abs(((x + y) % 16) - 8), b = abs(((x - y + 256) % 16) - 8), d = min(8 - a, 8 - b), v = 128 + (k.rnd() - .5) * 16; k.px(x, y, v, v, v, max(0, min(255, (1.55 - d) * 220))); } } },
  SCHORS: { draw: (k) => { // left half: ridges, right half: smooth with spots
    for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const w = k.nz(x * 2, y >> 1) * .09, r = abs(((x + w * 1.6 + k.nz(y, x * 2) * .05 + 512) % 12.8) - 6.4) / 6.4, dw = k.nz(x * 5, y * 2) > 38 ? .7 : 1, v = (70 + 92 * r ** .6 + k.nz(x * 4, y * 3) * .3) * dw; k.px(x, y, v, v, v, 255); }
    for (let y = 0; y < 256; y++) for (let x = 128; x < 256; x++) { const X = x - 128, a = k.nz(X * 2, y * 2) + k.nz(X * 2 + 90, y * 2 + 40) * .6, l = ((y * 5 + (k.nz(X * 2, 7) | 0)) % 97 < 5 && k.nz(X * 2, y) > 8) ? .62 : 1, v = (a > 34 ? 84 : a > 14 ? 112 : a < -52 ? 158 : 136) * l + (k.rnd() - .5) * 10; k.px(x, y, v, v, v * (a > 34 ? .94 : 1), 255); } } },
};
