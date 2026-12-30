// Graafseweg: Heilig Hart church (1938-1939, dwellings since 2023) with its rectory, farm house and pub Boerke van Osch, and the memorial of the 53rd Welsh Division.
// Measured: outlines, roofs, ridge turret (3D model, laser), place of the memorial pillar (its shadow on the aerial photo 2026). From photos (monument pages, city encyclopedia): red-brown brick, orange tiles, west gable with three
// pointed doorways, round window and stone cross, pairs of small round-arched windows, porch and chimneys of the rectory, green veranda and dormer of the farm, stepped foot and Celtic cross of the memorial.
// Invented: the ground-floor windows of the church dwellings, back of the rectory.
import { L, kader, plane, wall, flat, slab, vlak, shell, zadel, topgevel, plaat, platdak, ruitjes, rij, bal, staaf, kolom, hek } from './d5-kit.mjs';
const { hypot, max, round, PI, abs, cos, sin } = Math;
const STEEN = [118, 86, 74], PAN = [150, 80, 60], NATUUR = [196, 188, 172];

// ---- church: u along the ridge to the choir, v to the north side
const T = kader(1418.3, 809.3, 26.7);
function kerk(M, api) {
  const far = api.far, g = 6.3, uit = (n) => { const l = hypot(n[0], n[1]) || 1; return [(n[0] * cos(T.rot) + n[1] * sin(T.rot)) / l, (-n[0] * sin(T.rot) + n[1] * cos(T.rot)) / l]; };
  const boog = (pl, us, z, w, h) => { for (const u of us) flat(M, pl, Array.from({ length: 11 }, (_, i) => i < 9 ? [u + w / 2 * cos(PI * i / 8), z + h - w / 2 + w / 2 * sin(PI * i / 8)] : [u + (i === 9 ? -w / 2 : w / 2), z]), .03, L.KASGLAS, [120, 132, 128], { uv: 'one' }); };
  const na = (pl, i) => { if (far || !i.edge || i.W < 3) return; const nv = uit(i.n)[1], u = T.inv([i.x, i.y])[0];
    if (abs(nv) > .9 && i.top < 14.6 && i.W > 6 && u < 16) { const n = max(1, round(i.W / 5.3)); for (const c of rij(0, i.W, n)) { boog(pl, [c - .8, c + .8], 10.1, .95, 1.75); flat(M, pl, [[c - 1.5, g + .1], [c + 1.5, g + .1], [c + 1.5, g + 2.5], [c - 1.5, g + 2.5]], .03, L.R_FRANS, [70, 72, 72], { uv: [1.5, 1] }); } for (let k = 0; k <= n; k++) { const c = max(.35, Math.min(i.W - .35, i.W * k / n)); slab(M, pl, c - .32, c + .32, g - .4, 9.4, .7, STEEN, L.BRICK, {}); slab(M, pl, c - .32, c + .32, 9.4, 12.2, .35, STEEN, L.BRICK, {}); } return; }
    if (u > 14 && i.top > 17 && i.W > 3) boog(pl, i.W > 5 ? [i.W / 2 - 1.1, i.W / 2 + 1.1] : [i.W / 2], 11.4, 1.25, 4.2); else if (u > 14 && i.W > 3.4) boog(pl, rij(.6, i.W - .6, max(1, round(i.W / 2.6))), 9, .95, 1.9); };
  shell(M, api, { walls: (n, f, top) => { const [nu] = uit(n), r = f.rings[0], u = r.reduce((s, p) => s + T.inv(p)[0], 0) / r.length; return nu < -.9 && u < -22 ? null : [L.BRICK, STEEN, false, na]; }, roofs: (n) => n[2] > .985 ? [L.FLATROOF, [110, 106, 102]] : [L.PAN_OH, PAN] });
  // west front: gable of the nave between the two aisle gables
  const a = T(-23.5, 14.6), b = T(-23.5, -12), q = (v) => 14.6 - v, poly = [[q(14.6), g - .5], [q(-12), g - .5], [q(-12), 13.4], [q(-8.9), 17.2], [q(-6.7), 14.9], [q(-6.4), 14.9], [q(-6.4), 18.4], [q(-4.9), 19.4], [q(1.3), 27.5], [q(7.5), 19.4], [q(9), 18.4], [q(9), 14.9], [q(9.3), 14.9], [q(11.7), 17.2], [q(14.6), 13.4]];
  const deur = (v, w, h) => ({ u: q(v), z: g, w, h, k: 'point', d: .75, p: L.BOARDS, pc: [104, 72, 52] }), pl = wall(M, a, b, 0, 0, { poly, layer: L.BRICK, col: STEEN, g, far, holes: far ? [] : [deur(1.3, 2.7, 5.4), deur(5.3, 1.8, 4), deur(-2.7, 1.8, 4), { u: q(1.3), z: 15.6, w: 2.9, h: 2.9, r: 1.45, k: 'circle', d: .45, p: L.KERK_R, pc: [150, 160, 158] }, ...[3.4, -.8].map((v) => ({ u: q(v), z: 11.6, w: 1.1, h: 1.1, r: .55, k: 'circle', d: .3, p: L.PLAIN, pc: [66, 74, 78] }))] });
  if (!far) { for (const v of [11.9, -9.2]) ruitjes(M, pl, [q(v)], 12.4, .85, 2, [70, 76, 80], L.R_SMAL); for (const v of [11.9, -9.2]) ruitjes(M, pl, [q(v)], g + 1, .95, 2.2, [70, 76, 80], L.R_SMAL); for (const [v0, z0, v1, z1] of [[-6.4, 18.4, 1.3, 27.5], [1.3, 27.5, 9, 18.4]]) { const A = T(-23.62, v0), B = T(-23.62, v1), C = T(-22.9, v1), D = T(-22.9, v0); vlak(M, [[...A, z0 + .22], [...B, z1 + .22], [...C, z1 + .22], [...D, z0 + .22]].reverse(), L.STONE, NATUUR); vlak(M, [[...A, z0 - .1], [...B, z1 - .1], [...B, z1 + .22], [...A, z0 + .22]].reverse(), L.STONE, NATUUR, { two: true }); } }
  { const [x, y] = T(-23.2, 1.3), o = { rot: T.rot }; M.box(x, y, 27.2, .42, .5, 1.5, L.STONE, NATUUR, o); M.box(x, y, 28.7, .2, .22, 1.7, L.STONE, NATUUR, o); M.box(x, y, 29.2, .2, .75, .55, L.STONE, NATUUR, o); }
  // ridge turret of lead and wood with a slender spire
  { const [x, y] = T(14.5, 1.2), o = { rot: T.rot }, LOOD = [118, 124, 130]; M.box(x, y, 26, .85, .85, 2.3, L.LEAD, LOOD, o); if (far) M.frustum(x, y, 28.3, .9, 34.8, .05, 4, L.LEAD, LOOD, { rot: T.rot + PI / 4 }); else { for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [p, r] = T(14.5 + .66 * i, 1.2 + .66 * j); M.box(p, r, 28.3, .1, .1, 1.7, L.PLAIN, [96, 100, 104], o); } M.box(x, y, 28.3, .3, .3, 1, L.PLAIN, [70, 62, 48], o); M.frustum(x, y, 29.95, 1.5, 30.7, .62, 4, L.LEAD, LOOD, { rot: T.rot + PI / 4 }); M.frustum(x, y, 30.7, .62, 34.4, .06, 4, L.LEAD, LOOD, { rot: T.rot + PI / 4 }); staaf(M, [x, y, 34.3], [x, y, 36.1], .04, [70, 72, 74], { n: 4 }); bal(M, x, y, 34.55, .14, [196, 160, 84]); const c = T(14.5, .75), d = T(14.5, 1.65); staaf(M, [...c, 35.5], [...d, 35.5], .04, [70, 72, 74], { n: 4 }); } }
  { const [x, y] = T(21.6, -12.2); M.box(x, y, 14, .55, .55, 9.2, L.BRICK, STEEN, { rot: T.rot }); } // chimney of the heating cellar beside the choir
}

// ---- rectory, Graafseweg 194a: u along the road, v to the garden
const R = kader(1444.2, 791, 36.2);
function pastorie(M, api) {
  const far = api.far, g = 6.3, o = { layer: L.BRICK, col: STEEN, g, far }, raam = (u, z, w, h) => ({ u, z, w, h, k: 'rect', d: .12, p: w > 1.8 ? L.R_TWEE : L.R_ROEDEN, pc: [240, 238, 230], sill: 1 });
  const W = 17.4, voor = [raam(2, g + .8, 1.3, 2.1), raam(5, g + .8, 1.4, 2.1), raam(8.2, g + .8, 1.4, 2.1), raam(11, g + .8, 1.4, 2.1), { u: 14.6, z: g, w: 1.9, h: 3, k: 'point', d: .9, p: L.D_PLANK, pc: [40, 62, 50] }, ...[1.6, 3.8, 5, 7.2, 8.6, 11, 14.6].map((u) => raam(u, 10.4, u === 14.6 ? 1.5 : 1.1, 1.65))];
  wall(M, R(-12.7, -7.2), R(4.7, -7.2), g - .5, 13, { ...o, holes: voor }); wall(M, R(4.7, 2.7), R(-12.7, 2.7), g - .5, 13, { ...o, holes: rij(1, W - 1, 6).flatMap((u) => [raam(u, g + .9, 1.3, 1.9), raam(u, 10.4, 1.2, 1.6)]) });
  topgevel(M, R(4.7, -7.2), R(4.7, 2.7), g - .5, 13, 18.6, { ...o, holes: [raam(3.4, 13.6, .9, 1.3), raam(5.8, 13.6, .9, 1.3), raam(4.7, 10.5, 1.2, 1.5)] }, .53); topgevel(M, R(-12.7, 2.7), R(-12.7, -7.2), g - .5, 13, 18.6, { ...o, holes: [raam(4.6, 13.6, 1, 1.3), raam(3, 10.4, 1.2, 1.5), raam(7, g + .9, 1.3, 1.9)] }, .47);
  zadel(M, R, -12.7, -7.2, 4.7, 2.7, 13, 18.6, L.PAN_OH, PAN, { top: -1.95, over: .5, goot: [236, 232, 222] });
  for (const u of [-12.2, 4.1]) { const [x, y] = R(u, -1.95); M.box(x, y, 17, .5, .8, 3.4, L.BRICK, STEEN, { rot: R.rot }); if (!far) M.box(x, y, 20.4, .56, .86, .15, L.STONE, NATUUR, { rot: R.rot }); }
  // low part beside the gable with its brick parapet, garden wing
  const laag = R.R(4.7, -7.2, 8.9, 2.7); wall(M, laag[0], laag[1], g - .5, 10.6, { ...o, holes: [raam(2.1, g + .9, 1.3, 1.9)] }); wall(M, laag[1], laag[2], g - .5, 10.6, { ...o, holes: [raam(3, g + .9, 1.3, 1.9), raam(7, g + .9, 1.3, 1.9)] }); platdak(M, api, laag, 10.1, { rand: .5, col: NATUUR });
  const N = kader(...R(0, 0), 126.2), n = (u, v) => N(u, v); wall(M, n(2.7, -8.6), n(11.4, -8.6), g - .5, 9.7, { ...o, holes: [raam(2.5, g + .9, 1.3, 1.9), raam(6, g + .9, 1.3, 1.9)] }); wall(M, n(11.4, 2.1), n(2.7, 2.1), g - .5, 9.7, { ...o, holes: [raam(4, g + .9, 1.3, 1.9)] }); topgevel(M, n(11.4, -8.6), n(11.4, 2.1), g - .5, 9.7, 11.9, { ...o, holes: [raam(3, g + .9, 1.3, 1.9), raam(7.6, g + .9, 1.3, 1.9)] }); zadel(M, N, 2.7, -8.6, 11.4, 2.1, 9.7, 11.9, L.PAN_OH, PAN, { over: .35 });
}

// ---- Boerke van Osch, Graafseweg 196: white farm house, green veranda along the road
const F = kader(1518.2, 828.7, 26.3);
function boerke(M, api) {
  const far = api.far, g = api.H(...F(0, -6)), WIT = [232, 232, 226], GROEN = [36, 88, 70], RD = [128, 40, 40], o = { layer: L.BRICK, col: WIT, g, far }, raam = (u, z, w, h) => ({ u, z, w, h, k: 'seg', d: .12, p: L.R_ROEDEN, pc: RD });
  wall(M, F(-5.03, -2.75), F(5.12, -2.75), g - .4, 9.7, { ...o, holes: [raam(1.7, g + .8, 1.1, 1.7), { u: 4.4, z: g, w: 1.1, h: 2.4, k: 'rect', d: .12, p: L.D_RAAM, pc: RD }, raam(6.6, g + .8, 1.1, 1.7), raam(8.6, g + .8, 1.1, 1.7)] });
  topgevel(M, F(5.12, -2.75), F(5.12, 2.7), g - .4, 9.7, 13.2, { ...o, holes: [raam(1.8, g + .8, .9, 1.7), raam(3.8, g + .8, .9, 1.7), raam(2.7, 10.4, .8, 1.2)] }); topgevel(M, F(-5.03, 2.7), F(-5.03, -2.75), g - .4, 9.7, 13.2, { ...o, holes: [raam(1.7, g + .8, .9, 1.7), raam(3.7, g + .8, .9, 1.7), raam(2.7, 10.4, .8, 1.2)] });
  wall(M, F(5.12, 2.7), F(4.2, 2.7), g - .4, 9.7, o); wall(M, F(-3.9, 2.7), F(-5.03, 2.7), g - .4, 9.7, o); zadel(M, F, -5.03, -2.75, 5.12, 2.7, 9.7, 13.2, L.PAN_OH, [146, 78, 60], { over: .3, end: .12, goot: GROEN });
  const N = kader(...F(0, 0), 116.3); wall(M, N(2.7, -4.2), N(5.4, -4.2), g - .4, 9.4, o); wall(M, N(5.4, 3.9), N(2.7, 3.9), g - .4, 9.4, o); topgevel(M, N(5.4, -4.2), N(5.4, 3.9), g - .4, 9.4, 13, { ...o, holes: [raam(2, g + .9, 1, 1.5), raam(6, g + .9, 1, 1.5)] }); zadel(M, N, 0, -4.2, 5.4, 3.9, 9.4, 13, L.PAN_OH, [146, 78, 60], { over: .25 });
  // dormer gable with its green bargeboards
  topgevel(M, F(-1.1, -2.6), F(1.5, -2.6), 9.6, 11.3, 12.7, { ...o, g: undefined, holes: [{ u: 1.3, z: 9.75, w: .9, h: 1.7, k: 'rect', d: .08, p: L.D_RAAM, pc: RD }] }); const D = kader(...F(0, 0), 116.3); zadel(M, D, -2.6, -1.5, .4, 1.1, 11.3, 12.7, L.PAN_OH, [146, 78, 60], { over: .25, end: .25 }); if (far) return;
  for (const [u0, z0, u1, z1] of [[-1.4, 11.02, .2, 12.75], [.2, 12.75, 1.8, 11.02]]) vlak(M, [[...F(u0, -2.88), z0], [...F(u1, -2.88), z1], [...F(u1, -2.88), z1 + .24], [...F(u0, -2.88), z0 + .24]], L.PLAIN, GROEN, { two: true });
  // veranda: posts, beam, flat canopy with a deep green edge, low railing with an opening before the door
  const v0 = -5.6, z = 8.9; plaat(M, F.R(-5, v0, 7.4, -2.75), z, z + .14, L.PLAIN, GROEN, { boven: [L.GOLFDAK, [150, 158, 154]], onder: [120, 132, 124] }); const pl = plane(F(-5, v0), F(7.4, v0)); slab(M, pl, 0, 12.4, z - .22, z + .06, .06, GROEN, L.PLAIN, {}); for (const u of [-4.8, -2.1, .2, 2.5, 4.9, 7.2]) kolom(M, ...F(u, v0 + .12), g - .1, z, .06, GROEN, { n: 6 }); for (const [a, b] of [[-4.8, -1.1], [.9, 7.2]]) hek(M, [F(a, v0 + .12), F(b, v0 + .12)], g, .95, 'buis', GROEN); hek(M, [F(7.2, v0 + .12), F(7.2, -2.9)], g, .95, 'buis', GROEN);
}

// ---- memorial of the 53rd Welsh Division: the pillar looks north to the path
function welsh(M, api) {
  const Q = kader(1546.1, 1027.9, 4), [x, y] = Q(0, 0), g = api.H(x, y), G = [152, 154, 150], o = { rot: Q.rot }, far = api.far;
  M.box(x, y, g - .2, 1.45, 1.05, .42, L.STONE, [120, 124, 122], o); M.box(x, y, g + .22, .8, .62, .5, L.STONE, G, o); M.frustum(x, y, g + .72, .74, g + 3.5, .6, 4, L.STONE, G, { rot: Q.rot + PI / 4 }); M.box(x, y, g + 3.5, .4, .4, .34, L.STONE, G, o); if (far) return;
  const c = g + 4.55, blad = (w, h, dz) => M.box(x, y, c + dz - h / 2, w, .13, h, L.STONE, G, o); M.box(x, y, g + 3.84, .16, .15, .45, L.STONE, G, o); blad(.17, 1.15, .02); blad(.56, .3, 0); // cross with the ring of a Celtic cross
  const r0 = .36, r1 = .5, n = 16, P = (a, r, e) => { const [px, py] = Q(cos(a) * r, e); return [px, py, c + sin(a) * r]; }; for (let i = 0; i < n; i++) { const a = 2 * PI * i / n, b = 2 * PI * (i + 1) / n; for (const e of [.1, -.1]) vlak(M, e > 0 ? [P(a, r1, e), P(a, r0, e), P(b, r0, e), P(b, r1, e)] : [P(a, r0, e), P(a, r1, e), P(b, r1, e), P(b, r0, e)], L.STONE, G, { two: true }); vlak(M, [P(a, r1, -.1), P(a, r1, .1), P(b, r1, .1), P(b, r1, -.1)], L.STONE, G, { two: true }); }
  const pl = plane(Q(.45, .56), Q(-.45, .56)); flat(M, pl, [[.1, g + 1.9], [.8, g + 1.9], [.8, g + 2.35], [.1, g + 2.35]], .06, L.PLAIN, [66, 70, 72]);
  // low curved brick wall behind the pillar, clipped hedges with a break in the middle
  const muur = [[4.1, 1.6], [4.1, -.3], [3.2, -1.2], [0, -1.5], [-3.2, -1.2], [-4.1, -.3], [-4.1, 1.6]].map(([u, v]) => Q(u, v)); for (let i = 0; i + 1 < muur.length; i++) { const a = muur[i], b = muur[i + 1], p = plane(a, b); slab(M, p, 0, p.W, g - .3, g + .72, .15, [132, 82, 66], L.BRICK, { back: -.15, ends: true }); slab(M, p, -.05, p.W + .05, g + .72, g + .8, .2, [170, 166, 156], L.STONE, { back: -.2, ends: true }); }
}
export default [
  { id: 'd5-hartkerk', naam: 'Heilig Hartkerk', soort: 'kerk', bag: '0796100000218890', build: kerk },
  { id: 'd5-pastorie', naam: 'Pastorie Heilig Hart', soort: 'gebouw', bag: '0796100000248380', build: pastorie },
  { id: 'd5-boerke', naam: 'Boerke van Osch', soort: 'gebouw', bag: '0796100000248882', build: boerke },
  { id: 'd5-welsh', naam: '53rd Welsh Division Memorial', soort: 'kunst', at: [1546.1, 1027.9], clearProps: 9, build: welsh },
];
