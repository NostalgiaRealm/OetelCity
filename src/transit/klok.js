// The clock of the city: the real time in Europe/Amsterdam. Everything that depends on the time (buses, trains, displays, station clock) asks this clock, never Date.now().
//
//   import { klok } from '../klok.js';
//   klok.nu()        seconds since 1970 (UTC, with fraction). This is the `t` of every function in dienst.js
//   klok.delen(t)    {jaar, maand (1-12), dag, uur, min, sec (with fraction), week (0 = Sunday), datum '2027-01-04', tijd '08:15'} on the clock in 's-Hertogenbosch
//   klok.uur(t)      hour of the day with fraction, 0..24, for hands and daylight
//   klok.zet('2027-01-04T08:15')   go to another moment (local time) and follow the clock from there; klok.zet(null) = back to the real time
//   klok.tempo = 10                time runs 10 times as fast (to test); 1 = real, 0 = stands still
//   klok.echt        true when it shows the real time
// In the address: ?tijd=2027-01-04T08:15 (also with seconds) starts at that moment and runs on; &tempo=10 makes it faster.
//
// Summer time follows the rule of the European Union (last Sunday of March and of October, 01:00 UTC), checked against the time zone data of Node for the whole period of the timetable.

const last = (y, m) => { const d = Date.UTC(y, m, 0) / 1000; return d - new Date(d * 1000).getUTCDay() * 86400 + 3600; }; // 01:00 UTC on the last Sunday of month m (1-12)
const jaren = new Map(), grens = (y) => { let g = jaren.get(y); if (!g) jaren.set(y, g = [last(y, 3), last(y, 10)]); return g; };
/** Seconds that the clock in Amsterdam is ahead of UTC at moment t (seconds since 1970). */
export function voor(t) { const [a, b] = grens(new Date(t * 1000).getUTCFullYear()); return t >= a && t < b ? 7200 : 3600; }
/** Moment (s) of a local date and time. An hour that does not exist (start of summer time) moves on one hour; of the double hour in October you get the first. */
export function moment(jaar, maand, dag, uur = 0, min = 0, sec = 0) { const u = Date.UTC(jaar, maand - 1, dag, uur, min, 0) / 1000 + sec, a = u - 7200; return voor(a) === 7200 ? a : u - 3600; }
/** '2027-01-04T08:15[:30]' (local) to a moment, or NaN. */
export function lees(s) { const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d?):(\d\d)(?::(\d\d(?:\.\d+)?))?)?$/.exec(String(s ?? '').trim()); return m ? moment(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0)) : NaN; }
const p2 = (n) => String(n).padStart(2, '0');
export function delen(t) {
  const d = new Date((t + voor(t)) * 1000), jaar = d.getUTCFullYear(), maand = d.getUTCMonth() + 1, dag = d.getUTCDate(), uur = d.getUTCHours(), min = d.getUTCMinutes();
  return { jaar, maand, dag, uur, min, sec: d.getUTCSeconds() + (t - Math.floor(t)), week: d.getUTCDay(), datum: `${jaar}-${p2(maand)}-${p2(dag)}`, tijd: `${p2(uur)}:${p2(min)}` };
}
/** Start of a day of service: noon minus twelve hours, so that '25:10' and the nights in which the clock changes come out right (rule of GTFS). `dag` counts days since 1970-01-01. */
export const dienstdag = (dag) => { const d = new Date(dag * 864e5); return moment(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 12) - 43200; };
/** Calendar day (days since 1970-01-01) on the clock in Amsterdam. */
export const dagnr = (t) => Math.floor((t + voor(t)) / 86400);
export const tijd = (t) => { const d = Math.floor((t + voor(t)) / 60) % 1440; return `${p2(Math.floor(d / 60))}:${p2(d % 60)}`; };

const echt = () => Date.now() / 1000;
export const klok = {
  _t0: 0, _e0: 0, _tempo: 1, echt: true,
  nu() { return this.echt ? echt() : this._t0 + (echt() - this._e0) * this._tempo; },
  zet(s) { const t = typeof s === 'number' ? s : s == null ? NaN : lees(s); if (Number.isFinite(t)) { this._t0 = t; this._e0 = echt(); this.echt = false; } else if (s == null) { this.echt = true; this._tempo = 1; } return this.nu(); },
  get tempo() { return this.echt ? 1 : this._tempo; },
  set tempo(v) { const t = this.nu(); this._t0 = t; this._e0 = echt(); this._tempo = v; this.echt = false; },
  delen(t = this.nu()) { return delen(t); },
  uur(t = this.nu()) { return ((t + voor(t)) % 86400) / 3600; },
  tijd(t = this.nu()) { return tijd(t); },
};
if (typeof location !== 'undefined') { const q = new URLSearchParams(location.search), t = q.get('tijd'), v = parseFloat(q.get('tempo')); if (t) klok.zet(t); if (v >= 0 && v <= 600) klok.tempo = v; }
