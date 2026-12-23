import { Pixels, shades } from './pixels.js';

// A tárgyak, az italok és az arany kis képei a hátizsákhoz és a boltokhoz. Új
// tárgyhoz ide is kell egy rajz, ugyanazzal az azonosítóval, mint az items.js-ben.

export const ICON_SIZE = 26;
const INK = 0x1a1226;
const WOOD = shades(0x8a5a34);
const STEEL = shades(0xaab4c8);
const GOLD = shades(0xf2b63c);
const BONE = shades(0xeadfc4);
const RED = shades(0xd1394f);
const GREEN = shades(0x5fae48);
const PURPLE = shades(0x7a4fc0);
const BLUE = shades(0x4f8fd8);
const MIST = shades(0xb4c4dc);
const WHITE = 0xffffff;

// Üveg egy itallal.
const bottle = (color) => (layer) => {
  const drink = shades(color);
  layer((p) => {
    p.rect(11, 5, 5, 6, 0xdce8f4);
    p.ball(13, 16, 8, 7.5, [0xa8bcd4, 0xc4d4e8, 0xdce8f4, WHITE]);
  });
  layer((p) => {
    p.ball(13, 16, 6.4, 6, drink);
    p.erase((x, y) => y < 14);
    p.rect(8, 14, 11, 1, drink[3]);
  }, null);
  layer((p) => p.rect(11, 2, 5, 3, WOOD[3]));
  layer((p) => p.rect(9, 12, 2, 4, WHITE), null);
};

// Egyetlen kard vagy tőr a két pont között, a markolat az elsőnél van.
const sword = (layer, x0, y0, x1, y1, blade, grip) => {
  const [dx, dy] = [Math.sign(x1 - x0), Math.sign(y1 - y0)];
  layer((p) => {
    p.line(x0 + dx * 5, y0 + dy * 5, x1, y1, blade[2], 3);
    p.line(x0 + dx * 5, y0 + dy * 5, x1, y1, blade[3], 1);
  });
  layer((p) => p.line(x0, y0, x0 + dx * 4, y0 + dy * 4, grip[2], 2));
  layer((p) => p.line(x0 + dx * 2 - 3 * dy * dx, y0 + dy * 5 + 1, x0 + dx * 6, y0 + dy * 2 - 1, GOLD[2], 2));
};

const leaf = (p, x, y, dx, dy, tones) => {
  p.shape([[x, y], [x + dx * 0.5 - dy * 0.35, y + dy * 0.5 + dx * 0.35], [x + dx, y + dy], [x + dx * 0.5 + dy * 0.35, y + dy * 0.5 - dx * 0.35]], tones);
  p.line(x, y, x + dx * 0.8, y + dy * 0.8, tones[0]);
};

const string = (layer, color = 0xb08a5a) => layer((p) => {
  p.line(6, 2, 12, 9, color);
  p.line(20, 2, 14, 9, color);
});

const ICONS = {
  coin: (layer) => {
    layer((p) => p.ball(13, 13, 10, 10, GOLD));
    layer((p) => p.ball(13, 13, 6.5, 6.5, [GOLD[1], GOLD[2], GOLD[2], GOLD[3]]), GOLD[1]);
    layer((p) => p.rect(12, 9, 3, 9, GOLD[1]), null);
  },
  // Felszerelések.
  oakArmor: (layer) => {
    layer((p) => p.shape([[4, 5], [9, 3], [17, 3], [22, 5], [21, 12], [19, 23], [7, 23], [5, 12]], WOOD));
    layer((p) => {
      p.ball(13, 2, 4, 4, [INK, INK, INK, INK]);
      for (const x of [9, 13, 17]) p.line(x, 7, x, 22, WOOD[0]);
      p.rect(6, 17, 14, 2, GOLD[2]);
    }, null);
    layer((p) => leaf(p, 10, 14, 7, -6, GREEN));
  },
  mossShield: (layer) => {
    layer((p) => p.shape([[3, 4], [23, 4], [22, 14], [13, 24], [4, 14]], WOOD));
    layer((p) => {
      p.ball(9, 8, 5, 3.5, GREEN);
      p.ball(17, 14, 4, 3, GREEN);
      p.ball(12, 19, 2.5, 2, GREEN);
    }, null);
    layer((p) => p.ball(14, 11, 2.6, 2.6, STEEL));
  },
  chainMail: (layer) => {
    layer((p) => p.shape([[2, 7], [8, 3], [18, 3], [24, 7], [22, 13], [19, 12], [19, 23], [7, 23], [7, 12], [4, 13]], STEEL));
    layer((p) => {
      for (let y = 6; y < 23; y += 3) for (let x = 7 + (y % 2) * 2; x < 20; x += 4) p.rect(x, y, 2, 1, STEEL[0]);
      p.ball(13, 2, 4, 3.5, [INK, INK, INK, INK]);
    }, null);
    layer((p) => p.rect(7, 16, 13, 2, WOOD[2]), null);
  },
  mistCloak: (layer) => {
    layer((p) => p.shape([[9, 6], [17, 6], [23, 23], [17, 21], [13, 24], [9, 21], [3, 23]], MIST));
    layer((p) => {
      p.ball(13, 7, 6, 5.5, MIST);
      p.ball(13, 8, 3.5, 3.5, [INK, INK, INK, INK]);
    });
    layer((p) => p.ball(13, 13, 1.8, 1.8, GOLD));
  },
  longSpear: (layer) => {
    layer((p) => p.line(3, 22, 18, 7, WOOD[2], 2));
    layer((p) => p.shape([[24, 1], [22, 10], [18, 9], [16, 4]], STEEL));
    layer((p) => p.line(14, 8, 17, 11, RED[2], 2));
  },
  shadowBlade: (layer) => sword(layer, 4, 21, 21, 4, shades(0x9b5de5), shades(0x3a2a50)),
  warDrum: (layer) => {
    layer((p) => {
      p.rect(4, 8, 19, 12, RED[2]);
      p.ball(13, 20, 9.5, 4, RED);
      p.rect(19, 8, 4, 12, RED[1]);
      for (const x of [4, 10, 16]) {
        p.line(x, 9, x + 3, 21, GOLD[2]);
        p.line(x + 6, 9, x + 3, 21, GOLD[2]);
      }
    });
    layer((p) => {
      p.ball(13, 8, 10, 4.5, BONE);
      p.line(12, 5, 15, 11, BONE[0]);
    });
  },
  tribeBanner: (layer) => {
    layer((p) => p.rect(4, 1, 2, 24, WOOD[2]));
    layer((p) => p.shape([[6, 3], [23, 3], [19, 9], [23, 16], [6, 16]], RED));
    layer((p) => {
      p.ball(12, 9, 4, 3.5, BONE);
      p.rect(10, 8, 2, 2, INK);
      p.rect(13, 8, 2, 2, INK);
      p.rect(10, 12, 4, 2, BONE[1]);
    }, null);
  },
  samuPickaxe: (layer) => {
    layer((p) => p.line(5, 22, 16, 8, WOOD[2], 3));
    layer((p) => p.shape([[4, 6], [14, 2], [22, 8], [24, 19], [18, 11], [13, 6]], STEEL));
  },
  oldBark: (layer) => {
    layer((p) => p.shape([[6, 2], [18, 3], [21, 12], [18, 24], [7, 23], [4, 13]], WOOD));
    layer((p) => {
      for (const x of [8, 12, 16]) p.line(x, 5, x + 1, 21, WOOD[0]);
      p.ball(13, 13, 3, 4, [WOOD[0], WOOD[0], WOOD[1], WOOD[1]]);
    }, null);
    layer((p) => leaf(p, 17, 7, 6, -5, GREEN));
  },
  travelBoots: (layer) => {
    const boot = shades(0xa8642f);
    layer((p) => p.shape([[6, 3], [15, 3], [15, 13], [23, 16], [23, 21], [6, 21]], boot));
    layer((p) => p.rect(5, 21, 19, 2, 0x4a2c1a));
    layer((p) => {
      p.rect(6, 3, 9, 3, BONE[2]);
      for (const y of [8, 11, 14]) p.rect(12, y, 4, 1, BONE[3]);
    }, null);
  },
  twinBlades: (layer) => {
    sword(layer, 21, 22, 5, 4, STEEL, WOOD);
    sword(layer, 4, 22, 20, 4, STEEL, WOOD);
  },
  ironFist: (layer) => {
    layer((p) => p.rect(7, 16, 12, 7, STEEL[1]));
    layer((p) => p.ball(13, 10, 9, 8, STEEL));
    layer((p) => {
      for (const x of [9, 13, 17]) p.line(x, 4, x, 10, STEEL[0]);
      p.rect(7, 18, 12, 2, GOLD[2]);
    }, null);
    layer((p) => p.ball(6, 13, 3.5, 3, STEEL));
  },
  gearArmor: (layer) => {
    const brass = shades(0xc98f3a);
    layer((p) => {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        p.ball(13 + Math.cos(angle) * 9, 13 + Math.sin(angle) * 9, 2.6, 2.6, brass);
      }
      p.ball(13, 13, 8.5, 8.5, brass);
    });
    layer((p) => p.ball(13, 13, 4, 4, STEEL));
    layer((p) => p.rect(12, 12, 2, 2, INK), null);
  },
  rootStaff: (layer) => {
    layer((p) => {
      p.line(6, 23, 12, 12, WOOD[2], 3);
      p.line(12, 12, 10, 5, WOOD[2], 3);
      p.line(12, 11, 18, 7, WOOD[2], 2);
    });
    layer((p) => p.ball(14, 5, 3.6, 3.6, [0x3f9a4a, 0x6fd060, 0xa8f080, WHITE]));
    layer((p) => leaf(p, 12, 15, 9, 1, GREEN));
  },
  // Talizmánok.
  whiteFeather: (layer) => {
    layer((p) => p.shape([[5, 22], [6, 13], [13, 4], [22, 2], [21, 11], [13, 19]], shades(0xf0f2fa)));
    layer((p) => {
      p.line(3, 24, 19, 5, 0x9aa6c0);
      p.line(10, 9, 11, 14, 0xb8c2d8);
      p.line(15, 17, 14, 12, 0xb8c2d8);
    }, null);
  },
  morningDew: (layer) => {
    layer((p) => {
      p.ball(13, 16, 7.5, 7.5, BLUE);
      p.shape([[13, 2], [19, 12], [7, 12]], BLUE);
    });
    layer((p) => {
      p.rect(9, 14, 2, 5, WHITE);
      p.rect(11, 20, 3, 1, 0xffe9a8);
    }, null);
  },
  moonstone: (layer) => layer((p) => {
    p.ball(13, 13, 10, 10, [0xc9b45a, 0xe8d88a, 0xfff0b0, WHITE]);
    p.erase((x, y) => Math.hypot(x - 18, y - 10) < 8);
  }),
  echoBell: (layer) => {
    layer((p) => p.ball(13, 21, 2.6, 2.6, GOLD));
    layer((p) => {
      p.ball(13, 10, 6, 7, GOLD);
      p.shape([[7, 10], [19, 10], [22, 20], [4, 20]], GOLD);
    });
    layer((p) => p.rect(5, 17, 16, 1, GOLD[0]), null);
    layer((p) => p.rect(12, 1, 3, 2, WOOD[2]));
  },
  bloodstone: (layer) => {
    layer((p) => p.shape([[13, 2], [22, 10], [13, 24], [4, 10]], RED));
    layer((p) => {
      p.line(4, 10, 22, 10, RED[0]);
      p.line(9, 10, 13, 22, RED[1]);
      p.line(17, 10, 13, 22, RED[1]);
      p.rect(9, 6, 3, 2, WHITE);
    }, null);
  },
  batFang: (layer) => {
    string(layer);
    layer((p) => p.shape([[9, 9], [18, 9], [17, 16], [13, 24], [10, 17]], BONE));
    layer((p) => p.rect(8, 8, 11, 3, PURPLE[2]));
  },
  thornMedal: (layer) => {
    string(layer);
    layer((p) => {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const [x, y] = [13 + Math.cos(angle) * 5, 16 + Math.sin(angle) * 5];
        p.shape([[x - 2, y + 1], [13 + Math.cos(angle) * 10, 16 + Math.sin(angle) * 9], [x + 2, y - 1]], GREEN[1]);
      }
      p.ball(13, 16, 6, 6, GREEN);
    });
    layer((p) => p.ball(13, 16, 3.2, 3.2, RED));
  },
  boneAmulet: (layer) => {
    string(layer);
    layer((p) => {
      p.line(7, 19, 17, 11, BONE[2], 3);
      for (const [x, y] of [[6, 18], [9, 22], [17, 9], [20, 13]]) p.ball(x, y, 2.6, 2.6, BONE);
    });
  },
  luckyHorse: (layer) => {
    layer((p) => {
      p.shape([[9, 5], [15, 2], [17, 7], [23, 11], [22, 15], [16, 14], [17, 24], [6, 24], [5, 12]], shades(0xc98f4a));
    });
    layer((p) => p.line(9, 5, 5, 19, WOOD[0], 3), null);
    layer((p) => p.rect(15, 8, 2, 2, INK), null);
  },
  minersLamp: (layer) => {
    layer((p) => {
      p.line(8, 6, 13, 1, STEEL[1]);
      p.line(18, 6, 13, 1, STEEL[1]);
    });
    layer((p) => p.rect(8, 9, 11, 11, 0xffc64a));
    layer((p) => {
      p.ball(13, 15, 3, 4, [0xffe98a, 0xffe98a, WHITE, WHITE]);
      p.rect(8, 9, 1, 11, STEEL[0]);
      p.rect(18, 9, 1, 11, STEEL[0]);
    }, null);
    layer((p) => p.rect(6, 6, 15, 3, STEEL[2]));
    layer((p) => p.rect(6, 20, 15, 4, STEEL[1]));
  },
  morvanLetter: (layer) => {
    layer((p) => p.rect(3, 6, 21, 15, BONE[3]));
    layer((p) => {
      p.line(3, 6, 13, 14, BONE[0]);
      p.line(23, 6, 13, 14, BONE[0]);
    }, null);
    layer((p) => p.ball(13, 14, 3.4, 3.4, PURPLE));
  },
  hedgehogLeaf: (layer) => {
    layer((p) => leaf(p, 3, 22, 19, -18, shades(0xc9783a)));
    layer((p) => {
      p.ball(12, 13, 4.5, 3.5, shades(0x6a4c38));
      p.ball(16, 15, 2, 1.8, BONE);
      p.set(17, 15, INK);
      for (const x of [8, 11, 14]) p.line(x, 11, x - 1, 8, 0x4a3226);
    }, null);
  },
  acornCap: (layer) => {
    layer((p) => p.rect(12, 2, 3, 5, WOOD[1]));
    layer((p) => {
      p.ball(13, 16, 10, 10, WOOD);
      p.erase((x, y) => y > 18);
      for (let y = 8; y < 18; y += 3) for (let x = 6 + (y % 2) * 2; x < 21; x += 4) if (p.has(x, y)) p.rect(x, y, 2, 1, WOOD[0]);
    });
    layer((p) => p.rect(3, 17, 21, 3, WOOD[3]));
  },
  farewellCandle: (layer) => {
    layer((p) => p.ball(13, 21, 9, 3.5, GOLD));
    layer((p) => {
      p.rect(9, 11, 9, 10, BONE[3]);
      p.rect(15, 11, 3, 10, BONE[1]);
    });
    layer((p) => p.shape([[13, 1], [16, 7], [13, 10], [10, 7]], [0xff9a3a, 0xffb84a, 0xffe98a, 0xffe98a]), 0xb8501c);
  },
  mistHandful: (layer) => {
    layer((p) => {
      p.ball(8, 15, 6, 5, MIST);
      p.ball(18, 15, 6, 5, MIST);
      p.ball(13, 10, 7, 6, MIST);
    }, 0x5a6a8c);
    layer((p) => {
      p.line(3, 22, 14, 22, MIST[2]);
      p.line(12, 24, 22, 24, MIST[1]);
      p.line(8, 13, 13, 13, WHITE);
    }, null);
  },
  ferryCoin: (layer) => {
    layer((p) => p.ball(13, 13, 10, 10, STEEL));
    layer((p) => {
      p.shape([[6, 14], [20, 14], [17, 18], [9, 18]], STEEL[0]);
      p.line(13, 7, 13, 13, STEEL[0]);
      p.shape([[14, 7], [18, 12], [14, 12]], STEEL[0]);
      p.line(7, 20, 19, 20, BLUE[2]);
    }, null);
  },
  luckyClover: (layer) => {
    layer((p) => p.line(13, 14, 17, 24, GREEN[1], 2));
    for (const [x, y] of [[8, 8], [18, 8], [8, 16], [18, 16]]) layer((p) => p.ball(x, y, 4.6, 4.2, GREEN));
    layer((p) => p.rect(11, 11, 5, 3, GREEN[3]), null);
  },
  runeStone: (layer) => {
    layer((p) => p.shape([[7, 3], [18, 2], [23, 12], [20, 23], [6, 24], [3, 13]], shades(0x7f8496)));
    layer((p) => {
      p.line(12, 6, 12, 20, 0x8ff0ff, 2);
      p.line(13, 7, 18, 12, 0x8ff0ff, 2);
      p.line(12, 14, 8, 10, 0x8ff0ff, 2);
    }, null);
  },
  leafCrown: (layer) => {
    layer((p) => {
      for (const [x, dx, dy] of [[5, -2, -11], [9, -2, -14], [13, 0, -16], [17, 2, -14], [21, 2, -11]]) leaf(p, x, 19, dx, dy, GREEN);
    });
    layer((p) => p.rect(4, 18, 19, 4, WOOD[2]));
    layer((p) => {
      for (const x of [8, 13, 18]) p.ball(x, 20, 1.6, 1.6, RED);
    }, null);
  },
  mistMask: (layer) => {
    layer((p) => p.shape([[3, 7], [13, 5], [23, 7], [22, 15], [16, 19], [13, 16], [10, 19], [4, 15]], MIST));
    layer((p) => {
      p.shape([[6, 10], [11, 11], [10, 14], [7, 13]], INK);
      p.shape([[20, 10], [15, 11], [16, 14], [19, 13]], INK);
      p.rect(12, 6, 2, 3, PURPLE[3]);
    }, null);
  },
  starDust: (layer) => {
    const star = (p, x, y, r, tones) => {
      p.shape([[x, y - r], [x + r * 0.3, y - r * 0.3], [x + r, y], [x + r * 0.3, y + r * 0.3], [x, y + r], [x - r * 0.3, y + r * 0.3], [x - r, y], [x - r * 0.3, y - r * 0.3]], tones);
    };
    layer((p) => star(p, 11, 14, 10, [0xffc64a, 0xffd970, 0xffeb9a, WHITE]), 0x9a6a1c);
    layer((p) => star(p, 20, 6, 5, 0xfff0b0), 0x9a6a1c);
    layer((p) => star(p, 21, 21, 4, 0xfff0b0), 0x9a6a1c);
  },
  // Italok.
  shieldBrew: bottle(0x4f8fd8),
  rageBrew: bottle(0xe0452f),
  healingTea: bottle(0x6fc04a),
  mistBrew: bottle(0xb9a4ec),
};

export const hasIcon = (id) => id in ICONS;

export function drawIcon(id) {
  const image = new Pixels(ICON_SIZE, ICON_SIZE);
  ICONS[id]((paint, outline = INK) => {
    const part = new Pixels(ICON_SIZE, ICON_SIZE);
    paint(part);
    image.stamp(part, outline);
  });
  return image;
}
