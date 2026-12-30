// Den Bosch extras: market stalls on the Markt, Oeteldonk flags, Boer Knillis, the angel with the phone, the carillon riders.
import * as THREE from 'three';
import { chunkKey } from '../world/heights.js';
import { WALL } from '../world/query.js';
import { player } from './player.js';
import { addObstacle, setGroup } from './obstacles.js';
import * as M from './models.js';

const RED = 0xd5202c, WHITE = 0xf7f4ea, YELLOW = 0xf6c700;
const STALLS = [
  { name: 'Bloemen', awning: [0x2f8a57, WHITE], goods: (p, x, y, z) => { for (let i = 0; i < 16; i++) p.push(M.ball(0.11, [0xe8414f, 0xf6c700, 0xf08ac0, 0x8a5ad0, 0xf7f4ea, 0xf07f1e][i % 6], x + (i % 8) * 0.28 - 0.98, y + 0.12 + (i % 3) * 0.04, z + (i < 8 ? -0.2 : 0.2), 0)); } },
  { name: 'Kaas', awning: [YELLOW, WHITE], goods: (p, x, y, z) => { for (let i = 0; i < 6; i++) p.push(M.cyl(0.2, 0.2, 0.13, 12, i % 2 ? 0xf2b63a : 0xc8362c, x + (i % 3) * 0.7 - 0.7, y + 0.08 + (i > 2 ? 0.14 : 0), z)); } },
  { name: 'Vis', awning: [0x2d5fa8, WHITE], goods: (p, x, y, z) => { p.push(M.box(2.1, 0.06, 0.7, 0xdfeef5, x, y + 0.03, z)); for (let i = 0; i < 10; i++) p.push(M.box(0.1, 0.07, 0.42, i % 3 ? 0x8fa8b8 : 0xe2906a, x + i * 0.2 - 0.9, y + 0.09, z, 0, 0.25)); } },
  { name: 'Stroopwafels', awning: [RED, YELLOW], goods: (p, x, y, z) => { for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) p.push(M.cyl(0.13, 0.13, 0.03, 12, k % 2 ? 0xc98a3c : 0x9c5f24, x + i * 0.34 - 0.85, y + 0.02 + k * 0.035, z)); } },
  { name: 'Bossche Bollen', awning: [0x4a2a1c, WHITE], goods: (p, x, y, z) => { for (let i = 0; i < 12; i++) p.push(M.ball(0.12, 0x3a1d10, x + (i % 6) * 0.3 - 0.75, y + 0.11, z + (i < 6 ? -0.17 : 0.17), 1)); } },
  { name: 'Groente & Fruit', awning: [0x6a9a2a, WHITE], goods: (p, x, y, z) => { for (let i = 0; i < 20; i++) p.push(M.ball(0.1, [0xd5202c, 0xf08a1e, 0x6aa82e, 0xf6d51e, 0x7a2a5a][(i / 4 | 0)], x + (i / 4 | 0) * 0.42 - 0.85, y + 0.09, z + (i % 4) * 0.17 - 0.26, 0)); } },
];
const flat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

function signTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64 * STALLS.length;
  const g = c.getContext('2d');
  STALLS.forEach((s, i) => { g.fillStyle = '#fdf6e3'; g.fillRect(0, i * 64, 512, 64); g.strokeStyle = '#2b2118'; g.lineWidth = 5; g.strokeRect(3, i * 64 + 3, 506, 58); g.fillStyle = '#2b2118'; g.font = 'bold 38px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, 256, i * 64 + 34); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const decor = {
  name: 'decor', carnival: false, time: 0,

  init(engine) {
    this.engine = engine; this.q = engine.query;
    this.market = new THREE.Group(); engine.scene.add(this.market);
    this.carnivalGroup = new THREE.Group(); this.carnivalGroup.visible = false; engine.scene.add(this.carnivalGroup);
    this.flags = new Map(); this.flagPart = this.flagGeometry();
    this.unsubscribe = engine.world.onChunk((ev, i, j) => { this.fresh = true; ev === 'load' ? this.addFlags(i, j) : this.removeFlags(i, j); });
    setGroup('carnival', false); this.build();
  },
  /** The market, Knillis, the angel and the riders are made once, as soon as the player is near enough for their part of the city to be loaded. */
  build() {
    const w = this.engine.world, q = this.q; if (!q.markt) return; const [x, z] = this.centre();
    if (!this.hasMarket && w.ringReady(75, x, z)) { this.hasMarket = true; this.stalls(); this.knillis(); }
    for (const [id, make] of [['sint-jan', 'angel'], ['stadhuis', 'riders']]) { const m = q.landmark(id); if (m && !this[`has ${id}`] && w.ringReady(95, m.x, m.z)) { this[`has ${id}`] = true; this[make](); } }
  },

  stalls() {
    const q = this.q, poly = q.markt; if (!poly?.length) return;
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    // align the rows with the longest side of the square
    let axis = 0, longest = 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > longest) { longest = l; axis = Math.atan2(b[1] - a[1], b[0] - a[0]); } });
    const c = Math.cos(axis), s = Math.sin(axis), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const marks = q.landmarks, start = q.spawns('player')[0];
    const clear = (x, z) => [[0, 0], [2.6, 1.8], [-2.6, 1.8], [2.6, -1.8], [-2.6, -1.8]].every(([u, v]) => q.inPolygon(x + u * c - v * s, z + u * s + v * c, poly))
      && !q.resolveCircle(x, z, 2.6, WALL.BUILDING | WALL.PROP | WALL.QUAY | WALL.FENCE).hit
      && marks.every((m) => Math.hypot(m.x - x, m.z - z) > 7) && (!start || Math.hypot(start.x - x, start.z - z) > 6);
    const parts = [], signs = [];
    let n = 0;
    // every free cell of the grid, then the ones closest to the middle of the square, so the market is one block
    const spots = [], [mx, mz] = this.centre();
    for (let v = -60; v <= 60; v += 5.2) for (let u = -70; u <= 70; u += 4.6) {
      const x = cx + u * c - v * s, z = cz + u * s + v * c;
      if (clear(x, z) && Math.hypot(x - mx, z - mz) > 4) spots.push({ x, z, v });
    }
    spots.sort((a, b) => Math.hypot(a.x - mx, a.z - mz) - Math.hypot(b.x - mx, b.z - mz));
    this.marketCentre = [mx, mz];
    for (const { x, z, v } of spots.slice(0, 36)) {
      const kind = n % STALLS.length, stall = STALLS[kind], y = q.groundHeight(x, z), face = (Math.round(v / 5.2) & 1) ? 1 : -1;
      const p = [];
      p.push(M.box(2.5, 0.08, 1.0, 0xb8864a, 0, 0.9, 0), M.box(2.5, 0.55, 0.04, stall.awning[0], 0, 0.6, 0.5));
      for (const px of [-1.3, 1.3]) for (const pz of [-0.65, 0.65]) p.push(M.cyl(0.05, 0.05, 2.65, 5, 0x8d9298, px, 1.32, pz));
      for (let k = 0; k < 8; k++) { const col = stall.awning[k % 2], w = 2.9 / 8, px = -1.45 + w * (k + 0.5); p.push(M.box(w, 0.09, 1.75, col, px, 2.74, 0.05, 0.22), M.box(w, 0.3, 0.07, col, px, 2.4, 0.91)); }
      stall.goods(p, 0, 0.94, 0);
      // a vendor behind the table
      p.push(M.standingGeometry(stall.awning[0], 0x26344d, [0xe0a986, 0xf0c4a4, 0xb87a56, 0xd9a07c][n % 4], n % 3 ? 'short' : 'long', [0x4a2f1c, 0xb08a4a, 0x8d8a86, 0x2a1c14, 0x8a4a24][n % 5]).rotateY(Math.PI).translate(0.2 - (n % 3) * 0.2, 0, -0.95));
      const g = M.merge(p); g.rotateY(-axis + (face > 0 ? 0 : Math.PI)); g.translate(x, y, z); parts.push(g);
      const sign = new THREE.PlaneGeometry(2.0, 0.34), uv = sign.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (kind + (1 - uv.getY(k))) / STALLS.length);
      sign.translate(0, 2.08, 0.96); sign.rotateY(-axis + (face > 0 ? 0 : Math.PI)); sign.translate(x, y, z); signs.push(sign);
      for (const o of [-0.95, -0.32, 0.32, 0.95]) addObstacle(x + o * c, z + o * s, 0.55, 'market'); // the table and its poles, no more
      n++;
    }
    if (!n) return;
    this.market.add(new THREE.Mesh(M.merge(parts), M.material));
    this.market.add(new THREE.Mesh(M.mergeAll(signs), new THREE.MeshBasicMaterial({ map: signTexture() })));
    this.stallCount = n;
  },

  /** Free spot near the middle of the Markt. */
  centre() {
    const p = this.q.markt; if (!p?.length) return [0, 0];
    return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  },
  knillis() {
    const [x, z] = this.centre(), y = this.q.groundHeight(x, z);
    const statue = M.mesh([M.cyl(1.3, 1.6, 1.4, 8, 0x9a9284, 0, 0.7, 0), M.box(1.9, 0.14, 1.9, 0x6e675c, 0, 1.46, 0),
      M.box(0.34, 0.95, 0.34, 0x3a3a44, -0.22, 2.0, 0), M.box(0.34, 0.95, 0.34, 0x3a3a44, 0.22, 2.0, 0), M.box(1.0, 1.15, 0.55, 0x2d5fa8, 0, 3.05, 0),
      M.ball(0.33, 0xf0c4a4, 0, 3.95, 0), M.cyl(0.26, 0.36, 0.42, 10, 0x151515, 0, 4.3, 0), M.cyl(0.55, 0.55, 0.05, 12, 0x151515, 0, 4.12, 0),
      M.box(0.18, 0.9, 0.2, 0x2d5fa8, -0.62, 3.05, 0, 0, 0, -0.2), M.box(0.18, 0.9, 0.2, 0x2d5fa8, 0.68, 3.5, 0, 0, 0, 0.9),
      M.box(1.06, 0.16, 0.6, RED, 0, 3.55, 0), M.box(1.06, 0.14, 0.6, WHITE, 0, 3.4, 0), M.box(1.06, 0.14, 0.6, YELLOW, 0, 3.26, 0)]);
    statue.position.set(x, y, z); this.carnivalGroup.add(statue);
    addObstacle(x, z, 1.6, 'carnival');
  },
  /** Point on the wall of a landmark, seen from (fromX, fromZ), with the outward direction. */
  wallPoint(id, fromX, fromZ) {
    const m = this.q.landmark(id); if (!m) return null;
    const t = this.q.raycast(fromX, fromZ, m.x, m.z, WALL.BUILDING); if (t >= 1) return null;
    const x = fromX + (m.x - fromX) * t, z = fromZ + (m.z - fromZ) * t, l = Math.hypot(fromX - x, fromZ - z) || 1;
    return { x, z, nx: (fromX - x) / l, nz: (fromZ - z) / l };
  },
  /** The real angel with the mobile phone sits high on a buttress of the Sint-Jan. Its spot here is approximate. */
  angel() {
    const m = this.q.landmark('sint-jan'); if (!m) return;
    const w = this.wallPoint('sint-jan', m.x, m.z + 80) ?? { x: m.x, z: m.z + 22, nx: 0, nz: 1 };
    const a = M.mesh([M.box(0.9, 0.18, 0.9, 0xd8cfb8, 0, 0, 0), M.cyl(0.16, 0.38, 1.0, 8, 0xece6d4, 0, 0.6, 0), M.ball(0.18, 0xece6d4, 0, 1.28, 0),
      M.box(0.55, 0.8, 0.06, 0xf4f0e2, -0.34, 0.95, -0.14, 0, 0.3, 0.4), M.box(0.55, 0.8, 0.06, 0xf4f0e2, 0.34, 0.95, -0.14, 0, -0.3, -0.4),
      M.box(0.09, 0.18, 0.04, 0x1c1c22, 0.21, 1.25, 0.08), M.box(0.1, 0.4, 0.1, 0xece6d4, 0.24, 1.0, 0.06, 0, 0, -0.35)]);
    a.scale.setScalar(1.3);
    a.position.set(w.x + w.nx * 0.5, this.q.groundHeight(w.x + w.nx, w.z + w.nz) + 9, w.z + w.nz * 0.5);
    a.rotation.y = Math.atan2(w.nx, w.nz); this.engine.scene.add(a);
  },
  /** The town hall carillon has little horsemen that ride out; here they ride along a ledge on the front. */
  riders() {
    const m = this.q.landmark('stadhuis'); if (!m) return;
    const [cx, cz] = this.centre(), w = this.wallPoint('stadhuis', cx, cz); if (!w) return;
    const group = new THREE.Group(), y = this.q.groundHeight(w.x + w.nx, w.z + w.nz) + 8.5;
    group.position.set(w.x + w.nx * 0.45, y, w.z + w.nz * 0.45); group.rotation.y = Math.atan2(w.nx, w.nz);
    group.add(M.mesh([M.box(4.4, 0.16, 0.7, 0x6e675c, 0, 0, 0)]));
    const horse = (color) => M.mesh([M.box(0.75, 0.32, 0.24, color, 0, 0.55, 0), M.box(0.16, 0.42, 0.2, color, 0.38, 0.82, 0, 0, 0, -0.5), M.box(0.3, 0.16, 0.18, color, 0.55, 0.98, 0),
      ...[-0.28, 0.28].map((x) => M.box(0.09, 0.4, 0.2, color, x, 0.24, 0)), M.box(0.22, 0.4, 0.22, RED, -0.02, 0.9, 0), M.ball(0.12, 0xf0c4a4, -0.02, 1.22, 0), M.cyl(0.02, 0.02, 0.9, 5, 0xf6c700, 0.18, 1.15, 0.12, 0, 0, -0.7)]);
    this.horses = [horse(0xf2efe6), horse(0x6a4424)]; group.add(...this.horses); this.engine.scene.add(group);
  },

  flagGeometry() {
    // pole sticking out of the wall (local +z), flag hanging from it in three bands
    const p = [M.cyl(0.025, 0.025, 1.15, 5, 0xd9d4c4, 0, 0, 0.55, Math.PI / 2 - 0.35), M.ball(0.05, 0xf6c700, 0, 0.2, 1.08, 0)];
    [RED, WHITE, YELLOW].forEach((c, i) => p.push(M.box(0.02, 0.3, 0.8, c, 0, -0.14 - i * 0.3, 0.66)));
    return M.merge(p);
  },
  addFlags(i, j) {
    this.removeFlags(i, j);
    const spots = this.q.chunkFacades(i, j).filter((f, k) => f.width > 3.5 && f.eave - f.base > 3.6 && (k % 2 === 0 || Math.hypot(f.x0, f.z0) < 70));
    if (!spots.length) return;
    const mesh = new THREE.InstancedMesh(this.flagPart, flat, spots.length), o = new THREE.Object3D();
    spots.forEach((f, k) => {
      const t = 0.3 + ((k * 37) % 40) / 100, x = f.x0 + (f.x1 - f.x0) * t, z = f.z0 + (f.z1 - f.z0) * t;
      o.position.set(x, Math.min(f.eave - 0.3, f.base + 4.3), z); o.rotation.y = Math.atan2(f.nx, f.nz); o.updateMatrix(); mesh.setMatrixAt(k, o.matrix);
    });
    mesh.computeBoundingSphere(); this.engine.scene.add(mesh); this.flags.set(chunkKey(i, j), mesh);
  },
  removeFlags(i, j) { const m = this.flags.get(chunkKey(i, j)); if (!m) return; this.engine.scene.remove(m); m.dispose(); this.flags.delete(chunkKey(i, j)); },

  setCarnival(on) {
    this.carnival = on; this.carnivalGroup.visible = on; this.market.visible = !on;
    setGroup('carnival', on); setGroup('market', !on);
    if (on) player.say('Alles is Oeteldonk: Boer Knillis staat op de Markt.', 5);
  },
  update(dt) {
    this.time += dt; if (this.fresh) { this.fresh = false; this.build(); }
    this.horses?.forEach((h, i) => { const a = this.time * 0.35 + i * Math.PI; h.position.x = Math.sin(a) * 1.5; h.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; h.position.y = Math.abs(Math.sin(this.time * 5 + i)) * 0.04; });
  },
};
