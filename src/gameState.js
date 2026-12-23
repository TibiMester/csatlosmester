import { races } from './battle/races.js';
import { creatures, describeCreature } from './creatures.js';
import { enemyGroups } from './enemies.js';
import { takeItem } from './inventory.js';
import { levelOf } from './levels.js';
import { START_MAP, maps } from './maps/index.js';
import { mirrorFighters } from './mirror.js';
import { isWalkable } from './movement.js';
import { removePotion } from './potions.js';
import { countRoaming, createStory, hasFlag, isRevealed, updateStory, waitingShade } from './quests.js';
import { MAX_THREAT, createRoaming, roamingGroup } from './roaming.js';

const ROAMING_ID = 'roaming';
const HOME_MAP = 'valley'; // itt bármelyik nép csatlósai előfordulnak
const HOME_MINIMUM = 2; // ennyien várnak itt akkor is, ha sokan elmenekültek
const ROAMING_DELAY = 120; // győzelem után ennyi másodperccel jön kóborló csapat
const CLOVER_GOLD = 10; // ennyi aranyat hoz a Szerencselóhere
const CLOSED_DOOR = 0; // üres mező: nem lehet rálépni
const SPACING = 3; // ennyi mezőre legyenek egymástól

// A játék állása. A save.js menti el: ha itt változik valami, ott növelni kell a
// verziószámot, és átalakítást kell írni a régi mentésekhez.
export function createGameState() {
  return {
    map: START_MAP, // melyik térképen van a hős
    playTime: 0, // a térképen töltött idő másodpercben
    team: [], // a csatlósok azonosítói
    dead: [], // a harcban elesett csatlósok: ők már nem térnek vissza
    defeated: [], // a legyőzött ellenséges csapatok
    fledAt: {}, // melyik lény mikor (playTime) menekült el
    races: {}, // melyik csatlósnak mi a faja ebben a játékban
    xp: {}, // a csatlósok tapasztalati pontjai
    wild: [], // a térképeken várakozó csatlósok: { id, map, col, row }
    gold: 0,
    items: [], // a megszerzett tárgyak (inventory.js)
    sold: [], // az eladott tárgyak: a boltokban visszavehetők
    potions: {}, // melyik italból hány van (potions.js)
    opened: [], // a kinyitott ládák
    equipment: {}, // melyik csatlós mit visel
    story: createStory(), // a küldetések állása (quests.js)
    formation: [], // a legutóbbi felállás: { id, col, row }
    threat: 0, // veszélyszint: ettől függ a következő kóborló csapat ereje
    roaming: null, // a kóborló csapat és a helye (roaming.js)
    roamingAt: null, // mikor (playTime) jön a következő
  };
}

// Kiosztja a hiányzó fajokat, és feltölti a térképet. Új játéknál és
// betöltéskor is kell, így a később hozzáadott csatlósok is bekerülnek.
export function completeState(state, heroPos, random = Math.random) {
  assignRaces(state, random);
  fillWild(state, heroPos, random);
}

export function getCreature(state, id) {
  return describeCreature(id, state.races[id], state.xp[id], state.equipment[id]);
}

// Véletlenül oszt, de minden fajból nagyjából ugyanannyi lesz.
function assignRaces(state, random) {
  const counts = Object.fromEntries(Object.keys(races).map((race) => [race, 0]));
  for (const race of Object.values(state.races)) counts[race] += 1;
  for (const id of shuffle(Object.keys(creatures).filter((id) => !state.races[id]), random)) {
    const fewest = Math.min(...Object.values(counts));
    const race = pick(Object.keys(counts).filter((key) => counts[key] === fewest), random);
    state.races[id] = race;
    counts[race] += 1;
  }
}

// Minden térképre annyi csatlóst tesz, amennyi oda való (a térkép wild értéke).
// A népek földjén csak az adott nép csatlósai várnak.
function fillWild(state, heroPos, random) {
  for (const [mapId, { wild, race }] of Object.entries(maps)) {
    const fled = Object.keys(state.fledAt).length;
    const goal = mapId === HOME_MAP ? Math.max(HOME_MINIMUM, wild - fled) : wild;
    while (wildOn(state, mapId).length < goal) {
      const id = pickNewcomer(state, mapId, race, random);
      if (!id) break;
      placeWild(state, id, mapId, heroPos, random);
    }
  }
}

// Abból a kasztból választ, amelyikből a legkevesebb van azon a térképen.
function pickNewcomer(state, mapId, race, random) {
  const taken = new Set([...state.team, ...state.dead, ...Object.keys(state.fledAt), ...state.wild.map(({ id }) => id)]);
  const free = Object.keys(creatures).filter((id) => !taken.has(id) && (!race || state.races[id] === race));
  if (free.length === 0) return null;
  const sameRole = (id) => wildOn(state, mapId).filter((other) => creatures[other.id].role === creatures[id].role).length;
  const fewest = Math.min(...free.map(sameRole));
  return pick(free.filter((id) => sameRole(id) === fewest), random);
}

export function wildOn(state, mapId) {
  return state.wild.filter(({ map }) => map === mapId);
}

function placeWild(state, id, mapId, heroPos, random) {
  state.wild.push({ id, ...findSpot(state, mapId, heroPos, random) });
}

// Véletlen szabad hely egy térképen, távol a hőstől és mindentől, ami ott van.
function findSpot(state, mapId, heroPos, random) {
  const { tiles, enemies, portals, sealed, chests, npcs, pickups, spots: goals } = maps[mapId];
  const others = [...wildOn(state, mapId), ...groupsOn(state, mapId), ...enemies, ...portals, ...sealed, ...chests, ...npcs, ...pickups, ...goals];
  if (state.map === mapId) others.push(heroPos);
  const spots = [];
  tiles.forEach((line, y) => {
    line.forEach((tile, x) => {
      const spot = { map: mapId, col: x + 0.5, row: y + 0.5 };
      if (isWalkable(tiles, spot.col, spot.row)) spots.push(spot);
    });
  });
  const roomy = spots.filter((spot) => others.every((o) => Math.hypot(o.col - spot.col, o.row - spot.row) >= SPACING));
  return pick(roomy.length > 0 ? roomy : spots, random);
}

export function recruit(state, id, heroPos) {
  removeWild(state, id);
  if (!state.team.includes(id)) state.team.push(id);
  fillWild(state, heroPos, Math.random);
}

// Elrontott próba: a lény elrejtőzik, és később máshol bukkan fel.
export function flee(state, id, heroPos) {
  removeWild(state, id);
  state.fledAt[id] = state.playTime;
  fillWild(state, heroPos, Math.random);
}

function removeWild(state, id) {
  state.wild = state.wild.filter((other) => other.id !== id);
}

// Csata vége: az elesettek végleg elvesznek, a legyőzött csapat eltűnik, a
// túlélők fejlődnek. Az elesettek tárgyai visszakerülnek a hátizsákba.
// potion: a megivott ital, ha volt.
// Visszaadja, mennyi TP járt fejenként, mennyi arany, ki lépett szintet, mi a zsákmány, és
// mi az új teendő, ha egy küldetés továbblépett.
export function finishBattle(state, { groupId, won, fallen, formation, potion }) {
  if (potion) removePotion(state, potion);
  state.team = state.team.filter((id) => !fallen.includes(id));
  state.formation = formation.filter(({ id }) => !fallen.includes(id));
  state.dead.push(...fallen);
  for (const id of fallen) delete state.equipment[id];
  const { xp, gold, loot } = getGroup(state, groupId);
  const isRoaming = groupId === ROAMING_ID;
  // Vereség után könnyebb kóborló jön, hogy legyen esély újra megerősödni.
  state.threat = Math.max(1, Math.min(MAX_THREAT, state.threat + (won ? 1 : -2)));
  if (isRoaming) state.roaming = null;
  if (!state.roaming) state.roamingAt = state.playTime + ROAMING_DELAY;
  if (!won) return { xp: 0, gold: 0, levelUps: [], loot: null, task: null };

  if (isRoaming) countRoaming(state);
  else state.defeated.push(groupId);
  const levelUps = [];
  for (const { id } of state.formation) {
    const before = state.xp[id] ?? 0;
    state.xp[id] = before + xp;
    if (levelOf(before + xp) > levelOf(before)) levelUps.push({ id, level: levelOf(before + xp) });
  }
  const isLucky = state.formation.some(({ id }) => state.equipment[id]?.charm === 'luckyClover');
  const earned = gold + (isLucky ? CLOVER_GOLD : 0);
  state.gold += earned;
  const isNew = Boolean(loot) && takeItem(state, loot);
  return { xp, gold: earned, levelUps, loot: isNew ? loot : null, task: updateStory(state) };
}

// Teljesült-e a visszatérés feltétele? Új feltétel (például egy küldetés
// teljesítése) ide kerül, új "type" néven.
function canReturn(state, id) {
  const condition = getCreature(state, id).returnWhen;
  switch (condition.type) {
    case 'time':
      return state.playTime - state.fledAt[id] >= condition.seconds;
    default:
      throw new Error(`Ismeretlen visszatérési feltétel: ${condition.type}`);
  }
}

// Visszaadja azokat a lényeket, amelyek most tértek vissza.
export function returnCreatures(state, heroPos, random = Math.random) {
  const returned = Object.keys(state.fledAt).filter((id) => canReturn(state, id));
  for (const id of returned) {
    delete state.fledAt[id];
    // Ha a Völgy már tele van, a saját népe földjén bukkan fel.
    const isFull = wildOn(state, HOME_MAP).length >= maps[HOME_MAP].wild;
    placeWild(state, id, isFull ? landOf(state.races[id]) : HOME_MAP, heroPos, random);
  }
  return returned;
}

function landOf(race) {
  return Object.keys(maps).find((id) => maps[id].race === race);
}

// Az egyik térképen most látható ellenséges csapatok: { id, col, row }.
export function groupsOn(state, mapId) {
  const groups = maps[mapId].enemies
    .filter((place) => !state.defeated.includes(place.name) && isRevealed(state, place))
    .map(({ name, col, row }) => ({ id: name, col, row }));
  const { roaming } = state;
  if (roaming?.map === mapId) groups.push({ id: ROAMING_ID, col: roaming.col, row: roaming.row });
  return groups;
}

export function getGroup(state, id) {
  if (id === ROAMING_ID) return roamingGroup(state.roaming);
  const group = enemyGroups[id];
  if (id === 'mirrorTeam') return { ...group, fighters: mirrorFighters(state.team.map((member) => getCreature(state, member))) };
  const isHelped = group.helped && hasFlag(state, group.helped.flag);
  return isHelped ? { ...group, power: group.helped.power } : group;
}

// Ha eljött az ideje, megjelenik egy új kóborló csapat. Igazat ad vissza, ha most jött.
export function updateRoaming(state, heroPos, random = Math.random) {
  if (state.roaming || state.roamingAt === null || state.playTime < state.roamingAt) return false;
  // Ott jelenik meg, ahol a hős jár. A Hajnalvár védett, oda nem mehetnek.
  const mapId = maps[state.map].wild > 0 ? state.map : HOME_MAP;
  state.roaming = createRoaming(state.threat, findSpot(state, mapId, heroPos, random), random);
  state.roamingAt = null;
  return true;
}

// Átlép egy átjárón. Visszaadja a hős új helyét.
export function travel(state, { to, target }) {
  state.map = to;
  const { col, row } = maps[to].portals.find(({ name }) => name === target);
  return { col, row };
}

// Az egyik térkép most használható átjárói és zárt kapui.
export function portalsOn(state, mapId) {
  return maps[mapId].portals.filter((place) => isRevealed(state, place));
}

export function sealedOn(state, mapId) {
  return maps[mapId].sealed.filter((place) => isRevealed(state, place));
}

// A még zárt ajtók által elfoglalt mezők: { col, row, race }.
export function closedDoorsOn(state, mapId) {
  return maps[mapId].doors
    .filter(({ opens, group }) => !hasFlag(state, opens) && !state.defeated.includes(group))
    .flatMap(({ col, row, width, race }) => Array.from({ length: width }, (_, i) => ({ col: col + i, row, race })));
}

// A térkép mezői úgy, hogy a zárt ajtókon nem lehet átmenni.
export function tilesOn(state, mapId) {
  const tiles = maps[mapId].tiles.map((line) => [...line]);
  for (const { col, row } of closedDoorsOn(state, mapId)) tiles[Math.floor(row)][Math.floor(col)] = CLOSED_DOOR;
  return tiles;
}

// Az egyik térképen még kinyitatlan ládák.
export function chestsOn(state, mapId) {
  return maps[mapId].chests.filter(({ name }) => !state.opened.includes(name));
}

// A ládában arany (gold) vagy a nevével azonos tárgy van.
export function openChest(state, { name, gold }) {
  state.opened.push(name);
  if (gold) state.gold += gold;
  else takeItem(state, name);
}

// Az egyik térképen most felvehető küldetéstárgyak.
export function pickupsOn(state, mapId) {
  return maps[mapId].pickups.filter((place) => isUnfound(state, place));
}

// A küldetések most elérendő helyei.
export function spotsOn(state, mapId) {
  return maps[mapId].spots.filter((place) => isUnfound(state, place));
}

// A lámpások mindig látszanak: { name, col, row, isLit }.
export function lanternsOn(state, mapId) {
  return maps[mapId].spots.filter(({ needsFlame }) => needsFlame).map((place) => ({ ...place, isLit: state.story.found.includes(place.name) }));
}

function isUnfound(state, place) {
  return !state.story.found.includes(place.name) && isRevealed(state, place);
}

export function npcsOn(state, mapId) {
  // A ködben (mist) csak akkor áll valaki, ha van kitől búcsúzni.
  return maps[mapId].npcs.filter((place) => isRevealed(state, place) && (!place.mist || waitingShade(state)));
}

// A küldetések csapatai nem számítanak, mert döntéstől függ, megjelennek-e.
export function allGroupsDefeated(state) {
  const places = Object.values(maps).flatMap(({ enemies }) => enemies);
  return places.every(({ name, quest }) => quest || state.defeated.includes(name));
}

// Maradt-e még csatlós, aki él?
export function hasLivingCreature(state) {
  return state.dead.length < Object.keys(creatures).length;
}

function pick(list, random) {
  return list[Math.floor(random() * list.length)];
}

function shuffle(list, random) {
  return list
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}
