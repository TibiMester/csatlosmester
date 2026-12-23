import { Pixels, mix, shades as warmShades } from './pixels.js';

// Az árnyak pixel art figurái. Hidegek, lilák, és világít a szemük. Ugyanazok a
// mozdulataik, mint az embereknek (people.js, POSES).

const INK = 0x0d0818;

// Az árnyakon hideg, lilás a fény is.
function shades(color) {
  const [darkest, dark, base] = warmShades(color);
  return [darkest, dark, base, mix(color, 0xc9b8ff, 0.3)];
}

export const SMALL = { width: 76, height: 68, footX: 38, footY: 62 };
export const BIG = { width: 148, height: 112, footX: 74, footY: 104 };

// frame: a kép mérete, height: ilyen magas a figura, shadow: a földre vetett árnyék szélessége.
export const MONSTERS = {
  whelp: { frame: SMALL, height: 36, shadow: 24, draw: drawWhelp },
  shadow: { frame: SMALL, height: 54, shadow: 30, draw: drawWraith },
  shadowArcher: { frame: SMALL, height: 52, shadow: 28, draw: drawArcher },
  hound: { frame: SMALL, height: 42, shadow: 40, draw: drawHound },
  lord: { frame: BIG, height: 88, shadow: 56, draw: drawLord },
  gatekeeper: { frame: BIG, height: 74, shadow: 50, draw: drawGatekeeper },
  morvan: { frame: BIG, height: 92, shadow: 46, draw: drawMorvan },
};

// Egy lény rajza egy mozdulatban. being: a MONSTERS vagy a BEINGS (beings.js) egyik eleme.
export function drawBeing({ frame, draw }, pose) {
  const image = new Pixels(frame.width, frame.height);
  const layer = (paint, outline = INK) => {
    const part = new Pixels(frame.width, frame.height);
    paint(part);
    image.stamp(part, outline);
  };
  const { lift, dip, lean = 0, swing = 0 } = pose;
  draw({ image, layer, x: frame.footX + lean, footX: frame.footX, ground: frame.footY, lift, dip, swing });
  return image;
}

// Világító szem: fényes mag, körülötte derengés.
function eye(image, x, y, width, height, color) {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = -1; j <= height; j++) {
    for (let i = -1; i <= width; i++) if (image.has(x + i, y + j)) image.set(x + i, y + j, mix(color, 0x1a0c28, 0.6));
  }
  image.rect(x, y, width, height, color);
  image.set(x, y, 0xffffff);
}

// Rongyos szélű, földig érő lepel.
function ragged(x, top, halfTop, bottom, halfBottom, sway) {
  const points = [[x - halfTop, top], [x + halfTop, top], [x + halfBottom + sway, bottom - 3]];
  for (let i = 0; i < 6; i++) points.push([x + halfBottom + sway - ((i + 0.5) * halfBottom * 2) / 6, bottom - (i % 2 ? 6 : 0)]);
  points.push([x - halfBottom + sway, bottom - 3]);
  return points;
}

// Kis árny: szarvas, nagy szemű árnypamacs.
function drawWhelp({ image, layer, x, ground, lift, dip, swing }) {
  const skin = shades(0x553a78);
  const y = ground - 14 + dip - Math.abs(lift) * 3;
  for (const side of [-1, 1]) layer((p) => p.shape([[x + side * 4, y - 9], [x + side * 12, y - 20], [x + side * 10, y - 6]], shades(0xc9a0b8)));
  layer((p) => {
    p.shape(ragged(x, y, 9, ground, 9, lift * 2), skin);
    p.ball(x, y - 1, 12, 11, skin);
  });
  for (const side of [-1, 1]) layer((p) => p.ball(x + side * 12 + (swing > 0 ? 3 : 0), y + 4 - (swing < 0 ? 5 : 0), 3, 3, skin));
  eye(image, x - 4, y - 4, 4, 5, 0xff7d95);
  eye(image, x + 5, y - 4, 4, 5, 0xff7d95);
  const open = swing > 0 ? 4 : 2;
  image.rect(x - 1, y + 4, 7, open, 0x1a0c28);
  image.rect(x, y + 4, 1, 2, 0xffffff);
  image.rect(x + 4, y + 4, 1, 2, 0xffffff);
}

// A csuklyás árnyak közös teste. Visszaadja a feje helyét.
function wraithBody({ layer, x, ground, lift, dip }, color) {
  const cloth = shades(color);
  const neck = ground - 30 + dip;
  layer((p) => p.shape(ragged(x, neck, 7, ground, 11, lift * 2), cloth));
  layer((p) => p.line(x + 1, neck + 5, x + 1 + lift, ground - 9, cloth[0]), null);
  layer((p) => {
    p.ball(x, neck - 8, 11, 11, cloth);
    p.shape([[x - 8, neck - 15], [x - 13, neck - 23], [x + 1, neck - 18]], cloth);
  });
  layer((p) => p.ball(x + 2, neck - 6, 7.5, 7, [0x0d0716, 0x0d0716, 0x120a1f, 0x120a1f]), cloth[0]);
  return { y: neck - 8, neck, cloth };
}

function drawWraith(body) {
  const { image, layer, x, swing } = body;
  const { y, neck, cloth } = wraithBody(body, 0x46246a);
  eye(image, x - 3, y + 1, 3, 3, 0xff3d5e);
  eye(image, x + 4, y + 1, 3, 3, 0xff3d5e);
  // Hosszú karok, a végükön karmokkal.
  for (const side of [-1, 1]) {
    const reachX = side * 13 + (swing > 0 ? 6 : 0);
    const reachY = neck + 12 - (swing < 0 && side > 0 ? 18 : 0) - (swing > 0 ? 3 : 0);
    layer((p) => p.line(x + side * 7, neck + 3, x + reachX, reachY, cloth[2], 4));
    layer((p) => {
      for (const i of [-2, 1, 4]) p.line(x + reachX + i, reachY + 2, x + reachX + i + side, reachY + 7, 0xd8c8ee);
    });
  }
}

function drawArcher(body) {
  const { image, layer, x, swing } = body;
  const { y, neck, cloth } = wraithBody(body, 0x6a2f5c);
  eye(image, x - 3, y + 1, 3, 3, 0xff9f45);
  eye(image, x + 4, y + 1, 3, 3, 0xff9f45);
  const handX = x + 14;
  const handY = neck + 9;
  const pull = swing < 0 ? 7 : 0;
  layer((p) => p.line(x + 5, neck + 4, handX, handY, cloth[2], 4));
  layer((p) => {
    for (let i = -14; i <= 14; i++) p.rect(handX + 4 - Math.round((i * i) / 22), handY + i, 2, 1, 0x9a86c0);
  });
  layer((p) => {
    p.line(handX - 5, handY - 13, handX - 5 - pull, handY, 0xe8dcff);
    p.line(handX - 5 - pull, handY, handX - 5, handY + 13, 0xe8dcff);
    if (swing <= 0) p.line(handX - 5 - pull, handY, handX + 8 - pull / 2, handY, 0xff9f45);
  }, null);
}

// Árnyfarkas, oldalról.
function drawHound({ image, layer, x, footX, ground, lift, dip, swing }) {
  const fur = shades(0x35345a);
  const y = ground - 18 + dip;
  const stride = lift * 3;
  for (const [dx, step] of [[-11, -stride], [8, stride]]) layer((p) => p.line(footX + dx + 3, y + 4, footX + dx + 3 + step, ground - 2, fur[0], 4));
  layer((p) => p.shape([[x - 13, y - 3], [x - 27, y - 13 - dip * 2], [x - 23, y - 2], [x - 12, y + 4]], fur));
  layer((p) => {
    p.ball(x, y, 16, 8, fur);
    p.ball(x + 9, y - 2, 9, 9, fur);
  });
  for (const [dx, step] of [[-13, stride], [10, -stride]]) layer((p) => p.line(footX + dx, y + 3, footX + dx + step, ground - 1, fur[1], 4));
  // Tüskés sörény.
  layer((p) => {
    for (const [dx, dy] of [[-8, -6], [-1, -8], [6, -11]]) p.shape([[x + dx - 4, y + dy + 4], [x + dx - 4, y + dy - 6], [x + dx + 5, y + dy + 3]], 0x6a68a8);
  });
  const headX = x + 17 + (swing > 0 ? 3 : 0);
  const headY = y - 10 + (swing < 0 ? -3 : 0);
  layer((p) => {
    p.shape([[headX - 5, headY - 5], [headX - 6, headY - 15], [headX + 2, headY - 7]], fur);
    p.shape([[headX + 1, headY - 6], [headX + 3, headY - 15], [headX + 7, headY - 5]], fur);
    p.ball(headX, headY, 8, 7, fur);
    p.shape([[headX + 3, headY - 3], [headX + 15, headY + 1], [headX + 15, headY + 4], [headX + 2, headY + 6]], fur);
    if (swing > 0) p.shape([[headX + 2, headY + 5], [headX + 13, headY + 9], [headX + 3, headY + 10]], fur[1]);
  });
  image.rect(headX + 13, headY + 1, 3, 2, INK);
  for (const i of [6, 9, 12]) image.rect(headX + i, headY + 5, 1, 2, 0xffffff);
  eye(image, headX + 1, headY - 3, 4, 3, 0xffe14d);
}

// Páncélos lábak a nagy árnyaknak.
function heavyLegs({ layer, footX, ground, lift }, spread, tones) {
  for (const side of [-1, 1]) {
    const up = lift === side ? 4 : 0;
    layer((p) => p.rect(footX + side * spread - 5, ground - 24, 10, 20 - up, tones[1]));
    layer((p) => p.ball(footX + side * spread + 2, ground - 4 - up, 9, 5, tones));
  }
}

// Sötétmarok: szarvas sisak, vörös köpeny, óriási karmos páncélkesztyű.
function drawLord(body) {
  const { image, layer, x, ground, dip, lift, swing } = body;
  const plate = shades(0x3f2a58);
  const trim = shades(0xb3283c);
  const neck = ground - 54 + dip;
  layer((p) => p.shape(ragged(x - 3, neck, 19, ground - 2, 28, lift * 3), shades(0x7a1830)));
  heavyLegs(body, 11, plate);
  layer((p) => {
    p.shape([[x - 20, neck], [x + 20, neck], [x + 14, ground - 20], [x - 14, ground - 20]], plate);
    p.shape([[x - 6, neck + 2], [x + 8, neck + 2], [x + 1, neck + 20]], trim);
    p.rect(x - 14, ground - 25, 29, 4, trim[1]);
    p.ball(x + 1, ground - 23, 4, 4, shades(0xf2b63c));
  });
  // Bal kar.
  layer((p) => p.line(x - 22, neck + 6, x - 25, neck + 24, plate[1], 7));
  layer((p) => p.ball(x - 21, neck + 28, 5.5, 5.5, plate));
  for (const side of [-1, 1]) {
    layer((p) => p.shape([[x + side * 14, neck - 4], [x + side * 27, neck - 15], [x + side * 24, neck]], shades(0xd8c7a0)));
    layer((p) => p.ball(x + side * 20, neck + 3, 10, 8, plate));
    layer((p) => p.rect(x + side * 20 - 7, neck + 7, 15, 2, trim[2]), null);
  }
  // Sisak és szarvak.
  const y = neck - 11;
  for (const side of [-1, 1]) {
    layer((p) => p.shape([[x + side * 9, y - 6], [x + side * 23, y - 9], [x + side * 26, y - 25], [x + side * 18, y - 16], [x + side * 8, y - 14]], shades(0xd8c7a0)));
  }
  layer((p) => {
    p.ball(x, y, 14, 14, plate);
    p.shape([[x - 12, y + 6], [x + 14, y + 6], [x + 6, y + 17], [x - 3, y + 17]], plate);
    p.rect(x, y - 14, 3, 12, trim[2]);
  });
  layer((p) => p.shape([[x - 9, y - 1], [x + 13, y - 1], [x + 9, y + 6], [x + 3, y + 3], [x - 5, y + 6]], 0x0d0716), plate[0]);
  eye(image, x - 5, y + 1, 5, 3, 0xff1f3d);
  eye(image, x + 6, y + 1, 5, 3, 0xff1f3d);
  // A marok, amelyről a nevét kapta.
  const fistX = x + 27 + (swing > 0 ? 9 : 0);
  const fistY = neck + 26 - (swing < 0 ? 30 : 0) - (swing > 0 ? 4 : 0);
  layer((p) => p.line(x + 21, neck + 6, fistX - 4, fistY - 8, plate[2], 8));
  layer((p) => {
    for (const i of [-8, -2, 4]) p.shape([[fistX + i - 2, fistY + 7], [fistX + i + 5, fistY + 7], [fistX + i + 4, fistY + 19]], shades(0xd8c7a0));
  });
  layer((p) => {
    p.ball(fistX, fistY, 12, 11, trim);
    p.rect(fistX - 9, fistY + 3, 19, 2, trim[0]);
    p.rect(fistX - 7, fistY - 9, 14, 3, plate[2]);
  });
}

// Kapuőr: tömör páncél, résnyi szem, toronypajzs és alabárd.
function drawGatekeeper(body) {
  const { image, layer, x, ground, dip, swing } = body;
  const plate = shades(0x4a4378);
  const trim = shades(0x8f5fd0);
  const neck = ground - 46 + dip;
  const handX = Math.round(x + 25);
  const handY = Math.round(neck + 20);
  heavyLegs(body, 10, plate);
  layer((p) => {
    p.shape([[x - 18, neck], [x + 18, neck], [x + 15, ground - 16], [x - 15, ground - 16]], plate);
    p.ball(x, neck + 12, 14, 12, plate);
    p.rect(x - 15, ground - 21, 31, 3, trim[1]);
  });
  for (const side of [-1, 1]) {
    layer((p) => p.ball(x + side * 19, neck + 4, 9, 8, plate));
    layer((p) => p.rect(x + side * 19 - 6, neck + 8, 13, 2, trim[2]), null);
  }
  layer((p) => {
    p.rect(x - 11, neck - 20, 23, 22, plate[2]);
    p.rect(x - 11, neck - 20, 5, 22, plate[3]);
    p.rect(x + 8, neck - 20, 4, 22, plate[1]);
    p.shape([[x - 12, neck - 19], [x, neck - 28], [x + 13, neck - 19]], trim);
  });
  layer((p) => p.rect(x - 7, neck - 12, 18, 4, 0x0d0716), plate[0]);
  eye(image, x - 3, neck - 11, 4, 2, 0xd89cff);
  eye(image, x + 5, neck - 11, 4, 2, 0xd89cff);
  layer((p) => {
    p.rect(handX, handY - 46, 3, 72, 0x6b5a80);
    p.shape([[handX + 2, handY - 44], [handX + 14, handY - 48], [handX + 16, handY - 30], [handX + 2, handY - 34]], shades(0xa9b4d8));
    p.shape([[handX - 2, handY - 45], [handX + 1, handY - 58], [handX + 5, handY - 45]], shades(0xa9b4d8));
    if (swing) p.take(p.rotated(handX, handY, swing * 0.6));
  });
  layer((p) => p.ball(handX + 1, handY, 5, 5, plate));
  const shieldX = x - 22 + (swing > 0 ? 5 : 0);
  const y = neck + 20;
  layer((p) => {
    p.shape([[shieldX - 12, y - 22], [shieldX + 12, y - 22], [shieldX + 12, y + 13], [shieldX, y + 22], [shieldX - 12, y + 13]], trim);
    p.shape([[shieldX - 9, y - 19], [shieldX + 9, y - 19], [shieldX + 9, y + 11], [shieldX, y + 18], [shieldX - 9, y + 11]], plate);
    p.ball(shieldX, y - 3, 6, 4, [0xd89cff, 0xd89cff, 0xe9c8ff, 0xffffff]); // az éber szem
    p.rect(shieldX - 1, y - 6, 3, 7, INK);
  });
}

// Morvan, az Árnyúr: sápadt arc, kristálykorona, lebegő fekete kő.
function drawMorvan(body) {
  const { image, layer, x, ground, dip, lift, swing } = body;
  const robe = shades(0x2c2048);
  const lining = shades(0x6a3fa0);
  const pale = shades(0xe8dcff);
  const neck = ground - 58 + dip;
  layer((p) => p.shape(ragged(x - 2, neck - 2, 17, ground, 27, lift * 3), lining));
  layer((p) => {
    p.shape([[x - 13, neck], [x + 13, neck], [x + 20 + lift, ground - 2], [x - 20 + lift, ground - 2]], robe);
    p.shape([[x - 2, neck + 2], [x + 5, neck + 2], [x + 8 + lift, ground - 3], [x - 5 + lift, ground - 3]], shades(0x1a1230));
    p.rect(x - 19 + lift, ground - 5, 39, 2, lining[3]);
  });
  // Magas gallér, hosszú ősz haj.
  layer((p) => p.shape([[x - 12, neck + 5], [x - 21, neck - 17], [x - 8, neck - 8], [x + 10, neck - 8], [x + 22, neck - 17], [x + 13, neck + 5]], lining));
  const y = neck - 13;
  layer((p) => p.shape([[x - 11, y - 6], [x + 11, y - 6], [x + 13, y + 17], [x + 7, y + 10], [x - 7, y + 10], [x - 13, y + 19]], shades(0xb8b0d0)));
  layer((p) => p.ball(x + 1, y, 10, 11, pale));
  layer((p) => p.shape([[x - 11, y + 2], [x - 11, y - 8], [x - 2, y - 13], [x + 9, y - 11], [x + 12, y], [x + 7, y - 5], [x, y - 7], [x - 6, y - 4]], shades(0xb8b0d0)));
  for (const ex of [x - 3, x + 6]) image.rect(ex - 1, y - 2, 5, 5, 0x3a2454);
  eye(image, x - 3, y - 1, 3, 3, 0xc77dff);
  eye(image, x + 6, y - 1, 3, 3, 0xc77dff);
  image.rect(x + 1, y + 7, 5, 1, 0x7a6a9a);
  for (const [dx, tall] of [[-9, 9], [-4, 14], [2, 18], [8, 13], [12, 8]]) {
    layer((p) => p.shape([[x + dx - 3, y - 10], [x + dx, y - 11 - tall], [x + dx + 3, y - 10]], shades(0x7a3fd0)));
  }
  // Karok: a kő fölött tartja a kezét, ütéskor előrelendíti.
  const push = swing > 0 ? 14 : swing < 0 ? -3 : 0;
  const lifted = swing < 0 ? 12 : 0;
  const stoneX = x + 23 + push;
  const stoneY = neck + 13 - lifted - dip * 2;
  layer((p) => p.line(x - 14, neck + 5, x - 20, neck + 23, robe[2], 7));
  layer((p) => p.ball(x - 17, neck + 28, 3.5, 4, pale));
  layer((p) => p.line(x + 10, neck + 5, stoneX - 11, stoneY + 7, robe[2], 7));
  layer((p) => p.ball(stoneX - 6, stoneY + 11, 3.5, 3.5, pale));
  layer((p) => {
    p.shape([[stoneX, stoneY - 13], [stoneX + 8, stoneY], [stoneX, stoneY + 12], [stoneX - 8, stoneY]], [0x150b24, 0x1f1236, 0x2c1a4c, 0x6a3fa0]);
    p.line(stoneX - 1, stoneY - 7, stoneX + 2, stoneY, 0xe9c8ff);
    p.line(stoneX + 2, stoneY, stoneX - 1, stoneY + 6, 0xc77dff);
  }, 0xa858ff);
}
