import { BIG, SMALL } from './monsters.js';
import { mix, noise, shades } from './pixels.js';

// A történet különleges lényei: beszélő fák, Tüsi, Makk Marci, és ami nem lény,
// de meg tud szólalni. Ugyanúgy rajzolódnak, mint az árnyak (monsters.js).
export const BEINGS = {
  osfa: { frame: BIG, height: 94, shadow: 64, draw: (body) => drawFaceTree(body, { size: 1.2, bark: 0x6b4a30, leaf: 0x7fa650, beard: true }) },
  treeStorm: { frame: BIG, height: 86, shadow: 50, draw: (body) => drawFaceTree(body, { size: 1.1, bark: 0x3a302c, leaf: 0x5f9a4a, scar: true }) },
  treeOwls: { frame: BIG, height: 86, shadow: 50, draw: (body) => drawFaceTree(body, { size: 1.1, bark: 0x7a5a3c, leaf: 0x4f8f7a, bare: true }) },
  treeYes: { frame: BIG, height: 86, shadow: 50, draw: (body) => drawFaceTree(body, { size: 1.1, bark: 0x7a5a3c, leaf: 0xe89ac0 }) },
  marciTree: { frame: BIG, height: 48, shadow: 28, draw: (body) => drawFaceTree(body, { size: 0.6, bark: 0x8a6a45, leaf: 0x8fcf5a }) },
  marci: { frame: SMALL, height: 28, shadow: 18, draw: drawAcorn },
  tusi: { frame: SMALL, height: 24, shadow: 28, draw: drawHedgehog },
  letter: { frame: SMALL, height: 44, shadow: 26, draw: drawLetter },
  crack: { frame: SMALL, height: 48, shadow: 30, draw: drawCrack },
};

const INK = 0x1a1226;

// Beszélő fa. size: méret, scar: villámcsapta, bare: üres ágak, beard: mohaszakáll.
function drawFaceTree({ image, layer, x, ground, dip }, { size, bark, leaf, scar, bare, beard }) {
  const wood = shades(bark);
  const leaves = shades(leaf);
  const at = (dx, dy) => [x + dx * size, ground + dy * size];
  layer((p) => p.shape([at(-9, -34), at(9, -34), at(9, -8), at(19, 1), at(8, 0), at(1, 4), at(-7, 0), at(-18, 1), at(-9, -8)], wood));
  if (bare) {
    for (const [a, b, c, d] of [[-5, -32, -22, -52], [4, -32, 21, -54], [0, -32, 2, -62], [-14, -43, -26, -44], [13, -44, 26, -44]]) {
      layer((p) => p.line(...at(a, b), ...at(c, d), wood[2], Math.round(4 * size)));
    }
  }
  const crown = bare ? [[-24, -52, 7, 5], [23, -55, 7, 5], [3, -64, 7, 5]] : [[-17, -42, 14, 11], [17, -42, 14, 11], [0, -40, 16, 11], [-9, -56, 15, 12], [10, -57, 14, 12], [0, -64, 12, 10]];
  layer((p) => {
    for (const [dx, dy, rx, ry] of crown) {
      if (scar && dx > 8) continue; // a villám a fél koronáját elvitte
      const [cx, cy] = at(dx, dy);
      p.ball(cx, cy + dip, rx * size, ry * size, leaves);
    }
    for (let j = p.top; j <= p.bottom; j++) {
      for (let i = p.left; i <= p.right; i++) {
        if (!p.has(i, j)) continue;
        const spot = noise(i >> 1, (j - dip) >> 1, 40);
        if (spot > 0.88) p.set(i, j, leaves[3]);
        else if (spot < 0.12) p.set(i, j, leaves[1]);
      }
    }
  }, mix(leaves[0], INK, 0.5));
  if (scar) {
    layer((p) => p.line(...at(8, -34), ...at(19, -54), 0x241c1a, 4));
    layer((p) => p.shape([at(5, -34), at(9, -26), at(5, -24), at(8, -14), at(2, -25), at(5, -27)], 0xffc64a), 0x8a3a1c);
  }
  // Arc a törzsön.
  for (const side of [-1, 1]) {
    const [ex, ey] = at(side * 4.5, -23);
    const wide = Math.max(2, Math.round(3 * size));
    image.rect(ex - wide / 2, ey, wide, wide + 1, 0xfff6dc);
    image.rect(ex - wide / 2 + 1, ey + 1, Math.max(1, wide - 1), wide, INK);
    image.line(ex - wide / 2 - 1, ey - 2, ex + wide / 2, ey - 2, wood[0]);
  }
  const [mx, my] = at(0, -14);
  layer((p) => p.ball(mx, my - 3 * size, 2 * size, 2.4 * size, wood), wood[0]);
  image.rect(mx - 3 * size, my + 1, 6 * size, 2, INK);
  if (beard) layer((p) => p.shape([at(-7, -11), at(8, -11), at(5, -3), at(1, 3), at(-4, -3)], shades(0x8fae5a)));
  if (bare) {
    // Odú, benne bagolyszempár.
    const [ox, oy] = at(0, -38);
    layer((p) => p.ball(ox, oy, 5.5, 5.5, [INK, INK, INK, INK]), wood[0]);
    for (const side of [-1, 1]) image.rect(ox + side * 2 - 0.5, oy - 1, 2, 2, 0xffe066);
  }
}

function drawAcorn({ image, layer, x, ground, dip, lift }) {
  const nut = shades(0xc98f4a);
  const cap = shades(0x7a5030);
  const y = ground - 11 + dip;
  for (const side of [-1, 1]) layer((p) => p.ball(x + side * 4, ground - 1 - (lift === side ? 2 : 0), 3, 2, cap));
  for (const side of [-1, 1]) layer((p) => p.line(x + side * 8, y + 1, x + side * 12, y + 5 - (side > 0 ? 8 : 0), nut[1], 2));
  layer((p) => {
    p.ball(x, y, 9, 9, nut);
    p.shape([[x - 4, y + 7], [x + 4, y + 7], [x, y + 11]], nut[1]);
  });
  layer((p) => {
    p.ball(x, y - 6, 11, 6.5, cap);
    p.erase((i, j) => j > y - 4);
    for (let i = -8; i <= 8; i += 4) for (const j of [-10, -7]) p.set(x + i + (j === -7 ? 2 : 0), y + j, cap[3]);
  });
  layer((p) => p.rect(x, y - 16, 2, 4, cap[2]));
  for (const ex of [x - 3, x + 4]) {
    image.rect(ex, y - 2, 2, 4, 0x241a30);
    image.set(ex, y - 2, 0xffffff);
  }
  image.rect(x, y + 4, 4, 1, nut[0]);
}

function drawHedgehog({ image, layer, x, ground, dip, lift }) {
  const spikes = shades(0x7a5c44);
  const face = shades(0xe0b68a);
  const y = ground - 9 + dip;
  for (const dx of [-8, -1, 8]) layer((p) => p.ball(x + dx + lift, ground - 1, 2.6, 2, face));
  layer((p) => {
    for (let i = 0; i < 13; i++) {
      const angle = Math.PI * (0.98 + (i / 12) * 0.95);
      const [cx, cy] = [x - 2 + Math.cos(angle) * 12, y + 2 + Math.sin(angle) * 10];
      p.shape([[cx - 3, cy + 2], [x - 2 + Math.cos(angle) * 17, y + 2 + Math.sin(angle) * 15], [cx + 3, cy + 2]], spikes[i % 2 ? 3 : 2]);
    }
    p.ball(x - 2, y, 13, 10, spikes);
    for (let i = -10; i <= 6; i += 4) for (const j of [-5, -1, 3]) p.line(x + i, y + j, x + i - 1, y + j - 2, spikes[3]);
  });
  layer((p) => {
    p.ball(x + 11, y + 3, 7, 6, face);
    p.shape([[x + 14, y + 1], [x + 21, y + 4], [x + 14, y + 7]], face);
  });
  image.rect(x + 19, y + 3, 3, 3, INK);
  image.rect(x + 12, y + 1, 2, 3, INK);
  image.set(x + 12, y + 1, 0xffffff);
  layer((p) => p.ball(x + 6, y - 3, 2.6, 2.6, face));
}

// Lepecsételt levél, ha maga a levél szólal meg.
function drawLetter({ layer, x, ground, dip }) {
  const paper = shades(0xf0e4c4);
  const y = ground - 24 + dip;
  layer((p) => {
    p.rect(x - 17, y - 12, 35, 25, paper[2]);
    p.rect(x - 17, y - 12, 35, 2, paper[3]);
    p.rect(x - 17, y + 10, 35, 3, paper[1]);
  });
  layer((p) => p.shape([[x - 17, y - 12], [x + 18, y - 12], [x, y + 4]], paper), paper[0]);
  layer((p) => {
    p.ball(x, y + 2, 5, 5, shades(0x6a3fa0));
    p.rect(x - 1, y, 2, 4, 0xe9c8ff);
  });
}

// Repedt fal, a résben szemek.
function drawCrack({ image, layer, x, ground, dip }) {
  const brick = [0x967757, 0xa98a68, 0x8a6c4e];
  layer((p) => {
    p.rect(x - 16, ground - 46, 33, 47, 0x4a3c30);
    for (let row = 0; row < 6; row++) {
      for (let i = -1; i < 4; i++) {
        const left = x - 15 + i * 15 + (row % 2) * 7;
        for (let bx = Math.max(left, x - 15); bx < Math.min(left + 13, x + 16); bx++) p.rect(bx, ground - 45 + row * 8, 1, 6, brick[(row + i + 3) % 3]);
      }
    }
  });
  layer((p) => p.shape([[x - 12, ground - 30], [x - 3, ground - 36], [x + 12, ground - 32], [x + 14, ground - 22], [x + 2, ground - 17], [x - 11, ground - 21]], 0x0c0907), 0x4a3c30);
  for (const ex of [x - 4, x + 5]) image.rect(ex, ground - 28, 3, dip ? 1 : 4, 0xfff2c0);
}
