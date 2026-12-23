import { Controls } from '../ui/Controls.js';
import { arrow, drawShadows, ring } from './effects.js';
import { FIELD } from './field.js';
import { MAX_LIFE, MAX_LIGHT, createLight, lightRadius, stepLight } from './light.js';

const LOW_LIGHT = 30; // ez alatt pirosra vált a fény csíkja

// Támogató: „Fénygyűjtés”. A hős a joystickkal vagy a billentyűkkel mozog.
export class LightTrial {
  constructor(scene) {
    this.scene = scene;
    this.state = createLight();
    this.maxLife = MAX_LIFE;
    this.lifeLabel = 'A te életerőd';
    this.width = FIELD.width;
    this.height = FIELD.height;
    this.creaturePos = { x: 0, y: 0 };
    this.heroPos = this.state.hero;

    this.lightGraphics = scene.add.graphics();
    this.shadowGraphics = scene.add.graphics();
    this.background = [
      scene.add.rectangle(0, 0, FIELD.width, FIELD.height, 0x4a3b63).setStrokeStyle(3, 0x2e2440),
      this.lightGraphics,
      this.shadowGraphics,
    ];
    this.controls = new Controls(scene);
    this.drawLight();
  }

  update(seconds) {
    const events = stepLight(this.state, this.controls.read(), seconds);
    this.drawLight();
    drawShadows(this.shadowGraphics, this.state.shadows);
    // Találat után a hős villog, amíg nem sebezhető.
    this.scene.heroFigure.setAlpha(this.state.safe > 0 && Math.floor(this.state.safe * 10) % 2 === 0 ? 0.3 : 1);
    return events;
  }

  // A lény fénye annál nagyobb kör, minél több van belőle. Alatta csík is mutatja.
  drawLight() {
    const { light, sparks, phase } = this.state;
    const radius = lightRadius(this.state);
    const g = this.lightGraphics.clear();
    g.fillStyle(0xffe9a8, 0.3).fillCircle(0, 0, radius).fillCircle(0, 0, radius * 0.6);
    // Ha a lény már segít, a kör széle is látszik: ezen belül elégnek az árnyak.
    if (phase !== 'alone') g.lineStyle(3, 0xffe066, 0.9).strokeCircle(0, 0, radius);
    g.fillStyle(0x000000, 0.5).fillRect(-35, 14, 70, 8);
    g.fillStyle(light < LOW_LIGHT ? 0xe5534b : 0xffe066).fillRect(-35, 14, (70 * light) / MAX_LIGHT, 8);
    for (const { x, y } of sparks) {
      g.fillStyle(0xffe066, 0.35).fillCircle(x, y, 13);
      g.fillStyle(0xffffff).fillCircle(x, y, 6);
    }
  }

  show(event) {
    if (event.type === 'spark') arrow(this.scene, event, { x: 0, y: -8 }, 0xffe066); // a szikra a lényhez száll
    if (event.type === 'burn') ring(this.scene, event.x, event.y, 26, 0xffe066);
  }

  end() {
    this.controls.release();
    this.shadowGraphics.clear();
    this.scene.heroFigure.setAlpha(1);
    this.state.sparks = [];
    this.drawLight();
  }
}
