// The real width of a street: along every edge of the path network the surfaces to the left and right of its line are measured in the loaded city (0.5 m raster),
// so that people walk on the pavement and cars keep to the asphalt, also where the line of the map is not exactly in the middle.
//   const p = profiel.van(edge)          null = not known (yet): nothing loaded there; asks for it to be measured
//   p = { n, stap, rijL, rijR, stoep, vrijL, vrijR }
//     arrays of n samples, every `stap` metres from a to b (right = seen from a to b; all values in metres from the line, left is negative):
//     rijL, rijR        the edges of the asphalt; both 0 where the line is not on a road
//     stoep             4 numbers per sample: pavement on the left from, to; on the right from, to (NaN = none)
//     vrijL, vrijR      for paths: how far you can walk to either side
//     padL, padR        for paths: the strip itself (cycle path without the pavement next to it)
//   profiel.stoep(p, edge, t, side, u)   offset from the line on that side (-1 left, 1 right); u = 0..1 from the kerb to the houses; NaN = no pavement
//   profiel.tick()                       every frame: measures a few edges
//   profiel.na = (edge, p) => ...        called once for every street that has been measured; may still change p (geparkeerd.js takes the parked cars off the asphalt)
import { SURFACE as S } from '../../world/query.js';

const STAP = 4, UIT = 13, D = .5, LOOP = new Set([S.PAVEMENT, S.PEDESTRIAN, S.STAIRS]), DOOR = new Set([S.PARKING, S.GREEN, S.CYCLE, S.ROAD]), RIJ = new Set([S.ROAD, S.CYCLE]);
const vul = (a, n, k, j) => { let vorig = -1; for (let i = 0; i < n; i++) { if (a[i * k + j] !== a[i * k + j]) continue; for (let m = vorig + 1; m < i; m++) a[m * k + j] = vorig < 0 || i - vorig > 6 ? (vorig < 0 && i > 3 ? NaN : a[i * k + j]) : a[vorig * k + j] + (a[i * k + j] - a[vorig * k + j]) * (m - vorig) / (i - vorig); vorig = i; } if (vorig >= 0 && n - vorig <= 4) for (let m = vorig + 1; m < n; m++) a[m * k + j] = a[vorig * k + j]; };
/** Middle value over 5 samples: a side street or a driveway is not a wider road. */
const kalm = (a) => { const o = a.slice(), b = []; for (let i = 0; i < a.length; i++) { b.length = 0; for (let k = Math.max(0, i - 3); k <= Math.min(a.length - 1, i + 3); k++) b.push(o[k]); b.sort((x, y) => x - y); a[i] = b[b.length >> 1]; } };

export const profiel = {
  init(q) { this.q = q; this.bekend = new Map(); this.rij = []; this.net = q.net; this.versie = 0; q.net.on((what, edges) => { if (what === 'remove') for (const e of edges) this.bekend.delete(e); }); },
  van(e) { const p = this.bekend.get(e); if (p) return p === 1 ? null : p; if (p === undefined) { this.bekend.set(e, 1); this.rij.push(e); } return null; },
  tick(ms = .6) {
    const t = performance.now(); for (let k = 0; k < 24 && this.rij.length; k++) { const e = this.rij.shift(); if (e.gone) { this.bekend.delete(e); continue; } const p = this._meet(e); if (p) { this.na?.(e, p); this.bekend.set(e, p); this.versie++; } else this.bekend.delete(e); if (performance.now() - t > ms) return; }
  },
  _meet(e) {
    const q = this.q, n = Math.max(2, Math.min(60, Math.round(e.len / STAP) + 1)), stap = e.len / (n - 1), o = {}, weg = (e.flags & 4) !== 0;
    for (let i = 0; i < n; i += Math.max(1, n >> 2)) { this.net.at(e, i * stap, o); if (!q.isLoaded(o.x, o.z)) return null; } this.net.at(e, e.len, o); if (!q.isLoaded(o.x, o.z)) return null;
    const p = { n, stap, rijL: new Float32Array(n), rijR: new Float32Array(n), stoep: weg ? new Float32Array(n * 4).fill(NaN) : null, vrijL: weg ? null : new Float32Array(n), vrijR: weg ? null : new Float32Array(n), padL: weg ? null : new Float32Array(n), padR: weg ? null : new Float32Array(n) }; let y;
    for (let i = 0; i < n; i++) {
      this.net.at(e, i * stap, o); y = o.y === o.y ? o.y : q.groundHeight(o.x, o.z, y); const rx = Math.cos(o.h), rz = Math.sin(o.h), mid = q.surfaceId(o.x, o.z, y);
      for (const s of [-1, 1]) {
        if (weg) {
          let rand = RIJ.has(mid) ? 0 : NaN, van = NaN, tot = NaN; // the asphalt, then the first pavement of at least a metre
          for (let d = D; d <= UIT; d += D) { const id = q.surfaceId(o.x + rx * d * s, o.z + rz * d * s, y); if (rand !== rand && d < 2.6 && RIJ.has(id)) rand = d; if (rand === rand && van !== van && tot !== tot && RIJ.has(id) && d - rand < 1.1) { rand = d; continue; }
            if (LOOP.has(id)) { if (van !== van) van = d - D * .5; tot = d + D * .5; } else if (van === van) { if (tot - van >= .9) break; van = tot = NaN; } else if (!DOOR.has(id)) break; }
          (s < 0 ? p.rijL : p.rijR)[i] = rand === rand ? s * (rand + D * .5) : 0; if (tot - van >= .9) { p.stoep[i * 4 + (s < 0 ? 0 : 2)] = s * van; p.stoep[i * 4 + (s < 0 ? 1 : 3)] = s * Math.min(tot, van + 5); }
        } else { const groen = mid === S.GREEN || mid === S.NONE, plein = mid === S.ROAD || mid === S.PEDESTRIAN; let d = 0; while (d < 7) { const id = q.surfaceId(o.x + rx * (d + D) * s, o.z + rz * (d + D) * s, y); if (!(LOOP.has(id) || id === S.CYCLE || (plein && id === S.ROAD) || (groen && id === S.GREEN && d < 1))) break; d += D; } (s < 0 ? p.vrijL : p.vrijR)[i] = s * d; d = 0; while (d < 4 && q.surfaceId(o.x + rx * (d + D) * s, o.z + rz * (d + D) * s, y) === mid) d += D; (s < 0 ? p.padL : p.padR)[i] = s * Math.max(.4, d); }
      }
    }
    if (!weg) { kalm(p.padL); kalm(p.padR); } else { kalm(p.rijL); kalm(p.rijR); for (let j = 0; j < 4; j++) vul(p.stoep, n, 4, j); }
    return p;
  },
  /** Interpolated value j of an array with k numbers per sample. */
  op(p, a, k, j, t) { const f = Math.max(0, Math.min(p.n - 1.001, t / p.stap)), i = f | 0, u = f - i, v = a[i * k + j], w = a[(i + 1) * k + j]; return v !== v ? w : w !== w ? v : v + (w - v) * u; },
  stoep(p, t, s, u) { const j = s < 0 ? 0 : 2, a = this.op(p, p.stoep, 4, j, t), b = this.op(p, p.stoep, 4, j + 1, t); if (a !== a || b !== b) return NaN; const w = Math.abs(b - a), m = Math.min(.45, w * .4); return a + s * (m + (w - 2 * m) * u); },
};
