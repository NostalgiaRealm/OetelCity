// Draws a person through verkeer/soep.js: close by a body, a head, hair and things; some way off the same with fewer corners; in the distance one small shape.
//   maakMensen(low)        once, before soep.init: all shapes
//   klaar(look)            looks up the shapes of a look; call it again after changing body, hair or items
//   mens(p, d2)            p = { look, x, y, z, h, anim: [left leg, right leg, left arm, right arm], zon }, d2 = distance to the camera squared
//   fietserVer(p, frame)   rider and bicycle as one shape, for the distance
import { soep, vorm } from './verkeer/soep.js';
import * as P from './people.js';
import { staander, fietser, zitter } from './people-ver.js';

const D = { dicht: 13 * 13, ver: 34 * 34 }, N = {}; // up to where the finest shapes, and from where the one-piece figure
export const VER2 = () => D.ver;
export function maakMensen(low) {
  if (N.klaar) return; N.klaar = true; if (low) { D.dicht = 0; D.ver = 22 * 22; }
  for (const k of [0, 1]) {
    if (low && !k) continue; P.detail(k ? .5 : 1);
    for (const n of Object.keys(P.BODIES)) N[`l${n}${k}`] = vorm(`lijf-${n}-${k}`, P.BODIES[n]());
    N[`kop${k}`] = vorm(`kop-${k}`, P.headGeometry());
    for (const n of P.HAIR_STYLES) N[`h${n}${k}`] = vorm(`haar-${n}-${k}`, P.hairGeometry(n));
    for (const n of P.ITEM_NAMES) N[`d${n}${k}`] = vorm(`ding-${n}-${k}`, P.itemGeometry(n));
  }
  P.detail(1); N.staat = vorm('ver-staat', staander()); N.fietst = vorm('ver-fietst', fietser()); N.zit = vorm('ver-zit', zitter());
}
const HOED = { hijab: 1, cap: 1, beanie: 1, helmet: 1, jet: 1, flatcap: 0x6d6354, hardhat: 0xf6c700, chaperon: 0x6a1420, crown: 0xe8b820, prince: 0xf7f4ea, boer: 0x17171a, poffer: 0xfbfaf6, band: 0x1c2c58 };
const LANG = { robe: 1, skirt: 1 };
export function klaar(L) {
  const van = (k) => [N[`l${L.body}${k}`], N[`kop${k}`], N[`h${L.hair}${k}`], ...L.items.map((i) => N[`d${i}${k}`])];
  L.fijn = N.kop0 === undefined ? van(1) : van(0); L.grof = van(1); const h = HOED[L.hair]; L.verHaar = h === 1 ? L.accent : h ?? L.hairColor; L.verBroek = L.body === 'robe' ? L.top : L.bottom; L.lang = LANG[L.body] ?? 0; return L;
}
const vul = (p, w, h) => { const I = soep.I, L = p.look, a = p.anim; I[0] = p.x; I[1] = p.y; I[2] = p.z; I[3] = -p.h; I[4] = w; I[5] = h; I[6] = w; I[7] = 0; I[10] = L.lean; I[11] = p.rol || 0; I[12] = a[0]; I[13] = a[1]; I[14] = a[2]; I[15] = a[3]; I[16] = L.skin; I[17] = L.top; I[18] = L.bottom; I[19] = L.accent; I[20] = L.hairColor; I[21] = L.face; I[22] = L.headScale; I[23] = p.zon; };
export function mens(p, d2, zit = false) {
  const L = p.look; if (!L.fijn) klaar(L); vul(p, L.width, L.height); const I = soep.I;
  if (d2 > D.ver) { I[18] = L.verBroek; I[20] = L.verHaar; I[10] = 0; if (zit) { I[1] += .9 * L.height - .5; I[12] = I[13] = I[14] = I[15] = 0; I[5] = L.height * 1.08; soep.zet(N.zit); } else soep.zet(N.staat); return; }
  const v = d2 < D.dicht ? L.fijn : L.grof; for (let i = 0; i < v.length; i++) soep.zet(v[i]);
}
export function fietserVer(p, frame) { const L = p.look; if (!L.fijn) klaar(L); vul(p, 1, .55 + L.height * .45); const I = soep.I; I[10] = 0; I[12] = p.anim[0] - 1.12; I[13] = p.anim[1] - 1.12; I[14] = I[15] = 0; I[18] = L.verBroek; I[19] = frame; I[20] = L.verHaar; soep.zet(N.fietst); }
