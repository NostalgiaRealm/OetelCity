// Fences, gates and noise barriers of the railway. Measured (town register, BGT, and railway register): line, type and height of ProRail's fences, type and material of the noise barriers; height of the barriers from the laser data.
// Assumed: a fence beside the track without a type is a wire mat fence of 1.2 m. Invented: colours, distance between the posts, look of the gates, profile of the barriers.
// Fences and glass are drawn in the browser (src/world/spoor/hekken.js) from the stream 'hekwerk': per panel ax, az, ay, bx, bz, by (1/64 m, from the middle of the chunk, z south, y NAP), height (1/64 m), code.
// code = kind + 8 * colour + 64 * (lean + 1) + 256 * (slope & 63); kind 0 wire mat, 1 upright bars, 2 chain link, 3 posts with wires, 4 glass, 5 clear roof; lean: top moved sideways, -1, 0, 1 (to the left of a -> b, upright, to the right).
// A clear roof lies flat: height = its width, lean = to which side of a -> b it goes, slope = rise per metre of width in 1/16 (-32 .. 31). It has no posts of its own.
// Anybody may use hek(): hek(ctx, a, b, ha, hb, height, kind, colour).
import { L, WALL } from '../../../src/world/format.js';
import { prorail } from './bron.mjs';
import { paal, staaf } from './bord.mjs';
import { bbox, inPoly } from '../geo.mjs';

export const SOORT = { mat: 0, spijl: 1, gaas: 2, draad: 3, glas: 4 }, KLEUR = { groen: 0, zwart: 1, grijs: 2, hout: 3 };
const KLEIN = [[1062, 1246], [4540, 2864]]; // the two small stations [x, y north]: there all fences of the town are drawn this way too
/** One panel between two posts; no longer than about 4 m. */
export function hek(ctx, a, b, ha, hb, h, soort = 0, kleur = 0, helling = 0) { const c = ctx.ch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), q = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 64))); (c.bin.hekwerk ??= { t: 'i16', c: 8, d: [] }).d.push(q(a[0] - c.cx), q(-(a[1] - c.cy)), q(ha), q(b[0] - c.cx), q(-(b[1] - c.cy)), q(hb), q(h), soort + 8 * kleur + 64 * (helling + 1)); }

/** Clear roof panel (glass, plastic): from the line a-b sideways over 'breedte' metres, rising 'stijging' metres; kant -1 = to the left of a -> b, 1 = to the right. */
export function glasdak(ctx, a, b, ha, hb, breedte, stijging, kant, kleur = 2) { const n = Math.max(-32, Math.min(31, Math.round(stijging / breedte * 16))); hek(ctx, a, b, ha, hb, breedte, 5 + 256 * (n & 63), kleur, kant); }

export class Hekken {
  /** Runs before the bake draws its own plain fences and barriers: what is taken here gets another type. */
  constructor(ctx, V) {
    this.ctx = ctx; this.V = V; this.lijnen = []; this.schermen = []; const type = new Map(), scherm = new Map(); for (const o of prorail('Afscherming_3')) if (o.p.BGTBRONHOUDER === 'Prorail' || o.p.TYPE) type.set(o.p.BGT_ID, o.p); for (const o of prorail('Afscherming_2')) scherm.set(o.p.BGT_ID, o.p);
    // decks with a track on them. The register draws their edge as a line 'muur' at level 0: as a wall it would hang from the deck into the water
    const dekken = ctx.bgt('overbruggingsdeel').filter((o) => o.level > 0).flatMap((o) => o.polys ?? []).map((p) => ({ p, b: bbox(p[0]) })).filter(({ p, b }) => V.E.some((e) => { for (let s = 0; s <= e.L; s += 3) { const q = V.p(e, s); if (q.x > b[0] && q.x < b[2] && q.y > b[1] && q.y < b[3] && inPoly(q.x, q.y, p)) return true; } return false; }));
    const opRand = ([x, y]) => dekken.some(({ p, b }) => x > b[0] - 1.5 && x < b[2] + 1.5 && y > b[1] - 1.5 && y < b[3] + 1.5 && (inPoly(x, y, p) || p.some((r) => r.some((a, i) => { const c = r[(i + 1) % r.length], dx = c[0] - a[0], dy = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < 1.3; }))));
    for (const o of ctx.bgt('scheiding_lijn')) {
      if (o.p.type === 'muur' && o.level === 0 && dekken.length && o.lines?.length && o.lines.every((l) => l.every(opRand))) { o.p.type = 'getekend'; this.randen = (this.randen ?? 0) + 1; continue; }
      const eigen = type.get(o.id), sch = scherm.get(o.id); if (/geluidsscherm/.test(o.p.type) && sch?.TYPE) { this.schermen.push({ lines: o.lines, level: o.level, p: sch }); o.p.type = 'getekend'; continue; }
      if (!/^(hek|niet-bgt)$/.test(o.p.type) || o.level !== 0 || (o.p.type === 'niet-bgt' && !eigen)) continue;
      if (!eigen) { let n = 0, m = 0; const [X, Y] = o.lines[0][0], bijStation = KLEIN.some(([a, b]) => Math.hypot(X + ctx.OFF.x - a, Y + ctx.OFF.y - b) < 62); if (!bijStation) for (const l of o.lines) for (const [x, y] of l) { n++; if (V.bij(x, y, 13)[0]) m++; } if (!bijStation && m < n * .6) continue; }
      const t = eigen?.TYPE ?? '', h = +(eigen?.HOOGTE || 1.2); this.lijnen.push({ lines: o.lines, h: Math.min(3.3, h), soort: /spijl/.test(t) ? SOORT.spijl : /gaas/.test(t) ? SOORT.gaas : /palen/.test(t) ? SOORT.draad : SOORT.mat, kleur: /spijl/.test(t) ? KLEUR.zwart : /gaas/.test(t) ? KLEUR.grijs : /palen/.test(t) ? KLEUR.hout : KLEUR.groen }); o.p.type = 'getekend';
    }
  }
  /** Points along a line, at its corners and at most 'maat' apart, counted from the start in the register. */
  punten(l, maat) { const P = [l[0]]; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .05) continue; const m = Math.max(1, Math.round(d / maat)); for (let k = 1; k <= m; k++) P.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); } return P; }
  bouw(ctx, B) {
    this.ctx = ctx; this.B = B; const n = { hek: 0, poorten: 0, scherm: 0 }, { inside, segs, niv } = ctx, voet = (p) => niv.rand(p[0], p[1]);
    for (const f of this.lijnen) for (const l of f.lines) { const P = this.punten(l, f.soort === SOORT.draad ? 3.5 : 2.5), H = P.map(voet); for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < .15 || !inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) continue; n.hek += w; hek(ctx, a, b, H[i], H[i + 1], f.h, f.soort, f.kleur); segs.push({ a, b, k: WALL.FENCE, lo: Math.min(H[i], H[i + 1]) - .4, hi: Math.max(H[i], H[i + 1]) + f.h }); } }
    for (const o of prorail('Afscherming_0')) { // gates: a frame in the fence that is nearest
      const x = o.point[0] - ctx.OFF.x, y = o.point[1] - ctx.OFF.y; if (!inside([x, y])) continue; let best = null; for (const f of this.lijnen) for (const l of f.lines) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], d = [b[0] - a[0], b[1] - a[1]], w = Math.hypot(...d); if (w < .3) continue; const t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / w / w)), e = Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y); if (e < 1.5 && (!best || e < best.e)) best = { e, r: [d[0] / w, d[1] / w], h: f.h, p: [a[0] + d[0] * t, a[1] + d[1] * t] }; } if (!best) continue;
      const M = ctx.ch(...best.p).mesh, { r, p } = best, z = voet(p), sh = B.zonAt([...p, z + 1]), h = Math.max(1.2, best.h) + .06, C = [44, 58, 50], q = [-.62, .62].map((u) => [p[0] + r[0] * u, p[1] + r[1] * u]); for (const e of q) paal(M, ...e, z - .2, h + .25, .05, C, { shade: sh }); for (const v of [.12, h - .05]) staaf(M, [...q[0], z + v], [...q[1], z + v], .025, C, { shade: sh }); n.poorten++; }
    for (const s of this.schermen) n.scherm += this.scherm(s); return n;
  }

  /** Noise barrier by the type in the register: ribbed metal, wood fibre concrete, glass on a low metal wall, leaning glass. */
  scherm(s) {
    const { ctx } = this, { inside, segs, niv, dsm } = ctx, type = String(s.p.TYPE), beton = /beton/.test(s.p.MATERIAAL), glas = /transparant/.test(s.p.MATERIAAL), helt = /hellend/.test(type), deels = /deels/.test(type), at = (x, y) => { const i = Math.floor((x + 576) * 2), j = Math.floor((y + 576) * 2); return i < 1 || j < 1 || i > 2302 || j > 2302 ? NaN : Math.max(...[0, 1, -1, 2304, -2304].map((d) => dsm.a[j * 2304 + i + d]).map((v) => v === v ? v : -99)); }; let m = 0;
    for (const l of s.lines) {
      const P = this.punten(l, 4), F = P.map((p) => (s.level > 0 ? niv.hoogte(p[0], p[1], s.level) : null) ?? niv.rand(p[0], p[1])), hs = []; P.forEach((p, i) => { const q = P[i + 1] ?? p; for (const t of [0, .33, .66]) { const v = at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) - F[i]; if (v > .7 && v < 7) hs.push(v); } }); hs.sort((a, b) => a - b); const reg = +s.p.HOOGTE || 2, h = Math.max(reg * .75, Math.min(reg * 1.25, hs[Math.floor(hs.length * .75)] ?? reg)), plint = glas ? (deels ? h * .45 : .5) : h;
      for (let i = 0; i + 1 < P.length; i++) {
        const a = P[i], b = P[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (w < .1 || !inside(c)) continue; m += w; const M = ctx.ch(...c).mesh, d = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], r = [d[1], -d[0]], fa = F[i], fb = F[i + 1], sh = this.B.zonAt([...c, fa + h * .6]);
        const wand = (z0, z1, dik, laag, kleur, herhaal) => { for (const k of [1, -1]) { const A = [a[0] + r[0] * dik * k, a[1] + r[1] * dik * k], E = [b[0] + r[0] * dik * k, b[1] + r[1] * dik * k], Q = k > 0 ? [[...A, fa + z0], [...E, fb + z0], [...E, fb + z1], [...A, fa + z1]] : [[...E, fb + z0], [...A, fa + z0], [...A, fa + z1], [...E, fb + z1]], hh = (z1 - z0) / herhaal, ww = w / herhaal; M.poly(Q, laag === 'staand' ? [[0, 0], [0, ww], [hh, ww], [hh, 0]] : [[0, 0], [ww, 0], [ww, hh], [0, hh]], laag === 'staand' ? L.SHUTTER : laag, kleur, { shade: sh }); } M.poly([[a[0] + r[0] * dik, a[1] + r[1] * dik, fa + z1], [b[0] + r[0] * dik, b[1] + r[1] * dik, fb + z1], [b[0] - r[0] * dik, b[1] - r[1] * dik, fb + z1], [a[0] - r[0] * dik, a[1] - r[1] * dik, fa + z1]], [[0, 0], [0, 0], [0, 0], [0, 0]], L.PLAIN, kleur, { shade: sh }); };
        if (beton) { wand(-.3, .3, .1, L.CONCRETE, [150, 146, 138], 2); wand(.3, h, .08, 'staand', [138, 126, 108], 1.6); } else { wand(-.3, .25, .09, L.CONCRETE, [152, 150, 144], 2); wand(.25, plint, .06, L.SHUTTER, [118, 130, 122], 1.6); }
        const t = this.V.bij(...c, 45)[0], weg = t ? Math.sign(r[0] * (t.p.x - c[0]) + r[1] * (t.p.y - c[1])) : 1, lean = helt ? -weg : 0; // a leaning screen: its top goes away from the track
        if (glas && h - plint > .3) hek(ctx, a, b, fa + plint, fb + plint, h - plint, SOORT.glas, KLEUR.grijs, lean);
        const p2 = (p, z, top) => [p[0] + (top ? r[0] * lean * (h - plint) * .2 : 0), p[1] + (top ? r[1] * lean * (h - plint) * .2 : 0), z]; for (const [p, f] of i + 2 === P.length ? [[a, fa], [b, fb]] : [[a, fa]]) { const C = [104, 112, 110]; if (!glas) staaf(M, [...p, f - .3], [...p, f + h + .06], .09, C, { shade: sh, kop: true }); else { staaf(M, [...p, f - .3], [...p, f + plint], .08, C, { shade: sh, kop: true }); if (h - plint > .3) staaf(M, p2(p, f + plint), p2(p, f + h + .04, true), .05, C, { shade: sh, kop: true }); } }
        segs.push({ a, b, k: WALL.FENCE, lo: Math.min(fa, fb) - .5, hi: Math.max(fa, fb) + h }); (this.ver1 ??= []).push([a, b, fa, fb, glas ? plint : h, glas ? h : 0]);
      }
    }
    return m;
  }
  ver(farAt) { for (const [a, b, fa, fb, h, top] of this.ver1 ?? []) { const M = farAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), z = [[0, 0], [0, 0], [0, 0], [0, 0]]; if (!M) continue; M.poly([[...a, fa], [...b, fb], [...b, fb + h], [...a, fa + h]], z, L.PLAIN, [122, 130, 120], { two: true }); if (top) M.poly([[...a, fa + top - .08], [...b, fb + top - .08], [...b, fb + top], [...a, fa + top]], z, L.PLAIN, [120, 128, 126], { two: true }); } }
}
