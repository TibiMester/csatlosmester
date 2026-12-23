import { chargeNeeded } from './battle/abilities.js';

// A tárgyak. Mindegyikből egy van a játékban: ládában (a térképek chest
// objektumai), egy ellenséges csapatnál (az enemies.js loot mezője), egy boltban
// (shops.js), vagy egy küldetés jutalma (story/dialogues.js).
// slot: felszerelés vagy talizmán, egy csatlósnál mindkettőből egy lehet.
// price: az ára. Amelyiknek nincs, azt nem lehet eladni.
// text: ezt látja a játékos. apply: a csata elején beállítja a hatást a viselőn
// (a mezők magyarázata a battle/battle.js createFighter függvényében van).
export const SLOTS = { gear: 'Felszerelés', charm: 'Talizmán' };

export const items = {
  oakArmor: {
    name: 'Tölgykéreg vért',
    slot: 'gear',
    icon: '🌳',
    price: 70,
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
    price: 80,
    text: 'A csatát 80 pontos pajzzsal kezdi.',
    apply(fighter) {
      fighter.shield += 80;
    },
  },
  chainMail: {
    name: 'Törp láncing',
    slot: 'gear',
    icon: '⛓️',
    price: 80,
    text: 'Minden kapott ütés 3 ponttal gyengébb.',
    apply(fighter) {
      fighter.armor += 3;
    },
  },
  mistCloak: {
    name: 'Ködköpeny',
    slot: 'gear',
    icon: '☁️',
    price: 80,
    text: 'Az első 4 találat elsuhan mellette.',
    apply(fighter) {
      fighter.dodges += 4;
    },
  },
  longSpear: {
    name: 'Hosszú dárda',
    slot: 'gear',
    icon: '🔱',
    price: 60,
    text: 'Egy mezővel messzebbre ér el.',
    apply(fighter) {
      fighter.range += 1;
    },
  },
  shadowBlade: {
    name: 'Árnyékpenge',
    slot: 'gear',
    icon: '🗡️',
    price: 90,
    text: '+25% sebzés.',
    apply(fighter) {
      fighter.damage *= 1.25;
    },
  },
  warDrum: {
    name: 'Repedt harci dob',
    slot: 'gear',
    icon: '🥁',
    price: 90,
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
    price: 120,
    text: 'Csatánként egyszer megmenti a haláltól.',
    apply(fighter) {
      fighter.rescue = 0.3;
    },
  },
  morningDew: {
    name: 'Hajnalharmat',
    slot: 'charm',
    icon: '💧',
    price: 60,
    text: 'Másodpercenként az életereje 1,5%-át gyógyítja.',
    apply(fighter) {
      fighter.regen += 0.015;
    },
  },
  moonstone: {
    name: 'Holdkő',
    slot: 'charm',
    icon: '🌙',
    price: 80,
    text: 'A képessége feltöltve indul.',
    apply(fighter) {
      if (fighter.ability) fighter.charge = chargeNeeded(fighter);
    },
  },
  echoBell: {
    name: 'Visszhangcsengő',
    slot: 'charm',
    icon: '🔔',
    price: 80,
    text: 'A képessége 35%-kal erősebb.',
    apply(fighter) {
      fighter.abilityPower *= 1.35;
    },
  },
  bloodstone: {
    name: 'Vérkő',
    slot: 'charm',
    icon: '♦️',
    price: 60,
    text: 'Fél életerő alatt 50%-kal gyorsabban üt.',
    apply(fighter) {
      fighter.rage += 0.5;
    },
  },
  batFang: {
    name: 'Denevérfog',
    slot: 'charm',
    icon: '🦇',
    price: 70,
    text: 'A sima ütései sebzésének 25%-át visszagyógyítja.',
    apply(fighter) {
      fighter.drain = 0.25;
    },
  },
  thornMedal: {
    name: 'Tüskés medál',
    slot: 'charm',
    icon: '🌹',
    price: 60,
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

  samuPickaxe: {
    name: 'Samu csákánya',
    slot: 'gear',
    icon: '⛏️',
    text: '+20% sebzés és +10% életerő.',
    apply(fighter) {
      fighter.damage *= 1.2;
      fighter.maxLife *= 1.1;
      fighter.life = fighter.maxLife;
    },
  },
  minersLamp: {
    name: 'Bányászlámpás',
    slot: 'charm',
    icon: '🏮',
    text: '+10% életerő, és a képessége egy pöttyel feltöltve indul.',
    apply(fighter) {
      fighter.maxLife *= 1.1;
      fighter.life = fighter.maxLife;
      if (fighter.ability) fighter.charge = Math.min(fighter.charge + 1, chargeNeeded(fighter));
    },
  },
  morvanLetter: {
    name: 'Morvan levele',
    slot: 'charm',
    icon: '✉️',
    text: '+10% életerő, +10% sebzés, és 10%-kal erősebb képesség.',
    apply(fighter) {
      fighter.maxLife *= 1.1;
      fighter.life = fighter.maxLife;
      fighter.damage *= 1.1;
      fighter.abilityPower *= 1.1;
    },
  },

  hedgehogLeaf: {
    name: 'Sündisznós levél',
    slot: 'charm',
    icon: '🦔',
    text: 'A csatát 60 pontos pajzzsal kezdi, és +10% életerő.',
    apply(fighter) {
      fighter.shield += 60;
      fighter.maxLife *= 1.1;
      fighter.life = fighter.maxLife;
    },
  },
  oldBark: {
    name: 'Az Ősfa kérge',
    slot: 'gear',
    icon: '🪵',
    text: '+15% életerő, és minden kapott ütés 2 ponttal gyengébb.',
    apply(fighter) {
      fighter.maxLife *= 1.15;
      fighter.life = fighter.maxLife;
      fighter.armor += 2;
    },
  },
  acornCap: {
    name: 'Makk Marci kalapja',
    slot: 'charm',
    icon: '🌰',
    text: 'Másodpercenként az életereje 1%-át gyógyítja, és +10% életerő.',
    apply(fighter) {
      fighter.regen += 0.01;
      fighter.maxLife *= 1.1;
      fighter.life = fighter.maxLife;
    },
  },

  farewellCandle: {
    name: 'Búcsúmécses',
    slot: 'charm',
    icon: '🕯️',
    text: 'A csatát 40 pontos pajzzsal kezdi, és másodpercenként az életereje 1%-át gyógyítja.',
    apply(fighter) {
      fighter.shield += 40;
      fighter.regen += 0.01;
    },
  },
  mistHandful: {
    name: 'Marék köd',
    slot: 'charm',
    icon: '🌫️',
    text: 'Az első 2 találat elsuhan mellette, és +10% sebzés.',
    apply(fighter) {
      fighter.dodges += 2;
      fighter.damage *= 1.1;
    },
  },
  ferryCoin: {
    name: 'A révész érméje',
    slot: 'charm',
    icon: '🪙',
    text: 'Csatánként egyszer 15% életerővel megmenti a haláltól. +5% életerő.',
    apply(fighter) {
      fighter.rescue = Math.max(fighter.rescue, 0.15);
      fighter.maxLife *= 1.05;
      fighter.life = fighter.maxLife;
    },
  },

  // Ezek boltokban kaphatók.
  travelBoots: {
    name: 'Vándorbakancs',
    slot: 'gear',
    icon: '🥾',
    price: 45,
    text: 'Gyorsabban lép, és +12% életerő.',
    apply(fighter) {
      fighter.moveTime *= 0.6;
      fighter.maxLife *= 1.12;
      fighter.life = fighter.maxLife;
    },
  },
  twinBlades: {
    name: 'Ork ikerkard',
    slot: 'gear',
    icon: '⚔️',
    price: 100,
    text: '+40% sebzés, de minden kapott ütés 2 ponttal erősebb.',
    apply(fighter) {
      fighter.damage *= 1.4;
      fighter.armor -= 2;
    },
  },
  ironFist: {
    name: 'Vaskesztyű',
    slot: 'gear',
    icon: '🥊',
    price: 85,
    text: '+15% sebzés, és 10%-kal gyorsabban üt.',
    apply(fighter) {
      fighter.damage *= 1.15;
      fighter.attackTime /= 1.1;
    },
  },
  gearArmor: {
    name: 'Fogaskerekes páncél',
    slot: 'gear',
    icon: '⚙️',
    price: 100,
    text: 'Minden kapott ütés 5 ponttal gyengébb, de 10%-kal lassabban üt.',
    apply(fighter) {
      fighter.armor += 5;
      fighter.attackTime *= 1.1;
    },
  },
  rootStaff: {
    name: 'Gyökérbot',
    slot: 'gear',
    icon: '🌿',
    price: 80,
    text: 'A képessége 25%-kal erősebb.',
    apply(fighter) {
      fighter.abilityPower *= 1.25;
    },
  },
  luckyClover: {
    name: 'Szerencselóhere',
    slot: 'charm',
    icon: '🍀',
    price: 50,
    text: 'Ha a viselője túléli a győztes csatát, +10 arany jár. +5% életerő.',
    apply(fighter) {
      fighter.maxLife *= 1.05;
      fighter.life = fighter.maxLife;
    },
  },
  runeStone: {
    name: 'Rúnakő',
    slot: 'charm',
    icon: '🗿',
    price: 90,
    text: '+20% életerő, és minden kapott ütés 1 ponttal gyengébb.',
    apply(fighter) {
      fighter.maxLife *= 1.2;
      fighter.life = fighter.maxLife;
      fighter.armor += 1;
    },
  },
  leafCrown: {
    name: 'Levélkorona',
    slot: 'charm',
    icon: '🍃',
    price: 80,
    text: 'Másodpercenként az életereje 1%-át gyógyítja, a képessége 15%-kal erősebb.',
    apply(fighter) {
      fighter.regen += 0.01;
      fighter.abilityPower *= 1.15;
    },
  },
  mistMask: {
    name: 'Ködmaszk',
    slot: 'charm',
    icon: '🎭',
    price: 90,
    text: 'Az első 3 találat elsuhan mellette.',
    apply(fighter) {
      fighter.dodges += 3;
    },
  },
  starDust: {
    name: 'Csillagpor',
    slot: 'charm',
    icon: '✨',
    price: 120,
    text: 'Eggyel kevesebb ütés tölti fel a képességét.',
    apply(fighter) {
      if (fighter.ability) fighter.chargeBonus += 1;
    },
  },
};
