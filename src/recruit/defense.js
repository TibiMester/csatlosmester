// A „Vállvetve” próba szabályai, rajzolás nélkül.
// A lény az aréna közepén (0, 0) van, az árnyak a szélről indulnak felé.
export const ARENA_RADIUS = 200;
export const MAX_LIFE = 5;

const HERO_SPEED = 230;
const CREATURE_RADIUS = 45; // ennél közelebb a hős nem mehet a lényhez, meg kell kerülnie
const TOUCH_DISTANCE = 28; // ennyire kell megközelíteni egy árnyat, hogy eltűnjön
const HIT_DISTANCE = 24; // ennyire közelről sebzi meg az árny a lényt

// A próba ennyi másodpercig tart. A bizalom ezalatt telik meg.
const DURATION = 20;
const STAND_AT = 10; // ekkor áll fel a lény, és kezd segíteni
const FINAL_AT = 15; // innen számít utolsó rohamnak

// Az árnyak véletlen irányból, egyesével jönnek, és folyamatosan gyorsulnak:
// START az első, END az utolsó pillanat értéke.
const START = { interval: 1.3, speed: 55 }; // interval: két árny között eltelt idő
const END = { interval: 0.55, speed: 110 };

// A tank képessége: nagyot dobbant, és eltünteti a közeli árnyakat.
export const SLAM_RADIUS = 85;
const SLAM_COOLDOWN = 1.2;

export function createDefense() {
  return {
    phase: 'alone', // alone -> together -> final -> won vagy lost
    life: MAX_LIFE,
    time: 0,
    trust: 0, // 0-100
    hero: { x: 0, y: 60 },
    shadows: [],
    spawnTimer: 0.3,
    slamTimer: 0,
  };
}

// Továbblépteti a próbát dt másodperccel. Visszaadja, mi történt közben,
// hogy a képernyő megjeleníthesse.
export function stepDefense(state, direction, dt, random = Math.random) {
  const events = [];
  if (state.phase === 'won' || state.phase === 'lost') return events; // már vége

  state.time = Math.min(DURATION, state.time + dt);
  state.trust = (state.time / DURATION) * 100;
  moveHeroInArena(state.hero, direction, dt);
  spawnShadows(state, dt, random);
  if (state.phase !== 'alone') slam(state, dt, events);

  state.shadows = state.shadows.filter((shadow) => {
    moveShadow(shadow, dt);
    if (Math.hypot(shadow.x - state.hero.x, shadow.y - state.hero.y) < TOUCH_DISTANCE) {
      events.push({ type: 'repel', x: shadow.x, y: shadow.y });
      return false;
    }
    if (Math.hypot(shadow.x, shadow.y) < HIT_DISTANCE) {
      state.life = Math.max(0, state.life - 1);
      events.push({ type: 'hit' });
      return false;
    }
    return true;
  });

  const next = nextPhase(state);
  if (next !== state.phase) {
    state.phase = next;
    events.push({ type: next });
  }
  return events;
}

function nextPhase({ life, time }) {
  if (life === 0) return 'lost';
  if (time >= DURATION) return 'won';
  if (time >= FINAL_AT) return 'final';
  if (time >= STAND_AT) return 'together';
  return 'alone';
}

function moveHeroInArena(hero, direction, dt) {
  hero.x += direction.x * HERO_SPEED * dt;
  hero.y += direction.y * HERO_SPEED * dt;
  const distance = Math.hypot(hero.x, hero.y) || 1;
  const allowed = Math.min(ARENA_RADIUS, Math.max(CREATURE_RADIUS, distance));
  hero.x *= allowed / distance;
  hero.y *= allowed / distance;
}

function spawnShadows(state, dt, random) {
  state.spawnTimer -= dt;
  if (state.spawnTimer > 0) return;

  const progress = state.time / DURATION;
  const angle = random() * Math.PI * 2;
  const speed = START.speed + (END.speed - START.speed) * progress;
  state.shadows.push({
    x: Math.cos(angle) * ARENA_RADIUS,
    y: Math.sin(angle) * ARENA_RADIUS,
    speed: speed * (0.85 + random() * 0.3), // nem mind egyforma gyors
  });
  state.spawnTimer += START.interval + (END.interval - START.interval) * progress;
}

function moveShadow(shadow, dt) {
  const distance = Math.hypot(shadow.x, shadow.y) || 1;
  const step = Math.min(distance, shadow.speed * dt);
  shadow.x -= (shadow.x / distance) * step;
  shadow.y -= (shadow.y / distance) * step;
}

function slam(state, dt, events) {
  state.slamTimer -= dt;
  if (state.slamTimer > 0) return;
  const far = state.shadows.filter((s) => Math.hypot(s.x, s.y) >= SLAM_RADIUS);
  if (far.length === state.shadows.length) return;

  state.shadows = far;
  state.slamTimer = SLAM_COOLDOWN;
  events.push({ type: 'slam' });
}
