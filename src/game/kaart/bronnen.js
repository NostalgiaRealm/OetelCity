// The credits screen. Sources and licences: CREDITS.md; the first five attributions are required by their licence and must stay visible here.
import { el, button } from './dom.js';

const a = (href, textContent) => el('a', { href, textContent, target: '_blank', rel: 'noopener' });
export function creditsPanel(close) {
  return el('div', { className: 'panel', role: 'dialog', ariaLabel: 'Over en bronnen' }, el('h2', { textContent: 'Bronnen' }),
    el('ul', {},
      el('li', {}, a('https://docs.3dbag.nl/en/copyright/', '© 3DBAG by tudelft3d and 3DGI'), ', ', a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), '. Gebouwvormen, aangepast.'),
      el('li', {}, a('https://www.pdok.nl', 'Luchtfoto: Beeldmateriaal Nederland / PDOK'), ', CC BY 4.0. Dak- en grondkleuren, aangepast.'),
      el('li', {}, a('https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors'), ', ODbL 1.0. Namen, winkels, paden en water.'),
      el('li', {}, a('https://mapservices.prorail.nl', 'Spoordata: ProRail'), ', CC BY 4.0. Sporen, bovenleiding en perrons.'),
      el('li', {}, a('https://www.pdok.nl', 'Percelen: Kadaster'), ', CC BY 4.0. Tuinen en erven.')),
    el('p', { textContent: 'Verder met dank aan:' }),
    el('ul', {},
      el('li', {}, a('https://www.pdok.nl', 'BGT en BAG (Kadaster)'), ' · ', a('https://www.ahn.nl', 'AHN'), ' · ', a('https://www.s-hertogenbosch.nl/opendata/', "Open data gemeente 's-Hertogenbosch")),
      el('li', {}, a('https://docs.ndw.nu/producten/verkeersborden/', 'NDW verkeersborden'), ' · ', a('http://gtfs.ovapi.nl', 'Dienstregeling: NDOV / OVapi'), ' · ', a('http://data.ndovloket.nl', 'Haltes: CHB (NDOV Loket)'), ' · ', a('https://www.pdok.nl', 'Gewaspercelen (RVO)')),
      el('li', {}, 'Alleen bekeken bij het bouwen: ', a('https://commons.wikimedia.org', 'Wikimedia Commons'), ', ', a('https://panoramax.fr', 'Panoramax'), ', ', a('https://kartaview.org', 'KartaView'), ', ', a('https://nl.wikipedia.org', 'Wikipedia')),
      el('li', {}, a('https://threejs.org', 'three.js'), ', MIT')),
    el('p', {}, 'De stadsbestanden mag je hergebruiken: het deel uit OpenStreetMap onder de ', a('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0'), '.', ...(import.meta.env?.PROD ? [' ', a('bronnen.txt', 'Alle bronnen en licenties')] : [])),
    button('Sluiten', 'Bronnen sluiten', close));
}
