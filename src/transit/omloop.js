// Which vehicle drives which trip after which. The open timetable does not tell (no block numbers), so this is an ASSUMPTION: at the end of a line the bus or train that came in first leaves first, on the same line if it can.
// It decides only what stands and moves at the end of a line; times and places of the trips stay those of the timetable.
//   r.vorige / r.volgende   the trip of the same vehicle before / after r          r.wagen   the same text for all trips of one vehicle on that day
//   extra trips {keer: true} are the moves at the bus station: from bay A (getting off) round the station to the bay where the bus leaves, if need be by a waiting place; or from and to the depot, out of sight.
// Lazy: here only who follows whom; the exact seconds come from grens() in dienst.js when somebody looks at the vehicle.
const A = '4287712', CS = 'stoparea:656442', UIT = 35, KORT = 12, AAN = 40, TIJD = 15, RIT = 1.1, VER = 260; // s: UIT = to get off, KORT = when there is little time, AAN = the latest moment in the minute of arrival that a bus comes in, TIJD = in the bay before it leaves; RIT = how much slower than possible a bus moves about the station; VER = m from the station where a bus from the depot appears
const minuten = (F, k) => { let m = 0; for (let i = 0; i <= 2 * k; i++) m += F[i]; return m; };

function koppel(a, b) { a.volgende = b; b.vorige = a; b.wagen = a.wagen; if (a.type) b.type = a.type; }
/** Plan of a move: path pieces with a pause after each: pauze[i] = the least moment (s after the start) to leave again. */
function verplaats(D, legs, pauze = []) { const n = legs.length + 1, P = { A: [0], D: [0], R: legs.map((k) => D._rij(k)), legs, n, w0: 0, keer: true, S: [0] }; legs.forEach((k, i) => { const T = P.D[i] + P.R[i].T * RIT; P.A.push(T); P.D.push(i < legs.length - 1 ? Math.max(T, pauze[i] ?? 0) : T); P.S.push(P.S[i] + D.pad(k).len); }); return P; }

export function omloop(D, d) {
  const H = D.meta.haltes, stad = D.meta.stad, palen = new Map(), sporen = new Map(), cs = { aan: [], af: [], baai: new Map() }, extra = [], bij = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
  for (const r of d.ritten) {
    const a = D.pat[D.tP[r.i]], l = D.lijnen[a.line], F = D.prof[D.tF[r.i]], n = a.w1 - a.w0; r.wagen = r.id; const begin = a.w0 === 0 && a.stops[0] < stad, eind = a.w1 === a.n - 1 && a.stops[a.n - 1] < stad;
    if (l.kind === 'trein') { for (let k = 0; k <= n; k++) { const h = H[a.stops[a.w0 + k]]; if (h.n !== "'s-Hertogenbosch") continue; const aan = r.t0 + minuten(F, k) * 60; bij(sporen, parseInt(h.p, 10), { r, p: h.p, aan, weg: aan + F[2 * k + 1] * 60, begin: begin && k === 0, eind: eind && k === n }); } continue; }
    for (let k = 0; k <= n; k++) { const h = H[a.stops[a.w0 + k]]; if (h.g !== CS) continue; const t = r.t0 + minuten(F, k) * 60, e = { r, h, t, weg: t + F[2 * k + 1] * 60, lijn: l.nr }; if (k === n && eind) cs.aan.push(e); else { if (k === 0 && begin) cs.af.push(e); else e.door = true; bij(cs.baai, h.id, e); } }
    const paal = (h) => `${h.x},${h.z},${l.nr}`; if (begin) { const h = H[a.stops[0]]; if (h.g !== CS) bij(palen, paal(h), { r, t: r.t0, af: true }); } if (eind) { const h = H[a.stops[a.n - 1]]; if (h.g !== CS) bij(palen, paal(h), { r, t: r.t0 + minuten(F, n) * 60 }); }
  }
  // ---- trains: a train that ends here leaves again from the same track, if no other train needs that track in between
  const raakt = (x, y) => !/[ab]/.test(x.p) || !/[ab]/.test(y.p) || x.p === y.p;
  for (const l of sporen.values()) { l.sort((x, y) => x.aan - y.aan || x.weg - y.weg); l.forEach((e, i) => { if (e.eind) { const f = l.slice(i + 1).find((q) => raakt(e, q)); if (f?.begin && !f.r.vorige && f.weg >= e.aan + 180 && f.weg - e.aan < 7200) { e.r.type = D.soort(e.r); koppel(e.r, f.r); f.r.s0 = e.aan; e.r.t1 = f.weg; } else { e.r.tot = Math.min(e.aan + 480, (f?.aan ?? 1e18) - 100); e.r.t1 = Math.max(e.r.t1, e.r.tot); } } }); l.forEach((f, i) => { if (f.begin && !f.r.vorige) { const e = l.slice(0, i).findLast((q) => raakt(f, q)); f.r.van = Math.max(f.weg - 720, (e?.weg ?? 0) + 150); f.r.s0 = f.r.van; } }); }
  // ---- buses at the other termini: first in, first out at the same pole
  for (const l of palen.values()) { l.sort((x, y) => x.t - y.t || (x.af ? 1 : -1)); const wacht = []; for (const e of l) { if (!e.af) { wacht.push(e); continue; } while (wacht.length && e.t - wacht[0].t > 3600) wacht.shift(); if (wacht.length && e.t - wacht[0].t >= 60) { const a = wacht.shift(); koppel(a.r, e.r); e.r.s0 = a.t; a.r.t1 = Math.max(a.r.t1, a.t + 120); } } }
  // ---- the bus station
  const T = (x, y) => { const k = D.keer[`${x}>${y}`]; return k === undefined ? NaN : D._rij(k).T * RIT; }, soort = (e) => e.soort ??= D.soort(e.r); cs.aan.sort((x, y) => x.t - y.t); cs.af.sort((x, y) => x.t - y.t); for (const l of cs.baai.values()) l.sort((x, y) => x.weg - y.weg);
  if (!cs.af.length || !(T(A, '4287720') > 0)) return extra; let j0 = 0; const bezet = { W1: -1e18, W2: -1e18 }, inBaai = new Map();
  for (const f of cs.af) {
    while (j0 < cs.aan.length && f.t - cs.aan[j0].t > 2700) j0++;
    // the bus that came in: the same line first, else the same kind of bus; it needs AAN + KORT s to stop and let the people off, the ride to the bay, and must stand there OP TIJD before it leaves
    const Y = f.h.id, B = cs.baai.get(Y), voor = B[B.indexOf(f) - 1], nr = f.r, naarY = T(A, Y), vrij = Math.min(voor ? voor.weg + 25 : -1e18, f.t - TIJD), kan = (q) => !q.r.volgende && q.h.id === A && soort(q) === soort(f) && q.t + AAN + KORT + naarY <= f.t - TIJD;
    let e = null, in0 = f.t - 150; for (let j = j0; j < cs.aan.length && cs.aan[j].t < f.t; j++) { const q = cs.aan[j]; if (!kan(q)) continue; if (q.lijn === f.lijn) { e = q; break; } if (!e && f.t - q.t < 1500) e = q; }
    const maak = (o) => { const k = { i: nr.i, D: nr.D, id: `${nr.id}k`, keer: true, wagen: nr.id, volgende: nr, plan: null, max: 0, ...o }; nr.vorige = k; extra.push(k); return k; };
    if (e) {
      const uit = Math.max(KORT, Math.min(UIT, f.t - TIJD - naarY - e.t - AAN)), klaar = e.t + AAN + uit, w = klaar + naarY >= vrij - 40 ? null : ['W2', 'W1'].find((q) => T(q, Y) > 0 && bezet[q] < klaar + T(A, q) - 5 && vrij - T(q, Y) * .8 > klaar + T(A, q)); let k = null;
      if (klaar + naarY >= vrij - 40) { const extraUit = Math.max(0, vrij - klaar - naarY); k = maak({ s0: e.t, t1: klaar + extraUit + naarY + 80 }); k.maak = () => { k.plan = verplaats(D, [D.keer[`${A}>${Y}`]]); k.t0 = D.grens(e.r).tot; }; e.r.uit = uit + extraUit; in0 = klaar + extraUit + naarY; }
      else if (w) { const weg = vrij - T(w, Y) * .8; bezet[w] = weg + 8; k = maak({ s0: e.t, t1: weg + T(w, Y) + 80 }); k.maak = () => { k.t0 = D.grens(e.r).tot; k.plan = verplaats(D, [D.keer[`${A}>${w}`], D.keer[`${w}>${Y}`]], [weg - k.t0]); }; e.r.uit = uit; in0 = weg + T(w, Y); }
      if (k) { k.vorige = e.r; k.wagen = e.r.wagen; e.r.volgende = k; nr.wagen = k.wagen; e.r.t1 = Math.max(e.r.t1, e.t + 200); }
    }
    if (!nr.vorige) { const t = Math.max(vrij, f.t - 150); in0 = t; const leg = D._naarA ??= aanloop(D, A); if (leg >= 0) { const k = maak({ s0: t - 150, t1: t + 5 }); k.maak = () => { k.plan = verplaats(D, [leg, D.keer[`${A}>${Y}`]]); k.t0 = t - k.plan.D[2]; k.van = k.t0 + tijdOp(D, leg, D.pad(leg).len - VER); }; nr.wagen = k.wagen; } }
    nr.s0 = Math.min(nr.s0 ?? 1e18, in0 - 60); bij(inBaai, Y, [in0 - 30, f.t + 30]);
  }
  for (const e of cs.aan) { if (e.r.volgende || e.h.id !== A) continue; const t = e.t + AAN + UIT, X = ['4287726', '4287719', '4287725', '4287724', '4287723'].find((y) => { const q = t + T(A, y); return D._weg(y) !== undefined && !(inBaai.get(y) ?? []).some(([a, b]) => a < q + 45 && b > q - 45) && !(cs.baai.get(y) ?? []).some((v) => v.t < q + 60 && v.weg > q - 60); }); if (!X) { e.r.tot = t; continue; }
    const uit = D._weg(X), k = { i: e.r.i, D: e.r.D, id: `${e.r.id}u`, keer: true, leeg: true, wagen: e.r.wagen, vorige: e.r, plan: null, max: 0, s0: e.t, t1: t + 260 }; k.maak = () => { k.plan = verplaats(D, [D.keer[`${A}>${X}`], uit]); k.t0 = D.grens(e.r).tot; k.tot = k.t0 + k.plan.D[1] + tijdOp(D, uit, VER); }; e.r.volgende = k; extra.push(k); }
  return extra;
}
/** Seconds after the start of path piece k at which a move is s metres on it. */
function tijdOp(D, k, s) { const p = D.pad(k), R = D._rij(k); let i = 1; while (i < p.n - 1 && p.S[i] < s) i++; return R.t[i] * RIT; }
/** The path piece by which most buses reach stop id. */
function aanloop(D, id) { const n = new Map(); for (let i = 0; i < D.n; i++) { const a = D.pat[D.tP[i]]; if (D.meta.haltes[a.stops[a.w1]]?.id === id) { const k = a.legs.at(-1); if (k !== 65535) n.set(k, (n.get(k) ?? 0) + 1); } } return [...n].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1; }
