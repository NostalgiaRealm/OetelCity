// Structures that belong to the levels (see "Levels" in docs/city.md): retaining walls and the walls of underpasses, edges and undersides of decks, railings and piers.
// Outlines, levels and heights are measured (BGT, AHN), also the height of noise walls. Thickness, colours, the pattern of the railings, lights in tunnels and the gates of locks are invented after what
// is usual here. A landmark with `brug: true` or `bgt: [ids]` draws its bridge itself: then sides, underside, railings and piers are left out here (docs/city.md, "Levels").
import pc from 'polygon-clipping';
import { L, WALL, SURFACE as S } from '../../src/world/format.js';
import { splitOnTin, ringArea, open, bbox } from '../lib/geo.mjs';

const CONCRETE = [158, 155, 147], DARK = [96, 96, 94], STEEL = [150, 156, 158], CITY = [44, 52, 46], WOOD = [128, 104, 80], BEAM = [182, 179, 170], GATE = [58, 66, 66];
const hash = (s) => { let h = 7; for (const c of `${s}`) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const PAVED = new Set([S.ROAD, S.CYCLE, S.PAVEMENT, S.PEDESTRIAN, S.PARKING, S.STAIRS]);
const mm = (p) => p.map((r) => r.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]));

// railings that look different on photos: [world x, z, kind of railing, colour]
const LOOK = [[247, -4482, 'stad', [226, 228, 224]]]; // footbridge in the park of Maaspoort: white tubes

export default {
  naam: 'niveaus', volgorde: 5,
  bouw(ctx) {
    const { niv: NV, gp, at, ch, segs, inside, W, bld, HALF } = ctx, { base, pid0, pid1, pid2, pidM, cl1, cl2, clU, D, own, value, dark } = NV, n = { wall: 0, side: 0, rail: 0, under: 0, pier: 0, noise: 0, light: 0, segs: 0 };
    const near = (x, y, w = 1) => 1 - .5 * Math.min(1, dark(x, y) * 1.15) * w;
    // fences of the register that already stand there
    const fence = new Map(), fk = (x, y) => `${Math.round(x / 2)},${Math.round(y / 2)}`; for (const s of segs) if (s.k & WALL.FENCE) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), m = Math.max(1, Math.ceil(l)); for (let k = 0; k <= m; k++) fence.set(fk(s.a[0] + (s.b[0] - s.a[0]) * k / m, s.a[1] + (s.b[1] - s.a[1]) * k / m), 1); }
    const fenced = (x, y) => { for (const a of [-1.2, 0, 1.2]) for (const b of [-1.2, 0, 1.2]) if (fence.has(fk(x + a, y + b))) return true; return false; };

    /** Walks along the rings of a polygon in steps of the 2 m grid. test(point just inside, point just outside, middle) gives a value or null; pieces with the same key and straight heights become one. */
    const walk = (rings, test, heights, draw) => {
      for (const ring of rings) {
        const r = open(ring), sign = (ringArea(r) > 0 ? 1 : -1) * (ring === rings[0] ? 1 : -1);
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .05) continue; const nx = (b[1] - a[1]) / len * sign, ny = -(b[0] - a[0]) / len * sign; // outward
          let run = null; const flush = () => { if (run && Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]) > .02) draw(run.a, run.b, run.ha, run.hb, run.v, [nx, ny]); run = null; };
          const P = splitOnTin(a, b, 2, -HALF); for (let k = 0; k + 1 < P.length; k++) {
            const p = P[k], q = P[k + 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (!inside([mx, my])) { flush(); continue; }
            const v = test([mx - nx * .3, my - ny * .3], [mx + nx * .3, my + ny * .3], [mx, my]); if (v == null) { flush(); continue; }
            const ha = heights(p, v), hb = heights(q, v), hm = heights([mx, my], v);
            if (run && run.v.key === v.key && Math.hypot(q[0] - run.a[0], q[1] - run.a[1]) < 24 && run.mid.every(([x, y, h]) => { const t = Math.hypot(x - run.a[0], y - run.a[1]) / Math.hypot(q[0] - run.a[0], q[1] - run.a[1]); return h.every((z, m) => Math.abs(run.ha[m] + (hb[m] - run.ha[m]) * t - z) < .03); })) { run.b = q; run.hb = hb; run.mid.push([q[0], q[1], hb], [mx, my, hm]); }
            else { flush(); run = { a: p, b: q, ha, hb, v, mid: [[q[0], q[1], hb], [mx, my, hm]] }; }
          }
          flush();
        }
      }
    };
    /** Upright face from h0 to h1 along a-b, seen from side s (unit vector). */
    const face = (a, b, a0, b0, a1, b1, s, layer, col, { shade, m = 2, two = false } = {}) => {
      if (a1 - a0 < .01 && b1 - b0 < .01) return; const left = (b[0] - a[0]) * s[1] - (b[1] - a[1]) * s[0] > 0; if (left) { [a, b] = [b, a]; [a0, b0] = [b0, a0]; [a1, b1] = [b1, a1]; } // counter-clockwise seen from s
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), M = ch((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).mesh; M.poly([[...a, a0], [...b, b0], [...b, b1], [...a, a1]], [[0, a0 / m], [l / m, b0 / m], [l / m, b1 / m], [0, a1 / m]], layer, col, { shade: shade ?? near((a[0] + b[0]) / 2 + s[0], (a[1] + b[1]) / 2 + s[1]), two });
    };
    /** Flat piece, seen from above (up) or from below. */
    const flat = (pts, up, layer, col, shade = 1, normal) => { let A = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } const P = (A > 0) === up ? pts : [...pts].reverse(), c = pts[0]; ch(c[0], c[1]).mesh.poly(P, P.map((p) => [p[0] / 2, p[1] / 2]), layer, col, { shade, n: normal }); };
    /** Beam along a-b, from t0 to t1 metres outward (s), heights at both ends. */
    const beam = (a, b, s, t0, t1, a0, b0, a1, b1, layer, col, shade = 1) => { const q = (p, t) => [p[0] + s[0] * t, p[1] + s[1] * t], o0 = q(a, t1), o1 = q(b, t1), i0 = q(a, t0), i1 = q(b, t0);
      face(o0, o1, a0, b0, a1, b1, s, layer, col, { shade }); face(i0, i1, a0, b0, a1, b1, [-s[0], -s[1]], layer, col, { shade: shade * .8 }); flat([[...i0, a1], [...i1, b1], [...o1, b1], [...o0, a1]], true, layer, col, shade); flat([[...q(a, 0), a0], [...q(b, 0), b0], [...o1, b0], [...o0, a0]], false, layer, col, shade * .6); };
    const seg = (a, b, lo, hi) => { segs.push({ a, b, k: WALL.FENCE, lo, hi }); n.segs++; };
    /** Railing or guard rail on the edge a-b, foot at ha, hb. */
    const rail = (a, b, ha, hb, kind, tint = CITY) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) return; const s = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], C = kind === 'weg' ? STEEL : kind === 'hout' ? WOOD : tint, bar = (z, h) => face(a, b, ha + z, hb + z, ha + z + h, hb + z + h, s, L.PLAIN, C, { two: true, shade: 1 });
      if (kind === 'weg') { bar(.42, .32); bar(1.0, .07); } else if (kind === 'hout') { bar(.5, .12); bar(.98, .1); } else { bar(.12, .05); bar(.55, .04); bar(1.02, .07); }
      const step = kind === 'weg' ? 4 : 2, m = Math.max(1, Math.round(l / step)); for (let k = 0; k < m; k++) { const t = (k + .5) / m, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = ha + (hb - ha) * t, w = .05; face([x - (b[0] - a[0]) / l * w, y - (b[1] - a[1]) / l * w], [x + (b[0] - a[0]) / l * w, y + (b[1] - a[1]) / l * w], z, z, z + 1.04, z + 1.04, s, L.PLAIN, C, { two: true, shade: .85 }); }
      n.rail += l;
    };

    // the cells of the grid are half a metre, so look a little further when the first one is still on this side of the edge
    const beyond = (m, p, is) => { for (const f of [1, 1.7, 2.6]) { const o = at(m[0] + (p[0] - m[0]) * f, m[1] + (p[1] - m[1]) * f); if (o < 0) return -1; if (is(o)) return o; } return -1; };
    // which ground polygon lies at a point, exactly: a wall of 0.4 m wide is lost between the cells of the grid
    const rows = new Map(), thin = new Map(), cell = (x, y) => Math.floor((x + 600) / 4) * 1000 + Math.floor((y + 600) / 4);
    const holds = (k, x, y) => { let e = rows.get(k); if (!e) { rows.set(k, e = new Map()); for (const ring of gp[k].p) { const r = open(ring); for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[1] === b[1]) continue; for (let v = Math.floor(Math.min(a[1], b[1])); v <= Math.max(a[1], b[1]); v++) { let l = e.get(v); if (!l) e.set(v, l = []); l.push(a, b); } } } }
      const l = e.get(Math.floor(y)); let c = false; if (l) for (let i = 0; i < l.length; i += 2) { const a = l[i], b = l[i + 1]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    gp.forEach((g, k) => { if (g.lv > 0 || g.roof || !g.p[0]) return; let A = 0, l = 0; for (const ring of g.p) { const r = open(ring); A += Math.abs(ringArea(r)) * (ring === g.p[0] ? 1 : -1); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; l += Math.hypot(b[0] - a[0], b[1] - a[1]); }); } if (A / (l / 2 || 1) > 1) return;
      for (const ring of g.p) { const r = open(ring); r.forEach((a, i) => { const b = r[(i + 1) % r.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let q = 0; q <= m; q++) { const c = cell(a[0] + (b[0] - a[0]) * q / m, a[1] + (b[1] - a[1]) * q / m); let e = thin.get(c); if (!e) thin.set(c, e = []); if (e[e.length - 1] !== k) e.push(k); } }); } });
    const NC = Math.sqrt(base.length), who = (x, y) => { const o = at(x, y); if (o < 0) return -1; let best = -1; const see = (k) => { if (k < 0 || k === best || (best >= 0 && gp[best].lv <= gp[k].lv) || !holds(k, x, y)) return; best = k; }; // of two on top of each other the lowest, and the one of the grid first
      see(base[o]); for (const d of [1, -1, NC, -NC, NC + 1, NC - 1, 1 - NC, -1 - NC]) if (base[o + d] !== base[o]) see(base[o + d] ?? -1); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b || best < 0) for (const k of thin.get(cell(x + a * 1.5, y + b * 1.5)) ?? []) see(k); return best; };
    // ---- steps in the ground: the lower side draws the wall up to the higher one
    gp.forEach((g, k) => {
      if (g.lv > 0 || g.roof) return;
      walk(g.p, (i, o, m) => { const a = who(m[0] + (i[0] - m[0]) * .15, m[1] + (i[1] - m[1]) * .15); if (a !== k && (a >= 0 || beyond(m, i, (c) => base[c] === k) < 0)) return null; let b = -1; for (const f of [.15, .5, 1]) { b = who(m[0] + (o[0] - m[0]) * f, m[1] + (o[1] - m[1]) * f); if (b >= 0) break; } if (b === k) return null; if (b < 0) { const c = beyond(m, o, (c) => base[c] !== k); if (c < 0 || base[c] < 0 || W.mask[c] || bld[c]) return null; b = base[c]; } return { key: b, q: b }; },
        (p, v) => [NV.brink(k, ...p), NV.brink(v.q, ...p)], // (a verge meets the road at its edge)
        (a, b, [a0, a1], [b0, b1], v, s) => {
          const h = Math.max(a1 - a0, b1 - b0), q = gp[v.q]; if (h < (g.lv < 0 || q.lv < 0 ? .01 : .02)) return; /* you see even a slit of 2 cm: only dark or sky lies behind it */ const soft = q.c[0] === S.GREEN && (g.c[0] === S.GREEN ? h < 2 : h < .8), up = [Math.max(a0, a1), Math.max(b0, b1)], side = [-s[0], -s[1]];
          // the mouth of a tunnel: beyond the edge its floor goes on at this height below the ground (grass or a head wall of level 0 lies over it in the register). Only the head of the portal is drawn, the opening stays free
          // the same from inside: a tunnel floor with a street above it ends at the head wall, and the road goes on right behind it
          const p2 = (r) => [(a[0] + b[0]) / 2 + s[0] * r, (a[1] + b[1]) / 2 + s[1] * r], low = (r, l) => { const p = p2(r), o = at(...p); return o >= 0 && l.some((L) => L[o] >= 0 && Math.abs(own(L[o], ...p) - (a0 + b0) / 2) < .8); }, roof = (r) => { const p = p2(r), o = at(...p); return o >= 0 && pidM[o] >= 0 && pid0[o] >= 0 && own(pid0[o], ...p) - (a0 + b0) / 2 > 2.2; };
          if (h > 2.2 && ([.5, 1.4].every((r) => low(r, [pidM])) || (g.lv < 0 && (roof(-.7) || roof(-1.5)) && [1, 1.6, 2.4].some((r) => low(r, [pidM, base]))))) { a0 = Math.max(a0, up[0] - 1); b0 = Math.max(b0, up[1] - 1); n.mouth = (n.mouth ?? 0) + 1; }
          if (soft) face(a, b, a0, b0, ...up, side, q.c[1], (q.col ?? q.c[2]).map((c) => c * .8)); else if (h < .35) face(a, b, a0, b0, ...up, side, L.CONCRETE, [150, 146, 138]); else { face(a, b, a0 - .1, b0 - .1, ...up, side, L.CONCRETE, CONCRETE, { m: 3 }); n.wall += Math.hypot(b[0] - a[0], b[1] - a[1]); }
          if (h > .5) { const lo = Math.min(a0, b0) - .5, hi = Math.max(...up) - .05; seg(a, b, lo, hi); }
          const m = [(a[0] + b[0]) / 2 - side[0] * .3, (a[1] + b[1]) / 2 - side[1] * .3]; // a fence on top where people walk
          const top = (up[0] + up[1]) / 2, slit = () => [.5, .9, 1.4, 2].some((r) => { const p = p2(-r); return Math.abs(NV.H(...p) - top) < .5 || NV.dekken(...p).some((e) => Math.abs(e.z - top) < .5); }); // the street goes on right behind a slit (the joint at the end of a viaduct): no railing across the road
          if (h > 1 && !soft && PAVED.has(q.c[0]) && !NV.dekken(m[0] + side[0], m[1] + side[1]).length && !slit() && !fenced(...m)) { const A = [a[0] + s[0] * .15, a[1] + s[1] * .15], B = [b[0] + s[0] * .15, b[1] + s[1] * .15]; rail(A, B, ...up, 'stad'); seg(A, B, Math.min(...up) - .4, Math.max(...up) + 1.05); }
        });
    });

    // ---- decks
    const own1 = (d) => { const m = new Map(); for (const k of d.use) { const g = gp[k]; m.set(g.fn, 1); } return m; };
    const mark = (ctx.LM ?? []).filter((l) => l.brug === true || l.bgt), spot = (l) => { try { const p = typeof l.at === 'function' ? l.at(ctx.api) : l.at; return p && [p[0] - ctx.OFF.x, p[1] - ctx.OFF.y]; } catch { return null; } };
    /** Does a landmark draw this deck itself? By register id, or because it stands on (or within 12 m of) the deck. */
    const drawn = (d, cl) => mark.some((l) => { if (l.bgt) return [...d.use].some((k) => l.bgt.some((id) => `${gp[k].id}`.startsWith(id))); const p = spot(l); if (!p) return false; for (let r = 0; r <= 12; r += 3) for (let k = 0; k < (r ? 8 : 1); k++) { const o = at(p[0] + r * Math.cos(k * Math.PI / 4), p[1] + r * Math.sin(k * Math.PI / 4)); if (o >= 0 && cl[o] === d.id) return true; } return false; });
    D.forEach((d, i) => {
      if (!d || d.lv < 1) return; const id = i + 1, cl = d.lv === 1 ? cl1 : cl2, fns = [...own1(d).keys()].join(), first = gp[[...d.use][0]], hs = hash(first.id ?? i);
      let green = 0, all = 0; if (d.wide < 3.2) for (const k of d.use) for (const [x, y] of gp[k].p[0]) for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) { const o = at(x + a, y + b); if (o < 0 || cl[o] === id || base[o] < 0) continue; all++; if (gp[base[o]].c[0] === S.GREEN) green++; }
      const kind = /autosnelweg|autoweg|regionale/.test(fns) ? 'weg' : green > all * .7 && d.span < 30 ? 'hout' : 'stad', tint = [CITY, [74, 78, 82], STEEL, CITY][hs % 4], tone = CONCRETE.map((v) => v * (.92 + (hs >> 3) % 15 / 100));
      d.kind = kind; const look = LOOK.find(([x, z]) => { const o = at(x - ctx.OFF.x, -z - ctx.OFF.y); return o >= 0 && cl[o] === id; }), self = d.given || drawn(d, cl); let U; try { U = pc.union(...[...d.use].map((k) => [mm(gp[k].p)])); } catch { U = [...d.use].map((k) => gp[k].p); }
      const z = (p) => { const v = value(d, ...p); return v === v ? v : NaN; }, t = d.t, wood = kind === 'hout', bh = Math.min(wood ? .24 : .48, t * .8);
      for (const P of U) walk(P, (i, o) => { const a = at(...i), b = at(...o); if (a < 0 || b < 0 || (cl[b] === id && cl[at(o[0] + (o[0] - i[0]) * .6, o[1] + (o[1] - i[1]) * .6)] === id)) return null; const c = Math.abs(NV.H(...o) - z(i)) < .5 ? (d.lv === 1 ? pid1 : pid2)[a] : -1; return { key: c, q: c }; } /* a cell of the deck may stick out half a cell */, (p) => { const v = z(p); return [v === v ? v : 0]; },
        (a, b, [a1], [b1], v, s) => {
          if (!a1 || !b1) return; const len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2 + s[0] * .6, (a[1] + b[1]) / 2 + s[1] * .6], zm = (a1 + b1) / 2; n.side += len;
          let close = Math.abs(NV.H(...m) - zm) < .5; for (const e of NV.dekken(...m)) if (Math.abs(e.z - zm) < .5) close = true; let gap = false; for (const r of [1.5, 2.6]) for (const e of NV.dekken((a[0] + b[0]) / 2 + s[0] * r, (a[1] + b[1]) / 2 + s[1] * r)) if (Math.abs(e.z - zm) < .5) gap = true; // a narrow gap between two halves of a bridge: no railing to look at
          if (!self) { if (close) { const g = gp[v.q]; face(a, b, a1 - t, b1 - t, a1, b1, s, g ? g.c[1] : L.CONCRETE, g ? g.col ?? g.c[2] : tone); } /* street and deck meet here: a small step looks like the street itself */ else { face(a, b, a1 - t, b1 - t, a1 - bh, b1 - bh, s, wood ? L.BOARDS : L.CONCRETE, wood ? WOOD : tone, { shade: .78 }); beam(a, b, s, -.28, .12, a1 - bh, b1 - bh, a1 + .1, b1 + .1, wood ? L.BOARDS : L.CONCRETE, wood ? WOOD : BEAM); } }
          if (close) return; const A = [a[0] - s[0] * .08, a[1] - s[1] * .08], B = [b[0] - s[0] * .08, b[1] - s[1] * .08]; if (!gap && !self) rail(A, B, a1 + .08, b1 + .08, look?.[2] ?? kind, look?.[3] ?? tint); seg(A, B, Math.min(a1, b1) - t, Math.max(a1, b1) + 1.05);
        });
      // underside
      if (self) return; const at4 = NV.corner({ lv: d.lv, deck: d }); for (const P of U) NV.blocks(P, (a, b, m) => at4(a, b, m)?.map((h) => h - t) ?? null, (c, ci, cj) => { ctx.chunks[cj][ci].mesh.poly([...c].reverse(), [...c].reverse().map((p) => [p[0] / 3, p[1] / 3]), wood ? L.BOARDS : L.CONCRETE, wood ? [90, 74, 58] : DARK, { shade: .6 }); n.under++; });
    });

    // ---- the street above an underpass: portal and ceiling
    const seen = new Set(); for (let o = 0; o < clU.length; o++) if (clU[o] > 0) seen.add(pid0[o] * 32768 + pidM[o]);
    for (const e of seen) {
      const k0 = Math.floor(e / 32768), kM = e % 32768, g = gp[k0]; let X; try { X = pc.intersection(mm(g.p), mm(gp[kM].p)); } catch { continue; }
      const deckAt = (x, y) => { const q = at(x, y); return q >= 0 && clU[q] > 0 ? D[clU[q] - 1] : null; };
      for (const P of X) { if (Math.abs(ringArea(P[0])) < .3) continue; const c = bbox(P[0]); let d = null; for (const [x, y] of P[0]) for (const [a, b] of [[.3, .3], [-.3, .3], [.3, -.3], [-.3, -.3]]) d ??= deckAt(x + a, y + b); d ??= deckAt((c[0] + c[2]) / 2, (c[1] + c[3]) / 2); if (!d) continue;
        const at4 = NV.corner(g), t = d.t; NV.blocks(P, (a, b, m) => at4(a, b, m)?.map((h) => h - t) ?? null, (q, ci, cj) => { ctx.chunks[cj][ci].mesh.poly([...q].reverse(), [...q].reverse().map((p) => [p[0] / 3, p[1] / 3]), L.CONCRETE, [150, 148, 142], { shade: .5 }); n.under++; });
        // where the street goes on over a viaduct (the lanes of the A59 over the Dieze bank): the bridge begins there, no portal and no railing across the road
        const goesOn = (i, o) => { const l = Math.hypot(o[0] - i[0], o[1] - i[1]) || 1, z = own(k0, ...i); for (const r of [0, .8, 1.6, 2.4]) { const x = o[0] + (o[0] - i[0]) / l * r, y = o[1] + (o[1] - i[1]) / l * r; if (NV.dekken(x, y).some((e) => Math.abs(e.z - z) < .6)) return true; } return false; };
        walk(P, (i, o) => { const a = at(...i), b = at(...o); return a >= 0 && b >= 0 && clU[a] > 0 && !goesOn(i, o) && (pidM[b] >= 0 ? pid0[b] < 0 : pid0[b] >= 0 && pid0[b] !== k0 && !W.mask[b] && own(k0, ...i) - own(pid0[b], ...o) > 1.6) ? { key: 1 } : null; } /* outside the tunnel its floor goes on, or a path of level 0 begins */, (p) => [own(k0, ...p)], (a, b, [a1], [b1], v, s) => {
          face(a, b, a1 - t, b1 - t, a1 + .02, b1 + .02, s, L.CONCRETE, CONCRETE, { shade: 1 }); const A = [a[0] - s[0] * .2, a[1] - s[1] * .2], B = [b[0] - s[0] * .2, b[1] - s[1] * .2], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (!fenced(...M)) rail(A, B, a1, b1, 'stad'); seg(A, B, Math.min(a1, b1) - t, Math.max(a1, b1) + 1.05); }); }
    }

    // ---- piers: from the ground to the deck above
    for (const g of gp) { if (!g.pier || !/pijler|pyloon/.test(g.part)) continue; const r = open(g.p[0]), c = bbox(r), x = (c[0] + c[2]) / 2, y = (c[1] + c[3]) / 2; if (!inside([x, y])) continue; const l = NV.dekken(x, y); if (!l.length || mark.some((m) => { const c0 = at(x, y), d = D[(cl1[c0] || cl2[c0]) - 1]; return d && drawn(d, d.lv === 1 ? cl1 : cl2); })) continue; const top = l[0].z - l[0].t + .05, o = at(x, y), wet = o >= 0 && W.mask[o], foot = wet ? W.level[W.mask[o]] - 1 : NV.laag(x, y) - .3; if (top - foot < 1) continue; const ccw = ringArea(r) > 0 ? r : [...r].reverse(); n.pier++;
      for (let i = 0; i < ccw.length; i++) { const a = ccw[i], b = ccw[(i + 1) % ccw.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .05) continue; const s = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]; face(a, b, foot, foot, top, top, s, L.CONCRETE, CONCRETE, { shade: near(x, y, .7) }); segs.push({ a, b, k: WALL.PROP, lo: foot, hi: top }); } }

    // ---- lights on the ceiling of tunnels and underpasses: one every 6 m above the middle of each road or path
    const lane = new Map(); for (let o = 0; o < clU.length; o++) if (clU[o] > 0 && PAVED.has(gp[pidM[o]].c[0])) { let l = lane.get(pidM[o]); if (!l) lane.set(pidM[o], l = []); l.push(o); }
    for (const l of lane.values()) { if (l.length < 60) continue; const N = Math.sqrt(clU.length), X = l.map((o) => o % N), Y = l.map((o) => (o / N) | 0), mx = X.reduce((a, b) => a + b, 0) / l.length, my = Y.reduce((a, b) => a + b, 0) / l.length; let xx = 0, yy = 0, xy = 0; l.forEach((_, i) => { const p = X[i] - mx, q = Y[i] - my; xx += p * p; yy += q * q; xy += p * q; }); const th = Math.atan2(2 * xy, xx - yy) / 2, u = [Math.cos(th), Math.sin(th)], S = new Map();
      l.forEach((o, i) => { const k = Math.floor(((X[i] - mx) * u[0] + (Y[i] - my) * u[1]) / 12), e = S.get(k) ?? [0, 0, 0]; e[0]++; e[1] += X[i]; e[2] += Y[i]; S.set(k, e); }); const v = [-u[1], u[0]], half = ctx.HALF + 64;
      for (const [c, sx, sy] of S.values()) { if (c < 30) continue; const x = sx / c / 2 - half + .25, y = sy / c / 2 - half + .25, o = at(x, y); if (o < 0 || !(clU[o] > 0) || !inside([x, y])) continue; const d = D[clU[o] - 1], z = value(d, x, y) - d.t - .05; if (z !== z || z - NV.laag(x, y) < 1.9) continue; n.light++;
        flat([[-.8, -.12], [.8, -.12], [.8, .12], [-.8, .12]].map(([p, q]) => [x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q, z]), false, L.PLAIN, [255, 252, 240], 1, [0, 0, 1]); } }

    // ---- noise walls: line from the register, height from the laser, panels of 4 m between posts
    const N1 = Math.sqrt(base.length), up = (x, y) => { let m = NaN; const o = at(x, y); if (o < 0) return m; for (const d of [0, 1, -1, N1, -N1]) { const v = ctx.dsm.a[o + d]; if (!(v <= m)) m = v; } return m; };
    for (const o of ctx.bgt('scheiding_lijn')) { if (!/geluidsscherm/.test(o.p.type) || o.level < 0) continue; for (const l of o.lines) {
      const P = [l[0]]; for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 1; k <= m; k++) P.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
      const foot = P.map((p) => (o.level > 0 ? NV.hoogte(p[0], p[1], o.level) : null) ?? NV.rand(p[0], p[1])), hs = []; P.forEach((p, i) => { for (const t of [0, .5]) { const q = P[i + 1] ?? p, v = up(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) - foot[i]; if (v > .8 && v < 8) hs.push(v); } }); hs.sort((a, b) => a - b); const h = Math.max(1.5, Math.min(6, hs[hs.length >> 1] ?? 3));
      for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w < .2 || !inside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])) continue; const s = [(b[1] - a[1]) / w, -(b[0] - a[0]) / w], fa = foot[i], fb = foot[i + 1]; n.noise += w;
        beam(a, b, s, -.09, .09, fa - .3, fb - .3, fa + .5, fb + .5, L.CONCRETE, CONCRETE); beam(a, b, s, -.07, .07, fa + .5, fb + .5, fa + h, fb + h, L.PLAIN, [122, 132, 118]); beam([a[0] - s[1] * .09, a[1] + s[0] * .09], [a[0] + s[1] * .09, a[1] - s[0] * .09], s, -.12, .12, fa - .3, fa - .3, fa + h + .08, fa + h + .08, L.PLAIN, [96, 102, 100]); seg(a, b, Math.min(fa, fb) - .5, Math.max(fa, fb) + h); } } }

    // ---- locks: the gates stand open against the walls (invented: steel leaves with a footway on top)
    for (const K of W.locks ?? []) for (const [g, q] of [[K.a, 0], [K.b, 1]]) for (const side of [1, -1]) { const v = [-K.u[1] * side, K.u[0] * side]; let r = 0; while (r < 14 && ((o) => o >= 0 && W.mask[o])(at(g[0] + K.u[0] * 3 + v[0] * (r + .25), g[1] + K.u[1] * 3 + v[1] * (r + .25)))) r += .25; if (r < 1.5 || !inside(g)) continue;
      const a = [g[0] + v[0] * (r - .3), g[1] + v[1] * (r - .3)], b = [a[0] + K.u[0] * r * 1.1, a[1] + K.u[1] * r * 1.1], lo = Math.min(K.la, K.lb) - .5, top = Math.max(NV.rand(g[0] + v[0] * (r + 1), g[1] + v[1] * (r + 1)), Math.max(K.la, K.lb) + .5) + .1, s = [-v[0], -v[1]];
      beam(a, b, s, 0, .35, lo, lo, top, top, L.PLAIN, GATE); beam(a, b, s, -.1, .6, top, top, top + .12, top + .12, L.CONCRETE, BEAM); rail([a[0] + s[0] * .55, a[1] + s[1] * .55], [b[0] + s[0] * .55, b[1] + s[1] * .55], top + .12, top + .12, 'stad', [220, 220, 214]); }
    // ---- stairs: the floor to walk on is a slope; the steps lie on it (rise of about 0.17 m reckoned from the height, number of steps not counted on photos)
    n.steps = 0; gp.forEach((g, k) => {
      if (g.c?.[0] !== S.STAIRS || g.given || g.roof || g.lv > 1) return; const at0 = g.lv < 0 ? pidM : g.lv ? pid1 : pid0, zAt = (x, y) => { const o = at(x, y); if (o < 0 || at0[o] !== k) return NaN; return g.lv < 1 ? own(k, x, y) : cl1[o] > 0 ? value(D[cl1[o] - 1], x, y) : NaN; }, b = bbox(g.p[0]);
      if ((b[2] - b[0]) * (b[3] - b[1]) > 4000 || !inside([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])) return; const G = []; let all = 0; for (let y = b[1] + .25; y < b[3]; y += .5) for (let x = b[0] + .25; x < b[2]; x += .5) { const z = zAt(x, y), zx = zAt(x + .5, y) - zAt(x - .5, y), zy = zAt(x, y + .5) - zAt(x, y - .5); if (z === z) all++; if (zx === zx && zy === zy && Math.hypot(zx, zy) > .14) G.push([zx, zy]); }
      if (G.length < 2) { if (all > 40 || !all) return; const m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; let best = null; for (let i = 0; i < 16; i++) { const v = [Math.cos(i * Math.PI / 16), Math.sin(i * Math.PI / 16)], q = zAt(m[0] + v[0] * .4, m[1] + v[1] * .4) - zAt(m[0] - v[0] * .4, m[1] - v[1] * .4); if (q === q && Math.abs(q) > .1 && !(Math.abs(q) < Math.abs(best?.[2] ?? 0))) best = [v[0] * q, v[1] * q, q]; } if (!best) return; G.push(best, best); } // narrow stairs: the direction in which it climbs most
      let gx = 0, gy = 0; for (const [x, y] of G) { const l = Math.hypot(x, y); gx += x / l; gy += y / l; } if (Math.hypot(gx, gy) < G.length * .85) return; /* a stairs with a bend */ const l0 = Math.hypot(gx, gy), u = [gx / l0, gy / l0], w = [-u[1], u[0]], T = g.p.map((r) => open(r).map((p) => [p[0] * u[0] + p[1] * u[1], p[0] * w[0] + p[1] * w[1]]));
      const cut = (t) => { const l = []; for (const r of T) for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; if ((p[0] > t) !== (q[0] > t)) l.push(p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0])); } l.sort((p, q) => p - q); const o = []; for (let i = 0; i + 1 < l.length; i += 2) if (l[i + 1] - l[i] > .25) o.push([l[i], l[i + 1]]); return o; };
      const t0 = Math.min(...T[0].map((p) => p[0])), t1 = Math.max(...T[0].map((p) => p[0])), P = (t, v) => [t * u[0] + v * w[0], t * u[1] + v * w[1]], line = []; for (let t = t0 + .03; t < t1; t += .06) { const c = cut(t); let z = NaN; for (const [p, q] of c) { z = zAt(...P(t, (p + q) / 2)); if (z === z) break; } if (z === z) line.push([t, z]); }
      if (line.length < 5) return; const lo = Math.min(...line.map((e) => e[1])), hi = Math.max(...line.map((e) => e[1])), m = Math.round((hi - lo) / .17); if (m < 2 || m > 90) return; const r = (hi - lo) / m, tt = []; let j = 0; for (const [t, z] of line) while (j < m && z >= lo + j * r + .004) { tt[j++] = t; } if (tt.length < m) return; tt.push(line.at(-1)[0]);
      if (tt.some((t, i) => i && t < tt[i - 1])) return; const c = g.c, layer = c[1], col = g.col ?? c[2]; for (let i = 0; i < m; i++) { const z0 = lo + i * r, z1 = z0 + r, a = tt[i], e = i + 1 < m ? tt[i + 1] : Math.min(t1, a + (a - (tt[i - 1] ?? a - .3))); if (e - a < .08) continue; for (const [p, q] of cut(a + .02)) for (const [p2, q2] of cut((a + e) / 2)) { const v0 = Math.max(p, p2) + .03, v1 = Math.min(q, q2) - .03; if (v1 - v0 < .2) continue;
        const A = P(a, v0), B = P(a, v1), E = P(e, v1), F = P(e, v0); face(A, B, z0 - .03, z0 - .03, z1 + .01, z1 + .01, [-u[0], -u[1]], layer, col, { shade: .62 * near(...A) }); flat([[...A, z1 + .01], [...B, z1 + .01], [...E, z1 + .01], [...F, z1 + .01]], true, layer, col, near(...A)); for (const [s0, s1, d] of [[A, F, -1], [B, E, 1]]) face(s0, s1, z0 - .03, z1 - .03, z1 + .01, z1 + .01, [w[0] * d, w[1] * d], layer, col, { shade: .8 * near(...A) }); n.steps++; } }
    });
    return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, Math.round(v)]));
  },
};
