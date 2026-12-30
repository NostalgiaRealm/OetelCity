// Trains of the timetable on the real tracks (graph and routes: tools/ov/spoor-route.mjs, geometry of ProRail). Gives dienst.js path pieces that work like those of the buses. No three.js in here.
import { Spoor } from '../../tools/ov/spoor-route.mjs';
import { TYPES } from './trein/types.js';

/** Next station outside the city -> the line on which the train comes in or leaves. */
const LIJN = [[/^(Utrecht|Geldermalsen|Zaltbommel|Houten|Culemborg)/, 'Utrecht'], [/^(Eindhoven|Vught|Boxtel|Best)/, 'Eindhoven'], [/^(Tilburg|Breda)/, 'Tilburg'], [/^(Oss|Nijmegen|Ravenstein|Wijchen)/, 'Nijmegen']], STATION = { "'s-Hertogenbosch": 'Ht', "'s-Hertogenbosch Oost": 'Hto', Rosmalen: 'Rs' };
const STAP = 12; // m between the samples of the speed

/** Make-up of a train, 'virm6+virm4' -> {delen, lengte, bakken (coaches for the stop boards), vmax (km/h), op, af (m/s2)} */
export function stel(type) {
  const delen = type.split('+'), T = delen.map((k) => TYPES[k] ?? TYPES.virm4), lengte = T.reduce((s, t) => s + t.length, 0) + (T.length - 1) * .6;
  return { delen, lengte, bakken: Math.max(2, Math.ceil(lengte / 27 - .15)), vmax: Math.min(...T.map((t) => t.vmax)), op: Math.min(...T.map((t) => t.acc)) * .9, af: Math.min(...T.map((t) => t.dec)) * .62 };
}
/** Piece of a train's way between two stops; same use as Pad (pad.js). s = metres of the head from the first stop. */
class Stukspoor {
  constructor(r, d0, d1, vmax) { const n = this.n = Math.max(3, Math.ceil((d1 - d0) / STAP) + 1); this.r = r; this.d0 = d0; this.len = d1 - d0; this.S = new Float32Array(n); this.A = new Float32Array(n); this.V = new Float32Array(n); for (let i = 0; i < n; i++) { this.S[i] = this.len * i / (n - 1); const d = d0 + this.S[i]; this.V[i] = Math.min(vmax, r.limit(d), r.limit(Math.min(d1, d + STAP))) / 3.6; } }
  punt(s, out = {}) { const p = this.r.at(this.d0 + s); out.x = p.x; out.z = p.z; out.a = p.h; out.h = p.y; out.v = p.v / 3.6; return out; }
}
export class Spoorweg {
  constructor(json) { this.S = new Spoor(json); this.wegen = new Map(); }
  /** Way of a train along stops [{n: name, p: platform}] with make-up `t` (stel()); `na` = the way after which the same train turns round here. {r, d: [place of every stop], zij: ['links' | 'rechts' | null], stukken} or null. */
  weg(stops, t, type, na = null) {
    const key = stops.map((s) => `${s.n}:${s.p ?? ''}`).join('>') + `|${type}|${na ? na.key : ''}`; let W = this.wegen.get(key); if (W !== undefined) return W;
    const naam = stops.map((s) => STATION[s.n] ? `${STATION[s.n]}${s.p ? `:${parseInt(s.p, 10)}` : ''}` : LIJN.find(([re]) => re.test(s.n))?.[1]), ht = stops.find((s) => STATION[s.n] === 'Ht'), zuid = /Eindhoven|Tilburg/.test(naam.at(-1) ?? '') || naam[0] === 'Utrecht' || (naam[0] === 'Nijmegen' && /^Ht/.test(naam.at(-1) ?? '')), half = /[ab]$/.exec(ht?.p ?? '')?.[0], o = { cars: t.bakken, length: t.lengte, far: half ? (zuid ? half === 'b' : half === 'a') : false, ...(STATION[stops[0].n] && { dir: zuid ? 1 : -1 }) };
    W = null; try { const keert = na && na.naam.at(-1) === naam[0] && na.zuid !== zuid, r = keert ? this.S.turn(na.r, naam.at(-1), naam.slice(1, -1), o) : this.S.route(naam[0], naam.at(-1), naam.slice(1, -1), o); let q = 0;
      const d = naam.map((n, i) => { if (STATION[stops[i].n]) { const s = r.stops[q++]; return s.d; } return i ? r.L : 0; }), zij = naam.map((n, i) => STATION[stops[i].n] ? r.stops.find((s) => Math.abs(s.d - d[i]) < .01)?.side === 'L' ? 'links' : 'rechts' : null);
      W = { key, r, naam, zuid, lengte: t.lengte, d, zij, buiten: stops.map((s) => !STATION[s.n]), stukken: d.slice(1).map((b, i) => new Stukspoor(r, d[i], b, t.vmax)) }; } catch (e) { console.warn('no way for train', key, e.message); }
    this.wegen.set(key, W); return W;
  }
}
