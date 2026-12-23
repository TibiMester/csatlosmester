import { PERSON_ORIGIN, addPerson } from '../art/textures.js';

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

// Figura az árnyékával. A (0, 0) pont a talpa.
// art: { race, role }: pixel art figura (art/people.js). Akinek még nincs, az
// egyszerű forma: test és fej.
// tree: beszélő fa, body a törzse, head a lombja. alpha: átlátszóság.
export function createFigure(scene, { body, head, scale = 1, tree = false, alpha = 1, art = null }) {
  if (art) return createPerson(scene, art).setScale(scale).setAlpha(alpha);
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

function createPerson(scene, art) {
  const sheet = addPerson(scene, art, 'front');
  const sprite = scene.add.sprite(0, 0, sheet, 0).setOrigin(PERSON_ORIGIN.x, PERSON_ORIGIN.y);
  // Véletlen ütemben lélegeznek, hogy ne egyszerre mozogjanak.
  sprite.play({ key: `${sheet}-idle`, startFrame: Math.random() < 0.5 ? 0 : 1 });
  const figure = scene.add.container(0, 0, [scene.add.ellipse(0, 0, 30, 13, 0x000000, 0.35), sprite]);
  return Object.assign(figure, { person: { art, sprite, side: 'front' } });
}

// Pixel art figura mozgatása. (dx, dy): merre megy a képernyőn; (0, 0): megáll,
// és arra néz tovább, amerre addig ment.
export function animateFigure({ person }, dx, dy) {
  if (!person) return;
  const isWalking = dx !== 0 || dy !== 0;
  if (Math.abs(dy) > 0.05 * Math.abs(dx)) person.side = dy < 0 ? 'back' : 'front';
  if (Math.abs(dx) > 0.05 * Math.abs(dy)) person.sprite.setFlipX(dx < 0);
  const sheet = addPerson(person.sprite.scene, person.art, person.side);
  person.sprite.play(`${sheet}-${isWalking ? 'walk' : 'idle'}`, true);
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

export const HERO_LOOK = { body: 0xd1495b, head: 0xffd9b3, art: { race: 'human', role: 'hero' } };
