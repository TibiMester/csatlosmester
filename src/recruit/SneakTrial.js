import { Controls } from '../ui/Controls.js';
import { floatText, ring } from './effects.js';
import { FIELD } from './field.js';
import { ALERT_TIME, CAGE, HERO_START, HIDEOUT_TOP, KEY_COUNT, MAX_LIFE, VIEW_ANGLE, VIEW_DISTANCE, createSneak, stepSneak } from './sneak.js';

// Orgyilkos: „Lopakodás”. A hős a joystickkal vagy a billentyűkkel oson.
export class SneakTrial {
  constructor(scene) {
    this.scene = scene;
    this.state = createSneak();
    this.maxLife = MAX_LIFE;
    this.lifeLabel = 'A te életerőd';
    this.progressLabel = 'Hátralévő idő';
    this.width = FIELD.width;
    this.height = FIELD.height;
    this.creaturePos = this.state.ally;
    this.heroPos = this.state.hero;

    this.guardGraphics = scene.add.graphics();
    this.alertGraphics = scene.add.graphics();
    this.cage = this.createCage();
    this.background = [
      scene.add.rectangle(0, 0, FIELD.width, FIELD.height, 0x34405e).setStrokeStyle(3, 0x1f2740),
      this.guardGraphics,
      ...this.createHideout(), // a fénycsóvák fölött, mert ide nem látnak be
    ];
    this.foreground = [this.cage, this.alertGraphics];

    this.controls = new Controls(scene);
    this.draw();
  }

  update(seconds) {
    const events = stepSneak(this.state, this.controls.read(), seconds);
    this.draw();
    return events;
  }

  // Itt a bal oldali csík nem a bizalmat, hanem a fogyó időt mutatja.
  get progress() {
    return 1 - this.state.trust / 100;
  }

  createHideout() {
    const height = FIELD.height / 2 - HIDEOUT_TOP;
    const y = HIDEOUT_TOP + height / 2;
    return [
      this.scene.add.rectangle(0, y, FIELD.width, height, 0x2f5d46).setStrokeStyle(3, 0x1f4030),
      this.scene.add.text(115, y, 'Búvóhely', { fontFamily: 'sans-serif', fontSize: '16px', color: '#a8d5b5' }).setOrigin(0.5),
    ];
  }

  createCage() {
    const cage = this.scene.add.graphics().setPosition(CAGE.x + 20, CAGE.y); // a fekvő lény jobbra nyúlik el
    cage.lineStyle(3, 0xaab2c0).strokeRect(-36, -42, 72, 56);
    for (let x = -24; x <= 24; x += 12) cage.lineBetween(x, -42, x, 14);
    return cage;
  }

  draw() {
    const { guards, keys } = this.state;
    const g = this.guardGraphics.clear();
    const marks = this.alertGraphics.clear();

    for (const { x, y, angle, alert } of guards) {
      g.fillStyle(alert > 0 ? 0xff8c42 : 0xffe066, 0.35);
      g.slice(x, y, VIEW_DISTANCE, angle - VIEW_ANGLE, angle + VIEW_ANGLE).fillPath();
    }
    for (const { x, y } of keys) {
      g.lineStyle(4, 0xffd166).strokeCircle(x - 7, y, 6);
      g.lineBetween(x - 1, y, x + 13, y).lineBetween(x + 7, y, x + 7, y + 6).lineBetween(x + 12, y, x + 12, y + 6);
    }
    for (const { x, y, alert } of guards) {
      g.fillStyle(0x000000, 0.35).fillEllipse(x, y, 26, 13);
      g.fillStyle(0x8a94a6).fillRect(x - 8, y - 28, 16, 26);
      g.fillStyle(0xdfe5ee).fillCircle(x, y - 34, 8);
      if (alert > 0) this.drawAlert(marks, x, y - 62, alert / ALERT_TIME);
    }
  }

  // Az őr feje fölötti „!”: alulról telik meg pirossal.
  drawAlert(g, x, y, ratio) {
    g.fillStyle(0xffffff).fillRect(x - 4, y - 14, 8, 28);
    g.fillStyle(0xe5383b).fillRect(x - 4, y + 14 - 28 * ratio, 8, 28 * ratio);
    g.fillStyle(0x34405e).fillRect(x - 4, y + 4, 8, 3); // rés a felkiáltójel pontja fölött
  }

  show(event) {
    const { scene } = this;
    switch (event.type) {
      case 'key':
        floatText(scene, event.at.x, event.at.y - 20, `${event.count}/${KEY_COUNT} kulcs`, '#ffd166');
        break;
      case 'hit':
        floatText(scene, Math.max(-110, Math.min(110, event.at.x)), event.at.y - 55, 'Észrevettek!', '#ff8c8c');
        ring(scene, HERO_START.x, HERO_START.y - 15, 45, 0xffffff); // ide került vissza a hős
        break;
    }
  }

  end() {
    this.controls.release();
    this.guardGraphics.clear();
    this.alertGraphics.clear();
    this.cage.setVisible(false);
  }
}
