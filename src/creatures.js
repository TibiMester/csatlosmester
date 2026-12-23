// A toborozható lények adatai.
// trial: a kasztjához illő próba (a lista a scenes/RecruitScene.js fájlban van).
// spots: ahol a térképen felbukkanhat (sorban halad rajtuk, ha elmenekül).
// returnWhen: mikor bukkan fel újra egy elrontott próba után.
export const creatures = {
  grum: {
    name: 'Grum',
    role: 'tank',
    trial: 'defense',
    look: { body: 0x6b7f3a, head: 0x9bb356, scale: 1.4 },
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
};
