import * as Phaser from 'phaser';
import { createCompanion, followHero } from '../companion.js';
import { FLAME_TIME, burnDown } from '../flame.js';
import { enemies } from '../enemies.js';
import {
  allGroupsDefeated, chestsOn, closedDoorsOn, completeState, createGameState, finishBattle, flee, getCreature, getGroup, groupsOn,
  hasLivingCreature, lanternsOn, npcsOn, openChest, pickupsOn, portalsOn, recruit, returnCreatures, sealedOn, spotsOn, tilesOn, travel, updateRoaming, wildOn,
} from '../gameState.js';
import { gridToScreen } from '../iso.js';
import { items } from '../items.js';
import { START_MAP, maps } from '../maps/index.js';
import { canStand, moveHero } from '../movement.js';
import { addFlag, hasFlag, isWallStanding, stageOf, updateStory } from '../quests.js';
import { loadGame, saveGame } from '../save.js';
import { shops } from '../shops.js';
import { characters } from '../story/characters.js';
import { dialogueOf } from '../story/dialogues.js';
import { endingPages, hasEnding } from '../story/endings.js';
import { introPages } from '../story/intro.js';
import { Controls } from '../ui/Controls.js';
import { Minimap } from '../ui/Minimap.js';
import { createChest, createDoor, createGround, createPickup, createPortal, createScenery, createLantern, fadeTrees, createMoonfire, createSpot, createWall } from '../ui/mapArt.js';
import { HERO_LOOK, animateFigure, createButton, createFigure, createIcon, createLabel } from '../ui/widgets.js';

const HERO_SPEED = 170; // képernyőpont másodpercenként
const REACH = 1.5; // ennyi mezőről lehet toborozni vagy harcot kezdeni
const PORTAL_REACH = 1.2; // ennyi mezőről lehet belépni, ládát nyitni vagy beszélgetni
const FADE_TIME = 250; // ennyi ezredmásodperc az elsötétedés utazáskor

const NAMES_SHOWN = 5; // ennél nagyobb csapatnak csak a létszámát írja ki
const PORTAL_NAMES = { portal: 'Portál', tunnel: 'Alagút', gate: 'Kapu' };
const SPOT_REACH = 1; // ennyi mezőről számít elértnek egy küldetés helye
const COMPANION_REACH = 2.5; // kíséréskor a hősnek és a kísért szereplőnek ennyire kell megközelítenie
const COMPANION_SPEED = 4.2; // mező másodpercenként, kicsit lassabb a hősnél
const COMPANION_WORDS = { happy: '', scared: 'Ott árnyak vannak! Nem megyek tovább!', lost: 'Várj meg!' };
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
    this.companion = null; // a kísért szereplő (companion.js)
    this.companionStart = null;
    this.companionFigure = null;
    this.map = maps[this.state.map];
    this.tiles = tilesOn(this.state, this.state.map);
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
    this.goldLabel = createLabel(this, '', 15, '#ffd166');
    this.message = createLabel(this, '', 18).setOrigin(0.5, 0);
    this.infoLabel = createLabel(this, '', 18);
    this.recruitButton = createButton(this, 'Toborzás', () => this.startRecruiting());
    this.fightButton = createButton(this, 'Harc', () => this.startBattle());
    this.enterButton = createButton(this, 'Belépés', () => this.enterPortal());

    this.chestButton = createButton(this, 'Kinyitás', () => this.openChest());
    this.talkButton = createButton(this, 'Beszélgetés', () => this.talk());
    this.shopButton = createButton(this, 'Bolt', () => this.showShop());
    this.pickupButton = createButton(this, 'Felvétel', () => this.pickUp());
    this.questButton = createButton(this, 'Küldetések', () => this.showQuests(), 'K').setFontSize(14).setPadding(10, 8);
    this.bagButton = createButton(this, 'Hátizsák', () => this.showInventory(), 'B').setFontSize(14).setPadding(10, 8);
    this.storyButton = createButton(this, 'Történet', () => this.showStory(), 'T').setFontSize(14).setPadding(10, 8);
    this.newGameButton = createButton(this, 'Új játék', () => this.askNewGame(), 'N').setFontSize(14).setPadding(10, 8);

    this.creatureFigures = [];
    this.groupFigures = [];
    this.chestFigures = [];
    this.npcFigures = [];
    this.pickupFigures = [];
    this.spotFigures = [];
    this.wallFigures = [];
    this.lanternFigures = [];
    this.doorFigures = [];
    this.portalParts = []; // az átjárók rajzának részei
    this.flame = 0; // ennyi másodpercig ég még a holdláng a hős kezében
    this.flameFigure = createMoonfire(this).setPosition(16, -14).setVisible(false);
    this.flameLabel = createLabel(this, '', 16, '#bfe6ff').setScrollFactor(1).setPosition(0, -62);
    this.hero.add([this.flameFigure, this.flameLabel]);
    this.refreshFigures();
    this.updateButtons();

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.on('wake', this.onWake, this);
    this.events.on('resume', this.onTalkEnd, this);
    if (isNewGame || !saved) {
      this.showMessage('Hajnalvár. Beszélj Orsóval, a várnaggyal! Felkiáltójel van a feje fölött.');
      this.showStory();
    }
    if (arrived) {
      this.cameras.main.fadeIn(FADE_TIME);
      this.showMessage(this.map.name);
    }
    this.checkEnding(); // ha a játék a zárójelenet előtt szakadt félbe
    this.game.events.on('hidden', this.save, this); // lapváltáskor és bezáráskor is ment
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      this.events.off('wake', this.onWake, this);
      this.events.off('resume', this.onTalkEnd, this);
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

    animateFigure(this.hero, x, y);
    fadeTrees(this.trees, this.heroPos);

    this.moveCompanion(seconds);
    this.burnFlame(seconds);
    this.checkSpots();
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

  // Parázs a hős nyomában jár, amíg haza nem ért. Ha a hős máshol jár, Mélykőben vár.
  refreshCompanion() {
    this.companionFigure?.destroy();
    this.companionFigure = null;
    if (stageOf(this.state, 'lostMiner') !== 'escort' || this.state.map !== 'dwarf') {
      this.companion = null;
      return;
    }
    this.companion ??= createCompanion(this.companionStart ?? this.heroPos);
    this.companionFigure = createFigure(this, characters.parazs.look);
    this.companionWords = createLabel(this, '', 15).setScrollFactor(1);
    this.companionWords.setPosition(0, -72);
    this.companionFigure.add(this.companionWords);
    this.placeFigure(this.companionFigure, this.companion);
  }

  moveCompanion(seconds) {
    if (!this.companion) return;
    followHero(this.companion, this.heroPos, COMPANION_SPEED * seconds, this.groupFigures, this.tiles);
    this.companionWords.setText(COMPANION_WORDS[this.companion.mood]);
    this.placeFigure(this.companionFigure, this.companion);
  }

  // A hős kezében égő holdláng fogy, és egyszer kialszik.
  burnFlame(seconds) {
    if (this.flame === 0) return;
    this.setFlame(burnDown(this.flame, seconds));
    if (this.flame === 0) this.showMessage('Kialudt a holdláng. Vegyél újat a holdtűznél, a középső szigeten!');
  }

  setFlame(seconds) {
    this.flame = seconds;
    this.flameFigure.setVisible(seconds > 0);
    this.flameLabel.setText(seconds > 0 ? `${Math.ceil(seconds)}` : '');
  }

  // Odaért-e a hős egy küldetés helyére?
  checkSpots() {
    const isNear = (a, b, reach) => Math.hypot(a.col - b.col, a.row - b.row) <= reach;
    const spot = this.spotFigures.find((place) => isNear(place, this.heroPos, place.withCompanion ? COMPANION_REACH : SPOT_REACH));
    if (!spot || (spot.withCompanion && !isNear(spot, this.companion, COMPANION_REACH))) return;
    if (spot.flame) {
      if (this.flame === 0) this.showMessage(spot.text);
      this.setFlame(FLAME_TIME);
      return;
    }
    if (spot.needsFlame) {
      if (this.flame === 0) return;
      this.setFlame(FLAME_TIME); // a lámpás fényénél újra erőre kap
    }
    this.state.story.found.push(spot.name);
    const task = updateStory(this.state);
    if (spot.needsFlame && task) this.setFlame(0); // mindhárom lámpás ég
    this.save();
    this.refreshFigures();
    this.showMessage(`${spot.text}${task ? `\n${task}` : ''}`);
  }

  save() {
    this.saveTimer = SAVE_INTERVAL;
    saveGame({ state: this.state, heroPos: this.heroPos });
  }

  showStory() {
    const pages = hasEnding(this.state) ? [...introPages, ...endingPages(this.state)] : introPages;
    this.openStory({ pages, lastHint: this.state.team.length > 0 ? 'Koppints a folytatáshoz' : undefined });
  }

  // A történet vége: a döntés után egyszer magától megjelenik.
  showEnding() {
    addFlag(this.state, 'endingSeen');
    this.save();
    this.openStory({ pages: endingPages(this.state), lastHint: 'Vége. Koppints, és menj tovább az utadon!' });
  }

  openStory(data) {
    this.controls.release();
    this.scene.launch('StoryScene', data);
    this.scene.sleep();
  }

  showInventory() {
    if (this.traveling) return;
    this.controls.release();
    this.scene.launch('InventoryScene', { state: this.state, onChange: () => this.save() });
    this.scene.sleep();
  }

  showQuests() {
    if (this.traveling) return;
    this.controls.release();
    this.scene.launch('QuestScene', { state: this.state });
    this.scene.sleep();
  }

  showShop() {
    if (this.traveling) return;
    this.controls.release();
    this.scene.launch('ShopScene', { state: this.state, keeperId: this.nearbyShop.name, onChange: () => this.save() });
    this.scene.sleep();
  }

  // A párbeszéd alatt a térkép látszik, de áll. A gombok addig eltűnnek.
  talk() {
    this.controls.release();
    const { name } = this.nearbyNpc;
    this.companionStart = { col: this.nearbyNpc.col, row: this.nearbyNpc.row }; // ha most szegődik a hős mellé, innen indul
    for (const label of [...this.screenLabels, this.talkButton, this.infoLabel]) label.setVisible(false);
    this.scene.launch('DialogueScene', { state: this.state, characterId: name });
    this.scene.pause();
  }

  onTalkEnd(sys, { message }) {
    for (const label of [...this.screenLabels, this.infoLabel]) label.setVisible(true);
    this.save();
    this.refreshFigures();
    this.updateButtons();
    if (message) this.showMessage(message);
    this.checkEnding();
  }

  checkEnding() {
    if (hasEnding(this.state) && !hasFlag(this.state, 'endingSeen')) this.showEnding();
  }

  pickUp() {
    const { name, title } = this.nearbyPickup;
    this.state.story.found.push(name);
    const task = updateStory(this.state);
    this.save();
    this.refreshFigures();
    this.showMessage(`Felvetted: ${title}${task ? `\n${task}` : ''}`);
  }

  openChest() {
    const { name, gold } = this.nearbyChest;
    openChest(this.state, this.nearbyChest);
    this.save();
    this.refreshFigures();
    if (gold) this.showMessage(`${gold} arany volt a ládában!`);
    else this.showMessage(`Megszerezted: ${items[name].name}!\nA Hátizsákban adhatod oda valakinek.`);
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

  // Újrarajzolja a térképen látható lényeket, ellenfeleket, ládákat, szereplőket és a csapat névsorát.
  refreshFigures() {
    for (const { figure } of [
      ...this.creatureFigures, ...this.groupFigures, ...this.chestFigures, ...this.npcFigures, ...this.pickupFigures,
      ...this.spotFigures, ...this.wallFigures, ...this.lanternFigures, ...this.doorFigures,
    ]) figure.destroy();
    for (const part of this.portalParts) part.destroy();
    this.portals = portalsOn(this.state, this.state.map);
    this.sealed = sealedOn(this.state, this.state.map);
    this.portalParts = [...this.portals, ...this.sealed].flatMap((place) => createPortal(this, place, this.map.race));
    this.tiles = tilesOn(this.state, this.state.map);
    const draw = (item, look) => {
      const figure = createFigure(this, look);
      this.placeFigure(figure, item);
      return { ...item, figure };
    };
    this.creatureFigures = wildOn(this.state, this.state.map).map((item) => draw(item, getCreature(this.state, item.id).look));
    // Egy ellenséges csapatot a vezére jelöl.
    this.groupFigures = groupsOn(this.state, this.state.map).map((item) => draw(item, enemies[getGroup(this.state, item.id).leader].look));
    const put = (item, figure) => {
      this.placeFigure(figure, item);
      return { ...item, figure };
    };
    this.chestFigures = chestsOn(this.state, this.state.map).map((chest) => put(chest, createChest(this)));
    this.pickupFigures = pickupsOn(this.state, this.state.map).map((pickup) => put(pickup, createPickup(this, pickup.name)));
    this.spotFigures = spotsOn(this.state, this.state.map).map((spot) => put(spot, spot.flame ? createMoonfire(this).setScale(2) : createSpot(this)));
    this.lanternFigures = lanternsOn(this.state, this.state.map).map((lantern) => put(lantern, createLantern(this, lantern.isLit)));
    this.wallFigures = (isWallStanding(this.state) ? this.map.walls : []).map((wall) => put(wall, createWall(this)));
    this.doorFigures = closedDoorsOn(this.state, this.state.map).map((door) => put(door, createDoor(this, door.race)));
    this.refreshCompanion();
    this.npcFigures = npcsOn(this.state, this.state.map).map((npc) => put(npc, this.createNpc(npc.name)));
    const { team } = this.state;
    const names = team.map((id) => getCreature(this.state, id).name).join(', ');
    this.teamLabel.setText(`Csatlósok: ${team.length > NAMES_SHOWN ? team.length : names || 'még nincs'}`);
  }

  // Felkiáltójel jelzi, ha a szereplőnek új mondanivalója van, arany a boltosokat.
  createNpc(characterId) {
    const { look } = characters[characterId];
    const figure = look.isVoice ? this.add.container(0, 0) : createFigure(this, look);
    const y = -look.height - 16;
    if (shops[characterId]) figure.add(createIcon(this, 'coin').setPosition(0, y));
    else if (dialogueOf(this.state, characterId).hasNews) {
      figure.add(this.add.text(0, y, '!', { fontFamily: 'sans-serif', fontSize: '30px', fontStyle: 'bold', color: '#ffd166', stroke: '#1b1f2a', strokeThickness: 6 }).setOrigin(0.5));
    }
    return figure;
  }

  // Ezek mindig látszanak, a többi gomb a helyzettől függ (updateButtons).
  get screenLabels() {
    return [this.newGameButton, this.storyButton, this.bagButton, this.questButton];
  }

  updateButtons() {
    const { col, row } = this.heroPos;
    const findNear = (items, reach = REACH) => items.find((item) => Math.hypot(item.col - col, item.row - row) <= reach);
    // Egyszerre csak egy gomb látszik: az első, ami a közelben van.
    let isTaken = false;
    const pickNear = (items, reach) => {
      const found = isTaken ? undefined : findNear(items, reach);
      isTaken ||= Boolean(found);
      return found;
    };
    this.nearbyNpc = pickNear(this.npcFigures.filter(({ name }) => !shops[name]), PORTAL_REACH);
    this.nearbyShop = pickNear(this.npcFigures.filter(({ name }) => shops[name]), PORTAL_REACH);
    this.nearbyChest = pickNear(this.chestFigures, PORTAL_REACH);
    this.nearbyPickup = pickNear(this.pickupFigures, PORTAL_REACH);
    this.nearby = pickNear(this.creatureFigures);
    this.nearbyGroup = pickNear(this.groupFigures);
    this.nearbyPortal = pickNear(this.portals, PORTAL_REACH);
    this.nearbySealed = findNear(this.sealed);
    this.talkButton.setVisible(Boolean(this.nearbyNpc));
    this.shopButton.setVisible(Boolean(this.nearbyShop));
    this.goldLabel.setText(`${this.state.gold} arany`);
    this.pickupButton.setVisible(Boolean(this.nearbyPickup));
    this.chestButton.setVisible(Boolean(this.nearbyChest));
    this.recruitButton.setVisible(Boolean(this.nearby));
    this.fightButton.setVisible(Boolean(this.nearbyGroup));
    this.enterButton.setVisible(Boolean(this.nearbyPortal));
    this.infoLabel.setText(this.describeNearby());
    this.minimap.update({
      portal: this.portals.filter(({ hidden }) => !hidden),
      creature: this.creatureFigures,
      enemy: this.groupFigures,
      npc: this.npcFigures.filter(({ hidden }) => !hidden),
      spot: this.spotFigures,
      hero: [this.heroPos],
    });
  }

  // A gomb fölötti felirat: ki ez a csatlós, milyen nehéz az ellenfél, hova visz az átjáró.
  describeNearby() {
    if (this.nearbyNpc) return characters[this.nearbyNpc.name].name;
    if (this.nearbyShop) return characters[this.nearbyShop.name].name;
    if (this.nearbyChest) return 'Régi láda';
    if (this.nearbyPickup) return this.nearbyPickup.title;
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
      this.newTask = progress.task;
      this.save();
      return progress;
    };
    this.wasFinished = allGroupsDefeated(this.state);
    this.scene.launch('BattleScene', {
      group, members, formation: this.state.formation, potions: this.state.potions, onResult,
    });
    this.scene.sleep();
  }

  // Visszatérés a történetből, a toborzásból vagy a csatából. Az eredmény itt már
  // el van mentve.
  onWake(sys, result) {
    if (result.story || result.closed) return;
    if (result.group) this.onBattleEnd(result);
    else this.onRecruitEnd(result);
  }

  onBattleEnd(result) {
    if (result.retreated) return;
    this.refreshFigures();
    const { name } = result.group;
    if (result.won && !this.wasFinished && allGroupsDefeated(this.state)) this.showMessage('A négy föld és a Völgy felszabadult! Már csak az Árnyvár maradt.');
    else if (result.won) this.showMessage(`${name} legyőzve!${this.newTask ? `\n${this.newTask}` : ''}`);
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
    this.tweens.add({ targets: this.message, alpha: 0, delay: 2000 + text.length * 40, duration: 500 });
  }

  layout() {
    const { width, height } = this.scale;
    this.teamLabel.setPosition(width / 2, 28).setWordWrapWidth(width - 24);
    this.message.setPosition(width / 2, 44).setWordWrapWidth(width - 24);
    this.infoLabel.setPosition(width / 2, height - 108).setWordWrapWidth(width - 24);
    this.recruitButton.setPosition(width / 2, height - 50);
    this.fightButton.setPosition(width / 2, height - 50);
    this.chestButton.setPosition(width / 2, height - 50);
    this.talkButton.setPosition(width / 2, height - 50);
    this.pickupButton.setPosition(width / 2, height - 50);
    this.shopButton.setPosition(width / 2, height - 50);
    this.goldLabel.setPosition(width - 70, 212);
    this.bagButton.setPosition(62, 148);
    this.questButton.setPosition(62, 192);
    this.enterButton.setPosition(width / 2, height - 50);
    this.minimap.setPosition(width - 70, 134);
    this.newGameButton.setPosition(56, height - 28);
    this.storyButton.setPosition(width - 56, height - 28);
  }

  drawMap() {
    this.cameras.main.setBackgroundColor(this.map.background);
    this.ground = createGround(this, this.state.map, this.map.tiles);
    this.add.image(-this.ground.originX, 0, this.ground.key).setOrigin(0).setDepth(-1);
    this.trees = createScenery(this, this.state.map, this.map.tiles);
    this.minimap = new Minimap(this, this.ground);
  }

  // A figura mélysége a magassága: aki lejjebb áll, az van elöl.
  placeFigure(figure, { col, row }) {
    const { x, y } = gridToScreen(col, row);
    figure.setPosition(x, y).setDepth(y);
  }
}
