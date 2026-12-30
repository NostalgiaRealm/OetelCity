// The end of the city: red-and-white barriers where a road or path leaves the city area, only near the player. Nobody can get further anywhere else either
// (player.js asks query.inBounds, which is city.inside); there the player only gets a short text.
import * as THREE from 'three';
import { player } from './player.js';
import * as M from './models.js';

const SEE = 160, REACH = 9, W = 2.3, MAX = 240; // m around the player, how close to the edge a road must end to count, width of one barrier, barriers at most
const m = new THREE.Matrix4(), OUT = [[REACH, 0], [-REACH, 0], [0, REACH], [0, -REACH]];

export const edge = {
  name: 'edge', key: '', told: 0, rows: [], wait: 0,
  init(engine) {
    this.q = engine.query; const p = [];
    for (const y of [0.52, 0.94]) for (let i = 0; i < 5; i++) p.push(M.box(0.48, 0.2, 0.05, i & 1 ? 0xf4f2ec : 0xc8242c, -0.96 + i * 0.48, y, 0));
    for (const x of [-1.05, 1.05]) p.push(M.box(0.07, 1.12, 0.07, 0x8d9298, x, 0.56, 0), M.box(0.12, 0.08, 0.7, 0x3a3d42, x, 0.04, 0));
    this.mesh = new THREE.InstancedMesh(M.merge(p), M.material, MAX); this.mesh.count = 0; this.mesh.visible = false; this.mesh.frustumCulled = false; engine.scene.add(this.mesh);
  },
  /** Places where the network runs out of the city, near x,z: the end of an edge with no city just beyond it. */
  place(x, z) {
    const q = this.q, city = q.city, done = [], rows = []; let n = 0;
    for (const e of q.net.near(x, z, SEE, 7)) for (const end of [0, 1]) {
      const P = e.pts, a = end ? P[P.length - 1] : P[0], b = end ? P[P.length - 2] : P[1];
      const out = OUT.find(([dx, dz]) => !city.inside(a[0] + dx, a[1] + dz)); if (!out || !b) continue;
      let dx = a[0] - b[0], dz = a[1] - b[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if ((dx * out[0] + dz * out[1]) / REACH < 0.3) continue; // runs along the edge, or comes in
      let px = a[0], pz = a[1]; for (let i = 0; i < 12 && !city.inside(px, pz, 2.6); i++) { px -= dx * 0.6; pz -= dz * 0.6; } // the player stops 2 m inside the edge: stand before that if (done.some((d) => Math.hypot(d[0] - px, d[1] - pz) < 3)) continue; done.push([px, pz]);
      const count = Math.max(1, Math.ceil((e.width || 3) / W)), y = q.groundHeight(px, pz, a.length > 2 ? a[2] + 0.5 : Infinity);
      for (let i = 0; i < count && n < MAX; i++) { const o = (i - (count - 1) / 2) * W; m.makeRotationY(Math.atan2(dx, dz)).setPosition(px - dz * o, y, pz + dx * o); this.mesh.setMatrixAt(n++, m); }
      rows.push([px, pz, count * W / 2]);
    }
    this.rows = rows; this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true;
  },
  update(dt) {
    const q = this.q; if (!q.city) return; const { x, z } = player, k = `${Math.round(x / 24)},${Math.round(z / 24)},${q.net.version}`;
    this.wait -= dt; if (k !== this.key && this.wait <= 0) { this.key = k; this.wait = 0.5; this.place(x, z); }
    this.told -= dt;
    if (this.told < 0 && (!q.inBounds(x, z, 3.2) || this.rows.some((r) => Math.hypot(r[0] - x, r[1] - z) < r[2] + 3))) { this.told = 12; player.say?.('Hier houdt OetelCity op. Keer maar om.', 4); }
  },
};
