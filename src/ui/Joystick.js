const RADIUS = 45; // a joystick alapjának sugara
const DEAD_ZONE = 0.2; // ennél kisebb kitérésre nem reagál

// Átlátszó joystick: ott jelenik meg, ahol az ujj a képernyőhöz ér,
// és eltűnik, amikor felemelik. Egérre nem reagál.
export class Joystick {
  constructor(scene) {
    this.pointer = null; // az az ujj, amelyik a joystickot fogja
    this.direction = { x: 0, y: 0 };

    // A setScrollFactor(0) miatt nem mozdul el a kamerával.
    this.base = scene.add.circle(0, 0, RADIUS, 0xffffff, 0.15).setStrokeStyle(2, 0xffffff, 0.4);
    this.knob = scene.add.circle(0, 0, 22, 0xffffff, 0.45);
    for (const part of [this.base, this.knob]) part.setScrollFactor(0).setDepth(1000);
    this.setVisible(false);

    scene.input.on('pointerdown', this.onDown, this);
  }

  get isHeld() {
    return this.pointer !== null;
  }

  setVisible(visible) {
    this.base.setVisible(visible);
    this.knob.setVisible(visible);
  }

  onDown(pointer, touchedObjects) {
    if (touchedObjects.length > 0) return; // gombot nyomtak, nem irányítanak
    // Amíg egy ujj irányít, a második ujj nem viszi el a joystickot.
    if (!pointer.wasTouch || this.pointer?.isDown) return;
    this.pointer = pointer;
    this.base.setPosition(pointer.x, pointer.y);
    this.knob.setPosition(pointer.x, pointer.y);
    this.setVisible(true);
  }

  release() {
    this.pointer = null;
    this.direction = { x: 0, y: 0 };
    this.setVisible(false);
  }

  // Képkockánként hívjuk. Az irány hossza 0 (áll) és 1 (teljes sebesség) közötti.
  update() {
    this.direction = { x: 0, y: 0 };
    if (!this.pointer) return;
    if (!this.pointer.isDown) {
      this.release();
      return;
    }

    let x = (this.pointer.x - this.base.x) / RADIUS;
    let y = (this.pointer.y - this.base.y) / RADIUS;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
      // Az alap az ujj után megy, így forduláskor elég egy rövid mozdulat
      // az ellenkező irányba, nem kell az egész utat visszahúzni.
      this.base.setPosition(this.pointer.x - x * RADIUS, this.pointer.y - y * RADIUS);
    }
    this.knob.setPosition(this.base.x + x * RADIUS, this.base.y + y * RADIUS);
    if (length >= DEAD_ZONE) this.direction = { x, y };
  }
}
