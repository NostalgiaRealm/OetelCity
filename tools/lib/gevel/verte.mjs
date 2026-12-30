// The simple version of houses and flats beyond some 110-260 m: a whole row becomes one block with a pitched roof (about 14 triangles), its front one texture with doors and windows.
import { normal } from '../mesh.mjs';
import { at } from '../ground.mjs';
import { L } from '../../../src/world/format.js';
import { VOL } from './kit.mjs';
import { KLEIN, FLAT } from './soort.mjs';
import { lijnen } from './meten.mjs';

const dot = (p, n) => p[0] * n[0] + p[1] * n[1], ext = (l, n) => { let a = 1e9, b = -1e9; for (const p of l) { const d = dot(p, n); a = Math.min(a, d); b = Math.max(b, d); } return [a, b]; };
/** Front and back layer. The pictures of houses show two houses side by side (doors together) and two storeys; those of flats one storey and two bays. */
export function verLaag(b) { const s = b.g.s, k = b.g.k.kozijn, licht = k[0] + k[1] + k[2] > 520, bk = s.balkon?.soort; if (FLAT.has(b.g.soort)) return { voor: bk === 'galerij' ? L.V_GALERIJ : L.V_FLAT, achter: bk && bk !== 'geen' ? L.V_BALKON : L.V_FLAT, h: b.g.tijd <= 2 ? 3.2 : 2.85, b: (s.travee ?? 7) * (bk === 'galerij' ? 1 : 2) }; return { voor: s.ramen === 'strook' || (s.muur2 ?? []).some((m) => m?.plek?.includes('borstwering')) ? L.V_STROOK : licht ? L.V_RIJ : L.V_DONKER, achter: licht ? L.V_ACHTER : L.V_DONKER, h: 5.7, b: 0 }; }
/** The main shape of a house: front and back eaves and ridge, as distance along the front direction and height; null when it is not a simple gabled or flat house. */
function vorm(b) {
  const g = b.g, lo = b.ground, l = lijnen(b).map((e) => { const u = ext(e.pts, g.u); return { z: e.z, d: e.d, w: u[1] - u[0] }; }).filter((e) => e.w > g.br * .55 && e.z > lo + 1.9); if (!l.length) return null;
  if (g.plat) { const z = Math.max(...l.map((e) => e.z)), t = l.filter((e) => e.z > z - .5), d = t.map((e) => e.d); return Math.max(...d) - Math.min(...d) > 3 ? { plat: true, zn: z, dn: 0, dv: Math.max(...d), zv: z, da: Math.min(...d), za: z } : null; }
  const n = l.reduce((a, e) => e.z > a.z ? e : a), hoog = (n.z - lo) * .3 + lo, v = l.filter((e) => e.d > n.d + .8 && e.z > hoog && e.z < n.z - .3).sort((p, q) => q.d - p.d)[0], a = l.filter((e) => e.d < n.d - .8 && e.z > hoog && e.z < n.z - .3).sort((p, q) => p.d - q.d)[0]; if (!v || !a || n.w < g.br * .75) return null; return { zn: n.z, dn: n.d, zv: v.z, dv: v.d, za: a.z, da: a.d };
}
/** Houses next to each other with the same shape become one piece. */
function stukken(B) {
  const uit = []; let r = null; for (const b of B.leden) { const v = b.outside ? null : vorm(b); if (!v) { r = null; continue; } const f = r?.v, g = b.g; if (f && f.plat === v.plat && ['zn', 'dn', 'zv', 'dv', 'za', 'da'].every((k) => Math.abs(f[k] - v[k]) < .4) && dot(r.g.voor, g.voor) > .998 && Math.abs(dot(g.c, r.g.u) - g.br / 2 - r.u1) < .5) { r.u1 = dot(g.c, r.g.u) + g.br / 2; r.leden.push(b); r.n += Math.max(1, g.woon > 1 && g.br > 8 ? Math.round(g.br / 5) : 1); } else { r = { v, g, u0: g.u0, u1: g.u0 + g.br, leden: [b], n: Math.max(1, g.woon > 1 && g.br > 8 ? Math.round(g.br / 5) : 1) }; uit.push(r); } }
  return uit;
}
function stuk(r, b, far) {
  const { v, u0, u1, g } = r, U = g.u, V = g.voor, lg = verLaag(b), wc = g.k.muur, rc = b.roofCol, z0 = b.ground - .4, P = (u, d, z) => [U[0] * u + V[0] * d, U[1] * u + V[1] * d, z], n = r.n / 2, o = { shade: .95 }, muur = L.BRICK;
  const wand = (a, e, d, zt, la) => { const H = zt - b.ground, vak = (y0, y1, v0, v1) => far.poly([P(a, d, y0), P(e, d, y0), P(e, d, y1), P(a, d, y1)], [[0, v0], [n, v0], [n, v1], [0, v1]], la, wc, o); if (H < 4.2) vak(z0, zt, 0, H / lg.h); else if (H < 7.4) vak(z0, zt, 0, 1); else { vak(z0, b.ground + 5.7, 0, 1); vak(b.ground + 5.7, zt, .5, Math.min(1, .5 + (H - 5.7) / 5.7)); } }; // no front door on the second floor
  wand(u0, u1, v.dv, v.zv, lg.voor); wand(u1, u0, v.da, v.za, lg.achter);
  const L0 = [[v.da, z0], [v.dv, z0], [v.dv, v.zv], ...(v.plat ? [] : [[v.dn, v.zn]]), [v.da, v.za]], uv = L0.map(([d, z]) => [d / 3.2, z / 2.6]); far.poly(L0.map(([d, z]) => P(u1, d, z)).reverse(), [...uv].reverse(), muur, wc, o); far.poly(L0.map(([d, z]) => P(u0, d, z)), uv, muur, wc, o);
  if (v.plat) { far.poly([P(u0, v.dv, v.zv + .05), P(u1, v.dv, v.zv + .05), P(u1, v.da, v.za + .05), P(u0, v.da, v.za + .05)], VOL, L.PLAIN, rc); return; }
  const q = .25, kv = (v.zn - v.zv) / (v.dv - v.dn), ka = (v.zn - v.za) / (v.dn - v.da); far.poly([P(u0, v.dv + q, v.zv - q * kv), P(u1, v.dv + q, v.zv - q * kv), P(u1, v.dn, v.zn), P(u0, v.dn, v.zn)], VOL, L.PLAIN, rc); far.poly([P(u1, v.da - q, v.za - q * ka), P(u0, v.da - q, v.za - q * ka), P(u0, v.dn, v.zn), P(u1, v.dn, v.zn)], VOL, L.PLAIN, rc);
}
export function verte(b, k, { roof, far }) {
  const g = b.g, B = g.blok, flat = FLAT.has(g.soort), klein = KLEIN.has(g.soort); if (!flat && !klein) { B.stukken ??= stukken(B); const r = B.stukken.find((r) => r.leden.includes(b)); if (r) { if (r.leden[0] === b) stuk(r, b, far); return; } }
  const lg = verLaag(b), hid = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] < 0 || roof.id[o] === k ? -1e3 : roof.h[o]; }, faces = klein || flat ? b.f12 : b.f22;
  for (const f of faces) {
    const ring = f.rings[0], n = normal(ring); if (n[3] < (f.roof ? .8 : 1.2)) continue; if (f.roof) { const c = b.roofCol; f.rings.length === 1 || (!flat && !klein) ? far.poly(ring, ring.map(() => [0, 0]), L.PLAIN, c, { n }) : far.holed(f.rings, c, n); continue; } // a hole in the roof of a house is a dormer: closed in the distance
    if ((!f.edge && !f.terug) || Math.abs(n[2]) > .3) continue; let z0 = 1e9, z1 = -1e9; const m = [0, 0]; for (const p of ring) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); m[0] += p[0] / ring.length; m[1] += p[1] / ring.length; } const h = hid(m[0] + n[0] * .8, m[1] + n[1] * .8); if (h >= z1 - 1) continue;
    const ux = -n[1], uy = n[0], us = ring.map((p) => p[0] * ux + p[1] * uy), u0 = Math.min(...us), W = Math.max(...us) - u0; if (W < .8) continue; const s = n[0] * g.voor[0] + n[1] * g.voor[1], base = Math.max(z0, h), kant = s > .7 ? 'voor' : s < -.7 ? 'achter' : null, blind = klein || h > z0 + 1 || (!kant && !(g.soort === 'toren')) || W < 2.4;
    if (blind) { far.poly(ring.map((p) => p[2] < base ? [p[0], p[1], base - .2] : p), ring.map((p, i) => [(us[i] - u0) / 3.2, p[2] / 2.6]), klein ? L.PLAIN : L.BRICK, b.st.wall, { n, shade: .92 }); continue; }
    const br = flat ? lg.b : Math.max(6, g.br) * 2, nb = Math.max(.5, Math.round(W / br * 2) / 2), hh = !flat && z1 - base > 4.2 && z1 - base < 7.4 ? z1 - base : lg.h, top = flat ? 1e3 : .985; far.poly(ring.map((p) => p[2] < base ? [p[0], p[1], base - .2] : p), ring.map((p, i) => [(us[i] - u0) / W * nb, Math.min(top, (Math.max(p[2], base) - base) / hh)]), lg[kant ?? 'voor'], b.st.wall, { n, shade: .94 });
  }
}
