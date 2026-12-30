// Churches of the last hundred years that nobody models one by one: brick, tall narrow windows, a cross, louvres in the tower. The volumes (also the tower) come from the 3D model.
// Measured: shape and heights. Seen on photos: Wederkomstkerk, San Salvator, Heilig Hartkerk. Invented per building: window shapes and coloured glass.
import { L } from '../../../src/world/format.js';
import { rng, hash } from '../geo.mjs';
import { at } from '../ground.mjs';
import { lim, maal, muurLaag } from './kit.mjs';
import { STEEN, uit, loot, K } from './catalogus.mjs';
import { dakranden } from './dak.mjs';
import { onder, voet, kop, adresplek, opGroot, verGroot } from './groot.mjs';

export default {
  soorten: ['kerk'],
  basis(b) {
    const j = b.year, r = rng(b.g.blok.seed ^ 0x6c33), t = j < 1935 ? 0 : j < 1960 ? 1 : 2; return { muur: { soort: 'baksteen', kleur: t === 0 ? STEEN.roodbruin : t === 1 ? uit(r, [STEEN.bruin, STEEN.rood, STEEN.geel]) : uit(r, [STEEN.bruin, STEEN.wit, STEEN.grijs, STEEN.zand]) }, muur2: null, kozijn: K('#6f6a60', '#8d8a80', '#55585a'), draai: null, deur: K('#7a2f28', '#5b3f2c', '#4a3527'), garage: null, dak: { soort: t === 2 ? 'zink' : loot(r, [[3, 'lei'], [2, 'pan']]) }, dakrand: t === 2 ? 'zink' : 'beton', overstek: .15, schoorsteen: false, extra: [], ramen: 'staand', balkon: { soort: 'geen' }, luifel: 'geen', era: t };
  },
  gevel(b, G) {
    const g = G.g, s = G.s, c = G.c, t = s.era ?? 1, gr0 = b.ground, la = muurLaag(s.muur), kant0 = ['voor', 'rechts', 'achter', 'links']; for (const kant of kant0) for (const w of G[kant]) if (w.onGround && w.W > 1.5) G.meld(w, { base: gr0, eave: w.z1, blind: true }); if (G.nep) return;
    const F = G.voor.filter((w) => w.onGround && w.W > 3), plek = adresplek(G, F), dw = plek?.[0] ?? F.sort((p, q) => q.W * q.z1 - p.W * p.z1)[0], top = Math.max(...b.f22.filter((f) => f.roof).flatMap((f) => f.rings[0].map((p) => p[2])));
    for (const w of G.alle) {
      const van = w.onGround ? voet(G, w) : onder(w), H = kop(w) - van, W = w.W; if (H < 2.2 || W < 1.8) continue; const toren = w.z1 > top - 4 && W < 9 && w.z1 - gr0 > 13, D = w === dw ? lim(plek ? plek[1] : W / 2, 1.4, Math.max(1.4, W - 1.4)) : null;
      if (toren) { // belfry opening with an arch, a clock below it, a slit window
        const bw = Math.min(1.5, W * .3), zt = w.z1 - .7, D0 = [58, 54, 48]; w.raam(W / 2 - bw / 2, W / 2 + bw / 2, zt - 2.9, zt, { la: L.SHUTTER, c: D0, t: .3, muur: c.muur, dorpel: null }); if (t === 1) w.boog(W / 2 - bw / 2, W / 2 + bw / 2, zt, la, c.muur, 3); if (W > 3.2 && zt - 5.6 > van + 6) w.vlak(W / 2 - .95, W / 2 + .95, zt - 5.6, zt - 3.7, .05, L.CLOCK, [255, 255, 255], { sch: 1 }); if (W > 4 && H > 14) w.vlak(W / 2 - .3, W / 2 + .3, van + H * .35, van + H * .35 + 1.5, .03, L.KERK_R, c.kozijn); }
      if (D !== null) { // portal
        const h = Math.min(3.1, H - .6), diep = t === 1 && W > 9 && H > 6, u0 = D - 1.05, d = diep ? .5 : .055; if (diep) { w.balk(D - 2.6, D + 2.6, van - .3, van + 5.6, 0, .45, la, c.muur, { onder: false, cb: maal(c.muur, .92) }); w.vlak(D - 1.5, D + 1.5, van, van + 4.9, .47, L.PLAIN, maal(c.muur, .62)); } else w.vlak(D - 1.25, D + 1.25, van, van + h + .2, .03, L.PLAIN, [176, 168, 150]); w.vlak(u0, D, van, van + h, d, L.D_PLANK, c.deur); w.vlak(D, D + 1.05, van, van + h, d, L.D_PLANK, c.deur); w.balk(D - 1.6, D + 1.6, van - .4, van + .04, 0, diep ? 1.2 : .8, L.CONCRETE, [160, 156, 146], { onder: false });
        const nok = Math.max(w.top(W / 2), kop(w)) - van; if (nok > 9.5 && !toren && W > 6) { const z = van + Math.max(diep ? 6.4 : 4.6, nok * .4), q = Math.min(3, W * .24), hz = Math.min(nok * .3, 5), m = Math.abs(D - W / 2) < 3 ? D : W / 2; if (z + hz < w.top(m) - .8) { if (t === 2) for (const u of [-1.1, 0, 1.1]) w.raam(m + u - .35, m + u + .35, z, z + hz, { la: L.KERK_R, c: c.kozijn, t: .15, muur: c.muur, dorpel: null }); else { w.raam(m - q / 2, m + q / 2, z, z + hz, { la: t ? L.KERK_R : L.GOTHIC, c: t ? c.kozijn : [255, 255, 255], t: .2, muur: c.muur, dorpel: [150, 144, 134] }); if (t) w.boog(m - q / 2, m + q / 2, z + hz, la, c.muur); } } } }
      if (toren || W < 3) continue; const laag = t === 1 && H < 7.5, n = Math.max(1, Math.round(W / (laag ? 5.4 : t === 2 ? 3.4 : 4.6))), q = W / n, bw = laag ? .95 : t === 2 ? .8 : Math.min(1.5, q * .36), z0 = van + (laag ? Math.max(1.5, H * .42) : H > 6 ? 2 + (H - 6) * .1 : 1.1), z1 = laag ? z0 + Math.min(1.3, H * .3) : Math.min(van + H * .86, z0 + (t === 2 ? 5 : bw * 3.2), kop(w) - .5); if (z1 - z0 < .6) continue;
      for (let i = 0; i < n; i++) { const u = (i + .5) * q; if (D !== null && Math.abs(u - D) < 3.2) continue; w.raam(u - bw / 2, u + bw / 2, z0, z1, { la: t === 0 && z1 - z0 > 2 ? L.GOTHIC : L.KERK_R, c: t === 0 ? [255, 255, 255] : c.kozijn, t: .16, muur: c.muur, dorpel: maal(c.muur, .8) }); if (t === 1 && z1 - z0 > 1.8) w.boog(u - bw / 2, u + bw / 2, z1, la, c.muur, 3); if (t === 0 && i && H > 5) w.balk(i * q - .3, i * q + .3, van - .3, van + H * .74, 0, .5, L.STEEN, c.muur, { onder: false, cb: maal(c.muur, .9) }); }
    }
    G.muren(() => [{ la, col: c.muur }]); dakranden(G);
  },
  opdak(b, k, ctx) {
    opGroot(b, k, ctx, { licht: false, units: false }); const M = ctx.mesh; if (!M.map) return; let hoog = null; for (const f of b.f22) if (f.roof) for (const p of f.rings[0]) if (!hoog || p[2] > hoog[2]) hoog = p; if (!hoog) return;
    const vl = b.f22.filter((f) => f.roof && f.rings[0].some((p) => p[2] > hoog[2] - .4)).flatMap((f) => f.rings[0].filter((p) => p[2] > hoog[2] - .4)), x = vl.reduce((a, p) => a + p[0], 0) / vl.length, y = vl.reduce((a, p) => a + p[1], 0) / vl.length, o = at(x, y), rot = Math.atan2(b.g.u[1], b.g.u[0]); if (o < 0 || ctx.roof.id[o] !== k) return; const z = Math.max(hoog[2] - .3, ctx.roof.h[o]); M.box(x, y, z, .07, .07, 2.6, L.PLAIN, [70, 72, 74], { rot }); M.box(x, y, z + 1.65, .62, .07, .14, L.PLAIN, [70, 72, 74], { rot }); void hash;
  },
  ver: (b, k, o) => verGroot(b, k, o, () => null, L.BRICK),
};
