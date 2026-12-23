import * as Phaser from 'phaser';
import { abilities, chargeNeeded } from '../battle/abilities.js';
import {
  COLS, PLAYER_ROW, ROWS, createBattle, createFighter, isCharged, isPlayerCell, stepBattle,
} from '../battle/battle.js';
import { isAlive } from '../battle/fighters.js';
import { MAX_FIGHTERS, startFormation } from '../battle/formation.js';
import { countRaces, races } from '../battle/races.js';
import { describeEnemy } from '../enemies.js';
import { items } from '../items.js';
import { potions } from '../potions.js';
import { arrow, floatText, ring } from '../recruit/effects.js';
import { createButton, createFigure, createLabel, poseFigure } from '../ui/widgets.js';

const CELL = 60;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const BENCH = { cols: 8, cell: WIDTH / 8, gap: 8, scale: 0.7 }; // a kispad a csatatér alatt
const FEET = 20; // a figura talpa ennyivel van a mező közepe alatt
const TOP_SPACE = 145; // hely a feliratnak és a fajok jelzőinek
const BUTTON_SPACE = 100; // álló képernyőn hely a gomboknak

// Automata csata. A játékos előbb felállítja a csatlósait, aztán a harc
// magától lefut. A szabályok a battle/battle.js fájlban vannak.
export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  // group: az ellenséges csapat (enemies.js vagy roaming.js).
  // members: a csapat leírásai (creatures.js). formation: a legutóbbi felállás.
  // potions: az italok, amikből a játékosnak van: { név: darab }.
  init({ group, members, formation, potions: owned, onResult }) {
    this.group = group;
    this.members = new Map(members.map((member) => [member.id, member]));
    this.formation = startFormation(members, formation);
    // Azonnal szól a térképnek, hogy menthesse az eredményt. Visszaadja a fejlődést.
    this.onResult = onResult;
    this.phase = 'placing'; // placing -> fighting -> over
    this.dragged = null;
    this.ownedPotions = owned;
    this.potion = null; // a csata előtt választott ital
  }

  create() {
    const { name, fighters, power } = this.group;
    this.views = new Map();
    this.figures = this.add.container(0, 0);
    this.enemies = fighters.map((member) => {
      const { stats, look } = describeEnemy(member, power);
      return this.addView(createFighter(member.enemy, 'enemy', stats, member), look);
    });
    this.createPlayers();

    this.benchGraphics = this.drawBench();
    this.lifeBars = this.add.graphics();
    this.arena = this.add.container(0, 0, [this.drawBoard(), this.benchGraphics, this.figures, this.lifeBars, ...this.levelTexts]).setDepth(-1);

    this.banner = createLabel(this, `${name}: húzd a helyükre a csatlósaidat!\nAki a harcban elesik, végleg meghal.`, 18);
    this.raceLabels = [];
    this.buttons = [
      createButton(this, 'Vissza', () => this.leave({ retreated: true }), 'Q'),
      createButton(this, 'Kezdés', () => this.startFight()),
    ];
    if (Object.keys(this.ownedPotions).length > 0) {
      this.potionButton = createButton(this, 'Ital', () => this.nextPotion(), 'I');
      this.buttons.splice(1, 0, this.potionButton);
    }

    this.input.on('pointerdown', this.pickUp, this);
    this.input.on('pointermove', this.drag, this);
    this.input.on('pointerup', this.drop, this);
    this.input.on('pointerupoutside', this.drop, this);

    this.refreshRaceLabels();
    this.placeFigures();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  // Minden csatlós vagy a csatatéren áll (slot: null), vagy a kispad egyik
  // helyén (slot: hányadik).
  createPlayers() {
    let nextSlot = 0;
    this.players = [...this.members.values()].map(({ id, stats, look }) => {
      const place = this.formation.find((p) => p.id === id);
      const fighter = createFighter(id, 'player', stats, place ?? { col: 0, row: 0 });
      fighter.slot = place ? null : nextSlot++;
      return this.addView(fighter, look);
    });
    this.levelTexts = this.players.map((fighter) => this.createLevelText(fighter));
    this.benchRows = Math.max(1, Math.ceil(this.players.length / BENCH.cols));
  }

  // A csatlós szintje egy kis szám az életcsíkja mellett.
  createLevelText(fighter) {
    const style = { fontFamily: 'sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#ffffff', stroke: '#1b1f2a', strokeThickness: 4 };
    const text = this.add.text(0, 0, this.members.get(fighter.id).level, style).setOrigin(0.5);
    this.views.get(fighter).levelText = text;
    return text;
  }

  addView(fighter, look) {
    const figure = createFigure(this, look);
    poseFigure(figure, 'idle', fighter.col < COLS / 2 ? 1 : -1); // a pálya közepe felé néz
    this.figures.add(figure);
    this.views.set(fighter, { figure, look, height: look.height, lunge: { x: 0, y: 0 } });
    return fighter;
  }

  get placed() {
    return this.players.filter((fighter) => fighter.slot === null);
  }

  update(time, delta) {
    if (this.phase === 'fighting') {
      const events = stepBattle(this.battle, Math.min(delta, 50) / 1000);
      for (const event of events) this.show(event);
    }
    this.placeFigures();
  }

  drawBoard() {
    const g = this.add.graphics();
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const dark = (row + col) % 2 === 0;
        const [a, b] = row >= PLAYER_ROW ? [0x4f8a4a, 0x5a9955] : [0x6d6478, 0x786f84];
        g.fillStyle(dark ? a : b).fillRect(col * CELL - WIDTH / 2, row * CELL - HEIGHT / 2, CELL, CELL);
      }
    }
    return g;
  }

  drawBench() {
    const g = this.add.graphics();
    for (let slot = 0; slot < this.benchRows * BENCH.cols; slot++) {
      const { x, y } = this.benchPosition(slot);
      g.fillStyle(0x2c3346).fillRect(x - BENCH.cell / 2 + 1, y - BENCH.cell / 2 + 1, BENCH.cell - 2, BENCH.cell - 2);
    }
    return g;
  }

  // Egy kispadhely közepe.
  benchPosition(slot) {
    const col = slot % BENCH.cols;
    const row = Math.floor(slot / BENCH.cols);
    return { x: (col + 0.5) * BENCH.cell - WIDTH / 2, y: HEIGHT / 2 + BENCH.gap + (row + 0.5) * BENCH.cell };
  }

  // Elöl a létszám, utána fajonként egy jelző, például „Ork 2/3”. Sárga, ha
  // már jár a bónusz. Koppintásra kiírja, mit ad.
  refreshRaceLabels() {
    for (const label of this.raceLabels) label.destroy();
    const count = createLabel(this, `Harcol: ${this.placed.length}/${MAX_FIGHTERS}`, 14).setPadding(5, 8);
    const chips = countRaces(this.placed.map((fighter) => fighter.race)).map((info) => {
      const { race, count: members, value, next } = info;
      const label = createLabel(this, `${races[race].name} ${members}/${next ?? members}`, 14, value ? '#ffd166' : '#9aa3b5');
      label.setPadding(5, 8).setInteractive({ useHandCursor: true });
      label.on('pointerdown', () => {
        if (this.phase === 'placing') this.banner.setText(this.describeRace(info));
      });
      return label;
    });
    this.raceLabels = [count, ...chips];
  }

  describeRace({ race, value }) {
    const { name, bonus, text, levels, format } = races[race];
    const steps = Object.entries(levels).map(
      ([count, bonusValue]) => `${count} tag: ${format(bonusValue)}${bonusValue === value ? ' (most)' : ''}`,
    );
    return `${name}: ${bonus}\n${text}\n${steps.join('   ')}`;
  }

  // --- Felállítás ---

  pickUp(pointer) {
    if (this.phase !== 'placing' || this.dragged) return;
    const fighter = this.playerAt(this.placeAt(pointer));
    if (!fighter) return;
    this.dragged = { fighter, pointerId: pointer.id };
    const { name, kind, level, xp, nextXp } = this.members.get(fighter.id);
    const progress = nextXp ? `${xp}/${nextXp} TP` : 'a legmagasabb';
    const ability = abilities[fighter.ability];
    const worn = this.members.get(fighter.id).stats.items.map((id) => ` ${items[id].icon}`).join('');
    this.banner.setText(`${name} (${kind})\n${level}. szint (${progress})${worn}\n${ability.name}: ${chargeNeeded(fighter)} ütés után ${ability.text}`);
    this.drag(pointer);
  }

  drag(pointer) {
    if (this.dragged?.pointerId !== pointer.id) return;
    const { x, y } = this.toArena(pointer);
    this.dragged.x = x;
    this.dragged.y = y;
  }

  // Ha a célhelyen már áll valaki, helyet cserélnek.
  drop(pointer) {
    if (this.dragged?.pointerId !== pointer.id) return;
    const { fighter } = this.dragged;
    this.dragged = null;
    const place = this.placeAt(pointer);
    if (!place) return;
    const other = this.playerAt(place);
    if (other === fighter) return;
    const joins = fighter.slot !== null && place.slot === null && !other;
    if (joins && this.placed.length >= MAX_FIGHTERS) {
      this.banner.setText(`Egyszerre legfeljebb ${MAX_FIGHTERS} csatlós harcolhat.\nHúzd rá valakire, és helyet cserélnek.`);
      return;
    }
    if (other) this.putDown(other, { col: fighter.col, row: fighter.row, slot: fighter.slot });
    this.putDown(fighter, place);
    this.refreshRaceLabels();
    this.layout();
  }

  putDown(fighter, { col, row, slot }) {
    Object.assign(fighter, { col, row, slot, from: { col, row } });
  }

  playerAt(place) {
    if (!place) return undefined;
    const { col, row, slot } = place;
    return this.players.find((f) => f.slot === slot && (slot !== null || (f.col === col && f.row === row)));
  }

  toArena({ x, y }) {
    return { x: (x - this.arena.x) / this.arena.scale, y: (y - this.arena.y) / this.arena.scale };
  }

  // Melyik mező vagy kispadhely van az ujj alatt? Máshol null.
  placeAt(pointer) {
    const { x, y } = this.toArena(pointer);
    const cell = { col: Math.floor((x + WIDTH / 2) / CELL), row: Math.floor((y + HEIGHT / 2) / CELL), slot: null };
    if (isPlayerCell(cell)) return cell;
    const benchCol = Math.floor((x + WIDTH / 2) / BENCH.cell);
    const benchRow = Math.floor((y - HEIGHT / 2 - BENCH.gap) / BENCH.cell);
    if (benchCol < 0 || benchCol >= BENCH.cols || benchRow < 0 || benchRow >= this.benchRows) return null;
    return { col: 0, row: 0, slot: benchRow * BENCH.cols + benchCol };
  }

  // Minden koppintás a következő italt választja, a végén egyiket sem.
  nextPotion() {
    const choices = [null, ...Object.keys(this.ownedPotions)];
    this.potion = choices[(choices.indexOf(this.potion) + 1) % choices.length];
    if (!this.potion) {
      this.potionButton.setText('Ital');
      this.banner.setText('Most nem isztok semmit.');
      return;
    }
    const { name, icon, text } = potions[this.potion];
    this.potionButton.setText(`Ital ${icon}`);
    this.banner.setText(`${name} (${this.ownedPotions[this.potion]} db): ${text}\nA csata elején isszátok meg. Koppints újra a következőhöz!`);
  }

  // --- Harc ---

  startFight() {
    if (this.placed.length === 0) {
      this.banner.setText('Állíts fel legalább egy csatlóst!');
      return;
    }
    this.dragged = null;
    this.formation = this.placed.map(({ id, col, row }) => ({ id, col, row }));
    this.battle = createBattle([...this.placed, ...this.enemies], this.potion);
    this.benchGraphics.setVisible(false);
    for (const fighter of this.players) this.views.get(fighter).figure.setVisible(fighter.slot === null);
    this.phase = 'fighting';
    this.removeButtons();
    this.banner.setText('Harc!');
  }

  show(event) {
    switch (event.type) {
      case 'attack':
        this.showAttack(event);
        break;
      case 'ability':
        this.showAbility(event);
        break;
      case 'dodge':
        this.showFloat(event.fighter, 'Mellé!', '#c9d4ff');
        break;
      case 'rescue':
        this.showFloat(event.fighter, 'Megmenekült!', '#ffffff');
        break;
      case 'fury':
        this.banner.setText('Elhúzódik a harc: mindenki egyre nagyobbat üt!');
        break;
      case 'death':
        this.showDeath(event.fighter);
        break;
      case 'won':
      case 'lost':
        this.finish(event.type === 'won');
        break;
    }
  }

  showAttack({ fighter, target }) {
    const view = this.views.get(fighter);
    const from = this.position(fighter);
    const to = this.position(target);
    poseFigure(view.figure, 'hit', to.x - from.x);
    if (fighter.range > 1) {
      const color = fighter.side === 'player' ? 0xffffff : 0xff9f45;
      arrow(this, { x: from.x, y: from.y - 25 }, { x: to.x, y: to.y - 25 }, color);
    } else {
      // A közelharcos az ellenfele felé lendül, aztán vissza.
      const lunge = { x: (to.x - from.x) * 0.35, y: (to.y - from.y) * 0.35 };
      this.tweens.add({ targets: view.lunge, ...lunge, duration: 90, yoyo: true });
    }
    this.flash(target);
  }

  // Akit megütöttek, egy pillanatra elhalványul.
  flash(fighter) {
    if (!isAlive(fighter)) return;
    this.tweens.add({ targets: this.views.get(fighter).figure, alpha: { from: 0.4, to: 1 }, duration: 200 });
  }

  showAbility({ fighter, targets, from }) {
    const body = (cell) => {
      const { x, y } = this.position(cell);
      return { x, y: y - 25 };
    };
    const self = body(fighter);
    const { name } = abilities[fighter.ability];
    poseFigure(this.views.get(fighter).figure, 'hit');
    floatText(this, Math.max(-100, Math.min(100, self.x)), self.y - 45, `${name}!`, '#ffd166');

    switch (fighter.ability) {
      case 'wall':
        for (const ally of targets) ring(this, body(ally).x, body(ally).y, 32, 0x5ab8ff);
        return;
      case 'heal':
        arrow(this, self, body(targets[0]), 0x7ee081);
        ring(this, body(targets[0]).x, body(targets[0]).y, 32, 0x7ee081);
        return;
      case 'whirl':
        ring(this, self.x, self.y, CELL * 1.4, 0xff9f45);
        break;
      case 'pierce': {
        // A nyíl a legtávolabbi eltalált ellenfélig repül.
        const far = (enemy) => Math.hypot(enemy.col - fighter.col, enemy.row - fighter.row);
        arrow(this, self, body(targets.reduce((a, b) => (far(b) > far(a) ? b : a))), 0xffd166);
        break;
      }
      case 'shadowStep':
        arrow(this, body({ ...fighter, ...from, from, moveLeft: 0 }), self, 0xc77dff);
        break;
    }
    for (const enemy of targets) {
      ring(this, body(enemy).x, body(enemy).y, 24, 0xffd166);
      this.flash(enemy);
    }
  }

  showDeath(fighter) {
    const { figure } = this.views.get(fighter);
    this.tweens.killTweensOf(figure);
    this.tweens.add({ targets: figure, angle: 90, alpha: 0, duration: 700 });
    if (fighter.side !== 'player') return;
    this.showFloat(fighter, `${this.members.get(fighter.id).name} elesett!`, '#ff8c8c');
  }

  // Felszálló felirat egy harcos fölött, a képernyőn belül tartva.
  showFloat(fighter, text, color) {
    const { x, y } = this.position(fighter);
    floatText(this, Math.max(-100, Math.min(100, x)), y - 40, text, color);
  }

  finish(won) {
    this.phase = 'over';
    const fallen = this.placed.filter((fighter) => !isAlive(fighter)).map(({ id }) => id);
    const { xp, gold, levelUps, loot } = this.onResult({ won, fallen, formation: this.formation, potion: this.potion });
    const names = fallen.map((id) => this.members.get(id).name).join(', ');
    if (!won) this.banner.setText('Vereség. Mindenki elesett, aki harcolt.');
    else {
      const raised = levelUps.map(({ id, level }) => `${this.members.get(id).name} (${level}.)`).join(', ');
      const lines = [
        `Győzelem! Minden túlélő +${xp} TP, zsákmány: ${gold} arany`,
        names ? `Elesett: ${names}.` : 'Mindenki túlélte!',
        raised && `Szintet lépett: ${raised}`,
        loot && `Új tárgy: ${items[loot].icon} ${items[loot].name}`,
      ];
      this.banner.setFontSize(15).setText(lines.filter(Boolean).join('\n')); // sok sor is elférjen
      for (const levelUp of levelUps) this.showLevelUp(levelUp);
    }

    // Kis szünet, hogy a kapkodó ujj ne nyomja meg véletlenül a gombot.
    this.time.delayedCall(900, () => {
      this.buttons = [createButton(this, 'Tovább', () => this.leave({ won }))];
      this.layout();
    });
  }

  showLevelUp({ id, level }) {
    const fighter = this.placed.find((f) => f.id === id);
    const { x, y } = this.position(fighter);
    this.views.get(fighter).levelText.setText(level);
    ring(this, x, y - 25, 40, 0xffd166);
    floatText(this, Math.max(-110, Math.min(110, x)), y - 70, 'Szintlépés!', '#ffd166');
  }

  leave(result) {
    this.scene.stop();
    this.scene.wake('MapScene', { group: this.group, ...result });
  }

  // --- Megjelenítés ---

  // Hol van most a harcos talpa. Lépés közben a két mező között jár.
  position({ col, row, from, moveLeft, moveTime }) {
    const left = moveLeft / moveTime;
    const x = col + (from.col - col) * left;
    const y = row + (from.row - row) * left;
    return { x: (x + 0.5) * CELL - WIDTH / 2, y: (y + 0.5) * CELL - HEIGHT / 2 + FEET };
  }

  placeFigures() {
    const g = this.lifeBars.clear();
    for (const fighter of [...this.enemies, ...this.players]) {
      const { figure, look, height, lunge, levelText } = this.views.get(fighter);
      const isDragged = this.dragged?.fighter === fighter;
      const onBench = fighter.side === 'player' && fighter.slot !== null;
      const small = onBench && !isDragged;
      const isWalking = this.phase === 'fighting' && isAlive(fighter) && fighter.moveLeft > 0;
      poseFigure(figure, isWalking ? 'walk' : 'idle', isWalking ? fighter.col - fighter.from.col : 0);
      let { x, y } = this.position(fighter);
      if (onBench) ({ x, y } = this.benchPosition(fighter.slot));
      if (onBench) y += BENCH.cell * 0.4;
      if (isDragged) ({ x, y } = this.dragged);
      figure.setPosition(x + lunge.x, y + lunge.y).setScale(small ? look.scale * BENCH.scale : look.scale);
      if (!onBench && isAlive(fighter)) this.drawBars(g, fighter, x, y - height);
      if (levelText) {
        levelText.setPosition(small ? x + 15 : x - 28, small ? y - 4 : y - height - 11);
        levelText.setVisible(isAlive(fighter) && (!onBench || this.phase === 'placing'));
      }
    }
    this.figures.sort('y'); // aki lejjebb áll, az van elöl
  }

  // Fentről lefelé: pajzs, életerő, a képesség töltése.
  drawBars(g, fighter, x, y) {
    const { side, life, maxLife, shield, ability, charge } = fighter;
    if (shield > 0) g.fillStyle(0x5ab8ff).fillRect(x - 20, y - 20, 40 * Math.min(1, shield / abilities.wall.shield), 4);
    g.fillStyle(0x000000, 0.6).fillRect(x - 21, y - 15, 42, 7);
    g.fillStyle(side === 'player' ? 0x7ee081 : 0xe5534b).fillRect(x - 20, y - 14, 40 * (life / maxLife), 5);
    if (!ability) return;

    const count = chargeNeeded(fighter);
    const bright = isCharged(fighter) && Math.floor(this.time.now / 120) % 2 === 0; // ha megtelt, villog
    for (let i = 0; i < count; i++) {
      const dotX = x + (i - (count - 1) / 2) * 10;
      g.fillStyle(0x000000, 0.7).fillCircle(dotX, y - 3, 4);
      if (i < charge) g.fillStyle(bright ? 0xffffff : 0xffd166).fillCircle(dotX, y - 3, 3);
    }
  }

  removeButtons() {
    for (const button of this.buttons) button.destroy();
    this.buttons = [];
  }

  layout() {
    const { width, height } = this.scale;
    const sideways = width > height; // fekvő képernyőn a gombok oldalra kerülnek
    const areaHeight = height - TOP_SPACE - (sideways ? 0 : BUTTON_SPACE);
    const benchHeight = BENCH.gap + this.benchRows * BENCH.cell;
    const scale = Math.min(width / WIDTH, areaHeight / (HEIGHT + benchHeight), 1.5);
    // A (0, 0) a csatatér közepe, a kispad alatta van.
    this.arena.setPosition(width / 2, TOP_SPACE + areaHeight / 2 - (benchHeight / 2) * scale).setScale(scale);
    this.banner.setPosition(width / 2, 58).setWordWrapWidth(width - 16);
    const total = this.raceLabels.reduce((sum, label) => sum + label.width, 0);
    let x = (width - total) / 2;
    for (const label of this.raceLabels) {
      label.setPosition(x + label.width / 2, TOP_SPACE - 18);
      x += label.width;
    }
    this.buttons.forEach((button, i) => {
      const last = this.buttons.length - 1;
      if (sideways) button.setPosition(width - 110, height - 50 - (last - i) * 70);
      else button.setPosition(width / 2 + (i - last / 2) * (last === 2 ? 126 : 180), height - 50);
    });
  }
}
