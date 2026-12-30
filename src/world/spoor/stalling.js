// Parked bikes: one shape in two levels of detail, thousands at once. The bake gives them in the stream 'fietsen' (fiets() in tools/lib/spoor/station.mjs): x, z (1/128 m from the middle of the chunk), foot (1/64 m NAP), direction of the front wheel (1/10000 rad, east to north), colour.
import * as THREE from 'three';

const KLEUR = [[.13, .13, .14], [.13, .13, .14], [.16, .16, .17], [.1, .1, .11], [.2, .26, .42], [.16, .3, .24], [.5, .52, .54], [.68, .7, .7], [.6, .16, .14], [.42, .6, .7], [.3, .3, .32], [.78, .76, .7]]; // sRGB, invented: most Dutch bikes are black
function maak(fijn) {
  const P = [], N = [], C = [], band = [.07, .07, .075], wit = [1, 1, 1], zadel = [.12, .1, .09], tri = (a, b, c, k) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; for (const p of [a, b, c]) { P.push(...p); N.push(...n.map((v) => v / l)); C.push(...k); } }, quad = (a, b, c, d, k, twee) => { tri(a, b, c, k); tri(a, c, d, k); if (twee) { tri(c, b, a, k); tri(d, c, a, k); } };
  const buis = (a, b, r, k, m = 3) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), t = d.map((v) => v / l), h = Math.abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1], u = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]], ul = Math.hypot(...u), e = u.map((v) => v / ul), f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], q = (p, i) => { const c = Math.cos(i * 2 * Math.PI / m) * r, s = Math.sin(i * 2 * Math.PI / m) * r; return p.map((v, j) => v + e[j] * c + f[j] * s); }; for (let i = 0; i < m; i++) quad(q(a, i), q(a, i + 1), q(b, i + 1), q(b, i), k); };
  const wiel = (x, n) => { for (let i = 0; i < n; i++) { const p = (j, r) => [x + Math.cos(j * 2 * Math.PI / n) * r, .35 + Math.sin(j * 2 * Math.PI / n) * r, 0]; quad(p(i, .29), p(i, .35), p(i + 1, .35), p(i + 1, .29), band, true); } };
  for (const x of [-.54, .54]) wiel(x, fijn ? 10 : 6);
  const as = [-.08, .3, 0], kop = [.36, .86, 0]; buis(as, [-.22, .9, 0], .02, wit); buis(as, kop, .022, wit); buis([.4, .8, 0], [.54, .35, 0], .018, wit);
  if (fijn) { buis([-.17, .68, 0], kop, .018, wit); buis(as, [-.54, .35, 0], .016, wit); buis([-.54, .35, 0], [-.2, .8, 0], .014, wit); buis(kop, [.32, 1.06, 0], .014, zadel); buis([-.72, .72, 0], [-.3, .74, 0], .05, zadel, 4); buis([-.38, .95, 0], [-.1, .95, 0], .055, zadel, 4); for (const z of [-1, 1]) buis([.32, 1.06, .02 * z], [.22, 1.06, .29 * z], .014, zadel); } else { buis([-.38, .95, 0], [-.1, .95, 0], .05, zadel); buis([.3, 1.05, -.28], [.3, 1.05, .28], .018, zadel); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}
let pool = null;
export const stalling = {
  name: 'fietsen',
  init(world) { const laag = world.quality === 'low'; pool = world.pool({ name: 'fietsen', levels: [{ geo: maak(true), to: laag ? 14 : 34 }, { geo: maak(false), to: laag ? 60 : 130 }], mat: 'mesh' }); },
  load(c) { const s = c.streams.fietsen; if (!s?.length || !pool) return; pool.set(c.key, s.length / 5, (i, o) => { const k = i * 5; o.x = c.cx + s[k] / 128; o.z = c.cz + s[k + 1] / 128; o.y = s[k + 2] / 64; o.rot = s[k + 3] / 10000; [o.r, o.g, o.b] = KLEUR[s[k + 4] % 12]; }); return () => pool.clear(c.key); },
};
