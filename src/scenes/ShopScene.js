import * as Phaser from 'phaser';
import { getCreature } from '../gameState.js';
import { ownerOf } from '../inventory.js';
import { SLOTS, items } from '../items.js';
import { potions } from '../potions.js';
import { buy, goodsOf, sell, sellPrice, sellable, shops } from '../shops.js';
import { characters } from '../story/characters.js';
import { createButton, createLabel } from '../ui/widgets.js';

const WIDTH = 360;
const HEADER = 50;
const GRID = { cols: 6, cellW: WIDTH / 6, cellH: 66, minRows: 2 };
const TOP = 112; // hely az áruk fölött a köszönésnek és a füleknek
const DETAILS_HEIGHT = 170;
const COLORS = { cell: 0x2c3346, selected: 0xffd166, worn: 0x7ee081 };

// Bolt két füllel: vétel és eladás.
export class ShopScene extends Phaser.Scene {
  constructor() {
    super('ShopScene');
  }

  // keeperId: melyik boltos (shops.js). onChange: minden alku után menteni kell.
  init({ state, keeperId, onChange }) {
    this.state = state;
    this.keeperId = keeperId;
    this.onChange = onChange;
    this.isSelling = false;
    this.index = 0; // a kiválasztott áru sorszáma
  }

  create() {
    this.title = createLabel(this, characters[this.keeperId].name, 18, '#ffd166');
    this.goldLabel = createLabel(this, '', 16);
    this.closeButton = createButton(this, 'Vissza', () => this.leave(), 'Q').setFontSize(14).setPadding(10, 8);
    this.actionButton = createButton(this, '', () => this.trade()).setFontSize(18).setPadding(18, 10);
    this.speech = shops[this.keeperId].greeting;
    this.refresh();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  leave() {
    this.scene.stop();
    this.scene.wake('MapScene', { closed: true });
  }

  // A mostani fül kínálata, egységes formában.
  get wares() {
    if (!this.isSelling) return goodsOf(this.state, this.keeperId);
    return sellable(this.state).map((id) => ({ type: 'item', id, price: sellPrice(id) }));
  }

  trade() {
    const ware = this.wares[this.index];
    if (this.isSelling) {
      sell(this.state, ware.id);
      this.speech = 'Eladva! Ha meggondolod magad, ennyiért vissza is veheted.';
    } else if (buy(this.state, ware)) this.speech = 'Öröm veled üzletelni!';
    else this.speech = 'Ehhez még kevés az aranyad.';
    this.onChange();
    this.refresh();
  }

  // Minden koppintás után újrarajzol mindent.
  refresh() {
    this.view?.destroy();
    this.details?.destroy();
    const { wares } = this;
    this.index = Math.max(0, Math.min(this.index, wares.length - 1));
    this.goldLabel.setText(`${this.state.gold} arany`);
    this.view = this.drawWares(wares);
    this.details = this.drawDetails(wares[this.index]);
    this.actionButton.setVisible(wares.length > 0);
    if (wares.length > 0) this.actionButton.setText(`${this.isSelling ? 'Eladás' : 'Vétel'}: ${wares[this.index].price} arany`);
    this.rows = Math.max(GRID.minRows, Math.ceil(wares.length / GRID.cols));
    this.layout();
  }

  drawWares(wares) {
    const view = this.add.container(0, 0, [
      this.text(WIDTH / 2, 24, `„${this.speech}”`, 15),
      ...this.drawTab(0, 'Vétel', false),
      ...this.drawTab(WIDTH / 2, 'Eladás', true),
    ]);
    if (wares.length === 0) view.add(this.text(WIDTH / 2, TOP + 40, 'Nincs eladható tárgyad.', 15, '#9aa3b5'));
    wares.forEach(({ type, id, price }, i) => {
      const x = (i % GRID.cols) * GRID.cellW;
      const y = TOP + Math.floor(i / GRID.cols) * GRID.cellH;
      const { icon } = type === 'item' ? items[id] : potions[id];
      const canPay = this.isSelling || price <= this.state.gold;
      view.add([
        this.cell(x, y, GRID.cellW, GRID.cellH, i === this.index, () => {
          this.index = i;
        }),
        this.text(x + GRID.cellW / 2, y + 26, icon, 24),
        this.text(x + GRID.cellW / 2, y + 53, price, 13, canPay ? '#ffd166' : '#ff8c8c'),
      ]);
      if (this.isSelling && ownerOf(this.state, id)) view.add(this.add.circle(x + GRID.cellW - 9, y + 9, 4, COLORS.worn));
    });
    return view;
  }

  drawTab(x, label, isSelling) {
    const isOpen = this.isSelling === isSelling;
    return [
      this.cell(x, 60, WIDTH / 2, 42, isOpen, () => {
        this.isSelling = isSelling;
        this.index = 0;
      }),
      this.text(x + WIDTH / 4, 81, label, 16, isOpen ? '#ffd166' : '#9aa3b5'),
    ];
  }

  drawDetails(ware) {
    const view = this.add.container(0, 0);
    if (!ware) return view;
    if (ware.type === 'potion') {
      const { name, text } = potions[ware.id];
      view.add(this.text(WIDTH / 2, 44, `${name} (ital, egy csatára)\n${text}\nNálad van: ${this.state.potions[ware.id] ?? 0}`, 15));
      return view;
    }
    const { name, slot, text } = items[ware.id];
    const owner = ownerOf(this.state, ware.id);
    const lines = [`${name} (${SLOTS[slot].toLowerCase()})`, text, owner && `Viseli: ${getCreature(this.state, owner).name}`];
    view.add(this.text(WIDTH / 2, 44, lines.filter(Boolean).join('\n'), 15));
    return view;
  }

  text(x, y, content, size, color) {
    return createLabel(this, content, size, color).setPosition(x, y).setWordWrapWidth(WIDTH);
  }

  cell(x, y, width, height, isSelected, select) {
    const box = this.add.rectangle(x + 2, y + 2, width - 4, height - 4, COLORS.cell).setOrigin(0);
    if (isSelected) box.setStrokeStyle(3, COLORS.selected);
    box.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      select();
      this.refresh();
    });
    return box;
  }

  // Álló képernyőn az áru leírása alul, fekvőn oldalt van.
  layout() {
    const { width, height } = this.scale;
    const sideways = width > height;
    const gridHeight = TOP + this.rows * GRID.cellH;
    const totalWidth = sideways ? WIDTH * 2 + 16 : WIDTH;
    const totalHeight = sideways ? Math.max(gridHeight, DETAILS_HEIGHT) : gridHeight + DETAILS_HEIGHT;
    const scale = Math.min((width - 16) / totalWidth, (height - HEADER - 8) / totalHeight, 1.4);
    const left = (width - totalWidth * scale) / 2;
    const detailsX = sideways ? left + (WIDTH + 16) * scale : left;
    const detailsY = sideways ? HEADER + 60 * scale : HEADER + gridHeight * scale;
    this.view.setPosition(left, HEADER).setScale(scale);
    this.details.setPosition(detailsX, detailsY).setScale(scale);
    this.actionButton.setPosition(detailsX + (WIDTH / 2) * scale, detailsY + 128 * scale).setScale(scale);
    this.title.setPosition(width / 2, 16);
    this.goldLabel.setPosition(width / 2, 39);
    this.closeButton.setPosition(width - 48, HEADER / 2);
  }
}
