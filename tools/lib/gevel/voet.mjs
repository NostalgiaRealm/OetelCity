// The foot of outer walls that hang a little above the ground. Where the ground lies lower than the floor of the 3D model (a car park below street level, a ramp), the wall ended in the air.
import { normal } from '../mesh.mjs';
import { opGrond } from './doorgang.mjs';

const VRIJ = 2.2; // lower than this nobody walks below it
/** Height to run the wall down to, or null: it stands on the ground already, one can walk below it, or another wall of the building stands below it. P(u, d): a point along the wall (u: 0..W, d: metres in front of it), z0: bottom of face f of building b. */
export function voet(b, f, n, H, P, W, z0) {
  if (!f.edge || !(z0 > -900)) return null; if ([.2, .5, .8].filter((t) => opGrond(...P(W * t, -.5))).length < 2) return null; /* an overhang or an open car park */ const h = [.12, .5, .88].map((t) => H(...P(W * t, .4))); if (z0 < Math.min(...h) + .05 || z0 > Math.max(...h) + VRIJ) return null;
  const [x, y] = P(W / 2, 0), z = z0 - .25; f.onderaan ??= b.f22.some((g) => { if (g === f || g.roof || g.onder) return false; const m = normal(g.rings[0]), r = g.rings[0]; if (m[3] < .05 || m[0] * n[0] + m[1] * n[1] < .97 || Math.abs((x - r[0][0]) * m[0] + (y - r[0][1]) * m[1]) > .2) return false;
    const u = (p) => p[0] * -m[1] + p[1] * m[0], q = u([x, y]); let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][2] > z) !== (r[j][2] > z) && q < (u(r[j]) - u(r[i])) * (z - r[i][2]) / (r[j][2] - r[i][2]) + u(r[i])) c = !c; return c; });
  return f.onderaan ? null : Math.min(...h, H(...P(0)), H(...P(W)), z0) - .5;
}
