import { Pixels, mix, shades } from './pixels.js';

// Pixel art figurák, rétegekből: test a nép szerint, rajta a kaszt ruhája és
// fegyvere. Mindenki kissé jobbra néz; balra a tükörképe.

export const FRAME = { width: 76, height: 68, footX: 38, footY: 62 };

// Egy mozdulat kockái. lift: melyik láb van a levegőben (-1 bal, 1 jobb).
// dip: a felsőtest ennyivel van lejjebb.
export const POSES = [
  { name: 'idle0', lift: 0, dip: 0 },
  { name: 'idle1', lift: 0, dip: 1 },
  { name: 'walk0', lift: -1, dip: -1 },
  { name: 'walk1', lift: 0, dip: 0 },
  { name: 'walk2', lift: 1, dip: -1 },
  { name: 'walk3', lift: 0, dip: 0 },
];

const INK = 0x1a1226;
const EYE = 0x241a30;
const NIGHT_EYE = 0xfff29a;
const SHADE_EYE = 0xff3d5e;
const STEEL = shades(0xa9b4c8);
const WOOD = shades(0x8a5a34);
const GOLD = shades(0xf2b63c);
const LEATHER = shades(0x7a4a2c);

// wide: vállszélesség, tall: a láb és a törzs magassága együtt.
const RACES = {
  human: { skin: 0xffd0a6, hair: 0x7a3f22, wide: 7, tall: 24 },
  orc: { skin: 0x86b84a, hair: 0x2b2233, wide: 9, tall: 22 },
  forest: { skin: 0xffe3b0, hair: 0x4f9a48, wide: 6.5, tall: 24 },
  dwarf: { skin: 0xd99a6c, hair: 0xc4572a, wide: 9, tall: 17 },
  night: { skin: 0xb59af0, hair: 0xe9e6ff, wide: 6.5, tall: 23 },
};

const CLOTHES = {
  hero: { color: 0xd1394f, extra: 0 },
  tank: { color: 0x6f8240, extra: 2.5 },
  melee: { color: 0xe08a2e, extra: 1 },
  ranged: { color: 0x3f93c0, extra: 0 },
  support: { color: 0xe07fae, extra: 0 },
  assassin: { color: 0x5f43a0, extra: -0.5 },
};

// race: a nép (vagy human), role: a kaszt (vagy hero), pose: a POSES egyike.
// isBack: háttal áll. isShade: árnymás.
export function drawPerson({ race, role, isBack = false, isShade = false }, pose) {
  const image = new Pixels(FRAME.width, FRAME.height);
  const { skin, hair, wide, tall } = RACES[race];
  const { color, extra } = CLOTHES[role];
  const x = FRAME.footX;
  const hip = FRAME.footY - tall * 0.36 + pose.dip * 0.6;
  const neck = FRAME.footY - tall + pose.dip;
  const body = {
    image, race, role, isBack, x, hip, neck, pose,
    half: wide + extra,
    head: { x: x + (isBack ? 0 : 1), y: neck - 7 },
    skin: shades(skin), hair: shades(hair), cloth: shades(color), color,
  };
  const layer = (draw, outline = INK) => {
    const part = new Pixels(FRAME.width, FRAME.height);
    draw(part);
    image.stamp(part, outline);
  };

  const inFront = [];
  const behind = [];
  // Ami elölről a háta mögött van, az hátulról előtte, és fordítva.
  (isBack ? inFront : behind).push(() => drawBackGear(body, layer));
  (isBack ? behind : inFront).push(() => drawHandGear(body, layer));

  for (const draw of behind) draw();
  drawLegs(body, layer);
  drawTorso(body, layer);
  drawHead(body, layer);
  for (const draw of inFront) draw();

  if (isShade) image.recolor(shadeColor);
  return image;
}

// Az árnymás sötétlila, csak a szeme világít.
function shadeColor(color) {
  if (color === EYE || color === NIGHT_EYE) return SHADE_EYE;
  const light = (((color >> 16) & 255) + ((color >> 8) & 255) + (color & 255)) / 765;
  return mix(0x120b22, 0x7a68a8, light * 0.75);
}

function drawLegs({ x, half, hip, pose, role, race }, layer) {
  const pants = shades(race === 'orc' ? 0x5a4636 : 0x4a4766);
  const spread = Math.max(3.5, half * 0.5);
  for (const side of [-1, 1]) {
    const up = pose.lift === side ? 3 : 0;
    const step = pose.lift === 0 ? 0 : pose.lift === side ? 1 : -1;
    const footX = x + side * spread + step;
    const footY = FRAME.footY - up;
    layer((p) => {
      p.rect(Math.round(footX - 2), Math.round(hip), 5, Math.max(1, Math.round(footY - hip - 2)), pants[2 - (side > 0 ? 1 : 0)]);
      p.ball(footX + 1, footY - 2, role === 'tank' ? 4.4 : 3.8, 2.8, role === 'tank' ? STEEL : LEATHER);
    });
  }
}

function drawTorso(body, layer) {
  const { x, half, hip, neck, cloth, role, skin, isBack } = body;
  const top = neck - 1;
  const bottom = hip + 3;
  if (role === 'support') {
    // Földig érő köpeny.
    const hem = FRAME.footY - 3;
    layer((p) => {
      p.shape([[x - half + 1, top], [x + half - 1, top], [x + half + 3, hem], [x - half - 3, hem]], cloth);
      p.rect(x - half - 2, hem - 1, Math.round(half * 2 + 5), 2, GOLD[2]);
      if (!isBack) p.rect(x, top + 3, 2, hem - top - 4, cloth[3]);
    });
  } else {
    layer((p) => {
      p.shape([[x - half, top + 1], [x - half + 2, top - 1], [x + half - 1, top - 1], [x + half + 1, top + 1], [x + half, bottom + 1], [x - half, bottom + 1]], cloth);
      if (role === 'tank') {
        // Mellvért, középen élével.
        p.ball(x, top + 6, half - 1, 7, STEEL);
        if (!isBack) p.line(x + 1, top + 1, x + 1, top + 11, STEEL[3]);
      }
      if (role === 'melee' && !isBack) {
        p.shape([[x - 2, top - 1], [x + 5, top - 1], [x + 2, top + 5]], skin[2]);
        p.line(x - half + 1, top + 1, x + half - 2, bottom - 3, LEATHER[1], 2);
      }
      if (role === 'ranged' && !isBack) p.line(x + half - 2, top + 1, x - half + 2, bottom - 3, LEATHER[2], 2);
      if (role === 'hero' && !isBack) p.line(x - half + 1, top, x + half - 3, bottom - 3, LEATHER[2], 2);
      p.rect(x - half, bottom - 2, Math.round(half * 2), 2, LEATHER[1]);
      if (!isBack) p.rect(x, bottom - 2, 3, 2, GOLD[2]);
    });
  }
  // Karok: mozgás közben ellentétesen lendülnek a lábakkal.
  for (const side of [-1, 1]) {
    const swing = body.pose.lift === 0 ? 0 : body.pose.lift === side ? -2 : 1;
    const handY = neck + 11 + swing * 0.7;
    layer((p) => {
      p.ball(x + side * (half + 1), neck + 4, 3, 4, cloth);
      p.ball(x + side * (half + 2), neck + 7 + swing * 0.4, 2.4, 3.5, cloth);
      p.ball(x + side * (half + 2), handY, 2.4, 2.3, role === 'tank' ? STEEL : skin);
    });
  }
  if (role === 'tank') {
    for (const side of [-1, 1]) {
      layer((p) => {
        p.ball(x + side * (half + 0.5), neck + 2, 5, 4, STEEL);
        p.rect(x + side * (half + 0.5) - 3, neck + 4, 7, 1, GOLD[2]);
      });
    }
  }
  if (role === 'hero' && !isBack) {
    // A Hajnalkő szilánkja.
    layer((p) => {
      p.shape([[x + 1, neck + 3], [x + 4, neck + 6], [x + 1, neck + 10], [x - 2, neck + 6]], 0xffe98a);
      p.set(x, neck + 5, 0xffffff);
      p.set(x + 1, neck + 5, 0xffffff);
    }, 0x9a5a1c);
  }
}

function drawHead(body, layer) {
  const { head, skin, hair, race, isBack, role } = body;
  const { x, y } = head;

  // Fülek a fej mögött.
  const ear = { orc: [7, -3], forest: [10, -6], night: [8, -8] }[race];
  if (ear && !(role === 'assassin')) {
    for (const side of [-1, 1]) {
      layer((p) => p.shape([[x + side * 7, y - 3], [x + side * (7 + ear[0] * 0.8), y + ear[1]], [x + side * 7, y + 4]], side < 0 ? skin[2] : skin[1]));
    }
  }
  layer((p) => p.ball(x, y, 10, 9.4, isBack && race !== 'orc' ? hair : skin));

  if (!isBack) drawFace(body, layer);
  drawHair(body, layer);
  drawHat(body, layer);
}

function drawFace({ image, head: { x, y }, skin, hair, race, role }, layer) {
  const eyes = race === 'night' ? NIGHT_EYE : EYE;
  for (const ex of [x - 3, x + 5]) {
    image.rect(ex, y, 2, 4, eyes);
    image.set(ex, y, 0xffffff);
    if (race === 'orc') image.line(ex - 1, y - 2, ex + 2, y - 1, skin[0]);
  }
  if (role === 'assassin') return; // az arcát kendő takarja
  if (race === 'dwarf') {
    layer((p) => {
      p.ball(x + 1, y + 8, 9, 6.5, hair);
      p.shape([[x - 6, y + 10], [x + 8, y + 10], [x + 2, y + 18]], hair);
      p.line(x - 2, y + 9, x - 1, y + 14, hair[1]);
      p.line(x + 4, y + 9, x + 3, y + 14, hair[1]);
    });
    layer((p) => p.ball(x + 2, y + 4, 2.6, 2.2, skin), skin[0]);
    return;
  }
  image.set(x - 5, y + 5, mix(skin[2], 0xff6a5a, 0.4));
  image.set(x - 4, y + 5, mix(skin[2], 0xff6a5a, 0.4));
  image.set(x + 8, y + 5, mix(skin[2], 0xff6a5a, 0.4));
  image.rect(x + 1, y + 6, 3, 1, skin[0]);
  if (race === 'orc') {
    for (const tooth of [x - 1, x + 5]) {
      image.rect(tooth, y + 4, 2, 3, 0xfff6dc);
      image.set(tooth, y + 7, skin[0]);
    }
  }
}

function drawHair({ head: { x, y }, hair, race, role, isBack }, layer) {
  if (role === 'assassin' || role === 'ranged') return; // csuklya alatt
  if (race === 'orc') {
    // Varkocs a feje tetején.
    layer((p) => {
      p.ball(x - 1, y - 12, 3.4, 4.5, hair);
      p.rect(x - 3, y - 9, 5, 2, 0xc23b3b);
    });
    return;
  }
  if (race === 'dwarf' && !isBack && role !== 'tank') {
    layer((p) => p.shape([[x - 11, y + 1], [x - 10, y - 6], [x - 4, y - 11], [x + 5, y - 11], [x + 10, y - 5], [x + 9, y - 3], [x - 5, y - 4], [x - 8, y + 2]], hair));
    return;
  }
  layer((p) => {
    // Oldalra fésült haj; hátulról az egész tarkót takarja.
    const fringe = isBack
      ? [[x - 11, y + 6], [x - 11, y - 4], [x - 6, y - 11], [x + 5, y - 11], [x + 11, y - 4], [x + 11, y + 6], [x + 5, y + 9], [x - 5, y + 9]]
      : [[x - 11, y + 5], [x - 11, y - 5], [x - 6, y - 11], [x + 4, y - 12], [x + 10, y - 7], [x + 11, y + 1], [x + 8, y - 3], [x + 3, y - 2], [x, y - 5], [x - 5, y - 1], [x - 8, y + 5]];
    p.shape(fringe, hair);
    p.line(x - 6, y - 8, x + 1, y - 10, hair[3], 2);
    if (isBack) for (const [dx, from] of [[-6, -3], [-1, -6], [4, -4], [8, 0]]) p.line(x + dx, y + from, x + dx - 1, y + 7, hair[1]);
  });
  if (race === 'forest') {
    // Levelek a hajában.
    layer((p) => {
      p.shape([[x + 3, y - 11], [x + 9, y - 17], [x + 9, y - 10]], shades(0x7cc255));
      p.shape([[x + 2, y - 11], [x - 2, y - 17], [x - 3, y - 11]], shades(0x5fae45));
    });
  }
}

function drawHat({ head: { x, y }, cloth, role, race, isBack, skin }, layer) {
  if (role === 'tank') {
    layer((p) => {
      p.ball(x, y - 6, 11, 7, STEEL);
      p.erase((i, j) => j >= y - 3); // csak a sisak felső fele kell
      p.rect(x - 11, y - 5, 23, 2, STEEL[1]);
      p.rect(x - 11, y - 5, 23, 1, STEEL[3]);
      if (isBack) p.rect(x - 9, y - 3, 19, 5, STEEL[1]);
      p.rect(x, y - 14, 3, 9, GOLD[2]);
    });
  }
  if (role === 'melee') {
    layer((p) => {
      p.shape([[x - 11, y - 4], [x - 10, y - 7], [x + 10, y - 7], [x + 11, y - 3], [x - 11, y - 2]], shades(0xc23b3b));
    });
    layer((p) => p.shape([[x - 11, y - 5], [x - 17, y - 2], [x - 15, y + 2], [x - 11, y - 2]], shades(0xc23b3b)));
  }
  if (role === 'ranged' || role === 'assassin') {
    // Csuklya: körben az arcát szabadon hagyja.
    layer((p) => {
      p.ball(x - 0.5, y - 1.5, 12, 11.5, cloth);
      p.shape([[x - 9, y - 9], [x - 13, y - 14], [x - 1, y - 12]], cloth);
      if (isBack) return;
      p.erase((i, j) => ((i - x - 1.5) / 8.5) ** 2 + ((j - y - 1.5) / 7) ** 2 <= 1);
    });
    if (role === 'assassin' && !isBack) {
      layer((p) => p.shape([[x - 7, y + 4], [x + 10, y + 4], [x + 7, y + 10], [x - 4, y + 10]], shades(0x3a2a66)));
    }
    if (role === 'ranged' && race !== 'orc') {
      layer((p) => p.shape([[x - 9, y - 8], [x - 14, y - 19], [x - 6, y - 12]], shades(0xf0ead6)));
    }
  }
}

// Amit a hátán hord.
function drawBackGear({ x, neck, hip, half, role, isBack, cloth, pose }, layer) {
  if (role === 'hero') {
    const sway = pose.lift;
    const hem = hip + 5;
    layer((p) => p.shape([[x - half, neck], [x + half, neck], [x + half + 3 + sway, hem], [x - half - 5 + sway, hem]], shades(0x3d5fa8)));
    if (isBack) layer((p) => p.rect(x - half, neck - 1, Math.round(half * 2), 2, GOLD[2]));
  }
  if (role === 'ranged') {
    layer((p) => {
      p.line(x - half - 1, neck - 7, x - half + 6, neck + 9, LEATHER[2], 5);
      for (const i of [0, 2, 4]) p.rect(x - half - 2 + i, neck - 11 + (i % 4), 1, 4, 0xf0ead6);
    });
  }
  if (role === 'melee') layer((p) => p.shape([[x - half, neck], [x - half - 5, hip + 3], [x - half + 3, hip + 1]], cloth));
  if (role === 'assassin') {
    layer((p) => p.shape([[x - half, neck], [x + half, neck], [x + half + 3, hip + 6], [x + 2, hip + 3], [x - half - 4, hip + 7]], cloth));
  }
}

// Amit a kezében tart.
function drawHandGear({ x, neck, half, role, skin, color }, layer) {
  const hand = { left: x - half - 2, right: x + half + 2, y: neck + 11 };
  const fist = (hx) => layer((p) => p.ball(hx, hand.y, 2.4, 2.3, role === 'tank' ? STEEL : skin));
  if (role === 'tank') {
    layer((p) => {
      p.line(hand.right, hand.y + 3, hand.right + 5, hand.y - 9, WOOD[2], 2);
      p.ball(hand.right + 6, hand.y - 11, 4.5, 4.5, STEEL);
    });
    fist(hand.right);
    layer((p) => {
      p.ball(hand.left - 1, hand.y - 1, 8, 9.5, STEEL);
      p.ball(hand.left - 1, hand.y - 1, 6, 7.5, shades(color));
      p.ball(hand.left - 1, hand.y - 1, 2.6, 2.6, GOLD);
    });
  }
  if (role === 'melee') {
    layer((p) => {
      p.shape([[hand.right, hand.y - 3], [hand.right + 11, hand.y - 19], [hand.right + 15, hand.y - 21], [hand.right + 14, hand.y - 17], [hand.right + 4, hand.y - 1]], [STEEL[1], STEEL[2], STEEL[2], STEEL[3]]);
      p.line(hand.right - 2, hand.y - 4, hand.right + 5, hand.y - 1, GOLD[2], 2);
    });
    fist(hand.right);
  }
  if (role === 'ranged') {
    layer((p) => {
      for (let i = -13; i <= 13; i++) p.rect(hand.right + 9 - Math.round((i * i) / 20), hand.y - 2 + i, 2, 1, WOOD[i < 0 ? 3 : 2]);
    });
    layer((p) => p.line(hand.right + 1, hand.y - 14, hand.right + 1, hand.y + 10, 0xf4efe0), null);
    fist(hand.right + 7);
  }
  if (role === 'support') {
    layer((p) => p.rect(hand.right + 2, hand.y - 20, 2, FRAME.footY - hand.y + 19, WOOD[2]));
    layer((p) => {
      p.ball(hand.right + 3, hand.y - 23, 5, 5, shades(0xffdf6b));
      p.rect(hand.right + 1, hand.y - 26, 2, 2, 0xffffff);
    }, 0xa8651c);
    fist(hand.right + 2);
  }
  if (role === 'assassin') {
    for (const [hx, side] of [[hand.left, -1], [hand.right, 1]]) {
      layer((p) => {
        p.shape([[hx, hand.y - 1], [hx + side * 9, hand.y - 8], [hx + side * 3, hand.y + 2]], STEEL[3]);
        p.line(hx, hand.y - 3, hx + side * 2, hand.y + 2, GOLD[1], 2);
      });
      fist(hx);
    }
  }
}
