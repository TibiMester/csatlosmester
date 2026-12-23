import { alliesOf, distance, enemiesOf, hurt, isFree } from './fighters.js';

// A kasztok passzív képességei. Minden ütés tölti a jelzőt. Ha megtelt
// (charge ütés után, magas szinten hamarabb), a következő ütés helyett a képesség jön.
// use: visszaadja, kiket ért a képesség. Ha null, most nincs értelme
// használni: a harcos sima ütéssel folytatja, a jelző töltve marad.
// atOnce: nem kell hozzá ellenfél a közelben.
export const abilities = {
  // Tank: pajzsot ad magának és a mellette állóknak.
  wall: {
    name: 'Védőfal',
    text: 'pajzsot ad magának és a mellette álló társainak.',
    charge: 3,
    shield: 70,
    use(state, fighter) {
      const covered = alliesOf(state, fighter).filter((ally) => distance(fighter, ally) <= 1);
      for (const ally of covered) ally.shield = Math.max(ally.shield, this.shield * fighter.abilityPower);
      return covered;
    },
  },

  // Közelharcos: minden szomszédos ellenfelet megüt.
  whirl: {
    name: 'Forgószél',
    text: 'egyszerre megüt minden szomszédos ellenfelet.',
    charge: 3,
    power: 1.5,
    use(state, fighter, target, events) {
      const hit = enemiesOf(state, fighter).filter((enemy) => distance(fighter, enemy) <= 1);
      for (const enemy of hit) hurt(enemy, fighter.damage * this.power * fighter.abilityPower, events);
      return hit;
    },
  },

  // Távolsági: a nyíl mindenkit eltalál, aki a célpont vonalában áll.
  pierce: {
    name: 'Átütő nyíl',
    text: 'az egy vonalban álló ellenfeleket mind eltalálja.',
    charge: 4,
    power: 2,
    use(state, fighter, target, events) {
      const hit = enemiesOf(state, fighter).filter((enemy) => isOnLine(fighter, target, enemy));
      for (const enemy of hit) hurt(enemy, fighter.damage * this.power * fighter.abilityPower, events);
      return hit;
    },
  },

  // Támogató: a legsérültebb csapattagot gyógyítja (akár saját magát).
  heal: {
    name: 'Gyógyító fény',
    text: 'meggyógyítja a csapat legsérültebb tagját.',
    charge: 3,
    life: 45,
    atOnce: true,
    use(state, fighter) {
      const amount = this.life * fighter.abilityPower;
      const missing = (ally) => ally.maxLife - ally.life;
      const ratio = (ally) => ally.life / ally.maxLife;
      const wounded = alliesOf(state, fighter).filter((ally) => missing(ally) >= amount);
      if (wounded.length === 0) return null; // kis karcolásra nem pazarolja el
      const ally = wounded.reduce((worst, other) => (ratio(other) < ratio(worst) ? other : worst));
      ally.life += amount;
      return [ally];
    },
  },

  // Orgyilkos: a leggyengébb ellenfél mellé ugrik, és nagyot üt.
  shadowStep: {
    name: 'Árnyéklépés',
    text: 'a leggyengébb ellenfél mellé ugrik, és hatalmasat üt.',
    charge: 3,
    power: 3,
    use(state, fighter, target, events) {
      const victim = enemiesOf(state, fighter).reduce((weakest, enemy) => (enemy.life < weakest.life ? enemy : weakest));
      if (distance(fighter, victim) > 1) {
        const cell = freeCellBeside(state, victim);
        if (!cell) return null;
        Object.assign(fighter, cell, { from: cell });
      }
      fighter.target = victim;
      hurt(victim, fighter.damage * this.power * fighter.abilityPower, events);
      return [victim];
    },
  },
};

// Hány ütés tölti fel a harcos képességét?
export function chargeNeeded({ ability, chargeBonus }) {
  return Math.max(1, abilities[ability].charge - chargeBonus);
}

// Az enemy a from és a target közötti egyenesen áll-e (legfeljebb fél mezőre tőle)?
function isOnLine(from, target, enemy) {
  const dx = target.col - from.col;
  const dy = target.row - from.row;
  const ex = enemy.col - from.col;
  const ey = enemy.row - from.row;
  const length = Math.hypot(dx, dy);
  const isAhead = ex * dx + ey * dy > 0;
  return isAhead && Math.abs(ex * dy - ey * dx) / length <= 0.5;
}

function freeCellBeside(state, { col, row }) {
  const { cols, rows } = state;
  for (const [dc, dr] of [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, 1]]) {
    const cell = { col: col + dc, row: row + dr };
    const inside = cell.col >= 0 && cell.col < cols && cell.row >= 0 && cell.row < rows;
    if (inside && isFree(state, cell)) return cell;
  }
  return null;
}
