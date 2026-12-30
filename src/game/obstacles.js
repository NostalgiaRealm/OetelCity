// Circles added by gameplay (market stalls, parked cars), on top of the world's own collision.
//   const o = addObstacle(x, z, r, 'group', y?)   y = height it stands on (m NAP): then it only counts for who is at about that height (roads above each other)
//   removeObstacle(o); setGroup('group', on)
//   push(x, z, r, y?)                             [dx, dz] that brings a circle out of them, or null
//   bewegend(fn)                                  things that move (cars): fn(x, z, r, y) gives [dx, dz] or null, push() asks it too
const G = 8, grid = new Map(), off = new Set(), los = [];
export function bewegend(fn) { los.push(fn); }
const key = (i, j) => (i + 4096) * 16384 + j + 4096;
const cells = (o, cb) => { for (let i = Math.floor((o.x - o.r - 2) / G); i <= Math.floor((o.x + o.r + 2) / G); i++) for (let j = Math.floor((o.z - o.r - 2) / G); j <= Math.floor((o.z + o.r + 2) / G); j++) cb(key(i, j)); };

export function addObstacle(x, z, r, group = 'default', y) {
  const o = { x, z, r, group, y, on: !off.has(group) };
  cells(o, (k) => { const l = grid.get(k); if (l) l.push(o); else grid.set(k, [o]); }); return o;
}
export function removeObstacle(o) { cells(o, (k) => { const l = grid.get(k), i = l ? l.indexOf(o) : -1; if (i < 0) return; if (l.length === 1) grid.delete(k); else l.splice(i, 1); }); }
export function setGroup(group, on) { if (on) off.delete(group); else off.add(group); for (const list of grid.values()) for (const o of list) if (o.group === group) o.on = on; }

/** Offset [dx, dz] that pushes a circle of radius r out of the obstacles, or null. y = height of the feet. */
export function push(x, z, r, y) {
  let dx = 0, dz = 0; const list = grid.get(key(Math.floor(x / G), Math.floor(z / G)));
  if (list) for (const o of list) {
    if (!o.on || (y !== undefined && o.y !== undefined && Math.abs(o.y - y) > 2.2)) continue;
    const ax = x + dx - o.x, az = z + dz - o.z, d = Math.hypot(ax, az), over = r + o.r - d;
    if (over > 0 && d > 1e-6) { dx += ax / d * over; dz += az / d * over; }
  }
  for (const f of los) { const p = f(x + dx, z + dz, r, y); if (p) { dx += p[0]; dz += p[1]; } }
  return dx || dz ? [dx, dz] : null;
}
