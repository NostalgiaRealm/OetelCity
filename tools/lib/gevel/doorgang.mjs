// Passages: streets and paths that run through a building, and arcades below an upper storey.
// Measured: place and shape. The 3D model has them as an underpass (from the topographic register, BGT); the few it lacks come from the line of the way (OSM, building_passage) and the BGT.
// Not measured: the height. The model puts every ceiling at 2.4 m. Here: the height of a sign C19 or maxheight (OSM) where there is one, otherwise 4.2 m for a street
// (3 m if narrow) and 2.6 m for a path or arcade, always at least 35 cm below the roof.
import { L } from '../../../src/world/format.js';
import { bgt, osm, borden } from '../raw.mjs';
import { R, N, RES, MIN, at } from '../ground.mjs';
import { fillPoly, inPoly, bbox, open, triangulate } from '../geo.mjs';
import { normal } from '../mesh.mjs';
import { stand } from './stand.mjs';

const AUTO = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|busway)(_link)?$/, getal = (s) => { const v = parseFloat(String(s ?? '').replace(',', '.')); return v > 1.6 && v < 9 ? v : null; };
const in4 = (x, y, q) => { for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; };

let VAK; /** Does a building stand on the ground at (x, y) according to the topographic map (BGT)? false below an overhang or in an undercroft. */
export function opGrond(x, y) {
  if (!VAK) { VAK = new Map(); for (const o of bgt('pand')) if (o.level === 0) for (const p of o.polys ?? []) { const b = bbox(p[0]); for (let i = Math.floor(b[0] / 32); i <= Math.floor(b[2] / 32); i++) for (let j = Math.floor(b[1] / 32); j <= Math.floor(b[3] / 32); j++) { const k = i * 4096 + j; if (!VAK.has(k)) VAK.set(k, []); VAK.get(k).push({ p, b }); } } }
  return (VAK.get(Math.floor(x / 32) * 4096 + Math.floor(y / 32)) ?? []).some((g) => x >= g.b[0] && x <= g.b[2] && y >= g.b[1] && y <= g.b[3] && inPoly(x, y, g.p));
}
/** Finds the passages of all buildings: b.door = [{ q: corners (left start, right start, right end, left end), d: direction, w: width, wand: [left, right] is there a wall, h: free height, auto }]. id: raster of building numbers, hoog: raster of roof heights. */
export function doorgangen(bs, { id, h: hoog }) {
  const muur = opGrond;
  const weg = new Uint8Array(N * N); for (const n of ['wegdeel', 'ondersteunendwegdeel', 'onbegroeidterreindeel']) for (const o of bgt(n)) if (o.level === 0) for (const p of o.polys ?? []) fillPoly(R, p, (o) => { weg[o] = 1; });
  const c19 = borden().filter((s) => s.point && /^C19/.test(s.code ?? '')).map((s) => ({ p: s.point, h: getal(s.tekst) })).filter((s) => s.h);
  // the underpasses of the 3D model
  const dekken = [], lab = new Int32Array(N * N); for (const b of bs) { if (b.own && !b.own.keep) continue; for (const f of b.f22) if (f.onder) { const z = f.rings[0].reduce((a, p) => a + p[2], 0) / f.rings[0].length; if (z < b.ground + 1.7) continue; const cel = []; dekken.push({ b, f, z, cel, h: 2.6 }); fillPoly(R, f.rings, (o) => { if (id[o] === b.nr0) { lab[o] = dekken.length; cel.push(o); } }); } }
  // the raster has cells of half a metre: at a slanted mouth or side a row of cells stayed closed although the register has no wall there
  for (const e of dekken) for (const o of [...e.cel]) for (const p of [o + 1, o - 1, o + N, o - N]) if (id[p] >= 0 && !lab[p] && !(bs[id[p]].own && !bs[id[p]].own.keep) && !muur(MIN + (p % N + .5) * RES, MIN + (Math.floor(p / N) + .5) * RES)) { lab[p] = lab[o]; e.cel.push(p); }
  const hoogte = (t, auto, br, mid, len) => { const bord = auto ? c19.filter((s) => Math.hypot(s.p[0] - mid[0], s.p[1] - mid[1]) < 30 + len / 2).map((s) => s.h).sort((x, y) => x - y)[0] : null, m = getal(t.maxheight) ?? getal(t['maxheight:physical']) ?? bord; return [Math.max(2.6, m ? m + .2 : auto ? (br < 2.6 ? 3 : 4.2) : t.highway === 'pedestrian' && br > 3.5 ? 3.2 : 2.6), !!m]; };
  let n = 0; for (const w of osm('ways')) {
    const t = w.tags; if (!w.line || !t.highway || t.area === 'yes' || /proposed|construction|corridor|elevator/.test(t.highway) || t.indoor === 'yes') continue; const tag = /building_passage/.test(t.tunnel ?? '') || t.covered === 'yes', auto = AUTO.test(t.highway), diep = +(t.layer ?? 0) < 0 || (t.tunnel === 'yes' && !tag);
    for (let i = 0; i + 1 < w.line.length; i++) { // pieces of the way below one building
      const a = w.line[i], b = w.line[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(len / .25)), P = (s) => [a[0] + (b[0] - a[0]) * s / m, a[1] + (b[1] - a[1]) * s / m]; let s0 = 0, k0 = -1;
      for (let s = 0; s <= m + 1; s++) { const p = s <= m ? P(s) : null, o = p ? at(...p) : -1, k = o < 0 ? -1 : id[o]; if (k === k0 && s <= m) continue; if (k0 >= 0) n += stuk(bs[k0], P(s0), P(s - 1)); k0 = k; s0 = s; }
    }
    function stuk(b, p0, p1) {
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (len < .7 || (b.own && !b.own.keep) || b.area < 9) return 0; const d = [(p1[0] - p0[0]) / len, (p1[1] - p0[1]) / len], nx = -d[1], ny = d[0], St = Math.max(3, Math.round(len / .5)), foot = (x, y) => { const o = at(x, y); return !(o >= 0 && id[o] === b.nr0 && hoog[o] < b.ground + 2.1) && b.foot.some((p) => inPoly(x, y, p)); }; /* an outline without a building above it (a cellar under the square) is no passage */ let vrij = 0, straat = 0, boven = 0; const st = [];
      for (let q = 0; q < St; q++) { const f = (q + .5) / St, x = p0[0] + (p1[0] - p0[0]) * f, y = p0[1] + (p1[1] - p0[1]) * f; if (foot(x, y)) boven++; if (!muur(x, y)) vrij++; if (weg[at(x, y)]) straat++; st.push([x, y]); }
      if (boven < .5 * St) return 0;
      const opzij = ([x, y]) => { for (const u of [0, .6, -.6, 1.2, -1.2, 2, -2, 3, -3, 4, -4]) if (lab[at(x + nx * u, y + ny * u)]) return [x + nx * u, y + ny * u]; return null; }, onder = st.map((p) => lab[at(...p)] ? p : opzij(p)).filter(Boolean); if (onder.length > .4 * St) { // the model has it: only the height is still to be chosen, also for the half that belongs to the neighbour
        if (diep) return 0; for (const [e, t] of [[p0, 1], [p1, -1]]) for (let u = 0; u <= 1; u += .25) { const X = e[0] + d[0] * u * t, Y = e[1] + d[1] * u * t, l = lab[at(X + d[0] * t, Y + d[1] * t)] || lab[at(X + d[0] * .5 * t, Y + d[1] * .5 * t)]; if (l) for (const v of [-.5, 0, .5]) { const o = at(X + nx * v, Y + ny * v); if (o >= 0 && !lab[o] && id[o] === b.nr0) { lab[o] = l; dekken[l - 1].cel.push(o); } } } // a last strip of less than a metre in the mouth: two registers that do not agree
        const raak = new Set(); let br = 0; for (const [x, y] of onder) { let m = 1; for (const s of [-1, 1]) for (let u = .5; u < 9; u += .5) { const o = at(x + nx * u * s, y + ny * u * s); if (o < 0 || !lab[o]) break; m += .5; if (u < 3) raak.add(lab[o]); } raak.add(lab[at(x, y)]); br = Math.max(br, m); }
        const [v, m] = hoogte(t, auto, br, onder[onder.length >> 1], len); for (const l of raak) { const e = dekken[l - 1]; if (v > e.h || m) e.h = v; e.auto ||= auto; e.gemeten ||= m; e.naam ??= t.name; e.p ??= onder[onder.length >> 1]; e.d ??= d; e.len ??= len; } return 0;
      }
      const bewijs = vrij >= .6 * St && straat >= .5 * St; if (!bewijs && (!tag || diep)) return 0; if (!bewijs && !tag) return 0; if (!bewijs && straat < .5 * St && vrij < .5 * St && b.area > 900 && !auto) return 0; // a footpath drawn through a big block without any trace in the register is an indoor street
      // how far to the wall on both sides: the middle of all measurements, so that a pillar or a niche does not count
      const meet = (s) => { const l = []; for (const [x, y] of st) { let v = null; for (let u = .1; u <= 9; u += .1) { const X = x + nx * u * s, Y = y + ny * u * s; if (!foot(X, Y)) { const o = at(X + nx * .4 * s, Y + ny * .4 * s); v = [u, o >= 0 && id[o] >= 0]; break; } if (muur(X, Y)) { v = [u, true]; break; } } l.push(v ?? [9, false]); } l.sort((p, q) => p[0] - q[0]); const m = l[l.length >> 1]; return { u: m[0], wand: l.filter((e) => e[1]).length * 2 > l.length }; };
      let li = meet(1), re = meet(-1); if (!bewijs || li.u + re.u < 1.1) { const half = (getal(t.width) ?? (auto ? 3.3 : 1.9)) / 2, ok = (s) => { let u = half; const [x, y] = st[st.length >> 1]; while (u > .4 && !foot(x + nx * u * s, y + ny * u * s)) u -= .1; return u; }; li = { u: Math.max(ok(1), .5), wand: true }; re = { u: Math.max(ok(-1), .5), wand: true }; }
      const mid = st[st.length >> 1], rand = (u, s) => { let r = 0; const x = mid[0] + nx * u, y = mid[1] + ny * u; while (r < 45 && foot(x + d[0] * r * s, y + d[1] * r * s)) r += .05; return [x + d[0] * (r - .02) * s, y + d[1] * (r - .02) * s]; }, uL = li.u - .02, uR = -(re.u - .02), eind = (s, p) => { return [rand(uL, s), rand(uR, s)].map((c, j) => { const ver = Math.abs((c[0] - p[0]) * d[0] + (c[1] - p[1]) * d[1]); return ver > 2.5 + Math.abs(j ? uR : uL) * 1.2 ? [p[0] + nx * (j ? uR : uL) + d[0] * .3 * s, p[1] + ny * (j ? uR : uL) + d[1] * .3 * s] : c; }); };
      const [LS, RS] = eind(-1, p0), [LE, RE] = eind(1, p1), q = [LS, RS, RE, LE]; if (len < 2 && b.door?.some((e) => in4(...mid, e.q))) return 0;
      const br = li.u + re.u, dak = []; fillPoly(R, [q], (o) => { if (id[o] === b.nr0 && hoog[o] > -900) dak.push(hoog[o]); }); dak.sort((x, y) => x - y); const top = dak.length ? dak[Math.floor(dak.length * .15)] - b.ground : 99;
      let [h, gemeten] = hoogte(t, auto, br, mid, len); h = Math.min(h, top - .35); if (h < 2.05) return 0;
      const dubbel = b.door?.find((e) => Math.abs(e.d[0] * d[0] + e.d[1] * d[1]) > .97 && in4(...mid, e.q)); if (dubbel) { dubbel.h = Math.max(dubbel.h, h); return 0; }
      (b.door ??= []).push({ q, d, n: [nx, ny], w: br, wand: [li.wand, re.wand], h, auto, gemeten, bewijs, naam: t.name ?? '', p: mid, len }); return 1;
    }
  }
  dekken.hoog = hoog; return dekken;
}
/** Raises the ceilings of the model to their height, with every wall corner that touches them. Ceilings of one building that touch get the same height. */
export function hef(H) {
  const dekken = stand.dekken; if (!dekken || dekken.klaar) return; dekken.klaar = true; const { hoog } = dekken, pl = stand.plaf;
  // the ground in the passage itself: on a slope or a quay it lies well above the level of the building
  for (const e of dekken) { const v = [], st = Math.max(1, Math.floor(e.cel.length / 40)); for (let i = 0; i < e.cel.length; i += st) { const o = e.cel[i], z = H(MIN + (o % N + .5) * RES, MIN + (Math.floor(o / N) + .5) * RES); if (z === z) v.push(z); } v.sort((p, q) => p - q); e.g = v.length ? Math.min(Math.max(e.b.ground, v[Math.floor(v.length * .8)]), e.b.ground + 4) : e.b.ground; }
  const K = (p) => `${Math.round(p[0] * 100)},${Math.round(p[1] * 100)}`, per = new Map(); for (const e of dekken) { if (!per.has(e.b)) per.set(e.b, []); per.get(e.b).push(e); }
  for (const [b, l] of per) {
    for (let weer = true; weer;) { weer = false; for (const e of l) { e.k ??= new Set(e.f.rings.flat().map(K)); for (const o of l) if (o !== e && Math.abs(o.z - e.z) < .05 && o.h < e.h && [...e.k].some((k) => (o.k ??= new Set(o.f.rings.flat().map(K))).has(k))) { o.h = e.h; o.auto ||= e.auto; weer = true; } } }
    const top = (e) => { const v = e.cel.map((o) => hoog[o]).filter((z) => z > -900).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length * .1)] : 99; }, laag = new Map(); for (const e of l) laag.set(e, top(e));
    for (const e of l) { let t = laag.get(e); for (const o of l) if (o !== e && Math.abs(o.z - e.z) < .05 && [...e.k].some((k) => o.k?.has(k))) t = Math.min(t, laag.get(o)); const z = Math.max(e.z, Math.min(e.g + e.h, t - .35)); e.z1 = z; }
    for (const e of l) { const d = e.z1 - e.z; if (d < .03) { e.z1 = e.z; continue; } for (const f of b.f22) for (const ring of f.rings) for (const p of ring) if (Math.abs(p[2] - e.z) < .03 && e.k.has(K(p))) p[2] = e.z1; }
  }
  for (const e of dekken) for (const o of e.cel) pl[o] = e.z1;
}
/** The roof raster as the ground sees it: no building in the passages. Keeps the closed one (stand.roof) for the fronts, and the height of the ceilings (stand.plaf). */
export function openRaster(bs, { h, id }, dekken) {
  const h2 = Float32Array.from(h), plaf = new Float32Array(N * N); for (const e of dekken) for (const o of e.cel) { h2[o] = -1e3; plaf[o] = e.z; } for (const b of bs) for (const e of b.door ?? []) fillPoly(R, [e.q.map((p, i) => [p[0] + e.d[0] * (i < 2 ? -UIT : UIT), p[1] + e.d[1] * (i < 2 ? -UIT : UIT)])], (o) => { if (id[o] === b.nr0) { h2[o] = -1e3; plaf[o] = b.ground + e.h; } });
  stand.plaf = plaf; stand.open = h2; stand.dekken = dekken; return { h: h2, id };
}
/** Strips of a wall face that stand in the passage of a neighbour and so stay in sight although the neighbour is higher: [[a, b, ceiling], ...]. */
export function inDoorgang(k, W, P) {
  const pl = stand.plaf, id = stand.roof?.id, uit = []; if (!pl) return uit; const n = Math.max(1, Math.ceil(W / .25)); let c = null;
  for (let i = 0; i < n; i++) { const q = P((i + .5) * W / n, .5), o = at(q[0], q[1]), z = o >= 0 && id[o] >= 0 && id[o] !== k ? pl[o] : 0; if (!z) { c = null; continue; } if (c && Math.abs(c[2] - z) < .05) c[1] = (i + 1) * W / n; else uit.push(c = [i * W / n, (i + 1) * W / n, z]); }
  return uit.map(([a, b, z]) => [Math.max(0, a - .3), Math.min(W, b + .3), z]);
}

// ---- drawing: first the building as always, then everything inside the passages is cut away again, so it works for the old, the new and the described fronts alike
const UIT = .8; // m in front of the mouth that is cleared as well (doors, bay windows, downpipes)
/** Free height in m NAP: above the highest ground in the passage. */
export function plafond(e, H) { const [a, b, c, d] = e.q, m = (p, q) => H((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), v = [m(a, b), m(c, d), H(...e.p)].filter((x) => x === x); return e.z ??= Math.max(...v) + e.h; }
/** The space to clear: convex, seen from above, longer than the passage at both mouths and wider where there is no wall. */
function ruimte(e, H) { const [a, b, c, d] = e.q, L0 = e.wand[0] ? 0 : UIT, R0 = e.wand[1] ? 0 : UIT, P = (p, s, t) => [p[0] + e.d[0] * s + e.n[0] * t, p[1] + e.d[1] * s + e.n[1] * t], q = [P(a, -UIT, L0), P(b, -UIT, -R0), P(c, UIT, -R0), P(d, UIT, L0)]; return { bb: bbox(q), z: plafond(e, H), vlak: q.map((p, i) => { const r = q[(i + 1) % 4], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, nx = (r[1] - p[1]) / l, ny = -(r[0] - p[0]) / l; return [nx, ny, 0, nx * p[0] + ny * p[1]]; }).concat([[0, 0, 1, plafond(e, H)]]) }; }
/** The same for an underpass of the model: a column below every triangle of its ceiling, and one in front of every open edge. */
function kolom(f) {
  const z = f.rings[0][0][2] - .01, id = stand.roof.id, uit = [], zet = (q) => { const l = q.map((p, i) => { const r = q[(i + 1) % q.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, nx = (r[1] - p[1]) / l, ny = -(r[0] - p[0]) / l; return [nx, ny, 0, nx * p[0] + ny * p[1]]; }); uit.push({ bb: bbox(q), z, vlak: l.concat([[0, 0, 1, z]]) }); }, ccw = (q) => { let a = 0; for (let i = 0; i < q.length; i++) { const r = q[(i + 1) % q.length]; a += q[i][0] * r[1] - r[0] * q[i][1]; } return a < 0 ? [...q].reverse() : q; };
  const vlak = f.rings.map((r) => r.map((p) => [p[0], p[1]])); for (const t of triangulate(vlak)) zet(ccw(t));
  for (const r of vlak) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .3) continue; const x = (q[1] - p[1]) / l, y = -(q[0] - p[0]) / l, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], vrij = (s) => { const o = at(m[0] + x * s, m[1] + y * s); return o >= 0 && id[o] < 0; }, s = vrij(.5) ? 1 : vrij(-.5) ? -1 : 0; if (s) zet(ccw([p, q, [q[0] + x * UIT * s, q[1] + y * UIT * s], [p[0] + x * UIT * s, p[1] + y * UIT * s]])); }
  return uit;
}
/** Part of polygon p on one side of the plane (s = 1: in front of it). Points: [x, y, z, u, v, shade]. */
function helft(p, [a, b, c, d], s) { const uit = [], f = p.map((q) => (a * q[0] + b * q[1] + c * q[2] - d) * s); for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length; if (f[i] >= -.004) uit.push(p[i]); if ((f[i] > .004 && f[j] < -.004) || (f[i] < -.004 && f[j] > .004)) { const t = f[i] / (f[i] - f[j]); uit.push(p[i].map((v, k) => v + (p[j][k] - v) * t)); } } return uit; }
/** Clears the passages of building b out of the triangles that were added to the mesh since `van`. */
export function snijd(b, mesh, H, van, model = false) {
  const R = [...(b.door ?? []).map((e) => ruimte(e, H)), ...(model ? b.f22.filter((f) => f.onder).flatMap(kolom) : [])], oud = mesh.idx.slice(van), nieuw = []; mesh.idx.length = van;
  for (let i = 0; i < oud.length; i += 3) {
    const t = [oud[i], oud[i + 1], oud[i + 2]], P = t.map((k) => [mesh.pos[k * 4] / 256 + mesh.cx, mesh.cy - mesh.pos[k * 4 + 2] / 256, mesh.pos[k * 4 + 1] / 256, mesh.uv[k * 2] / 256, mesh.uv[k * 2 + 1] / 256, mesh.nrm[k * 4 + 3] / 127]), x0 = Math.min(P[0][0], P[1][0], P[2][0]), x1 = Math.max(P[0][0], P[1][0], P[2][0]), y0 = Math.min(P[0][1], P[1][1], P[2][1]), y1 = Math.max(P[0][1], P[1][1], P[2][1]), z0 = Math.min(P[0][2], P[1][2], P[2][2]);
    let delen = [P], geraakt = false;
    for (const r of R) {
      if (x1 < r.bb[0] || x0 > r.bb[2] || y1 < r.bb[1] || y0 > r.bb[3] || z0 > r.z - .004) continue;
      delen = delen.flatMap((p) => { const uit = []; let rest = p; for (const v of r.vlak) { if (rest.every((q) => Math.abs(v[0] * q[0] + v[1] * q[1] + v[2] * q[2] - v[3]) < .01)) return [p]; /* the side wall itself */ const o = helft(rest, v, 1); rest = helft(rest, v, -1); if (o.length > 2 && opp(o) > 2e-4) uit.push(o); if (rest.length < 3 || opp(rest) < 2e-4) { rest = null; break; } } if (!rest) return [p]; geraakt = true; return uit; });
    }
    if (!geraakt) { nieuw.push(...t); continue; }
    const k = t[0], la = mesh.pos[k * 4 + 3], n = [mesh.nrm[k * 4] / 127, -mesh.nrm[k * 4 + 2] / 127, mesh.nrm[k * 4 + 1] / 127], col = [mesh.col[k * 4], mesh.col[k * 4 + 1], mesh.col[k * 4 + 2]], seed = mesh.col[k * 4 + 3];
    for (const p of delen) { const id = p.map((q) => mesh.vert(q, [q[3], q[4]], la, n, col, q[5], seed)); for (let j = 1; j + 1 < id.length; j++) if (id[0] !== id[j] && id[j] !== id[j + 1] && id[0] !== id[j + 1]) nieuw.push(id[0], id[j], id[j + 1]); }
  }
  for (const v of nieuw) mesh.idx.push(v);
}
const opp = (p) => normal(p)[3];
/** Ceilings of the underpasses in the model, with a concrete edge where they are open to the street. */
export function plafonds(b, ctx) {
  const wit = [206, 203, 194], seed = b.st.seed, id = stand.roof.id; for (const f of b.f22) if (f.onder) {
    const n = [0, 0, -1, normal(f.rings[0])[3]], uv = (p) => [p[0] / 3, p[1] / 3]; if (n[3] < .05) continue; const r0 = f.rings[0]; if (f.rings.length === 1) ctx.mesh.poly(r0, r0.map(uv), L.PLAIN, wit, { seed, shade: .6 }); else ctx.holed(ctx.mesh, f.rings, uv, L.PLAIN, wit, seed, n);
    for (const ring of f.rings) for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .9 || p[2] < b.ground + 2) continue; const x = (q[1] - p[1]) / l, y = -(q[0] - p[0]) / l, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], vrij = (s) => { const o = at(m[0] + x * s, m[1] + y * s); return o >= 0 && id[o] < 0; }, s = vrij(.5) && !vrij(-.5) ? 1 : vrij(-.5) && !vrij(.5) ? -1 : 0; if (!s) continue;
      const a = s > 0 ? p : q, c = s > 0 ? q : p, h = Math.min(.24, l * .1 + .06), d = .035 * s, g = [[a[0] + x * d, a[1] + y * d, a[2]], [c[0] + x * d, c[1] + y * d, c[2]], [c[0] + x * d, c[1] + y * d, c[2] + h], [a[0] + x * d, a[1] + y * d, a[2] + h]]; ctx.mesh.poly(g, [[0, 0], [l / 3, 0], [l / 3, h / 3], [0, h / 3]], L.PLAIN, [188, 184, 174], { seed, shade: .9 }); }
  }
}
/** Side walls, ceiling and a lintel over the mouths, in the brick of the house. */
export function binnenkant(b, mesh, H, { la, col, maat }) {
  const seed = b.st.seed, donker = col.map((v) => v * .92), wit = [206, 203, 194];
  for (const e of b.door) {
    const z = plafond(e, H), [a, r, s, d] = e.q, wand = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .1) return; const z0 = Math.min(H(...p), H(...q)) - .4, u = l / maat[0], v0 = z0 / maat[1] % 1, v1 = v0 + (z - z0) / maat[1]; mesh.poly([[...p, z0], [...q, z0], [...q, z], [...p, z]], [[0, v0], [u, v0], [u, v1], [0, v1]], la, donker, { seed, shade: [.62, .62, .74, .74] }); };
    if (e.wand[0]) wand(a, d); if (e.wand[1]) wand(s, r);
    mesh.poly([d, s, r, a].map((p) => [...p, z]), [d, s, r, a].map((p) => [p[0] / 3, p[1] / 3]), L.PLAIN, wit, { seed, shade: .6 });
    if (e.wand[0] && e.wand[1] && e.w < 8) for (const [p, q, t] of [[a, r, -1], [s, d, 1]]) { const h = e.auto ? .3 : .2, o = [e.d[0] * t * .05, e.d[1] * t * .05], g = [[...p, z], [...q, z], [...q, z + h], [...p, z + h]].map((c) => [c[0] + o[0], c[1] + o[1], c[2]]); if (Math.abs((q[0] - p[0]) * e.d[0] + (q[1] - p[1]) * e.d[1]) < e.w * .5) mesh.poly(g, [[0, 0], [1, 0], [1, .1], [0, .1]], L.PLAIN, [188, 184, 174], { seed, shade: .9 }); }
  }
}
/** Mouths of the passages in a wall face: [[u0, u1, top], ..] in the metres of that wall. Windows and doors stay out of them. */
export function monden(b, w, H) {
  if (!b.door) return []; const uit = []; for (const e of b.door) { const [a, r, s, d] = e.q, dwars = Math.abs(w.nx * e.d[0] + w.ny * e.d[1]) > .35; for (const l of [[a, r], [s, d], ...(e.wand[0] ? [] : [[a, d]]), ...(e.wand[1] ? [] : [[r, s]])]) {
    if (!dwars && l.length && (l[0] === a && l[1] === r || l[0] === s)) continue; const o = w.P(0), U = l.map((p) => (p[0] - o[0]) * -w.ny + (p[1] - o[1]) * w.nx), D = l.map((p) => Math.abs((p[0] - o[0]) * w.nx + (p[1] - o[1]) * w.ny)); if (Math.min(...D) > .9) continue; const u0 = Math.min(...U), u1 = Math.max(...U); if (u1 > 0 && u0 < w.W) uit.push([u0, u1, plafond(e, H)]); } }
  return uit;
}
/** Adds the side walls to the walls that stop you, and closes underpasses that are too low to walk under (the street lies far above the floor of that building). */
export function wandlijnen(b, add, dicht) {
  for (const e of b.door ?? []) { const [a, r, s, d] = e.q; add(a, d); add(r, s); add(a, r); add(s, d); }
  for (const e of stand.dekken ?? []) if (e.b === b && e.z1 - e.g < 1.8) for (const r of e.f.rings) { const o = open(r); o.forEach((p, i) => dicht(p, o[(i + 1) % o.length])); }
}
