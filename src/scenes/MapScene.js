import * as Phaser from 'phaser';
import { gridToScreen } from '../iso.js';
import { startMap, TILE } from '../maps/startMap.js';
import { moveHero } from '../movement.js';
import { Joystick } from '../ui/Joystick.js';

const HERO_SPEED = 170; // képernyőpont másodpercenként

const TILE_COLORS = {
  [TILE.GRASS]: 0x5fa052,
  [TILE.WATER]: 0x3a7bd5,
  [TILE.ROCK]: 0x8a8d93,
};

// A kalandtérkép: itt sétál a hős.
export class MapScene extends Phaser.Scene {
  constructor() {
    super('MapScene');
  }

  create() {
    this.tiles = startMap.tiles;
    this.drawMap();

    this.heroPos = { ...startMap.heroStart };
    this.hero = this.createHero();
    this.placeHero();
    this.cameras.main.startFollow(this.hero, true);

    this.input.addPointer(1); // két ujjat is figyelünk egyszerre
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT');
    this.joystick = new Joystick(this);
  }

  update(time, delta) {
    this.joystick.update();
    const { x, y } = this.readDirection();
    if (x === 0 && y === 0) return;

    // Akadozásnál se ugorjon nagyot, különben átléphetne egy akadályt.
    const distance = (HERO_SPEED * Math.min(delta, 50)) / 1000;
    this.heroPos = moveHero(this.tiles, this.heroPos, x * distance, y * distance);
    this.placeHero();
  }

  // A mozgásnak mindegy, honnan jön az irány: billentyűzetről vagy joystickról.
  readDirection() {
    const k = this.keys;
    const x = Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown);
    const y = Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown);
    if (x === 0 && y === 0) return this.joystick.direction;

    const length = Math.hypot(x, y); // átlósan se legyen gyorsabb
    return { x: x / length, y: y / length };
  }

  drawMap() {
    const g = this.add.graphics();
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

  // Ideiglenes hős: árnyék, test és fej. A (0, 0) pont a talpa.
  createHero() {
    return this.add.container(0, 0, [
      this.add.ellipse(0, 0, 26, 13, 0x000000, 0.35),
      this.add.rectangle(0, -15, 16, 26, 0xd1495b),
      this.add.circle(0, -34, 8, 0xffd9b3),
    ]);
  }

  placeHero() {
    const { x, y } = gridToScreen(this.heroPos.col, this.heroPos.row);
    this.hero.setPosition(x, y);
  }
}
