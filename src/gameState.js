import { races } from './battle/races.js';
import { creatures, describeCreature } from './creatures.js';
import { enemyGroups } from './enemies.js';
import { levelOf } from './levels.js';
import { startMap } from './maps/startMap.js';
import { isWalkable } from './movement.js';
import { MAX_THREAT, createRoaming, roamingGroup } from './roaming.js';

const ROAMING_ID = 'roaming';
const WILD_COUNT = 6; // ennyi csatlós vár egyszerre a térképen
const WILD_MINIMUM = 3; // ennyi akkor is, ha sokan elmenekültek
const ROAMING_DELAY = 120; // győzelem után ennyi másodperccel jön kóborló csapat
const SPACING = 3; // ennyi mezőre legyenek egymástól

// A játék állása. A save.js menti el: ha itt változik valami, ott növelni kell a
// verziószámot, és átalakítást kell írni a régi mentésekhez.
export function createGameState() {
  return {
    playTime: 0, // a térképen töltött idő másodpercben
    team: [], // a csatlósok azonosítói
    dead: [], // a harcban elesett csatlósok: ők már nem térnek vissza
    defeated: [], // a legyőzött ellenséges csapatok
    fledAt: {}, // melyik lény mikor (playTime) menekült el
    races: {}, // melyik csatlósnak mi a faja ebben a játékban
    xp: {}, // a csatlósok tapasztalati pontjai
    wild: [], // a térképen várakozó csatlósok: { id, col, row }
    formation: [], // a legutóbbi felállás: { id, col, row }
    threat: 0, // veszélyszint: ettől függ a következő kóborló csapat ereje
    roaming: null, // a térképen lévő kóborló csapat (roaming.js)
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
  return describeCreature(id, state.races[id], state.xp[id]);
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

// Mindig abból a kasztból jön új csatlós, amelyikből a legkevesebb van kint.
function fillWild(state, heroPos, random) {
  const fled = Object.keys(state.fledAt);
  const goal = Math.max(WILD_MINIMUM, WILD_COUNT - fled.length);
  while (state.wild.length < goal) {
    const taken = new Set([...state.team, ...state.dead, ...fled, ...state.wild.map(({ id }) => id)]);
    const free = Object.keys(creatures).filter((id) => !taken.has(id));
    if (free.length === 0) return;
    const sameRole = (id) => state.wild.filter((other) => creatures[other.id].role === creatures[id].role).length;
    const fewest = Math.min(...free.map(sameRole));
    placeWild(state, pick(free.filter((id) => sameRole(id) === fewest), random), heroPos, random);
  }
}

function placeWild(state, id, heroPos, random) {
  state.wild.push({ id, ...findSpot(state, heroPos, random) });
}

// Véletlen szabad hely, távol a hőstől és a többiektől.
function findSpot(state, heroPos, random) {
  const others = [heroPos, ...state.wild, ...visibleGroups(state)];
  const spots = [];
  startMap.tiles.forEach((line, y) => {
    line.forEach((tile, x) => {
      const spot = { col: x + 0.5, row: y + 0.5 };
      if (isWalkable(startMap.tiles, spot.col, spot.row)) spots.push(spot);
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
// túlélők fejlődnek. Visszaadja, mennyi TP járt fejenként, és ki lépett szintet.
export function finishBattle(state, { groupId, won, fallen, formation }) {
  state.team = state.team.filter((id) => !fallen.includes(id));
  state.formation = formation.filter(({ id }) => !fallen.includes(id));
  state.dead.push(...fallen);
  const { xp } = getGroup(state, groupId);
  const isRoaming = groupId === ROAMING_ID;
  // Vereség után könnyebb kóborló jön, hogy legyen esély újra megerősödni.
  state.threat = Math.max(1, Math.min(MAX_THREAT, state.threat + (won ? 1 : -2)));
  if (isRoaming) state.roaming = null;
  if (!state.roaming) state.roamingAt = state.playTime + ROAMING_DELAY;
  if (!won) return { xp: 0, levelUps: [] };

  if (!isRoaming) state.defeated.push(groupId);
  const levelUps = [];
  for (const { id } of state.formation) {
    const before = state.xp[id] ?? 0;
    state.xp[id] = before + xp;
    if (levelOf(before + xp) > levelOf(before)) levelUps.push({ id, level: levelOf(before + xp) });
  }
  return { xp, levelUps };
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
    placeWild(state, id, heroPos, random);
  }
  return returned;
}

// A térképen most látható ellenséges csapatok és a helyük.
export function visibleGroups(state) {
  const ids = Object.keys(enemyGroups).filter((id) => !state.defeated.includes(id));
  if (state.roaming) ids.push(ROAMING_ID);
  return ids.map((id) => ({ id, ...getGroup(state, id).spot }));
}

export function getGroup(state, id) {
  return id === ROAMING_ID ? roamingGroup(state.roaming) : enemyGroups[id];
}

// Ha eljött az ideje, megjelenik egy új kóborló csapat. Igazat ad vissza, ha most jött.
export function updateRoaming(state, heroPos, random = Math.random) {
  if (state.roaming || state.roamingAt === null || state.playTime < state.roamingAt) return false;
  state.roaming = createRoaming(state.threat, findSpot(state, heroPos, random), random);
  state.roamingAt = null;
  return true;
}

export function allGroupsDefeated(state) {
  return state.defeated.length === Object.keys(enemyGroups).length;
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
