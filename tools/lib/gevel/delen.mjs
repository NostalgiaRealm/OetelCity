// Parts of a front (door, windows, bay, garage ...): their usual sizes, how they are spread over the width, and how each is drawn. Used by houses and flats.
import { L } from '../../../src/world/format.js';
import { lim, maal, muurLaag, VOL, SPIEGEL } from './kit.mjs';

/** Sizes in metres: usual, smallest and largest width; h0 and h1: bottom and top above the floor; p: which one goes first when there is no room (low goes first). */
export const DEEL = {
  deur: { w: 1.02, min: .9, max: 1.1, h0: .03, h1: 2.3, p: 9, rand: .5 }, 'raam-breed': { w: 2.3, min: 1.45, max: 3.3, h0: .62, h1: 2.4, p: 8 }, raam: { w: 1.3, min: .75, max: 1.75, h0: .85, h1: 2.4, p: 6 },
  'raam-smal': { w: .5, min: .4, max: .6, h0: 1.05, h1: 2.3, p: 2, los: .35 }, 'raam-klein': { w: .65, min: .5, max: .8, h0: 1.55, h1: 2.3, p: 2 }, 'raam-frans': { w: 1.15, min: .85, max: 1.6, h0: .05, h1: 2.4, p: 6 }, 'raam-hoog': { w: .8, min: .6, max: 1, h0: .7, h1: 2.4, p: 3 },
  strook: { w: 30, min: 1.8, max: 40, h0: .9, h1: 2.42, p: 8, rand: .12 }, erker: { w: 2.5, min: 2, max: 3.2, h0: 0, h1: 2.6, p: 8 }, garage: { w: 2.45, min: 2.1, max: 2.8, h0: .02, h1: 2.2, p: 8, rand: .7 }, 'garage-dubbel': { w: 4.8, min: 4, max: 5.2, h0: .02, h1: 2.25, p: 8, rand: .7 },
  berging: { w: .98, min: .86, max: 1.05, h0: .03, h1: 2.2, p: 5, rand: .7 }, winkel: { w: 4.5, min: 2, max: 9, h0: .02, h1: 2.9, p: 8 }, entree: { w: 2.3, min: 1.5, max: 3, h0: .02, h1: 2.45, p: 9 }, trap: { w: 2.1, min: 1.1, max: 2.7, h0: .35, h1: 2.65, p: 7 },
  schuifpui: { w: 2.5, min: 1.75, max: 3.2, h0: .04, h1: 2.35, p: 8 }, tuindeur: { w: 1.7, min: 1.35, max: 1.9, h0: .04, h1: 2.35, p: 7 }, achterdeur: { w: .98, min: .86, max: 1.05, h0: .03, h1: 2.25, p: 7, rand: .7 }, keukenraam: { w: 1.4, min: .85, max: 1.9, h0: 1.05, h1: 2.35, p: 5 },
  balkondeur: { w: .98, min: .85, max: 1.1, h0: .04, h1: 2.35, p: 7, los: .4 }, loggia: { w: 3.2, min: 2.2, max: 4.8, h0: 0, h1: 2.6, p: 8, rand: .5 }, blind: { w: 1.2, min: 0, max: 40, h0: 0, h1: 0, p: 1 },
};
// When a part does not fit, a smaller one of the same kind takes its place; only then parts are left out, the least important first.
const KLEINER = { erker: 'raam-breed', 'raam-breed': 'raam', raam: 'raam-klein', 'raam-frans': 'raam-klein', schuifpui: 'tuindeur', tuindeur: 'achterdeur', 'garage-dubbel': 'garage', strook: 'raam-breed', keukenraam: 'raam-klein', loggia: 'balkondeur' };
function passend(delen, B) {
  const l = delen.filter((d) => DEEL[d]); let k = 0; const som = () => l.reduce((a, d) => a + DEEL[d].min, 0) + .24 + (l.length - 1) * .12; while (l.length && som() > B) { let i = -1; l.forEach((d, j) => { if (KLEINER[d] && (i < 0 || DEEL[d].min > DEEL[l[i]].min)) i = j; }); if (i >= 0) { l[i] = KLEINER[l[i]]; k += .5; } else { l.splice(l.reduce((a, d, j) => DEEL[d].p <= DEEL[l[a]].p ? j : a, 0), 1); k += 4; } }
  return [l, k];
}
const SLANK = { raam: { w: 1.05, min: .75, max: 1.2 }, 'raam-breed': { w: 1.75, min: 1.3, max: 2.2 } }; // sash windows in Koningsweg, Julianaplein and Stationsweg: about 1.1 m wide and 2 m high
/** Spreads parts over a width of B metres: [{ d: part, u0, u1 }]. */
export function indeling(delen, B, { rand = .42, tussen = .34, pen = 0, slank = false } = {}) { // pen: brick pier beside a strip of windows; slank: slender sash windows of before 1920
  const l = passend(delen, B)[0].map((d) => ({ d, ...DEEL[d], ...(slank ? SLANK[d] : null) })), som = (k) => l.reduce((a, e) => a + e[k], 0); if (!l.length) return [];
  const kant = (e) => pen && e.d === 'strook' ? pen : (e.rand ?? 1) * rand, g = [kant(l[0])]; for (let i = 1; i < l.length; i++) g.push(Math.min(l[i].los ?? 1, l[i - 1].los ?? 1) * tussen); g.push(kant(l[l.length - 1])); let gs = g.reduce((a, v) => a + v, 0), w = l.map((e) => e.w), vrij = B - gs - som('w');
  if (vrij < 0) { const f = lim(1 + vrij / Math.max(.01, som('w') - som('min')), 0, 1); w = l.map((e) => e.min + (e.w - e.min) * f); } else if (vrij > 0) { const r = l.reduce((a, e) => a + (e.d === 'blind' ? 0 : e.max - e.w), 0), f = r > 0 ? Math.min(1, vrij * .5 / r) : 0; w = l.map((e) => e.d === 'blind' ? e.w : e.w + (e.max - e.w) * f); }
  const over = B - w.reduce((a, v) => a + v, 0), k = over / gs, uit = []; let u = 0; l.forEach((e, i) => { u += g[i] * k; uit.push({ d: e.d, u0: u, u1: u + w[i] }); u += w[i]; }); return uit;
}
/** Spreads parts over several stretches of wall (a front with a recess or projecting part): the split that fits best, order kept. */
export function overVakken(delen, V, opt) {
  if (V.length === 1) return Object.assign([indeling(delen, V[0].U1 - V[0].U0, opt)], { kost: 0 }); const n = delen.length, m = V.length, ds = V.map((v) => v.d ?? v.w?.D ?? 0), dm = Math.min(...ds); let best = null;
  const plaats = (l, v) => { if (ds[v] - dm < .25) return 0; let s = 0; for (const d of l) s += d === 'deur' ? 1.3 : /breed|erker/.test(d) ? -.7 : 0; return s; }; // the part that stands out holds the living room, the door is in the recess
  const kost = (l, B) => { if (!l.length) return B > 1.4 ? 1.2 + B * .6 : .1; const w = l.reduce((a, d) => a + (DEEL[d]?.w ?? 0) + .2, .5); return passend(l, B)[1] + Math.abs(B - Math.min(w, B * 1.4)) * .35; };
  const zoek = (v, i, c, uit) => { if (best && c - .7 * (m - v) >= best[0]) return; if (v === m) { if (i === n && (!best || c < best[0])) best = [c, uit]; return; } for (let j = i; j <= n; j++) zoek(v + 1, j, c + kost(delen.slice(i, j), V[v].U1 - V[v].U0) + plaats(delen.slice(i, j), v), [...uit, delen.slice(i, j)]); }; zoek(0, 0, 0, []);
  return Object.assign(best[1].map((l, v) => indeling(l, V[v].U1 - V[v].U0, opt)), { kost: best[0] });
}

const licht = (c) => c && c[0] + c[1] + c[2] > 580;
/** Texture layer and colour of a window: soort = part name, w and h its size. */
export function raamLaag(G, d, w, h) {
  const s = G.s, c = G.c, r = s.ramen ?? 'breed', wijd = w > 1.72, z = /klein/.test(d) || (w < .85 && h < .95); let n;
  if (r === 'schuif' && /^raam(-breed|-hoog)?$/.test(d) && w < 1.72 && !z) { if ((G.b.year ?? 0) < 1885 || !((G.g.blok.seed >>> 3) % 4)) return { la: L.WIN_T, c: c.draai ?? c.kozijn }; n = 'KLEP_S'; } // after about 1885 mostly one pane below and one above, without glazing bars
  else if (d === 'raam-smal' || w < .68) n = h > 1.7 ? 'HOOG' : z && h < .8 ? 'KLEIN' : 'SMAL'; else if (d === 'raam-hoog') n = 'HOOG'; else if (z) n = 'KLEIN'; else if (h > 1.95) n = w > 1.5 ? 'FRANS2' : 'FRANS'; else if (d === 'keukenraam') n = r === 'roeden' ? 'ROEDEN' : r === 'klep' || r === 'glasinlood' ? 'KLEP_S' : 'KEUKEN'; else if (w > 3.3) n = 'STROOK';
  else n = { groot: wijd ? ((G.seed & 1) ? 'GROOT' : 'GROOT_B') : 'ENKEL', klep: wijd ? 'KLEP' : 'KLEP_S', breed: wijd ? 'BREED' : w > 1.25 ? 'TWEE' : 'ENKEL', staand: wijd ? 'DRIE' : w > 1.2 ? 'TWEE' : 'ENKEL', roeden: 'ROEDEN', strook: wijd ? (w > 2.6 ? 'DRIE' : 'BREED') : w > 1.25 ? 'TWEE' : 'ENKEL', vierkant: wijd ? 'BREED' : 'ENKEL', frans: wijd ? 'DRIE' : 'TWEE', glasinlood: w > 1.65 ? 'LOOD' : 'LOOD_S', schuif: wijd ? 'KLEP' : null }[r] ?? null;
  if (!n) return { la: L.WIN_T, c: c.draai ?? c.kozijn }; const twee = c.draai && licht(c.kozijn) && L['R2_' + n] !== undefined; return { la: L[(twee ? 'R2_' : 'R_') + n], c: twee ? c.draai : c.kozijn };
}
/** Leaf of a front door that fits the era; one choice per complex. */
export const deurLaag = (G) => { const k = (G.g.cx?.seed ?? G.g.blok.seed) >>> 5, t = G.g.tijd, l = [[L.D_KLASSIEK], [L.D_KLASSIEK, L.D_RAAM], [L.D_KLASSIEK, L.D_RAAM, L.D_KLASSIEK], [L.D_RAAM, L.D_RAAM, L.D_GLAS], [L.D_STROOK, L.D_RAAM, L.D_GLAS], [L.D_PLANK, L.D_STROOK, L.D_PLANK], [L.D_STROOK, L.D_PLANK, L.D_RAAM], [L.D_STRAK, L.D_RAAM, L.D_STROOK], G.s.ramen === 'groot' ? [L.D_STRAK] : [L.D_KLASSIEK, L.D_RAAM]][t]; return l[k % l.length]; };

/** Draws one part. v: { w: wall, a: left edge of the stretch }, e: { d, u0, u1 }, vl: floor level (m NAP). o: { max highest top, t reveal (0 = flat), spiegel, boven, achter } */
export function teken(G, v, e, vl, o = {}) {
  const w = v.w, u0 = v.a + e.u0, u1 = v.a + e.u1, D = DEEL[e.d], s = G.s, c = G.c, B = u1 - u0, x = s.extra ?? [], t = o.t ?? .09; if (!D || e.d === 'blind') return null;
  let z0 = vl + D.h0 + (o.lager ?? 0), z1 = Math.min(vl + D.h1 + (o.hoger ?? 0), o.max ?? 1e3); const muur = o.muur ?? c.muur, latei = x.includes('boog') && G.g.tijd <= 1 && !o.vlak && !o.achter ? { boog: true, muur, c: maal(muur, .94) } : x.includes('latei') ? { la: L.PLAIN, c: [198, 192, 180] } : x.includes('rollaag') && muurLaag(s.muur) !== L.PLASTER && !o.vlak ? { c: maal(muur, .94) } : null, lijst = x.includes('neggekant') && !o.achter ? [232, 228, 216] : null;
  const venster = (d = e.d, hv = z1 - z0) => { if (z1 - z0 < .45) return; const R = raamLaag(G, d, B, hv); w.raam(u0, u1, z0, z1, { ...R, t, spiegel: !!o.spiegel, muur, latei, omlijst: lijst, hoog: !!o.boven, dorpel: o.t === 0 ? null : c.dorpel }); };
  switch (e.d) {
    case 'deur': { if (z1 - z0 < 1.9) return null; const nis = s.luifel === 'portiek' && !o.achter, hoog = nis ? Math.min(vl + 2.5, o.max ?? 1e3) : G.g.tijd <= 2 && (o.max ?? 1e3) > vl + 2.8 ? Math.min(vl + 2.72 + (o.hoger ?? 0), (o.max ?? 1e3) - .1) : z1, los = nis && w.past(u0, u1, z0, hoog); w.deur(u0, u1, z0, hoog, { la: deurLaag(G), c: c.deur, kozijn: c.kozijn, spiegel: !!o.spiegel, muur, t: nis ? .75 : Math.max(.08, t) }); if (G.nep) return { deur: true, u0, u1, z1: hoog, w }; if (nis && los && x.includes('boog') && G.g.tijd > 1) w.boog(u0, u1, hoog, muurLaag(s.muur), muur); else if (latei) w.latei(u0, u1, hoog, latei); return { deur: true, u0, u1, z1: hoog, w }; }
    case 'achterdeur': w.deur(u0, u1, z0, z1, { la: L.D_GLAS, c: c.kozijn, kozijn: c.kozijn, spiegel: !!o.spiegel, muur, t: Math.max(.05, t) }); return null;
    case 'berging': w.deur(u0, u1, z0, z1, { la: L.D_BERGING, c: c.garage, kozijn: c.kozijn, spiegel: !!o.spiegel, muur, t: Math.max(.06, t) }); return null;
    case 'garage': case 'garage-dubbel': { if (z1 - z0 < 1.6) return null; const d = w.gat(u0, u1, z0, z1, .12, muur, L.PLAIN, { onder: true }); w.vlak(u0, u1, z0, z1, d, G.g.tijd <= 2 ? L.G_HOUT : G.g.tijd >= 6 ? L.G_SECTIE : L.G_KANTEL, c.garage); return null; }
    case 'entree': { const d = w.gat(u0, u1, z0, z1, .15, muur, L.PLAIN, { onder: true }); w.vlak(u0, u1, z0, z1, d, L.D_ENTREE, c.kozijn, { uv: o.spiegel ? SPIEGEL : VOL }); return { entree: true, u0, u1, z1, w }; }
    case 'schuifpui': case 'tuindeur': case 'balkondeur': { const d = t > 0 ? w.gat(u0, u1, z0, z1, t, muur, L.PLAIN, { onder: true }) : .025; w.vlak(u0, u1, z0, z1, d, e.d === 'schuifpui' ? L.R_PUI : e.d === 'tuindeur' ? L.R_FRANS2 : L.R_FRANS, c.kozijn, { uv: o.spiegel ? SPIEGEL : VOL, sch: .92 }); return null; }
    case 'trap': { z1 = Math.min(vl + D.h1, (o.max ?? 1e3) + .1); const d = w.gat(u0, u1, z0, z1, .08, muur); w.stof(u0, u1, z0, z1, d, G.g.tijd <= 3 && (G.g.blok.seed & 1) ? L.GLASBLOK : L.R_STROOK, G.g.tijd <= 3 && (G.g.blok.seed & 1) ? [200, 200, 196] : c.kozijn); return null; }
    case 'winkel': { const n = Math.max(1, Math.round(B / 2)), m = B / n; for (let i = 0; i < n; i++) w.vlak(u0 + i * m, u0 + (i + 1) * m, z0, z1, .03, i === (G.seed % n) ? L.SHOP_DOOR : L.SHOP, c.kozijn); return null; }
    case 'loggia': { // a balcony inside the outline of the building: a dark recess with glass at the back and the railing in the face of the wall
      if (z1 - z0 < 1.9) return null; const d = w.gat(u0, u1, z0, z1, 1.15, maal(muur, .85), L.PLAIN, { onder: true }), b = s.balkon ?? {}, h = b.hek ?? 'spijlen', k = h === 'glas' && !b.kleur ? [150, 172, 178] : h === 'steen' ? muur : b.kleur ?? [70, 74, 78]; w.vlak(u0, u1, z0, z1, d, B > 2.9 ? L.R_DRIE : L.R_PUI, c.kozijn, { uv: o.spiegel ? SPIEGEL : VOL, sch: d < -.1 ? .56 : .9 });
      if (h === 'spijlen') hekje(G, w, u0, u1, z0, z0 + 1.02, d < -.1 ? -.04 : .06, k); else w.vlak(u0, u1, z0 + .02, z0 + 1.02, d < -.1 ? -.04 : .06, h === 'glas' ? L.PLAIN : h === 'beton' ? L.CONCRETE : h === 'steen' ? L.STEEN : L.PANEEL, k); return null; }
    case 'erker': return erker(G, w, u0, u1, vl, o);
    case 'raam-frans': venster(); if (o.boven && !o.vlak) hekje(G, w, u0, u1, z0, z0 + 1.0); return null;
    default: { venster(); if (x.includes('luiken') && !o.achter && !o.vlak && B < 1.9 && z1 - z0 > .9) { const lb = Math.min(.55, B / 2); for (const [a, k] of [[u0 - lb - .03, 0], [u1 + .03, 1]]) if (w.past(a, a + lb, z0, z1, .02)) w.vlak(a, a + lb, z0 - .02, z1 + .02, .045, L.SHUTTER, c.draai && !licht(c.draai) ? c.draai : c.deur, { uv: k ? SPIEGEL : VOL }); } return null; }
  }
}
/** Bay window: a box with a window in front and at both sides, a panel or bricks below it and a flat roof. */
function erker(G, w, u0, u1, vl, o) {
  const c = G.c, dp = .62, z0 = G.grond0 - .4, zs = vl + .58, z1 = Math.min(vl + 2.45, (o.max ?? 1e3) - .15), sch = (z) => G.sch(z); if (G.nep) return null; const p = (u, z, d) => w.p(u, z, d), R = raamLaag(G, 'raam-breed', u1 - u0, z1 - zs), S = raamLaag(G, 'raam', dp + .7, z1 - zs), m2 = c.erker ?? { la: muurLaag(G.s.muur), col: c.muur };
  w.stof(u0, u1, z0, zs, dp, m2.la, m2.col); w.vlak(u0, u1, zs, z1, dp, R.la, R.c); w.balk(u0 - .06, u1 + .06, zs - .06, zs, dp, dp + .06, L.PLAIN, c.dorpel, { onder: false, zij: false });
  for (const [a, k] of [[u0, 0], [u1, 1]]) { const q = k ? [p(a, z0, dp), p(a, z0, 0), p(a, zs, 0), p(a, zs, dp)] : [p(a, z0, 0), p(a, z0, dp), p(a, zs, dp), p(a, zs, 0)], r = k ? [p(a, zs, dp), p(a, zs, 0), p(a, z1, 0), p(a, z1, dp)] : [p(a, zs, 0), p(a, zs, dp), p(a, z1, dp), p(a, z1, 0)]; G.poly(q, [[0, 0], [dp / 1.76, 0], [dp / 1.76, (zs - z0) / 1.5], [0, (zs - z0) / 1.5]], m2.la, m2.col, { shade: [sch(z0) * .86, sch(z0) * .86, .84, .84] }); G.poly(r, VOL, S.la, S.c, { shade: .86 }); }
  w.balk(u0 - .12, u1 + .12, z1, z1 + .2, 0, dp + .12, L.PLAIN, c.rand ?? [232, 229, 218], { cb: c.rand ?? [232, 229, 218] }); G.poly([p(u0 - .12, z1 + .205, dp + .12), p(u1 + .12, z1 + .205, dp + .12), p(u1 + .12, z1 + .205, 0), p(u0 - .12, z1 + .205, 0)], VOL, L.PLAIN, [122, 122, 120]); return null;
}
/** Low railing right in front of a French window. */
export function hekje(G, w, u0, u1, z0, z1, d = .06, c = G.c.hek ?? [70, 74, 78]) { if (G.nep) return; const druk = G.g.druk, hoog = z0 - G.grond0 > 7 || (druk && w.kant !== 'voor'); // high up, and at the backs of a crowded block: only rails and a few posts
  const q = (a, b, y0, y1) => G.poly([w.p(a, y0, d), w.p(b, y0, d), w.p(b, y1, d), w.p(a, y1, d)], VOL, L.PLAIN, c); q(u0 - .05, u1 + .05, z1 - .05, z1); if (!hoog) q(u0 - .05, u1 + .05, z0 + .08, z0 + .12); if (hoog) for (const f of [.36, .66]) q(u0, u1, z0 + (z1 - z0) * f - .015, z0 + (z1 - z0) * f + .015); const n = hoog ? 1 : Math.max(3, Math.round((u1 - u0) / (z0 - G.grond0 > 4.5 ? .6 : druk ? .45 : .32))); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; q(u - .013, u + .013, z0 + .12, z1 - .05); } }
