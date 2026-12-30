// Takes screenshots of fixed views into shots/. Usage: npm run build && npm run shots [-- name ...]
import fs from 'node:fs'; import { serve, launch } from './lib/browser.mjs';
const V = { // x, height above ground (or absolute NAP with =), z, yaw (deg, + = left/west), pitch
  spawn: null, markt: '40,1.7,55,50,3', moriaan: '-12,1.7,-5,40,16', stadhuis: '-18,1.7,62,172,16', puthuis: '14,1.7,42,20,2', markt_air: '60,60,110,35,-32', jan: '262,1.7,172,-45,28', jan_air: '240,70,235,-40,-15', jan_south: '330,1.7,190,0,28',
  s1: '~bicycle,3', s2: '~bicycle,9', s3: '~car,5', s4: '~scooter,12', s5: '~bicycle,22', s6: '~car,20', s7: '~bicycle,38', b1: '~boat,0', b2: '~boat,6', b3: '~boat,12', canal: '-255,=4.3,60,0,2', canal_top: '-250,9,75,0,-25', tunnel: '@', city: '-300,150,380,-35,-28', kruis: '-20,1.7,130,150,5' };
const want = process.argv.slice(2); fs.mkdirSync('shots', { recursive: true });
const s = await serve(), b = await launch(); let bad = 0;
try { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('console', (m) => { if (/error|warn/.test(m.type())) { bad++; console.log(m.type(), m.text().slice(0, 900)); } }); p.on('pageerror', (e) => { bad++; console.log('pageerror', e.message); });
  for (const [n, v] of Object.entries(V)) { if (want.length && !want.includes(n)) continue; await p.goto(`${s.url}?fly&debug&quality=high&scale=fixed${v ? `&view=${v}` : ''}`); await p.waitForFunction(() => window.engine?.frames > 5, null, { timeout: 90000 }); await p.waitForFunction(() => { const w = engine.world; return !w.pending.size && w.far?.length && w._wanted().every((c) => w.chunks.has(`${c.i}_${c.j}`)); }, null, { timeout: 90000 }); await p.waitForTimeout(400); await p.screenshot({ path: `shots/${n}.png` });
    const r = await p.evaluate(() => { const i = engine.renderer.info; const g = engine.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return { tri: i.render.triangles, calls: i.render.calls, gpu: d && g.getParameter(d.UNMASKED_RENDERER_WEBGL) }; }); console.log(n, JSON.stringify(r)); }
} finally { await b.close(); await s.close(); } console.log('console problems:', bad); process.exit(0);
