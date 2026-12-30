// The bus station on the Stationsplein: nine narrow platforms (A to I) side by side under a tall concrete portal. Bay J lies at the western footpath and is an ordinary stop.
//   measured   the bays (aerial photo 2026, by way of dienst.js), length of the platforms (road map), place, length and height of the portal (laser: top 10.6 m above the paving, slab 2.4 m wide),
//              light tile strip and white edge blocks along every platform, light slopes at both ends (aerial photo 2026)
//   photo      posts, two beams, the hanging signs with a white letter and a blue bus symbol (Wikimedia Commons, "Arriva 0910 te 's-Hertogenbosch.jpg"); sizes derived from the distance between the posts
//   by rule    the road map draws the platforms 0.9 m too wide on the east side: a bus on the next bay would touch them. They are cut to 1.85 m (the register says 1.7 and 2.5)
//   invented   place of bench and bin on a platform; the display hangs on the post of the portal (the register only says that there is one at each bay); the large overview of all bays on the square
//              (no source found that shows one here: it is wanted for the game, its place is chosen on the way from the station hall to the bays)
import { L, SURFACE as S, WALL } from '../../../src/world/format.js';
import { inPoly, clip, ringArea } from '../../lib/geo.mjs';
import { vlak, tekst, staaf } from '../../lib/spoor/bord.mjs';
import { kader } from './kader.mjs';

const BREED = 1.85, VOOR = 1.1, ACHTER = -23, SCHUIN = 2.8, PAAL = 1.3, HOOG = .18; // platform width, front and rear end, length of the slopes, post from the kerb, kerb height
const LIJN = { x: -637.89, z: -76.44, dx: .9705, dz: .2413 }, TOP = 10.6, BALK = 6.66; // middle line of the portal in world metres (laser), height of its top and of the underside of the lower beam
const OVERZICHT = [-611.5, -92]; // world metres
const BETON = [158, 154, 145], LICHT = [192, 190, 183], WIT = [236, 235, 230], TEGEL = [122, 120, 116], BORD = [58, 66, 78], BLAUW = [28, 96, 176];

export class Station {
  constructor(ctx, bus) {
    this.OFF = ctx.OFF; this.l = bus.filter((h) => h.place === 'Centraal Station' && h.kerb && /^[A-I]$/.test(h.platform)).sort((a, b) => (a.platform < b.platform ? -1 : 1)).map((h) => ({ h, letter: h.platform, F: kader(h, ctx.OFF) }));
    const m = this.l[this.l.length >> 1]?.F.K; this.hier = !!m && Math.abs(m[0]) < 512 && Math.abs(m[1]) < 512; // the whole bus station lies in one tile and is built there only
  }
  /** Bays, portal and the lanes in front: no road paint there on the photo of 2026, only patches of sun and light kerbs. */
  plein() { if (!this.hier) return null; const A = this.l[0].F, I = this.l.at(-1).F, breed = A.terug(I.K)[1]; return { b: [...A.K, ...A.K].map((v, i) => v + (i < 2 ? -75 : 75)), weg: (x, y) => { const [a, c] = A.terug([x, y]), [ai] = I.terug([x, y]); return c > breed - 17 && c < 4.5 && ai < 26 && a > -34 && ai > -34; } }; }
  van(h) { return this.l.find((b) => b.h === h && b.top) ?? null; }
  /** The register's platforms get their real width; what is cut off becomes carriageway. */
  grond({ gp }) {
    if (!this.hier) return; let n = 0; const vind = (p, k) => gp.find((g) => g.level === 0 && g.c[0] === k && inPoly(p[0], p[1], g.p));
    for (const { F, letter } of this.l) { if (letter === 'A') continue; const g = vind(F.P(-9, 1), S.PAVEMENT), w = vind(F.P(-9, -1.4), S.ROAD); if (!g || !w || Math.abs(ringArea(g.p[0])) > 90) continue;
      const d = F.r[0] * F.K[0] + F.r[1] * F.K[1], ring = g.p[0], tot = (c) => clip(ring, F.r[0], F.r[1], d + c), van = (l, c) => clip(l, -F.r[0], -F.r[1], -d - c), rest = [van(ring, BREED), tot(0)]; g.p = [van(tot(BREED), 0)]; n++;
      for (const [i, r] of rest.entries()) if (r.length > 2 && Math.abs(ringArea(r)) > .1) gp.push({ ...w, p: [r], id: `${g.id}/rijbaan${i}` }); }
    return `${n} platforms cut to ${BREED} m`;
  }
  bouw(ctx, vloer, cirkel) {
    if (!this.hier) return; const { H, ch, segs, OFF } = ctx, naar = (x, z) => [x - OFF.x, -z - OFF.y];
    for (let i = 0; i < 40 && !this.vrij; i++) { const p = naar(OVERZICHT[0] + (i % 5) * 1.5, OVERZICHT[1] - Math.floor(i / 5) * 1.5), goed = (dx, dy) => { const o = ctx.at(p[0] + dx, p[1] + dy); return o >= 0 && !ctx.bld[o] && (ctx.surf[o] === S.PAVEMENT || ctx.surf[o] === S.PEDESTRIAN); }; if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every((d) => goed(...d))) { this.vrij = p; for (const s of [-1.05, 1.05]) cirkel([p[0] + s * this.l[0].F.r[0], p[1] + s * this.l[0].F.r[1]], .12, H(...p) - .2, H(...p) + 3.6); } }
    for (const b of this.l) {
      const { F, letter } = b, { P } = F, breed = b.breed = letter === 'A' ? 2.4 : BREED, g0 = H(...P(ACHTER, -1.2)), g1 = H(...P(VOOR, -1.2)), weg = (a) => g0 + (g1 - g0) * (a - ACHTER) / (VOOR - ACHTER), op = (a) => Math.max(0, Math.min(1, (a - ACHTER + SCHUIN) / SCHUIN, (VOOR + SCHUIN - a) / SCHUIN));
      const top = b.top = (a, c) => weg(a) + .012 + HOOG * op(a), q = (a, c, dz = 0) => [...P(a, c), top(a, c) + dz], veld = (a, e, c, d, laag, kleur, dz = 0) => ch(...P((a + e) / 2, (c + d) / 2)).ground.poly([q(a, c, dz), q(e, c, dz), q(e, d, dz), q(a, d, dz)].reverse(), laag, kleur);
      const m = ch(...P(-10, 1)).mesh, wand = (a, e, c, naarWeg) => { const l = [[...P(a, c), weg(a) - .05], [...P(e, c), weg(e) - .05], q(e, c), q(a, c)]; m.poly(naarWeg ? [l[1], l[0], l[3], l[2]] : l, [[0, 0], [1, 0], [1, .2], [0, .2]], L.CONCRETE, BETON.map((v) => v * 1.06), { shade: .85 }); };
      const N = 8; for (let i = 0; i < N; i++) { const a = ACHTER + (VOOR - ACHTER) * i / N, e = ACHTER + (VOOR - ACHTER) * (i + 1) / N; veld(a, e, 0, .3, L.CONCRETE, [170, 167, 160]); veld(a, e, .3, breed, L.PAVER, TEGEL); veld(a, e, .45, 1.05, L.SLABS, LICHT, .006); wand(a, e, 0, true); wand(a, e, breed, false); }
      for (const [a, e] of [[ACHTER - SCHUIN, ACHTER], [VOOR, VOOR + SCHUIN]]) { veld(a, e, 0, breed, L.CONCRETE, [170, 168, 161]); wand(a, e, 0, true); wand(a, e, breed, false); }
      for (let a = ACHTER + .1; a < VOOR - .15; a += .3) veld(a, a + .15, .04, .25, L.PLAIN, WIT, .007);
      vloer.add([[[P(ACHTER - SCHUIN, 0), P(ACHTER - SCHUIN, breed), P(VOOR + SCHUIN, breed), P(VOOR + SCHUIN, 0)]]], (x, y) => top(F.terug([x, y])[0]), S.PAVEMENT);
      // where the line of the portal crosses this platform
      const A = naar(LIJN.x, LIJN.z), d = [LIJN.dx, -LIJN.dz], [a0, c0] = F.terug(A), u = [d[0] * F.f[0] + d[1] * F.f[1], d[0] * F.r[0] + d[1] * F.r[1]]; b.s = (PAAL - c0) / u[1]; b.pa = a0 + u[0] * b.s;
      b.data = (uit) => { const z = (a, c, h = 0) => uit(P(a, c), top(a, c) + h); return { s: letter, d: z(b.pa + .32, PAAL), k: z(b.pa - 7.2, breed - .3), z: z(b.pa - 4.4, breed - .32), ...(letter === 'E' && this.vrij ? { g: uit(this.vrij, H(...this.vrij)) } : {}), ...(b.h.equipment.paal === 'standaard' ? { p: z(b.pa - 2, breed - .3) } : {}) }; };
      cirkel(P(b.pa, PAAL), .3, top(b.pa) - .3, 40); cirkel(P(b.pa - 7.2, breed - .3), .22, top(-8), top(-8) + 1.1);
    }
    // ---- the portal
    const s = this.l.map((b) => b.s).sort((a, b) => a - b), maat = (s.at(-1) - s[0]) / (s.length - 1), alle = [s[0] - maat, ...s], A = naar(LIJN.x, LIJN.z), D = [LIJN.dx, -LIJN.dz], N = [D[1], -D[0]] /* to the south */, Q = (t, c = 0) => [A[0] + D[0] * t + N[0] * c, A[1] + D[1] * t + N[1] * c], rot = Math.atan2(D[1], D[0]), voet = H(...Q((alle[0] + s.at(-1)) / 2)), M = (t) => ch(...Q(t)).mesh; this.portaal = { Q, rot, voet, van: alle[0] - .5, tot: s.at(-1) + 1.8 };
    const onder = (t, w, h, dik, kleur, sh = .5) => { const e = (x, y) => [...Q(t + x, y), h]; M(t).poly([e(-w, -dik), e(w, -dik), e(w, dik), e(-w, dik)].reverse(), [[0, 0], [2, 0], [2, 1], [0, 1]], L.CONCRETE, kleur, { shade: sh }); };
    for (const t of alle) { const p = Q(t), v = H(...p) - .1; M(t).box(...p, v, .18, .26, voet + TOP - .35 - v, L.CONCRETE, BETON, { rot, top: false, s: .5 }); for (const z of [3.35, 3.55]) M(t).box(...p, voet + z, .2, .28, .06, L.CONCRETE, BETON.map((c) => c * .8), { rot }); }
    cirkel(Q(alle[0]), .3, voet - .3, voet + 40);
    for (let i = 0; i <= alle.length; i++) { const van = i ? alle[i - 1] : this.portaal.van, tot = i < alle.length ? alle[i] : this.portaal.tot; if (tot - van < .3 || (!i)) { if (!i) { M(van).box(...Q((van + alle[0]) / 2), voet + TOP - .35, (alle[0] - van) / 2, 1.2, .35, L.CONCRETE, BETON, { rot, s: .5 }); onder((van + alle[0]) / 2, (alle[0] - van) / 2, voet + TOP - .35, 1.2, BETON); } continue; }
      const t = (van + tot) / 2, w = (tot - van) / 2; M(t).box(...Q(t), voet + TOP - .35, w - .015, 1.2, .35, L.CONCRETE, BETON.map((c) => c * (i % 2 ? 1 : .97)), { rot, s: .5 }); onder(t, w, voet + TOP - .35, 1.2, BETON); if (i === alle.length) continue;
      M(t).box(...Q(t), voet + BALK, w - .18, .25, .37, L.CONCRETE, BETON, { rot, s: .5 }); onder(t, w - .18, voet + BALK, .25, BETON);
      // the sign over the bay: the letter to both sides, a light ledge on top, hung from a bar between the posts
      const letter = this.l.find((b) => Math.abs(b.s - tot) < .01)?.letter, z = voet + 4.2; if (!letter) continue; M(t).box(...Q(t), z, 1.55, .13, .66, L.PLAIN, BORD, { rot }); onder(t, 1.55, z, .13, BORD, .6); M(t).box(...Q(t), z + .7, 1.58, .42, .1, L.PLAIN, [128, 134, 138], { rot }); onder(t, 1.58, z + .7, .42, [150, 154, 156], .6);
      for (const c of [-.3, .3]) staaf(M(t), [...Q(van + .18, c), z + .92], [...Q(tot - .18, c), z + .92], .03, [120, 126, 130]); for (const x of [-1.2, 1.2]) staaf(M(t), [...Q(t + x), z + .8], [...Q(t + x), voet + BALK], .015, [90, 94, 98]);
      for (const k of [1, -1]) { const n = [N[0] * k, N[1] * k], r = [-n[1], n[0]], o = Q(t, k * .137), bus = [o[0] + r[0] * 1.32, o[1] + r[1] * 1.32], e = (d) => [n[0] * d, n[1] * d]; tekst(M(t), [...o, z + .16], n, letter, .36, { bg: BORD }); const f = M(t);
        vlak(f, [bus[0] + e(.004)[0], bus[1] + e(.004)[1], z + .04], n, .32, .32, BLAUW); vlak(f, [bus[0] + e(.008)[0], bus[1] + e(.008)[1], z + .12], n, .24, .13, WIT); vlak(f, [bus[0] + e(.012)[0], bus[1] + e(.012)[1], z + .175], n, .2, .05, BLAUW); for (const x of [-.07, .07]) vlak(f, [bus[0] + r[0] * x + e(.012)[0], bus[1] + r[1] * x + e(.012)[1], z + .1], n, .045, .04, WIT); }
    }
  }
  /** From far away: posts, slab and beam. */
  ver(ctx) { const p = this.portaal; if (!p) return; const t = (p.van + p.tot) / 2, w = (p.tot - p.van) / 2, M = ctx.farAt(...p.Q(t)); M.box(...p.Q(t), p.voet + TOP - .35, w, 1.2, .35, L.PLAIN, BETON, { rot: p.rot }); M.box(...p.Q(t), p.voet + BALK, w, .25, .37, L.PLAIN, BETON, { rot: p.rot }); for (const b of this.l) M.box(...p.Q(b.s), p.voet, .18, .26, TOP - .35, L.PLAIN, BETON, { rot: p.rot, top: false }); }
}
