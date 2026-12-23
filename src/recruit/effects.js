// A toborzó próbák közös rajzai.

export function drawShadows(graphics, shadows) {
  graphics.clear();
  for (const { x, y } of shadows) {
    graphics.fillStyle(0x2b1040).fillCircle(x, y, 13);
    graphics.fillStyle(0xff4d6d).fillCircle(x - 4, y - 3, 2.5).fillCircle(x + 4, y - 3, 2.5);
  }
}

// Táguló, elhalványuló kör.
export function ring(scene, x, y, radius, color) {
  const circle = scene.add.circle(x, y, radius).setStrokeStyle(4, color).setScale(0.3);
  scene.arena.add(circle);
  scene.tweens.add({ targets: circle, scale: 1, alpha: 0, duration: 350, onComplete: () => circle.destroy() });
}

// Nyíl útja: gyorsan elhalványuló csík.
export function arrow(scene, from, to, color) {
  const line = scene.add.graphics();
  line.lineStyle(3, color).lineBetween(from.x, from.y, to.x, to.y);
  scene.arena.add(line);
  scene.tweens.add({ targets: line, alpha: 0, duration: 250, onComplete: () => line.destroy() });
}

// Felfelé lebegő, elhalványuló rövid felirat.
export function floatText(scene, x, y, text, color) {
  const label = scene.add
    .text(x, y, text, { fontFamily: 'sans-serif', fontSize: '20px', color, stroke: '#1b1f2a', strokeThickness: 4 })
    .setOrigin(0.5);
  scene.arena.add(label);
  scene.tweens.add({ targets: label, y: y - 30, alpha: 0, duration: 800, onComplete: () => label.destroy() });
}
