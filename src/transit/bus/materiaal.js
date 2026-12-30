// The two materials of all buses: one for everything solid, one for glass and the shadow on the road. They use the light, sky and haze of the city (env in src/world/materials.js),
// so a bus always fits the street it drives in. Per bus only uniforms differ; bus.js sets them just before a bus is drawn.
import * as THREE from 'three';
import { HEAD, OUT, make } from '../../world/materials.js';
import { BOT, L } from './vorm.js';

const KOP = /* glsl */`
uniform mat4 uBot[${BOT.aantal}]; uniform float uLicht[${L.aantal}]; uniform float uBinnen, uZon, uVuil; uniform sampler2D uLed, uScherm;
varying vec3 vC, vN, vE, vP; varying float vD, vS; varying vec2 vT; flat varying int vK; ${HEAD}`;

const VERTEX = /* glsl */`
attribute vec4 aN, aC, aR; ${KOP}
void main(){
  vK = int(aR.y + .5); int b = int(aR.x + .5); vec3 p, n; vT = aR.zw / 255.; vS = aC.a; vC = pow(aC.rgb, vec3(2.2)); vP = position;
  if (vK == 6) { p = mix((uBot[0] * vec4(position, 1.)).xyz, (uBot[1] * vec4(position, 1.)).xyz, vT.x); n = mix(mat3(uBot[0]) * aN.xyz, mat3(uBot[1]) * aN.xyz, vT.x); }
  else { p = (uBot[b] * vec4(position, 1.)).xyz; n = mat3(uBot[b]) * aN.xyz; }
  vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; if (vK == 8) gl_Position.z -= .0004 * gl_Position.w; vD = -v.z; vE = transpose(mat3(viewMatrix)) * v.xyz; vN = mat3(modelMatrix) * n;
}`;

// What a shiny side reflects: sky above, a ragged row of houses at the horizon, the street below. Invented, but it moves along with the view like the real thing.
const SPIEGEL = /* glsl */`
vec3 spiegel(vec3 r){
  float a = atan(r.z, r.x) * 5.5, q = floor(a), t = .10 + .13 * fract(sin(q * 12.99) * 43758.5) + .05 * fract(sin(floor(a * 2.7) * 7.3) * 9631.1), h = r.y;
  vec3 lucht = mix(uFog * .95, uSky * vec3(.82, .95, 1.12), smoothstep(.05, .75, h)), muur = uSky * vec3(.34, .30, .27) * (.8 + .4 * fract(sin(q * 3.7) * 917.3)), weg = uGnd * vec3(.34, .35, .37);
  return h > 0. ? mix(muur, lucht, smoothstep(t - .02, t + .02, h)) : mix(muur, weg, smoothstep(0., .12, -h));
}
float fresnel(vec3 e, vec3 n, float f0){ return f0 + (1. - f0) * pow(clamp(1. - abs(dot(e, n)), 0., 1.), 5.); }`;

const LAMP = `const vec3 LAMP[${L.aantal}] = vec3[${L.aantal}](vec3(1., .97, .9), vec3(.95, .98, 1.), vec3(1., .03, .02), vec3(1., .04, .02), vec3(1., .42, .02), vec3(1., .42, .02), vec3(1., .96, .88), vec3(1., .42, .02), vec3(1., .05, .03));`;

/** Everything solid. Road dirt grows towards the skirt and behind the wheels; how much differs per bus (uVuil). */
export const dicht = () => make({ side: THREE.DoubleSide, uniforms: eigen(), vertexShader: VERTEX,
  fragmentShader: /* glsl */`${KOP} ${SPIEGEL} ${LAMP}
  void main(){
    vec3 n = normalize(vN), e = normalize(vE), c = vC; int k = vK; float s = vS, g = 1.; if (!gl_FrontFacing) { n = -n; if (k == 1 || k == 2) { c = k == 1 || vP.y < .95 ? vec3(.42, .42, .41) : vec3(.035); s = .55; k = 5; } else if (k == 4) { c = vec3(.02); s = .5; k = 5; } else if (k >= 16) { c = vec3(.42, .42, .41); s = .55; k = 5; } }
    if (k == 1 || k == 2) { float v = fract(sin(floor(vP.z * 9.) * 12.9 + floor(vP.y * 5.) * 3.1) * 43758.5), q = uVuil * (smoothstep(1.25, .25, vP.y) * (.55 + .2 * v) + smoothstep(.75, .3, vP.y) * .3); c = mix(c, vec3(.16, .14, .115), q); g = 1. - q; }
    vec3 zon = uSunCol * uZon * max(dot(n, uSun), 0.) * smoothstep(.62, .95, s), l = (hemi(n.y) * .72 + zon + lamp(vE + cameraPosition + n * .6) * .7) * s, u, r = reflect(e, n);
    if (k == 5) l += uBinnen * vec3(1., .96, .88) * (.55 + .25 * n.y) * smoothstep(.2, .5, s);
    u = c * l;
    if (k == 1) { float f = fresnel(e, n, .035); u = mix(u, spiegel(r) * s, f * .8 * g) + zon * pow(max(dot(r, uSun), 0.), 90.) * .5 * g; }
    else if (k == 2) { float f = fresnel(e, n, .075); u = mix(u, spiegel(r) * s, f * g) + uSunCol * uZon * pow(max(dot(r, uSun), 0.), 400.) * s; }
    else if (k == 3) u = c * l * .55 + c * spiegel(r) * .7 * s;
    else if (k == 4) { vec3 t = texture2D(uLed, vec2(vT.x, 1. - vT.y)).rgb; u = t * 1.5 + vec3(.012) * uSky + spiegel(r) * fresnel(e, n, .03) * .25 * s; }
    else if (k == 9) { vec3 t = texture2D(uScherm, vec2(vT.x, 1. - vT.y)).rgb; u = t * .95; }
    else if (k >= 16) { int i = k - 16; float f = fresnel(e, n, .05); u = mix(c * l, spiegel(r) * s, f * .7) + LAMP[i] * uLicht[i] * (.45 + .55 * pow(abs(dot(e, n)), 1.5)); }
    gl_FragColor = vec4(haze(u, vD), 1.); ${OUT}
  }` });

/** Window glass (tint in the vertex colour, how dense in its light value) and the soft shadow under the bus. */
export const glas = () => make({ transparent: true, depthWrite: false, uniforms: eigen(), vertexShader: VERTEX,
  fragmentShader: /* glsl */`${KOP} ${SPIEGEL}
  void main(){
    if (vK == 8) { vec2 d = smoothstep(vec2(0.), vec2(.13, .5), min(vT, 1. - vT) * vec2(1., 2.)); gl_FragColor = vec4(0., 0., 0., .62 * d.x * d.y * vS * (1. - smoothstep(uFogR.x, uFogR.y, vD))); return; }
    vec3 n = normalize(vN), e = normalize(vE), r = reflect(e, n); float f = fresnel(e, n, .1), a = vS, A = 1. - (1. - a) * (1. - f);
    vec3 u = (vC * (hemi(n.y) * .7 + uSunCol * uZon * max(dot(n, uSun), 0.) * .4) * a * (1. - f) + spiegel(r) * f) / A + uSunCol * uZon * pow(max(dot(r, uSun), 0.), 400.);
    gl_FragColor = vec4(haze(u, vD), A); ${OUT}
  }` });
function eigen() { const I = new Float32Array(BOT.aantal * 16); for (let i = 0; i < BOT.aantal; i++) for (let j = 0; j < 4; j++) I[i * 16 + j * 5] = 1; return { uBot: { value: I }, uLicht: { value: new Float32Array(L.aantal) }, uBinnen: { value: 0 }, uNacht: { value: 0 }, uZon: { value: 1 }, uVuil: { value: 0 }, uLed: { value: null }, uScherm: { value: null } }; }
/** Lamp values: which lamps burn, day and night. knipper = 0 or 1. */
export function lampen(uit, s, knipper) { const n = s.night; uit[L.dim] = .95 + n * .9; uit[L.dag] = 1.05; uit[L.achter] = .32 + n * .4; uit[L.rem] = s.brake ? 1.5 : .02; uit[L.links] = s.blink < 0 ? knipper * 1.5 : 0; uit[L.rechts] = s.blink > 0 ? knipper * 1.5 : 0; uit[L.binnen] = .5 + n * .7; uit[L.zij] = .12 + n * .6; uit[L.deur] = s.warn ? knipper * 1.6 : .02; }
