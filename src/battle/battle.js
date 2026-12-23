import { abilities, chargeNeeded } from './abilities.js';
import { distance, enemiesOf, hurt, isAlive } from './fighters.js';
import { items } from '../items.js';
import { potions } from '../potions.js';
import { applyRaces } from './races.js';

// Az automata csata szabályai, rajzolás nélkül.
// A csatatér egy négyzetrács. A játékos alul, az ellenfél felül kezd, és egy
// mezőn egyszerre csak egy harcos állhat.
export const COLS = 6;
export const ROWS = 8;
export const PLAYER_ROW = 4; // innen lefelé a játékos állíthatja fel a csapatát

// Ha a csata túl sokáig tart (például két gyógyító csapat között), mindenki
// egyre nagyobbat üt, így biztosan véget ér.
const LONG_BATTLE = 45; // ennyi másodperc után
const FURY_GROWTH = 0.15; // ennyivel másodpercenként (0.15 = 15%)
const FIRST_ATTACK = 0.4; // a csata elején ennyi idő múlva jöhet az első ütés
const STEPS = [
  [0, -1], [0, 1], [-1, 0], [1, 0],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
];

// stats: life, damage, attackTime (két ütés közötti idő), range (hány mezőre
// ér el), moveTime (ennyi idő alatt lép egy mezőt), ability (nem kötelező: a
// képessége neve az abilities.js fájlból), race (nem kötelező: a faja neve a
// races.js fájlból), abilityPower és chargeBonus (nem kötelező: a szintje miatt
// ennyiszer erősebb, illetve ennyivel kevesebb ütésből tölt a képessége),
// items (nem kötelező: a viselt tárgyai azonosítói).
export function createFighter(id, side, stats, { col, row }) {
  const fighter = {
    id,
    side, // 'player' vagy 'enemy'
    abilityPower: 1,
    chargeBonus: 0,
    ...stats,
    maxLife: stats.life,
    shield: 0,
    rage: 0, // fél életerő alatt ennyivel gyorsabban üt (0.4 = 40%)
    regen: 0, // másodpercenként az életerő ekkora részét gyógyítja vissza
    armor: 0, // minden kapott ütés ennyivel gyengébb
    dodges: 0, // ennyi találat megy még mellé
    rescue: 0, // halál helyett egyszer ekkora életerővel marad talpon (0.3 = 30%)
    drain: 0, // a sima ütései sebzésének ekkora részét visszagyógyítja
    thorns: 0, // aki közelről megüti, ennyi sebzést kap
    charge: 0, // hány ütésnél tart a képessége töltése
    col,
    row,
    from: { col, row }, // ahonnan éppen lép
    moveLeft: 0,
    cooldown: FIRST_ATTACK,
    target: null,
  };
  for (const id of stats.items ?? []) items[id].apply(fighter);
  return fighter;
}

// potion (nem kötelező): a játékos csapata által megivott ital neve.
export function createBattle(fighters, potion) {
  applyRaces(fighters);
  for (const fighter of fighters) {
    if (potion && fighter.side === 'player') potions[potion].apply(fighter);
  }
  return { phase: 'fighting', time: 0, fighters, cols: COLS, rows: ROWS }; // fighting -> won vagy lost
}

export function isPlayerCell({ col, row }) {
  return col >= 0 && col < COLS && row >= PLAYER_ROW && row < ROWS;
}

// Továbblépteti a csatát dt másodperccel. Visszaadja, mi történt közben.
export function stepBattle(state, dt) {
  const events = [];
  if (state.phase !== 'fighting') return events;
  if (state.time < LONG_BATTLE && state.time + dt >= LONG_BATTLE) events.push({ type: 'fury' });
  state.time += dt;

  for (const fighter of state.fighters) {
    if (isAlive(fighter)) act(state, fighter, dt, events);
  }

  const hasSide = (side) => state.fighters.some((f) => f.side === side && isAlive(f));
  if (!hasSide('enemy')) state.phase = 'won';
  else if (!hasSide('player')) state.phase = 'lost';
  if (state.phase !== 'fighting') events.push({ type: state.phase });
  return events;
}

function act(state, fighter, dt, events) {
  fighter.cooldown = Math.max(0, fighter.cooldown - dt);
  fighter.moveLeft = Math.max(0, fighter.moveLeft - dt);
  fighter.life = Math.min(fighter.maxLife, fighter.life + fighter.maxLife * fighter.regen * dt);
  if (fighter.moveLeft > 0) return;

  const target = chooseTarget(state, fighter);
  if (fighter.cooldown === 0 && isCharged(fighter) && useAbility(state, fighter, target, events)) return;
  if (!target) stepCloser(state, fighter);
  else if (fighter.cooldown === 0) attack(fighter, target, 1 + Math.max(0, state.time - LONG_BATTLE) * FURY_GROWTH, events);
}

function attackTimeOf({ attackTime, life, maxLife, rage }) {
  return life < maxLife / 2 ? attackTime / (1 + rage) : attackTime;
}

export function isCharged(fighter) {
  return Boolean(fighter.ability) && fighter.charge >= chargeNeeded(fighter);
}

// Igazat ad vissza, ha a képesség elsült.
function useAbility(state, fighter, target, events) {
  const ability = abilities[fighter.ability];
  if (!target && !ability.atOnce) return false;
  const from = { col: fighter.col, row: fighter.row };
  const deaths = [];
  const targets = ability.use(state, fighter, target, deaths);
  if (!targets) return false;
  fighter.charge = 0;
  fighter.cooldown = attackTimeOf(fighter);
  events.push({ type: 'ability', fighter, targets, from }, ...deaths);
  return true;
}

// Kitart a célpontja mellett, amíg eléri. Utána a legközelebbit választja.
function chooseTarget(state, fighter) {
  const inRange = enemiesOf(state, fighter).filter((enemy) => distance(fighter, enemy) <= fighter.range);
  if (!inRange.includes(fighter.target)) {
    fighter.target = inRange.sort((a, b) => distance(fighter, a) - distance(fighter, b))[0] ?? null;
  }
  return fighter.target;
}

// fury: ennyiszer nagyobb az ütés, ha elhúzódik a csata.
function attack(fighter, target, fury, events) {
  fighter.cooldown = attackTimeOf(fighter);
  if (fighter.ability && !isCharged(fighter)) fighter.charge += 1;
  events.push({ type: 'attack', fighter, target });
  const dealt = hurt(target, fighter.damage * fury, events);
  fighter.life = Math.min(fighter.maxLife, fighter.life + dealt * fighter.drain);
  if (target.thorns > 0 && dealt > 0 && distance(fighter, target) <= 1) hurt(fighter, target.thorns, events);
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
