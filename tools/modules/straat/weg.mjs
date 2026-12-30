/** Finds pieces of road near a place: wegzoeker(net)(x, y, reach) -> [{d distance, a direction to it, h direction of the road, m its length, e edge, z its height there (only on bridges and in underpasses)}], nearest first. Radians, east = 0, north = PI / 2. */
export function wegzoeker(net) {
  const W = new Map(); for (const e of net.edges) { if (!(e.kind > 0) || e.kind === 9) continue; const l = [net.nodes[e.a], ...e.p, net.nodes[e.b]]; for (let i = 0; i + 1 < l.length; i++) { const [ax, ay] = l[i], [bx, by] = l[i + 1], m = Math.hypot(bx - ax, by - ay); if (m < .1) continue; const r = [ax, ay, (bx - ax) / m, (by - ay) / m, m, e, l[i][2] ?? NaN, l[i + 1][2] ?? NaN]; for (let d = 0; d <= m + 16; d += 16) { const t = Math.min(d, m), k = `${Math.floor((ax + r[2] * t) / 32)},${Math.floor((ay + r[3] * t) / 32)}`; if (!W.has(k)) W.set(k, new Set()); W.get(k).add(r); } } }
  return (x, y, reach = 26) => { const u = [], z = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const r of W.get(`${Math.floor(x / 32) + i},${Math.floor(y / 32) + j}`) ?? []) { if (z.has(r)) continue; z.add(r); const t = Math.max(0, Math.min(r[4], (x - r[0]) * r[2] + (y - r[1]) * r[3])), px = r[0] + r[2] * t - x, py = r[1] + r[3] * t - y, d = Math.hypot(px, py); if (d < reach) u.push({ d, e: r[5], a: Math.atan2(py, px), h: Math.atan2(r[3], r[2]), m: r[4], z: r[6] + (r[7] - r[6]) * t / r[4] }); } return u.sort((a, b) => a.d - b.d); };
}
/** The surface a post stands on is that of its own road: under a deck the street, on a bridge the bridge. A post measured just beside a bridge, with no other road near, moves onto it. vloer(ctx)(x, y, roads nearest first) -> [x, y, height]. */
export function vloer({ niv, H, at, openW }) {
  return (x, y, w = []) => {
    const g = niv.hoogte(x, y, 0) ?? H(x, y), z = w[0]?.z ?? NaN, d = [niv.hoogte(x, y, 2), niv.hoogte(x, y, 1)].filter((v) => v !== null);
    if (d.length) return [x, y, z === z ? [...d, g].sort((p, q) => Math.abs(p - z) - Math.abs(q - z))[0] : d[0] > g + 2.4 && !openW[at(x, y)] ? g : d[0]];
    if (z > g + 2.4 && !w.some((q) => q.d < w[0].d + 3 && !(q.z > g + 2.4))) for (let r = .5; r <= 3; r += .5) for (let k = 0; k < 16; k++) { const c = Math.cos(k * Math.PI / 8), s = Math.sin(k * Math.PI / 8); for (const lv of [1, 2]) { const h = niv.hoogte(x + r * c, y + r * s, lv); if (h !== null && Math.abs(h - z) < 1.5) return [x + (r + .3) * c, y + (r + .3) * s, h]; } }
    return [x, y, g];
  };
}
