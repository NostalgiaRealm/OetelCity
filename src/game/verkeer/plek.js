// What kind of place is this, and how busy is it at this hour? For everybody who decides how many people, bicycles and cars there are, and who they are.
//   plek.init(engine); plek.tick(dt) every frame
//   plek.bij(x, z)        { winkel, eten, station, school, park, sport, zorg: 0..1 how much of that is near; soort: 'centrum' | 'kantoor' | 'werk' | 'polder' | 'woon'; markt: 0..1 }
//   plek.winkels(e)       shops, bars and restaurants per 100 m along this edge, 0..1 (only known in the loaded chunks): tells the shopping street from the alley behind it
//   plek.nu(naam)         how busy a kind of place is now, 0..1.4: 'winkel' 'eten' 'woon' 'werk' 'park' 'school' 'station' 'auto' 'fiets' 'vracht'
//   plek.uur, plek.week   real time in 's-Hertogenbosch (hour with fraction, 0 = Sunday)
// The kinds come from the search list of the city (names and places of OpenStreetMap and the municipality) and from the names of the neighbourhoods. The numbers per hour are invented,
// after what is usual: shops open until six, on Thursday until nine and on Sunday from twelve; rush hours; school at half past eight. Never empty, because an empty city is no fun.
import { klok } from '../../transit/klok.js';

const U = (s) => s.split(' ').map(Number);
//        0   1   2   3   4   5   6   7   8   9   10  11  12  13  14  15  16  17  18  19  20  21  22  23
const T = {
  winkel: { w: U('.1 .05 .05 .05 .05 .1 .15 .25 .4 .6 .85 .95 1 1 1 1 .95 .8 .5 .4 .35 .3 .25 .15'), d: U('.1 .05 .05 .05 .05 .1 .15 .25 .4 .6 .85 .95 1 1 1 1 1 1 1 .95 .85 .5 .3 .2'), z: U('.2 .15 .1 .05 .05 .1 .12 .2 .4 .75 1 1.2 1.3 1.4 1.4 1.3 1.15 .9 .6 .5 .5 .5 .45 .35'), o: U('.25 .15 .1 .05 .05 .05 .1 .15 .25 .4 .65 .95 1.2 1.3 1.3 1.2 1 .7 .5 .45 .4 .3 .2 .15') },
  eten: { w: U('.3 .15 .05 .05 .05 .05 .1 .15 .3 .4 .5 .6 .85 .8 .6 .6 .7 .9 1 1 .95 .8 .65 .45'), z: U('.8 .6 .35 .1 .05 .05 .1 .15 .3 .45 .6 .8 1 1 1 1 1 1.1 1.25 1.3 1.3 1.2 1.1 1'), o: U('.7 .4 .2 .1 .05 .05 .1 .15 .25 .4 .6 .8 1 1 1 1 1 1 1 .9 .8 .6 .45 .3') },
  woon: { w: U('.1 .05 .05 .05 .05 .15 .4 .85 1 .65 .65 .65 .75 .7 .8 1 1 1 .85 .7 .55 .4 .25 .15'), z: U('.15 .1 .05 .05 .05 .08 .15 .3 .55 .8 .95 1 1 1 1 1 1 .9 .8 .65 .5 .4 .3 .2'), o: U('.15 .1 .05 .05 .05 .05 .1 .2 .4 .65 .85 .95 1 1 1.05 1.05 1 .85 .7 .55 .45 .35 .25 .15') },
  werk: { w: U('.05 .05 .05 .05 .1 .2 .6 1 1 .8 .75 .8 1 .9 .75 .8 1 .9 .5 .25 .15 .1 .1 .05'), z: U('.05 .05 .05 .05 .05 .1 .15 .25 .3 .4 .4 .4 .4 .4 .4 .35 .3 .2 .15 .1 .1 .1 .05 .05'), o: U('.05 .05 .05 .05 .05 .05 .05 .1 .1 .15 .2 .2 .25 .25 .25 .2 .2 .15 .1 .1 .1 .05 .05 .05') },
  park: { w: U('.05 .05 .05 .05 .05 .15 .4 .6 .6 .6 .65 .7 .8 .8 .8 .9 .9 .9 .85 .7 .5 .3 .15 .1'), z: U('.05 .05 .05 .05 .05 .1 .2 .45 .75 1 1.1 1.1 1.1 1.2 1.3 1.3 1.2 1 .8 .6 .4 .25 .15 .1'), o: U('.05 .05 .05 .05 .05 .1 .2 .4 .75 1.05 1.2 1.2 1.2 1.3 1.4 1.4 1.3 1.05 .8 .6 .4 .25 .15 .1') },
  school: { w: U('0 0 0 0 0 0 .05 .5 1.4 .3 .4 .25 .7 .3 .9 1.3 .5 .15 .05 .05 0 0 0 0'), z: U('0 0 0 0 0 0 0 0 .05 .1 .1 .1 .1 .1 .1 .1 .1 .05 0 0 0 0 0 0'), o: U('0 0 0 0 0 0 0 0 .05 .1 .1 .1 .1 .1 .1 .1 .1 .05 0 0 0 0 0 0') },
  station: { w: U('.4 .2 .1 .05 .15 .4 .9 1.3 1.3 .9 .75 .75 .8 .8 .85 1 1.3 1.35 1.1 .85 .7 .65 .6 .5'), z: U('.6 .4 .2 .1 .1 .2 .4 .6 .75 .9 1 1.05 1.1 1.1 1.1 1.1 1.1 1.1 1 .9 .8 .75 .75 .7'), o: U('.5 .3 .15 .05 .05 .1 .3 .45 .55 .7 .85 .95 1 1 1 1.05 1.1 1.15 1.1 1 .85 .75 .6 .45') },
  auto: { w: U('.15 .1 .08 .08 .12 .3 .7 1.05 1.1 .8 .75 .8 .85 .85 .9 1 1.15 1.1 .8 .6 .5 .45 .35 .25'), z: U('.25 .18 .12 .1 .1 .12 .2 .35 .5 .7 .9 1 1 1 1 1 .95 .9 .8 .65 .5 .45 .4 .35'), o: U('.25 .18 .12 .1 .08 .1 .15 .22 .3 .45 .65 .8 .85 .85 .9 .9 .9 .85 .75 .65 .55 .45 .35 .25') },
  fiets: { w: U('.1 .05 .05 .05 .05 .15 .45 1.1 1.3 .75 .65 .65 .8 .75 .9 1.15 1.2 1.15 .85 .65 .5 .45 .35 .2'), z: U('.3 .25 .15 .08 .05 .08 .15 .3 .5 .75 .95 1 1.05 1.1 1.1 1.1 1.05 .95 .8 .65 .55 .5 .45 .4'), o: U('.25 .2 .1 .05 .05 .05 .1 .2 .4 .7 .9 1 1.05 1.1 1.15 1.15 1.05 .9 .7 .55 .45 .4 .3 .2') },
  vracht: { w: U('.2 .15 .15 .2 .4 .7 1 1 .95 1 1 1 .95 1 1 .95 .8 .6 .45 .35 .3 .25 .2 .2'), z: U('.15 .1 .1 .1 .15 .25 .35 .4 .4 .4 .4 .35 .3 .3 .25 .2 .2 .15 .15 .1 .1 .1 .1 .1'), o: U('.05 .05 .05 .05 .05 .05 .08 .1 .1 .1 .1 .1 .1 .1 .1 .1 .1 .12 .15 .15 .2 .2 .2 .2') },
};
const MIN = { winkel: .3, eten: .3, woon: .3, werk: .2, park: .25, school: 0, station: .35, auto: .3, fiets: .3, vracht: .15 }; // the city is never empty
const WERK = /bedrijv|bedrijf|A2 zone|brabantpoort|rietvelden|ertveld|veemarkt|de vutter|binckhorst|groote vliet|kloosterstraat/i, KANTOOR = /paleiskwartier|pettelaarpark|zilverpark|willemspoort/i, CENTRUM = /binnenstad|het zand|de hofstad/i;
const POLDER = /bossche broek|moerputten|henriettewaard|polder|koornwaard|landelijk gebied|engelermeer|vlietdijk|overlaet|heeseind|maasdal/i;
const C = 64, ck = (i, j) => (i + 2048) * 4096 + j + 2048, NAMEN = ['winkel', 'eten', 'station', 'school', 'park', 'sport', 'zorg'];
const VAN = { winkel: 0, eten: 1, station: 2, onderwijs: 3, park: 4, sport: 5, zorg: 6, cultuur: 1 }, VOL = [5, 4, 1, 1, 1, 2, 2]; // so many in the cells around count as 1

export const plek = {
  uur: 12, week: 1, t: 0, raster: new Map(), cache: new Map(), straten: new Map(), versie: 0, lijst: false,
  init(engine) {
    this.engine = engine; this.q = engine.query; this.city = engine.world.city; this.tik(); this.probes = []; this.q.net.on((what, edges) => { if (what === 'remove') for (const e of edges) this.straten.delete(e); });
    this.city.load?.('zoek.ocb').then(({ meta, streams: s }) => { const k = meta.kinds.map((n) => VAN[n] ?? -1); for (let i = 0; i < s.k.length; i++) if (k[s.k[i]] >= 0) this._telt(s.p[i * 2], s.p[i * 2 + 1], k[s.k[i]]); this.lijst = true; this.cache.clear(); this.versie++; }, () => { /* a test city has no search list: use the shops of the loaded chunks */ });
  },
  _telt(x, z, k) { const c = ck(Math.floor(x / C), Math.floor(z / C)); let a = this.raster.get(c); if (!a) this.raster.set(c, a = new Uint8Array(7)); if (a[k] < 250) a[k]++; },
  tik() { const d = klok.delen(); this.uur = d.uur + d.min / 60; this.week = d.week; },
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = 5; const u = this.uur | 0; this.tik(); if (u !== (this.uur | 0)) this.versie++; if (!this.lijst && this.engine.world.chunks.size !== this.gezien) { this.gezien = this.engine.world.chunks.size; this.cache.clear(); this.versie++; } },
  winkels(e) {
    let v = this.straten.get(e); if (v !== undefined) return v; const P = e.pts[e.pts.length >> 1]; if (!this.q.isLoaded(P[0], P[1])) return this.bij(P[0], P[1]).winkel * .5;
    let n = 0; const o = {}, seen = new Set(), stap = Math.max(8, e.len / 12); for (let t = Math.min(4, e.len / 2); t < e.len + .1; t += stap) { this.q.net.at(e, t, o); for (const p of this.q.pois(o.x, o.z, 15)) if ((p.cat === 'shop' || p.cat === 'food') && !seen.has(p)) { seen.add(p); n += p.cat === 'shop' ? 1 : .8; } }
    v = Math.min(1, n / Math.max(30, e.len) * 100 / 7); this.straten.set(e, v); return v;
  },
  /** How busy that kind of place is at this moment. */
  nu(naam) { const t = T[naam], l = this.week === 0 ? t.o ?? t.z : this.week === 6 ? t.z : this.week === 4 ? t.d ?? t.w : t.w, i = this.uur | 0, f = this.uur - i; return Math.max(MIN[naam], l[i] + (l[(i + 1) % 24] - l[i]) * f); },
  /** Schooldays: not in the weekend and not in the weeks around Christmas and in the summer. */
  get schooldag() { const d = klok.delen(), n = d.maand * 100 + d.dag; return this.week > 0 && this.week < 6 && n > 103 && n < 1219 && !(n > 710 && n < 822); },
  bij(x, z) {
    const i = Math.floor(x / C), j = Math.floor(z / C), k = ck(i, j); let r = this.cache.get(k); if (r) return r;
    const som = [0, 0, 0, 0, 0, 0, 0], px = (i + .5) * C, pz = (j + .5) * C;
    if (this.lijst) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = this.raster.get(ck(i + a, j + b)); if (v) for (let n = 0; n < 7; n++) som[n] += v[n] * (a || b ? .5 : 1); }
    else for (const p of this.q.pois(px, pz, 80)) if (p.cat === 'shop') som[0]++; else if (p.cat === 'food') som[1]++;
    const buurt = this.city.at(px, pz).neighbourhood; r = { soort: 'woon', buurt };
    NAMEN.forEach((n, m) => { r[n] = Math.min(1, som[m] / VOL[m]); });
    for (const l of this.city.landmarks) if (l.kind === 'station' && Math.hypot(l.x - px, l.z - pz) < 170) r.station = 1;
    r.markt = Math.max(0, 1 - Math.max(0, Math.hypot(px, pz) - 60) / 120); // the Markt is the origin of the city
    if (KANTOOR.test(buurt)) r.soort = 'kantoor'; else if (WERK.test(buurt)) r.soort = 'werk'; else if (POLDER.test(buurt)) r.soort = 'polder'; else if (CENTRUM.test(buurt) || (!buurt && Math.hypot(px, pz) < 600)) r.soort = 'centrum';
    if ((r.soort === 'woon' || r.soort === 'werk') && this.q.hasTile(px, pz) && r.winkel + r.eten + r.school < .3) { let len = 0; for (const e of this.q.net.near(px, pz, 160, 7, this.probes)) len += e.len; if (len < 900) r.soort = 'polder'; } // few roads and paths around: open country
    if (this.q.hasTile(px, pz)) this.cache.set(k, r); return r;
  },
};
