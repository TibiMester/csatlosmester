// Az automata csata szabályai, rajzolás nélkül.
// A csatatér egy négyzetrács. A játékos alul, az ellenfél felül kezd, és egy
// mezőn egyszerre csak egy harcos állhat.
export const COLS = 6;
export const ROWS = 8;
export const PLAYER_ROW = 4; // innen lefelé a játékos állíthatja fel a csapatát

const FIRST_ATTACK = 0.4; // a csata elején ennyi idő múlva jöhet az első ütés
const COLUMN_ORDER = [2, 3, 1, 4, 0, 5]; // középről kifelé
const STEPS = [
  [0, -1], [0, 1], [-1, 0], [1, 0],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
];

// stats: life, damage, attackTime (két ütés közötti idő), range (hány mezőre
// ér el), moveTime (ennyi idő alatt lép egy mezőt).
export function createFighter(id, side, stats, { col, row }) {
  return {
    id,
    side, // 'player' vagy 'enemy'
    ...stats,
    maxLife: stats.life,
    col,
    row,
    from: { col, row }, // ahonnan éppen lép
    moveLeft: 0,
    cooldown: FIRST_ATTACK,
    target: null,
  };
}

export function createBattle(fighters) {
  return { phase: 'fighting', fighters }; // fighting -> won vagy lost
}

// Kezdő felállás: a közelharcosok elöl, a messziről támadók hátul.
export function defaultPlaces(statsList) {
  const used = { front: 0, back: 0 };
  return statsList.map(({ range }) => {
    const line = range > 1 ? 'back' : 'front';
    return { col: COLUMN_ORDER[used[line]++], row: line === 'back' ? PLAYER_ROW + 2 : PLAYER_ROW };
  });
}

export function isPlayerCell({ col, row }) {
  return col >= 0 && col < COLS && row >= PLAYER_ROW && row < ROWS;
}

// Továbblépteti a csatát dt másodperccel. Visszaadja, mi történt közben.
export function stepBattle(state, dt) {
  const events = [];
  if (state.phase !== 'fighting') return events;

  for (const fighter of state.fighters) {
    if (isAlive(fighter)) act(state, fighter, dt, events);
  }

  const hasSide = (side) => state.fighters.some((f) => f.side === side && isAlive(f));
  if (!hasSide('enemy')) state.phase = 'won';
  else if (!hasSide('player')) state.phase = 'lost';
  if (state.phase !== 'fighting') events.push({ type: state.phase });
  return events;
}

export function isAlive(fighter) {
  return fighter.life > 0;
}

function act(state, fighter, dt, events) {
  fighter.cooldown = Math.max(0, fighter.cooldown - dt);
  fighter.moveLeft = Math.max(0, fighter.moveLeft - dt);
  if (fighter.moveLeft > 0) return;

  const target = chooseTarget(state, fighter);
  if (!target) {
    stepCloser(state, fighter);
  } else if (fighter.cooldown === 0) {
    attack(fighter, target, events);
  }
}

// Kitart a célpontja mellett, amíg eléri. Utána a legközelebbit választja.
function chooseTarget(state, fighter) {
  const inRange = enemiesOf(state, fighter).filter((enemy) => distance(fighter, enemy) <= fighter.range);
  if (!inRange.includes(fighter.target)) {
    fighter.target = inRange.sort((a, b) => distance(fighter, a) - distance(fighter, b))[0] ?? null;
  }
  return fighter.target;
}

function attack(fighter, target, events) {
  target.life = Math.max(0, target.life - fighter.damage);
  fighter.cooldown = fighter.attackTime;
  events.push({ type: 'attack', fighter, target });
  if (!isAlive(target)) events.push({ type: 'death', fighter: target });
}

// Megkeresi a legrövidebb szabad utat egy olyan mezőre, ahonnan már eléri
// valamelyik ellenfelét, és megteszi rajta az első lépést.
function stepCloser(state, fighter) {
  const enemies = enemiesOf(state, fighter);
  const key = ({ col, row }) => row * COLS + col;
  const closed = new Set(state.fighters.filter(isAlive).map(key));
  const queue = [{ col: fighter.col, row: fighter.row, first: null }];

  for (const cell of queue) {
    if (cell.first && enemies.some((enemy) => distance(cell, enemy) <= fighter.range)) {
      fighter.from = { col: fighter.col, row: fighter.row };
      fighter.col = cell.first.col;
      fighter.row = cell.first.row;
      fighter.moveLeft = fighter.moveTime;
      return;
    }
    for (const [dc, dr] of STEPS) {
      const next = { col: cell.col + dc, row: cell.row + dr };
      const outside = next.col < 0 || next.col >= COLS || next.row < 0 || next.row >= ROWS;
      if (outside || closed.has(key(next))) continue;
      closed.add(key(next));
      queue.push({ ...next, first: cell.first ?? next });
    }
  }
}

function enemiesOf(state, fighter) {
  return state.fighters.filter((other) => other.side !== fighter.side && isAlive(other));
}

// Távolság mezőkben. Az átlós szomszéd is egy mezőre van.
function distance(a, b) {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}
