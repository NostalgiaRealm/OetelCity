// The railway in the bake: tracks, platforms, overhead line, signals, crossings, fences. The work is done in tools/lib/spoor/.
import { openSpoor } from '../ov/spoor-route.mjs';
import { Veld } from '../lib/spoor/veld.mjs';
import { Baan, grondSpoor } from '../lib/spoor/baan.mjs';
import { Perrons } from '../lib/spoor/perron.mjs';
import { Bovenleiding } from '../lib/spoor/bovenleiding.mjs';
import { Seinen } from '../lib/spoor/seinen.mjs';
import { Overwegen } from '../lib/spoor/overweg.mjs';
import { Hekken } from '../lib/spoor/hek.mjs';
import fs from 'node:fs';
import { Omgeving } from '../lib/spoor/station.mjs';
import { Vloeren } from '../lib/spoor/vloer.mjs';
import { prorail } from '../lib/spoor/bron.mjs';

const G = await openSpoor(), OUD = JSON.parse(fs.readFileSync(new URL('../lib/spoor/oud.json', import.meta.url))); let V = null, B = null, P = null, D = null, K = null, O = null, F = null;
const lokaal = (o, OFF) => [o.point[0] - OFF.x, o.point[1] - OFF.y];
export default {
  naam: 'spoor', volgorde: 20,
  grond(ctx) { V = new Veld(G, ctx.OFF, ctx.HALF, 80, OUD); if (!V.E.length) return 'no track here'; const bed = grondSpoor(ctx, V); P = new Perrons(ctx, V); K = new Hekken(ctx, V); F = new Vloeren(ctx); O = new Omgeving(ctx, F); return { bed, perrons: P.grond(), trappen: O.grond() }; },
  bouw(ctx) {
    if (!V?.E.length) return; B = new Baan(ctx, V); for (const e of [...V.E, ...V.oud]) B.spoor(e); B.schouders(F);
    for (const o of prorail('Geleidingssysteem_21')) { if (!o.point) continue; const [x, y] = lokaal(o, ctx.OFF); if (!ctx.inside([x, y])) continue; const q = V.bij(x, y, 4)[0]; if (!q) continue; const eind = q.s > q.e.L / 2 ? 1 : -1, az = Math.atan2(q.p.dx * eind, q.p.dy * eind); B.stootjuk(x, y, q.p.h, az); B.n.stootjukken = (B.n.stootjukken ?? 0) + 1; }
    P.ctx = ctx; P.B = B; Object.assign(B.n, P.bouw()); D = new Bovenleiding(ctx, V, B, P); Object.assign(B.n, D.bouw()); const Z = new Seinen(ctx, V, B, D); Z.dicht = (x, y) => O.bijTrap(x, y, .9); Object.assign(B.n, Z.bouw()); Object.assign(B.n, new Overwegen(ctx, V, B).bouw()); Object.assign(B.n, K.bouw(ctx, B)); Object.assign(B.n, O.bouw(ctx, B)); F.hang(ctx.niv);
    return Object.fromEntries(Object.entries(B.n).map(([k, v]) => [k, Math.round(v)]));
  },
  ver(ctx) { if (V?.E.length) { for (const e of [...V.E, ...V.oud]) B.ver(e, ctx.farAt); D.ver(ctx.farAt); K.ver(ctx.farAt); O.ver(ctx.farAt); } },
};
