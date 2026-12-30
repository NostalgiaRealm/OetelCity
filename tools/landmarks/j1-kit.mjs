// Tools for the buildings of 2024-2026 in Paleiskwartier and West (j1-*.mjs). No landmarks in this file.
// Fronts of concrete fins and bands in front of a brick wall that lies a little back, big glass fronts, tapered columns, things on flat roofs.
// Coordinates as in d4-kit.mjs: world metres, y = NORTH, z = height NAP; a wall runs from a to b with the outside on the right.
import { L, plane, flat, slab, wall, sides, max, floor, round } from "./j1-basis.mjs";
export * from './j1-basis.mjs';

export const BETON = [214, 211, 204], LICHT = [186, 181, 172], ROOD = [134, 78, 64], BRONS = [92, 78, 62], SCHERM = [138, 128, 116];
/** Repeatable number 0..1 for whole numbers. */
export const kans = (i, j = 0, s = 0) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

/** Front with relief. o: lagen [[z0, z1, { muur, raam, blind }], ...] storeys from bottom to top, onder / top: where the wall begins and ends, muur [layer, colour], r: how far the wall lies back,
 *  vak: width of a bay, vin: half width of a fin, dubbel: a second fin in the middle of the bay, raam: [width of the window, free above the floor, free below the next floor, distance to the fin], pc: frame colour,
 *  doek: share of the windows with a sun screen down, blind(k, i): no window there, band: half height of the bands, hoek: width of the corner piers, seed */
export function raster(M, api, a, b, o) {
  const pl = plane(a, b), W = pl.W, R = o.r ?? .3, vak = o.vak ?? 1.8, n = o.n ?? max(1, floor((W - .7) / vak)), e = (W - n * vak) / 2, f = o.vin ?? .12, col = o.beton ?? BETON, lagen = o.lagen, onder = o.onder ?? lagen[0][0], top = o.top ?? lagen.at(-1)[1], [rw, r0, r1, rd] = o.raam ?? [.58, .28, .42, .05];
  if (api.far) { flat(M, pl, [[0, onder], [W, onder], [W, top], [0, top]], 0, L.OFFICE, o.ver ?? (o.muur ?? [0, LICHT])[1], { uv: [max(1, Math.round(W / 3.6)), lagen.length], shade: .97 }); return pl; }
  const zones = []; for (const [z0, z1, x = {}] of lagen) { const m = x.muur ?? o.muur ?? [L.BRICK, LICHT], q = zones.at(-1); if (q && q.m === m) q.z1 = z1; else zones.push({ m, z0: q ? q.z1 : onder, z1 }); } zones.at(-1).z1 = top;
  for (const q of zones) wall(M, a, b, q.z0, q.z1, { layer: q.m[0], col: q.m[1], d: -R, g: o.g });
  const vin = (u0, u1) => slab(M, pl, max(0, u0), Math.min(W, u1), onder, o.vinTop ?? top, 0, col, L.PLAIN, { back: -R, nobot: true, notop: true });
  const hoek = o.hoek ?? Math.min(.45, e); if (!o.vlak) { vin(0, hoek); vin(W - hoek, W); for (let i = 0; i <= n; i++) { const u = e + i * vak; if (u - f > hoek + .05 && u + f < W - hoek - .05) vin(u - f, u + f); if (o.dubbel && i < n) vin(u + vak / 2 - f, u + vak / 2 + f); } }
  const bh = o.band ?? .2; if (bh) lagen.forEach(([z0], k) => { if (k || o.eerste) slab(M, pl, 0, W, z0 - bh, z0 + bh, -.03, col, L.PLAIN, { back: -R, ends: false }); });
  lagen.forEach(([z0, z1, x = {}], k) => { for (let i = 0; i < n; i++) { if ((x.blind ?? o.blind)?.(k, i, n)) continue; const u = e + i * vak + (o.vlak ? (vak - rw) / 2 : (o.dubbel ? vak / 2 : 0) + f + rd), dicht = kans(i, k, o.seed ?? 1) < (x.doek ?? o.doek ?? 0), q = [[u, z0 + r0], [u + rw, z0 + r0], [u + rw, z1 - r1], [u, z1 - r1]];
    if (dicht) flat(M, pl, q, -R + .03, L.PLAIN, o.doekCol ?? SCHERM, { shade: 1 }); else flat(M, pl, q, -R + .03, x.p ?? o.p ?? L.WIN_ONE, o.pc ?? BRONS, { uv: 'one', shade: 1 }); } });
  return pl;
}
/** Glass front with n panes beside and m above each other. */
export function glas(M, a, b, z0, z1, { n, m = 1, d = 0, col = [70, 74, 76], onder } = {}) { const pl = plane(a, b), W = pl.W; if (onder !== undefined) wall(M, a, b, onder, z0, { layer: L.PLAIN, col: [150, 148, 142], d }); flat(M, pl, [[0, z0], [W, z0], [W, z1], [0, z1]], d, L.D2_GLAS, col, { uv: [(n ?? max(1, Math.round(W / 1.8))) / 4, m / 4], shade: 1 }); return pl; }
/** Column that gets wider towards the top on one side (kant 1: towards b, -1: towards a), t thick. */
export function vkolom(M, pl, u, z0, z1, { w0 = .55, w1 = 1.15, t = .6, d = 0, kant = 1, col = BETON } = {}) {
  const h = w0 / 2, r = kant > 0 ? [[u - h, z0], [u + h, z0], [u - h + w1, z1], [u - h, z1]] : [[u - h, z0], [u + h, z0], [u + h, z1], [u + h - w1, z1]];
  flat(M, pl, r, d, L.PLAIN, col); sides(M, pl, r, d, d - t, L.PLAIN, col, { inside: false, floor: false, shade: .9 }); M.poly([...r].reverse().map((p) => pl.P(p[0], p[1], d - t)), r.map(() => [0, 0]), L.PLAIN, col, { shade: .92 });
}
/** Ceiling seen from below; r counter-clockwise from above. */
export const plafond = (M, r, z, col = [204, 188, 162], layer = L.BOARDS) => M.poly([...r].reverse().map((p) => [...p, z]), [...r].reverse().map((p) => [(p[0] - r[0][0]) / 1.6, (p[1] - r[0][1]) / 2]), layer, col, { shade: .82 });
/** Flat piece of floor or roof; r counter-clockwise. */
export const vlak = (M, r, z, layer, col, s = 4) => M.poly(r.map((p) => [...p, z]), r.map((p) => [(p[0] - r[0][0]) / s, (p[1] - r[0][1]) / s]), layer, col, {});
/** Field of solar panels in the frame T, u0..u1 x v0..v1 at height z (panels of about 1 x 1.7 m). */
export function zon(M, T, u0, v0, u1, v1, z) { const n = max(1, Math.round((u1 - u0) / 1.15)), m = max(1, Math.round((v1 - v0) / 1.75)); M.poly(T.R(u0, v0, u1, v1).map((p) => [...p, z]), [[0, 0], [n, 0], [n, m], [0, m]], L.ZONPANEEL, [128, 128, 128], {}); }
/** Block in the frame T. */
export function kist(M, T, u0, v0, u1, v1, z0, z1, layer, col, tl = layer, tc = col) { const [x, y] = T((u0 + u1) / 2, (v0 + v1) / 2); M.box(x, y, z0, (u1 - u0) / 2, (v1 - v0) / 2, z1 - z0, layer, col, { rot: T.rot, tl, tc }); }
/** Outline in the frame T as [[x, z south], ...] for data/jong-*.json. */
export const omtrek = (T, l) => l.map(([u, v]) => { const [x, y] = T(u, v); return [+x.toFixed(2), +(-y).toFixed(2)]; });
/** Balcony: closed tray and a railing of bars; wrap: 1 = goes on round the corner at u0, 2 = at u1. */
export function bak(M, pl, u0, u1, z, d, col, wrap = 0) {
  const n = max(1, round(u1 - u0)), m = max(1, round(d)), smal = d < 1; slab(M, pl, u0, u1, z - .3, z + .14, d, col, L.PLAIN, { ends: !smal, notop: smal }); flat(M, pl, [[u0, z + .14], [u1, z + .14], [u1, z + 1.12], [u0, z + 1.12]], d, L.D4_SPIJL, col, { uv: [n, 1], shade: 1 }); if (smal) return;
  if (wrap !== 1) M.poly([pl.P(u0, z + .14, 0), pl.P(u0, z + .14, d), pl.P(u0, z + 1.12, d), pl.P(u0, z + 1.12, 0)], [[0, 0], [m, 0], [m, 1], [0, 1]], L.D4_SPIJL, col, {}); if (wrap !== 2) M.poly([pl.P(u1, z + .14, d), pl.P(u1, z + .14, 0), pl.P(u1, z + 1.12, 0), pl.P(u1, z + 1.12, d)], [[0, 0], [m, 0], [m, 1], [0, 1]], L.D4_SPIJL, col, {});
}
/** Window on a front: middle u, sill height z, width and height. */
export const ruit = (M, pl, u, z, w, h, pc = [92, 58, 52], p = L.WIN_ONE, uv = 'one') => flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h], [u - w / 2, z + h]], .03, p, pc, { uv, shade: 1 });
