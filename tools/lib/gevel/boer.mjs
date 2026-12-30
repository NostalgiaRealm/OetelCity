// Farms of the Meierij: long farmhouses with living rooms and stable under one roof, barns and sheds, greenhouses.
// Measured: volumes, roof shapes, heights, address. Seen on photos: farms at Den Dungen, Empel, Vlijmen, Rosmalen. Invented per building: which end is the house, colours of doors and shutters, thatch or tiles.
import { L } from '../../../src/world/format.js';
import { rng, hash } from '../geo.mjs';
import { lim, maal, muurLaag } from './kit.mjs';
import { STEEN, uit, loot, K } from './catalogus.mjs';
import { raamLaag } from './delen.mjs';
import { dakranden, opDak } from './dak.mjs';
import { PLAAT } from './hal.mjs';
import { ruimte, reeks, voet, kop, adresplek, roldeur, loopdeur, opGroot, verGroot } from './groot.mjs';

const LUIK = K('#3d5a45', '#2f4f3c', '#4a5f7a', '#6a3a30', '#3f4447'), WIT = K('#efece1', '#e8e4d7');
export default {
  soorten: ['boerderij', 'stal', 'kas'],
  basis(b) {
    const g = b.g, j = b.year, r = rng(g.blok.seed ^ 0x31b7), st = (...l) => ({ soort: 'baksteen', kleur: uit(r, l) }), O = { muur2: null, draai: null, extra: [], balkon: { soort: 'geen' }, luifel: 'geen', garage: K('#4a5f4e', '#5a4a3a', '#6b7072'), era: j < 1945 ? 0 : j < 1975 ? 1 : 2 };
    if (g.soort === 'kas') return { ...O, muur: { soort: 'pleister', kleur: K('#b9c2c2') }, kozijn: K('#d8dcda'), deur: K('#c9cecc'), dak: { soort: 'glas' }, dakrand: 'zink', overstek: 0, schoorsteen: false, ramen: 'strook' };
    if (g.soort === 'stal') return { ...O, muur: O.era === 0 ? st(STEEN.roodbruin, STEEN.rood) : O.era === 1 ? st(STEEN.bruin, STEEN.roodbruin, STEEN.grijs) : loot(r, [[3, { soort: 'damwand', kleur: uit(r, [PLAAT.groen, PLAAT.lg, PLAAT.dg, PLAAT.creme]) }], [2, st(STEEN.bruin, STEEN.rood)], [2, { soort: 'schroot', kleur: K('#5a4a3a', '#4c5a4c', '#6d655a') }]]), kozijn: K('#8b908c', '#dcd9cd'), deur: K('#4a5f4e', '#5a4636', '#6b7072', '#3f5a72'), dak: { soort: O.era === 0 ? 'pan' : 'golfplaat' }, dakrand: O.era === 0 ? 'hout' : 'zink', overstek: .25, schoorsteen: false, ramen: 'strook' };
    return { ...O, muur: st(STEEN.roodbruin, STEEN.rood, STEEN.bruin), kozijn: WIT, deur: LUIK, garage: LUIK, dak: { soort: g.nok - g.goot > 4 && r() < .5 ? 'riet' : 'pan' }, dakrand: 'wit', overstek: .3, schoorsteen: true, ramen: 'roeden' };
  },
  gevel(b, G) {
    const g = G.g, s = G.s, c = G.c, la = muurLaag(s.muur), gr0 = b.ground, r = rng(hash(b.id) ^ 0x91), kant0 = ['voor', 'rechts', 'achter', 'links']; for (const kant of kant0) for (const w of G[kant]) if (w.onGround && w.W > 1.5) G.meld(w, { base: gr0, eave: w.z1, blind: g.soort !== 'boerderij' || (kant !== 'voor' && !w.street) }); if (G.nep) return;
    if (g.soort === 'kas') { G.muren((w) => w && w.onGround ? [{ z: gr0 + .5, la: L.CONCRETE, col: [170, 168, 160] }, { la: L.KASGLAS, col: [255, 255, 255] }] : [{ la: L.KASGLAS, col: [255, 255, 255] }]); const w = [...G.links, ...G.rechts, ...G.voor].filter((w) => w.onGround && w.W > 4)[0]; if (w) w.vlak(w.W / 2 - 1.3, w.W / 2 + 1.3, voet(G, w), voet(G, w) + Math.min(2.6, kop(w) - voet(G, w) - .1), .04, L.K_GLAS, [206, 212, 210]); return; }
    const W = G.alle.filter((w) => w.onGround && w.W > 1.8 && kop(w) - voet(G, w) > 1.7);
    if (g.soort === 'stal') {
      const kops = W.filter((w) => w.z1 - gr0 > g.goot + 1 || w.kant === 'links' || w.kant === 'rechts'), deurW = kops.sort((p, q) => (ruimte(G, q, q.W / 2, 9) - ruimte(G, p, p.W / 2, 9)) || q.W - p.W)[0]; for (const w of W) { const gr = voet(G, w), H = kop(w) - gr, m = w.W / 2; if (w === deurW && w.W > 4) { const h = Math.min(3.9, w.top(m) - gr - .4), B = Math.min(4.2, w.W - 1.4); if (h > 2.1) { if ((s.era ?? 1) === 2) roldeur(G, w, m, gr, B, h, c.garage); else { w.vlak(m - B / 2 - .1, m + B / 2 + .1, gr, gr + h + .1, .03, L.PLAIN, [96, 92, 84]); w.vlak(m - B / 2, m + B / 2, gr, gr + h, .055, L.STALDEUR, c.deur); } if (w.W > 9) for (const e of [-1, 1]) w.vlak(m + e * (B / 2 + 2) - .6, m + e * (B / 2 + 2) + .6, gr + 1.1, gr + 1.9, .03, L.K_RAAM2, c.kozijn); } continue; }
        if (H < 2.2) continue; const n = Math.max(1, Math.round(w.W / 4.4)), q = w.W / n; if ((s.era ?? 1) === 2 && w.W > 12) { w.stof(.5, w.W - .5, gr + H * .45, gr + H - .35, .025, L.PLAIN, [96, 108, 100]); continue; } for (let i = 0; i < n; i++) (i * 3 + (G.seed >>> 5)) % 7 === 3 ? loopdeur(G, w, (i + .5) * q, gr, c.deur) : w.vlak((i + .5) * q - .55, (i + .5) * q + .55, gr + H - 1.05, gr + H - .4, .03, L.K_RAAM2, c.kozijn); } // open side with wind netting on modern stables
      const steen = la === L.STEEN || la === L.STEEN_L || la === L.STEEN_D; G.muren((w) => !steen && w && w.onGround ? [{ z: gr0 + 1.1, la: L.CONCRETE, col: [166, 162, 152] }, { la, col: c.muur }] : [{ la, col: c.muur }]); dakranden(G); return;
    }
    // ---- farmhouse: rooms on one end, stable on the other
    const plek = adresplek(G, G.voor.filter((w) => W.includes(w))), F = plek?.[0] ?? G.voor.filter((w) => W.includes(w)).sort((p, q) => q.W - p.W)[0], links = plek ? plek[1] < plek[0].W / 2 : r() < .5, luik = uit(r, LUIK), woon = .55;
    for (const w of W) { const gr = voet(G, w), H = kop(w) - gr, lang = w.W > 9, deel = lang ? (links === (w.kant === 'voor') ? [0, w.W * woon] : [w.W * (1 - woon), w.W]) : [0, w.W], n = Math.max(1, Math.round((deel[1] - deel[0]) / 2.5)), q = (deel[1] - deel[0]) / n, dn = w === F ? Math.floor(n / 2) : -1, zb = Math.min(gr + 2.35, gr + H - .25);
      for (let i = 0; i < n; i++) { const u = deel[0] + (i + .5) * q; if (i === dn) { if (H > 2.35) w.deur(u - .52, u + .52, gr + .05, Math.min(gr + 2.5, gr + H - .15), { la: L.D_PLANK, c: c.deur, kozijn: c.kozijn, muur: c.muur }); continue; } if (zb - gr < 1.5 || (w.kant === 'achter' && i % 2)) continue; const bw = Math.min(1.1, q - 1.3); if (bw < .6) continue; const R = raamLaag(G, 'raam', bw, zb - gr - .8); w.raam(u - bw / 2, u + bw / 2, gr + .8, zb, { ...R, t: .09, muur: c.muur, dorpel: c.dorpel }); if (w.kant !== 'achter' && q > bw + 1.1) for (const e of [-1, 1]) w.vlak(u + e * (bw / 2 + .27) - .24, u + e * (bw / 2 + .27) + .24, gr + .8, zb, .04, L.SHUTTER, luik); }
      if (lang) { const a = deel[0] > 0 ? 0 : deel[1], e = a + w.W * (1 - woon), k = Math.max(1, Math.round((e - a) / 4)), p = (e - a) / k; for (let i = 0; i < k; i++) { const u = a + (i + .5) * p, h = Math.min(2.9, H - .15); if (p > 3 && h > 1.9 && i % 2 === 0) { w.vlak(u - 1.45, u + 1.45, gr, gr + h, .04, L.STALDEUR, c.garage); } else w.vlak(u - .4, u + .4, gr + H - .95, gr + H - .4, .03, L.K_RAAM2, c.kozijn); } }
      else { const zt = w.top(w.W / 2) - gr; if (zt > 5) { const bw = .95, R = raamLaag(G, 'raam', bw, 1.3); w.raam(w.W / 2 - bw / 2, w.W / 2 + bw / 2, gr + 3.3, gr + 4.6, { ...R, t: .09, muur: c.muur, dorpel: c.dorpel }); } } }
    G.muren((w) => w && w.onGround ? [{ z: gr0 + .45, la: L.PLASTER, col: [70, 70, 68] }, { la, col: c.muur }] : [{ la, col: c.muur }]); dakranden(G); // tarred plinth
  },
  opdak: (b, k, ctx) => b.g.soort === 'boerderij' ? opDak(b, k, ctx) : b.g.soort === 'stal' ? opGroot(b, k, ctx, { licht: false, units: false }) : void 0,
  ver: (b, k, o) => verGroot(b, k, o, () => null, b.g.soort === 'kas' ? L.KASGLAS : muurLaag(b.g.s.muur) === L.STEEN ? L.BRICK : muurLaag(b.g.s.muur)),
};
void lim; void maal; void reeks;
