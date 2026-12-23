import { takeItem, unequip } from './inventory.js';
import { items } from './items.js';
import { addPotion, potions } from './potions.js';

const SELL_RATIO = 0.5; // az eladott tárgyért az ára ekkora része jár

// A boltok, a boltos szereplő neve szerint (story/characters.js).
// items: amiből egy van. potions: ebből bármennyi vehető.
export const shops = {
  pitykes: {
    greeting: 'Tessék, tessék! Minden darab eredeti. A repedések is.',
    items: ['travelBoots', 'luckyClover'],
    potions: ['shieldBrew', 'healingTea'],
  },
  vasfog: {
    greeting: 'Van éles, van élesebb, és van az, amihez én sem nyúlok.',
    items: ['twinBlades', 'ironFist'],
    potions: ['rageBrew'],
  },
  ulloke: {
    greeting: 'Törp munka. A garancia háromszáz év, a miénk is annyi.',
    items: ['gearArmor', 'runeStone'],
    potions: ['shieldBrew'],
  },
  zsofi: {
    greeting: 'Ezt ne szagold meg. Azt se. Amazt... na, azt már késő.',
    items: ['rootStaff', 'leafCrown'],
    potions: ['healingTea', 'rageBrew', 'shieldBrew'],
  },
  nema: {
    greeting: '...Amit keresel, az már a polcon van.',
    items: ['mistMask', 'starDust'],
    potions: ['mistBrew'],
  },
};

export function sellPrice(itemId) {
  return Math.floor(items[itemId].price * SELL_RATIO);
}

// Mi kapható most a boltban? [{ type: 'item' vagy 'potion', id, price }]. Amit
// a játékos eladott, bármelyik boltban visszaveheti annyiért, amennyit kapott.
export function goodsOf(state, keeperId) {
  const shop = shops[keeperId];
  const fresh = shop.items.filter((id) => !state.items.includes(id) && !state.sold.includes(id));
  return [
    ...fresh.map((id) => ({ type: 'item', id, price: items[id].price })),
    ...shop.potions.map((id) => ({ type: 'potion', id, price: potions[id].price })),
    ...state.sold.map((id) => ({ type: 'item', id, price: sellPrice(id) })),
  ];
}

// Igazat ad vissza, ha volt rá elég arany.
export function buy(state, { type, id, price }) {
  if (state.gold < price) return false;
  state.gold -= price;
  if (type === 'potion') addPotion(state, id);
  else {
    takeItem(state, id);
    state.sold = state.sold.filter((other) => other !== id);
  }
  return true;
}

// A küldetések jutalmának nincs ára, azokat nem lehet eladni.
export function sellable(state) {
  return state.items.filter((id) => items[id].price);
}

export function sell(state, itemId) {
  unequip(state, itemId);
  state.items = state.items.filter((id) => id !== itemId);
  state.sold.push(itemId);
  state.gold += sellPrice(itemId);
}
