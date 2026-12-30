// Buildings younger than the laser flight, from the building register (tools/stad/jong.mjs): their outline, with a height worked out from the floor area; houses in a row get a pitched roof.
// data/jong*.json describes the big ones by hand, part by part (outlines from the aerial photo of 2026): { "<BAG id>": { "bron": "...", "delen": [{ "ring": [[x, z], ...] (world), "h": height above the ground }] } }, or { "plat": true, "h": 6.2 } for a flat roof on the outline of the register.
import fs from 'node:fs';
import pc from 'polygon-clipping';
import { jong } from '../raw.mjs';
import { OFF, ROOT } from '../../config.mjs';
import { inRing, open, ringArea } from '../geo.mjs';

const H = Math.hypot; let HAND; const hand = (id) => (HAND ??= Object.assign({}, ...fs.readdirSync(`${ROOT}/data`).filter((f) => /^jong.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`${ROOT}/data/${f}`, 'utf8')))))[id];
/** Does the 3D model still show what stood here before? */
export const verouderd = (id) => !!jong().get(id)?.vervang || !!hand(id)?.delen;
/** Drawn by a landmark file? */
export const elders = (id) => !!hand(id)?.door;
/** Height and parts of a young building with outline p on ground gr: { h, delen } or null when nothing is known. */
export function jongVorm(id, p, gr) {
  const e = jong().get(id), m = hand(id); if (m?.delen) return { h: Math.max(...m.delen.map((d) => d.h)), delen: m.delen.map((d) => ({ ring: d.ring.map(([x, z]) => [x - OFF.x, -z - OFF.y]), z: () => gr + d.h })) };
  if (m?.plat) return { h: m.h ?? e?.h ?? 6.2 }; // seen on the aerial photo: a flat roof, although the rule gives a pitched one
  if (!e?.h) return null; if (!e.kap) return { h: e.h };
  // pitched roof: two halves of the body, and low extensions in front and behind
  const { u, v0, v1, z } = e.kap, w = [-u[1], u[0]], m0 = (v0 + v1) / 2, half = (v1 - v0) / 2, R = 60, c = p[0].reduce((s, q) => [s[0] + q[0] / p[0].length, s[1] + q[1] / p[0].length], [0, 0]), u0 = c[0] * u[0] + c[1] * u[1], baan = (a, b) => [[[u0 - R, a], [u0 + R, a], [u0 + R, b], [u0 - R, b], [u0 - R, a]].map(([s, t]) => [s * u[0] + t * w[0], s * u[1] + t * w[1]])], fijn = (q) => q.map((r) => r.map(([x, y]) => [Math.round(x * 1024) / 1024, Math.round(y * 1024) / 1024])), delen = [];
  const kap = ([x, y]) => gr + e.h + z * (1 - Math.min(1, Math.abs(x * w[0] + y * w[1] - m0) / half)); try { for (const [a, b, f] of [[v0, m0, kap], [m0, v1, kap], [v0 - R, v0, null], [v1, v1 + R, null]]) for (const q of pc.intersection([p[0]], fijn(baan(a, b)))) { const r = open(q[0]); if (Math.abs(ringArea(r)) > .4) delen.push({ ring: r, z: f ? (x, y) => f([x, y]) : () => gr + Math.min(2.95, e.h) }); } } catch { return { h: e.h }; }
  return { h: e.h + z, delen: delen.length ? delen : undefined };
}
/** The faces of a building made of parts with their own (flat or sloping) roof: walls stand from the lower to the higher roof; the outer ones start on the ground. */
export function vlakken(delen, ground) {
  const F = [], D = delen.map((d) => ({ r: ringArea(d.ring) < 0 ? [...d.ring].reverse() : d.ring, z: d.z }));
  for (const d of D) {
    F.push({ roof: true, rings: [d.r.map(([x, y]) => [x, y, d.z(x, y)])] });
    d.r.forEach((a, i) => { const c = d.r[(i + 1) % d.r.length], dx = c[0] - a[0], dy = c[1] - a[1], l = H(dx, dy); if (l < .02) return; const T = [0, 1]; for (const q of D) if (q !== d) for (const p of q.r) { const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l / l; if (t > .001 && t < .999 && Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / l < .06) T.push(t); } T.sort((p, q) => p - q);
      for (let j = 0; j + 1 < T.length; j++) { const [s, t] = [T[j], T[j + 1]]; if ((t - s) * l < .02) continue; const P = (k) => [a[0] + dx * k, a[1] + dy * k], A = P(s), C = P(t), M = P((s + t) / 2), x = M[0] + dy / l * .08, y = M[1] - dx / l * .08, o = D.find((q) => q !== d && inRing(x, y, q.r)), n0 = o ? o.z(...A) : ground, n1 = o ? o.z(...C) : ground, z0 = d.z(...A), z1 = d.z(...C), a0 = z0 - n0, a1 = z1 - n1; if (a0 < .02 && a1 < .02) continue;
        const X = (k) => { const q = P(s + (t - s) * k); return [...q, z0 + (z1 - z0) * k]; }, r = a0 < 0 || a1 < 0 ? (() => { const k = a0 / (a0 - a1), m = X(k); return a0 < 0 ? [m, [...C, n1], [...C, z1]] : [[...A, n0], m, [...A, z0]]; })() : [[...A, n0], [...C, n1], ...(a1 > .02 ? [[...C, z1]] : []), ...(a0 > .02 ? [[...A, z0]] : [])]; if (r.length > 2) F.push({ roof: false, edge: !o, rings: [r] }); } });
  } return F;
}
