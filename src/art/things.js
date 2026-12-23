import { TILE_H, TILE_W } from '../iso.js';
import { drawWall } from './castle.js';
import { Pixels, noise, shades } from './pixels.js';
import { sprite } from './props.js';

// Tárgyak, amelyekkel a hős csinálhat valamit: ládák, felvehető dolgok, a
// holdlámpások és a holdtűz, a befalazott járat és az Árnyvár ajtajai. A képek
// aljától TILE_H / 2 magasan van a tárgy talpa, mint a props.js-ben.

const WOOD = shades(0x8a5a34);
const GOLD = shades(0xf2b63c);
const STEEL = shades(0x6a7088);
export const MOONFIRE_FRAMES = 4;

export function drawChest() {
  return sprite(48, 48, ({ layer, x, y }) => {
    layer((p) => {
      p.rect(x - 16, y - 13, 33, 16, WOOD[2]);
      p.rect(x + 11, y - 13, 6, 16, WOOD[1]);
      p.rect(x - 16, y - 5, 33, 1, WOOD[0]);
    });
    layer((p) => {
      p.ball(x, y - 13, 17, 11, WOOD);
      p.erase((i, j) => j > y - 13);
      for (const j of [-20, -16]) p.line(x - 14, y + j, x + 14, y + j, WOOD[1]);
    });
    layer((p) => {
      p.rect(x - 17, y - 14, 35, 3, GOLD[2]);
      for (const i of [-13, 10]) {
        p.rect(x + i, y - 21, 4, 24, GOLD[2]);
        p.rect(x + i, y - 21, 1, 24, GOLD[3]);
      }
    }, WOOD[0]);
    layer((p) => {
      p.rect(x - 3, y - 15, 7, 8, GOLD[3]);
      p.rect(x, y - 12, 1, 3, 0x3a2418);
    });
  });
}

// Fakatona. kind: 'toyKnight' (lovon ül), 'toyArcher' vagy 'toyDrummer'.
function drawToy(kind) {
  const coat = shades({ toyKnight: 0x4f7fd0, toyArcher: 0x4f9a48, toyDrummer: 0xd1394f }[kind]);
  const skin = shades(0xe6b27a);
  return sprite(40, 56, ({ image, layer, x, y }) => {
    const seat = kind === 'toyKnight' ? 9 : 0;
    layer((p) => p.ball(x, y, 10, 3, WOOD));
    if (seat) {
      layer((p) => {
        for (const i of [-7, 5]) p.rect(x + i, y - 7, 3, 7, WOOD[1]);
        p.rect(x - 8, y - 13, 16, 7, WOOD[3]);
        p.shape([[x + 5, y - 11], [x + 6, y - 21], [x + 13, y - 18], [x + 12, y - 15], [x + 9, y - 15], [x + 9, y - 8]], WOOD[3]);
      });
    }
    layer((p) => {
      p.rect(x - 4, y - 13 - seat, 9, 12, coat[2]);
      p.rect(x + 2, y - 13 - seat, 3, 12, coat[1]);
      if (!seat) p.rect(x - 4, y - 5, 9, 4, 0xf0e8d8);
    });
    layer((p) => p.ball(x, y - 18 - seat, 5, 5, skin));
    layer((p) => {
      if (kind === 'toyArcher') p.shape([[x - 6, y - 20], [x + 7, y - 20], [x - 1, y - 28]], coat);
      else p.rect(x - 4, y - 28 - seat, 9, 7, kind === 'toyKnight' ? STEEL[3] : 0x2a2436);
    });
    for (const i of [-2, 2]) image.set(x + i, y - 18 - seat, 0x1a1226);
    if (kind === 'toyDrummer') {
      layer((p) => {
        p.rect(x - 5, y - 9, 11, 6, GOLD[2]);
        p.rect(x - 5, y - 10, 11, 2, 0xf6efdc);
      });
    }
    if (kind === 'toyArcher') {
      layer((p) => {
        p.line(x + 6, y - 17, x + 9, y - 11, WOOD[2]);
        p.line(x + 9, y - 11, x + 6, y - 4, WOOD[2]);
      });
    }
    if (seat) layer((p) => p.line(x + 6, y - 14, x + 10, y - 32, STEEL[3]));
  });
}

// Az Álomleves gombái: a színük és a pöttyük a nevük szerint.
const MUSHROOMS = { mushroomBlue: 0x4f8fe0, mushroomWhite: 0xeae6dc, mushroomSpotted: 0xd1394f, mushroomSinging: 0x4f8fe0, mushroomStaring: 0xd1394f };
function drawPickedMushroom(kind) {
  const cap = shades(MUSHROOMS[kind]);
  return sprite(36, 44, ({ image, layer, x, y }) => {
    layer((p) => p.rect(x - 5, y - 13, 11, 14, 0xeadfc4));
    layer((p) => {
      p.ball(x, y - 12, 13, 12, cap);
      p.erase((i, j) => j > y - 11);
    });
    if (MUSHROOMS[kind] === 0xd1394f) for (const [i, j] of [[-8, -16], [-1, -21], [5, -15]]) image.rect(x + i, y + j, 4, 3, 0xfff6e8);
    // Aki bámul, annak tágra nyílt a szeme, aki énekel, annak a szája; a többi alszik.
    for (const i of [-4, 2]) {
      if (kind === 'mushroomStaring') {
        image.rect(x + i, y - 9, 3, 5, 0xffffff);
        image.rect(x + i + 1, y - 8, 1, 3, 0x1a1226);
      } else image.rect(x + i, y - 7, 3, 1, 0x1a1226);
    }
    if (kind === 'mushroomSinging') image.rect(x - 1, y - 4, 3, 3, 0x8a2436);
  });
}

export const drawPickup = (kind) => (kind in MUSHROOMS ? drawPickedMushroom(kind) : drawToy(kind));

// Holdlámpás: kialudva szürke, meggyújtva kéken ragyog.
export function drawMoonLantern(isLit) {
  return sprite(40, 80, ({ layer, x, y }) => {
    layer((p) => p.ball(x, y, 9, 4, STEEL));
    layer((p) => {
      p.rect(x - 2, y - 34, 4, 34, STEEL[2]);
      p.rect(x + 1, y - 34, 1, 34, STEEL[0]);
    });
    layer((p) => {
      p.rect(x - 8, y - 52, 16, 18, isLit ? 0xbfe6ff : 0x3a4058);
      if (isLit) p.ball(x, y - 43, 5, 6, [0xe8f8ff, 0xffffff, 0xffffff, 0xffffff]);
      p.rect(x - 8, y - 52, 1, 18, STEEL[3]);
      p.rect(x - 1, y - 52, 1, 18, isLit ? 0x7fb8e8 : STEEL[0]);
      p.rect(x + 7, y - 52, 1, 18, STEEL[1]);
    });
    layer((p) => p.shape([[x - 11, y - 52], [x, y - 61], [x + 11, y - 52]], STEEL));
    layer((p) => p.rect(x - 9, y - 35, 18, 3, STEEL[2]));
  });
}

// Kék holdláng, frame: 0-3.
export function drawMoonfire(frame) {
  return sprite(28, 48, ({ layer, x, y }) => {
    const sway = [0, 2, 0, -2][frame];
    const tall = [24, 21, 25, 22][frame];
    layer((p) => {
      p.ball(x, y - 6, 8, 7, [0x4f8fe0, 0x5fa4f0, 0x6fb8ff, 0x8fd0ff]);
      p.shape([[x - 8, y - 7], [x + sway, y - tall], [x + 8, y - 7]], 0x6fb8ff);
    }, 0x2f5aa8);
    layer((p) => {
      p.ball(x, y - 5, 5, 5, [0xbfe6ff, 0xd4f0ff, 0xe8f8ff, 0xffffff]);
      p.shape([[x - 4, y - 7], [x + sway / 2, y - tall + 8], [x + 5, y - 7]], 0xd4f0ff);
    }, null);
  });
}

const BLOCK_HEIGHT = 46;

// Befalazott járat: tégla, a résein sötétség.
export function drawBrickWall() {
  const image = drawWall(BLOCK_HEIGHT, 1, 'brick');
  for (const [cx, cy, size] of [[20, 44, 4], [46, 38, 3], [15, 60, 2]]) {
    for (let y = -size; y <= size; y++) for (let x = -size * 1.6; x <= size * 1.6; x++) if (Math.hypot(x / 1.6, y) + noise(x, y, cx) < size) image.set(cx + x, cy + y, 0x0c0907);
  }
  return image;
}

// Zárt ajtó egy mezője: vaspántos fal, a nép színével ragyogó pecséttel.
export function drawDoorBlock(color) {
  const image = drawWall(BLOCK_HEIGHT, 0, 'dark');
  const glow = shades(color);
  const middle = TILE_W / 2;
  for (const isLeft of [true, false]) {
    const tone = (light) => glow[isLeft ? light : light - 1];
    for (let i = 0; i < middle; i++) {
      const x = isLeft ? i : TILE_W - 1 - i;
      const top = Math.floor(TILE_H / 2 + (i + 0.5) / 2);
      for (let j = 6; j < BLOCK_HEIGHT; j++) {
        // Függőleges deszkák, két vaspánttal.
        const isBand = Math.abs(j - 12) < 3 || Math.abs(j - 38) < 3;
        const plank = i % 8 === 0 ? 0x120c22 : [0x2c2148, 0x352858, 0x2f2450][Math.floor(i / 8) % 3];
        image.set(x, top + j, isBand ? (i % 8 === 4 && j % 26 === 12 ? 0xc9c4e0 : 0x6a6088) : isLeft ? plank : plank - 0x080610);
      }
      // Pecsét: gyűrű, a közepén kristály.
      for (let j = 14; j < 37; j++) {
        const from = Math.hypot(i - 15.5, j - 25);
        if (from < 10.5 && from > 8) image.set(x, top + j, tone(2));
        else if (Math.abs(i - 15.5) * 1.4 + Math.abs(j - 25) < 6.5) image.set(x, top + j, tone(i < 15 === isLeft ? 3 : 2));
      }
    }
  }
  return image;
}
