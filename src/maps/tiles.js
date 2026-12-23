// A csempék fajtái. A szám ugyanaz, mint a Tiled térképekben (0 = üres).
// walkable: rá lehet-e lépni. block: ilyen magas tömb. prop: ez áll rajta
// (a rajzok a ui/mapArt.js fájlban vannak).
export const TILES = {
  1: { name: 'fű', color: 0x5fa052, walkable: true },
  2: { name: 'víz', color: 0x3a7bd5 },
  3: { name: 'szikla', color: 0x8a8d93, block: 14 },
  4: { name: 'ösvény', color: 0xb89a66, walkable: true },
  5: { name: 'kőpadló', color: 0x7d7f95, walkable: true },
  6: { name: 'várfal', color: 0x5a5d75, block: 34 },
  7: { name: 'oszlop', color: 0x7d7f95, prop: 'pillar' },
  8: { name: 'homok', color: 0xcfa062, walkable: true },
  9: { name: 'vörös szikla', color: 0xa4502f, block: 22 },
  10: { name: 'csontok', color: 0xcfa062, walkable: true, prop: 'bones' },
  11: { name: 'barlangpadló', color: 0x6a5d53, walkable: true },
  12: { name: 'barlangfal', color: 0x38302b, block: 28 },
  13: { name: 'láva', color: 0xf06a24 },
  14: { name: 'kristály', color: 0x6a5d53, prop: 'crystal' },
  15: { name: 'erdőtalaj', color: 0x3f7a45, walkable: true },
  16: { name: 'fa', color: 0x3f7a45, prop: 'tree' },
  17: { name: 'virág', color: 0x3f7a45, walkable: true, prop: 'flower' },
  18: { name: 'láp', color: 0x4b5a78, walkable: true },
  19: { name: 'sötét víz', color: 0x1f2a4a },
  20: { name: 'holdgomba', color: 0x4b5a78, prop: 'mushroom' },
  21: { name: 'híd', color: 0x7a5a3c, walkable: true },
  22: { name: 'szőnyeg', color: 0x8c2f45, walkable: true },
  23: { name: 'sátor', color: 0xcfa062, prop: 'tent' },
  24: { name: 'tábortűz', color: 0xcfa062, prop: 'campfire' },
};
