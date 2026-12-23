import { COLS, PLAYER_ROW } from './battle.js';

export const MAX_FIGHTERS = 5; // egyszerre ennyi csatlós harcolhat

const COLUMN_ORDER = [2, 3, 1, 4, 0, 5]; // középről kifelé

// Kezdő felállás: aki a legutóbbi csatában harcolt, a régi helyére áll, a
// maradék helyeket a többiek töltik fel. Visszaadja: [{ id, col, row }].
export function startFormation(members, previous = []) {
  const byId = new Map(members.map((member) => [member.id, member]));
  const result = previous.filter(({ id }) => byId.has(id)).slice(0, MAX_FIGHTERS);
  for (const { id, stats } of members) {
    if (result.length >= MAX_FIGHTERS) break;
    if (result.some((place) => place.id === id)) continue;
    result.push({ id, ...freePlace(result, stats.range > 1) });
  }
  return result;
}

// A közelharcosok elölre, a messziről támadók hátulra kerülnek.
function freePlace(taken, isBack) {
  const rows = isBack ? [2, 3, 1, 0] : [0, 1, 2, 3];
  for (const row of rows) {
    for (const col of COLUMN_ORDER) {
      const place = { col, row: PLAYER_ROW + row };
      if (!taken.some((other) => other.col === place.col && other.row === place.row)) return place;
    }
  }
  throw new Error(`Nincs több hely a ${COLS} széles pályán`);
}
