import { Controls } from '../ui/Controls.js';
import { ARENA_RADIUS, MAX_LIFE, SLAM_RADIUS, createDefense, stepDefense } from './defense.js';
import { drawShadows, ring } from './effects.js';

// Tank: „Vállvetve”. A hős a joystickkal vagy a billentyűkkel mozog.
export class DefenseTrial {
  constructor(scene) {
    this.scene = scene;
    this.state = createDefense();
    this.maxLife = MAX_LIFE;
    this.width = (ARENA_RADIUS + 20) * 2;
    this.height = this.width;
    this.creaturePos = { x: 0, y: 0 };
    this.heroPos = this.state.hero;

    this.shadowGraphics = scene.add.graphics();
    this.background = [
      scene.add.circle(0, 0, ARENA_RADIUS + 15, 0x3d5a3a).setStrokeStyle(3, 0x243524),
      this.shadowGraphics,
    ];
    this.controls = new Controls(scene);
  }

  update(seconds) {
    const events = stepDefense(this.state, this.controls.read(), seconds);
    drawShadows(this.shadowGraphics, this.state.shadows);
    return events;
  }

  show(event) {
    if (event.type === 'repel') ring(this.scene, event.x, event.y, 22, 0xc77dff);
    if (event.type === 'slam') ring(this.scene, 0, 0, SLAM_RADIUS, 0xffd166);
  }

  end() {
    this.controls.release();
    this.shadowGraphics.clear();
  }
}
