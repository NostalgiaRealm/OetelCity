// Travel information displays of the three stations: writes public/ov/displays-trein.json for the part that draws the live displays (T4). Run: node tools/ov/spoor-displays.mjs
// {
//   made, source,
//   displays: [{
//     id       'Ht-01' ... (order: station, north to south)
//     st       'Ht' | 'Hto' | 'Rs'
//     kind     'platform'   next train of one track (blue case, track number at one end)          'list'  departures of the whole station, on a post or wall
//              'concourse'  departures in the footbridge over the tracks (with a clock)           'tv'    advertising and news screen on the platform
//     track    'Ht:3' ... the platform (S.platforms in spoor.json) for kind 'platform' and 'tv', else null        part 'a' (north) | 'b' (south) | null: which half of the platform
//     x, z     world metres, middle of the case (measured, 6 cm)      y  underside of the case in m NAP; null in the footbridge: 2.5 m above the floor that is built there
//     h        direction the picture looks at: compass radians, 0 = north, PI/2 = east (measured)      w, hgt, dep  width, height, depth of the case in metres (estimated from photos)
//     clock    true: with a clock      hang 'roof' | 'post' | 'wall'      pair  id of the display back to back with this one, or null      plan  true: not there yet (design of the railway): leave it out
//   }]
// }
// Measured (ProRail): place, direction, type. From photos: size and height. The direction in the data is that of the long side, a quarter turn from where the picture looks (checked at the pairs that hang back to back).
import fs from 'node:fs';
import { openSpoor } from './spoor-route.mjs';
import { prorail, ahnAt } from '../lib/spoor/bron.mjs';
import { project } from '../lib/spoor/lijn.mjs';
const S = await openSpoor(), out = [], KIND = { TBP: 'platform', PV2: 'concourse', TB1: 'list', TB2: 'list', Rai: 'tv' }, MAAT = { platform: [1.5, .75, .2], concourse: [2.2, .8, .25], list: [1.1, .7, .16], tv: [1.35, .8, .14] };
const BRUG = -133; // the footbridge crosses the tracks here (z); it divides the platforms in part a (north) and b (south)
for (const o of prorail('Transfer_1')) {
  const [x, n] = o.point, z = -n, kind = KIND[o.p.RIS_TYPE.slice(0, 3)]; let b = null;
  for (const p of S.platforms) for (const [e, s0, s1] of p.p) { const q = project(S.edges[e], x, z, 40); if (q && q.s > s0 - 8 && q.s < s1 + 8 && (!b || q.d < b.d)) b = { p, d: q.d, y: S.at(e, q.s).y + p.h }; }
  const st = Math.abs(x) < 900 ? 'Ht' : x > 3000 ? 'Rs' : 'Hto', deg = ((o.p.AZIMUT - 90) % 360 + 360) % 360, op = b && b.d < 12 && kind !== 'concourse', g = ahnAt('dtm', x, n), [w, hgt, dep] = MAAT[kind];
  const voet = op ? b.y : kind === 'concourse' || (st === 'Ht' && !op) ? null : Number.isFinite(g) ? g : 5; // foot: platform, footbridge (not known here) or street
  out.push({ st, kind, track: op && (kind === 'platform' || kind === 'tv') ? b.p.id : null, part: op && st === 'Ht' ? (z < BRUG ? 'a' : 'b') : null, x: +x.toFixed(2), z: +z.toFixed(2), y: voet === null ? null : +(voet + (kind === 'platform' ? 2.4 : kind === 'tv' ? 2.3 : 2.1)).toFixed(2), h: +(deg * Math.PI / 180).toFixed(3), w, hgt, dep, clock: / met klok/.test(o.p.RIS_TYPE), hang: kind === 'list' ? 'post' : 'roof', pair: null, plan: o.p.LEVENSCYCLUS_STATUS !== 'Bestaand' });
}
const R = ['Ht', 'Hto', 'Rs'], c = {}; out.sort((a, b) => R.indexOf(a.st) - R.indexOf(b.st) || a.z - b.z || a.x - b.x); for (const d of out) d.id = `${d.st}-${String(c[d.st] = (c[d.st] ?? 0) + 1).padStart(2, '0')}`;
for (const a of out) if (!a.pair) { const b = out.find((q) => q !== a && !q.pair && q.kind === a.kind && Math.hypot(q.x - a.x, q.z - a.z) < .9 && Math.cos(q.h - a.h) < -.9); if (b) { a.pair = b.id; b.pair = a.id; } }
const f = new URL('../../public/ov/displays-trein.json', import.meta.url); fs.writeFileSync(f, `{"made":"${new Date().toISOString().slice(0, 10)}","source":"ProRail, public data; explanation in tools/ov/spoor-displays.mjs","displays":[\n${out.map(({ id, ...d }) => JSON.stringify({ id, ...d })).join(',\n')}\n]}\n`);
console.log(out.length, 'displays', JSON.stringify(out.reduce((m, d) => { const k = `${d.st} ${d.kind}${d.plan ? ' plan' : ''}`; m[k] = (m[k] ?? 0) + 1; return m; }, {})), 'pairs', out.filter((d) => d.pair).length / 2, fs.statSync(f).size);
