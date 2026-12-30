// Buildings from 3DBAG LoD2.2: hidden party walls removed, facades sliced into storeys and bays with texture layers.
import earcut, { flatten } from 'earcut';
import { pand3d } from './raw.mjs';
import { ORIGIN, HALF } from '../config.mjs';
import { fillPoly, ringArea, inRing, bbox, hash, rng, open, segDist } from './geo.mjs';
import { R, N, RES, MIN, at, robust } from './ground.mjs';
import { normal } from './mesh.mjs';
import { buildWalls } from './facade.mjs';
import { stand, maker, bouw } from './gevel/index.mjs';
import { schuurtjes, ongemeten, tekenLuifels, stekels, kuilen, raster as hoogte } from './gevel/meten.mjs';
import { verte } from './gevel/verte.mjs';
import { doorgangen, openRaster, hef, snijd, binnenkant, plafonds, wandlijnen } from './gevel/doorgang.mjs';
import { MAAT, muurLaag } from './gevel/kit.mjs';
import { terug } from './gevel/terug.mjs';
import { verouderd, vlakken } from './gevel/jong.mjs';
import { L, WALL } from '../../src/world/format.js';

const drie = (f) => { const q = flatten(f.rings), P = f.rings.flat(), e = earcut(q.vertices, q.holes, q.dimensions), t = []; for (let i = 0; i < e.length; i += 3) t.push([P[e[i]], P[e[i + 1]], P[e[i + 2]]]); return t; };
/** Compares roof triangles with the laser: a list of [weight in m2, () => metres above the laser, () => height of the roof], every triangle in k x k equal parts. */
const naastLaser = (T) => { const uit = []; for (const [a, c, d] of T) { const opp = Math.abs((c[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (c[1] - a[1])) / 2, k = Math.max(2, Math.min(12, Math.ceil(Math.sqrt(opp * 4)))), w = opp / (k * k);
  for (let i = 0; i < k; i++) for (let j = 0; j < 2 * (k - i) - 1; j++) { const s = (i + (j & 1 ? 2 : 1) / 3) / k, t = ((j >> 1) + (j & 1 ? 2 : 1) / 3) / k, o = at(a[0] + s * (c[0] - a[0]) + t * (d[0] - a[0]), a[1] + s * (c[1] - a[1]) + t * (d[1] - a[1])), v = o < 0 ? NaN : hoogte.dsm[o]; if (v > -900) { const z = () => a[2] + s * (c[2] - a[2]) + t * (d[2] - a[2]); uit.push([w, () => z() - v, z]); } } } return uit; };
/** Spikes: where a roof meets a higher neighbour the 3D model often pulls a small roof face up to the height of that neighbour. A face is wrong if the laser lies more than .8 m below at least half of it. The corners of such a face go down
 *  to the laser, unless a larger face that does fit uses the same corner, and only if the roof really comes closer to the laser by that. stekels() looks all round a corner and pulls the corners of good roofs down where
 *  the outline lies just outside the real building: those go back up. */
function pieken(b, z0) {
  const D = b.f22.filter((f) => f.roof && normal(f.rings[0])[2] >= .15).map((f) => ({ f, P: f.rings.flat(), T: drie(f), opp: normal(f.rings[0])[3] })), deel = (d) => { let s = 0, h = 0; for (const [w, e] of naastLaser(d.T)) { s += w; if (e() > .8) h += w; } return s ? h / s : 0; }, goed = new Set(), spits = new Set();
  const nu = z0.map(([p]) => p[2]); z0.forEach(([p, z]) => { p[2] = z; }); for (const d of D) if (d.opp > 12 && deel(d) < .35) { const l = naastLaser(d.T).map(([, e, z]) => z() - e()).sort((a, c) => a - c), hoogst = l[Math.floor(l.length * .97)] + .8; d.P.forEach((p) => (p[2] <= hoogst ? goed : spits).add(p)); } // a tip above everything the laser saw of this roof is a spike after all
  z0.forEach(([p, z], i) => { p[2] = goed.has(p) ? z : nu[i]; }); // as measured by the makers of the 3D model, or as lowered
  const V = new Map(), op = new Map(), sl = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`; for (const f of b.f22) for (const p of f.rings.flat()) { const k = sl(p); (op.get(k) ?? op.set(k, new Set()).get(k)).add(p); } for (const d of D) for (const p of d.P) (V.get(p) ?? V.set(p, new Set()).get(p)).add(d);
  const doel = (p, m) => { let onder = b.ground + 2; for (const q of op.get(sl(p))) if (q !== p && q[2] < p[2] && q[2] > onder) onder = q[2]; return Math.max(onder, p[2] - m); };
  for (let ronde = 0, n = 0; ronde < 3; ronde++, n = 0) {
    const fout = new Set(D.filter((d) => deel(d) >= .5)); if ((!fout.size && !spits.size) || (!ronde && [...fout].reduce((s, d) => s + d.opp, 0) > D.reduce((s, d) => s + d.opp, 0) * .5)) return; // more than half too high: the building is newer than the laser flight
    const mis = []; for (const [p, F] of V) { if (goed.has(p) || (!spits.has(p) && ![...F].some((d) => fout.has(d)))) continue; const e = []; for (const [w, h] of naastLaser([...F].flatMap((d) => d.T.filter((t) => t.includes(p))).map((t) => { const r = Math.min(1, 1.6 / Math.max(...t.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))); return t.map((q) => q === p ? p : [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r, p[2] + (q[2] - p[2]) * r]); }))) if (w) e.push(h()); e.sort((a, c) => a - c); if (e.length && e[e.length >> 1] > 1) mis.push([p, F, e[e.length >> 1]]); }
    const klaar = new Set(); for (const [p, F, m] of mis.sort((a, c) => c[2] - a[2])) { if (klaar.has(p)) continue; const mee = mis.filter(([q, G]) => q !== p && !klaar.has(q) && Math.hypot(q[0] - p[0], q[1] - p[1]) < 4 && [...G].some((d) => F.has(d))); // corners of one spike go down together
      for (const groep of mee.length ? [[[p, F, m], ...mee], [[p, F, m]]] : [[[p, F, m]]]) { const wie = new Set(groep.map((g) => g[0])), T = [...new Set(groep.flatMap((g) => [...g[1]]))].flatMap((d) => d.T.filter((t) => t.some((q) => wie.has(q)))), L0 = naastLaser(T), som = () => L0.reduce((s, [w, e]) => s + w * Math.min(6, Math.abs(e())), 0), voor = som(), was = groep.map((g) => g[0][2]), naar = groep.map((g) => doel(g[0], g[2])); if (!naar.some((z, i) => z < was[i] - .3)) continue;
        groep.forEach((g, i) => { g[0][2] = naar[i]; }); if (som() < voor * .97 - .2) { wie.forEach((q) => klaar.add(q)); n += groep.length; break; } groep.forEach((g, i) => { g[0][2] = was[i]; }); } }
    if (!n) return; }
}
/** stekels() and pieken() lower corners of good roofs too, where the outline lies some metres outside the real building or its front steps back: then a steep piece of roof hangs down in front of the facade, sometimes hundreds of m2.
 *  Lowered corners go back to the height of the source when that makes the steep roof in all the faces around them at least 4 m2 smaller. A real spike gets less steep by lowering it, so it stays down. */
function recht(b, z0) {
  const bron = new Map(z0), D = b.f22.filter((f) => f.roof).map((f) => ({ P: [...new Set(f.rings.flat())], T: drie(f) })), V = new Map(); for (const d of D) for (const p of d.P) (V.get(p) ?? V.set(p, []).get(p)).push(d);
  const steil = (F) => { let s = 0; for (const d of F) for (const t of d.T) { const z = t.map((p) => p[2]); if (Math.max(...z) - Math.min(...z) < 1.6) continue; const n = normal(t); if (Math.abs(n[2]) < .5) s += n[3]; } return s; };
  for (let ronde = 0, n = 1; ronde < 6 && n; ronde++) { n = 0; for (const [d] of D.map((e) => [e, steil([e])]).filter((e) => e[1] >= 5).sort((p, q) => q[1] - p[1])) {
    const G = d.P.filter((p) => bron.get(p) > p[2] + .3); for (const groep of G.length > 1 ? [G, ...G.map((p) => [p])] : G.length ? [G] : []) { const F = new Set(groep.flatMap((p) => V.get(p))), voor = steil(F), was = groep.map((p) => p[2]); groep.forEach((p) => { p[2] = bron.get(p); }); if (steil(F) < voor - 4) { n += groep.length; break; } groep.forEach((p, i) => { p[2] = was[i]; }); } } }
}
/** A strip less than about 1.4 m wide that hangs over the street and stands as high as the neighbour right behind it is a canopy: 3DBAG pulled it up to the roof of that neighbour (Pensmarkt 4-6: two loose brick walls of 15 m hung in front of Schapenmarkt 4). It becomes a slab of 30 cm again, or goes away when nothing of its own building is next to it. */
function stroken(b) {
  const sl = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`, onder = new Map(); for (const f of b.f22) if (f.onder) for (const p of f.rings.flat()) if (p[2] > b.ground + 2) onder.set(sl(p), Math.max(onder.get(sl(p)) ?? -1e3, p[2] + .3)); if (!onder.size) return;
  for (const f of [...b.f22]) {
    if (!f.roof || normal(f.rings[0])[2] < .15) continue; const r = f.rings[0], om = r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0); if (2 * Math.abs(ringArea(r)) / om > .7) continue;
    const z = r.map((p) => onder.get(sl(p)) ?? -1e3), wel = z.filter((v, i) => v > -900 && v < r[i][2] - 3); if (wel.length < 2 || wel.length * 2 < r.length) continue;
    const buur = r.some((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return l > 1.2 && [1, -1].some((s) => { const x = (p[0] + q[0]) / 2 + s * (q[1] - p[1]) / l, y = (p[1] + q[1]) / 2 - s * (q[0] - p[0]) / l, o = at(x, y); return o >= 0 && hoogte.dsm[o] > p[2] - 2.5 && !b.foot.some((v) => inRing(x, y, v[0])); }); }); if (!buur) continue;
    b.stroken = (b.stroken ?? 0) + 1; const om0 = new Set(r.map(sl)), van = (g) => g.rings.flat().every((p) => om0.has(sl(p))); if (!b.f22.some((g) => g.roof && !van(g) && g.rings.flat().some((p) => om0.has(sl(p))))) { b.f22 = b.f22.filter((g) => !van(g)); continue; }
    const m = wel.reduce((s, v) => s + v, 0) / wel.length; r.forEach((p, i) => { p[2] = z[i] > -900 ? z[i] : m; });
  }
}
/** A roof face with a moved corner is no longer one flat plane: it becomes triangles, so that the height raster, the light and what is drawn agree. */
function splits(b) {
  for (const f of [...b.f22]) { if (!f.roof || f.rings[0].length < 4) continue; const n = normal(f.rings[0]); if (n[2] < .15) continue; const P = f.rings.flat(), m = f.rings[0].reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / f.rings[0].length); if (!P.some((p) => Math.abs((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1] + (p[2] - m[2]) * n[2]) > .2)) continue;
    const q = flatten(f.rings), e = earcut(q.vertices, q.holes, q.dimensions), uit = []; for (let i = 0; i < e.length; i += 3) { const [a, c, d] = [P[e[i]], P[e[i + 1]], P[e[i + 2]]], w = (c[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (c[1] - a[1]); if (Math.abs(w) > 1e-3) uit.push({ ...f, rings: [w > 0 ? [a, c, d] : [a, d, c]] }); } if (uit.length) b.f22.splice(b.f22.indexOf(f), 1, ...uit); }
}
/** A corner patch of a flat roof that hangs metres down in the 3D model while the laser sees a lower roof there: the high roof is cut off in a straight line, the patch becomes a low roof of its own, with a wall between them. */
function knipLaag(b) {
  for (const f of [...b.f22]) {
    if (!f.roof || f.rings.length > 1) continue; const r = f.rings[0], N = r.length, D = r.map((p, i) => Math.hypot(r[(i + 1) % N][0] - p[0], r[(i + 1) % N][1] - p[1])), om = D.reduce((s, l) => s + l, 0); if (N < 5 || om < 16) continue;
    let H = 0, best = 0; for (const z of new Set(r.map((p) => Math.round(p[2] * 10) / 10))) { let s = 0; r.forEach((p, i) => { if (Math.abs(p[2] - z) < .16 && Math.abs(r[(i + 1) % N][2] - z) < .16) s += D[i]; }); if (s > best) { best = s; H = z; } } if (best < om * .5) continue;
    const laag = r.map((p) => p[2] < H - .8), s0 = laag.findIndex((v, i) => !v && laag[(i + 1) % N]); if (s0 < 0) continue; const hoog = [], muur = (ring) => b.f22.push({ roof: false, edge: false, rings: [ring] });
    for (let k = 0; k < N; k++) { const i = (s0 + k) % N; if (laag[i]) continue; hoog.push(r[i]); if (!laag[(i + 1) % N]) continue; const q = [r[i]]; let j = i + 1; while (laag[j % N]) q.push(r[j++ % N]); q.push(r[j % N]); const a = q[0], c = q[q.length - 1]; if (ringArea(q) < 4 || q.length >= N) { hoog.push(...q.slice(1, -1)); continue; }
      const z = q.slice(1, -1).map((p) => p[2]).sort((s, t) => s - t), m = z[z.length >> 1], A = [a[0], a[1], m], C = [c[0], c[1], m], paar = [[a, q[1], A], [q[q.length - 2], c, C]], heeft = [0, 0];
      for (const g of b.f22) if (!g.roof) { const R = g.rings[0], uit = []; let raak = false; R.forEach((v, t) => { uit.push(v); const w = R[(t + 1) % R.length]; paar.forEach(([s, e, x], n) => { if ((v === s && w === e) || (v === e && w === s)) { uit.push(x); raak = true; heeft[n]++; } }); }); if (raak) g.rings = [uit, ...g.rings.slice(1)]; } // the walls below the two slanting edges now step down instead
      if (!heeft[0]) muur([q[1], A, a]); if (!heeft[1]) muur([C, q[q.length - 2], c]); muur([A, C, c, a]); b.f22.push({ ...f, rings: [[A, ...q.slice(1, -1), C]] }); }
    if (hoog.length < N && hoog.length > 2) f.rings = [hoog];
  }
}
export function loadBuildings() {
  const out = [], info = new Map();
  for (const f of pand3d().features) {
    if (verouderd(f.id.split('.').pop())) { info.set(f.id.split('.').pop(), f.CityObjects[f.id].attributes); continue; } // the laser saw what stood here before
    const t = f.transform, V = f.vertices.map((v) => [v[0] * t.scale[0] + t.translate[0] - ORIGIN.x, v[1] * t.scale[1] + t.translate[1] - ORIGIN.y, v[2] * t.scale[2] + t.translate[2]]);
    const at0 = f.CityObjects[f.id].attributes, b = { id: f.id.split('.').pop(), year: at0.oorspronkelijkbouwjaar ?? 1900, ground: at0.b3_h_maaiveld, area: at0.b3_opp_grond, at: at0, foot: [], f22: [], f12: [] }; info.set(b.id, at0);
    for (const c of Object.values(f.CityObjects)) for (const g of c.geometry ?? []) {
      if (g.lod === '0') { for (const s of g.boundaries) b.foot.push(s.map((r) => r.map((i) => [V[i][0], V[i][1]]))); continue; }
      if (g.lod !== '2.2' && g.lod !== '1.2') continue;
      const sem = g.semantics; g.boundaries.forEach((shell, si) => shell.forEach((face, fi) => {
        const s = sem.surfaces[sem.values[si][fi]]; if (s.type === 'GroundSurface') return;
        (g.lod === '2.2' ? b.f22 : b.f12).push({ roof: s.type === 'RoofSurface', ...(s.type === 'OuterCeilingSurface' && { onder: true }), edge: s.on_footprint_edge, rings: face.map((r) => r.map((i) => V[i])) });
      }));
    }
    if (!b.foot.length || !b.f22.length) continue; stroken(b); terug(b, hoogte.dsm); const z0 = b.f22.filter((f) => f.roof).flatMap((f) => f.rings.flat().map((p) => [p, p[2]])); stekels(b); pieken(b, z0); recht(b, z0); kuilen(b); knipLaag(b); splits(b);
    const c = bbox(b.foot[0][0]); b.x = (c[0] + c[2]) / 2; b.y = (c[1] + c[3]) / 2; b.bb = c;
    b.outside = !b.foot.some((p) => p[0].some(([x, y]) => Math.abs(x) < HALF && Math.abs(y) < HALF)); out.push(b); // a building across the edge is drawn whole, or it would be an invisible wall
  }
  for (const s of schuurtjes((x, y) => out.some((b) => x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && b.foot.some((p) => inRing(x, y, p[0]))))) { const b = prism(s.id, s.poly, s.ground, s.top); b.bgt = true; b.trafo = s.trafo; b.outside = Math.abs(b.x) > HALF || Math.abs(b.y) > HALF; out.push(b); } // sheds that only the topographic map has
  const staat = (x, y) => out.some((b) => x > b.bb[0] && x < b.bb[2] && y > b.bb[1] && y < b.bb[3] && b.foot.some((p) => inRing(x, y, p[0]))); for (const s of ongemeten(new Set(out.map((b) => b.id)), info, staat)) { const b = prism(s.id, s.poly, s.ground, s.top); if (s.delen) { b.f22 = vlakken(s.delen, s.ground); b.f12 = b.f22; } b.year = s.jaar; b.at = s.at; b.ongemeten = !s.gezien; b.soort = s.soort; b.outside = Math.abs(b.x) > HALF || Math.abs(b.y) > HALF; out.push(b); } // younger than the laser flight
  return out;
}
/** Simple flat-roofed building from a footprint, for objects 3DBAG does not have (height from AHN). */
export function prism(id, poly, ground, top) {
  const faces = [{ roof: true, rings: poly.map((r) => open(r).map((p) => [...p, top])) }];
  for (const r of poly) { const o = open(r), hole = r !== poly[0], ccw = ringArea(o) > 0; for (let i = 0; i < o.length; i++) { let a = o[i], b = o[(i + 1) % o.length]; if (ccw === hole) [a, b] = [b, a]; faces.push({ edge: true, rings: [[[...a, ground], [...b, ground], [...b, top], [...a, top]]] }); } }
  if (ringArea(open(poly[0])) < 0) faces[0].rings = faces[0].rings.map((r) => [...r].reverse());
  const c = bbox(poly[0]); return { id, year: 1990, ground, area: Math.abs(ringArea(open(poly[0]))), foot: [poly], f22: faces, f12: faces, x: (c[0] + c[2]) / 2, y: (c[1] + c[3]) / 2, bb: c };
}
export function roofRaster(bs) {
  const h = new Float32Array(N * N).fill(-1e3), id = new Int32Array(N * N).fill(-1);
  bs.forEach((b, k) => { for (const p of b.foot) fillPoly(R, p, (o) => { id[o] = k; }); });
  const vul = (b, k) => { for (const f of b.f22) if (f.roof) { const n = normal(f.rings[0]); if (n[2] < .02) continue; const p = f.rings[0][0]; fillPoly(R, f.rings, (o, i, j) => { const z = p[2] - (n[0] * (MIN + (i + .5) * RES - p[0]) + n[1] * (MIN + (j + .5) * RES - p[1])) / n[2]; if (id[o] === k && z > h[o] && z < 120) h[o] = z; }); } }; bs.forEach(vul);
  stand.bs = bs; stand.roof = { h, id }; stand.vul = (b) => { for (const p of b.foot) fillPoly(R, p, (o) => { if (id[o] === b.nr) h[o] = -1e3; }); vul(b, b.nr); const { open: h2, plaf } = stand; if (h2) for (const p of b.foot) fillPoly(R, p, (o) => { if (id[o] === b.nr) h2[o] = plaf[o] ? -1e3 : h[o]; }); }; // the facade maker works out types and blocks from these
  bs.forEach((b, k) => { b.nr0 = k; }); return openRaster(bs, stand.roof, doorgangen(bs, stand.roof)); // the ground, the walls and the ways get a raster in which the passages are open
}

const ROOFTILES = [[178, 92, 62], [120, 112, 108], [98, 98, 102], [160, 84, 60], [112, 100, 94]];
/** Colour of a roof from the aerial photo. The houses of one row share one colour, taken from all their roofs together. */
export function roofColour(b, aerial) {
  stand.lucht = aerial; // roof lights are looked up in the photo too
  const B = b.g?.blok; if (!B || !maker(b)) return measure(b, aerial); if (!B.dakkleur) { const l = B.leden.map((q) => measure(q, aerial)).filter((c) => c.measured); B.dakkleur = l.length ? { col: [0, 1, 2].map((k) => { const v = l.map((c) => c.col[k]).sort((p, q) => p - q); return v[v.length >> 1]; }), measured: true } : measure(b, aerial); }
  return b.g.k.dak ? { col: b.g.k.dak, measured: false } : B.dakkleur;
}
/** Median colour of a roof in the aerial photo, or null. */
export function luchtkleur(b, aerial) {
  const s = []; for (const p of b.foot) { const st = b.area > 2000 ? 2 : .5; for (let y = b.bb[1] + .8; y < b.bb[3] - .5; y += st) for (let x = b.bb[0] + .8; x < b.bb[2] - .5; x += st) if (inRing(x, y, p[0])) { const c = aerial(x, y); if (c) s.push(c); } }
  return robust(s);
}
function measure(b, aerial) {
  const m = luchtkleur(b, aerial), r = rng(hash(b.id) ^ 7), base = ROOFTILES[Math.floor(r() * ROOFTILES.length)];
  if (!m) return { col: base, measured: false };
  if (maker(b)) { // The aerial photo was made on a hazy winter day: known red roofs read (189, 153, 136), known dark ones (110, 112, 113). Taking the haze out gives the tile colours of street photos (Maastrichtseweg, Eimeren, Pastoor Schoutenstraat).
    const c = m.map((v, k) => (v - [72, 78, 82][k]) * 1.12), l = .3 * c[0] + .59 * c[1] + .11 * c[2], plat = b.g.plat, warm = plat ? 0 : Math.max(0, Math.min(1, (m[0] / m[2] - .95) / .1)), t = Math.max(plat ? 74 : 54, Math.min(plat ? 150 : 128, l)); // blue is shadow, not a blue roof; bitumen and gravel are grey, whatever the low sun makes of them
    return { col: c.map((v) => Math.max(34, Math.min(205, t + (v - l) * (plat ? .16 : .3 + .55 * warm)))), measured: true };
  }
  const l = .3 * m[0] + .59 * m[1] + .11 * m[2], t = Math.min(168, Math.max(74, l * .92)), wb = [.98, .99, 1.07]; // lift shadowed roofs, undo the warm low winter sun
  const sat = m[0] < m[1] && m[0] < m[2] * .97 ? .55 : 1.4; // blue shadow light is not a blue roof
  return { col: m.map((v, k) => Math.max(20, Math.min(230, (l + (v * wb[k] - l) * sat) * t / l))), measured: true };
}

/** Emits all geometry of one building. ctx: {H, roof, surf, mesh, facades, facadeBase, shops, shopFront, holed, dsm, streetAt} */
export function buildFacades(b, k, ctx) {
  hef(ctx.H); if (stand.roof) ctx = { ...ctx, roof: stand.roof }; // a front is still hidden behind the neighbour's upper storeys where he has a passage below them
  const m = maker(b), onder = b.f22.some((f) => f.onder), mes = ctx.mesh.map && (b.door?.length || (onder && !m)), van = mes ? ctx.mesh.idx.length : 0; tekenGevels(b, k, ctx); if (!ctx.mesh.map) return;
  const la = m ? muurLaag(b.g.s.muur) : b.st.sideMat; if (mes) snijd(b, ctx.mesh, ctx.H, van, !m); if (onder && (!b.own || b.own.keep)) plafonds(b, ctx); if (b.door?.length) binnenkant(b, ctx.mesh, ctx.H, { la, col: m ? b.g.k.muur : b.st.side, maat: MAAT[la] ?? [3.2, 2.6] });
}
function tekenGevels(b, k, ctx) {
  const m = maker(b); tekenLuifels(b, k, ctx); if (m) return bouw(m, b, k, ctx);
  const { H, mesh } = ctx, st = b.st;
  for (const f of b.f22) {
    if (!f.roof) continue; const n = normal(f.rings[0]); if (n[3] < .05 || (b.own && !b.own.keep(f, n, b))) continue;
    if (f.rings[0].every((p) => p[2] < H(p[0], p[1]) + 1.1)) continue; // an outline without a building above it
    const flat = n[2] > .975, col = b.roofCol, hl = Math.hypot(n[0], n[1]) || 1, e = flat ? [1, 0] : [-n[1] / hl, n[0] / hl], p0 = f.rings[0][0], sl = Math.max(.15, n[2]);
    const uv = (p) => flat ? [(p[0] - p0[0]) / 4, (p[1] - p0[1]) / 4] : [((p[0] - p0[0]) * e[0] + (p[1] - p0[1]) * e[1]) / 1.6, (-(p[0] - p0[0]) * n[0] / hl - (p[1] - p0[1]) * n[1] / hl) / sl / 1.6];
    const c = flat ? col.map((v) => v * .92 + 6) : col, layer = flat ? L.FLATROOF : b.church || b.slate ? L.SLATE : L.TILES;
    if (f.rings.length === 1) mesh.poly(f.rings[0], f.rings[0].map(uv), layer, c, { seed: st.seed, n }); else ctx.holed(mesh, f.rings, uv, layer, c, st.seed, n);
  }
  buildWalls(b, k, ctx);
  if (!b.church && b.year < 1950 && b.area > 45 && b.area < 500 && (st.seed & 1)) { // chimney at the end of the highest ridge (approximation)
    let best = null; for (const f of b.f22) if (f.roof && normal(f.rings[0])[2] < .95) f.rings[0].forEach((p, i, r) => { const q = r[(i + 1) % r.length], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (Math.abs(p[2] - q[2]) < .1 && l > 2 && (!best || p[2] > best.z + .01)) best = { z: p[2], x: p[0] + (q[0] - p[0]) * .8 / l, y: p[1] + (q[1] - p[1]) * .8 / l, rot: Math.atan2(q[1] - p[1], q[0] - p[0]) }; });
    if (best && ctx.roof.id[at(best.x, best.y)] === k) mesh.box(best.x, best.y, best.z - 1, .35, .5, 2, L.BRICK, [120, 72, 60], { rot: best.rot, s: .5, tl: L.PLAIN, tc: [90, 84, 80] });
  }
}
/** Distant version from LoD1.2: whole walls with a repeating facade layer. */
export function buildFar(b, k, { roof, far }) {
  const maak = maker(b); if (maak) return (maak.ver ?? verte)(b, k, { roof, far });
  const st = b.st, hid = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] < 0 || roof.id[o] === k ? -1e3 : roof.h[o]; };
  const echt = b.area < 600 && b.f22.filter((f) => f.roof && normal(f.rings[0])[2] < .95).length > 0 && b.f22.filter((f) => f.roof).length < 9; // the real roof instead of a flat top, when it is simple
  for (const f of echt ? b.f22 : b.f12) {
    const n = normal(f.rings[0]), ring = f.rings[0]; if (n[3] < (echt ? 1.2 : .5) || (echt && !f.roof && Math.abs(n[2]) > .3)) continue;
    if (f.roof) { const c = b.roofCol; f.rings.length === 1 || echt ? far.poly(ring, ring.map(() => [0, 0]), L.PLAIN, c, { n }) : null; if (f.rings.length > 1 && !echt) far.holed(f.rings, c, n); continue; }
    if (!f.edge && !f.terug) continue; let z0 = 1e9, z1 = -1e9; for (const p of ring) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const m = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length], [0, 0]), h = hid(m[0] + n[0] * .8, m[1] + n[1] * .8); if (h >= z1 - 1) continue;
    const ux = -n[1], uy = n[0], us = ring.map((p) => p[0] * ux + p[1] * uy), u0 = Math.min(...us), W = Math.max(...us) - u0; if (W < .8) continue;
    const nb = Math.max(1, Math.round(W / st.bay)), base = Math.max(z0, h), blind = h > z0 + 1 || st.church;
    far.poly(ring.map((p) => p[2] < base ? [p[0], p[1], base - .2] : p), ring.map((p, i) => [(us[i] - u0) / W * nb, Math.min(echt && z1 - base > 4 ? Math.floor((z1 - base) / 3.1) - .02 : 1e3, (Math.max(p[2], base) - base) / 3.1)]), blind ? st.blank : st.win, st.wall, { n, shade: .92 });
  }
}
/** Building walls for collision. Candidates are the register outline and the modelled walls at walking height; a piece counts only
 *  where a building stands on one side (solid) and not on the other. The outline alone also covers cellars and open passages,
 *  which would become invisible walls. */
export function wallSegs(b, H, solid, segs) {
  hef(H);
  const add = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < .05) return; const nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l, m = Math.max(1, Math.ceil(l / .75)), P = (t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; let from = -1;
    for (let q = 0; q <= m; q++) { let on = false; if (q < m) { const [x, y] = P((q + .5) / m), S = (d) => solid(x + nx * d, y + ny * d); on = S(.35) !== S(-.35) || S(.7) !== S(-.7); } if (on && from < 0) from = q; if (!on && from >= 0) { segs.push({ a: P(from / m), b: P(q / m), k: WALL.BUILDING }); from = -1; } } };
  for (const p of b.foot) for (const r of p) { const o = open(r); o.forEach((a, i) => add(a, o[(i + 1) % o.length])); }
  wandlijnen(b, add, (a, c) => segs.push({ a: [a[0], a[1]], b: [c[0], c[1]], k: WALL.BUILDING }));
  for (const f of b.f22) { if (f.roof || f.edge) continue; const r = f.rings[0], n = normal(r); if (n[3] < .02 || Math.abs(n[2]) > .5) continue; const c = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]), cut = []; const h = H(c[0], c[1]), z0 = Math.min(...r.map((p) => p[2])); sectionSegs(r, z0 < h + 1.6 ? Math.max(h + STEP, z0 + .02) : h + STEP, cut); for (const s of cut) add(s.a, s.b); }
}
/** Closes what the models leave open: walks the open ground like a player (radius .33 m) and puts a wall at every raster edge where
 *  that walk would enter a building. Runs until nothing leaks. Returns the metres added. */
export function closeGaps(bld, open, segs, start, added = []) {
  const G = new Map(), K = (i, j) => i * 65536 + j, put = (s) => { const x0 = Math.min(s.a[0], s.b[0]) - .35, x1 = Math.max(s.a[0], s.b[0]) + .35, y0 = Math.min(s.a[1], s.b[1]) - .35, y1 = Math.max(s.a[1], s.b[1]) + .35; for (let i = Math.floor((x0 - MIN) / 2); i <= Math.floor((x1 - MIN) / 2); i++) for (let j = Math.floor((y0 - MIN) / 2); j <= Math.floor((y1 - MIN) / 2); j++) { const k = K(i, j); if (!G.has(k)) G.set(k, []); G.get(k).push(s); } };
  const free = (x, y) => { for (const s of G.get(K(Math.floor((x - MIN) / 2), Math.floor((y - MIN) / 2))) ?? []) if (segDist(x, y, s.a, s.b) < .315) return false; return true; };
  for (const s of segs) if (s.k & 11) put(s); let n = 0; const X = (i) => MIN + (i + .5) * RES, lim = (o) => { const i = o % N, j = (o / N) | 0; return i > 131 && j > 131 && i < N - 131 && j < N - 131; };
  for (let round = 0; round < 6; round++) {
    const seen = new Uint8Array(N * N), Q = [...start], leak = []; for (const o of Q) seen[o] = 1;
    for (let h = 0; h < Q.length; h++) { const o = Q[h]; for (const d of [1, -1, N, -N]) { const p = o + d; if (seen[p] || !lim(p) || !(bld[p] || open(p))) continue; if (!free(X(p % N), X((p / N) | 0))) continue; if (bld[p]) { leak.push([o, p, d]); continue; } seen[p] = 1; Q.push(p); } }
    if (!leak.length) break;
    for (const [o, p, d] of leak) { const i = o % N, j = (o / N) | 0, w = Math.abs(d) === 1, x = MIN + (i + (d === 1 ? 1 : 0)) * RES, y = MIN + (j + (d === N ? 1 : 0)) * RES, s = w ? { a: [x, y], b: [x, y + RES], k: WALL.BUILDING } : { a: [x, y], b: [x + RES, y], k: WALL.BUILDING }; segs.push(s); added.push({ ...s, o, p }); put(s); n += RES; }
  }
  return n;
}
export const STEP = .6; // height above the ground at which walls are cut for collision (m)
/** Cuts a (near) vertical polygon at height z and adds the resulting wall segments. */
export function sectionSegs(r, z, segs) {
  const x = []; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i]; if ((a[2] > z) === (b[2] > z)) continue; const t = (z - a[2]) / (b[2] - a[2]); x.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  if (x.length < 2) return; const dx = Math.abs(x[0][0] - x[1][0]) > Math.abs(x[0][1] - x[1][1]) ? 0 : 1; x.sort((a, b) => a[dx] - b[dx]);
  for (let k = 0; k + 1 < x.length; k += 2) if (Math.hypot(x[k][0] - x[k + 1][0], x[k][1] - x[k + 1][1]) > .05) segs.push({ a: x[k], b: x[k + 1], k: WALL.BUILDING });
}
/** The same for a finished mesh (landmarks with their own geometry): cut all its triangles and join pieces on one line. */
export function meshSegs(M, H, segs) {
  const P = (i) => [M.pos[i * 4] / 256 + M.cx, M.cy - M.pos[i * 4 + 2] / 256, M.pos[i * 4 + 1] / 256], raw = [], lines = new Map();
  for (let k = 0; k < M.idx.length; k += 3) { const t = [P(M.idx[k]), P(M.idx[k + 1]), P(M.idx[k + 2])], n = normal(t); if (n[3] < .002 || Math.abs(n[2]) > .5) continue; sectionSegs(t, H((t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3) + STEP, raw); }
  for (const s of raw) { let a = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); if (a < 0) a += Math.PI; if (a > Math.PI - .01) a -= Math.PI; const q = Math.round(a / .02) * .02, c = Math.cos(q), d = Math.sin(q), off = Math.round((-s.a[0] * d + s.a[1] * c) / .12), key = `${Math.round(a / .02)},${off}`; if (!lines.has(key)) lines.set(key, { c, d, l: [] }); const u = s.a[0] * c + s.a[1] * d, v = s.b[0] * c + s.b[1] * d; lines.get(key).l.push(u < v ? [u, v, s.a, s.b] : [v, u, s.b, s.a]); }
  for (const { l } of lines.values()) { l.sort((p, q) => p[0] - q[0]); let r = null; const put = () => r && r[1] - r[0] > .05 && segs.push({ a: r[2], b: r[3], k: WALL.BUILDING }); for (const e of l) { if (r && e[0] <= r[1] + .06) { if (e[1] > r[1]) { r[1] = e[1]; r[3] = e[3]; } } else { put(); r = [...e]; } } put(); }
}
