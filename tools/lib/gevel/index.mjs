// The facade maker: gives every building a type, a block, a front side and a style, and lets the right TYPE FILE draw its walls.
//
// ADDING A TYPE (offices, halls, schools, shops, churches, farms): put one file per type in this folder, for instance kantoor.mjs. It is found by itself:
//   export default {
//     soorten: ['kantoor'],                 // the types it draws (list at the top of soort.mjs; the type of a building is b.g.soort)
//     past(b) { return b.area > 60; },      // optional: false = leave this one to the old general fronts (facade.mjs)
//     basis(b) { return { muur: ..., ... }; },   // optional: usual look per era, same fields as data/stijl/README.md with colours as [r, g, b] lists; the style files go over it
//     gevel(b, G) { ... },                  // draws the walls with the kit G (see kit.mjs)
//     dak(b, k, ctx) { ... },               // optional: draws the roof itself; otherwise daken() of dak.mjs draws the faces of the 3D model
//     opdak(b, k, ctx) { ... },             // optional: what stands on the roof (big buildings: opGroot() of groot.mjs); otherwise opDak() of dak.mjs
//     ver(b, k, { roof, far }) { ... },     // optional: the simple version seen from 110-260 m; otherwise verte() of verte.mjs (a row becomes one block)
//   };
// What you get:
//   b.g    facts: type, block, front side, sizes (top of soort.mjs); b.g.tijd = era 0..8 (catalogus.mjs); b.g.s = the resolved style; b.g.k = one colour chosen for everything:
//          { muur, muur2: [..], dak, kozijn, draai (null = same as kozijn), deur, garage, rand (eaves), goot, dorpel, hek, band }, all [r, g, b]
//   G      G.voor, G.achter, G.links, G.rechts: wall faces per side; G.vakken(side, z0, z1): free stretches; G.meld(w, ..) registers a front (needed for shops: it returns the shops of that front);
//          G.muren(zones) draws the walls round the holes at the end. Walls draw parts: w.raam(), w.deur(), w.vlak(), w.balk(), w.gat().
//   delen.mjs: indeling() spreads parts over a width, teken() draws a part (door, windows, bay, garage door, entrance, shop window ...); huis.mjs: zones() and vulling() for a second material.
//   balkon.mjs: balkons() draws balconies and galleries, metLoggia() turns the balcony door and the window beside it into a recess.
//   dak.mjs: dakranden(G) draws gutters, bargeboards and roof trim; flat.mjs is a good example of a building with many equal storeys.
//   functie.mjs: decides what a building without homes is (register use, map tags, size); groot.mjs: rows of bays, entrances, name boards, roof lights and air units of big buildings; klein.mjs: transformer houses, car parks.
//   b.g.druk: the building stands in a crowded 128 m block (chunk files must stay under 300 KiB): its back is drawn flat, with fewer triangles.
// Rules: every building is drawn twice, the first time G.nep is true: then only G.meld() counts and it must be called equally often and in the same order. Positions in metres, z = m NAP.
// Windows are whole units in one texture layer (R_..., R2_... in src/world/lagen-gevel.js). Offsets in front of a wall at least 2 cm, or it flickers in the distance.
// Look at the result with tools/stad/kijk.mjs and check a building with `node tools/stad/stijl.mjs x,z`.
import fs from 'node:fs';
import { ORIGIN, TILE } from '../../config.mjs';
import { rng, hash, inRing } from '../geo.mjs';
import { L } from '../../../src/world/format.js';
import { indelen, oorsprong, KLEIN, HUIS, FLAT } from './soort.mjs';
import { leesStijlen, regelsVoor, samen, kleur } from './stijlen.mjs';
import { basis, tijd } from './catalogus.mjs';
import { Gevel, maal } from './kit.mjs';
import { daken, opDak } from './dak.mjs';
import { gelijk, luifels, groendak } from './meten.mjs';
import { osm } from '../raw.mjs';
import { stand } from './stand.mjs';

/** Set by buildings.mjs; the first style() call works everything out (by then the addresses are known). */
export { stand };
const MAKERS = new Map(); for (const f of fs.readdirSync(new URL('./', import.meta.url)).sort()) if (f.endsWith('.mjs') && f !== 'index.mjs') { const m = (await import(new URL(f, import.meta.url).href)).default; if (m?.soorten) for (const s of m.soorten) MAKERS.set(s, m); }

// Crowded blocks of 128 m: there the backs leave out the parts that are hardest to see, so that a chunk file stays under 300 kB. Average triangles per kind of building, counted over ten tiles.
const GEWICHT = { rij: 265, tweekap: 330, vrijstaand: 345, 'boven-beneden': 345, portiek: 800, galerij: 2000, toren: 4000, schuur: 43, garage: 42, bijgebouw: 90, kantoor: 750, winkel: 500, school: 1000, zorg: 1100, kerk: 1100, trafo: 60 }, VOLBLOK = 24000;
const ZWAAR = { '0,0': '1_1 1_2 1_4 2_1 2_3 3_1', '0,1': '3_4' }; // blocks whose file was over 300 KiB after a bake (landmarks, quays and ground weigh more there than the estimate knows): tile, blocks
function drukte(bs) {
  const zwaar = new Set(ZWAAR[TILE.join()]?.split(' ')), som = new Map(), key = (b) => `${Math.floor((b.x + 512) / 128)}_${Math.floor((b.y + 512) / 128)}`; for (const b of bs) if (b.g) som.set(key(b), (som.get(key(b)) ?? 0) + (b.own ? 2500 : !maker(b) ? 450 : b.g.soort === 'appartementen' ? Math.max(300, Math.min(4000, b.area * 5)) : GEWICHT[b.g.soort] ?? 300));
  for (const b of bs) if (b.g) b.g.druk = som.get(key(b)) > VOLBLOK || zwaar.has(key(b));
}
export function voorbereiden() {
  if (stand.klaar === stand.bs || !stand.bs) return; stand.klaar = stand.bs; oorsprong(ORIGIN); stand.rd = [ORIGIN.x, ORIGIN.y]; const kerken = osm('landmarks').filter((e) => /church|chapel|cathedral/.test(e.tags?.building ?? '')).flatMap((e) => e.line ? [e.line] : e.rings ?? []); stand.bs.forEach((b, k) => { b.nr = k; b.church ??= b.area > 150 && kerken.some((r) => inRing(b.x, b.y, r)); });
  stand.blokken = indelen(stand.bs, stand.roof); gelijk(stand.blokken, stand.vul); luifels(stand.bs, stand.roof); for (const b of stand.bs) if (b.g.plat && groendak(b)) b.g.groen = true; const { regels, fouten } = leesStijlen(new URL('../../../data/stijl/', import.meta.url)); stand.regels = regels; stand.fouten = fouten;
  const l = [...stand.bs].sort((p, q) => KLEIN.has(p.g.soort) - KLEIN.has(q.g.soort)); for (const b of l) stijlVan(b, regels); drukte(stand.bs); // houses first: a shed takes the bricks of its house
}
/** Resolves the style of one building: catalogue, then the matching rules from general to specific, then one colour out of every list. */
export function stijlVan(b, regels = stand.regels) {
  const g = b.g, B = g.blok, m = MAKERS.get(g.soort); g.tijd = tijd(B.jaar); g.regels = regelsVoor(b, regels); const s = g.s = samen(m?.basis ? m.basis(b) : basis(b), ...g.regels.map((r) => r.stijl)), r = rng((B.cx?.kleur ?? B.seed) ^ 0x77a1), een = (l) => l?.length ? l[Math.floor(r() * l.length)] : (r(), null), ruis = (c, k) => { const d = (r() - .5) * 2 * k; return c && c.map((v) => Math.max(0, Math.min(255, v + d))); };
  const muur = ruis(een(s.muur?.kleur) ?? [126, 88, 72], 4), kozijn = een(s.kozijn) ?? [240, 237, 227], draai = een(s.draai), dak = een(s.dak?.kleur), garage0 = een(s.garage) ?? [216, 212, 200]; s.muur2 = s.muur2 && (Array.isArray(s.muur2) ? s.muur2 : [s.muur2]).filter(Boolean); const muur2 = (s.muur2 ?? []).map((e) => ruis(een(e.kleur) ?? [226, 222, 212], 3));
  const h = rng(hash(b.id) ^ 0x1b3f), garage = g.soort === 'garage' && s.garage?.length && (hash(b.id) >>> 5) % 20 > 10 ? s.garage[(hash(b.id) >>> 9) % s.garage.length] : garage0, D = s.deur?.length ? s.deur : [[60, 72, 66]], first = Math.floor(r() * D.length), deur = h() < .55 ? D[first] : D[Math.floor(h() * D.length)], DR = { wit: [238, 235, 225], donker: [58, 62, 66], zink: [150, 155, 158], hout: [116, 82, 54], beton: [186, 182, 170], steen: maal(muur, 1) }, rand = DR[s.dakrand] ?? kleur(s.dakrand) ?? [232, 229, 218];
  g.k = { muur, muur2, dak, kozijn, draai, deur, garage, rand, goot: s.dakrand === 'wit' ? (r() < .5 ? [226, 224, 216] : [150, 155, 158]) : rand, dorpel: g.tijd >= 6 ? [120, 118, 114] : maal(muur, .8), hek: s.balkon?.kleur ?? [74, 78, 82], band: [214, 200, 164], kapel: kleur(s.dakkapel?.kleur) ?? (kozijn[0] + kozijn[1] + kozijn[2] > 560 ? kozijn : [232, 230, 222]), kapelZij: g.tijd >= 7 || (B.seed & 3) === 0 ? [150, 155, 158] : [226, 224, 216], kapelLaag: g.tijd >= 7 || (B.seed & 3) === 0 ? L.LEAD : L.RABAT }; const er = (s.muur2 ?? []).findIndex((e) => e.plek.includes('erker')); void er; return s;
}
/** The type file for a building, or null when the old general fronts have to draw it (inner city before the war, described or landmark buildings, types without a file). */
export function maker(b) {
  const g = b.g; if (!g || b.own || b.spec) return null; const m = MAKERS.get(g.soort); if (!m || (m.past && !m.past(b))) return null; const binnen = /^010[124]/.test(g.buurtnr ?? ''); /* within the old walls */ const huis = HUIS.has(g.soort) || FLAT.has(g.soort) || g.soort === 'boven-beneden'; if (binnen && b.year < (huis ? 1919 : 1945) && (!KLEIN.has(g.soort) || (b.at?.b3_h_dak_50p ?? 0) - b.ground > 6)) return null; return m; // a tall one without an address of its own is part of a house or shop, not a shed; // houses of the thirties stand behind a front garden there; the old maker only draws a front along the pavement
}
/** Draws walls and roof of a building with its type file. */
export function bouw(m, b, k, ctx) { if (m.dak) m.dak(b, k, ctx); else daken(b, k, ctx); m.gevel(b, new Gevel(b, k, ctx)); (m.opdak ?? opDak)(b, k, ctx); }
