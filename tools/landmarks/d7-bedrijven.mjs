// Business park Maaspoort (1984-2026): halls, units and offices, and the municipal depot along the Titaniumlaan (recycling hall, overgrown shed, workshop).
// Measured: outlines, heights and roofs (3D model; the newest halls: height data), colours of roofs (aerial photo 2025), solar fields and light strips where the photo shows them,
// brightness of most walls (leaning aerial photos), saw-tooth walls of the recycling hall. Street photos of 2025 for the Titaniumlaan, Goudenheuvel and Mangaan sides.
// Invented: place of doors and windows elsewhere, colours of doors. Company names are left out.
import { L, PI, sin, cos, atan2, hypot, min, max, abs, round, floor, normal, plane, wall, flat, los, slab, vlak, shell, balk, strook, glaswand } from './d7-kit.mjs';
const B = (s) => (s.length > 6 ? '' : '0796100000') + s, N0 = [[0, 0], [0, 0], [0, 0], [0, 0]], WIT = [238, 238, 234];
const K = { wit: [226, 228, 226], lg: [196, 200, 200], gr: [158, 160, 158], dg: [96, 100, 104], zw: [74, 76, 80], cr: [218, 210, 192], gn: [52, 124, 84], bl: [64, 98, 150], rood: [168, 58, 50], rd: [126, 82, 70], rz: [146, 82, 66], br: [132, 110, 96], zd: [184, 168, 146], zm: [184, 118, 100] };
const DEUR = [[176, 180, 182], [206, 208, 206], [92, 98, 104], [70, 98, 138], [120, 126, 128], [60, 104, 82]];
const ruit = (M, pl, u, z, w, h, p, c, d = .03) => flat(M, pl, [[u - w / 2, z], [u + w / 2, z], [u + w / 2, z + h], [u - w / 2, z + h]], d, p, c, { uv: 'one', shade: .97 });
const veld = (M, pl, u0, u1, z0, z1, c, d = .02, layer = L.PLAIN) => { if (u1 - u0 > .05 && z1 - z0 > .05) flat(M, pl, [[u0, z0], [u1, z0], [u1, z1], [u0, z1]], d, layer, c, { shade: 1 }); };
const az = (n) => (atan2(n[0], n[1]) * 180 / PI + 360) % 360, dh = (a, b) => abs((a - b + 540) % 360 - 180);
const inR = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > y) !== (R[j][1] > y) && x < (R[j][0] - R[i][0]) * (y - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
/** Light strips and rows of solar panels on every flat roof above 200 m2, along its longest edge. */
function opDak(M, daken, { zon, licht, groot = 200, diep = 1.75, stap = 2.15 }) {
  for (const R of daken) {
    let A = 0, e = [1, 0], l = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length], d = hypot(q[0] - p[0], q[1] - p[1]); A += p[0] * q[1] - q[0] * p[1]; if (d > l) { l = d; e = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; } }); if (abs(A) / 2 < groot) continue;
    const f = [-e[1], e[0]], z = max(...R.map((p) => p[2])), X = (a, c) => [e[0] * a + f[0] * c, e[1] * a + f[1] * c], a = R.map((p) => p[0] * e[0] + p[1] * e[1]), c = R.map((p) => p[0] * f[0] + p[1] * f[1]), a0 = min(...a), a1 = max(...a), c0 = min(...c), c1 = max(...c), in4 = (u, v, hu, hv) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([s, t]) => inR(R, ...X(u + s * hu, v + t * hv))), lp = [];
    if (licht) { const nc = max(1, round((c1 - c0) / 22)), na = max(1, round((a1 - a0) / 24)); for (let i = 0; i < na; i++) for (let j = 0; j < nc; j++) { const u = a0 + (i + .5) * (a1 - a0) / na, v = c0 + (j + .5) * (c1 - c0) / nc; if (!in4(u, v, 6.4, 2)) continue; lp.push([u, v]); const p = X(u, v); M.box(p[0], p[1], z, 5, .9, .45, L.PLAIN, [226, 229, 226], { rot: atan2(e[1], e[0]) }); } }
    if (zon) for (let v = c0 + 2.6; v < c1 - 2.4; v += stap) { let s = null; for (let u = a0 + 1.5; u <= a1 + 2; u += 1.65) { const ok = u < a1 - 1 && in4(u, v, 1.6, diep / 2 + .4) && !lp.some((q) => abs(q[0] - u) < 6.6 && abs(q[1] - v) < 1 + diep / 2 + .3); if (ok) s ??= u - .8; else if (s !== null) { const t = u - .85; if (t - s > 3) { const P = [[s, -1], [t, -1], [t, 1], [s, 1]].map(([w, k]) => [...X(w, v + k * diep / 2), z + (k < 0 ? .16 : .42)]); los(M, P, N0, L.PLAIN, [44, 53, 72]); } s = null; } } }
  }
}
const deur = (M, pl, u, g, w, h, col) => { veld(M, pl, u - w / 2 - .12, u + w / 2 + .12, g - .1, g + h + .14, [70, 72, 74], .03); flat(M, pl, [[u - w / 2, g - .05], [u + w / 2, g - .05], [u + w / 2, g + h], [u - w / 2, g + h]], .06, L.SHUTTER, col, { shade: .98 }); };
function bedrijf(o) {
  const nr = +o.id.slice(-5), k = K[o.m], metaal = o.t === 'h' && !/rd|br|zd/.test(o.m), laag = metaal ? L.BOARDS : o.steen ? L.BRICK : o.lint ? L.PLASTER : /wit|cr|lg/.test(o.m) && o.t !== 'h' ? L.PLASTER : L.BRICK, rk = K[o.rand] ?? (metaal ? [120, 126, 130] : [206, 206, 200]);
  return (M, api) => {
    let ingangen = 0; const { b, far } = api, daken = [], wand = (pl, i) => {
      const W = i.W, g = i.g, hoog = i.top - g, front = dh(az(i.n), o.az) < 40, z0 = i.ground ? g : i.cut; if (far || W < .3) return; if (i.top - i.cut > .6) slab(M, pl, -.05, W + .05, i.top - (metaal ? .35 : .28), i.top + .12, .07, rk, L.PLAIN, { nobot: true }); if (hoog < 2.7 || W < 2.4 || i.cut > g + 1.6 && i.ground) return;
      if (!i.ground) { if (o.t !== 'h' && i.top - i.cut > 2.6 && W > 4) for (let j = 0, n = round(W / 4.5) || 1; j < n; j++) ruit(M, pl, (j + .5) * W / n, i.top - 2.2, 1.7, 1.3, L.R_TWEE, WIT); return; }
      const lagen = max(1, min(5, floor((hoog - .35) / 3))), dok = o.dok?.some((d) => dh(az(i.n), d) < 40);
      if (o.t === 'h') {
        if (o.band && dh(az(i.n), 243) < 50) veld(M, pl, 0, W, g + .3, g + hoog * .5, K[o.band], .025, L.BOARDS); veld(M, pl, 0, W, g - .3, g + .45, [128, 124, 118], .035); let u = .6;
        if (front && W > 6) { const U = min(W - 1.2, o.kw ?? max(9, min(26, W * .42))), s = min(lagen, 3); veld(M, pl, u, u + U, g - .2, g + min(hoog - .4, s * 3.1 + .35), K[o.kk ?? 'br'], .05, /br|zd|rd/.test(o.kk ?? 'br') ? L.BRICK : L.PLASTER); for (let q = 0; q < s; q++) if (g + q * 3.1 + 2.7 < i.top) strook(M, pl, u + (q ? .5 : min(4.4, U * .3)), u + U - .5, g + q * 3.1 + .95, g + q * 3.1 + 2.5, { p: 1.6, d: .08, post: [214, 216, 214] }); const du = u + min(2.3, U * .16); glaswand(M, pl, du - 1.3, du + 1.3, [g + .02, g + 2.2, g + 2.75], { p: 1.3, d: .08 }); slab(M, pl, du - 1.9, du + 1.9, g + 2.85, g + 3.05, 1.5, [206, 208, 206]); u += U + 1.5; }
        const rest = W - u; if (rest < 5) return; if (dok) { const n = floor(rest / 4.6); for (let j = 0; j < min(n, 26); j++) { const c = u + (j + .5) * rest / n; veld(M, pl, c - 1.75, c + 1.75, g + .1, g + 4.5, [44, 46, 48], .12); flat(M, pl, [[c - 1.3, g + 1.1], [c + 1.3, g + 1.1], [c + 1.3, g + 3.9], [c - 1.3, g + 3.9]], .14, L.SHUTTER, [222, 224, 222], { shade: .98 }); } return; }
        const n = max(1, round(rest / 15)), dhg = hoog > 6 ? 4.3 : 3.5; for (let j = 0; j < n; j++) { const c = u + (j + .5) * rest / n; if ((nr + j) % 3 !== 2) deur(M, pl, c, g, min(4, rest / n - 1), min(dhg, hoog - .8), DEUR[(nr >> 2) % 6]); if ((nr + j) % 2 && rest / n > 8) ruit(M, pl, c + 3.4, g + .02, 1, 2.15, L.D_STRAK, DEUR[(nr >> 1) % 6]); } if (hoog > 7 && rest > 20 && nr % 2) strook(M, pl, u + 1, W - 1, i.top - 1.9, i.top - 1, { p: 3, post: [190, 194, 194], glas: [170, 182, 188] });
      } else if (o.t === 'k' && o.lint) { // black panels with a band of windows on every floor (seen on a street photo)
        const m = W / 2; for (let q = 0; q < lagen; q++) { const z = g + q * 3.15 + .85; if (z + 1.7 > i.top) break; strook(M, pl, .35, W - .35, z, z + 1.6, { p: 1.7, d: .04, post: [150, 154, 156], glas: [118, 136, 148] }); } if (front && W > 9) { veld(M, pl, m - 1.6, m + 1.6, g, g + 2.9, k, .09, laag); glaswand(M, pl, m - 1.4, m + 1.4, [g + .02, g + 2.2, g + 2.75], { p: 1.4, d: .1 }); slab(M, pl, m - 1.9, m + 1.9, g + 2.85, g + 3.02, 1.3, [206, 208, 206]); }
      } else if (o.t === 'k') { for (let q = 0; q < lagen; q++) { const z = g + q * 3.15 + .85; if (z + 1.7 > i.top) break; const n = max(1, round((W - .6) / (front ? 3.4 : 4.6))); for (let j = 0; j < n; j++) { const c = .3 + (j + .5) * (W - .6) / n; if (!q && front && j === n >> 1 && !(o.vk && ingangen++)) { glaswand(M, pl, c - 1.4, c + 1.4, [g + .02, g + 2.2, g + 2.75], { p: 1.4, d: .05 }); slab(M, pl, c - 1.9, c + 1.9, g + 2.85, g + 3.02, 1.3, [206, 208, 206]); } else ruit(M, pl, c, z, ...(o.vk ? [1.7, 1.7, L.R_TWEE, [54, 58, 62]] : [2.4, 1.45, L.R_BREED, WIT])); } } } else if (o.t === 'p') { // long office at the roundabout: brick piers with dark bands between them, light parts between the wings
        if (W < 8) { if (W > 1.2) for (let q = 0; q < lagen; q++) strook(M, pl, .12, W - .12, g + q * 3.3 + .85, g + q * 3.3 + 2.6, { p: 1.5, d: .02, post: [226, 226, 222], glas: [104, 116, 126] }); return; } const n = round(W / 3.7); for (let q = 0; q < lagen; q++) { const z = g + q * 3.3 + .5; if (z + 2.4 > i.top) break; strook(M, pl, .3, W - .3, z + .35, z + 2.1, { p: 1.85, d: .02, post: [226, 226, 222], glas: [104, 116, 126] }); veld(M, pl, .3, W - .3, z + 2.1, z + 2.5, [150, 92, 78], .025); } for (let j = 0; j <= n; j++) slab(M, pl, max(0, j * W / n - .42), min(W, j * W / n + .42), g - .2, i.top - .9, .14, k, L.BRICK, { nobot: true }); veld(M, pl, 0, W, i.top - .9, i.top - .3, [214, 212, 204], .1); if (front) { glaswand(M, pl, W / 2 - 2, W / 2 + 2, [g + .02, g + 2.4, g + 3], { p: 1.4, d: .18 }); slab(M, pl, W / 2 - 2.6, W / 2 + 2.6, g + 3.1, g + 3.3, 1.8, [214, 212, 204]); }
      } else if (o.t === 'z') { // new red brick units: tall dark openings in a regular rhythm
        const n = max(1, round(W / 5.2)), q = W / n; for (let j = 0; j < n; j++) { const c = (j + .5) * q, hd = min(4.6, hoog - 1.6); veld(M, pl, c - q / 2 + .55, c + q / 2 - .55, g - .05, g + hd, [44, 46, 50], .02); if ((j + nr) % 3) flat(M, pl, [[c - q / 2 + .75, g], [c + q / 2 - .75, g], [c + q / 2 - .75, g + hd - .15], [c - q / 2 + .75, g + hd - .15]], .035, L.SHUTTER, [66, 68, 72], { shade: .98 }); else glaswand(M, pl, c - q / 2 + .7, c + q / 2 - .7, [g + .02, g + 2.4, g + hd - .1], { p: 1.3, d: .035 }); if (hoog > 8) ruit(M, pl, c, g + hd + 1, q - 1.6, min(1.7, hoog - hd - 1.7), L.WIN_ONE, [92, 104, 114], .03); }
      } else { // small units: office window, door and roller door per bay
        const n = max(1, round(W / (front ? 9 : 12))), q = W / n; for (let j = 0; j < n; j++) { const c = (j + .5) * q, dc = o.deur ? K[o.deur] : DEUR[(nr + (j >> 1)) % 6]; if (front || (nr + j) % 3 === 0) { if (q > 6) deur(M, pl, c + q * .2, g, 3, min(3.3, hoog - .7), dc); ruit(M, pl, c - q * .1, g + .02, .98, 2.12, L.D_GLAS, dc); if (q > 7) ruit(M, pl, c - q * .32, g + .85, 2, 1.45, L.R_BREED, WIT); } else ruit(M, pl, c, g + 1, 2.2, 1.35, L.R_BREED, WIT); for (let s = 1; s < min(lagen, 3); s++) { const m = max(1, round(q / 3.4)); if (g + s * 3.1 + 2.4 < i.top) for (let t = 0; t < m; t++) ruit(M, pl, c - q / 2 + (t + .5) * q / m, g + s * 3.1 + .85, 1.7, 1.35, L.R_TWEE, WIT); } }
      }
    };
    const heeft = b.f22?.some((f) => f.roof); if (heeft) { shell(M, api, { walls: () => [laag, k, false, wand], roofs: (n, f) => { if (n[2] > .97 && !far) daken.push(f.rings[0]); return [L.FLATROOF, o.dak]; } }); }
    else { const R0 = (Array.isArray(b.foot[0][0]) ? b.foot[0] : b.foot).map((p) => [p[0], p[1]]), S = R0.reduce((s, p, i) => { const q = R0[(i + 1) % R0.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), R = S < 0 ? R0.reverse() : R0, H = o.h || 9, top = b.ground + H; R.forEach((a, j) => { const c = R[(j + 1) % R.length]; if (hypot(c[0] - a[0], c[1] - a[1]) < .05) return; const g = min(api.H(...a), api.H(...c)), pl = wall(M, a, c, g - .5, top, { layer: laag, col: k, g, far }); wand(pl, { W: pl.W, g, top, cut: g, low: g, ground: true, n: pl.n, edge: true }); }); vlak(M, [R], top, L.FLATROOF, o.dak, { uv: (q) => [(q[0] - R[0][0]) / 3, (q[1] - R[0][1]) / 3] }); daken.push(R.map((p) => [...p, top])); }
    if (!far) opDak(M, daken, o);
  };
}
// ---- the municipal depot: one red-brown base under three different buildings
const VOET = [114, 74, 64], base = (M, pl, z0, z1) => { veld(M, pl, 0, pl.W, z0, z1, VOET, .03, L.CONCRETE); };
/** Recycling hall: metal cladding folded like a harmonica above the base; on the long sides 16 bays of a saw-tooth in plan. */
function recycling(M, api) {
  const { far, b } = api, g = b.ground, R = [[-1289.4, 3510.6], [-1231.3, 3395.6], [-1217.4, 3402.7], [-1227.4, 3421.5], [-1199.8, 3435.4], [-1248.3, 3531.3]], top = g + 13.7, zb = g + 3.3, KL = [116, 114, 108], daken = [R.map((p) => [...p, g + 13.6])];
  vlak(M, [R], g + 13.55, L.FLATROOF, [126, 134, 138], { uv: (q) => [(q[0] + 1240) / 3, (q[1] - 3460) / 3] });
  R.forEach((a, i) => { const c = R[(i + 1) % 6], pl = wall(M, a, c, g - .5, zb, { layer: L.CONCRETE, col: VOET, g, far }), W = pl.W, uv = (u0, u1, z0, z1) => [[z0 / 2, u0 / 2], [z0 / 2, u1 / 2], [z1 / 2, u1 / 2], [z1 / 2, u0 / 2]].map((q) => [q[0] % 60, q[1]]);
    if (i === 0 || i === 4) { const n = far ? 1 : 16, w = W / n; for (let k = 0; k < n; k++) { const u = k * w, d0 = far ? .8 : .15, d1 = far ? .8 : 2.1, [p, q] = i === 0 ? [d0, d1] : [d1, d0]; const V = [pl.P(u, zb, .1), pl.P(u + w, zb, .1), pl.P(u + w, top, q), pl.P(u, top, p)], T = uv(u, u + w, 0, 10.4), licht = KL.map((v) => v + 16); for (const [t, kl] of i === 0 ? [[[0, 1, 2], KL], [[0, 2, 3], licht]] : [[[0, 1, 3], licht], [[1, 2, 3], KL]]) M.poly(t.map((k) => V[k]), t.map((k) => T[k]), L.BOARDS, kl); if (far) continue; const e = i === 0 ? u + w : u, s = [pl.P(e, zb, .1), pl.P(e, top, .15), pl.P(e, top, 2.1)]; M.poly(i === 0 ? s : [s[0], s[2], s[1]], [[0, 0], [5, 0], [5, 1]], L.BOARDS, KL.map((v) => v - 14)); los(M, [pl.P(u, top, p), pl.P(u + w, top, q), pl.P(u + w, top, -.3), pl.P(u, top, -.3)], N0, L.PLAIN, [168, 168, 162]); } }
    else { los(M, [pl.P(0, zb, .1), pl.P(W, zb, .1), pl.P(W, top, i === 5 ? -1.6 : .1), pl.P(0, top, i === 5 ? -1.6 : .1)], uv(0, W, 0, 10.4), L.BOARDS, KL); if (far) return; if (i === 5) for (const u of [6, 13, 33]) deur(M, pl, u, g, u > 30 ? 4 : 1.1, u > 30 ? 3.1 : 2.2, [104, 70, 60]); if (i === 1 || i === 3) for (let u = 4; u < W - 3; u += 5.5) deur(M, pl, u, g, 4.4, 3.2, [98, 102, 104]); }
    if (!far && i === 4) for (let k = 1; k < 16; k += 2) deur(M, pl, (k + .5) * W / 16, g, 4.6, 3.2, [98, 102, 104]); });
  if (!far) opDak(M, daken, { zon: true, stap: 2.6 });
}
/** Overgrown shed: base, green wall on a frame, two rows of windows at the north end. */
function groen(M, api) {
  const { far, b } = api, g = b.ground, daken = [], GR = [70, 86, 50];
  shell(M, api, { walls: () => [L.CONCRETE, VOET, false, (pl, i) => { if (!i.ground || i.W < 1) return; const straat = dh(az(i.n), 243) < 40, W = i.W, t = i.top + (straat ? 1 : .1); if (straat || dh(az(i.n), 333) < 40) { const n = far ? 1 : max(1, round(W / 9)); for (let k = 0; k < n; k++) veld(M, pl, k * W / n, (k + 1) * W / n, g + 2.7, t - (far ? 0 : (k * 7 % 5) * .13), GR.map((v, q) => v + (k * 13 % 5 - 2) * (q === 2 ? 3 : 6)), .22 + (k % 3) * .07, L.PLANTS); if (far) return; for (let u = .5; u < W; u += 4) balk(M, pl.P(u, i.top - .6, .1), pl.P(u, i.top + 1.3, .1), .07, .07, [120, 122, 122]); if (straat && i.y > 3695) for (let k = 0; k < min(7, floor((W - 2) / 4.4)); k++) { ruit(M, pl, 4 + k * 4.4, g + 4.6, 2.5, 1.25, L.R_BREED, WIT, .48); ruit(M, pl, 4 + k * 4.4, g + 1.1, 2.5, 1.2, L.R_BREED, WIT, .06); } } else { veld(M, pl, 0, W, g + 2.7, i.top, [176, 178, 172], .04, L.BOARDS); if (!far) for (let k = 0, n = max(1, floor(W / 6)); k < n; k++) deur(M, pl, (k + .5) * W / n, g, 4, 3.8, [104, 108, 110]); } }], roofs: (n, f) => { if (n[2] > .97 && !far) daken.push(f.rings[0]); return [L.FLATROOF, [172, 172, 162]]; } });
  if (!far) opDak(M, daken.filter((R) => max(...R.map((p) => p[1])) < 3690 && min(...R.map((p) => p[1])) > 3600 || max(...R.map((p) => p[1])) > 3700), { zon: true, stap: 3 });
}
/** Workshop and office at the crossing: glass ground floor, closed red-brown panels above, the edge slopes down along the road. */
function werkplaats(M, api) {
  const { far } = api, daken = []; shell(M, api, { walls: () => [L.CONCRETE, VOET, false, (pl, i) => { if (far || !i.ground || i.W < 2) return; const { W, g } = i, open = dh(az(i.n), 63) < 40; if (open) for (let k = 0, n = max(1, floor(W / 5.5)); k < n; k++) deur(M, pl, (k + .5) * W / n, g, 4.2, 4, [70, 72, 76]); else { strook(M, pl, .3, W - .3, g + .1, g + 2.7, { p: 1.5, d: .03, post: [60, 62, 66], glas: [96, 112, 120] }); slab(M, pl, -.02, W + .02, g + 2.75, i.top + .3, .35, VOET, L.CONCRETE); } }], roofs: (n, f) => { if (n[2] > .97 && !far) daken.push(f.rings[0]); return [L.FLATROOF, [128, 132, 130]]; } });
  if (!far) opDak(M, daken.filter((R) => max(...R.map((p) => p[1])) < 3905), { zon: true, stap: 2.4 });
}
const TABEL = `
209670 h lg 243 93,102,98 0 zon dok=153,333 kw=60 kk=gr
258812 h lg 63 214,214,202 0 licht
273176 h wit 63 88,92,83 0 licht band=gn kw=98
252949 h lg 333 201,200,187 0 dok=63 kk=zd
209526 h wit 333 72,83,81 0 zon dok=153,243
232637 h lg 153 218,219,209 0 dok=63 licht kk=lg
279185 h lg 63 191,192,181 0
223240 h wit 63 75,81,75 0 licht kw=30 kk=wit
240588 h dg 243 76,85,81 0 kk=dg kw=40
253440 h lg 63 81,94,94 0 zon kk=zd
260899 h wit 63 73,85,84 0 zon dok=243 kk=br
0796100001038958 h lg 333 159,163,156 0 kk=dg
278171 h gr 63 99,106,99 14.9 zon kk=zd
272375 h lg 243 117,127,126 0 zon licht kk=br
233132 u lg 63 93,100,95 0 licht
222622 h cr 333 83,85,79 7.9 kk=cr kw=50
269392 h wit 63 110,117,108 0 zon licht kw=40 kk=dg
0796100001048782 z rz 63 87,88,74 0
222756 h lg 153 237,237,230 7.4 zon kk=lg kw=36 rand=rood
0796100001041328 z rz 63 155,160,153 9.8
0796100001031654 z rz 63 216,216,207 9.7
0796100001041436 h wit 63 220,223,218 0
238125 z zw 63 79,89,84 0
0796100001042798 h gr 63 172,175,167 0 kk=zw
232986 h wit 63 68,73,70 0 licht kk=br
270967 u cr 243 88,92,85 0
232987 h wit 333 68,74,70 0 licht kk=br
228533 k br 153 77,80,73 10.3
203900 h lg 63 96,102,96 7.2 kk=lg rand=bl licht
242183 k rd 153 87,96,90 0 zon licht
243083 k cr 63 83,87,80 0
232293 k wit 153 88,96,90 0 zon licht steen vk
211657 u lg 333 80,91,88 6.9 zon
203899 u zd 63 220,220,208 0
204147 u lg 333 98,106,101 7.8
203698 u zd 153 128,130,116 7.9
263295 u gr 333 83,88,82 0
259573 u lg 63 188,189,175 6.1
252394 u zd 243 101,105,95 7.3
270795 u lg 63 94,101,96 0 licht
262859 u zd 243 188,187,172 8.9
212903 k lg 243 109,112,99 0
242328 u cr 63 250,250,250 7.8
262851 p zm 117 124,127,113 17.9
210163 p zm 63 107,111,104 0
213458 h wit 63 111,119,110 8.7 zon
203387 u lg 333 86,94,87 6.6
0796100001045702 h lg 63 131,139,134 0 zon kk=zw
203389 u lg 63 95,102,96 0 licht
232636 u cr 153 144,147,138 0
238641 z rz 243 78,81,75 8.1
203218 k zw 333 129,130,116 12.6 lint
268479 z rz 63 74,77,71 8.1
223666 k cr 243 86,88,80 6.9
203696 u zd 243 79,82,76 0
232638 u lg 63 95,102,96 0 licht
272689 u lg 63 94,101,95 0 licht
203699 u lg 153 94,101,95 0 licht
263296 u lg 63 88,98,92 0
261059 u lg 333 129,135,123 8.1
223653 k cr 63 77,82,75 0
272205 u gr 243 86,89,82 5.8
272206 u zw 333 92,99,93 7.9 deur=gn
242515 u lg 63 96,103,97 8.3 licht
262860 k gr 243 90,94,85 6.4
203390 u lg 243 179,184,176 7
232438 u br 63 86,88,80 0
252629 u br 243 149,153,141 7.1
252275 u lg 243 95,97,90 6.1
221528 u zd 243 247,248,245 6.7
212902 k lg 243 76,82,74 6.1
203388 u lg 63 94,100,94 0 licht
232984 p zm 117 159,159,153 16.9
232985 p zm 117 181,192,189 0
252545 k zd 63 115,118,104 0
239594 u lg 63 129,131,117 0
273177 u gr 243 83,86,79 0
262504 u lg 153 202,205,198 6.1 licht
272687 u lg 153 193,195,187 4.3
233005 u cr 243 82,86,79 6.5
0796100001035952 u zd 63 164,163,154 5.3
265303 k gr 333 66,71,69 0
213470 u lg 63 77,82,76 5.4
257984 u zd 333 89,92,85 8.7
252950 u zd 243 89,92,85 8.8
242329 u lg 243 86,89,82 6.5
242327 u lg 152 238,238,231 7.1
279444 u zd 243 106,121,116 9.7
`;
const lijst = TABEL.trim().split('\n').filter(Boolean).map((r) => { const [id, t, m, a, d, h, ...x] = r.split(' '), o = { id, t, m, az: +a, dak: d.split(',').map(Number), h: +h }; for (const e of x) { const [k, v] = e.split('='); o[k] = v === undefined ? true : k === 'dok' ? v.split(',').map(Number) : k === 'kw' ? +v : v; } return o; });
const NAAM = { 262851: ['Larenweg 72-90', 'kantoor'] };
export default [
  { id: 'd7-recycling', naam: 'Afvalstoffendienst', soort: 'gebouw', bag: B('437717'), build: recycling }, { id: 'd7-stadswerf-groen', bag: B('219116'), build: groen }, { id: 'd7-stadswerf', bag: B('277905'), build: werkplaats },
  ...lijst.map((o) => ({ id: 'd7-bp-' + o.id.slice(-6), ...(NAAM[o.id] && { naam: NAAM[o.id][0], soort: NAAM[o.id][1] }), bag: B(o.id), build: bedrijf(o) })),
];
