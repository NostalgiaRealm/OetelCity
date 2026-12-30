// The two materials of all trains: one for everything solid, one for glass and the shadow under the train. They use light, sky and haze of the city (env in src/world/materials.js).
// Everything that differs per train sits in uniforms, which trein.js sets just before a car is drawn; so all trains together need two shader programs.
import * as THREE from 'three';
import { HEAD, OUT, make } from '../../world/materials.js';
import { BOT, K, LAMP } from './romp.js';

const KOP = /* glsl */`
uniform mat4 uBot[${BOT.aantal}]; uniform float uLicht[${LAMP.aantal}]; uniform float uBinnen, uZon, uVuil, uVol, uZaad, uNummer; uniform sampler2D uLed, uBeeld;
varying vec3 vC, vN, vE, vP; varying float vD, vS; varying vec2 vT; flat varying int vK; ${HEAD}`;

const VERTEX = /* glsl */`
attribute vec4 aN, aC, aR; ${KOP}
float gok(float n){ return fract(sin(n * 91.345 + uZaad * 7.77) * 47453.5453); }
void main(){
  vK = int(aR.y + .5); int b = int(aR.x + .5); vT = aR.zw / 255.; vS = aC.a; vC = pow(aC.rgb, vec3(2.2)); vP = position; vec3 q = position;
  vec3 p = (uBot[b] * vec4(q, 1.)).xyz, n = mat3(uBot[b]) * aN.xyz;
  if (vK == ${K.mens}) { // people: u = who, v = 0 coat, 1 trousers, 2 skin, 3 hair. How many there are and what they wear differs per train
    float w = floor(aR.z + .5); if (gok(w) > uVol) p = vec3(0., -3., 0.); int d = int(aR.w + .5); float k = gok(w + 40. + float(d) * 9.); vec3 c;
    if (d == 0) c = k < .2 ? vec3(.10, .13, .20) : k < .38 ? vec3(.42, .11, .10) : k < .54 ? vec3(.16, .26, .20) : k < .7 ? vec3(.52, .47, .38) : k < .85 ? vec3(.20, .20, .22) : vec3(.23, .32, .47);
    else if (d == 1) c = k < .5 ? vec3(.09, .11, .17) : k < .8 ? vec3(.07) : vec3(.27, .24, .20);
    else if (d == 2) c = mix(vec3(.62, .38, .26), vec3(.20, .10, .06), k * k); else c = k < .4 ? vec3(.035, .025, .02) : k < .75 ? vec3(.14, .08, .04) : k < .9 ? vec3(.42, .29, .13) : vec3(.4);
    vC = c; vK = ${K.binnen};
  }
  vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; if (vK == ${K.schaduw}) gl_Position = projectionMatrix * vec4(v.xyz * .996, 1.); else if (vK == ${K.beeld} || vK == ${K.nummer}) gl_Position = projectionMatrix * vec4(v.xyz * .9997, 1.); // a hair closer to the eye than what they lie on
  vD = -v.z; vE = transpose(mat3(viewMatrix)) * v.xyz; vN = mat3(modelMatrix) * n;
}`;

// What a shiny side reflects: sky above, a ragged dark row at the horizon (houses, trees), ballast below. Invented; it moves along with the view like the real thing.
const SPIEGEL = /* glsl */`
vec3 spiegel(vec3 r){
  float a = atan(r.z, r.x) * 5.5, q = floor(a), t = .07 + .10 * fract(sin(q * 12.99) * 43758.5) + .04 * fract(sin(floor(a * 2.7) * 7.3) * 9631.1), h = r.y;
  vec3 lucht = mix(uFog * .95, uSky * vec3(.82, .95, 1.12), smoothstep(.05, .75, h)), muur = uSky * vec3(.30, .30, .25) * (.8 + .4 * fract(sin(q * 3.7) * 917.3)), weg = uGnd * vec3(.42, .39, .36);
  return h > 0. ? mix(muur, lucht, smoothstep(t - .02, t + .02, h)) : mix(muur, weg, smoothstep(0., .12, -h));
}
float fresnel(vec3 e, vec3 n, float f0){ return f0 + (1. - f0) * pow(clamp(1. - abs(dot(e, n)), 0., 1.), 5.); }`;

/** Everything solid. The back of the skin is the lining of the coach. Brake dust and dirt from the track grow towards the underside; how much differs per train (uVuil). */
export const dicht = () => make({ side: THREE.DoubleSide, uniforms: eigen(), vertexShader: VERTEX,
  fragmentShader: /* glsl */`${KOP} ${SPIEGEL}
  const vec3 LAMP[${LAMP.aantal}] = vec3[${LAMP.aantal}](vec3(1., .95, .84), vec3(1., .03, .02), vec3(1., .97, .90), vec3(1., .45, .05));
  void main(){
    vec3 n = normalize(vN), e = normalize(vE), c = vC; int k = vK; float s = vS, g = 1.;
    if (!gl_FrontFacing) { n = -n; if (k == ${K.lak} || k == ${K.ruit} || k == ${K.led} || k == ${K.beeld} || k == ${K.nummer}) { c = vec3(.60, .60, .57) * mix(1., .12, k == ${K.lak} ? vT.x : 0.); s = .55; k = ${K.binnen}; } }
    if (k == ${K.beeld}) { vec4 t = texture2D(uBeeld, vec2(vT.x, 1. - vT.y)); if (t.a < .5) discard; k = ${K.lak}; }
    else if (k == ${K.nummer}) { float w = floor(vT.x * 4.), d = mod(floor(uNummer / pow(10., 3. - w)), 10.); vec4 t = texture2D(uBeeld, vec2((d + fract(vT.x * 4.)) / 10., .25 - vT.y * .25)); if (t.a < .5) discard; k = ${K.lak}; }
    if (k == ${K.lak} || k == ${K.ruit}) { float v = fract(sin(floor(vP.z * 6.) * 12.9 + floor(vP.y * 5.) * 3.1) * 43758.5), q = uVuil * (smoothstep(1.7, .3, vP.y) * (.45 + .1 * v) + .10); c = mix(c, vec3(.17, .13, .095), q); g = 1. - q; }
    vec3 zon = uSunCol * uZon * max(dot(n, uSun), 0.) * smoothstep(.62, .95, s), l = (hemi(n.y) * .72 + zon + lamp(vE + cameraPosition + n * .6) * .7) * s, u, r = reflect(e, n);
    if (k == ${K.binnen}) l = l * .8 + uBinnen * vec3(1., .97, .90) * (.62 + .22 * n.y) * smoothstep(.15, .5, s);
    u = c * l;
    if (k == ${K.lak}) { float f = fresnel(e, n, .035); u = mix(u, spiegel(r) * s, f * .75 * g) + zon * pow(max(dot(r, uSun), 0.), 90.) * .45 * g; }
    else if (k == ${K.ruit}) { float f = fresnel(e, n, .09); u = mix(u + vec3(1., .93, .80) * uLicht[${LAMP.binnen}] * uNacht * .5, spiegel(r) * s, f * g) + uSunCol * uZon * pow(max(dot(r, uSun), 0.), 400.) * s; }
    else if (k == ${K.metaal}) u = c * l * .6 + c * spiegel(r) * .55 * s;
    else if (k == ${K.led}) { vec3 t = texture2D(uLed, vec2(vT.x, 1. - vT.y)).rgb; u = t * 1.7 + vec3(.010) * uSky + spiegel(r) * fresnel(e, n, .03) * .3 * s; }
    else if (k >= ${K.licht}) { int i = k - ${K.licht}; float f = fresnel(e, n, .05); u = mix(c * l * (i == 0 ? mix(.42, 1., uLicht[0]) : 1.), spiegel(r) * s, f * .7) + LAMP[i] * uLicht[i] * (i < 2 ? 1.5 * (.35 + .65 * pow(abs(dot(e, n)), 1.5)) : 1.); }
    gl_FragColor = vec4(haze(u, vD), 1.); ${OUT}
  }` });

/** Window glass (tint in the vertex colour, how dense in its light value) and the soft shadow on the track. */
export const glas = () => make({ transparent: true, depthWrite: false, uniforms: eigen(), vertexShader: VERTEX,
  fragmentShader: /* glsl */`${KOP} ${SPIEGEL}
  void main(){
    if (vK == ${K.schaduw}) { vec2 d = smoothstep(vec2(0.), vec2(.45, .06), min(vT, 1. - vT) * vec2(2., 1.)); gl_FragColor = vec4(0., 0., 0., .72 * d.x * d.y * (1. - smoothstep(uFogR.x, uFogR.y, vD))); return; }
    vec3 n = normalize(vN), e = normalize(vE), r = reflect(e, n); if (!gl_FrontFacing) n = -n; float f = fresnel(e, n, .09), a = vS, A = 1. - (1. - a) * (1. - f);
    vec3 u = (vC * (hemi(n.y) * .7 + uSunCol * uZon * max(dot(n, uSun), 0.) * .35) * a * (1. - f) + spiegel(r) * f) / A + uSunCol * uZon * pow(max(dot(r, uSun), 0.), 400.);
    gl_FragColor = vec4(haze(u, vD), A); ${OUT}
  }` });
function eigen() { const I = new Float32Array(BOT.aantal * 16); for (let i = 0; i < BOT.aantal; i++) for (let j = 0; j < 4; j++) I[i * 16 + j * 5] = 1; return { uBot: { value: I }, uLicht: { value: new Float32Array(LAMP.aantal) }, uBinnen: { value: 0 }, uNacht: { value: 0 }, uZon: { value: 1 }, uVuil: { value: 0 }, uVol: { value: 0 }, uZaad: { value: 0 }, uNummer: { value: 0 }, uLed: { value: null }, uBeeld: { value: null } }; }

/** Pictograms and digits for all trains on one small canvas, drawn here: 8 signs (BEELD in romp.js), lower quarter the digits 0 to 9. */
let beeld = null;
export function beelden() {
  if (beeld) return beeld; if (typeof document === 'undefined') return (beeld = new THREE.Texture()); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), F = 'Arial, Helvetica, "Liberation Sans", sans-serif', op = (n, f) => { g.save(); g.translate((n % 4) * 128, Math.floor(n / 4) * 96); f(); g.restore(); };
  g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'round';
  const lijn = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, rond = (x, y, r, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); w ? g.stroke() : g.fill(); };
  op(0, () => { g.font = `bold 92px ${F}`; g.fillText('1', 64, 50); }); op(1, () => { g.font = `bold 92px ${F}`; g.fillText('2', 64, 50); });
  op(2, () => { rond(34, 60, 20, 6); rond(94, 60, 20, 6); lijn(6, [34, 60], [54, 32], [80, 32], [64, 60], [34, 60]); lijn(6, [54, 32], [64, 60]); lijn(6, [94, 60], [78, 22], [88, 20]); lijn(6, [46, 26], [60, 26]); });
  op(3, () => { rond(58, 14, 9, 0); lijn(10, [58, 28], [60, 52], [84, 52], [94, 78]); lijn(7, [60, 38], [80, 40]); g.lineWidth = 7; g.beginPath(); g.arc(58, 62, 24, .5, 4.2); g.stroke(); });
  op(4, () => { g.font = `bold 60px ${F}`; g.fillText('S', 64, 50); }); op(5, () => { rond(64, 48, 40, 6); lijn(8, [50, 34], [36, 48], [50, 62]); lijn(8, [78, 34], [92, 48], [78, 62]); });
  op(6, () => lijn(12, [64, 84], [64, 16], [36, 44], [64, 16], [92, 44])); op(7, () => lijn(8, [72, 10], [46, 52], [78, 46], [54, 88]));
  g.font = `bold 58px ${F}`; for (let i = 0; i < 10; i++) g.fillText(String(i), (i + .5) * 51.2, 226); beeld = new THREE.CanvasTexture(c); beeld.anisotropy = 4; return beeld;
}
