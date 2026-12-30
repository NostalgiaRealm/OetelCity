// Open fences and glass: wire mats, bars, chain link, wires, glass screens, clear roofs. The bake gives one record per panel (stream 'hekwerk', written by hek() in tools/lib/spoor/hek.mjs; any bake module may use it).
// The wires are drawn by the shader as the part of a pixel they cover, so a fence is sharp from close by and a thin veil further away, without flicker.
import * as THREE from 'three';
import { HEAD, OUT, INSTANCE, make } from '../materials.js';

const KLEUR = [[.17, .245, .205], [.11, .115, .125], [.56, .585, .575], [.42, .36, .29]], F = 8; // sRGB: green, black, grey, wood
const mat = () => make({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
  // iB = length, height (roof: width), difference in height + 100, kind + 8 * (lean + 1) + 32 * (slope + 32)
  vertexShader: `${INSTANCE} ${HEAD} varying vec2 vU; varying vec3 vL, vC; varying float vD, vH, vN; flat varying float vK; void main(){ float k = mod(iB.w, 8.), lean = mod(floor(iB.w / 8.), 4.) - 1., st = (floor(iB.w / 32.) - 32.) / 16., dak = step(4.5, k); vec3 p = vec3(position.x * iB.x, position.y * iB.y * mix(1., st, dak) + position.x * (iB.z - 100.), position.y * iB.y * mix(.2, 1., dak) * lean); vK = k; vU = vec2(position.x * iB.x, position.y * iB.y); vH = iB.y; vN = iB.x; vec4 v = modelViewMatrix * vec4(yaw(p) + iA.xyz, 1.); vD = -v.z; vec3 n = yaw(mix(vec3(0., 0., 1.), normalize(vec3(0., 1., -lean * st)), dak)); vL = hemi(mix(.1, .8, dak)) * .72 + uSunCol * (.25 + .3 * abs(dot(n, uSun))) + lamp(iA.xyz + modelMatrix[3].xyz) * .6; vC = iC.rgb * iC.rgb; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec2 vU; varying vec3 vL, vC; varying float vD, vH, vN; flat varying float vK; ${HEAD}
  float som(float a, float w){ return floor(a) * w + min(fract(a), w); }
  float lijn(float x, float w){ float f = max(fwidth(x), 1e-4); return clamp((som(x + f * .5, w) - som(x - f * .5, w)) / f, 0., 1.); } // which part of the pixel is wire: x in periods, w = part of a period
  float band(float y, float y0, float y1){ float f = max(fwidth(y), 1e-4); return clamp((min(y + f * .5, y1) - max(y - f * .5, y0)) / f, 0., 1.); }
  void main(){ float a; vec3 c = vC * vL; if (vK < .5) a = 1. - (1. - lijn(vU.x / .05, .12)) * (1. - lijn(vU.y / .2 + .06, .09)); else if (vK < 1.5) a = max(lijn(vU.x / .12, .2), max(band(vU.y, .1, .15), band(vU.y, vH - .09, vH - .04))); else if (vK < 2.5) a = max(1. - (1. - lijn((vU.x + vU.y) / .078, .055)) * (1. - lijn((vU.x - vU.y) / .078, .055)), band(vU.y, vH - .03, vH)); else if (vK < 3.5) a = lijn((vU.y + .12) / .32, .03);
    else if (vK > 4.5) { float r = lijn(vU.x / .62 + .5, .05); a = max(.34, r * .8); c = mix(mix(uSky, vec3(.55, .6, .6), .5) * .62, vC * vL * .5, r * .7); } // clear plastic with thin bars
    else { float r = max(band(vU.y, vH - .07, vH), band(vU.y, 0., .05)); a = max(.24, r); a = max(a, lijn(vU.x / .1 , .03) * .5 * step(.1, vU.y)); c = mix(mix(uSky * .75, vec3(.24, .33, .31), .6), vC * vL, r); }
    a *= 1. - smoothstep(170., 250., vD); if (a < .012) discard; gl_FragColor = vec4(haze(c, vD), a); ${OUT} }` });
let panelen = null, palen = null;
export const hekken = {
  name: 'hekwerk',
  init(world) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); panelen = world.pool({ name: 'hekwerk', geo: g, to: world.quality === 'low' ? 110 : 250, mat: mat(), order: 5 });
    const b = new THREE.BoxGeometry(1, 1, 1); b.translate(0, .5, 0); b.deleteAttribute('uv'); b.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3)); palen = world.pool({ name: 'hekpaal', geo: b, to: world.quality === 'low' ? 80 : 170, mat: 'mesh' });
  },
  load(c) {
    const s = c.streams.hekwerk; if (!s?.length || !panelen) return; const n = s.length / F, D = []; for (let i = 0; i < s.length; i += F) { const ax = c.cx + s[i] / 64, az = c.cz + s[i + 1] / 64, bx = c.cx + s[i + 3] / 64, bz = c.cz + s[i + 4] / 64, code = s[i + 7]; D.push({ ax, az, ay: s[i + 2] / 64, dy: (s[i + 5] - s[i + 2]) / 64, L: Math.hypot(bx - ax, bz - az), rot: Math.atan2(-(bz - az), bx - ax), h: s[i + 6] / 64, k: code & 7, kl: KLEUR[(code >> 3) & 7] ?? KLEUR[0], lean: (code >> 6) & 3, st: ((code >> 8 & 63) ^ 32), bx, bz }); }
    panelen.set(c.key, n, (i, o) => { const p = D[i]; o.x = p.ax; o.y = p.ay; o.z = p.az; o.rot = p.rot; o.sx = p.L; o.sy = p.h; o.sz = p.dy + 100; o.data = p.k + 8 * p.lean + 32 * p.st; [o.r, o.g, o.b] = p.kl; });
    const P = [], end = new Set(); D.forEach((p) => { if (p.k < 4) end.add(`${p.ax.toFixed(1)},${p.az.toFixed(1)}`); }); for (const p of D) { if (p.k > 3) continue; P.push([p.ax, p.ay, p.az, p]); if (!end.has(`${p.bx.toFixed(1)},${p.bz.toFixed(1)}`)) P.push([p.bx, p.ay + p.dy, p.bz, p]); } // a post at the start of each panel, and at the end of the last one
    palen.set(c.key, P.length, (i, o) => { const [x, y, z, p] = P[i], w = p.k === 3 ? .09 : p.k === 2 ? .05 : .06; o.x = x; o.y = y - .15; o.z = z; o.rot = p.rot; o.sx = o.sz = w; o.sy = p.h + .2; [o.r, o.g, o.b] = p.kl; });
    return () => { panelen.clear(c.key); palen.clear(c.key); };
  },
};
