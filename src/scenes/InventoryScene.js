import * as Phaser from 'phaser';
import { createFighter } from '../battle/battle.js';
import { getCreature } from '../gameState.js';
import { equip, ownerOf, unequip } from '../inventory.js';
import { SLOTS, items } from '../items.js';
import { potions } from '../potions.js';
import { createButton, createFigure, createLabel } from '../ui/widgets.js';

const WIDTH = 360; // a csapat és a tárgyak része is ilyen széles
const HEADER = 50; // hely felül a címnek
const TEAM = { cols: 5, cellW: WIDTH / 5, cellH: 78 };
const BAG = { cols: 7, cell: WIDTH / 7, y: 128 };
const DETAILS_HEIGHT = 390;
const GAP = 16;
const COLORS = { cell: 0x2c3346, selected: 0xffd166, worn: 0x7ee081 };

const number = (value) => value.toLocaleString('hu', { maximumFractionDigits: 1 });

// A hátizsák: koppintással kiválasztunk egy csatlóst és egy tárgyat, a gomb
// pedig ráadja vagy leveszi.
export class InventoryScene extends Phaser.Scene {
  constructor() {
    super('InventoryScene');
  }

  // state: a játék állása. onChange: minden változás után szól, hogy menteni kell.
  init({ state, onChange }) {
    this.state = state;
    this.onChange = onChange;
    this.creatureId = state.team[0] ?? null;
    this.itemId = state.items[0] ?? null;
  }

  create() {
    this.title = createLabel(this, 'Hátizsák', 22, '#ffd166');
    this.closeButton = createButton(this, 'Vissza', () => this.leave(), 'Q').setFontSize(14).setPadding(10, 8);
    this.actionButton = createButton(this, '', () => this.useItem()).setFontSize(18).setPadding(18, 10);
    this.refresh();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  leave() {
    this.scene.stop();
    this.scene.wake('MapScene', { closed: true });
  }

  useItem() {
    if (this.isWorn) unequip(this.state, this.itemId);
    else equip(this.state, this.creatureId, this.itemId);
    this.onChange();
    this.refresh();
  }

  // A kiválasztott tárgy a kiválasztott csatlóson van-e?
  get isWorn() {
    return Boolean(this.creatureId) && ownerOf(this.state, this.itemId) === this.creatureId;
  }

  // Minden koppintás után újrarajzol mindent.
  refresh() {
    this.teamView?.destroy();
    this.details?.destroy();
    this.teamView = this.drawTeam();
    this.details = this.drawDetails();
    this.actionButton.setVisible(Boolean(this.creatureId && this.itemId));
    if (this.actionButton.visible) {
      this.actionButton.setText(this.isWorn ? 'Levétel' : `Ráadás: ${this.nameOf(this.creatureId)}`);
    }
    this.layout();
  }

  nameOf(creatureId) {
    return getCreature(this.state, creatureId).name;
  }

  drawTeam() {
    const { team, equipment } = this.state;
    const view = this.add.container(0, 0);
    if (team.length === 0) view.add(this.text(WIDTH / 2, 30, 'Még nincs csatlósod, akire tárgyat tehetnél.', 15));
    team.forEach((id, i) => {
      const x = (i % TEAM.cols) * TEAM.cellW;
      const y = Math.floor(i / TEAM.cols) * TEAM.cellH;
      const { name, look } = getCreature(this.state, id);
      const icons = Object.values(equipment[id] ?? {}).map((itemId) => items[itemId].icon);
      const figure = createFigure(this, { ...look, scale: look.scale * 0.8 }).setPosition(x + 26, y + 54);
      view.add([
        this.cell(x, y, TEAM.cellW, TEAM.cellH, id === this.creatureId ? COLORS.selected : null, () => {
          this.creatureId = id;
        }),
        figure,
        this.text(x + TEAM.cellW / 2, y + 66, name, 13),
        ...icons.map((icon, n) => this.text(x + 57, y + 18 + n * 22, icon, 15)),
      ]);
    });
    return view;
  }

  drawDetails() {
    const { state, creatureId, itemId } = this;
    const view = this.add.container(0, 0);
    if (creatureId) view.add(this.drawCreature(creatureId));
    view.add(this.text(WIDTH / 2, BAG.y - 14, `Tárgyak: ${state.items.length}${this.listPotions()}`, 14, '#ffd166'));
    state.items.forEach((id, i) => {
      const x = (i % BAG.cols) * BAG.cell;
      const y = BAG.y + Math.floor(i / BAG.cols) * BAG.cell;
      const owner = ownerOf(state, id);
      view.add([
        this.cell(x, y, BAG.cell, BAG.cell, id === itemId ? COLORS.selected : null, () => {
          this.itemId = id;
        }),
        this.text(x + BAG.cell / 2, y + BAG.cell / 2, items[id].icon, 24),
      ]);
      // Zöld pötty: valaki már viseli.
      if (owner) view.add(this.add.circle(x + BAG.cell - 9, y + 9, 4, COLORS.worn));
    });
    view.add(this.text(WIDTH / 2, 288, this.describeItem(), 15));
    return view;
  }

  // Például „   Italok: 🧪 2”. Az italokat a csata előtt lehet meginni.
  listPotions() {
    const owned = Object.entries(this.state.potions).map(([id, count]) => `${potions[id].icon} ${count}`);
    return owned.length > 0 ? `   Italok: ${owned.join('  ')}` : '';
  }

  drawCreature(id) {
    const { name, kind, level, stats } = getCreature(this.state, id);
    const { maxLife, damage, attackTime } = createFighter(id, 'player', stats, { col: 0, row: 0 }); // a tárgyak hatásával
    const worn = this.state.equipment[id] ?? {};
    return [
      this.text(WIDTH / 2, 12, `${name} (${kind}), ${level}. szint`, 16, '#ffd166'),
      this.text(WIDTH / 2, 36, `Életerő: ${number(maxLife)}   Sebzés: ${number(damage)}   Ütés: ${number(attackTime)} mp`, 14),
      ...Object.entries(SLOTS).map(([slot, label], i) => {
        const item = items[worn[slot]];
        return this.text(WIDTH / 2, 62 + i * 22, `${label}: ${item ? `${item.icon} ${item.name}` : 'üres'}`, 14, item ? '#ffffff' : '#9aa3b5');
      }),
    ];
  }

  describeItem() {
    if (!this.itemId) return 'Még nincs tárgyad.\nKeress ládákat vagy egy boltot!';
    const { name, slot, text } = items[this.itemId];
    const owner = ownerOf(this.state, this.itemId);
    return `${name} (${SLOTS[slot].toLowerCase()})\n${text}\n${owner ? `Viseli: ${this.nameOf(owner)}` : 'A hátizsákban van.'}`;
  }

  text(x, y, content, size, color) {
    return createLabel(this, content, size, color).setPosition(x, y).setWordWrapWidth(WIDTH);
  }

  // Koppintható kocka. outline: a keret színe, ha ki van választva.
  cell(x, y, width, height, outline, select) {
    const box = this.add.rectangle(x + 2, y + 2, width - 4, height - 4, COLORS.cell).setOrigin(0);
    if (outline) box.setStrokeStyle(3, outline);
    box.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      select();
      this.refresh();
    });
    return box;
  }

  // Álló képernyőn egymás alatt, fekvőn egymás mellett van a két rész.
  layout() {
    const { width, height } = this.scale;
    const sideways = width > height;
    const teamHeight = Math.max(1, Math.ceil(this.state.team.length / TEAM.cols)) * TEAM.cellH;
    const totalWidth = sideways ? WIDTH * 2 + GAP : WIDTH;
    const totalHeight = sideways ? Math.max(teamHeight, DETAILS_HEIGHT) : teamHeight + GAP + DETAILS_HEIGHT;
    const scale = Math.min((width - 16) / totalWidth, (height - HEADER - 8) / totalHeight, 1.4);
    const left = (width - totalWidth * scale) / 2;
    const detailsX = sideways ? left + (WIDTH + GAP) * scale : left;
    const detailsY = sideways ? HEADER : HEADER + (teamHeight + GAP) * scale;
    this.teamView.setPosition(left, HEADER).setScale(scale);
    this.details.setPosition(detailsX, detailsY).setScale(scale);
    this.actionButton.setPosition(detailsX + (WIDTH / 2) * scale, detailsY + 356 * scale).setScale(scale);
    this.title.setPosition(width / 2, HEADER / 2);
    this.closeButton.setPosition(width - 48, HEADER / 2);
  }
}
