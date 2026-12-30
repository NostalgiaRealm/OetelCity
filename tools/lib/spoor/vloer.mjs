// Exact walking surfaces. The general levels (tools/lib/niveaus.mjs) have nodes every 2 m or 4 m: too coarse for stairs of three metres. A surface here gives its own height function;
// its cells go into the three walking layers of the chunk. A layer that takes such cells gets nodes every 0.5 m (the reader takes the step from the length of the stream, see "Levels" in docs/city.md). Nothing is drawn here.
// Two surfaces that touch at different heights may not share a node, so every cell takes a layer in which its nodes are free or have the same height.
import { bbox, inPoly } from '../geo.mjs';

const GEEN = -32768, VAST = 255, VERVANGT = 32, C = 256, M = 128, N1 = C + 1; // C cells of 0.5 m, chunk of M metres
/** The same surface with nodes twice as close, until there is one for every cell: halfway points of the edges and of the south-west to north-east diagonal. */
function fijner(l) {
  const n = Math.round(Math.sqrt(l.H.length)); if (n >= N1) return l; const m = n * 2 - 1, H = new Int16Array(m * m).fill(GEEN), T = new Uint8Array(m * m).fill(VAST), twee = (a, b) => l.H[a] === GEEN || l.H[b] === GEEN ? GEEN : Math.round((l.H[a] + l.H[b]) / 2);
  for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) { const r0 = r >> 1, c0 = c >> 1, a = r & 1 ? (r0 + 1) * n + c0 : r0 * n + c0, b = c & 1 ? r0 * n + c0 + 1 : r0 * n + c0, o = r * m + c; H[o] = twee(a, b); T[o] = Math.min(l.T[a], l.T[b]); } // odd row and column: a = south-west, b = north-east
  return fijner({ S: l.S, H, T });
}

export class Vloeren {
  constructor(ctx) { this.l = []; this.HALF = ctx.HALF; this.n = { cellen: 0, knel: 0 }; }
  /** polys = [[outer ring, ...holes], ...] in tile metres; h(x, y) also gives sensible heights up to 1.5 m outside; klasse = SURFACE. */
  add(polys, h, klasse) { this.l.push({ polys, h, klasse, b: bbox(polys.flatMap((p) => p[0])) }); }
  /** Puts itself between the levels and the file: call once in bouw(). */
  hang(niv) { const oud = niv.layers; niv.layers = (i, j) => this.meng(oud(i, j), i, j); }
  meng(lagen, ci, cj) {
    const x0 = -this.HALF + ci * M, y1 = -this.HALF + (cj + 1) * M, V = this.l.filter((v) => v.b[0] < x0 + M && v.b[2] > x0 && v.b[1] < y1 && v.b[3] > y1 - M); if (!V.length) return lagen;
    const L = (lagen ?? []).slice(0, 3); while (L.length < 3) L.push({ S: new Uint8Array(C * C), H: new Int16Array(65 * 65).fill(GEEN), T: new Uint8Array(65 * 65).fill(VAST) });
    const F = L.map(fijner), used = F.map((l) => { const u = new Uint8Array(N1 * N1); for (let r = 0; r < C; r++) for (let c = 0; c < C; c++) if (l.S[r * C + c]) { const o = r * N1 + c; u[o] = u[o + 1] = u[o + N1] = u[o + N1 + 1] = 1; } return u; }), raak = new Set();
    for (const v of V) {
      const c0 = Math.max(0, Math.floor((v.b[0] - x0) * 2) - 1), c1 = Math.min(C - 1, Math.ceil((v.b[2] - x0) * 2) + 1), r0 = Math.max(0, Math.floor((y1 - v.b[3]) * 2) - 1), r1 = Math.min(C - 1, Math.ceil((y1 - v.b[1]) * 2) + 1); let vorige = 0;
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const p = [x0 + (c + .5) / 2, y1 - (r + .5) / 2]; if (!v.polys.some((q) => inPoly(p[0], p[1], q))) continue; const o = r * C + c;
        const nodes = [r * N1 + c, r * N1 + c + 1, (r + 1) * N1 + c, (r + 1) * N1 + c + 1], z = nodes.map((n) => Math.round(v.h(x0 + n % N1 / 2, y1 - Math.floor(n / N1) / 2) * 128)), mis = (q) => F[q].S[o] ? 1e6 : Math.max(...nodes.map((n, i) => used[q][n] ? Math.abs(F[q].H[n] - z[i]) : 0));
        const keus = [vorige, 0, 1, 2].map((q) => { const m = mis(q); return [m <= 4 ? 0 : m, q]; }).sort((a, b) => a[0] - b[0])[0], q = keus[1]; if (keus[0] > 32) this.n.knel++; if (keus[0] >= 1e6) continue; vorige = q; raak.add(q); this.n.cellen++;
        nodes.forEach((n, i) => { if (!used[q][n]) { F[q].H[n] = z[i]; F[q].T[n] = VAST; used[q][n] = 1; } }); F[q].S[o] = v.klasse | VERVANGT;
      }
    }
    const uit = L.map((l, q) => raak.has(q) ? F[q] : l); if (lagen?.length > 3) uit.push(...lagen.slice(3)); while (uit.length && !uit.at(-1).S.some((s) => s)) uit.pop(); if (process.env.VLOER) console.log('exact floor', ci, cj, JSON.stringify(this.n)); return uit;
  }
}
