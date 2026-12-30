import { Engine } from './core/engine.js';
import { registerGame } from './game/index.js';
import { loading } from './core/loading.js';
import { poort } from './core/haal.js';

const params = new URLSearchParams(location.search), bar = document.getElementById('loading');
const engine = new Engine({ container: document.getElementById('app'), quality: params.get('quality') ?? 'auto', autoScale: params.get('scale') !== 'fixed' });
// Starting again by itself on the same spot, for two cases:
// 1. a phone takes the graphics memory away while the page is in the background. The city keeps no copy of what is on the card (that saves a lot of memory);
// 2. a newer version of the city has replaced the files of this one while the page was open.
// Not twice within half a minute: then something else is wrong and the player decides.
const KEEP = 'oetelcity-terug', store = (v) => { try { const old = JSON.parse(sessionStorage.getItem(KEEP)); if (v) sessionStorage.setItem(KEEP, JSON.stringify(v)); return old; } catch { return null; } };
const player = () => engine.modules.find((m) => m.name === 'player'), again = store(), fresh = again && Date.now() - again.t < 30000; let lost = false;
const restart = (line, stuck) => {
  if (fresh && performance.now() < 30000) { if (stuck) loading.show('Even pauze', stuck); return; } const g = player();
  loading.show('Momentje', line); store({ t: Date.now(), x: g?.x, z: g?.z, y: g?.y, h: g?.h, v: g?.vehicle?.type }); setTimeout(() => location.reload(), 300);
};
const back = () => { if (lost && document.visibilityState === 'visible') { lost = false; restart('De stad wordt opnieuw opgebouwd…', 'De grafische kaart is gestopt. Ververs de pagina om verder te gaan.'); } };
engine.renderer.domElement.addEventListener('webglcontextlost', () => { lost = true; engine.paused = true; back(); }); document.addEventListener('visibilitychange', back);
engine.world.onStale = () => restart('Er is een nieuwe versie van de stad…');
poort.wacht = engine.world.onWait = () => { if (loading.on) loading.hapert('Even geduld, het laden hapert. Zo gaat het vanzelf verder…'); };
try {
  if (!registerGame(engine)) engine.register((await import('./debug/flycam.js')).flycam(params));
  // ?view=x,h,z,yaw,pitch: debug camera; ?plek=x,z,heading (degrees): start the game somewhere else. World coordinates
  const v = params.get('view')?.split(',').map(Number), p = params.get('plek')?.split(',').map(Number);
  await engine.start(v && !Number.isNaN(v[0]) ? { x: v[0], z: v[2] } : p?.length >= 2 ? { x: p[0], z: p[1], heading: (p[2] || 0) * Math.PI / 180 } : fresh && Number.isFinite(again.x) ? { x: again.x, z: again.z, y: again.y, heading: again.h } : undefined, (p) => loading.progress(p));
  if (fresh && again.v) player()?.summon?.(again.v);
  loading.hide();
} catch (e) { console.error(e); if (bar) bar.querySelector('p').textContent = 'Laden mislukt. Ververs de pagina om het opnieuw te proberen.'; }
if (import.meta.env.DEV || params.has('debug')) window.engine = engine;
