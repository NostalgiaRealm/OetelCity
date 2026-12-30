// De Haverleij, castle Beeckendael (Kees Kaan, 2010). Measured: outlines, setbacks, heights (3D model). After photographs (the developer's project page, a walker's blog) and the aerial photo: sand-coloured concrete, upright fins that stick out above
// the roof edge over two receding storeys, heavy band above the garden storey, garden wall of upright slabs. Distance between the fins: counted roughly.
import { L, PI, hypot, min, max, floor, round, abs, ids, mantel, kasteel, flat, slab, plane, hek, balk } from './d9-kit.mjs';
const C = [-4165, 4412], ZAND = [216, 200, 180], LICHT = [226, 214, 198], WIT = [238, 236, 230], DONKER = [92, 88, 84], ALLE = ids('440172 440175 440178 440181 440184 440187 440192 440197 440200 440203 440206 440209 440212 440215 440218 440221 440224 440227 440230 440233 440237 440242 440247 440250 440255 440258 440261 440264 440283 440300 440303 440306 440309 440314 440317 440322 440325 440328 440331 440334 440337 440340 440343 440346 440349 440352 440355 440358 440361 440364 440369 440374 440377 440380 440383 440386 ');
const BLOK = new Set(['440264', '440283']);
const S = {
  id: 'beeck', c: C, ids: ALLE, vloer: (b) => max(6.15, b.ground), soffiet: [L.PLAIN, [206, 196, 182]], poort: () => 3, rand: { h: .14, d: .06, col: LICHT },
  as: (b) => { const x = b.x - C[0], y = b.y - C[1], w = Math.SQRT1_2; if (BLOK.has(b.id.slice(-6))) return [-w * Math.sign(1), w * -1]; void x; void y; return null; },
  muur: () => [L.CONCRETE, ZAND], dak: (n, i) => i.low < i.vl + 7 ? [L.PLAIN, [186, 174, 160]] : [L.GRIND, [156, 152, 144]],
  gat: (i) => {
    const r = (u, z, w, h, o) => z > i.vrij + .02 && z + h < i.top - .18 && u - w / 2 > .1 && u + w / 2 < i.W - .1 ? [{ u, z, w, h, pc: DONKER, d: .16, ...o }] : [], B = i.W;
    if (BLOK.has(i.id)) { if (B < 2.4) return []; const n = max(1, round(B / 2.35)); return [0, 3.1, 6.2, 9.35, 12.5, 15.6].flatMap((z) => Array.from({ length: n }, (_, j) => r((j + .5) * B / n, i.vl + z + .75, 1.35, 1.6, { p: L.R_ENKEL, pc: WIT })).flat()); }
    if (vin(i)) return []; if (i.edge && i.kant === 'uit') return r(B / 2, i.vl + .12, B - .7, 2.35, { p: B > 7 ? L.R2_STROOK : L.R_DRIE, pc: WIT, d: .4 });
    if (i.kant === 'in' && B > 3) return [...r(B * .2, i.vl + .06, 1.05, 2.3, { p: L.D_STRAK, pc: [158, 74, 66] }), ...r(B * .62, i.vl + .5, min(2.4, B * .45), 1.75, { p: L.R_BREED, pc: WIT }), ...[3.35, 6.35].flatMap((z) => [.26, .74].flatMap((k) => r(k * B, i.vl + z + .4, 1.5, 1.8, { p: L.R_TWEE, pc: WIT })))];
    return B > 5 && i.kant === 'zij' ? [3.35, 6.35].flatMap((z) => r(B * .5, i.vl + z + .5, 1.1, 1.6, { p: L.R_ENKEL, pc: WIT })) : [];
  },
  na(M, pl, i) {
    if (BLOK.has(i.id)) { if (i.W > 6 && !i.edge === false && i.top - i.vrij > 5) for (const z of [3.1, 6.2, 9.35]) slab(M, pl, 0, i.W, i.vl + z - .12, i.vl + z + .14, .1, LICHT); return; }
    if (vin(i)) { const n = max(2, round(i.W / 1.02)), q = i.W / n, a = i.low + .06, z = i.top; flat(M, pl, [[.05, a], [i.W - .05, a], [i.W - .05, z - .28], [.05, z - .28]], .03, L.WIN_ONE, [104, 116, 122], { shade: 1 }); for (let k = 0; k <= n; k++) slab(M, pl, k * q - .19, k * q + .19, a - .05, z + .55, .42, k % 2 ? ZAND : LICHT, L.PLAIN, { back: -.12, nobot: true }); return; }
    if (i.edge && i.kant === 'uit' && i.W > 3) { slab(M, pl, -.05, i.W + .05, i.top - .72, i.top + .32, .5, LICHT, L.CONCRETE, { back: -.2 }); }
  },
};
/** The two storeys with fins: the walls set back behind the terrace on the outside. */
function vin(i) { return !BLOK.has(i.id) && !i.edge && i.d > .5 && i.low > i.vl + 2.8 && i.W > 1.2 && i.top - i.low > 2; }
S.extra = { 440283: { naam: 'Kasteel Beeckendael', soort: 'gebouw' } };
export default kasteel(S);
