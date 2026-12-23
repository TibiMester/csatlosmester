import * as Phaser from 'phaser';
import { StartScene } from './scenes/StartScene.js';

// A játék indítása. A vászon mindig kitölti a képernyőt, telefonon is.
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1b1f2a',
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE },
  scene: [StartScene],
});
