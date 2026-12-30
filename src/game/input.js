// Keyboard, mouse, gamepad and touch mapped to one state. Held axes are in input.state, one-shot actions via input.take().
const KEYS = { KeyE: 'use', KeyF: 'use', KeyC: 'zoom', KeyR: 'reset', KeyM: 'map', KeyP: 'mark', KeyH: 'help', Escape: 'menu', Enter: 'ok', NumpadEnter: 'ok', F9: 'overlays', Digit1: 'car', Digit2: 'bicycle', Digit3: 'scooter', Digit4: 'fatbike', Digit5: 'boat' };
const PAD = { 3: 'use', 2: 'help', 9: 'menu', 8: 'map', 5: 'zoom', 4: 'reset', 14: 'prevVehicle', 15: 'nextVehicle', 12: 'up', 13: 'down', 1: 'back', 0: 'ok' };
const dead = (v) => Math.abs(v) < 0.16 ? 0 : v;
const clamp = (v) => Math.max(-1, Math.min(1, v));

export const input = {
  name: 'input',
  state: { x: 0, y: 0, lookX: 0, lookY: 0, run: false, brake: false, boost: false, padA: false },
  pressed: new Set(), keys: new Set(), stick: { x: 0, y: 0 }, held: { brake: false, turbo: false }, modal: false, drag: { x: 0, y: 0 }, padWas: [], usingTouch: false, usingPad: false,
  take(action) { return this.pressed.delete(action); },
  press(action) { this.pressed.add(action); },
  init(engine) {
    addEventListener('keydown', (e) => {
      if (e.code === 'F9') e.preventDefault();
      if (e.target.closest?.('input,select') && e.code !== 'Escape') return;
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && e.target.closest?.('button,a')) return; // the browser presses the button
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code); this.usingPad = false;
      if (!e.repeat && KEYS[e.code]) this.press(KEYS[e.code]);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.held.brake = this.held.turbo = false; this.stick.x = this.stick.y = 0; });
    // dragging anywhere on the 3D view turns the camera
    const el = engine.renderer.domElement; el.style.touchAction = 'none';
    const last = new Map();
    el.addEventListener('pointerdown', (e) => { last.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { const p = last.get(e.pointerId); if (!p) return; this.drag.x += e.clientX - p[0]; this.drag.y += e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; });
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, (e) => last.delete(e.pointerId));
  },
  update() {
    const k = (...c) => c.some((x) => this.keys.has(x)) ? 1 : 0, s = this.state;
    let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown');
    let run = !!k('ShiftLeft', 'ShiftRight'), brake = !!k('Space') || this.held.brake, boost = !!k('ShiftLeft', 'ShiftRight') || this.held.turbo, padA = false, lookX = 0, lookY = 0;
    x += this.stick.x; y += this.stick.y; if (Math.hypot(this.stick.x, this.stick.y) > 0.92) run = true;
    const pad = navigator.getGamepads?.().find((p) => p && p.connected);
    if (pad) {
      const b = (i) => pad.buttons[i]?.value ?? 0, gas = b(7) - b(6);
      x += dead(pad.axes[0] ?? 0); y += gas || -dead(pad.axes[1] ?? 0);
      lookX = dead(pad.axes[2] ?? 0); lookY = dead(pad.axes[3] ?? 0);
      if (b(0) > 0.5) { run = boost = padA = true; } // in a vehicle A brakes, except on the fatbike (turbo): see player.drive
      pad.buttons.forEach((btn, i) => { if (btn.pressed && !this.padWas[i]) { this.usingPad = true; if (PAD[i]) this.press(PAD[i]); } this.padWas[i] = btn.pressed; });
    }
    s.x = clamp(x); s.y = clamp(y); s.run = run; s.brake = brake; s.boost = boost; s.padA = padA; s.lookX = lookX; s.lookY = lookY;
  },
};
