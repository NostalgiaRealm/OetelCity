// What kind of building is it? Type, block (terrace), front side and size of every building, worked out from the registers (BAG addresses, 3DBAG shapes, BGT roads and yards).
// Result per building in b.g:
//   soort    rij | tweekap | vrijstaand | boven-beneden | portiek | galerij | appartementen | toren | winkel | kantoor | hal | school | zorg | sport | kerk | boerderij | stal | kas | trafo | tank | parkeer |
//            garage | schuur | bijgebouw     (sub: finer kind of a building without homes, see functie.mjs)
//   hoek     true for the end house of a terrace        eind   -1 / 1: the free end is on the left / right (seen from the street), 2: both, 0: none
//   blok     { id, leden: [b], n, jaar, br, goot, seed }  houses built together; leden run from left to right seen from the street
//   i        place in the block                          cx     { seed }  "complex": blocks of one design near each other
//   voor     [nx, ny] outward normal of the front        u      [ux, uy] = left to right along the front, seen from outside
//   br, dp   width of the front and depth (m)            goot, nok  eaves and ridge above the ground (m)      lagen  full storeys in the front wall
//   woon, nadr, straat, nrs, buurt, buurtnr, jaar, plat (flat roof)     huis: for a shed or garage the house it belongs to
import { bgt, osm, laag } from '../raw.mjs';
import { R, N, at } from '../ground.mjs';
import { ringArea, inPoly, open, hash, fillPoly, segDist } from '../geo.mjs';
import { normal } from '../mesh.mjs';
import { functies, soortVan } from './functie.mjs';

export const HUIS = new Set(['rij', 'tweekap', 'vrijstaand']), FLAT = new Set(['portiek', 'galerij', 'appartementen', 'toren']), KLEIN = new Set(['garage', 'schuur', 'bijgebouw']);
const med = (a) => { if (!a.length) return NaN; const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
const mode = (a) => { const c = new Map(); let best, n = 0; for (const v of a) { const m = (c.get(v) ?? 0) + 1; c.set(v, m); if (m > n) { n = m; best = v; } } return best; };
export const nummer = (a) => +a[1];

/** Direction in which the outline runs: angle (0..90 degrees) with most edge length. */
function richting(rings) {
  const h = new Float32Array(90); const E = [];
  for (const r of rings) { const o = open(r); for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .3) continue; let t = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; t = ((t % 90) + 90) % 90; E.push([t, l]); h[Math.floor(t) % 90] += l; } }
  let best = 0, m = -1; for (let i = 0; i < 90; i++) { const v = h[i] + .7 * (h[(i + 1) % 90] + h[(i + 89) % 90]) + .4 * (h[(i + 2) % 90] + h[(i + 88) % 90]); if (v > m) { m = v; best = i + .5; } }
  let s = 0, w = 0; for (const [t, l] of E) { let d = t - best; if (d > 45) d -= 90; if (d < -45) d += 90; if (Math.abs(d) < 4) { s += d * l; w += l; } }
  return (best + (w ? s / w : 0)) * Math.PI / 180;
}
const ext = (pts, x, y) => { let a = 1e9, b = -1e9; for (const p of pts) { const v = p[0] * x + p[1] * y; if (v < a) a = v; if (v > b) b = v; } return [a, b]; };

/** Fills b.g for all buildings of a tile. bs: buildings with b.adr set, roof: { h, id } of roofRaster. */
export function indelen(bs, roof) {
  const buurten = laag('gemeente/buurten').flatMap((o) => o.polys.map((p) => ({ p, naam: o.p.NAAM, nr: String(o.p.NUMMER) }))), kom = laag('gemeente/kom').flatMap((o) => o.polys ?? []);
  // public space around the houses: 1 footpath, 2 carriageway, parking or drive
  const pub = new Uint8Array(N * N); for (const o of bgt('wegdeel')) if (o.level === 0) { const c = /voetpad|voetgangers|ruiterpad|fietspad|trap/.test(o.p.functie ?? '') ? 1 : 2; for (const p of o.polys ?? []) fillPoly(R, p, (q) => { pub[q] = c; }); }
  // named streets, for the side the address looks at
  const lijnen = new Map(); for (const w of osm('ways')) { const n = w.tags.name; if (!n || !w.tags.highway || !w.line) continue; if (!lijnen.has(n)) lijnen.set(n, []); lijnen.get(n).push(w.line); }
  const naarStraat = (n, x, y) => { let best = 80, r = null; for (const l of lijnen.get(n) ?? []) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], d = segDist(x, y, a, b); if (d < best) { best = d; const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; r = [a[0] + dx * t - x, a[1] + dy * t - y]; } } return r && best > .5 ? [r[0] / best, r[1] / best, best] : null; };

  // ---- each building on its own
  bs.forEach((b, k) => {
    const adr = b.adr ?? [], g = b.g = { k, adr, nadr: adr.length, woon: adr.filter((a) => /woon/.test(a[4])).length, straat: mode(adr.map((a) => a[0])), nrs: adr.map(nummer).filter((v) => v > 0).sort((p, q) => p - q), jaar: b.year };
    const u = buurten.find((q) => inPoly(b.x, b.y, q.p)); g.buurt = u?.naam ?? null; g.buurtnr = u?.nr ?? null; g.kom = kom.some((p) => inPoly(b.x, b.y, p));
    const ring = b.foot.map((p) => p[0]), pts = ring.flat(), t = g.hoekrad = richting(ring); g.assen = [[Math.cos(t), Math.sin(t)], [-Math.sin(t), Math.cos(t)]]; g.maat = g.assen.map(([x, y]) => { const [a, c] = ext(pts, x, y); return c - a; }); g.mid = g.assen.map(([x, y]) => { const [a, c] = ext(pts, x, y); return (a + c) / 2; }); g.c = [g.assen[0][0] * g.mid[0] + g.assen[1][0] * g.mid[1], g.assen[0][1] * g.mid[0] + g.assen[1][1] * g.mid[1]];
    let fl = 0, sl = 0, top = -1e9; for (const f of b.f22) if (f.roof) { const n = normal(f.rings[0]), a = n[3] * n[2]; if (n[2] > .975) fl += a; else sl += a; for (const p of f.rings[0]) if (p[2] > top) top = p[2]; } g.plat = fl > sl; g.schuin = sl; g.nok = top - b.ground;
    // walls shared with others: metres of contact per neighbour, and how much of that is higher than a shed
    g.buren = new Map(); for (const r0 of ring) { const r = open(r0), s = ringArea(r) > 0 ? 1 : -1; for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l < .4) continue; const nx = (c[1] - a[1]) / l * s, ny = -(c[0] - a[0]) / l * s, m = Math.max(1, Math.round(l / .5)); for (let q = 0; q < m; q++) { const x = a[0] + (c[0] - a[0]) * (q + .5) / m, y = a[1] + (c[1] - a[1]) * (q + .5) / m; for (const d of [.45, .85]) { const o = at(x + nx * d, y + ny * d), id = o < 0 ? -1 : roof.id[o]; if (id >= 0 && id !== k) { const e = g.buren.get(id) ?? [0, 0, 0, 0], i2 = at(x - nx * .6, y - ny * .6); e[0] += l / m; if (roof.h[o] > b.ground + 3.7 && i2 >= 0 && roof.h[i2] > b.ground + 3.7) e[1] += l / m; e[2] += nx * l / m; e[3] += ny * l / m; g.buren.set(id, e); break; } } } } }
  });

  functies(bs, roof); // what the maps say about use
  // ---- type, first round
  for (const b of bs) b.g.soort = eerste(b);
  // sheds belong to a house nearby
  const huisachtig = (b) => b && (HUIS.has(b.g.soort) || b.g.soort === 'boven-beneden');

  // ---- blocks: houses that touch above shed height, built in the same year, of about the same size
  const ouder = bs.map((_, i) => i), vind = (i) => { while (ouder[i] !== i) i = ouder[i] = ouder[ouder[i]]; return i; };
  bs.forEach((b, k) => { if (!huisachtig(b)) return; for (const [j, e] of b.g.buren) { const c = bs[j]; if (j <= k || !huisachtig(c) || e[1] < 2.2 || Math.abs(c.year - b.year) > 1 || Math.abs(c.g.nok - b.g.nok) > 2.6 || Math.max(b.area, c.area) > Math.min(b.area, c.area) * 2.1) continue; ouder[vind(j)] = vind(k); } });
  const blokken = new Map(); bs.forEach((b, k) => { const w = vind(k); if (!blokken.has(w)) blokken.set(w, []); blokken.get(w).push(b); });
  const alle = []; for (const leden of blokken.values()) { const B = { leden, n: leden.length, jaar: mode(leden.map((b) => b.year)), buurt: mode(leden.map((b) => b.g.buurt)), straat: mode(leden.map((b) => b.g.straat).filter(Boolean)) }; B.id = leden.reduce((a, b) => b.id < a ? b.id : a, leden[0].id); B.seed = hash(B.id); for (const b of leden) b.g.blok = B; alle.push(B); }

  // ---- neighbours count for the type of a house: any house against it, also one of another year
  bs.forEach((b) => { if (b.g.soort !== 'rij') return; let n = 0, last = null; for (const [j, e] of b.g.buren) if (e[1] >= 2.2 && bs[j].g.nadr) { n++; last = bs[j]; } b.g.nburen = n; b.g.buur1 = last; });
  bs.forEach((b) => { const g = b.g; if (g.soort !== 'rij') return; if (!g.nburen) g.soort = !g.kom && b.year < 1945 && b.area > 135 ? 'boerderij' : 'vrijstaand'; else if (g.nburen === 1 && g.buur1.g.nburen === 1 && g.buur1.g.buur1 === b && g.buur1.g.soort !== 'boven-beneden') g.soort = 'tweekap'; });

  // ---- front side
  const schuren = bs.filter((b) => !b.g.nadr && b.area < 32), S = new Map(), sk = (x, y) => `${Math.floor(x / 16)},${Math.floor(y / 16)}`; for (const s of schuren) { const q = sk(s.x, s.y); if (!S.has(q)) S.set(q, []); S.get(q).push(s); }
  const rond = (x, y) => { const o = [], i = Math.floor(x / 16), j = Math.floor(y / 16); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) o.push(...(S.get(`${i + a},${j + c}`) ?? [])); return o; };
  // share of a side that is a party wall: never the front (laag: also against a house of one storey)
  const vast = (b, nx, ny, laag) => { let s = 0; for (const [j, e] of b.g.buren) if (laag ? bs[j].g.nadr : e[1] > 1.2) s += Math.max(0, e[2] * nx + e[3] * ny) * (laag ? 1 : e[1] / e[0]); const [p, q] = b.g.assen; return s / Math.max(2, Math.abs(p[0] * nx + p[1] * ny) > .7 ? b.g.maat[1] : b.g.maat[0]); };
  const punten = (b, nx, ny) => { // how much speaks for this side being the front
    const g = b.g, h = ext(b.foot.flatMap((p) => p[0]), nx, ny), hd = Math.max(1, (h[1] - h[0]) / 2), cx = (h[0] + h[1]) / 2; let s = 0;
    if (g.adr.length) { let o = 0; for (const a of g.adr) o += (a[6] - RDX) * nx + (a[7] - RDY) * ny - cx; o /= g.adr.length; if (Math.abs(o) > .35) s += 3 * Math.max(-1, Math.min(1, o / hd * 1.6)); const r = g.straat && naarStraat(g.straat, g.c[0], g.c[1]); if (r) s += 2 * (r[0] * nx + r[1] * ny) * (r[2] < 40 ? 1 : .6); }
    const px = g.c[0] + nx * (h[1] - (g.c[0] * nx + g.c[1] * ny)), py = g.c[1] + ny * (h[1] - (g.c[0] * nx + g.c[1] * ny)); let vrij = true, weg = 0; for (let t = .8; t < 17; t += .5) { const o = at(px + nx * t, py + ny * t); if (o < 0) break; const id = roof.id[o]; if (id >= 0 && id !== g.k) { if (t < 1.4) vrij = false; break; } if (pub[o] && !weg) weg = pub[o] === 2 ? 1.4 - t * .05 : .5 - t * .02; if (pub[o] === 2) { weg = Math.max(weg, 1.2 - t * .05); break; } } s += weg; if (!vrij) s -= 6;
    if (g.adr.length) { let n = 0; for (const q of rond(g.c[0] + nx * 8, g.c[1] + ny * 8)) { const dx = q.x - g.c[0], dy = q.y - g.c[1], v = dx * nx + dy * ny, w = Math.abs(dx * -ny + dy * nx); if (v > hd + 2.5 && v < hd + 17 && w < 5) n++; } s -= Math.min(1.6, n * .6); }
    return s;
  };
  for (const B of alle) {
    if (!B.n) continue; const b0 = B.leden[0]; let kand; // possible directions: across the row for a terrace, all four for a single building
    if (B.n > 1) { let sx = 0, sy = 0; for (const b of B.leden) for (const [j, e] of b.g.buren) if (bs[j].g.blok === B) { const l = Math.hypot(e[2], e[3]) || 1, s = e[2] * sx + e[3] * sy < 0 ? -1 : 1; sx += e[2] / l * s; sy += e[3] / l * s; } const l = Math.hypot(sx, sy) || 1; // the party walls look along the row
      let best = null; for (const [x, y] of b0.g.assen) for (const m of [1, -1]) { const d = Math.abs(x * sx + y * sy) / l; if (!best || d < best[0] - 1e-6) best = [d, x, y]; } kand = [[best[1], best[2]], [-best[1], -best[2]]]; }
    else { const [p, q] = b0.g.assen; kand = [p, q, [-p[0], -p[1]], [-q[0], -q[1]]]; const open4 = kand.filter((n) => vast(b0, ...n) < .5); if (open4.length) kand = open4; if (FLAT.has(b0.g.soort) && Math.max(...b0.g.maat) > 1.35 * Math.min(...b0.g.maat)) { const l = b0.g.maat[0] > b0.g.maat[1] ? q : p, lang = kand.filter((n) => Math.abs(n[0] * l[0] + n[1] * l[1]) > .9); if (lang.length === 2 || (lang.length && kand.length === 1)) kand = lang; } } // a flat looks along its long sides, unless it stands in a row
    if (B.dwars) { const as = b0.g.assen.map(([x, y]) => ({ x, y, v: B.leden.reduce((a, b) => { let k = null; for (const [p, q] of b.g.assen) { const d = Math.abs(p * x + q * y); if (!k || d > k[0]) k = [d, p, q]; } return a + vast(b, k[1], k[2]) + vast(b, -k[1], -k[2]); }, 0) })).sort((p, q) => p.v - q.v)[0]; kand = [[as.x, as.y], [-as.x, -as.y]]; } // across the party walls
    let best = null; for (const [x, y] of kand) { let s = 0; for (const b of B.leden) s += punten(b, x, y); if (!best || s > best[0]) best = [s, x, y]; } B.zeker = best[0] / B.n;
    const n0 = [best[1], best[2]]; for (const b of B.leden) { // every house keeps its own exact angle (rows can bend)
      let v = null; for (const [x, y] of b.g.assen) for (const m of [1, -1]) { const d = x * m * n0[0] + y * m * n0[1]; if (!v || d > v[0]) v = [d, x * m, y * m]; } const g = b.g; g.voor = [v[1], v[2]]; g.u = [-v[2], v[1]]; const pts = b.foot.flatMap((p) => p[0]), eu = ext(pts, ...g.u), en = ext(pts, ...g.voor); g.br = eu[1] - eu[0]; g.dp = en[1] - en[0]; g.u0 = eu[0]; g.v1 = en[1]; g.v0 = en[0]; }
    // a row that turns a corner has one direction for all of it: houses past the corner had their front on the party wall, and only blank walls to the street. They become a row of their own.
    if (!B.dwars && B.n > 1) {
      const scheef = B.leden.filter((b) => { const { voor: v, u } = b.g; return HUIS.has(b.g.soort) && Math.max(vast(b, ...v), vast(b, -v[0], -v[1])) > .6 && Math.max(vast(b, ...u), vast(b, -u[0], -u[1])) < .3; }), nog = new Set(scheef);
      while (nog.size) { const rij = [nog.values().next().value]; nog.delete(rij[0]); for (let i = 0; i < rij.length; i++) for (const j of rij[i].g.buren.keys()) if (nog.has(bs[j])) { nog.delete(bs[j]); rij.push(bs[j]); } const N = { ...B, leden: rij, n: rij.length, dwars: true }; for (const b of rij) b.g.blok = N; alle.push(N); }
      if (scheef.length) { B.leden = B.leden.filter((b) => b.g.blok === B); B.n = B.leden.length; if (!B.n) continue; }
    }
    // a single house whose front lies against a neighbour over its whole width (patio houses, corners): its front goes to the best free side, or it would have no door at all
    for (const b of B.leden) { const g = b.g; if (!HUIS.has(g.soort) || vast(b, ...g.voor, true) < .8) continue; const v = [[-g.voor[0], -g.voor[1]], g.u, [-g.u[0], -g.u[1]]].filter((n) => vast(b, ...n, true) < .5).map((n) => [punten(b, ...n), ...n]).sort((p, q) => q[0] - p[0])[0]; if (!v) continue; const pts = b.foot.flatMap((p) => p[0]); g.voor = [v[1], v[2]]; g.u = [-v[2], v[1]]; const eu = ext(pts, ...g.u), en = ext(pts, ...g.voor); g.br = eu[1] - eu[0]; g.dp = en[1] - en[0]; g.u0 = eu[0]; g.v1 = en[1]; g.v0 = en[0]; }
    B.leden.sort((p, q) => (p.g.c[0] - q.g.c[0]) * -n0[1] + (p.g.c[1] - q.g.c[1]) * n0[0]); B.leden.forEach((b, i) => { b.g.i = i; });
  }
  // ---- eaves and storeys from the walls of the model that look the same way as the front
  for (const b of bs) { const g = b.g, W = []; for (const f of b.f22) { if (f.roof) continue; const n = normal(f.rings[0]); if (n[3] < .4 || Math.abs(n[2]) > .3 || n[0] * g.voor[0] + n[1] * g.voor[1] < .9) continue; const [a, c] = ext(f.rings[0], ...g.u); if (c - a < .5) continue; let t0 = -1e9, t1 = -1e9; for (const p of f.rings[0]) { const u = p[0] * g.u[0] + p[1] * g.u[1]; if (u < a + .1) t0 = Math.max(t0, p[2]); if (u > c - .1) t1 = Math.max(t1, p[2]); } W.push([Math.min(t0, t1) - b.ground, c - a]); }
    W.sort((p, q) => q[0] - p[0]); let s = 0; g.goot = NaN; for (const [h, w] of W) { s += w; if (s > g.br * .4) { g.goot = h; break; } } if (g.goot !== g.goot) g.goot = W.length ? W[0][0] : Math.min(g.nok, 3);
    if (g.goot < 4.5 && g.nok - g.goot > 8.5) { const T = []; let tot = 0, som = 0; for (const f of b.f22) if (!f.roof) { const r = f.rings[0], x = ext(r, 1, 0), y = ext(r, 0, 1), l = Math.hypot(x[1] - x[0], y[1] - y[0]); T.push([Math.max(...r.map((p) => p[2])) - b.ground, l]); tot += l; } T.sort((p, q) => q[0] - p[0]); for (const [h, l] of T) { som += l; if (som > tot * .4) { if (h > g.goot + 3) g.goot = h; break; } } } // a round tower (the castles of Haverleij) or a high block on a low porch: the walls all round tell the height
    g.lagen = Math.max(1, Math.round((g.goot + (g.plat ? -.1 : .25)) / (b.year < 1940 ? 3.15 : 2.85))); }
  for (let i = alle.length; i--;) if (!alle[i].n) alle.splice(i, 1);
  for (const B of alle) { const L = B.leden.map((b) => b.g); B.br = med(L.map((g) => g.br)); B.goot = med(L.map((g) => g.goot)); B.nok = med(L.map((g) => g.nok)); B.lagen = mode(L.map((g) => g.lagen)); B.plat = L.filter((g) => g.plat).length * 2 > L.length; B.grond = med(B.leden.map((b) => b.ground)); B.x = med(L.map((g) => g.c[0])); B.y = med(L.map((g) => g.c[1]));
    if (B.n > 1) L.forEach((g, i) => { g.eind = (i === 0 ? 1 : 0) * -1 || (i === B.n - 1 ? 1 : 0); g.hoek = g.soort === 'rij' && g.eind !== 0; }); else L[0].eind = 2; }
  tweede(bs, pub, roof);

  // ---- complex: blocks of one design close together (same neighbourhood and year, equal width and height). The seed is made of the shared numbers, so that a neighbouring tile finds the same one.
  const CX = new Map(); for (const B of alle) { const s = B.leden[0].g.soort; if (KLEIN.has(s)) continue; const key = `${B.buurt}|${B.jaar >> 1}|${HUIS.has(s) || s === 'boven-beneden' ? 'h' : s}`; if (!CX.has(key)) CX.set(key, []); const l = CX.get(key); let c = l.find((c) => Math.abs(c.br - B.br) < .45 && Math.abs(c.goot - B.goot) < .7 && Math.abs(c.nok - B.nok) < 1.2 && c.plat === B.plat); if (!c) l.push(c = { br: B.br, goot: B.goot, nok: B.nok, plat: B.plat, blokken: [] }); c.blokken.push(B); B.cx = c; }
  for (const l of CX.values()) for (const c of l) c.seed = hash(mode(c.blokken.map((B) => `${B.buurt}|${B.jaar}|${Math.round(B.br * 2)}|${Math.round(B.goot)}`)));
  // flats of one project (same neighbourhood, built within two years) share their bricks and colours, also when one block is higher than the other
  for (const l of CX.values()) for (const c of l) { const B = c.blokken[0]; c.kleur = FLAT.has(B.leden[0].g.soort) ? hash(`${B.buurt}|${Math.round(B.jaar / 3)}|flat`) : c.seed; }
  for (const b of bs) b.g.cx = b.g.blok.cx ?? null;
  return alle;
}
let RDX = 0, RDY = 0; /** Addresses are in RD metres; the tile origin makes them local. */ export const oorsprong = (o) => { RDX = o.x; RDY = o.y; };

function eerste(b) {
  const g = b.g, use = (re) => g.adr.filter((a) => re.test(a[4]) && !/woon/.test(a[4])).length, h = g.nok, area = b.area;
  if (g.nok > 90 && area < 60) return 'molen'; // the mast of a wind turbine, drawn with its rotor in the browser (src/world/werk/molens.js)
  if (b.church) return 'kerk';
  if (b.soort) return b.soort; // a new building without addresses yet (meten.mjs)
  const f = soortVan(b); if (f) return f;
  if (!g.woon && g.nadr && g.gebruik && area >= 45 && (area < 200 || !g.plat)) return 'rij'; // an office, practice or small hotel in what is an ordinary house
  if (!g.woon) {
    const n = use(/winkel|kantoor|industrie|onderwijs|bijeenkomst|gezondheid|logies|sport|cel/); if (!n) return area > 420 ? 'hal' : 'schuur'; // no address, or only 'other use': a shed, garage box or substation
    const m = [['winkel', use(/winkel/)], ['school', use(/onderwijs/)], ['kantoor', use(/kantoor|gezondheid|bijeenkomst|logies|cel/)], ['hal', use(/industrie|sport/)]].sort((p, q) => q[1] - p[1]); if (m[0][0] === 'hal' && area < 45) return 'schuur'; return m[0][0];
  }
  const anders = g.nadr - g.woon, per = area / g.woon; if (anders > g.woon && use(/winkel/) >= g.woon) return 'winkel';
  if (g.woon === 1) return 'rij'; // end house, pair or detached: decided with the neighbours
  const [lang, kort] = [Math.max(...g.maat), Math.min(...g.maat)], b3 = b.at?.b3_bouwlagen ?? Math.round(h / 3);
  if (h > 26 && area < 1300 && lang < kort * 2.4) return 'toren';
  if (g.woon <= 3 && area < 170 && h < 13.5) return 'boven-beneden';
  if (h < 12 && per > 30 && g.woon >= 2 && lang / g.woon > 3.6 && kort < 17 && b3 <= 3) return 'rij'; // a whole terrace registered as one building
  if (b.year >= 1944 && b.year < 1975 && h < 17.5 && kort < 14.5) return 'portiek';
  if (b.year >= 1956 && b.year < 1990 && h >= 14 && lang > 24 && lang > kort * 2) return 'galerij';
  return 'appartementen';
}

/** Side buildings: garage, shed or something bigger; which house they belong to and where their door is. */
function tweede(bs, pub, roof) {
  bs.forEach((b) => {
    const g = b.g; if (g.soort !== 'schuur') return; let huis = null, m = 1.2; for (const [j, e] of g.buren) if (bs[j].g.woon && e[0] > m) { m = e[0]; huis = bs[j]; } g.huis = huis; if (huis) g.aan = true;
    const kort = Math.min(...g.maat), lang = Math.max(...g.maat), auto = g.assen.flatMap(([x, y], i) => [1, -1].map((s) => { const n = [x * s, y * s], hd = g.maat[i] / 2, br = g.maat[1 - i]; let t = .6, d = 99, voet = 99; for (; t < 14; t += .5) { const o = at(g.c[0] + n[0] * (hd + t), g.c[1] + n[1] * (hd + t)); if (o < 0) break; const id = roof.id[o]; if (id >= 0 && id !== g.k) break; if (pub[o] === 1 && voet > 90) voet = t; if (pub[o] === 2) { d = t; break; } } return { n, br, d, voet, vrij: t }; }));
    const g0 = auto.filter((a) => a.br > 2.3 && a.br < 7.5).sort((p, q) => p.d - q.d)[0], recht = huis && auto.find((a) => a.n[0] * huis.g.voor[0] + a.n[1] * huis.g.voor[1] > .9);
    let deur = null; if (b.area > 11.5 && b.area < 48 && lang > 4.2 && g0 && g0.d < 9) { g.soort = 'garage'; deur = recht && recht.d < 14 && recht.br > 2.3 ? recht : g0; } else if (huis && recht && recht.br > 2.4 && recht.br < 4.6 && b.area > 13 && b.area < 45 && recht.vrij > 4.5 && recht.d < 90) { g.soort = 'garage'; deur = recht; }
    else { g.soort = b.area > 34 ? 'bijgebouw' : 'schuur'; const v = auto.filter((a) => a.vrij > 1.2 && a.br > 1.1); deur = v.sort((p, q) => Math.min(p.voet, p.d, 12) - Math.min(q.voet, q.d, 12) || q.vrij - p.vrij)[0] ?? auto[0]; }
    g.voor = deur.n; g.u = [-deur.n[1], deur.n[0]]; g.br = deur.br; g.dp = b.area / Math.max(.5, deur.br); });
  // rows of boxes: one odd one between garages is a garage too
  bs.forEach((b) => { const g = b.g; if (g.soort !== 'schuur' || b.area < 12) return; let n = 0; for (const [j] of g.buren) if (bs[j].g.soort === 'garage') n++; if (n >= 2) { g.soort = 'garage'; const o = [...g.buren.keys()].map((j) => bs[j]).find((c) => c.g.soort === 'garage'); g.voor = o.g.voor; g.u = o.g.u; } });
  // garages side by side, and equal sheds built together, form a block of their own: same walls and roof edge
  const op = bs.map((_, i) => i), top = (i) => { while (op[i] !== i) i = op[i] = op[op[i]]; return i; }; bs.forEach((b, k) => { const s = b.g.soort; if (s !== 'garage' && s !== 'schuur') return; for (const [j, e] of b.g.buren) { const c = bs[j]; if (j > k && c.g.soort === s && e[0] > 1 && Math.max(b.area, c.area) < Math.min(b.area, c.area) * 1.6 && (s === 'garage' || Math.abs(c.year - b.year) < 2)) op[top(j)] = top(k); } });
  const rijen = new Map(); bs.forEach((b, k) => { if (b.g.soort !== 'garage' && b.g.soort !== 'schuur') return; const w = top(k); if (!rijen.has(w)) rijen.set(w, []); rijen.get(w).push(b); }); for (const leden of rijen.values()) { if (leden.length < 2) continue; const id = leden.reduce((a, b) => b.id < a ? b.id : a, leden[0].id), B = { ...leden[0].g.blok, leden, n: leden.length, jaar: mode(leden.map((b) => b.year)), id, seed: hash(id) }, huis = leden.map((b) => b.g.huis).find(Boolean); for (const b of leden) { b.g.blok = B; if (b.g.soort === 'garage' && huis) b.g.huis = huis; } }
}
