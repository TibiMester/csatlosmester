import { creatures } from './creatures.js';
import { enemyGroups } from './enemies.js';

// A játék állása. A save.js menti el: ha itt változik valami, ott növelni kell a
// verziószámot, és átalakítást kell írni a régi mentésekhez.
export function createGameState() {
  return {
    playTime: 0, // a térképen töltött idő másodpercben
    team: [], // a csatlósok azonosítói
    dead: [], // a harcban elesett csatlósok: ők már nem térnek vissza
    defeated: [], // a legyőzött ellenséges csapatok
    spotIndex: {}, // melyik lény hányadik helyén áll
    fledAt: {}, // melyik lény mikor (playTime) menekült el
  };
}

export function recruit(state, id) {
  if (!state.team.includes(id)) state.team.push(id);
}

// Csata vége: az elesettek végleg elvesznek, a legyőzött csapat eltűnik.
export function finishBattle(state, { groupId, won, fallen }) {
  state.team = state.team.filter((id) => !fallen.includes(id));
  state.dead.push(...fallen);
  if (won) state.defeated.push(groupId);
}

// Elrontott próba: a lény elrejtőzik, és legközelebb máshol bukkan fel.
export function flee(state, id) {
  state.fledAt[id] = state.playTime;
  state.spotIndex[id] = ((state.spotIndex[id] ?? 0) + 1) % creatures[id].spots.length;
}

// Teljesült-e a visszatérés feltétele? Új feltétel (például egy küldetés
// teljesítése) ide kerül, új "type" néven.
function canReturn(state, id) {
  const condition = creatures[id].returnWhen;
  switch (condition.type) {
    case 'time':
      return state.playTime - state.fledAt[id] >= condition.seconds;
    default:
      throw new Error(`Ismeretlen visszatérési feltétel: ${condition.type}`);
  }
}

// Visszaadja azokat a lényeket, amelyek most tértek vissza.
export function returnCreatures(state) {
  const returned = Object.keys(state.fledAt).filter((id) => canReturn(state, id));
  for (const id of returned) delete state.fledAt[id];
  return returned;
}

// A térképen most látható lények és a helyük.
export function visibleCreatures(state) {
  return Object.keys(creatures)
    .filter((id) => !state.team.includes(id) && !state.dead.includes(id) && !(id in state.fledAt))
    .map((id) => ({ id, ...creatures[id].spots[state.spotIndex[id] ?? 0] }));
}

// A térképen most látható ellenséges csapatok és a helyük.
export function visibleGroups(state) {
  return Object.keys(enemyGroups)
    .filter((id) => !state.defeated.includes(id))
    .map((id) => ({ id, ...enemyGroups[id].spot }));
}

// Maradt-e még csatlós, aki él?
export function hasLivingCreature(state) {
  return state.dead.length < Object.keys(creatures).length;
}
