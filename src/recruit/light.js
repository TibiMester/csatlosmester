import { advanceTime, createTrialState, isOver, ramp, updatePhase } from './phases.js';

// A „Fénygyűjtés” próba szabályai, rajzolás nélkül.
// A lény a pálya közepén (0, 0) van, és a fénye folyamatosan halványul.
// A hős szikrákat gyűjt neki, és közben kitér az átszáguldó árnyak elől.
export const FIELD = { width: 360, height: 480 };
export const MAX_LIFE = 5; // ez itt a hős életereje
export const MAX_LIGHT = 100;

const HERO_SPEED = 200;
const HERO_MARGIN = 15; // ennyire mehet közel a pálya széléhez
const HIT_DISTANCE = 24; // ennyire közelről sebzi meg az árny a hőst
const SAFE_TIME = 0.8; // találat után ennyi ideig nem sebezhető
const MIN_SPAWN_DISTANCE = 170; // ennél közelebb nem jelenik meg árny a hőshöz
const SPARK_DISTANCE = 30; // ennyire közelről veszi fel a szikrát
const SPARK_LIGHT = 14; // ennyi fényt ad egy szikra
const SPARK_INTERVAL = 0.7;
const MAX_SPARKS = 3;

// START a próba elején, END a végén érvényes.
const START = { interval: 1.3, speed: 85, fading: 11 }; // fading: fényvesztés másodpercenként
const END = { interval: 0.45, speed: 155, fading: 15.5 };

export function createLight() {
  return {
    ...createTrialState(MAX_LIFE),
    hero: { x: 0, y: 70 },
    light: 60,
    sparks: [],
    safe: 0,
    spawnTimer: 0.8,
    sparkTimer: 0,
  };
}

// Továbblépteti a próbát dt másodperccel. Visszaadja, mi történt közben.
export function stepLight(state, direction, dt, random = Math.random) {
  const events = [];
  if (isOver(state)) return events;

  advanceTime(state, dt);
  moveHero(state.hero, direction, dt);
  spawnSparks(state, dt, random);
  collectSparks(state, events);
  spawnShadows(state, dt, random);
  moveShadows(state, dt, events);
  if (state.phase !== 'alone') burnShadows(state, events);

  state.light = Math.max(0, state.light - ramp(state, START.fading, END.fading) * dt);
  if (state.light === 0) state.failed = true;
  updatePhase(state, events);
  return events;
}

function moveHero(hero, direction, dt) {
  const maxX = FIELD.width / 2 - HERO_MARGIN;
  const maxY = FIELD.height / 2 - HERO_MARGIN;
  hero.x = Math.max(-maxX, Math.min(maxX, hero.x + direction.x * HERO_SPEED * dt));
  hero.y = Math.max(-maxY, Math.min(maxY, hero.y + direction.y * HERO_SPEED * dt));
}

function spawnSparks(state, dt, random) {
  state.sparkTimer -= dt;
  if (state.sparkTimer > 0 || state.sparks.length >= MAX_SPARKS) return;
  state.sparks.push({
    x: (random() - 0.5) * (FIELD.width - 60),
    y: (random() - 0.5) * (FIELD.height - 60),
  });
  state.sparkTimer = SPARK_INTERVAL;
}

function collectSparks(state, events) {
  state.sparks = state.sparks.filter((spark) => {
    if (Math.hypot(spark.x - state.hero.x, spark.y - state.hero.y) > SPARK_DISTANCE) return true;
    state.light = Math.min(MAX_LIGHT, state.light + SPARK_LIGHT);
    events.push({ type: 'spark', x: spark.x, y: spark.y });
    return false;
  });
}

// Az árny a pálya széléről indul, és egyenesen átszáguld azon a ponton, ahol
// a hős az induláskor állt.
function spawnShadows(state, dt, random) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;
  let start = randomEdgePoint(random);
  while (Math.hypot(state.hero.x - start.x, state.hero.y - start.y) < MIN_SPAWN_DISTANCE) {
    start = randomEdgePoint(random);
  }

  const dx = state.hero.x - start.x;
  const dy = state.hero.y - start.y;
  const distance = Math.hypot(dx, dy);
  const speed = ramp(state, START.speed, END.speed) * (0.85 + random() * 0.3);
  state.shadows.push({ ...start, vx: (dx / distance) * speed, vy: (dy / distance) * speed });
  state.spawnTimer += ramp(state, START.interval, END.interval);
}

function randomEdgePoint(random) {
  const x = FIELD.width / 2;
  const y = FIELD.height / 2;
  const along = random() * 2 - 1;
  const side = random() < 0.5 ? -1 : 1;
  return random() < 0.5 ? { x: side * x, y: along * y } : { x: along * x, y: side * y };
}

function moveShadows(state, dt, events) {
  state.safe = Math.max(0, state.safe - dt);
  state.shadows = state.shadows.filter((shadow) => {
    shadow.x += shadow.vx * dt;
    shadow.y += shadow.vy * dt;
    if (state.safe === 0 && Math.hypot(shadow.x - state.hero.x, shadow.y - state.hero.y) < HIT_DISTANCE) {
      state.life = Math.max(0, state.life - 1);
      state.safe = SAFE_TIME;
      events.push({ type: 'hit' });
      return false;
    }
    return Math.abs(shadow.x) <= FIELD.width / 2 && Math.abs(shadow.y) <= FIELD.height / 2;
  });
}

// A lény fénykörének sugara: minél több a fénye, annál nagyobb.
export function lightRadius(state) {
  return 40 + state.light;
}

// A támogató képessége: a fénykörébe lépő árnyak elpusztulnak.
function burnShadows(state, events) {
  const radius = lightRadius(state);
  state.shadows = state.shadows.filter(({ x, y }) => {
    if (Math.hypot(x, y) > radius) return true;
    events.push({ type: 'burn', x, y });
    return false;
  });
}
