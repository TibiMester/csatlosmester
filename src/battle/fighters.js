// A harcosok közös műveletei. A battle.js és az abilities.js is ezeket használja.

export function isAlive(fighter) {
  return fighter.life > 0;
}

// Távolság mezőkben. Az átlós szomszéd is egy mezőre van.
export function distance(a, b) {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

export function enemiesOf(state, fighter) {
  return state.fighters.filter((other) => other.side !== fighter.side && isAlive(other));
}

// A csapattársak, saját magát is beleértve.
export function alliesOf(state, fighter) {
  return state.fighters.filter((other) => other.side === fighter.side && isAlive(other));
}

export function isFree(state, { col, row }) {
  return !state.fighters.some((f) => isAlive(f) && f.col === col && f.row === row);
}

// Sebzés: a páncél csökkenti, aztán előbb a pajzs fogy, csak utána az életerő.
export function hurt(target, power, events) {
  const damage = Math.max(1, power - target.armor);
  const absorbed = Math.min(target.shield, damage);
  target.shield -= absorbed;
  target.life = Math.max(0, target.life - (damage - absorbed));
  if (!isAlive(target)) events.push({ type: 'death', fighter: target });
}
