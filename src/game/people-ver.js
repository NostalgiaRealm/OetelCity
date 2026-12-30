// People and cyclists in the distance: one small shape each, about a hundred triangles, with the same colours and the same swing of arms and legs as the real figure.
import { Bouw, SLOT as S, GEWRICHT as G } from './verkeer/soep.js';
import { HIP, SHOULDER } from './people.js';

const torso = (b, dy = 0, dz = 0, lean = 0) => {
  const y0 = .9 + dy, y1 = 1.44 + dy, z1 = dz - lean, ring = (y, w, d, z) => [[-w, y, z], [-w * .5, y, z - d], [w * .5, y, z - d], [w, y, z], [w * .5, y, z + d], [-w * .5, y, z + d]];
  b.stof(S.C2); const a = ring(y0, .165, .11, dz), c = ring(y0 + .32, .2, .125, dz - lean * .6), d = ring(y1, .13, .08, z1);
  for (const [p, q] of [[a, c], [c, d]]) for (let i = 0; i < 6; i++) b.quad(p[(i + 1) % 6], p[i], q[i], q[(i + 1) % 6]);
  const h = [0, 1.63 + dy, z1 - (lean ? .06 : 0)]; b.stof(S.C1).bol(.115, .145, .13, h[0], h[1] + .01, h[2] - .012, 6, 4); b.stof(S.C5).bol(.127, .125, .135, h[0], h[1] + .055, h[2] + .028, 6, 3);
};
/** Walking or standing. */
export function staander() {
  const b = new Bouw(); torso(b);
  for (const [s, been, arm] of [[-1, G.BEEN_L, G.ARM_L], [1, G.BEEN_R, G.ARM_R]]) {
    b.vast(been, 0, HIP, 0, .49).stof(S.C3).staaf([s * .095, .94, 0], [s * .095, .5, 0], .095, 4, .068).vast(been, 0, HIP, 0, .49).staaf([s * .095, .5, 0], [s * .095, .06, .01], .066, 4, .05).stof(S.VAST, 0x2a2420).box(.1, .08, .24, s * .095, .045, -.04);
    b.vast(arm, 0, SHOULDER, 0).stof(S.C2).staaf([s * .215, 1.42, 0], [s * .245, .87, -.03], .058, 4, .042).stof(S.C1).box(.06, .1, .07, s * .25, .82, -.04);
  }
  return b;
}
/** Somebody on an ordinary bicycle, both in one; colour 4 is the bicycle. y = 0 is the road; what moves: left leg, right leg. */
export function fietser() {
  const b = new Bouw(); for (const z of [-.55, .55]) b.vast().stof(S.VAST, 0x26262a).schijf(-.012, .34, z, .28, .35, 10, 1).schijf(.012, .34, z, .28, .35, 10, -1);
  b.stof(S.C4); const t = (a, c, r = .03) => b.staaf([0, ...a], [0, ...c], r, 3); t([.34, .55], [.3, .05]); t([.3, .05], [.82, -.36]); t([.3, .05], [.9, .22]); t([.34, -.55], [1.04, -.36]); b.stof(S.VAST, 0x26262a).box(.54, .04, .05, 0, 1.06, -.34).box(.14, .06, .28, 0, .93, .24);
  torso(b, .06, .2, .16);
  for (const [s, been] of [[-1, G.BEEN_L], [1, G.BEEN_R]]) { const k = [s * .1, .72, -.2]; b.vast(been, 0, .96, .2).stof(S.C3).staaf([s * .1, .99, .2], k, .085, 4, .065).staaf(k, [s * .1, .33, .02], .062, 4, .045).vast().stof(S.C2).staaf([s * .2, 1.44, .06], [s * .24, 1.1, -.3], .05, 4, .035); }
  return b;
}
/** Sitting on a chair or bench: the seat is at y = .5, the back towards +z. */
export function zitter() { const b = new Bouw(); torso(b, -.42, 0); for (const s of [-1, 1]) { b.stof(S.C3).staaf([s * .1, .56, 0], [s * .1, .56, -.42], .08, 4, .065).staaf([s * .1, .56, -.42], [s * .1, .06, -.42], .062, 4, .05).stof(S.C2).staaf([s * .21, .98, 0], [s * .2, .72, -.26], .052, 4, .04); } return b; }
