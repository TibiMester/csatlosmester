import * as Phaser from 'phaser';
import { enemies } from '../enemies.js';
import {
  allGroupsDefeated, chestsOn, completeState, createGameState, finishBattle, flee, getCreature, getGroup, groupsOn, hasLivingCreature,
  recruit, returnCreatures, travel, updateRoaming, wildOn,
} from '../gameState.js';
import { takeItem } from '../inventory.js';
import { gridToScreen } from '../iso.js';
import { items } from '../items.js';
import { START_MAP, maps } from '../maps/index.js';
import { canStand, moveHero } from '../movement.js';
import { loadGame, saveGame } from '../save.js';
import { Controls } from '../ui/Controls.js';
import { Minimap } from '../ui/Minimap.js';
import { createChest, createGround, createPortal, createScenery } from '../ui/mapArt.js';
import { HERO_LOOK, createButton, createFigure, createLabel } from '../ui/widgets.js';

const HERO_SPEED = 170; // képernyőpont másodpercenként
const REACH = 1.5; // ennyi mezőről lehet toborozni vagy harcot kezdeni
const PORTAL_REACH = 1.2; // ennyi mezőről lehet belépni egy átjáróba vagy ládát nyitni
const FADE_TIME = 250; // ennyi ezredmásodperc az elsötétedés utazáskor

const NAMES_SHOWN = 5; // ennél nagyobb csapatnak csak a létszámát írja ki
const PORTAL_NAMES = { portal: 'Portál', tunnel: 'Alagút', gate: 'Kapu' };
const SAVE_INTERVAL = 5; // ennyi másodpercenként ment magától
const CONFIRM_TIME = 3000; // ennyi ideig lehet megerősíteni az új játékot

// A kalandtérkép: itt sétál a hős, itt talál csatlósokat és ellenfeleket.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  // isNewGame: az „Új játék” gomb adja át. arrived: { state, heroPos }, ha a hős
  // egy másik térképről érkezett.
  create({ isNewGame, arrived }) {
    const saved = arrived ?? loadGame();
    this.state = saved?.state ?? createGameState();
    this.saveTimer = SAVE_INTERVAL;
    this.traveling = false;
    this.map = maps[this.state.map];
    this.tiles = this.map.tiles;
    this.drawMap();

    // Ha a térkép közben megváltozott, a mentett helyen akadály is lehet.
    const { col, row } = saved?.heroPos ?? this.map.start;
    const safe = this.map.start ?? this.map.portals[0];
    this.heroPos = canStand(this.tiles, col, row) ? { col, row } : { col: safe.col, row: safe.row };
    completeState(this.state, this.heroPos);
    this.hero = createFigure(this, HERO_LOOK);
    this.placeFigure(this.hero, this.heroPos);
    this.cameras.main.startFollow(this.hero, true);

    this.controls = new Controls(this);
    this.teamLabel = createLabel(this, '', 18, '#ffd166');
    this.message = createLabel(this, '', 18).setOrigin(0.5, 0);
    this.infoLabel = createLabel(this, '', 18);
    this.recruitButton = createButton(this, 'Toborzás', () => this.startRecruiting());
    this.fightButton = createButton(this, 'Harc', () => this.startBattle());
    this.enterButton = createButton(this, 'Belépés', () => this.enterPortal());

    this.chestButton = createButton(this, 'Kinyitás', () => this.openChest());
    this.bagButton = createButton(this, 'Hátizsák', () => this.showInventory(), 'B').setFontSize(14).setPadding(10, 8);
    this.storyButton = createButton(this, 'Történet', () => this.showStory(), 'T').setFontSize(14).setPadding(10, 8);
    this.newGameButton = createButton(this, 'Új játék', () => this.askNewGame(), 'N').setFontSize(14).setPadding(10, 8);

    this.creatureFigures = [];
    this.groupFigures = [];
    this.chestFigures = [];
    this.refreshFigures();
    this.updateButtons();

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.on('wake', this.onWake, this);
    if (isNewGame || !saved) {
      this.showMessage('A vörös szőnyegen lefelé érsz a kapuhoz. Azon túl, a Völgyben csatlósok várnak.');
      this.showStory();
    }
    if (arrived) {
      this.cameras.main.fadeIn(FADE_TIME);
      this.showMessage(this.map.name);
    }
    this.game.events.on('hidden', this.save, this); // lapváltáskor és bezáráskor is ment
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.events.off('wake', this.onWake, this);
      this.game.events.off('hidden', this.save, this);
      this.textures.remove(this.ground.key); // nagy kép, ne foglalja a memóriát
    });
  }

  update(time, delta) {
    if (this.traveling) return;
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
      this.showMessage(`${getCreature(this.state, id).name} újra felbukkant itt: ${maps[this.state.wild.find((item) => item.id === id).map].name}!`);
    }
    if (updateRoaming(this.state, this.heroPos)) {
      this.refreshFigures();
      this.showMessage(`Kóborló csapat bukkant fel itt: ${maps[this.state.roaming.map].name}!`);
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

  showInventory() {
    if (this.traveling) return;
    this.controls.release();
    this.scene.launch('InventoryScene', { state: this.state, onChange: () => this.save() });
    this.scene.sleep();
  }

  openChest() {
    const { name } = this.nearbyChest;
    takeItem(this.state, name);
    this.save();
    this.refreshFigures();
    this.showMessage(`Megszerezted: ${items[name].name}!\nA Hátizsákban adhatod oda valakinek.`);
  }

  // Az első nyomás csak rákérdez, a második tényleg újrakezdi a játékot.
  askNewGame() {
    if (this.confirming) {
      this.confirming = false;
      saveGame({ state: createGameState(), heroPos: maps[START_MAP].start });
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

  // Újrarajzolja a térképen látható lényeket, ellenfeleket, ládákat és a csapat névsorát.
  refreshFigures() {
    for (const { figure } of [...this.creatureFigures, ...this.groupFigures, ...this.chestFigures]) figure.destroy();
    const draw = (item, look) => {
      const figure = createFigure(this, look);
      this.placeFigure(figure, item);
      return { ...item, figure };
    };
    this.creatureFigures = wildOn(this.state, this.state.map).map((item) => draw(item, getCreature(this.state, item.id).look));
    // Egy ellenséges csapatot a vezére jelöl, nagyobb méretben.
    this.groupFigures = groupsOn(this.state, this.state.map).map((item) => {
      const { look } = enemies[getGroup(this.state, item.id).leader];
      return draw(item, { ...look, scale: look.scale * 1.35 });
    });
    this.chestFigures = chestsOn(this.state, this.state.map).map((chest) => {
      const figure = createChest(this);
      this.placeFigure(figure, chest);
      return { ...chest, figure };
    });
    const { team } = this.state;
    const names = team.map((id) => getCreature(this.state, id).name).join(', ');
    this.teamLabel.setText(`Csatlósok: ${team.length > NAMES_SHOWN ? team.length : names || 'még nincs'}`);
  }

  updateButtons() {
    const { col, row } = this.heroPos;
    const findNear = (items, reach = REACH) => items.find((item) => Math.hypot(item.col - col, item.row - row) <= reach);
    this.nearbyChest = findNear(this.chestFigures, PORTAL_REACH);
    this.nearby = this.nearbyChest ? undefined : findNear(this.creatureFigures);
    this.nearbyGroup = this.nearbyChest || this.nearby ? undefined : findNear(this.groupFigures);
    this.nearbyPortal = this.nearbyChest || this.nearby || this.nearbyGroup ? undefined : findNear(this.map.portals, PORTAL_REACH);
    this.nearbySealed = findNear(this.map.sealed);
    this.chestButton.setVisible(Boolean(this.nearbyChest));
    this.recruitButton.setVisible(Boolean(this.nearby));
    this.fightButton.setVisible(Boolean(this.nearbyGroup));
    this.enterButton.setVisible(Boolean(this.nearbyPortal));
    this.infoLabel.setText(this.describeNearby());
    this.minimap.update({
      portal: this.map.portals.filter(({ hidden }) => !hidden),
      creature: this.creatureFigures,
      enemy: this.groupFigures,
      hero: [this.heroPos],
    });
  }

  // A gomb fölötti felirat: ki ez a csatlós, milyen nehéz az ellenfél, hova visz az átjáró.
  describeNearby() {
    if (this.nearbyChest) return 'Régi láda';
    if (this.nearby) {
      const { name, kind } = getCreature(this.state, this.nearby.id);
      return `${name} (${kind})`;
    }
    if (this.nearbyGroup) {
      const { name, level, advised, advisedLevel, loot } = getGroup(this.state, this.nearbyGroup.id);
      return `${name}: ${level}${loot ? ', kincset őriznek' : ''}\nAjánlott: ${advised} csatlós, ${advisedLevel}. szint`;
    }
    if (this.nearbyPortal) {
      const { kind, to } = this.nearbyPortal;
      return `${PORTAL_NAMES[kind]}: ${maps[to].name}`;
    }
    return this.nearbySealed?.text ?? '';
  }

  // Elsötétül a kép, aztán a jelenet a másik térképpel indul újra.
  enterPortal() {
    if (this.traveling) return;
    this.traveling = true;
    this.controls.release();
    const camera = this.cameras.main;
    camera.once('camerafadeoutcomplete', () => {
      this.heroPos = travel(this.state, this.nearbyPortal);
      this.save();
      this.scene.restart({ arrived: { state: this.state, heroPos: this.heroPos } });
    });
    camera.fadeOut(FADE_TIME);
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
    if (result.story || result.inventory) return;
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
    this.message.setPosition(width / 2, 44).setWordWrapWidth(width - 24);
    this.infoLabel.setPosition(width / 2, height - 108).setWordWrapWidth(width - 24);
    this.recruitButton.setPosition(width / 2, height - 50);
    this.fightButton.setPosition(width / 2, height - 50);
    this.chestButton.setPosition(width / 2, height - 50);
    this.bagButton.setPosition(62, 108);
    this.enterButton.setPosition(width / 2, height - 50);
    this.minimap.setPosition(width - 70, 92);
    this.newGameButton.setPosition(56, height - 28);
    this.storyButton.setPosition(width - 56, height - 28);
  }

  drawMap() {
    this.cameras.main.setBackgroundColor(this.map.background);
    this.ground = createGround(this, this.state.map, this.tiles);
    this.add.image(-this.ground.originX, 0, this.ground.key).setOrigin(0).setDepth(-1);
    createScenery(this, this.tiles);
    for (const place of [...this.map.portals, ...this.map.sealed]) createPortal(this, place, this.map.race);
    this.minimap = new Minimap(this, this.ground);
  }

  // A figura mélysége a magassága: aki lejjebb áll, az van elöl.
  placeFigure(figure, { col, row }) {
    const { x, y } = gridToScreen(col, row);
    figure.setPosition(x, y).setDepth(y);
  }
}
