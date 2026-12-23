// A toborozható lények adatai.
// spots: ahol a térképen felbukkanhat (sorban halad rajtuk, ha elmenekül).
// returnWhen: mikor bukkan fel újra egy elrontott próba után.
export const creatures = {
  grum: {
    name: 'Grum',
    role: 'tank',
    look: { body: 0x6b7f3a, head: 0x9bb356, scale: 1.4 },
    spots: [
      { col: 12.5, row: 8.5 },
      { col: 3.5, row: 14.5 },
      { col: 16.5, row: 4.5 },
    ],
    returnWhen: { type: 'time', seconds: 120 },
  },
};
