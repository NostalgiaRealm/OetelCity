// Shop name boards: one small canvas atlas per chunk.
export const SIGN_W = 256, SIGN_H = 32, COLS = 4;
export function drawSigns(signs, create) {
  const rows = Math.ceil(signs.length / COLS), c = create(COLS * SIGN_W, Math.max(1, rows) * SIGN_H), g = c.getContext('2d');
  const fonts = ['600 21px Georgia, serif', '700 20px system-ui, sans-serif', 'italic 600 21px Georgia, serif', '500 20px "Trebuchet MS", sans-serif'];
  signs.forEach(([name, , , , , , , col], i) => { const x = (i % COLS) * SIGN_W, y = (i / COLS | 0) * SIGN_H, light = col[0] * .3 + col[1] * .59 + col[2] * .11 > 140; const straat = col[0] === 21 && col[1] === 66 && col[2] === 139; g.fillStyle = `rgb(${col})`; g.fillRect(x, y, SIGN_W, SIGN_H); g.strokeStyle = light ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.3)'; g.strokeRect(x + 2.5, y + 2.5, SIGN_W - 5, SIGN_H - 5); g.fillStyle = light ? '#2a2622' : '#fbf4e4'; g.font = straat ? '700 20px "Helvetica Neue", Arial, sans-serif' : fonts[(name.length * 7 + name.charCodeAt(0)) % 4]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x + SIGN_W / 2, y + SIGN_H / 2 + 1, SIGN_W - 16); });
  return c;
}
/** Quads for the boards, world coordinates. */
export function signGeometry(signs) {
  const n = signs.length, P = new Float32Array(n * 12), T = new Float32Array(n * 8), S = new Float32Array(n * 4), I = new Uint16Array(n * 6), rows = Math.ceil(n / COLS);
  signs.forEach(([, x, y, z, w, nx, nz], i) => { const hw = Math.min(w, 4.4) / 2, hh = hw * 2 / 8, ux = nz, uz = -nx, u0 = (i % COLS) / COLS, u1 = u0 + 1 / COLS, v0 = (i / COLS | 0) / rows, v1 = v0 + 1 / rows; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => { P.set([x + ux * hw * a + nx * .04, y + hh * b, z + uz * hw * a + nz * .04], i * 12 + k * 3); T.set([a < 0 ? u0 : u1, b < 0 ? v1 : v0], i * 8 + k * 2); S[i * 4 + k] = .95; }); I.set([0, 1, 2, 0, 2, 3].map((v) => v + i * 4), i * 6); });
  return { P, T, S, I };
}
