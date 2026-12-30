// Bus stops and travel information: poles with their panel, shelters, bins, the displays of the bus stops and the bus station, the screens of the trains. Part of the city (PARTS in src/world/parts.js), reachable as world.haltes.
//   world.haltes.bij(x, z)     everything that leaves from the stop near x, z: see lijst.js. For a phone, a map, an information board
//   world.haltes.regels        the free lines at the bottom of the bus displays (invented); replace or extend the list
// Where things stand comes from the bake (tools/modules/haltes.mjs, extra.haltes) and public/ov/displays-trein.json (ProRail); what the displays say from the timetable (dienst.js) at the time of klok.js, with the real delay of
// vehicles near the player. Shapes: vorm.js, drawings: doek.js, dots: punten.js, shared textures: vel.js. Which part is measured, seen on a photo or invented: docs/ov-haltes.md.
// Costs: everything that stands still is in pools; texts exist only near the player, four times a second it is looked at which, and at most two of them are drawn per turn. Two draw calls for all texts together.
import { klok } from '../klok.js';
import { load } from '../dienst.js';
import { haalJson, volhouden } from '../../core/haal.js';
import { INSTANCE } from '../../world/materials.js';
import * as V from './vorm.js';
import * as T from './doek.js';
import { Vel, Platen, glasmat } from './vel.js';
import { Led, LED } from './punten.js';
import { bij, vertrekken, dag } from './lijst.js';

const VER = { low: { paneel: 16, naam: 28, led: 40, trein: 45, tijden: 6, poster: 22, vorm: 150 }, medium: { paneel: 26, naam: 42, led: 65, trein: 70, tijden: 8, poster: 34, vorm: 210 }, high: { paneel: 34, naam: 55, led: 85, trein: 90, tijden: 9, poster: 45, vorm: 280 } };
const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'], MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const kies = (s) => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }, TINT = [[1, .93, .82], [.8, .88, .97], [.84, .95, .84], [.98, .86, .8]];

export const haltes = {
  name: 'haltes', stops: new Map(), schermen: new Map(), T: 0, fout: 0,
  regels: ['Een fijne reis!', "Welkom in 's-Hertogenbosch", 'Check in en check uit', 'Achterin is plaats', 'Houd de deuren vrij', 'Steek uw hand op', 'Vergeet uw tas niet'],
  bij(x, z, o) { return this.D ? bij(this.D, this.world.ov, x, z, o) : null; },

  async init(world) {
    this.world = world; world.haltes = this; const laag = world.quality === 'low', v = this.ver = VER[world.quality] ?? VER.medium, m = v.vorm, dicht = laag ? 34 : 60; [this.D, this.trein] = await Promise.all([volhouden(load), haalJson(`${import.meta.env?.BASE_URL ?? '/'}ov/displays-trein.json`).then((d) => d.displays.filter((q) => !q.plan)).catch(() => [])]);
    const pool = (name, geo, ver, to = m, mat = 'prop') => world.pool({ name: `halte-${name}`, levels: ver ? [{ geo, to: dicht }, { geo: ver, to }] : [{ geo, to }], mat }), G = glasmat(INSTANCE);
    this.P = { paal: pool('paal', V.paal(), V.paalVer()), blauw: pool('abri-blauw', V.abri(true), V.abriVer(true)), grijs: pool('abri-grijs', V.abri(false), V.abriVer(false)), glas1: pool('glas-1', V.glas(false), null, laag ? 45 : 90, G), glas2: pool('glas-2', V.glas(true), null, laag ? 45 : 90, G), scherm: pool('scherm', V.scherm()), mast: pool('mast', V.mast()), bak: pool('bak', V.bak(), null, m * .5), bank: pool('bank', V.bank(), null, m * .5), groot: pool('groot', V.groot()), roof: pool('trein-dak', V.treinkast(false)), post: pool('trein-paal', V.treinkast(true)) };
    this.vel = new Vel(world.renderer, laag); this.platen = new Platen(world.scene, this.vel.mat, 200, false); this.leds = new Platen(world.scene, this.vel.ledmat, 80, true); this.dots = new Led();
  },

  load(c) {
    const D = this.D, P = this.P, X = (p) => (p ? { x: p[0] + c.ox, y: p[1], z: p[2] + c.oz } : null), S = (c.x ?? []).map((o) => { const hs = o.i.map((i) => D.perId.get(i)).filter(Boolean); return hs.length ? { key: o.i[0], ids: o.i, h: hs[0], hs, rot: Math.PI / 2 - o.b, p: X(o.p), a: (o.a ?? []).map((q) => ({ ...X(q), t: q[3], sx: q[4] ?? 1, sz: q[5] ?? 1 })), d: X(o.d), k: X(o.k), z: X(o.z), g: X(o.g), s: o.s } : null; }).filter(Boolean);
    const zet = (p, l, f) => { if (l.length) p.set(c.key, l.length, (i, o) => { const q = l[i]; o.x = q.x; o.y = q.y; o.z = q.z; o.rot = q.rot; if (q.sx) { o.sx = q.sx; o.sy = 1; o.sz = q.sz; } f?.(q, o); }); }, van = (k) => S.filter((s) => s[k]).map((s) => ({ ...s[k], rot: s.rot, s: s.s })), A = S.flatMap((s) => s.a.map((q) => ({ ...q, rot: s.rot, n: kies(s.key) })));
    zet(P.paal, van('p')); zet(P.blauw, A.filter((q) => q.t === 2), (q, o) => { [o.r, o.g, o.b] = TINT[q.n % 4]; }); zet(P.grijs, A.filter((q) => q.t !== 2)); zet(P.glas1, A.filter((q) => q.t === 2)); zet(P.glas2, A.filter((q) => q.t !== 2)); zet(P.scherm, van('d')); zet(P.mast, van('d').filter((q) => !q.s)); zet(P.bak, van('k'), (q, o) => { [o.r, o.g, o.b] = q.s ? [.5, .52, .53] : [.13, .2, .4]; }); zet(P.bank, van('z')); zet(P.groot, van('g').map((q) => ({ ...q, rot: q.rot + Math.PI / 2 })));
    const B = this.trein.filter((d) => d.x >= c.x0 && d.x < c.x1 && d.z >= c.z0 && d.z < c.z1).map((d) => ({ ...d, y: (d.y ?? (c.ground(d.x, d.z, 40) ?? 5) + (d.kind === 'list' ? 2.1 : 2.5)) + d.hgt / 2, rot: Math.PI - d.h })); for (const [k, p] of [['roof', P.roof], ['post', P.post]]) zet(p, B.filter((d) => (d.hang === 'post') === (k === 'post')), (q, o) => { o.sx = q.w; o.sy = q.hgt; o.sz = q.dep; });
    if (S.length) this.stops.set(c.key, S); if (B.length) this.schermen.set(c.key, B); this.T = 0; if (!S.length && !B.length) return undefined;
    return () => { for (const p of Object.values(P)) p.clear(c.key); this.stops.delete(c.key); this.schermen.delete(c.key); this.T = 0; };
  },

  update(dt, world) { if ((this.T -= dt) > 0) return; this.T = .25; const c = world.camera.position; this._teken(c.x, c.z, world, klok.nu()); },

  _teken(cx, cz, world, t) {
    const { vel, platen, leds, D, ver } = this, ov = world.ov, tijd = klok.delen(t), dag1 = `${tijd.datum}`; vel.klok++; vel.beurt = world.quality === 'low' ? 1 : 3; platen.begin(cx, cz); leds.begin(cx, cz);
    const L = this.L ??= []; L.length = 0; for (const S of this.stops.values()) for (const s of S) { const q = s.p ?? s.d ?? s.a[0]; if (!q) continue; s.afst = Math.hypot(q.x - cx, q.z - cz); if (s.afst < ver.led + 5) L.push(s); } L.sort((a, b) => a.afst - b.afst);
    // a plate on a thing with turn rot: lx, lz = its middle in the axes of the thing, s = +1 / -1: it looks along +x or -x
    const op = (rot, q, lx, y, lz, s, w, h, uv, e, P = platen) => { const k = Math.cos(rot), i = Math.sin(rot); P.zet(q.x + lx * k + lz * i, q.y + y, q.z - lx * i + lz * k, s * k, -s * i, w, h, uv, e); };
    let blad = false; for (const s of L) {
      if (s.p && s.afst < ver.paneel) { const lijnen = this._lijnen(s), g = vel.geef('paneel', s.key, 'p', (g, w, h) => T.paneel(g, w, h, { naam: s.h.name, plaats: s.h.town, lijnen, code: s.h.code, perron: s.s ?? s.h.platform })); if (g) for (const n of [1, -1]) op(s.rot, s.p, n * (V.PANEEL.x + .003), V.PANEEL.y, 0, n, V.PANEEL.w, V.PANEEL.h, vel.uv('paneel', g), 0);
        if (!blad && s.afst < ver.tijden) { blad = true; const g = vel.geef('tijden', s.key, dag1, (g, w, h) => T.tijden(g, w, h, { naam: s.h.name, datum: `${DAGEN[tijd.week]} ${tijd.dag} ${MAAND[tijd.maand - 1]} ${tijd.jaar}`, groepen: dag(D, s.ids, t) })); if (g) for (const n of [1, -1]) op(s.rot, s.p, n * (V.TIJDEN.x + .003), V.TIJDEN.y, 0, n, V.TIJDEN.w, V.TIJDEN.h, vel.uv('tijden', g), 0); } }
      for (const q of s.a) if (q.t === 2) { if (s.afst < ver.naam) { const g = vel.geef('naam', s.h.name, 'n', (g, w, h) => T.naam(g, w, h, s.h.name)); if (g) for (const n of [1, -1]) op(s.rot, q, n * V.NAAM.x * q.sx, V.NAAM.y, 0, n, V.NAAM.w, V.NAAM.h, vel.uv('naam', g), 0); } if (s.afst < ver.poster) for (const n of [1, -1]) { const k = (kies(s.key) + (n > 0 ? 1 : 0)) % 3, g = vel.geef('poster', k, 'x', (g, w, h) => T.poster(g, w, h, k)); if (g) op(s.rot, q, (-V.POSTER.x + n * V.POSTER.dx) * q.sx, V.POSTER.y, 0, n, V.POSTER.w * q.sz, V.POSTER.h, vel.uv('poster', g), .35); } }
      if (s.d) this._bus(s, t, tijd, op, ov); if (s.g) this._groot(s, t, tijd, ov);
    }
    vel.beurt = Math.max(vel.beurt, world.quality === 'low' ? 1 : 2); this._treinen(cx, cz, t, tijd, ov); // they never wait for the stops
    platen.klaar(); leds.klaar();
  },
  _lijnen(s) { return s.lijnen ??= (() => { const D = this.D, K = new Map(D.lijnen.map((l) => [l.nr, l])); return [...new Set(s.hs.flatMap((h) => h.lines))].map((nr) => ({ nr, kleur: K.get(nr)?.color, tekst: K.get(nr)?.text })); })(); },

  /** LED display of a bus stop: five departures and a free line. */
  _bus(s, t, tijd, op, ov) {
    const { vel, D, regels } = this, S = T.SCHERM, voor = vel.geef('voor', 'voor', 'x', (g, w, h) => T.schermvoor(g, w, h)); if (!voor) return;
    if ((s.leesT ?? 0) <= t - 2 || s.leesT > t) { s.leesT = t; s.rijen = vertrekken(D, ov, s.ids, t, 5).map((r) => ({ line: r.line, naar: r.destination, min: r.here ? null : r.minutes < 60 ? `${r.minutes} min` : r.klok, late: r.late })); }
    // the last line: a delay, the letter of the bay or a free line, 10 seconds each
    const beurt = Math.floor(t / 10) + kies(s.key) % 97, laat = beurt % 3 === 0 && s.rijen.find((r) => r.late >= 2), vrij = !s.rijen.length ? 'Geen vertrek vandaag' : laat ? `Lijn ${laat.line}: ${laat.late} min later` : beurt % 3 === 1 && s.s ? `Perron ${s.s}` : regels[beurt % regels.length], d = { tijd: tijd.tijd, rows: s.rijen, regel: vrij }, g = vel.geef('led', s.key, JSON.stringify(d), () => this.dots.zet(d));
    for (const n of [1, -1]) { const x = n * .1035, y = V.KAST_Y + S.h / 2, z = (u) => V.KAST_Z + n * (S.w / 2 - u); op(s.rot, s.d, x, V.KAST_Y, V.KAST_Z, n, S.w, S.h, vel.uv('voor', voor), 0); if (!g) continue;
      const kb = LED.klokB * S.stip, kh = LED.klokH * S.stip, rb = LED.w * S.stip, rh = (LED.h - LED.klokH) * S.stip; op(s.rot, s.d, x + n * .003, y - S.klok[1] - kh / 2, z(S.klok[0] + kb / 2), n, kb, kh, [0, 0, LED.klokB, LED.klokH], g.p, this.leds); op(s.rot, s.d, x + n * .003, y - S.rijen[1] - rh / 2 + .008, z(S.rijen[0] + rb / 2), n, rb, rh, [0, LED.klokH, LED.w, LED.h], g.p, this.leds); }
  },

  /** The large overview of the bus station: the next ten buses of all bays, on both sides. */
  _groot(s, t, tijd, ov) {
    const { vel, D, platen } = this; if ((s.grootT ?? 0) <= t - 2 || s.grootT > t) { s.grootT = t; this.bays ??= D.haltes.filter((h) => h.kind === 'bus' && h.place === s.h.place && h.platform).map((h) => h.id); s.groot = vertrekken(D, ov, this.bays, t, 10).map((r) => ({ line: r.line, kleur: r.color, tekst: r.text, naar: r.destination, perron: r.platform, min: r.here ? 'nu' : r.minutes < 60 ? `${r.minutes} min` : r.klok })); }
    const d = { tijd: tijd.tijd, rijen: s.groot }, g = vel.geef('groot', 'groot', JSON.stringify(d), (g, w, h) => T.buslijst(g, w, h, d)); if (!g) return; const q = s.g, nx = Math.cos(s.rot), nz = -Math.sin(s.rot), G = V.GROOT;
    for (const n of [1, -1]) platen.zet(q.x + n * nx * G.z, q.y + G.y, q.z + n * nz * G.z, n * nx, n * nz, G.w, G.h, vel.uv('groot', g), 1);
  },

  /** Screens of the railway stations: the next train of a track, or a list of the whole station. */
  _treinen(cx, cz, t, tijd, ov) {
    const { vel, platen, D, ver } = this, L = this.M ??= []; L.length = 0; for (const S of this.schermen.values()) for (const d of S) { d.afst = Math.hypot(d.x - cx, d.z - cz); if (d.afst < ver.trein && (cx - d.x) * Math.sin(d.h) - (cz - d.z) * Math.cos(d.h) > 0) L.push(d); } if (!L.length) return; L.sort((a, b) => a.afst - b.afst);
    if (!this.perron) { this.perron = new Map(); for (const h of D.haltes) if (h.kind === 'trein') { const st = Math.abs(h.x) < 900 ? 'Ht' : h.x > 3000 ? 'Rs' : 'Hto', nr = h.platform.replace(/\D/g, ''), deel = h.platform.replace(/\d/g, ''); for (const k of deel ? [`${st}:${nr}${deel}`] : [`${st}:${nr}a`, `${st}:${nr}b`]) { if (!this.perron.has(k)) this.perron.set(k, []); this.perron.get(k).push(h.id); } if (!this.perron.has(st)) this.perron.set(st, []); this.perron.get(st).push(h.id); } this.lees = new Map(); }
    const lees = (k, n) => { let q = this.lees.get(k); if (!q || t - q.t > 5 || t < q.t) this.lees.set(k, q = { t, r: vertrekken(D, ov, this.perron.get(k) ?? [], t, n).map((r) => ({ tijd: r.klok, laat: r.late, soort: r.trainType || 'Trein', naar: r.destination, via: r.calls.slice(0, -1).filter((_, i, a) => i === 0 || i === Math.floor(a.length / 2)).join(', '), spoor: r.platform })) }); return q.r; };
    for (const d of L) {
      const soort = d.kind === 'platform' ? 'trein' : d.kind === 'concourse' ? 'hal' : d.kind === 'list' ? 'lijst' : null, nx = Math.sin(d.h), nz = -Math.cos(d.h), af = d.dep * .535 + .006; if (!soort) { const k = kies(d.id) % 3, g = vel.geef('poster', k, 'x', (g, w, h) => T.poster(g, w, h, k)); if (g) platen.zet(d.x + nx * af, d.y, d.z + nz * af, nx, nz, d.hgt * .6, d.hgt * .92, vel.uv('poster', g), .8); continue; }
      const nr = d.track?.split(':')[1], sleutel = soort === 'trein' ? `${d.st}:${nr}${d.part ?? 'a'}${d.clock ? 'k' : ''}` : `${soort}${d.st}`, rij = soort === 'trein' ? lees(`${d.st}:${nr}${d.part ?? 'a'}`, 2) : lees(d.st, 8), wat = JSON.stringify([rij, soort === 'trein' && !d.clock ? 0 : tijd.tijd]);
      const g = vel.geef(soort, sleutel, wat, (g, w, h) => (soort === 'trein' ? T.trein(g, w, h, { spoor: rij[0]?.spoor ?? nr, klok: d.clock ? [tijd.uur, tijd.min] : null, r: rij[0] ?? null, dan: rij[1] ?? null }) : T.lijst(g, w, h, { tijd: tijd.tijd, rijen: rij }, soort === 'hal'))); if (g) platen.zet(d.x + nx * af, d.y, d.z + nz * af, nx, nz, d.w * .95, d.hgt * .9, vel.uv(soort, g), 1);
    }
  },
};
