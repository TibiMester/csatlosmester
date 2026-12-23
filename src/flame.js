// A holdláng, amit a hős a kezében visz (Phaser nélkül is tesztelhető). Magától
// kialszik, de a holdtűznél és minden meggyújtott lámpásnál újra erőre kap.
export const FLAME_TIME = 11; // ennyi másodpercig ég

export function burnDown(flame, seconds) {
  return Math.max(0, flame - seconds);
}
