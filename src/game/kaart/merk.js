// The marker the player sets on the map. The HUD shows which way and how far (relative to where the camera looks) until you are there.
import { player } from '../player.js';
import { el, style, button, metres } from './dom.js';

const NEAR = 15; // m: close enough to call it arrived
const CSS = `
#merk{position:absolute;left:50%;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));display:none;align-items:center;gap:8px;white-space:nowrap;max-width:calc(100vw - 2*clamp(110px,22vmin,210px) - 40px);padding:4px 6px 4px 10px}
#merk.on{display:flex}#merk i{font-style:normal;font-size:20px;color:#ff8a80;display:inline-block}#merk span{overflow:hidden;text-overflow:ellipsis}
#ui #merk button{border:0;background:none;padding:2px 8px}
@media (max-width:600px){#merk{top:calc(22vmin + 22px);max-width:92vw}}
`;
let at = null;
try { const s = JSON.parse(localStorage.getItem('oc.merk')); if (s && Number.isFinite(s.x) && Number.isFinite(s.z)) at = { x: s.x, z: s.z, name: String(s.name ?? '') }; } catch { /* private mode or nothing stored */ }
const save = () => { try { if (at) localStorage.setItem('oc.merk', JSON.stringify(at)); else localStorage.removeItem('oc.merk'); } catch { /* private mode */ } };

export const merk = {
  get at() { return at; },
  set(x, z, name = '') { at = { x, z, name }; save(); this.shown = ''; },
  clear() { at = null; save(); if (this.box) this.box.classList.remove('on'); },
  init(root) {
    style(CSS); this.arrow = el('i', { textContent: '▲' }); this.text = el('span');
    this.box = el('div', { id: 'merk', className: 'pill', role: 'status' }, this.arrow, this.text, button('✕', 'Merkteken weghalen', () => this.clear()));
    root.append(this.box);
  },
  /** About ten times a second. */
  update(camera) {
    if (!at) { this.box.classList.remove('on'); return; }
    const v = player.view ?? player, dx = at.x - v.x, dz = at.z - v.z, d = Math.hypot(dx, dz);
    if (d < NEAR) { this.clear(); player.say('Je bent er: merkteken bereikt.', 4); return; }
    this.box.classList.add('on'); const m = camera.matrixWorld.elements, turn = Math.atan2(dx, -dz) - Math.atan2(-m[8], m[10]);
    this.arrow.style.transform = `rotate(${turn.toFixed(2)}rad)`;
    const t = `${metres(d)}${at.name ? ` · ${at.name}` : ''}`; if (t !== this.shown) this.text.textContent = this.shown = t;
  },
};

/** The flag as drawn on both maps, its foot at x,y. */
export function drawFlag(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-3, -8, -9, -11, -9, -17); g.arc(0, -17, 9, Math.PI, 0); g.bezierCurveTo(9, -11, 3, -8, 0, 0); g.closePath();
  g.fillStyle = '#7a2fb0'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fill(); g.stroke(); g.beginPath(); g.arc(0, -17, 3.4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
}
