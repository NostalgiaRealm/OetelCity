// Search on the map: streets, landmarks, neighbourhoods and places (world.city.search) and ten favourite places. Picking a result moves the map there;
// the card below then has the button to go there.
import { el, style, button } from './dom.js';

const KIND = { wijk: 'Wijk', buurt: 'Buurt', plaats: 'Plaats', bijzonder: 'Bezienswaardigheid', station: 'Station', straat: 'Straat', park: 'Park', water: 'Water', onderwijs: 'School', sport: 'Sport', zorg: 'Zorg', cultuur: 'Cultuur', eten: 'Eten en drinken', winkel: 'Winkel', dienst: 'Voorziening', kunst: 'Kunstwerk', halte: 'Halte', favoriet: 'Favoriet' };
const AREA = new Set(['wijk', 'buurt', 'plaats', 'straat', 'park', 'water', 'halte', 'station', 'favoriet']);
const ZOOM = { wijk: 0.18, buurt: 0.55, plaats: 0.45, park: 0.8, water: 0.6, sport: 1.4, station: 1.6 }; // css px per metre; other results 2.6
// name shown, then how to find it: the names tried in the search list, in order. Coordinates always come from the city data.
const FAVOURITES = [
  ['Markt', null, [18, 48]], ['Centraal Station', ["station 's-hertogenbosch"]], ['Provinciehuis', ['provinciehuis noord-brabant', 'provinciehuis']], ['Bolwoningen', ['bolwoning']],
  ['Stadion De Vliert', ['stadion de vliert']], ['Jeroen Bosch Ziekenhuis', ['jeroen bosch ziekenhuis']], ['Kastelen van Haverleij', ['slot haverleij']],
  ['Citadel', ['citadel']], ['Winkelcentrum Maaspoort', ['winkelcentrum maaspoort']], ['Kerk van Rosmalen', ['sint lambertuskerk rosmalen']],
];
// Too large, too deep or too hidden for the rule in ../aankomst.js: where to stand and what to look at, x and z of both. Chosen from pictures (tools/stad/aankomst.mjs --plek=...).
const VAN = {
  "Stadhuis 's-Hertogenbosch": [-12, 66, -46, 95], 'Provinciehuis Noord-Brabant': [1745, 1150, 1755, 1275], "Station 's-Hertogenbosch": [-562, -120, -640, -128],
  'Jeroen Bosch Ziekenhuis': [-1760, 500, -1850, 440], Bolwoningen: [160, -4450, 202, -4482],
};
const CSS = `
#mapsearch{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));width:min(380px,calc(100vw - 76px - env(safe-area-inset-left) - env(safe-area-inset-right)));display:flex;flex-direction:column;max-height:calc(100% - 20px);z-index:2}
#mapsearch form{display:flex;gap:6px;margin:0}
#mapsearch input{flex:1;min-width:0;font:600 16px system-ui,sans-serif;color:#fbf4e4;background:#1d2b26f7;border:1px solid #ffffff55;border-radius:12px;padding:10px 12px;user-select:text;-webkit-user-select:text}
#mapsearch input::placeholder{color:#b9c6be}#mapsearch input:focus-visible{outline:3px solid #f6c700}
#ui #mapsearch form button{width:46px;padding:0;font-size:20px;background:#1d2b26f7}
#mapsearch ul{list-style:none;margin:6px 0 0;padding:4px;overflow:auto;min-height:0;background:#1d2b26f7;border-radius:12px;border:1px solid #ffffff30}
#mapsearch ul:empty{display:none}
#ui #mapsearch li button{display:block;width:100%;text-align:left;background:none;border:0;border-radius:8px;padding:8px 10px}
#ui #mapsearch li button:hover,#ui #mapsearch li button:focus-visible{background:#ffffff1f}
#mapsearch li small{display:block;font-weight:400;font-size:12px;color:#c3d0c8}#mapsearch li.none{padding:8px 10px;font-weight:500}
`;

export const zoek = {
  init(map) {
    this.map = map; this.city = map.city; style(CSS); this.n = 0;
    this.input = el('input', { type: 'search', placeholder: 'Zoek straat of plek', ariaLabel: 'Zoeken op de kaart', autocomplete: 'off', enterKeyHint: 'search', spellcheck: false });
    this.list = el('ul', { ariaLabel: 'Zoekresultaten' });
    const star = button('★', 'Favoriete plekken', () => this.toggleFavourites());
    this.box = el('div', { id: 'mapsearch' }, el('form', { onsubmit: (e) => { e.preventDefault(); this.enter(); } }, this.input, star), this.list);
    map.box.append(this.box);
    this.input.oninput = () => this.search();
    this.input.onfocus = () => { if (!this.input.value) this.favourites(); else this.search(); };
    this.box.addEventListener('keydown', (e) => this.key(e));
    this.box.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true }); // scroll the list, do not zoom
    if (map.single) this.box.style.display = 'none';
  },
  get isOpen() { return !!this.list.firstChild; },
  close() { this.n++; this.list.replaceChildren(); this.results = []; if (this.box.contains(document.activeElement)) document.activeElement.blur(); },
  async search() {
    const text = this.input.value.trim(), n = ++this.n; if (!text) return this.favourites();
    let found; try { found = await this.city.search(text, 30); } catch { return this.show([], 'De zoeklijst is niet te laden.'); }
    if (n !== this.n) return; const seen = new Set(), out = [];
    for (const r of found) { const k = `${r.name}|${r.kind}|${r.neighbourhood}`; if (!seen.has(k)) { seen.add(k); out.push(r); } if (out.length >= 12) break; }
    this.show(out, 'Niets gevonden.');
  },
  show(results, none) {
    this.results = results;
    this.list.replaceChildren(...(results.length ? results.map((r, i) => el('li', {}, button('', r.name, () => this.pick(i), { ariaLabel: null }))) : [el('li', { className: 'none', textContent: none })]));
    results.forEach((r, i) => this.list.children[i].firstChild.append(r.name, el('small', { textContent: [KIND[r.kind], r.kind !== 'wijk' && r.neighbourhood !== r.name ? r.neighbourhood : '', r.district !== r.name && r.district !== r.neighbourhood ? r.district : ''].filter(Boolean).join(' · ') })));
    this.list.scrollTop = 0;
  },
  pick(i) {
    const r = this.results?.[i]; if (!r) return; this.close(); this.input.value = r.name;
    this.map.lookAt(r.x, r.z, ZOOM[r.kind] ?? 2.6, { x: r.x, z: r.z, van: this.van(r)?.slice(0, 2), doel: this.doel(r), name: r.name, sub: [KIND[r.kind], r.neighbourhood !== r.name ? r.neighbourhood : ''].filter(Boolean).join(' · ') });
  },
  van(r) { return (r.soort ?? r.kind) === 'halte' ? undefined : VAN[r.echt ?? r.name]; },
  /** What the player wants to see when he goes there: a building, a work of art or a shop; null for a street, a park or a neighbourhood, where he just wants to be. */
  doel(r) {
    const v = this.van(r); if (v) return { x: v[2], z: v[3], kind: 'gebouw', name: r.name }; if (AREA.has(r.soort ?? r.kind)) return null;
    const l = this.city.landmarks.find((m) => Math.hypot(m.x - r.x, m.z - r.z) < (m.name === (r.echt ?? r.name) ? 80 : 1)); return { x: r.x, z: r.z, kind: l?.kind ?? r.soort ?? r.kind, top: l?.top, name: r.name };
  },
  /** Enter in the field: the first result (after waiting for a search that is still running). */
  async enter() { if (!this.input.value.trim()) return this.pick(0); await this.search(); this.pick(0); },
  clear() { this.input.value = ''; this.close(); },
  toggleFavourites() { if (this.isOpen && !this.input.value) this.close(); else { this.input.value = ''; this.favourites(); } },
  async favourites() {
    const n = ++this.n; this.found ??= (async () => {
      const out = [];
      for (const [name, tries, at] of FAVOURITES) {
        if (at) { out.push({ name, kind: 'favoriet', x: at[0], z: at[1], neighbourhood: this.city.at(...at).neighbourhood, district: '' }); continue; }
        for (const t of tries) { const hit = (await this.city.search(t, 8)).find((r) => r.kind !== 'halte' && r.kind !== 'straat') ?? (await this.city.search(t, 1))[0]; if (hit) { out.push({ ...hit, name, echt: hit.name, kind: 'favoriet', soort: hit.kind, district: '' }); break; } }
      }
      return out;
    })().catch((e) => { this.found = null; throw e; });
    let list; try { list = await this.found; } catch { return this.show([], 'De zoeklijst is niet te laden.'); }
    if (n === this.n && !this.map.single) this.show(list, 'Nog geen favorieten.');
  },
  /** Arrows through the list, Escape closes it (and only a second Escape closes the map). */
  key(e) {
    const items = [...this.list.querySelectorAll('button')], i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (this.isOpen) this.close(); else { this.input.value = ''; document.activeElement?.blur(); } return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) { e.preventDefault(); const j = i + (e.key === 'ArrowDown' ? 1 : -1); if (j < 0) this.input.focus(); else items[Math.min(j, items.length - 1)].focus(); }
    e.stopPropagation(); // typing does not move the map
  },
};
