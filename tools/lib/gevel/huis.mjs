// Houses with a front door of their own: terraced, semi-detached, detached, and upstairs/downstairs flats. The style (data/stijl over catalogus.mjs) says which parts the front has;
// position, width, height, storeys and front side are measured.
import { L } from '../../../src/world/format.js';
import { lim, maal, muurLaag, VOL, SPIEGEL } from './kit.mjs';
import { overVakken, teken, raamLaag } from './delen.mjs';
import { balkons, heeftLoggia, metLoggia } from './balkon.mjs';
import { dakranden, dakLaag } from './dak.mjs';
import { opGrond } from './groot.mjs';
import { ringArea, inRing } from '../geo.mjs';
import { normal } from '../mesh.mjs';

/** Wall materials from low to high for a side of the house, from muur and muur2. */
export function zones(G, lv, goot) {
  const s = G.s, c = G.c, basis = { la: (s.extra ?? []).includes('speklagen') && s.muur?.soort === 'baksteen' ? L.STRIPES : muurLaag(s.muur), col: c.muur }, m = (p) => { const i = (s.muur2 ?? []).findIndex((e) => e?.plek?.includes(p)); return i < 0 ? null : { la: muurLaag(s.muur2[i]), col: c.muur2[i] }; }, top = lv.length > 2 ? lv[lv.length - 2] : null;
  return (w) => { if (w?.kapel && Math.abs(ringArea(w.poly)) < 2) return [w.poly.length === 3 ? { la: dakLaag(G.b)[0], col: G.b.roofCol } : basis]; /* a step between two roof faces, or a chimney that the 3D model caught by half */ if (w?.kapel) return [{ la: c.kapelLaag, col: w.kant === 'voor' || w.kant === 'achter' ? c.kapel : c.kapelZij }]; const k = w?.kant, eind = k === 'links' || k === 'rechts', kop = (eind && m('kopgevel')) || (k === 'achter' && m('achter')) || null, o = []; if (kop) return [kop]; const laag = w && w.z1 < lv[1] + 1 && G.uitbouw?.(w), ub = laag && m('uitbouw'); if (ub) return [ub];
    const bg = m('begane'), bo = m('boven'), tp = m('top'), tg = m('topgevel'); if (bg) o.push({ z: lv[1] - .12, ...bg }); if (bo) { if (!bg) o.push({ z: lv[1] - .12, ...basis }); if (tg) o.push({ z: goot - .05, ...bo }); o.push({ ...(tg ?? bo) }); return o; } if (tp && top) { o.push({ z: top - .12, ...basis }); if (tg) o.push({ z: goot - .05, ...tp }); o.push(tg ?? tp); return o; } if (tg) { o.push({ z: goot - .05, ...basis }); o.push(tg); return o; } o.push(basis); return o; };
}

export default {
  soorten: ['rij', 'tweekap', 'vrijstaand', 'boven-beneden'],
  gevel(b, G) {
    const g = G.g, s = G.s, c = G.c, B = g.blok, x = s.extra ?? [], gr = G.grond('voor'), vl = (Math.abs(gr - (B.vloer ??= gr)) < .3 ? B.vloer : gr) + .1; // rows on flat ground share one floor level
    const goot = b.ground + g.goot, hoogte = goot - vl, oud = g.tijd <= 1 ? .6 : g.tijd === 2 ? .15 : 0, sh = g.lagen > 1 ? lim((hoogte + .12) / g.lagen, 2.5, 3.4 + oud) : lim(hoogte, 2.5, 3.2 + oud), lv = [vl]; for (let i = 1; i <= g.lagen; i++) lv.push(vl + i * sh); G.uitbouw = (w) => w.onGround && w.z1 < vl + 3.9 && g.goot > 4.4;
    const n = g.soort === 'rij' && g.woon > 1 ? Math.max(1, Math.min(g.woon, Math.round(g.br / 4.2))) : 1; // several homes registered as one building
    const deuren = []; G.lv = lv; G.goot = goot; kapellen(G); G.om = !!s.spiegel && (g.i ?? 0) % 2 === 1;
    if (n === 1 && s.begane?.length > 1) { const V = G.vakken('voor', vl + .3, vl + 2.3, .7).filter((v) => opGrond(G, v.w)); if (V.length > 1 && V.length < 5) { const om0 = G.om, twee = g.soort === 'boven-beneden' && s.begane.filter((d) => d === 'deur').length === 2 ? [['deur', 'deur', 'raam-breed'], ['deur', 'raam-breed', 'deur']] : [], K = [s.begane, ...twee].flatMap((l) => [false, true].map((om) => ({ l, om, k: overVakken(om ? [...l].reverse() : l, V, {}).kost + (om === om0 ? 0 : .15) }))).sort((p, q) => p.k - q.k)[0]; G.om = K.om; G.begane = K.l; } } // a front with a recess tells itself where the door is
    // ---- front and back, storey by storey
    for (const kant of ['voor', 'achter']) {
      const achter = kant === 'achter', L0 = G[kant]; if (!L0.length) continue; const u0 = Math.min(...L0.map((w) => w.U0)), u1 = Math.max(...L0.map((w) => w.U0 + w.W)), br = (u1 - u0) / n; if (!achter) { const w = G.voor.filter((w) => w.onGround).sort((p, q) => q.W - p.W)[0]; if (w) G.winkels = G.meld(w, { base: gr, eave: Math.min(w.z1, goot) }); }
      for (let h = 0; h < n; h++) for (let f = 0; f < g.lagen + 1; f++) {
        const grond = f === 0, zolder = f === g.lagen, delen = zolder ? ['raam'] : grond ? (achter ? s.achter : G.begane ?? s.begane) : (achter ? s.achterboven : s.boven); if (!delen?.length) continue; const vloer = lv[f] ?? lv[f - 1] + sh, raamHoog = Math.min(2.4 + oud, sh - .3), hoger = Math.max(0, raamHoog - 2.4), kop = zolder ? vloer + 1.9 : grond ? vl + 2.3 : vloer + raamHoog - .15;
        let V = G.vakken(kant, vloer + (grond ? .3 : .75), kop, .7).filter((v) => v.U1 > u0 + h * br && v.U0 < u0 + (h + 1) * br && (!grond || opGrond(G, v.w))); V = V.map((v) => { const a = Math.max(v.U0, u0 + h * br), e = Math.min(v.U1, u0 + (h + 1) * br); return { ...v, a: v.a + a - v.U0, U0: a, U1: e }; }).filter((v) => v.U1 - v.U0 > .7); if (!V.length) continue;
        if (zolder) { const v = V.sort((p, q) => q.U1 - q.U0 - p.U1 + p.U0)[0], m = (v.U0 + v.U1) / 2 - v.U0; if (v.w.top(v.a + m) < vloer + 2.1 || !v.w.past(v.a + m - .6, v.a + m + .6, vloer + .6, vloer + 1.9)) continue; teken(G, v, { d: 'raam', u0: m - .55, u1: m + .55 }, vloer, { max: vloer + 1.9, lager: -.2, t: achter ? 0 : .09, achter }); continue; }
        const ruim = V.filter((v) => v.U1 - v.U0 > 1.5).length, dl = !grond && heeftLoggia(s, !achter) ? metLoggia(delen) : delen, vol = grond || delen.includes('strook') ? dl : [...dl, ...Array(Math.max(0, ruim - delen.length)).fill('raam')], om = n === 1 ? G.om : s.spiegel && ((g.i ?? 0) + h) % 2 === 1, rij = om !== achter ? [...vol].reverse() : vol, plan = overVakken(rij, V, { rand: B.n > 1 || n > 1 ? .42 : .7, pen: x.includes('penant') ? .42 : 0, slank: s.ramen === 'schuif' && g.tijd <= 1 }); // the back is seen from the other side, so its order turns round
        plan.forEach((P, i) => { const v = V[i], ramen = []; for (const e of P) { const boven = !grond, max = Math.min(v.w.top(v.a + e.u0), v.w.top(v.a + e.u1)) - .16; const uit = teken(G, v, e, vloer, { max: grond ? Math.min(max, vl + sh - .22) : Math.min(max, vloer + raamHoog), hoger, lager: hoger > .3 ? -.12 : 0, spiegel: om !== achter, boven, achter, t: achter && boven ? 0 : achter ? .07 : .1 }); if (uit?.deur && !achter) deuren.push(uit); if (/raam|strook/.test(e.d)) ramen.push(e); } vulling(G, v, ramen, vloer, grond, sh, achter, P); if (!grond && !G.nep) balkons(G, { ...v, B: v.U1 - v.U0 }, P, vloer, v.U1 - v.U0, !achter, 0); if (grond && !achter) scherm(G, v, P, vl, sh, h); });
      }
    }
    // ---- end walls: mostly blank
    for (const kant of ['links', 'rechts']) for (const w of G[kant]) { if (w.onGround && w.W > 2 && w.cut < -900) G.meld(w, { base: b.ground, blind: true }); if (s.zij === 'blind' || w.W < 3.2 || w.blind) continue; const r = (G.seed >> (kant === 'links' ? 1 : 3)) & 7; for (let f = 0; f < g.lagen; f++) { if (s.zij === 'klein' && ((r >> f) & 1)) continue; const veel = s.zij === 'raam' || x.includes('kopramen'), m = w.W * (f ? .5 : .38 + (r & 3) * .08), h = veel ? .55 : .36, z = lv[f] + (veel ? .95 : 1.3), z1 = lv[f] + 2.25; if (w.past(m - h, m + h, z, z1) && w.top(m) > z1 + .2) teken(G, { w, a: 0 }, { d: veel ? 'raam' : 'raam-klein', u0: m - h, u1: m + h }, lv[f], { max: z1, t: 0, achter: true, vlak: true }); } }
    for (const w of G.achter) if (w.onGround && w.W > 2 && w.cut < -900) G.meld(w, { base: b.ground, blind: true });
    if (!G.nep) {
      deuren.forEach((d) => voordeur(G, d, vl)); for (const w of G.voor) { banden(G, w, lv, goot); hoeken(G, w, goot); } pijp(G, goot);
    }
    G.muren(zones(G, lv, goot)); dakranden(G); if (G.winkels) naambord(G, G.winkels, gr); void maal; void x; void c;
  },
};

/** Panels below and between the windows of a storey (muur2 with plek borstwering or tussen). */
export function vulling(G, v, ramen, vloer, grond, sh, achter, plan = ramen) {
  if (G.nep || !ramen.length) return; const s = G.s, c = G.c; (s.muur2 ?? []).forEach((m, i) => {
    if (!m) return; const la = muurLaag(m), col = c.muur2[i]; if (m.plek.includes('trap')) for (const e of plan) if (e.d === 'trap' || (e.d === 'entree' && grond)) { const D = e.d === 'trap' ? [.35, 2.65] : [.02, 2.45], a = Math.max(0, v.a + e.u0 - .32), b = Math.min(v.w.W, v.a + e.u1 + .32), z = grond ? vloer - .3 : vloer - .02, t = Math.min(vloer + sh - .02, v.w.top((a + b) / 2) - .06), p = (p0, p1, q0, q1) => p1 - p0 > .05 && q1 - q0 > .05 && v.w.stof(p0, p1, q0, q1, .025, la, col); p(a, v.a + e.u0, z, t); p(v.a + e.u1, b, z, t); p(v.a + e.u0, v.a + e.u1, z, vloer + D[0]); p(v.a + e.u0, v.a + e.u1, vloer + D[1], t); } // strip of the stairwell, over the full height if (m.plek.includes('borstwering') && !(grond && s.ramen !== 'strook')) for (const e of ramen) { if (e.u1 - e.u0 < .9) continue; const z0 = grond ? vloer + .02 : vloer - .1, z1 = vloer + (/breed/.test(e.d) ? .62 : e.d === 'strook' ? .9 : .85) - .07; if (z1 - z0 > .3) la === L.PANEEL ? paneel(v.w, v.a + e.u0, v.a + e.u1, z0, z1, la, col) : v.w.stof(v.a + e.u0, v.a + e.u1, z0, z1, .025, la, col); }
    const buur = (e) => ramen.includes(e) || /deur|pui|trap/.test(e.d); if (m.plek.includes('tussen') && !grond) for (let k = 0; k + 1 < plan.length; k++) { const a = v.a + plan[k].u1, b = v.a + plan[k + 1].u0; if (buur(plan[k]) && buur(plan[k + 1]) && b - a > .12 && b - a < 2.2) v.w.stof(a, b, vloer + .78, vloer + Math.min(2.4, sh - .3), .025, la, col); }
  }); void achter;
}
const paneel = (w, u0, u1, z0, z1, la, col) => { const n = Math.max(1, Math.round((u1 - u0) / 1.15)), m = (u1 - u0) / n; for (let i = 0; i < n; i++) w.vlak(u0 + i * m, u0 + (i + 1) * m, z0, z1, .025, la, col); };

/** What belongs to a front door: small roof, lamp, step. */
function voordeur(G, d, vl) {
  const { w, u0, u1, z1 } = d, s = G.s, c = G.c, rand = c.rand ?? [226, 223, 213], U = w.U0, onder = (G.g.luifels ?? []).some((l) => l.kant === 'voor' && l.u0 < U + u1 + .5 && l.u1 > U + u0 - .5) || !w.onGround; // (in a porch)
   if ((s.extra ?? []).includes('trap')) w.balk(u0 - .25, u1 + .25, vl - .5, vl - .07, 0, .66, L.PLAIN, [150, 146, 138], { onder: false }); w.balk(u0 - .1, u1 + .1, vl - .5, vl + .02, 0, .32, L.PLAIN, [150, 146, 138], { onder: false });
  if (onder) void 0; /* a measured canopy hangs here already */ else if (s.luifel === 'deur') { const z = Math.min(z1 + .12, G.goot - .25); w.balk(u0 - .22, u1 + .22, z, z + .13, 0, .85, L.PLAIN, rand, { cb: rand }); }
  else if (s.luifel === 'afdak') { const z = z1 + .1, a = Math.max(.05, u0 - .5), b = Math.min(w.W - .05, u1 + .5), p = (u, h, e) => w.p(u, h, e), dk = c.dak ?? [92, 74, 66]; G.poly([p(a, z, 1.05), p(b, z, 1.05), p(b, z + .72, 0), p(a, z + .72, 0)], [[0, 0], [(b - a) / 1.6, 0], [(b - a) / 1.6, .8], [0, .8]], L.PAN_OH, dk); G.poly([p(a, z, 0), p(b, z, 0), p(b, z, 1.05), p(a, z, 1.05)], [[0, 0], [1, 0], [1, 1], [0, 1]], L.PLAIN, rand, { shade: .6 }); G.poly([p(b, z, 1.05), p(b, z, 0), p(b, z + .72, 0)], [[0, 0], [1, 0], [1, 1]], L.PLAIN, rand, { shade: .85 }); G.poly([p(a, z, 0), p(a, z, 1.05), p(a, z + .72, 0)], [[0, 0], [1, 0], [0, 1]], L.PLAIN, rand, { shade: .85 }); w.balk(a, b, z - .12, z, .98, 1.06, L.PLAIN, rand, { zij: false }); }
  const ul = G.om ? u0 - .2 : u1 + .2; if (ul > .15 && ul < w.W - .15 && w.past(ul - .06, ul + .06, vl + 1.7, vl + 1.95, .02)) w.balk(ul - .06, ul + .06, vl + 1.72, vl + 1.94, 0, .12, L.PLAIN, [52, 54, 56], { onder: false }); // lamp (invented)
  const un = ul > u1 ? u1 + .14 : u0 - .3; if (un > .1 && un < w.W - .3 && w.past(un, un + .16, vl + 1.42, vl + 1.54, .02)) w.vlak(un, un + .16, vl + 1.42, vl + 1.54, .025, L.PLAIN, G.seed & 1 ? [44, 66, 120] : [236, 234, 226]); // number plate
}
/** Bands over the width of a front: visible floors, light brick bands, canopy along the row. */
function banden(G, w, lv, goot) {
  const x = G.s.extra ?? [], c = G.c; if (w.W < 2 || !w.onGround) return; const heel = (z) => { for (const h of w.gaten) if (z > h[2] - .02 && z < h[3] + .02) return false; return w.top(.1) > z && w.top(w.W - .1) > z; };
  if (x.includes('betonband')) for (let f = 1; f < lv.length; f++) { const z = lv[f] - .16; if (z < goot + .1 && w.top(w.W / 2) > z + .1) w.vlak(0, w.W, z - .1, z + .1, .015, L.PLAIN, [190, 186, 175]); }
  if (x.includes('spekband')) for (let f = 1; f < lv.length; f++) for (const dz of [-.2, .5]) { const z = lv[f] + dz; if (heel(z) && z < goot - .1) w.vlak(0, w.W, z - .035, z + .035, .012, L.PLAIN, c.band ?? [214, 200, 164]); }
  if (G.s.luifel === 'doorlopend' && w === G.voor.filter((q) => q.onGround).sort((p, q) => q.W - p.W)[0]) w.balk(0, w.W, lv[0] + 2.45, lv[0] + 2.6, 0, .95, L.PLAIN, c.rand ?? [226, 223, 213], { zij: G.g.eind !== 0 });
}
/** Awnings are an owner's choice: some houses have one above the living-room window, where the sun comes. */
const DOEK = [[204, 104, 48], [214, 170, 72], [70, 104, 80], [62, 88, 132], [164, 58, 46], [226, 214, 186]];
function scherm(G, v, P, vl, sh, h) {
  const g = G.g, s = G.s, mix = Math.imul((G.seed + h * 7919) ^ (G.seed >>> 15), 0x85ebca6b) >>> 0, r = (mix >>> 9) % 100, zon = g.voor[1] < .35, wil = (s.extra ?? []).includes('zonwering'); if (G.nep || g.tijd < 2 || !(wil ? r < 70 : zon && r < (g.tijd >= 8 ? 4 : 9))) return; const e = P.find((q) => /breed|erker|strook/.test(q.d)); if (!e || (g.luifels ?? []).some((l) => l.kant === 'voor')) return;
  const w = v.w, a = v.a + e.u0 - .1, b = v.a + e.u1 + .1, z = Math.min(vl + 2.62, vl + sh - .02), d0 = e.d === 'erker' ? .68 : .03, d1 = d0 + .95, z1 = z - .62, c = DOEK[(wil ? g.blok.seed : mix >>> 17) % DOEK.length], p = (u, y, d) => w.p(u, y, d); if (a < .05 || b > w.W - .05) return;
  G.poly([p(a, z1, d1), p(b, z1, d1), p(b, z, d0), p(a, z, d0)], VOL, L.PLAIN, c, { shade: 1 }); G.poly([p(b, z1, d1), p(a, z1, d1), p(a, z, d0), p(b, z, d0)], VOL, L.PLAIN, maal(c, .72), { shade: .8 }); G.poly([p(a, z1 - .18, d1), p(b, z1 - .18, d1), p(b, z1, d1), p(a, z1, d1)], VOL, L.PLAIN, maal(c, .92), { shade: 1 });
}
/** Downpipe at the party wall: one for two houses, and one at the end of a row. */
function pijp(G, goot) {
  const g = G.g, B = g.blok; if (g.plat && g.tijd >= 7) return; const eind = B.n > 1 && g.i === B.n - 1; if (B.n > 1 && g.i % 2 && !eind) return; const l = G.voor.filter((w) => w.onGround && w.W > 1.5), w = l[l.length - 1]; if (!w) return; const u = w.W - (eind || B.n === 1 ? .16 : .05), z0 = G.b.ground - .1, z1 = Math.min(goot, w.top(u - .05)) - .12; if (z1 - z0 < 2 || (G.open0 && w.bodem(u - .05) > z0 + .8) || !w.past(u - .12, u + .02, z0 + .5, z1 - .1, -.03)) return;
  const c = g.tijd >= 5 && g.tijd <= 7 ? [196, 194, 188] : [140, 146, 150], p = (q, z, d) => w.p(q, z, d); w.vlak(u - .09, u, z0, z1, .1, L.PLAIN, c); G.poly([p(u - .09, z0, 0), p(u - .09, z0, .1), p(u - .09, z1, .1), p(u - .09, z1, 0)], VOL, L.PLAIN, maal(c, .85)); G.poly([p(u, z0, .1), p(u, z0, 0), p(u, z1, 0), p(u, z1, .1)], VOL, L.PLAIN, maal(c, .85));
}
/** Piers between the houses, light corner stones, bands of patterned brick. */
function hoeken(G, w, goot) {
  const x = G.s.extra ?? [], c = G.c; if (!w.onGround || w.W < 2) return; const z0 = G.b.ground - .1, zt = (u) => Math.min(goot, w.top(u)) - .05;
  if (x.includes('penant')) for (const [a, b] of [[0, .2], [w.W - .2, w.W]]) if (zt((a + b) / 2) > z0 + 2.2 && w.past(a, b, z0 + .2, zt((a + b) / 2) - .1, -.02)) w.balk(a, b, z0, zt((a + b) / 2), 0, .12, muurLaag(G.s.muur), c.muur, { onder: false, boven: false, cb: c.muur });
  if (x.includes('hoekblokken') && w.W > 3) for (const k of [0, 1]) { const a = k ? w.W - .5 : 0, z = zt(a + .25); if (z - z0 > 2.2 && w.past(a, a + .5, z0 + .2, z - .1, -.02)) w.vlak(a, a + .5, z0 + .3, z, .02, L.HOEKBLOK, c.muur, { uv: k ? [[1, 0], [0, 0], [0, (z - z0 - .3) / 2], [1, (z - z0 - .3) / 2]] : [[0, 0], [1, 0], [1, (z - z0 - .3) / 2], [0, (z - z0 - .3) / 2]] }); }
  if (x.includes('siermetselwerk') && muurLaag(G.s.muur) !== L.PLASTER) for (const z of [goot - .72, G.lv.length > 2 ? G.lv[1] + .06 : null]) { if (z === null || w.top(.1) < z + .55 || w.top(w.W - .1) < z + .55 || w.gaten.some((h) => z + .52 > h[2] - .08 && z < h[3] + .26)) continue; const n = Math.max(1, Math.round(w.W / 1.2)); w.vlak(0, w.W, z, z + .5, .012, L.SIER, c.muur, { uv: [[0, 0], [n, 0], [n, 1], [0, 1]] }); }
}
/** A business at home: a small name board beside the door. */
function naambord(G, lijst, gr) { const w = G.voor.filter((w) => w.onGround).sort((p, q) => q.W - p.W)[0]; if (!w || !lijst.length) return; const p = lijst[0]; G.ctx.shopFront(p, w.P(w.W * .5), [-w.ny, w.nx], [w.nx, w.ny], 2.3, gr, 3.1); }

/** Dormers that the 3D model has: walls that stand on a sloping roof. They get their own material and one row of windows. */
/** Does this wall stand behind a nearly flat roof (an extension or bay)? Then it is the main wall of the upper storey, not a dormer. */
function vlakVoor(b, w) { const [x, y] = w.P(w.W / 2, .35); for (const f of b.f22) if (f.roof && inRing(x, y, f.rings[0])) return normal(f.rings[0])[2] > .87; return false; }
function kapellen(G) {
  const g = G.g, b = G.b; if (g.plat) return; g.kapellen = []; for (const w of G.alle) { if (w.onGround || w.edge || w.W > 9 || w.foot < b.ground + 1.9) continue; const h = w.z1 - w.foot; if (h > 3 || h < .3) continue; if (w.foot < b.ground + g.goot - 1.4 && w.z1 > b.ground + g.goot - .6 && vlakVoor(b, w)) continue; w.kapel = true; if (G.nep || (w.kant !== 'voor' && w.kant !== 'achter') || w.W < .8 || h < .7) continue; const m = w.W > 2 ? .12 : .08, z0 = w.foot + Math.max(.14, h - 1.55), z1 = w.z1 - .2; if (w.top(m) < w.z1 - .1 || w.top(w.W - m) < w.z1 - .1 || z1 - z0 < .35) continue; const n = w.W > 5.4 ? 2 : 1, B = (w.W - m * (n + 1)) / n; for (let i = 0; i < n; i++) { const a = m + i * (B + m), R = raamLaag(G, 'raam', B, z1 - z0); w.vlak(a, a + B, z0, z1, .03, R.la, R.c, { sch: .95 }); } const [x, y] = w.P(w.W / 2, -.8); g.kapellen.push({ x, y, r: w.W / 2 + .4 }); }
}
