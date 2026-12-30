// Day, dusk and night over 's-Hertogenbosch, by the clock of the city (transit/klok.js). Where the sun and the moon stand is calculated; the colours of the light are chosen.
//
//   dag.update()        call every frame: sets the shared light (env of world/materials.js) and the lights for ordinary three.js materials
//   dag.zet(true)       always day (kept in the browser); dag.zet(false) = follow the clock; dag.altijd tells which
//   dag.nacht           0 = day .. 1 = night. dag.lampen 0..1: the street lamps are on. dag.zon / dag.maan { hoogte, richting } in degrees (height above the horizon, compass)
//   zon(t), maan(t)     the same for any moment t (seconds since 1970)
//
// The shadows in the city are baked for one direction of the sun (SUN in world/format.js). So the light keeps coming from there: above 8 degrees it is exactly the light of the day, lower down its
// colour and strength change, and below the horizon only sky, moon and lamps are left. The glow in the sky, the disc of the sun and the moon stand where they really are.
import * as THREE from 'three';
import { klok } from '../transit/klok.js';
import { env } from '../world/materials.js';

const NB = 51.69 * Math.PI / 180, OL = 5.30, G = Math.PI / 180, { sin, cos, asin, atan2 } = Math;
/** Height and compass direction (degrees) of something at ecliptic longitude l and latitude b (radians), n days after 1 January 2000, 12:00 UTC. */
function plek(l, b, n) {
  const e = (23.439 - 4e-7 * n) * G, ra = atan2(sin(l) * cos(e) - Math.tan(b) * sin(e), cos(l)), de = asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l)), u = ((18.697374558 + 24.06570982441908 * n) % 24 * 15 + OL) * G - ra;
  return { hoogte: asin(sin(NB) * sin(de) + cos(NB) * cos(de) * cos(u)) / G, richting: (atan2(-sin(u), Math.tan(de) * cos(NB) - sin(NB) * cos(u)) / G + 360) % 360 };
}
const dagen = (t) => t / 86400 + 2440587.5 - 2451545, zonL = (n) => { const g = (357.528 + .9856003 * n) * G; return (280.460 + .9856474 * n + 1.915 * sin(g) + .020 * sin(2 * g)) * G; };
/** The sun (right to about 0.05 degree). */
export const zon = (t) => { const n = dagen(t); return plek(zonL(n), 0, n); };
/** The moon (right to about half a degree). deel = lit part 0..1. */
export function maan(t) {
  const n = dagen(t), L = 218.316 + 13.176396 * n, M = (134.963 + 13.064993 * n) * G, F = (93.272 + 13.229350 * n) * G, D = (297.850 + 12.190749 * n) * G, m = (357.528 + .9856003 * n) * G;
  const l = (L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + .658 * sin(2 * D) + .214 * sin(2 * M) - .186 * sin(m) - .114 * sin(2 * F)) * G, b = (5.128 * sin(F) + .281 * sin(M + F) + .278 * sin(M - F)) * G, p = plek(l, b, n);
  p.hoogte -= .95 * cos(p.hoogte * G); /* seen from the ground, not from the centre of the earth */ return { ...p, deel: (1 - cos(b) * cos(l - zonL(n))) / 2 };
}
/** Direction in the world: x = east, y = up, z = south. */
const wijs = (v, { hoogte: h, richting: r }) => v.set(sin(r * G) * cos(h * G), sin(h * G), -cos(r * G) * cos(h * G));

// The light by the height of the sun, linear colours: sun, sky from above, light from the ground, haze at the horizon, top of the sky, glow around the sun, night (0..1).
const fog = new THREE.Color(0xc4d6e4), DAG = [[1.52, 1.36, 1.08], [.66, .72, .82], [.52, .47, .41], [fog.r, fog.g, fog.b], [.16, .36, .74], [1.52, 1.36, 1.08], [0]];
const TABEL = [
  [8, ...DAG],
  [4.5, [1.62, 1.18, .70], [.60, .63, .72], [.48, .41, .34], [.60, .58, .56], [.15, .32, .66], [1.7, 1.15, .62], [0]],
  [1.5, [1.40, .78, .32], [.47, .47, .57], [.37, .31, .27], [.60, .45, .36], [.13, .26, .55], [1.7, .84, .30], [.10]],
  [-1, [.42, .19, .08], [.31, .33, .46], [.23, .21, .21], [.42, .32, .32], [.085, .17, .42], [1.40, .52, .17], [.42]],
  [-4, [.04, .03, .03], [.180, .225, .360], [.125, .135, .170], [.165, .180, .270], [.038, .085, .260], [.62, .26, .15], [.82]],
  [-7, [0, 0, 0], [.125, .155, .250], [.090, .092, .118], [.088, .093, .140], [.016, .034, .115], [.14, .08, .08], [1]],
  [-12, [0, 0, 0], [.108, .130, .205], [.082, .082, .102], [.074, .067, .088], [.009, .015, .050], [0, 0, 0], [1]],
];
const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f), glad = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The row of the table for a height of the sun. */
export function licht(h) { if (h >= TABEL[0][0]) return DAG; for (let i = 1; i < TABEL.length; i++) if (h >= TABEL[i][0]) { const [a, ...A] = TABEL[i - 1], [b, ...B] = TABEL[i], f = (a - h) / (a - b); return A.map((v, k) => mix(v, B[k], f)); } return TABEL.at(-1).slice(1); }

/** How many windows are lit, by the hour: homes, shops, offices, schools, pubs, churches and stairwells (world/ramen.js). Estimated, not measured. */
const UREN = {
  thuis: [[0, .24], [1, .10], [2, .05], [5, .05], [6, .22], [7, .50], [8, .55], [10, .35], [16, .48], [18, .74], [22, .72], [23, .46], [24, .24]],
  winkel: [[0, .16], [7, .20], [8.5, .95], [18, .95], [18.6, .55], [21, .42], [23, .22], [24, .16]],
  kantoor: [[0, .05], [6, .06], [7.5, .55], [9, .85], [17, .82], [18, .42], [20, .16], [22, .07], [24, .05]],
  school: [[0, .02], [7, .05], [8, .85], [16, .75], [18, .25], [22, .08], [24, .02]],
  kroeg: [[0, .95], [1.5, .85], [2.5, .12], [9, .12], [10, .9], [24, .95]],
  trap: [[0, .8], [24, .8]],
};
const op = (r, u) => { for (let i = 1; i < r.length; i++) if (u <= r[i][0]) { const [a, p] = r[i - 1], [b, q] = r[i]; return p + (q - p) * (u - a) / (b - a); } return r.at(-1)[1]; };

const [ZD, LD] = DAG, UP = env.uSun.value.y, KANS = ['thuis', 'winkel', 'kantoor', 'school', 'kroeg', null, 'trap']; // order of KAMER in world/ramen.js, after 'geen'; churches stay dark
export const dag = {
  altijd: false, nacht: 0, lampen: 0, zon: { hoogte: 30, richting: 180 }, maan: { hoogte: -30, richting: 0, deel: 0 }, lichten: null, _t: -1e9, _f: null,
  /** Always day (true) or by the clock (false). */
  zet(v) { this.altijd = !!v; try { localStorage.setItem('oc.dag', v ? '1' : '0'); } catch { /* private mode */ } },
  /** The lights for ordinary three.js materials: { zon: DirectionalLight, lucht: HemisphereLight, scene }. */
  koppel(l) { this.lichten = { ...l, z0: l.zon.intensity, l0: l.lucht.intensity }; },
  update(dt = 1) {
    const doel = this.altijd ? 1 : 0, t = klok.nu(); this._f ??= doel; if (this._f === doel && Math.abs(t - this._t) < .25) return; this._t = t;
    this._f += Math.max(-dt, Math.min(dt, doel - this._f)); // the switch in the settings fades over in a second
    const u = klok.uur(t), f = glad(0, 1, this._f), z = this.zon = zon(t), m = this.maan = maan(t), echt = licht(z.hoogte), [zn, lu, gr, ne, top, gl, [n]] = f <= 0 ? echt : f >= 1 ? DAG : echt.map((v, i) => mix(v, DAG[i], f));
    this.nacht = n; this.lampen = glad(.12, .5, n); const mh = glad(-1, 12, m.hoogte) * m.deel * glad(.55, 1, n); // moonlight comes from the same side as the sun by day: the shadows are baked
    env.uSunCol.value.set(zn[0] + .070 * mh, zn[1] + .092 * mh, zn[2] + .150 * mh); env.uSky.value.set(...lu); env.uGnd.value.set(...gr); env.uFog.value.setRGB(...ne); env.uTop.value.set(...top); env.uGloed.value.set(...gl);
    env.uNacht.value = n; env.uLampAan.value = this.lampen; env.uDag.value.set(...[0, 1, 2].map((i) => (lu[i] * 1.25 + zn[i] * UP) / (LD[i] * 1.25 + ZD[i] * UP)));
    if (f >= 1) { env.uZon.value.copy(env.uSun.value); env.uMaan.value.set(0, -1, 0); } else { wijs(env.uZon.value, z); wijs(env.uMaan.value, m); }
    KANS.forEach((k, i) => { env.uKans.value[i + 1] = k ? op(UREN[k], u) : 0; });
    const l = this.lichten; if (!l) return; l.scene.background.setRGB(...ne); l.scene.fog?.color.setRGB(...ne); const k = Math.min(1, Math.max(...zn) / ZD[0]);
    l.zon.color.setRGB(...zn.map((v, i) => Math.min(1, v / ZD[i] / Math.max(k, .01) * [1, .871, .643][i]))); l.zon.intensity = l.z0 * (k + .05 * mh); l.lucht.intensity = l.l0 * lu[1] / LD[1] * (1 + .9 * this.lampen); // things near the player also catch some lamplight
  },
};
try { dag.altijd = localStorage.getItem('oc.dag') === '1'; } catch { /* private mode */ }
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search).get('dag'); if (q === '1' || q === '0') dag.altijd = q === '1'; } // ?dag=1: always day, for pictures that must be comparable
