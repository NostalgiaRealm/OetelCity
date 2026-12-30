// Three small shaders cover the whole city. Lighting = one sun, a sky/ground hemisphere and baked data.
import * as THREE from 'three';
import { SUN, REPEATS } from './format.js';
import { ramenTabel } from './ramen.js';
import { SCHIJN, BINNENLICHT } from './schijnwerpers.js';

const v3 = (r, g, b) => new THREE.Vector3(r, g, b);
/** Shared uniforms; change these to restyle light, sky and haze everywhere at once. */
export const env = {
  uSun: { value: v3(...SUN).normalize() }, uSunCol: { value: v3(1.52, 1.36, 1.08) }, uSky: { value: v3(.66, .72, .82) }, uGnd: { value: v3(.52, .47, .41) },
  uFog: { value: new THREE.Color(0xc4d6e4) }, uFogR: { value: new THREE.Vector2(140, 1000) }, uTime: { value: 0 }, uTex: { value: null }, uNoise: { value: null },
  // day and night (core/dag.js): top of the sky, glow around the sun, where sun and moon really are, night 0..1, daylight on the ground against that of the day (1, 1, 1), street lamps on 0..1
  uTop: { value: v3(.16, .36, .74) }, uGloed: { value: v3(1.52, 1.36, 1.08) }, uZon: { value: v3(...SUN).normalize() }, uMaan: { value: v3(0, -1, 0) }, uNacht: { value: 0 }, uDag: { value: v3(1, 1, 1) }, uLampAan: { value: 0 },
  // light of the street lamps around the camera (licht.js): picture from above, and its middle x, z, 1 / size, strength; lit windows: chance per kind of room, panes per texture layer, kind of room per layer (ramen.js)
  uLampK: { value: null }, uLampR: { value: new THREE.Vector4(0, 0, 0, 0) }, uKans: { value: new Float32Array(8) }, uRuit: { value: null }, uKamer: { value: ramenTabel() },
};
/** Shared shader code: light uniforms, the texture array uTex, hemi(normal.y), haze(colour, distance) and lamp(world position) = light of the street lamps there (add it to the light that falls on a surface; nothing by day).
 *  Colours that are not multiplied by hemi, uSky or uSunCol must be multiplied by uDag, or they stay bright at night. For materials of parts too. */
export const HEAD = /* glsl */`
uniform vec3 uSun, uSunCol, uSky, uGnd, uFog, uDag; uniform vec2 uFogR; uniform highp sampler2DArray uTex; uniform float uNacht, uLampAan; uniform highp sampler2D uLampK; uniform vec4 uLampR;
vec3 hemi(float ny){ return mix(uGnd, uSky, ny * .5 + .5); }
vec3 haze(vec3 c, float d){ return mix(c, uFog, .4 * smoothstep(uFogR.x, uFogR.y * .8, d) + .6 * smoothstep(uFogR.y * .74, uFogR.y, d)); }
vec3 lamp(vec3 w){ if (uLampR.w <= 0.) return vec3(0.); vec2 q = (w.xz - uLampR.xy) * uLampR.z; vec4 s = texture2D(uLampK, q + .5); float h = w.y + 20. - s.a / max(s.r + s.g + s.b, 1e-4); // s.a = height of the foot of the lamps, weighed by their light
  return s.rgb * uLampR.w * (1. - smoothstep(5., 15., h)) * smoothstep(-5.5, -2., h) * (1. - smoothstep(.42, .49, length(q))); }`; // thin until far away (the Sint-Jan shows from 2 km), closed where the city ends
export const OUT = '\n#include <colorspace_fragment>\n';
/** Attributes and helpers of an instance in a pool (pool.js): place(p) = shape to mesh space, turn(n) = normal to world space. */
export const INSTANCE = /* glsl */`
attribute vec4 iA, iB, iC;
vec3 yaw(vec3 p){ float c = cos(iA.w), s = sin(iA.w); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 place(vec3 p){ return yaw(p * iB.xyz) + iA.xyz; }
vec3 turn(vec3 n){ return normalize(yaw(n / iB.xyz)); }`;
/** ShaderMaterial with the uniforms of env: THREE.ShaderMaterial options, plus HEAD / OUT / INSTANCE in the source. */
export const make = (o) => { const m = new THREE.ShaderMaterial(o); m.uniforms = { ...env, ...(o.uniforms ?? {}) }; return m; };

/** Buildings, quay walls, tunnels and street furniture. Attributes: aP (xyz, layer), aN (normal, shade), aU, aC (rgb, seed). */
// Lit windows. Every window (one repeat of the picture, or a part of it: ramen.js) gets a number of its own from the place of its middle in the world, so all pixels of a window agree and it stays the same.
const RAAM = /* glsl */`uniform highp sampler2DArray uRuit; uniform highp sampler2D uKamer; uniform float uKans[8];
vec3 raam(vec2 u, float k, float zaad, vec3 e, vec3 t){
  vec2 ux = dFdx(u), uy = dFdy(u); vec3 wx = dFdx(e), wy = dFdy(e); float m = textureGrad(uRuit, vec3(u, k), ux, uy).r; vec4 l = floor(texelFetch(uKamer, ivec2(int(k + .5), 0), 0) * 255. + .5); if (m < .004 || l.r < .5) return vec3(0.);
  vec2 n = l.gb, d = (floor(u * n) + .5) / n - u; float det = ux.x * uy.y - uy.x * ux.y; det = abs(det) < 1e-12 ? 1e-12 : det; vec3 p = cameraPosition + e + wx * ((uy.y * d.x - uy.x * d.y) / det) + wy * ((ux.x * d.y - ux.y * d.x) / det);
  float r = .5 + .25 * (sin(dot(p, vec3(1.71, 2.93, 2.17)) + zaad * 37.) + sin(dot(p, vec3(-2.39, 4.41, 1.33)) + zaad * 71.)), q = .5 + .5 * sin(dot(p, vec3(3.1, 1.7, -2.3)) + zaad * 53.);
  int s = int(l.r + .5); float kans = binnen(p).r > 0. ? 1.2 : uKans[s] * (s == 1 ? .72 + .5 * fract(zaad * 97.) : 1.), aan = mix(smoothstep(-.03, .03, kans - r), clamp(kans, 0., 1.), smoothstep(.4, 1.1, max(length(ux * n), length(uy * n)))); // small in the picture: the mean, otherwise it glitters
  vec3 kl = s == 1 ? (q > .93 ? vec3(.42, .56, .95) : mix(vec3(1., .56, .22), vec3(1., .76, .46), q)) : s == 2 ? vec3(1.25, 1.02, .70) : s == 3 || s == 4 ? mix(vec3(.98, .92, .74), vec3(.80, .92, 1.), q) : s == 5 ? vec3(1.3, .74, .32) : vec3(.95, .82, .58);
  return kl * m * aan * (.34 + 1.35 * dot(t, vec3(.3, .5, .2))) * smoothstep(.02, .45, uNacht); }`;
export const cityMaterial = () => make({
  vertexShader: `attribute vec4 aP, aN, aC; attribute vec2 aU; varying vec2 vU; varying vec3 vC, vL, vE; varying float vD; varying vec3 vN; flat varying float vK, vZ; ${HEAD}
  void main(){ vec3 p = aP.xyz / 256.; vec4 w = modelMatrix * vec4(p, 1.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vU = aU / 256.; vK = aP.w; vC = aC.rgb * aC.rgb; vN = aN.xyz; vE = w.xyz - cameraPosition; vZ = aC.a;
    float s = aN.w; vL = (hemi(aN.y) * .72 + uSunCol * max(dot(normalize(aN.xyz), uSun), 0.) * smoothstep(.62, .95, s)) * s; }`,
  fragmentShader: `varying vec2 vU; varying vec3 vC, vL, vE; varying float vD; varying vec3 vN; flat varying float vK, vZ; ${HEAD} ${BINNENLICHT} ${RAAM} ${SCHIJN}
  void main(){ vec4 t = texture(uTex, vec3(vU, vK)); vec3 licht = vL; if (uNacht > 0.) { vec3 w = vE + cameraPosition; licht += lamp(w + vN * 1.6) * .8 + schijn(w, vN) + binnen(w); } // the lamps in front of a wall light it, not those behind it
    vec3 c = mix(t.rgb * t.rgb, vC * t.rgb * 2., t.a) * licht;
    float g = (1. - t.a) * smoothstep(.03, .09, t.b - t.r); vec3 e = normalize(vE), r = reflect(e, vN); float f = pow(clamp(1. - abs(dot(e, vN)), 0., 1.), 3.); c += g * uSky * (.10 + .75 * f) * smoothstep(-.1, .5, r.y + .25);
    if (uNacht > 0.) c += raam(vU, vK, vZ, vE, t.rgb);
    gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }`,
});
/** Ground: texture from world position, vertex colour from the aerial photo, sun and sky visibility from the baked lightmap. */
export const groundMaterial = (light) => { const s = new Float32Array(32).fill(.5); REPEATS.forEach((m, k) => { s[k] = 1 / m; });
  return make({ uniforms: { uLight: { value: light }, uScale: { value: s } },
    vertexShader: `attribute vec4 aP, aC; uniform float uScale[32]; varying vec2 vU, vM; varying vec3 vC, vW; varying float vD; flat varying float vK;
    void main(){ vec3 p = aP.xyz / 256.; vW = (modelMatrix * vec4(p, 1.)).xyz; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vK = aP.w; float s = uScale[int(aC.a * 255. + .5)]; vU = p.xz * s + fract(modelMatrix[3].xz * s); vM = p.xz / 128. + .5; vC = aC.rgb * aC.rgb; }`,
    fragmentShader: `uniform sampler2D uLight; varying vec2 vU, vM; varying vec3 vC, vW; varying float vD; flat varying float vK; ${HEAD}
    void main(){ vec3 t = texture(uTex, vec3(vU, vK)).rgb; vec2 l = texture2D(uLight, vM).rg; vec3 c = vC * t * 2. * (uSky * 1.25 * (.4 + .6 * l.g) + uSunCol * uSun.y * l.r + lamp(vW)); gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }` }); };
/** Water. aC.r = daylight (dark inside tunnels). */
export const waterMaterial = () => make({
  vertexShader: 'attribute vec4 aP, aC; varying vec3 vW; varying float vD, vS; void main(){ vec4 w = modelMatrix * vec4(aP.xyz / 256., 1.); vec4 v = modelViewMatrix * vec4(aP.xyz / 256., 1.); gl_Position = projectionMatrix * v; vW = w.xyz; vD = -v.z; vS = aC.r; }',
  fragmentShader: `uniform float uTime; uniform sampler2D uNoise; varying vec3 vW; varying float vD, vS; ${HEAD}
  void main(){ float a = texture2D(uNoise, vW.xz * .045 + uTime * vec2(.012, .008)).r, b = texture2D(uNoise, vW.zx * .11 - uTime * vec2(.017, .011)).r; float k = 1. / (1. + vD * .02);
    vec3 n = normalize(vec3((a - .5) * .34 * k, 1., (b - .5) * .34 * k)), e = normalize(vW - cameraPosition), r = reflect(e, n); float f = .06 + .94 * pow(clamp(1. - dot(-e, n), 0., 1.), 4.);
    vec3 deep = vec3(.040, .080, .066) + (a * b) * vec3(.012, .020, .016); vec3 sky = mix(uFog, uSky, smoothstep(.0, .6, r.y)); vec3 c = mix(deep * uDag, sky * .85, f * .8) + uSunCol * pow(max(dot(r, uSun), 0.), 180.) * .8 * vS;
    if (uLampR.w > 0.) { vec2 d = normalize(e.xz + 1e-4), z = (vec2(a, b) - .5) * 5.; vec3 s = vec3(0.); for (int i = 1; i < 6; i++) s += lamp(vec3(vW.x + d.x * float(i * i) + z.x, vW.y + 3., vW.z + d.y * float(i * i) + z.y)); c += s * (.035 + .22 * f) * vS; }
    gl_FragColor = vec4(haze(c * mix(.22, 1., vS), vD), 1.); ${OUT} }`,
});
const LIT = `varying vec3 vC, vL, vN, vW; varying vec2 vU; varying float vD, vG; flat varying float vK;`;
/** Pools (pool.js), shape in the city format. Vertices with aC.a = 255 take the tint of the instance, those with aC.a = 100 (GLOEI) shine when the street lamps are on. */
export const GLOEI = 100;
export const propMaterial = () => make({
  vertexShader: `attribute vec4 aP, aN, aC; attribute vec2 aU; ${INSTANCE} ${LIT} ${HEAD}
  void main(){ vec3 p = place(aP.xyz / 256.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vW = p + modelMatrix[3].xyz; vU = aU / 256.; vK = aP.w; vN = turn(aN.xyz); vC = aC.rgb * aC.rgb * mix(vec3(1.), iC.rgb * iC.rgb, step(.5, aC.a)); vG = step(.3, aC.a) * step(aC.a, .5) * uLampAan;
    float s = aN.w; vL = (hemi(vN.y) * .72 + uSunCol * max(dot(vN, uSun), 0.) * smoothstep(.62, .95, s)) * s + lamp(vW + vN * .5) * .8; }`,
  fragmentShader: `${LIT} ${HEAD}
  void main(){ vec4 t = texture(uTex, vec3(vU, vK)); vec3 c = mix(t.rgb * t.rgb, vC * t.rgb * 2., t.a) * vL + vC * vec3(1.7, 1.25, .72) * vG;
    float g = (1. - t.a) * smoothstep(.03, .09, t.b - t.r); vec3 e = normalize(vW - cameraPosition), r = reflect(e, vN); float f = pow(clamp(1. - abs(dot(e, vN)), 0., 1.), 3.); c += g * uSky * (.10 + .75 * f) * smoothstep(-.1, .5, r.y + .25);
    gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }`,
});
/** Pools, ordinary three.js shape with position, normal and color (linear). */
export const meshMaterial = () => make({
  vertexShader: `attribute vec3 color; ${INSTANCE} varying vec3 vC, vL; varying float vD; ${HEAD}
  void main(){ vec3 p = place(position); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vec3 n = turn(normal); vC = color * iC.rgb * iC.rgb; vL = hemi(n.y) * .72 + uSunCol * max(dot(n, uSun), 0.) + lamp(p + modelMatrix[3].xyz + n * .5) * .8; }`,
  fragmentShader: `varying vec3 vC, vL; varying float vD; ${HEAD} void main(){ gl_FragColor = vec4(haze(vC * vL, vD), 1.); ${OUT} }`,
});
/** Instanced trees. aI = xyz + height, aJ = rotation, tint. */
export const treeMaterial = () => make({
  vertexShader: `attribute vec3 position0, normal0; attribute vec4 aC; attribute vec4 aI; attribute vec2 aJ; varying vec3 vC, vL, vO; varying float vD, vT; ${HEAD}
  void main(){ float c = cos(aJ.x), s = sin(aJ.x); mat2 R = mat2(c, s, -s, c); vec3 p = position0; float w = min(1., 5.5 / aI.w + .45); p.xz = R * p.xz * w; vec3 n = normal0; n.xz = R * n.xz; vT = aC.a; vO = position0 * aI.w;
    vec4 v = modelViewMatrix * vec4(p * aI.w + aI.xyz, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vC = aC.rgb * aC.rgb * mix(vec3(1.), vec3(.82 + aJ.y * .5, .92 + aJ.y * .16, .7 + aJ.y * .3), aC.a); vL = hemi(n.y) * .7 + uSunCol * max(dot(n, uSun) * .8 + .2 * aC.a, 0.); vL *= mix(1., .55 + .5 * position0.y, aC.a); vL += lamp((modelMatrix * vec4(p * aI.w * .8 + aI.xyz, 1.)).xyz) * .5; }`,
  fragmentShader: `varying vec3 vC, vL, vO; varying float vD, vT; uniform sampler2D uNoise; ${HEAD}
  void main(){ float k = texture2D(uNoise, vO.xy * .23 + vO.z * .17).r + texture2D(uNoise, vO.zy * .5).r; vec3 c = vC * vL * mix(1., .35 + k * .65, vT); gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }`,
});
export const signMaterial = (map) => make({ uniforms: { uMap: { value: map } },
  vertexShader: `attribute vec3 aQ; attribute vec2 aT; attribute float aS; varying vec2 vU; varying float vD, vS; void main(){ vec4 v = modelViewMatrix * vec4(aQ, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vU = aT; vS = aS; }`,
  fragmentShader: `uniform sampler2D uMap; varying vec2 vU; varying float vD, vS; ${HEAD} void main(){ vec3 c = texture2D(uMap, vU).rgb; gl_FragColor = vec4(haze(c * c * vS * max(uDag, vec3(.62) * uLampAan), vD), 1.); ${OUT} }` }); // the names above the shops are lit in the evening
/** Ground in the distance: a north-up picture (map.webp). uPlain 1 = no picture (yet): plain country. Water has one fixed colour in the picture (tools/bake.mjs) and mirrors the sky like the water nearby. */
export const farGroundMaterial = (map) => make({ uniforms: { uMap: { value: map }, uPlain: { value: map ? 0 : 1 } },
  vertexShader: 'varying vec2 vU; varying float vD; varying vec3 vW; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; vD = -v.z; vU = uv; vW = (modelMatrix * vec4(position, 1.)).xyz; }',
  fragmentShader: `uniform sampler2D uMap; uniform float uPlain; varying vec2 vU; varying float vD; varying vec3 vW; ${HEAD} void main(){ vec3 c = vec3(.42, .46, .36); float w = 0., g = 0.; if (uPlain < .5) { c = texture2D(uMap, vU).rgb; w = 1. - smoothstep(.05, .12, distance(c, vec3(.2745, .4078, .4392))); g = 1. - smoothstep(.05, .13, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))); }
    vec3 e = normalize(vW - cameraPosition), sky = mix(uFog, uSky, smoothstep(0., .6, -e.y)); c = mix(c * c * 1.5 * (uDag + vec3(.34, .22, .11) * g * uLampAan), mix(vec3(.042, .084, .069) * uDag, sky * .85, .05 + .75 * pow(1. - clamp(-e.y, 0., 1.), 4.)), w); gl_FragColor = vec4(haze(c, vD), 1.); ${OUT} }` });
/** Sky: haze at the horizon, clouds, the sun with its glow, and at night the stars and the moon in its real phase (drawn about three times as large as it is). */
export const skyMaterial = () => make({ side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: `uniform sampler2D uNoise; uniform float uTime; uniform vec3 uTop, uGloed, uZon, uMaan; varying vec3 vP; ${HEAD}
  void main(){ vec3 d = normalize(vP); float h = max(d.y, 0.), z = max(dot(d, uZon), 0.); vec3 c = mix(uFog, uTop, pow(h, .55)); vec2 q = d.xz / (h + .18); c += uGloed * uNacht * pow(z, 3.) * .30 * exp(-h * 5.); /* afterglow where the sun went down */ c = mix(c, vec3(.16, .15, .13) * uDag, smoothstep(.02, .3, -d.y));
    float n = texture2D(uNoise, q * .10 + uTime * .0006).r * .62 + texture2D(uNoise, q * .31 + uTime * .001).r * .38, w = smoothstep(.5, .72, n) * smoothstep(.02, .3, h) * .85; vec3 wolk = vec3(1., .98, .95) * uDag;
    if (uNacht > 0.) { wolk = wolk * .7 + uFog * .45 + uGloed * pow(z, 4.) * .35 * uNacht; vec3 g = d * 118., i = floor(g); float s = fract(sin(dot(i, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      if (s > .9925) c += vec3(.95, .97, 1.1) * smoothstep(.3, .0, length(g - i - .5)) * ((s - .9925) * 115.) * (.8 + .2 * sin(uTime * 2.6 + s * 9000.)) * smoothstep(.55, 1., uNacht) * smoothstep(.03, .25, h);
      float m = dot(d, uMaan); if (m > .9) { vec3 o = (d - uMaan * m) / .0135; float l = length(o); c += vec3(.55, .62, .78) * pow(m, 700.) * .16 * uNacht; if (l < 1.) { vec3 b = o - uMaan * sqrt(max(1. - l * l, 0.)); float a = smoothstep(-.06, .16, dot(b, uZon)); c = mix(c, vec3(1.05, 1., .88) * (.70 + .45 * texture2D(uNoise, o.xy * .19 + o.z * .07 + .3).r) * (.05 + a), smoothstep(1., .93, l) * smoothstep(0., .5, uNacht)); } } }
    c = mix(c, wolk, w * mix(1., .72, uNacht)); c += uGloed * (pow(z, 5000.) * 2. + pow(z, 12.) * .12) * (1. - uNacht * .6) * smoothstep(-.03, .0, d.y + .02); gl_FragColor = vec4(c, 1.); ${OUT} }` });
