// De IJzeren Vrouw: the three small boats at the northern jetty (decks, stone seats and island come from the base map).
// Places from the aerial photo of 2026 (0.114 m per pixel); water level 2.2 NAP from the bake. Invented: the shape of the boats.
import { L, vlak } from './d5-kit.mjs';
const { cos, sin, PI } = Math, px = (x, y) => [950 + x * 160 / 1400, 640 - y * 160 / 1400];

// open rowing boat: pointed hull with a light inside and two seats
function boot(M, x, y, z, deg, col) {
  const a = deg * PI / 180, P = (u, v, h) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z + h], rand = [[1.5, 0], [.9, .5], [-.4, .62], [-1.35, .5], [-1.35, -.5], [-.4, -.62], [.9, -.5]];
  rand.forEach(([u, v], i) => { const [p, q] = rand[(i + 1) % rand.length]; vlak(M, [P(u, v, .42), P(u * .86, v * .7, -.15), P(p * .86, q * .7, -.15), P(p, q, .42)], L.BOARDS, col, { two: true }); });
  vlak(M, rand.map(([u, v]) => P(u * .9, v * .78, .02)), L.BOARDS, [176, 150, 116]); for (const u of [-.75, .3]) vlak(M, [P(u, -.5, .26), P(u + .24, -.5, .26), P(u + .24, .5, .26), P(u, .5, .26)], L.BOARDS, [196, 168, 128], { two: true });
}
export default [
  { id: 'd5-bootjes', at: px(440, 205), build(M) { boot(M, ...px(383, 216), 2.2, 70, [232, 232, 228]); boot(M, ...px(443, 196), 2.2, 12, [226, 226, 220]); boot(M, ...px(472, 178), 2.2, 78, [120, 158, 196]); } },
];
