import * as Phaser from 'phaser';
import {
  COLS, PLAYER_ROW, ROWS, createBattle, createFighter, defaultPlaces, isAlive, isPlayerCell, stepBattle,
} from '../battle/battle.js';
import { creatures } from '../creatures.js';
import { enemies, enemyGroups } from '../enemies.js';
import { arrow, floatText } from '../recruit/effects.js';
import { createButton, createFigure, createLabel } from '../ui/widgets.js';

const CELL = 60;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const FEET = 20; // a figura talpa ennyivel van a mező közepe alatt
const TOP_SPACE = 120; // hely a feliratnak
const BUTTON_SPACE = 100; // álló képernyőn hely a gomboknak

// Automata csata. A játékos előbb felállítja a csatlósait, aztán a harc
// magától lefut. A szabályok a battle/battle.js fájlban vannak.
export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  init({ groupId, team, onResult }) {
    this.onResult = onResult; // azonnal szól a térképnek, hogy menthesse az eredményt
    this.groupId = groupId;
    this.team = team;
    this.phase = 'placing'; // placing -> fighting -> over
    this.dragged = null;
  }

  create() {
    const { name, fighters } = enemyGroups[this.groupId];
    const places = defaultPlaces(this.team.map((id) => creatures[id].stats));
    this.fighters = [
      ...this.team.map((id, i) => createFighter(id, 'player', creatures[id].stats, places[i])),
      ...fighters.map(({ enemy, col, row }) => createFighter(enemy, 'enemy', enemies[enemy].stats, { col, row })),
    ];
    this.battle = createBattle(this.fighters);

    this.figures = this.add.container(0, 0);
    this.views = new Map(this.fighters.map((fighter) => [fighter, this.createView(fighter)]));
    this.lifeBars = this.add.graphics();
    this.arena = this.add.container(0, 0, [this.drawBoard(), this.figures, this.lifeBars]).setDepth(-1);

    this.banner = createLabel(this, `${name}: húzd a helyükre a csatlósaidat!\nAki a harcban elesik, végleg meghal.`, 18);
    this.buttons = [
      createButton(this, 'Vissza', () => this.leave({ retreated: true }), 'Q'),
      createButton(this, 'Kezdés', () => this.startFight()),
    ];

    this.input.on('pointerdown', this.pickUp, this);
    this.input.on('pointermove', this.drag, this);
    this.input.on('pointerup', this.drop, this);
    this.input.on('pointerupoutside', this.drop, this);

    this.placeFigures();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  update(time, delta) {
    if (this.phase === 'fighting') {
      const events = stepBattle(this.battle, Math.min(delta, 50) / 1000);
      for (const event of events) this.show(event);
    }
    this.placeFigures();
  }

  createView({ id, side }) {
    const { look } = side === 'player' ? creatures[id] : enemies[id];
    const figure = createFigure(this, look);
    this.figures.add(figure);
    return { figure, height: 46 * look.scale, lunge: { x: 0, y: 0 } };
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

  // --- Felállítás ---

  pickUp(pointer) {
    if (this.phase !== 'placing' || this.dragged) return;
    const fighter = this.playerAt(this.cellAt(pointer));
    if (!fighter) return;
    this.dragged = { fighter, pointerId: pointer.id };
    const { name, role } = creatures[fighter.id];
    this.banner.setText(`${name} (${role})\nAki a harcban elesik, végleg meghal.`);
    this.drag(pointer);
  }

  drag(pointer) {
    if (this.dragged?.pointerId !== pointer.id) return;
    const { x, y } = this.toArena(pointer);
    this.dragged.x = x;
    this.dragged.y = y;
  }

  // Ha a célmezőn már áll valaki, helyet cserélnek.
  drop(pointer) {
    if (this.dragged?.pointerId !== pointer.id) return;
    const { fighter } = this.dragged;
    this.dragged = null;
    const cell = this.cellAt(pointer);
    if (!isPlayerCell(cell)) return;
    const other = this.playerAt(cell);
    if (other) this.putDown(other, { col: fighter.col, row: fighter.row });
    this.putDown(fighter, cell);
  }

  putDown(fighter, { col, row }) {
    Object.assign(fighter, { col, row, from: { col, row } });
  }

  playerAt({ col, row }) {
    return this.fighters.find((f) => f.side === 'player' && f.col === col && f.row === row);
  }

  toArena({ x, y }) {
    return { x: (x - this.arena.x) / this.arena.scale, y: (y - this.arena.y) / this.arena.scale };
  }

  cellAt(pointer) {
    const { x, y } = this.toArena(pointer);
    return { col: Math.floor((x + WIDTH / 2) / CELL), row: Math.floor((y + HEIGHT / 2) / CELL) };
  }

  // --- Harc ---

  startFight() {
    this.dragged = null;
    this.phase = 'fighting';
    this.removeButtons();
    this.banner.setText('Harc!');
  }

  show(event) {
    switch (event.type) {
      case 'attack':
        this.showAttack(event);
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
    if (fighter.range > 1) {
      const color = fighter.side === 'player' ? 0xffffff : 0xff9f45;
      arrow(this, { x: from.x, y: from.y - 25 }, { x: to.x, y: to.y - 25 }, color);
    } else {
      // A közelharcos az ellenfele felé lendül, aztán vissza.
      const lunge = { x: (to.x - from.x) * 0.35, y: (to.y - from.y) * 0.35 };
      this.tweens.add({ targets: view.lunge, ...lunge, duration: 90, yoyo: true });
    }
    if (isAlive(target)) {
      this.tweens.add({ targets: this.views.get(target).figure, alpha: { from: 0.4, to: 1 }, duration: 200 });
    }
  }

  showDeath(fighter) {
    const { figure } = this.views.get(fighter);
    this.tweens.killTweensOf(figure);
    this.tweens.add({ targets: figure, angle: 90, alpha: 0, duration: 700 });
    if (fighter.side !== 'player') return;
    const { x, y } = this.position(fighter);
    floatText(this, Math.max(-100, Math.min(100, x)), y - 40, `${creatures[fighter.id].name} elesett!`, '#ff8c8c');
  }

  finish(won) {
    this.phase = 'over';
    const fallen = this.fighters.filter((f) => f.side === 'player' && !isAlive(f)).map((f) => f.id);
    this.onResult({ won, fallen });
    const names = fallen.map((id) => creatures[id].name).join(', ');
    if (!won) this.banner.setText('Vereség. Az egész csapatod elesett.');
    else this.banner.setText(`Győzelem!\n${names ? `Elesett: ${names}.` : 'Mindenki túlélte!'}`);

    // Kis szünet, hogy a kapkodó ujj ne nyomja meg véletlenül a gombot.
    this.time.delayedCall(900, () => {
      this.buttons = [createButton(this, 'Tovább', () => this.leave({ won }))];
      this.layout();
    });
  }

  leave(result) {
    this.scene.stop();
    this.scene.wake('MapScene', { groupId: this.groupId, ...result });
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
    for (const fighter of this.fighters) {
      const { figure, height, lunge } = this.views.get(fighter);
      let { x, y } = this.position(fighter);
      if (this.dragged?.fighter === fighter) ({ x, y } = this.dragged);
      figure.setPosition(x + lunge.x, y + lunge.y);
      if (!isAlive(fighter)) continue;
      g.fillStyle(0x000000, 0.6).fillRect(x - 21, y - height - 8, 42, 7);
      g.fillStyle(fighter.side === 'player' ? 0x7ee081 : 0xe5534b);
      g.fillRect(x - 20, y - height - 7, 40 * (fighter.life / fighter.maxLife), 5);
    }
    this.figures.sort('y'); // aki lejjebb áll, az van elöl
  }

  removeButtons() {
    for (const button of this.buttons) button.destroy();
    this.buttons = [];
  }

  layout() {
    const { width, height } = this.scale;
    const sideways = width > height; // fekvő képernyőn a gombok oldalra kerülnek
    const areaHeight = height - TOP_SPACE - (sideways ? 0 : BUTTON_SPACE);
    this.arena
      .setPosition(width / 2, TOP_SPACE + areaHeight / 2)
      .setScale(Math.min(width / WIDTH, areaHeight / HEIGHT, 1.5));
    this.banner.setPosition(width / 2, 60).setWordWrapWidth(width - 24);
    this.buttons.forEach((button, i) => {
      const last = this.buttons.length - 1;
      if (sideways) button.setPosition(width - 110, height - 50 - (last - i) * 70);
      else button.setPosition(width / 2 + (i - last / 2) * 180, height - 50);
    });
  }
}
