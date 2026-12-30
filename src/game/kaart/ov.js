// Public transport on the map: stops as small signs, a panel with live departures, and the buses and trains near the player as moving dots.
// The timetable is loaded the first time the map opens (src/transit/dienst.js; the game itself uses the same one).
import { load, haltes, vertrek, rittenNu, status } from '../../transit/dienst.js';
import { volhouden } from '../../core/haal.js';
import { klok } from '../../transit/klok.js';
import { player } from '../player.js';
import { el, style, button } from './dom.js';

const AROUND = 900, ROWS = 10;
const CSS = `
#ovpanel{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(400px,calc(100vw - 20px));max-height:min(62vh,520px);display:none;flex-direction:column;background:#1d2b26f7;border:1px solid #ffffff30;border-radius:16px;padding:10px 12px;z-index:3}
#ovpanel.open{display:flex}#ovpanel h3{margin:0;font:700 18px Georgia,serif}#ovpanel p{margin:2px 0 6px;font-weight:400;font-size:13px;color:#d9e2dc}
#ovpanel ol{list-style:none;margin:0 0 8px;padding:0;overflow:auto;min-height:0}
#ovpanel li{display:grid;grid-template-columns:auto 1fr auto auto;gap:2px 8px;align-items:center;padding:5px 0;border-top:1px solid #ffffff1f;font-weight:500;font-size:14px}
#ovpanel li b{min-width:30px;text-align:center;border-radius:5px;padding:1px 5px;font-size:13px}
#ovpanel li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ovpanel li small{color:#d9e2dc;font-size:12px}
#ovpanel li time{font-variant-numeric:tabular-nums;text-align:right;min-width:52px}#ovpanel li time em{display:block;font-style:normal;color:#f6c700;font-weight:700}
#ovpanel .row{display:flex;gap:6px;flex-wrap:wrap}
@media (max-width:600px){#ovpanel{right:max(10px,env(safe-area-inset-right));width:auto;max-height:55vh}}
@media (max-height:500px){#ovpanel{top:max(10px,env(safe-area-inset-top));bottom:max(10px,env(safe-area-inset-bottom));max-height:none;height:auto}#ovpanel p{font-size:12px;max-height:2.6em;overflow:hidden}#ovpanel ol{flex:1}}
`;

export const ov = {
  poles: null, open_: null, list: [], seenAt: 0,
  init(map) {
    this.map = map; style(CSS);
    this.title = el('h3'); this.sub = el('p'); this.rows = el('ol'); this.note = el('p');
    this.box = el('div', { id: 'ovpanel', role: 'dialog', ariaLabel: 'Vertrektijden' }, this.title, this.sub, this.rows, this.note,
      el('div', { className: 'row' }, button('Teleporteer hierheen', '', () => { const s = this.open_; if (s) map.teleport(s.x, s.z); }),
        button('⚑ Merkteken', 'Merkteken op deze halte', () => { const s = this.open_; if (s) map.mark(s.x, s.z, s.name); }), button('Sluiten', 'Vertrektijden sluiten', () => this.hide())));
    map.box.append(this.box);
  },
  /** Loads the timetable once and groups the stops: every pole, and one sign for stops that belong together. */
  ensure() {
    if (this.busy) return; this.busy = volhouden(load).then(() => {
      const all = haltes().filter((h) => h.lines.length), by = new Map();
      for (const h of all) { let g = by.get(h.group); if (!g) by.set(h.group, g = { key: h.group, kind: h.kind, name: h.place || h.name, x: 0, z: 0, ids: [], lines: new Set() }); g.x += h.x; g.z += h.z; g.ids.push(h.id); if (h.kind === 'trein') g.kind = 'trein'; for (const l of h.lines) g.lines.add(l); }
      this.groups = [...by.values()].map((g) => ({ ...g, name: g.kind === 'trein' && !/station/i.test(g.name) ? `Station ${g.name}` : g.name, x: g.x / g.ids.length, z: g.z / g.ids.length, lines: [...g.lines] }));
      this.poles = all.map((h) => ({ key: h.id, kind: h.kind, name: h.name, x: h.x, z: h.z, ids: [h.id], lines: h.lines, platform: h.platform, group: h.group }));
      this.map.dirty = true;
    }, (e) => { this.busy = null; console.warn('timetable for the map:', e.message); });
  },
  /** The signs that belong to this zoom (k = css px per metre). Trains from far, bus stops closer by, every pole when you can tell them apart. */
  signs(k) {
    if (!this.poles) return [];
    if (k >= 1.6) return this.poles.filter((s) => s.kind !== 'trein').concat(this.groups.filter((s) => s.kind === 'trein'));
    return k >= 0.7 ? this.groups : k >= 0.045 ? this.groups.filter((s) => s.kind === 'trein') : [];
  },
  sign(g, s, x, y, k) {
    const train = s.kind === 'trein', r = train ? 9 : k >= 1.6 ? 7.5 : 6.5;
    g.beginPath(); g.roundRect(x - r, y - r, r * 2, r * 2, 4); g.fillStyle = train ? '#ffd21f' : '#14558f'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.fill(); g.stroke();
    const u = r / 8, ink = train ? '#10233a' : '#fff', hole = train ? '#ffd21f' : '#14558f';
    g.fillStyle = ink; g.beginPath(); g.roundRect(x - 4 * u, y - 5 * u, 8 * u, 8.5 * u, train ? 3.5 * u : 1.5 * u); g.fill();
    g.fillRect(x - 3.6 * u, y + 3.5 * u, 2 * u, 2 * u); g.fillRect(x + 1.6 * u, y + 3.5 * u, 2 * u, 2 * u);
    g.fillStyle = hole; g.fillRect(x - 2.8 * u, y - 3.4 * u, 5.6 * u, 3 * u); g.fillRect(x - 2.6 * u, y + 1.2 * u, 1.4 * u, 1.2 * u); g.fillRect(x + 1.2 * u, y + 1.2 * u, 1.4 * u, 1.2 * u);
    return r;
  },
  /** Vehicles near the player, renewed twice a second. */
  vehicles() { const t = performance.now(); if (t - this.seenAt > 450) { this.seenAt = t; this.list = rittenNu(klok.nu(), { x: player.x, z: player.z, r: AROUND }); } return this.list; },
  drawVehicle(g, v, x, y) {
    g.font = '800 11px system-ui,sans-serif'; const label = v.line.length > 4 ? v.kind === 'trein' ? 'trein' : v.line.slice(0, 4) : v.line, w = Math.max(18, g.measureText(label).width + 9);
    g.save(); g.translate(x, y); g.rotate(v.heading); g.beginPath(); g.moveTo(0, -15); g.lineTo(5, -8); g.lineTo(-5, -8); g.closePath(); g.fillStyle = '#10233a'; g.fill(); g.restore();
    g.beginPath(); g.roundRect(x - w / 2, y - 9, w, 18, v.kind === 'trein' ? 4 : 9); g.fillStyle = v.color || '#14558f'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fill(); g.stroke();
    g.fillStyle = v.text || '#fff'; g.textAlign = 'center'; g.fillText(label, x, y + 0.5);
  },

  // ---- departures
  show(s) { this.open_ = s; this.title.textContent = s.name; this.sub.textContent = s.kind === 'trein' ? 'Treinstation' : `${s.platform ? `Bushalte, perron ${s.platform}` : 'Bushalte'} · lijn ${s.lines.join(', ')}`; this.shown = null; this.box.classList.add('open'); this.map.card(null); this.refresh(); this.box.querySelector('button').focus({ preventScroll: true }); },
  hide() { if (!this.open_) return false; this.open_ = null; this.box.classList.remove('open'); if (this.box.contains(document.activeElement)) document.activeElement.blur(); return true; },
  refresh() {
    const s = this.open_; if (!s) return; const t = klok.nu(); let list = vertrek(s.ids, t, ROWS), all = false;
    if (!list.length && s.group) { list = vertrek(s.group, t, ROWS); all = list.length > 0; } // a platform where one only gets off: show what leaves from the others
    const sig = list.map((d) => `${d.id}|${d.minutes}|${d.platform}`).join(), st = status(t);
    const note = `${all ? 'Hier stap je alleen uit; dit vertrekt vlakbij. ' : ''}Nu ${klok.tijd(t)}${st && st.dienst !== 'timetable' ? ' · dienstregeling van een vergelijkbare week' : ''} · NDOV / OVapi`; if (this.note.textContent !== note) this.note.textContent = note;
    if (sig === this.shown) return; this.shown = sig;
    this.rows.replaceChildren(...(list.length ? list.map((d) => el('li', {},
      el('b', { textContent: d.line.length > 6 ? d.trainType || 'trein' : d.line, style: `background:${d.color || '#14558f'};color:${d.text || '#fff'}` }),
      el('span', { textContent: d.destination, title: d.via ? `via ${d.via}` : '' }),
      el('small', { textContent: d.platform ? `${d.kind === 'trein' ? 'spoor' : 'perron'} ${d.platform}` : '' }),
      el('time', {}, el('em', { textContent: d.minutes <= 0 ? 'nu' : d.minutes < 60 ? `${d.minutes} min` : '' }), d.klok))) : [el('li', { textContent: 'Geen vertrek gevonden.' })]));
  },
};
