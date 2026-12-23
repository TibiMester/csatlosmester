import * as Phaser from 'phaser';
import { ArcheryTrial } from '../recruit/ArcheryTrial.js';
import { DefenseTrial } from '../recruit/DefenseTrial.js';
import { LightTrial } from '../recruit/LightTrial.js';
import { SneakTrial } from '../recruit/SneakTrial.js';
import { WhirlTrial } from '../recruit/WhirlTrial.js';
import { HERO_LOOK, animateFigure, createButton, createFigure, createLabel } from '../ui/widgets.js';

const HUD_HEIGHT = 120;

// A kasztok próbái. Új mini játék hozzáadásához ide kell felvenni.
const TRIALS = {
  defense: DefenseTrial,
  archery: ArcheryTrial,
  light: LightTrial,
  whirl: WhirlTrial,
  sneak: SneakTrial,
};

// Toborzás. Ami minden próbában közös, az itt van: a bevezető, a csíkok, a
// feliratok és a befejezés. A mini játékok a recruit/ mappában vannak.
export class RecruitScene extends Phaser.Scene {
  constructor() {
    super('RecruitScene');
  }

  init({ creature, onResult }) {
    this.onResult = onResult; // azonnal szól a térképnek, hogy menthesse az eredményt
    this.creature = creature;
    this.playing = false;
  }

  create() {
    const { name, look, texts, trial } = this.creature;
    this.trial = new TRIALS[trial](this);

    // Minden, ami az arénában van, egy közös tárolóba kerül, így egyszerre
    // méretezhető a képernyőhöz.
    this.creatureFigure = createFigure(this, look).setAngle(80).setAlpha(0.7);
    this.creatureFigure.setPosition(this.trial.creaturePos.x, this.trial.creaturePos.y);
    this.heroFigure = createFigure(this, HERO_LOOK);
    this.figures = this.add.container(0, 0, [this.creatureFigure, this.heroFigure]);
    const { background, foreground = [] } = this.trial;
    this.arena = this.add.container(0, 0, [...background, this.figures, ...foreground]).setDepth(-1);

    this.bars = this.add.graphics();
    this.trustLabel = createLabel(this, this.trial.progressLabel ?? 'Bizalom', 14);
    this.lifeLabel = createLabel(this, this.trial.lifeLabel ?? `${name} életereje`, 14);
    this.banner = createLabel(this, texts.intro, 18);
    this.button = createButton(this, texts.accept, () => this.start());

    this.placeHero();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  start() {
    this.button.destroy();
    this.banner.setText(this.creature.texts.start);
    this.playing = true;
  }

  update(time, delta) {
    if (!this.playing) return;
    const events = this.trial.update(Math.min(delta, 50) / 1000);
    this.placeHero();
    this.drawBars();
    for (const event of events) this.show(event);
  }

  // Megjeleníti, ami a próbában történt.
  show(event) {
    const { name, texts } = this.creature;
    this.trial.show(event); // ami csak erre a mini játékra jellemző
    switch (event.type) {
      case 'hit':
        this.cameras.main.shake(150, 0.008);
        break;
      case 'together':
        this.banner.setText(texts.together ?? `${name} feláll, és melletted harcol!`);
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
    const { name, texts } = this.creature;
    const figure = this.creatureFigure;
    this.playing = false;
    this.onResult(won);
    this.trial.end();

    if (won) {
      this.tweens.add({ targets: figure, ...this.placeBesideHero(figure), angle: 0, alpha: 1, duration: 700 });
      this.banner.setText(`${texts.joins}\n${name} mostantól a csatlósod!`);
    } else {
      this.tweens.add({ targets: figure, angle: 0, x: this.trial.width / 2, y: figure.y - 200, alpha: 0, duration: 900 });
      this.banner.setText(`${texts.lost ?? `${name} elmenekült.`}\nEgy idő múlva máshol bukkan fel újra.`);
    }

    // Kis szünet, hogy a kapkodó ujj ne nyomja meg véletlenül a gombot.
    this.time.delayedCall(900, () => {
      this.button = createButton(this, 'Tovább', () => {
        this.scene.stop();
        this.scene.wake('MapScene', { creature: this.creature, won });
      });
      this.layout();
    });
  }

  // Hová álljon a lény a győzelem után: közelebb a hőshöz, de ne takarja el.
  placeBesideHero(figure) {
    const { x, y } = this.trial.heroPos;
    const tooClose = Math.hypot(figure.x - x, figure.y - y) < 60;
    if (tooClose) return { x: x + (x > 0 ? -45 : 45), y };
    return { x: figure.x + (x - figure.x) * 0.3, y: figure.y + (y - figure.y) * 0.3 };
  }

  placeHero() {
    const { x, y } = this.trial.heroPos;
    animateFigure(this.heroFigure, x - this.heroFigure.x, y - this.heroFigure.y);
    this.heroFigure.setPosition(x, y);
    this.figures.sort('y'); // aki lejjebb áll, az van elöl
  }

  drawBars() {
    const { state, maxLife, progress = state.trust / 100 } = this.trial;
    const width = Math.min(170, this.scale.width / 2 - 24);
    const center = this.scale.width / 2;
    const g = this.bars.clear();
    const bar = (x, ratio, color) => {
      g.fillStyle(0x000000, 0.5).fillRect(x, 34, width, 12);
      g.fillStyle(color).fillRect(x, 34, width * ratio, 12);
    };
    bar(center - width - 8, progress, 0xffd166);
    bar(center + 8, state.life / maxLife, 0xe5534b);
    this.trustLabel.setPosition(center - width / 2 - 8, 20);
    this.lifeLabel.setPosition(center + width / 2 + 8, 20);
  }

  layout() {
    const { width, height } = this.scale;
    const areaHeight = height - HUD_HEIGHT;
    this.arena
      .setPosition(width / 2, HUD_HEIGHT + areaHeight / 2)
      .setScale(Math.min(width / this.trial.width, areaHeight / this.trial.height, 1.5));
    this.banner.setPosition(width / 2, 84).setWordWrapWidth(width - 24);
    if (this.button.active) {
      // Fekvő képernyőn a gomb oldalra kerül, hogy ne takarja a pályát.
      const sideways = width > height;
      this.button.setPosition(sideways ? width - 110 : width / 2, height - 50);
    }
    this.drawBars();
  }
}
