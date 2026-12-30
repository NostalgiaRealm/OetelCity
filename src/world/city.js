// What the browser knows about the whole city: which tiles exist and where their files are, districts and neighbourhoods, the search list, names along
// lines and the map pictures. No three.js. File formats: docs/city.md, "City files".
//
//   world.city.at(x, z)            { neighbourhood, district } (names, '' outside the municipality)
//   world.city.box                 [x0, z0, x1, z1] of everything there is
//   world.city.has(tx, ty)         does this tile exist?
//   world.city.inside(x, z, m)     is x,z inside the city, at least m metres from its edge?
//   world.city.landmarks           [{ id, name, kind, x, z, y, top? }] of the whole city
//   await world.city.search(text, n)   best matches [{ name, kind, x, z, neighbourhood, district }], names that start with the text first
//   await world.city.names()       lines with names for a map: [{ name, kind, pts: [x, z, x, z, ...] }]
//   world.city.map                 { size, x0, z0, levels: [{ mpp, cols, rows }] } or null; world.city.picture(level, col, row) = address of a picture or null
import { haalJson } from '../core/haal.js';
import { HALF } from './format.js';
import { TILE, tileX, tileY, tileKey } from './heights.js';

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`´-]/g, ' ').replace(/\s+/g, ' ').trim();
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };

export class City {
  constructor(base, meta) {
    this.base = base; this.meta = meta; this.version = meta.version ?? ''; this.tiles = new Map(); let b = [1e9, 1e9, -1e9, -1e9];
    for (const t of meta.tiles) { const [tx, ty] = t.t ?? (Array.isArray(t) ? t : t.split('_').map(Number)), x = tx * TILE, z = -ty * TILE; this.tiles.set(tileKey(tx, ty), { tx, ty, id: tileKey(tx, ty), key: `${tx}_${ty}`, x, z, url: base + (t.dir ?? `t/${tx}_${ty}/`), files: t.files ?? {}, chunks: t.chunks ?? null, h: t.h ?? [0, 12] }); b = [Math.min(b[0], x - HALF), Math.min(b[1], z - HALF), Math.max(b[2], x + HALF), Math.max(b[3], z + HALF)]; }
    this.box = b; this.map = meta.map ?? null; this.areas = (meta.neighbourhoods ?? []).map((n, i) => { const o = { ...n, i, bb: [1e9, 1e9, -1e9, -1e9] }; for (const r of n.rings) for (let k = 0; k < r.length; k += 2) { o.bb[0] = Math.min(o.bb[0], r[k]); o.bb[1] = Math.min(o.bb[1], r[k + 1]); o.bb[2] = Math.max(o.bb[2], r[k]); o.bb[3] = Math.max(o.bb[3], r[k + 1]); } return o; });
  }
  /** Finds the city: the version in public/stad.json (or ?stad=version), otherwise the single square of the first version in public/world/. */
  static async open(root) {
    const get = (u) => haalJson(u, { cache: 'no-cache' }).catch(() => null);
    const want = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('stad'), v = want && /^[\w.-]+$/.test(want) ? want : (await get(`${root}stad.json`))?.version;
    if (v) { const base = `${root}stad/${v}/`, m = await get(`${base}stad.json`); if (m?.tiles?.length) { const c = new City(base, m); c.version = v; if (!want) c.newest = async () => (await get(`${root}stad.json`))?.version; return c; } console.warn(`city ${v} not found, using the single square`); }
    return new City(`${root}world/`, { version: 'world', tiles: [{ t: [0, 0], dir: '' }] });
  }
  has(tx, ty) { return this.tiles.has(tileKey(tx, ty)); }
  tile(x, z) { return this.tiles.get(tileKey(tileX(x), tileY(z))); }
  inside(x, z, m = 0) { return this.tiles.has(tileKey(tileX(x - m), tileY(z - m))) && (!m || (this.tiles.has(tileKey(tileX(x + m), tileY(z - m))) && this.tiles.has(tileKey(tileX(x - m), tileY(z + m))) && this.tiles.has(tileKey(tileX(x + m), tileY(z + m))))); }

  _area(x, z) { const l = this._last; if (l && x > l.bb[0] && x < l.bb[2] && z > l.bb[1] && z < l.bb[3] && l.rings.some((r) => inRing(x, z, r))) return l; for (const a of this.areas) if (x > a.bb[0] && x < a.bb[2] && z > a.bb[1] && z < a.bb[3] && a.rings.some((r) => inRing(x, z, r))) return this._last = a; return null; }
  /** Neighbourhood and district at a place. */
  at(x, z) { const a = this._area(x, z); return { neighbourhood: a?.name ?? '', district: a ? this.meta.districts?.[a.d]?.name ?? '' : '' }; }
  get landmarks() { return this.meta.landmarks ?? []; }
  get spawns() { return this.meta.spawns?.player ?? []; }

  // ---- search list and names: loaded when somebody asks for them (load is set by the world: file name -> {meta, streams})
  async _list() { return this._found ??= this.load('zoek.ocb').then(({ meta, streams: s }) => { const o = []; for (let i = 0; i < s.n.length; i++) { const a = s.b[i] ? this.areas[s.b[i] - 1] : null, name = meta.names[s.n[i]]; o.push({ name, plain: plain(name), kind: meta.kinds[s.k[i]], rank: s.k[i], x: s.p[i * 2], z: s.p[i * 2 + 1], neighbourhood: a?.name ?? '', district: a ? this.meta.districts?.[a.d]?.name ?? '' : '' }); } return o; }).catch((e) => { this._found = null; throw e; }); }
  async search(text, n = 12) {
    const q = plain(text); if (!q) return []; const words = q.split(' '), out = [];
    for (const e of await this._list()) { let s; if (e.plain === q) s = 0; else if (e.plain.startsWith(q)) s = 1; else if (e.plain.includes(` ${q}`)) s = 2; else if (words.every((w) => e.plain.includes(w) || plain(e.neighbourhood).startsWith(w))) s = 3; else continue; out.push([s * 100 + e.rank + e.name.length / 100, e]); }
    return out.sort((a, b) => a[0] - b[0]).slice(0, n).map((e) => e[1]);
  }
  async names() { return this._names ??= this.load('namen.ocb').then(({ meta, streams: s }) => Array.from(s.n, (n, i) => ({ name: meta.names[n], kind: s.k[i], pts: s.p.subarray(s.o[i] * 2, (s.o[i + 1] ?? s.p.length / 2) * 2) }))).catch((e) => { this._names = null; throw e; }); }
  picture(level, col, row) { const l = this.map?.levels[level]; return !l || col < 0 || row < 0 || col >= l.cols || row >= l.rows || (l.has && l.has[row * l.cols + col] !== '1') ? null : `${this.base}kaart/${level}/${col}_${row}.webp`; }
}
