import { clampToField, randomShadowStart } from './field.js';
import { advanceTime, createTrialState, isOver, ramp, updatePhase } from './phases.js';

// A „Forgószél” próba szabályai, rajzolás nélkül.
// Az árnyak a hőst üldözik. A hős maga köré csalja őket, aztán megpördül a
// kardjával, és mindent elsöpör maga körül.
export const MAX_LIFE = 5; // ez itt a hős életereje
export const SPIN_RADIUS = 88;
export const SPIN_REST = 1.2; // ennyit kell várni két pörgés között

const HERO_SPEED = 185;
const SPIN_SAFE = 0.35; // pörgés közben ennyi ideig nem sebezhető
const HIT_SAFE = 0.8; // találat után ennyi ideig nem sebezhető
const REQUEST_TIME = 0.3; // ha kicsit korán kérik a pörgést, még elindul
const HIT_DISTANCE = 24; // ennyire közelről sebzi meg az árny a hőst
const SHADOW_GAP = 24; // az árnyak nem csúsznak egymásra

const ALLY_SPEED = 230;
const ALLY_DISTANCE = 65; // ennyire követi a lény a hőst

// START a próba elején, END a végén érvényes.
const START = { interval: 1, speed: 55 };
const END = { interval: 0.4, speed: 95 };

export function createWhirl() {
  return {
    ...createTrialState(MAX_LIFE),
    hero: { x: 0, y: 80 },
    ally: { x: 0, y: 0 },
    rest: 0,
    safe: 0,
    requested: 0,
    spawnTimer: 0.2,
  };
}

export function requestSpin(state) {
  state.requested = REQUEST_TIME;
}

// Továbblépteti a próbát dt másodperccel. Visszaadja, mi történt közben.
export function stepWhirl(state, direction, dt, random = Math.random) {
  const events = [];
  if (isOver(state)) return events;

  advanceTime(state, dt);
  state.rest = Math.max(0, state.rest - dt);
  state.safe = Math.max(0, state.safe - dt);

  const { hero } = state;
  Object.assign(hero, clampToField({ x: hero.x + direction.x * HERO_SPEED * dt, y: hero.y + direction.y * HERO_SPEED * dt }));
  if (state.phase !== 'alone') followHero(state, dt);

  if (state.requested > 0 && state.rest === 0) spin(state, events);
  state.requested = Math.max(0, state.requested - dt);

  spawnShadows(state, dt, random);
  moveShadows(state, dt, events);
  updatePhase(state, events);
  return events;
}

// A közelharcos képessége: a hős mellett marad, és vele együtt pörög.
function spin(state, events) {
  const spinners = state.phase === 'alone' ? [state.hero] : [state.hero, state.ally];
  const caught = (shadow) => spinners.some((s) => Math.hypot(shadow.x - s.x, shadow.y - s.y) <= SPIN_RADIUS);
  const killed = state.shadows.filter(caught);
  state.shadows = state.shadows.filter((shadow) => !killed.includes(shadow));
  state.rest = SPIN_REST;
  state.safe = Math.max(state.safe, SPIN_SAFE);
  state.requested = 0;
  events.push({ type: 'spin', withAlly: spinners.length > 1, killed });
}

function followHero(state, dt) {
  const { ally, hero } = state;
  const dx = hero.x - ally.x;
  const dy = hero.y - ally.y;
  const distance = Math.hypot(dx, dy);
  const step = Math.min(distance - ALLY_DISTANCE, ALLY_SPEED * dt);
  if (step <= 0) return;
  ally.x += (dx / distance) * step;
  ally.y += (dy / distance) * step;
}

function spawnShadows(state, dt, random) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  state.shadows.push({
    ...randomShadowStart(state.hero, random),
    speed: ramp(state, START.speed, END.speed) * (0.85 + random() * 0.3), // nem mind egyforma gyors
  });
  state.spawnTimer += ramp(state, START.interval, END.interval);
}

function moveShadows(state, dt, events) {
  const { hero } = state;
  for (const shadow of state.shadows) {
    const dx = hero.x - shadow.x;
    const dy = hero.y - shadow.y;
    const distance = Math.hypot(dx, dy) || 1;
    shadow.x += (dx / distance) * shadow.speed * dt;
    shadow.y += (dy / distance) * shadow.speed * dt;
  }
  pushApart(state.shadows);

  if (state.safe > 0) return;
  const attacker = state.shadows.find((s) => Math.hypot(s.x - hero.x, s.y - hero.y) < HIT_DISTANCE);
  if (!attacker) return;
  state.shadows = state.shadows.filter((shadow) => shadow !== attacker);
  state.life = Math.max(0, state.life - 1);
  state.safe = HIT_SAFE;
  events.push({ type: 'hit' });
}

function pushApart(shadows) {
  for (let i = 0; i < shadows.length; i++) {
    for (let j = i + 1; j < shadows.length; j++) {
      const a = shadows[i];
      const b = shadows[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy);
      if (distance === 0 || distance >= SHADOW_GAP) continue;
      const push = (SHADOW_GAP - distance) / 2 / distance;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
    }
  }
}
