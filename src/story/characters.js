import { BEINGS } from '../art/beings.js';
import { enemies } from '../enemies.js';
import { getCreature } from '../gameState.js';

// Egy szereplő kinézete: a ruhája az art/styles.js-ben van, id szerint.
const HEIGHTS = { human: 50, orc: 56, forest: 56, dwarf: 46, night: 54 };
const person = (race, id, more) => ({ height: HEIGHTS[race], art: { race, role: 'villager', id }, ...more });
// isVoice: a térképen nem látszik, csak a hangja hallatszik.
const being = (kind, more) => ({ height: BEINGS[kind].height, art: { kind }, ...more });

// A párbeszédek szereplői. A helyük a térképen van (npc objektum).
export const characters = {
  hero: { name: 'Te', look: { art: { race: 'human', role: 'hero' } } },
  orso: { name: 'Orsó, a várnagy', look: person('human', 'orso') },
  bogra: { name: 'Bogra, a Rőtagyar törzs feje', look: person('orc', 'bogra', { height: 66 }) },
  urg: { name: 'Urg, a Kormosköl törzs feje', look: person('orc', 'urg') },
  vida: { name: 'Vida, a vadász', look: person('human', 'vida', { height: 56 }) },
  borbala: { name: 'Borbála, bányamester', look: person('dwarf', 'borbala') },
  kopogi: { name: 'Kopogi', look: person('dwarf', 'kopogi') },
  wallVoice: { name: 'Hang a fal mögül', look: being('crack', { isVoice: true }) },
  samu: { name: 'Samu', look: person('dwarf', 'samu') },
  parazs: { name: 'Parázs', look: person('dwarf', 'parazs', { height: 42 }) },
  belyeg: { name: 'Bélyeg, törp postás', look: person('dwarf', 'belyeg') },
  moha: { name: 'Moha, a fák gondozója', look: person('forest', 'moha') },
  osfa: { name: 'Az Ősfa', look: being('osfa') },
  treeStorm: { name: 'Megperzselt fa', look: being('treeStorm') },
  treeOwls: { name: 'Üres ágú fa', look: being('treeOwls') },
  treeYes: { name: 'Virágzó fa', look: being('treeYes') },
  pitypang: { name: 'Pitypang', look: person('forest', 'pitypang', { height: 48 }) },
  marci: { name: 'Makk Marci', look: being('marci') },
  marciTree: { name: 'Marci, a tölgyecske', look: being('marciTree') },
  rege: { name: 'Rege, a ködőrző', look: person('night', 'rege') },
  fako: { name: 'Fakó, a révész', look: person('night', 'fako', { height: 60 }) },
  konder: { name: 'Kondér, álomszakács', look: person('night', 'konder', { height: 60 }) },
  mistShade: { name: 'Egy alak a ködben', look: person('human', 'mistShade', { alpha: 0.6 }) },
  tusi: { name: 'Tüsi, a sündisznó', look: being('tusi', { alpha: 0.8 }) },
  morvanLord: { name: 'Morvan, az Árnyúr', look: enemies.morvan.look },
  morvanMan: { name: 'Morvan', look: person('human', 'morvanMan') },
  mirrorVoice: { name: 'Hang a tükörből', look: { art: { race: 'human', role: 'hero', isShade: true }, alpha: 0.8 } },
  morvan: { name: 'Morvan levele', look: being('letter') },

  // Boltosok (shops.js).
  pitykes: { name: 'Pitykés, vándorkereskedő', look: person('human', 'pitykes') },
  vasfog: { name: 'Vasfog, ork kovács', look: person('orc', 'vasfog') },
  ulloke: { name: 'Üllőke, törp páncélműves', look: person('dwarf', 'ulloke') },
  zsofi: { name: 'Zsófi néni, füvesasszony', look: person('forest', 'zsofi') },
  nema: { name: 'Néma, ködárus', look: person('night', 'nema') },

  csimbok: { name: 'Csimbók', look: person('orc', 'csimbok', { height: 48 }) },
};

const FALLEN = 'fallen:'; // így szólal meg egy elesett csatlós: fallen:grum

export const fallenSpeaker = (id) => `${FALLEN}${id}`;

// Egy beszélő neve és kinézete. Az elesettek halványan látszanak.
export function describeSpeaker(state, id) {
  if (!id.startsWith(FALLEN)) return characters[id];
  const { name, look } = getCreature(state, id.slice(FALLEN.length));
  return { name, look: { ...look, alpha: 0.65 } };
}
