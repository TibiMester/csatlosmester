import { races } from '../battle/races.js';
import { enemies } from '../enemies.js';
import { getCreature } from '../gameState.js';

const ORC = races.orc.color;
const DWARF = races.dwarf.color;
const FOREST = races.forest.color;

// A párbeszédek szereplői. A helyük a térképen van (npc objektum).
export const characters = {
  hero: { name: 'Te', look: { art: { race: 'human', role: 'hero' } } },
  orso: { name: 'Orsó, a várnagy', look: { body: 0x8a8fae, head: 0xf2e3c9, scale: 1 } },
  bogra: { name: 'Bogra, a Rőtagyar törzs feje', look: { body: 0xa8322a, head: ORC, scale: 1.3 } },
  urg: { name: 'Urg, a Kormosköl törzs feje', look: { body: 0x33343c, head: ORC, scale: 1.35 } },
  vida: { name: 'Vida, a vadász', look: { body: 0x5a7a3a, head: 0xe8b98a } },
  borbala: { name: 'Borbála, bányamester', look: { body: 0x4b5f8a, head: DWARF, scale: 0.95 } },
  kopogi: { name: 'Kopogi', look: { body: 0xa06a8c, head: DWARF, scale: 0.8 } },
  wallVoice: { name: 'Hang a fal mögül', look: { body: 0x1c1714, head: 0x2b2320, scale: 0.6 } },
  samu: { name: 'Samu', look: { body: 0xc9a04a, head: DWARF, scale: 0.9 } },
  parazs: { name: 'Parázs', look: { body: 0xe0702a, head: DWARF, scale: 0.7 } },
  belyeg: { name: 'Bélyeg, törp postás', look: { body: 0x2f6f8f, head: DWARF, scale: 0.85 } },
  moha: { name: 'Moha, a fák gondozója', look: { body: 0x6b7a3a, head: FOREST } },
  osfa: { name: 'Az Ősfa', look: { body: 0x6b4a30, head: 0x7fa650, scale: 1.7, tree: true } },
  treeStorm: { name: 'Megperzselt fa', look: { body: 0x2f2622, head: 0x5f9a4a, scale: 1.2, tree: true } },
  treeOwls: { name: 'Üres ágú fa', look: { body: 0x7a5a3c, head: 0x4f8f7a, scale: 1.2, tree: true } },
  treeYes: { name: 'Virágzó fa', look: { body: 0x7a5a3c, head: 0xd98fb0, scale: 1.2, tree: true } },
  pitypang: { name: 'Pitypang', look: { body: 0xf2d64b, head: FOREST, scale: 0.7 } },
  marci: { name: 'Makk Marci', look: { body: 0xc08a4a, head: 0x6b4a2a, scale: 0.55 } },
  marciTree: { name: 'Marci, a tölgyecske', look: { body: 0x8a6a45, head: 0x8fcf5a, scale: 0.7, tree: true } },
  rege: { name: 'Rege, a ködőrző', look: { body: 0x47407a, head: races.night.color, scale: 1.05 } },
  fako: { name: 'Fakó, a révész', look: { body: 0x59616e, head: races.night.color, scale: 1.15 } },
  konder: { name: 'Kondér, álomszakács', look: { body: 0xe8e4d8, head: races.night.color, scale: 0.95 } },
  mistShade: { name: 'Egy alak a ködben', look: { body: 0x9fb4cc, head: 0xdbe8f5, alpha: 0.6 } },
  tusi: { name: 'Tüsi, a sündisznó', look: { body: 0x7a5c44, head: 0xc9a07a, scale: 0.5, alpha: 0.75 } },
  morvanLord: { name: 'Morvan, az Árnyúr', look: enemies.morvan.look },
  morvanMan: { name: 'Morvan', look: { body: 0x3b3f63, head: 0xffd9b3, scale: 1.1 } },
  mirrorVoice: { name: 'Hang a tükörből', look: { body: 0x3a1a22, head: 0x8f86ad, alpha: 0.7 } },
  morvan: { name: 'Morvan levele', look: { body: 0x3a2a55, head: 0xf2e3c9, scale: 1.2 } },

  // Boltosok (shops.js).
  pitykes: { name: 'Pitykés, vándorkereskedő', look: { body: 0x3f8f8a, head: 0xffd9b3 } },
  vasfog: { name: 'Vasfog, ork kovács', look: { body: 0x4a4038, head: ORC, scale: 1.3 } },
  ulloke: { name: 'Üllőke, törp páncélműves', look: { body: 0x7d8796, head: DWARF, scale: 0.85 } },
  zsofi: { name: 'Zsófi néni, füvesasszony', look: { body: 0x4f8f4a, head: FOREST, scale: 0.9 } },
  nema: { name: 'Néma, ködárus', look: { body: 0x2c3160, head: races.night.color, scale: 1.1 } },

  csimbok: { name: 'Csimbók', look: { body: 0xc98f3a, head: ORC, scale: 0.7 } },
};

const FALLEN = 'fallen:'; // így szólal meg egy elesett csatlós: fallen:grum

export const fallenSpeaker = (id) => `${FALLEN}${id}`;

// Egy beszélő neve és kinézete. Az elesettek halványan látszanak.
export function describeSpeaker(state, id) {
  if (!id.startsWith(FALLEN)) return characters[id];
  const { name, look } = getCreature(state, id.slice(FALLEN.length));
  return { name, look: { ...look, alpha: 0.65 } };
}
