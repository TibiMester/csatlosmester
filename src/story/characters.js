import { races } from '../battle/races.js';

const ORC = races.orc.color;

// A párbeszédek szereplői. A helyük a térképen van (npc objektum).
export const characters = {
  hero: { name: 'Te', look: { body: 0xd1495b, head: 0xffd9b3 } },
  orso: { name: 'Orsó, a várnagy', look: { body: 0x8a8fae, head: 0xf2e3c9, scale: 1 } },
  bogra: { name: 'Bogra, a Rőtagyar törzs feje', look: { body: 0xa8322a, head: ORC, scale: 1.3 } },
  urg: { name: 'Urg, a Kormosköl törzs feje', look: { body: 0x33343c, head: ORC, scale: 1.35 } },
  csimbok: { name: 'Csimbók', look: { body: 0xc98f3a, head: ORC, scale: 0.7 } },
};
