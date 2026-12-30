// HUD, minimap, settings, help and touch controls. F9 hides everything the game adds on top of the 3D view.
import { input } from './input.js';
import { player, SPECS, VEHICLE_TYPES } from './player.js';
import { crowd } from './crowd.js';
import { decor } from './decor.js';
import { map } from './map.js';
import { merk, drawFlag } from './kaart/merk.js';
import { creditsPanel } from './kaart/bronnen.js';
import { el, button } from './kaart/dom.js';
import { klok } from '../transit/klok.js';

const CSS = `
#ui{position:fixed;inset:0;pointer-events:none;color:#fbf4e4;font:600 15px system-ui,sans-serif;user-select:none;-webkit-user-select:none;z-index:3}
#ui.off{display:none}
#ui button{pointer-events:auto;font:inherit;color:inherit;background:#1d2b26d9;border:1px solid #ffffff30;border-radius:12px;padding:8px 12px;cursor:pointer;touch-action:none}
#ui button:focus-visible{outline:3px solid #f6c700}
.pill{background:#1d2b26cc;border-radius:12px;padding:6px 12px}
#street{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));text-align:right;text-shadow:0 2px 6px #000}
#street b{display:block;font:700 clamp(18px,4vw,30px) Georgia,serif}#street span{font-size:clamp(14px,3vw,22px)}
#map{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));width:clamp(110px,22vmin,210px);aspect-ratio:1;border-radius:50%;border:3px solid #fbf4e4cc;pointer-events:auto;background:#35473f}
#top{position:absolute;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));display:flex;gap:8px;align-items:flex-start}
#fps{display:none}
#msg,#prompt,#info{position:absolute;left:50%;transform:translateX(-50%);max-width:80vw;text-align:center}
#msg{top:max(132px,19vh)}#prompt{bottom:max(150px,22vh)}#info{top:max(176px,27vh);font-weight:500;font-size:13px}
#msg:empty,#prompt:empty,#info:empty{display:none}
#bar{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px}
#bar button{padding:6px 10px;font-size:13px}#bar button.on{background:#c8362c}
.panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,90vw);max-height:84vh;overflow:auto;background:#1d2b26f2;border-radius:18px;padding:16px 20px;pointer-events:auto;display:none;z-index:4}
.panel.open{display:block}.panel h2{margin:0 0 10px;font:700 22px Georgia,serif}
.panel label{display:flex;justify-content:space-between;gap:12px;padding:8px 0;align-items:center}
.panel dl{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:0 0 12px;font-weight:500}.panel dt{color:#f6c700}.panel dd{margin:0}
.panel a{color:#ffe27a}.panel small{display:block;font-weight:400;opacity:.85;margin-top:10px}.panel ul{margin:0 0 10px;padding-left:18px;font-weight:500;font-size:14px}.panel li{margin:4px 0}.panel p{margin:0 0 4px}
.panel input:focus-visible,.panel select:focus-visible,.panel a:focus-visible{outline:3px solid #f6c700}
#area{position:absolute;left:50%;top:max(64px,9vh);transform:translateX(-50%);text-align:center;white-space:nowrap;text-shadow:0 2px 6px #000,0 0 2px #000;opacity:0;transition:opacity .6s}
#area.on{opacity:1}#area b{display:block;font:700 clamp(18px,3.4vw,26px) Georgia,serif}#area span{font-size:13px;font-weight:500}
@media (orientation:portrait){#area{top:calc(22vmin + 58px)}}
#touch{display:none}
#ui.touch #touch{display:block}
#stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(66px,calc(env(safe-area-inset-bottom) + 60px));width:120px;height:120px;border-radius:50%;background:#ffffff26;border:2px solid #ffffff55;pointer-events:auto;touch-action:none}
#knob{position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:#fbf4e4cc}
#acts{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(90px,calc(env(safe-area-inset-bottom) + 84px));display:flex;flex-direction:column;gap:12px}
#acts button{width:68px;height:68px;border-radius:50%;padding:0;font-size:12px}
#ui #acts button.hide{display:none}
#ui.touch #bar{flex-wrap:nowrap}#ui.touch #bar button{font-size:12px;padding:8px 7px}
@media (max-width:900px){#ui:not(.touch) #street{bottom:58px}}
@media (orientation:portrait){#msg{top:calc(22vmin + 112px)}#info{top:calc(22vmin + 160px)}#ui.touch #stick{bottom:118px}#ui.touch #acts{bottom:128px}#ui.touch #street{bottom:64px}}
@media (orientation:landscape) and (pointer:coarse){#ui.touch #stick{bottom:18px}#ui.touch #acts{bottom:70px}}
`;
const FACTS = {
  stadhuis: 'Stadhuis: kijk omhoog naar de ruitertjes bij het carillon.',
  moriaan: 'De Moriaan: een van de oudste bakstenen huizen van Nederland.',
  'jeroen-bosch': 'Jheronimus Bosch, de schilder die zich naar zijn stad noemde.',
  puthuis: 'Het Puthuis op de Markt.',
  'sint-jan': 'Sint-Janskathedraal: ergens hoog op de gevel zit een engel met een mobieltje.',
};
const HELP = [['W A S D', 'lopen en sturen (of pijltjes)'], ['Shift', 'rennen · op de fatbike: turbo tot 80 km/u'], ['Spatie', 'remmen'], ['E of F', 'in- of uitstappen'], ['1 t/m 5', 'auto, fiets, scooter, fatbike, boot'], ['Muis slepen', 'rondkijken'], ['C', 'camera-afstand'], ['R', 'terugzetten'], ['M', 'grote kaart (of klik op de kleine)'], ['Op de kaart', 'klik of tik: erheen · scrollen, knijpen, dubbelklik, +/−: zoomen · slepen: schuiven · zoekveld en ★ · halte: vertrektijden · rechtsklik, lang drukken of P: merkteken · Esc: sluiten'], ['Esc', 'instellingen'], ['F9', 'alles verbergen'],
  ['Controller', 'stick: bewegen · RT/LT: gas/rem · A: rennen (fatbike: turbo, anders in een voertuig: rem) · Back: kaart (stick: kruis, RT/LT: zoomen, A: erheen, X: merkteken, Y: favorieten, B: sluiten) · Y: instappen · d-pad ◀▶: voertuig · RB: camera · Start: instellingen']];

export const ui = {
  name: 'ui', map2d: map, showFps: false, frames: 0, fpsT: 0, mapT: 0,

  init(engine) {
    this.engine = engine; try { this.showFps = localStorage.getItem('oc.fps') === '1'; } catch { /* private mode */ }
    document.head.append(el('style', { textContent: CSS }));
    const root = this.root = el('div', { id: 'ui' });
    this.map = el('canvas', { id: 'map', width: 420, height: 420, title: 'Kaart (M)' }); this.map.onclick = () => this.openMap();
    this.streetName = el('b'); this.streetInfo = el('span'); this.street = el('div', { id: 'street' }, this.streetName, this.streetInfo); this.msg = el('div', { id: 'msg', className: 'pill' }); this.info = el('div', { id: 'info', className: 'pill' });
    this.prompt = el('button', { id: 'prompt', onclick: () => input.press('use') });
    this.fps = el('div', { id: 'fps', className: 'pill' });
    this.area = el('div', { id: 'area', role: 'status' }, this.areaName = el('b'), this.areaDistrict = el('span'));
    this.credits = creditsPanel(() => this.toggle(this.credits));
    this.menu = this.settings(); this.help = el('div', { className: 'panel' }, el('h2', { textContent: 'Besturing' }), el('dl', {}, ...HELP.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])), el('button', { textContent: 'Sluiten', onclick: () => this.toggle(this.help) }));
    const top = el('div', { id: 'top' }, this.fps, el('button', { textContent: '?', title: 'Besturing (H)', onclick: () => this.toggle(this.help) }), el('button', { textContent: '⚙', title: 'Instellingen (Esc)', onclick: () => this.toggle(this.menu) }));
    this.bar = el('div', { id: 'bar' }, ...VEHICLE_TYPES.map((t, i) => el('button', { textContent: SPECS[t].label, title: `Toets ${i + 1}`, onclick: (e) => { player.summon(t); e.target.blur(); } })));
    root.append(this.map, this.street, this.msg, this.info, this.prompt, this.area, this.bar, top, this.touch(), this.menu, this.help, this.credits);
    merk.init(root);
    document.body.append(root);
    if (matchMedia('(pointer: coarse)').matches) root.classList.add('touch');
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') root.classList.add('touch'); });
    map.init(engine, root, () => { engine.paused = this.menu.classList.contains('open'); });
  },

  settings() {
    const e = this.engine;
    const check = (text, value, on) => { const i = el('input', { type: 'checkbox', checked: value, onchange: () => on(i.checked) }); return el('label', {}, text, i); };
    const scale = el('select', { onchange: () => { const v = scale.value; e.autoScale = v === 'auto'; e.scale = v === 'auto' ? 1 : +v; e.resize(); } },
      ...[['auto', 'Automatisch'], ['0.5', '50%'], ['0.75', '75%'], ['1', '100%'], ['1.5', '150%'], ['2', '200%']].map(([value, textContent]) => el('option', { value, textContent })));
    return el('div', { className: 'panel' }, el('h2', { textContent: 'Instellingen' }),
      check('Carnaval (Oeteldonk)', false, (v) => { decor.setCarnival(v); crowd.setCarnival(v); }),
      check('Altijd dag (anders volgens de klok)', e.dag.altijd, (v) => e.dag.zet(v)),
      check('FPS tonen', this.showFps, (v) => { this.showFps = v; try { localStorage.setItem('oc.fps', v ? '1' : '0'); } catch { /* private mode */ } }),
      el('label', {}, 'Renderschaal', scale),
      el('button', { textContent: 'Sluiten', onclick: () => this.toggle(this.menu) }), ' ', el('button', { textContent: 'Bronnen', onclick: () => this.toggle(this.credits) }),
      el('small', {},
        el('a', { href: 'https://docs.3dbag.nl/en/copyright/', target: '_blank', rel: 'noopener', textContent: '© 3DBAG by tudelft3d and 3DGI' }), ' (CC BY 4.0, aangepast) · Luchtfoto: Beeldmateriaal Nederland / PDOK, CC BY 4.0 (aangepast) · BGT, AHN · ',
        el('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener', textContent: '© OpenStreetMap contributors' }), ' (ODbL)'));
  },
  touch() {
    const knob = el('div', { id: 'knob' }), stick = el('div', { id: 'stick' }, knob);
    let id = null;
    const move = (e) => {
      if (e.pointerId !== id) return;
      const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 50, y = (e.clientY - r.top - r.height / 2) / 50;
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      input.stick.x = x; input.stick.y = -y; knob.style.transform = `translate(${x * 35}px,${y * 35}px)`;
    };
    const end = (e) => { if (e.pointerId !== id) return; id = null; input.stick.x = input.stick.y = 0; knob.style.transform = ''; };
    stick.onpointerdown = (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); };
    stick.onpointermove = move; stick.onpointerup = stick.onpointercancel = end;
    const brake = el('button', { textContent: 'Rem' });
    brake.onpointerdown = () => { input.held.brake = true; };
    brake.onpointerup = brake.onpointercancel = brake.onpointerleave = () => { input.held.brake = false; };
    const turbo = this.turbo = el('button', { textContent: 'Turbo', className: 'hide' });
    turbo.onpointerdown = () => { input.held.turbo = true; };
    turbo.onpointerup = turbo.onpointercancel = turbo.onpointerleave = () => { input.held.turbo = false; };
    this.useButton = el('button', { textContent: 'In/uit', onclick: () => input.press('use') });
    return el('div', { id: 'touch' }, stick, el('div', { id: 'acts' }, this.useButton, turbo, brake));
  },
  panels() { return [this.menu, this.help, this.credits]; },
  toggle(panel) {
    const open = !panel.classList.contains('open');
    for (const p of this.panels()) p.classList.remove('open');
    panel.classList.toggle('open', open); this.engine.paused = this.menu.classList.contains('open') || this.credits.classList.contains('open');
    if (open) panel.querySelector('input,button')?.focus(); else document.activeElement?.blur();
  },

  drawMap() {
    map.buildHouses();
    const v = player.view ?? player;
    if (!map.single) map.minimapBase(v.x, v.z); // follows the player
    const state = `${merk.at?.x}|${map.version}|${v.x.toFixed(1)}|${v.z.toFixed(1)}|${v.h.toFixed(2)}|${player.vehicle?.type}`; if (state === this.mapState) return; this.mapState = state; // nothing moved
    const g = this.mapG ??= this.map.getContext('2d'), S = 420, k = S / 190, base = map.minimapBase(v.x, v.z);
    g.clearRect(0, 0, S, S); g.save(); g.translate(S / 2, S / 2); g.scale(k, k); g.translate(-v.x, -v.z); g.drawImage(base.canvas, base.x, base.z, base.size, base.size);
    const dot = (x, z, color, r) => { g.fillStyle = color; g.strokeStyle = '#1d2b26'; g.lineWidth = 2 / k; g.beginPath(); g.arc(x, z, r / k, 0, 7); g.fill(); g.stroke(); };
    for (const veh of Object.values(player.vehicles)) if (veh !== player.vehicle) dot(veh.x, veh.z, veh.type === 'boat' ? '#1d79b5' : '#f6c700', 7);
    const flag = merk.at; if (flag) { const dx = flag.x - v.x, dz = flag.z - v.z, d = Math.hypot(dx, dz), f = Math.min(1, 80 / (d || 1)); drawFlag(g, v.x + dx * f, v.z + dz * f, 1.1 / k); } // far away: on the rim
    g.translate(v.x, v.z); g.rotate(v.h); g.scale(1 / k, 1 / k); g.fillStyle = '#e8332a'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
  },
  /** A quiet line when you come into another neighbourhood. */
  enterArea(dt) {
    const city = this.engine.world.city, a = city.at(player.x, player.z);
    if (a.neighbourhood && a.neighbourhood !== this.hood) { this.hood = a.neighbourhood; this.areaName.textContent = a.neighbourhood; this.areaDistrict.textContent = a.district !== a.neighbourhood ? a.district : ''; this.areaT = 4.5; }
    this.areaT = Math.max(0, (this.areaT ?? 0) - dt); this.area.classList.toggle('on', this.areaT > 0 && !map.isOpen && !player.message);
  },
  openMap() {
    if (this.root.classList.contains('off')) return;
    for (const p of this.panels()) p.classList.remove('open');
    map.open(); this.engine.paused = true;
  },
  padMenu() {
    const panel = this.panels().find((p) => p.classList.contains('open'));
    const up = input.take('up'), down = input.take('down'), ok = input.take('ok'), back = input.take('back');
    if (!panel || !input.usingPad) return;
    const items = [...panel.querySelectorAll('input,select,button')], i = Math.max(0, items.indexOf(document.activeElement));
    if (up || down) items[(i + (down ? 1 : -1) + items.length) % items.length].focus();
    if (ok) { const a = items[i]; if (a.tagName === 'SELECT') { a.selectedIndex = (a.selectedIndex + 1) % a.options.length; a.onchange(); } else a.click(); }
    if (back) this.toggle(panel);
  },
  update(dt) {
    if (input.take('overlays')) { this.root.classList.toggle('off'); if (map.isOpen) map.close(); }
    if (map.isOpen) { // the map takes all menu input
      const esc = input.take('menu') | input.take('back'), shut = input.take('map');
      if (shut || (esc && !map.back())) map.close(); else map.update(dt);
    } else {
      if (input.take('menu')) this.toggle(this.panels().find((p) => p.classList.contains('open')) ?? this.menu);
      input.take('mark');
      if (input.take('help')) this.toggle(this.help);
      if (input.take('map')) this.openMap();
      this.padMenu();
    }
    const q = this.engine.query, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    set(this.msg, player.message); set(this.prompt, player.prompt);
    set(this.useButton, player.vehicle ? 'Uit' : 'In');
    const fat = player.vehicle?.type === 'fatbike';
    if (this.fat !== fat) { this.fat = fat; this.turbo.classList.toggle('hide', !fat); input.held.turbo = false; }
    this.frames++; this.fpsT += dt;
    if (this.fpsT >= 0.5) { set(this.fps, `${Math.round(this.frames / this.fpsT)} fps`); this.frames = 0; this.fpsT = 0; }
    if (this.fpsShown !== this.showFps) { this.fpsShown = this.showFps; this.fps.style.display = this.showFps ? 'block' : 'none'; }
    if ((this.mapT += dt) < 0.1) return; this.mapT = 0;
    if (this.root.classList.contains('off')) return;
    this.drawMap();
    const v = player.vehicle, name = v?.type === 'boat' ? q.waterName(player.x, player.z) || 'Op het water' : q.streetName(player.x, player.z);
    set(this.streetName, name || 'Den Bosch'); set(this.streetInfo, `${v ? `${v.spec.label} · ${Math.round(Math.abs(v.speed) * 3.6)} km/u` : 'Te voet'} · ${klok.tijd()}`);
    merk.update(this.engine.camera); this.enterArea(0.1);
    if (this.barFor !== v) { this.barFor = v; [...this.bar.children].forEach((b, i) => b.classList.toggle('on', v?.type === VEHICLE_TYPES[i])); }
    const near = q.landmarks.find((m) => FACTS[m.id] && Math.hypot(m.x - player.x, m.z - player.z) < (m.id === 'sint-jan' ? 55 : 14));
    // a character you walk past says something, a few seconds each and not twice in a row
    if ((this.talkT = (this.talkT ?? 0) - 0.1) <= 0) { const c = v ? null : crowd.nearby(player.x, player.z, 2.6).find((p) => p.line && p.name !== this.talked); this.talk = c ? `${c.name}: “${c.line}”` : ''; if (c) this.talked = c.name; this.talkT = c ? 5 : 0.4; }
    set(this.info, this.talk || (near ? FACTS[near.id] : ''));
  },
};
