// Roofs: the faces of the 3D model with the right covering, and what a real roof has along its edges: overhang, gutter, bargeboards, roof trim, chimneys.
import { normal } from '../mesh.mjs';
import { at } from '../ground.mjs';
import { L } from '../../../src/world/format.js';
import { rng, hash, inRing, ringArea } from '../geo.mjs';
import { stand } from './stand.mjs';
import { VOL, maal, lim } from './kit.mjs';
import { raamLaag } from './delen.mjs';
import { KLEIN, FLAT } from './soort.mjs';
import { dakdingen, vlakOp, zonnepanelen } from './meten.mjs';

/** Covering to texture layer and metres per repeat. */
export function dakLaag(b) {
  const s = b.g.s, t = b.g.tijd, so = s.dak?.soort ?? (t <= 3 ? 'pan' : t <= 6 ? 'snel' : 'pan-vlak');
  return { pan: [L.PAN_OH, 1.68, 1.65], snel: [L.PAN_SNEL, 1.5, 1.32], 'pan-vlak': [L.PAN_VLAK, 1.5, 1.32], lei: [L.SLATE, 1.6, 1.6], bitumen: [L.FLATROOF, 4, 4], grind: [L.GRIND, 2.4, 2.4], metaal: [L.LEAD, 2, 2], zink: [L.LEAD, 2, 2], riet: [L.RIET, 2, 2], golfplaat: [L.GOLFDAK, 2.2, 2.2], groen: [L.SEDUM, 2.4, 2.4], glas: [L.KASGLAS, 3.2, 3.2] }[so] ?? [L.PAN_SNEL, 1.5, 1.32];
}
const plat = (b) => { const so = b.g.s.dak?.soort; return so === 'groen' || b.g.groen ? [L.SEDUM, 2.4, 2.4] : so === 'grind' || (b.area > 260 && (b.g.blok.seed & 1)) ? [L.GRIND, 2.4, 2.4] : [L.FLATROOF, 4, 4]; };

/** Colour of one large roof face in the aerial photo: parts of a hall often have another covering, and a copper roof stays green. The same haze is taken out as in buildings.mjs. */
export function dakKleur(b, ring) {
  const lucht = stand.lucht; if (!lucht || b.g.k.dak || b.area < 420 || Math.abs(ringArea(ring)) < 120) return b.roofCol; const X = ring.map((p) => p[0]), Y = ring.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), st = Math.max(.8, Math.sqrt((x1 - x0) * (y1 - y0) / 500)), s = [[], [], []];
  for (let y = y0 + st / 2; y < y1; y += st) for (let x = x0 + st / 2; x < x1; x += st) if (inRing(x, y, ring)) { const c = lucht(x, y); if (c) for (let k = 0; k < 3; k++) s[k].push(c[k]); } if (s[0].length < 20) return b.roofCol;
  const c = s.map((v, k) => (v.sort((p, q) => p - q)[v.length >> 1] - [72, 78, 82][k]) * 1.12), l = .3 * c[0] + .59 * c[1] + .11 * c[2], groen = c[1] - c[0] > 16 && c[1] > c[2] - 14, q = groen ? 1 : c[0] - c[2] > 38 ? .7 : .16, t = lim(l * (groen ? 1.35 : 1), 70, 186); return c.map((v) => lim(t + (v - l) * q, 34, 214));
}
/** All roof faces. */
export function daken(b, k, ctx) {
  const { mesh, H } = ctx; b.g.dakvlak = [];
  for (const f of b.f22) {
    if (!f.roof) continue; const n = normal(f.rings[0]); if (n[3] < .05) continue; if (f.rings[0].every((p) => p[2] < H(p[0], p[1]) + 1.1)) continue; // an outline without a building above it
    const vl = n[2] > .975, hl = Math.hypot(n[0], n[1]) || 1, e = vl ? b.g.u : [-n[1] / hl, n[0] / hl], p0 = f.rings[0][0], sl = Math.max(.15, n[2]), [la, mu, mv] = vl ? plat(b) : dakLaag(b); b.g.dakvlak.push({ n, p: p0, ring: f.rings[0], plat: vl, e, la, mu, mv }); if (!mesh.map) continue;
    // the pattern starts at the same point for a whole row, so that it runs on over the party walls
    const a0 = Math.floor((p0[0] * e[0] + p0[1] * e[1]) / mu) * mu, q = vl ? [-e[1], e[0]] : [-n[0] / hl, -n[1] / hl], b0 = Math.floor((p0[0] * q[0] + p0[1] * q[1]) / sl / mv) * mv, uv = (p) => [(p[0] * e[0] + p[1] * e[1] - a0) / mu, ((p[0] * q[0] + p[1] * q[1]) / (vl ? 1 : sl) - b0) / mv], eigen = dakKleur(b, f.rings[0]), c = vl ? (la === L.SEDUM ? eigen : maal(eigen, .92, 6)) : eigen;
    if (f.rings.length === 1) mesh.poly(f.rings[0], f.rings[0].map(uv), la, c, { seed: b.st.seed, n }); else ctx.holed(mesh, f.rings, uv, la, c, b.st.seed, n);
  }
}
/** Roof face whose edge runs through (x, y, z), with the slope towards direction (nx, ny): dz per metre. */
function vlakBij(b, x, y, z, nx, ny, diep = .25) { let best = null; for (const v of b.g.dakvlak ?? []) { const zp = v.p[2] - (v.n[0] * (x - v.p[0]) + v.n[1] * (y - v.p[1])) / v.n[2], xi = x - nx * diep, yi = y - ny * diep; if (Math.abs(zp - z) > .09) continue; let d = 1e9; const r = v.ring; let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], q = r[j]; if ((a[1] > yi) !== (q[1] > yi) && xi < (q[0] - a[0]) * (yi - a[1]) / (q[1] - a[1]) + a[0]) c = !c; } d = c ? 0 : 1; if (d === 0) { best = { v, helling: -(v.n[0] * nx + v.n[1] * ny) / v.n[2] }; break; } } return best; }

/** Overhang, gutter, bargeboard and roof trim along the top of every outer wall. */
export function dakranden(G) {
  if (G.nep) return; const b = G.b, s = G.s, c = G.c, g = G.g, ov = lim(s.overstek ?? .2, 0, 1), geen = s.dakrand === 'geen', rand = c.rand, goot = c.goot, [la, mu, mv] = dakLaag(b);
  for (const w of G.alle) {
    const stil = g.druk && w.kant !== 'voor'; /* crowded block: the back keeps only the strips that show */ const q = w.poly; for (let i = 0; i < q.length; i++) {
      const a = q[i], e = q[(i + 1) % q.length]; if (a[0] - e[0] < .25) continue; const len = a[0] - e[0], dz = Math.abs(a[1] - e[1]) / len, um = (a[0] + e[0]) / 2, zm = (a[1] + e[1]) / 2, [x, y] = w.P(um); if (zm < b.ground + 1.7) continue; const f = vlakBij(b, x, y, zm, w.nx, w.ny); if (!f) continue; const l = e[0], r = a[0], zl = e[1], zr = a[1], P = (u, z, d) => w.p(u, z, d);
      if (dz < .06 && f.helling < -.12) { // eaves
        const k = Math.min(1.2, -f.helling), o = ov + .11, zo = -ov * k, z0 = zo - .09, z1 = zo + .02; // the tiles run on to the outer edge of the gutter
        G.poly([P(l, zl + z1, o), P(r, zr + z1, o), P(r, zr + .02, 0), P(l, zl + .02, 0)], [[0, 0], [len / mu, 0], [len / mu, o * Math.hypot(1, k) / mv], [0, o * Math.hypot(1, k) / mv]], la, b.roofCol); if (geen) continue;
        G.poly([P(l, zl + z0, o), P(r, zr + z0, o), P(r, zr + z1, o), P(l, zl + z1, o)], VOL, L.PLAIN, goot, { shade: 1 }); if (!stil) G.poly([P(l, zl + z0, 0), P(r, zr + z0, 0), P(r, zr + z0, o), P(l, zl + z0, o)], VOL, L.PLAIN, rand, { shade: .6 });
        for (const [u, z, kant] of [[l, zl, -1], [r, zr, 1]]) { if (stil) break; if (kant < 0 ? u > .05 : u < w.W - .05) continue; if (g.blok.n > 1 && (w.kant === 'voor' || w.kant === 'achter') && g.eind !== (w.kant === 'voor' ? kant : -kant)) continue; const p = [P(u, z + z0, 0), P(u, z + z0, o), P(u, z + z1, o), P(u, z + .02, 0)]; G.poly(kant < 0 ? p : [...p].reverse(), VOL, L.PLAIN, rand, { shade: .84 }); } // ends: only where the row ends
      } else if (dz >= .06 && !f.v.plat) { // sloping edge of a gable: bargeboard with a strip of tiles on top
        if (geen && s.dakrand === 'geen') continue; const d = .05 + ov * .35, h = .17; G.poly([P(l, zl - h, d), P(r, zr - h, d), P(r, zr + .03, d), P(l, zl + .03, d)], VOL, L.PLAIN, rand, { shade: .95 }); G.poly([P(l, zl + .03, d), P(r, zr + .03, d), P(r, zr + .03, 0), P(l, zl + .03, 0)], VOL, L.PLAIN, maal(b.roofCol, .95)); 
      } else if (dz < .06 && (f.v.plat || f.helling >= -.12)) { // flat roof: trim or fascia
        if (geen || (!w.onGround && zm - Math.max(w.foot, w.cut) < .75) || (len < (stil ? 1.1 : .6) && zm - b.ground > (stil ? 3.5 : 7)) || !vlakBij(b, x, y, zm, w.nx, w.ny, .55)) continue; /* a ledge of the measurement, not a roof */ const hoog = s.boeihoogte > 0 ? Math.min(s.boeihoogte, zm - b.ground - 2.2) : zm - b.ground > 5 ? .26 : .2, d = s.boeihoogte > .5 ? .3 : Math.min(.28, .03 + ov * .4); G.poly([P(l, zl - hoog, d), P(r, zr - hoog, d), P(r, zr + .05, d), P(l, zl + .05, d)], VOL, L.PLAIN, rand); if (zm - b.ground < 9.5 && !stil) G.poly([P(l, zl + .05, d), P(r, zr + .05, d), P(r, zr + .05, -.12), P(l, zl + .05, -.12)], VOL, L.PLAIN, maal(rand, .94)); if (d > .08 && !stil) G.poly([P(l, zl - hoog, 0), P(r, zr - hoog, 0), P(r, zr - hoog, d), P(l, zl - hoog, d)], VOL, L.PLAIN, rand, { shade: .55 });
      }
    }
  }
}
/** Chimney on the ridge at the party wall of the living rooms: houses mirrored in pairs share one. */
export function schoorsteen(b, k, ctx) {
  const g = b.g, s = g.s, B = g.blok; if (!ctx.mesh.map || !s.schoorsteen || s.schoorsteen === 'false' || g.plat || b.area < 34) return; const t = g.tijd, om = s.spiegel && g.i % 2 === 1, kant = om ? -1 : 1; // door left, living room and chimney right
  if (s.spiegel && om && g.i > 0 && B.n > 1) return; const hoog = s.schoorsteen === 'hoog' ? 1.25 : t <= 2 ? 1 : t === 3 ? .85 : .7, r = b.st.seed; if (B.n === 1 && t >= 7 && (r & 1)) return;
  let best = null; for (const v of g.dakvlak ?? []) if (!v.plat) v.ring.forEach((p, i, l) => { const q = l[(i + 1) % l.length], len = Math.hypot(p[0] - q[0], p[1] - q[1]); if (Math.abs(p[2] - q[2]) < .12 && len > 1.6 && (!best || p[2] > best[0][2] + .02)) best = [p, q]; }); if (!best) return;
  const [p, q] = best, up = p[0] * g.u[0] + p[1] * g.u[1], uq = q[0] * g.u[0] + q[1] * g.u[1]; let e, d; if (Math.abs(up - uq) > .8) { const [lo, hi] = up < uq ? [p, q] : [q, p]; e = kant > 0 ? hi : lo; const o = kant > 0 ? lo : hi, l = Math.hypot(o[0] - e[0], o[1] - e[1]); d = [(o[0] - e[0]) / l, (o[1] - e[1]) / l]; } else { e = p; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
  const samen = s.spiegel && B.n > 1 && g.i < B.n - 1 && g.i % 2 === 0, in0 = samen ? 0 : .42, x = e[0] + d[0] * in0 - g.voor[0] * .25, y = e[1] + d[1] * in0 - g.voor[1] * .25; if (at(x, y) < 0) return; const rot = Math.atan2(d[1], d[0]), wx = samen ? .5 : .34, wy = .3, c = g.k.schoorsteen ?? maal(g.k.muur, .92);
  ctx.mesh.box(x, y, e[2] - .7, wx, wy, .7 + hoog, L.STEEN, c, { rot, s: .6, tl: L.PLAIN, tc: [70, 66, 62] }); ctx.mesh.box(x, y, e[2] + hoog, wx + .06, wy + .06, .09, L.PLAIN, [178, 172, 160], { rot });
}

// ---- what stands on the roof: dormers, chimneys, solar panels, roof windows
const dot = (p, n) => p[0] * n[0] + p[1] * n[1], ding = (b, k, ctx) => b.g.ding ??= dakdingen(b, k, ctx);
export function opDak(b, k, ctx) {
  const g = b.g, M = ctx.mesh; if (!M.map || KLEIN.has(g.soort)) return; const s = g.s, B = g.blok, bezet = [], huis = !FLAT.has(g.soort) && b.area < 420, D = huis && !g.plat ? ding(b, k, ctx) : { kapel: [], pijp: [] };
  for (const q of D.kapel) { const p = kapel(b, M, q); if (p) bezet.push(p); }
  for (const w of g.kapellen ?? []) bezet.push(w); if (huis && !g.plat) { B.pijpen ??= B.leden.filter((q) => ding(q, q.nr, ctx).pijp.some(echt)).length / B.n; if (B.pijpen > .25) pijpen(b, M, D.pijp.filter(echt), bezet); else if (B.n > 1 || g.tijd <= 3) schoorsteen(b, k, ctx); }
  panelen(b, M, bezet); if (huis && !g.plat && s.dakraam) dakramen(b, M, bezet);
}
const echt = (p) => p.n >= 2 && p.r > .6 || p.r > .95;
/** Chimneys where the height raster has a small peak. A peak near a party wall or the ridge is put exactly there. */
function pijpen(b, M, l, bezet) {
  const g = b.g, c = g.k.schoorsteen ?? maal(g.k.muur, .94), nok = b.ground + g.nok; for (const p of l.sort((p, q) => q.r * q.n - p.r * p.n).slice(0, 2)) {
    let u = dot([p.x, p.y], g.u), v = dot([p.x, p.y], g.voor); const u1 = g.u0 + g.br, groot = p.n >= 4, hu = groot ? .42 : .27, hv = groot ? .3 : .25; if (u - g.u0 < .9 && g.blok.n > 1 && g.i > 0) u = g.u0 + hu + .02; else if (u1 - u < .9 && g.blok.n > 1 && g.i < g.blok.n - 1) u = u1 - hu - .02; u = lim(u, g.u0 + hu, u1 - hu);
    const x = g.u[0] * u + g.voor[0] * v, y = g.u[1] * u + g.voor[1] * v, f = vlakOp(g, x, y); if (!f || p.z - f.z > 2.5 || f.z < b.ground + g.goot - .5 || bezet.some((q) => Math.hypot(q.x - x, q.y - y) < q.r * .7)) continue; /* that high above its roof it is the edge of a wall; a dormer has no chimney in it */ const top = lim(p.z + .12, f.z + .55, Math.max(f.z + .7, nok + 1.5)), rot = Math.atan2(g.u[1], g.u[0]), dun = p.n < 3 && g.tijd >= 5; if (dun) { M.box(x, y, f.z - .2, .13, .13, top - f.z + .1, L.PLAIN, [96, 94, 92], { rot }); continue; }
    M.box(x, y, f.z - .5, hu, hv, top - f.z + .5, g.k.schoorsteen ? L.PLASTER : L.STEEN, c, { rot, s: .6, tl: L.PLAIN, tc: [70, 66, 62] }); if (!g.druk) M.box(x, y, top, hu + .06, hv + .06, .08, L.PLAIN, [178, 172, 160], { rot }); bezet.push({ x, y, r: .7 });
  }
}
/** Dormer on the slope: white or coloured front with windows, flat roof. q: { u0, u1, v0, v1, z, x, y } from dakdingen(). */
function kapel(b, M, q) {
  const g = b.g, s = g.s, c = g.k, f = vlakOp(g, q.x, q.y); if (!f || f.v.plat) return null; const n = f.v.n, hd = dot(n, g.voor); if (Math.abs(hd) < .3) return null; const sg = Math.sign(hd), d = [g.voor[0] * sg, g.voor[1] * sg], r = [-d[1], d[0]], t = dot(n, d) / n[2], ec = q.x * d[0] + q.y * d[1], zb = (e) => f.z - t * (e - ec);
  let ua = sg > 0 ? q.u0 : -q.u1, ub = sg > 0 ? q.u1 : -q.u0, e1 = sg > 0 ? q.v1 : -q.v0, zt = q.z + .05; const g0 = sg > 0 ? g.u0 : -g.u0 - g.br; ua = Math.max(ua, g0 + .15); ub = Math.min(ub, g0 + g.br - .15); if (ub - ua < 1) return null; if (zt - zb(e1) < 1) e1 += (1 - zt + zb(e1)) / t; if (zb(e1) < b.ground + g.goot + .1) e1 -= (b.ground + g.goot + .1 - zb(e1)) / t; const h = lim(zt - zb(e1), 0, 1.75); if (h < .75) return null; zt = zb(e1) + h; const e0 = e1 - h / t, z0 = zb(e1) - .04, P = (u, e, z) => [r[0] * u + d[0] * e, r[1] * u + d[1] * e, z], W = ub - ua, kc = c.kapel, o = { seed: b.st.seed };
  M.poly([P(ua, e1, z0), P(ub, e1, z0), P(ub, e1, zt), P(ua, e1, zt)], VOL, L.PLAIN, kc, o); M.poly([P(ua, e1, z0), P(ua, e1, zt), P(ua, e0, zt)], [[0, 0], [0, 1], [1, 1]], c.kapelLaag, c.kapelZij, { ...o, shade: .85 }); M.poly([P(ub, e1, z0), P(ub, e0, zt), P(ub, e1, zt)], [[0, 0], [1, 1], [0, 1]], c.kapelLaag, c.kapelZij, { ...o, shade: .85 });
  const a = ua - .08, z = ub + .08, e2 = e1 + .14, R0 = [222, 220, 212]; M.poly([P(a, e2, zt + .05), P(z, e2, zt + .05), P(z, e0 - .04, zt + .05), P(a, e0 - .04, zt + .05)], VOL, L.FLATROOF, [122, 121, 118], o); M.poly([P(a, e2, zt - .12), P(z, e2, zt - .12), P(z, e2, zt + .05), P(a, e2, zt + .05)], VOL, L.PLAIN, R0, o); M.poly([P(z, e2, zt - .12), P(z, e0, zt - .12), P(z, e0, zt + .05), P(z, e2, zt + .05)], VOL, L.PLAIN, R0, { ...o, shade: .85 }); M.poly([P(a, e0, zt - .12), P(a, e2, zt - .12), P(a, e2, zt + .05), P(a, e0, zt + .05)], VOL, L.PLAIN, R0, { ...o, shade: .85 });
  const R1 = raamLaag({ s: { ramen: s.ramen }, c, g, seed: b.st.seed }, 'raam', W - .2, h - .3), e3 = e1 + .025; M.poly([P(ua + .1, e3, z0 + .14), P(ub - .1, e3, z0 + .14), P(ub - .1, e3, zt - .14), P(ua + .1, e3, zt - .14)], VOL, R1.la, R1.c, o); return { x: r[0] * (ua + ub) / 2 + d[0] * (e0 + e1) / 2, y: r[1] * (ua + ub) / 2 + d[1] * (e0 + e1) / 2, r: Math.max(W, 2) / 2 + .3 };
}
/** A rectangle on a roof face: a0..a1 along the eaves, s0..s1 up the slope, or null when it does not fit. */
function opVlak(v, lift) { const n = v.n, hl = Math.hypot(n[0], n[1]) || 1, e = v.plat ? v.e : [-n[1] / hl, n[0] / hl], q = v.plat ? [-e[1], e[0]] : [-n[0] / hl, -n[1] / hl], sl = Math.max(.15, n[2]), A = v.ring.map((p) => [dot(p, e), dot(p, q)]), z = (x, y) => v.p[2] - (n[0] * (x - v.p[0]) + n[1] * (y - v.p[1])) / n[2]; return { A, sl, a: [Math.min(...A.map((p) => p[0])), Math.max(...A.map((p) => p[0]))], s: [Math.min(...A.map((p) => p[1])), Math.max(...A.map((p) => p[1]))], in: (a, s) => inRing(a, s, A), xy: (a, s) => [e[0] * a + q[0] * s, e[1] * a + q[1] * s], P: (a, s, l = lift) => { const x = e[0] * a + q[0] * s, y = e[1] * a + q[1] * s; return [x + n[0] * l, y + n[1] * l, z(x, y) + n[2] * l]; } }; }
const AZ = { N: 0, NO: 45, O: 90, ZO: 135, Z: 180, ZW: 225, W: 270, NW: 315 };
/** Solar panels from the municipal register: area and direction are measured, the exact place on the roof is not. */
function panelen(b, M, bezet) {
  const g = b.g, l = zonnepanelen(b); if (!l.length || !g.dakvlak?.length) return; const vol = new Set(); for (const p of l.slice(0, 4)) {
    const az = AZ[p.richting] ?? 180, F = g.dakvlak.filter((v) => !vol.has(v)).map((v) => { const o = opVlak(v, .1), opp = (o.a[1] - o.a[0]) * (o.s[1] - o.s[0]) / o.sl, h = Math.atan2(v.n[0], v.n[1]) * 180 / Math.PI, da = v.plat ? 30 : Math.abs(((h - az) % 360 + 540) % 360 - 180); return { v, o, opp, da }; }).filter((e) => e.da < 60 && e.opp > 5).sort((p, q) => q.opp - q.da * .3 - p.opp + p.da * .3), f = F[0]; if (!f) continue; vol.add(f.v); const o = f.o, W = o.a[1] - o.a[0], H = (o.s[1] - o.s[0]); let n = Math.max(3, Math.round(p.opp / 1.72));
    if (f.v.plat) { const st = 1.75, ln = Math.min(12, Math.floor((W - 1.6) / 1.05)), am = (o.a[0] + o.a[1]) / 2, sm = (o.s[0] + o.s[1]) / 2, rij = Math.min(Math.ceil(n / Math.max(1, ln)), Math.floor((H - 1.4) / st)); if (ln < 2) continue; for (let i = 0; i < rij; i++) { const s0 = sm + (i - rij / 2) * st, a0 = am - ln * .52, a1 = am + ln * .52; if (![[a0, s0], [a1, s0], [a0, s0 + 1.1], [a1, s0 + 1.1]].every(([a, s]) => o.in(a, s))) continue; M.poly([o.P(a0, s0, .12), o.P(a1, s0, .12), o.P(a1, s0 + 1.05, .42), o.P(a0, s0 + 1.05, .42)], [[0, 0], [ln, 0], [ln, 1], [0, 1]], L.ZONPANEEL, [40, 46, 60], {}); M.poly([o.P(a1, s0 + 1.05, 0), o.P(a0, s0 + 1.05, 0), o.P(a0, s0 + 1.05, .42), o.P(a1, s0 + 1.05, .42)], VOL, L.PLAIN, [92, 96, 100], {}); } continue; }
    const pu = 1.02, ps = 1.7 * o.sl, maxR = Math.floor((H - .45 * o.sl) / ps); if (maxR < 1) continue; let rij = Math.min(maxR, n > 5 ? 2 : 1, 3); if (Math.ceil(n / rij) * pu > W - .5 && rij < maxR) rij++; let kol = Math.min(Math.ceil(n / rij), Math.floor((W - .4) / pu)), klaar = false;
    for (; kol >= 2 && !klaar; kol--) for (const m of [.5, .35, .65, .2, .8]) for (const top of [.32, .8, 1.3]) { if (klaar) break; const a0 = o.a[0] + .2 + (W - .4 - kol * pu) * m, a1 = a0 + kol * pu, s1 = o.s[1] - top * o.sl, s0 = s1 - rij * ps; if (s0 < o.s[0] + .1 || ![[a0, s0], [a1, s0], [a1, s1], [a0, s1], [(a0 + a1) / 2, (s0 + s1) / 2]].every(([a, s]) => o.in(a, s))) continue; const [mx, my] = o.xy((a0 + a1) / 2, (s0 + s1) / 2); if (bezet.some((q) => { const [ax] = [0]; void ax; const d = [q.x - mx, q.y - my], e = o.xy(1, 0), z = o.xy(0, 0), ea = [e[0] - z[0], e[1] - z[1]], da = Math.abs(dot(d, ea)), ds = Math.abs(d[0] * -ea[1] + d[1] * ea[0]); return da < (a1 - a0) / 2 + q.r * .8 && ds < (s1 - s0) / 2 + q.r * .7; })) continue;
      klaar = true; const uv = [[0, 0], [kol, 0], [kol, rij], [0, rij]], z = [74, 78, 84]; M.poly([o.P(a0, s0), o.P(a1, s0), o.P(a1, s1), o.P(a0, s1)], uv, L.ZONPANEEL, [40, 46, 60], {}); M.poly([o.P(a0, s0, .01), o.P(a1, s0, .01), o.P(a1, s0), o.P(a0, s0)], VOL, L.PLAIN, z, {}); M.poly([o.P(a1, s0, .01), o.P(a1, s1, .01), o.P(a1, s1), o.P(a1, s0)], VOL, L.PLAIN, z, {}); M.poly([o.P(a0, s1, .01), o.P(a0, s0, .01), o.P(a0, s0), o.P(a0, s1)], VOL, L.PLAIN, z, {}); bezet.push({ x: mx, y: my, r: Math.max(a1 - a0, s1 - s0) / 2 }); }
  }
}
/** Roof windows: the same place in every house of a row, present by the share of the style (invented per house). */
function dakramen(b, M, bezet) {
  const g = b.g, r = rng(hash(b.id) ^ 0x5a17), rb = rng(g.blok.seed ^ 0x33), plek = .3 + rb() * .4; for (const sg of [1, -1]) { if (r() > g.s.dakraam) continue; const f = g.dakvlak.filter((v) => !v.plat && dot(v.n, g.voor) * sg > .3).sort((p, q) => q.ring.length && opp(q) - opp(p))[0]; if (!f) continue; const o = opVlak(f, .05), a = o.a[0] + (o.a[1] - o.a[0]) * plek, s = o.s[0] + (o.s[1] - o.s[0]) * .55, h = .59 * o.sl; if (![[a - .4, s - h], [a + .4, s - h], [a + .4, s + h], [a - .4, s + h]].every(([p, q]) => o.in(p, q))) continue; const [x, y] = o.xy(a, s); if (bezet.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + .7)) continue; M.poly([o.P(a - .4, s - h), o.P(a + .4, s - h), o.P(a + .4, s + h), o.P(a - .4, s + h)], VOL, L.DAKRAAM, [80, 80, 82], {}); }
}
const opp = (v) => { const o = opVlak(v, 0); return (o.a[1] - o.a[0]) * (o.s[1] - o.s[0]); };
