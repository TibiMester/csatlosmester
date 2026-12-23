import * as Phaser from 'phaser';
import { races } from '../battle/races.js';
import { questLog } from '../quests.js';
import { createButton, createLabel } from '../ui/widgets.js';

const HEADER = 50;
const MAX_WIDTH = 560;

// A küldetésnapló: a négy nép fényei, a teendők és a kész küldetések.
export class QuestScene extends Phaser.Scene {
  constructor() {
    super('QuestScene');
  }

  init({ state }) {
    this.state = state;
  }

  create() {
    this.title = createLabel(this, 'Küldetések', 22, '#ffd166');
    this.closeButton = createButton(this, 'Vissza', () => this.leave(), 'Q').setFontSize(14).setPadding(10, 8);
    this.lights = Object.entries(races).map(([race, { name, color }]) => {
      const isLit = this.state.story.lights.includes(race);
      return {
        gem: this.add.star(0, 0, 4, 9, 17, isLit ? color : 0x2c3346).setStrokeStyle(2, isLit ? 0xffffff : 0x59627a),
        label: createLabel(this, name, 13, isLit ? '#ffffff' : '#9aa3b5'),
      };
    });
    const log = questLog(this.state);
    this.entries = log.map(({ name, isMain, task }) => [
      createLabel(this, `${task ? '' : '✓ '}${name}${isMain ? ' (fő küldetés)' : ''}`, 17, task ? '#ffd166' : '#7ee081').setOrigin(0),
      ...(task ? [createLabel(this, task, 16).setOrigin(0).setAlign('left')] : []),
    ]);
    if (log.length === 0) this.entries = [[createLabel(this, 'Még nincs küldetésed. Beszélj azzal, akinek felkiáltójel van a feje fölött!', 16).setOrigin(0).setAlign('left')]];
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  leave() {
    this.scene.stop();
    this.scene.wake('MapScene', { closed: true });
  }

  layout() {
    const { width } = this.scale;
    const columnWidth = Math.min(width - 32, MAX_WIDTH);
    const left = (width - columnWidth) / 2;
    this.title.setPosition(width / 2, HEADER / 2);
    this.closeButton.setPosition(width - 48, HEADER / 2);
    this.lights.forEach(({ gem, label }, i) => {
      const x = left + ((i + 0.5) * columnWidth) / this.lights.length;
      gem.setPosition(x, HEADER + 26);
      label.setPosition(x, HEADER + 56);
    });
    let y = HEADER + 84;
    for (const entry of this.entries) {
      for (const label of entry) {
        label.setWordWrapWidth(columnWidth).setPosition(left, y);
        y += label.height + 2;
      }
      y += 14;
    }
  }
}
