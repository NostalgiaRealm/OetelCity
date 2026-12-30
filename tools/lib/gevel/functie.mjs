// What is a building used for, when nobody lives in it? From the register (use and m2 of every address), OpenStreetMap (kind of building, shops and firms), the municipality
// (schools, care, sport, business parks) and the shape of the 3D model. functies() puts the facts in b.g, soortVan() turns them into a type and a finer kind (b.g.sub).
//   hal        hal | units | loods | fabriek | distributie | showroom | garage       kantoor   kantoor | gemeenschap | hotel | politie | brandweer
//   school     school | gym | kinder        zorg   zorg | praktijk       winkel   super | centrum | klein | horeca | tuincentrum      sport   sporthal | clubhuis | tribune
//   kerk, boerderij, stal, kas, trafo, tank (shop of a petrol station), parkeer (car park with decks)
import { osm, laag } from '../raw.mjs';
import { at } from '../ground.mjs';
import { inPoly, inRing } from '../geo.mjs';

const VZ = { 15: 'brandweer', 18: 'politie', 19: 'ziekenhuis', 45: 'buurthuis', 47: 'college', 48: 'college', 49: 'school', 50: 'school', 51: 'school', 53: 'kinder', 54: 'school', 55: 'kinder', 60: 'sporthal', 61: 'zwembad', 62: 'sport' };
export function functies(bs, roof) {
  const byId = new Map(bs.map((b) => [b.id, b])), bij = (p, r = 0) => { if (!p) return null; for (let d = 0; d <= r; d += 1.5) for (let a = 0; a < (d ? 8 : 1); a++) { const o = at(p[0] + d * Math.cos(a * .785), p[1] + d * Math.sin(a * .785)), k = o < 0 ? -1 : roof.id[o]; if (k >= 0) return bs[k]; } return null; };
  for (const b of bs) { b.g.osm = {}; b.g.poi = []; b.g.vz = []; b.g.bt = null; b.g.land = null; }
  for (const e of osm('gebouwen')) { const r = e.tags['ref:bag'], b = (r && byId.get(String(r).padStart(16, '0'))) || bij(e.point ?? (e.line && e.line.reduce((a, p) => [a[0] + p[0] / e.line.length, a[1] + p[1] / e.line.length], [0, 0]))); if (b?.g) Object.assign(b.g.osm, e.tags); }
  for (const e of osm('poi')) { const t = e.tags; if (!t.shop && !t.amenity && !t.office && !t.craft && !t.leisure && !t.tourism && !t.healthcare && !t.man_made && !t.industrial) continue; if (/parking|bench|recycling|waste|vending|bicycle_parking|toilets|post_box|atm/.test(t.amenity ?? '')) continue; const b = bij(e.point, t.amenity === 'fuel' ? 15 : 3); if (b?.g) b.g.poi.push({ t, p: e.point }); }
  for (const [nr, s] of Object.entries(VZ)) for (const o of laag(`gemeente/voorziening_${nr}`)) { const b = bij(o.point, 24); if (b?.g) b.g.vz.push(s); }
  const parken = laag('gemeente/bedrijventerreinen').flatMap((o) => (o.polys ?? []).map((p) => ({ p, n: o.p.NAAM ?? o.p.LAYER }))), land = osm('vlakken').filter((e) => /industrial|commercial|retail|farmyard|greenhouse_horticulture|military|cemetery|allotments/.test(e.tags.landuse ?? '') || /sports_centre|stadium/.test(e.tags.leisure ?? '') || /school|college|hospital/.test(e.tags.amenity ?? '')).flatMap((e) => (e.line ? [e.line] : e.rings ?? []).map((r) => ({ r, s: e.tags.landuse ?? e.tags.leisure ?? e.tags.amenity })));
  for (const b of bs) { if (b.g.woon && b.area < 400) continue; b.g.bt = parken.find((q) => inPoly(b.x, b.y, q.p))?.n ?? null; const l = land.filter((q) => inRing(b.x, b.y, q.r)).map((q) => q.s); b.g.land = l.length ? l : null; }
}
const m2 = (g, re) => g.adr.reduce((a, r) => { const u = String(r[4] ?? '').split(','); return u.some((x) => re.test(x)) ? a + Math.max(8, +r[5] || 0) / u.length : a; }, 0);
/** Type and kind of a building without homes (or with more shops than homes). Returns null when the general rules of soort.mjs hold. */
export function soortVan(b) {
  const g = b.g, o = g.osm, B = o.building ?? '', poi = (re, k) => g.poi.some((e) => (k ? [k] : ['shop', 'amenity', 'office', 'craft', 'leisure', 'tourism', 'healthcare']).some((q) => re.test(e.t[q] ?? ''))), vz = (s) => g.vz.includes(s), a = b.area, h = g.nok, land = (s) => g.land?.includes(s), W = { industrie: m2(g, /industrie/), kantoor: m2(g, /kantoor/), winkel: m2(g, /winkel/), bijeen: m2(g, /bijeenkomst/), zorg: m2(g, /gezondheid/), onderwijs: m2(g, /onderwijs/), sport: m2(g, /sport/), logies: m2(g, /logies/), cel: m2(g, /cel/) }, top = Object.entries(W).sort((p, q) => q[1] - p[1])[0], uit = (soort, sub = soort) => { g.sub = sub; return soort; };
  g.gebruik = W; const thuis = m2(g, /woon/), werkt = g.woon > 0 && g.woon <= 2 && a > 230 && top[1] > thuis * 1.4; // a firm with the home of the owner in it is a firm
  if (poi(/garden_centre/, 'shop') && a > 200 && !g.woon) return uit('winkel', 'tuincentrum');
  if (!g.woon && (b.at?.b3_kas_warenhuis || B === 'greenhouse') && a > 40) return uit('kas');
  if (b.trafo || /transformer|service/.test(B) && a < 40 || o.power === 'substation' && a < 120) return uit('trafo');
  if (g.woon && !werkt) return null;
  if (poi(/^fuel$/, 'amenity') && a < 520 && (W.winkel || W.industrie || !g.nadr)) return uit('tank');
  if (/parkeer|transferium|parking/i.test(o.name ?? '') || /multi-storey/.test(o.parking ?? '') || (B === 'parking' && h > 3) || (poi(/^parking$/, 'amenity') && !W.industrie && !W.kantoor && a > 600 && h > 3)) return uit('parkeer');
  if (a > 1500 && g.nadr === 1 && !g.woon && top[1] === 0 && m2(g, /overige/) > 1000 && (b.year ?? 0) > 1965) return uit('parkeer'); // one address of thousands of square metres with 'other use': in this city always a car park
  if (B === 'grandstand') return uit('sport', 'tribune');
  if (/sports_centre|sports_hall|ice_rink|swimming|riding_hall/.test(`${o.leisure} ${B}`) && a > 300) return uit('sport', h > 5.4 ? 'sporthal' : 'clubhuis');
  if ((land('hospital') || vz('ziekenhuis') || B === 'hospital') && a > 400) return uit('zorg');
  if (vz('brandweer') || B === 'fire_station') return uit('hal', 'brandweer');
  if (B === 'warehouse' && a > 1200 && !W.winkel) return uit('hal', b.year < 1956 ? 'fabriek' : 'distributie'); // drawn on the map as a warehouse, whatever the register calls its use
  const n = top[1] > 0 ? top[0] : null;
  if (!n) { // no address, or only "other use"
    if (g.nadr && a < 32 && h < 4.6 && g.buren.size === 0 && g.kom) return uit('trafo'); if (a < 90) return null;
    if (vz('sporthal') || vz('sport')) return uit('sport', vz('sporthal') ? 'sporthal' : 'clubhuis'); if (vz('school') || land('school')) return uit('school', h > 5 && h < 9 && a < 700 ? 'gym' : 'school'); if (/^010[124]/.test(g.buurtnr ?? '')) return h > 5.5 ? uit('kantoor', 'gemeenschap') : null; if (g.bt || g.kom || land('industrial') || land('military')) return a > 150 ? uit('hal', 'loods') : null; return uit('stal');
  }
  if (n === 'onderwijs' || ((vz('school') || vz('college')) && (n === 'bijeen' || n === 'kantoor'))) return uit('school', vz('college') || a > 3500 ? 'college' : 'school');
  if (n === 'sport' || ((vz('sporthal') || vz('zwembad')) && W.sport)) return uit('sport', h > 5.6 && a > 380 ? 'sporthal' : 'clubhuis');
  if (n === 'zorg') return a < 200 && g.schuin > a * .5 && b.year < 1990 ? null : uit('zorg', a < 420 ? 'praktijk' : 'zorg');
  if (n === 'logies') return a < 170 ? null : uit('kantoor', 'hotel');
  if (n === 'bijeen') { if (vz('kinder') || poi(/kindergarten|childcare/, 'amenity')) return uit('school', 'kinder'); if (vz('sport') || land('sports_centre')) return uit('sport', a > 900 && h > 6 ? 'sporthal' : 'clubhuis'); if (poi(/restaurant|cafe|pub|bar|fast_food|ice_cream|biergarten/, 'amenity')) return uit('winkel', 'horeca'); if (a < 170 && g.schuin > a * .5) return null; return uit('kantoor', 'gemeenschap'); }
  if (n === 'winkel' && poi(/doctors|pharmacy|dentist|clinic/) && W.kantoor + W.zorg > W.winkel * .3 && a > 300) return uit('zorg');
  if (n === 'winkel') { const ns = g.adr.filter((r) => /winkel/.test(r[4])).length; if (poi(/car|motorcycle|furniture|kitchen|bathroom|doityourself|trade|hardware|bed|flooring|wholesale|tiles|carpet|second_hand|sports|garden_furniture/, 'shop') && a > 420 && (g.bt || a > 900)) return uit('hal', 'showroom'); if (poi(/garden_centre/, 'shop')) return uit('winkel', 'tuincentrum'); if (ns >= 4 && a > 600) return uit('winkel', 'centrum'); if (a > 420) return g.bt && !poi(/supermarket|alcohol|chemist|clothes/, 'shop') ? uit('hal', 'showroom') : uit('winkel', 'super'); return uit('winkel', 'klein'); }
  if (n === 'kantoor' || n === 'cel') { if (vz('politie')) return uit('kantoor', 'politie'); if (a < 200 && g.schuin > a * .6 && h < 11 && !g.bt) return null; if ((h < 5 && a > 900 || h < 10.5 && a > 2600) && g.bt) return uit('hal'); return uit('kantoor'); }
  // industry
  if (a < 45 && !g.bt) return g.buren.size ? null : uit('trafo'); if (poi(/^car$|car_repair|motorcycle|car_parts|tyres/, 'shop')) return uit('hal', poi(/^car$|motorcycle/, 'shop') && b.year >= 1965 ? 'showroom' : 'garage'); if (!g.kom && !g.bt && !land('industrial') && g.schuin > a * .5) return uit('stal');
  const ni = g.adr.filter((r) => /industrie|kantoor/.test(r[4])).length; if (ni >= 3 && a / ni < 480) return uit('hal', 'units'); if (b.year < 1956) return uit('hal', 'fabriek'); if ((a > 4500 && b.year >= 1984 && h > 7) || poi(/logistics/, 'office')) return uit('hal', 'distributie'); if (W.kantoor > W.industrie * .8 && h > 8) return uit('kantoor'); return uit('hal');
}
