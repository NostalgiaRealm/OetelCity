// Reads data/stijl/*.json, checks the words in it and works out which rules hold for a building. Format: data/stijl/README.md.
import fs from 'node:fs';
import { hash, inRing } from '../geo.mjs';
import { OFF } from '../../config.mjs';

const NAAM = { wit: '#f1efe8', creme: '#ece4cf', 'crème': '#ece4cf', zwart: '#26272a', antraciet: '#3a3f44', grijs: '#8d9193', lichtgrijs: '#c9cac7', donkergrijs: '#565a5d', groen: '#2f5d46', donkergroen: '#1f3d2e', blauw: '#33507a', donkerblauw: '#24344f', rood: '#8f2f2a', bruin: '#5b4334', geel: '#d8b356', beige: '#cdbb98', oranje: '#c06a35', donker: '#3a3f44', zink: '#9aa0a3', hout: '#8a6240', beton: '#bdb9ae', steen: '#a59f92', roze: '#c99a8c', lichtblauw: '#8fb0c6' };
/** '#rrggbb' or a Dutch colour name to [r, g, b]; null when it is neither. */
export function kleur(s) { if (Array.isArray(s) && typeof s[0] === 'number') return s; const h = NAAM[String(s ?? '').toLowerCase()] ?? s, m = /^#([0-9a-f]{6})$/i.exec(h ?? ''), k = /^#([0-9a-f]{3})$/i.exec(h ?? ''); if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); return k ? [...k[1]].map((c) => parseInt(c + c, 16)) : null; }
const lijst = (v) => v == null ? null : Array.isArray(v) ? v : [v];

export const WOORDEN = {
  type: 'rij hoek tweekap vrijstaand boven-beneden portiek galerij appartementen toren winkel kantoor hal school zorg sport kerk boerderij stal kas trafo tank parkeer garage schuur bijgebouw huis flat',
  muur: 'baksteen pleister hout schroot paneel beton grindbeton metaal damwand sandwich zink glas natuursteen leien pannen tegel', voeg: 'licht donker', plek2: 'boven begane top topgevel kopgevel achter borstwering tussen plint erker dakkapel uitbouw trap kantoor hoog',
  dak: 'pan pan-vlak lei bitumen grind metaal zink riet golfplaat groen glas', ramen: 'groot klep breed staand schuif roeden strook vierkant frans glasinlood',
  deel: 'deur raam raam-breed raam-smal raam-frans raam-klein raam-hoog strook erker garage garage-dubbel berging winkel entree trap schuifpui tuindeur achterdeur keukenraam balkondeur loggia blind',
  zij: 'blind klein raam', balkon: 'geen balkon doorlopend loggia galerij frans', hek: 'spijlen paneel glas beton steen', plek: 'voor achter beide', luifel: 'geen deur doorlopend portiek afdak',
  dakrand: 'wit donker zink hout beton steen geen', schoorsteen: 'true false hoog', extra: 'rollaag spekband speklagen siermetselwerk erker penant latei luiken glasinlood boog trap betonband zonwering hoekblokken carport kopramen neggekant',
  voortuin: 'tegels gras heg hek muurtje geen',
}; for (const k in WOORDEN) WOORDEN[k] = new Set(WOORDEN[k].split(' '));
const VELDEN = 'muur muur2 dak kozijn draai deur garage travee spiegel ramen begane boven achter achterboven zij balkon luifel dakkapel dakraam dakrand boeihoogte overstek schoorsteen extra voortuin'.split(' '), WAAR = 'buurt straat vlak pand nummer even jaar type lagen dak'.split(' ');

/** All rules of all files: { regels: [{ waar, kans, stijl, bron, prio, nr }], fouten: [text] }. */
export function leesStijlen(dir) {
  const regels = [], fouten = []; for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []) {
    let j; try { j = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')); } catch (e) { fouten.push(`${f}: no valid JSON (${e.message})`); continue; }
    (j.regels ?? []).forEach((r, i) => {
      const plaats = `${f} rule ${i + 1}`, zeg = (t) => fouten.push(`${plaats}: ${t}`), w = r.waar ?? {}, s = {}, woord = (v, set, wat) => { for (const x of lijst(v) ?? []) if (!WOORDEN[set].has(String(x))) zeg(`unknown ${wat} '${x}'`); }, col = (v, wat) => { const o = (lijst(v) ?? []).map((c) => { const k = kleur(c); if (!k) zeg(`${wat}: no colour '${c}'`); return k; }).filter(Boolean); return o.length ? o : null; };
      for (const k of Object.keys(w)) if (!WAAR.includes(k)) zeg(`unknown condition '${k}'`); for (const k of Object.keys(r.stijl ?? {})) if (!VELDEN.includes(k)) zeg(`unknown field '${k}'`);
      woord(w.type, 'type', 'type'); const st = r.stijl ?? {};
      if (st.muur) { woord(st.muur.soort, 'muur', 'wall'); s.muur = { ...st.muur, kleur: col(st.muur.kleur, 'muur') }; for (const k of ['soort', 'kleur']) if (s.muur[k] == null) delete s.muur[k]; }
      if (st.muur2) s.muur2 = lijst(st.muur2).map((m) => { woord(m.soort, 'muur', 'wall'); woord(m.plek, 'plek2', 'place'); return { soort: m.soort, plek: lijst(m.plek) ?? ['boven'], kleur: col(m.kleur, 'muur2') }; });
      if (st.dak) { woord(st.dak.soort, 'dak', 'roof'); s.dak = { ...st.dak, kleur: col(st.dak.kleur, 'dak') }; for (const k of ['soort', 'kleur']) if (s.dak[k] == null) delete s.dak[k]; }
      for (const k of ['kozijn', 'draai', 'deur', 'garage']) if (st[k] != null) s[k] = col(st[k], k); else if (k === 'draai' && st[k] === null) s[k] = null; // null: moving parts in the colour of the frame, also where the general style gives them their own
      for (const k of ['begane', 'boven', 'achter', 'achterboven']) if (st[k] != null) { woord(st[k], 'deel', 'part'); s[k] = lijst(st[k]).map(String).filter((x) => WOORDEN.deel.has(x)); if (!s[k].length) delete s[k]; }
      for (const k of ['ramen', 'zij', 'luifel']) if (st[k] != null) { woord(st[k], k, k); s[k] = String(st[k]); }
      if (st.balkon != null) { const b = typeof st.balkon === 'string' ? { soort: st.balkon } : { ...st.balkon }; woord(b.soort, 'balkon', 'balcony'); woord(b.hek, 'hek', 'railing'); woord(b.plek, 'plek', 'side'); if (b.kleur) b.kleur = col(b.kleur, 'balkon')?.[0]; s.balkon = b; }
      if (st.dakkapel != null) s.dakkapel = typeof st.dakkapel === 'object' ? { ...st.dakkapel, kleur: st.dakkapel.kleur && kleur(st.dakkapel.kleur) } : { voor: +st.dakkapel };
      if (st.dakrand != null) { if (!WOORDEN.dakrand.has(st.dakrand) && !kleur(st.dakrand)) zeg(`unknown eaves '${st.dakrand}'`); s.dakrand = st.dakrand; }
      if (st.schoorsteen != null) { woord(st.schoorsteen, 'schoorsteen', 'chimney'); s.schoorsteen = st.schoorsteen; }
      if (st.extra != null) { woord(st.extra, 'extra', 'extra'); s.extra = lijst(st.extra); }
      for (const k of ['travee', 'overstek', 'dakraam', 'boeihoogte']) if (st[k] != null) { if (!(+st[k] >= 0)) zeg(`${k} is not a number`); else s[k] = +st[k]; }
      for (const k of ['spiegel', 'voortuin']) if (st[k] != null) s[k] = st[k];
      const waar = { buurt: lijst(w.buurt), straat: lijst(w.straat), pand: lijst(w.pand)?.map(String), nummer: w.nummer, even: w.even, jaar: w.jaar && lijst(w.jaar), type: lijst(w.type), lagen: w.lagen != null ? lijst(w.lagen) : null, dak: w.dak, vlak: w.vlak ? w.vlak.map(([x, z]) => [x - OFF.x, -z - OFF.y]) : null };
      regels.push({ waar, kans: r.kans ?? 1, stijl: s, bron: plaats, naam: j.naam ?? f, nr: regels.length, prio: waar.pand ? 4 : waar.straat ? 3 : waar.vlak ? 2 : waar.buurt ? 1 : 0 });
    });
  }
  return { regels, fouten };
}

const HUIS = ['rij', 'tweekap', 'vrijstaand'], FLAT = ['portiek', 'galerij', 'appartementen', 'toren'], gelijk = (a, b) => String(a ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`.]/g, '').trim() === String(b ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`.]/g, '').trim();
const veel = (l, f) => { let n = 0; for (const b of l) if (f(b)) n++; return n * 2 >= l.length && n > 0; };
const pastSoort = (g, t) => t.some((x) => x === g.soort || (x === 'hoek' && g.hoek) || (x === 'huis' && HUIS.includes(g.soort)) || (x === 'flat' && FLAT.includes(g.soort)));

/** The rules that hold for building b, from general to specific. */
export function regelsVoor(b, regels) {
  const g = b.g, B = g.blok, uit = []; for (const r of regels) {
    const w = r.waar; if (w.pand && !w.pand.includes(b.id)) continue; if (w.type && !pastSoort(g, w.type)) continue;
    if (w.buurt && !w.buurt.some((n) => gelijk(n, B.buurt))) continue; if (w.straat && !veel(B.leden, (q) => w.straat.some((n) => q.g.adr.some((a) => gelijk(a[0], n))))) continue;
    if (w.nummer && !veel(B.leden, (q) => q.g.nrs.some((n) => n >= w.nummer[0] && n <= (w.nummer[1] ?? w.nummer[0])))) continue; if (w.even != null && !veel(B.leden, (q) => q.g.nrs.length && (q.g.nrs[0] % 2 === 0) === w.even)) continue;
    if (w.jaar && (B.jaar < w.jaar[0] || B.jaar > (w.jaar[1] ?? w.jaar[0]))) continue; if (w.vlak && !veel(B.leden, (q) => inRing(q.g.c[0], q.g.c[1], w.vlak))) continue;
    if (w.lagen && (B.lagen < w.lagen[0] || B.lagen > (w.lagen[1] ?? w.lagen[0]))) continue; if (w.dak && (w.dak === 'plat') !== !!B.plat) continue;
    if (r.kans < 1 && hash(`${B.id}/${r.bron}`) / 4294967296 >= r.kans) continue; uit.push(r);
  }
  return uit.sort((p, q) => p.prio - q.prio || p.nr - q.nr);
}
/** Lays styles over each other; a later one wins per field (muur, dak and balkon are merged by their parts). */
export function samen(...stijlen) { const o = {}; for (const s of stijlen) for (const [k, v] of Object.entries(s ?? {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? { ...o[k], ...v } : v; return o; }
