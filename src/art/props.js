import { TILE_H } from '../iso.js';
import { Pixels, mix, noise, shades } from './pixels.js';

// A térképen álló tárgyak: fák, kristályok, sátrak, tüzek, átjárók. A képek
// aljától TILE_H / 2 magasan van a tárgy talpa, vízszintesen középen.

const INK = 0x1a1226;
const STONE = shades(0x8f92ac);

export function sprite(width, height, draw, outline = INK) {
  const image = new Pixels(width, height);
  const layer = (paint, line = outline) => {
    const part = new Pixels(width, height);
    paint(part);
    image.stamp(part, line);
  };
  draw({ image, layer, x: width / 2, y: height - TILE_H / 2 });
  return image;
}

// Lombos fák. variant: 0-2.
const LEAVES = { valley: [0x5fae48, 0x4f9a48, 0x79b84a], forest: [0x2f7a4a, 0x3a7038, 0x2a6a58] };
const SIZE = 0.8; // a lomb mérete: ennél nagyobb fák mögött nem látszana, ki áll ott
export function drawTree(mood, variant) {
  const tones = shades(LEAVES[mood][variant]);
  const tall = mood === 'forest' ? 5 : 0;
  return sprite(68, 88, ({ layer, x, y }) => {
    const bark = shades(mood === 'forest' ? 0x5a4236 : 0x7a5638);
    layer((p) => p.ball(x, y + 1, 20, 7, [0x20301f, 0x20301f, 0x26391f, 0x26391f]), null);
    layer((p) => {
      p.shape([[x - 4, y - 22 - tall], [x + 5, y - 22 - tall], [x + 5, y - 2], [x + 10, y + 4], [x - 9, y + 4], [x - 4, y - 2]], bark);
      p.line(x - 1, y - 20, x, y - 3, bark[0]);
    });
    const crown = [
      [[-14, -34, 15, 13], [14, -34, 15, 13], [0, -30, 17, 13], [-7, -49, 14, 13], [9, -48, 13, 12], [1, -58, 11, 10]],
      [[-12, -32, 16, 12], [13, -33, 14, 12], [-1, -45, 18, 15], [2, -58, 12, 11]],
      [[-15, -36, 13, 12], [0, -33, 18, 14], [16, -38, 12, 12], [-4, -52, 15, 13], [9, -54, 11, 10]],
    ][variant];
    layer((p) => {
      for (const [dx, dy, rx, ry] of crown) p.ball(x + dx * SIZE, y + dy * SIZE - tall, rx * SIZE, ry * SIZE, tones);
      // Levélcsomók: apró világos és sötét foltok.
      for (let j = p.top; j <= p.bottom; j++) {
        for (let i = p.left; i <= p.right; i++) {
          if (!p.has(i, j)) continue;
          const spot = noise(i >> 1, j >> 1, variant + 30);
          if (spot > 0.88) p.set(i, j, tones[3]);
          else if (spot < 0.12) p.set(i, j, tones[1]);
        }
      }
    }, mix(tones[0], INK, 0.5));
  });
}

// Bordák (0), koponya (1) vagy egy magányos csont.
export function drawBones(variant) {
  return sprite(64, 60, ({ layer, x, y }) => {
    const bone = shades(0xeadfc4);
    if (variant > 1) {
      layer((p) => {
        p.line(x - 7, y + 2, x + 7, y - 3, bone[2], 2);
        for (const [dx, dy] of [[-8, 1], [-8, 4], [8, -4], [8, -1]]) p.ball(x + dx, y + dy, 2, 2, bone);
      });
      return;
    }
    if (variant === 0) for (const i of [-8, -2, 4]) layer((p) => {
      p.line(x + i, y + 4, x + i - 3, y - 6, bone[2], 2);
      p.line(x + i - 3, y - 6, x + i + 3, y - 11, bone[3], 2);
    });
    if (variant === 0) {
      layer((p) => p.line(x - 12, y + 4, x + 9, y + 5, bone[1], 2));
      return;
    }
    layer((p) => {
      p.ball(x + 13, y - 3, 8, 7, bone);
      p.rect(x + 9, y + 2, 9, 4, bone[2]);
    });
    layer((p) => {
      p.rect(x + 10, y - 4, 3, 4, INK);
      p.rect(x + 16, y - 4, 3, 4, INK);
      p.rect(x + 12, y + 4, 1, 2, INK);
      p.rect(x + 15, y + 4, 1, 2, INK);
    }, null);
  });
}

export function drawCrystal() {
  return sprite(64, 84, ({ layer, x, y }) => {
    const tones = [0x2f8a9a, 0x4fbccc, 0x7fe0e8, 0xd8fbff];
    const spike = (dx, tall, wide, tilt) => layer((p) => {
      p.shape([[x + dx - wide, y + 3], [x + dx - wide + tilt, y - tall + 8], [x + dx + tilt, y - tall], [x + dx + wide + tilt, y - tall + 8], [x + dx + wide, y + 3]], tones);
      p.line(x + dx + tilt, y - tall + 3, x + dx, y + 1, 0xffffff);
    }, 0x174a5c);
    layer((p) => p.ball(x, y + 3, 20, 7, shades(0x5a4c42)));
    spike(-12, 26, 5, -5);
    spike(12, 22, 5, 5);
    spike(0, 48, 7, 0);
    spike(7, 32, 4, 2);
  });
}

export function drawMushroom() {
  return sprite(64, 72, ({ layer, x, y }) => {
    const cap = [0x2f6aa8, 0x4fa6d8, 0x7fd8ff, 0xd8f6ff];
    const grow = (dx, dy, tall, wide) => {
      layer((p) => p.shape([[x + dx - 3, y + dy - tall], [x + dx + 3, y + dy - tall], [x + dx + 4, y + dy], [x + dx - 4, y + dy]], shades(0xcfd6ee)));
      layer((p) => {
        p.ball(x + dx, y + dy - tall, wide, wide * 0.75, cap);
        p.erase((i, j) => j > y + dy - tall + 2);
        p.ball(x + dx - wide * 0.4, y + dy - tall - wide * 0.3, 2.4, 2, [0xeafcff, 0xeafcff, 0xeafcff, 0xffffff]);
        p.ball(x + dx + wide * 0.45, y + dy - tall - wide * 0.15, 1.8, 1.6, [0xeafcff, 0xeafcff, 0xeafcff, 0xffffff]);
      }, 0x1c3a68);
    };
    grow(12, 0, 9, 8);
    grow(-3, 4, 24, 16);
    grow(-17, 4, 7, 6);
  });
}

export function drawTent() {
  return sprite(88, 92, ({ layer, x, y }) => {
    const hide = shades(0xa8482f);
    const pole = shades(0x7a5638);
    for (const [from, to] of [[-10, 8], [10, -8], [0, 1]]) layer((p) => p.line(x + from * 0.3, y - 50, x + to, y - 68, pole[2], 2));
    layer((p) => p.shape([[x, y - 56], [x + 34, y - 2], [x + 22, y + 9], [x, y + 13], [x - 22, y + 9], [x - 34, y - 2]], hide));
    layer((p) => {
      // Cikcakkos törzsi minta.
      for (let i = -25; i <= 25; i++) {
        const zig = Math.abs(((i + 40) % 10) - 5);
        p.rect(x + i, y - 16 + zig + Math.round(Math.abs(i) * 0.05), 1, 3, 0xf0d9a8);
      }
    }, null);
    layer((p) => p.shape([[x - 1, y - 28], [x + 10, y + 11], [x - 12, y + 11]], [0x1c0d0a, 0x2b120d, 0x2b120d, 0x3a1a12]), hide[0]);
    for (const side of [-1, 1]) layer((p) => p.shape([[x + side * 30, y + 2], [x + side * 40, y - 12], [x + side * 34, y + 4]], 0xeadfc4));
  });
}

// Lángok kockái. tones: külső, középső, belső szín.
export const FIRE_FRAMES = 4;
function flame(p, x, y, size, frame, [outer, middle, inner]) {
  const lean = [0, 2, -1, 1][frame];
  const tall = size * [1, 1.15, 0.92, 1.08][frame];
  p.shape([[x - size * 0.42, y], [x - size * 0.5, y - tall * 0.4], [x - size * 0.2, y - tall * 0.6], [x + lean, y - tall], [x + size * 0.25, y - tall * 0.55], [x + size * 0.5, y - tall * 0.35], [x + size * 0.42, y]], outer);
  p.shape([[x - size * 0.28, y], [x - size * 0.2, y - tall * 0.4], [x + lean * 0.7, y - tall * 0.7], [x + size * 0.28, y]], middle);
  p.shape([[x - size * 0.14, y], [x + lean * 0.4, y - tall * 0.38], [x + size * 0.16, y]], inner);
}

export function drawCampfire(frame) {
  return sprite(64, 72, ({ layer, x, y }) => {
    for (const [dx, dy] of [[-15, 1], [-9, 6], [0, 8], [9, 6], [15, 1], [-9, -4], [9, -4]]) layer((p) => p.ball(x + dx, y + dy, 5, 4, STONE));
    layer((p) => p.line(x - 11, y + 3, x + 10, y - 3, 0x7a5638, 4));
    layer((p) => p.line(x - 10, y - 3, x + 11, y + 3, 0x8f6844, 4));
    layer((p) => flame(p, x, y + 1, 26, frame, [0xf0602a, 0xffb43c, 0xfff2b0]), null);
  });
}

export function drawBrazier(frame) {
  return sprite(64, 84, ({ layer, x, y }) => {
    const iron = shades(0x3a3052);
    layer((p) => {
      p.shape([[x - 9, y + 4], [x + 9, y + 4], [x + 4, y - 2], [x - 4, y - 2]], iron);
      p.rect(x - 3, y - 20, 6, 20, iron[2]);
      p.rect(x - 3, y - 20, 2, 20, iron[3]);
    });
    layer((p) => {
      p.ball(x, y - 22, 13, 7, iron);
      p.erase((i, j) => j < y - 24);
      p.rect(x - 13, y - 25, 27, 2, iron[3]);
    });
    layer((p) => flame(p, x, y - 25, 24, frame, [0x8a35e0, 0xc77dff, 0xf6e6ff]), null);
  });
}

// Kőívben örvénylő portál a megadott színben.
export const PORTAL_FRAMES = 4;
export function drawPortalArch(frame, color) {
  const tones = shades(color);
  return sprite(68, 96, ({ image, layer, x, y }) => {
    const cy = y - 34;
    layer((p) => {
      p.ball(x, cy, 26, 38, STONE);
      p.rect(x - 28, y - 4, 57, 9, STONE[1]);
      p.rect(x - 28, y - 4, 57, 2, STONE[3]);
      // Az ív köveinek fugái.
      for (let i = 0; i < 14; i++) {
        const angle = (i / 14) * Math.PI * 2;
        p.line(x + Math.cos(angle) * 19, cy + Math.sin(angle) * 30, x + Math.cos(angle) * 27, cy + Math.sin(angle) * 39, 0x4a4a64);
      }
      p.erase((i, j) => j > y + 5);
    });
    const turn = (frame / PORTAL_FRAMES) * Math.PI * 2;
    for (let j = -31; j <= 31; j++) {
      for (let i = -19; i <= 19; i++) {
        const distance = Math.hypot(i / 19, j / 31);
        if (distance > 1) continue;
        const swirl = Math.sin(Math.atan2(j / 31, i / 19) * 3 + distance * 9 - turn);
        const bright = swirl * 0.5 + (1 - distance) * 0.9;
        image.set(x + i, cy + j, distance > 0.93 ? tones[0] : bright > 0.95 ? 0xffffff : bright > 0.55 ? tones[3] : bright > 0.05 ? tones[2] : tones[1]);
      }
    }
    layer((p) => p.shape([[x, cy - 44], [x + 5, cy - 37], [x, cy - 30], [x - 5, cy - 37]], tones));
  });
}

// Kapu: fa, nyitott árny (kavargó sötétség), vagy lepecsételt.
export function drawGate(style) {
  return sprite(68, 96, ({ layer, x, y }) => {
    const wall = shades(style === 'wood' ? 0x8f92ac : 0x463a66);
    layer((p) => {
      p.ball(x, y - 46, 26, 24, wall);
      p.rect(x - 26, y - 46, 53, 50, wall[2]);
      p.rect(x - 26, y - 46, 5, 50, wall[3]);
      p.rect(x + 21, y - 46, 6, 50, wall[1]);
      for (let j = 0; j < 6; j++) {
        p.rect(x - 26, y - 44 + j * 9, 8, 1, wall[0]);
        p.rect(x + 18, y - 40 + j * 8, 9, 1, wall[0]);
      }
    });
    const arch = (p, tones, inset) => {
      p.ball(x, y - 42, 18 - inset, 18 - inset, tones);
      p.shape([[x - 18 + inset, y - 42], [x + 19 - inset, y - 42], [x + 19 - inset, y + 4], [x - 18 + inset, y + 4]], tones);
    };
    if (style === 'wood') {
      const wood = shades(0x8a5a34);
      layer((p) => {
        arch(p, [wood[2], wood[2], wood[2], wood[2]], 0);
        for (const i of [-12, -6, 0, 6, 12]) p.line(x + i, y - 58, x + i, y + 3, wood[1]);
        p.erase((i, j) => Math.hypot(i - x, Math.min(0, j - y + 42)) > 18);
        for (const j of [-36, -8]) {
          p.rect(x - 18, y + j, 37, 4, 0x4a4e5e);
          for (const i of [-14, -4, 6, 15]) p.set(x + i, y + j + 1, 0xc9cede);
        }
        p.ball(x + 11, y - 20, 2.6, 2.6, shades(0xf2b63c));
      });
      return;
    }
    layer((p) => arch(p, [0x0c0716, 0x0c0716, 0x120a1f, 0x120a1f], 0), wall[0]);
    if (style === 'dark') {
      layer((p) => {
        for (let j = -54; j < 3; j++) {
          for (let i = -15; i <= 15; i++) {
            const mist = Math.sin(i * 0.35 + j * 0.16) + Math.sin(j * 0.3 - i * 0.12);
            if (mist > 0.9 && Math.hypot(i, Math.min(0, j + 42)) < 16) p.set(x + i, y + j, mist > 1.5 ? 0xc77dff : 0x6a2fa0);
          }
        }
      }, null);
      return;
    }
    // Lezárva: láncok és egy vörös szem.
    layer((p) => {
      for (let i = -15; i <= 15; i += 3) {
        p.rect(x + i, y - 34 + i, 2, 2, 0x9a94b8);
        p.rect(x + i, y - 34 - i, 2, 2, 0x9a94b8);
      }
    }, 0x2a2440);
    layer((p) => {
      p.ball(x, y - 34, 9, 6, [0xa81830, 0xd82440, 0xff3d5e, 0xff8a9a]);
      p.rect(x - 1, y - 39, 3, 11, INK);
    });
  });
}

// Alagút: kővel szegett lyuk, létrával.
export function drawTunnel() {
  return sprite(68, 44, ({ layer, x, y }) => {
    layer((p) => {
      p.ball(x, y, 29, 14, STONE);
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        p.line(x + Math.cos(angle) * 20, y + Math.sin(angle) * 9, x + Math.cos(angle) * 30, y + Math.sin(angle) * 15, STONE[0]);
      }
    });
    layer((p) => p.ball(x, y + 1, 21, 9, [0x050408, 0x050408, 0x0c0a12, 0x17131f]), STONE[0]);
    layer((p) => {
      for (const i of [-6, 5]) p.line(x + i, y - 11, x + i, y + 5, 0x9a7048, 2);
      for (const j of [-8, -3, 2]) p.rect(x - 5, y + j, 11, 2, 0xb98a58);
    });
  });
}

// Virágfolt az erdőben, a talajra fektetve.
export function drawFlowers(variant) {
  return sprite(64, 40, ({ layer, x, y }) => {
    const colors = [[0xffd9ec, 0xffe066, 0xc4b1ff], [0xff9fb8, 0xffffff, 0xffe066], [0x9fc8ff, 0xffffff, 0xc4b1ff]][variant];
    for (const [dx, dy, n] of [[-13, 1, 0], [-4, -5, 1], [6, 3, 2], [14, -3, 0], [-5, 6, 1]]) {
      layer((p) => p.line(x + dx, y + dy, x + dx, y + dy - 6, 0x4f9a48), null);
      layer((p) => {
        p.ball(x + dx, y + dy - 8, 3, 3, shades(colors[n]));
        p.set(x + dx, y + dy - 8, 0xf2a63c);
      }, mix(colors[n], INK, 0.65));
    }
  });
}
