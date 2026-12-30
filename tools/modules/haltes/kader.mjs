// The frame of a bus stop in the bake: a = metres along the kerb (0 = nose of the bus, positive = forwards), c = metres from the kerb line onto the pavement. Tile-local metres, x east, y north.
export function kader(h, OFF) {
  const k = h.kerb ?? { x: h.x, z: h.z, bearing: h.bearing ?? 0 }, b = k.bearing, K = [k.x - OFF.x, -k.z - OFF.y], f = [Math.sin(b), Math.cos(b)], r = [Math.cos(b), -Math.sin(b)];
  return { K, f, r, b, P: (a, c) => [K[0] + f[0] * a + r[0] * c, K[1] + f[1] * a + r[1] * c], terug: (p) => { const x = p[0] - K[0], y = p[1] - K[1]; return [x * f[0] + y * f[1], x * r[0] + y * r[1]]; } };
}
