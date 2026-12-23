import { BEINGS } from './beings.js';
import { MONSTERS, drawBeing } from './monsters.js';
import { FRAME, POSES, drawPerson } from './people.js';

// A megrajzolt képeket itt kapja meg a Phaser. Minden kép csak egyszer készül el.

const KINDS = { ...MONSTERS, ...BEINGS };
const IDLE_SPEED = 1.8; // képkocka másodpercenként
const WALK_SPEED = 9;
const HIT_SPEED = 9;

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

// A figura egyik oldalának képei és mozgásai. art: { race, role, id, isShade, isUnarmed }
// vagy { kind } (a KINDS egyike), side: 'front' vagy 'back' (a KINDS lényeinek csak elölről van
// képük). Csak akkor készül el, amikor először kell, mert a rajzolás időbe
// telik. A mozgások neve a visszaadott név és „-idle”, „-walk” vagy „-hit”.
export function addFigure(scene, art, side) {
  const { kind, race, role, id, isShade, isUnarmed } = art;
  const sheet = kind ? `being-${kind}` : `person-${race}-${id ?? role}${isShade ? '-shade' : ''}${isUnarmed ? '-unarmed' : ''}-${side}`;
  if (scene.textures.exists(sheet)) return sheet;
  addPixels(scene, sheet, POSES.map((pose) => (kind ? drawBeing(KINDS[kind], pose) : drawPerson({ ...art, isBack: side === 'back' }, pose))));
  for (const [name, frameRate, repeat] of [['idle', IDLE_SPEED, -1], ['walk', WALK_SPEED, -1], ['hit', HIT_SPEED, 0]]) {
    const frames = POSES.flatMap((pose, frame) => (pose.name.startsWith(name) ? [{ key: sheet, frame }] : []));
    scene.anims.create({ key: `${sheet}-${name}`, frames, frameRate, repeat });
  }
  return sheet;
}

// Hol van a képen a figura talpa (0..1), és milyen széles az árnyéka.
export function figureShape({ kind }) {
  const { frame, shadow } = kind ? KINDS[kind] : { frame: FRAME, shadow: 30 };
  return { x: (frame.footX + 0.5) / frame.width, y: (frame.footY + 0.5) / frame.height, shadow };
}
