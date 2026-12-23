import * as Phaser from 'phaser';
import { creatures } from '../creatures.js';
import { ARENA_RADIUS, MAX_LIFE, SLAM_RADIUS, createDefense, stepDefense } from '../recruit/defense.js';
import { Controls } from '../ui/Controls.js';
import { HERO_LOOK, createButton, createFigure, createLabel } from '../ui/widgets.js';

const HUD_HEIGHT = 120;

// Toborzás: a „Vállvetve” próba. A szabályok a recruit/defense.js fájlban
// vannak, itt csak a megjelenítés és az irányítás.
export class RecruitScene extends Phaser.Scene {
  constructor() {
    super('RecruitScene');
  }

  init({ creatureId }) {
    this.creatureId = creatureId;
    this.creature = creatures[creatureId];
    this.defense = createDefense();
    this.playing = false;
  }

  create() {
    const { name, look } = this.creature;

    // Minden, ami az arénában van, egy közös tárolóba kerül, így egyszerre
    // méretezhető a képernyőhöz.
    this.shadowGraphics = this.add.graphics();
    this.creatureFigure = createFigure(this, look).setAngle(80).setAlpha(0.7);
    this.heroFigure = createFigure(this, HERO_LOOK);
    this.figures = this.add.container(0, 0, [this.creatureFigure, this.heroFigure]);
    this.arena = this.add.container(0, 0, [
      this.add.circle(0, 0, ARENA_RADIUS + 15, 0x3d5a3a).setStrokeStyle(3, 0x243524),
      this.shadowGraphics,
      this.figures,
    ]);

    this.bars = this.add.graphics();
    this.trustLabel = createLabel(this, 'Bizalom', 14);
    this.lifeLabel = createLabel(this, `${name} életereje`, 14);
    this.banner = createLabel(this, `${name} megsebesült, és árnyak közelednek!\nFuss az árnyaknak, hogy elűzd őket.`, 18);
    this.button = createButton(this, 'Megvédem!', () => this.start());

    this.controls = new Controls(this);
    this.placeHero();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  start() {
    this.button.destroy();
    this.banner.setText('Védd meg!');
    this.playing = true;
  }

  update(time, delta) {
    if (!this.playing) return;
    const direction = this.controls.read();
    const events = stepDefense(this.defense, direction, Math.min(delta, 50) / 1000);
    this.placeHero();
    this.drawShadows();
    this.drawBars();
    for (const event of events) this.show(event);
  }

  // Megjeleníti, ami a próbában történt.
  show(event) {
    const { name } = this.creature;
    switch (event.type) {
      case 'repel':
        this.ring(event.x, event.y, 22, 0xc77dff);
        break;
      case 'hit':
        this.cameras.main.shake(150, 0.008);
        break;
      case 'slam':
        this.ring(0, 0, SLAM_RADIUS, 0xffd166);
        break;
      case 'together':
        this.banner.setText(`${name} feláll, és melletted harcol!`);
        this.tweens.add({ targets: this.creatureFigure, angle: 0, alpha: 1, duration: 400, ease: 'Back.easeOut' });
        break;
      case 'final':
        this.banner.setText('Az utolsó roham! Együtt sikerülni fog!');
        break;
      case 'won':
        this.finish(true);
        break;
      case 'lost':
        this.finish(false);
        break;
    }
  }

  finish(won) {
    const { name } = this.creature;
    this.playing = false;
    this.controls.release();
    this.shadowGraphics.clear();

    if (won) {
      // A lény odalép a hőshöz.
      const { x, y } = this.defense.hero;
      this.tweens.add({ targets: this.creatureFigure, x: x * 0.3, y: y * 0.3, duration: 700 });
      this.banner.setText(`„Megvédtél. Veled tartok!”\n${name} mostantól a csatlósod!`);
    } else {
      this.tweens.add({ targets: this.creatureFigure, angle: 0, x: ARENA_RADIUS, y: -ARENA_RADIUS, alpha: 0, duration: 900 });
      this.banner.setText(`${name} elmenekült.\nEgy idő múlva máshol bukkan fel újra.`);
    }

    // Kis szünet, hogy a kapkodó ujj ne nyomja meg véletlenül a gombot.
    this.time.delayedCall(900, () => {
      this.button = createButton(this, 'Tovább', () => {
        this.scene.stop();
        this.scene.wake('MapScene', { creatureId: this.creatureId, won });
      });
      this.layout();
    });
  }

  placeHero() {
    this.heroFigure.setPosition(this.defense.hero.x, this.defense.hero.y);
    this.figures.sort('y'); // aki lejjebb áll, az van elöl
  }

  drawShadows() {
    const g = this.shadowGraphics.clear();
    for (const { x, y } of this.defense.shadows) {
      g.fillStyle(0x2b1040).fillCircle(x, y, 13);
      g.fillStyle(0xff4d6d).fillCircle(x - 4, y - 3, 2.5).fillCircle(x + 4, y - 3, 2.5);
    }
  }

  // Táguló, elhalványuló kör.
  ring(x, y, radius, color) {
    const circle = this.add.circle(x, y, radius).setStrokeStyle(4, color).setScale(0.3);
    this.arena.add(circle);
    this.tweens.add({ targets: circle, scale: 1, alpha: 0, duration: 350, onComplete: () => circle.destroy() });
  }

  drawBars() {
    const width = Math.min(170, this.scale.width / 2 - 24);
    const center = this.scale.width / 2;
    const g = this.bars.clear();
    const bar = (x, ratio, color) => {
      g.fillStyle(0x000000, 0.5).fillRect(x, 34, width, 12);
      g.fillStyle(color).fillRect(x, 34, width * ratio, 12);
    };
    bar(center - width - 8, this.defense.trust / 100, 0xffd166);
    bar(center + 8, this.defense.life / MAX_LIFE, 0xe5534b);
    this.trustLabel.setPosition(center - width / 2 - 8, 20);
    this.lifeLabel.setPosition(center + width / 2 + 8, 20);
  }

  layout() {
    const { width, height } = this.scale;
    const size = (ARENA_RADIUS + 20) * 2;
    this.arena
      .setPosition(width / 2, HUD_HEIGHT + (height - HUD_HEIGHT) / 2)
      .setScale(Math.min(width / size, (height - HUD_HEIGHT) / size, 1.5));
    this.banner.setPosition(width / 2, 84).setWordWrapWidth(width - 24);
    if (this.button.active) this.button.setPosition(width / 2, height - 50);
    this.drawBars();
  }
}
