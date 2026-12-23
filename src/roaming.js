import { enemies } from './enemies.js';

// Kóborló csapatok: egy győzelem után nem sokkal új ellenfél tűnik fel a
// térképen. Az erejük a veszélyszinttől (threat) függ, amelyet a győzelmek
// növelnek, a vereségek csökkentenek.
export const MAX_THREAT = 12;

const MAX_FIGHTERS = 9;
const COST = { whelp: 1, shadowArcher: 1.6, shadow: 2.2, hound: 2.4 };
const FRONT_COLUMNS = [2, 3, 1, 4, 0, 5];

// Veszélyszintenként: from-tól érvényes. advised és advisedLevel: ekkora és
// ilyen szintű csapat ajánlott ellene.
const STAGES = [
  { from: 1, level: 'könnyű', advised: 2, advisedLevel: 1, xp: 1 },
  { from: 3, level: 'közepes', advised: 4, advisedLevel: 2, xp: 2 },
  { from: 6, level: 'nehéz', advised: 5, advisedLevel: 3, xp: 3 },
  { from: 9, level: 'nagyon nehéz', advised: 5, advisedLevel: 4, xp: 4 },
  { from: 11, level: 'nagyon nehéz', advised: 5, advisedLevel: 5, xp: 4 },
];

const budgetOf = (threat) => 2.2 + threat * 1.3;
const powerOf = (threat) => 1 + (threat - 1) * 0.03;

// spot: { map, col, row }. Véletlenül válogat a keretből. Az eredményt mentjük el.
export function createRoaming(threat, spot, random = Math.random) {
  const members = [];
  let budget = budgetOf(threat);
  while (members.length < MAX_FIGHTERS) {
    const affordable = Object.keys(COST).filter((enemy) => COST[enemy] <= budget);
    if (affordable.length === 0) break;
    const enemy = affordable[Math.floor(random() * affordable.length)];
    members.push(enemy);
    budget -= COST[enemy];
  }
  return { ...spot, threat, members };
}

// Ugyanolyan leírást ad, mint amilyenek az enemies.js állandó csapatai.
export function roamingGroup({ threat, members }) {
  const stage = STAGES.findLast(({ from }) => threat >= from);
  const strongest = members.reduce((best, enemy) => (COST[enemy] > COST[best] ? enemy : best));
  return {
    ...stage,
    name: 'Kóborló csapat',
    gold: 10 + threat * 2,
    leader: strongest,
    power: powerOf(threat),
    fighters: placeMembers(members),
  };
}

// A közelharcosok két sorban elöl, az íjászok hátul.
function placeMembers(members) {
  const used = { front: 0, back: 0 };
  return members.map((enemy) => {
    const isBack = enemies[enemy].stats.range > 1;
    const index = isBack ? used.back++ : used.front++;
    const row = (isBack ? 1 : 3) - Math.floor(index / FRONT_COLUMNS.length);
    return { enemy, col: FRONT_COLUMNS[index % FRONT_COLUMNS.length], row };
  });
}
