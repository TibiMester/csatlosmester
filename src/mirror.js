import { startFormation } from './battle/formation.js';

const MIRROR_SIZE = 5;
const MIRROR_POWER = 1.1; // ennyiszer erősebbek az eredetinél (szimulációval hangolva)
const LAST_ROW = 7; // a csatatér alsó sora, innen tükrözünk felfelé
const MIRROR_HEAD = 0x8f86ad;

// Negyedére sötétíti a színt.
const darken = (color) => (color >> 2) & 0x3f3f3f;

// Az Árnyvár tükörcsapata: a hős legtapasztaltabb csatlósai árnyként. Ugyanaz a
// szintjük és a képességük, de nincs tárgyuk, és nem számít a fajuk.
// members: a csapat leírásai (creatures.js).
export function mirrorFighters(members) {
  const best = [...members].sort((a, b) => b.xp - a.xp).slice(0, MIRROR_SIZE);
  return startFormation(best).map(({ id, col, row }) => {
    const { stats, look } = best.find((member) => member.id === id);
    const { race, items, ...own } = stats;
    return {
      enemy: id,
      col,
      row: LAST_ROW - row,
      stats: { ...own, life: own.life * MIRROR_POWER, damage: own.damage * MIRROR_POWER },
      look: { ...look, body: darken(look.body), head: MIRROR_HEAD, art: { ...look.art, isShade: true } },
    };
  });
}
