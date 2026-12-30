// Texture layers for ground, road markings, greenery, street furniture and railways. Owner: streets.
// One entry per texture layer (256 x 256 px, generated in code): NAME: { m?: metres per repeat (only for layers mapped from world position, such as
// ground), draw(k) }. k is the drawing kit of textures.js: px(x, y, r, g, b, a), rect(x0, y0, x1, y1, [r, g, b], a, noise), grey((x, y) => v),
// bricks(w, h, contrast, mortar), wall(), plaster(), stone(), glass(x0, y0, x1, y1, curtain), pane, frame, grid, tr, door(), nz(x, y), rnd().
// y = 0 is the TOP of the picture. a = 255: the vertex colour tints the pixel (vertexColour * v / 127), a = 0: the pixel keeps its own colour.
// Use a layer in the bake as L.NAME. Only ADD entries, one per line, and only when a layer that exists will not do: every layer costs 0.35 MB of
// video memory. Changing a name or the order needs a new bake (the numbers follow the order).

// ---- paving. Sizes are real: a street brick is 21 x 10.5 cm with its joint, a pavement tile 30 x 30 cm, an industrial slab 2 x 2 m.
const rand = (a, b, s = 0) => { let h = Math.imul(a * 374761393 + b * 668265263 + s * 2147483647, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const step = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Every pixel is the mean of 2 x 2 samples of f(u, v) = [r, g, b] with u, v in 0..1. */
const fine = (k, f, a = 255) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const c = [0, 0, 0]; for (const p of [.25, .75]) for (const q of [.25, .75]) { const s = f((x + p) / 256, (y + q) / 256); for (let i = 0; i < 3; i++) c[i] += s[i] / 4; } k.px(x, y, Math.max(0, Math.min(255, c[0])), Math.max(0, Math.min(255, c[1])), Math.max(0, Math.min(255, c[2])), a); } };
/** Herringbone of n x n half bricks: every other brick lies across. tone(i, j) = colour of the brick that starts there. */
const herring = (n, joint, tone) => (u, v) => {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), d = ((i - j) % 4 + 4) % 4, lying = d < 2, a = lying ? i - d : i, b = lying ? j : j - (d === 2 ? 1 : 0); // cell a, b holds the start of the brick
  const X = x - a, Y = y - b, e = lying ? Math.min(X, 2 - X, Y, 1 - Y) : Math.min(X, 1 - X, Y, 2 - Y), c = tone((a % n + n) % n, (b % n + n) % n), t = .5 + .5 * step(joint * .35, joint, e); return c.map((q) => q * t);
};
/** Running bond: nx x ny stones, every other row half a stone further. */
const bond = (nx, ny, jx, jy, tone, dark = .55) => (u, v) => { const j = Math.floor(v * ny), x = u * nx + (j & 1) / 2, i = Math.floor(x), X = x - i, Y = v * ny - j, e = Math.min(Math.min(X, 1 - X) / jx, Math.min(Y, 1 - Y) / jy); return tone(i % nx, j).map((q) => q * (dark + (1 - dark) * step(.4, 1, e))); };

import { draw as letters } from './letters.js';
import { GROEN } from './groen/lagen.js';
// ---- railway: crushed stone. gx x gy stones in the picture, all sizes repeat. Gives per pixel the three factors by which a stone differs from the mean colour
const steenslag = (k, gx, gy) => {
  const P = Array.from({ length: gx * gy }, () => [k.rnd(), k.rnd(), .82 + k.rnd() * .5, k.rnd()]), w = 256 / gx, h = 256 / gy;
  return (x, y) => {
    const i = Math.floor(x / w), j = Math.floor(y / h); let a = 1e9, b = 1e9, s = null, dx = 0, dy = 0;
    for (let n = -1; n < 2; n++) for (let m = -1; m < 2; m++) { const q = P[((j + n + gy) % gy) * gx + (i + m + gx) % gx], u = (i + m + .1 + q[0] * .8) * w - x, v = (j + n + .1 + q[1] * .8) * h - y, d = u * u + v * v; if (d < a) { b = a; a = d; s = q; dx = u; dy = v; } else if (d < b) b = d; }
    const e = Math.sqrt(b) - Math.sqrt(a), f = s[2] * (e < .8 ? .55 : 1) + (dx + dy) * .035, c = s[3]; return c > .86 ? [f * 1.1, f * .95, f * .84] : c > .74 ? [f * .92, f * .97, f * 1.03] : [f, f, f]; // reddish and bluish stones between the grey ones
  };
};
/** Track from above, 2.8 m across and 2.4 m along (4 sleepers). The ballast takes the vertex colour, as BALLAST does. sleeper(u, v) in metres from its middle gives [r, g, b] or null. Rails are painted for the distance; near they lie under the real ones. */
const spoorbed = (k, len, wid, sleeper) => {
  const st = steenslag(k, 56, 48); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = (x + .5) / 256 * 2.8 - 1.4, v = ((y + .5) % 64) / 64 * .6 - .3, r = Math.abs(Math.abs(u) - .7535), s = Math.abs(u) < len / 2 + k.nz(x, y) * 1e-4 && Math.abs(v) < wid / 2 + k.nz(y, x) * 8e-5 ? sleeper(u, v, x, y) : null, g = Math.max(0, 1 - Math.max(0, Math.abs(u) - .75) / .45);
    if (r < .034) k.px(x, y, 148, 142, 134, 0); else if (r < .072) k.px(x, y, 78, 60, 48, 0); // rail and its foot
    else if (s && !(k.nz(x * 2, y * 2) > 62)) k.px(x, y, s[0], s[1], s[2], 120); // some stones lie on the sleepers
    else { const f = st(x, y), d = s === null && Math.abs(v) < wid / 2 + .03 && Math.abs(u) < len / 2 + .03 ? .72 : 1; k.px(x, y, Math.min(255, 128 * f[0] * d * (1 + .03 * g)), Math.min(255, 128 * f[1] * d * (1 - .04 * g)), Math.min(255, 128 * f[2] * d * (1 - .12 * g)), 255); } // brake dust makes the middle browner
  }
};

export const STRAAT = {
  KEPER: { m: 2.1, draw: (k) => { const f = herring(20, .11, (i, j) => { const t = 98 + 58 * rand(i, j), h = rand(i, j, 5), w = h > .8 ? 14 : h < .2 ? -9 : 0; return [t + w, t, t - w * .6]; }); fine(k, (u, v) => { const n = k.nz(u * 700, v * 700) * .13 + k.nz(u * 256, v * 256) * .05; return f(u, v).map((c) => c + n); }); } }, // baked street bricks
  BSSKEPER: { m: 2.1, draw: (k) => { const f = herring(20, .13, (i, j) => { const t = 117 + 22 * rand(i, j, 3); return [t, t, t]; }); fine(k, (u, v) => { const n = k.nz(u * 900, v * 900) * .1 + k.nz(u * 256, v * 256) * .08; return f(u, v).map((c) => c + n); }); } }, // concrete street bricks
  TEGEL: { m: 2.4, draw: (k) => { const f = bond(8, 8, .035, .035, (i, j) => { const t = 116 + 22 * rand(i, j, 7) - (rand(i, j, 8) > .93 ? 18 : 0); return [t, t, t]; }, .6); fine(k, (u, v) => { const n = k.nz(u * 512, v * 512) * .09 + k.nz(u * 1024 + 90, v * 1024) * .1; return f(u, v).map((c, q) => c + n - (q === 1 ? 0 : Math.max(0, k.nz(u * 256 + 60, v * 256) - 34) * .16)); }); } }, // pavement tiles of 30 x 30 cm, joints with some moss
  ASFALT: { m: 2.6, draw: (k) => k.grey((x, y) => { const r = k.rnd(); return 125 + k.nz(x, y) * .1 + k.nz(x * 5, y * 5) * .13 + (r > .93 ? 34 : r < .1 ? -30 : (r - .5) * 26); }) }, // asphalt with its small stones
  STELCON: { m: 4, draw: (k) => fine(k, (u, v) => { const i = Math.floor(u * 2), j = Math.floor(v * 2), X = u * 2 - i, Y = v * 2 - j, e = Math.min(X, 1 - X, Y, 1 - Y) * 2, t = 122 + 16 * rand(i, j, 11) + k.nz(u * 512, v * 512) * .2 + k.nz(u * 1100, v * 1100) * .06 - Math.max(0, k.nz(u * 256, v * 256 + 70) - 30) * .5, c = e < .012 ? 58 : e < .03 ? 104 : t; return [c, c, c]; }) }, // concrete slabs of 2 x 2 m
  GRASTEGEL: { m: 1.6, draw: (k) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const j = y >> 5, X = (x + (j & 1) * 32) & 63, Y = y & 31, n = k.nz(x * 3, y * 3), hole = X > 10 && X < 54 && Y > 8 && Y < 26, g = (k.rnd() - .5) * 34; if (hole || X < 2 || Y < 2) k.px(x, y, 74 + n * .2 + g * .6, 92 + n * .22 + g, 44 + n * .12 + g * .4, 0); else { const t = 124 + n * .16 + (rand(x + (j & 1) * 32 >> 6 & 3, j, 2) - .5) * 18; k.px(x, y, t, t, t, 255); } } } }, // concrete tiles with grass in the holes
  PADGRIND: { m: 1.7, draw: (k) => { const P = []; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) P.push([i + .15 + .7 * rand(i, j, 21), j + .15 + .7 * rand(i, j, 22), 104 + 58 * rand(i, j, 23)]); k.grey((x, y) => { const X = x / 6.4, Y = y / 6.4, I = X | 0, J = Y | 0; let a = 9, b = 9, c = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const g = P[((J + q + 40) % 40) * 40 + (I + p + 40) % 40], d = Math.hypot(((X - g[0]) % 40 + 60) % 40 - 20, ((Y - g[1]) % 40 + 60) % 40 - 20); if (d < a) { b = a; a = d; c = g[2]; } else if (d < b) b = d; } return (b - a < .14 ? 70 : c - a * 26) + k.nz(x, y) * .1; }); } }, // gravel
  BAND: { m: 2, draw: (k) => k.grey((x, y) => ((x & 127) < 1.5 ? 74 : 124) + k.nz(x, y) * .12 + k.nz(x * 4, y * 4) * .08 + (rand(x >> 7, 0, 9) - .5) * 10) }, // kerb stones of 1 m, lying along the x axis
  VERF: { m: 1.3, draw: (k) => k.grey((x, y) => { const w = k.nz(x, y) + k.nz(x * 6 + 31, y * 6) * .55; return 128 - Math.max(0, w - 34) * .75 + (k.rnd() - .5) * 9; }) }, // road paint, a little worn
  ROOD: { m: 2.6, draw: (k) => k.grey((x, y) => { const r = k.rnd(); return 126 + k.nz(x + 40, y) * .1 + k.nz(x * 5, y * 5 + 9) * .1 + (r > .95 ? 30 : r < .08 ? -26 : (r - .5) * 22); }) }, // red asphalt laid over another surface (a layer of its own: the shader draws it on top)
  DAMBORD: { m: 2.4, draw: (k) => fine(k, (u, v) => { const i = Math.floor(u * 8), j = Math.floor(v * 8), X = u * 8 - i, Y = v * 8 - j, e = Math.min(X, 1 - X, Y, 1 - Y), t = ((i + j) & 1 ? 172 : 46) + 12 * rand(i, j, 13) + k.nz(u * 512, v * 512) * .12; return e < .03 ? [70, 70, 68] : [t, t, t]; }) }, // traffic islands: black and white tiles of 30 x 30 cm
  // ---- railway (R1). The stones take the vertex colour, so bed, shoulders and yard always match
  BALLAST: { m: 2, draw: (k) => { const f = steenslag(k, 40, 40); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const c = f(x, y); k.px(x, y, Math.min(255, 128 * c[0]), Math.min(255, 128 * c[1]), Math.min(255, 128 * c[2]), 255); } } },
  /** Platform from the edge (left, u = 0) 1 m inwards, 1.2 m long: white edge, slabs in the vertex colour, white blocks of the safety line. */
  PERRON_RAND: { draw: (k) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const u = (x + .5) / 256, v = ((y + .5) % 128) / 128, n = k.nz(x, y) * .12 + (k.rnd() - .5) * 9, joint = Math.abs(u - .44) < .006 || Math.abs(u - .995) < .006 || (y + 64) % 256 < 2 ? 34 : 0; if (u < .1) k.px(x, y, 214 + n, 211 + n, 202 + n, 0); else if (u > .72 && u < .88 && v > .25 && v < .75) k.px(x, y, 226 + n, 224 + n, 216 + n, 0); else { const w = 126 + n - joint + (u < .44 ? 9 : 0); k.px(x, y, w, w, w, 255); } } } },
  /** Ribbed tiles of the guide line for blind people, 0.6 x 0.6 m, ribs along v. */
  PERRON_LIJN: { draw: (k) => { for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const r = ((x + 21) % 42.67) / 42.67, w = (Math.abs(r - .5) < .23 ? 146 : 104) + (Math.abs(r - .74) < .05 ? -22 : 0) + (y % 128 < 2 || x < 2 || x > 253 ? -26 : 0) + k.nz(x, y) * .1 + (k.rnd() - .5) * 8; k.px(x, y, w, w, w, 255); } } },
  LETTER_WIT: { draw: (k) => letters(k, [240, 240, 236]) },
  LETTER_ZWART: { draw: (k) => letters(k, [16, 24, 58]) },
  SPOOR_BETON: { draw: (k) => spoorbed(k, 2.52, .28, (u, v, x, y) => { const r = Math.abs(Math.abs(u) - .7535), n = k.nz(x, y) * .1 + (k.rnd() - .5) * 12, e = .14 - Math.abs(v) < .012 ? -26 : 0, dirt = Math.max(0, 1 - r / .3) * 26; return r < .15 && Math.abs(v) < .055 ? [92 + n, 78 + n, 66 + n] : [160 + n + e - dirt * .5, 151 + n + e - dirt, 137 + n + e - dirt * 1.5]; }) },
  SPOOR_HOUT: { draw: (k) => { const nerf = Array.from({ length: 256 }, () => (k.rnd() - .5) * 26); spoorbed(k, 2.6, .25, (u, v, x, y) => { const r = Math.abs(Math.abs(u) - .7535), g = nerf[y], n = k.nz(x >> 2, y * 3) * .14 + (k.rnd() - .5) * 8, crack = g < -10.5 && k.nz(x, y * 5) > 6 ? -26 : 0; return r < .17 && Math.abs(v) < .08 ? [96 + n, 72 + n, 56 + n] : [98 + n + g * .6 + crack, 83 + n + g * .6 + crack, 70 + n + g * .6 + crack]; }); } },
  // ---- green (S2): leaves, bark, hedge, lawn, meadow, forest floor: drawn in groen/lagen.js
  ...GROEN,
};
