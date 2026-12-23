import { chargeNeeded } from './battle/abilities.js';

// A tárgyak. Mindegyikből egy van a játékban: ládában (a térképek chest
// objektumai), egy ellenséges csapatnál (az enemies.js loot mezője), vagy egy
// küldetés jutalma (story/dialogues.js).
// slot: felszerelés vagy talizmán, egy csatlósnál mindkettőből egy lehet.
// text: ezt látja a játékos. apply: a csata elején beállítja a hatást a viselőn
// (a mezők magyarázata a battle/battle.js createFighter függvényében van).
export const SLOTS = { gear: 'Felszerelés', charm: 'Talizmán' };

export const items = {
  oakArmor: {
    name: 'Tölgykéreg vért',
    slot: 'gear',
    icon: '🌳',
    text: '+25% életerő.',
    apply(fighter) {
      fighter.maxLife *= 1.25;
      fighter.life = fighter.maxLife;
    },
  },
  mossShield: {
    name: 'Mohapajzs',
    slot: 'gear',
    icon: '🛡️',
    text: 'A csatát 80 pontos pajzzsal kezdi.',
    apply(fighter) {
      fighter.shield += 80;
    },
  },
  chainMail: {
    name: 'Törp láncing',
    slot: 'gear',
    icon: '⛓️',
    text: 'Minden kapott ütés 3 ponttal gyengébb.',
    apply(fighter) {
      fighter.armor += 3;
    },
  },
  mistCloak: {
    name: 'Ködköpeny',
    slot: 'gear',
    icon: '☁️',
    text: 'Az első 4 találat elsuhan mellette.',
    apply(fighter) {
      fighter.dodges += 4;
    },
  },
  longSpear: {
    name: 'Hosszú dárda',
    slot: 'gear',
    icon: '🔱',
    text: 'Egy mezővel messzebbre ér el.',
    apply(fighter) {
      fighter.range += 1;
    },
  },
  shadowBlade: {
    name: 'Árnyékpenge',
    slot: 'gear',
    icon: '🗡️',
    text: '+25% sebzés.',
    apply(fighter) {
      fighter.damage *= 1.25;
    },
  },
  warDrum: {
    name: 'Repedt harci dob',
    slot: 'gear',
    icon: '🥁',
    text: '20%-kal gyorsabban üt.',
    apply(fighter) {
      fighter.attackTime /= 1.2;
    },
  },
  tribeBanner: {
    name: 'Törzsi zászló',
    slot: 'gear',
    icon: '🚩',
    text: '+15% sebzés, és 40 pontos pajzzsal kezd.',
    apply(fighter) {
      fighter.damage *= 1.15;
      fighter.shield += 40;
    },
  },

  whiteFeather: {
    name: 'Megmentő tollpihe',
    slot: 'charm',
    icon: '🕊️',
    text: 'Csatánként egyszer megmenti a haláltól.',
    apply(fighter) {
      fighter.rescue = 0.3;
    },
  },
  morningDew: {
    name: 'Hajnalharmat',
    slot: 'charm',
    icon: '💧',
    text: 'Másodpercenként az életereje 1,5%-át gyógyítja.',
    apply(fighter) {
      fighter.regen += 0.015;
    },
  },
  moonstone: {
    name: 'Holdkő',
    slot: 'charm',
    icon: '🌙',
    text: 'A képessége feltöltve indul.',
    apply(fighter) {
      if (fighter.ability) fighter.charge = chargeNeeded(fighter);
    },
  },
  echoBell: {
    name: 'Visszhangcsengő',
    slot: 'charm',
    icon: '🔔',
    text: 'A képessége 35%-kal erősebb.',
    apply(fighter) {
      fighter.abilityPower *= 1.35;
    },
  },
  bloodstone: {
    name: 'Vérkő',
    slot: 'charm',
    icon: '♦️',
    text: 'Fél életerő alatt 50%-kal gyorsabban üt.',
    apply(fighter) {
      fighter.rage += 0.5;
    },
  },
  batFang: {
    name: 'Denevérfog',
    slot: 'charm',
    icon: '🦇',
    text: 'A sima ütései sebzésének 25%-át visszagyógyítja.',
    apply(fighter) {
      fighter.drain = 0.25;
    },
  },
  thornMedal: {
    name: 'Tüskés medál',
    slot: 'charm',
    icon: '🌹',
    text: 'Aki közelről megüti, 6 sebzést kap.',
    apply(fighter) {
      fighter.thorns = 6;
    },
  },
  boneAmulet: {
    name: 'Csontamulett',
    slot: 'charm',
    icon: '🦴',
    text: '+15% életerő és +15% sebzés.',
    apply(fighter) {
      fighter.maxLife *= 1.15;
      fighter.life = fighter.maxLife;
      fighter.damage *= 1.15;
    },
  },
  luckyHorse: {
    name: 'Szerencsefakó',
    slot: 'charm',
    icon: '🐴',
    text: 'Gyorsabban lép, és az első 2 találat elsuhan mellette.',
    apply(fighter) {
      fighter.moveTime *= 0.6;
      fighter.dodges += 2;
    },
  },
};
