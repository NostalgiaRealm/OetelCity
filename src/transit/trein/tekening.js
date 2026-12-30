// Draws a car: finds the right drawing and returns plain arrays. Used by the store (voorraad.js) and by the worker (bouwer.js); knows nothing of the scene.
import { flirt } from './flirt.js';
import { virm } from './virm.js';
import { slt } from './slt.js';
import { ddz } from './ddz.js';

const SOORT = { flirt, arriva: flirt, virm, slt, ddz }, rij = (g) => { g.computeBoundingSphere(); const a = g.attributes, s = g.boundingSphere; return { p: a.position.array, n: a.aN.array, c: a.aC.array, r: a.aR.array, i: g.index.array, bol: [s.center.x, s.center.y, s.center.z, s.radius + 1.6] }; }; // + 1.6: room for open doors and the raised pantograph
/** key = drawing (types.js), kleur = livery, lvl 0 near, 1 middle, 2 far. Gives { b (solid), g (glass or null), assen, pantos, ogen, driehoeken }. */
export function teken(key, kleur, lvl, len) { const w = SOORT[key.slice(0, -1)](key, kleur, lvl, len).klaar(); return { b: rij(w.B.geometrie()), g: w.G.n ? rij(w.G.geometrie()) : null, assen: w.assen, pantos: w.pantos, ogen: w.ogen, driehoeken: w.B.driehoeken + w.G.driehoeken }; }
