// A kasztok. A kaszt határozza meg a toborzó mini játékot (trial), a
// képességet és az alap harci értékeket (a stats mezők magyarázata a
// battle/battle.js fájlban van).
// returnWhen: mikor bukkan fel újra a csatlós egy elrontott próba után.
export const roles = {
  tank: {
    name: 'tank',
    trial: 'defense',
    body: 0x6b7f3a,
    scale: 1.4,
    stats: { life: 390, damage: 14, attackTime: 1.2, range: 1, moveTime: 0.5, ability: 'wall' },
    returnWhen: { type: 'time', seconds: 120 },
    texts: (name) => ({
      intro: `${name} megsebesült, és árnyak közelednek!\nFuss az árnyaknak, hogy elűzd őket.`,
      accept: 'Megvédem!',
      start: 'Védd meg!',
    }),
  },
  melee: {
    name: 'közelharcos',
    trial: 'whirl',
    body: 0xd9822b,
    scale: 1.25,
    stats: { life: 255, damage: 24, attackTime: 1, range: 1, moveTime: 0.4, ability: 'whirl' },
    returnWhen: { type: 'time', seconds: 120 },
    texts: (name) => ({
      intro: 'Csald magadhoz az árnyakat, aztán\nemeld fel az ujjad: pörgés! (Gépen: szóköz)',
      accept: 'Kardot elő!',
      start: 'Várd ki, amíg közel érnek!',
      together: `${name} feláll, és veled pörög!`,
    }),
  },
  ranged: {
    name: 'távolsági',
    trial: 'archery',
    body: 0x4f9fc4,
    scale: 1.1,
    stats: { life: 120, damage: 28, attackTime: 1, range: 4, moveTime: 0.45, ability: 'pierce' },
    returnWhen: { type: 'time', seconds: 120 },
    texts: (name) => ({
      intro: `${name} bajban van, árnyak kerítették be!\nKoppints az árnyakra, hogy lelődd őket.`,
      accept: 'Segítek!',
      start: 'Célozz pontosan!',
    }),
  },
  support: {
    name: 'támogató',
    trial: 'light',
    body: 0xe58fb8,
    scale: 0.95,
    stats: { life: 150, damage: 8, attackTime: 1.1, range: 3, moveTime: 0.45, ability: 'heal' },
    returnWhen: { type: 'time', seconds: 180 },
    texts: (name) => ({
      intro: `${name} fénye kialvóban van!\nGyűjts neki szikrákat, és kerüld az árnyakat.`,
      accept: 'Hozok fényt!',
      start: 'Ne hagyd kialudni a fényét!',
    }),
  },
  assassin: {
    name: 'orgyilkos',
    trial: 'sneak',
    body: 0x5b3f8c,
    scale: 1,
    stats: { life: 150, damage: 30, attackTime: 0.9, range: 1, moveTime: 0.3, ability: 'shadowStep' },
    returnWhen: { type: 'time', seconds: 180 },
    texts: (name) => ({
      intro: `${name} fogságba esett! Szerezz 5 kulcsot,\nés kerüld az őrök sárga fénycsóváját.`,
      accept: 'Kiszabadítom!',
      start: 'Az őröket csak kikerülni lehet!',
      lost: `${name} az őrök fogságában maradt.`,
    }),
  },
};
