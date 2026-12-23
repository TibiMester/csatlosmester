import { canStand } from './movement.js';

// Egy kísért szereplő mozgása (Phaser nélkül is tesztelhető). Pontosan a hős
// nyomában jár, ezért sosem akad el.
const FOLLOW_DISTANCE = 1.1; // ennél közelebb nem megy a hőshöz
const FEAR_DISTANCE = 3.2; // ennél közelebb nem megy ellenséghez
const LOST_DISTANCE = 6; // ennél messzebbről már utánakiált a hősnek
const TRAIL_STEP = 0.15; // ilyen sűrűn jegyzi meg a hős útját
const SAME_PLACE = 0.4; // ennél közelebb ugyanott jár a hős, mint korábban

const gap = (a, b) => Math.hypot(a.col - b.col, a.row - b.row);

export function createCompanion({ col, row }) {
  return { col, row, trail: [], mood: 'happy' }; // mood: happy, scared vagy lost
}

// step: ekkora utat tehet meg most (mezőben). enemies: { col, row } lista.
// tiles: a térkép mezői.
export function followHero(companion, hero, step, enemies, tiles) {
  const { trail } = companion;
  const distance = gap(companion, hero);
  rememberStep(companion, hero, tiles);

  companion.mood = distance > LOST_DISTANCE ? 'lost' : 'happy';
  let left = distance > FOLLOW_DISTANCE ? step : 0;
  while (left > 0 && trail.length > 0) {
    const [next] = trail;
    const length = gap(companion, next);
    const part = length <= left ? 1 : left / length;
    const place = { col: companion.col + (next.col - companion.col) * part, row: companion.row + (next.row - companion.row) * part };
    // Közeledni nem mer az árnyakhoz, távolodni igen.
    if (enemies.some((enemy) => gap(place, enemy) < FEAR_DISTANCE && gap(place, enemy) < gap(companion, enemy))) {
      companion.mood = 'scared';
      return;
    }
    Object.assign(companion, place);
    left -= length;
    if (part === 1) trail.shift();
  }
}

// Ha a hős olyan helyre ér, ahol már járt, a közte lévő kerülő kimarad.
function rememberStep(companion, hero, tiles) {
  const { trail } = companion;
  if (gap(companion, hero) <= FOLLOW_DISTANCE && isClear(companion, hero, tiles)) {
    trail.length = 0;
    return;
  }
  if (trail.length > 0 && gap(trail.at(-1), hero) < TRAIL_STEP) return;
  const visited = trail.findIndex((place) => gap(place, hero) < SAME_PLACE);
  if (visited >= 0 && visited < trail.length - 4) trail.length = visited + 1;
  trail.push({ col: hero.col, row: hero.row });
}

// Egyenesen odamehet-e, vagy fal van közte?
function isClear(from, to, tiles) {
  for (let part = 0.1; part < 1; part += 0.1) {
    if (!canStand(tiles, from.col + (to.col - from.col) * part, from.row + (to.row - from.row) * part)) return false;
  }
  return true;
}
