// The player as one of the people in the street, and the player's own car, bicycle, scooter, fatbike and boat. Drawn with soep.js like everybody else, but always in the finest shapes and
// before all others, so also when a street is full, empty, or the quality is low.
//   maakEigen()            once, before soep.init
//   tekenEigen(engine, dt) every frame, right after soep.begin (crowd.js does it)
// player.js decides where everything is: player.view (the player), player.vehicles[type].pose { zicht, x, y, z, h, helling, rol } and player.shadow { visible, y, k }. Nothing in here changes how anything moves.
// The figure is a doll with loose limbs (people.js, poppetje). A limb is told where its end has to be (pedal, handlebar, steering wheel, tiller, floor) and the knee or elbow follows from that.
import { soep, vorm, LICHT } from './soep.js';
import { player } from '../player.js';
import { input } from '../input.js';
import { BOT, poppetje } from '../people.js';
import { FACES } from '../people-faces.js';
import { EIGEN, FIETS, eigenFietsen, standaard } from './fietsen.js';
import { openAuto, stuurwiel, OPENPLEK } from './voertuigen.js';
import { EIGENBOOT, GOLFSTAP, eigenboot, eigengolf } from './boten-vormen.js';
import { plek } from './plek.js';
import { zon } from './licht.js';
import { donker, straal } from '../../world/licht.js';

const JAS = 0xd8432f, BROEK = 0x26344d, HAAR = 0x4a2f1c, GEZICHT = 38, HELM = 0xf4f0e4; // red jacket and dark blue trousers as before; one of the invented faces
/** Colours: 2 = paint, 3 = second colour. Everything of the player has the red of the jacket somewhere. */
const VERF = { car: [0xc8281f, 0xf4f0e4], bicycle: [0xb8261c, 0xf2b81e], scooter: [0xe9e2cf, 0xc8281f], fatbike: [0x1f2124, 0xc8281f], boat: [0x1f5a44, 0xc8432f] };
const GROF = { bicycle: 'stads', scooter: 'scooter', fatbike: 'fat' }, MAAT = { car: [1.12, 2.3], bicycle: [.3, .95], scooter: [.38, 1], fatbike: [.36, .95] };
const { sin, cos, abs, min, max, hypot, atan2, acos, PI } = Math, klem = (v, a, b) => v < a ? a : v > b ? b : v, wikkel = (a) => atan2(sin(a), cos(a)), mix = (a, b, u) => a + (b - a) * u;
const N = {}, I = soep.I, S = { t: 0, fase: 0, m: 0, g: 0, kijk: 0, doel: 0, knik: 0, knikD: 0, kijkT: 2, rust: 0, lean: 0, sta: 0, zon: 1, zonT: 0 }, O = {};

export function maakEigen() {
  if (N.klaar) return; N.klaar = true; for (const [k, g] of Object.entries(poppetje(['jet']))) N[k] = vorm(`ik-${k}`, g);
  for (const [k, b] of Object.entries(eigenFietsen())) N[k] = vorm(`ik-${k}`, b); N.standaard = vorm('ik-standaard', standaard());
  for (const d of [0, 1]) { const [uit, binnen] = openAuto(d); N[d ? 'carVer' : 'car'] = vorm(`ik-auto-${d}`, uit); N[d ? 'inVer' : 'in'] = vorm(`ik-auto-in-${d}`, binnen); } N.stuur = vorm('ik-stuur', stuurwiel()); N.boat = vorm('ik-boot', eigenboot()); N.golf = vorm('ik-golf', eigengolf());
}

// ---------------------------------------------------------------- a frame (vehicle or ground) and parts in it
const R = { x: 0, y: 0, z: 0, h: 0, p: 0, r: 0, zon: 1, cp: 1, sp: 0, cr: 1, sr: 0, ch: 1, sh: 0 };
function raam(x, y, z, h, p, r, licht) { R.x = x; R.y = y; R.z = z; R.h = h; R.p = p; R.r = r; R.zon = licht; R.cp = cos(p); R.sp = sin(p); R.cr = cos(r); R.sr = sin(r); R.ch = cos(h); R.sh = sin(h); }
/** Shape n with its origin at px, py, pz of the frame; a = turned forward (a limb that hangs down swings to the front), w = turned to the right, rol = tilted sideways. */
function deel(n, px, py, pz, a = 0, w = 0, rol = 0, br = 1, di = 1) {
  const y1 = py * R.cp - pz * R.sp, z1 = py * R.sp + pz * R.cp, x2 = px * R.cr - y1 * R.sr, y2 = px * R.sr + y1 * R.cr;
  I[0] = R.x + R.ch * x2 - R.sh * z1; I[1] = R.y + y2; I[2] = R.z + R.sh * x2 + R.ch * z1; I[3] = -R.h - w; I[4] = br; I[5] = 1; I[6] = di; I[7] = R.p + a; I[11] = R.r + rol; I[23] = R.zon; soep.zet(n);
}

// ---------------------------------------------------------------- the figure
const B = { a: 0, b: 0, y: 0, z: 0 }, K = { y: 0, z: 0, x: 0 };
/** Two bars of a and b metres from y0, z0 to y1, z1: their angles (0 = hanging, forward = +) and the joint between them. s = 1: that joint goes forward (knee), -1: backward (elbow). */
function buig(y0, z0, y1, z1, a, b, s) {
  const dy = y1 - y0, dz = z1 - z0, d = klem(hypot(dy, dz), abs(a - b) + .03, a + b - .001), r = atan2(-dz, -dy);
  B.a = r + s * acos(klem((a * a + d * d - b * b) / (2 * a * d), -1, 1)); B.b = r - s * acos(klem((b * b + d * d - a * a) / (2 * b * d), -1, 1)); B.y = y0 - cos(B.a) * a; B.z = z0 - sin(B.a) * a;
}
function kleren() { I.fill(0); I[16] = FACES[GEZICHT].skin; I[17] = JAS; I[18] = BROEK; I[19] = HELM; I[20] = HAAR; I[21] = GEZICHT; I[22] = 1; }
/** Trunk, scarf and head on hips at hx, hy, hz. lean = forward, kijk = head to the right, knik = head down. */
function lijf(hx, hy, hz, lean, kijk, knik, adem, haar = N.haar) {
  const s = sin(lean), c = cos(lean); K.x = hx; K.y = hy + .505 * c + adem * .35; K.z = hz - .505 * s; deel(N.romp, hx, hy, hz, -lean, 0, 0, 1 + adem, 1 + adem * 2.2); deel(N.sjaal, hx, hy, hz, -lean, 0, 0, 1 + adem, 1 + adem * 2.2);
  const y = hy + .6 * c, z = hz - .6 * s; deel(N.kop, hx, y, z, -knik, kijk); deel(haar, hx, y, z, -knik, kijk);
}
/** Leg by its angles: thigh forward, knee bent, spread sideways. */
function been(s, hx, hy, hz, a, knie, uit = 0) { const x = hx + s * BOT.heup, q = cos(a) * BOT.dij; deel(N.dij, x, hy, hz, a, 0, s * uit); deel(N.scheen, x + sin(s * uit) * q, hy - q * cos(uit), hz - sin(a) * BOT.dij, a - knie, 0, s * uit); }
/** Leg with the sole on y, z. */
function voet(s, hx, hy, hz, y, z, uit = 0) { buig(hy, hz, uit ? hy - (hy - y) / cos(uit) : y, z, BOT.dij, BOT.scheen, 1); been(s, hx, hy, hz, B.a, B.a - B.b, uit); }
/** Arm by its angles: upper arm forward, elbow bent. */
function arm(s, a, elleboog, uit = 0) { const x = K.x + s * BOT.schouder, q = cos(a) * BOT.boven; deel(s < 0 ? N.bovenL : N.bovenR, x, K.y, K.z, a, 0, s * uit); deel(N.onder, x + sin(s * uit) * q, K.y - q * cos(uit), K.z - sin(a) * BOT.boven, a + elleboog, 0, s * uit * .3); }
/** Arm with the hand at x, y, z. */
function hand(s, x, y, z) {
  const sx = K.x + s * BOT.schouder, dx = x - sx, dz = K.z - z, r = hypot(dx, dz), w = r < .04 ? 0 : dz >= 0 ? atan2(dx, dz) : atan2(-dx, -dz); buig(K.y, 0, y, dz >= 0 ? -r : r, BOT.boven, BOT.onder, -1);
  deel(s < 0 ? N.bovenL : N.bovenR, sx, K.y, K.z, B.a, w); deel(N.onder, sx - sin(w) * B.z, B.y, K.z + cos(w) * B.z, B.b, w);
}

/** Where the head turns to: with the camera, round about when nothing happens. */
function rondkijken(dt, rustig, bocht) {
  S.rust = rustig ? S.rust + dt : 0; if ((S.kijkT -= dt) < 0) { S.kijkT = 1.3 + Math.random() * 2.8; const weg = S.rust > 1.6 && Math.random() < .72; S.doel = weg ? (Math.random() - .5) * 2.1 : 0; S.knikD = weg ? (Math.random() - .4) * .3 : 0; }
  let d = rustig ? S.doel : bocht; if (rustig && player.lookIdle < 1.4) { d = klem(wikkel(player.camYaw - R.h), -1.1, 1.1); S.kijkT = max(S.kijkT, .8); } const u = min(1, dt * (rustig ? 3.6 : 6)); S.kijk += (d - S.kijk) * u; S.knik += ((rustig ? S.knikD : 0) - S.knik) * u;
}

function teVoet(w, dt) {
  const v = player.speed, k = min(1, dt * 9); S.t += dt; S.m += (klem(v / 1.1, 0, 1) - S.m) * k; S.g += (klem((v - 2.2) / 1.7, 0, 1) - S.g) * k; const m = S.m, g = S.g, f = S.fase = (S.fase + v * dt * (3.7 - 1.7 * g)) % (2 * PI), sf = sin(f);
  raam(w.x, w.y, w.z, w.h, 0, (1 - m) * sin(S.t * .45) * .012, S.zon); rondkijken(dt, v < .15, klem(wikkel(player.camYaw - w.h), -.5, .5) * .5); kleren(); const adem = sin(S.t * (1.8 + g * 3)) * .009;
  if (player.fall > 2.5) { // in the air
    const z = sin(S.t * 11) * .25; lijf(0, .92, 0, .12, 0, .25, 0); been(-1, 0, .92, 0, .5 + z * .5, .7); been(1, 0, .92, 0, -.1 - z * .5, .9); arm(-1, 2.2 + z, .3, .3); arm(1, 2.2 - z, .3, .3); return;
  }
  // the legs: swing at the hip as long as a step at this speed asks, the knee bends while the leg comes forward; the hips are as high as the leg that stands lets them
  const A = m * mix(.36, .64, g), op = g * .16, H = (q) => A * sin(q) + op * m, Q = (q) => m * (mix(.07, .32, g) + mix(.95, 1.65, g) * max(0, cos(q - .3)) ** 1.4) + .03, h0 = H(f), h1 = H(f + PI), q0 = Q(f), q1 = Q(f + PI);
  const lang = (a, q) => cos(a) * BOT.dij + cos(a - q) * BOT.scheen, y = mix(max(lang(h0, q0), lang(h1, q1)), .85 + .07 * sf * sf, g), lean = .015 + m * .035 + g * .13;
  lijf(0, y, 0, lean, S.kijk, S.knik + g * .04, adem); been(-1, 0, y, 0, h0, q0); been(1, 0, y, 0, h1, q1);
  const z = m * mix(.34, .72, g), e = mix(.16 + (1 - m) * .06, 1.45, g), rust = (1 - m) * sin(S.t * 1.8) * .012; arm(-1, -sf * z + lean * .4 - g * .12 + rust, e + max(0, -sf) * .22 * m, .07); arm(1, sf * z + lean * .4 - g * .12 + rust, e + max(0, sf) * .22 * m, .07);
}

// ---------------------------------------------------------------- vehicles
const stand = (type) => O[type] ??= { wiel: 0, trap: .6, rol: 0, helling: NaN, v: 0, a: 0, knip: 0, knipT: 0, zon: 1, zonT: 0 };
function voertuig(type, n, licht, wiel = 0, st = 0, trap = 0) { const [verf, twee] = VERF[type]; I.fill(0); I[13] = st; I[12] = wiel; I[15] = trap; I[16] = I[17] = verf; I[18] = I[19] = twee; I[21] = licht; deel(n, 0, 0, 0); if (type === 'car') deel(n === N.car ? N.in : N.inVer, 0, 0, 0); }

/** The steering wheel of the car: a quarter turn round, so that its own axis lies along the column. */
function stuur(spin) { const [x, y, z] = OPENPLEK.stuur; I.fill(0); I[12] = -spin; deel(N.stuur, x, y, z, -R.p, -PI / 2, R.p - R.r - OPENPLEK.schuin); }

/** The vehicle the player sits in or on, with the player. */
function rijdt(v, dt) {
  const type = v.type, o = stand(type), p = v.pose, s = v.speed, i = input.state, auto = type === 'car', boot = type === 'boat', E = EIGEN[type], avond = donker(); if (!p) return;
  if (avond && !boot) { const e = auto ? 2 : .8, a = auto ? 2.1 : type === 'bicycle' ? .9 : 1.4, x = Math.sin(p.h), z = -Math.cos(p.h); straal(p.x + x * e, p.y, p.z + z * e, p.h + v.steer * .3, auto ? 30 : type === 'bicycle' ? 13 : 20, a, a * .92, a * .76); straal(p.x - x * e, p.y, p.z - z * e, p.h + Math.PI, 5, .28, .02, .01); }
  if (dt) { o.a += ((s - o.v) / dt - o.a) * min(1, dt * 8); o.v = s; } if (o.helling !== o.helling) o.helling = p.helling; o.helling += (p.helling - o.helling) * min(1, dt * 14);
  // lights: brakes when the player brakes, the indicator when steering at low speed, headlights in the evening
  const remt = i.brake || (i.padA && !v.spec.turbo) || (i.y < -.05 && s > .4) || (i.y > .05 && s < -.4) || (auto && abs(s) < .15); if (abs(s) < 7.5 && abs(i.x) > .3) { o.knip = i.x < 0 ? -1 : 1; o.knipT = 1.5; } else if ((o.knipT -= dt) < 0) o.knip = 0;
  const licht = (remt || (avond && !auto) ? LICHT.REM : 0) | (o.knip < 0 ? LICHT.LINKS : o.knip > 0 ? LICHT.RECHTS : 0) | (avond || type === 'scooter' ? LICHT.KOP : 0), draai = s / v.spec.base * Math.tan(v.steer); S.t += dt; o.zon = S.zon;
  if (auto) {
    const P = OPENPLEK, duik = klem(-o.a * .0035, -.02, .03); o.rol += (klem(draai * s * .0035, -.035, .035) - o.rol) * min(1, dt * 6); o.wiel = (o.wiel + s * dt / .315) % (2 * PI); raam(p.x, p.y, p.z, p.h, o.helling - duik, o.rol, S.zon); voertuig(type, N.car, licht, o.wiel, v.steer);
    const spin = klem(v.steer * 2.6, -1.35, 1.35), [hx, hy, hz] = P.heup, [cx, cy, cz] = P.stuur; stuur(spin);
    rondkijken(dt, abs(s) < .3, klem(v.steer * 1.1 + (s < -.5 ? 1.2 : 0), -1.2, 1.2)); kleren(); lijf(hx, hy, hz, -.13 + klem(-o.a * .006, -.04, .08), S.kijk, S.knik, sin(S.t * 1.8) * .008); voet(-1, hx, hy, hz, P.voet[1], P.voet[2] + .1); voet(1, hx, hy, hz, P.voet[1] + (remt ? .03 : 0), P.voet[2]);
    for (const e of [-1, 1]) { const t = e * 1.4 + spin; hand(e, cx + sin(t) * P.straal, cy + cos(t) * P.straal * cos(P.schuin), cz - cos(t) * P.straal * sin(P.schuin)); } return;
  }
  if (boot) {
    const M = EIGENBOOT, w = sin(S.t * 1.1) * .012; raam(p.x, p.y + w * .6, p.z, p.h, klem(s, 0, 4) * .006, w + klem(draai * s * .02, -.05, .05), S.zon); voertuig(type, N.boat, licht, 0, -v.steer * .9);
    const st = -v.steer * .9, d = M.helm[2] - M.motor, hx = M.helm[0] * cos(st) - d * sin(st), hz = M.motor + d * cos(st) + M.helm[0] * sin(st), [zx, zy, zz] = M.zit; rondkijken(dt, abs(s) < .4 || abs(v.steer) < .05, klem(v.steer * 1.4, -1, 1)); kleren(); lijf(zx, zy, zz, .06, S.kijk, S.knik, sin(S.t * 1.8) * .009);
    voet(-1, zx, zy, zz, .12, zz - .5); voet(1, zx, zy, zz, .12, zz - .4); hand(-1, zx - .16, zy + .14, zz - .3); hand(1, hx, M.helm[1], hz); o.golf = ((o.golf ?? 0) + max(0, s) * dt * .8) % GOLFSTAP; if (s > .5) { raam(p.x, p.y, p.z, p.h, 0, 0, S.zon); I.fill(0); deel(N.golf, 0, 0, o.golf, 0, 0, 0, min(1, .45 + s * .14), 1); } return;
  }
  // bicycle, fatbike, scooter
  const T = E.trap, staat = abs(s) < .35, snel = v.spec.turbo && s > v.spec.max + .6; o.rol += (p.rol - o.rol) * min(1, dt * 12); o.wiel = (o.wiel + s * dt / E.r) % (2 * PI); if (T && !snel && s > .3 && i.y > -.05 && !remt) o.trap = (o.trap + s * dt * T.rad) % (2 * PI); else if (T && (snel || staat)) o.trap += wikkel(PI / 2 - o.trap) * min(1, dt * 5); // coasting: feet still; standing or turbo: pedals level
  S.sta += ((staat ? 1 : 0) - S.sta) * min(1, dt * 7); S.lean += (E.romp + (snel ? .42 : 0) + (T && i.y > .3 && s < v.spec.max * .6 ? .07 : 0) - S.lean) * min(1, dt * 5); const u = S.sta;
  raam(p.x, p.y, p.z, p.h, o.helling, o.rol + u * .05, S.zon); voertuig(type, N[type], licht, o.wiel, v.steer, o.trap);
  const hoog = mix(E.zit[0], min(E.zit[0], .872), u), hz = E.zit[1] - u * (E.zit[0] > 1 ? .22 : .06), hx = -u * .05; rondkijken(dt, staat, klem(v.steer * 1.2, -.9, .9)); kleren(); lijf(hx, hoog, hz, S.lean - u * .05, S.kijk, S.knik + S.lean * .1 - (snel ? .12 : 0), sin(S.t * 1.8) * .009, type === 'scooter' ? N['haar-jet'] : undefined);
  for (const e of [-1, 1]) {
    let y, z, uit = 0; if (T) { const t = o.trap + (e > 0 ? 0 : PI); y = T.y + cos(t) * T.l + .025; z = T.z - sin(t) * T.l + .05; } else { y = E.voet[1]; z = E.voet[2] + (e > 0 ? 0 : .05); uit = .03; } if (e < 0 && u > .02) { y = mix(y, .008, u); z = mix(z, hz - .08, u); uit = mix(uit, .17, u); } // left foot on the ground
    voet(e, hx, hoog, hz, y, z, uit); const x = e * E.hand[0], d = E.hand[2] - E.as; hand(e, x * cos(v.steer) - d * sin(v.steer), E.hand[1], E.as + d * cos(v.steer) + x * sin(v.steer));
  }
}

/** One of the player's vehicles that waits somewhere. */
function wacht(v, dt, world) {
  const p = v.pose, type = v.type; if (!p?.zicht || !soep.ziet(p.x, p.z, 3)) return; const d2 = soep.ver(p.x, p.z), o = stand(type); if (d2 > 1e5) return; if ((o.zonT -= dt) < 0) { o.zonT = 1; o.zon = zon(world, p.x, p.z); } const fijn = d2 < 1600, boot = type === 'boat', auto = type === 'car', w = boot ? sin(S.t * .9 + 1) * .014 : 0;
  raam(p.x, p.y + w * .5, p.z, p.h, p.helling, auto ? 0 : boot ? w : .07, o.zon); voertuig(type, fijn || boot ? N[type] : auto ? N.carVer : FIETS[GROF[type]].v[1], 0, o.wiel, auto ? .12 : boot ? 0 : -.38, o.trap); if (fijn && auto) stuur(.3); if (fijn && GROF[type]) deel(N.standaard, 0, 0, 0);
  if (!boot && d2 < 32400) soep.schaduw(p.x, p.y, p.z, -p.h, ...MAAT[type], p.helling, .5); o.helling = NaN; o.v = 0; o.knip = 0;
}

export function tekenEigen(engine, dt) {
  const w = player.view, v = player.vehicle, world = engine.world, s = player.shadow; if (!w) return; dt = engine.paused ? 0 : min(dt, .1); if ((S.zonT -= dt) < 0) { S.zonT = .15; S.zonD = zon(world, w.x, w.z); } S.zon += ((S.zonD ?? 1) - S.zon) * min(1, dt * 5);
  if (!v) teVoet(w, dt); else if (player.vehicles[v.type] === v) rijdt(v, dt); // in a bus or train (src/transit) the player is not seen
  for (const k in player.vehicles) if (player.vehicles[k] !== v) wacht(player.vehicles[k], dt, world);
  if (s?.visible) { const m = v && MAAT[v.type]; soep.schaduw(w.x, s.y, w.z, -w.h, m ? m[0] : .36, m ? m[1] : .36, v?.pose?.helling ?? 0, (m ? .2 : .12) + .32 * S.zon * s.k); }
}
