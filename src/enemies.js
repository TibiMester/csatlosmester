// Az ellenfelek adatai. A stats mezők magyarázata a battle/battle.js fájlban van.
export const enemies = {
  shadow: {
    name: 'Árny',
    look: { body: 0x2b1040, head: 0xff4d6d, scale: 1.1 },
    stats: { life: 220, damage: 18, attackTime: 1, range: 1, moveTime: 0.45 },
  },
  shadowArcher: {
    name: 'Árnyíjász',
    look: { body: 0x4a1f4f, head: 0xff9f45, scale: 0.95 },
    stats: { life: 120, damage: 14, attackTime: 1.2, range: 4, moveTime: 0.5 },
  },
};

// Ellenséges csapatok a térképen.
// spot: hol állnak. fighters: ki hol kezd a csatatéren (felső négy sor: 0-3).
export const enemyGroups = {
  shadowPatrol: {
    name: 'Árnyjárőr',
    spot: { col: 15.5, row: 9.5 },
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'shadowArcher', col: 3, row: 1 },
    ],
  },
};
