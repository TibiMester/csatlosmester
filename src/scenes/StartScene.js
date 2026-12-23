import * as Phaser from 'phaser';

// Ideiglenes kezdőképernyő: csak azt mutatja meg, hogy a játék elindul
// és az érintés (vagy kattintás) működik.
export class StartScene extends Phaser.Scene {
  constructor() {
    super('StartScene');
  }

  create() {
    this.title = this.add
      .text(0, 0, 'Csatlósmester', { fontFamily: 'sans-serif', fontSize: '36px', color: '#ffd166' })
      .setOrigin(0.5);
    this.hint = this.add
      .text(0, 0, 'Érintsd meg a képernyőt!', { fontFamily: 'sans-serif', fontSize: '18px', color: '#ffffff' })
      .setOrigin(0.5);
    this.marker = this.add.circle(0, 0, 24, 0x4cc9f0);

    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));

    // A kör oda ugrik, ahová érintesz.
    this.input.on('pointerdown', (pointer) => this.marker.setPosition(pointer.x, pointer.y));
  }

  // Középre igazít mindent, a telefon elforgatásakor is.
  layout() {
    const { width, height } = this.scale;
    this.title.setPosition(width / 2, height * 0.25);
    this.hint.setPosition(width / 2, height * 0.25 + 48);
    this.marker.setPosition(width / 2, height / 2);
  }
}
