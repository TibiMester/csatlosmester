// A figurák ruhája. Kasztonként egy alap, és csatlósonként az, amiben eltér.
// cloth: a ruha színe, extra: ennyivel szélesebb vagy keskenyebb a kaszt
// átlagánál. A többi mező értékeit a people.js rajzolja meg.
const ROLES = {
  hero: { cloth: 0xd1394f, extra: 0, hat: 'none' },
  tank: { cloth: 0x6f8240, extra: 2.5, hat: 'helmet', plume: 0xf2b63c, weapon: 'mace', shield: 'round' },
  melee: { cloth: 0xe08a2e, extra: 1, hat: 'band', band: 0xc23b3b, weapon: 'sword' },
  ranged: { cloth: 0x3f93c0, extra: 0, hat: 'hood', feather: 0xf0ead6, weapon: 'bow' },
  support: { cloth: 0xe07fae, extra: 0, hat: 'none', weapon: 'staff', top: 'orb', glow: 0xffdf6b },
  assassin: { cloth: 0x5f43a0, extra: -0.5, hat: 'hood', mask: 0x3a2a66, weapon: 'daggers' },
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

export const styleOf = (role, id) => ({ ...ROLES[role], ...CREATURES[id] });
