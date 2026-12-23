import { gridToScreen } from '../iso.js';

const WIDTH = 120;
const MARKS = { hero: 0xffffff, creature: 0xffd166, enemy: 0xff4d5e, portal: 0x7fe0e8, npc: 0x7ee081, spot: 0xff9ff3 };
const DEPTH = 1900; // a feliratok alatt

// Kis térkép a jobb felső sarokban: a talaj kicsinyített képe, rajta pöttyök.
export class Minimap {
  // ground: a createGround eredménye.
  constructor(scene, { key, originX }) {
    this.panel = scene.add.rectangle(0, 0, WIDTH + 8, 0, 0x0b0d14, 0.75).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH);
    this.picture = scene.add.image(0, 0, key).setOrigin(0.5, 0).setScrollFactor(0).setDepth(DEPTH);
    this.scale = WIDTH / this.picture.width;
    this.picture.setScale(this.scale);
    this.panel.setSize(WIDTH + 8, this.picture.displayHeight + 8);
    this.originX = originX;
    this.dots = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH);
  }

  // x: a kis térkép közepe, y: a teteje.
  setPosition(x, y) {
    this.panel.setPosition(x, y - 4);
    this.picture.setPosition(x, y);
    this.dots.setPosition(x - WIDTH / 2, y);
  }

  // places: { hero: [...], creature: [...], enemy: [...], portal: [...] }, mind { col, row } listák.
  update(places) {
    this.dots.clear();
    for (const [kind, list] of Object.entries(places)) {
      for (const { col, row } of list) {
        const { x, y } = gridToScreen(col, row);
        const px = (x + this.originX) * this.scale;
        const py = y * this.scale;
        this.dots.fillStyle(0x000000, 0.7).fillCircle(px, py, 4);
        this.dots.fillStyle(MARKS[kind]).fillCircle(px, py, 2.8);
      }
    }
  }
}
