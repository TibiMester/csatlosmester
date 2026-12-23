import { races } from '../battle/races.js';

// A történet képei egyszerű formákból. Minden rajz egy PICTURE méretű
// tárolóba (layer) kerül, a bal felső sarka a (0, 0).
export const PICTURE = { width: 360, height: 400 };

const W = PICTURE.width;
const H = PICTURE.height;
const PEOPLES = [races.orc.color, races.dwarf.color, races.forest.color, races.night.color];
const SKIN = 0xffd9b3;
const HERO = 0xd1495b;
const MORVAN = 0x3b3f63;
const STONE = 0xfff0a8;
const EYES = 0xff2d4a;
// Ugyanabban a sorrendben, mint a PEOPLES.
const LANDSCAPES = {
  orc: { top: 0xe0905a, bottom: 0xffe0b0, far: 0xa4502f, near: 0xcfa062 },
  dwarf: { top: 0x2b2320, bottom: 0x8a6a4a, far: 0x4a3f38, near: 0x6a5d53 },
  forest: { top: 0x8fd0c0, bottom: 0xf0ffd0, far: 0x2c5a34, near: 0x3f7a45 },
  night: { top: 0x141833, bottom: 0x5a5f96, far: 0x2a3158, near: 0x4b5a78 },
};

// --- A képek ---

export function valley(scene, layer) {
  sky(scene, layer, 0x6fb7ee, 0xffe2b0);
  glow(scene, layer, 265, 120, 46, 0xfff3c4);
  ridge(scene, layer, 0x7fb08a, [230, 170, 215, 160, 220, 185]);
  ridge(scene, layer, 0x5f9a63, [265, 240, 205, 245, 225, 260]);
  ridge(scene, layer, 0x47814d, [310, 290, 315, 300, 285, 305]);
  [45, 135, 225, 315].forEach((x, i) => {
    const y = 318 + (i % 2) * 22;
    house(scene, layer, x + 14, y + 22, 0x6b4a35, PEOPLES[i]);
    flag(scene, layer, x - 22, y + 24, PEOPLES[i]);
  });
}

export function council(scene, layer) {
  sky(scene, layer, 0x1d1838, 0x54406e);
  floor(scene, layer, 285, 0x3a2f52);
  add(layer, scene.add.ellipse(W / 2, 300, 290, 110, 0x4d3f6b));
  people(scene, layer, [[70, 275, 0], [120, 255, 1], [240, 255, 2], [290, 275, 3]], 1.1);
  glow(scene, layer, W / 2, 215, 60, STONE);
  crystal(scene, layer, W / 2, 215, 30, STONE);
  people(scene, layer, [[85, 345, 1], [145, 365, 2], [215, 365, 3], [275, 345, 0]], 1.3);
  sparks(scene, layer, W / 2, 250, 70, STONE);
}

export function master(scene, layer) {
  sky(scene, layer, 0x8b4a6b, 0xffb870);
  ridge(scene, layer, 0x6b3f55, [260, 220, 250, 215, 255, 235]);
  floor(scene, layer, 300, 0x4f3348);
  glow(scene, layer, W / 2, 235, 80, 0xffe0a0);
  cloaked(scene, layer, W / 2, 330, 2.4, 0x7a2f45, SKIN);
  people(scene, layer, [[60, 335, 0], [112, 355, 1], [248, 355, 2], [300, 335, 3]], 1.7);
}

export function grief(scene, layer) {
  sky(scene, layer, 0x2c3242, 0x7d8391);
  ridge(scene, layer, 0x4a4f5e, [255, 235, 262, 240, 250, 230]);
  floor(scene, layer, 285, 0x3b3f4b);
  add(layer, scene.add.graphics()).fillStyle(0x1a1c24, 0.8).fillPoints(points([172, 318, 196, 318, 345, 400, 235, 400]), true);
  [[60, 320], [105, 300], [262, 302], [310, 330], [70, 370]].forEach(([x, y], i) => grave(scene, layer, x, y, PEOPLES[i % 4]));
  cloaked(scene, layer, 184, 322, 2, MORVAN, SKIN);
  rain(scene, layer);
}

export function shadowBirth(scene, layer) {
  sky(scene, layer, 0x0f1026, 0x2d2a55);
  floor(scene, layer, 310, 0x1c1a38);
  const giant = cloaked(scene, layer, 268, 335, 4.4, 0x07060f, 0x07060f).setAlpha(0.95);
  move(scene, { targets: giant, scaleY: 4.9, duration: 2200 });
  eyes(scene, layer, 268, 160, 2);
  glow(scene, layer, 95, 235, 60, STONE);
  crystal(scene, layer, 95, 235, 32, STONE);
  cloaked(scene, layer, 175, 345, 2, MORVAN, SKIN);
  sparks(scene, layer, 120, 260, 50, STONE);
}

export function shatter(scene, layer) {
  sky(scene, layer, 0x08060f, 0x3a1030);
  cloaked(scene, layer, W / 2, 350, 6, 0x050308, 0x050308);
  eyes(scene, layer, W / 2, 111, 3);
  glow(scene, layer, W / 2, 270, 70, 0xff9f6b);
  const left = halfCrystal(scene, layer, W / 2 - 6, 270, -1);
  const right = halfCrystal(scene, layer, W / 2 + 6, 270, 1);
  scene.tweens.add({ targets: left, x: W / 2 - 26, angle: -16, duration: 900, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: right, x: W / 2 + 26, angle: 16, duration: 900, ease: 'Back.easeOut' });
  [[45, 200], [85, 300], [40, 350], [310, 210], [285, 310], [325, 355]].forEach(([x, y]) => eyes(scene, layer, x, y, 1));
  sparks(scene, layer, W / 2, 280, 80, 0xffb37a);
}

export function burning(scene, layer) {
  sky(scene, layer, 0x2a0d18, 0xe0602f);
  ridge(scene, layer, 0x3d1420, [270, 235, 262, 225, 265, 240]);
  floor(scene, layer, 295, 0x240c14);
  [[60, 300], [150, 285], [245, 296], [315, 284]].forEach(([x, y]) => {
    house(scene, layer, x, y, 0x14060b, 0x1d0a10);
    flame(scene, layer, x, y - 34);
  });
  const fleeing = people(scene, layer, [[70, 365, 0], [130, 350, 1], [215, 368, 2], [285, 352, 3]], 1.3);
  fleeing.forEach((figure, i) => {
    move(scene, { targets: figure, x: figure.x + (i < 2 ? -28 : 28), duration: 3500, ease: 'Linear' });
    move(scene, { targets: figure, angle: i < 2 ? -7 : 7, duration: 260 });
  });
  sparks(scene, layer, W / 2, 260, 150, 0xffa347);
}

export function shard(scene, layer) {
  sky(scene, layer, 0x140f1f, 0x3d2c3f);
  floor(scene, layer, 310, 0x2a1f2c);
  glow(scene, layer, W / 2, 262, 95, 0xffdf94);
  const old = cloaked(scene, layer, 112, 345, 2.5, 0x6d6a78, SKIN);
  old.add(scene.add.triangle(0, -31, -7, 0, 7, 0, 0, 17, 0xf2f2f2).setOrigin(0)); // szakáll
  cloaked(scene, layer, 252, 345, 2.2, HERO, SKIN);
  crystal(scene, layer, W / 2, 262, 13, STONE);
  sparks(scene, layer, W / 2, 270, 40, STONE);
}

export function hill(scene, layer) {
  sky(scene, layer, 0x10142b, 0xb0584f);
  ridge(scene, layer, 0x241b38, [215, 170, 205, 160, 210, 180]);
  ridge(scene, layer, 0x17132a, [250, 262, 240, 258, 245, 255]);
  [[60, 285], [115, 268], [190, 280], [250, 266], [315, 288], [150, 305], [290, 318]].forEach(([x, y]) => eyes(scene, layer, x, y, 0.8));
  ridge(scene, layer, 0x0c0a16, [400, 345, 318, 335, 372, 400]);
  cloaked(scene, layer, 150, 325, 1.7, HERO, SKIN);
  people(scene, layer, [[100, 338, 0], [196, 334, 1], [226, 345, 2], [72, 352, 3]], 1.2);
  glow(scene, layer, 162, 298, 14, STONE);
}

export function journey(scene, layer) {
  sky(scene, layer, 0x27305c, 0xffc27a);
  cloaked(scene, layer, W / 2, 245, 3.2, 0x120a1c, 0x120a1c);
  eyes(scene, layer, W / 2, 117, 1.6);
  ridge(scene, layer, 0x4b3a5e, [235, 205, 238, 232, 200, 230]);
  ridge(scene, layer, 0x3c5a48, [275, 262, 255, 258, 265, 270]);
  floor(scene, layer, 290, 0x3a6a45);
  add(layer, scene.add.graphics()).fillStyle(0xc9a876).fillPoints(points([172, 258, 188, 258, 250, 400, 110, 400]), true);
  const hero = cloaked(scene, layer, W / 2, 375, 2.3, HERO, SKIN);
  move(scene, { targets: hero, y: 369, duration: 420 });
  glow(scene, layer, 204, 335, 18, STONE);
}

// --- A zárójelenet képei ---

export function stoneBreaks(scene, layer) {
  sky(scene, layer, 0x120a22, 0xe0a070);
  floor(scene, layer, 310, 0x2a1f38);
  glow(scene, layer, W / 2, 200, 110, STONE);
  [[95, 230, -30], [140, 150, 15], [222, 145, -12], [268, 225, 35], [180, 262, 5]].forEach(([x, y, angle]) => {
    const piece = add(layer, scene.add.triangle(x, y, 0, 26, 12, 0, 24, 26, 0x1a1026)).setAngle(angle);
    move(scene, { targets: piece, y: y - 12, angle: angle + 20, duration: 1800 });
  });
  cloaked(scene, layer, 110, 350, 2.2, HERO, SKIN);
  cloaked(scene, layer, 255, 355, 2.2, MORVAN, SKIN);
  sparks(scene, layer, W / 2, 260, 140, 0x8f7ab8);
}

export function emptyThrone(scene, layer) {
  sky(scene, layer, 0x3a3560, 0xffcf9a);
  floor(scene, layer, 300, 0x4a4560);
  add(layer, scene.add.rectangle(W / 2, 215, 90, 170, 0x2a2240));
  add(layer, scene.add.rectangle(W / 2, 285, 116, 36, 0x3a3155));
  const cloak = add(layer, scene.add.graphics());
  cloak.fillStyle(MORVAN).fillPoints(points([148, 268, 212, 268, 226, 345, 168, 330, 128, 342]), true);
  glow(scene, layer, W / 2, 80, 40, 0xffe9b0);
  sparks(scene, layer, W / 2, 250, 90, STONE);
}

export function reunion(scene, layer) {
  sky(scene, layer, 0x0d1022, 0x4b5a78);
  glow(scene, layer, 280, 80, 34, 0xdfe8ff);
  floor(scene, layer, 300, 0x39465f);
  cloaked(scene, layer, 150, 345, 2.4, MORVAN, SKIN);
  add(layer, scene.add.ellipse(225, 335, 46, 30, 0x7a5c44, 0.85));
  for (let i = 0; i < 7; i++) add(layer, scene.add.triangle(206 + i * 6, 319 - Math.sin((i / 6) * Math.PI) * 6, 0, 12, 4, 0, 8, 12, 0xb79a7c, 0.9));
  add(layer, scene.add.circle(249, 338, 4, 0x1b1216));
  [[80, 300], [200, 285], [300, 310], [140, 380]].forEach(([x, y], i) => {
    const mist = add(layer, scene.add.ellipse(x, y, 190, 30, 0xc9d6ea, 0.2));
    move(scene, { targets: mist, x: x + 30, duration: 3000 + i * 500 });
  });
}

export function memorial(scene, layer) {
  sky(scene, layer, 0x232842, 0xd99a7a);
  floor(scene, layer, 310, 0x4a4a62);
  add(layer, scene.add.rectangle(W / 2, 205, 250, 200, 0x7d7f95)).setStrokeStyle(6, 0x5a5d75);
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) add(layer, scene.add.rectangle(108 + col * 72, 132 + row * 28, 40 + ((row * 7 + col * 13) % 18), 5, 0x4d4f63));
  }
  [70, 130, 230, 290].forEach((x) => {
    add(layer, scene.add.rectangle(x, 338, 10, 20, 0xf2ead8));
    flame(scene, layer, x, 328);
  });
  cloaked(scene, layer, W / 2, 375, 2, HERO, SKIN);
}

// Egy nép faluja, ahol újra béke van.
export function village(scene, layer, race) {
  const color = races[race].color;
  const index = Object.keys(LANDSCAPES).indexOf(race);
  const { top, bottom, far, near } = LANDSCAPES[race];
  sky(scene, layer, top, bottom);
  glow(scene, layer, 285, 85, 32, 0xfff3c4);
  ridge(scene, layer, far, [235, 200, 225, 190, 230, 205]);
  floor(scene, layer, 285, near);
  house(scene, layer, 75, 300, 0x6b4a35, color);
  house(scene, layer, 285, 305, 0x6b4a35, color);
  flag(scene, layer, 170, 300, color);
  const dancers = people(scene, layer, [[110, 360, index], [165, 372, index], [220, 368, index], [270, 358, index]], 1.4);
  dancers.forEach((figure, i) => move(scene, { targets: figure, y: figure.y - 8, duration: 380 + i * 60 }));
  sparks(scene, layer, W / 2, 290, 120, color);
}

export function littleOak(scene, layer) {
  sky(scene, layer, 0x7fc0ee, 0xfff0c9);
  floor(scene, layer, 310, 0x5f9a53);
  add(layer, scene.add.rectangle(W / 2, 285, 26, 90, 0x7a5a3c));
  const crown = [[-42, 0, 44], [42, 0, 44], [0, -42, 52], [0, 6, 46]].map(([x, y, radius]) => add(layer, scene.add.circle(W / 2 + x, 205 + y, radius, 0x7fc25a)));
  crown.forEach((circle, i) => move(scene, { targets: circle, x: circle.x + 4, duration: 1500 + i * 150 }));
  [-7, 7].forEach((x) => add(layer, scene.add.circle(W / 2 + x, 272, 4, 0xffffff)));
  add(layer, scene.add.ellipse(222, 168, 34, 14, 0x6b4a2a));
  add(layer, scene.add.circle(216, 158, 7, 0xd1495b));
  add(layer, scene.add.circle(230, 158, 6, 0x5ab8ff));
}

// Ugyanaz a domb, mint a felvezető végén, de már árnyak nélkül, reggel.
export function morningHill(scene, layer) {
  sky(scene, layer, 0x6fb3e0, 0xffe2a8);
  glow(scene, layer, 270, 130, 40, 0xfff3c4);
  ridge(scene, layer, 0x7a8fb0, [215, 170, 205, 160, 210, 180]);
  ridge(scene, layer, 0x5f9a68, [250, 262, 240, 258, 245, 255]);
  ridge(scene, layer, 0x3f7a45, [400, 345, 318, 335, 372, 400]);
  cloaked(scene, layer, 150, 325, 1.7, HERO, SKIN);
  people(scene, layer, [[100, 338, 0], [196, 334, 1], [226, 345, 2], [72, 352, 3]], 1.2);
  glow(scene, layer, 162, 298, 14, STONE);
}

export function dawn(scene, layer) {
  sky(scene, layer, 0x4a4f8a, 0xffd08a);
  ridge(scene, layer, 0x6a5a86, [250, 215, 240, 205, 245, 225]);
  floor(scene, layer, 300, 0x4d8a55);
  glow(scene, layer, W / 2, 190, 110, STONE);
  crystal(scene, layer, W / 2, 190, 34, STONE);
  people(scene, layer, [[60, 345, 0], [110, 362, 1], [250, 362, 2], [300, 345, 3]], 1.6);
  cloaked(scene, layer, W / 2, 372, 1.9, HERO, SKIN);
  sparks(scene, layer, W / 2, 230, 90, STONE);
}

// --- Építőelemek ---

function add(layer, object) {
  layer.add(object);
  return object;
}

// Ide-oda ismétlődő mozgás.
function move(scene, config) {
  scene.tweens.add({ yoyo: true, repeat: -1, ease: 'Sine.easeInOut', ...config });
}

// [x1, y1, x2, y2...] -> [{ x, y }...]
function points(list) {
  const result = [];
  for (let i = 0; i < list.length; i += 2) result.push({ x: list[i], y: list[i + 1] });
  return result;
}

function mix(from, to, ratio) {
  const channel = (shift) => Math.round(((from >> shift) & 255) * (1 - ratio) + ((to >> shift) & 255) * ratio) << shift;
  return channel(16) | channel(8) | channel(0);
}

// Sávos színátmenet felülről lefelé.
function sky(scene, layer, top, bottom) {
  const g = add(layer, scene.add.graphics());
  const bands = 20;
  for (let i = 0; i < bands; i++) g.fillStyle(mix(top, bottom, i / (bands - 1))).fillRect(0, (i * H) / bands, W, H / bands);
}

function floor(scene, layer, y, color) {
  add(layer, scene.add.graphics()).fillStyle(color).fillRect(0, y, W, H - y);
}

// Hegygerinc: a magasságok egyenletesen elosztva balról jobbra.
function ridge(scene, layer, color, heights) {
  const top = heights.map((y, i) => ({ x: (i * W) / (heights.length - 1), y }));
  add(layer, scene.add.graphics()).fillStyle(color).fillPoints([{ x: 0, y: H }, ...top, { x: W, y: H }], true);
}

function glow(scene, layer, x, y, radius, color) {
  [1, 0.7, 0.4].forEach((size, i) => {
    const circle = add(layer, scene.add.circle(x, y, radius * size, color, 0.16 + i * 0.12));
    move(scene, { targets: circle, scale: 1.12, duration: 1300 + i * 200 });
  });
}

function crystal(scene, layer, x, y, size, color) {
  const g = add(layer, scene.add.graphics().setPosition(x, y));
  g.fillStyle(color).fillPoints(points([0, -size * 1.4, size * 0.7, 0, 0, size * 1.4, -size * 0.7, 0]), true);
  g.fillStyle(0xffffff, 0.6).fillPoints(points([0, -size * 1.4, 0, size * 1.4, -size * 0.7, 0]), true);
  move(scene, { targets: g, y: y - 5, duration: 1500 });
}

// side: -1 a bal, 1 a jobb fele. A törés cikcakkos.
function halfCrystal(scene, layer, x, y, side) {
  const g = add(layer, scene.add.graphics().setPosition(x, y));
  g.fillStyle(side < 0 ? 0xffe9b8 : 0xffc98a);
  g.fillPoints(points([0, -56, side * 28, 0, 0, 56, side * 7, 28, side * -4, 6, side * 6, -20]), true);
  return g;
}

// Köpenyes alak. A (0, 0) pont a talpa.
function cloaked(scene, layer, x, y, scale, cloak, head) {
  const body = scene.add.graphics();
  body.fillStyle(cloak).fillPoints(points([-7, -30, 7, -30, 14, 0, -14, 0]), true);
  const figure = scene.add.container(x, y, [body, scene.add.circle(0, -36, 8, head)]).setScale(scale);
  return add(layer, figure);
}

// spots: [x, y, melyik nép]
function people(scene, layer, spots, scale) {
  return spots.map(([x, y, people]) => cloaked(scene, layer, x, y, scale, mix(PEOPLES[people], 0x20202c, 0.6), PEOPLES[people]));
}

function eyes(scene, layer, x, y, scale) {
  const pair = scene.add.container(x, y, [scene.add.ellipse(-5, 0, 6, 4, EYES), scene.add.ellipse(5, 0, 6, 4, EYES)]).setScale(scale);
  add(layer, pair);
  move(scene, { targets: pair, alpha: 0.35, duration: 900 + Math.random() * 900, delay: Math.random() * 600 });
}

function house(scene, layer, x, y, wall, roof) {
  const g = add(layer, scene.add.graphics().setPosition(x, y));
  g.fillStyle(wall).fillRect(-17, -24, 34, 24);
  g.fillStyle(roof).fillPoints(points([-23, -24, 0, -44, 23, -24]), true);
  g.fillStyle(0x000000, 0.35).fillRect(-5, -14, 10, 14);
}

function flag(scene, layer, x, y, color) {
  add(layer, scene.add.rectangle(x, y - 35, 3, 70, 0x4a3728));
  const cloth = add(layer, scene.add.graphics().setPosition(x + 1, y - 68));
  cloth.fillStyle(color).fillPoints(points([0, 0, 28, 4, 22, 11, 28, 18, 0, 20]), true);
  move(scene, { targets: cloth, scaleX: 0.8, duration: 700 + Math.random() * 300 });
}

// Sírhalom, rajta a nép színe.
function grave(scene, layer, x, y, color) {
  add(layer, scene.add.ellipse(x, y, 40, 14, 0x2b2e38));
  add(layer, scene.add.rectangle(x, y - 18, 4, 34, 0x9aa0ad));
  add(layer, scene.add.rectangle(x, y - 26, 16, 4, 0x9aa0ad));
  add(layer, scene.add.rectangle(x + 5, y - 17, 8, 10, color));
}

function flame(scene, layer, x, y) {
  [[16, 40, 0xff6a2b], [9, 24, 0xffd25a]].forEach(([half, height, color], i) => {
    const g = add(layer, scene.add.graphics().setPosition(x, y));
    g.fillStyle(color).fillPoints(points([-half, 0, -half * 0.5, -height * 0.55, 0, -height, half * 0.6, -height * 0.5, half, 0]), true);
    move(scene, { targets: g, scaleY: 1.25, scaleX: 0.88, duration: 260 + i * 90 + Math.random() * 120 });
  });
}

// Lassan felszálló, elhalványuló szikrák.
function sparks(scene, layer, x, y, spread, color) {
  for (let i = 0; i < 12; i++) {
    const startX = x + (Math.random() * 2 - 1) * spread;
    const spark = add(layer, scene.add.rectangle(startX, y, 4, 4, color).setAlpha(0));
    scene.tweens.add({
      targets: spark,
      y: { from: y, to: y - 90 - Math.random() * 60 },
      alpha: { from: 0.9, to: 0 },
      duration: 2200 + Math.random() * 1500,
      delay: Math.random() * 2500,
      repeat: -1,
    });
  }
}

function rain(scene, layer) {
  for (let i = 0; i < 26; i++) {
    const drop = add(layer, scene.add.rectangle(Math.random() * W, 0, 2, 12, 0xb8c4d9, 0.45));
    scene.tweens.add({ targets: drop, y: { from: 8, to: H - 8 }, duration: 700 + Math.random() * 400, delay: Math.random() * 1000, repeat: -1 });
  }
}
