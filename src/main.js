import * as Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene.js';
import { DialogueScene } from './scenes/DialogueScene.js';
import { InventoryScene } from './scenes/InventoryScene.js';
import { MapScene } from './scenes/MapScene.js';
import { QuestScene } from './scenes/QuestScene.js';
import { RecruitScene } from './scenes/RecruitScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { StoryScene } from './scenes/StoryScene.js';

// A játék indítása. A vászon mindig kitölti a képernyőt, telefonon is.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#1b1f2a',
  pixelArt: true,
  scale: { mode: Phaser.Scale.RESIZE },
  scene: [MapScene, RecruitScene, BattleScene, StoryScene, InventoryScene, QuestScene, ShopScene, DialogueScene],
});

// Csak fejlesztés közben: a böngésző konzoljából elérhető a játék.
if (import.meta.env.DEV) window.game = game;
