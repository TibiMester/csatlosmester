import * as Phaser from 'phaser';
import { enemies } from '../enemies.js';
import {
  allGroupsDefeated, completeState, createGameState, finishBattle, flee, getCreature, getGroup, hasLivingCreature, recruit,
  returnCreatures, updateRoaming, visibleGroups,
} from '../gameState.js';
import { gridToScreen } from '../iso.js';
import { startMap, TILE } from '../maps/startMap.js';
import { canStand, moveHero } from '../movement.js';
import { loadGame, saveGame } from '../save.js';
import { Controls } from '../ui/Controls.js';
import { HERO_LOOK, createButton, createFigure, createLabel } from '../ui/widgets.js';

const HERO_SPEED = 170; // képernyőpont másodpercenként
const REACH = 1.5; // ennyi mezőről lehet toborozni vagy harcot kezdeni

const NAMES_SHOWN = 5; // ennél nagyobb csapatnak csak a létszámát írja ki
const SAVE_INTERVAL = 5; // ennyi másodpercenként ment magától
const CONFIRM_TIME = 3000; // ennyi ideig lehet megerősíteni az új játékot

const TILE_COLORS = {
  [TILE.GRASS]: 0x5fa052,
  [TILE.WATER]: 0x3a7bd5,
  [TILE.ROCK]: 0x8a8d93,
};

// A kalandtérkép: itt sétál a hős, itt talál csatlósokat és ellenfeleket.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  // isNewGame: az „Új játék” gomb adja át.
  create({ isNewGame }) {
    const saved = loadGame();
    this.state = saved?.state ?? createGameState();
    this.saveTimer = SAVE_INTERVAL;
    this.tiles = startMap.tiles;
    this.drawMap();

    // Ha a térkép közben megváltozott, a mentett helyen akadály is lehet.
    const { col, row } = saved?.heroPos ?? startMap.heroStart;
    this.heroPos = canStand(this.tiles, col, row) ? { col, row } : { ...startMap.heroStart };
    completeState(this.state, this.heroPos);
    this.hero = createFigure(this, HERO_LOOK);
    this.placeFigure(this.hero, this.heroPos);
    this.cameras.main.startFollow(this.hero, true);

    this.controls = new Controls(this);
    this.teamLabel = createLabel(this, '', 18, '#ffd166');
    this.message = createLabel(this, '', 18);
    this.infoLabel = createLabel(this, '', 18);
    this.recruitButton = createButton(this, 'Toborzás', () => this.startRecruiting());
    this.fightButton = createButton(this, 'Harc', () => this.startBattle());

    this.storyButton = createButton(this, 'Történet', () => this.showStory(), 'T').setFontSize(14).setPadding(10, 8);
    this.newGameButton = createButton(this, 'Új játék', () => this.askNewGame(), 'N').setFontSize(14).setPadding(10, 8);

    this.creatureFigures = [];
    this.groupFigures = [];
    this.refreshFigures();
    this.updateButtons();

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.on('wake', this.onWake, this);
    if (isNewGame || !saved) this.showStory();
    this.game.events.on('hidden', this.save, this); // lapváltáskor és bezáráskor is ment
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.events.off('wake', this.onWake, this);
      this.game.events.off('hidden', this.save, this);
    });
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

    for (const id of returnCreatures(this.state, this.heroPos)) {
      this.refreshFigures();
      this.showMessage(`${getCreature(this.state, id).name} újra felbukkant valahol a térképen!`);
    }
    if (updateRoaming(this.state, this.heroPos)) {
      this.refreshFigures();
      this.showMessage('Kóborló csapat bukkant fel a térképen!');
    }
    this.updateButtons();

    this.saveTimer -= seconds;
    if (this.saveTimer <= 0) this.save();
  }

  save() {
    this.saveTimer = SAVE_INTERVAL;
    saveGame({ state: this.state, heroPos: this.heroPos });
  }

  showStory() {
    this.controls.release();
    this.scene.launch('StoryScene');
    this.scene.sleep();
  }

  // Az első nyomás csak rákérdez, a második tényleg újrakezdi a játékot.
  askNewGame() {
    if (this.confirming) {
      this.confirming = false;
      saveGame({ state: createGameState(), heroPos: startMap.heroStart });
      this.scene.restart({ isNewGame: true });
      return;
    }
    this.confirming = true;
    this.newGameButton.setText('Biztosan?');
    this.showMessage('Új játék? A mostani állásod elveszik.');
    this.time.delayedCall(CONFIRM_TIME, () => {
      this.confirming = false;
      this.newGameButton.setText('Új játék');
    });
  }

  // Újrarajzolja a térképen látható lényeket, ellenfeleket és a csapat névsorát.
  refreshFigures() {
    for (const { figure } of [...this.creatureFigures, ...this.groupFigures]) figure.destroy();
    const draw = (item, look) => {
      const figure = createFigure(this, look);
      this.placeFigure(figure, item);
      return { ...item, figure };
    };
    this.creatureFigures = this.state.wild.map((item) => draw(item, getCreature(this.state, item.id).look));
    // Egy ellenséges csapatot a vezére jelöl, nagyobb méretben.
    this.groupFigures = visibleGroups(this.state).map((item) => {
      const { look } = enemies[getGroup(this.state, item.id).leader];
      return draw(item, { ...look, scale: look.scale * 1.35 });
    });
    const { team } = this.state;
    const names = team.map((id) => getCreature(this.state, id).name).join(', ');
    this.teamLabel.setText(`Csatlósok: ${team.length > NAMES_SHOWN ? team.length : names || 'még nincs'}`);
  }

  updateButtons() {
    const { col, row } = this.heroPos;
    const isNear = (item) => Math.hypot(item.col - col, item.row - row) <= REACH;
    this.nearby = this.creatureFigures.find(isNear);
    this.nearbyGroup = this.nearby ? undefined : this.groupFigures.find(isNear);
    this.recruitButton.setVisible(Boolean(this.nearby));
    this.fightButton.setVisible(Boolean(this.nearbyGroup));
    this.infoLabel.setText(this.describeNearby());
  }

  // A gomb fölötti felirat: ki ez a csatlós, vagy milyen nehéz az ellenfél.
  describeNearby() {
    if (this.nearby) {
      const { name, kind } = getCreature(this.state, this.nearby.id);
      return `${name} (${kind})`;
    }
    if (this.nearbyGroup) {
      const { name, level, advised, advisedLevel } = getGroup(this.state, this.nearbyGroup.id);
      return `${name}: ${level}\nAjánlott: ${advised} csatlós, ${advisedLevel}. szint`;
    }
    return '';
  }

  startRecruiting() {
    this.controls.release();
    const { id } = this.nearby;
    const onResult = (won) => {
      if (won) recruit(this.state, id, this.heroPos);
      else flee(this.state, id, this.heroPos);
      this.save();
    };
    this.scene.launch('RecruitScene', { creature: getCreature(this.state, id), onResult });
    this.scene.sleep(); // a térkép megáll, amíg a próba tart
  }

  startBattle() {
    if (this.state.team.length === 0) {
      this.showMessage('Csatlósok nélkül nem harcolhatsz. Előbb toborozz!');
      return;
    }
    this.controls.release();
    const groupId = this.nearbyGroup.id;
    const members = this.state.team.map((id) => getCreature(this.state, id));
    const group = getGroup(this.state, groupId);
    const onResult = (result) => {
      const progress = finishBattle(this.state, { groupId, ...result });
      this.save();
      return progress;
    };
    this.wasFinished = allGroupsDefeated(this.state);
    this.scene.launch('BattleScene', { group, members, formation: this.state.formation, onResult });
    this.scene.sleep();
  }

  // Visszatérés a történetből, a toborzásból vagy a csatából. Az eredmény itt már
  // el van mentve.
  onWake(sys, result) {
    if (result.story) return;
    if (result.group) this.onBattleEnd(result);
    else this.onRecruitEnd(result);
  }

  onBattleEnd(result) {
    if (result.retreated) return;
    this.refreshFigures();
    const { name } = result.group;
    if (result.won && !this.wasFinished && allGroupsDefeated(this.state)) this.showMessage('Minden ellenséget legyőztél! A vidék a tiéd.');
    else if (result.won) this.showMessage(`${name} legyőzve!`);
    else if (hasLivingCreature(this.state)) this.showMessage('Aki harcolt, mind odaveszett.');
    else this.showMessage('Minden csatlós elesett. Az „Új játék” gombbal újrakezdheted.');
  }

  onRecruitEnd({ creature: { name, kind }, won }) {
    this.refreshFigures();
    this.showMessage(won ? `${name} (${kind}) csatlakozott a csapatodhoz!` : `${name} elrejtőzött.`);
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
    this.infoLabel.setPosition(width / 2, height - 108).setWordWrapWidth(width - 24);
    this.recruitButton.setPosition(width / 2, height - 50);
    this.fightButton.setPosition(width / 2, height - 50);
    this.newGameButton.setPosition(56, height - 28);
    this.storyButton.setPosition(width - 56, height - 28);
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
