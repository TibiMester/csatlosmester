import { TILE_H, TILE_W } from '../iso.js';
import { Pixels, mix, noise, shades } from './pixels.js';

// A Hajnalvár és az Árnyvár pixel art csempéi (Phaser nélkül is kipróbálható).

export const VARIANTS = 4; // ennyiféle változat készül egy csempéből

// A két vár színei. top: a falak tetejének két árnyalata és a fugája.
const THEMES = {
  light: { stone: shades(0x8a8ba6), joint: 0x55566f, wall: shades(0x6d6f8c), top: [0x565873, 0x676a88, 0x474962], carpet: shades(0xa8324c), trim: shades(0xe8b14a) },
  brick: { wall: shades(0x967757), top: [0x7a6048, 0x8a6c4e, 0x54402e] }, // a befalazott járat (things.js)
  dark: { stone: shades(0x544d6e), joint: 0x2a2440, wall: shades(0x3c3258), top: [0x2a2342, 0x342b50, 0x1f1934], carpet: shades(0x5a2068), trim: shades(0xa99ad0) },
};
const CARPET = THEMES.light.carpet;
const GOLD = THEMES.light.trim;

// Végigmegy egy rombusz képpontjain. u és v: hol tart a mezőn belül (0..1), az
// oszlopok és a sorok irányában.
export function eachDiamondPixel(offsetY, callback) {
  for (let y = 0; y < TILE_H; y++) {
    for (let x = 0; x < TILE_W; x++) {
      const dx = (x + 0.5 - TILE_W / 2) / TILE_W;
      const dy = (y + 0.5) / TILE_H;
      const u = dy + dx;
      const v = dy - dx;
      if (u >= 0 && u < 1 && v >= 0 && v < 1) callback(x, y + offsetY, u, v);
    }
  }
}

// Kőlapok: mezőnként négy lap, néhol repedéssel vagy mohával.
// shadow: { left, right }: van-e fal a mező felső két élénél.
export function drawFloor(variant, shadow = {}, theme = 'light') {
  const { stone, joint } = THEMES[theme];
  const image = new Pixels(TILE_W, TILE_H);
  eachDiamondPixel(0, (x, y, u, v) => {
    const slab = noise(Math.floor(u * 2), Math.floor(v * 2), variant + 1);
    const edgeU = (u * 2) % 1;
    const edgeV = (v * 2) % 1;
    let color = mix(stone[2], slab > 0.5 ? stone[3] : stone[1], Math.abs(slab - 0.5) * 0.55);
    if (edgeU < 0.07 || edgeV < 0.07) color = joint;
    else if (edgeU < 0.16 || edgeV < 0.16) color = mix(color, stone[3], 0.45);
    else if (noise(x, y, variant) > 0.955) color = mix(color, stone[0], 0.35);
    if (variant === 2 && Math.abs(u - 0.75 - Math.sin(v * 14) * 0.04) < 0.018 && v < 0.5) color = mix(color, joint, 0.75);
    if (variant === 3 && (edgeU < 0.2 || edgeV < 0.2) && noise(x >> 1, y >> 1, 9) > 0.55) color = mix(color, theme === 'dark' ? 0x8a4fd0 : 0x5f8a55, theme === 'dark' ? 0.4 : 0.6);
    image.set(x, y, shade(color, u, v, shadow));
  });
  return image;
}

// A falak tövében sötétebb a padló.
function shade(color, u, v, { left, right }) {
  const near = Math.min(right ? v : 1, left ? u : 1);
  return near < 0.12 ? mix(color, 0x1c1638, 0.5) : near < 0.32 ? mix(color, 0x1c1638, 0.28) : color;
}

// Szőnyeg. edges: melyik oldalán ér véget: { left (u=0), right (v=0), bottomRight (u=1), bottomLeft (v=1) }.
export function drawCarpet(edges, shadow = {}, theme = 'light') {
  const { carpet, trim } = THEMES[theme];
  const image = new Pixels(TILE_W, TILE_H);
  eachDiamondPixel(0, (x, y, u, v) => {
    const ends = [edges.left && u, edges.bottomRight && 1 - u, edges.right && v, edges.bottomLeft && 1 - v].filter((d) => d !== false && d !== undefined);
    const edge = Math.min(1, ...ends);
    let color = (x + y * 2) % 4 === 0 ? mix(carpet[2], carpet[1], 0.5) : carpet[2];
    const fromMiddle = Math.abs(u - 0.5) + Math.abs(v - 0.5);
    if (fromMiddle < 0.2) color = fromMiddle < 0.09 ? trim[3] : carpet[0];
    if (edge < 0.05) color = carpet[0];
    else if (edge < 0.13) color = trim[2];
    else if (edge < 0.18) color = carpet[0];
    image.set(x, y, shade(color, u, v, shadow));
  });
  return image;
}

// Téglafal tömbje: a két látható oldala és a teteje.
export function drawWall(height, variant, theme = 'light') {
  const { wall, top: roof } = THEMES[theme];
  const half = TILE_H / 2;
  const middle = TILE_W / 2;
  const image = new Pixels(TILE_W, TILE_H + height);
  for (let x = 0; x < TILE_W; x++) {
    const isLeft = x < middle;
    const top = isLeft ? half + (x + 0.5) / 2 : half + (TILE_W - x - 0.5) / 2;
    for (let j = 0; j < height; j++) {
      const y = Math.floor(top + j);
      const row = Math.floor(j / 8);
      const along = x + (row % 2) * 8;
      const brick = noise(Math.floor(along / 16), row, variant + (isLeft ? 0 : 7));
      let color = mix(wall[isLeft ? 2 : 1], wall[isLeft ? 3 : 2], brick * 0.4);
      if (j % 8 === 0 || along % 16 === 0) color = mix(wall[0], 0x15102a, isLeft ? 0.15 : 0.45);
      else if (j % 8 === 1) color = mix(color, wall[3], 0.4);
      if (j < 5) color = j === 4 ? 0x2a2440 : wall[isLeft ? 3 : 2]; // párkány
      if (j > height - 5) color = mix(color, 0x15102a, 0.35);
      if (!isLeft) color = mix(color, 0x1c1638, 0.2);
      image.set(x, y, color);
    }
  }
  eachDiamondPixel(0, (x, y, u, v) => {
    const slab = noise(Math.floor(u * 2), Math.floor(v * 2), variant + 20);
    let color = mix(roof[0], roof[1], slab);
    if ((u * 2) % 1 < 0.06 || (v * 2) % 1 < 0.06) color = roof[2];
    image.set(x, y, color);
  });
  return image;
}

// Oszlop. A kép alja a mező alsó csúcsa.
export const PILLAR_HEIGHT = 76;
export function drawPillar() {
  const image = new Pixels(TILE_W, TILE_H + PILLAR_HEIGHT);
  const x = TILE_W / 2;
  const y = image.height - TILE_H / 2;
  const marble = shades(0xc2c4d8);
  const layer = (draw) => {
    const part = new Pixels(image.width, image.height);
    draw(part);
    image.stamp(part, 0x2a2440);
  };
  const disc = (part, top, rx, height, tones) => {
    for (let j = height; j >= 0; j--) part.ball(x, top + j, rx, rx / 2, j === 0 ? [tones[3], tones[3], tones[3], tones[3]] : [tones[1], tones[1], tones[2], tones[2]]);
  };
  layer((p) => disc(p, y - 5, 17, 7, marble));
  layer((p) => {
    for (let i = -10; i <= 10; i++) {
      const groove = Math.abs(i) % 5 === 2;
      const tone = marble[i < -5 ? 3 : i < 3 ? 2 : i < 8 ? 1 : 0];
      const bend = Math.round(Math.sqrt(100 - i * i) / 2.4);
      p.rect(x + i, y - 70 + bend, 1, 64, groove ? mix(tone, 0x2a2440, 0.3) : tone);
    }
  });
  layer((p) => {
    p.rect(x - 10, y - 20, 21, 2, GOLD[2]);
    p.rect(x - 10, y - 20, 21, 1, GOLD[3]);
  });
  layer((p) => disc(p, y - 77, 15, 8, marble));
  return image;
}

// Fali fáklya kockái: a láng mindegyiken más. (8, 27) a tartó alja.
export const TORCH = { width: 17, height: 30, frames: 4 };
export function drawTorch(frame) {
  const image = new Pixels(TORCH.width, TORCH.height);
  const flame = new Pixels(TORCH.width, TORCH.height);
  const tall = [11, 13, 10, 12][frame];
  const lean = [0, 1, 0, -1][frame];
  flame.shape([[4, 15], [3, 11], [8 + lean, 15 - tall], [13, 11], [12, 15], [8, 17]], 0xf0702a);
  flame.shape([[5, 15], [8 + lean, 18 - tall], [11, 15], [8, 17]], 0xffc64a);
  flame.shape([[7, 16], [8, 12], [10, 16]], 0xfff6cf);
  const holder = new Pixels(TORCH.width, TORCH.height);
  holder.rect(4, 17, 9, 3, GOLD[1]);
  holder.rect(4, 17, 9, 1, GOLD[3]);
  holder.rect(7, 20, 3, 8, 0x4a3020);
  image.stamp(holder, 0x1a1226);
  image.stamp(flame, null);
  return image;
}

// Lágy szélű fényfolt: kifelé halványul.
export function drawGlow(radius, color) {
  const image = new Pixels(radius * 2, radius * 2);
  for (let y = 0; y < radius * 2; y++) {
    for (let x = 0; x < radius * 2; x++) {
      const distance = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      if (distance < 1) image.set(x, y, color, 110 * (1 - distance) ** 1.6);
    }
  }
  return image;
}

// Zászló a várfal bal (isLeft) vagy jobb oldalán, a fal síkjában ferdén.
export const BANNER = { width: 16, height: 38 };
export function drawBanner(isLeft) {
  const image = new Pixels(BANNER.width, BANNER.height);
  const layer = new Pixels(BANNER.width, BANNER.height);
  for (let i = 1; i < 15; i++) {
    const slope = Math.floor((isLeft ? i : 15 - i) / 2);
    const length = 22 + Math.round(Math.abs(i - 7.5) * 0.7);
    for (let j = 0; j < length; j++) {
      let color = CARPET[isLeft ? 2 : 1];
      if (i < 3 || i > 12) color = GOLD[isLeft ? 2 : 1];
      if (Math.abs(i - 7.5) + Math.abs(j - 11) * 0.6 < 4) color = GOLD[isLeft ? 3 : 2]; // a Hajnalkő jele
      if (j < 2) color = 0x4a3020;
      layer.set(i, 1 + slope + j, color);
    }
  }
  image.stamp(layer, 0x1a1226);
  return image;
}
