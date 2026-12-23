import { TILE_H, TILE_W, gridToScreen } from '../iso.js';
import { TILES } from '../maps/tiles.js';
import { TORCH, VARIANTS, drawBanner, drawCarpet, drawFloor, drawGlow, drawPillar, drawTorch, drawWall } from '../art/castle.js';
import { drawBridge, drawCliff, drawGlint, drawGround, glintColor, isGround, isLiquid } from '../art/land.js';
import { noise } from '../art/pixels.js';
import {
  FIRE_FRAMES, PORTAL_FRAMES, drawBones, drawBrazier, drawCampfire, drawCrystal, drawFlowers, drawGate, drawMushroom, drawPortalArch, drawTent, drawTree, drawTunnel,
} from '../art/props.js';
import { addPixels } from '../art/textures.js';

// A térkép rajza az art/ mappa képeiből. A talaj egyetlen nagy kép, a
// kiemelkedő dolgok (falak, fák) külön képek, hogy a hős mögéjük és eléjük is
// állhasson. Minden kép csak akkor készül el, amikor először kell.

// Melyik csempén milyen talaj van. A tárgyak (fa, oszlop) alatt is van talaj.
const GROUND_KINDS = {
  1: 'grass', 2: 'water', 4: 'path', 5: 'floor', 7: 'floor', 8: 'sand', 10: 'sand', 11: 'cave', 13: 'lava', 14: 'cave', 15: 'forest', 16: 'forest', 17: 'forest',
  18: 'bog', 19: 'darkWater', 20: 'bog', 21: 'bridge', 22: 'carpet', 23: 'sand', 24: 'sand', 25: 'hole', 27: 'darkFloor', 28: 'darkFloor', 29: 'darkCarpet',
};
const TREE = 16;

// Egy kép neve. Ha még nincs kész, a draw() készíti el a kockáit.
function picture(scene, key, draw) {
  return scene.textures.exists(key) ? key : addPixels(scene, key, draw());
}

// Mozgó kép: a kockáiból ismétlődő mozgás is készül, ugyanezzel a névvel.
function movingPicture(scene, key, count, frameRate, draw) {
  const frames = Array.from({ length: count }, (_, frame) => frame);
  picture(scene, key, () => frames.map(draw));
  if (!scene.anims.exists(key)) scene.anims.create({ key, frames: frames.map((frame) => ({ key, frame })), frameRate, repeat: -1 });
  return key;
}

function playMoving(scene, x, y, key, depth) {
  const frames = scene.anims.get(key).frames.length;
  return scene.add.sprite(x, y, key).setDepth(depth).play({ key, startFrame: Math.floor(Math.random() * frames) });
}

// Egy térkép csempéinek lekérdezése.
function landOf(mapId, tiles) {
  const at = (col, row) => tiles[row]?.[col];
  return {
    at,
    kind: (col, row) => (mapId === 'valley' && at(col, row) === TREE ? 'grass' : GROUND_KINDS[at(col, row)]),
    isWall: (col, row) => Boolean(TILES[at(col, row)]?.block),
  };
}

// Megrajzolja a térkép talaját egy képre. Ha már kész van, a régit használja.
// Visszaadja a kép nevét és azt, hogy hol van rajta a (0, 0) pont.
export function createGround(scene, mapId, tiles) {
  const key = `ground-${mapId}`;
  const originX = (tiles.length * TILE_W) / 2;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, ((tiles.length + tiles[0].length) * TILE_W) / 2, ((tiles.length + tiles[0].length) * TILE_H) / 2);
    const context = texture.getContext();
    const land = landOf(mapId, tiles);
    forEachTile(tiles, (tile, col, row) => {
      const { x, y } = gridToScreen(col, row);
      if (land.isWall(col, row)) {
        // Csak a kis térkép miatt kell: a falat a createScenery rajzolja.
        diamond(context, x + originX, y, TILES[tile].color);
        return;
      }
      context.drawImage(scene.textures.get(groundArt(scene, land, col, row)).getSourceImage(), x + originX - TILE_W / 2, y);
    });
    texture.refresh();
  }
  return { key, originX };
}

function diamond(context, x, y, color) {
  context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  context.beginPath();
  for (const [dx, dy] of [[0, 0], [TILE_W / 2, TILE_H / 2], [0, TILE_H], [-TILE_W / 2, TILE_H / 2]]) context.lineTo(x + dx, y + dy);
  context.fill();
}

// Egy mező talajának képe. A szomszédoktól is függ: a víznek partja, az
// ösvénynek elmosódó széle van, a falak tövében sötétebb a föld.
function groundArt(scene, land, col, row) {
  const kind = land.kind(col, row);
  const around = { left: [col - 1, row], right: [col, row - 1], bottomRight: [col + 1, row], bottomLeft: [col, row + 1] };
  const shadow = { left: land.isWall(...around.left), right: land.isWall(...around.right) };
  const theme = kind.startsWith('dark') ? 'dark' : 'light';
  const variant = isLiquid(kind) ? 0 : variantAt(col, row);
  const name = (parts) => `${kind}-${variant}-${Object.values(parts).map((part) => part || 0).join('-')}-${shadow.left}-${shadow.right}`;
  const mapSides = (test) => Object.fromEntries(Object.entries(around).map(([side, place]) => [side, test(...place)]));

  if (kind === 'floor' || kind === 'darkFloor') return picture(scene, name({}), () => [drawFloor(variant, shadow, theme)]);
  if (kind === 'carpet' || kind === 'darkCarpet') {
    const edges = mapSides((c, r) => land.kind(c, r) !== kind);
    return picture(scene, name(edges), () => [drawCarpet(edges, shadow, theme)]);
  }
  if (kind === 'bridge') {
    const alongCol = land.kind(col - 1, row) === kind || land.kind(col + 1, row) === kind;
    return picture(scene, `bridge-${alongCol}`, () => [drawBridge(alongCol)]);
  }
  const borders = mapSides((c, r) => {
    const other = land.kind(c, r);
    return isGround(other) && other !== kind && !(isLiquid(kind) && isLiquid(other)) ? other : null;
  });
  return picture(scene, name(borders), () => [drawGround(kind, variant, borders, shadow)]);
}

// A díszesebb változatok csak néhol fordulnak elő.
function variantAt(col, row) {
  const value = noise(col, row, 3);
  return value > 0.93 ? 3 : value > 0.85 ? 2 : value > 0.72 ? 1 : 0;
}

// Falak, sziklák, fák és más álló tárgyak. Visszaadja a fákat a helyük
// szerint („oszlop,sor”), hogy a hős elől félre lehessen halványítani őket.
export function createScenery(scene, mapId, tiles) {
  const land = landOf(mapId, tiles);
  const trees = new Map();
  forEachTile(tiles, (tile, col, row) => {
    const { x, y } = gridToScreen(col + 0.5, row + 0.5); // a mező közepe
    if (isLiquid(land.kind(col, row)) && noise(col, row, 8) > 0.93) createGlint(scene, land.kind(col, row), x, y);
    const { block, prop } = TILES[tile];
    if (prop === 'campfire' || prop === 'brazier') {
      createFire(scene, prop, x, y);
      return;
    }
    if (!block && !prop) return;
    const isFlat = TILES[tile].walkable; // rá lehet lépni, ezért a hős alatt van
    const image = scene.add.image(x, y + TILE_H / 2, sceneryArt(scene, mapId, tile, col, row)).setOrigin(0.5, 1).setDepth(isFlat ? y - TILE_H : y);
    if (prop === 'tree') trees.set(`${col},${row}`, image);
    if (prop === 'crystal') createGlow(scene, x, y - 14, 0x7fe0e8, y);
    if (prop === 'mushroom') createGlow(scene, x, y - 16, 0x7fd8ff, y);
    if (TORCH_SPACING[tile]) decorateWall(scene, tiles, tile, col, row, x, y);
  });
  return trees;
}

// A hős előtt álló fák áttetszőek, hogy látszódjon mögöttük.
const COVERING = [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1], [2, 2]];
export function fadeTrees(trees, { col, row }) {
  const covering = new Set(COVERING.map(([dc, dr]) => trees.get(`${Math.floor(col) + dc},${Math.floor(row) + dr}`)).filter(Boolean));
  for (const tree of trees.faded ?? []) if (!covering.has(tree)) tree.setAlpha(1);
  for (const tree of covering) tree.setAlpha(0.45);
  trees.faded = covering;
}

// Egy álló tárgy vagy fal képe.
function sceneryArt(scene, mapId, tile, col, row) {
  const variant = Math.floor(noise(col, row, 5) * VARIANTS);
  const { block, prop } = TILES[tile];
  const cliff = { 3: 'rock', 9: 'red', 12: 'cave' }[tile];
  if (cliff) return picture(scene, `cliff-${cliff}-${variant}`, () => [drawCliff(cliff, block, variant)]);
  if (block) return picture(scene, `wall-${tile}-${variant}`, () => [drawWall(block, variant, tile === 26 ? 'dark' : 'light')]);
  if (prop === 'tree') {
    const mood = mapId === 'valley' ? 'valley' : 'forest';
    return picture(scene, `tree-${mood}-${variant % 3}`, () => [drawTree(mood, variant % 3)]);
  }
  if (prop === 'flower') return picture(scene, `flower-${variant % 3}`, () => [drawFlowers(variant % 3)]);
  if (prop === 'bones') return picture(scene, `bones-${variant}`, () => [drawBones(variant)]);
  return picture(scene, prop, () => [PROPS[prop]()]);
}

const PROPS = { pillar: drawPillar, crystal: drawCrystal, mushroom: drawMushroom, tent: drawTent };

const TORCH_SPACING = { 6: 6, 12: 9 }; // falfajtánként ennyi mezőnként van fáklya

// Fáklyák a falak látható oldalán, ahol előttük padló van. A várban közöttük
// félúton zászlók lógnak.
function decorateWall(scene, tiles, tile, col, row, x, y) {
  const isFloor = (c, r) => TILES[tiles[r]?.[c]]?.walkable;
  for (const isLeft of [true, false]) {
    if (!isFloor(isLeft ? col : col + 1, isLeft ? row + 1 : row)) continue;
    const place = (isLeft ? col : row) % TORCH_SPACING[tile];
    const faceX = x + (isLeft ? -TILE_W / 4 : TILE_W / 4);
    if (place === 2) createTorch(scene, faceX, y - 4, y + 1);
    if (place === 5 && tile === 6) {
      const key = picture(scene, `banner-${isLeft ? 'left' : 'right'}`, () => [drawBanner(isLeft)]);
      scene.add.image(faceX, y - 24, key).setOrigin(0.5, 0).setDepth(y + 1);
    }
  }
}

function createTorch(scene, x, y, depth) {
  createGlow(scene, x, y - 16, 0xffa040, depth);
  playMoving(scene, x, y, movingPicture(scene, 'torch', TORCH.frames, 7, drawTorch), depth).setOrigin(0.5, 1);
}

// Tábortűz vagy lila lángú parázstartó.
function createFire(scene, prop, x, y) {
  const isCampfire = prop === 'campfire';
  createGlow(scene, x, y - (isCampfire ? 10 : 34), isCampfire ? 0xffa040 : 0xb14dff, y);
  playMoving(scene, x, y + TILE_H / 2, movingPicture(scene, prop, FIRE_FRAMES, 7, isCampfire ? drawCampfire : drawBrazier), y).setOrigin(0.5, 1);
}

function createGlow(scene, x, y, color, depth) {
  const glow = scene.add.image(x, y, picture(scene, `glow-${color}`, () => [drawGlow(48, color)])).setDepth(depth);
  scene.tweens.add({ targets: glow, scale: 1.12, alpha: 0.75, duration: 420 + noise(x, y) * 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return glow;
}

function createGlint(scene, kind, x, y) {
  const key = movingPicture(scene, `glint-${kind}`, 4, 2.5, (frame) => drawGlint(frame, glintColor(kind)));
  playMoving(scene, x, y, key, -0.5);
}

function forEachTile(tiles, callback) {
  tiles.forEach((line, row) => line.forEach((tile, col) => tile && callback(tile, col, row)));
}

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
  const stand = (key, depth) => scene.add.image(x, y + TILE_H / 2, key).setOrigin(0.5, 1).setDepth(depth);
  if (kind === 'tunnel') return [stand(picture(scene, 'tunnel', () => [drawTunnel()]), y - 20)];
  if (kind === 'gate' || type === 'sealed') {
    const style = type === 'sealed' ? 'sealed' : to === 'shadow' ? 'dark' : 'wood';
    return [stand(picture(scene, `gate-${style}`, () => [drawGate(style)]), y - 1)];
  }
  const color = PORTAL_COLORS[to] ?? PORTAL_COLORS[homeRace];
  const key = movingPicture(scene, `portal-${color}`, PORTAL_FRAMES, 7, (frame) => drawPortalArch(frame, color));
  return [createGlow(scene, x, y - 30, color, y - 1), playMoving(scene, x, y + TILE_H / 2, key, y - 1).setOrigin(0.5, 1)];
}
