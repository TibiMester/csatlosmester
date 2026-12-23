import { items } from './items.js';

// A játékos tárgyai. state.items: minden megszerzett tárgy azonosítója.
// state.equipment: ki mit visel, például { grum: { gear: 'oakArmor' } }.
// Ami senkin sincs, az a hátizsákban van.

// Igazat ad vissza, ha ez új tárgy.
export function takeItem(state, itemId) {
  if (state.items.includes(itemId)) return false;
  state.items.push(itemId);
  return true;
}

// Ki viseli a tárgyat? Ha senki, akkor undefined.
export function ownerOf(state, itemId) {
  return Object.keys(state.equipment).find((id) => state.equipment[id][items[itemId].slot] === itemId);
}

// Ráadja a tárgyat egy csatlósra. Ami addig a helyén volt, a hátizsákba kerül.
export function equip(state, creatureId, itemId) {
  unequip(state, itemId);
  state.equipment[creatureId] = { ...state.equipment[creatureId], [items[itemId].slot]: itemId };
}

export function unequip(state, itemId) {
  const owner = ownerOf(state, itemId);
  if (!owner) return;
  delete state.equipment[owner][items[itemId].slot];
  if (Object.keys(state.equipment[owner]).length === 0) delete state.equipment[owner];
}
