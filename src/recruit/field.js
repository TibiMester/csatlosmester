// A téglalap alakú próbapályák közös részei. A pálya közepe a (0, 0).
export const FIELD = { width: 360, height: 480 };

const MARGIN = 15; // ennyire lehet közel a pálya széléhez
const MIN_SPAWN_DISTANCE = 170; // ennél közelebb nem jelenik meg árny a hőshöz

export function clampToField({ x, y }) {
  const maxX = FIELD.width / 2 - MARGIN;
  const maxY = FIELD.height / 2 - MARGIN;
  return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
}

// Véletlen pont a pálya szélén, tisztes távolságban a hőstől.
export function randomShadowStart(hero, random) {
  let start = randomEdgePoint(random);
  while (Math.hypot(hero.x - start.x, hero.y - start.y) < MIN_SPAWN_DISTANCE) {
    start = randomEdgePoint(random);
  }
  return start;
}

function randomEdgePoint(random) {
  const x = FIELD.width / 2;
  const y = FIELD.height / 2;
  const along = random() * 2 - 1;
  const side = random() < 0.5 ? -1 : 1;
  return random() < 0.5 ? { x: side * x, y: along * y } : { x: along * x, y: side * y };
}
