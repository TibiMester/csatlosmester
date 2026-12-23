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
    name: 'Sötétmarok',
    look: { body: 0x14061f, head: 0xff1f3d, scale: 1.7 },
    stats: { life: 1250, damage: 40, attackTime: 1.3, range: 1, moveTime: 0.6, ability: 'whirl' },
  },
  morvan: {
    name: 'Morvan',
    look: { body: 0x0c0716, head: 0xe8dcff, scale: 1.75 },
    stats: { life: 1500, damage: 42, attackTime: 1.2, range: 1, moveTime: 0.5, ability: 'whirl' },
  },
  gatekeeper: {
    name: 'Kapuőr',
    look: { body: 0x1a1030, head: 0xc77dff, scale: 1.45 },
    stats: { life: 520, damage: 24, attackTime: 1.2, range: 1, moveTime: 0.6, ability: 'wall' },
  },
};

// Egy ellenfél harci értékei a csapata erejével (power) szorozva.
export function enemyStats(enemy, power) {
  const { stats } = enemies[enemy];
  return { ...stats, life: stats.life * power, damage: stats.damage * power };
}

// Egy csapattag harci értékei és kinézete. A tükörcsapat tagjai magukkal hozzák a sajátjukat (mirror.js).
export function describeEnemy({ enemy, stats, look }, power) {
  return { stats: stats ?? enemyStats(enemy, power), look: look ?? enemies[enemy].look };
}

// Az állandó ellenséges csapatok a térképen.
// Hogy hol állnak, az a térképen van (enemy objektum). leader: ki látszik
// belőlük a térképen. loot (nem kötelező): ezt a tárgyat őrzik (items.js).
// helped (nem kötelező): ha megvan ez a döntés (flag), ennyi az erejük.
// level, advised és advisedLevel: a nehézség, az ajánlott létszám és szint, ezt a játékos harc
// előtt látja. power: ennyiszer erősebbek az alapnál. xp: ennyi
// tapasztalati pontot kap érte minden túlélő harcos. gold: ennyi arany jár.
// fighters: ki hol kezd a csatatéren (felső négy sor: 0-3).
export const enemyGroups = {
  strays: {
    name: 'Kóbor árnyak',
    level: 'könnyű',
    advised: 2,
    advisedLevel: 1,
    power: 1,
    xp: 1,
    gold: 15,
    leader: 'whelp',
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
    gold: 25,
    leader: 'shadow',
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
    power: 1.25,
    xp: 3,
    gold: 35,
    leader: 'shadowArcher',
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
    advisedLevel: 4,
    power: 1.6,
    xp: 4,
    gold: 50,
    leader: 'hound',
    fighters: [0, 1, 2, 3, 4, 5].map((col) => ({ enemy: 'hound', col, row: 2 + (col % 2) })),
  },
  lord: {
    name: 'Sötétmarok, az Árnyúr hadvezére',
    level: 'nagyon nehéz',
    advised: 5,
    advisedLevel: 5,
    power: 1.65,
    xp: 5,
    gold: 100,
    leader: 'lord',
    fighters: [
      { enemy: 'lord', col: 2, row: 2 },
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'shadowArcher', col: 1, row: 0 },
      { enemy: 'shadowArcher', col: 4, row: 0 },
    ],
  },
  drumThieves: {
    name: 'Dobtolvajok',
    level: 'közepes',
    advised: 4,
    advisedLevel: 2,
    power: 1.4,
    xp: 3,
    gold: 40,
    loot: 'shadowBlade',
    leader: 'shadow',
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'hound', col: 0, row: 2 },
      { enemy: 'hound', col: 5, row: 2 },
    ],
  },
  mineHorrors: {
    name: 'Tárnarémek',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 2,
    power: 1.6,
    xp: 3,
    gold: 40,
    loot: 'thornMedal',
    leader: 'shadow',
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
    ],
  },
  leafEaters: {
    name: 'Lombrágók',
    level: 'közepes',
    advised: 5,
    advisedLevel: 2,
    power: 1.5,
    xp: 3,
    gold: 40,
    loot: 'batFang',
    leader: 'whelp',
    fighters: [0, 1, 2, 3, 4, 5].map((col) => ({ enemy: 'whelp', col, row: 3 })).concat([
      { enemy: 'shadowArcher', col: 2, row: 1 },
      { enemy: 'shadowArcher', col: 3, row: 1 },
    ]),
  },
  mistWalkers: {
    name: 'Ködjárók',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 3,
    power: 1.45,
    xp: 3,
    gold: 40,
    loot: 'mistCloak',
    leader: 'hound',
    fighters: [
      { enemy: 'hound', col: 0, row: 3 },
      { enemy: 'hound', col: 5, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadowArcher', col: 1, row: 0 },
      { enemy: 'shadowArcher', col: 2, row: 0 },
      { enemy: 'shadowArcher', col: 4, row: 0 },
    ],
  },
  // A Nagy Dob küldetés csatája. Ha a két törzs összefogott, könnyebb.
  drumRitual: {
    name: 'Árnyak a dobkörnél',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 3,
    power: 1.5,
    helped: { flag: 'drumShared', power: 1.3 },
    xp: 3,
    gold: 50,
    leader: 'shadow',
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'hound', col: 0, row: 2 },
      { enemy: 'shadowArcher', col: 2, row: 1 },
      { enemy: 'shadowArcher', col: 3, row: 1 },
    ],
  },
  // A befalazottak küldetés csatája. Ha a törpök is segítenek, könnyebb.
  wallShadows: {
    name: 'Kitörő árnyak',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 4,
    power: 1.5,
    helped: { flag: 'dwarvesTogether', power: 1.35 },
    xp: 4,
    gold: 60,
    leader: 'shadow',
    fighters: [
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'shadow', col: 4, row: 3 },
      { enemy: 'whelp', col: 0, row: 2 },
      { enemy: 'whelp', col: 5, row: 2 },
      { enemy: 'shadowArcher', col: 2, row: 0 },
    ],
  },
  // Parázs hazaútját állják el. A másik járaton ki lehet kerülni őket.
  tunnelAmbush: {
    name: 'Leselkedő árnyak',
    level: 'közepes',
    advised: 4,
    advisedLevel: 2,
    power: 1.2,
    xp: 2,
    gold: 25,
    leader: 'whelp',
    fighters: [
      { enemy: 'whelp', col: 1, row: 3 },
      { enemy: 'whelp', col: 2, row: 3 },
      { enemy: 'whelp', col: 3, row: 3 },
      { enemy: 'whelp', col: 4, row: 3 },
      { enemy: 'hound', col: 5, row: 2 },
      { enemy: 'shadowArcher', col: 2, row: 1 },
    ],
  },
  // Az Árnyvár első terme. Ha a játékos összehozta a népeket, könnyebb.
  gateGuards: {
    name: 'Az Árnyvár kapuőrei',
    level: 'nagyon nehéz',
    advised: 5,
    advisedLevel: 5,
    power: 1.35,
    helped: { flag: 'alliesAtGate', power: 1.2 },
    xp: 4,
    gold: 80,
    leader: 'gatekeeper',
    fighters: [
      { enemy: 'gatekeeper', col: 1, row: 3 },
      { enemy: 'gatekeeper', col: 4, row: 3 },
      { enemy: 'shadow', col: 2, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'hound', col: 0, row: 2 },
      { enemy: 'hound', col: 5, row: 2 },
      { enemy: 'shadowArcher', col: 2, row: 0 },
      { enemy: 'shadowArcher', col: 3, row: 0 },
    ],
  },
  // A tükörterem: a harcosait a gameState.js getGroup függvénye tölti ki.
  mirrorTeam: {
    name: 'A csapatod árnymása',
    level: 'nehéz',
    advised: 5,
    advisedLevel: 5,
    power: 1,
    xp: 4,
    gold: 80,
    leader: 'shadow',
    fighters: [],
  },
  // A végső csata a trónteremben.
  morvan: {
    name: 'Morvan, az Árnyúr',
    level: 'nagyon nehéz',
    advised: 5,
    advisedLevel: 5,
    power: 1.3,
    xp: 5,
    gold: 150,
    leader: 'morvan',
    fighters: [
      { enemy: 'morvan', col: 2, row: 2 },
      { enemy: 'shadow', col: 1, row: 3 },
      { enemy: 'shadow', col: 3, row: 3 },
      { enemy: 'hound', col: 5, row: 2 },
      { enemy: 'shadowArcher', col: 1, row: 0 },
      { enemy: 'shadowArcher', col: 4, row: 0 },
    ],
  },
};
