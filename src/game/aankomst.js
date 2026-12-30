// Where somebody stands who arrives from the map: with room behind him for the camera, and when he came to look at something: in front of it, facing it. No three.js, so it also runs in Node.
import { WALL, SURFACE, PROP } from '../world/query.js';

const EYE = 1.45, RAYS = 48, TURN = Math.PI * 2, fx = (h) => Math.sin(h), fz = (h) => -Math.cos(h);
const ROOM = 8; // an open place around you is worth so many metres: the front of a building is mostly on the square, not at the back yard
const TAN = 0.6; // half the height of the picture, as metres up per metre away
const COST = { [SURFACE.ROAD]: 10, [SURFACE.CYCLE]: 5, [SURFACE.PARKING]: 3, [SURFACE.YARD]: 4, [SURFACE.GREEN]: 1, [SURFACE.STAIRS]: 1 }; // on foot: rather on the pavement than on the road, in metres
const SMALL = { kunst: 6, monument: 8, steen: 5, bouwwerk: 10, brug: 15, schip: 14, muur: 9 }; // things without a building around their middle: from how far you look at them (m)

/** How much of the distance behind somebody who looks towards a is free for the camera: 0 to 1. The same three rays as the camera casts (player.updateCamera). */
export function achter(q, x, z, y, a, dist, up) {
  const tx = x - fx(a) * dist, tz = z - fz(a) * dist, sx = fz(a) * 0.28, sz = -fx(a) * 0.28; let t = 1;
  for (const s of [0, 1, -1]) { t = Math.min(t, q.raycast(x, z, tx + sx * s, tz + sz * s, WALL.BUILDING, y + EYE, y + Math.max(0.6, up))); if (t < 0.3) break; }
  return t;
}

/**
 * The best place to look at something from, or null when there is none. doel = { x, z, kind, top? } (top = height of its highest point, m NAP), open = { x, z, y, h, grof } per place that can be
 * reached on foot (grof = one of every four, enough to choose from), cam = { dist, up } of the camera, past(x, z, y, h) = for a vehicle: { h, c } how it fits there, or null.
 * Returns { x, z, y, h, kijk }: h = heading, kijk = direction of the camera.
 */
export function kijkplek(q, open, doel, cam, past) {
  const small = SMALL[doel.kind], y0 = q.groundHeight(doel.x, doel.z), high = doel.top ? doel.top - y0 : 9;
  const want = small && !(high > 14 && doel.top) ? small : Math.max(7, Math.min(34, (high - 2) / TAN - cam.dist)); // so far from the wall that the roof is still in the picture
  // the outside of the building, seen from its middle
  const edge = Array.from({ length: RAYS }, (_, k) => { const a = k / RAYS * TURN, t = q.raycast(doel.x, doel.z, doel.x + fx(a) * 90, doel.z + fz(a) * 90, WALL.BUILDING, y0 + EYE); return t < 1 ? t * 90 : 0; });
  // first a quick choice on distance and pavement, a few places in every direction
  const per = past ? 8 : 5, some = Array.from({ length: RAYS }, () => []), rough = open.filter((p) => p.grof);
  for (const p of rough.length > 40 ? rough : open) {
    const dx = p.x - doel.x, dz = p.z - doel.z, d = Math.hypot(dx, dz), k = Math.round(Math.atan2(dx, -dz) / TURN * RAYS + RAYS) % RAYS, a = d - edge[k]; if (d < 2.5 || a < 2.5) continue;
    const s = (a < want ? want - a : (a - want) / 2) + (past ? 0 : COST[q.surfaceId(p.x, p.z, p.y)] ?? 0), l = some[k]; if (l.length === per && s >= l[per - 1].s) continue;
    l.push({ p, s }); l.sort((u, v) => u.s - v.s); if (l.length > per) l.pop();
  }
  // then what you really see from there
  const posts = q.posts(doel.x, doel.z, 95), trees = q.props(doel.x, doel.z, 95).filter((t) => t.type === PROP.TREE), LOW = WALL.FENCE | WALL.QUAY;
  const line = (p, o, a) => { const dx = o.x - p.x, dz = o.z - p.z; return [dx * fx(a) + dz * fz(a), Math.abs(dx * fz(a) - dz * fx(a))]; }; // metres ahead, metres beside the line of sight
  let best = null, bs = 70;
  for (const { p, s: rough } of some.flat().sort((u, v) => u.s - v.s)) {
    if (rough - ROOM >= bs) break; const dx = doel.x - p.x, dz = doel.z - p.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), eye = p.y + EYE; let s = rough;
    if (q.roof(p.x, p.z, p.y) < p.y + 7) s += 10; // below a canopy or a passage
    const t = q.raycast(p.x, p.z, doel.x, doel.z, WALL.BUILDING, eye), see = Math.min(30, t * d);
    if (t < 1) s += (small ? 10 : 0) + Math.min(40, Math.max(0, (1 - t - q.raycast(doel.x, doel.z, p.x, p.z, WALL.BUILDING, eye)) * d - 0.5)); // something else in between
    else if (!small) s += 12; // in the courtyard: rather outside
    for (const o of posts) { const [on, by] = line(p, o, a); if (on < 0 ? on > -cam.dist - 0.3 && by < o.r + 0.4 : on < 7 && by < o.r + 0.8) s += on < 0 ? 12 : 4; } // a lamp post between the camera and the player, or right in front
    let leaves = 0; for (const o of trees) { const [on, by] = line(p, o, a); if (on > 1 && on < see - 1 && by < o.size * 0.22) leaves += 3; } s += Math.min(12, leaves);
    if (s - ROOM >= bs) continue; if (q.raycast(p.x, p.z, p.x + fx(a) * see * 0.6, p.z + fz(a) * see * 0.6, LOW, eye) < 1) s += 6; // looking over a fence
    for (const u of [-0.17, 0.17]) if (q.raycast(p.x, p.z, p.x + fx(a + u) * see, p.z + fz(a + u) * see, WALL.BUILDING, eye) < 0.6) s += 5; // a corner right in front
    if (s - ROOM >= bs) continue; for (const u of [-1, 1, -1.8, 1.8, -2.5, 2.5]) s -= ROOM / 6 * q.raycast(p.x, p.z, p.x + fx(a + u) * 24, p.z + fz(a + u) * 24, WALL.BUILDING, eye);
    if (s >= bs) continue; let b = -1, k = a; // a statue would be hidden behind the player: look past him then
    for (const u of small < 9 && d < 14 ? [0.34, -0.34] : [0]) { const r = achter(q, p.x, p.z, p.y, a + u, cam.dist, cam.up); if (r > b) { b = r; k = a + u; } }
    if (b < 1) s += 8 + 25 * (1 - b); if (q.raycast(p.x, p.z, p.x - fx(k) * cam.dist, p.z - fz(k) * cam.dist, LOW, p.y + 0.5) < 1) s += 9; if (s >= bs) continue; // a wall or a low fence between the camera and the player
    const f = past ? past(p.x, p.z, p.y, p.h) : { h: a, c: 0 }; if (!f || s + f.c >= bs) continue; bs = s + f.c; best = { x: p.x, z: p.z, y: p.y, h: f.h, kijk: k };
  }
  return best;
}
