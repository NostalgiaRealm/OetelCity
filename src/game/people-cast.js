// Who is in town: looks by age and type, the groups they walk in and the local characters. All faces are invented.
import { FACES } from './people-faces.js';
import { HOLD } from './people.js';

const pick = (a) => a[Math.random() * a.length | 0];
const range = (a, b) => a + Math.random() * (b - a);
const chance = (p) => Math.random() < p;

const COATS = [0xb23a2c, 0x2d5fa8, 0xd9a21e, 0x2f7a52, 0x7a3a80, 0xd86a90, 0x26344d, 0xe8e4d8, 0x2f8f8a, 0xb45a28, 0x4a4f57, 0x8aa048, 0x161a22, 0x9a7a5a, 0x6a1f30];
const SHIRTS = [0xf4f2ee, 0x2d5fa8, 0xc8362c, 0xf0b41e, 0x3aa6a0, 0x222428, 0xe86f9a, 0x9ab84a];
const TROUSERS = [0x26344d, 0x1f2125, 0x5a4a3a, 0x3f5a80, 0x6a7a94, 0x777d85, 0x8a7a5a, 0x2e3d2a];
const BRIGHT = [0xe8323c, 0xf6c700, 0x35a853, 0x3a78d8, 0xf07f1e, 0xd84a9a, 0x7a4ac0, 0x2fb8c0];
const DOGS = [0x8a5a2a, 0x2a2420, 0xd8c8a8, 0xb07a3a, 0xe8e4dc];
const OET = [0xd5202c, 0xf7f4ea, 0xf6c700];
const KIEL = 0x1f3a8a; // the blue farmer's smock of Oeteldonk

const HAIR_M = ['short', 'short', 'short', 'quiff', 'quiff', 'none', 'curls', 'bald'];
const HAIR_F = ['long', 'long', 'bob', 'bob', 'bun', 'pony', 'pony', 'curls', 'short'];

const facesOf = (age, sex) => FACES.map((f, i) => i).filter((i) => FACES[i].age === age && (!sex || FACES[i].sex === sex));
const POOL = { childm: facesOf('child', 'm'), childf: facesOf('child', 'f'), adultm: facesOf('adult', 'm'), adultf: facesOf('adult', 'f'), oldm: facesOf('old', 'm'), oldf: facesOf('old', 'f') };
const next = {};
/** Walks through the faces of a kind, so neighbours rarely share one. */
const faceFor = (age, sex) => { const k = age + sex, l = POOL[k]; next[k] = (next[k] ?? (Math.random() * l.length | 0)) + 1; return l[next[k] % l.length]; };

/**
 * A look for one person. age: 'toddler' | 'child' | 'teen' | 'adult' | 'old'. Anything in `over` wins.
 * Children and teenagers get `child: true`: later features (violence) must never target them.
 */
export function makeLook(age = 'adult', sex = chance(0.5) ? 'm' : 'f', over = {}) {
  const child = age === 'toddler' || age === 'child' || age === 'teen';
  const face = over.face ?? faceFor(age === 'old' ? 'old' : child ? 'child' : 'adult', sex), f = FACES[face];
  const L = { age, sex, child, face, skin: f.skin, hairColor: f.hair, lean: 0, headScale: 1, items: [], body: 'jacket', hair: 'short', top: pick(COATS), bottom: pick(TROUSERS), accent: pick(BRIGHT), height: 1, width: 1, speed: 1.25, swing: 0.46, armL: null, armR: null, bob: 0.018 };
  const woman = sex === 'f';
  if (age === 'toddler') { L.height = range(0.5, 0.58); L.width = L.height * 1.18; L.headScale = 1.42; L.speed = 0.8; L.swing = 0.6; L.bob = 0.03; L.hair = pick(woman ? ['pony', 'bob', 'curls'] : ['short', 'curls', 'none']); L.body = 'jacket'; L.top = pick(BRIGHT); if (chance(0.4)) L.hair = 'beanie'; }
  else if (age === 'child') { L.height = range(0.64, 0.8); L.width = L.height * 1.05; L.headScale = 1.26; L.speed = range(1.0, 1.35); L.swing = 0.6; L.bob = 0.035; L.hair = pick(woman ? ['pony', 'long', 'bob', 'bun', 'curls'] : ['short', 'quiff', 'curls', 'short', 'cap']); L.body = woman && chance(0.4) ? 'skirt' : chance(0.3) ? 'sport' : 'jacket'; L.top = pick(BRIGHT); if (chance(0.35)) L.items.push('backpack'); }
  else if (age === 'teen') { L.height = range(0.86, 0.97); L.width = L.height * 0.9; L.headScale = 1.08; L.speed = range(1.2, 1.55); L.hair = pick(woman ? ['long', 'long', 'pony', 'bun'] : ['quiff', 'short', 'curls', 'cap', 'beanie']); L.body = chance(0.45) ? 'sport' : woman ? 'woman' : 'jacket'; if (chance(0.4)) L.items.push('backpack'); if (chance(0.25)) { L.items.push('phone'); L.armR = HOLD.phone; L.lean = 0.08; } }
  else {
    L.height = woman ? range(0.9, 1.01) : range(0.96, 1.09); L.width = range(0.88, 1.22) * (woman ? 0.96 : 1.02); L.speed = range(1.05, 1.5);
    L.body = woman ? pick(['woman', 'woman', 'coat', 'skirt', 'jacket', 'coat', 'sport']) : pick(['jacket', 'jacket', 'jacket', 'coat', 'coat', 'suit', 'sport']);
    L.hair = pick(woman ? HAIR_F : HAIR_M);
    if (woman && [0, 1].includes(face % 7) && f.skin < 0xd90000) L.hair = 'hijab';
    else if (f.skin < 0x900000) L.hair = pick(woman ? ['afro', 'bun', 'curls', 'long'] : ['none', 'afro', 'short', 'curls']);
    else if (chance(0.14)) L.hair = pick(['cap', 'beanie']);
    if (age === 'old') {
      L.height *= 0.96; L.speed = range(0.65, 0.95); L.swing = 0.28; L.bob = 0.01; L.lean = chance(0.55) ? range(0.1, 0.3) : 0.03;
      L.hair = woman ? pick(['curls', 'curls', 'bob', 'bun']) : pick(['bald', 'short', 'flatcap', 'flatcap', 'bald']);
      L.body = woman ? pick(['coat', 'skirt', 'coat']) : pick(['coat', 'jacket', 'suit']); L.top = pick([0x8a7a66, 0x4a5568, 0x6a1f30, 0x2e4a3a, 0xb0a894, 0x34384a, 0x7a6a8a]);
      const r = Math.random();
      if (r < 0.2) { L.items.push('stick'); L.armR = HOLD.stick; L.speed = 0.65; L.lean = 0.24; } else if (r < 0.34) { L.items.push('rollator'); L.armL = L.armR = HOLD.push; L.speed = 0.55; L.lean = 0.3; L.swing = 0.22; }
    }
    if (L.armR === null) {
      const r = Math.random();
      if (r < 0.14) L.items.push('bag'); else if (r < 0.22) L.items.push('tote'); else if (r < 0.32) { L.items.push('phone'); L.armR = HOLD.phone; } else if (r < 0.36) { L.items.push('umbrella'); L.armR = HOLD.umbrella; }
      else if (r < 0.4 && !L.items.length) { L.items.push('dog'); L.armR = HOLD.lead; L.accent = pick(DOGS); }
    }
    if (chance(0.16) && !L.items.includes('dog')) L.items.push('scarf');
    if (chance(0.12) && age === 'adult') L.items.push('backpack');
  }
  if (L.body === 'suit') L.top = pick([0x26344d, 0x34363c, 0x1c1e24, 0x6a6e76]);
  if (L.body === 'skirt') L.bottom = pick([0x26344d, 0x1f2125, 0x6a1f30, 0x2f5a48, 0xb45a28, 0x5a3a70]);
  if (L.body === 'woman' || L.body === 'sport') if (chance(0.3)) L.top = pick(SHIRTS);
  return Object.assign(L, over);
}

/** Carnival: a smock and a red-white-yellow scarf, or a bright costume. */
export function dressCarnival(L) {
  if (L.role) return L;
  const drop = ['scarf', 'backpack', 'phone', 'tote'];
  L.items = L.items.filter((i) => !drop.includes(i));
  if (L.items.length === 0 && L.armR === HOLD.phone) L.armR = null;
  if (chance(0.72)) { L.body = 'smock'; L.top = KIEL; L.accent = 0xd5202c; }
  else { L.top = pick(OET); L.bottom = pick([0x26344d, 0x2f7a52, 0xd5202c, 0x1f2125]); }
  if (chance(0.82)) L.items.push('scarfOet');
  if (chance(0.16)) L.items.push('frog');
  if (L.hair !== 'hijab') {
    const r = Math.random();
    if (r < 0.2 && !L.child) L.hair = 'boer'; else if (r < 0.34) { L.hair = 'beanie'; L.accent = pick(OET); } else if (r < 0.38 && L.sex === 'f' && L.age !== 'toddler') L.hair = 'poffer';
  }
  return L;
}

// ---------------------------------------------------------------- local characters: history, folklore and types, no real people
const special = (role, name, line, age, sex, over = {}) => makeLook(age, sex, { role, name, line, items: [], armL: null, armR: null, lean: 0, ...over });
export const CHARACTERS = {
  bosch: () => special('painter', 'Jheronimus Bosch', 'Kijk goed rond: in deze stad zit overal wel een vreemd beestje verstopt.', 'adult', 'm', { body: 'robe', hair: 'chaperon', top: 0x2e2420, accent: 0x7a1c22, bottom: 0xe8e2d0, items: ['palette'], armL: HOLD.palette, armR: HOLD.palette, speed: 0.8, height: 1.0, width: 1 }),
  duke: () => special('duke', 'De hertog van Brabant', 'Welkom in mijn hertogstad. Het bos is hier al lang gekapt, de gezelligheid niet.', 'adult', 'm', { body: 'robe', hair: 'crown', top: 0x2a1c5a, accent: 0xd8a820, bottom: 0xf4f0e4, items: ['cape', 'chain'], speed: 0.9, height: 1.08, width: 1.15 }),
  gerritje: () => special('folk', 'Zoete Lieve Gerritje', 'Zin in iets zoets? Een Bossche bol, maar pas op voor de slagroom.', 'adult', 'f', { body: 'skirt', hair: 'poffer', top: 0x1f2125, bottom: 0x6a1f30, accent: 0xf4f0e4, items: ['mustard'], speed: 1.0, height: 0.97 }),
  trader: () => special('trader', 'Marktkoopman', 'Verse stroopwafels! Drie halen, gezellig betalen.', 'adult', 'm', { body: 'jacket', hair: 'flatcap', top: 0x2f5a48, items: ['apron'], width: 1.2 }),
  boatguide: () => special('boatguide', 'Gids van de Binnendieze', 'Straks varen we onder de huizen door. Hoofd intrekken!', 'adult', 'f', { body: 'jacket', hair: 'pony', top: 0x17483a, bottom: 0x26344d, accent: 0xf6c700, items: ['scarf'] }),
  guide: () => special('cityguide', 'Stadsgids', 'Loop maar mee, dan vertel ik u alles over de Markt.', 'adult', 'm', { body: 'coat', hair: 'short', top: 0x8a2a2a, items: ['flag'], armR: HOLD.flag, speed: 0.95 }),
  student: () => special('student', 'Student', 'Ik moet eigenlijk leren, maar eerst een koffie.', 'adult', 'f', { body: 'jacket', hair: 'bun', top: 0xd9a21e, accent: 0x3a78d8, items: ['backpack', 'phone'], armR: HOLD.phone, speed: 1.5, height: 0.96, width: 0.9 }),
  supporter: () => special('supporter', 'Supporter van FC Den Bosch', 'Hup FC Den Bosch! Dit seizoen gaat het echt gebeuren.', 'adult', 'm', { body: 'sport', hair: 'beanie', top: 0x1f4fc0, bottom: 0x26344d, accent: 0xf4f4f4, items: ['scarfFC'], width: 1.14 }),
  waiter: () => special('waiter', 'Ober', 'Kom erbij zitten, er is nog een plekje in de zon.', 'adult', 'm', { body: 'suit', hair: 'quiff', top: 0x17181c, bottom: 0x17181c, accent: 0x17181c, items: ['tray', 'apron'], armL: HOLD.tray, speed: 1.1 }),
  trumpet: () => special('musician', 'Trompettist van de fanfare', 'Nog één nummertje, dan gaan we aan de koffie.', 'adult', 'f', { body: 'suit', hair: 'band', top: 0x1f3a8a, bottom: 0x1f2125, accent: 0xf6c700, items: ['trumpet'], armL: HOLD.trumpet, armR: HOLD.trumpet, speed: 0.8, height: 0.98, width: 1 }),
  drummer: () => special('musician', 'Trommelaar van de fanfare', 'Ik houd de maat, de rest loopt maar mee.', 'adult', 'm', { body: 'suit', hair: 'band', top: 0x1f3a8a, bottom: 0x1f2125, accent: 0xf6c700, items: ['drum'], armL: 0.6, armR: 0.6, speed: 0.8 }),
  tuba: () => special('musician', 'Tubaspeler van de fanfare', 'Die tuba weegt meer dan u denkt!', 'adult', 'm', { body: 'suit', hair: 'band', top: 0x1f3a8a, bottom: 0x1f2125, accent: 0xf6c700, items: ['tuba'], armL: 0.9, armR: 0.9, speed: 0.8, width: 1.2 }),
  priest: () => special('priest', 'Pastoor bij de Sint-Jan', 'Loop gerust de Sint-Jan binnen, en zoek het engeltje met de telefoon.', 'old', 'm', { body: 'robe', hair: 'bald', top: 0x141418, accent: 0x141418, bottom: 0x141418, items: ['stole'], speed: 0.8 }),
  builder: () => special('builder', 'Bouwvakker', 'In een oude stad is er altijd wel iets te restaureren.', 'adult', 'm', { body: 'jacket', hair: 'hardhat', top: 0x4a4f57, bottom: 0x26344d, items: ['vest'], width: 1.2, height: 1.04 }),
  cyclist: () => special('cyclist', 'Wielrenner', 'Even doortrappen, ik moet om twaalf uur thuis zijn.', 'adult', 'm', { body: 'sport', hair: 'helmet', top: pick(BRIGHT), bottom: 0x17181c, accent: pick(BRIGHT), lean: 0.75, width: 0.9 }),
  parent: (sex) => special('parent', sex === 'f' ? 'Moeder met bakfiets' : 'Vader met bakfiets', 'Zitten blijven jongens, we zijn er bijna.', 'adult', sex, { body: sex === 'f' ? 'coat' : 'jacket', hair: sex === 'f' ? 'pony' : 'short', lean: 0.15 }),
  // carnival only
  knillis: () => special('knillis', 'Boer Knillis-type', 'Alaaf zeggen ze ergens anders. Hier is het: houdoe en tot in Oeteldonk!', 'adult', 'm', { body: 'smock', hair: 'boer', top: KIEL, accent: 0xd5202c, bottom: 0x1f2125, items: ['scarfOet', 'frog'], width: 1.2 }),
  prince: () => special('prince', 'Prins Amadeiro', 'Oeteldonkers, wat een prachtig gezicht! Geniet ervan.', 'adult', 'm', { body: 'robe', hair: 'prince', top: 0xf4f0e4, accent: 0xf6c700, bottom: 0xd5202c, items: ['cape', 'sash'], speed: 0.8, height: 1.04 }),
  court: (i) => special('court', i ? 'Adjudant van de prins' : 'Hofdame van de prins', 'Maak een beetje ruimte, de prins komt eraan.', 'adult', i ? 'm' : 'f', { body: i ? 'suit' : 'coat', hair: 'prince', top: i ? 0x17181c : 0xd5202c, accent: 0xf6c700, items: ['sash'], speed: 0.8 }),
  peer: () => special('peer', 'Peer vaan den Muggenheuvel', 'Ik heb de kikkers geteld: ze zijn er allemaal.', 'old', 'm', { body: 'smock', hair: 'boer', top: KIEL, accent: 0xd5202c, bottom: 0x3a2a1c, items: ['scarfOet', 'frog', 'stick'], armR: HOLD.stick, speed: 0.7, lean: 0.14 }),
};

// ---------------------------------------------------------------- groups
const M = (look, ox = 0, oz = 0, rot = 0) => ({ look, ox, oz, rot }); // ox = right, oz = behind the leader (m), rot = own heading
const plain = (L, items = []) => { L.items = items; L.armL = L.armR = null; L.lean = Math.min(L.lean, .12); return L; };
const kid = (over) => makeLook('child', undefined, over);

/**
 * Who walks here: soort -> { leden: [{ look, ox, oz, rot }], v (m/s, 0 = stands), gedrag? }.
 * gedrag: 'speel' children running after a ball, 'praat' stand and talk, 'kijk' stops at shop windows, 'ren' runs, 'snuffel' stops now and then (dog).
 */
const LOPERS = {
  alleen: () => { const L = makeLook(pick(['adult', 'adult', 'adult', 'adult', 'teen', 'old'])); return { leden: [M(L)], v: L.speed }; },
  winkelaar: () => { const L = makeLook(pick(['adult', 'adult', 'adult', 'old', 'teen'])); if (!L.items.length || L.items[0] === 'scarf') L.items.push(pick(['bag', 'tote', 'bag'])); return { leden: [M(L)], v: L.speed * .85, gedrag: 'kijk' }; },
  oud: () => { const L = makeLook('old'); return { leden: [M(L)], v: L.speed }; },
  stel: () => { const age = chance(.3) ? 'old' : 'adult', a = makeLook(age, 'm'), b = makeLook(age, chance(.85) ? 'f' : 'm'); return { leden: [M(a, -.34), M(b, .34, .05)], v: Math.min(a.speed, b.speed), gedrag: 'kijk' }; },
  gezin: () => {
    const mum = makeLook('adult', 'f'), dad = makeLook('adult', 'm'), leden = [M(plain(mum, ['scarf']), -.3)];
    mum.armR = HOLD.child; leden.push(M(makeLook('toddler'), .14, .02)); if (chance(.35)) { leden[1].look.items = ['ballon']; leden[1].look.armR = HOLD.ballon; }
    if (chance(.7)) { plain(dad).armL = HOLD.child; leden.push(M(dad, .6)); if (chance(.6)) leden.push(M(kid(), .2, .9)); } else leden.push(M(kid(), .7, .4)); return { leden, v: .85, gedrag: 'kijk' };
  },
  kinderwagen: () => { const L = plain(makeLook('adult', chance(.7) ? 'f' : 'm'), ['pram']), leden = [M(L)]; L.armL = L.armR = HOLD.push; if (chance(.4)) leden.push(M(chance(.5) ? plain(makeLook('adult')) : kid(), .62, .1)); return { leden, v: 1.05 }; },
  vrienden: () => { const age = chance(.8) ? 'adult' : 'old', n = chance(.5) ? 3 : 2, leden = Array.from({ length: n }, (_, i) => M(makeLook(age), (i - (n - 1) / 2) * .66, i === 1 ? .25 : 0)); return { leden, v: Math.min(...leden.map((m) => m.look.speed)), gedrag: 'kijk' }; },
  tieners: () => { const n = 2 + (Math.random() * 3 | 0), leden = Array.from({ length: n }, (_, i) => { const L = makeLook('teen'); if (chance(.3)) { L.items = ['friet']; L.armL = HOLD.friet; L.armR = null; } return M(L, (i % 3 - 1) * .62, (i / 3 | 0) * .9 + (i % 2) * .2); }); return { leden, v: 1.15 }; },
  eet: () => { const L = plain(makeLook(pick(['adult', 'teen', 'adult'])), ['friet']); L.armL = HOLD.friet; const leden = [M(L)]; if (chance(.6)) { const K = plain(makeLook(pick(['adult', 'child', 'teen'])), ['friet']); K.armL = HOLD.friet; leden.push(M(K, .6, .1)); } return { leden, v: .9 }; },
  hond: () => { const L = plain(makeLook(pick(['adult', 'adult', 'old', 'teen'])), ['dog']); L.armR = HOLD.lead; L.accent = pick(DOGS); const leden = [M(L)]; if (chance(.25)) leden.push(M(plain(makeLook('adult')), -.62, .05)); return { leden, v: 1.05, gedrag: 'snuffel' }; },
  jogger: () => { const L = plain(makeLook('adult', undefined, { body: 'sport', top: pick(BRIGHT), bottom: pick([0x17181c, 0x26344d, 0x1f2125]), swing: .78, bob: .05 })); L.hair = L.sex === 'f' ? 'pony' : pick(['short', 'cap', 'none']); const leden = [M(L)]; if (chance(.2)) leden.push(M(plain(makeLook('adult', undefined, { body: 'sport', top: pick(BRIGHT), swing: .74, bob: .05 })), .75, .3)); return { leden, v: range(2.4, 3.1), gedrag: 'ren' }; },
  forens: () => { const L = plain(makeLook('adult'), [pick(['backpack', 'bag', 'backpack'])]); if (chance(.35)) { L.body = 'suit'; L.top = pick([0x26344d, 0x34363c, 0x1c1e24]); } return { leden: [M(L)], v: range(1.4, 1.75) }; },
  koffer: () => { const L = plain(makeLook(pick(['adult', 'adult', 'old', 'teen'])), chance(.3) ? ['koffer', 'backpack'] : ['koffer']); L.armR = -.28; const leden = [M(L)]; if (chance(.3)) leden.push(M(plain(makeLook('adult'), ['backpack']), -.65, .1)); return { leden, v: 1.3 }; },
  lunch: () => { const n = 2 + (Math.random() * 2 | 0), leden = Array.from({ length: n }, (_, i) => { const L = plain(makeLook('adult')); if (chance(.5)) { L.body = 'suit'; L.top = pick([0x26344d, 0x34363c, 0x6a6e76]); } return M(L, (i - (n - 1) / 2) * .66, i === 1 ? .2 : 0); }); return { leden, v: 1.15 }; },
  werker: () => { const L = plain(makeLook('adult', 'm', { body: 'jacket', bottom: 0x26344d, top: 0x4a4f57 }), ['vest']); L.hair = chance(.6) ? 'hardhat' : 'short'; const leden = [M(L)]; if (chance(.4)) leden.push(M(plain(makeLook('adult', undefined, { top: 0x4a4f57 }), ['vest']), .7, .1)); return { leden, v: 1.15 }; },
  wandelaars: () => { const leden = [M(plain(makeLook(chance(.5) ? 'old' : 'adult', 'm'), ['backpack']), -.4), M(plain(makeLook(chance(.5) ? 'old' : 'adult', 'f'), chance(.5) ? ['backpack'] : []), .4, .05)]; return { leden, v: 1.25 }; },
  brengen: () => { const L = plain(makeLook('adult', chance(.65) ? 'f' : 'm')); L.armR = HOLD.child; const leden = [M(L), M(kid({ items: ['backpack'] }), .5)]; if (chance(.4)) leden.push(M(kid({ items: ['backpack'] }), -.55, .1)); return { leden, v: 1.05 }; },
  scholieren: () => { const n = 2 + (Math.random() * 3 | 0), leden = Array.from({ length: n }, (_, i) => M(kid({ items: ['backpack'] }), (i % 2 ? .35 : -.35), (i >> 1) * .85 + (i % 2) * .15)); return { leden, v: 1.25 }; },
  praat: () => { const n = 2 + (Math.random() * 2.3 | 0), age = chance(.2) ? 'old' : 'adult', leden = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .4, r = n === 2 ? .55 : .72; return M(makeLook(age), Math.sin(a) * r, Math.cos(a) * r, -a); }); return { leden, v: 0, gedrag: 'praat' }; },
  speel: () => ({ leden: Array.from({ length: 2 + (Math.random() * 3 | 0) }, () => M(plain(kid()))), v: 0, gedrag: 'speel' }),
};
/** How often a kind occurs, per reason why people are somewhere. */
const WAAROM = {
  winkel: { winkelaar: 30, stel: 20, gezin: 14, vrienden: 11, tieners: 8, kinderwagen: 5, eet: 6, praat: 9, oud: 5, hond: 2 },
  eten: { stel: 34, vrienden: 28, alleen: 14, praat: 10, eet: 8, tieners: 6 },
  station: { forens: 38, koffer: 24, alleen: 18, vrienden: 8, stel: 6, tieners: 6 },
  school: { brengen: 48, scholieren: 34, praat: 14, tieners: 10 },
  park: { hond: 28, jogger: 22, stel: 15, gezin: 13, kinderwagen: 8, speel: 8, alleen: 8, wandelaars: 6 },
  kantoor: { forens: 50, lunch: 30, alleen: 20 },
  werk: { werker: 60, alleen: 40 },
  polder: { hond: 32, wandelaars: 38, jogger: 20, alleen: 10 },
  woon: { hond: 19, alleen: 24, kinderwagen: 9, gezin: 9, speel: 11, praat: 9, oud: 9, jogger: 6, stel: 7, winkelaar: 4 },
  nacht: { alleen: 46, stel: 22, vrienden: 22, hond: 10 },
};
const stock = new Map(), CAP = 24; let feest = false;
/** A group of that kind, made once and used again: nothing is built while you race through the city. A group in use is only handed out twice when all are in use. */
function uitVoorraad(naam, maak) {
  let l = stock.get(naam); if (!l) stock.set(naam, l = []); const s = Math.random() * l.length | 0;
  if (l.length >= CAP || (l.length > 6 && chance(.7))) for (let i = 0; i < l.length; i++) { const g = l[(s + i) % l.length]; if (!g.inGebruik) return g; }
  if (l.length < CAP) { const g = maak(); g.naam = naam; g.inGebruik = 0; if (feest) for (const m of g.leden) dressCarnival(m.look); l.push(g); return g; } return l[s];
}
export function kiesGroep(waarom, uur) {
  const t = WAAROM[waarom] ?? WAAROM.woon; let som = 0; const nacht = uur < 7 || uur > 21.5, w = (k) => t[k] * (nacht && (k === 'speel' || k === 'gezin' || k === 'kinderwagen' || k === 'oud') ? 0 : k === 'lunch' ? (uur > 11.7 && uur < 14 ? 1 : .1) : 1);
  for (const k in t) som += w(k); let r = Math.random() * som; for (const k in t) if ((r -= w(k)) <= 0) return uitVoorraad(k, LOPERS[k]); return uitVoorraad('alleen', LOPERS.alleen);
}

// ---------------------------------------------------------------- cyclists
const FRAME = [0x1c1c1e, 0x1c1c1e, 0x2a3f5f, 0x6fa08a, 0x8d9298, 0xc23a32, 0xe8e4d8, 0x2f6b4a, 0xd98a2a, 0x5b7fb8, 0xb58aa0, 0x3a3d42];
const zit = (L, voor) => { L.items = L.items.filter((k) => k === 'backpack' || k === 'scarf'); L.armL = L.armR = null; L.lean = voor; if (L.body === 'skirt' || L.body === 'coat' || L.body === 'robe') L.body = L.sex === 'f' ? 'woman' : 'jacket'; if (L.hair === 'umbrella') L.hair = 'short'; return L; };
/** One rider: type of FIETS (fietsen.js), look, place in the group; s = size of the bicycle; extra: 'zitje' 'krat' 'tas'; mee = passengers [{ look, x, y, z }] */
const R = (type, look, ox = 0, oz = 0, over = {}) => ({ type, look, ox, oz, s: 1, frame: pick(FRAME), tweede: pick([0x8a6236, 0x22262c, 0x5a4a3a, 0x2f4a6a, 0x7a8a4a]), extra: null, mee: null, ...over });
const stad = (L) => R(chance(.3) ? 'elek' : L.sex === 'f' || chance(.35) ? 'stads' : 'heren', zit(L, range(.05, .16)), 0, 0, { extra: chance(.22) ? 'krat' : chance(.2) ? 'tas' : null });
const klein = (ox, oz) => R('stads', zit(kid({ items: chance(.6) ? ['backpack'] : [] }), .1), ox, oz, { s: .72, frame: pick(BRIGHT) });
const RIJDERS = {
  gewoon: () => ({ leden: [stad(makeLook(pick(['adult', 'adult', 'adult', 'teen', 'old'])))], v: range(4, 5.4) }),
  twee: () => { const age = pick(['adult', 'teen', 'adult', 'old']), a = stad(makeLook(age)), b = stad(makeLook(age)); b.ox = -.95; b.oz = .15; return { leden: [a, b], v: 4.3 }; },
  scholieren: () => { const n = 3 + (Math.random() * 5 | 0); return { leden: Array.from({ length: n }, (_, i) => { const r = stad(makeLook('teen', undefined, { items: ['backpack'] })); r.ox = i % 2 ? -.95 : 0; r.oz = (i >> 1) * 2.3 + (i % 2) * .3; return r; }), v: range(4.2, 4.9) }; },
  ouderkind: () => { const a = stad(makeLook('adult')); if (chance(.45)) { a.extra = 'zitje'; a.mee = [{ look: zit(plain(makeLook('toddler')), 0), x: 0, y: .86, z: .55 }]; if (chance(.5)) return { leden: [a], v: 4 }; } const leden = [a, klein(.95, -.2)]; leden[0].ox = -.0; if (chance(.25)) leden.push(klein(.1, 2.2)); return { leden, v: 3.3 }; },
  bak: () => { const L = CHARACTERS.parent(chance(.5) ? 'm' : 'f'), n = chance(.6) ? 2 : 1; return { leden: [R('bak', L, 0, 0, { tweede: pick([0x9a7244, 0x1e2024, 0x9a7244, 0x2f4a6a]), mee: Array.from({ length: n }, (_, i) => ({ look: zit(plain(makeLook(i ? 'toddler' : 'child')), 0), x: 0, y: .52, z: -.3 - i * .42 })) })], v: 4.2 }; },
  race: () => ({ leden: [R('race', CHARACTERS.cyclist())], v: range(7.8, 9.8) }),
  peloton: () => { const n = 4 + (Math.random() * 6 | 0), kl = pick(BRIGHT); return { leden: Array.from({ length: n }, (_, i) => { const L = CHARACTERS.cyclist(); if (chance(.7)) L.top = kl; L.role = L.name = L.line = undefined; return R('race', L, i % 2 ? -.8 : 0, (i >> 1) * 2.1 + (i % 2) * .4); }), v: range(8.6, 9.8) }; },
  toer: () => { const a = R('elek', zit(makeLook('old', 'm'), .06), 0, 0, { extra: 'tas' }), b = R('elek', zit(makeLook('old', 'f'), .06), -1, .5, { extra: 'tas' }); for (const r of [a, b]) if (chance(.4)) { r.look.hair = 'helmet'; r.look.accent = pick(BRIGHT); } return { leden: [a, b], v: range(4.9, 5.8) }; },
  fat: () => { const r = R('fat', zit(makeLook('teen'), .06), 0, 0, { frame: pick([0x1c1c1e, 0x1c1c1e, 0x3a3d42, 0x6a705a, 0xe8e4d8]) }); if (chance(.3)) r.mee = [{ look: zit(plain(makeLook('teen')), .04), x: 0, y: .82, z: .58 }]; return { leden: [r], v: range(6.2, 7) }; },
  scooter: () => { const L = zit(plain(makeLook(pick(['adult', 'teen', 'adult']))), .03); L.hair = 'jet'; return { leden: [R('scooter', L, 0, 0, { frame: pick([0x1c1c1e, 0xe8e6e0, 0x8d9298, 0x2d5fa8, 0xa8c0b0]) })], v: range(6.9, 7.4) }; },
  koerier: () => { const kl = pick([0xe87a1e, 0x1f9a8a, 0xd8b020]), L = zit(plain(makeLook('adult', undefined, { top: kl })), .05); L.hair = 'helmet'; L.accent = kl; if (chance(.5)) { L.hair = 'jet'; return { leden: [R('koerier', L, 0, 0, { tweede: kl })], v: 7 }; } L.items = ['maaltijdtas']; return { leden: [R('elek', L)], v: 6.3 }; },
};
const FIETSWIE = {
  centrum: { gewoon: 44, twee: 13, bak: 7, fat: 8, koerier: 8, scooter: 5, ouderkind: 8, toer: 4 },
  woon: { gewoon: 40, twee: 10, ouderkind: 15, bak: 8, fat: 8, scooter: 6, toer: 6, koerier: 5 },
  polder: { race: 20, peloton: 8, toer: 34, gewoon: 24, twee: 6, scooter: 4 },
  werk: { gewoon: 62, twee: 8, scooter: 12, fat: 6, race: 4 },
  school: { scholieren: 60, ouderkind: 26, gewoon: 10, bak: 10, fat: 6 },
};
export function kiesStoet(waarom, uur, weekend) {
  const t = FIETSWIE[waarom] ?? FIETSWIE.woon, w = (k) => t[k] * (k === 'koerier' ? (uur > 16.5 && uur < 21.5 ? 2.2 : .5) : k === 'peloton' ? (weekend ? 1.6 : .3) : (k === 'ouderkind' || k === 'bak' || k === 'toer') && (uur < 7 || uur > 20) ? .05 : 1);
  let som = 0; for (const k in t) som += w(k); let r = Math.random() * som; for (const k in t) if ((r -= w(k)) <= 0) return uitVoorraad(`f-${k}`, RIJDERS[k]); return uitVoorraad('f-gewoon', RIJDERS.gewoon);
}

// ---------------------------------------------------------------- characters with a place of their own
/** anker: 'square' | 'stall' | 'bosch' | 'sintjan' | 'boat' | 'terrace'; such a group only exists near its place. */
export function vasteGroepen(low, carnival) {
  const C = CHARACTERS, out = [], sta = (anker, L, extra) => out.push({ leden: [M(L)], v: 0, anker, ...extra }), loop = (anker, L) => out.push({ leden: [M(L)], v: L.speed, anker });
  sta('bosch', C.bosch()); loop('square', C.gerritje()); loop('square', C.duke()); sta('stall', C.trader()); sta('boat', C.boatguide()); loop('sintjan', C.priest()); sta('terrace', C.waiter(), { patrol: true, v: .9 }); loop('square', C.supporter());
  out.push({ leden: [M(C.student()), M(makeLook('adult', 'm', { items: ['backpack'] }), .65, .1)], v: 1.35, anker: 'square' }); sta('square', C.builder());
  if (carnival) { out.push({ leden: [M(C.prince()), M(C.court(0), -.85, .7), M(C.court(1), .85, .7), M(C.court(1), 0, 1.4)], v: .75, anker: 'square' }); sta('square', C.peer()); for (let i = 0; i < (low ? 2 : 5); i++) loop('square', C.knillis()); }
  const band = [C.trumpet(), C.tuba(), C.drummer()]; if (!low) band.push(C.trumpet(), C.drummer()); if (carnival) for (const L of band) L.items.push('scarfOet');
  out.push({ leden: band.map((L, i) => M(L, i === 0 ? 0 : (i % 2 ? -.6 : .6), i === 0 ? 0 : 1.1 * Math.ceil(i / 2))), v: .75, anker: 'square' });
  const tourists = Array.from({ length: low ? 3 : 6 }, (_, i) => M(makeLook(pick(['adult', 'adult', 'old', 'teen']), undefined, { items: i % 2 ? ['backpack'] : ['phone'], armR: i % 2 ? null : HOLD.phone, armL: null }), (i % 2 ? -.45 : .45) + range(-.15, .15), 1.1 + Math.floor(i / 2) * .75));
  out.push({ leden: [M(C.guide()), ...tourists], v: .6, anker: 'square' });
  for (let i = 0; i < (low ? 3 : 9); i++) out.push({ ...LOPERS.praat(), anker: 'square' });
  for (let i = 0; i < (low ? 4 : 12); i++) { const leden = [M(makeLook(pick(['adult', 'adult', 'adult', 'old'])))]; if (chance(.45)) leden.push(M(makeLook(chance(.3) ? 'child' : 'adult'), .62, .08, -.15)); out.push({ leden, v: 0, anker: 'stall' }); }
  if (carnival) for (const g of out) for (const m of g.leden) dressCarnival(m.look); return out;
}
/** Switches the clothes of everybody who is made from now on. */
export function carnaval(on) { feest = on; stock.clear(); }
