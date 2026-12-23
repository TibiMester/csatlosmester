import { creatures } from './creatures.js';

// A játék állása. Egyelőre csak a memóriában él, frissítéskor elveszik.
export function createGameState() {
  return {
    playTime: 0, // a térképen töltött idő másodpercben
    team: [], // a csatlósok azonosítói
    spotIndex: {}, // melyik lény hányadik helyén áll
    fledAt: {}, // melyik lény mikor (playTime) menekült el
  };
}

export function recruit(state, id) {
  if (!state.team.includes(id)) state.team.push(id);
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
    .filter((id) => !state.team.includes(id) && !(id in state.fledAt))
    .map((id) => ({ id, ...creatures[id].spots[state.spotIndex[id] ?? 0] }));
}
