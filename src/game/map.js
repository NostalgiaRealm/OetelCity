// The map: vector layers for the minimap and the big map, names with collision avoidance, zoom/pan/pinch/controller and teleport.
// Two ways of drawing. The first single square (city.version 'world'): water and green are traced from map.webp (1 px = 1 m), buildings are the outlines of the distant-city
// roofs, the rest comes from the queries. The whole city: ready-made pictures (city.picture) with the names from city.names() on top; without those pictures map.webp of each tile.
import { NET } from '../world/query.js';
import { CHUNK } from '../world/format.js';
import { tileKey } from '../world/heights.js';
import { input } from './input.js';
import { player } from './player.js';
import { el, style, button } from './kaart/dom.js';
import { zoek } from './kaart/zoek.js';
import { ov } from './kaart/ov.js';
import { merk, drawFlag } from './kaart/merk.js';

const HALF = 512, MAXK = 12; // css px per metre
const FONT = 'system-ui,sans-serif';
const SHORT = { stadhuis: 'Stadhuis', 'sint-jan': 'Sint-Jan', 'jeroen-bosch': 'Jeroen Bosch' };
const MARKED = ['stadhuis', 'moriaan', 'kleine-winst', 'sint-jan'];
// Names along lines of the whole city: from which zoom (css px per metre) each kind is written. 0 motorway, 1 main road, 2 through road, 3 street, 4 path, 5 water, 6 railway.
const FROM = [0.07, 0.14, 0.3, 0.85, 1.8, 0.04, 99], ORDER = [2, 1, 3, 4, 5, 0, 6]; // ORDER: who claims room first
// Landmarks by kind: the letter or shape of the symbol, its colour, and from which zoom. Kinds that are not listed get the star.
const SYMBOL = { kerk: ['kerk', '#8e2018', 0.09], station: ['station', '#14558f', 0.05], toren: ['toren', '#8e2018', 0.25], molen: ['molen', '#6b4a00', 0.3], kasteel: ['kasteel', '#8e2018', 0.09], brug: ['brug', '#4a5a66', 0.6], sport: ['sport', '#2c7a3f', 0.12], zorg: ['zorg', '#c8362c', 0.12], gebouw: ['star', '#c8362c', 0.12] };
const CACHE = 96; // pictures kept (1 MB each once decoded)
const POI_COLOR = { food: '#c96a1b', shop: '#2f6fae', tourism: '#8a4f9e', landmark: '#8a4f9e', service: '#5d6b64' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const CSS = `
#bigmap{position:fixed;inset:0;display:none;pointer-events:auto;background:#1d2b26;z-index:5;touch-action:none}
#bigmap.open{display:block}
#bigmap canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:none}
#bigmap canvas.drag{cursor:grabbing}
#mapbtns{position:absolute;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));display:flex;flex-direction:column;gap:8px}
#ui #mapbtns button{width:46px;height:46px;padding:0;font-size:22px;background:#1d2b26f2}
#maphint,#mapmsg{position:absolute;left:50%;transform:translateX(-50%);width:max-content;max-width:86vw;text-align:center;pointer-events:none}
#maphint{bottom:max(10px,env(safe-area-inset-bottom));font-weight:500;font-size:13px}
#mapmsg{top:max(64px,calc(env(safe-area-inset-top) + 58px));background:#c8362c}#mapmsg:empty{display:none}
#ui #mapbtns button.on{background:#7a2fb0}
#mapcard{position:absolute;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));width:max-content;max-width:calc(100vw - 20px);display:none;text-align:center;background:#1d2b26f7;border:1px solid #ffffff30;border-radius:16px;padding:10px 12px}
#mapcard.open{display:block}#mapcard b{display:block;font:700 18px Georgia,serif}#mapcard small{display:block;font-weight:400;color:#c3d0c8;margin-bottom:8px}
#mapcard div{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#ui #mapcard button.go{background:#c8362c}
#maphint.off{display:none}
@media (max-width:600px){#maphint{font-size:12px;width:90vw}}
`;

// ---- geometry helpers
/** Chains directed edges [[fromKey, toKey], ...] into closed loops of keys. */
function loops(edges) {
  const next = new Map();
  for (const [a, b] of edges) { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); }
  const out = [];
  for (const [start, l] of next) while (l.length) {
    const loop = [start]; let cur = l.pop();
    while (cur !== start) { loop.push(cur); const n = next.get(cur); if (!n?.length) break; cur = n.pop(); }
    out.push(loop);
  }
  return out;
}
function simplify(p, tol) { // Ramer-Douglas-Peucker on [[x, z], ...]
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const todo = [[0, p.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(), dx = p[b][0] - p[a][0], dz = p[b][1] - p[a][1], l = Math.hypot(dx, dz);
    let far = 0, at = 0;
    for (let i = a + 1; i < b; i++) { const d = l > 1e-6 ? Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / l : Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]); if (d > far) { far = d; at = i; } }
    if (far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
const trace = (path, pts) => { pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])); };

/** Outline of all pixels for which test() holds, as one path in world coordinates. */
function traceMask(data, w, test) {
  const m = new Uint8Array(w * w); for (let i = 0; i < m.length; i++) m[i] = test(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) ? 1 : 0;
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < w && m[j * w + i], V = w + 1, edges = [];
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
    if (!m[j * w + i]) continue; const o = j * V + i;
    if (!at(i, j - 1)) edges.push([o, o + 1]);
    if (!at(i + 1, j)) edges.push([o + 1, o + V + 1]);
    if (!at(i, j + 1)) edges.push([o + V + 1, o + V]);
    if (!at(i - 1, j)) edges.push([o + V, o]);
  }
  const path = new Path2D();
  for (const loop of loops(edges)) {
    if (loop.length < 12) continue; // specks
    const pts = loop.map((k) => [k % V - HALF, Math.floor(k / V) - HALF]); pts.push(pts[0]);
    const mid = pts.length >> 1; trace(path, simplify(pts.slice(0, mid + 1), 1).concat(simplify(pts.slice(mid), 1).slice(1))); path.closePath();
  }
  return path;
}

export const map = {
  isOpen: false, k: 1, cx: 0, cz: 0, dirty: true, version: 0, seen: new Map(), pointers: new Map(), cross: { x: 0, y: 0, on: false },

  init(engine, root, onClose) {
    this.onClose = onClose;
    this.engine = engine; const q = this.q = engine.query;
    style(CSS);
    this.canvas = el('canvas'); this.msg = el('div', { id: 'mapmsg', className: 'pill' }); this.hint = el('div', { id: 'maphint', className: 'pill' });
    const btn = button;
    this.box = el('div', { id: 'bigmap' }, this.canvas, el('div', { id: 'mapbtns' }, btn('✕', 'Sluiten (M of Esc)', () => this.close()), btn('+', 'Inzoomen', () => this.zoomAt(1.5)), btn('−', 'Uitzoomen', () => this.zoomAt(1 / 1.5)), btn('◎', 'Naar mijn plek', () => this.recentre()), this.flagButton = btn('⚑', 'Merkteken zetten (P, rechtsklik of lang drukken)', () => this.setPlacing(!this.placing))), this.msg, this.hint);
    this.cardTitle = el('b'); this.cardSub = el('small'); this.cardRow = el('div'); this.cardBox = el('div', { id: 'mapcard', role: 'dialog' }, this.cardTitle, this.cardSub, this.cardRow); this.box.append(this.cardBox);
    root.append(this.box);
    this.listen();
    addEventListener('resize', () => { if (this.isOpen) this.resize(); });
    // shops and cafés are only known for loaded chunks: remember everything seen
    engine.world.onChunk((what, i, j) => {
      if (what !== 'load') return; const b = engine.world.chunkBounds(i, j);
      for (const p of q.pois((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, CHUNK)) this.seen.set(p.id, p);
      this.dirty = true;
    });
    this.city = engine.world.city; this.single = this.city.version === 'world'; [this.x0, this.z0, this.x1, this.z1] = this.city.box; this.pics = new Map(); this.streets = []; this.roadList = [];
    zoek.init(this); ov.init(this); this.hits = [];
    if (!this.single) { this.square = new Path2D(); this.marktName = null; this.city.names().then((l) => this.nameLines(l), (e) => console.warn('names for the map:', e.message)); q.net.on(() => { this.roadsOld = true; }); this.roadsOld = true; return; }
    this.buildVectors();
    const img = new Image();
    img.onload = () => {
      const w = img.width, c = el('canvas', { width: w, height: w }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, w, w).data;
      this.water = traceMask(d, w, (r, gr, b) => Math.abs(r - 70) < 11 && Math.abs(gr - 104) < 11 && Math.abs(b - 112) < 11);
      this.green = traceMask(d, w, (r, gr, b) => gr > r + 11 && gr > b + 9);
      this.changed();
    };
    img.src = `${engine.world.base}map.webp`;
  },
  changed() { this.version++; this.dirty = true; this.base = null; },
  /** Names along streets and water of the whole city, in the form drawStreetNames wants. */
  nameLines(lines) {
    this.streets = lines.map(({ name, kind, pts: f }) => { const pts = [], at = [0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < f.length; i += 2) { const x = f[i], z = f[i + 1]; if (i) at.push(at.at(-1) + Math.hypot(x - f[i - 2], z - f[i - 1])); pts.push([x, z]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { name, kind, pts, at, len: at.at(-1), x0, x1, z0, z1 }; }).filter((l) => l.name && l.kind !== 6).sort((a, b) => ORDER[b.kind] - ORDER[a.kind] || b.len - a.len);
    this.dirty = true;
  },
  /** One picture; null while it is on its way. The last ones used are kept. */
  image(url) {
    let p = this.pics.get(url); if (p) { this.pics.delete(url); this.pics.set(url, p); return p.ok ? p.img : null; }
    p = { img: new Image(), ok: false }; this.pics.set(url, p); p.img.onload = () => { p.ok = true; this.dirty = true; this.baseOld = true; }; p.img.onerror = () => setTimeout(() => this.pics.delete(url), 5000); p.img.decoding = 'async'; p.img.src = url; if (this.pics.size > CACHE) this.pics.delete(this.pics.keys().next().value); return null;
  },
  /** The ground of the whole city from pictures, for the part x0..x1, z0..z1 at s pixels per metre. */
  drawPictures(g, s, x0, z0, x1, z1) {
    const c = this.city, m = c.map; g.imageSmoothingQuality = 'high';
    if (!m) { for (const t of c.tiles.values()) if (t.x + HALF > x0 && t.x - HALF < x1 && t.z + HALF > z0 && t.z - HALF < z1) { const i = this.image(`${t.url}map.webp`); if (i) g.drawImage(i, t.x - HALF, t.z - HALF, HALF * 2, HALF * 2); } if (s > 0.25) this.drawRoads(g, s); return; }
    const best = clamp(Math.floor(Math.log2(1 / s) + 0.35), 0, m.levels.length - 1), seen = [m.levels.length - 1, Math.min(m.levels.length - 1, best + 1), best]; // s: device px per metre. Coarser ones below, so there is always something
    for (const l of new Set(seen)) { const L = m.levels[l], d = m.size * L.mpp; for (let r = Math.max(0, Math.floor((z0 - m.z0) / d)); r < L.rows && m.z0 + r * d < z1; r++) for (let q = Math.max(0, Math.floor((x0 - m.x0) / d)); q < L.cols && m.x0 + q * d < x1; q++) { const u = c.picture(l, q, r), i = u && this.image(u); if (i) g.drawImage(i, m.x0 + q * d, m.z0 + r * d, d, d); } }
  },
  drawRoads(g, s) { if (this.roadsOld) { this.roadsOld = false; this.buildRoads(); } g.lineCap = g.lineJoin = 'round'; for (const r of this.roadList) { g.strokeStyle = r.type === 'car' ? '#fffdf6' : r.type === 'cycle' ? '#f8e3d2' : '#f6f0e2'; g.lineWidth = Math.max(r.w, 1 / s); g.stroke(r.path); } },

  buildRoads() {
    const q = this.q, roads = this.roads = new Map();
    for (const e of q.network(NET.FOOT | NET.CYCLE | NET.CAR)) {
      const type = e.flags & NET.CAR ? 'car' : e.flags & NET.CYCLE ? 'cycle' : 'foot';
      const w = type === 'car' ? clamp(Math.round(e.width || 6), 5, 11) : type === 'cycle' ? 3.5 : 2.5;
      const key = `${type}|${w}`; if (!roads.has(key)) roads.set(key, { type, w, path: new Path2D() });
      trace(roads.get(key).path, e.pts);
    }
    this.roadList = [...roads.values()].sort((a, b) => a.w - b.w);
  },
  buildVectors() {
    const q = this.q; this.buildRoads();
    this.boatOpen = new Path2D(); this.boatCovered = new Path2D();
    for (const r of q.boatRoutes) for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], p = a[2] && b[2] ? this.boatCovered : this.boatOpen; p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); }
    // the Markt outline comes from a raster: smooth the steps, and put the name at the centre of its area
    const ring = q.markt, half = ring.length >> 1, sq = simplify(ring.slice(0, half + 1), 3).concat(simplify(ring.slice(half).concat([ring[0]]), 3).slice(1, -1));
    let area = 0, mx = 0, mz = 0; for (let i = 0, j = sq.length - 1; i < sq.length; j = i++) { const c = sq[j][0] * sq[i][1] - sq[i][0] * sq[j][1]; area += c; mx += (sq[j][0] + sq[i][0]) * c; mz += (sq[j][1] + sq[i][1]) * c; }
    this.marktName = [mx / (3 * area), mz / (3 * area)];
    this.square = new Path2D(); trace(this.square, sq); this.square.closePath();
    this.marked = new Path2D(); for (const m of q.landmarks) if (MARKED.includes(m.id) && m.footprint) { trace(this.marked, m.footprint); this.marked.closePath(); }
    this.streets = this.joinStreets();
  },
  /** Joins the network edges of each street into long lines, for the names. */
  joinStreets() {
    const byName = new Map();
    for (const e of this.q.network(NET.FOOT | NET.CYCLE | NET.CAR)) if (e.name) { if (!byName.has(e.name)) byName.set(e.name, []); byName.get(e.name).push(e); }
    const out = [];
    for (const [name, edges] of byName) {
      const nodes = new Map(), used = new Set();
      for (const e of edges) for (const n of [e.a, e.b]) { if (!nodes.has(n)) nodes.set(n, []); nodes.get(n).push(e); }
      const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (const first of edges) {
        if (used.has(first)) continue; used.add(first);
        let pts = first.pts.slice(), ends = [first.a, first.b];
        for (let side = 0; side < 2; side++) {
          for (;;) { // grow at the tail with the straightest unused edge
            const node = ends[1], dir = angle(pts[pts.length - 2], pts[pts.length - 1]); let best = null, bt = 1.3, bp;
            for (const e of nodes.get(node) ?? []) { if (used.has(e)) continue; const p = e.a === node ? e.pts : e.pts.slice().reverse(), d = angle(p[0], p[1]) - dir, t = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (t < bt) { best = e; bt = t; bp = p; } }
            if (!best) break; used.add(best); pts.push(...bp.slice(1)); ends[1] = best.a === node ? best.b : best.a;
          }
          pts.reverse(); ends.reverse();
        }
        const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
        out.push({ name, pts, at, len: at[at.length - 1], x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
      }
    }
    return out.sort((a, b) => b.len - a.len);
  },
  /** Building outlines from the roof triangles of the distant city, which covers the whole map. */
  buildHouses() {
    const far = this.single && this.engine.world.tiles.get(tileKey(0, 0))?.far; if (this.houses || !far) return;
    const path = new Path2D();
    for (const { m, src: I } of far.parts) {
      const geo = m.geometry; if (!geo.attributes.aP) continue;
      const P = geo.attributes.aP.array, N = geo.attributes.aN.array, ox = m.position.x, oz = m.position.z;
      const keys = new Array(P.length / 4), at = new Map(), edges = new Set();
      const key = (v) => { let k = keys[v]; if (k === undefined) { k = keys[v] = `${P[v * 4]},${P[v * 4 + 1]},${P[v * 4 + 2]}`; at.set(k, [ox + P[v * 4] / 128, oz + P[v * 4 + 2] / 128]); } return k; };
      const add = (a, b) => { if (!edges.delete(`${b}|${a}`)) edges.add(`${a}|${b}`); };
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t]; let b = I[t + 1], c = I[t + 2];
        if (N[a * 4 + 1] < 40) continue; // walls
        const area = (P[b * 4] - P[a * 4]) * (P[c * 4 + 2] - P[a * 4 + 2]) - (P[c * 4] - P[a * 4]) * (P[b * 4 + 2] - P[a * 4 + 2]);
        if (!area) continue; if (area < 0) { const s = b; b = c; c = s; }
        const A = key(a), B = key(b), C = key(c); add(A, B); add(B, C); add(C, A);
      }
      for (const loop of loops([...edges].map((e) => e.split('|')))) { trace(path, loop.map((k) => at.get(k))); path.closePath(); }
    }
    this.houses = path; this.changed();
  },

  /** Draws the vector layers; the context is already in world coordinates with s pixels per metre. */
  drawLayers(g, s, x0 = this.x0, z0 = this.z0, x1 = this.x1, z1 = this.z1) {
    if (!this.single) { this.drawPictures(g, s, x0, z0, x1, z1); return; }
    g.lineCap = g.lineJoin = 'round';
    g.fillStyle = '#ded6c2'; g.fillRect(-HALF, -HALF, HALF * 2, HALF * 2);
    if (this.green) { g.fillStyle = '#b3cd92'; g.fill(this.green); }
    if (this.water) { g.fillStyle = '#7fb6d9'; g.fill(this.water); }
    g.fillStyle = '#efdca4'; g.fill(this.square);
    g.strokeStyle = '#7fb6d9'; g.lineWidth = 4; g.stroke(this.boatOpen);
    g.strokeStyle = '#a89d88'; for (const r of this.roadList) if (r.type !== 'foot') { g.lineWidth = r.w + 1.5 / s; g.stroke(r.path); }
    for (const r of this.roadList) { g.strokeStyle = r.type === 'car' ? '#fffdf6' : r.type === 'cycle' ? '#f8e3d2' : '#f6f0e2'; g.lineWidth = Math.max(r.w, 1 / s); g.stroke(r.path); }
    if (this.houses) { g.fillStyle = '#b4a590'; g.fill(this.houses); g.strokeStyle = '#8b7c68'; g.lineWidth = Math.max(0.25, 0.7 / s); g.stroke(this.houses); }
    g.fillStyle = '#c4705c'; g.fill(this.marked);
    g.setLineDash([3, 3]); g.strokeStyle = '#2f7fb4'; g.lineWidth = Math.max(2, 1.5 / s); g.lineCap = 'butt'; g.stroke(this.boatCovered); g.setLineDash([]);
  },
  /** The map around x,z once, for the minimap: { canvas, x, z, size } (corner and width in metres). */
  minimapBase(x, z) {
    if (this.single) return this.miniOne ??= { get canvas() { return map.wholeBase(); }, x: -HALF, z: -HALF, size: HALF * 2 };
    const D = 640, S = 1280, m = this.mini ??= { canvas: el('canvas', { width: S, height: S }), x: 1e9, z: 1e9, size: D, t: 0 };
    if (Math.abs(x - m.x - D / 2) > 150 || Math.abs(z - m.z - D / 2) > 150 || (this.baseOld && performance.now() - m.t > 400)) {
      this.baseOld = false; m.t = performance.now(); m.x = Math.round(x - D / 2); m.z = Math.round(z - D / 2); const g = m.canvas.getContext('2d'), s = S / D; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#35473f'; g.fillRect(0, 0, S, S); g.setTransform(s, 0, 0, s, -m.x * s, -m.z * s); this.drawLayers(g, s * 0.8, m.x, m.z, m.x + D, m.z + D); this.version++;
    }
    return m;
  },
  wholeBase() {
    if (this.base) return this.base;
    const S = matchMedia('(pointer: coarse)').matches ? 1536 : 2048, c = el('canvas', { width: S, height: S }), g = c.getContext('2d'), s = S / (HALF * 2);
    g.setTransform(s, 0, 0, s, S / 2, S / 2); this.drawLayers(g, s);
    return this.base = c;
  },

  // ---- opening and moving around
  open() {
    if (this.isOpen) return;
    this.buildHouses(); this.isOpen = input.modal = true; this.box.classList.add('open'); this.msg.textContent = ''; this.cross.on = input.usingPad;
    this.pointers.clear(); this.stickX = this.stickY = 0; input.take('ok'); input.take('back'); document.activeElement?.blur();
    this.resize(); this.k = clamp(Math.min(this.w, this.h) / 300, this.minK, MAXK); this.recentre();
    zoek.clear(); this.card(null); this.setPlacing(false); if (!this.single) ov.ensure();
    this.tick = setInterval(() => { ov.refresh(); if (ov.list.length || this.k >= 0.35) this.dirty = true; }, 500); // departures and moving buses
  },
  close() { if (!this.isOpen) return; this.isOpen = input.modal = false; clearInterval(this.tick); clearTimeout(this.tapT); zoek.close(); ov.hide(); this.card(null); this.box.classList.remove('open'); this.pointers.clear(); input.drag.x = input.drag.y = 0; this.onClose(); },
  /** Back or Escape: closes the panel that is open; false when there is none, then the map itself closes. */
  back() { if (ov.hide()) return true; if (zoek.isOpen) { zoek.close(); return true; } if (this.found) { this.card(null); return true; } if (this.placing) { this.setPlacing(false); return true; } return false; },
  help() {
    this.hint.textContent = this.placing ? 'Tik of klik waar het merkteken moet komen' : input.usingPad ? 'Stick: kruis · RT/LT: zoomen · A: erheen · X: merkteken · Y: favorieten · B: sluiten'
      : matchMedia('(pointer: coarse)').matches ? 'Tik: erheen · lang drukken: merkteken · knijpen: zoomen'
        : 'Klik = erheen · rechtsklik = merkteken · scrollen of dubbelklik = zoomen · slepen = schuiven · Esc';
  },
  setPlacing(on) { this.placing = on; this.flagButton.classList.toggle('on', on); this.flagButton.ariaPressed = String(on); this.help(); },
  /** The card at the bottom: a search result or the marker, with what you can do with it. */
  card(found) {
    this.found = found; this.cardBox.classList.toggle('open', !!found); this.hint.classList.toggle('off', !!found); this.dirty = true; if (!found) { if (this.cardBox.contains(document.activeElement)) document.activeElement.blur(); return; }
    ov.hide(); this.cardTitle.textContent = found.name; this.cardSub.textContent = found.sub ?? '';
    const go = button('Teleporteer hierheen', '', () => this.teleport(...(found.van ?? [found.x, found.z]), found.doel), { className: 'go' });
    this.cardRow.replaceChildren(go, found.flag ? button('Merkteken weghalen', '', () => { merk.clear(); this.card(null); }) : button('⚑ Merkteken', 'Merkteken op deze plek', () => this.mark(found.x, found.z, found.name)),
      button('Wissen', 'Kaartje sluiten', () => { this.card(null); zoek.clear(); }));
    go.focus({ preventScroll: true });
  },
  /** Moves the map to a place, with room for the card. */
  lookAt(x, z, k, found) { this.k = clamp(k, this.minK, MAXK); this.cx = x; this.cz = z; this.cross.on = false; this.card(found); },
  mark(x, z, name = '') {
    if (!this.city.inside(x, z)) { this.msg.textContent = 'Daar kan geen merkteken: dat ligt buiten de stad.'; return; }
    merk.set(x, z, name || this.streetNear(x, z)); this.msg.textContent = ''; this.card(null); ov.hide(); this.setPlacing(false); this.dirty = true;
  },
  /** Name of the nearest street, from the lines of names (also far from the player, where nothing else is loaded). */
  streetNear(x, z) {
    let best = 60, name = '';
    for (const s of this.streets) { if (s.kind > 4 || s.x0 > x + best || s.x1 < x - best || s.z0 > z + best || s.z1 < z - best) continue; for (let i = 1; i < s.pts.length; i++) { const [ax, az] = s.pts[i - 1], [bx, bz] = s.pts[i], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best) { best = d; name = s.name; } } }
    return name;
  },
  resize() {
    this.w = this.box.clientWidth || innerWidth; this.h = this.box.clientHeight || innerHeight; this.dpr = devicePixelRatio || 1;
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.minK = Math.min(this.w / (this.x1 - this.x0), this.h / (this.z1 - this.z0)) * 0.95; this.k = clamp(this.k, this.minK, MAXK);
    this.cross.x = this.w / 2; this.cross.y = this.h / 2; this.dirty = true;
  },
  recentre() { const v = player.view ?? player; this.cx = v.x; this.cz = v.z; this.cross.x = this.w / 2; this.cross.y = this.h / 2; this.dirty = true; },
  worldX(sx) { return this.cx + (sx - this.w / 2) / this.k; },
  worldZ(sy) { return this.cz + (sy - this.h / 2) / this.k; },
  pan(dx, dy) { this.cx = clamp(this.cx - dx / this.k, this.x0, this.x1); this.cz = clamp(this.cz - dy / this.k, this.z0, this.z1); this.dirty = true; },
  /** Zoom by a factor, keeping the point under (sx, sy) in place. */
  zoomAt(f, sx = this.w / 2, sy = this.h / 2) {
    const k = clamp(this.k * f, this.minK, MAXK), x = this.worldX(sx), z = this.worldZ(sy);
    this.k = k; this.cx = clamp(x - (sx - this.w / 2) / k, this.x0, this.x1); this.cz = clamp(z - (sy - this.h / 2) / k, this.z0, this.z1); this.dirty = true;
  },
  /** doel: what the player wants to see there (player.teleport). */
  teleport(x, z, doel) {
    if (player.teleport(x, z, undefined, doel)) this.close();
    else this.msg.textContent = this.single ? 'Daar kun je niet heen: dat ligt buiten de binnenstad.' : 'Daar kun je niet heen: dat ligt buiten de stad.';
  },
  /** A click, tap or A button at a screen point. */
  pick(sx, sy) {
    if (this.placing) return this.mark(this.worldX(sx), this.worldZ(sy));
    let hit = null, best = 1; for (const h of this.hits) { const d = Math.hypot(h.x - sx, h.y - sy) / h.r; if (d <= best) { best = d; hit = h; } }
    if (hit?.stop) return ov.show(hit.stop);
    if (hit?.flag) return this.card({ x: merk.at.x, z: merk.at.z, name: 'Merkteken', sub: merk.at.name, flag: true });
    if (ov.hide() || zoek.isOpen || this.found) { zoek.close(); this.card(null); return; } // the first tap only puts the panel away
    this.teleport(this.worldX(sx), this.worldZ(sy));
  },
  /** A tap waits a moment: a second one means zoom in, not go there. */
  tap(sx, sy) {
    const t = performance.now(), l = this.lastTap;
    if (l && t - l.t < 320 && Math.hypot(sx - l.x, sy - l.y) < 30) { clearTimeout(this.tapT); this.lastTap = null; this.zoomAt(2, sx, sy); return; }
    this.lastTap = { t, x: sx, y: sy }; clearTimeout(this.tapT); this.tapT = setTimeout(() => this.pick(sx, sy), 260);
  },

  listen() {
    const c = this.canvas, P = this.pointers;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let moved = 0, multi = false, start = null;
    let press = 0;
    c.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') { const [x, y] = pos(e); this.mark(this.worldX(x), this.worldZ(y)); } });
    c.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return; e.preventDefault(); const p = pos(e); P.set(e.pointerId, p); c.setPointerCapture(e.pointerId); clearTimeout(press); document.activeElement?.blur();
      if (P.size === 1) { start = p; moved = 0; multi = false; if (e.pointerType !== 'mouse') press = setTimeout(() => { if (!multi && moved <= 8 && P.has(e.pointerId)) { multi = true; this.mark(this.worldX(start[0]), this.worldZ(start[1])); navigator.vibrate?.(30); } }, 550); } else multi = true;
    });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId); if (!p) return; const n = pos(e);
      if (P.size === 1) {
        moved = Math.max(moved, Math.hypot(n[0] - start[0], n[1] - start[1]));
        if (moved > 8) { this.pan(n[0] - p[0], n[1] - p[1]); c.classList.add('drag'); this.cross.on = false; }
      } else {
        const [a, b] = [...P.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), mx0 = (a[0] + b[0]) / 2, my0 = (a[1] + b[1]) / 2;
        p[0] = n[0]; p[1] = n[1];
        const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (d0 > 10) this.zoomAt(d1 / d0, mx0, my0); this.pan(mx - mx0, my - my0); return;
      }
      if (moved > 8) { p[0] = n[0]; p[1] = n[1]; }
    });
    const end = (e) => {
      if (!P.delete(e.pointerId)) return; c.classList.remove('drag'); clearTimeout(press);
      if (e.type === 'pointerup' && !multi && moved <= 8) this.tap(...pos(e));
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', (e) => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1); this.zoomAt(Math.exp(-clamp(d, -200, 200) * 0.0022), ...pos(e)); }, { passive: false });
  },

  /** Controller: up and down through the buttons of the open list or panel. */
  focusNext(step) {
    const items = [...this.box.querySelectorAll('#mapsearch li button, #ovpanel.open button, #mapcard.open button')]; if (!items.length) return;
    const i = items.indexOf(document.activeElement); items[i < 0 ? 0 : (i + step + items.length) % items.length].focus();
  },
  /** Called every frame while open: controller and keyboard, then redraw when something changed. */
  update(dt) {
    const down = (c) => input.keys.has(c) ? 1 : 0;
    let x = down('ArrowRight') + down('KeyD') - down('ArrowLeft') - down('KeyA'), y = down('ArrowDown') + down('KeyS') - down('ArrowUp') - down('KeyW');
    let zoom = down('Equal') + down('NumpadAdd') - down('Minus') - down('NumpadSubtract');
    const pads = navigator.getGamepads?.(); let pad = null; if (pads) for (const p of pads) if (p?.connected) { pad = p; break; }
    if (pad) {
      const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0; if (Math.hypot(ax, ay) > 0.18) { x += ax; y += ay; }
      const t = (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0); if (Math.abs(t) > 0.08) zoom += t;
    }
    const c = this.cross;
    if (x || y) {
      c.on = true; const nx = c.x + x * 520 * dt, ny = c.y + y * 520 * dt, mx = Math.min(110, this.w * 0.2), my = Math.min(110, this.h * 0.2);
      c.x = clamp(nx, mx, this.w - mx); c.y = clamp(ny, my, this.h - my); this.pan(c.x - nx, c.y - ny); this.dirty = true;
    }
    if (zoom) this.zoomAt(Math.exp(zoom * 1.6 * dt), c.on ? c.x : this.w / 2, c.on ? c.y : this.h / 2);
    const at = () => [c.on ? c.x : this.w / 2, c.on ? c.y : this.h / 2];
    if (input.take('mark') || (input.usingPad && input.take('help'))) { const [x, y] = at(); this.mark(this.worldX(x), this.worldZ(y)); }
    if (input.usingPad && input.take('use')) zoek.toggleFavourites();
    input.take('use'); input.take('help'); // not for the game behind the map
    const prev = input.take('up'), next = input.take('down');
    if (input.usingPad && (prev || next)) this.focusNext(next ? 1 : -1);
    if (input.take('ok')) { const f = document.activeElement; if (input.usingPad && this.box.contains(f) && f.tagName === 'BUTTON') f.click(); else this.pick(...at()); }
    if (!this.isOpen) return;
    if (this.single && !this.houses) this.buildHouses();
    if (this.dirty) { this.dirty = false; this.draw(); }
  },

  // ---- the big map
  draw() {
    const g = this.canvas.getContext('2d'), { w, h, dpr, k, cx, cz } = this, ox = w / 2 - cx * k, oy = h / 2 - cz * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#35473f'; g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy); this.drawLayers(g, this.single ? k : k * Math.min(dpr, 2), cx - w / 2 / k, cz - h / 2 / k, cx + w / 2 / k, cz + h / 2 / k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const taken = new Map(); // occupied screen boxes, hashed in 64 px cells
    const cells = (b, fn) => { for (let i = Math.floor(b[0] / 64); i <= Math.floor(b[2] / 64); i++) for (let j = Math.floor(b[1] / 64); j <= Math.floor(b[3] / 64); j++) if (fn(i * 4096 + j)) return true; return false; };
    const free = (b) => !cells(b, (c) => taken.get(c)?.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]));
    const take = (b) => cells(b, (c) => { if (!taken.has(c)) taken.set(c, []); taken.get(c).push(b); return false; });
    const inView = (x, y, m = 40) => x > -m && y > -m && x < w + m && y < h + m;
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    const text = (s, x, y, color, size, weight = 600, align = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.strokeStyle = '#fffdf4e6'; g.lineWidth = 3.5; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y); };
    /** Name next to an icon: right, left, below or above; left out when nothing fits. */
    const label = (s, x, y, r, color, size, weight, force) => {
      g.font = `${weight} ${size}px ${FONT}`; const tw = g.measureText(s).width, th = size * 1.2;
      const spots = [[x + r + 3, y], [x - r - 3 - tw, y], [x - tw / 2, y + r + th / 2 + 1], [x - tw / 2, y - r - th / 2 - 1]];
      for (const [lx, ly] of spots) { const b = [lx - 2, ly - th / 2, lx + tw + 2, ly + th / 2]; if (free(b)) { take(b); text(s, lx, ly, color, size, weight); return; } }
      if (force) text(s, spots[0][0], spots[0][1], color, size, weight);
    };

    // things that must always be visible claim their space first
    const v = player.view ?? player, px = ox + v.x * k, py = oy + v.z * k, vehicles = [], hits = this.hits = [];
    take([px - 13, py - 13, px + 13, py + 13]);
    for (const veh of Object.values(player.vehicles)) {
      if (veh === player.vehicle) continue; const x = ox + veh.x * k, y = oy + veh.z * k; if (!inView(x, y)) continue;
      take([x - 7, y - 7, x + 7, y + 7]); vehicles.push([veh, x, y]);
    }
    const flag = merk.at && { x: ox + merk.at.x * k, y: oy + merk.at.z * k }; if (flag) { take([flag.x - 10, flag.y - 26, flag.x + 10, flag.y + 2]); hits.push({ x: flag.x, y: flag.y - 15, r: 18, flag: true }); }

    // stops first, then the buses and trains on the road (those are drawn on top, whatever stands there)
    const signs = [];
    if (!this.single) for (const s of ov.signs(k).slice().sort((a, b) => (b.kind === 'trein') - (a.kind === 'trein') || b.lines.length - a.lines.length)) {
      const x = ox + s.x * k, y = oy + s.z * k; if (!inView(x, y, 10)) continue; const b = [x - 7, y - 7, x + 7, y + 7]; if (s.kind !== 'trein' && !free(b)) continue; take(b); signs.push([s, x, y]);
    }
    const rides = !this.single && k >= 0.35 ? ov.vehicles() : [], moving = [];
    for (const r of rides) { const x = ox + r.x * k, y = oy + r.z * k; if (inView(x, y)) { moving.push([r, x, y]); take([x - 10, y - 10, x + 10, y + 10]); } }

    // landmarks: symbols claim room in the order of the list (the important kinds first), art comes later
    const marks = [], art = [];
    for (const m of this.q.landmarks) {
      const x = ox + m.x * k, y = oy + m.z * k; if (!inView(x, y)) continue; if (m.art) { art.push([m, x, y]); continue; }
      const sym = SYMBOL[m.kind ?? m.soort] ?? (m.id === 'sint-jan' || m.id === 'olv-huisje' ? SYMBOL.kerk : SYMBOL.gebouw); if (!this.single && k < sym[2]) continue;
      marks.push([m, x, y, sym]);
    }
    marks.sort((a, b) => (b[0].id === 'sint-jan') - (a[0].id === 'sint-jan') || a[3][2] - b[3][2]);
    const placedMarks = marks.filter(([, x, y]) => { const b = [x - 9, y - 9, x + 9, y + 9]; if (!free(b)) return false; take(b); return true; });
    // districts from far, neighbourhoods closer by
    if (!this.single && k < 0.9) {
      const districts = k < 0.11, caps = 'letterSpacing' in g; if (caps && districts) g.letterSpacing = '1.5px';
      for (const a of districts ? this.city.meta.districts ?? [] : this.city.areas) {
        const x = ox + a.at[0] * k, y = oy + a.at[1] * k, size = 13, name = districts ? a.name.toUpperCase() : a.name; g.font = `700 ${size}px ${FONT}`; const tw = g.measureText(name).width, b = [x - tw / 2 - 3, y - size / 2 - 2, x + tw / 2 + 3, y + size / 2 + 2];
        if (inView(x, y) && free(b)) { take(b); text(name, x, y, districts ? '#4d3500' : '#6b4a00', size, 700, 'center'); }
      }
      if (caps) g.letterSpacing = '0px';
    }
    for (const [m, x, y, sym] of placedMarks) { this.icon(g, sym[0], x, y, sym[1]); hits.push({ x, y, r: 12 }); if (this.single || k >= Math.max(0.3, sym[2] * 2) || m.id === 'sint-jan') label(SHORT[m.id] ?? m.name, x, y, 9, sym[1], 13, 700, m.id === 'sint-jan'); }
    // the Markt
    const [mx, mz] = this.marktName ?? [0, 0];
    if (this.marktName) { const x = ox + mx * k, y = oy + mz * k, size = clamp(13 + k * 2, 15, 26); g.font = `800 ${size}px ${FONT}`; const tw = g.measureText('Markt').width, b = [x - tw / 2, y - size / 2, x + tw / 2, y + size / 2]; if (inView(x, y) && free(b)) { take(b); text('Markt', x, y, '#6b4a00', size, 800, 'center'); } }
    if (this.single || k >= 0.04) this.drawStreetNames(g, ox, oy, free, take, this.single ? ['Markt'] : []);
    // water names of the first square (the whole city has them as lines)
    const waterAt = new Map();
    if (this.single) for (const r of this.q.boatRoutes) {
      for (let i = 2; i < r.pts.length; i += 5) {
        const x = ox + r.pts[i][0] * k, y = oy + r.pts[i][1] * k; if (!inView(x, y, 0)) continue;
        const done = waterAt.get(r.name) ?? []; if (done.some((p) => Math.hypot(p[0] - x, p[1] - y) < 380)) continue;
        g.font = `italic 600 13px ${FONT}`; const tw = g.measureText(r.name).width, b = [x - tw / 2, y - 8, x + tw / 2, y + 8]; if (!free(b)) continue;
        take(b); g.textAlign = 'center'; g.strokeStyle = '#fffdf4e6'; g.lineWidth = 3.5; g.strokeText(r.name, x, y); g.fillStyle = '#12598c'; g.fillText(r.name, x, y); done.push([x, y]); waterAt.set(r.name, done);
      }
    }
    for (const [s, x, y] of signs) { const r = ov.sign(g, s, x, y, k); hits.push({ x, y, r: r + 9, stop: s }); if (s.kind === 'trein' ? k >= 0.25 : k >= 2.4) label(s.kind === 'trein' ? s.name : s.platform ? `Perron ${s.platform}` : s.name, x, y, r, '#0f3f6b', 11, 700); }
    // art and monuments
    if (k >= 1.4) for (const [m, x, y] of art) { const b = [x - 5, y - 5, x + 5, y + 5]; if (!free(b)) continue; take(b); this.icon(g, 'art', x, y); if (k >= 2.6 && m.name !== 'Kunstwerk') label(m.name, x, y, 5, '#5d3a70', 11, 600); }
    // shops, cafés and restaurants (of the chunks seen so far)
    if (k >= 2.2) {
      const names = [];
      for (const p of this.seen.values()) {
        const color = POI_COLOR[p.cat]; if (!color) continue; const x = ox + p.x * k, y = oy + p.z * k; if (!inView(x, y)) continue;
        const b = [x - 4, y - 4, x + 4, y + 4]; if (!free(b)) continue; take(b);
        g.fillStyle = color; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); g.stroke();
        if (p.name && k >= 3.2) names.push([p, x, y, color]);
      }
      names.sort((a, b) => (a[0].cat === 'food' ? 0 : 1) - (b[0].cat === 'food' ? 0 : 1));
      for (const [p, x, y, color] of names) label(p.name, x, y, 4, color, 11, 600);
    }

    // vehicles, marker, search result and player on top
    for (const [r, x, y] of moving) ov.drawVehicle(g, r, x, y);
    for (const [veh, x, y] of vehicles) {
      g.fillStyle = veh.type === 'boat' ? '#1d79b5' : '#f6c700'; g.strokeStyle = '#1d2b26'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke();
      if (k >= 0.3) label(veh.spec.label, x, y, 7, '#1d2b26', 11, 700);
    }
    if (flag) drawFlag(g, flag.x, flag.y);
    if (this.found && !this.found.flag) { const x = ox + this.found.x * k, y = oy + this.found.z * k; g.beginPath(); g.arc(x, y, 17, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#c8362c'; g.lineWidth = 4; g.stroke(); }
    g.save(); g.translate(px, py); g.rotate(v.h); g.fillStyle = '#e8332a'; g.strokeStyle = '#fff'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore();
    label(player.vehicle ? `Jij (${player.vehicle.spec.label.toLowerCase()})` : 'Jij', px, py, 12, '#b0160e', 13, 800, true);

    if (this.cross.on) {
      const { x, y } = this.cross; g.beginPath(); g.arc(x, y, 11, 0, 7); g.moveTo(x - 20, y); g.lineTo(x - 5, y); g.moveTo(x + 5, y); g.lineTo(x + 20, y); g.moveTo(x, y - 20); g.lineTo(x, y - 5); g.moveTo(x, y + 5); g.lineTo(x, y + 20);
      g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.stroke(); g.strokeStyle = '#c8362c'; g.lineWidth = 2; g.stroke();
    }
  },
  icon(g, kind, x, y, color = '#c8362c') {
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath();
    if (kind === 'art') { g.fillStyle = '#8a4f9e'; g.moveTo(x, y - 5); g.lineTo(x + 5, y); g.lineTo(x, y + 5); g.lineTo(x - 5, y); g.closePath(); g.fill(); g.stroke(); return; }
    g.fillStyle = color; g.arc(x, y, 8, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath();
    const R = (a, b, c, d) => g.rect(x + a, y + b, c, d), P = (...p) => { g.moveTo(x + p[0], y + p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i], y + p[i + 1]); g.closePath(); };
    if (kind === 'kerk') { R(-1.3, -5.5, 2.6, 11); R(-4, -2.8, 8, 2.6); }
    else if (kind === 'station') { g.roundRect(x - 3.5, y - 4.5, 7, 7.5, 2.5); R(-3.5, 3.6, 2, 1.8); R(1.5, 3.6, 2, 1.8); }
    else if (kind === 'toren') P(-3, 5, -2, -2, 0, -6, 2, -2, 3, 5);
    else if (kind === 'kasteel') P(-5, 5, -5, -4, -2.8, -4, -2.8, -2, -1.1, -2, -1.1, -4, 1.1, -4, 1.1, -2, 2.8, -2, 2.8, -4, 5, -4, 5, 5);
    else if (kind === 'molen') { P(-2.5, 5, -1.5, 0, 1.5, 0, 2.5, 5); P(-5, -5, -3.8, -6, 1, -1, -.2, 0); P(5, -5, 3.8, -6, -1, -1, .2, 0); }
    else if (kind === 'brug') P(-5.5, 3, -5.5, -2, 5.5, -2, 5.5, 3, 3, 3, 0, -.5, -3, 3);
    else if (kind === 'sport') g.arc(x, y, 3.6, 0, 7);
    else if (kind === 'zorg') { R(-1.7, -5, 3.4, 10); R(-5, -1.7, 10, 3.4); }
    else for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 2.2 : 5.5; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); }
    g.fill();
  },
  /** Names along the streets, letter by letter, never upside down and never over another name. */
  drawStreetNames(g, ox, oy, free, take, skip) {
    const { w, h, k } = this, size = clamp(10 + k, 11, 15), widths = new Map(), placed = new Map();
    g.font = `600 ${size}px ${FONT}`; g.textAlign = 'center';
    const width = (ch) => { let v = widths.get(ch); if (v === undefined) widths.set(ch, v = g.measureText(ch).width); return v; };
    // candidate spots are fixed in the world, so names do not jump while dragging
    const spacing = Math.pow(2, Math.round(Math.log2(360 / k)));
    for (const s of this.streets) {
      if (skip.includes(s.name) || (s.kind !== undefined && k < FROM[s.kind])) continue;
      if (ox + s.x1 * k < 0 || ox + s.x0 * k > w || oy + s.z1 * k < 0 || oy + s.z0 * k > h) continue;
      if (s.len * k < s.name.length * size * 0.45) continue; // cheap test first: thousands of lines
      const chars = [...s.name], tw = chars.reduce((a, c) => a + width(c), 0), need = tw / k; if (s.len < need * 1.05) continue;
      const water = s.kind === 5;
      const point = (d) => { // world distance along the line to screen position
        let i = 1; while (i < s.at.length - 1 && s.at[i] < d) i++;
        const t = (d - s.at[i - 1]) / (s.at[i] - s.at[i - 1] || 1), a = s.pts[i - 1], b = s.pts[i];
        return [ox + (a[0] + (b[0] - a[0]) * t) * k, oy + (a[1] + (b[1] - a[1]) * t) * k];
      };
      const n = Math.max(1, Math.round(s.len / spacing));
      for (let c = 0; c < n; c++) {
        const mid = (c + 0.5) * s.len / n, d0 = clamp(mid - need / 2, 0, s.len - need), a = point(d0), b = point(d0 + need);
        if (Math.max(a[0], b[0]) < 0 || Math.min(a[0], b[0]) > w || Math.max(a[1], b[1]) < 0 || Math.min(a[1], b[1]) > h) continue;
        const flip = Math.abs(b[0] - a[0]) < 1 ? b[1] > a[1] : b[0] < a[0];
        const same = placed.get(s.name) ?? [], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
        if (same.some((p) => Math.hypot(p[0] - cx, p[1] - cy) < 260)) continue;
        const glyphs = [], boxes = []; let run = 0, first = null, prev = null, ok = true;
        for (const ch of chars) {
          const cw = width(ch), along = (run + cw / 2) / k, d = flip ? d0 + need - along : d0 + along, p = point(d);
          const q0 = point(d - 5 / k), q1 = point(d + 5 / k); let ang = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]); if (flip) ang += Math.PI;
          const turn = (from) => Math.abs(Math.atan2(Math.sin(ang - from), Math.cos(ang - from)));
          if (prev !== null && (turn(prev) > 0.6 || turn(first) > 1.2)) { ok = false; break; }
          first ??= ang; prev = ang; run += cw;
          const r = size * 0.45, box = [p[0] - r, p[1] - r, p[0] + r, p[1] + r]; if (!free(box)) { ok = false; break; }
          boxes.push(box); glyphs.push([ch, p[0], p[1], ang]);
        }
        if (!ok) continue;
        boxes.forEach(take); same.push([cx, cy]); placed.set(s.name, same);
        const d = this.dpr;
        for (let pass = 0; pass < 2; pass++) {
          if (pass) g.fillStyle = water ? '#0f4f7d' : '#33291c'; else { g.strokeStyle = '#fffdf4e6'; g.lineWidth = 3.5; }
          for (const [ch, x, y, ang] of glyphs) {
            const cos = Math.cos(ang) * d, sin = Math.sin(ang) * d; g.setTransform(cos, sin, -sin, cos, x * d, y * d);
            if (pass) g.fillText(ch, 0, 0); else g.strokeText(ch, 0, 0);
          }
        }
        g.setTransform(d, 0, 0, d, 0, 0);
      }
    }
  },
};
