// The friendly screen while the city loads: at the start and when the player goes somewhere far away. It is the #loading element of index.html, shown and hidden.
const el = () => document.getElementById('loading');
let timer = 0;
export const loading = {
  /** on = visible now */
  on: true,
  show(title, line) { const e = el(); if (!e) return; clearTimeout(timer); this.on = true; if (e.parentNode !== document.body) document.body.append(e); // out of #app, to be above the HUD
    e.querySelector('h1').textContent = title; e.querySelector('p').textContent = line; this.progress(0); Object.assign(e.style, { zIndex: 100, position: 'fixed', display: 'grid', transition: 'opacity .15s', opacity: 1, pointerEvents: 'auto' }); },
  progress(p) { el()?.style.setProperty('--p', p); if (this.was) { this.line(this.was); this.was = null; } },
  line(text) { const p = el()?.querySelector('p'); if (p) p.textContent = text; },
  /** Another line until the loading goes on. */
  hapert(text) { this.was ??= el()?.querySelector('p')?.textContent; this.line(text); },
  hide() { const e = el(); this.on = false; if (!e) return; Object.assign(e.style, { transition: 'opacity .4s', opacity: 0, pointerEvents: 'none' }); clearTimeout(timer); timer = setTimeout(() => { e.style.display = 'none'; }, 420); },
};
