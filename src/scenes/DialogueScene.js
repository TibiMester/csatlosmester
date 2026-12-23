import * as Phaser from 'phaser';
import { updateStory } from '../quests.js';
import { describeSpeaker } from '../story/characters.js';
import { dialogueOf } from '../story/dialogues.js';
import { createFigure, createLabel } from '../ui/widgets.js';

const LETTERS_PER_SECOND = 55;
const PANEL_HEIGHT = 178;
const MAX_WIDTH = 640;
const TEXT_LEFT = 78; // eddig tart a beszélő képe
const TREE_SCALE = 1.4; // a beszélő fák mérete, így fér a lombjuk a szöveg mellé
const CHOICE_KEYS = ['ONE', 'TWO', 'THREE'];

// A beszélő kétszeres méretben látszik, de a nagyok így nem férnének be.
function portraitScale({ tree, height = 0, scale = 1 }) {
  if (tree) return TREE_SCALE;
  return height > 70 ? 1 : 2 * Math.sqrt(scale);
}

// Párbeszéd a megállított térkép fölött. Koppintásra jön a következő mondat, a
// végén gombokkal lehet választani.
export class DialogueScene extends Phaser.Scene {
  constructor() {
    super('DialogueScene');
  }

  init({ state, characterId }) {
    this.state = state;
    const { lines, choices, effect } = dialogueOf(state, characterId);
    this.lines = lines;
    this.choices = choices;
    this.effect = effect;
  }

  create() {
    this.shade = this.add.rectangle(0, 0, 10, 10, 0x000000, 0.35).setOrigin(0);
    this.panel = this.add.rectangle(0, 0, 10, PANEL_HEIGHT, 0x1b1f2a, 0.96).setOrigin(0).setStrokeStyle(3, 0xffd166);
    this.nameLabel = createLabel(this, '', 16, '#ffd166').setOrigin(0);
    this.text = createLabel(this, '', 18).setOrigin(0).setAlign('left');
    this.hint = createLabel(this, 'Koppints a folytatáshoz', 13, '#9aa3b5').setOrigin(1, 1);
    this.buttons = [];
    this.showLine(0);

    this.input.on('pointerdown', (pointer, touched) => {
      if (touched.length === 0) this.advance();
    });
    for (const key of ['SPACE', 'ENTER', 'E']) {
      this.input.keyboard.on(`keydown-${key}`, (event) => {
        if (!event.repeat) this.advance();
      });
    }
    CHOICE_KEYS.forEach((key, i) => {
      this.input.keyboard.on(`keydown-${key}`, () => {
        if (this.buttons[i]) this.choose(this.choices[i]);
      });
    });
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  update(time, delta) {
    if (this.isWritten) return;
    this.letters += (LETTERS_PER_SECOND * delta) / 1000;
    this.writeText();
  }

  get isWritten() {
    return this.letters >= this.lines[this.index][1].length;
  }

  showLine(index) {
    this.index = index;
    this.letters = 0;
    const { name, look } = describeSpeaker(this.state, this.lines[index][0]);
    this.nameLabel.setText(name);
    this.figure?.destroy();
    this.figure = createFigure(this, { ...look, art: look.art && { ...look.art, isUnarmed: true }, scale: portraitScale(look) }).setDepth(1);
    this.layout();
  }

  advance() {
    if (this.buttons.length > 0) return; // választani kell
    if (!this.isWritten) {
      this.letters = Infinity;
      this.writeText();
    } else if (this.index < this.lines.length - 1) this.showLine(this.index + 1);
    else this.leave();
  }

  // A sortörést a teljes szövegből számolja, így írás közben nem ugrálnak a szavak.
  writeText() {
    const lines = this.text.getWrappedText(this.lines[this.index][1]).map((line) => line.trim());
    this.text.setText(lines.join('\n').slice(0, Math.floor(Math.min(this.letters, 9999))));
    const isLast = this.index === this.lines.length - 1;
    if (this.isWritten && isLast && this.choices && this.buttons.length === 0) this.showChoices();
    this.hint.setVisible(this.isWritten && this.buttons.length === 0);
  }

  showChoices() {
    this.buttons = this.choices.map((choice) => {
      const button = createLabel(this, choice.text, 17, '#1b1f2a')
        .setStroke('#1b1f2a', 0)
        .setBackgroundColor('#ffd166')
        .setPadding(14, 11)
        .setInteractive({ useHandCursor: true });
      return button.on('pointerdown', () => this.choose(choice));
    });
    this.placeButtons();
  }

  // A válasz után még jöhet pár mondat, aztán a válasz hatása.
  choose({ lines, effect }) {
    for (const button of this.buttons) button.destroy();
    this.buttons = [];
    this.choices = null;
    this.lines = lines;
    this.effect = effect;
    this.showLine(0);
  }

  leave() {
    const news = this.effect?.(this.state);
    const task = updateStory(this.state);
    this.scene.stop();
    this.scene.resume('MapScene', { message: news ?? task });
  }

  layout() {
    const { width, height } = this.scale;
    const panelWidth = Math.min(width - 12, MAX_WIDTH);
    this.left = (width - panelWidth) / 2;
    this.top = height - PANEL_HEIGHT - 8;
    this.shade.setSize(width, height);
    this.panel.setPosition(this.left, this.top).setSize(panelWidth, PANEL_HEIGHT);
    this.figure.setPosition(this.left + 38, this.top + 110);
    this.nameLabel.setPosition(this.left + TEXT_LEFT, this.top + 12);
    this.text.setPosition(this.left + TEXT_LEFT, this.top + 38).setWordWrapWidth(panelWidth - TEXT_LEFT - 12);
    this.hint.setPosition(this.left + panelWidth - 12, this.top + PANEL_HEIGHT - 6);
    this.writeText();
    this.placeButtons();
  }

  // A válaszok a szövegdoboz fölött, egymás alatt.
  placeButtons() {
    let y = this.top - 12;
    for (const button of [...this.buttons].reverse()) {
      button.setWordWrapWidth(this.panel.width - 40);
      button.setPosition(this.scale.width / 2, y - button.height / 2);
      y -= button.height + 10;
    }
  }
}
