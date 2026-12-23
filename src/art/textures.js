import { FRAME, POSES, drawPerson } from './people.js';

// A megrajzolt képeket itt kapja meg a Phaser. Minden kép csak egyszer készül el.

const IDLE_SPEED = 1.8; // képkocka másodpercenként
const WALK_SPEED = 9;

// frames: egyforma méretű Pixels képek; a neveik 0, 1, 2...
export function addPixels(scene, key, frames) {
  if (scene.textures.exists(key)) return key;
  const { width, height } = frames[0];
  const texture = scene.textures.createCanvas(key, width * frames.length, height);
  frames.forEach(({ data }, i) => {
    texture.getContext().putImageData(new ImageData(data, width, height), i * width, 0);
    texture.add(i, 0, i * width, 0, width, height);
  });
  texture.refresh();
  return key;
}

// A figura egyik oldalának képei és mozgásai. look: { race, role, isShade },
// side: 'front' vagy 'back'. Csak akkor készül el, amikor először kell, mert a
// rajzolás időbe telik. A mozgások neve a visszaadott név és „-idle” vagy „-walk”.
export function addPerson(scene, look, side) {
  const sheet = `person-${look.race}-${look.role}${look.isShade ? '-shade' : ''}-${side}`;
  if (scene.textures.exists(sheet)) return sheet;
  addPixels(scene, sheet, POSES.map((pose) => drawPerson({ ...look, isBack: side === 'back' }, pose)));
  for (const [name, frameRate] of [['idle', IDLE_SPEED], ['walk', WALK_SPEED]]) {
    const frames = POSES.flatMap((pose, frame) => (pose.name.startsWith(name) ? [{ key: sheet, frame }] : []));
    scene.anims.create({ key: `${sheet}-${name}`, frames, frameRate, repeat: -1 });
  }
  return sheet;
}

export const PERSON_ORIGIN = { x: (FRAME.footX + 0.5) / FRAME.width, y: (FRAME.footY + 0.5) / FRAME.height };
