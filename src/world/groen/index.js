// Trees and shrubs in the browser. Bake: tools/modules/groen-bomen.mjs; shapes: model.js; species: soorten.js.
// One tree is one row of 7 numbers. Three versions: near (every leaf mass, on 'high' and 'medium'), middle, and a picture that turns with you. The pictures are made at the start from the
// near shapes themselves, so the change is hard to see. All in pools: one draw call per shape, one for all pictures together.
import * as THREE from 'three';
import { L } from '../format.js';
import { make, HEAD, OUT, INSTANCE, env } from '../materials.js';
import { BLAD_M } from './lagen.js';
import { groei } from './model.js';
import { MODELLEN, BLADEREN, SCHORS, SCHORSEN, VORMEN, MODEL_VAN } from './soorten.js';

/** Distances (m) to which the near and the middle shape are used, by quality, and the size of a picture (px). */
const VER = { high: [38, 135, 256], medium: [24, 95, 192], low: [0, 48, 128] }, STRUIK = { high: [16, 90], medium: [10, 65], low: [0, 34] };
const NM = MODELLEN.length, KOL = 8, RIJ = 4, RAND = 1.2, HOOG = 1.06; // picture sheet: 8 x 4 pictures, each 1.2 crown widths wide and 1.06 tree heights high
const stamFactor = MODELLEN.map(([v]) => { const f = VORMEN[v]; return f.r / (.011 * f.H + .013 * f.W); });
const BLOEM = [[240, 238, 226], [222, 132, 160], [140, 104, 172], [232, 204, 84], [196, 62, 66], [116, 138, 200]]; // white, pink, purple, yellow, red, blue

const KLEUR = `uniform vec4 uSchors[16]; uniform vec4 uBlad[8]; uniform vec3 uBloem[6];`;
const uniforms = () => ({
  uSchors: { value: Array.from({ length: 16 }, (_, i) => { const [k, g] = SCHORS[SCHORSEN[i]] ?? SCHORS.grof; return new THREE.Vector4(...k.map((v) => (v / 255) ** 2), g); }) },
  uBlad: { value: BLADEREN.map((k) => new THREE.Vector4(L[k], 1 / BLAD_M[k], 0, 0)) }, uBloem: { value: BLOEM.map((k) => new THREE.Vector3(...k.map((v) => (v / 255) ** 2))) },
});
// light on leaves: a sun that shines a little through the crown, the sky from above, dark in the heart of the crown (ao)
const LICHT = `vec3 lichtBlad(vec3 n, float ao, vec3 la){ float z = clamp(dot(n, uSun) * .66 + .34, 0., 1.); return hemi(n.y) * (.2 + .6 * ao) + uSunCol * z * smoothstep(.34, .98, ao) * 1.02 + la * (.15 + .38 * ao); }`; // la = light of the street lamps

/** Near and middle shape. PLAAT: writes what the picture needs (brightness, leaf or wood, light) instead of a colour. */
const boomMat = (aa, plaat) => make({ side: THREE.DoubleSide, uniforms: { ...uniforms(), uFijn: { value: plaat ? .5 : 1 } }, defines: { ...(aa && !plaat && { AA: 1 }), ...(plaat && { PLAAT: 1 }) }, alphaToCoverage: aa && !plaat,
  // the alpha of the picture on screen stays 1 also where a leaf edge covers half a pixel
  ...(aa && !plaat && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
  vertexShader: `attribute vec4 gP, gO, gN, gU; attribute vec2 gT; ${INSTANCE} uniform float uTime, uFijn; ${KLEUR} varying vec2 vT, vU; varying vec3 vC, vL; varying float vD; flat varying vec3 vK; flat varying vec3 vB; varying float vA; varying vec2 vS; ${HEAD} ${LICHT}
  void main(){ vec4 P = gP / 16384.; float blad = gO.w, code = floor(iB.w), ks = mod(code, 16.), kb = mod(floor(code / 16.), 8.), w = iB.x, h = iB.y, b = iB.z, C = max(h - b, .05), eff = pow(w * w * C, .33333), ao = gN.w / 127.;
    vec3 p = vec3(P.x * w, P.z < 0. ? (P.z + 1.) * b : b + P.z * C, P.y * w) + gO.xyz / 16384. * (blad > .5 ? eff : fract(iB.w) * 2.);
    vec2 wind = vec2(sin(uTime * 1.1 + iA.x * .21 + iA.z * .13), sin(uTime * 1.37 + iA.z * .23)); p = yaw(p) + iA.xyz; p.xz += wind * P.w * min(h, 14.) * .007 + blad * .022 * sin(uTime * vec2(2.7, 3.3) + gU.zw * .3 + p.xz);
    vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vS = gl_Position.xy / max(gl_Position.w, .1); vec3 n = normalize(yaw(gN.xyz)); vU = gU.xy / 127.; vA = ao; vB = vec3(-1.);
    if (blad > .5) { vec4 B = uBlad[int(kb)]; vK = vec3(B.x, 1., 0.); vT = gT * vec2(1., -1.) / 2048. * eff * B.y * uFijn + gU.zw / 127.; vC = iC.rgb * iC.rgb; vL = lichtBlad(n, ao, lamp(p + modelMatrix[3].xyz)); if (ks > 9.5) vB = uBloem[int(ks) - 10]; }
    else { vec4 S = uSchors[int(ks > 9.5 ? 0. : ks)]; vK = vec3(${L.SCHORS}., 0., 0.); vT = vec2(gT.x / 2048. * .46 + .02 + S.w * .5, gT.y / 2048.); vC = S.rgb; float s = P.z < 0. ? mix(.95, .3, smoothstep(-.75, -.1, P.z)) : .34 * ao + .08; vL = hemi(n.y) * mix(.62, .4, step(0., P.z)) + uSunCol * max(dot(n, uSun), 0.) * s + lamp(p + modelMatrix[3].xyz) * .7; } }`,
  fragmentShader: `varying vec2 vT, vU; varying vec3 vC, vL; varying float vD; flat varying vec3 vK; flat varying vec3 vB; varying float vA; varying vec2 vS; ${HEAD}
  void main(){ vec4 t = texture(uTex, vec3(vT, vK.x), -.6); float a = 1.; if (vK.y > .5) { float rand = mix(.2, 1.02, smoothstep(.35, 1., length(vU) + (.55 - texture(uTex, vec3(vT * .23, vK.x)).a) * .75)); a = clamp((t.a - rand) / max(fwidth(t.a), .05) + .5, 0., 1.); }
    #ifndef PLAAT
      // a crown between the camera and the player lets him be seen: in the middle of the screen leaves go away within about 5 m, at the edges only right in front of the lens
      float zicht = min(smoothstep(.6, 1.8, vD), max(smoothstep(3., 7., vD), vK.y > .5 ? smoothstep(.3, .8, length(vS)) : smoothstep(.1, .28, length(vS)))); // a trunk only when it stands right before him
    #else
      float zicht = 1.;
    #endif
    #ifdef AA
      a *= zicht; if (a < .03) discard;
    #else
      if (a < .5 || fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.0671106, .0058372)))) >= zicht + .001) discard; a = 1.;
    #endif
    #ifdef PLAAT
      gl_FragColor = vec4(t.g, vK.y, vA, 1.);
    #else
      vec3 c = vC * t.rgb * 2.; if (vB.x >= 0.) { vec2 q = floor(vT * 7.); float k = fract(sin(dot(q, vec2(12.99, 78.23))) * 43758.5); c = mix(c, vB * (.55 + t.g), step(.62, k) * smoothstep(.55, .8, t.a) * smoothstep(.6, .85, vA)); }
      gl_FragColor = vec4(haze(c * vL, vD), a); ${OUT}
    #endif
  }` });

/** The picture in the distance: two quads (stem and crown apart, so that every crown base fits) that turn to the camera. */
const verMat = (aa, blad) => make({ uniforms: { ...uniforms(), uBladen: { value: blad } }, defines: aa ? { AA: 1 } : {}, alphaToCoverage: aa, side: THREE.DoubleSide,
  ...(aa && { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
  vertexShader: `attribute vec3 gQ; ${INSTANCE} ${KLEUR} uniform float uVoet[${NM}]; varying vec2 vU, vS; varying vec3 vC, vH, vR, vO, vLa; varying float vD; ${HEAD}
  void main(){ float m = floor(iB.w / 16.), ks = mod(iB.w, 16.), h = iB.y, b = iB.z, k = gQ.y; vec3 p0 = iA.xyz + modelMatrix[3].xyz, naar = normalize(cameraPosition - p0 - vec3(0., h * .5, 0.)); vec2 d = normalize(naar.xz + 1e-4); vec3 r = vec3(d.y, 0., -d.x), op = normalize(vec3(0., 1., 0.) - vec3(d.x, 0., d.y) * max(naar.y, 0.) * .8);
    float y = k < .5 ? 0. : k < 1.5 ? b : h * 1.04, v = k < .5 ? 0. : k < 1.5 ? uVoet[int(m)] : 1.04, kant = iA.w > 3.1416 ? -1. : 1.; vec3 p = iA.xyz + r * gQ.x * iB.x * ${RAND / 2} + op * y; vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; vD = -q.z;
    vU = vec2((mod(m, ${KOL}.) + .5 + gQ.x * kant * .492) / ${KOL}., (floor(m / ${KOL}.) + (v + .02) / ${HOOG}) / ${RIJ}.); vS = vec2(gQ.x * ${RAND}, k < 1.5 ? -1. : 1.); if (k < .5) vS.y = -2.; vC = iC.rgb * iC.rgb; vH = uSchors[int(min(ks, 9.))].rgb; vR = r; vO = op; vLa = lamp(p0 + op * y * .75); }`,
  fragmentShader: `uniform sampler2D uBladen; varying vec2 vU, vS; varying vec3 vC, vH, vR, vO, vLa; varying float vD; ${HEAD} ${LICHT}
  void main(){ vec4 t = texture2D(uBladen, vU); float a = smoothstep(.22, .5, t.a);
    #ifdef AA
      if (a < .03) discard;
    #else
      if (a < .5) discard; a = 1.;
    #endif
    t.rgb /= max(t.a, .05); vec2 s = clamp(vS, -1., 1.); vec3 n = normalize(vR * s.x * .95 + vO * (s.y * .7 + .2) + cross(vR, vO) * sqrt(max(0.05, 1. - s.x * s.x)) * .75); vec3 lb = lichtBlad(n, clamp(t.b, 0., 1.), vLa), lh = hemi(n.y) * .55 + uSunCol * max(dot(n, uSun), 0.) * .35 + vLa * .6;
    vec3 c = mix(vH * lh, vC * lb, clamp(t.g, 0., 1.)) * t.r * 2.; gl_FragColor = vec4(haze(c, vD), a); ${OUT} }` });

/** fijn: scale of the leaf texture. Far away single leaves would blur into flat discs, so the simpler shapes show bigger tufts. */
const vorm = (l, fijn = 1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 0]), 3)); for (const [k, a, n] of [['gP', l.P, 4], ['gO', l.O, 4], ['gN', l.N, 4], ['gU', l.U, 4], ['gT', fijn === 1 ? l.T : l.T.map((v, i) => l.O[(i >> 1) * 4 + 3] ? Math.round(v * fijn) : v), 2]]) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setIndex(new THREE.BufferAttribute(l.I, 1)); return g; };
const plaatVorm = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 0]), 3)); g.setAttribute('gQ', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, 2, 0, 1, 2, 0]), 3)); g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]); return g; };
const leeg = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 1, 0]), 3)); g.setIndex([0, 0, 0]); return g; };

const S = { pools: null, struiken: null, ver: null, blad: null, taken: [], klaar: false };
/** One row: x, z (1/8 m from the middle; shrubs of a chunk 1/32 m), height, width, crown base (1/16 m), example + bark * 32 + leaf * 512, colour 5-5-5 bits. */
const lees = (d, i, schaal, ox, oz, o) => { const k = i * 7, code = d[k + 5], c = d[k + 6]; o.x = ox + d[k] / schaal; o.z = oz + d[k + 1] / schaal; o.sy = d[k + 2] / 16; o.sx = d[k + 3] / 16; o.sz = Math.max(.02, d[k + 4] / 16); o.r = (c >> 10 & 31) / 31; o.g = (c >> 5 & 31) / 31; o.b = (c & 31) / 31; const h = Math.sin(o.x * 12.9898 + o.z * 78.233) * 43758.5453; o.rot = (h - Math.floor(h)) * 6.2832; return code; };
/** On a phone every species has one shape instead of two: half the draw calls. */
const EERST = MODELLEN.map(([v]) => MODEL_VAN[v][0]), enkel = (m) => S.q === 'low' ? EERST[m] : m;

function tekenPlaten(renderer) { // every example once, side by side
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, KOL, RIJ, 0, -4, 4), mat = boomMat(false, true), weg = []; cam.position.set(0, 0, 0);
  S.vormen.forEach((m, i) => { if (!m) return; const [v] = MODELLEN[i], f = VORMEN[v], g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(m.g.attributes)) g.setAttribute(k, a); g.setIndex(m.g.index); g.instanceCount = 1; const at = (a) => new THREE.InstancedBufferAttribute(new Float32Array(a), 4);
    g.setAttribute('iA', at([0, 0, 0, .6])); g.setAttribute('iB', at([f.W, f.H, f.B, BLADEREN.indexOf(f.blad) * 16 + Math.min(.999, f.r / 2)])); g.setAttribute('iC', at([1, 1, 1, 1])); const q = new THREE.Mesh(g, mat); q.frustumCulled = false; q.matrixAutoUpdate = false;
    q.matrix.makeScale(1 / (f.W * RAND), 1 / (f.H * HOOG), .5 / f.W); q.matrix.setPosition(i % KOL + .5, Math.floor(i / KOL) + .02 / HOOG, 0); scene.add(q); weg.push(g); });
  const T = S.blad, oud = renderer.getRenderTarget(), kleur = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), auto = renderer.autoClear; renderer.setRenderTarget(T); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(oud); renderer.setClearColor(kleur, al); renderer.autoClear = auto; for (const g of weg) g.dispose(); mat.dispose();
}

export const groen = {
  name: 'groen', replaces: ['trees', 'farTrees'],
  async init(world) {
    const q = world.quality, [n1, n2, px] = VER[q], [s1, s2] = STRUIK[q], aa = !!world.renderer?.getContextAttributes?.()?.antialias, mat = boomMat(aa, false), adem = () => new Promise((ok) => setTimeout(ok, 0)); S.vormen = []; S.q = q;
    S.blad = new THREE.WebGLRenderTarget(KOL * px, RIJ * px, { samples: q === 'low' ? 0 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace, depthBuffer: true });
    S.pools = []; S.struiken = []; let t = performance.now(); for (let i = 0; i < NM; i++) { if (enkel(i) !== i) { S.vormen.push(null); S.pools.push(null); continue; } const [v, s] = MODELLEN[i], m = groei(v, s), near = vorm(m.nabij), mid = vorm(m.midden, .52); S.vormen.push({ g: near }); const struik = v === 'struik';
      S.pools.push(world.pool({ name: `boom ${v} ${s}`, mat, levels: n1 ? [{ geo: near, to: n1 }, { geo: mid, to: n2 }] : [{ geo: mid, to: n2 }] })); if (struik || v === 'jong') S.struiken[i] = world.pool({ name: `struik ${s}`, mat, levels: s1 ? [{ geo: near, to: s1 }, { geo: mid, to: s2 }] : [{ geo: mid, to: s2 }] }); if (performance.now() - t > 8) { await adem(); t = performance.now(); } }
    const vm = verMat(aa, S.blad.texture); vm.uniforms.uVoet = { value: MODELLEN.map(([v]) => VORMEN[v].B / VORMEN[v].H) }; S.ver = world.pool({ name: 'bomen ver', mat: vm, levels: [{ geo: leeg(), to: n2 }, { geo: plaatVorm(), to: 1400 }] }); S.struikVer = world.pool({ name: 'struiken ver', mat: vm, levels: [{ geo: leeg(), to: s2 }, { geo: plaatVorm(), to: { high: 260, medium: 180, low: 110 }[q] }] });
  },
  /** Trees of a whole tile. Filled in small portions, a few per frame. */
  far(t) {
    const d = t.far.streams.groen; if (!d?.length) return; const n = d.length / 7, per = Array.from({ length: NM }, () => []), keys = []; for (let i = 0; i < n; i++) per[enkel(d[i * 7 + 5] & 31)].push(i); const taak = { on: true };
    const vul = (pool, key, l, ver) => { keys.push([pool, key]); S.taken.push([taak, l.length, () => pool.set(key, l.length, (i, o) => { const code = lees(d, l[i], 8, t.x, t.z, o), m = enkel(code & 31), bast = code >> 5 & 15; o.y = t.ground(o.x, o.z) - .04; o.data = ver ? m * 16 + bast : (code >> 9 & 7) * 16 + bast + Math.min(.999, Math.max(.008, (.011 * o.sy + .013 * o.sx) * stamFactor[m] / 2)); })]); };
    const DEEL = 400, alle = Array.from({ length: n }, (_, i) => i); for (let i = 0; i < n; i += DEEL) vul(S.ver, `${t.key} ${i}`, alle.slice(i, i + DEEL), true); per.forEach((l, m) => { for (let i = 0; i < l.length; i += DEEL) vul(S.pools[m], `${t.key} ${i}`, l.slice(i, i + DEEL), false); });
    if (t.world.starting) werk(1e9); return () => { taak.on = false; for (const [p, k] of keys) p.clear(k); };
  },
  /** Shrubs of gardens and beds: only near by. */
  load(c) {
    const d = c.streams.groen; if (!d?.length) return; const n = d.length / 7, per = new Map(); for (let i = 0; i < n; i++) { const m = enkel(d[i * 7 + 5] & 31); if (!per.has(m)) per.set(m, []); per.get(m).push(i); }
    for (const [m, l] of per) S.struiken[m]?.set(c.key, l.length, (i, o) => { const code = lees(d, l[i], 32, c.cx, c.cz, o); o.y = c.ground(o.x, o.z) - .03; o.data = (code >> 9 & 7) * 16 + (code >> 5 & 15) + .012; }); S.struikVer.set(c.key, n, (i, o) => { const code = lees(d, i, 32, c.cx, c.cz, o), b = code >> 5 & 15; o.y = c.ground(o.x, o.z) - .03; o.data = enkel(code & 31) * 16 + (b > 9 ? 0 : b); });
    return () => { S.struikVer.clear(c.key); for (const m of per.keys()) S.struiken[m]?.clear(c.key); };
  },
  update(dt, world) { if (!S.klaar && world.layers?.ready) { S.klaar = true; tekenPlaten(world.renderer); } if (S.taken.length) werk(1.6); },
};
function werk(ms) { const eind = performance.now() + ms; while (S.taken.length && performance.now() < eind) { const [t, , f] = S.taken.shift(); if (t.on) f(); } }
void env;
