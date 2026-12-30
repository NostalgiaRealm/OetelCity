// Bake modules: every file in tools/modules/ adds its own part of the city. export default { naam, volgorde?, grond?(ctx), bouw?(ctx), ver?(ctx) }.
//   grond  before the surface raster: may add, change or drop ground polygons in ctx.gp ({p: rings, level, c: [surface class, layer, colour, weight of the aerial photo], fn})
//   bouw   after buildings, walls and fences: draw on ctx.ch(x, y).mesh (Mesh) or .ground (GroundMesh), push ctx.segs ({a, b, k}) and ctx.props ({t, x, y, rot, size}),
//          store data for the browser in ctx.ch(x, y).extra.<name> (JSON) or .bin.<name> ({t: 'i16', c: 4, d: []}, see src/world/codec.js)
//   ver    the simple version for the distance: ctx.farAt(x, y) is a Mesh; data for the distance: ctx.farData.bin.<name> / .extra.<name> (in bouw or ver), see docs/city.md
// Coordinates are tile-local metres (x east, y north); world = local + ctx.OFF. See docs/city.md.
import fs from 'node:fs';
const DIR = new URL('../modules/', import.meta.url), M = [];
for (const f of fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.mjs')).sort() : []) { try { M.push({ ...(await import(new URL(f, DIR))).default, file: f }); } catch (e) { console.error('MODULE FILE FAILED', f, e.stack?.split('\n').slice(0, 3).join(' | ')); } }
M.sort((a, b) => (a.volgorde ?? 50) - (b.volgorde ?? 50));
const off = new Set((process.env.OETEL_ZONDER ?? '').split(',').filter(Boolean)); // OETEL_ZONDER=name,name leaves modules out
export async function runModules(phase, ctx) { for (const m of M) if (m[phase] && !off.has(m.naam)) { const t = Date.now(); try { const r = await m[phase](ctx); console.log(`  module ${m.naam}.${phase} ${((Date.now() - t) / 1000).toFixed(1)}s${r ? ` ${typeof r === 'string' ? r : JSON.stringify(r)}` : ''}`); } catch (e) { console.error('MODULE FAILED', m.naam, phase, e.stack?.split('\n').slice(0, 4).join(' | ')); } } }
