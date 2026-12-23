import { CREATURE_POS, FIELD, HERO_POS, MAX_LIFE, RELOAD, createArchery, shoot, stepArchery } from './archery.js';
import { arrow, drawShadows, ring } from './effects.js';

const CHEST = 22; // a nyíl a figura mellkasától indul, nem a talpától

// Távolsági: „Közös célzás”. A játékos az árnyakra koppint vagy kattint.
export class ArcheryTrial {
  constructor(scene) {
    this.scene = scene;
    this.state = createArchery();
    this.maxLife = MAX_LIFE;
    this.width = FIELD.width;
    this.height = FIELD.height;
    this.creaturePos = CREATURE_POS;
    this.heroPos = HERO_POS;

    this.shadowGraphics = scene.add.graphics();
    this.reloadGraphics = scene.add.graphics();
    this.background = [
      scene.add.rectangle(0, 0, FIELD.width, FIELD.height, 0x35506b).setStrokeStyle(3, 0x22364a),
      this.shadowGraphics,
      this.reloadGraphics,
    ];
    scene.input.on('pointerdown', this.onTap, this);
  }

  onTap(pointer, touchedObjects) {
    if (!this.scene.playing || touchedObjects.length > 0) return;
    const { arena } = this.scene;
    const x = (pointer.x - arena.x) / arena.scaleX;
    const y = (pointer.y - arena.y) / arena.scaleY;
    for (const event of shoot(this.state, x, y)) this.show(event);
  }

  update(seconds) {
    const events = stepArchery(this.state, seconds);
    drawShadows(this.shadowGraphics, this.state.shadows);
    this.drawReload();
    return events;
  }

  // Kis csík a hős alatt: ha megtelt, újra lehet lőni.
  drawReload() {
    const ready = 1 - this.state.reload / RELOAD;
    const x = HERO_POS.x - 18;
    const y = HERO_POS.y + 12;
    this.reloadGraphics.clear();
    this.reloadGraphics.fillStyle(0x000000, 0.4).fillRect(x, y, 36, 5);
    this.reloadGraphics.fillStyle(ready === 1 ? 0xffd166 : 0xffffff).fillRect(x, y, 36 * ready, 5);
  }

  show(event) {
    if (event.type === 'shot') {
      const byHero = event.shooter === 'hero';
      const from = byHero ? HERO_POS : CREATURE_POS;
      const color = byHero ? 0xffd166 : 0x9be7ff;
      arrow(this.scene, { x: from.x, y: from.y - CHEST }, event, color);
      ring(this.scene, event.x, event.y, 22, color);
    }
    if (event.type === 'miss') ring(this.scene, event.x, event.y, 12, 0x9aa5b1);
  }

  end() {
    this.shadowGraphics.clear();
    this.reloadGraphics.clear();
  }
}
