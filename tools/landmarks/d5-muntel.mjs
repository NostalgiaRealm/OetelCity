// De Muntel, protected townscape of the 1920s: gate house at Geert van Woustraat 21-23, convent at Nemiusstraat 4, large corner house Geert van Woustraat 2.
// Measured: outlines, roofs, storeys (3D model, register), place and width of the passage (road in the base map). From photos with the monument descriptions: concrete columns and beam of the gate, row of cream windows with two
// small bays, corner balconies; round-arched windows, white cornice and tall gable of the convent; cream stone blocks, green copper bays and arched door of the corner house. Invented: garden fronts.
import { L, kader, plane, wall, flat, slab, vlak, shell, platdak, kolom, ruitjes, rij } from './d5-kit.mjs';
import { tekst } from './d7-kit.mjs';
const { hypot, max, min, round, cos, sin, PI } = Math;
const CREME = [238, 228, 200], NATUUR = [214, 204, 182];

// ---- gate house: u from east to west along the street (north side)
function poort(M, api) {
  const far = api.far, g = 5.8, X1 = 531, X0 = 518.25, Yn = 445.4, Ys = 434.8, top = 15.6, h = 8.65, W = X1 - X0, p0 = 528.9, p1 = 523.2, S = [124, 96, 84], o = { layer: L.BRICK, col: S, g, far }, raam = (u, z, w, hh, p = L.R_ROEDEN) => ({ u, z, w, h: hh, k: 'rect', d: .1, p, pc: CREME, sill: 1 });
  const n0 = [X1, Yn], n1 = [X0, Yn], q = (x) => X1 - x, voor = [raam(1.75, 9.35, 1.4, 1.75), raam(4, 9.35, .1, .1), raam(6.35, 9.35, 1.5, 1.75), raam(8.6, 9.35, .1, .1), raam(10.9, 9.35, 1.4, 1.75), { u: 6.35, z: 12.75, w: 4.6, h: 1.5, k: 'rect', d: .1, p: L.R_ROEDEN, pc: CREME, uv: [3, 1] }].filter((r) => r.w > .5);
  if (far) { for (const [a, b] of [[n0, n1], [[X0, Ys], [X1, Ys]]]) wall(M, a, b, h, top, { layer: L.D4_BAND, col: [140, 110, 96] }); wall(M, [X1, Ys], n0, g, top, o); wall(M, n1, [X0, Ys], g, top, o); wall(M, [p1, Yn], n1, g, h, o); wall(M, n0, [p0, Yn], g, h, o); wall(M, [X0, Ys], [p1, Ys], g, h, o); wall(M, [p0, Ys], [X1, Ys], g, h, o); vlak(M, [[X0, Ys, top], [X1, Ys, top], [X1, Yn, top], [X0, Yn, top]], L.FLATROOF, [100, 98, 96], { s: 4 }); return; }
  const pl = wall(M, n0, n1, h, top, { ...o, g: undefined, holes: voor }); wall(M, n0, [p0, Yn], g - .4, h, { ...o, holes: [{ u: .95, z: g + .05, w: 1, h: 2.35, k: 'rect', d: .2, p: L.D_RAAM, pc: [44, 44, 46] }] }); wall(M, [p1, Yn], n1, g - .4, h, { ...o, holes: [{ u: 3.9, z: g + .05, w: 1, h: 2.35, k: 'rect', d: .2, p: L.D_RAAM, pc: [44, 44, 46] }, raam(2.5, g + 1.35, .7, .8), raam(1.2, g + 1.35, .7, .8)] });
  // small bays in the window row, beam and columns of the passage
  for (const u of [3.95, 8.75]) { slab(M, pl, u - 1.05, u + 1.05, 9.2, 11.2, .42, CREME, L.PLAIN, {}); flat(M, pl, [[u - .98, 9.35], [u + .98, 9.35], [u + .98, 11.08], [u - .98, 11.08]], .45, L.R_ROEDEN, CREME, { uv: [1.5, 1] }); }
  slab(M, pl, q(p0) - .8, q(p1) + .8, h - .3, h + .05, .55, [176, 172, 162], L.CONCRETE, { back: -.6 }); for (const x of [p0 - .7, p1 + .7]) kolom(M, x, Yn - .25, g - .2, h - .3, .19, [176, 172, 162], { n: 10, layer: L.CONCRETE });
  // corner balconies with a brick parapet
  for (const [u0, u1] of [[.05, 2.5], [W - 2.5, W - .05]]) { slab(M, pl, u0, u1, 11.75, 12, .95, [176, 172, 162], L.CONCRETE, {}); slab(M, pl, u0, u1, 12, 12.85, .95, S, L.BRICK, { back: .8, ends: true }); const s = u0 < 1 ? u0 : u1 - .15; slab(M, pl, s, s + .15, 12, 12.85, .95, S, L.BRICK, {}); const e = u0 < 1 ? u1 - .15 : u0; slab(M, pl, e, e + .15, 12, 12.85, .95, S, L.BRICK, {}); flat(M, pl, [[u0 + .35, 12], [u0 + 1.2, 12], [u0 + 1.2, 14.4], [u0 + .35, 14.4]], .03, L.D_GLAS, CREME, { uv: 'one' }); flat(M, pl, [[u0 + 1.3, 12.7], [u0 + 2.05, 12.7], [u0 + 2.05, 14.4], [u0 + 1.3, 14.4]], .03, L.R_KLEP, CREME, { uv: 'one' }); }
  // garden side, passage walls and ceiling, side walls above the neighbours, roof with a tiled edge
  wall(M, [X0, Ys], [X1, Ys], h, top, { ...o, g: undefined, holes: [1.8, 4.4, 8.4, 11].flatMap((u) => [raam(u, 9.5, 1.4, 1.6), raam(u, 12.6, 1.4, 1.6)]) }); wall(M, [X0, Ys], [p1, Ys], g - .4, h, { ...o, holes: [raam(2.4, g + .9, 1.8, 1.6)] }); wall(M, [p0, Ys], [X1, Ys], g - .4, h, o);
  wall(M, [p1, Ys], [p1, Yn], g - .4, h, o); wall(M, [p0, Yn], [p0, Ys], g - .4, h, o); vlak(M, [[p1, Yn, h], [p0, Yn, h], [p0, Ys, h], [p1, Ys, h]], L.PLASTER, [206, 200, 186], { shade: .6 }); wall(M, [X1, Ys], n0, g - .4, top, o); wall(M, n1, [X0, Ys], g - .4, top, o);
  platdak(M, api, [[X0, Ys], [X1, Ys], [X1, Yn], [X0, Yn]], top, { dak: [L.FLATROOF, [100, 98, 96]], rand: .25, col: [92, 62, 54], over: .14 });
}

// round-arched window as a pane on the wall
const boograam = (M, pl, u, z, w, h, col, layer = L.R_ROEDEN, d = .03) => flat(M, pl, Array.from({ length: 11 }, (_, i) => i < 9 ? [u + w / 2 * cos(PI * i / 8), z + h - w / 2 + w / 2 * sin(PI * i / 8)] : [u + (i === 9 ? -w / 2 : w / 2), z]), d, layer, col, { uv: 'one' });

// ---- convent: wide arches below, white cornice, black boarded dormer strip over the whole front, tall chapel gable with lancets and a stone cross (photo)
function klooster(M, api) {
  const g = 5.8, S = [112, 86, 80], WIT = [240, 238, 230], ZW = [50, 50, 52]; let kruis = false, naam = false; const na = (pl, i) => {
    if (api.far || !i.edge || i.W < 2.4 || i.cut > g + 3) return; const l = hypot(i.n[0], i.n[1]), oost = i.n[0] / l > .85 || i.n[0] / l > .35 && i.n[1] / l > .3, n = max(1, round(i.W / 3.4)), gevel = i.top > 18;
    if (oost && i.W > 4.4 && !gevel) for (const u of rij(.4, i.W - .4, n)) { boograam(M, pl, u, g + .95, 2.5, 2.1, WIT, L.R_BREED); slab(M, pl, u - 1.35, u + 1.35, g + .8, g + .95, .08, [150, 146, 138], L.STONE, {}); } else for (const u of rij(.4, i.W - .4, max(1, round(i.W / 2.6)))) ruitjes(M, pl, [u], g + .8, 1.1, 1.7, WIT, L.R_ROEDEN, .03);
    if (gevel) { boograam(M, pl, i.W / 2, 14.2, 1, 3.5, [90, 96, 98], L.KASGLAS); for (const k of [-.75, 0, .75]) boograam(M, pl, i.W / 2 + k, 10.2, .42, 1.3, [90, 96, 98], L.KASGLAS); if (oost && !kruis) { kruis = true; const h = i.f.rings[0].reduce((a, p) => p[2] > a[2] ? p : a), c = [h[0] - i.n[0] / l * .2, h[1] - i.n[1] / l * .2, h[2] - .15]; M.box(...c, .11, .11, 1.3, L.STONE, NATUUR, { rot: pl.rot }); M.box(c[0], c[1], c[2] + .75, .38, .1, .2, L.STONE, NATUUR, { rot: pl.rot }); } return; }
    for (const u of rij(.3, i.W - .3, max(1, round(i.W / 1.95)))) ruitjes(M, pl, [u], 9.9, .85, 1.6, WIT, L.R_SMAL, .03);
    if (i.top > 14.4 && i.W > 3) { flat(M, pl, [[.05, 12.9], [i.W - .05, 12.9], [i.W - .05, i.top - .3], [.05, i.top - .3]], .03, L.BOARDS, ZW, { uv: [i.W / 2, 1] }); for (const u of rij(.3, i.W - .3, max(1, round(i.W / 2)))) ruitjes(M, pl, [u], 13.15, .75, min(1.3, i.top - 13.6), WIT, L.R_SMAL, .06); slab(M, pl, -.15, i.W + .15, 12.58, 12.9, .5, WIT, L.PLAIN, {}); }
    if (i.W > 3) slab(M, pl, -.15, i.W + .15, i.top - .3, i.top + .02, .42, WIT, L.PLAIN, {});
    if (oost && i.W > 14 && !naam) { naam = true; tekst(M, pl, 'DE SOETE MOEDER', i.W * .72, 9.3, .42, NATUUR, { d: .05 }); } // name of the house (OpenStreetMap)
  };
  shell(M, api, { walls: () => [L.BRICK, S, false, na], roofs: (n) => n[2] > .985 ? [L.FLATROOF, [104, 100, 98]] : [L.PAN_OH, [104, 84, 78]] });
}

// ---- former girls' school at the park, Geldersedam 31-33: five bays with concrete strips, risalit with half-round windows (photo and description); the other street fronts follow the same rhythm (inferred)
function school(M, api) {
  const g = 5.8, S = [128, 98, 86], WIT = [234, 234, 228], B = [158, 156, 150], na = (pl, i) => {
    if (api.far || !i.edge || i.W < 1.8 || i.cut > g + 3) return; const l = hypot(i.n[0], i.n[1]), straat = i.n[0] / l > .5 && i.n[1] / l > .4, laag = i.top < 12.5, risaliet = straat && i.W > 5.5 && i.W < 7.5 && i.y > 560;
    if (risaliet) { const m = i.W / 2; for (const z of [g + 1.75, g + 5.25]) { boograam(M, pl, m, z - .12, 2.35, 2.2, NATUUR, L.STONE, .02); boograam(M, pl, m, z, 2, 1.9, WIT, L.R_BREED, .05); for (const s of [-1, 1]) ruitjes(M, pl, [m + s * 1.95], z, .8, 1.15, WIT, L.R_KLEIN, .03); slab(M, pl, m - 2.5, m + 2.5, z - .14, z, .08, B, L.CONCRETE, {}); } ruitjes(M, pl, [m], g + 8.5, 2.1, 1.1, WIT, L.R_DRIE, .03); for (const s of [-1, 1]) ruitjes(M, pl, [m + s * 1.75], g + 8.5, .55, 1.1, WIT, L.R_SMAL, .03); return; }
    const n = max(1, round(i.W / (straat ? 2.15 : 2.9))), us = rij(.35, i.W - .35, n), deur = straat && i.W > 9 && i.W < 13 ? n - 1 : -1;
    us.forEach((u, k) => { if (k === deur) { slab(M, pl, u - .85, u + .85, g, g + 2.75, .12, B, L.CONCRETE, {}); flat(M, pl, [[u - .52, g + .05], [u + .52, g + .05], [u + .52, g + 2.45], [u - .52, g + 2.45]], .15, L.D_STRAK, [190, 92, 58], { uv: 'one' }); } else { ruitjes(M, pl, [u], g + 1.3, 1.65, 1.25, WIT, L.R_BREED, .03); ruitjes(M, pl, [u], g + 2.8, 1.6, .5, WIT, L.R_KLEP, .03); } if (laag) return; ruitjes(M, pl, [u], g + 4.75, 1.65, 1.15, WIT, L.R_BREED, .03); ruitjes(M, pl, [u], g + 6.02, 1.6, .5, WIT, L.R_KLEP, .03); if (i.top > g + 8) ruitjes(M, pl, [u], min(g + 8.35, i.top - 1.4), 1.65, 1.05, WIT, L.R_BREED, .03); });
    if (straat && i.W > 3) { for (const z of [g + 2.6, g + 4.1, g + 4.62]) if (z < i.top - 1) slab(M, pl, 0, i.W, z, z + .14, .09, B, L.CONCRETE, {}); slab(M, pl, -.1, i.W + .1, i.top - .22, i.top + .02, .4, WIT, L.PLAIN, {}); }
  };
  shell(M, api, { walls: () => [L.BRICK, S, false, na], roofs: (n) => n[2] > .985 ? [L.FLATROOF, [104, 100, 98]] : [L.PAN_OH, [96, 90, 92]] });
}

// ---- Geert van Woustraat 2: tall corner part, two copper bays, cream blocks round the windows (south front)
function hoekhuis(M, api) {
  const g = 5.8, S = [122, 84, 72], K = [104, 158, 138], na = (pl, i) => {
    if (api.far || !i.edge || i.W < 2.2 || i.cut > g + 3) return; const l = hypot(i.n[0], i.n[1]), zuid = i.n[1] / l < -.8, west = i.n[0] / l < -.8, n = max(1, round(i.W / 2.75));
    for (const [k, u] of rij(.3, i.W - .3, n).entries()) { const erker = zuid && i.W > 12 && (k === 2 || k === n - 2), deur = zuid && i.W < 6 && k === 0 && i.x < 532;
      for (const z of [g + 1, 10.2]) { if (z > 10 && i.top < 12) continue; if (z < 9 && (erker || deur)) continue; const w = z > 9 ? 1.5 : 1.35, h = z > 9 ? 1.75 : 2; ruitjes(M, pl, [u], z, w, h, CREME, L.R_ROEDEN, .03); if (zuid || west) { slab(M, pl, u - w / 2 - .18, u + w / 2 + .18, z + h, z + h + .2, .04, NATUUR, L.STONE, {}); slab(M, pl, u - w / 2 - .1, u + w / 2 + .1, z - .14, z, .09, NATUUR, L.STONE, {}); } }
      if (erker) { slab(M, pl, u - 1.05, u + 1.05, g + .5, g + 2.9, .7, CREME, L.PLAIN, {}); flat(M, pl, [[u - .98, g + 1], [u + .98, g + 1], [u + .98, g + 2.75], [u - .98, g + 2.75]], .73, L.R_ROEDEN, CREME, { uv: [1.5, 1] }); slab(M, pl, u - 1.05, u + 1.05, g - .2, g + .6, .72, S, L.BRICK, {}); const P = (a, z, d) => pl.P(a, z, d); vlak(M, [P(u - 1.2, g + 2.9, .85), P(u + 1.2, g + 2.9, .85), P(u + .8, g + 3.5, .02), P(u - .8, g + 3.5, .02)], L.PLAIN, K); vlak(M, [P(u + 1.2, g + 2.9, .85), P(u + 1.2, g + 2.9, 0), P(u + .8, g + 3.5, .02)], L.PLAIN, K); vlak(M, [P(u - 1.2, g + 2.9, 0), P(u - 1.2, g + 2.9, .85), P(u - .8, g + 3.5, .02)], L.PLAIN, K); }
      if (deur) { boograam(M, pl, u, g, 1.5, 2.9, NATUUR, L.STONE, .03); boograam(M, pl, u, g, 1.15, 2.65, [132, 88, 58], L.BOARDS, .05); } }
    if (i.W > 3.5 && i.top < 14.4) slab(M, pl, -.2, i.W + .2, i.top - .28, i.top + .02, .42, NATUUR, L.PLAIN, {});
  };
  shell(M, api, { walls: () => [L.BRICK, S, false, na], roofs: (n) => n[2] > .985 ? [L.FLATROOF, [104, 100, 98]] : [L.SLATE, [118, 110, 104]] });
}
// ---- Rückertbrug (1924): brick piers, pillars and parapets with stone caps on the bridge of the base map; heights from the laser (deck 7.3 m, pillars 8.8 m), railing in the middle span stays
const RB = kader(383.1, 350.6, 53.6);
function ruckert(M, { far }) {
  const S = [116, 88, 76], o = { rot: RB.rot }, box = (u, v, z0, hu, hv, h, l = L.BRICK, c = S) => { const [x, y] = RB(u, v); M.box(x, y, z0, hu, hv, h, l, c, o); };
  for (const s of [1, -1]) { if (!far) box(s * 6.7, 0, 1.6, .55, 5.6, 4.9); for (const v of [6.25, -6.25]) { box(s * 6.7, v, 1.6, .72, .72, 7.15); box(s * 6.7, v, 8.75, .8, .8, .14, L.STONE, NATUUR); box(s * 12.2, v, 4.5, .62, .62, 4.1); box(s * 12.2, v, 8.6, .7, .7, .14, L.STONE, NATUUR); if (far) continue; box(s * 9.5, v, 6.1, 2.1, .2, 2.05); box(s * 9.5, v, 8.15, 2.1, .27, .1, L.STONE, NATUUR); } }
}
export default [
  { id: 'd5-ruckert', naam: 'Rückertbrug', soort: 'brug', at: [383.1, 350.6], far: 'both', build: ruckert },
  { id: 'd5-poort', naam: 'Poortgebouw Geert van Woustraat', soort: 'gebouw', bag: '0796100000219487', also: ['0796100000219489'], at: [524.6, 440], open: [[[523.2, 434.7], [528.9, 434.7], [528.9, 445.5], [523.2, 445.5]]], build: poort },
  { id: 'd5-klooster', naam: 'Klooster Nemiusstraat', soort: 'gebouw', bag: '0796100000221247', build: klooster },
  { id: 'd5-school', naam: 'Voormalige meisjesschool Geldersedam', soort: 'gebouw', bag: '0796100000220254', build: school },
  { id: 'd5-hoekhuis', bag: '0796100001036939', build: hoekhuis },
];
