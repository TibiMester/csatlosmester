import { races } from './battle/races.js';
import { applyLevel, levelOf, nextLevelXp } from './levels.js';
import { roles } from './roles.js';

// Az összes toborozható csatlós. A kasztjuk rögzített, a fajuk játékonként
// véletlen (a gameState.js osztja ki).
// tweak: miben tér el a kasztja átlagától (1.15 = 15%-kal több). Az
// attackTime két ütés közti idő, ott a kisebb szám a jobb.
// joins: ezt mondja, amikor csatlakozik.
export const creatures = {
  grum: { name: 'Grum', role: 'tank', tweak: {}, joins: 'Megvédtél. Veled tartok!' },
  dorka: { name: 'Dorka', role: 'tank', tweak: { life: 1.15, damage: 0.8 }, joins: 'Mögöttem biztonságban leszel.' },
  bagoly: { name: 'Bagoly', role: 'tank', tweak: { life: 0.9, attackTime: 0.85 }, joins: 'Éjjel is nyitva a szemem.' },
  tusko: { name: 'Tuskó', role: 'tank', tweak: { life: 0.95, damage: 1.35 }, joins: 'Tuskó barát. Tuskó üt!' },

  vadoc: { name: 'Vadóc', role: 'melee', tweak: {}, joins: 'Micsoda forgószél! Veled tartok!' },
  poroly: { name: 'Pöröly', role: 'melee', tweak: { damage: 1.25, attackTime: 1.15 }, joins: 'Hol a következő, akit laposra verünk?' },
  csorba: { name: 'Csorba', role: 'melee', tweak: { life: 1.15, damage: 0.9 }, joins: 'A pengém csorba, a szívem nem.' },
  villam: { name: 'Villám', role: 'melee', tweak: { life: 0.85, attackTime: 0.85 }, joins: 'Tartsd a tempót, hős!' },

  szilka: { name: 'Szilka', role: 'ranged', tweak: {}, joins: 'Jó szemed van. Veled tartok!' },
  szikra: { name: 'Szikra', role: 'ranged', tweak: { damage: 1.25, attackTime: 1.2 }, joins: 'Bumm! Ezt még gyakoroljuk.' },
  homaly: { name: 'Homály', role: 'ranged', tweak: { life: 0.85, damage: 1.1 }, joins: 'Nem látnak majd, csak a nyilam.' },
  tegez: { name: 'Tegez', role: 'ranged', tweak: { life: 1.25, damage: 0.9 }, joins: 'Van még pár nyilam a számodra.' },

  morzsa: { name: 'Morzsa', role: 'support', tweak: {}, joins: 'Nem hagytál a sötétben. Veled tartok!' },
  huhog: { name: 'Huhog', role: 'support', tweak: { life: 1.25, attackTime: 1.1 }, joins: 'A szellemek kedvelnek téged.' },
  zsalya: { name: 'Zsálya', role: 'support', tweak: { life: 0.85, attackTime: 0.9 }, joins: 'Minden sebre van füvem.' },
  pilacs: { name: 'Pilács', role: 'support', tweak: { damage: 1.8, life: 0.9 }, joins: 'Együtt fényesebben égünk!' },

  nesz: { name: 'Nesz', role: 'assassin', tweak: {}, joins: 'Úgy jársz, mint az árnyék. Veled tartok!' },
  tovis: { name: 'Tövis', role: 'assassin', tweak: { damage: 1.2, life: 0.85 }, joins: 'Jövök neked egy szívességgel.' },
  surran: { name: 'Surran', role: 'assassin', tweak: { attackTime: 0.85, damage: 0.9 }, joins: 'Pislogtál? Már itt is vagyok.' },
  kosza: { name: 'Kósza', role: 'assassin', tweak: { life: 1.25, damage: 0.9 }, joins: 'Egyedül jártam. Eddig.' },
};

const FIGURE_HEIGHT = { orc: 56, forest: 58, dwarf: 48, night: 54 }; // a figura magassága, efölött van az életcsíkja

// Minden, amit a játék egy csatlósról tudni akar, a faját és a
// szintjét (xp: a tapasztalati pontjai) és a viselt tárgyait is beleértve.
export function describeCreature(id, race, xp = 0, equipment = {}) {
  const { name, role, tweak, joins } = creatures[id];
  const { name: roleName, trial, body, stats, texts, returnWhen } = roles[role];
  const tweaked = Object.fromEntries(Object.entries(tweak).map(([key, factor]) => [key, stats[key] * factor]));
  return {
    id,
    name,
    trial,
    returnWhen,
    kind: `${races[race].name}, ${roleName}`, // például „Törp, tank”
    level: levelOf(xp),
    xp,
    nextXp: nextLevelXp(xp),
    look: { body, head: races[race].color, scale: 1, height: FIGURE_HEIGHT[race], art: { race, role } },
    stats: { ...applyLevel({ ...stats, ...tweaked, race }, levelOf(xp)), items: Object.values(equipment) },
    texts: { ...texts(name), joins: `„${joins}”` },
  };
}
