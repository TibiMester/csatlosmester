import { races } from '../battle/races.js';

const ORC = races.orc.color;

// A párbeszédek szereplői. A helyük a térképen van (npc objektum).
export const characters = {
  hero: { name: 'Te', look: { body: 0xd1495b, head: 0xffd9b3 } },
  orso: { name: 'Orsó, a várnagy', look: { body: 0x8a8fae, head: 0xf2e3c9, scale: 1 } },
  bogra: { name: 'Bogra, a Rőtagyar törzs feje', look: { body: 0xa8322a, head: ORC, scale: 1.3 } },
  urg: { name: 'Urg, a Kormosköl törzs feje', look: { body: 0x33343c, head: ORC, scale: 1.35 } },
  // Boltosok (shops.js).
  pitykes: { name: 'Pitykés, vándorkereskedő', look: { body: 0x3f8f8a, head: 0xffd9b3 } },
  vasfog: { name: 'Vasfog, ork kovács', look: { body: 0x4a4038, head: ORC, scale: 1.3 } },
  ulloke: { name: 'Üllőke, törp páncélműves', look: { body: 0x7d8796, head: races.dwarf.color, scale: 0.85 } },
  zsofi: { name: 'Zsófi néni, füvesasszony', look: { body: 0x4f8f4a, head: races.forest.color, scale: 0.9 } },
  nema: { name: 'Néma, ködárus', look: { body: 0x2c3160, head: races.night.color, scale: 1.1 } },

  csimbok: { name: 'Csimbók', look: { body: 0xc98f3a, head: ORC, scale: 0.7 } },
};
