// Traffic signs and street name signs. MEASURED: place, code, value, text on the plate and driving direction of the 14,300 signs (NDW), names of the streets (register of the paths).
// DERIVED: the exact angle (along the road beside it), height and size, which signs share a post (closer than 0.6 m), a post that would stand on the road moves to its edge; the corner where a street name stands.
// extra.borden = { p: [[x, y (tile-local), foot, height]] posts, b: [[x, y, height of the middle, compass heading of the traffic that reads it (rad), width, height, face]] }, faces: src/world/straat/gezichten.js
import { borden, laag } from '../lib/raw.mjs';
import { SURFACE as S } from '../../src/world/format.js';
import { kan } from '../../src/world/straat/gezichten.js';
import { wegzoeker, vloer } from './straat/weg.mjs';

const RANG = 'BJACDFGELH', EVB = /opladen|oplaad/i;
/** Name of the face for a sign of the register, or null: not drawn (electronic signs, unknown ones, crosses of the railway). */
function gezicht(b) {
  const c = b.code, v = b.zwart && b.zwart !== 'Unknown' ? String(b.zwart) : ''; if (c === 'onbekend' || c === 'A3' || /^J1[0-3]/.test(c) && c !== 'J10') return null; if (/^A2\(Zone/.test(c)) return 'A2z:30';
  if (c === 'A1') return !v ? null : /^(30|60)$/.test(v) ? `A1z:${v}` : `A1:${v}`; if (c === 'A2') return /^(30|60)$/.test(v) ? `A2z:${v}` : `A2:${v}`; if (c === 'A4') return `A4:${v || 50}`; if (!kan(c)) return null;
  if (/^(D2|D5|D6|C4)$/.test(c)) return `${c}:${v || (c === 'D2' ? 'RO' : 'R')}`; if (/^(C17|C18|C19|C20|C21|L1)$/.test(c)) return v ? `${c}:${v.replace('.', ',')}` : null; if (/^H[12]$/.test(c)) return `${c}:${v || "'s-Hertogenbosch"}`; return c;
}
const maat = (f) => { const c = f.split(':')[0]; return /^H/.test(c) ? [1.7, .8] : /^(A1z|A2z|E10|E11)$/.test(c) ? [.84, .84] : /^(B|J)/.test(c) ? [.78, .78] : /^(G5|G6)$/.test(c) ? [.95, .95] : c === 'C4' ? [.85, .85] : /^(E|L|G13|G14)/.test(c) ? [.56, .56] : c === 'OB' ? [.58, .25] : [.64, .64]; };

function bouw({ OFF, H, at, niv, net, ch, inside, bld, openW, surf, lampPos }) {
  const wegen = wegzoeker(net), L = [], G = new Map(), weg = (o) => surf[o] === S.ROAD || surf[o] === S.CYCLE || surf[o] === S.PARKING; let n = 0, uitv = 0, namen = 0;
  for (const b of borden()) { const f = gezicht(b); if (!f) { uitv++; continue; } const [x, y] = b.point; let g = null; for (const q of G.get(`${Math.floor(x / 2)},${Math.floor(y / 2)}`) ?? []) if (Math.hypot(q.x - x, q.y - y) < .6) g = q; if (!g) { g = { x, y, l: [], weg: b.road }; L.push(g); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = `${Math.floor(x / 2) + i},${Math.floor(y / 2) + j}`; if (!G.has(k)) G.set(k, []); G.get(k).push(g); } }
    g.l.push({ f, h: b.bearing ?? 0, t: (Array.isArray(b.tekst) ? b.tekst : []).map((t) => String(t.text ?? '').replace(/\n/g, ' ').trim()).filter((t) => t && t !== 'onleesbaar').map((t) => EVB.test(t) ? 'opladen elektrische voertuigen' : t.slice(0, 60)) }); }
  const uit = (x, y) => ((ch(x, y).extra.borden ??= { p: [], b: [] })), vlak = vloer({ niv, H, at, openW });
  const paal = (x, y, z, h) => { const c = ch(x, y); uit(x, y).p.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +h.toFixed(2)]); (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((x - c.cx) * 128), Math.round(-(y - c.cy) * 128), 8, Math.round((z - .5) * 64), Math.round((z + 2.5) * 64)); };
  for (const g of L) {
    let { x, y } = g, o = at(x, y); if (o < 0) continue; if ((weg(o) || bld[o])) { let best = 9; const X = x, Y = y; for (let r = .4; r < 4.2 && best === 9; r += .4) for (let k = 0; k < 16; k++) { const u = X + r * Math.cos(k * .3927), v = Y + r * Math.sin(k * .3927), q = at(u, v); if (q >= 0 && !weg(q) && !bld[q] && !openW[q]) { x = X + (r + .25) * Math.cos(k * .3927); y = Y + (r + .25) * Math.sin(k * .3927); best = r; break; } } if (best === 9 || bld[at(x, y)]) { uitv++; continue; } }
    if (!inside([x, y])) continue; o = at(x, y); const w = wegen(x, y, 18), eigen = w.filter((q) => g.weg && net.names?.[q.e.n] === g.weg), [vx, vy, z] = vlak(x, y, eigen.length ? eigen : w); /* the register names the road of a sign: that is the one whose level counts */ x = vx; y = vy; o = at(x, y); if (openW[o] && (niv.hoogte(x, y, 1) ?? null) === null) { uitv++; continue; } const snel = (w[0]?.e.speed ?? 50) >= 70 ? 1.35 : 1, R = new Map();
    for (const s of g.l) { const a = Math.PI / 2 - s.h * Math.PI / 180; let k = a, m = .62; for (const q of w) { const c = Math.cos(q.h - a), v = Math.abs(c) - q.d * .012; if (v > m) { m = v; k = c > 0 ? q.h : q.h + Math.PI; } } const key = Math.round(s.h / 90) % 4; if (!R.has(key)) R.set(key, { a: k, l: [] }); R.get(key).l.push(s); }
    let hoog = 0; for (const { a, l } of R.values()) {
      const h = Math.PI / 2 - a, zien = new Set(), rij = l.filter((s) => !zien.has(s.f) && zien.add(s.f)).sort((p, q) => RANG.indexOf(q.f[0]) - RANG.indexOf(p.f[0])).slice(0, 4), breed = rij.some((s) => /^H/.test(s.f)); let v = breed ? 1.3 : 2.15; const fx = Math.cos(a) * .05, fy = Math.sin(a) * .05;
      for (const s of rij) for (const f of [...s.t.slice(0, 2).map((t) => `OB:${t}`).reverse(), s.f]) { const [bw, bh] = maat(f).map((m) => m * snel); uit(x, y).b.push([+(x - fx).toFixed(2), +(y - fy).toFixed(2), +(z + v + bh / 2).toFixed(2), +h.toFixed(3), +bw.toFixed(2), +bh.toFixed(2), f]); v += bh + .03; n++; }
      hoog = Math.max(hoog, v); if (breed) { for (const k of [-.75, .75]) paal(x + Math.sin(a) * k * snel, y - Math.cos(a) * k * snel, z, v - .1); hoog = -9; }
    }
    if (hoog > 0) paal(x, y, z, hoog - .06);
  }
  // street names: one post on a corner of every junction of streets with different names
  const J = new Map(); for (const e of net.edges) { if (!(e.kind > 0) || e.kind === 9 || e.kind === 1 || e.n < 0) continue; for (const [k, v] of [[e.a, e.p[0] ?? net.nodes[e.b]], [e.b, e.p.at(-1) ?? net.nodes[e.a]]]) { const q = net.nodes[k], a = Math.atan2(v[1] - q[1], v[0] - q[0]); if (!J.has(k)) J.set(k, []); J.get(k).push({ n: e.n, a, w: e.w ?? 5 }); } }
  const staat = []; for (const [k, l] of J) {
    const wie = [...new Set(l.map((e) => e.n))]; if (wie.length < 2 || l.length < 3) continue; const [x0, y0] = net.nodes[k]; if (!inside([x0, y0]) || staat.some((s) => Math.hypot(s[0] - x0, s[1] - y0) < 42 && wie.every((q) => s[2].includes(q)))) continue; l.sort((p, q) => p.a - q.a); let plek = null;
    for (let i = 0; i < l.length && !plek; i++) { const p = l[i], q = l[(i + 1) % l.length], d = ((q.a - p.a) % 6.2832 + 6.2832) % 6.2832; if (p.n === q.n || d > 2.8 || d < .5) continue; const m = p.a + d / 2; for (let r = 3; r < 17; r += .5) { const x = x0 + r * Math.cos(m), y = y0 + r * Math.sin(m), o = at(x, y); if (o < 0 || bld[o] || openW[o]) break; if (!weg(o) && !weg(at(x + .6, y)) && !weg(at(x - .6, y)) && !weg(at(x, y + .6)) && !weg(at(x, y - .6))) { plek = [x, y, [p, q]]; break; } } }
    if (!plek || !inside(plek)) continue; const [x, y, twee] = plek, z = vlak(x, y, [{ d: 0, z: net.nodes[k][2] ?? NaN }])[2]; staat.push([x0, y0, wie]); paal(x, y, z, 2.75); namen++;
    twee.forEach((e, i) => { const naam = net.names?.[e.n]; if (!naam) return; const w = Math.min(1.5, Math.max(.72, .075 * naam.length)), nx = -Math.sin(e.a), ny = Math.cos(e.a), mx = x + Math.cos(e.a) * w / 2, my = y + Math.sin(e.a) * w / 2; for (const s of [1, -1]) ch(x, y).signs.push({ name: naam, x: mx, y: my, h: z + 2.36 + i * .24, w, nx: nx * s, ny: ny * s, col: [21, 66, 139], cat: 'straat' }); });
  }
  return `${n} signs, ${uitv} not drawn, ${namen} corners with street names`;
}
export default { naam: 'straat-borden', volgorde: 8, bouw };
