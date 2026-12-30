// Who is where: a grid with everything that moves (people, bicycles, cars, buses, the player), filled again every frame. Nobody looks through all the others, only at who is near.
//   ruimte.leeg(); ruimte.zet(o)        o = { x, z, y, h (heading), v (m/s), hl (half length), hw (half width), soort } and whatever its owner keeps in it
//   ruimte.rond(x, z, r, lijst) -> n    fills lijst with who is within about r metres
// DICHT = a closed level crossing: whoever is not on it yet waits
export const WIE = { MENS: 1, FIETS: 2, AUTO: 3, SPELER: 4, BUS: 5, STIL: 6, DICHT: 7 };
const G = 8, H = 4096, MAX = 3000, kop = new Int32Array(H).fill(-1), volg = new Int32Array(MAX), ci = new Int32Array(MAX), cj = new Int32Array(MAX), wie = new Array(MAX).fill(null), vuil = new Int32Array(MAX); let n = 0, nv = 0;
const cel = (i, j) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & (H - 1);
export const ruimte = {
  leeg() { for (let k = 0; k < nv; k++) kop[vuil[k]] = -1; n = nv = 0; },
  zet(o) { if (n >= MAX) return; const i = Math.floor(o.x / G), j = Math.floor(o.z / G), c = cel(i, j); if (kop[c] < 0) vuil[nv++] = c; ci[n] = i; cj[n] = j; wie[n] = o; volg[n] = kop[c]; kop[c] = n++; },
  rond(x, z, r, lijst) {
    let m = 0; const i1 = Math.floor((x + r) / G), j0 = Math.floor((z - r) / G), j1 = Math.floor((z + r) / G);
    for (let i = Math.floor((x - r) / G); i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = kop[cel(i, j)]; k >= 0; k = volg[k]) if (ci[k] === i && cj[k] === j) lijst[m++] = wie[k];
    return m;
  },
  get aantal() { return n; },
};
/** Distance from a point to the box of o (0 = inside). */
export function totVak(o, x, z) { const s = Math.sin(o.h), c = Math.cos(o.h), dx = x - o.x, dz = z - o.z, a = Math.abs(dx * c + dz * s) - o.hw, l = Math.abs(dx * s - dz * c) - o.hl; return a > 0 ? (l > 0 ? Math.sqrt(a * a + l * l) : a) : l > 0 ? l : 0; }
