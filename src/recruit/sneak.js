import { FIELD, clampToField } from './field.js';
import { advanceTime, createTrialState, isOver, ramp } from './phases.js';

// A „Lopakodás” próba szabályai, rajzolás nélkül.
// A hős összeszedi a kulcsokat, közben kerüli az őrök fénycsóváját. Az őröket
// nem lehet legyőzni, és akit észrevesznek, az visszakerül a búvóhelyre.
// Az utolsó kulccsal a lény kiszabadul, és a próba véget ér.
export const MAX_LIFE = 4; // ennyiszer vehetik észre a hőst
export const KEY_COUNT = 5;
export const VIEW_DISTANCE = 120; // a fénycsóva hossza
export const VIEW_ANGLE = 0.5; // a fénycsóva fél szélessége (radián)
export const ALERT_TIME = 0.25; // ennyi idő kell, hogy az őr észrevegye a hőst
export const CAGE = { x: 0, y: -175 };
export const HIDEOUT_TOP = 170; // innen lefelé van a búvóhely: ide az őrök nem látnak be
export const HERO_START = { x: 0, y: 208 };

const HERO_SPEED = 170;
const KEY_DISTANCE = 26;
const GUARD_BOTTOM = 115; // ennél lejjebb nem megy őr, hogy a búvóhelyig ne érjen el
const TURN_SPEED = 3; // ilyen gyorsan fordul az őr (radián másodpercenként)
const LOOK_TIME = 0.8; // ennyit nézelődik, ha odaért valahová
const SEARCH_ERROR = 40; // ekkorát tévedhet, amikor a hőst keresi

// START a próba elején, END a végén érvényes.
// search: milyen gyakran indul az őr a hős felé.
const START = { speed: 25, search: 0.2 };
const END = { speed: 35, search: 0.2 };

// Minden területre egy kulcs kerül, hogy ne legyenek egy kupacban.
const KEY_AREAS = [
  { x: [-150, -80], y: [40, 130] },
  { x: [80, 150], y: [40, 130] },
  { x: [-150, -80], y: [-110, -20] },
  { x: [80, 150], y: [-110, -20] },
  { x: [-35, 35], y: [-60, 60] },
];

// Itt állnak az őrök a próba elején.
const GUARD_POSTS = [
  { x: -110, y: 20 },
  { x: 110, y: 20 },
  { x: -60, y: -110 },
  { x: 60, y: -110 },
];

export function createSneak(random = Math.random) {
  const state = {
    ...createTrialState(MAX_LIFE),
    hero: { ...HERO_START },
    ally: { ...CAGE },
    keys: KEY_AREAS.map(({ x, y }) => ({ x: between(x, random), y: between(y, random) })),
    guards: [],
  };
  for (const post of GUARD_POSTS) addGuard(state, post, random);
  return state;
}

// Továbblépteti a próbát dt másodperccel. Visszaadja, mi történt közben.
export function stepSneak(state, direction, dt, random = Math.random) {
  const events = [];
  if (isOver(state)) return events;

  advanceTime(state, dt);

  const { hero } = state;
  Object.assign(hero, clampToField({ x: hero.x + direction.x * HERO_SPEED * dt, y: hero.y + direction.y * HERO_SPEED * dt }));

  collectKeys(state, events);
  for (const guard of state.guards) moveGuard(state, guard, dt, random);
  watch(state, dt, events);

  const timeIsUp = state.trust === 100;
  if (state.life === 0) finish(state, 'lost', events);
  else if (state.keys.length === 0) finish(state, 'won', events);
  else if (timeIsUp) finish(state, 'lost', events);
  return events;
}

function finish(state, result, events) {
  state.phase = result;
  events.push({ type: result });
}

function sees(guard, { x, y }) {
  if (y >= HIDEOUT_TOP) return false;
  const distance = Math.hypot(x - guard.x, y - guard.y);
  return distance <= VIEW_DISTANCE && Math.abs(angleTo(guard, { x, y })) <= VIEW_ANGLE;
}

// Mennyit kellene fordulnia az őrnek, hogy a pont felé nézzen (-PI és PI között).
function angleTo(guard, { x, y }) {
  const difference = Math.atan2(y - guard.y, x - guard.x) - guard.angle;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

function collectKeys(state, events) {
  const { hero } = state;
  const found = state.keys.find((key) => Math.hypot(key.x - hero.x, key.y - hero.y) < KEY_DISTANCE);
  if (!found) return;
  state.keys = state.keys.filter((key) => key !== found);
  events.push({ type: 'key', at: found, count: KEY_COUNT - state.keys.length });
}

function addGuard(state, { x, y }, random) {
  const guard = { x, y, angle: 0, alert: 0, look: 0, target: nextTarget(state, random) };
  guard.angle = Math.atan2(guard.target.y - y, guard.target.x - x);
  state.guards.push(guard);
}

// Az őr találomra járőrözik, de néha arra indul, amerre a hőst sejti.
function nextTarget(state, random) {
  const { x, y } = pickTarget(state, random);
  return { x, y: Math.min(y, GUARD_BOTTOM) };
}

function pickTarget(state, random) {
  if (random() < ramp(state, START.search, END.search)) {
    const error = [-SEARCH_ERROR, SEARCH_ERROR];
    return clampToField({ x: state.hero.x + between(error, random), y: state.hero.y + between(error, random) });
  }
  const x = FIELD.width / 2;
  const y = FIELD.height / 2;
  return clampToField({ x: between([-x, x], random), y: between([-y, y], random) });
}

function moveGuard(state, guard, dt, random) {
  if (guard.alert > 0) {
    guard.target = { x: state.hero.x, y: Math.min(state.hero.y, GUARD_BOTTOM) }; // gyanút fogott: utánanéz
    guard.look = 0;
  }
  if (guard.look > 0) {
    guard.look -= dt;
    if (guard.look <= 0) guard.target = nextTarget(state, random);
    return;
  }
  const turn = angleTo(guard, guard.target);
  guard.angle += Math.sign(turn) * Math.min(Math.abs(turn), TURN_SPEED * dt);
  if (Math.abs(turn) > 0.3) return; // előbb megfordul, csak aztán indul el

  const distance = Math.hypot(guard.target.x - guard.x, guard.target.y - guard.y);
  const step = ramp(state, START.speed, END.speed) * dt;
  if (distance <= step) {
    guard.look = LOOK_TIME;
    return;
  }
  guard.x += ((guard.target.x - guard.x) / distance) * step;
  guard.y += ((guard.target.y - guard.y) / distance) * step;
}

// Az őrök gyanúja a fénycsóvában nő, azon kívül elmúlik.
function watch(state, dt, events) {
  for (const guard of state.guards) {
    const noticed = sees(guard, state.hero);
    guard.alert = Math.max(0, guard.alert + (noticed ? dt : -dt));
    if (guard.alert < ALERT_TIME) continue;
    state.life = Math.max(0, state.life - 1);
    guard.alert = 0;
    events.push({ type: 'hit', at: { ...state.hero } });
    Object.assign(state.hero, HERO_START);
    break;
  }
}

function between([from, to], random) {
  return from + (to - from) * random();
}
