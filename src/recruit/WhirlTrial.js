import { Controls } from '../ui/Controls.js';
import { drawShadows, floatText, ring } from './effects.js';
import { FIELD } from './field.js';
import { MAX_LIFE, SPIN_RADIUS, SPIN_REST, createWhirl, requestSpin, stepWhirl } from './whirl.js';

const BIG_SPIN = 3; // ennyi árnytól ír ki dicséretet

// Közelharcos: „Forgószél”. A hős a joystickkal vagy a billentyűkkel mozog,
// és akkor pördül meg, amikor a játékos felemeli az ujját (gépen: szóköz).
export class WhirlTrial {
  constructor(scene) {
    this.scene = scene;
    this.state = createWhirl();
    this.maxLife = MAX_LIFE;
    this.lifeLabel = 'A te életerőd';
    this.width = FIELD.width;
    this.height = FIELD.height;
    this.creaturePos = this.state.ally;
    this.heroPos = this.state.hero;

    this.rangeGraphics = scene.add.graphics();
    this.shadowGraphics = scene.add.graphics();
    this.background = [
      scene.add.rectangle(0, 0, FIELD.width, FIELD.height, 0x6b4a35).setStrokeStyle(3, 0x452f21),
      this.rangeGraphics,
      this.shadowGraphics,
    ];

    this.controls = new Controls(scene);
    this.wasHeld = false;
    scene.input.keyboard.on('keydown-SPACE', (event) => {
      if (scene.playing && !event.repeat) requestSpin(this.state);
    });
  }

  update(seconds) {
    const direction = this.controls.read();
    const { isHeld } = this.controls.joystick;
    if (this.wasHeld && !isHeld) requestSpin(this.state); // most emelte fel az ujját
    this.wasHeld = isHeld;

    const events = stepWhirl(this.state, direction, seconds);
    const { ally, safe, shadows } = this.state;
    drawShadows(this.shadowGraphics, shadows);
    this.drawRange();
    this.scene.creatureFigure.setPosition(ally.x, ally.y);
    // Amíg nem sebezhető, a hős villog.
    this.scene.heroFigure.setAlpha(safe > 0 && Math.floor(safe * 10) % 2 === 0 ? 0.4 : 1);
    return events;
  }

  // Ha kész a pörgés, halvány kör mutatja, meddig ér el. Ha nem, csík mutatja,
  // mennyit kell még várni.
  drawRange() {
    const { hero, ally, rest, phase } = this.state;
    const g = this.rangeGraphics.clear();
    if (rest > 0) {
      g.fillStyle(0x000000, 0.5).fillRect(hero.x - 20, hero.y + 9, 40, 6);
      g.fillStyle(0xffffff).fillRect(hero.x - 20, hero.y + 9, 40 * (1 - rest / SPIN_REST), 6);
      return;
    }
    for (const { x, y } of phase === 'alone' ? [hero] : [hero, ally]) {
      g.fillStyle(0xffd166, 0.1).fillCircle(x, y, SPIN_RADIUS);
      g.lineStyle(2, 0xffd166, 0.5).strokeCircle(x, y, SPIN_RADIUS);
    }
  }

  show(event) {
    if (event.type !== 'spin') return;
    const { scene } = this;
    const { hero, ally } = this.state;
    this.swing(hero, 0xffd166);
    if (event.withAlly) this.swing(ally, 0xff9f45);
    for (const { x, y } of event.killed) ring(scene, x, y, 22, 0xc77dff);
    if (event.killed.length >= BIG_SPIN) {
      const x = Math.max(-110, Math.min(110, hero.x)); // a pálya szélén se lógjon ki
      floatText(scene, x, hero.y - 60, `${event.killed.length} egyszerre!`, '#ffd166');
    }
  }

  // Körbeforduló kardcsapás.
  swing({ x, y }, color) {
    const blade = this.scene.add.graphics().setPosition(x, y);
    blade.fillStyle(color, 0.55).slice(0, 0, SPIN_RADIUS, 0, 1.2).fillPath();
    blade.lineStyle(4, color).strokeCircle(0, 0, SPIN_RADIUS);
    this.scene.arena.add(blade);
    this.scene.tweens.add({ targets: blade, angle: 360, alpha: 0.2, duration: 320, onComplete: () => blade.destroy() });
  }

  end() {
    this.controls.release();
    this.shadowGraphics.clear();
    this.rangeGraphics.clear();
    this.scene.heroFigure.setAlpha(1);
  }
}
