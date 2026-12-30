// Runs the parts of parts.js: waits for their init, calls load/tile/far when a chunk or tile appears and the dispose functions when it goes,
// spreads the work over frames and keeps a failing part from stopping the city.
import { PARTS } from './parts.js';

export class Plug {
  constructor(world) { this.world = world; this.replaces = new Set(PARTS.flatMap((p) => p.replaces ?? [])); this.parts = []; this.homes = new Set(); this.queue = []; this.shown = []; this.k = 0; }
  start() {
    for (const p of PARTS) {
      const e = { p, ready: false, dead: false }; this.parts.push(e);
      const ok = () => { e.ready = true; for (const h of this.homes) this._want(h, e); }, no = (err) => this._fail(e, 'init', err);
      try { const r = p.init?.(this.world); if (r?.then) r.then(ok, no); else ok(); } catch (err) { no(err); }
    }
  }
  _fail(e, what, err) { e.dead = true; console.error(`part ${e.p.name}: ${what} failed, left out.`, err); }
  _want(h, e) { if (e.ready && !e.dead && e.p[h.hook]) this.queue.push([h, e]); }
  /** hook 'load' (chunk), 'tile' or 'far'; ctx is handed to the part. Returns the function that ends it. */
  add(hook, ctx) { const h = { hook, ctx, ends: [], on: true }; this.homes.add(h); for (const e of this.parts) this._want(h, e); return () => { h.on = false; this.homes.delete(h); for (const [e, f] of h.ends) try { f(); } catch (err) { console.error(`part ${e.p.name}: dispose`, err); } }; }
  _run([h, e]) { if (!h.on || e.dead) return; try { h.ctx[h.hook === 'load' ? 'x' : 'extra'] = h.ctx.meta?.x?.[e.p.name]; const f = e.p[h.hook](h.ctx); if (typeof f === 'function') h.ends.push([e, f]); } catch (err) { this._fail(e, h.hook, err); } }
  flush() { while (this.queue.length) this._run(this.queue.shift()); }
  update(dt, budget = 2.5) {
    const t = performance.now(); while (this.queue.length && performance.now() - t < budget) this._run(this.queue.shift());
    for (const e of this.parts) if (e.ready && !e.dead && e.p.update) try { e.p.update(dt, this.world); } catch (err) { this._fail(e, 'update', err); }
    this._near();
  }
  /** Draws an object only between from and to metres from the camera. */
  show(obj, to, from = 0) { this.shown.push({ obj, to: to * to, from: from * from }); this._see(this.shown.at(-1)); return obj; }
  _see(s) { const m = s.obj.matrixWorld.elements, p = this.world.camera.position, d = (m[12] - p.x) ** 2 + (m[13] - p.y) ** 2 + (m[14] - p.z) ** 2; s.obj.visible = d < s.to && d >= s.from; }
  _near() { // a part of the list per frame; objects that left the scene are forgotten
    const n = Math.min(this.shown.length, 40 + (this.shown.length >> 3));
    for (let i = 0; i < n; i++) { if (this.k >= this.shown.length) this.k = 0; const s = this.shown[this.k]; let r = s.obj; while (r.parent) r = r.parent; if (r !== this.world.scene) { if (s.seen) { this.shown[this.k] = this.shown.at(-1); this.shown.pop(); continue; } } else s.seen = true; this._see(s); this.k++; }
  }
}
