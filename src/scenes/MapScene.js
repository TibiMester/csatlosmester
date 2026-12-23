import * as Phaser from 'phaser';
import { creatures } from '../creatures.js';
import { createGameState, flee, recruit, returnCreatures, visibleCreatures } from '../gameState.js';
import { gridToScreen } from '../iso.js';
import { startMap, TILE } from '../maps/startMap.js';
import { moveHero } from '../movement.js';
import { Controls } from '../ui/Controls.js';
import { HERO_LOOK, createButton, createFigure, createLabel } from '../ui/widgets.js';

const HERO_SPEED = 170; // képernyőpont másodpercenként
const RECRUIT_DISTANCE = 1.5; // ennyi mezőről lehet toborozni

const TILE_COLORS = {
  [TILE.GRASS]: 0x5fa052,
  [TILE.WATER]: 0x3a7bd5,
  [TILE.ROCK]: 0x8a8d93,
};

// A kalandtérkép: itt sétál a hős, és itt talál csatlósokat.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  create() {
    this.state = createGameState();
    this.tiles = startMap.tiles;
    this.drawMap();

    this.heroPos = { ...startMap.heroStart };
    this.hero = createFigure(this, HERO_LOOK);
    this.placeFigure(this.hero, this.heroPos);
    this.cameras.main.startFollow(this.hero, true);

    this.controls = new Controls(this);
    this.teamLabel = createLabel(this, '', 18, '#ffd166');
    this.message = createLabel(this, '', 18);
    this.recruitButton = createButton(this, 'Toborzás', () => this.startRecruiting());

    this.creatureFigures = [];
    this.refreshCreatures();
    this.updateRecruitButton();

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.on('wake', (sys, result) => this.onRecruitEnd(result));
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  update(time, delta) {
    const seconds = Math.min(delta, 50) / 1000; // akadozásnál se ugorjon nagyot
    this.state.playTime += seconds;

    const { x, y } = this.controls.read();
    if (x !== 0 || y !== 0) {
      const distance = HERO_SPEED * seconds;
      this.heroPos = moveHero(this.tiles, this.heroPos, x * distance, y * distance);
      this.placeFigure(this.hero, this.heroPos);
    }

    for (const id of returnCreatures(this.state)) {
      this.refreshCreatures();
      this.showMessage(`${creatures[id].name} újra felbukkant valahol a térképen!`);
    }
    this.updateRecruitButton();
  }

  // Újrarajzolja a térképen látható lényeket és a csapat névsorát.
  refreshCreatures() {
    for (const { figure } of this.creatureFigures) figure.destroy();
    this.creatureFigures = visibleCreatures(this.state).map((creature) => {
      const figure = createFigure(this, creatures[creature.id].look);
      this.placeFigure(figure, creature);
      return { ...creature, figure };
    });
    const names = this.state.team.map((id) => creatures[id].name);
    this.teamLabel.setText(`Csatlósok: ${names.join(', ') || 'még nincs'}`);
  }

  updateRecruitButton() {
    const { col, row } = this.heroPos;
    this.nearby = this.creatureFigures.find((c) => Math.hypot(c.col - col, c.row - row) <= RECRUIT_DISTANCE);
    this.recruitButton.setVisible(Boolean(this.nearby));
  }

  startRecruiting() {
    this.controls.release();
    this.scene.launch('RecruitScene', { creatureId: this.nearby.id });
    this.scene.sleep(); // a térkép megáll, amíg a próba tart
  }

  onRecruitEnd({ creatureId, won }) {
    const { name } = creatures[creatureId];
    if (won) recruit(this.state, creatureId);
    else flee(this.state, creatureId);
    this.refreshCreatures();
    this.showMessage(won ? `${name} csatlakozott a csapatodhoz!` : `${name} elrejtőzött.`);
  }

  showMessage(text) {
    this.message.setText(text).setAlpha(1);
    this.tweens.killTweensOf(this.message);
    this.tweens.add({ targets: this.message, alpha: 0, delay: 3500, duration: 500 });
  }

  layout() {
    const { width, height } = this.scale;
    this.teamLabel.setPosition(width / 2, 28).setWordWrapWidth(width - 24);
    this.message.setPosition(width / 2, 64).setWordWrapWidth(width - 24);
    this.recruitButton.setPosition(width / 2, height - 50);
  }

  drawMap() {
    const g = this.add.graphics().setDepth(-1);
    this.tiles.forEach((line, row) => {
      line.forEach((tile, col) => {
        const corners = [
          gridToScreen(col, row),
          gridToScreen(col + 1, row),
          gridToScreen(col + 1, row + 1),
          gridToScreen(col, row + 1),
        ];
        g.fillStyle(TILE_COLORS[tile]).fillPoints(corners, true);
        g.lineStyle(1, 0x000000, 0.15).strokePoints(corners, true);
      });
    });
  }

  // A figura mélysége a magassága: aki lejjebb áll, az van elöl.
  placeFigure(figure, { col, row }) {
    const { x, y } = gridToScreen(col, row);
    figure.setPosition(x, y).setDepth(y);
  }
}
