// A csatlósok fejlődése. A győztes csatát túlélő harcosok tapasztalati pontot
// (TP) kapnak, ebből lesz a szintjük.
const LEVEL_XP = [0, 2, 5, 9, 14]; // összesen ennyi TP kell az 1., 2., 3... szinthez
const GROWTH = 0.1; // szintenként ennyivel nő az életerő és a sebzés
const STRONG_LEVEL = 3; // innentől erősebb a képessége
const STRONG_POWER = 1.25;
const QUICK_LEVEL = 5; // innentől eggyel kevesebb ütés tölti fel a képességét

export function levelOf(xp) {
  return LEVEL_XP.filter((needed) => xp >= needed).length;
}

// Összesen ennyi TP kell a következő szinthez. A legmagasabb szinten null.
export function nextLevelXp(xp) {
  return LEVEL_XP.find((needed) => needed > xp) ?? null;
}

export function applyLevel(stats, level) {
  const factor = 1 + GROWTH * (level - 1);
  return {
    ...stats,
    life: stats.life * factor,
    damage: stats.damage * factor,
    abilityPower: level >= STRONG_LEVEL ? STRONG_POWER : 1,
    chargeBonus: level >= QUICK_LEVEL ? 1 : 0,
  };
}
