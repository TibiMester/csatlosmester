import { Joystick } from './Joystick.js';

// Az irányítás minden képernyőn ugyanaz: billentyűzet vagy joystick.
export class Controls {
  constructor(scene) {
    this.scene = scene;
    scene.input.addPointer(1); // két ujjat is figyelünk egyszerre
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT');
    this.joystick = new Joystick(scene);
  }

  // Képkockánként hívjuk. Az irány hossza 0 (áll) és 1 (teljes sebesség) közötti.
  read() {
    this.joystick.update();
    const k = this.keys;
    const x = Number(k.D.isDown || k.RIGHT.isDown) - Number(k.A.isDown || k.LEFT.isDown);
    const y = Number(k.S.isDown || k.DOWN.isDown) - Number(k.W.isDown || k.UP.isDown);
    if (x === 0 && y === 0) return this.joystick.direction;

    const length = Math.hypot(x, y); // átlósan se legyen gyorsabb
    return { x: x / length, y: y / length };
  }

  // Elenged mindent, hogy képernyőváltás után ne menjen magától a hős.
  release() {
    this.scene.input.keyboard.resetKeys();
    this.joystick.release();
  }
}
