// Flats: walk-up blocks with stairwells, gallery flats, apartment blocks and towers. The front is a row of equal bays; every storey repeats.
import { L } from '../../../src/world/format.js';
import { lim, maal, VOL } from './kit.mjs';
import { indeling, teken } from './delen.mjs';
import { balkons, heeftLoggia, metLoggia } from './balkon.mjs';
import { zones, vulling } from './huis.mjs';
import { dakranden } from './dak.mjs';
import { stand } from './stand.mjs';

export default {
  soorten: ['portiek', 'galerij', 'appartementen', 'toren'],
  gevel(b, G) {
    const g = G.g, s = G.s, c = G.c, gr = G.grond('voor'), goot = b.ground + g.goot, n = Math.max(1, Math.round((goot - gr - .3) / (g.tijd <= 2 ? 3.2 : 2.88))), sh = (goot - gr - .3) / n, nt = g.nok - g.goot > 5 ? Math.max(n, Math.floor((g.nok - g.goot) / sh + n + .2)) : n, hoogte = (i) => gr + .1 + i * sh, lv = Array.from({ length: n + 1 }, (_, i) => hoogte(i)), tv = s.travee ?? 7, bk = s.balkon ?? {}; G.lv = lv; G.goot = goot;
    for (const kant of ['voor', 'achter', 'links', 'rechts']) {
      const voor = kant === 'voor', eind = kant === 'links' || kant === 'rechts'; if (!G[kant].length) continue; const br = Math.max(...G[kant].map((w) => w.U0 + w.W)) - Math.min(...G[kant].map((w) => w.U0));
      for (const w of G[kant]) if (w.onGround && w.W > 1.5) { const shops = G.meld(w, { base: gr, eave: Math.min(w.z1, goot), blind: !voor && !w.street }); if (!G.nep && (shops || (voor && w.W > 5))) winkels(G, w, shops, gr, sh); }
      const smal = eind && g.soort !== 'toren' && g.dp < 16 && br < 16; // the end wall of a slab: blank with one row of small windows
      for (let f = 0; f < nt; f++) { // a part that stands two storeys or more above the rest has homes too, a lift housing has not
        let delen = f === 0 ? (voor ? s.begane : s.achter ?? s.begane) : voor ? s.boven : s.achterboven ?? s.boven; if (!delen?.length) continue; if (f > 0 && (eind ? bk.soort === 'loggia' : heeftLoggia(s, voor))) delen = metLoggia(delen); const z = hoogte(f); if (f >= n && smal) continue; let V = G.vakken(kant, z + .4, z + Math.min(2.4, sh - .25), f < n ? 1.2 : 6); if (f === 0) V = V.flatMap((v) => { const q = v.w.winkel; if (!q) return [v]; return [[v.a, Math.min(v.b, q[0])], [Math.max(v.a, q[1]), v.b]].filter(([a, b]) => b - a > 1.2).map(([a, b]) => ({ ...v, a, b, U0: v.w.U0 + a, U1: v.w.U0 + b })); });
        for (const v of V) {
          const B = v.U1 - v.U0; if (smal) { if (f && B > 4 && s.zij !== 'blind') teken(G, v, { d: s.zij === 'raam' ? 'raam' : 'raam-klein', u0: B * .5 - .4, u1: B * .5 + .4 }, z, { max: z + sh - .3, t: 0, vlak: true }); continue; }
          const oud = g.tijd <= 1, hoger = oud ? lim(sh - .4 - 2.4, 0, .6) : 0, m = Math.max(1, Math.round(B / tv)), t = B / m; for (let i = 0; i < m; i++) { const om = s.spiegel && i % 2 === 1, plan = indeling(om ? [...delen].reverse() : delen, t, { rand: .5, tussen: .4, slank: oud && s.ramen === 'schuif' }), vv = { ...v, a: v.a + i * t }, ramen = []; for (const e of plan) { teken(G, vv, e, z, { max: z + sh - .22, spiegel: om, boven: f > 0, t: f < 1 || (oud && voor && f < 3) ? .1 : 0, achter: !voor, hoger, lager: hoger > .25 ? -.1 : 0 }); if (/raam|strook|trap/.test(e.d)) ramen.push(e); } vulling(G, vv, ramen, z, f === 0, sh, !voor, plan); if (f > 0 && !G.nep && !eind) balkons(G, i ? vv : { ...vv, B }, plan, z, t, voor, i); }
        }
      }
    }
    if (!G.nep && (s.extra ?? []).includes('betonband')) for (const w of G.alle) if (w.W > 3) for (let f = 1; f <= nt; f++) { const z = hoogte(f) - .14; if (w.top(w.W / 2) > z + .1 && (w.foot < z || w.foot < -900)) w.vlak(0, w.W, z - .1, z + .1, .02, L.PLAIN, [190, 186, 175]); }
    G.muren(zones(G, lv, goot)); dakranden(G); void maal; void bk; void c;
  },
};
/** Shops on the ground floor of a flat: as wide as the floor area of the shop addresses in the register (meeting rooms and practices look like homes); names only for the shops that OpenStreetMap knows. */
function winkels(G, w, lijst, gr, sh) {
  const g = G.g, zaak = g.adr.filter((a) => /winkel/.test(a[4]) && !/woon/.test(a[4])), m2 = zaak.reduce((a, r) => a + Math.min(1500, Math.max(35, +r[5] || 60)), 0), deel = m2 / Math.max(80, G.b.area * .85); if (!lijst && (!zaak.length || m2 < 40)) return;
  const n = Math.max(lijst?.length ?? 0, zaak.length ? Math.min(zaak.length, Math.floor(w.W / 4)) : 0, 1), B0 = deel > .6 ? w.W : lim(w.W * deel, Math.min(w.W, n * 5.5), w.W), p0 = w.P(0), us = zaak.map((a) => (a[6] - stand.rd[0] - p0[0]) * -w.ny + (a[7] - stand.rd[1] - p0[1]) * w.nx).filter((u) => u > -2 && u < w.W + 2).sort((p, q) => p - q), mid = us.length ? us[us.length >> 1] : w.W / 2, a0 = B0 > w.W - 4 ? 0 : lim(mid - B0 / 2, 0, w.W - B0), a1 = B0 > w.W - 4 ? w.W : a0 + B0, q = (a1 - a0) / n, h = Math.min(2.95, sh - .1); w.winkel = [a0, a1];
  for (let i = 0; i < n; i++) { const j = lijst ? Math.floor(i * lijst.length / n) : -1, p = lijst?.[j], eerste = p && (!i || Math.floor((i - 1) * lijst.length / n) !== j), a = a0 + i * q + .25, B = q - .5, k = Math.max(1, Math.round(B / 2)), col = p?.col ?? [[70, 74, 76], [214, 212, 204], [92, 74, 58], [58, 84, 74]][(i + G.seed) % 4]; for (let e = 0; e < k; e++) w.vlak(a + e * B / k, a + (e + 1) * B / k, gr, gr + h, .04, e === ((p?.h ?? i) % k) && k > 1 ? L.SHOP_DOOR : p?.cat === 'food' ? L.CAFE : L.SHOP, col); if (eerste) G.ctx.shopFront(p, w.P(a + B / 2), [-w.ny, w.nx], [w.nx, w.ny], B, gr, h + .1); }
}
