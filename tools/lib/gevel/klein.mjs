// Small technical buildings (transformer houses, pumping stations) and car parks with decks.
// Measured: outline and height. Seen on photos: brick transformer houses of the seventies with a concrete roof band and green steel doors; prefab stations. Invented: which colour each one has.
import { L } from '../../../src/world/format.js';
import { rng, hash, inRing, ringArea } from '../geo.mjs';
import { lim, maal, muurLaag } from './kit.mjs';
import { STEEN, uit, loot, K } from './catalogus.mjs';
import { dakranden, daken } from './dak.mjs';
import { ruimte, voet, kop, onder, reeks, ingang, adresplek, opGroot, verGroot } from './groot.mjs';

/** Parking bays on the top deck: two double rows of white lines along the longest side. */
function vakken(b, M) {
  if (!M.map) return; const g = b.g; for (const f of g.dakvlak ?? []) { if (!f.plat || Math.abs(ringArea(f.ring)) < 500) continue; const U = f.ring.map((p) => p[0] * g.u[0] + p[1] * g.u[1]), V = f.ring.map((p) => p[0] * g.voor[0] + p[1] * g.voor[1]), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V), v1 = Math.max(...V), lang = u1 - u0 > v1 - v0, a = lang ? g.u : g.voor, q = lang ? g.voor : g.u, [a0, a1, q0, q1] = lang ? [u0, u1, v0, v1] : [v0, v1, u0, u1], z = Math.max(...f.ring.map((p) => p[2])) + .03, X = (s, t) => [a[0] * s + q[0] * t, a[1] * s + q[1] * t], n = Math.max(1, Math.floor((q1 - q0) / 16)); let k = 0;
    for (let r = 0; r < n; r++) for (const kant of [-1, 1]) for (let s = a0 + 1.5; s < a1 - 1.5 && k < 260; s += 2.45) { const m = q0 + (r + .5) * (q1 - q0) / n + kant * 5.6, [x, y] = X(s, m); if (![[0, -2.3], [0, 2.3]].every(([i, j]) => inRing(...X(s + i, m + j), f.ring))) continue; k++; const P = [[s - .06, m - 2.3], [s + .06, m - 2.3], [s + .06, m + 2.3], [s - .06, m + 2.3]].map(([i, j]) => [...X(i, j), z]); M.poly((a[0] * q[1] - a[1] * q[0]) > 0 ? P : P.reverse(), [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, [214, 216, 210], {}); void x; void y; } }
}
export default {
  soorten: ['trafo', 'parkeer', 'molen'],
  basis(b) {
    const j = b.year, r = rng(hash(b.id) ^ 0x2f1), st = (...l) => ({ soort: 'baksteen', kleur: uit(r, l) }), O = { muur2: null, draai: null, extra: [], balkon: { soort: 'geen' }, luifel: 'geen', schoorsteen: false, ramen: 'strook', garage: null, overstek: .06, dakrand: 'beton' };
    if (b.g.soort === 'parkeer') return { ...O, muur: { soort: 'beton', kleur: j < 1995 ? K('#aaa596', '#b5b0a2') : K('#c4c3bc', '#b7b9b6') }, kozijn: K('#8d9193'), deur: K('#5f676b') };
    return { ...O, muur: j < 1960 ? st(STEEN.roodbruin, STEEN.rood) : j < 1992 && b.area > 9 ? st(STEEN.geel, STEEN.bruin, STEEN.zand) : loot(r, [[3, { soort: 'grindbeton', kleur: K('#8f8a7c', '#a39d8d') }], [2, { soort: 'pleister', kleur: K('#5a6e5c', '#8a8f86', '#6f7a70') }], [2, st(STEEN.bruin, STEEN.antraciet)]]), kozijn: K('#55705c'), deur: loot(r, [[4, K('#3f6650', '#466a54')], [1, K('#7a8084')], [1, K('#4a5a6c')]]), dak: { soort: j < 1960 ? 'pan' : 'bitumen' } };
  },
  dak: (b, k, ctx) => b.g.soort === 'molen' ? void 0 : daken(b, k, ctx),
  gevel(b, G) {
    if (b.g.soort === 'molen') return; const g = G.g, c = G.c, la = muurLaag(G.s.muur), gr0 = b.ground, kant0 = ['voor', 'rechts', 'achter', 'links']; for (const kant of kant0) for (const w of G[kant]) if (w.onGround && w.W > 1.5) G.meld(w, { base: gr0, eave: w.z1, blind: true }); if (G.nep) return;
    if (g.soort === 'trafo') { const W = G.alle.filter((w) => w.onGround && w.W > 1.2 && kop(w) - voet(G, w) > 1.2), D = [...W].sort((p, q) => (ruimte(G, q, q.W / 2, 5) - ruimte(G, p, p.W / 2, 5)) || q.W - p.W)[0]; for (const w of W) { const gr = voet(G, w), H = kop(w) - gr; if (w === D) { const B = Math.min(1.9, w.W - .3), h = Math.min(2.25, H - .2), m = w.W > 4.4 ? w.W * .32 : w.W / 2; w.vlak(m - B / 2, m + B / 2, gr + .03, gr + h, .04, L.TRAFODEUR, c.deur); if (w.W > 4.4) w.vlak(w.W * .74 - .5, w.W * .74 + .5, gr + .03, gr + h, .04, L.D_STRAK, c.deur); } else if (w.W > 2.2 && H > 1.8) w.vlak(w.W / 2 - .5, w.W / 2 + .5, gr + H - .95, gr + H - .4, .03, L.SHUTTER, maal(c.deur, 1)); } G.muren(() => [{ la, col: c.muur }]); dakranden(G); return; }
    // car park: parapets, dark open decks, columns
    const n = Math.max(1, Math.round((g.nok - 1) / 2.9)), sh = (g.nok - .1) / Math.max(1, n + (g.nok > n * 2.9 ? .35 : 0)); const plek = adresplek(G, G.voor.filter((w) => w.onGround && w.W > 4)); for (const w of G.alle) { if (w.W < 3 || !w.onGround) continue; const gr = voet(G, w), H = kop(w) - gr; const k = Math.max(1, Math.round(w.W / 7.5)); for (let i = 0; i <= k; i++) { const u = lim(i * w.W / k, .2, w.W - .2); w.stof(u - .19, u + .19, gr, gr + H - .3, .02, L.CONCRETE, maal(c.muur, .92)); } } if (plek) ingang(G, plek[0], lim(plek[1], 2, plek[0].W - 2), voet(G, plek[0]), { br: 3 });
    const bont = la === L.PANEEL && G.s.muur.kleur.length > 2, dicht = [L.DAMWAND, L.SANDWICH, L.SLATE].includes(la); if (bont) for (const w of G.alle) { const lo = Math.max(onder(w), gr0 + 2.6), hi = kop(w) - .25; if (w.W < .7 || hi - lo < 1.4 || w.lat) continue; const k = Math.max(1, Math.round(w.W / 2.2)), m = Math.max(1, Math.round((hi - lo) / 2)), h = (hi - lo) / m; for (let i = 0; i < k; i++) for (let j = 0; j < m; j++) if ((hash(`${i},${j},${w.U0 | 0}`) >>> 3) % 9) w.vlak(i * w.W / k + .04, (i + 1) * w.W / k - .04, lo + j * h, lo + (j + 1) * h - .06, .3, L.PLAIN, G.s.muur.kleur[Math.floor(rng(hash(`${i}/${j}/${w.kant}/${w.U0 | 0}`))() * G.s.muur.kleur.length)]); } // skin of loose panels in several colours
    if (dicht) for (const w of G.alle) { if (!w.onGround || w.W < 4) continue; const m = Math.max(1, Math.round(w.W / 2.3)), lo = gr0 + 3.4; for (let j = 0; lo + j * 2.8 + 1.5 < kop(w); j++) for (let i = 0; i < m; i++) { const u = (i + (j & 1 ? .75 : .25)) * w.W / m, z = lo + j * 2.8; if ((hash(`${i}|${j}|${w.kant}`) >>> 4) % 5) w.vlak(u - .09, u + .09, z, z + 1.35, .06, L.PLAIN, [196, 204, 208]); } } // narrow slits, staggered per deck (seen on the garage at the Henri Dunantstraat)
    if (bont || dicht) { G.muren((w) => !w || dicht ? [{ z: gr0 + 2.7, la: L.PLAIN, col: [58, 60, 62] }, { la: dicht ? la : L.PLAIN, col: dicht ? c.muur : [72, 76, 78] }] : [{ la: L.PLAIN, col: [72, 76, 78] }]); dakranden(G); return; } // a closed skin hides the decks
    G.muren((w) => { if (!w) return [{ la, col: c.muur }]; const z = []; for (let i = 0; i <= n; i++) { const v = gr0 + i * sh; z.push({ z: v + (i ? 1.05 : .4), la, col: c.muur }, { z: v + sh - .25, la: L.PLAIN, col: [54, 56, 58] }); } z.push({ la, col: c.muur }); return z; }); dakranden(G); void reeks;
  },
  opdak: (b, k, ctx) => { if (b.g.soort !== 'parkeer') return; opGroot(b, k, ctx, { licht: false }); vakken(b, ctx.mesh); },
  ver: (b, k, o) => b.g.soort === 'molen' ? void 0 : verGroot(b, k, o, (f, W, h) => b.g.soort === 'parkeer' ? { la: L.V_KANTOOR, b: 7.5, h: 2.9 } : null, muurLaag(b.g.s.muur) === L.STEEN ? L.BRICK : L.PLASTER),
};
