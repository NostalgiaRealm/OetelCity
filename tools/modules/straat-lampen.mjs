// Lamp posts. MEASURED: the places (31,900 of the municipality, those of the BGT and OpenStreetMap elsewhere). SEEN on photos: the types and which kind of street has which.
// DERIVED: type, height and direction of the arm of each single post, from the road beside it (the register gives a position only).
// extra.lampen of a chunk: [x, y (tile-local), height of the foot, direction of the arm (radians, east = 0, north = PI / 2), type, height of the lamp]
//   type 0 post with a flat dish on top (home zones, footpaths)  1 arm over the road  2 two arms (between two carriageways)  3 old lantern on a post (old town)  4 old lantern on a wall  5 tall mast of a motorway  6 the same with two arms
//   7 lamp on a wire across the street, two numbers more: how far the wire reaches in the direction of the arm and the other way, negative when it ends at a post instead of a wall.
//     SEEN in the 8 cm photos of the old town and of Haverleij: a light dot above the middle of the road, the wire, the shadow of a small bell and no post. DERIVED: which wall holds the wire. INVENTED: height (5.4 m), the posts where no wall is near
import { laag } from '../lib/raw.mjs';
import { PROP, SURFACE as S } from '../../src/world/format.js';
import { wegzoeker, vloer } from './straat/weg.mjs';

const IND = 6; // industrial estates have tall posts, also in a small street
function bouw({ OFF, H, at, niv, bgt, osm, net, props, lampPos, ch, inside, bld, openW, gp, surf, dsm }) {
  for (let i = props.length - 1; i >= 0; i--) if (props[i].t === PROP.LAMP) props.splice(i, 1); lampPos.length = 0; // no invented ones any more
  const P = [], C = new Map(), K = (x, y) => `${Math.floor(x / 4)},${Math.floor(y / 4)}`, voeg = (p, bron) => { if (!p) return; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of C.get(`${Math.floor(p[0] / 4) + i},${Math.floor(p[1] / 4) + j}`) ?? []) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.2) return; const k = K(...p), e = [p[0], p[1], bron]; if (!C.has(k)) C.set(k, []); C.get(k).push(e); P.push(e); };
  for (const f of laag('gemeente/lichtmasten')) voeg(f.point, 0); for (const o of bgt('paal')) if (/lichtmast/.test(`${o.p.plus_type} ${o.p.type}`)) voeg(o.point, 1); for (const o of osm('poi')) if (o.tags.highway === 'street_lamp') voeg(o.point, 2);
  const wegen = wegzoeker(net), vlak = vloer({ niv, H, at, openW }), rijbaan = (x, y) => { const o = at(x, y); return o >= 0 && surf[o] === S.ROAD; };
  /** Both ends of a wire through (x, y): [distance, 1 = a wall high enough, 0 = a post behind the kerb], or null. */
  const draad = (x, y, z, a, h) => { const uit = []; for (const s of [1, -1]) { const c = Math.cos(a) * s, q = Math.sin(a) * s; let e = null, stoep = null; for (let d = .5; d < 10; d += .25) { const o = at(x + c * d, y + q * d); if (o < 0) break; if (bld[o]) { if (dsm.a[at(x + c * (d + .75), y + q * (d + .75))] - z > h + .9) e = [d + .25, 1]; break; } if (stoep === null && ![S.ROAD, S.CYCLE, S.PARKING].includes(surf[o]) && !openW[o]) stoep = d + .45; } e ??= stoep !== null && stoep < 6.5 ? [stoep, 0] : null; if (!e) return null; uit.push(e); } return uit; };
  const ind = laag('gemeente/bedrijventerreinen').flatMap((f) => f.polys ?? []), inP = (x, y, p) => { let c = false; const r = p[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const n = [0, 0, 0, 0, 0, 0, 0, 0], weg = { water: 0, muur: 0, rijbaan: 0 }; let brug = 0, stoep = 0;
  for (const [x0, y0, bron] of P) {
    let x = x0, y = y0; if (!inside([x, y])) continue; const oud = Math.hypot(x + OFF.x - 120, y + OFF.y + 60) < 640, l = wegen(x, y).filter((w) => w.d < 20), w = l[0]; const [vx, vy, z] = vlak(x, y, l); if (vx !== x || vy !== y) { brug++; x = vx; y = vy; } const op = z > (niv.hoogte(x, y, 0) ?? H(x, y)) + .5, kind = w?.e.kind ?? 0;
    // above the middle of the street hangs a lamp on a wire
    const midden = !op && w && kind > 3 && w.d < 1.8, om = (r) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => rijbaan(x + r * Math.cos(k * .785), y + r * Math.sin(k * .785)));
    if (midden && (om(1.2) || (oud && surf[at(x, y)] === S.PEDESTRIAN && w.d < 1.3))) { const a = w.h + Math.PI / 2, h = 5.4, e = draad(x, y, z, a, h); if (e && (om(1.2) || (e[0][1] && e[1][1]))) { const c = ch(x, y); (c.extra.lampen ??= []).push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +a.toFixed(2), 7, h, ...e.map(([d, muur]) => +(muur ? d : -d).toFixed(2))]); n[7]++; e.forEach(([d, muur], i) => { if (muur) return; const u = x + Math.cos(a) * (i ? -d : d), v = y + Math.sin(a) * (i ? -d : d), q = ch(u, v); lampPos.push([u, v]); (q.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((u - q.cx) * 128), Math.round(-(v - q.cy) * 128), 10, Math.round((z - .5) * 64), Math.round((z + 3) * 64)); }); continue; } }
    // elsewhere in the carriageway the place is not exact: the post goes to the nearest kerb, and without one near it stays away
    if (!op && w && w.d < (w.e.w || 5) / 2 - .4 && [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].every(([p, q]) => rijbaan(x + p, y + q))) { let best = null; for (let r = .8; r < 4.4 && !best; r += .3) for (let k = 0; k < 24; k++) { const u = x + r * Math.cos(k * Math.PI / 12), v = y + r * Math.sin(k * Math.PI / 12), q = at(u, v); if (q >= 0 && !rijbaan(u, v) && !bld[q] && !openW[q]) { best = [x + (r + .35) * Math.cos(k * Math.PI / 12), y + (r + .35) * Math.sin(k * Math.PI / 12)]; break; } } if (!best || bld[at(...best)] || rijbaan(...best)) { weg.rijbaan++; continue; } [x, y] = best; stoep++; }
    const o = at(x, y); if (openW[o] && !op) { weg.water++; continue; } let t = 0, h = 4.6, a = w ? w.a : 0;
    let muur = null; if (bld[o] || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => bld[at(x + .6 * Math.cos(k * .785), y + .6 * Math.sin(k * .785))])) { // in or against a building: a lantern on the wall, facing the open side
      let best = 9; for (let k = 0; k < 24; k++) for (let r = .5; r < 3; r += .5) { const u = at(x + r * Math.cos(k * Math.PI / 12), y + r * Math.sin(k * Math.PI / 12)); if (!bld[u] && !openW[u]) { if (r < best) { best = r; muur = { a: 0, r, s: 0, c: 0 }; } if (r === best) { muur.c += Math.cos(k * Math.PI / 12); muur.s += Math.sin(k * Math.PI / 12); } break; } } if (muur) muur.a = Math.atan2(muur.s, muur.c); if (!muur || !oud) { if (!muur || bld[o]) { weg.muur++; continue; } x += Math.cos(muur.a) * .5; y += Math.sin(muur.a) * .5; if (bld[at(x + .45 * Math.cos(muur.a + 1.5), y + .45 * Math.sin(muur.a + 1.5))] || bld[at(x + .45 * Math.cos(muur.a - 1.5), y + .45 * Math.sin(muur.a - 1.5))]) { weg.muur++; continue; } muur = null; }
    }
    if (muur) { let r = 0; while (r < 3 && bld[at(x + Math.cos(muur.a) * r, y + Math.sin(muur.a) * r)]) r += .1; x += Math.cos(muur.a) * (r + .02); y += Math.sin(muur.a) * (r + .02); t = 4; h = 4.1; a = muur.a; }
    else if (w && kind <= 2) { t = 5; h = kind === 1 ? 14 : 11; } else if (w && kind <= 4) { t = 1; h = 8; } else if (w && kind === 5) { t = 1; h = oud ? 6.5 : 7; } else if (oud) { t = 3; h = 4.2; } else if (w && (kind === IND || kind === 8) && ind.some((p) => inP(x, y, p))) { t = 1; h = 7; } else if (!w || w.d > 13) h = 4; else if (kind === 6 && w.e.w >= 5.4) { t = 1; h = 6; }
    if (t === 1 && w.d > 11) { t = 0; h = 4; }
    if ((t === 1 && h > 6.9) || t === 5) { const v = l.find((q) => q.e !== w.e && q.d < 14 && q.d > 2 && Math.abs(Math.cos(q.h - w.h)) > .96 && Math.cos(q.a - w.a) < -.8 && q.e.kind <= 5); if (v) t = t === 5 ? 6 : 2; }
    if (t === 1 || t === 5) { const v = l.filter((q) => q.d < w.d + 4 && q.m > 3).sort((p, q) => q.m - p.m)[0] ?? w; a = Math.atan2(Math.sin(w.a), Math.cos(w.a)); const s = v.h + Math.PI / 2; a = Math.cos(s - a) > 0 ? s : s + Math.PI; } // square to the road
    n[t]++; lampPos.push([x, y]); const c = ch(x, y); (c.extra.lampen ??= []).push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2), +a.toFixed(2), t, h]);
    if (t !== 4) (c.bin.circ ??= { t: 'i16', c: 5, d: [] }).d.push(Math.round((x - c.cx) * 128), Math.round(-(y - c.cy) * 128), Math.round((t > 4 ? .14 : .1) * 128), Math.round((z - .5) * 64), Math.round((z + 3) * 64));
  }
  return `${JSON.stringify(n)} left out ${JSON.stringify(weg)}, moved onto their bridge ${brug}, to the kerb ${stoep}`;
}
export default { naam: 'straat-lampen', volgorde: 7, bouw };
