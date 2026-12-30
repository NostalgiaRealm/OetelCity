// Garages, sheds and other side buildings: one door, sometimes a small window, a flat or sloping roof with a trim.
import { L } from '../../../src/world/format.js';
import { lim, muurLaag } from './kit.mjs';
import { indeling, teken } from './delen.mjs';
import { dakranden } from './dak.mjs';

export default {
  soorten: ['garage', 'schuur', 'bijgebouw'],
  gevel(b, G) {
    const g = G.g, s = G.s, c = G.c, w = [...G.voor].filter((w) => w.onGround && !w.blind).sort((p, q) => q.W - p.W)[0], gr = w ? G.grond('voor') : b.ground;
    if (w) { G.meld(w, { base: gr, eave: w.z1, blind: true }); const h = Math.min(w.top(.3), w.top(w.W - .3)) - gr; if (h > 1.75 && w.W > 1) { const n = g.soort === 'garage' ? Math.max(1, Math.round(w.W / 3)) : 1, m = w.W / n; for (let i = 0; i < n; i++) for (const e of indeling(g.soort === 'garage' ? ['garage'] : s.begane, m, { rand: .3, tussen: .3 })) { const deel = e.d === 'deur' ? 'berging' : e.d === 'garage' && m > 4.6 && n === 1 ? 'garage-dubbel' : e.d; teken(G, { w, a: i * m }, { ...e, d: deel, ...(deel === 'garage-dubbel' && { u0: .4, u1: m - .4 }) }, gr, { max: gr + lim(h - .22, 1.6, 2.3), t: .06, vlak: true }); } } }
    const z = { la: muurLaag(s.muur), col: c.muur }; G.muren(() => [z]); dakranden(G); void L;
  },
};
