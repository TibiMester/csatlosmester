import { chargeNeeded } from './abilities.js';

const percent = (value) => `${(value * 100).toLocaleString('hu')}%`;

// A fajok állandó bónuszai. Minél több azonos fajú van a csapatban, annál erősebb.
// levels: hány azonos fajú kell hozzá -> mekkora a bónusz.
// text és format: a leírás és a bónusz kiírása.
// apply: a csata elején beállítja a bónuszt a faj egy tagján.
export const races = {
  orc: {
    name: 'Ork',
    color: 0x8fbf4a, // ilyen a fejük
    bonus: 'Harci düh',
    levels: { 2: 0.4, 3: 0.8 },
    text: 'fél életerő alatt gyorsabban ütnek',
    format: percent,
    apply(fighter, value) {
      fighter.rage += value;
    },
  },
  forest: {
    name: 'Erdei nép',
    color: 0xffe9a8, // ilyen a fejük
    bonus: 'Megújulás',
    levels: { 2: 0.015, 3: 0.03 },
    text: 'másodpercenként gyógyulnak',
    format: percent,
    apply(fighter, value) {
      fighter.regen += value;
    },
  },
  dwarf: {
    name: 'Törp',
    color: 0xb9764a, // ilyen a fejük
    bonus: 'Kőkemény',
    levels: { 2: 2, 3: 4 },
    text: 'a kapott ütések gyengébbek',
    format: (value) => `-${value}`,
    apply(fighter, value) {
      fighter.armor += value;
    },
  },
  night: {
    name: 'Éjnép',
    color: 0xb79cff, // ilyen a fejük
    bonus: 'Lesből',
    levels: { 2: 1, 3: Infinity },
    text: 'a képességük feltöltve indul',
    format: (value) => (value === Infinity ? 'teljesen' : `${value} pötty`),
    apply(fighter, value) {
      fighter.charge = Math.min(fighter.charge + value, chargeNeeded(fighter));
    },
  },
};

// Melyik fajból hányan vannak: [{ race, count, value, next }], a legtöbb elöl.
// value: a mostani bónusz (0, ha még nincs elég tag). next: a következő szint.
export function countRaces(raceIds) {
  const counts = {};
  for (const race of raceIds) {
    if (race) counts[race] = (counts[race] ?? 0) + 1;
  }
  return Object.entries(counts)
    .map(([race, count]) => {
      const steps = Object.keys(races[race].levels).map(Number);
      const reached = steps.filter((step) => step <= count).at(-1);
      const next = steps.find((step) => step > count) ?? null;
      return { race, count, value: races[race].levels[reached] ?? 0, next };
    })
    .sort((a, b) => b.count - a.count);
}

// A bónusz a csata elején dől el: ha közben valaki elesik, akkor is megmarad.
export function applyRaces(fighters) {
  for (const side of ['player', 'enemy']) {
    const team = fighters.filter((fighter) => fighter.side === side);
    for (const { race, value } of countRaces(team.map((fighter) => fighter.race))) {
      if (value === 0) continue;
      for (const fighter of team) if (fighter.race === race) races[race].apply(fighter, value);
    }
  }
}
