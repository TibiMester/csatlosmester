import { advanceTime, createTrialState, isOver, ramp, updatePhase } from './phases.js';

// A „Közös célzás” próba szabályai, rajzolás nélkül.
// A pálya közepe a (0, 0). A lény alul van, az árnyak felülről jönnek felé.
export const FIELD = { width: 360, height: 480 };
export const CREATURE_POS = { x: 30, y: 200 };
export const HERO_POS = { x: -30, y: 205 };
export const MAX_LIFE = 6; // öt találatot még kibír

const TAP_DISTANCE = 42; // ennyire kell pontosan koppintani
const HIT_DISTANCE = 26; // ennyire közelről sebzi meg az árny a lényt
export const RELOAD = 0.4; // a hős két lövése közti idő
const ALLY_RELOAD = 1.2; // a lény két lövése közti idő

// Az árnyak egyre gyorsabbak és sűrűbbek (START az elején, END a végén).
const START = { interval: 0.95, speed: 80 };
const END = { interval: 0.38, speed: 150 };

export function createArchery() {
  return {
    ...createTrialState(MAX_LIFE),
    spawnTimer: 0.2,
    reload: 0,
    allyReload: 0.5,
  };
}

// A hős lő a megadott pontra. Amíg tölt, nem történik semmi.
export function shoot(state, x, y) {
  if (isOver(state) || state.reload > 0) return [];
  state.reload = RELOAD;

  const target = closestShadow(state, x, y);
  if (!target || Math.hypot(target.x - x, target.y - y) > TAP_DISTANCE) {
    return [{ type: 'miss', x, y }];
  }
  return [hitShadow(state, target, 'hero')];
}

// Továbblépteti a próbát dt másodperccel. Visszaadja, mi történt közben.
export function stepArchery(state, dt, random = Math.random) {
  const events = [];
  if (isOver(state)) return events;

  advanceTime(state, dt);
  state.reload = Math.max(0, state.reload - dt);
  spawnShadows(state, dt, random);

  state.shadows = state.shadows.filter((shadow) => {
    const dx = CREATURE_POS.x - shadow.x;
    const dy = CREATURE_POS.y - shadow.y;
    const distance = Math.hypot(dx, dy);
    if (distance < HIT_DISTANCE) {
      state.life = Math.max(0, state.life - 1);
      events.push({ type: 'hit' });
      return false;
    }
    shadow.x += (dx / distance) * shadow.speed * dt;
    shadow.y += (dy / distance) * shadow.speed * dt;
    return true;
  });

  if (state.phase !== 'alone') allyShoot(state, dt, events);
  updatePhase(state, events);
  return events;
}

// A távolsági képessége: mindig a hozzá legközelebbi árnyra lő.
function allyShoot(state, dt, events) {
  state.allyReload -= dt;
  if (state.allyReload > 0) return;
  const target = closestShadow(state, CREATURE_POS.x, CREATURE_POS.y);
  if (!target) return;
  events.push(hitShadow(state, target, 'ally'));
  state.allyReload = ALLY_RELOAD;
}

function closestShadow(state, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const shadow of state.shadows) {
    const distance = Math.hypot(shadow.x - x, shadow.y - y);
    if (distance < bestDistance) {
      best = shadow;
      bestDistance = distance;
    }
  }
  return best;
}

function hitShadow(state, shadow, shooter) {
  state.shadows = state.shadows.filter((s) => s !== shadow);
  return { type: 'shot', shooter, x: shadow.x, y: shadow.y };
}

function spawnShadows(state, dt, random) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  state.shadows.push({
    x: (random() - 0.5) * (FIELD.width - 40),
    y: -FIELD.height / 2 + 10,
    speed: ramp(state, START.speed, END.speed) * (0.85 + random() * 0.3), // nem mind egyforma gyors
  });
  state.spawnTimer += ramp(state, START.interval, END.interval);
}
