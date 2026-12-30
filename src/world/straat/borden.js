// Traffic signs: one pool of flat plates with a layered texture (one layer per face, drawn when a street needs it for the first time) and one of posts. Data: tools/modules/straat-borden.mjs.
import * as THREE from 'three';
import { Builder } from '../furniture.js';
import { cityGeometry } from '../pool.js';
import { HEAD, OUT, INSTANCE, make } from '../materials.js';
import { teken } from './gezichten.js';

const MAX = 224; let P = null, A = null;
/** The layered texture. nr(name) = the layer of a face; when it is full the oldest unused... is not needed: the city has fewer faces than layers, the rest gets the plain plate 0. */
class Atlas {
  constructor(px) { this.px = px; this.m = new Map(); this.c = Object.assign(document.createElement('canvas'), { width: px, height: px }); this.g = this.c.getContext('2d', { willReadFrequently: true }); this.t = new THREE.DataArrayTexture(new Uint8Array(px * px * 4 * MAX), px, px, MAX); Object.assign(this.t, { format: THREE.RGBAFormat, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 4 }); this.t.needsUpdate = true; }
  /** Layer of a face; every call counts as one user, los() ends it. A full texture gives the layer of the face that nobody has used for the longest time. */
  nr(naam) {
    let e = this.m.get(naam); if (e) { e.n++; this.m.delete(naam); this.m.set(naam, e); return e.k; } let k = this.m.size;
    if (k >= MAX) { k = -1; for (const [f, q] of this.m) if (q.n <= 0) { k = q.k; this.m.delete(f); break; } if (k < 0) { e = this.m.get('G11') ?? this.m.values().next().value; e.n++; return e.k; } }
    this.m.set(naam, { k, n: 1 }); const { px, g } = this; g.setTransform(px / 128, 0, 0, px / 128, 0, 0); teken(g, naam); this.t.image.data.set(g.getImageData(0, 0, px, px).data, k * px * px * 4); this.t.addLayerUpdate?.(k); this.t.needsUpdate = true; return k;
  }
  los(naam) { const e = this.m.get(naam); if (e) e.n--; }
}
export const borden = {
  name: 'borden',
  init(world) {
    const low = world.quality === 'low'; A = new Atlas(low ? 64 : 128); const q = new THREE.PlaneGeometry(1, 1);
    const mat = make({ side: THREE.DoubleSide, uniforms: { uBord: { value: A.t } }, vertexShader: `${INSTANCE} varying vec3 vT, vN, vLa; varying float vD; ${HEAD} void main(){ vLa = lamp(iA.xyz + modelMatrix[3].xyz); vec4 v = modelViewMatrix * vec4(place(position), 1.); gl_Position = projectionMatrix * v; vD = -v.z; vN = yaw(vec3(0., 0., 1.)); vT = vec3(uv.x, 1. - uv.y, iB.w); }`,
      fragmentShader: `uniform highp sampler2DArray uBord; varying vec3 vT, vN, vLa; varying float vD; ${HEAD} void main(){ vec4 t = texture(uBord, vT); if (t.a < .5) discard; vec3 n = gl_FrontFacing ? vN : -vN, c = gl_FrontFacing ? t.rgb / t.a : vec3(.66, .68, .69); gl_FragColor = vec4(haze(c * c * (hemi(0.) * .85 + uSunCol * max(dot(n, uSun), 0.) * .7 + vLa * .7 + uLampAan * .10), vD), 1.); ${OUT} }` });
    const paal = (n) => { const b = new Builder(0, 0); b.cone(0, 0, 0, .03, 1, .03, n, [168, 172, 173]); return cityGeometry(b); };
    P = { b: world.pool({ name: 'bord', geo: q, to: low ? 90 : 170, mat }), p: world.pool({ name: 'bordpaal', levels: low ? [{ geo: paal(3), to: 80 }] : [{ geo: paal(6), to: 40 }, { geo: paal(3), to: 140 }] }) };
  },
  load(c) {
    const d = c.x; if (!d || !P) return; const b = d.b, p = d.p, nrs = b.map((q) => A.nr(q[6]));
    P.b.set(c.key, b.length, (i, o) => { const [x, y, z, h, w, u, f] = b[i]; o.x = x + c.ox; o.y = z; o.z = c.oz - y; o.rot = -h; o.sx = w; o.sy = u; o.sz = 1; o.data = nrs[i]; }); P.p.set(c.key, p.length, (i, o) => { const [x, y, z, h] = p[i]; o.x = x + c.ox; o.y = z; o.z = c.oz - y; o.s = 1; o.sy = h; o.sx = o.sz = 1; });
    return () => { P.b.clear(c.key); P.p.clear(c.key); for (const q of b) A.los(q[6]); };
  },
};
