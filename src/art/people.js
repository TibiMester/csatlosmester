import { Pixels, mix, shades } from './pixels.js';
import { styleOf } from './styles.js';

// Pixel art figurák, rétegekből: test a nép szerint, rajta a kaszt ruhája és
// fegyvere. Mindenki kissé jobbra néz; balra a tükörképe.

export const FRAME = { width: 76, height: 68, footX: 38, footY: 62 };

// Egy mozdulat kockái. lift: melyik láb van a levegőben (-1 bal, 1 jobb).
// dip: a felsőtest ennyivel van lejjebb. lean: ennyire dől előre. swing: ennyire
// fordul el a fegyver (radián).
export const POSES = [
  { name: 'idle0', lift: 0, dip: 0 },
  { name: 'idle1', lift: 0, dip: 1 },
  { name: 'walk0', lift: -1, dip: -1 },
  { name: 'walk1', lift: 0, dip: 0 },
  { name: 'walk2', lift: 1, dip: -1 },
  { name: 'walk3', lift: 0, dip: 0 },
  { name: 'hit0', lift: 0, dip: 0, lean: -2, swing: -0.6 },
  { name: 'hit1', lift: 0, dip: 1, lean: 4, swing: 0.9 },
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

// race: a nép (vagy human), role: a kaszt (vagy hero), id: melyik csatlós, pose: a POSES egyike.
// isBack: háttal áll. isShade: árnymás. isUnarmed: fegyver nélkül, ilyen a
// párbeszédek képe, hogy ne takarja a szöveget.
export function drawPerson({ race, role, id, isBack = false, isShade = false, isUnarmed = false }, pose) {
  const image = new Pixels(FRAME.width, FRAME.height);
  const style = styleOf(role, id);
  const { skin, wide } = RACES[race];
  const hair = style.hair ?? RACES[race].hair;
  const tall = RACES[race].tall * (style.small ?? 1);
  const x = FRAME.footX + (pose.lean ?? 0);
  const hip = FRAME.footY - tall * 0.36 + pose.dip * 0.6;
  const neck = FRAME.footY - tall + pose.dip;
  const body = {
    image, race, role, isBack, x, hip, neck, pose,
    style, half: wide + style.extra,
    head: { x: x + (isBack ? 0 : 1), y: neck - 7 },
    skin: shades(skin), hair: shades(hair), cloth: shades(style.cloth),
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
  if (!isUnarmed) (isBack ? behind : inFront).push(() => drawHandGear(body, layer));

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

function drawLegs({ half, hip, pose, role, race }, layer) {
  const pants = shades(race === 'orc' ? 0x5a4636 : 0x4a4766);
  const x = FRAME.footX; // ütéskor csak a felsőtest dől, a láb helyben marad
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
  const { x, half, hip, neck, cloth, role, skin, isBack, style } = body;
  const top = neck - 1;
  const bottom = hip + 3;
  if (role === 'support' || style.robe) {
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
  if (style.apron && !isBack) {
    layer((p) => {
      p.shape([[x - half + 2, top + 5], [x + half - 1, top + 5], [x + half - 1, bottom + 4], [x - half + 2, bottom + 4]], shades(style.apron));
      p.rect(x - 2, top, 5, 6, style.apron);
    }, null);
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

const HOODS = ['hood', 'spikes', 'wide'];

function drawHead(body, layer) {
  const { head, skin, hair, race, isBack, style } = body;
  const { x, y } = head;

  // Fülek a fej mögött.
  const ear = { orc: [7, -3], forest: [10, -6], night: [8, -8] }[race];
  if (ear && !HOODS.includes(style.hat)) {
    for (const side of [-1, 1]) {
      layer((p) => p.shape([[x + side * 7, y - 3], [x + side * (7 + ear[0] * 0.8), y + ear[1]], [x + side * 7, y + 4]], side < 0 ? skin[2] : skin[1]));
    }
  }
  layer((p) => p.ball(x, y, 10, 9.4, isBack && race !== 'orc' ? hair : skin));

  if (!isBack) drawFace(body, layer);
  drawHair(body, layer);
  drawHat(body, layer);
}

function drawFace({ image, head: { x, y }, skin, hair, race, style }, layer) {
  const eyes = race === 'night' ? NIGHT_EYE : EYE;
  for (const ex of [x - 3, x + 5]) {
    image.rect(ex, y, 2, 4, eyes);
    image.set(ex, y, 0xffffff);
    if (race === 'orc') image.line(ex - 1, y - 2, ex + 2, y - 1, skin[0]);
  }
  if (style.mask) return; // az arcát kendő takarja
  if (race === 'dwarf' && style.beard !== null) {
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
  if (style.beard) {
    const beard = shades(style.beard);
    layer((p) => {
      p.shape([[x - 7, y + 4], [x + 10, y + 4], [x + 8, y + 11], [x + 2, y + 17], [x - 4, y + 11]], beard);
      p.line(x - 1, y + 8, x + 1, y + 14, beard[1]);
    });
    layer((p) => p.ball(x + 2, y + 4, 2.2, 1.8, skin), skin[0]);
    return;
  }
  if (race === 'orc') {
    for (const tooth of [x - 1, x + 5]) {
      image.rect(tooth, y + 4, 2, 3, 0xfff6dc);
      image.set(tooth, y + 7, skin[0]);
    }
  }
}

function drawHair({ head: { x, y }, hair, race, role, isBack, style }, layer) {
  if (HOODS.includes(style.hat)) return; // csuklya alatt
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
  if (style.bun) layer((p) => p.ball(x - 5, y - 13, 5.5, 5, hair));
  if (style.braids && !isBack) {
    for (const side of [-1, 1]) {
      layer((p) => {
        for (const i of [0, 1, 2]) p.ball(x + side * 10, y + 5 + i * 4, 3, 2.8, hair);
        p.rect(x + side * 10 - 2, y + 15, 4, 2, 0xc23b3b);
      });
    }
  }
  if (race === 'forest') {
    // Levelek a hajában.
    layer((p) => {
      p.shape([[x + 3, y - 11], [x + 9, y - 17], [x + 9, y - 10]], shades(0x7cc255));
      p.shape([[x + 2, y - 11], [x - 2, y - 17], [x - 3, y - 11]], shades(0x5fae45));
    });
  }
}

function drawHat({ head: { x, y }, cloth, style, isBack }, layer) {
  if (style.hat === 'helmet' || style.hat === 'owlHelmet') {
    layer((p) => {
      p.ball(x, y - 6, 11, 7, STEEL);
      p.erase((i, j) => j >= y - 3); // csak a sisak felső fele kell
      p.rect(x - 11, y - 5, 23, 2, STEEL[1]);
      p.rect(x - 11, y - 5, 23, 1, STEEL[3]);
      if (isBack) p.rect(x - 9, y - 3, 19, 5, STEEL[1]);
      p.rect(x, y - 14, 3, 9, style.plume);
    });
    if (style.hat === 'owlHelmet') {
      // Bagolyfülek tollból.
      for (const side of [-1, 1]) layer((p) => p.shape([[x + side * 4, y - 11], [x + side * 13, y - 19], [x + side * 11, y - 6]], shades(style.plume)));
    } else if (style.plume !== GOLD[2]) {
      layer((p) => p.shape([[x + 2, y - 13], [x - 3, y - 19], [x - 13, y - 17], [x - 14, y - 9], [x - 8, y - 13]], shades(style.plume)));
    }
  }
  if (style.hat === 'band') {
    layer((p) => p.shape([[x - 11, y - 4], [x - 10, y - 7], [x + 10, y - 7], [x + 11, y - 3], [x - 11, y - 2]], shades(style.band)));
    layer((p) => p.shape([[x - 11, y - 5], [x - 17, y - 2], [x - 15, y + 2], [x - 11, y - 2]], shades(style.band)));
  }
  if (style.hat === 'eyepatch' && !isBack) {
    layer((p) => {
      p.line(x - 9, y - 5, x + 10, y - 1, INK);
      p.ball(x + 5.5, y + 1, 3, 3, shades(0x3a3040));
    }, null);
  }
  if (style.hat === 'goggles') {
    // Bőrsapka, rajta védőszemüveg.
    layer((p) => {
      p.ball(x, y - 5, 11, 8, LEATHER);
      p.erase((i, j) => j >= y - 2);
    });
    if (!isBack) for (const gx of [x - 4, x + 5]) layer((p) => p.ball(gx, y - 5, 3.4, 3, shades(0x7fd8ff)), GOLD[1]);
  }
  if (style.hat === 'miner') {
    layer((p) => {
      p.ball(x, y - 5, 11.5, 8, shades(0xd8a83a));
      p.erase((i, j) => j >= y - 3);
      p.rect(x - 12, y - 5, 25, 2, 0xa87a24);
    });
    // Lámpás a sisakján.
    if (!isBack) layer((p) => p.ball(x + 3, y - 8, 3, 3, [0xffc64a, 0xffe98a, 0xfff6cf, 0xffffff]), 0x6b4a1c);
  }
  if (style.hat === 'cap') {
    layer((p) => {
      p.ball(x - 1, y - 6, 11, 7, cloth);
      p.erase((i, j) => j >= y - 4);
      p.rect(x - 11, y - 6, 22, 2, GOLD[2]);
      if (!isBack) p.rect(x + 2, y - 4, 12, 2, 0x1f3a54);
    });
  }
  if (style.hat === 'chef') {
    const white = shades(0xf6f2e8);
    layer((p) => {
      for (const [dx, dy] of [[-7, -16], [7, -16], [0, -19]]) p.ball(x + dx, y + dy, 7, 6, white);
      p.rect(x - 9, y - 14, 19, 8, white[2]);
      p.rect(x - 9, y - 8, 19, 2, white[1]);
    });
  }
  if (style.hat === 'skull') {
    // Csontkoponyás törzsfői fejdísz, tollakkal.
    const bone = shades(0xeadfc4);
    for (const [dx, tipX, color] of [[-7, -15, 0xd1394f], [0, -2, 0xf2b63c], [7, 13, 0xd1394f]]) {
      layer((p) => p.shape([[x + dx - 3, y - 9], [x + tipX, y - 26], [x + dx + 4, y - 10]], shades(color)));
    }
    layer((p) => {
      p.ball(x, y - 9, 9, 6, bone);
      p.rect(x - 5, y - 10, 4, 3, INK);
      p.rect(x + 3, y - 10, 4, 3, INK);
      p.rect(x - 4, y - 5, 9, 2, bone[1]);
    });
  }
  if (HOODS.includes(style.hat)) {
    // Csuklya: körben az arcát szabadon hagyja.
    layer((p) => {
      p.ball(x - 0.5, y - 1.5, 12, 11.5, cloth);
      p.shape([[x - 9, y - 9], [x - 13, y - 14], [x - 1, y - 12]], cloth);
      if (!isBack) p.erase((i, j) => ((i - x - 1.5) / 8.5) ** 2 + ((j - y - 1.5) / 7) ** 2 <= 1);
    });
    if (style.mask && !isBack) {
      layer((p) => p.shape([[x - 7, y + 4], [x + 10, y + 4], [x + 7, y + 10], [x - 4, y + 10]], shades(style.mask)));
    }
    if (style.feather) layer((p) => p.shape([[x - 9, y - 8], [x - 14, y - 19], [x - 6, y - 12]], shades(style.feather)));
  }
  if (style.hat === 'spikes') {
    // Tövisek a csuklyáján.
    for (const [dx, dy, tipX, tipY] of [[-8, -9, -13, -17], [-1, -12, -2, -21], [6, -10, 10, -18]]) {
      layer((p) => p.shape([[x + dx - 2, y + dy + 1], [x + tipX, y + tipY], [x + dx + 3, y + dy]], shades(0xd8c7a0)));
    }
  }
  if (style.hat === 'wide') {
    // Széles karimájú vándorkalap.
    layer((p) => p.ball(x, y - 6, 17, 4, LEATHER));
    layer((p) => {
      p.ball(x, y - 11, 8, 7, LEATHER);
      p.erase((i, j) => j >= y - 6);
      p.rect(x - 8, y - 8, 17, 2, 0xc9a45a);
    });
  }
}

// Amit a hátán hord.
function drawBackGear({ x, neck, hip, half, role, isBack, cloth, pose, style }, layer) {
  if (role === 'hero') {
    const sway = pose.lift;
    const hem = hip + 5;
    layer((p) => p.shape([[x - half, neck], [x + half, neck], [x + half + 3 + sway, hem], [x - half - 5 + sway, hem]], shades(0x3d5fa8)));
    if (isBack) layer((p) => p.rect(x - half, neck - 1, Math.round(half * 2), 2, GOLD[2]));
  }
  if (style.pack) {
    const cloth = shades(style.pack);
    layer((p) => {
      p.ball(x - half - 1, neck + 5, 8, 10, cloth);
      p.rect(x - half - 9, neck + 3, 9, 2, cloth[0]);
    });
    layer((p) => p.ball(x - half + 1, neck - 6, 8, 3.5, shades(0xe0cfa0)));
  }
  if (role === 'ranged') {
    layer((p) => {
      p.line(x - half - 1, neck - 7, x - half + 6, neck + 9, LEATHER[2], 5);
      for (const i of [0, 2, 4]) p.rect(x - half - 2 + i, neck - 11 + (i % 4), 1, 4, 0xf0ead6);
    });
    if (style.quiver === 'full') {
      layer((p) => {
        p.line(x + half, neck - 7, x + half - 7, neck + 9, LEATHER[1], 5);
        for (const i of [0, 2, 4]) p.rect(x + half - 1 + i, neck - 12 + (i % 4), 1, 5, 0xe0683a);
      });
    }
  }
  if (role === 'melee') layer((p) => p.shape([[x - half, neck], [x - half - 5, hip + 3], [x - half + 3, hip + 1]], cloth));
  if (style.scarf) {
    const wave = pose.dip;
    layer((p) => p.shape([[x - half + 2, neck - 1], [x - half - 13, neck + 1 + wave], [x - half - 16, neck + 7 - wave], [x - half - 8, neck + 5], [x - half + 2, neck + 4]], shades(style.scarf)));
  }
  if (role === 'assassin') {
    layer((p) => p.shape([[x - half, neck], [x + half, neck], [x + half + 3, hip + 6], [x + 2, hip + 3], [x - half - 4, hip + 7]], cloth));
  }
}

// Amit a kezében tart. Ütéskor a fegyver a keze körül elfordul.
function drawHandGear({ x, neck, half, role, skin, cloth, pose, style }, layer) {
  const hand = { left: Math.round(x - half - 2), right: Math.round(x + half + 2), y: Math.round(neck + 11) };
  const swing = pose.swing ?? 0;
  const gear = (draw, outline = INK, amount = 1, hx = hand.right) => {
    layer((p) => {
      draw(p);
      if (swing) p.take(p.rotated(hx, hand.y, swing * amount));
    }, outline);
  };
  const fist = (hx) => layer((p) => p.ball(hx, hand.y, 2.4, 2.3, role === 'tank' ? STEEL : skin));

  WEAPONS[style.weapon]?.({ hand, gear, fist, swing, style });
  if (style.shield) {
    const push = swing > 0 ? 3 : 0;
    SHIELDS[style.shield]({ x: hand.left - 1 + push, y: hand.y - 1, layer, cloth });
  }
}

const blade = (hand, points) => (p) => p.shape(points.map(([dx, dy]) => [hand.right + dx, hand.y + dy]), [STEEL[1], STEEL[2], STEEL[2], STEEL[3]]);

const WEAPONS = {
  mace({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right, hand.y + 3, hand.right + 5, hand.y - 9, WOOD[2], 2);
      p.ball(hand.right + 6, hand.y - 11, 4.5, 4.5, STEEL);
    });
    fist(hand.right);
  },
  club({ hand, gear, fist }) {
    gear((p) => {
      p.shape([[hand.right - 1, hand.y + 3], [hand.right + 3, hand.y - 16], [hand.right + 9, hand.y - 19], [hand.right + 13, hand.y - 13], [hand.right + 3, hand.y + 4]], WOOD);
      for (const [dx, dy] of [[5, -14], [9, -13], [6, -9]]) p.rect(hand.right + dx, hand.y + dy, 2, 2, 0xe8dcc0);
    });
    fist(hand.right);
  },
  hammer({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right - 1, hand.y + 6, hand.right + 5, hand.y - 13, WOOD[2], 2);
      p.shape([[hand.right - 3, hand.y - 20], [hand.right + 13, hand.y - 16], [hand.right + 11, hand.y - 8], [hand.right - 5, hand.y - 12]], STEEL);
    });
    fist(hand.right);
  },
  sword({ hand, gear, fist }) {
    gear((p) => {
      blade(hand, [[0, -3], [11, -19], [15, -21], [14, -17], [4, -1]])(p);
      p.line(hand.right - 2, hand.y - 4, hand.right + 5, hand.y - 1, GOLD[2], 2);
    });
    fist(hand.right);
  },
  chipped({ hand, gear, fist }) {
    // Széles, csorba szablya.
    gear((p) => {
      blade(hand, [[-1, -3], [5, -18], [12, -22], [13, -16], [10, -14], [11, -11], [8, -9], [8, -6], [4, -1]])(p);
      p.line(hand.right - 2, hand.y - 4, hand.right + 5, hand.y - 1, LEATHER[1], 2);
    });
    fist(hand.right);
  },
  spear({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right - 6, hand.y + 11, hand.right + 9, hand.y - 17, WOOD[2], 2);
      p.shape([[hand.right + 6, hand.y - 15], [hand.right + 15, hand.y - 28], [hand.right + 13, hand.y - 13]], 0xfff0a0);
    });
    fist(hand.right);
  },
  bow({ hand, gear, fist, swing }) {
    const pull = swing < 0 ? 6 : 0; // felhúzza, aztán elengedi
    gear((p) => {
      for (let i = -13; i <= 13; i++) p.rect(hand.right + 9 - Math.round((i * i) / 20), hand.y - 2 + i, 2, 1, WOOD[i < 0 ? 3 : 2]);
    }, INK, 0);
    gear((p) => {
      p.line(hand.right + 1, hand.y - 14, hand.right + 1 - pull, hand.y - 2, 0xf4efe0);
      p.line(hand.right + 1 - pull, hand.y - 2, hand.right + 1, hand.y + 10, 0xf4efe0);
      if (pull) p.line(hand.right + 1 - pull, hand.y - 2, hand.right + 13, hand.y - 2, 0xf4efe0);
    }, null, 0);
    fist(hand.right + 7);
  },
  musket({ hand, gear, fist, swing }) {
    gear((p) => {
      p.line(hand.right - 7, hand.y + 4, hand.right - 1, hand.y, WOOD[2], 4);
      p.line(hand.right, hand.y - 1, hand.right + 14, hand.y - 8, STEEL[1], 3);
      p.rect(hand.right + 13, hand.y - 10, 3, 5, GOLD[2]);
    }, INK, 0.2);
    if (swing > 0) gear((p) => p.ball(hand.right + 20, hand.y - 11, 5, 4.5, [0xf0702a, 0xffc64a, 0xffe98a, 0xffffff]), 0xc8452e, 0.2);
    fist(hand.right);
  },
  staff({ hand, gear, fist, style }) {
    gear((p) => p.rect(hand.right + 2, hand.y - 20, 2, FRAME.footY - hand.y + 19, WOOD[2]), INK, 0.35);
    STAFF_TOPS[style.top](hand.right + 3, hand.y - 23, (draw, outline) => gear(draw, outline, 0.35), shades(style.glow));
    fist(hand.right + 2);
  },
  pickaxe({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right - 2, hand.y + 6, hand.right + 5, hand.y - 15, WOOD[2], 2);
      p.shape([[hand.right - 7, hand.y - 15], [hand.right + 3, hand.y - 21], [hand.right + 16, hand.y - 11], [hand.right + 6, hand.y - 15]], STEEL);
    });
    fist(hand.right);
  },
  ladle({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right, hand.y + 3, hand.right + 4, hand.y - 13, WOOD[2], 2);
      p.ball(hand.right + 6, hand.y - 15, 5, 4, STEEL);
      p.ball(hand.right + 6, hand.y - 16, 3, 1.6, [0xd87a30, 0xd87a30, 0xf0a040, 0xf0a040]);
    });
    fist(hand.right);
  },
  toySword({ hand, gear, fist }) {
    gear((p) => {
      p.line(hand.right, hand.y, hand.right + 6, hand.y - 12, WOOD[3], 3);
      p.line(hand.right - 2, hand.y - 5, hand.right + 5, hand.y - 2, WOOD[1], 2);
    });
    fist(hand.right);
  },
  cane({ hand, gear, fist }) {
    gear((p) => {
      p.rect(hand.right + 1, hand.y - 3, 2, FRAME.footY - hand.y + 2, WOOD[2]);
      p.rect(hand.right - 2, hand.y - 5, 5, 2, WOOD[3]);
    }, INK, 0.3);
    fist(hand.right);
  },
  oar({ hand, gear, fist }) {
    gear((p) => {
      p.rect(hand.right + 2, hand.y - 27, 2, FRAME.footY - hand.y + 26, WOOD[2]);
      p.shape([[hand.right - 1, hand.y - 38], [hand.right + 7, hand.y - 38], [hand.right + 6, hand.y - 23], [hand.right, hand.y - 23]], WOOD);
    }, INK, 0.3);
    fist(hand.right + 2);
  },
  letter({ hand, gear, fist }) {
    gear((p) => {
      p.rect(hand.right - 1, hand.y - 8, 13, 9, 0xf6efdc);
      p.line(hand.right - 1, hand.y - 8, hand.right + 5, hand.y - 3, 0xc9b890);
      p.line(hand.right + 11, hand.y - 8, hand.right + 5, hand.y - 3, 0xc9b890);
      p.rect(hand.right + 4, hand.y - 4, 3, 3, 0xd1394f);
    });
    fist(hand.right);
  },
  daggers({ hand, gear, fist }) {
    for (const [hx, side] of [[hand.left, -1], [hand.right, 1]]) {
      gear((p) => {
        p.shape([[hx, hand.y - 1], [hx + side * 9, hand.y - 8], [hx + side * 3, hand.y + 2]], STEEL[3]);
        p.line(hx, hand.y - 3, hx + side * 2, hand.y + 2, GOLD[1], 2);
      }, INK, 1, hx);
      fist(hx);
    }
  },
};

const STAFF_TOPS = {
  orb(x, y, gear, tones) {
    gear((p) => {
      p.ball(x, y, 5, 5, tones);
      p.rect(x - 2, y - 3, 2, 2, 0xffffff);
    }, 0xa8651c);
  },
  // Kis szellembagoly.
  ghost(x, y, gear, tones) {
    gear((p) => {
      p.ball(x, y, 6, 6.5, tones);
      p.shape([[x - 6, y - 3], [x - 5, y - 10], [x - 1, y - 5]], tones[2]);
      p.shape([[x + 6, y - 3], [x + 5, y - 10], [x + 1, y - 5]], tones[2]);
      p.rect(x - 3, y - 2, 2, 3, 0x1f3a4a);
      p.rect(x + 2, y - 2, 2, 3, 0x1f3a4a);
    }, 0x2a6a78);
  },
  leaf(x, y, gear, tones) {
    gear((p) => {
      p.shape([[x, y + 4], [x - 9, y - 1], [x - 6, y - 9], [x + 1, y - 1]], tones);
      p.shape([[x + 1, y + 4], [x + 9, y - 3], [x + 5, y - 11], [x, y - 1]], tones);
      p.rect(x - 1, y - 1, 3, 3, 0xffd9ec);
    }, 0x24502c);
  },
  lantern(x, y, gear, tones) {
    gear((p) => {
      p.rect(x - 5, y - 6, 11, 12, STEEL[1]);
      p.rect(x - 3, y - 4, 7, 8, tones[2]);
      p.rect(x - 1, y - 2, 3, 5, 0xfff6cf);
      p.rect(x - 3, y - 8, 7, 2, STEEL[2]);
    });
  },
};

const SHIELDS = {
  round({ x, y, layer, cloth }) {
    layer((p) => {
      p.ball(x, y, 8, 9.5, STEEL);
      p.ball(x, y, 6, 7.5, cloth);
      p.ball(x, y, 2.6, 2.6, GOLD);
    });
  },
  // Magas toronypajzs.
  tower({ x, y, layer, cloth }) {
    layer((p) => {
      p.shape([[x - 8, y - 14], [x + 8, y - 14], [x + 8, y + 7], [x, y + 13], [x - 8, y + 7]], STEEL);
      p.shape([[x - 6, y - 12], [x + 6, y - 12], [x + 6, y + 6], [x, y + 10], [x - 6, y + 6]], cloth);
      p.rect(x - 1, y - 11, 2, 19, GOLD[2]);
      p.rect(x - 5, y - 4, 10, 2, GOLD[2]);
    });
  },
  // Bagolyarc a pajzson.
  owl({ x, y, layer, cloth }) {
    layer((p) => {
      p.ball(x, y, 9, 9.5, cloth);
      for (const side of [-1, 1]) {
        p.ball(x + side * 3.5, y - 2, 3, 3, [0xf7e6b0, 0xf7e6b0, 0xf7e6b0, 0xffffff]);
        p.rect(x + side * 3.5 - 0.5, y - 3, 2, 2, INK);
      }
      p.shape([[x - 1, y + 1], [x + 2, y + 1], [x, y + 5]], GOLD[2]);
    });
  },
  // Vastag fakorong évgyűrűkkel.
  bark({ x, y, layer }) {
    layer((p) => {
      p.ball(x, y, 9, 9.5, shades(0x6b4a30));
      p.ball(x, y, 6.5, 7, shades(0xd0a468));
      p.ball(x, y, 4, 4.4, shades(0xb0824a));
      p.ball(x, y, 2, 2.2, shades(0xd0a468));
    });
  },
};
