// Monuments that are lit from below at night. Outline: smallest rectangle round the BAG shape (middle x, z in world metres, turn in degrees, half sizes), y = height of the street, hoog = metres in which the light halves.
// Which buildings are lit in reality: only the front lighting of the Noordbrabants Museum is documented (permit in the municipal gazette, 2017); the others are assumed until there are evening photos.
const L = [
  { naam: 'Sint-Janskathedraal', x: 324.4, z: 141.9, hoek: 83, lang: 31.5, breed: 57.9, y: 6.2, hoog: 26, kleur: [1.0, .72, .42], sterk: .95 },
  { naam: 'Stadhuis', x: -29, z: 118.9, hoek: 57, lang: 31.8, breed: 17.6, y: 6.2, hoog: 14, kleur: [1.0, .74, .46], sterk: .8 },
  { naam: 'De Moriaan', x: -41.2, z: -35.4, hoek: 23, lang: 5.8, breed: 12.3, y: 6.6, hoog: 12, kleur: [1.0, .66, .36], sterk: .8 },
  { naam: 'Noordbrabants Museum', x: 35.6, z: 317.7, hoek: 54, lang: 26.8, breed: 30.5, y: 6.6, hoog: 13, kleur: [1.0, .80, .56], sterk: .7 },
  { naam: 'Jheronimus Bosch Art Center', x: 591.1, z: 160.6, hoek: 80, lang: 25.7, breed: 24.3, y: 6, hoog: 18, kleur: [1.0, .72, .44], sterk: .7 },
];
// Halls that are lit all night, with their own floor height: every window in the box shines and the inside is light. x, z, hoek, lang, breed as above; van/tot = metres NAP.
const BINNEN = [
  { naam: 'Station, hal', x: -621.5, z: -120.5, hoek: 14.2, lang: 17.5, breed: 30, van: 6, tot: 17.7, kleur: [.62, .58, .5] },
  { naam: 'Stationspasserelle', x: -702.6, z: -136.3, hoek: 14.16, lang: 60, breed: 8.6, van: 13.6, tot: 19.4, kleur: [.66, .63, .56] },
];
const f = (v) => Number(v).toFixed(4);
const doos = (l) => { const a = l.hoek * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return `d = w.xz - vec2(${f(l.x)}, ${f(l.z)}); d = abs(vec2(d.x * ${f(c)} + d.y * ${f(q)}, d.y * ${f(c)} - d.x * ${f(q)})) - vec2(${f(l.lang)}, ${f(l.breed)}); b = (1. - smoothstep(0., .8, max(d.x, d.y))) * step(${f(l.van)}, w.y) * step(w.y, ${f(l.tot)});`; };
/** glsl: vec3 binnen(world position) = light inside a lit hall; .r > 0 means that its windows shine too. */
export const BINNENLICHT = `vec3 binnen(vec3 w){ vec3 s = vec3(0.); vec2 d; float b; ${BINNEN.map((l) => `${doos(l)} s += vec3(${l.kleur.map(f).join(', ')}) * b;`).join('\n  ')} return s * uLampAan; }`;
/** glsl: vec3 schijn(world position, normal) = light of the floodlights there. */
export const SCHIJN = `vec3 schijn(vec3 w, vec3 n){ vec3 s = vec3(0.); vec2 d; float b; ${L.map((l) => { const a = l.hoek * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return `d = w.xz - vec2(${f(l.x)}, ${f(l.z)}); d = abs(vec2(d.x * ${f(c)} + d.y * ${f(q)}, d.y * ${f(c)} - d.x * ${f(q)})) - vec2(${f(l.lang)}, ${f(l.breed)}); b = 1. - smoothstep(.6, 2.2, max(d.x, d.y)); if (b > 0.) s += vec3(${l.kleur.map((v) => f(v * l.sterk)).join(', ')}) * b * (.22 + .78 * exp(-max(w.y - ${f(l.y)}, 0.) * ${f(.693 / l.hoog)}));`; }).join('\n  ')}
  return s * (1. - .85 * abs(n.y)) * uLampAan; }`;
