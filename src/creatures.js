// A toborozható lények adatai.
// trial: a kasztjához illő próba (a lista a scenes/RecruitScene.js fájlban van).
// stats: a harci értékei (a mezők magyarázata a battle/battle.js fájlban van).
// spots: ahol a térképen felbukkanhat (sorban halad rajtuk, ha elmenekül).
// returnWhen: mikor bukkan fel újra egy elrontott próba után.
export const creatures = {
  grum: {
    name: 'Grum',
    role: 'tank',
    trial: 'defense',
    look: { body: 0x6b7f3a, head: 0x9bb356, scale: 1.4 },
    stats: { life: 390, damage: 14, attackTime: 1.2, range: 1, moveTime: 0.5, ability: 'wall' },
    texts: {
      intro: 'Grum megsebesült, és árnyak közelednek!\nFuss az árnyaknak, hogy elűzd őket.',
      accept: 'Megvédem!',
      start: 'Védd meg!',
      joins: '„Megvédtél. Veled tartok!”',
    },
    spots: [
      { col: 12.5, row: 8.5 },
      { col: 3.5, row: 14.5 },
      { col: 16.5, row: 4.5 },
    ],
    returnWhen: { type: 'time', seconds: 120 },
  },
  szilka: {
    name: 'Szilka',
    role: 'távolsági',
    trial: 'archery',
    look: { body: 0x4f9fc4, head: 0xbfe9ff, scale: 1.1 },
    stats: { life: 120, damage: 28, attackTime: 1.0, range: 4, moveTime: 0.45, ability: 'pierce' },
    texts: {
      intro: 'Szilkát, az íjászt árnyak kerítették be!\nKoppints az árnyakra, hogy lelődd őket.',
      accept: 'Segítek!',
      start: 'Célozz pontosan!',
      joins: '„Jó szemed van. Veled tartok!”',
    },
    spots: [
      { col: 4.5, row: 7.5 },
      { col: 17.5, row: 15.5 },
      { col: 6.5, row: 18.5 },
    ],
    returnWhen: { type: 'time', seconds: 120 },
  },
  morzsa: {
    name: 'Morzsa',
    role: 'támogató',
    trial: 'light',
    look: { body: 0xe58fb8, head: 0xffd9ec, scale: 0.9 },
    stats: { life: 150, damage: 8, attackTime: 1.1, range: 3, moveTime: 0.45, ability: 'heal' },
    texts: {
      intro: 'Morzsa, az erdei szellem fénye kialvóban!\nGyűjts neki szikrákat, és kerüld az árnyakat.',
      accept: 'Hozok fényt!',
      start: 'Ne hagyd kialudni a fényét!',
      joins: '„Nem hagytál a sötétben. Veled tartok!”',
    },
    spots: [
      { col: 13.5, row: 15.5 },
      { col: 2.5, row: 1.5 },
      { col: 18.5, row: 8.5 },
    ],
    returnWhen: { type: 'time', seconds: 180 },
  },
  vadoc: {
    name: 'Vadóc',
    role: 'közelharcos',
    trial: 'whirl',
    look: { body: 0xd9822b, head: 0xffc58a, scale: 1.25 },
    stats: { life: 255, damage: 24, attackTime: 1.0, range: 1, moveTime: 0.4, ability: 'whirl' },
    texts: {
      intro: 'Csald magadhoz az árnyakat, aztán\nemeld fel az ujjad: pörgés! (Gépen: szóköz)',
      accept: 'Kardot elő!',
      start: 'Várd ki, amíg közel érnek!',
      together: 'Vadóc feláll, és veled pörög!',
      joins: '„Micsoda forgószél! Veled tartok!”',
    },
    spots: [
      { col: 5.5, row: 12.5 },
      { col: 10.5, row: 2.5 },
      { col: 13.5, row: 18.5 },
    ],
    returnWhen: { type: 'time', seconds: 120 },
  },
  nesz: {
    name: 'Nesz',
    role: 'orgyilkos',
    trial: 'sneak',
    look: { body: 0x7b4fb0, head: 0xd3b8f5, scale: 1 },
    stats: { life: 150, damage: 30, attackTime: 0.9, range: 1, moveTime: 0.3, ability: 'shadowStep' },
    texts: {
      intro: 'Neszt elfogták! Szerezd meg az 5 kulcsot,\nés kerüld az őrök sárga fénycsóváját.',
      accept: 'Kiszabadítom!',
      start: 'Az őröket csak kikerülni lehet!',
      lost: 'Az őrök elhurcolták Neszt.',
      joins: '„Úgy jársz, mint az árnyék. Veled tartok!”',
    },
    spots: [
      { col: 8.5, row: 15.5 },
      { col: 18.5, row: 1.5 },
      { col: 1.5, row: 17.5 },
    ],
    returnWhen: { type: 'time', seconds: 180 },
  },
};
