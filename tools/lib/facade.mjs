// Walls of a building: plain wall faces from the 3D model, and on the street and canal side a drawn front with its own number of
// bays and storeys, windows, doors, shopfronts, cornice or gable. Fronts with a description in data/facades follow the photo;
// the others get a front that fits their measured size and age (invented, see docs/architecture.md).
import { monden, inDoorgang } from './gevel/doorgang.mjs';
import { onderVan } from './gevel/muren.mjs';
import { voet } from './gevel/voet.mjs';
import fs from 'node:fs';
import { hash, rng, clip, ringArea } from './geo.mjs';
import { at } from './ground.mjs';
import { normal } from './mesh.mjs';
import { L, SURFACE as S } from '../../src/world/format.js';
import { voorbereiden, maker } from './gevel/index.mjs';
import { muurLaag } from './gevel/kit.mjs';

const hex = (s) => /^#[0-9a-f]{6}$/i.test(s ?? '') ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : null, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = (c) => { if (!c) return c; const l = (c[0] + c[1] + c[2]) / 3, s = (Math.max(...c) - Math.min(...c)) / Math.max(1, Math.max(...c)), k = s > .55 ? .55 / s : 1; return c.map((v) => Math.round(l + (v - l) * k)); }; // sunlit photos overstate wall colours
const WIN = { sash: L.WIN_SASH, t: L.WIN_T, one: L.WIN_ONE, cross: L.WIN_CROSS, lead: L.WIN_LEAD, band: L.WIN_BAND };
const WALLS = { brick: L.BRICK, stripes: L.STRIPES, plaster: L.PLASTER, stone: L.STONE }, FAR = { brick: [L.BRICK, L.BRICK_SASH], stripes: [L.BRICK, L.BRICK_SASH], plaster: [L.PLASTER, L.PLASTER_SASH], stone: [L.STONE, L.STONE_SASH] };
const BRICKS = [[128, 82, 66], [112, 72, 60], [136, 92, 74], [98, 66, 57], [134, 102, 84], [150, 120, 96], [108, 82, 72], [122, 76, 62], [116, 86, 74], [92, 68, 62]];
const PLASTERS = [[220, 217, 209], [226, 224, 218], [222, 220, 214], [224, 222, 215], [214, 206, 186], [208, 196, 168], [200, 200, 197], [212, 200, 190], [192, 198, 190], [188, 194, 200], [206, 186, 152]];
const MODERN = [[152, 106, 84], [118, 82, 70], [172, 154, 130], [130, 100, 84], [182, 174, 160], [106, 88, 80]];
const RENDER = [[204, 199, 188], [186, 180, 170], [212, 209, 202], [168, 158, 146], [196, 184, 164]];
const DOORS = [[34, 62, 50], [36, 46, 74], [96, 32, 34], [30, 32, 36], [226, 222, 210], [116, 80, 52], [70, 84, 90]], FRAMES = [[232, 230, 223], [232, 230, 223], [226, 220, 203], [234, 233, 230], [232, 230, 223], [58, 74, 62], [52, 54, 58], [150, 152, 150]];
const TRIM = [222, 217, 204], GABLE = /^(step|bell|neck|spout|point)$/;

/** All descriptions: Map of BAG id or 'nr:<monument>' to the fields in data/facades/README.md. */
export function readSpecs(dir) {
  const M = new Map(); for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) if (f.endsWith('.json')) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')))) M.set(k, v); return M;
}
/** Look of a whole building; the front details follow in front(). */
export function style(b, shopArea) {
  voorbereiden(); if (maker(b)) return nieuw(b); // houses, flats and sheds: tools/lib/gevel/
  const r = rng(hash(b.id)), pick = (a) => a[Math.floor(r() * a.length)], jit = (c, k = 12) => { const d = (r() - .5) * 2 * k; return c.map((v) => lim(v + d + (r() - .5) * 6, 0, 255)); }, seed = Math.floor(r() * 256), sp = b.spec?.parts?.[0] ?? b.spec;
  const old = b.year < 1945 && b.area < 900; let kind = sp?.wall ?? (b.church || b.area < 28 ? 'brick' : old ? (r() < (shopArea ? .5 : .32) ? 'plaster' : 'brick') : b.area > 1200 && r() < .45 ? 'plaster' : 'brick'); if (!WALLS[kind]) kind = 'brick';
  const col = calm(hex(sp?.col)) ?? (b.church ? jit([150, 92, 74], 8) : kind === 'plaster' ? jit(pick(old ? PLASTERS : RENDER), 5) : jit(pick(b.year < 1945 ? BRICKS : MODERN)));
  const side = (kind === 'plaster' && !(seed & 4)) || kind === 'stripes' || kind === 'stone' ? jit(BRICKS[seed % BRICKS.length]) : col; // the sides of a plastered house are often bare brick
  const far = b.church ? [L.BRICK, L.GOTHIC] : old || sp ? FAR[kind] : kind === 'plaster' ? [L.PLASTER, L.OFFICE] : [L.BRICK, L.BRICK_MODERN];
  return { seed, kind, old, wall: col, mat: WALLS[kind], side, sideMat: side === col ? WALLS[kind] : L.BRICK, blank: far[0], win: b.area < 28 ? far[0] : far[1], bay: b.church ? 4.5 : old ? 1.7 : 2.1, sh: b.church ? 99 : old ? 3.1 : 2.95, church: b.church };
}
/** The same fields for a building that tools/lib/gevel/ draws, for the simple version in the distance. */
function nieuw(b) { const c = b.g.k, la = muurLaag(b.g.s.muur), pl = la === L.PLASTER || la === L.CONCRETE || la === L.PANEEL; return { seed: hash(b.id) & 255, kind: pl ? 'plaster' : 'brick', old: b.year < 1945, wall: c.muur, mat: la, side: c.muur, sideMat: la, blank: pl ? L.PLASTER : L.BRICK, win: b.g.nadr ? (pl ? L.OFFICE : L.BRICK_MODERN) : pl ? L.PLASTER : L.BRICK, bay: 2.6, sh: 2.8, church: false }; }
/** Invents what a photo would have told: number of bays, storeys, window type, top. */
function invent(b, F, r, main) {
  const w = (o) => { let t = r() * Object.values(o).reduce((a, v) => a + v, 0); for (const [k, v] of Object.entries(o)) if ((t -= v) < 0) return k; }, st = b.st, U = F.U;
  if (!st.old) return { bays: Math.max(1, Math.round(U / (st.kind === 'plaster' ? 2.9 : 2.3))), win: st.kind === 'plaster' && b.area > 1200 ? 'band' : 'one', ww: st.kind === 'plaster' ? .9 : .66, wh: .5, orn: r() < .2 ? ['bands'] : [], top: 'parapet', gf: 'house', frame: w({ '#f2f2ef': 5, '#3b4046': 3, '#8d9294': 1 }) };
  const pl = st.kind === 'plaster', orn = []; if (r() < (pl ? .3 : .45)) orn.push('lintel'); if (pl && r() < .45) orn.push('surround'); if (r() < .22) orn.push('bands'); if (r() < .5) orn.push('brackets'); if (r() < .07) orn.push('shutters'); if (pl && r() < .12) orn.push('quoins'); if (U > 5 && r() < .06) orn.push('balcony');
  return { bays: Math.max(1, Math.round(U / (1.62 + r() * .3))), win: w({ t: 5, sash: 3, one: 1.4 }), head: w({ flat: 6, seg: 2 }), orn, top: main && F.peaked ? w({ spout: 4, point: 3, step: 2, bell: 1.4, neck: 1 }) : 'cornice', gf: 'house', dormers: main && U > 4 && r() < .4 ? 1 : 0 };
}

export function buildWalls(b, k, ctx) {
  const { H, roof, surf, mesh, facades } = ctx, st = b.st, hid = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] < 0 || roof.id[o] === k ? -1e3 : roof.h[o]; }, own = (x, y) => { const o = at(x, y); return o < 0 || roof.id[o] !== k ? -1e3 : roof.h[o]; };
  const walls = [], r = rng(hash(b.id) ^ 991);
  for (const f of b.f22) {
    if (f.roof || f.onder) continue; const n = normal(f.rings[0]); if (n[3] < .05 || (b.own && !b.own.keep(f, n, b))) continue;
    const ring = f.rings[0]; if (Math.abs(n[2]) > .3) { mesh.poly(ring, ring.map((p) => [0, p[2] / 3]), st.sideMat, st.side, { seed: st.seed, n }); continue; }
    const hl = Math.hypot(n[0], n[1]), nx = n[0] / hl, ny = n[1] / hl, ux = -ny, uy = nx; let u0 = 1e9, u1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of ring) { const u = p[0] * ux + p[1] * uy; u0 = Math.min(u0, u); u1 = Math.max(u1, u); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    const W = u1 - u0; if (W < .04) continue; const e = ring[0][0] * nx + ring[0][1] * ny, P = (u, d = 0) => [(u0 + u) * ux + (e + d) * nx, (u0 + u) * uy + (e + d) * ny];
    let poly = ring.map((p) => [p[0] * ux + p[1] * uy - u0, p[2]]), blind = !f.edge, cut = -1e3; const onGround = f.edge && z0 < b.ground + .3;
    if (f.edge) { // hidden behind the neighbour?
      let lo = 1e9; const m = lim(Math.ceil(W / 1.5), 2, 8); for (let i = 0; i < m; i++) lo = Math.min(lo, hid(...P(W * (i + .5) / m, .7)));
      if (lo > z0 + .8) for (const [a, c, zt] of inDoorgang(k, W, P)) { const g = Math.min(H(...P((a + c) / 2, .5)), z0) - .5, q = clip(clip(clip(poly, -1, 0, -a), 1, 0, c), 0, 1, zt + .02).map(([u, z]) => [u - a, z < z0 + .06 ? g : z]); if (q.length > 2) walls.push({ W: c - a, P: (u, d = 0) => P(u + a, d), poly: q, n, nx, ny, u0: u0 + a, e, z1: zt, foot: z0, cut: -900, blind: true, above: false, onGround: false, street: false, canal: false, top: () => zt }); } // the side of a passage below the neighbour
      if (lo >= z1 - .35) continue; if (lo > z0 + .8) { cut = lo - .3; blind = true; poly = clip(poly, 0, -1, -cut); if (poly.length < 3) continue; }
    }
    const mid = P(W / 2, 2.2), so = at(mid[0], mid[1]), cls = so < 0 ? 0 : surf[so] & 31, street = cls >= 1 && cls <= 5, canal = cls === S.WATER;
    if (onGround) { const g = Math.min(H(...P(0)), H(...P(W)), H(...P(W / 2)), z0) - .5; poly = poly.map((p) => p[1] < z0 + .06 ? [p[0], g] : p); } else if (cut < -900) { const g = voet(b, f, n, H, P, W, z0); if (g !== null) poly = poly.map((p) => p[1] < z0 + .06 ? [p[0], g] : p); }
    // above a lower building in front, the wall still has its upper-floor windows when it looks out over a street within 26 m
    const foot = f.edge ? cut : z0; let above = false;
    if (foot > -900 && W > 1.8 && z1 - foot > 2.6) { above = f.edge && hid(...P(W / 2, 7)) < cut - 1; for (let d = 2; d < 26 && !above; d++) { const [x, y] = P(W / 2, d); if (hid(x, y) > foot + 1.2) break; const o = at(x, y), c = o < 0 ? 0 : surf[o] & 31; if (c >= 1 && c <= 5) above = true; } }
    const top = (u) => { let t = -1e3; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], c = poly[i]; if (Math.abs(a[0] - c[0]) < 1e-5) { if (Math.abs(a[0] - u) < 1e-5) t = Math.max(t, a[1], c[1]); continue; } if (u >= Math.min(a[0], c[0]) - 1e-6 && u <= Math.max(a[0], c[0]) + 1e-6) t = Math.max(t, a[1] + (c[1] - a[1]) * (u - a[0]) / (c[0] - a[0])); } return t; };
    walls.push({ W, P, poly, n, nx, ny, u0, e, z1, foot, cut, blind, above, onGround, street, canal, top });
  }
  // A house with a front garden or a strip of paving before it has no street at 2.2 m: then the side of its address (b.g.voor) is the front. If its storeys stand over a passage there, the wall above it is the front.
  if (b.g?.nadr && !b.own) { const [vx, vy] = b.g.voor, kant = (w) => !w.blind && w.W > 1.3 && w.nx * vx + w.ny * vy > .8, adres = walls.filter((w) => w.onGround && kant(w)), hang = walls.filter((w) => !w.onGround && w.foot < -900 && kant(w) && Math.min(...w.poly.map((p) => p[1])) < b.ground + 4.5);
    if (!adres.some((w) => w.street || w.canal)) for (const w of adres) w.street = true; if (!adres.length) for (const w of hang) w.street = w.hang = true; }
  const woning = b.area > 9 && b.g && ((b.g.nadr > 0 && !/^(garage|schuur|bijgebouw|parkeer)$/.test(b.g.soort)) || (b.at?.b3_h_dak_50p ?? 0) - b.ground > 6); // the old town has more than a hundred houses of less than 28 m2
  const shade = (z) => Math.min(1, .74 + Math.max(0, z - b.ground) * .09);
  const put = (w, q, layer, col, uv, d = 0) => { if (q.length > 2 && Math.abs(ringArea(q)) > .01) mesh.poly(q.map(([u, z]) => [...w.P(u, d), z]), q.map(uv), layer, col, { seed: st.seed, n: w.n, shade: q.map(([, z]) => shade(z)) }); };
  const wallUV = (m) => m === L.STONE ? ([u, z]) => [u / 2.6, (z - b.ground) / 2.6] : ([u, z]) => [u / 3.2, (z - b.ground) / 2.6];
  // ---- walls in one line on the street or canal form one front
  const front = walls.filter((w) => (w.onGround || w.hang) && !w.blind && w.W > .25 && (w.street || w.canal) && !st.church && (b.area >= 28 || woning)), rest = walls.filter((w) => !front.includes(w)), Fs = [];
  for (const w of front.sort((p, q) => q.W - p.W)) {
    const a = w.P(0), c = w.P(w.W), F = Fs.find((F) => { const v = F.ws[0]; if (v.nx * w.nx + v.ny * w.ny < .985 || v.canal !== w.canal) return false; const off = (p) => Math.abs((p[0] - v.P(0)[0]) * v.nx + (p[1] - v.P(0)[1]) * v.ny); if (Math.max(off(a), off(c)) > .55) return false; const s = (p) => p[0] * -v.ny + p[1] * v.nx - v.u0, x0 = s(a), x1 = s(c); if (x0 > F.x1 + .35 || x1 < F.x0 - .35) return false; F.x0 = Math.min(F.x0, x0); F.x1 = Math.max(F.x1, x1); w.x = x0; return true; });
    if (F) F.ws.push(w); else { w.x = 0; Fs.push({ ws: [w], x0: 0, x1: w.W }); }
  }
  for (const F of Fs) { F.U = F.x1 - F.x0; F.ws.sort((p, q) => p.x - q.x); for (const w of F.ws) w.o = w.x - F.x0; F.w = (u) => F.ws.find((w) => u <= w.o + w.W) ?? F.ws[F.ws.length - 1]; F.top = (u) => { const w = F.w(u); return w.top(lim(u - w.o, .02, w.W - .02)); }; const m = F.w(F.U / 2), e = Math.min(F.top(.25), F.top(F.U - .25)); F.mid = m.P(F.U / 2 - m.o); F.n = m; F.peaked = F.U < 13 && F.top(F.U / 2) - e > 1.2 && F.top(F.U / 2) > Math.max(F.top(F.U * .25), F.top(F.U * .75)) - .1; F.edge = e; }
  // which front is the one in the photo: right street, a width that suits the number of bays, a gable where the photo has one
  const sp = b.spec, bays = sp?.parts ? sp.parts.reduce((a, p) => a + (p.bays ?? 2), 0) : sp?.bays ?? 3, score = (F) => (F.ws[0].street ? 0 : 1.5) + (sp ? Math.abs(Math.log(F.U / (bays * 1.75))) - (GABLE.test(sp.top) && F.peaked ? .5 : 0) : -F.U / 20) - (ctx.streetAt && b.streets?.has(ctx.streetAt(F.mid[0] + F.n.nx * 4, F.mid[1] + F.n.ny * 4)) ? .8 : 0);
  const main = Fs.length ? Fs.reduce((a, F) => score(F) < score(a) ? F : a) : null;
  for (const F of Fs) if (F.U < 1.3) { F.small = true; }
  for (const w of rest) wallRest(w); const same = invent(b, main ?? { U: 6 }, r, true);
  for (const F of Fs) {
    if (F.small) { for (const w of F.ws) put(w, w.poly, st.mat, st.wall, wallUV(st.mat)); continue; }
    const isMain = F === main, inv = isMain ? same : { ...same, bays: Math.max(1, Math.round(F.U / (st.old ? 1.9 : 2.4))), top: F.peaked ? 'point' : same.top === 'parapet' ? 'parapet' : 'cornice', dormers: 0 }, parts = isMain && sp?.parts?.length > 1 ? sp.parts : null;
    const side = sp && !isMain ? { win: (sp.parts?.[0] ?? sp).win, head: (sp.parts?.[0] ?? sp).head, frame: (sp.parts?.[0] ?? sp).frame, trim: (sp.parts?.[0] ?? sp).trim } : null;
    if (parts) { const T = parts.reduce((a, p) => a + (p.w ?? 1), 0); let u = 0; for (const p of parts) { const w = F.U * (p.w ?? 1) / T; drawFront(sub(F, u, u + w), { ...inv, ...clean(sp, 'parts'), ...p }, calm(hex(p.col)) ?? st.wall, WALLS[p.wall] ?? st.mat); u += w; } } else drawFront(F, { ...inv, ...(isMain ? clean(sp) : side) }, st.wall, st.mat);
  }

  function clean(o, ...skip) { return o ? Object.fromEntries(Object.entries(o).filter(([k, v]) => v !== null && v !== undefined && !skip.includes(k))) : {}; }
  function sub(F, a, c) { return { ...F, a, U: c - a, w: (u) => F.w(u + a), top: (u) => F.top(u + a), shift: a, edge: Math.min(F.top(a + .2), F.top(c - .2)), peaked: false }; }
  /** Walls without a drawn front: plain, or one repeating window layer when they look out over a street or yard. */
  function wallRest(w) {
    const uv = wallUV(st.sideMat), base = w.above ? w.foot + .2 : H(...w.P(w.W / 2));
    if (w.onGround && w.cut < -900 && w.W > 1.5) facades.push({ a: w.P(0), b: w.P(w.W), nx: w.nx, ny: w.ny, base, top: w.z1, eave: w.z1, street: w.street, bld: k, blind: true });
    const eave = Math.min(w.top(w.W * .06), w.top(w.W * .5), w.top(w.W * .94)), h = eave - base;
    if (st.church && w.onGround && !w.blind && h > 5 && w.W > 2) { const s0 = base + 1.2, s1 = eave - .8, nb = Math.max(1, Math.round(w.W / st.bay)); put(w, clip(w.poly, 0, 1, s0), st.mat, st.wall, uv); put(w, clip(clip(w.poly, 0, -1, -s0), 0, 1, s1), L.GOTHIC, st.wall, ([u, z]) => [u / w.W * nb, (z - s0) / (s1 - s0)]); put(w, clip(w.poly, 0, -1, -s1), st.mat, st.wall, uv); return; }
    if ((w.blind && !w.above) || (!w.onGround && !w.above) || w.W < 1.4 || h < 2.3 || b.area < 28 || (!w.above && !(st.seed & 3))) return put(w, w.poly, st.sideMat, st.side, uv);
    const yard = !w.above, m = yard ? st.sideMat : st.mat, c = yard ? st.side : st.wall, la = m === L.PLASTER ? (st.old ? L.PLASTER_SASH : L.OFFICE) : st.old ? L.BRICK_SASH : L.BRICK_MODERN, n = Math.max(1, Math.floor((h + .3) / st.sh)), rh = Math.min(st.sh * 1.2, h / n), z = base + n * rh, nb = Math.max(1, Math.round(w.W / (st.bay * 1.25))), blank = m === L.PLASTER ? L.PLASTER : L.BRICK;
    put(w, clip(w.poly, 0, 1, z), la, c, ([u, q]) => [u / w.W * nb, (q - base) / rh]); put(w, clip(w.poly, 0, -1, -z), blank, c, uv);
  }

  /** One front. s: description, col/mat: wall. All positions are u (m along the front), z (m NAP) and d (m in front of the wall). */
  function drawFront(F, s, col, mat) {
    const U = F.U, sh0 = F.shift ?? 0, uv = wallUV(mat), orn = new Set(s.orn ?? []), trim = hex(s.trim) ?? (s.wall === 'plaster' || mat === L.PLASTER ? col.map((v) => lim(v + 8, 0, 232)) : TRIM), frame = hex(s.frame) ?? FRAMES[st.seed % FRAMES.length], street = F.ws[0].street, canal = F.ws[0].canal;
    // furthest point of the front near u, so that nothing drawn on one wall disappears behind the next
    const Q = (u, half = 0) => { const w = F.w(u), at0 = w.P(0); let x = 0; for (const v of F.ws) if (v !== w) for (const t of [0, v.W]) { const p = v.P(t), g = v.o + t - sh0; if (g > u - half - .1 && g < u + half + .1) x = Math.max(x, (p[0] - at0[0]) * w.nx + (p[1] - at0[1]) * w.ny); } return (a, z, d) => [...w.P(a + sh0 - w.o, d + x), z]; };
    const O = { seed: st.seed }, sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const quad = (u0, u1, z0, z1, d, la, c, t = sq) => { const q = Q((u0 + u1) / 2, (u1 - u0) / 2); mesh.poly([q(u0, z0, d), q(u1, z0, d), q(u1, z1, d), q(u0, z1, d)], t, la, c, { ...O, shade: [shade(z0), shade(z0), shade(z1), shade(z1)] }); };
    const bar = (u0, u1, z0, z1, d, c, la = L.PLAIN, ends = false, din = 0) => { const q = Q((u0 + u1) / 2, (u1 - u0) / 2), t = [[0, 0], [(u1 - u0) / 3, 0], [(u1 - u0) / 3, (z1 - z0) / 3], [0, (z1 - z0) / 3]]; mesh.poly([q(u0, z0, d), q(u1, z0, d), q(u1, z1, d), q(u0, z1, d)], t, la, c, O); mesh.poly([q(u0, z1, d), q(u1, z1, d), q(u1, z1, din), q(u0, z1, din)], t, L.PLAIN, c, O); mesh.poly([q(u0, z0, din), q(u1, z0, din), q(u1, z0, d), q(u0, z0, d)], t, L.PLAIN, c, { ...O, shade: .55 }); if (ends) { mesh.poly([q(u1, z0, d), q(u1, z0, din), q(u1, z1, din), q(u1, z1, d)], t, L.PLAIN, c, { ...O, shade: .85 }); mesh.poly([q(u0, z0, din), q(u0, z0, d), q(u0, z1, d), q(u0, z1, din)], t, L.PLAIN, c, { ...O, shade: .85 }); } };
    const arch = (u0, u1, z0, z1, head, g = 0) => { const c = (u0 + u1) / 2, hw = (u1 - u0) / 2, rise = head === 'round' ? hw : head === 'point' ? hw * 1.5 : hw * .3, sp = z1 - rise, p = [[u0 - g, z0 - g], [u1 + g, z0 - g]], N = head === 'point' ? 4 : 6; for (let i = 0; i <= N; i++) { const t = i / N; if (head === 'point') p.push([c + (hw + g) * (1 - t * t * .35 - t * .65), sp + (rise + g) * Math.sin(t * Math.PI / 2)]); else p.push([c + (hw + g) * Math.cos(t * Math.PI), sp + (rise + g) * Math.sin(t * Math.PI)]); } if (head === 'point') for (let i = N - 1; i >= 0; i--) { const t = i / N; p.push([c - (hw + g) * (1 - t * t * .35 - t * .65), sp + (rise + g) * Math.sin(t * Math.PI / 2)]); } return p; };
    const shape = (p, d, la, c, box) => { const q = Q((box[0] + box[1]) / 2, (box[1] - box[0]) / 2); mesh.poly(p.map(([u, z]) => q(u, z, d)), p.map(([u, z]) => [(u - box[0]) / (box[1] - box[0]), (z - box[2]) / (box[3] - box[2])]), la, c, O); };
    /** A window with what belongs to it. */
    const window = (u0, u1, z0, z1, o = {}) => {
      const head = o.head ?? s.head ?? 'flat', la = WIN[o.win ?? s.win] ?? L.WIN_T, w = u1 - u0, fc = la === L.WIN_CROSS || la === L.WIN_LEAD ? trim : frame;
      if (orn.has('surround') && !o.plain) head === 'flat' ? quad(u0 - .15, u1 + .15, z0 - .02, z1 + .17, .045, L.PLAIN, trim) : shape(arch(u0, u1, z0, z1, head, .15), .045, L.PLAIN, trim, [u0, u1, z0, z1]);
      else if (head !== 'flat') shape(arch(u0, u1, z0, z1, head, .07), .045, L.PLAIN, fc, [u0, u1, z0, z1]);
      head === 'flat' ? quad(u0, u1, z0, z1, .09, la, fc) : shape(arch(u0, u1, z0, z1, head), .09, la, fc, [u0, u1, z0, z1]);
      if (la !== L.WIN_CROSS) quad(u0 - .1, u1 + .1, z0 - .11, z0, .14, L.PLAIN, mat === L.PLASTER ? trim : [176, 170, 158]);
      if (orn.has('lintel') && !o.plain && head === 'flat' && !orn.has('surround')) quad(u0 - .12, u1 + .12, z1, z1 + .22, .06, L.PLAIN, trim);
      if (orn.has('ped') && !o.plain) bar(u0 - .22, u1 + .22, z1 + .26, z1 + .38, .2, trim, L.PLAIN, true);
      if (orn.has('shutters') && !o.plain && head === 'flat') { const c = hex(s.shut) ?? DOORS[st.seed % 3], sw = Math.min(w * .5, (bw - w) / 2 - .02); if (sw > .22) { quad(u0 - sw - .02, u0 - .02, z0, z1, .07, L.SHUTTER, c, [[0, 0], [1, 0], [1, 1.5], [0, 1.5]]); quad(u1 + .02, u1 + sw + .02, z0, z1, .07, L.SHUTTER, c, [[0, 0], [1, 0], [1, 1.5], [0, 1.5]]); } }
    };
    // ---- levels
    const base = H(...F.w(U / 2).P(U / 2 + sh0 - F.w(U / 2).o)), gable = GABLE.test(s.top); let nb = lim(Math.round(s.bays ?? U / 1.8), 1, 40); if (U / nb < .85 || U / nb > (s.win === 'band' ? 9 : 4.6)) nb = Math.max(1, Math.round(U / 1.9)); const bw = U / nb;
    const tops = Array.from({ length: nb }, (_, i) => Math.min(F.top((i + .15) * bw), F.top((i + .85) * bw))).sort((p, q) => p - q), eave = F.peaked ? F.edge : tops[Math.floor((nb - 1) / 2)], z1 = Math.max(...F.ws.map((w) => w.z1)), fac = { a: F.w(.01).P(sh0 - F.w(.01).o), b: F.w(U).P(sh0 + U - F.w(U).o), nx: F.n.nx, ny: F.n.ny, base, top: z1, eave, street, bld: k }; facades.push(fac);
    const poort = b.door ? F.ws.flatMap((w) => monden(b, w, H).map(([u0, u1, z]) => [u0 + w.o - sh0, u1 + w.o - sh0, z])) : [], open0 = b.f22.some((f) => f.onder), dicht = (u0, u1, z) => poort.some((p) => u1 > p[0] - .05 && u0 < p[1] + .05 && z < p[2]) || (open0 && [u0, (u0 + u1) / 2, u1].some((u) => { const w = F.w(u); return (w.bodem ??= onderVan(w.poly))(lim(u + sh0 - w.o, .02, w.W - .02)) > z + .15; })); // no window or door in the mouth of a passage
    const wallH = eave - base, plate = gable && !canal && wallH >= 2.4 ? eave - .5 : 1e3;
    for (const w of F.ws) { let q = w.poly; if (F.shift !== undefined) q = clip(clip(q, -1, 0, -(sh0 - w.o)), 1, 0, sh0 + U - w.o); if (q.length > 2 && plate < 900) q = clip(q, 0, 1, plate); if (q.length > 2) put(w, q, mat, col, uv); }
    if (wallH < 2.4) return;
    if (!gable) { let lo = eave; for (let i = 0; i <= 60; i++) lo = Math.min(lo, F.top(U * i / 60)); if (lo < eave - .12 && lo > eave - 3.2) quad(0, U, lo - .1, eave, .03, mat, col, [[0, lo - .1], [U, lo - .1], [U, eave], [0, eave]].map(uv)); } // a straight front hides the notches of the roof
    const shops = street ? ctx.shops.get(facades.length - 1 + ctx.facadeBase) : null, shopLook = /^(shop|shopold|arch)$/.test(s.gf), isShop = !!shops || (shopLook && street), frieze = gable || s.top === 'parapet' ? .1 : .5;
    let n = s.floors ?? Math.max(1, Math.round((wallH - frieze - (isShop ? 3.8 : 3.35)) / 3.05) + 1); const avg = (wallH - frieze) / n; if (avg > 5.4) n = Math.max(1, Math.round(wallH / 4)); else if (avg < 2.35) n = Math.max(1, Math.floor(wallH / 2.6));
    const hs = s.hs?.length === n ? s.hs : Array.from({ length: n }, (_, i) => i ? [1.06, 1, .92, .86, .82][Math.min(4, i - 1)] : isShop ? 1.24 : 1.1), tot = hs.reduce((a, v) => a + v, 0), lv = [base]; for (const h of hs) lv.push(lv[lv.length - 1] + h / tot * (wallH - frieze)); const gh = Math.min(lv[1] - base, 5);
    // ---- upper storeys
    for (let f = 1; f < n; f++) {
      const z = lv[f], sh = lv[f + 1] - z, wide = s.win === 'band' || s.win === 'one', ww = lim((s.ww ?? .58) * bw, .55, wide ? 8 : 2.1), wh = lim((s.wh ?? .64) * sh * (f === n - 1 && n > 2 && !s.hs ? .94 : 1), .7, sh - .45), zs = z + (sh - wh) * .5;
      for (let i = 0; i < nb; i++) { const c = (i + .5) * bw; if (Math.min(F.top(c - ww / 2), F.top(c + ww / 2)) < zs + wh + .05 || dicht(c - ww / 2, c + ww / 2, zs)) continue; window(c - ww / 2, c + ww / 2, zs, zs + wh); }
      if (orn.has('bands')) bar(0, U, z - .1, z + .08, .09, trim);
      if (orn.has('balcony') && f === 1 && street) { const m = nb >> 1, a = nb % 2 ? m * bw : (m - 1) * bw, e = nb % 2 ? (m + 1) * bw : (m + 1) * bw, q = Q((a + e) / 2, (e - a) / 2), z2 = z + .1; bar(a, e, z2 - .16, z2, .75, trim, L.PLAIN, true); const ijzer = [34, 38, 36], punt = [[a + .03, 0], [a + .03, .72], [e - .03, .72], [e - .03, 0]]; // iron railing: two rails, thin uprights every 13 cm, thicker ones at the corners
        for (let i = 0; i < 3; i++) { const [A, B] = [punt[i], punt[i + 1]], lang = Math.hypot(B[0] - A[0], B[1] - A[1]), op = (t) => q(A[0] + (B[0] - A[0]) * t, 0, A[1] + (B[1] - A[1]) * t), vlak = (s, t, h0, h1) => { const P0 = op(s), P1 = op(t); mesh.poly([[P0[0], P0[1], z2 + h0], [P1[0], P1[1], z2 + h0], [P1[0], P1[1], z2 + h1], [P0[0], P0[1], z2 + h1]], sq, L.PLAIN, ijzer, { ...O, two: true }); };
          vlak(0, 1, .08, .12); vlak(0, 1, .95, 1.01); const nst = Math.max(2, Math.round(lang / .13)); for (let k = 0; k <= nst; k++) { const dik = (k % nst ? .011 : .025) / lang, t = k / nst; vlak(Math.max(0, t - dik), Math.min(1, t + dik), k % nst ? .12 : 0, k % nst ? .95 : 1.04); } } }
    }
    // ---- ground floor
    if (F.ws.every((w) => w.hang)) { /* open below: only the storeys above it */ } else if (isShop) {
      const list = shops ?? [{ h: st.seed, col: hex(s.gcol) ?? DOORS[st.seed % DOORS.length] }], w = U / list.length, oldF = s.gf === 'shopold' || (st.old && !shopLook && (st.seed & 7) < 3), zt = base + gh - .12;
      list.forEach((p, i) => {
        const a = i * w + Math.min(.22, w * .05), e = (i + 1) * w - Math.min(.22, w * .05), W = e - a, c = hex(s.gcol) ?? p.col;
        if (s.gf === 'arch') { const m = Math.max(1, Math.round(W / 2.6)), aw = W / m; for (let j = 0; j < m; j++) { const u0 = a + j * aw + .18, u1 = a + (j + 1) * aw - .18, box = [u0, u1, base, zt]; shape(arch(u0, u1, base, zt, 'round', .16), .045, L.PLAIN, trim, box); shape(arch(u0, u1, base, zt, 'round'), .09, j === (p.h % m) && m > 1 ? L.SHOP_DOOR : L.SHOP, c, box); } }
        else { const m = Math.max(1, Math.round(W / (oldF ? 2 : 1.8))), door = m > 1 ? p.h % m : -1, mw = W / m; for (let j = 0; j < m; j++) quad(a + j * mw, a + (j + 1) * mw, base, zt, .06, j === door ? L.SHOP_DOOR : p.cat === 'food' && !/fast_food/.test(p.kind) ? L.CAFE : oldF ? L.SHOP_OLD : L.SHOP, c); quad(a, e, base - .5, base, .06, L.PLAIN, c.map((v) => v * .6)); }
        if (shops) { const m = (a + e) / 2, v = F.w(m), hb = Math.min(w - .3, 6.5) / 2, diep = (x) => { const q = x.P(0); return q[0] * v.nx + q[1] * v.ny; }, voor = Math.max(0, ...F.ws.filter((x) => x.o - sh0 < m + hb && x.o + x.W - sh0 > m - hb).map((x) => diep(x) - diep(v))), pt = v.P(m + sh0 - v.o, voor); ctx.shopFront(p, pt, [-v.ny, v.nx], [v.nx, v.ny], w, base, gh); } // in front of a part of the front that stands a little forward, or it hides the end of the name
      });
      if (st.old && !shops) bar(0, U, zt, zt + .16, .16, trim);
    } else {
      const sh = gh, wh = lim((s.wh ?? .64) * sh * 1.02, .8, sh - .7), ww = lim((s.ww ?? .58) * bw, .55, s.win === 'band' || s.win === 'one' ? 8 : 2.1), zs = base + (sh - wh) * .58, door = !street ? -1 : s.door !== undefined ? lim(s.door, 0, nb - 1) : nb > 1 || U < 2.6 ? st.seed % nb : -1, gate = s.gf === 'gate', dc = hex(s.dcol) ?? DOORS[(st.seed >> 3) % DOORS.length];
      if (street && st.old) quad(0, U, base - .5, base + .42, .035, L.PLAIN, mat === L.PLASTER ? col.map((v) => v * .62) : [92, 88, 84]);
      for (let i = 0; i < nb; i++) { const c = (i + .5) * bw; if (F.top(c) < base + 2.4 || dicht(c - bw * .3, c + bw * .3, base)) continue;
        if (i === door) { const dw = gate ? Math.min(2.8, bw * .94, U * .8) : lim(bw * .7, .9, 1.35), dh = gate ? Math.min(3.2, gh - .3) : Math.min(2.95, gh - .25), g = Math.min(...[c - dw / 2, c + dw / 2].map((u) => { const v = F.w(u); return H(...v.P(u + sh0 - v.o, .3)); }), base), box = [c - dw / 2, c + dw / 2, g, base + dh]; if (gate) { shape(arch(...box, 'round', .16), .05, L.PLAIN, trim, box); shape(arch(...box, 'round'), .1, L.BOARDS, dc, box); } else { if (orn.has('surround') || (st.seed & 32)) quad(box[0] - .16, box[1] + .16, g, box[3] + .2, .05, L.PLAIN, trim); quad(...box, .1, L.DOOR, dc); if (st.old) bar(box[0] - .1, box[1] + .1, g - .3, Math.max(g, base) + .13, .34, [150, 146, 138], L.PLAIN, true); } }
        else window(c - ww / 2, c + ww / 2, zs, Math.min(zs + wh, base + gh - .2)); }
    }
    // ---- edges
    if (orn.has('quoins')) for (const u of [0, U - .34]) quad(u, u + .34, base, eave - frieze, .05, L.STONE, trim, [[0, 0], [.14, 0], [.14, (eave - base) / 2.6], [0, (eave - base) / 2.6]]);
    if (orn.has('pilasters')) for (let i = 0; i <= nb; i += nb > 5 ? 2 : 1) { const u = lim(i * bw - .16, 0, U - .32); bar(u, u + .32, lv[1], eave - frieze, .1, trim, L.PLAIN, true); }
    // ---- top
    if (gable && !canal) drawGable();
    else if (s.top === 'parapet' || !st.old && !sp) { if (tops[0] > eave - .5) bar(0, U, eave - .28, eave + .06, .1, st.old ? trim : st.seed & 1 ? [226, 226, 222] : [70, 74, 78]); }
    else if (U > 1.8 && z1 - tops[0] < 3) { // cornice: frieze board, brackets, projecting gutter
      const zt = eave + .05, c = mat === L.PLASTER ? trim : [228, 225, 216]; quad(0, U, zt - .52, zt - .16, .05, L.PLAIN, c.map((v) => v * .97)); bar(0, U, zt - .18, zt, .36, c, L.PLAIN, true, -.15); quad(0, U, zt - .58, zt - .52, .09, L.PLAIN, c);
      if (orn.has('brackets')) { const m = Math.max(2, Math.round(U / .75)); for (let i = 0; i <= m; i++) { const u = lim(U * i / m - .07, .02, U - .16); quad(u, u + .14, zt - .48, zt - .18, .22, L.PLAIN, c.map((v) => v * .9)); } }
    }
    if (s.dormers && !gable) { const m = Math.min(s.dormers, Math.floor(U / 1.7)); for (let i = 0; i < m; i++) dormer(U * (i + .5) / m); }

    function dormer(u) {
      const w = F.w(u), R = (d) => own(...w.P(u + sh0 - w.o, d)), a = R(-1.1), e = R(-2.1), sl = e - a; if (a < eave - .3 || sl < .3 || sl > 4 || a > eave + 1.9) return; if (R(-.6) > a + .3 || R(-.6) < eave - .6) return;
      const hw = .62, hd = 1.45, z = a + .1, dep = Math.min(4, hd / sl + .4), q = (x, y, d) => [...w.P(u + x + sh0 - w.o, d - 1.0), y], c = [236, 233, 224], s1 = [150, 150, 148];
      mesh.poly([q(-hw, z - .5, 0), q(hw, z - .5, 0), q(hw, z + hd, 0), q(-hw, z + hd, 0)], sq, L.PLAIN, c, O); mesh.poly([q(-hw + .1, z + .1, .05), q(hw - .1, z + .1, .05), q(hw - .1, z + hd - .12, .05), q(-hw + .1, z + hd - .12, .05)], sq, WIN[s.win] === L.WIN_SASH ? L.WIN_SASH : L.WIN_T, frame, O);
      mesh.poly([q(hw, z - .5, 0), q(hw, z - .5, -dep), q(hw, z + hd, -dep), q(hw, z + hd, 0)], sq, L.PLAIN, s1, O); mesh.poly([q(-hw, z - .5, -dep), q(-hw, z - .5, 0), q(-hw, z + hd, 0), q(-hw, z + hd, -dep)], sq, L.PLAIN, s1, O);
      const o = .12, t = z + hd; if (st.seed & 16) { const p = t + .5; mesh.poly([q(-hw - o, t, .1), q(hw + o, t, .1), q(0, p, .1)], [[0, 0], [1, 0], [.5, 1]], L.PLAIN, c, O); mesh.poly([q(hw + o, t, .1), q(hw + o, t, -dep), q(0, p, -dep), q(0, p, .1)], sq, L.SLATE, [104, 106, 112], O); mesh.poly([q(-hw - o, t, -dep), q(-hw - o, t, .1), q(0, p, .1), q(0, p, -dep)], sq, L.SLATE, [104, 106, 112], O); }
      else { mesh.poly([q(-hw - o, t, .14), q(hw + o, t, .14), q(hw + o, t + .14, .14), q(-hw - o, t + .14, .14)], sq, L.PLAIN, c, O); mesh.poly([q(-hw - o, t + .14, .14), q(hw + o, t + .14, .14), q(hw + o, t + .14, -dep), q(-hw - o, t + .14, -dep)], sq, L.PLAIN, [126, 128, 130], O); }
    }
    function drawGable() {
      const zt = eave - .1, apex = F.peaked ? F.top(U / 2) : zt, m = []; for (let i = 3; i < 8; i++) for (const d of [-.3, -.7]) { const w = F.w(U * i / 10), v = ctx.dsm?.(...w.P(U * i / 10 + sh0 - w.o, d)); if (v === v && v !== undefined) m.push(v); } m.sort((p, q) => q - p);
      const top = lim(Math.max(apex + .3, m[2] ?? 0), Math.max(apex + .25, zt + U * .42), Math.max(apex + 1.4, zt + U * 1.05)), hg = top - zt, c = U / 2, right = []; const line = (z) => (z - zt) / Math.max(.1, (F.peaked ? apex : top - .4) - zt); // 0 at the eaves, 1 at the ridge
      if (s.top === 'step') { const n = lim(Math.round(hg / .95), 3, 8); for (let i = 0; i < n; i++) { const z = zt + hg * (i + 1) / n, u = c + Math.max(.5, (U / 2) * (1 - line(zt + hg * i / n))); right.push([i ? u : U, i ? zt + hg * i / n : zt], [i ? u : U, z]); } }
      else if (s.top === 'spout') right.push([U, zt], [c + .5, top - .9], [c + .5, top]);
      else if (s.top === 'neck') { const hw = Math.max(.85, U * .23), zn = top - .55; right.push([U, zt], [U, zt + .25]); for (let i = 1; i <= 4; i++) { const t = i / 4; right.push([U - (U / 2 - hw) * Math.sin(t * Math.PI / 2), zt + .25 + (hg * .55) * (1 - Math.cos(t * Math.PI / 2))]); } right.push([c + hw, zn], [c + hw + .14, zn]); }
      else if (s.top === 'bell') { right.push([U, zt], [U, zt + .2]); for (let i = 1; i <= 7; i++) { const t = i / 8, e = t * t * (3 - 2 * t); right.push([c + U / 2 * (1 - .74 * e), zt + .2 + (hg - .6) * t]); } right.push([c + U * .13, top - .35]); }
      else right.push([U, zt]);
      const pts = [...right, ...(s.top === 'step' || s.top === 'spout' ? [] : [[c, top]]), ...right.map(([u, z]) => [U - u, z]).reverse()]; if (s.top !== 'step') for (const p of pts) p[1] = Math.max(p[1], F.peaked && p[0] > .05 && p[0] < U - .05 ? F.top(p[0]) + .1 : -1e3);
      const q = Q(c, U), low = eave - .5, body = [[0, low], [U, low], ...pts].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > .01), back = -.28; const T = (p) => p.map(uv);
      mesh.poly(body.map(([u, z]) => q(u, z, 0)), T(body), mat, col, { ...O, shade: body.map(([, z]) => shade(z)) }); mesh.poly([...body].reverse().map(([u, z]) => q(u, z, back)), T([...body].reverse()), st.sideMat, st.side, O);
      for (let i = 1; i < body.length; i++) { const a = body[i], e = body[(i + 1) % body.length]; const flat = Math.abs(a[1] - e[1]) < .02, cop = a[0] !== e[0]; mesh.poly([q(...a, cop ? .1 : 0), q(...a, back), q(...e, back), q(...e, cop ? .1 : 0)], sq, L.PLAIN, cop ? trim : col, { ...O, shade: flat ? 1 : .85 }); if (cop && a[0] > e[0] && i > 1) mesh.poly([q(a[0], a[1] - .14, .1), q(...a, .1), q(...e, .1), q(e[0], e[1] - .14, .1)], [[0, 0], [0, 1], [1, 1], [1, 0]], L.PLAIN, trim, O); }
      const rows = s.gwin ?? (hg > 2.6 ? [U > 6 ? 2 : 1] : []); let z = eave + .35; const rh = Math.min(2.7, (hg - .4) / Math.max(1, rows.length)); const cover = (u, h) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], e = pts[i + 1]; if (u <= a[0] + 1e-6 && u >= e[0] - 1e-6 && a[0] - e[0] > 1e-3) return a[1] + (e[1] - a[1]) * (a[0] - u) / (a[0] - e[0]) > h; } return false; };
      for (const c0 of rows) { const cnt = lim(Math.round(c0), 0, 5), g = Math.min(bw, U * .8 / Math.max(1, cnt) * .8), w0 = Math.min(1.05, g * .62), h = Math.min(1.65, rh * .66); for (let i = 0; i < cnt; i++) { const u = c + (i - (cnt - 1) / 2) * g; if (h > .5 && cover(u - w0 / 2, z + h + .15) && cover(u + w0 / 2, z + h + .15)) window(u - w0 / 2, u + w0 / 2, z, z + h, { plain: true }); } z += rh; }
    }
  }
}
