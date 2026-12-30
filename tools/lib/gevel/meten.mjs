// What the open data measures and the 3D model leaves out: one roof line for a whole row, canopies and carports at their real height, dormers and chimneys from the height raster,
// solar panels and green roofs from the municipality. Positions in local metres, z = m NAP.
import { ahn, bgt, jong, laag, osm } from '../raw.mjs';
import { R, N, at } from '../ground.mjs';
import { fillPoly, open, ringArea, bbox, hash, rng, inRing, inPoly } from '../geo.mjs';
import { normal } from '../mesh.mjs';
import { L } from '../../../src/world/format.js';
import { VOL, lim, maal } from './kit.mjs';
import { elders, jongVorm, verouderd } from './jong.mjs';

const med = (l) => { const s = [...l].sort((p, q) => p - q); return s[s.length >> 1]; }, dot = (p, n) => p[0] * n[0] + p[1] * n[1];
export let raster = null; const hoogte = async () => raster ??= { dsm: (await ahn('dsm_05m')).a, dtm: (await ahn('dtm_05m')).a }; await hoogte();

// ---- one line for eaves and ridges
/** The model measures every house by itself, so eaves and ridges of one row differ by some centimetres: joins them. vul(b): writes the changed roof into the height raster. */
export function gelijk(blokken, vul) {
  for (const B of blokken) {
    if (B.n < 2) continue; const L1 = B.leden.map((b) => lijnen(b)), ouder = new Map(), top = (l) => { while (ouder.get(l) !== l) l = ouder.get(l); return l; }; L1.flat().forEach((l) => ouder.set(l, l));
    for (let i = 0; i + 1 < B.n; i++) { const v = B.leden[i].g.voor, w = B.leden[i + 1].g.voor; if (dot(v, w) < .995) continue; const vv = (l) => l.pts.reduce((a, p) => a + dot(p, v), 0) / l.pts.length; for (const p of L1[i]) { let best = null; for (const q of L1[i + 1]) { const dz = Math.abs(p.z - q.z), dv = Math.abs(vv(p) - vv(q)); if (dz < .45 && dv < .7 && p.nok === q.nok && (!best || dz + dv < best[0])) best = [dz + dv, q]; } if (best) ouder.set(top(best[1]), top(p)); } }
    const G = new Map(); for (const l of L1.flat()) { const t = top(l); if (!G.has(t)) G.set(t, []); G.get(t).push(l); } const om = new Set();
    for (const l of G.values()) { if (l.length < 2) continue; const z = med(l.map((e) => e.z)); for (const e of l) if (Math.abs(e.z - z) < .5) { for (const p of e.pts) { if (Math.abs(p[2] - z) > .004) om.add(e.b); p[2] = z; } if (e.nok && !e.wand) { const v = e.b.g.voor, doel = med(l.filter((q) => !q.wand).map((q) => dot(q.pts[0], v))); for (const p of e.pts) { const d = doel - dot(p, v); if (Math.abs(d) < .6) { p[0] += v[0] * d; p[1] += v[1] * d; } } } } }
    for (const b of om) vul(b);
  }
}
/** Horizontal roof edges of a house along its front: [{ b, z, nok (inside the roof), pts }]. */
export function lijnen(b) {
  const v = b.g.voor, uit = []; let lo = 1e9, hi = -1e9; for (const f of b.f22) if (f.roof) for (const p of f.rings[0]) { const d = dot(p, v); lo = Math.min(lo, d); hi = Math.max(hi, d); }
  for (const f of b.f22) if (f.roof) f.rings[0].forEach((p, i, r) => { const q = r[(i + 1) % r.length], len = Math.hypot(p[0] - q[0], p[1] - q[1]); if (len < 1.2 || Math.abs(p[2] - q[2]) > .08 || Math.abs(dot(p, v) - dot(q, v)) / len > .12) return; const z = (p[2] + q[2]) / 2, d = (dot(p, v) + dot(q, v)) / 2, nok = d > lo + .7 && d < hi - .7; let l = uit.find((l) => Math.abs(l.z - z) < .08 && Math.abs(l.d - d) < .15); if (!l) uit.push(l = { b, z, d, nok, pts: [] }); for (const e of [p, q]) if (!l.pts.includes(e)) l.pts.push(e); });
  // the edge of a set-back upper storey is no ridge: a wall stands under it, and moving only its top made it lean (slits of up to 60 cm beside it)
  for (const l of uit) l.wand = l.nok && b.f22.some((f) => { if (f.roof) return false; const q = f.rings[0].filter((p) => l.pts.includes(p)); return q.some((p) => Math.hypot(p[0] - q[0][0], p[1] - q[0][1]) > .5); });
  return uit;
}

// ---- side buildings that only the topographic map has
/** Sheds and transformer houses of the BGT as small buildings: [{ id, poly, ground, top }]. They leave the BGT list, or the bake would draw them once more. */
export function schuurtjes(binnen) {
  const uit = []; for (const o of bgt('overigbouwwerk')) { if (o.level !== 0 || !/schuur|trafo|loods/.test(`${o.p.plus_type} ${o.p.type}`)) continue; (o.polys ?? []).forEach((p, i) => { const s = [], c = bbox(p[0]); fillPoly(R, p, (k) => { const v = raster.dsm[k]; if (v === v) s.push(v); }); const gr = grond3((c[0] + c[2]) / 2, (c[1] + c[3]) / 2, 3); if (gr == null || Math.abs(ringArea(open(p[0]))) < 1.5) return; const h = s.length ? med(s) - gr : 2.4; if (/loods/.test(`${o.p.plus_type} ${o.p.type}`) && h > 2 && s.length > 8) { s.sort((q, r) => q - r); const op = Math.abs(ringArea(open(p[0]))); if (op > 12 && h < (op > 100 ? 14 : 6.4) && s[Math.floor(s.length * .85)] - s[Math.floor(s.length * .3)] < (op > 100 ? 4 : 1)) { LOODS.push(p); return; } } /* an open shed: a roof on posts, not a box */ if (binnen((c[0] + c[2]) / 2, (c[1] + c[3]) / 2)) return; uit.push({ id: `${o.p.lokaal_id ?? o.id}-${i}`, poly: p, ground: gr, top: gr + (h > 1.8 && h < 5.5 ? h : 2.35), trafo: /trafo/.test(o.p.type ?? '') }); }); o.p.plus_type = o.p.type = 'getekend'; }
  return uit;
}
/** Buildings of the register (BGT) that the 3D model does not have and that the bake finds no height for either: nearly all sheds and extensions younger than the laser flight.
 *  Measured: the outline, and the height where the laser saw a low flat roof. Assumed otherwise: 2.5 m for a shed, 3 m for an outbuilding, two storeys for a house, 4.5 m for a hall.
 *  info: id -> attributes of the 3D model. Gives [{ id, poly, ground, top, at }]. */
const HOOG = { '0796100001053916': [9.2, 'appartementen'] }; // building site on the aerial photo of 2025 between blocks of flats in Maaspoort: three storeys of flats assumed
export function ongemeten(have, info, binnen) {
  const uit = []; for (const o of bgt('pand')) { const id = o.p.bag_pnd; if (o.level < 0 || !id || have.has(id) || elders(id)) continue; const a = info.get(id), jaar = a?.oorspronkelijkbouwjaar ?? 2025; if (/sloop|vergunning|niet gerealiseerd/i.test(a?.status ?? '')) continue; let n = 0;
    for (const p of [...(o.polys ?? [])].sort((p, q) => Math.abs(ringArea(open(q[0]))) - Math.abs(ringArea(open(p[0]))))) {
      const A = Math.abs(ringArea(open(p[0]))), c = bbox(p[0]), s = [], g = []; if (A < 2.5) continue; fillPoly(R, p, (k) => { const v = raster.dsm[k]; if (v === v) s.push(v); }); fillPoly(R, [p[0].map(([x, y]) => [x + 2.5, y])], (k) => { const v = raster.dtm[k]; if (v === v) g.push(v); }); s.sort((x, y) => x - y); g.sort((x, y) => x - y);
      const gb = g.length ? g[g.length >> 1] : 6, top = s.length ? s[Math.floor(s.length * .6)] : -1e3; const nieuw = verouderd(id) || !!jong().get(id)?.bij; if (!nieuw && s.length >= 60 && top - gb >= 2.2) continue; // the bake makes this one from the laser heights
      const x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2, gr = grond3(x, y, 3); if (gr == null || binnen(x, y)) continue; if (A > 25) { let vol = 0, tel = 0; const st = Math.max(1, Math.sqrt((c[2] - c[0]) * (c[3] - c[1]) / 300)); for (let j = c[1] + st / 2; j < c[3]; j += st) for (let i = c[0] + st / 2; i < c[2]; i += st) if (inPoly(i, j, p)) { tel++; if (binnen(i, j)) vol++; } if (vol > tel * .06) continue; } /* drawn across houses that are there already */ const h0 = top - gr, vlak = s.length > 5 && s[Math.floor(s.length * .85)] - s[Math.floor(s.length * .3)] < .5, J = A > 12 && n === 0 ? jongVorm(id, p, gr) : null, gezien = !nieuw && !J && vlak && h0 > 1.8 && h0 < 4.5; if (!gezien && jaar < 2022) continue; // the laser flew over it and saw nothing: gone, or below the ground
      const woning = (a?.b3_aantal_vbo ?? 0) > 0, h = gezien ? h0 : HOOG[id]?.[0] ?? J?.h ?? (A < 30 ? 2.5 : woning && A < 400 ? 6 : A < 90 ? 3 : a && !woning && A < 300 ? 3.2 : 4.5); uit.push({ id: n++ ? `${id}-${n}` : id, poly: p, ground: gr, top: gr + h, delen: HOOG[id] ? undefined : J?.delen, at: { ...a, oorspronkelijkbouwjaar: jaar }, jaar, gezien, soort: HOOG[id]?.[1] }); }
  } return uit;
}
const grond3 = (x, y, r) => grondBij(x, y, r) ?? grondBij(x, y, r * 4) ?? grondBij(x, y, r * 11); /* under a big roof the laser saw no ground */
const grondBij = (x, y, r) => { const v = []; for (let j = -r; j <= r; j += .5) for (let i = -r; i <= r; i += .5) { const o = at(x + i, y + j); if (o >= 0 && raster.dtm[o] === raster.dtm[o]) v.push(raster.dtm[o]); } return v.length ? med(v) : null; };

// ---- canopies
/** Gives every canopy and carport of the BGT to the building it touches: b.g.luifels = [{ ring, h (above ground), opp, kant, u0, u1, open }]. Taken ones leave the BGT list. */
export function luifels(bs, roof) {
  const los = (p, r, opp, own, loods = false) => { if (own && !own.luifels) return; /* a landmark draws its own; { luifels: true } asks for those of the map */ const s = [], c = [r.reduce((a, q) => a + q[0], 0) / r.length, r.reduce((a, q) => a + q[1], 0) / r.length], gr = grond3(c[0], c[1], 4); if (gr == null) return; fillPoly(R, p, (q) => { const v = raster.dsm[q]; if (v === v) s.push(v); }); if (s.length < 4) return; s.sort((a, b) => a - b); const h = s[Math.floor(s.length * .55)] - gr; const ruim = loods && opp > 100; if (h > 2 && h < (ruim ? 14 : 6.5) && s[Math.floor(s.length * .8)] - s[Math.floor(s.length * .4)] < (ruim ? 4 : loods ? 1.1 : .8)) LOS.push({ ring: ringArea(r) > 0 ? r : [...r].reverse(), z: gr + h, gr, opp, c, loods, id: `${Math.round(c[0])},${Math.round(c[1])}` }); }; // only what the laser saw as a flat roof on posts
  LOS.length = 0; for (const p of LOODS) { const r = rond(open(p[0])); los(p, r, Math.abs(ringArea(r)), null, true); }
  for (const [naam, re] of [['gebouwinstallatie', /luifel/], ['overigbouwwerk', /overkapping/]]) for (const o of bgt(naam)) {
    if (!re.test(`${o.p.plus_type} ${o.p.type}`) || !o.polys) continue; const over = [], groot = o.polys.reduce((a, p) => a + Math.abs(ringArea(open(p[0]))), 0) > 45 /* the whole object: raw.mjs cuts a long roof into pieces */, raak = [], mis = []; for (const p of o.polys) {
      const r = rond(open(p[0])), opp = Math.abs(ringArea(r)), T = new Map(); if (opp < .4) continue; r.forEach((a, i) => { const q = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]))); for (let s = 0; s < n; s++) for (const [dx, dy] of [[.6, 0], [-.6, 0], [0, .6], [0, -.6]]) { const k = roof.id[at(a[0] + (q[0] - a[0]) * (s + .5) / n + dx, a[1] + (q[1] - a[1]) * (s + .5) / n + dy)]; if (k >= 0) T.set(k, (T.get(k) ?? 0) + (KLEINER(bs[k]) ? .4 : 1)); } });
      const k = [...T].sort((p, q) => q[1] - p[1])[0]?.[0]; if (k === undefined || bs[k].own || !bs[k].g) { los(p, r, opp, k === undefined ? null : bs[k].own); continue; }
      const b = bs[k], g = b.g, s = []; fillPoly(R, p, (q) => { const v = raster.dsm[q]; if (v === v) s.push(v); }); s.sort((p, q) => p - q); const c = [r.reduce((a, q) => a + q[0], 0) / r.length, r.reduce((a, q) => a + q[1], 0) / r.length], gr = grondBij(c[0], c[1], 3) ?? b.ground, m = s.length ? s[Math.floor(s.length * .4)] - gr : 0, huis = g.goot < 8;
      const goed = m > 2.05 && m < (groot ? 8 : huis ? 3.6 : 4.4), h = goed ? m : opp < 3.5 ? 2.5 : huis ? 2.35 : 2.8 /* the raster shows the balcony or the roof above it */, us = r.map((q) => dot(q, g.u)), dv = dot([c[0] - g.c[0], c[1] - g.c[1]], g.voor), du = dot([c[0] - g.c[0], c[1] - g.c[1]], g.u), kant = Math.abs(dv) / Math.max(1, g.dp) > Math.abs(du) / Math.max(1, g.br) - .1 ? (dv > 0 ? 'voor' : 'achter') : du > 0 ? 'rechts' : 'links';
      const l = { ring: ringArea(r) > 0 ? r : [...r].reverse(), z: gr + h, gr, opp, kant, u0: Math.min(...us), u1: Math.max(...us), los: naam === 'overigbouwwerk', c }; (g.luifels ??= []).push(l); (goed ? raak : mis).push(l);
    }
    if (groot && raak.length) { const z = med(raak.map((l) => l.z)); for (const l of mis) if (z > l.gr + 2.05) l.z = z; } // a piece below a balcony or a higher roof hangs as high as the rest of the same canopy
    o.polys = over; o.p.plus_type = o.p.type = 'getekend'; // the bake itself draws none of them any more
  }
  const pomp = osm('poi').filter((e) => e.tags.amenity === 'fuel' && e.point), alle = [...LOS, ...bs.flatMap((b) => b.g?.luifels ?? [])].filter((l) => l.opp > 45); for (const e of pomp) { const l = alle.filter((q) => Math.hypot(q.c[0] - e.point[0], q.c[1] - e.point[1]) < 38).sort((p, q) => q.opp - p.opp)[0]; if (l) l.tank = hash(`${e.point}`); } // the roof above the pumps
}
/** A round roof comes with a point every 3 cm: no edge of it was long enough for a rim or a post. Leaves points out as long as the outline moves less than 3 cm. */
function rond(r) {
  if (r.length < 24) return r; const uit = [r[0]]; let i = 0; while (i < r.length - 1) { let j = i + 1; for (let k = i + 2; k < r.length; k++) { const a = r[i], b = r[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (l > 2.5) break; let ver = 0; for (let m = i + 1; m < k; m++) ver = Math.max(ver, Math.abs((r[m][0] - a[0]) * (b[1] - a[1]) - (r[m][1] - a[1]) * (b[0] - a[0])) / l); if (ver > .03) break; j = k; } uit.push(r[j]); i = j; }
  if (Math.hypot(uit[0][0] - uit[uit.length - 1][0], uit[0][1] - uit[uit.length - 1][1]) < .1) uit.pop(); return uit.length > 2 ? uit : r;
}
const KLEINER = (b) => b.area < 30;
/** Colours of the band round the roof of a petrol station (no logos). */
export const TANK = [[58, 64, 70], [226, 228, 224], [52, 92, 66], [168, 58, 48], [54, 84, 132], [214, 178, 60]];
/** Canopies that stand by themselves (bicycle sheds, petrol stations, platforms of a yard), drawn by tools/modules/gevel-los.mjs. */
export const LOS = [];
const LOODS = [];
/** Points of the 3D model far above everything the laser saw around them (a crane, a bird or a tree in the measurement) go down to the height of the laser. Returns how many. */
export function stekels(b) {
  const P = new Set(); for (const f of b.f22) if (f.roof) for (const r of f.rings) for (const p of r) P.add(p); const hoog = []; let n = 0;
  for (const p of P) { let m = -1e3; for (let j = -1.5; j <= 1.5; j += .5) for (let i = -1.5; i <= 1.5; i += .5) { const o = at(p[0] + i, p[1] + j), v = o < 0 ? NaN : raster.dsm[o]; if (v > m) m = v; } if (m < -900) continue; n++; if (p[2] > m + 1.6) hoog.push([p, m]); }
  if (!hoog.length || hoog.length > n * .5) return 0; /* a building that is newer than the laser flight */ for (const [p, m] of hoog) p[2] = Math.max(m + .1, b.ground + 2); return hoog.length;
}
/** Flat roofs of the 3D model with a few corners metres too low (about 900 in the city, mostly halls and offices): the corner goes up to the level of the roof and the wall
 *  along that edge grows with it; an edge that has no wall gets one. Without this there is a hole under the roof edge. A large deep patch where the laser sees a lower part stays. Returns how many corners. */
/** A strip of roof less than 1.3 m wide that runs from the first floor or higher down to the pavement: a scrap where two parts of the model meet. Returns the height of its top, or 0. */
function reep(r, b) { let lo = 1e9, hi = -1e9; for (const p of r) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); } if (hi - lo < 2.5 || lo > b.ground + 1.6) return 0; const n = normal(r); return n[3] < 12 && n[3] * Math.hypot(n[0], n[1]) / (hi - lo) < 1.3 ? hi : 0; }
export function kuilen(b) {
  let n = 0; for (const f of [...b.f22]) {
    if (!f.roof) continue; const r = f.rings[0], N = r.length, smal = reep(r, b), D = r.map((p, i) => Math.hypot(r[(i + 1) % N][0] - p[0], r[(i + 1) % N][1] - p[1])), T = D.reduce((s, l) => s + l, 0); if (!smal && (N < 5 || T < 16)) continue;
    let H = smal, best = smal ? T : 0; if (!smal) for (const z of new Set(r.map((p) => Math.round(p[2] * 10) / 10))) { let s = 0; r.forEach((p, i) => { if (Math.abs(p[2] - z) < .16 && Math.abs(r[(i + 1) % N][2] - z) < .16) s += D[i]; }); if (s > best) { best = s; H = z; } } if (best < T * .5) continue; // a sloping roof never has half its outline at one height
    const naar = new Map(), nr = new Map(r.map((p, i) => [p, i])), gedekt = new Set(), rand = (a, c) => { const i = nr.get(a), j = nr.get(c); return i === undefined || j === undefined ? -1 : (i + 1) % N === j ? i : (j + 1) % N === i ? j : -1; };
    const laag = r.map((p) => p[2] < H - .8), s0 = laag.findIndex((v, i) => !v && laag[(i + 1) % N]); if (s0 < 0) continue; if (smal) for (const p of r) if (p[2] < H - .01) naar.set(p, [p[0], p[1], H]);
    if (!smal) for (let k = 0; k < N; k++) { const i = (s0 + k) % N; if (laag[i] || !laag[(i + 1) % N]) continue; const q = [r[i]]; let j = i + 1, hi = 0, lo = 0; while (laag[j % N]) q.push(r[j++ % N]); q.push(r[j % N]); // one group of low corners with the good ones beside it
      if (ringArea(q) > 15 && H - Math.min(...q.map((p) => p[2])) > 2.5) { const c = bbox(q); for (let y = c[1]; y <= c[3]; y += .5) for (let x = c[0]; x <= c[2]; x += .5) if (inRing(x, y, q)) { const o = at(x, y), v = o < 0 ? NaN : raster.dsm[o]; if (v > H - .8) hi++; else if (v < H - .8) lo++; } }
      if (hi >= lo) for (const p of q.slice(1, -1)) naar.set(p, [p[0], p[1], H]); }
    if (!naar.size) continue;
    for (const g of b.f22) { if (g.roof) continue; const R = g.rings[0], m = R.length, uit = []; let raak = false; R.forEach((v, k) => { const vorig = R[(k + m - 1) % m], volgend = R[(k + 1) % m], x = rand(vorig, v) >= 0, y = rand(v, volgend), hoog = naar.get(v), onder = (w) => Math.hypot(w[0] - v[0], w[1] - v[1]) < .02 && w[2] < v[2]; if (y >= 0) gedekt.add(y); if (!hoog || (!x && y < 0)) return uit.push(v); raak = true; if (!x && !onder(vorig)) uit.push(v); uit.push(hoog); if (y < 0 && !onder(volgend)) uit.push(v); }); if (raak) g.rings = [uit, ...g.rings.slice(1)]; }
    r.forEach((p, i) => { const q = r[(i + 1) % N], P = naar.get(p), Q = naar.get(q); if ((P || Q) && !gedekt.has(i)) b.f22.push({ roof: false, edge: false, rings: [[p, q, Q, P].filter(Boolean)] }); }); f.rings = [r.map((p) => naar.get(p) ?? p), ...f.rings.slice(1)]; n += naar.size;
  }
  return n;
}
/** Draws the canopies of a building: a slab with a fascia, posts at the corners that stand free. */
export function tekenLuifels(b, k, ctx) {
  const M = ctx.mesh; if (!M.map || !b.g?.luifels) return; for (const l of b.g.luifels) {
    const r = l.ring, z = l.z, sd = hash(b.id + (l.kant === 'voor' ? '' : l.kant)), deur = l.kant === 'voor' && l.opp < 9, werk = /hal|kantoor|zorg|school|sport|winkel|tank|stal/.test(b.g.soort), d = l.tank !== undefined ? .8 : l.opp < 3 ? .1 : .15, c = l.tank !== undefined ? TANK[l.tank % TANK.length] : deur ? b.g.k?.rand ?? [226, 223, 213] : werk ? [[196, 200, 200], [222, 222, 216], [92, 98, 102]][sd % 3] : [[236, 233, 224], [236, 233, 224], [78, 82, 86], [128, 96, 68], [196, 192, 182]][sd % 5], dak = deur ? [136, 134, 130] : l.opp < 26 && !l.los && sd % 5 < 3 ? [146, 168, 175] : [128, 126, 122], vast = (x, y) => { const o = at(x, y); return o >= 0 && ctx.roof.id[o] >= 0; };
    M.poly(r.map((p) => [...p, z]), r.map((p) => [p[0] / 2, p[1] / 2]), L.PLAIN, dak, {}); M.poly([...r].reverse().map((p) => [...p, z - d]), r.map(() => [0, 0]), L.PLAIN, maal(c, .96), { shade: .72 });
    const n = r.length; r.forEach((a, i) => { const q = r[(i + 1) % n], len = Math.hypot(q[0] - a[0], q[1] - a[1]); if (len < .12 || [0, 1].some((d) => Math.abs(a[d] - q[d]) < .02 && Math.abs(a[d] / 32 - Math.round(a[d] / 32)) < .001)) return; /* where raw.mjs cut one long roof: no edge and no posts in the middle of the passage */ const nx = (q[1] - a[1]) / len, ny = -(q[0] - a[0]) / len, mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2; if (vast(mx + nx * .45, my + ny * .45) && vast(mx + nx * .7, my + ny * .7)) return; M.poly([[...a, z - d], [...q, z - d], [...q, z], [...a, z]], VOL, L.PLAIN, c, { shade: .95 });
      if ((l.opp < 3.4 && !l.los) || l.tank !== undefined) return; const m = Math.max(1, Math.round(len / (l.opp > 40 ? 5 : 3.2))); for (let s = 0; s < m; s++) { const t = s / m, x = a[0] + (q[0] - a[0]) * t, y = a[1] + (q[1] - a[1]) * t; if (vast(x + .5, y) || vast(x - .5, y) || vast(x, y + .5) || vast(x, y - .5)) continue; const e = [x - nx * .08, y - ny * .08], gr = ctx.H(e[0], e[1]); M.box(e[0], e[1], gr - .05, l.opp > 40 ? .09 : .05, l.opp > 40 ? .09 : .05, z - d - gr + .05, L.PLAIN, c, { rot: Math.atan2(q[1] - a[1], q[0] - a[0]) }); } });
  }
}

// ---- what stands on a roof
/** Finds dormers and chimneys that the 3D model misses: places where the height raster lies above the modelled roof. */
export function dakdingen(b, k, ctx) {
  const g = b.g, uit = { kapel: [], pijp: [] }, id = ctx.roof.id, h = ctx.roof.h, x0 = b.bb[0], y0 = b.bb[1], gezien = new Set(), r = (o) => id[o] === k && h[o] > -900 ? ctx.dsm ? raster.dsm[o] - h[o] : 0 : -9;
  for (let y = y0 + .25; y < b.bb[3]; y += .5) for (let x = x0 + .25; x < b.bb[2]; x += .5) {
    const o = at(x, y); if (o < 0 || gezien.has(o) || !(r(o) > .4)) continue; const C = [o]; gezien.add(o); for (let i = 0; i < C.length && C.length < 90; i++) for (const d of [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) { const q = C[i] + d; if (!gezien.has(q) && r(q) > .4) { gezien.add(q); C.push(q); } }
    const P = C.map((o) => [R.min + (o % N + .5) * R.res, R.min + ((o / N | 0) + .5) * R.res, raster.dsm[o], r(o)]), mx = Math.max(...P.map((p) => p[3])); if (mx > 3.2) continue; const w = P.reduce((a, p) => a + p[3], 0), cx = P.reduce((a, p) => a + p[0] * p[3], 0) / w, cy = P.reduce((a, p) => a + p[1] * p[3], 0) / w;
    if (P.length <= 9) { if (mx > .55) uit.pijp.push({ x: cx, y: cy, z: Math.max(...P.map((p) => p[2])), n: P.length, r: mx }); continue; }
    const u = P.map((p) => dot(p, g.u)), v = P.map((p) => dot(p, g.voor)), z = P.map((p) => p[2]).sort((p, q) => p - q), W = Math.max(...u) - Math.min(...u) + .5, D = Math.max(...v) - Math.min(...v) + .5; if (W < 1.2 || W > 8 || D > 5 || P.length * .25 < W * D * .55 || z[Math.floor(z.length * .85)] - z[Math.floor(z.length * .25)] > .55) continue; uit.kapel.push({ u0: Math.min(...u) - .25, u1: Math.max(...u) + .25, v0: Math.min(...v) - .25, v1: Math.max(...v) + .25, z: z[z.length >> 1], x: cx, y: cy });
  }
  return uit;
}
/** Roof face (from g.dakvlak) above a point, with z there. */
export const vlakOp = (g, x, y) => { let best = null; for (const v of g.dakvlak ?? []) if (inRing(x, y, v.ring)) { const z = v.p[2] - (v.n[0] * (x - v.p[0]) + v.n[1] * (y - v.p[1])) / v.n[2]; if (!best || z > best.z) best = { v, z }; } return best; };

// ---- layers of the municipality per building
let ZON = null, GROEN = null; const per = (naam, veld) => { const m = new Map(); for (const o of laag(naam)) { const id = o.p[veld]; if (!id) continue; if (!m.has(id)) m.set(id, []); m.get(id).push(o); } return m; };
export const zonnepanelen = (b) => (ZON ??= per('gemeente/zonnepanelen', 'GEBOUW_ID')).get(b.id)?.map((o) => ({ opp: o.p.OPPERVLAKTE, helling: o.p.HELLINGSHOEK, richting: o.p.ORIENTATIE })) ?? [];
export const groendak = (b) => { GROEN ??= laag('gemeente/groenedaken'); if (!GROEN.length) return false; return GROEN.some((o) => o.p.GEBOUW_ID === b.id || (o.point && b.foot.some((f) => inRing(o.point[0], o.point[1], f[0]))) || (o.polys && inRing(b.x, b.y, o.polys[0][0]))); };
void rng; void lim;
