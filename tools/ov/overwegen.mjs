// Barriers of the level crossings. Measured: the posts (ProRail, layer Paalinstallatie, 6 cm). Derived: over which road each barrier goes and how long it is (post to the middle of the carriageway, or right across a cycle path or footpath).
// bomen() -> { '45.8': [[x, z, heading of the barrier when it is down, length, kind 'weg'|'pad', heading of the traffic that it stops], ...] }      node tools/ov/overwegen.mjs prints them
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, STAD, RD0 } from '../stad/tegels.mjs';
import { rd } from './verzamel.mjs';

const AUTO = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$/, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export function bomen() {
  const J = (f) => JSON.parse(fs.readFileSync(path.join(STAD, f), 'utf8')), S = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/ov/spoor.json'), 'utf8')).crossings, out = {};
  const palen = J('prorail/Overwegen_10.json').features.filter((f) => f.properties.PAALINSTALLATIE_TYPE === 'AHOB').map((f) => ({ x: f.geometry.coordinates[0] - RD0.x, z: RD0.y - f.geometry.coordinates[1] })), wegen = [];
  for (const e of J('osm/ways.json').elements) { const t = e.tags ?? {}; if (!t.highway || t.highway === 'steps' || t.tunnel || t.bridge) continue; const P = e.geometry.map((g) => { const p = rd(g.lat, g.lon); return { x: p[0], z: -p[1] }; }); for (let i = 1; i < P.length; i++) if (S.some((c) => Math.hypot(P[i].x - c.x, P[i].z - c.z) < 60 || Math.hypot(P[i - 1].x - c.x, P[i - 1].z - c.z) < 60)) wegen.push({ auto: AUTO.test(t.highway), een: t.oneway === 'yes', a: P[i - 1], b: P[i] }); }
  /** Roads beside a point: distance to the middle line, and the unit vector towards it. */
  const naast = (p) => wegen.map((w) => { const dx = w.b.x - w.a.x, dz = w.b.z - w.a.z, l = Math.hypot(dx, dz) || 1, s = ((p.x - w.a.x) * dx + (p.z - w.a.z) * dz) / l; if (s < -1 || s > l + 1) return null; const qx = w.a.x + dx / l * s, qz = w.a.z + dz / l * s, d = Math.hypot(qx - p.x, qz - p.z); return { w, d, nx: (qx - p.x) / d, nz: (qz - p.z) / d, ux: dx / l, uz: dz / l }; }).filter(Boolean).sort((a, b) => a.d - b.d);
  for (const c of S) {
    const L = palen.filter((p) => Math.hypot(p.x - c.x, p.z - c.z) < 25), B = out[c.id] = [];
    if (!L.length) { const w = naast(c)[0]; if (w && w.d < 14) { const px = c.x + w.nx * w.d, pz = c.z + w.nz * w.d; for (const s of [1, -1]) { const h = Math.atan2(w.ux * s, -w.uz * s), rx = Math.cos(h), rz = Math.sin(h); L.push({ x: px - w.ux * s * 6 + rx * 2, z: pz - w.uz * s * 6 + rz * 2 }); } } } // no posts in the data: one on each side, on the right (assumption)
    for (const p of L) {
      const N = naast(p), pad = N.find((n) => !n.w.auto && n.d < 3.3), weg = N.find((n) => n.w.auto && n.d < 7.2), k = weg && (!pad || (weg.nx * pad.nx + weg.nz * pad.nz < 0 && weg.d < 6)) ? weg : pad ?? weg; if (!k) continue;
      const tx = c.x - p.x, tz = c.z - p.z, s = Math.sign(tx * k.ux + tz * k.uz) || 1, len = k === weg ? k.d - (k.w.een ? -1.6 : .2) : k.d + 1.2; B.push([r1(p.x), r1(p.z), r2(Math.atan2(k.nx, -k.nz)), r1(Math.max(2.2, Math.min(7.5, len))), k === weg ? 'weg' : 'pad', r2(Math.atan2(k.ux * s, -k.uz * s))]);
    }
  }
  return out;
}
if (process.argv[1]?.endsWith('ov/overwegen.mjs')) for (const [k, l] of Object.entries(bomen())) console.log(k, l.map((b) => b.join(' ')).join(' | '));
