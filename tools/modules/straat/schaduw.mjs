// Where the aerial photo lies in shadow on a carriageway, so that its paint could not be measured there: OETEL_TILE=tx,ty node tools/modules/straat/schaduw.mjs  ->  data/raw/stad/straat/schaduw/<tx>_<ty>.bin
// MEASURED: brightness and tint of the 8 cm photo per 2 m (shadow is dark and blue, dark asphalt is not blue). One bit per square of 2 m, 512 x 512, row by row from the south-west corner of the tile.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { STAD } from '../../stad/tegels.mjs';

const [tx, ty] = process.env.OETEL_TILE.split(',').map(Number), F = path.join(STAD, 'straat/lucht', `${tx}_${ty}`), B = 204.8, P = 2500, n = 512, uit = new Uint8Array(n * n / 8), K = 4, PK = P / K; let al = 0, donker = 0;
for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 5; gy++) {
  const f = path.join(F, `2026_${gx}_${gy}.jpg`); if (!fs.existsSync(f)) continue; const b = await sharp(f).resize(PK, PK, { kernel: 'nearest' }).removeAlpha().raw().toBuffer(), m = B / PK; // every fourth pixel
  const T = new Map(); for (let j = 0; j < PK; j++) for (let i = 0; i < PK; i++) { const o = (j * PK + i) * 3, r = b[o], g = b[o + 1], u = b[o + 2]; if (r + g + u < 24) continue; const x = gx * B + (i + .5) * m, y = (gy + 1) * B - (j + .5) * m, k = Math.min(n - 1, Math.floor(y / 2)) * n + Math.min(n - 1, Math.floor(x / 2)); let t = T.get(k); if (!t) T.set(k, t = [0, 0]); t[0]++; if ((r * 2 + g * 4 + u) / 7 < 96 && u - r > 3) t[1]++; }
  for (const [k, [a, d]] of T) { if (a < 8) continue; al++; if (d > a * .5) { uit[k >> 3] |= 1 << (k & 7); donker++; } }
}
const U = path.join(STAD, 'straat/schaduw'); fs.mkdirSync(U, { recursive: true }); fs.writeFileSync(path.join(U, `${tx}_${ty}.bin`), uit); console.log(`${tx},${ty}: ${al} squares of 2 m seen, ${donker} in shadow`);
