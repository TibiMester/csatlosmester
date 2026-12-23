import { TILE_H, TILE_W } from '../iso.js';
import { eachDiamondPixel } from './castle.js';
import { Pixels, mix, noise, shades } from './pixels.js';

// A szabad ég alatti tájak és a barlang csempéi: talajok, vizek, sziklák.

// Talajok. base: alapszín, speck: a szemcsék sűrűsége, liquid: folyadék, ezért
// partja van. details: változatonként egy apró dísz a
// mező közepén (DETAILS); a 0. változat a leggyakoribb.
const GROUNDS = {
  grass: { base: 0x68a84e, speck: 0.16, details: [null, 'tuft', 'tuft', 'daisy'] },
  forest: { base: 0x44763f, speck: 0.2, details: [null, 'tuft', 'leaves', 'twig'] },
  sand: { base: 0xd2a565, speck: 0.1, details: [null, null, 'crack', 'pebbles'] },
  cave: { base: 0x75675c, speck: 0.16, details: [null, 'pebbles', 'crack', 'pebbles'] },
  bog: { base: 0x52647f, speck: 0.18, details: [null, 'reeds', 'glowworm', 'puddle'] },
  path: { base: 0xb48c5a, speck: 0.14, details: [null, null, null, 'pebbles'] },
  water: { base: 0x3f86cf, liquid: { bank: 0x6b5138, light: 0x9fd4f2 }, details: [] },
  darkWater: { base: 0x26345c, liquid: { bank: 0x333f55, light: 0x6f8fd0 }, details: [] },
  lava: { base: 0xe2571f, liquid: { bank: 0x2a1c18, light: 0xffd45a }, details: [] },
  hole: { base: 0x0c0907, speck: 0, details: [] },
};

export const isGround = (kind) => kind in GROUNDS;
export const isLiquid = (kind) => Boolean(GROUNDS[kind]?.liquid);
export const glintColor = (kind) => GROUNDS[kind].liquid.light;

// Ezzel a hullámok a szomszéd mezőn pontosan folytatódnak.
const WAVE = (Math.PI * 2) / (TILE_W / 2);

function groundColor(kind, x, y, seed) {
  const { base, speck, liquid } = GROUNDS[kind];
  if (kind === 'lava') {
    // Izzó erek a megszilárdult kéreg között.
    const vein = Math.abs(Math.sin(x * 2 * WAVE + Math.sin(y * 2 * WAVE) * 1.6) + Math.cos(y * 4 * WAVE + x * WAVE));
    return vein < 0.22 ? 0xffe27a : vein < 0.55 ? 0xff8f2e : vein > 1.45 ? 0x7a2a1c : base;
  }
  if (liquid) {
    const wave = Math.sin(y * 8 * WAVE + Math.sin(x * WAVE) * 1.3);
    const isRipple = Math.sin(x * WAVE - y * 2 * WAVE) + Math.sin(y * 4 * WAVE + x * 2 * WAVE) > 0.5; // csak foltokban fodrozódik
    if (!isRipple) return base;
    return wave > 0.9 ? mix(base, liquid.light, 0.45) : wave < -0.9 ? mix(base, 0x101838, 0.2) : base;
  }
  const grain = noise(x >> 1, y, seed);
  if (grain < speck / 2) return mix(base, 0x1c2038, 0.16);
  if (grain > 1 - speck / 2) return mix(base, 0xfff4c0, 0.2);
  return base;
}

// Egy mező talaja. borders: a négy szomszéd talaja, ha más, mint ez: { left
// (u=0), right (v=0), bottomRight (u=1), bottomLeft (v=1) }. shadow: van-e fal
// a két felső szélénél.
export function drawGround(kind, variant, borders = {}, shadow = {}) {
  const image = new Pixels(TILE_W, TILE_H);
  const { liquid, details } = GROUNDS[kind];
  const seed = variant * 13;
  eachDiamondPixel(0, (x, y, u, v) => {
    let color = groundColor(kind, x, y, seed);
    const sides = [[borders.left, u, true], [borders.right, v, true], [borders.bottomRight, 1 - u, false], [borders.bottomLeft, 1 - v, false]];
    for (const [other, distance, isUpper] of sides) {
      if (!other) continue;
      const wobble = noise(x >> 2, y >> 1, 4) * 0.09;
      if (liquid) color = shore(color, other, distance - wobble, isUpper, liquid, x, y);
      else if (!isLiquid(other) && kind === 'path' && distance < 0.05 + wobble * 1.6) color = groundColor(other, x, y, seed);
      else if (kind === 'path' && distance < 0.1 + wobble * 1.6) color = mix(color, 0x4a3a28, 0.3);
    }
    const near = Math.min(shadow.left ? u : 1, shadow.right ? v : 1);
    if (near < 0.14) color = mix(color, 0x161030, 0.42);
    else if (near < 0.32) color = mix(color, 0x161030, 0.2);
    image.set(x, y, color);
  });
  DETAILS[details[variant]]?.(image);
  return image;
}

// A víz széle: felül látszik a part oldala, alul csak egy világos csík.
function shore(color, other, distance, isUpper, { bank, light }, x, y) {
  if (isUpper) {
    if (distance < 0.04) return groundColor(other, x, y, 0);
    if (distance < 0.2) return mix(bank, 0x100c18, noise(x >> 1, y, 6) * 0.35);
    return distance < 0.27 ? light : color;
  }
  if (distance < 0.05) return groundColor(other, x, y, 0);
  return distance < 0.11 ? mix(color, light, 0.7) : color;
}

const DETAILS = {
  tuft(image) {
    for (const [x, y] of [[24, 13], [40, 20], [32, 25]]) {
      image.line(x, y, x - 2, y - 4, 0x8fcf66);
      image.line(x + 1, y, x + 1, y - 5, 0x4f8a42);
      image.line(x + 2, y, x + 4, y - 3, 0x8fcf66);
    }
  },
  daisy(image) {
    for (const [x, y, color] of [[22, 15, 0xffffff], [37, 11, 0xffe066], [42, 19, 0xffffff], [30, 23, 0xffb3cf]]) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) image.set(x + dx, y + dy, color);
      image.set(x, y, 0xf2a63c);
    }
  },
  leaves(image) {
    for (const [x, y, color] of [[20, 16, 0xc98a3a], [34, 10, 0xa85f32], [41, 18, 0xd9b04a], [28, 24, 0xa85f32]]) {
      image.rect(x, y, 3, 2, color);
      image.set(x + 3, y + 1, mix(color, 0, 0.3));
    }
  },
  twig(image) {
    image.line(22, 18, 38, 13, 0x5b3d28);
    image.line(30, 15, 34, 20, 0x5b3d28);
    image.line(22, 17, 38, 12, 0x8a6240);
  },
  pebbles(image) {
    for (const [x, y, r] of [[23, 14, 2.4], [40, 18, 2], [33, 23, 1.6]]) {
      image.ball(x, y + 1, r + 0.5, r * 0.7, [0x2a2430, 0x2a2430, 0x3a3038, 0x3a3038]);
      image.ball(x, y, r, r * 0.8, shades(0x9a9088));
    }
  },
  crack(image) {
    for (const [a, b, c, d] of [[20, 14, 27, 17], [27, 17, 33, 14], [27, 17, 31, 22], [33, 14, 42, 17]]) image.line(a, b, c, d, 0x4f4238);
  },
  reeds(image) {
    for (const [x, y, tall] of [[24, 18, 9], [27, 19, 12], [30, 18, 8], [41, 15, 8]]) {
      image.line(x, y, x + 1, y - tall, 0x7fa07a);
      image.rect(x + 1, y - tall - 2, 2, 4, 0x6a4a3a);
    }
  },
  puddle(image) {
    image.ball(32, 17, 13, 5, [0x26345c, 0x26345c, 0x2f4272, 0x3c5590]);
    image.rect(25, 15, 7, 1, 0x9fc0f0);
  },
  glowworm(image) {
    for (const [x, y] of [[22, 15], [36, 10], [43, 18], [30, 24]]) {
      image.rect(x - 1, y, 3, 1, 0x7fb8c8);
      image.rect(x, y - 1, 1, 3, 0x7fb8c8);
      image.set(x, y, 0xeaffff);
    }
  },
};

// Pallóhíd. alongCol: az oszlopok irányában vezet.
export function drawBridge(alongCol) {
  const image = new Pixels(TILE_W, TILE_H);
  const wood = shades(0x9a7048);
  eachDiamondPixel(0, (x, y, u, v) => {
    const along = alongCol ? u : v;
    const across = alongCol ? v : u;
    const board = Math.floor(along * 5);
    let color = mix(wood[2], wood[noise(board, 2, 3) > 0.5 ? 3 : 1], 0.35);
    if ((along * 5) % 1 < 0.14) color = 0x33241c;
    else if (noise(x >> 2, y, board) > 0.86) color = wood[1];
    if (across < 0.1 || across > 0.9) color = wood[across < 0.1 ? 1 : 0];
    image.set(x, y, color);
  });
  return image;
}

// Sziklák és barlangfalak. face: az oldaluk, top: a tetejük színe.
const CLIFFS = {
  rock: { face: 0x8f929c, top: 0xa3a7ad, moss: 0x68a84e },
  red: { face: 0xb0552f, top: 0xc9743f, band: 0xe0a060 },
  cave: { face: 0x5a4c42, top: 0x352c28, ore: 0x7fe0e8 },
};

export function drawCliff(kind, height, variant) {
  const { face, top, moss, band, ore } = CLIFFS[kind];
  const tones = shades(face);
  const half = TILE_H / 2;
  const image = new Pixels(TILE_W, TILE_H + height);
  for (let x = 0; x < TILE_W; x++) {
    const isLeft = x < TILE_W / 2;
    const start = isLeft ? half + (x + 0.5) / 2 : half + (TILE_W - x - 0.5) / 2;
    for (let j = 0; j < height; j++) {
      // Ferde síkokra töredezett kőfelület.
      const facet = noise(Math.floor((x + j * 0.45) / 9), Math.floor((j + (x % 9) * 0.3) / 8), variant + (isLeft ? 0 : 5));
      let color = isLeft ? mix(tones[1], tones[3], 0.25 + facet * 0.55) : mix(tones[0], tones[2], 0.2 + facet * 0.5);
      if (Math.floor(x + j * 0.45) % 9 === 0 && facet > 0.35) color = tones[0];
      if (band && (j + Math.round(Math.sin(x * 0.2) * 1.5)) % 9 < 2) color = mix(color, band, isLeft ? 0.5 : 0.25);
      if (j < 2) color = mix(color, 0xfff2d0, isLeft ? 0.35 : 0.15);
      if (moss && j < 2 + noise(x >> 1, 1, variant) * 5) color = mix(moss, 0x1c2038, isLeft ? 0.05 : 0.25);
      if (j > height - 4) color = mix(color, 0x100c20, 0.4);
      image.set(x, Math.floor(start + j), color);
    }
  }
  if (ore && variant === 1) {
    for (const [x, y] of [[14, 36], [19, 42], [45, 38]]) {
      image.shape([[x, y - 4], [x + 3, y], [x, y + 4], [x - 3, y]], ore);
      image.set(x - 1, y - 1, 0xffffff);
    }
  }
  eachDiamondPixel(0, (x, y) => {
    const grain = noise(x >> 2, y >> 1, variant + 2);
    let color = grain > 0.8 ? mix(top, 0xfff2d0, ore ? 0.07 : 0.18) : grain < 0.2 ? mix(top, 0x1c1638, 0.18) : top;
    if (moss && noise(x >> 3, y >> 2, variant) > 0.55) color = mix(color, moss, 0.75);
    image.set(x, y, color);
  });
  return image;
}

// Csillogás a vízen: négy kocka.
export function drawGlint(frame, color) {
  const image = new Pixels(16, 8);
  const reach = [1, 3, 5, 2][frame];
  image.rect(8 - reach, 3, reach * 2, 1, color);
  if (frame === 2) image.rect(5, 5, 7, 1, color);
  image.set(8, 3, 0xffffff);
  return image;
}
