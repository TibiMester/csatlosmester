// Közös, egyszerű elemek: feliratok, gombok, figurák.
const FONT = 'sans-serif';
const UI_DEPTH = 2000;

export function createLabel(scene, text, size = 18, color = '#ffffff') {
  return scene.add
    .text(0, 0, text, { fontFamily: FONT, fontSize: `${size}px`, color, align: 'center', stroke: '#1b1f2a', strokeThickness: 4 })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(UI_DEPTH);
}

// Gomb érintésre, kattintásra vagy egy billentyűre (alapból az E).
export function createButton(scene, text, onPress, key = 'E') {
  const hasMouse = !window.matchMedia('(pointer: coarse)').matches;
  const button = scene.add
    .text(0, 0, hasMouse ? `${text} (${key})` : text, {
      fontFamily: FONT,
      fontSize: '22px',
      color: '#1b1f2a',
      backgroundColor: '#ffd166',
      padding: { x: 24, y: 14 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(UI_DEPTH)
    .setInteractive({ useHandCursor: true });

  button.on('pointerdown', onPress);
  scene.input.keyboard.on(`keydown-${key}`, (event) => {
    if (button.active && button.visible && !event.repeat) onPress();
  });
  return button;
}

// Ideiglenes figura: árnyék, test és fej. A (0, 0) pont a talpa.
// tree: beszélő fa, body a törzse, head a lombja. alpha: átlátszóság.
export function createFigure(scene, { body, head, scale = 1, tree = false, alpha = 1 }) {
  if (tree) return createTreeFigure(scene, { body, head }).setScale(scale);
  return scene.add
    .container(0, 0, [
      scene.add.ellipse(0, 0, 26, 13, 0x000000, 0.35),
      scene.add.rectangle(0, -15, 16, 26, body),
      scene.add.circle(0, -34, 8, head),
    ])
    .setScale(scale)
    .setAlpha(alpha);
}

function createTreeFigure(scene, { body, head }) {
  return scene.add.container(0, 0, [
    scene.add.ellipse(0, 0, 30, 14, 0x000000, 0.35),
    scene.add.rectangle(0, -10, 13, 22, body),
    scene.add.circle(-9, -28, 12, head),
    scene.add.circle(9, -28, 12, head),
    scene.add.circle(0, -37, 13, head),
    scene.add.circle(-3, -13, 2, 0xffffff),
    scene.add.circle(3, -13, 2, 0xffffff),
  ]);
}

export const HERO_LOOK = { body: 0xd1495b, head: 0xffd9b3 };
