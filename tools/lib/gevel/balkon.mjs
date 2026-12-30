// Balconies, galleries and loggias, for flats and for houses.
import { L } from '../../../src/world/format.js';
import { lim, VOL } from './kit.mjs';
import { hekje } from './delen.mjs';

/** Does this side have the loggias of the style? voor: true for the front. */
export const heeftLoggia = (s, voor) => { const b = s.balkon ?? {}, p = b.plek ?? 'beide'; return b.soort === 'loggia' && (p === 'beide' || (p === 'voor') === voor); };
/** The door to the balcony and the wide window beside it become one recess in the wall. */
export function metLoggia(l) { const i = l.findIndex((d) => /balkondeur|schuifpui|tuindeur/.test(d)); if (i < 0 || l.includes('loggia')) return l; const q = [...l]; q[i] = 'loggia'; const j = q[i + 1] === 'raam-breed' ? i + 1 : q[i - 1] === 'raam-breed' ? i - 1 : -1; if (j >= 0) q.splice(j, 1); return q; }
/** Balconies and galleries of one bay (a flat) or one stretch of wall (a house) on one storey. v: { w, a, B }, t: width of the bay, i: number of the bay. */
export function balkons(G, v, plan, z, t, voor, i) {
  const b = G.s.balkon ?? {}, w = v.w, c = b.kleur ?? [214, 212, 204], galerij = b.soort === 'galerij' && voor, plek = b.plek ?? 'achter'; if (!b.soort || /geen|frans|loggia/.test(b.soort)) return; if (!galerij && plek !== 'beide' && (plek === 'voor') !== voor) return;
  let u0, u1, d = 1.35; if (galerij || b.soort === 'doorlopend' || (b.soort === 'galerij' && !voor)) { if (i) return; u0 = v.a; u1 = v.a + v.B; } /* one piece over the whole width */ else { const k = plan.filter((e) => /balkondeur|schuifpui|tuindeur/.test(e.d)); if (!k.length) return; for (const e of k) { const m = (e.u0 + e.u1) / 2, h = 1.65; balkon(G, w, v.a + lim(m - h, .1, t - .4), v.a + lim(m + h, .4, t - .1), z, 1.45, b, c, true); } return; }
  balkon(G, w, u0, u1, z, d, b, c, false);
}
function balkon(G, w, u0, u1, z, d, b, c, los) {
  const G1 = [198, 194, 184], hoog = z - G.grond0 > 6.5; if (hoog && (b.hek ?? 'spijlen') !== 'spijlen') { const k = b.hek === 'glas' ? [150, 172, 178] : b.hek === 'steen' ? G.c.muur : c, la = b.hek === 'steen' ? L.STEEN : b.hek === 'beton' ? L.CONCRETE : b.hek === 'glas' ? L.PLAIN : L.PANEEL, m = Math.max(1, Math.round((u1 - u0) / 1.2)); w.balk(u0, u1, z - .2, z - .02, 0, d, L.PLAIN, G1, { zij: false, boven: false }); w.balk(u0, u1, z - .02, z + 1.02, 0, d, la, k, { zij: true, onder: false, boven: false, cb: k, ...(la === L.PANEEL && { uv: [[0, 0], [m, 0], [m, 1], [0, 1]] }) }); return; } /* the light edge of the floor and a closed railing */ w.balk(u0, u1, z - .2, z - .02, 0, d, L.PLAIN, G1, { zij: los, boven: !hoog }); /* high up nobody sees the floor or the inside of the railing */ const h = b.hek ?? 'spijlen', z1 = z + 1.02; if (h === 'spijlen') { hekje(G, w, u0 + .05, u1 - .05, z - .02, z1, d - .04, c); if (los) for (const u of [u0 + .03, u1 - .03]) G.poly([w.p(u, z1 - .06, 0), w.p(u, z1 - .06, d - .04), w.p(u, z1, d - .04), w.p(u, z1, 0)], VOL, L.PLAIN, c, { two: true }); return; }
  const la = h === 'glas' ? L.PLAIN : h === 'beton' ? L.CONCRETE : h === 'steen' ? L.STEEN : L.PANEEL, kl = h === 'glas' ? [150, 172, 178] : h === 'steen' ? G.c.muur : c; w.balk(u0, u1, z - .02, z1, d - .07, d, la, kl, { zij: false, onder: false, boven: !hoog, ...(la === L.PANEEL && { uv: [[0, 0], [Math.max(1, Math.round((u1 - u0) / 1.2)), 0], [Math.max(1, Math.round((u1 - u0) / 1.2)), 1], [0, 1]] }) }); if (!hoog) G.poly([w.p(u1, z, d - .07), w.p(u0, z, d - .07), w.p(u0, z1, d - .07), w.p(u1, z1, d - .07)], VOL, L.PLAIN, kl, { shade: .75 });
  if (los) for (const [u, k] of [[u0, 1], [u1, 0]]) { const q = [w.p(u, z, 0), w.p(u, z, d), w.p(u, z1, d), w.p(u, z1, 0)]; G.poly(k ? q : [...q].reverse(), VOL, L.PLAIN, kl, { shade: .86 }); }
}
