import { TILE_H, TILE_W, gridToScreen } from '../iso.js';
import { TILES } from '../maps/tiles.js';
import { TORCH, VARIANTS, drawBanner, drawCarpet, drawFloor, drawGlow, drawPillar, drawTorch, drawWall } from '../art/castle.js';
import { noise } from '../art/pixels.js';
import { addPixels } from '../art/textures.js';

// A térkép rajza. A talaj egyetlen nagy kép, a kiemelkedő dolgok (falak, fák)
// külön képek, hogy a hős mögéjük és eléjük is állhasson.

const css = (color, light = 1) => {
  const channel = (shift) => Math.min(255, Math.round(((color >> shift) & 255) * light));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
};

function diamond(context, x, y, fill) {
  context.fillStyle = fill;
  polygon(context, [x, y, x + TILE_W / 2, y + TILE_H / 2, x, y + TILE_H, x - TILE_W / 2, y + TILE_H / 2]);
}

function polygon(context, points) {
  context.beginPath();
  for (let i = 0; i < points.length; i += 2) context.lineTo(points[i], points[i + 1]);
  context.closePath();
  context.fill();
}

function circle(context, x, y, radius, fill) {
  context.fillStyle = fill;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

// Megrajzolja a térkép talaját egy képre. Ha már kész van, a régit használja.
// Visszaadja a kép nevét és azt, hogy hol van rajta a (0, 0) pont.
export function createGround(scene, mapId, tiles) {
  const key = `ground-${mapId}`;
  const originX = (tiles.length * TILE_W) / 2;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, ((tiles.length + tiles[0].length) * TILE_W) / 2, ((tiles.length + tiles[0].length) * TILE_H) / 2);
    const context = texture.getContext();
    forEachTile(tiles, (tile, col, row) => {
      const { x, y } = gridToScreen(col, row);
      const art = groundArt(scene, tiles, tile, col, row);
      if (art) {
        context.drawImage(scene.textures.get(art).getSourceImage(), x + originX - TILE_W / 2, y);
        return;
      }
      // Enyhe árnyalatkülönbség, hogy ne legyen egyhangú a talaj.
      const light = 0.95 + ((col * 7 + row * 13 + ((col * row) % 5)) % 5) * 0.025;
      diamond(context, x + originX, y, css(TILES[tile].color, light));
    });
    texture.refresh();
  }
  return { key, originX };
}

// A pixel art talajok: a kőpadló (az oszlop alatt is) és a szőnyeg. A kép
// neve, vagy null, ha a csempének még nincs saját képe.
const FLOORS = [5, 7];
const CARPET = 22;
const WALL = 6;

function groundArt(scene, tiles, tile, col, row) {
  if (!FLOORS.includes(tile) && tile !== CARPET) return null;
  const at = (c, r) => tiles[r]?.[c];
  const shadow = { left: at(col - 1, row) === WALL, right: at(col, row - 1) === WALL };
  const shadowKey = `${shadow.left ? 'l' : ''}${shadow.right ? 'r' : ''}`;
  if (tile === CARPET) {
    const ends = (c, r) => at(c, r) !== CARPET;
    const edges = { left: ends(col - 1, row), right: ends(col, row - 1), bottomRight: ends(col + 1, row), bottomLeft: ends(col, row + 1) };
    const key = `carpet-${Object.values(edges).map(Number).join('')}-${shadowKey}`;
    return scene.textures.exists(key) ? key : addPixels(scene, key, [drawCarpet(edges, shadow)]);
  }
  const variant = variantAt(col, row);
  const key = `floor-${variant}-${shadowKey}`;
  return scene.textures.exists(key) ? key : addPixels(scene, key, [drawFloor(variant, shadow)]);
}

// A ritkább változatok (repedés, moha) csak néhol fordulnak elő.
function variantAt(col, row) {
  const value = noise(col, row, 3);
  return value > 0.92 ? 3 : value > 0.82 ? 2 : value > 0.4 ? 1 : 0;
}

// Falak, sziklák, fák és más álló tárgyak.
export function createScenery(scene, tiles) {
  forEachTile(tiles, (tile, col, row) => {
    const { block, prop } = TILES[tile];
    if (!block && !prop) return;
    const { x, y } = gridToScreen(col + 0.5, row + 0.5); // a mező közepe
    const key = sceneryArt(scene, tile, col, row) ?? `scenery-${tile}`;
    if (!scene.textures.exists(key)) drawScenery(scene, key, TILES[tile]);
    scene.add.image(x, y + TILE_H / 2, key).setOrigin(0.5, 1).setDepth(y);
    if (tile === WALL) decorateWall(scene, tiles, col, row, x, y);
  });
}

function sceneryArt(scene, tile, col, row) {
  if (tile === 7) return scene.textures.exists('pillar') ? 'pillar' : addPixels(scene, 'pillar', [drawPillar()]);
  if (tile !== WALL) return null;
  const variant = Math.floor(noise(col, row, 5) * VARIANTS);
  const key = `wall-${variant}`;
  return scene.textures.exists(key) ? key : addPixels(scene, key, [drawWall(TILES[WALL].block, variant)]);
}

const TORCH_SPACING = 6; // ennyi mezőnként van fáklya, közöttük félúton zászló

// Fáklyák és zászlók a falak látható oldalán, ahol előttük padló van.
function decorateWall(scene, tiles, col, row, x, y) {
  const isFloor = (c, r) => TILES[tiles[r]?.[c]]?.walkable;
  for (const isLeft of [true, false]) {
    if (!isFloor(isLeft ? col : col + 1, isLeft ? row + 1 : row)) continue;
    const place = (isLeft ? col : row) % TORCH_SPACING;
    const faceX = x + (isLeft ? -TILE_W / 4 : TILE_W / 4);
    if (place === 2) createTorch(scene, faceX, y - 4, y + 1);
    if (place === 5) {
      const key = `banner-${isLeft ? 'left' : 'right'}`;
      if (!scene.textures.exists(key)) addPixels(scene, key, [drawBanner(isLeft)]);
      scene.add.image(faceX, y - 24, key).setOrigin(0.5, 0).setDepth(y + 1);
    }
  }
}

function createTorch(scene, x, y, depth) {
  if (!scene.textures.exists('torch')) {
    addPixels(scene, 'torch-glow', [drawGlow(48, 0xffa040)]);
    addPixels(scene, 'torch', Array.from({ length: TORCH.frames }, (_, i) => drawTorch(i)));
    scene.anims.create({ key: 'torch', frames: Array.from({ length: TORCH.frames }, (_, frame) => ({ key: 'torch', frame })), frameRate: 7, repeat: -1 });
  }
  const glow = scene.add.image(x, y - 16, 'torch-glow').setDepth(depth);
  scene.tweens.add({ targets: glow, scale: 1.12, alpha: 0.75, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.add.sprite(x, y, 'torch').setOrigin(0.5, 1).setDepth(depth).play({ key: 'torch', startFrame: Math.floor(Math.random() * TORCH.frames) });
}

function forEachTile(tiles, callback) {
  tiles.forEach((line, row) => line.forEach((tile, col) => tile && callback(tile, col, row)));
}

// A kép alja a mező alsó csúcsa.
function drawScenery(scene, key, { block, prop, color }) {
  const height = block ?? 56;
  const texture = scene.textures.createCanvas(key, TILE_W, TILE_H + height);
  const context = texture.getContext();
  const bottom = TILE_H + height;
  if (block) drawBlock(context, block, color);
  else PROPS[prop](context, TILE_W / 2, bottom - TILE_H / 2);
  texture.refresh();
}

function drawBlock(context, height, color) {
  const middle = TILE_W / 2;
  const half = TILE_H / 2;
  context.fillStyle = css(color, 0.7);
  polygon(context, [0, half, middle, TILE_H, middle, TILE_H + height, 0, half + height]);
  context.fillStyle = css(color, 0.5);
  polygon(context, [TILE_W, half, middle, TILE_H, middle, TILE_H + height, TILE_W, half + height]);
  diamond(context, middle, 0, css(color));
}

// (x, y): a mező közepe a képen.
const PROPS = {
  bones(context, x, y) {
    context.fillStyle = '#f1e6cf';
    context.fillRect(x - 12, y, 16, 3);
    context.fillRect(x - 6, y - 5, 3, 13);
    circle(context, x + 9, y, 5, '#f1e6cf');
  },
  crystal(context, x, y) {
    context.fillStyle = '#7fe0e8';
    polygon(context, [x - 14, y + 3, x - 9, y - 20, x - 3, y + 5]);
    polygon(context, [x + 4, y + 6, x + 12, y - 14, x + 16, y + 3]);
    context.fillStyle = '#c4f6f8';
    polygon(context, [x - 6, y + 6, x + 1, y - 34, x + 8, y + 6]);
  },
  tree(context, x, y) {
    context.fillStyle = '#5b3d28';
    context.fillRect(x - 4, y - 14, 8, 18);
    circle(context, x, y - 26, 19, '#2c5a34');
    circle(context, x - 5, y - 33, 13, '#3b7443');
  },
  flower(context, x, y) {
    [[-10, 2, '#ffd9ec'], [4, -4, '#ffe066'], [9, 5, '#c4b1ff']].forEach(([dx, dy, color]) => circle(context, x + dx, y + dy, 3, color));
  },
  tent(context, x, y) {
    context.fillStyle = '#8c3b2a';
    polygon(context, [x - 28, y + 5, x, y - 46, x + 2, y + 13]);
    context.fillStyle = '#6b2a1e';
    polygon(context, [x + 28, y + 3, x, y - 46, x + 2, y + 13]);
    context.fillStyle = '#2b120d';
    polygon(context, [x - 14, y + 9, x - 5, y - 16, x - 3, y + 11]);
  },
  brazier(context, x, y) {
    context.fillStyle = '#15101f';
    context.fillRect(x - 4, y - 18, 8, 20);
    context.fillRect(x - 11, y - 22, 22, 6);
    context.fillStyle = '#b14dff';
    polygon(context, [x - 9, y - 22, x, y - 50, x + 9, y - 22]);
    context.fillStyle = '#ead1ff';
    polygon(context, [x - 4, y - 22, x, y - 36, x + 4, y - 22]);
  },
  campfire(context, x, y) {
    context.fillStyle = '#5b3d28';
    context.fillRect(x - 13, y, 26, 5);
    context.fillStyle = '#f06a24';
    polygon(context, [x - 10, y + 1, x, y - 26, x + 10, y + 1]);
    context.fillStyle = '#ffd166';
    polygon(context, [x - 5, y + 1, x, y - 14, x + 5, y + 1]);
  },
  mushroom(context, x, y) {
    context.fillStyle = '#cfd6ee';
    context.fillRect(x - 3, y - 18, 7, 21);
    context.fillStyle = '#7fd8ff';
    context.beginPath();
    context.ellipse(x, y - 18, 16, 11, 0, Math.PI, 0);
    context.fill();
    circle(context, x - 6, y - 22, 2.5, '#e9fbff');
    circle(context, x + 5, y - 24, 2, '#e9fbff');
  },
};

// Láda arany verettel. A (0, 0) pont az alja.
export function createChest(scene) {
  return scene.add.container(0, 0, [
    scene.add.ellipse(0, 0, 40, 18, 0x000000, 0.35),
    scene.add.rectangle(0, -10, 32, 20, 0x7a4a26).setStrokeStyle(2, 0x3d2413),
    scene.add.rectangle(0, -21, 34, 9, 0x9a6233).setStrokeStyle(2, 0x3d2413),
    scene.add.rectangle(0, -14, 8, 9, 0xffd166),
  ]);
}

// Fakatona, amit fel lehet venni.
export function createPickup(scene) {
  return scene.add.container(0, 0, [
    scene.add.ellipse(0, 0, 24, 11, 0xffd166, 0.5),
    scene.add.rectangle(0, -9, 8, 14, 0xb5793f),
    scene.add.circle(0, -20, 5, 0xe0a868),
  ]);
}

// Elérendő hely: lüktető fénykör.
export function createSpot(scene) {
  const ring = scene.add.ellipse(0, 0, 44, 22, 0xffd166, 0.25).setStrokeStyle(3, 0xffd166);
  scene.tweens.add({ targets: ring, scale: 0.75, alpha: 0.5, duration: 800, yoyo: true, repeat: -1 });
  return scene.add.container(0, 0, [ring]);
}

// Holdlámpás: kialudva szürke, meggyújtva kéken ragyog.
export function createLantern(scene, isLit) {
  const parts = [
    scene.add.ellipse(0, 0, 24, 12, 0x000000, 0.35),
    scene.add.rectangle(0, -18, 5, 36, 0x3a3f55),
    scene.add.rectangle(0, -42, 16, 18, isLit ? 0xbfe6ff : 0x565c70).setStrokeStyle(2, 0x3a3f55),
  ];
  if (isLit) parts.unshift(scene.add.circle(0, -42, 30, 0x9fd8ff, 0.25));
  return scene.add.container(0, 0, parts);
}

// Holdtűz, és a hős kezében vitt láng.
export function createMoonfire(scene) {
  const flame = scene.add.triangle(0, -14, 0, 28, 10, 0, 20, 28, 0x9fd8ff);
  scene.tweens.add({ targets: flame, scaleY: 0.75, duration: 300, yoyo: true, repeat: -1 });
  return scene.add.container(0, 0, [flame, scene.add.circle(0, -7, 5, 0xffffff, 0.8)]);
}

// Téglafal a befalazott járat előtt.
export function createWall(scene) {
  const wall = scene.add.container(0, 0, [scene.add.rectangle(0, -20, 84, 56, 0x5a4a3c)]);
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i < 4; i++) wall.add(scene.add.rectangle(-31 + i * 20 + (row % 2) * 4, -41 + row * 11, 17, 8, i % 2 ? 0xa98a68 : 0x967757));
  }
  return wall;
}

const PORTAL_COLORS = { orc: 0x8fbf4a, dwarf: 0xe08a52, forest: 0xffe9a8, night: 0xb79cff, shadow: 0xb14dff };

// Zárt ajtó egy mezője, a nép színével ragyogó pecséttel.
export function createDoor(scene, race) {
  const color = PORTAL_COLORS[race ?? 'shadow'];
  const w = TILE_W / 2;
  const h = TILE_H / 2;
  const height = 46;
  const side = (points, fill) => scene.add.polygon(0, 0, points, fill).setOrigin(0);
  return scene.add.container(0, 0, [
    side([-w, -height, 0, h - height, 0, h, -w, 0], 0x1c1430),
    side([w, -height, 0, h - height, 0, h, w, 0], 0x130d22),
    side([0, -h - height, w, -height, 0, h - height, -w, -height], color),
    scene.add.circle(-w / 2, -height / 2 + h / 2, 7, color),
  ]);
}

// Átjáró. A portál a cél színével ragyog, az alagút sötét lyuk. Visszaadja a
// kirajzolt részeket.
export function createPortal(scene, { kind, type, to, col, row }, homeRace) {
  const { x, y } = gridToScreen(col, row);
  if (kind === 'tunnel') {
    return [
      scene.add.ellipse(x, y, 46, 24, 0x2b2320).setDepth(y - 20),
      scene.add.ellipse(x, y + 2, 34, 16, 0x050405).setDepth(y - 20),
    ];
  }
  if (kind === 'gate' || type === 'sealed') {
    const isSealed = type === 'sealed';
    const isDark = isSealed || to === 'shadow';
    const gate = scene.add.rectangle(x, y - 30, 40, 60, isDark ? 0x120a1c : 0x6b4a35).setStrokeStyle(4, isDark ? 0x4a2050 : 0x3d2a1e).setDepth(y - 1);
    if (isSealed) return [gate, scene.add.circle(x, y - 34, 6, 0xff2d4a).setDepth(y - 1)];
    if (isDark) return [gate, scene.add.rectangle(x, y - 28, 24, 46, PORTAL_COLORS.shadow, 0.55).setDepth(y - 1)];
    return [gate];
  }
  const color = PORTAL_COLORS[to] ?? PORTAL_COLORS[homeRace];
  const glow = scene.add.ellipse(x, y, 52, 26, color, 0.35).setDepth(y - 20);
  const ring = scene.add.ellipse(x, y - 30, 38, 58, color, 0.45).setStrokeStyle(4, color).setDepth(y - 1);
  scene.tweens.add({ targets: ring, scaleX: 0.86, alpha: 0.7, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return [glow, ring];
}
