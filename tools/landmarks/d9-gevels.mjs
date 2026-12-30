// Curved village gables of Engelen and Bokhoven (photographs in the local history encyclopedia; sizes measured) and the keep of castle Heesterburgh (picture of the builder; walls and roofs measured, balcony places from the picture).
import { L, PI, cos, sin, hypot, min, max, floor, round, abs, P, mantel, wall, flat, slab, plane, roof, hek, balk } from './d9-kit.mjs';
const WIT = [240, 238, 230], ZINK = [172, 176, 180];
/** Front with curved shoulders under a straight cornice. V: d = direction the front looks (x, north), k = width of the cornice, muur, gaten = [[u share, z above ground, w, h, door?]], e = eaves, T = top of the cornice. */
function zwenk(M, api, V) {
  const voor = [], l = hypot(...V.d), is = (i) => i.edge && !api.far && (i.n[0] * V.d[0] + i.n[1] * V.d[1]) / l > .93 && i.top > i.b.ground + V.e - .6 && i.W > .8;
  mantel(M, api, {
    c: [0, 0], as: () => V.d, soffiet: [L.PLAIN, WIT], rand: null, dak: () => V.dak, muur: (i) => { if (is(i)) { voor.push(i); return null; } return [L[V.laag ?? 'BRICK'], V.muur]; },
    gat: (i) => i.W < 2.4 || i.top < i.b.ground + 2.6 ? [] : Array.from({ length: max(1, round(i.W / 3.4)) }, (_, k, n = max(1, round(i.W / 3.4))) => ({ u: (k + .5) * i.W / n, z: i.g + .95, w: 1, h: 1.45, p: V.raam ?? L.R_ROEDEN, pc: WIT, d: .1 })),
    los() {
      if (!voor.length) return; const n = [V.d[0] / l, V.d[1] / l], t = [-n[1], n[0]], q = voor.flatMap((i) => [i.A, i.B]).map((p) => [p[0] * t[0] + p[1] * t[1], p[0] * n[0] + p[1] * n[1]]), u0 = min(...q.map((p) => p[0])), W = max(...q.map((p) => p[0])) - u0, c = max(...q.map((p) => p[1])) + .06, g = voor[0].b.ground, e = g + V.e, T = g + V.T, pt = (u, d) => [(u0 + u) * t[0] + (c + d) * n[0], (u0 + u) * t[1] + (c + d) * n[1]], dx = (W - V.k) / 2, dz = T - .3 - e, bocht = [[0, e]];
      if (V.recht) bocht.push([.45, e + .1], [dx, T - .3]); else { for (let a = 1; a <= 4; a++) bocht.push([.3 * dx * (1 - cos(a * PI / 8)), e + .3 * dz * sin(a * PI / 8)]); for (let a = 1; a <= 6; a++) bocht.push([.3 * dx + .7 * dx * sin(a * PI / 12), e + .3 * dz + .7 * dz * (1 - cos(a * PI / 12))]); }
      const r = [[0, g - .6], [W, g - .6], ...bocht.map(([u, z]) => [W - u, z]), ...[...bocht].reverse()], gaten = V.gaten.map(([s, z, w, h, d]) => d ? { u: s * W, z: g + .08, w, h, p: L.D_KLASSIEK, pc: V.deur, d: .22 } : { u: s * W, z: g + z, w, h, p: h > 1.7 ? L.R_ROEDEN : L.R_TWEE, pc: V.kozijn ?? WIT, d: .12 }), pl = wall(M, pt(0, 0), pt(W, 0), 0, 0, { poly: r, layer: L[V.laag ?? 'BRICK'], col: V.muur, holes: gaten, g });
      wall(M, pt(W, -.3), pt(0, -.3), 0, 0, { poly: r.map(([u, z]) => [W - u, z < e ? e - 1.2 : z]).reverse(), layer: L[V.laag ?? 'BRICK'], col: V.muur });
      const kant = [...bocht, ...[...bocht].reverse().map(([u, z]) => [W - u, z])]; for (let k = 1; k < kant.length; k++) { const [a, z] = kant[k - 1], [b, y] = kant[k]; if (b - a > V.k - .1) continue; roof(M, [[...pt(a, .05), z + .02], [...pt(b, .05), y + .02], [...pt(b, -.33), y + .02], [...pt(a, -.33), z + .02]], L.PLAIN, V.lijst ?? ZINK); }
      slab(M, pl, dx - .25, W - dx + .25, T - .55, T - .12, .16, WIT, L.PLAIN, { back: -.34 }); slab(M, pl, dx - .4, W - dx + .4, T - .12, T, .34, WIT, L.PLAIN, { back: -.36 }); if (V.plint) for (const [a, b] of vrij(gaten, W)) slab(M, pl, a, b, g - .4, g + .55, .03, V.plint, L.PLAIN);
      for (const o of gaten) if (!o.d || o.d < .2) slab(M, pl, o.u - o.w / 2 - .08, o.u + o.w / 2 + .08, o.z - .1, o.z, .07, ZINK, L.PLAIN);
      if (V.anker) for (const s of V.anker) balk(M, pl.P(s * W, e - .55, .05), pl.P(s * W, e + .15, .05), .07, .05, [40, 40, 44]);
    },
  });
}
/** Free pieces of the foot between the doors. */
function vrij(g, W) { let a = 0; const o = []; for (const d of g.filter((q) => q.d > .2).sort((p, q) => p.u - q.u)) { o.push([a, d.u - d.w / 2]); a = d.u + d.w / 2; } o.push([a, W]); return o; }

const H4 = (y) => [[.13, .75, 1.05, 1.85], [.37, 0, 1.05, 2.75, 1], [.6, .75, 1.15, 1.85], [.84, .75, 1.15, 1.85], [.33, y, .95, 1.35], [.67, y, .95, 1.35]];
const HUIZEN = {
  '250280': { naam: 'Dorpstraat 12, Engelen', d: [.98, .18], k: 5.2, e: 4, T: 7.4, muur: [124, 92, 86], dak: [L.PAN_OH, [92, 92, 96]], deur: [40, 58, 48], kozijn: [234, 226, 202], gaten: H4(4.35), plint: [150, 152, 154], anker: [.2, .48, .76] },
  '250281': { naam: 'Dorpstraat 10, Engelen', d: [-.27, .96], k: 5.4, e: 4.2, T: 6, recht: 1, muur: [172, 132, 106], dak: [L.PAN_OH, [178, 104, 72]], deur: [156, 44, 34], gaten: [[.2, .7, 1.2, 2.1], [.5, 0, 1.05, 2.8, 1], [.8, .7, 1.2, 2.1], [.33, 3.65, 1, 1.3], [.67, 3.65, 1, 1.3]], plint: [172, 172, 170] },
  '220643': { naam: 'Hoge Huis aan de Dieze', d: [.36, -.93], k: 7, e: 8.3, T: 12.6, muur: [240, 238, 232], laag: 'PLASTER', dak: [L.PAN_OH, [74, 74, 78]], deur: [44, 46, 50], lijst: [70, 62, 56], gaten: [[.16, .8, 1.9, 2.9], [.36, .8, 1.9, 2.9], [.6, 0, 1.7, 3.1, 1], [.84, .8, 1.5, 2.6], [.32, 5.2, 1.5, 2.2], [.5, 5.2, 1.3, 2.2], [.66, 5.2, 1.3, 2]], plint: [52, 52, 56] },
  '272223': { naam: 'Driekoningenplein 1, Bokhoven', d: [-.3, .96], k: 4.6, e: 3.4, T: 7, muur: [168, 112, 92], dak: [L.PAN_OH, [104, 100, 100]], deur: [34, 36, 40], gaten: [[.11, .75, 1.05, 1.95], [.29, .75, 1.05, 1.95], [.48, 0, 1, 2.6, 1], [.68, .75, 1.05, 1.95], [.88, .75, 1.05, 1.95], [.31, 4, 1, 1.6], [.67, 4, 1, 1.6]], plint: [132, 126, 120], lijst: [168, 112, 92] },
};

// ---- stately houses with tall storeys (photographs): V.rij = [[z above ground, height], ...] windows per storey, V.vak = width of a bay, door in the middle of the front
function statig(M, api, V) {
  const l = hypot(...V.d), voor = (i) => i.edge && (i.n[0] * V.d[0] + i.n[1] * V.d[1]) / l > .93 && i.W > 4;
  mantel(M, api, { c: [0, 0], as: () => V.d, soffiet: [L.PLAIN, WIT], rand: { h: .42, d: .3, col: V.lijst ?? WIT }, dak: () => V.dak, muur: () => [L.BRICK, V.muur],
    gat: (i) => { const g = i.b.ground, n = max(1, round(i.W / (voor(i) ? V.vak : V.vak * 1.5))), q = i.W / n, o = [], m = voor(i) ? ((i.b.x - i.A[0]) * (i.B[0] - i.A[0]) + (i.b.y - i.A[1]) * (i.B[1] - i.A[1])) / i.W : -1, kd = m > 0 && m < i.W ? min(n - 1, floor(m / q)) : -1; // the door stands in the bay in front of the middle of the house
       if (i.W < 2) return o; for (let k = 0; k < n; k++) V.rij.forEach(([z, h], r) => { const u = (k + .5) * q, z0 = g + z; if (!r && k === kd) o.push({ u, z: g + .15, w: 1.15, h: V.rij[0][0] + V.rij[0][1] - .15, p: L.D_KLASSIEK, pc: V.deur, d: .25, deur: 1 }); else if (z0 > i.vrij + .2 && z0 + h < i.top - .45) o.push({ u, z: z0, w: V.w ?? 1.15, h, p: L.R_ROEDEN, pc: V.kozijn, d: .12 }); }); return o; },
    na(M2, pl, i) { if (!i.edge) return; for (const o of this.gat(i)) if (o.deur) { for (const s of [-1, 1]) slab(M, pl, o.u + s * .78 - .16, o.u + s * .78 + .16, o.z, o.z + o.h + .2, .1, V.kozijn, L.PLAIN); slab(M, pl, o.u - 1.05, o.u + 1.05, o.z + o.h + .1, o.z + o.h + .42, .2, V.kozijn, L.PLAIN); } else slab(M, pl, o.u - o.w / 2 - .08, o.u + o.w / 2 + .08, o.z - .1, o.z, .07, ZINK, L.PLAIN); }, });
}
const STATIG = {
  '249899': { naam: 'Graaf van Solmsweg 79A, Engelen', d: [.93, .37], vak: 2.05, rij: [[1, 2.15], [4.55, 1.85]], muur: [112, 84, 78], dak: [L.PAN_OH, [80, 80, 84]], kozijn: [234, 226, 202], deur: [36, 38, 42] },
  '221191': { naam: 'Pastorie van Bokhoven', d: [1, 0], vak: 2.8, rij: [[.95, 2.6]], w: 1.2, muur: [136, 92, 90], dak: [L.PAN_OH, [70, 76, 90]], kozijn: [236, 222, 188], deur: [40, 42, 46] },
  '250216': { naam: 'Graaf van Solmsweg 77, Engelen', d: [.93, .37], vak: 2.3, rij: [[1, 2.1], [4.4, 1.75]], muur: [134, 104, 92], dak: [L.PAN_OH, [82, 82, 86]], kozijn: [228, 222, 204], deur: [44, 60, 52] },
  '280078': { naam: 'Oude pastorie van Engelen', d: [.93, .37], vak: 2.5, rij: [[.95, 1.95], [4.15, 1.45]], muur: [148, 104, 84], dak: [L.PAN_OH, [84, 78, 74]], kozijn: [234, 226, 202], deur: [38, 40, 44] },
};

// ---- the two thatched farmhouses at De Terp, Engelen. Measured: walls and roofs. After photographs (encyclopedia of the city): number, place and size of the windows and doors in the fronts on the alley, shutters, plaster with block lines, bricks. Invented: windows in the walls that no photograph shows.
/** V.gevels = [{ a, b, ramen: [[u, z above ground, w, h, shutters?]], deur: [u, w, h] }]: whole front as one plane, windows and door lie on it with their frames (the 3D model cuts such a gable in five pieces). */
function hoeve(M, api, V) {
  mantel(M, api, { c: [api.b.x, api.b.y], as: () => [0, 1], soffiet: [L.PLAIN, [150, 136, 112]], rand: null, dak: () => [L.RIET, V.riet], muur: () => [L[V.laag], V.muur], gat: () => [] }); for (const [x, y, z0, z1] of V.schoorsteen ?? []) { M.box(x, y, z0, .85, .62, z1 - z0, L.BRICK, [170, 140, 106], { rot: .24 }); M.box(x, y, z1 - .25, .98, .75, .12, L.BRICK, [150, 122, 94], { rot: .24 }); }
  if (api.far) return; const K = V.kozijn, DOF = [38, 42, 46]; for (const { a, b, ramen, deur, lijnen } of V.gevels) {
    const m = plane(a, b), pl = plane(m.P(0, 0, .05), m.P(m.W, 0, .05)), W = pl.W, g = (u) => { const p = pl.P(u, 0, .6); return api.H(p[0], p[1]); }; // 5 cm in front of the measured corners, which are rounded to 0.1 m if (lijnen) for (let z = g(W / 2) + .9; z < lijnen; z += .64) slab(M, pl, .02, W - .02, z, z + .025, .012, [204, 200, 190], L.PLAIN);
    if (V.plint) slab(M, pl, 0, W, min(g(0), g(W)) - .3, min(g(0), g(W)) + .45, .03, V.plint, L.PLAIN);
    for (const [u, dz, w, h, luik] of ramen) { const z = g(u) + dz; slab(M, pl, u - w / 2 - .1, u + w / 2 + .1, z - .1, z + h + .1, .06, K, L.PLAIN); flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h], [u - w / 2, z + h]], .068, L.R_ROEDEN, K, { uv: 'one', shade: 1 }); slab(M, pl, u - w / 2 - .16, u + w / 2 + .16, z - .16, z - .08, .12, K, L.PLAIN); if (V.boog) slab(M, pl, u - w / 2 - .18, u + w / 2 + .18, z + h + .1, z + h + .34, .015, [150, 96, 74], L.BRICK);
      if (luik) for (const s of [-1, 1]) { const m = u + s * (w / 2 + .1 + w / 4 + .02); slab(M, pl, m - w / 4, m + w / 4, z - .08, z + h + .08, .07, DOF, L.PLAIN); for (let k = 1; k < 12; k++) slab(M, pl, m - w / 4 + .05, m + w / 4 - .05, z + k * h / 12 - .02, z + k * h / 12 + .02, .095, [58, 62, 66], L.PLAIN); } }
    if (deur) { const [u, w, h] = deur, z = g(u) + .1; slab(M, pl, u - w / 2 - .14, u + w / 2 + .14, z - .4, z + h + .12, .07, K, L.PLAIN); flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h * .7], [u - w / 2, z + h * .7]], .078, L.D_KLASSIEK, [36, 38, 42], { uv: 'one', shade: 1 }); flat(M, pl, [[u - w / 2, z + h * .74], [u + w / 2, z + h * .74], [u + w / 2, z + h], [u - w / 2, z + h]], .078, L.R_TWEE, K, { uv: 'one', shade: 1 }); slab(M, pl, u - w / 2 - .2, u + w / 2 + .2, z - .5, z - .02, .45, [120, 112, 100], L.CONCRETE); }
    for (const u of [.8, W * .33, W * .64, W - .8]) { const z = g(u) + 3.1; balk(M, pl.P(u, z, .03), pl.P(u, z + .55, .03), .06, .05, [40, 40, 44]); }
  }
}
const HOEVE = {
  '270020': { naam: 'De Terp 1, Engelen', laag: 'BRICK', muur: [170, 140, 104], riet: [126, 124, 98], kozijn: [238, 232, 214], boog: 1, schoorsteen: [[-2133.6, 3434.6, 15.4, 17.5], [-2125.6, 3433.8, 12, 13.9]], gevels: [{ a: [-2138.1, 3428.2], b: [-2123.4, 3431.7], ramen: [[1.75, .5, .85, 1.65], [4.05, .5, 1, 1.95], [6.75, .65, 1.25, 2.2], [2.95, 2.8, .85, 1.2], [6.75, 3.6, 1.15, 1.5], [12.95, .9, 1.7, 2.6]], deur: [9.4, 1.1, 3.1] } ] },
  '260123': { naam: 'De Terp 2, Engelen', laag: 'PLASTER', muur: [238, 234, 224], riet: [138, 126, 108], kozijn: [236, 226, 200], plint: [222, 214, 196], gevels: [{ a: [-2128.2, 3426.2], b: [-2139.3, 3423.5], lijnen: 10.4, ramen: [[2.5, .9, 1.25, 2.5, 1], [8.6, .9, 1.25, 2.5, 1], [4.05, 4.4, .9, 1.55, 1], [7.45, 4.4, .9, 1.55, 1]], deur: [5.65, 1.1, 3.1] }, { a: [-2123.5, 3411.4], b: [-2128.2, 3426.2], lijnen: 9.9, ramen: [[13.9, .8, 1.35, 2.6], [8.6, .9, .95, 1.5], [3.8, .9, .95, 1.5]] }, { a: [-2135, 3407.8], b: [-2123.5, 3411.4], ramen: [[3, .9, 1.1, 1.9], [8.8, .9, 1.1, 1.9], [6, 4.2, .9, 1.4]] }, { a: [-2139.3, 3423.5], b: [-2135, 3407.8], ramen: [[4, .9, 1, 1.6], [11.5, .9, 1, 1.6]] }] },
};

// ---- the keep of Heesterburgh: flats in towers with buttresses that end in battlements; dark steep roofs with balconies between them
const STEENROOD = [164, 118, 98], VOET = [138, 92, 84], HM = [-3847, 4698], toren = (i) => i.top - i.low > 14 && hypot(i.x - HM[0], i.y - HM[1]) > 10.4;
const burcht = {
  c: HM, as: () => [.985, -.174], soffiet: [L.PLAIN, [200, 194, 186]], rand: { h: .3, d: .1, col: [150, 104, 88] }, muur: (i) => [L.BRICK, i.edge ? STEENROOD : [150, 108, 94]], banden: (i) => i.low < i.vl + 1 ? [[i.vl + 3.15, L.BRICK, VOET]] : null, dak: (n) => n[2] < .85 ? [L.SLATE, [84, 86, 92]] : [L.GRIND, [140, 138, 134]],
  gat(i) { const v = i.vl, B = i.W, n = max(1, round(B / 1.85)), q = B / n, o = []; if (B < 1.05) return o; for (let k = 0; k < n; k++) { const u = (k + .5) * q; if (i.low < v + 1) o.push({ u, z: max(v, i.g) + 1.1, w: .28, h: 1.1, p: L.R_SMAL ?? L.R_KLEIN, pc: [70, 72, 78], d: .2 }); for (let z = v + 3.75; z < i.top - 2.3; z += 3.02) if (z > i.vrij + .3) o.push({ u, z, w: min(1.35, q - .5), h: 1.75, p: q > 1.5 ? L.R_TWEE : L.R_ENKEL, pc: [238, 232, 214], d: .14 }); } return o; },
  na(M, pl, i) {
    if (!i.edge) return; const v = i.vl; if (toren(i) && i.W > 1.7) { const n = max(1, round(i.W / 1.85)), q = i.W / n; for (let k = 0; k <= n; k++) { const u = min(max(k * q, .24), i.W - .24); slab(M, pl, u - .24, u + .24, max(i.vrij, v + 3.1), i.top + .75, .16, STEENROOD, L.BRICK, { back: -.3 }); } return; }
    if (i.W > 3 && i.low < v + 1) for (let z = v + 3.5; z < i.top - 2; z += 3.02) { const w = min(3.6, i.W - .5), a = i.W / 2 - w / 2; slab(M, pl, a, a + w, z - .2, z, 1.5, [74, 74, 78], L.PLAIN); hek(M, pl, a, a + w, z, 1.46, [66, 66, 70], { h: 1.05, p: .16, w: .03 }); for (const u of [a + .06, a + w - .06]) balk(M, pl.P(u, z - 3, 1.42), pl.P(u, z, 1.42), .1, .1, [66, 66, 70]); }
  },
};
void abs; void flat; void plane;
export default [...Object.entries(HUIZEN).map(([id, V]) => ({ id: `d9-gevel-${id}`, bag: P(id), naam: V.naam, soort: 'monument', build: (M, api) => zwenk(M, api, V) })), ...Object.entries(STATIG).map(([id, V]) => ({ id: `d9-huis-${id}`, bag: P(id), naam: V.naam, soort: 'monument', build: (M, api) => statig(M, api, V) })), ...Object.entries(HOEVE).map(([id, V]) => ({ id: `d9-hoeve-${id}`, bag: P(id), naam: V.naam, soort: 'monument', build: (M, api) => hoeve(M, api, V) })), { id: 'd9-heesterburgh-burcht', bag: '0796100001023322', naam: 'Burcht Heesterburgh', soort: 'kasteel', build: (M, api) => mantel(M, api, burcht) }];
