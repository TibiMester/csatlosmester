// Az ellenfelek adatai. A stats mezők magyarázata a battle/battle.js fájlban van.
export const enemies = {
  whelp: {
    name: 'Kis árny',
    look: { body: 0x3a2450, head: 0xff7d95, scale: 0.85 },
    stats: { life: 110, damage: 12, attackTime: 1, range: 1, moveTime: 0.45 },
  },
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
  hound: {
    name: 'Árnyfarkas',
    look: { body: 0x1c1c2e, head: 0xffe14d, scale: 0.9 },
    stats: { life: 190, damage: 20, attackTime: 0.8, range: 1, moveTime: 0.22 },
  },
  lord: {
    name: 'Árnyúr',
    look: { body: 0x14061f, head: 0xff1f3d, scale: 1.7 },
    stats: { life: 1250, damage: 40, attackTime: 1.3, range: 1, moveTime: 0.6, ability: 'whirl' },
  },
};

// Egy ellenfél harci értékei a csapata erejével (power) szorozva.
export function enemyStats(enemy, power) {
  const { stats } = enemies[enemy];
  return { ...stats, life: stats.life * power, damage: stats.damage * power };
}

// Az állandó ellenséges csapatok a térképen.
// spot: hol állnak. leader: ki látszik belőlük a térképen. level, advised és
// advisedLevel: a nehézség, az ajánlott létszám és szint, ezt a játékos harc
// előtt látja. power: ennyiszer erősebbek az alapnál. xp: ennyi
// tapasztalati pontot kap érte minden túlélő harcos.
// fighters: ki hol kezd a csatatéren (felső négy sor: 0-3).
export const enemyGroups = {
  strays: {
    name: 'Kóbor árnyak',
    level: 'könnyű',
    advised: 2,
    advisedLevel: 1,
    power: 1,
    xp: 1,
    leader: 'whelp',
    spot: { col: 9.5, row: 13.5 },
    fighters: [
      { enemy: 'whelp', col: 2, row: 3 },
      { enemy: 'whelp', col: 4, row: 3 },
    ],
  },
  shadowPatrol: {
    name: 'Árnyjárőr',
    level: 'közepes',
    advised: 3,
    advisedLevel: 1,
    power: 1,
    xp: 2,
    leader: 'shadow',
    spot: { col: 15.5, row: 9.5 },
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'shadowArcher', col: 3, row: 1 },
    ],
  },
  ambush: {
    name: 'Íjászles',
    level: 'közepes',
    advised: 4,
    advisedLevel: 2,
    power: 1.1,
    xp: 3,
    leader: 'shadowArcher',
    spot: { col: 3.5, row: 8.5 },
    fighters: [
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'shadowArcher', col: 1, row: 0 },
      { enemy: 'shadowArcher', col: 2, row: 0 },
      { enemy: 'shadowArcher', col: 3, row: 0 },
      { enemy: 'shadowArcher', col: 4, row: 0 },
    ],
  },
  pack: {
    name: 'Árnyfalka',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 3,
    power: 1.2,
    xp: 4,
    leader: 'hound',
    spot: { col: 10.5, row: 1.5 },
    fighters: [0, 1, 2, 3, 4, 5].map((col) => ({ enemy: 'hound', col, row: 2 + (col % 2) })),
  },
  lord: {
    name: 'Árnyúr',
    level: 'nagyon nehéz',
    advised: 5,
    advisedLevel: 4,
    power: 1.3,
    xp: 5,
    leader: 'lord',
    spot: { col: 17.5, row: 14.5 },
    fighters: [
      { enemy: 'lord', col: 2, row: 2 },
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'shadowArcher', col: 1, row: 0 },
      { enemy: 'shadowArcher', col: 4, row: 0 },
    ],
  },
};
