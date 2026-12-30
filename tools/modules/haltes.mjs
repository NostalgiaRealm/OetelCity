// Bus stops in the bake: the raised kerb with its white blocks and tactile tiles, and the places of pole, shelter, display, bench, bin and cycle stands. src/transit/halte/ draws those things and their texts.
//   measured   which stops there are, the kerb line, kerb height, length and width, what stands there (stop register CHB, by way of public/ov/dienst.ocb), outline (base map) or middle (OpenStreetMap) of most shelters,
//              where the kerb runs (road map), the platforms of the bus station (aerial photo 2026, see haltes/station.mjs)
//   by rule    the pole stands 0.6 m from the kerb at the nose of the bus, tactile tiles at the front door, a shelter without a measured place 3.5 m behind the pole (the middle value of the measured ones)
// Every thing is tested against the map: nothing on the carriageway, on a cycle path, in water or in a wall. docs/ov-haltes.md tells the sources.
// For the browser: ch.extra.haltes = [{ i: [ids in dienst.js], b: bearing of the bus, p: pole, a: [[shelter ..., kind 1 plain | 2 with advertising, length and depth as part of the usual shelter]], d: display, k: bin, z: bench, s: station bay }]; places are [x, height, z], tile-local metres, z south.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { L, SURFACE as S, WALL, PROP } from '../../src/world/format.js';
import { RAW_CITY } from '../config.mjs';
import { inPoly, bbox, open, fillPoly } from '../lib/geo.mjs';
import { R as RASTER } from '../lib/ground.mjs';
import { wgs2rd } from '../lib/raw.mjs';
import { Vloeren } from '../lib/spoor/vloer.mjs';
import { load } from '../../src/transit/dienst.js';
import { Station } from './haltes/station.mjs';
import { kader } from './haltes/kader.mjs';

const D = await load({ map: fileURLToPath(new URL('../../public/ov', import.meta.url)) }), BUS = D.haltes.filter((h) => h.kind === 'bus');
const LOOP = new Set([S.PAVEMENT, S.PEDESTRIAN]), HARD = new Set([S.PAVEMENT, S.PEDESTRIAN, S.YARD]), BETON = [176, 173, 166], WIT = [234, 233, 228], TEGEL = [216, 214, 206];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
let ST = null, LU = new Map();

/** Measured shelters per stop: the middle of the outline in OpenStreetMap, given to the nearest stop on that side of the road. The same in every tile. */
function abris(OFF) {
  const f = `${RAW_CITY}/osm/poi.json`, uit = new Map(); if (!fs.existsSync(f)) return uit;
  for (const e of JSON.parse(fs.readFileSync(f, 'utf8')).elements) { if (e.tags?.shelter_type !== 'public_transport') continue; const g = e.center ?? e, p = wgs2rd(g.lat, g.lon); let best = null;
    for (const h of BUS) { const F = kader(h, OFF), [a, c] = F.terug(p); if (Math.abs(a) > (h.kerb ? 40 : 12) || c < -.5 || c > 9) continue; const w = Math.abs(a) + c; if (!best || w < best.w) best = { h, w, p }; }
    if (best) { if (!uit.has(best.h.id)) uit.set(best.h.id, []); uit.get(best.h.id).push(best.p); } }
  return uit;
}

/** Shelters that the base map has as a loose canopy: outline of 3.1 to 7 m beside a stop, not against a house. They are drawn here, so the general bake must not draw them: the object gets another name. */
function luifels(ctx) {
  const uit = new Map(), huizen = ctx.bgt('pand').flatMap((o) => o.polys ?? []).map((p) => ({ p, b: bbox(p[0]) }));
  for (const o of ctx.bgt('gebouwinstallatie')) { if (o.p.plus_type !== 'luifel' || o.polys?.length !== 1) continue; const g = open(o.polys[0][0]), b0 = bbox(g); if (b0[2] - b0[0] > 8 || b0[3] - b0[1] > 8) continue; let u = null; g.forEach((p, i) => { const q = g[(i + 1) % g.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!u || l > u[2]) u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; });
    const m = [1e9, -1e9, 1e9, -1e9]; for (const p of g) { const s = p[0] * u[0] + p[1] * u[1], t = -p[0] * u[1] + p[1] * u[0]; m[0] = Math.min(m[0], s); m[1] = Math.max(m[1], s); m[2] = Math.min(m[2], t); m[3] = Math.max(m[3], t); } const len = m[1] - m[0], diep = m[3] - m[2], s = (m[0] + m[1]) / 2, t = (m[2] + m[3]) / 2, x = u[0] * s - u[1] * t, y = u[1] * s + u[0] * t; if (len < 3.1 || len > 7 || diep < 1 || diep > 2.8) continue;
    let best = null; for (const h of BUS) { const F = kader(h, ctx.OFF), [a, c] = F.terug([x, y]), langs = Math.abs(u[0] * F.f[0] + u[1] * F.f[1]); if (Math.abs(a) > (h.kerb ? 40 : 12) || c < (h.kerb ? .5 : -.5) || c > 9.5 || langs < .85) continue; const w = Math.abs(a) + c; if (!best || w < best.w) best = { h, w }; } if (!best) continue;
    if (huizen.some((q) => q.b[0] < x + 5 && q.b[2] > x - 5 && q.b[1] < y + 5 && q.b[3] > y - 5 && [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => inPoly(x + u[0] * i * (len / 2 + .5) - u[1] * j * (diep / 2 + .5), y + u[1] * i * (len / 2 + .5) + u[0] * j * (diep / 2 + .5), q.p))))) continue;
    o.p.plus_type = 'abri'; if (!uit.has(best.h.id)) uit.set(best.h.id, []); uit.get(best.h.id).push({ p: [x, y], len, diep }); }
  return uit;
}

/** Road paint measured in the aerial photos (straat-verf) that is really the light kerb, the tiles or a patch of sun of a stop: taken out where weg(x, y) says so. */
export function wis(chunks, [x0, y0, x1, y1], weg) {
  let n = 0; for (const r of chunks) for (const { ground: m } of r) { if (m.cx + 66 < x0 || m.cx - 66 > x1 || m.cy + 66 < y0 || m.cy - 66 > y1) continue; const uit = []; for (let k = 0; k < m.idx.length; k += 3) { let x = 0, y = 0, v = true; for (let j = 0; j < 3 && v; j++) { const i = m.idx[k + j] * 4; v = m.pos[i + 3] === L.VERF; x += m.pos[i] / 768; y -= m.pos[i + 2] / 768; } if (v && weg(x + m.cx, y + m.cy)) n++; else uit.push(m.idx[k], m.idx[k + 1], m.idx[k + 2]); } if (uit.length < m.idx.length) m.idx = uit; }
  return n;
}

export default {
  naam: 'haltes', volgorde: 60,
  grond(ctx) { LU = luifels(ctx); ST = new Station(ctx, BUS); return [[...LU.values()].flat().length + ' shelters of the map taken over', ST.grond(ctx)].filter(Boolean).join(', '); },
  bouw(ctx) {
    const { H, at, surf, bld, openW, gp, OFF, ch, inside, segs, props } = ctx, n = { haltes: 0, verhoogd: 0, abri: 0, gemeten: 0, display: 0, bak: 0, bank: 0, fiets: 0, verschoven: 0, fietsstrook: 0, berm: 0, nieuw: 0, verf: 0 }, geen = (h, wat) => (n.geenplek ??= []).push(`${h.code} ${wat}`), F0 = new Vloeren(ctx), A = abris(OFF), palen = [];
    const wegen = gp.filter((g) => g.level === 0 && !g.roof && (g.c[0] === S.ROAD || g.c[0] === S.PARKING)).map((g) => ({ p: g.p, b: bbox(g.p[0]) })), paden = gp.filter((g) => g.level === 0 && !g.roof && g.c[0] === S.CYCLE).map((g) => ({ p: g.p, b: bbox(g.p[0]) })), vlakken = gp.filter((g) => g.level === 0 && LOOP.has(g.c[0])).map((g) => ({ g, b: bbox(g.p[0]) }));
    const kies = (l, [x, y], r) => l.filter((o) => o.b[0] < x + r && o.b[2] > x - r && o.b[1] < y + r && o.b[3] > y - r), soort = (p) => { const o = at(p[0], p[1]); return o < 0 || bld[o] || openW[o] ? 0 : surf[o]; };
    const cirkel = (p, r, y0, y1) => { const c = ch(p[0], p[1]); (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((p[0] - c.mesh.cx) * 128), Math.round(-(p[1] - c.mesh.cy) * 128), Math.round(r * 128), Math.round(y0 * 64), Math.round(y1 * 64)); };
    const uit = (p, z) => [+p[0].toFixed(2), +z.toFixed(3), +(-p[1]).toFixed(2)];
    ST.bouw(ctx, F0, cirkel); const plein = ST.plein(); if (plein) n.verf += wis(ctx.chunks, plein.b, plein.weg);

    for (const h of BUS) {
      let F = kader(h, OFF), { P } = F; const K = F.K; if (!inside(K)) continue; const e = h.equipment, bay = ST.van(h);
      const dubbel = palen.find((q) => Math.hypot(q.K[0] - K[0], q.K[1] - K[1]) < 3 && Math.cos(q.b - F.b) > .7); if (dubbel) { dubbel.o.i.push(h.id); continue; } // two entries for one pole
      n.haltes++; const W = kies(wegen, K, 45), V = kies(vlakken, K, 45), opWeg = (p) => W.some((g) => inPoly(p[0], p[1], g.p)), kan = (p) => LOOP.has(soort(p)) && !opWeg(p);
      // ---- the edge of the carriageway beside the line, exactly from the polygons
      let tot = 1.8; const rand = (a) => { let b = null; for (let c = -1.5; c < tot; c += .15) if ((b === null || Math.abs(c) < Math.abs(b)) && opWeg(P(a, c)) && !opWeg(P(a, c + .15))) b = c; if (b === null) return null; let lo = b, hi = b + .15; for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (opWeg(P(a, m))) lo = m; else hi = m; } return (lo + hi) / 2; };
      // a point that lies in front of a side road moves along the kerb to the pavement of the stop; a cycle lane between road and pavement belongs to the carriageway: the kerb is behind it
      const naastWeg = (a) => { const q = rand(a), r = rand(a - 1); return q !== null && r !== null && Math.abs(q - r) < .2 && LOOP.has(soort(P(a, q + .62))) && LOOP.has(soort(P(a - 1, r + .62))); }; // not on the rounded corner
      if (!bay && h.kerb && rand(0) === null && opWeg(P(0, .62))) for (let s = .5; s <= 14; s += .5) { const a = naastWeg(-s) ? -s - .6 : s <= 5 && naastWeg(s) ? s + .6 : null; if (a === null) continue; const [x, y] = P(a, 0); F = kader({ kerb: { x: x + OFF.x, z: -y - OFF.y, bearing: F.b } }, OFF); ({ P } = F); n.verschoven++; break; }
      const w0 = bay ? null : rand(0); if (w0 !== null && soort(P(0, w0 + .3)) === S.CYCLE) { let w = .3; while (w < 2.8 && soort(P(0, w0 + w)) === S.CYCLE) w += .1; if (w < 2.5 && LOOP.has(soort(P(0, w0 + w + .3)))) { W.push(...kies(paden, K, 45)); tot = w0 + w + 1; n.fietsstrook++; } }
      const vrij = (a, c0) => { let c = c0 + .35; while (c < c0 + 9 && kan(P(a, c))) c += .35; return c - c0 - .35; };
      const stoep0 = e.stoep ?? 0, len = e.lengte ?? 15, rij = new Map(), e0 = rand(0); if (e0 !== null) { rij.set(0, e0); for (const s of [1, -1]) { let v = e0, mis = 0; for (let k = 1; k <= (s > 0 ? 24 : Math.max(len, 16) + 6); k++) { const q = rand(s * k); if (q === null || Math.abs(q - v) > .45) { if (++mis > 1) break; continue; } mis = 0; v = q; rij.set(s * k, q); } } }
      const lijn = (a) => { const i = Math.floor(a), p = rij.get(i), q = rij.get(i + 1); return p === undefined ? q ?? null : q === undefined ? p : p + (q - p) * (a - i); }, c0 = e0 ?? 0;
      // a stop without a bus whose point has no kerb beside it is out of use or stands wrong in the register: left out
      if (!bay && !h.kerb && !h.lines?.length && (e0 === null || !LOOP.has(soort(P(0, c0 + .62))))) { n.haltes--; geen(h, 'stop: no bus and no kerb'); continue; }
      // the register has a raised kerb where the map only has a verge: the platform gets its size from the register, the grass goes
      if (!bay && e0 !== null && stoep0 >= .155 && [0, -4, -8].every((a) => soort(P(a, (lijn(a) ?? c0) + .7)) === S.GREEN)) { const w = clamp(e.breed ?? 2, 1.5, 3.2), l = clamp(e.hoog ?? 14, 8, 30); for (let a = 1; a > 1 - l; a -= .2) for (let c = .05; c < w; c += .2) { const p = P(a, (lijn(a) ?? c0) + c), i = at(p[0], p[1]); if (i >= 0 && surf[i] === S.GREEN && !opWeg(p)) surf[i] = S.PAVEMENT; } n.nieuw++; }
      // ---- measured shelters: [a, c, 2 outline of the map | 1 middle from OpenStreetMap | 0 usual place, length, depth]
      const kaart = LU.get(h.id) ?? [], wil = kaart.map((q) => [...F.terug(q.p), 2, q.len, q.diep]); for (const p of A.get(h.id) ?? []) if (!kaart.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 5)) wil.push([...F.terug(p), 1, 4.5, 1.6]);
      const voor = Math.max(0, ...wil.map((q) => (q[1] < c0 + 5 ? q[0] : 0)));
      // ---- the raised part; it reaches to the front of a shelter that stands ahead of the pole
      let top = (a, c) => H(...P(a, c)), W1 = 0, a0 = 0, a1 = 0; const stoep = stoep0;
      if (bay) { top = bay.top; W1 = bay.breed; }
      else if (e0 !== null && stoep >= .155 && rij.size > 6) {
        // the register gives the length; it is laid where the map really has pavement beside the kerb, as near as possible to the pole
        const lang = Math.max(7, clamp(e.hoog ?? Math.min(len, 18), 6, 40)), goed = (a) => { const q = lijn(a); return q !== null && vrij(a, q) >= .9; }; a1 = voor > .5 ? voor + 2.8 : 1; { let best = null; for (let s = 0; s <= 10; s++) { let k = 0; for (let a = a1 + s; a >= a1 + s - lang; a--) if (goed(a)) k++; if (!best || k - s * .3 > best.w) best = { s, w: k - s * .3 }; } a1 += best.s; } a0 = Math.min(a1 - lang, -6); while (a1 > 0 && !goed(a1)) a1 -= .5; while (a0 < -4 && !goed(a0)) a0 += .5; while (a1 > 0 && lijn(a1) === null) a1 -= .5; while (a0 < -4 && lijn(a0) === null) a0 += .5;
        const S1 = []; for (let a = a0; a <= a1 + .01; a += 1) S1.push(a); const w0 = S1.map((a) => vrij(a, lijn(a) ?? c0)), wm = mid(w0); W1 = Math.min(clamp(e.breed ?? 2.2, 1.5, 4), wm);
        if (W1 >= .9 && a1 - a0 >= 5) {
          const goot = S1.map((a) => H(...P(a, (lijn(a) ?? c0) - .55))), glad = goot.map((_, i) => { let s = 0, m = 0; for (let j = Math.max(0, i - 3); j <= Math.min(goot.length - 1, i + 3); j++) { s += goot[j]; m++; } return s / m; }), hr = (a) => { const t = clamp(a - a0, 0, glad.length - 1.001), i = Math.floor(t); return glad[i] + ((glad[i + 1] ?? glad[i]) - glad[i]) * (t - i); };
          const R = Math.min(e.helling ? 2.2 : 1.5, (a1 - a0) / 3), op = (a) => clamp(Math.min(a - a0, a1 - a) / R, 0, 1), breed = (a) => Math.min(W1, Math.max(.6, vrij(a, lijn(a) ?? c0)));
          const hoogte = (a, c) => { const q = P(a, c), g = H(...q), t = op(a), b = hr(a) + stoep; return Math.max(g + .015, g + .015 + (b - g - .015) * t); };
          { const b = bbox([P(a0, 0), P(a1, 0), P(a0, 5), P(a1, 5)]); n.verf += wis(ctx.chunks, b, (x, y) => { const [a, c] = F.terug([x, y]), q = lijn(a) ?? c0; return a > a0 - 1 && a < a1 + 1 && c > q - .5 && c < q + W1 + 1.5; }); }
          n.verhoogd++; const G = V.find((v) => inPoly(...P(a0 / 2, c0 + 1.1), v.g.p))?.g, laag = G?.c[1] ?? L.SLABS, kleur = G?.col ?? [150, 147, 141], N = Math.max(4, Math.round((a1 - a0) / 1.25)), rond = [], achter = [];
          for (let i = 0; i < N; i++) {
            const a = a0 + (a1 - a0) * i / N, b = a0 + (a1 - a0) * (i + 1) / N, ea = lijn(a) ?? c0, eb = lijn(b) ?? c0, wa = breed(a), wb = breed(b), M = ch(...P((a + b) / 2, ea + 1)), q = (s, c, dz = 0) => { const p = P(s, c); return [...p, hoogte(s, c) + dz]; };
            M.ground.poly([q(a, ea), q(a, ea + .3), q(b, eb + .3), q(b, eb)], L.CONCRETE, BETON); M.ground.poly([q(a, ea + .3), q(a, ea + wa), q(b, eb + wb), q(b, eb + .3)], laag, kleur);
            const va = P(a, ea), vb = P(b, eb), za = q(a, ea)[2], zb = q(b, eb)[2]; M.mesh.poly([[...vb, H(...P(b, eb - .3)) - .06], [...va, H(...P(a, ea - .3)) - .06], [...va, za], [...vb, zb]], [[0, 0], [1, 0], [1, .2], [0, .2]], L.CONCRETE, BETON.map((v) => v * .92), { shade: .85 }); // kerb face
            // behind it: a slope down to the pavement, or the back of the kerb where a cycle path, grass or a wall follows
            const pa = P(a, ea + wa), pb = P(b, eb + wb), ta = q(a, ea + wa)[2], tb = q(b, eb + wb)[2], ruim = kan(P((a + b) / 2, (ea + eb + wa + wb) / 2 + .7)); if (ruim) { const s = (t, c) => { const p = P(t, c); return [...p, H(...p) - .012]; }; M.ground.poly([[...pa, ta], s(a, ea + wa + .7), s(b, eb + wb + .7), [...pb, tb]], laag, kleur); } else M.mesh.poly([[...pa, H(...P(a, ea + wa + .15)) - .1], [...pb, H(...P(b, eb + wb + .15)) - .1], [...pb, tb], [...pa, ta]], [[0, 0], [1, 0], [1, .2], [0, .2]], L.CONCRETE, BETON, { shade: .85 });
            rond.push(va); achter.push(pa); if (i === N - 1) { rond.push(vb); achter.push(pb); }
          }
          F0.add([[[...rond, ...achter.reverse()]]], (x, y) => { const [a, c] = F.terug([x, y]); return hoogte(clamp(a, a0, a1), c); }, S.PAVEMENT);
          top = (a, c) => a < a0 || a > a1 || c < (lijn(a) ?? c0) || c > (lijn(a) ?? c0) + breed(a) ? H(...P(a, c)) : hoogte(a, c);
          if (e.rand) for (let a = a0 + .3; a < a1 - .3; a += .6) { const c = lijn(a) ?? c0, M = ch(...P(a, c + .15)).ground, q = (s, t) => { const p = P(s, t); return [...p, hoogte(s, t) + .006]; }; M.poly([q(a, c + .03), q(a, c + .29), q(a + .3, c + .29), q(a + .3, c + .03)], L.PLAIN, WIT); }
        } else { W1 = 0; geen(h, `raised kerb (free ${wm.toFixed(1)} m, length ${(a1 - a0).toFixed(1)} m)`); }
      } else if (stoep >= .155) geen(h, `raised kerb (${e0 === null ? 'no kerb found' : `straight for ${rij.size} m`})`);
      // ---- tactile tiles where the front door opens, and the guide line across the pavement
      if (e0 !== null && !bay && (e.noppen || e.lijn)) {
        const d = -1.6, c = lijn(d) ?? c0, diep = Math.min(vrij(d, c), 7), vlak = (a, b, u, v, col) => { const m = Math.max(1, Math.ceil((v - u) / .8)); for (let i = 0; i < m; i++) { const s = u + (v - u) * i / m, t = u + (v - u) * (i + 1) / m, q = (x, y) => { const p = P(x, y); return [...p, top(x, y) + .02]; }; ch(...P((a + b) / 2, (s + t) / 2)).ground.poly([q(a, s), q(a, t), q(b, t), q(b, s)], L.SLABS, col); } };
        if (diep > 1.3) { if (e.noppen) vlak(d - .6, d + .6, c + .45, c + 1.05, WIT); if (e.lijn && diep > 1.8) { vlak(d - .3, d + .3, c + (e.noppen ? 1.05 : .45), c + diep - .2, TEGEL); } }
      }
      // ---- the things that stand there
      const zet = (a, c) => { const p = P(a, c); return uit(p, top(a, c)); }, bezet = [], past = (a, c, ha, hc, gras) => { for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) { const p = P(a + ha * x, c + hc * y); if (!kan(p) && !(gras && (y === 1 || gras === 2) && (soort(p) === S.GREEN || soort(p) === S.YARD) && !opWeg(p))) return false; } return !bezet.some((q) => Math.abs(q[0] - a) < q[2] + ha + .15 && Math.abs(q[1] - c) < q[3] + hc + .15); }, neem = (a, c, ha, hc) => bezet.push([a, c, ha, hc]);
      const o = { i: [h.id], b: +F.b.toFixed(4) }; palen.push({ K, b: F.b, o });
      if (bay) { Object.assign(o, bay.data(uit)); (ch(...K).extra.haltes ??= []).push(o); continue; }
      let pa = 0, pc = c0 + .62; if (!kan(P(pa, pc))) { let best = null; for (let a = -3; a <= 2; a += .5) for (let c = c0 + .5; c < c0 + 3.2; c += .3) if (kan(P(a, c))) { const w = Math.abs(a) + Math.abs(c - pc) * 1.5; if (!best || w < best.w) best = { a, c, w }; } if (best) { pa = best.a; pc = best.c; } else if (!opWeg(P(0, pc)) && soort(P(0, pc))) n.berm++; else { pc = null; for (let c = c0 + .5; c < c0 + 5; c += .25) if (!opWeg(P(0, c)) && soort(P(0, c)) && soort(P(0, c)) !== S.CYCLE) { pc = c; break; } if (pc === null) { n.haltes--; geen(h, 'pole'); continue; } } } // in the verge when there is no pavement
      o.p = zet(pa, pc); neem(pa, pc, .1, .1); cirkel(P(pa, pc), .06, o.p[1], o.p[1] + 2.6);
      // shelters: measured ones move at most a little to stand free, others get the usual place
      if (!wil.length && e.abri) wil.push([-3.5, c0 + clamp(vrij(-3.5, c0) - .95, 1.8, 3.1), 0, 4.5, 1.6]);
      const bomen = props.filter((p) => p.t === PROP.TREE && Math.hypot(p.x - K[0], p.y - K[1]) < 45).map((p) => F.terug([p.x, p.y])), boom = (a, c, ha, hc) => bomen.some((q) => Math.abs(q[0] - a) < ha + .4 && Math.abs(q[1] - c) < hc + .4);
      for (const [a, c, echt, len, diep] of wil.slice(0, 3)) { const HL = len / 2, HD = diep / 2; let best = null; if (echt === 2) { const w = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => P(a + x * (HL - .2), c + y * (HD - .2))); if (w.every((p) => soort(p) && !opWeg(p))) best = { a, c, w: 0 }; }
        for (const gras of [1, 2]) if (!best) for (let da = 0; da <= 7; da += .5) for (const s of da ? [1, -1] : [1]) for (const dc of gras === 1 ? [0, .3, -.3, .6, -.6, 1, -1, 1.5] : [0, .5, 1, 1.5, 2, 2.5, 3, 4]) { const A1 = a + da * s, C1 = Math.max(c + dc, (lijn(A1) ?? c0) + HD + .75), w = da + Math.abs(dc) * 1.2; if (best && best.w <= w) continue; if (past(A1, C1, HL, HD, gras) && !boom(A1, C1, HL, HD)) best = { a: A1, c: C1, w }; } if (!best) { geen(h, 'shelter'); continue; }
        const q = zet(best.a, best.c), t = e.abri === 1 ? 1 : 2; (o.a ??= []).push([...q, t, +(len / 4.2).toFixed(3), +(diep / 1.56).toFixed(3)]); neem(best.a, best.c, HL, HD); n.abri++;
        { const X = HL + .35, Y = HD + .35, at4 = (x, y) => P(best.a + x, best.c + y); let g = 0; fillPoly(RASTER, [[at4(-X, -Y), at4(X, -Y), at4(X, Y), at4(-X, Y)]], (i) => { if (surf[i] === S.GREEN || surf[i] === S.YARD) { surf[i] = S.PAVEMENT; g++; } }); // a shelter in the verge stands on a slab of tiles
          if (g > 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const v = (x, y) => { const p = at4(x, y); return [...p, H(...p) + .015]; }, x0 = -X + i * X / 2, y0 = -Y + j * Y; ch(...at4(0, 0)).ground.poly([v(x0, y0), v(x0, y0 + Y), v(x0 + X / 2, y0 + Y), v(x0 + X / 2, y0)], L.SLABS, [158, 156, 150]); } } if (echt) n.gemeten++; const hk = (x, y) => P(best.a + x, best.c + y), lo = q[1] - .3, hi = q[1] + 2.4, muur = (p, r) => segs.push({ a: p, b: r, k: WALL.PROP, lo, hi }), D1 = HD * .86; muur(hk(-HL, D1), hk(HL, D1)); muur(hk(-HL * .94, D1), hk(-HL * .94, t === 2 ? -HD * .8 : -HD * .5)); muur(hk(HL * .94, D1), hk(HL * .94, -HD * .5)); }
      if (e.dris) { let q = null; const g = o.a ? wil[0][0] : -3.5; for (const a of [-1.9, -1.3, 1.2, g + 2.7, g - 2.7, -2.8, 2.2]) { const c = (lijn(a) ?? c0) + 1.55; if (past(a, c, .1, .1) && kan(P(a, c - 1))) { q = [a, c]; break; } } if (q) { o.d = zet(...q); neem(q[0], q[1], .12, .12); cirkel(P(...q), .08, o.d[1], o.d[1] + 3.6); n.display++; } else geen(h, 'display'); }
      const bij = (t, r) => props.some((p) => p.t === t && Math.hypot(p.x - K[0], p.y - K[1]) < r);
      if (e.bak && !bij(PROP.BIN, 14)) { for (const [a, c] of [[pa - .55, pc + .12], [pa - .8, pc + .4], [pa + .6, pc + .3], [pa - .9, pc]]) if (past(a, c, .2, .16)) { o.k = zet(a, c); neem(a, c, .2, .16); cirkel(P(a, c), .2, o.k[1], o.k[1] + 1.1); n.bak++; break; } }
      if (e.bank && !o.a && !bij(PROP.BENCH, 12)) { for (const a of [-2.8, -4, -5.5]) { const c = (lijn(a) ?? c0) + Math.max(1.7, Math.min(vrij(a, lijn(a) ?? c0) - .35, 2.8)); if (past(a, c, .95, .3)) { const p = P(a, c); props.push({ t: PROP.BENCH, x: p[0], y: p[1], rot: Math.atan2(-F.r[0], F.r[1]), size: 1.8, h: top(a, c) }); neem(a, c, .95, .3); n.bank++; break; } } }
      if (e.fiets && !bij(PROP.BIKE_RACK, 25)) { const ha = clamp(e.fiets / 2, 2, 8) * .35, hc = .95; let best = null; for (let a = -4; a > -26; a -= 1) for (let c = c0 + 2.2; c < c0 + 8; c += .4) if ((!best || c > best.c + .8) && past(a, c, ha, hc) && kan(P(a, c + hc + .2))) best = { a, c }; if (best) { const p = P(best.a, best.c); props.push({ t: PROP.BIKE_RACK, x: p[0], y: p[1], rot: Math.atan2(F.f[1], F.f[0]), size: ha * 2, h: top(best.a, best.c) }); neem(best.a, best.c, ha, hc); n.fiets++; } }
      (ch(...K).extra.haltes ??= []).push(o);
    }
    F0.hang(ctx.niv); return n;
  },
  ver(ctx) { // from far away: a roof, a back and the lit showcase; posts are too thin to see
    for (const r of ctx.chunks) for (const c of r) for (const h of c.extra.haltes ?? []) for (const [x, y, z, t, s = 1] of h.a ?? []) { const M = ctx.farAt(x, -z), rot = Math.PI / 2 - h.b, k = t === 2 ? [70, 84, 116] : [150, 154, 156], f = [Math.sin(h.b), Math.cos(h.b)], q = [Math.cos(h.b), -Math.sin(h.b)], p = (a, d) => [x + f[0] * a + q[0] * d, -z + f[1] * a + q[1] * d]; M.box(x, -z, y + 2.4, 2.1 * s, .8, .14, L.PLAIN, [176, 180, 182], { rot }); M.box(...p(0, .68), y + .2, 2 * s, .03, 2.1, L.PLAIN, k, { rot }); if (t === 2) M.box(...p(-1.95 * s, 0), y + .3, .12, .65, 2, L.PLAIN, [206, 208, 204], { rot }); }
    ST.ver(ctx);
  },
};
