// Egyszer használatos italok. A csata előtt lehet meginni egyet, és az egész
// csapatra hat, a csata végéig. A state.potions tárolja, melyikből hány van.
export const potions = {
  shieldBrew: {
    name: 'Pajzsital',
    icon: '🧪',
    price: 25,
    text: 'Mindenki 40 pontos pajzzsal kezd.',
    apply(fighter) {
      fighter.shield += 40;
    },
  },
  rageBrew: {
    name: 'Dühital',
    icon: '🌶️',
    price: 30,
    text: 'Mindenki 20%-kal nagyobbat üt.',
    apply(fighter) {
      fighter.damage *= 1.2;
    },
  },
  healingTea: {
    name: 'Gyógytea',
    icon: '🍵',
    price: 25,
    text: 'Mindenki másodpercenként az életereje 1,5%-át gyógyítja.',
    apply(fighter) {
      fighter.regen += 0.015;
    },
  },
  mistBrew: {
    name: 'Ködital',
    icon: '🌀',
    price: 30,
    text: 'Az első 2 találat mindenki mellett elsuhan.',
    apply(fighter) {
      fighter.dodges += 2;
    },
  },
};

export function addPotion(state, id) {
  state.potions[id] = (state.potions[id] ?? 0) + 1;
}

export function removePotion(state, id) {
  state.potions[id] -= 1;
  if (state.potions[id] === 0) delete state.potions[id];
}
