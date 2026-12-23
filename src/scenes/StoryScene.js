import * as Phaser from 'phaser';
import { introPages } from '../story/intro.js';
import { PICTURE } from '../story/pictures.js';
import { createButton, createLabel } from '../ui/widgets.js';

const LETTERS_PER_SECOND = 40;
const HEADER = 48; // hely felül a lapszámnak és a Kihagyás gombnak
const TEXT_SPACE = 170; // hely a kép alatt a szövegnek

// A történet képei. Koppintásra lapoz: ha a szöveg még íródik, előbb kiírja
// az egészet.
export class StoryScene extends Phaser.Scene {
  constructor() {
    super('StoryScene');
  }

  // pages: a mutatott lapok: { picture, text }. lastHint: az utolsó lap alján áll.
  init({ pages = introPages, lastHint = 'Koppints, és kezdődjön a kaland!' }) {
    this.pages = pages;
    this.lastHint = lastHint;
  }

  create() {
    this.picture = null;
    this.frame = this.add.rectangle(0, 0, PICTURE.width, PICTURE.height).setOrigin(0).setStrokeStyle(4, 0xffd166);
    this.text = createLabel(this, '', 21).setOrigin(0).setAlign('left').setLineSpacing(5);
    this.pageLabel = createLabel(this, '', 14, '#9aa3b5');
    this.hint = createLabel(this, '', 15, '#ffd166');
    this.tweens.add({ targets: this.hint, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    this.skipButton = createButton(this, 'Kihagyás', () => this.leave(), 'Q').setFontSize(14).setPadding(10, 8);

    this.input.on('pointerdown', (pointer, touched) => {
      if (touched.length === 0) this.advance(); // a gombokra koppintás nem lapoz
    });
    for (const key of ['SPACE', 'ENTER', 'E']) {
      this.input.keyboard.on(`keydown-${key}`, (event) => {
        if (!event.repeat) this.advance();
      });
    }

    this.showPage(0);
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  update(time, delta) {
    if (this.isWritten) return;
    this.letters += (LETTERS_PER_SECOND * delta) / 1000;
    this.writeText();
  }

  get isWritten() {
    return this.letters >= this.pages[this.page].text.length;
  }

  showPage(page) {
    this.page = page;
    this.letters = 0;
    if (this.picture) {
      this.tweens.killTweensOf(this.picture.getAll());
      this.picture.destroy();
    }
    this.picture = this.add.container(0, 0).setDepth(-1);
    this.pages[page].picture(this, this.picture);
    this.cameras.main.fadeIn(350, 27, 31, 42);
    this.pageLabel.setText(`${page + 1}/${this.pages.length}`);
    this.layout();
  }

  advance() {
    if (!this.isWritten) {
      this.letters = Infinity;
      this.writeText();
    } else if (this.page < this.pages.length - 1) {
      this.showPage(this.page + 1);
    } else {
      this.leave();
    }
  }

  // A sortörést a teljes szövegből számolja, így írás közben nem ugrálnak a szavak.
  writeText() {
    const lines = this.text.getWrappedText(this.pages[this.page].text).map((line) => line.trim());
    this.text.setText(lines.join('\n').slice(0, Math.floor(Math.min(this.letters, 9999))));
    const isLast = this.page === this.pages.length - 1;
    this.hint.setText(isLast ? this.lastHint : 'Koppints a folytatáshoz').setVisible(this.isWritten);
  }

  leave() {
    this.scene.stop();
    this.scene.wake('MapScene', { story: true });
  }

  layout() {
    const { width, height } = this.scale;
    const sideways = width > height; // fekvő képernyőn a szöveg a kép mellé kerül
    const roomX = sideways ? width / 2 - 24 : width - 16;
    const roomY = height - HEADER - (sideways ? 16 : TEXT_SPACE);
    const scale = Math.min(roomX / PICTURE.width, roomY / PICTURE.height, 1.6);
    const pictureWidth = PICTURE.width * scale;
    const x = sideways ? width / 2 - pictureWidth - 8 : (width - pictureWidth) / 2;
    for (const item of [this.picture, this.frame]) item.setPosition(x, HEADER).setScale(scale);

    const textWidth = sideways ? Math.min(width / 2 - 40, 460) : Math.min(width - 32, 560);
    const textX = sideways ? width / 2 + 24 : (width - textWidth) / 2;
    const textY = sideways ? HEADER + 24 : HEADER + PICTURE.height * scale + 16;
    this.text.setPosition(textX, textY).setWordWrapWidth(textWidth);
    this.hint.setPosition(textX + textWidth / 2, sideways ? textY + 190 : height - 20);
    this.pageLabel.setPosition(28, HEADER / 2);
    this.skipButton.setPosition(width - 64, HEADER / 2);
    this.writeText();
  }
}
