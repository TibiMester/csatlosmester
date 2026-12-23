// A figurák ruhája. Kasztonként egy alap, és csatlósonként az, amiben eltér.
// cloth: a ruha színe, extra: ennyivel szélesebb vagy keskenyebb a kaszt
// átlagánál. A többi mező értékeit a people.js rajzolja meg.
const ROLES = {
  hero: { cloth: 0xd1394f, extra: 0, hat: 'none' },
  tank: { cloth: 0x6f8240, extra: 2.5, hat: 'helmet', plume: 0xf2b63c, weapon: 'mace', shield: 'round' },
  melee: { cloth: 0xe08a2e, extra: 1, hat: 'band', band: 0xc23b3b, weapon: 'sword' },
  ranged: { cloth: 0x3f93c0, extra: 0, hat: 'hood', feather: 0xf0ead6, weapon: 'bow' },
  support: { cloth: 0xe07fae, extra: 0, hat: 'none', weapon: 'staff', top: 'orb', glow: 0xffdf6b },
  villager: { cloth: 0x7a6a8a, extra: 0, hat: 'none' },
  assassin: { cloth: 0x5f43a0, extra: -0.5, hat: 'hood', mask: 0x3a2a66, weapon: 'daggers' },
};

// A történet szereplői (story/characters.js). hair és beard: a haj és a szakáll
// színe (beard: null, ha nincs), robe: földig érő ruha, small: gyerek, ennyiszer
// alacsonyabb, apron: kötény, pack: hátizsák.
const VILLAGERS = {
  orso: { cloth: 0x5f73a8, robe: true, hair: 0xe8e4da, beard: 0xe8e4da, weapon: 'staff', top: 'lantern', glow: 0xffd45a },
  bogra: { cloth: 0xa8322a, extra: 3, hat: 'skull', weapon: 'club' },
  urg: { cloth: 0x4a4c5c, extra: 4, hat: 'eyepatch', apron: 0x8a6a4a, weapon: 'ladle' },
  csimbok: { cloth: 0xc98f3a, small: 0.72, extra: -2, weapon: 'toySword' },
  vasfog: { cloth: 0x5a4a40, extra: 3, apron: 0x6b4428, weapon: 'hammer' },
  vida: { cloth: 0x5a7a3a, hat: 'wide', weapon: 'bow' },
  pitykes: { cloth: 0x3f8f8a, hat: 'band', band: 0xf2b63c, pack: 0xa8642f },
  morvanMan: { cloth: 0x4a5080, robe: true, hair: 0xa8a2b8, scarf: 0xc9a45a },
  borbala: { cloth: 0x4b6a9a, beard: null, braids: true, hat: 'miner', weapon: 'pickaxe' },
  kopogi: { cloth: 0xa06a8c, beard: 0xd8d4cc, hair: 0xd8d4cc, hat: 'miner', weapon: 'cane' },
  samu: { cloth: 0xc9a04a, hat: 'miner', weapon: 'pickaxe' },
  parazs: { cloth: 0xe0702a, beard: null, small: 0.75, extra: -2.5, hat: 'miner' },
  belyeg: { cloth: 0x2f6f9f, hat: 'cap', pack: 0x8a5a34, weapon: 'letter' },
  ulloke: { cloth: 0x7d8796, hat: 'goggles', apron: 0x6b4428, weapon: 'hammer' },
  moha: { cloth: 0x6b7a3a, robe: true, beard: 0x8fae5a, weapon: 'staff', top: 'leaf', glow: 0x8fd060 },
  pitypang: { cloth: 0xf2d64b, small: 0.72, extra: -1.5, hair: 0xffe98a },
  zsofi: { cloth: 0x4f8f4a, robe: true, hair: 0xe0dcd0, bun: true, weapon: 'cane' },
  rege: { cloth: 0x4f478f, robe: true, hat: 'hood', weapon: 'staff', top: 'lantern', glow: 0x9fd8ff },
  fako: { cloth: 0x59616e, hat: 'wide', weapon: 'oar' },
  konder: { cloth: 0x8a6aa8, hat: 'chef', apron: 0xf2eee2, weapon: 'ladle' },
  nema: { cloth: 0x2c3a78, robe: true, hat: 'hood', mask: 0x1a2048, weapon: 'staff', top: 'orb', glow: 0xb79cff },
  mistShade: { cloth: 0x9fb4cc, robe: true, hat: 'hood' },
};

const CREATURES = {
  // Grum, Vadóc, Szilka, Morzsa és Nesz a kasztjuk alapruháját viselik.
  dorka: { cloth: 0x3a6fa8, plume: 0xd1394f, shield: 'tower' },
  bagoly: { cloth: 0x7a5638, hat: 'owlHelmet', plume: 0x7a5638, shield: 'owl' },
  tusko: { cloth: 0x8a6a3c, hat: 'none', weapon: 'club', shield: 'bark' },

  poroly: { cloth: 0x8c3f34, hat: 'none', weapon: 'hammer', extra: 2 },
  csorba: { cloth: 0x4f7a5a, hat: 'eyepatch', weapon: 'chipped' },
  villam: { cloth: 0xf0c93a, band: 0x3f7fd0, weapon: 'spear', extra: 0 },

  szikra: { cloth: 0xc8452e, hat: 'goggles', weapon: 'musket' },
  homaly: { cloth: 0x4a5068, feather: 0x2a2a3c },
  tegez: { cloth: 0x4f9a4a, feather: 0xe0683a, quiver: 'full' },

  huhog: { cloth: 0x4fa8a0, top: 'ghost', glow: 0xaef0ff },
  zsalya: { cloth: 0x7fae4a, top: 'leaf', glow: 0x7cc255 },
  pilacs: { cloth: 0xe07a30, top: 'lantern', glow: 0xffb13c },

  tovis: { cloth: 0x9a2f48, mask: 0x541a30, hat: 'spikes' },
  surran: { cloth: 0x3f8a92, mask: 0xe8d9a8, scarf: 0xe8d9a8 },
  kosza: { cloth: 0x9a7a4c, mask: 0x5c4630, hat: 'wide' },
};

export const styleOf = (role, id) => ({ ...ROLES[role], ...CREATURES[id], ...VILLAGERS[id] });
