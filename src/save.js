// A játék mentése a böngésző tárhelyére (localStorage).
//
// Ha a mentett adatok felépítése változik:
//   1. növeld a SAVE_VERSION értékét,
//   2. írj egy átalakítást a MIGRATIONS listába a régi verziószám alá,
//   3. próbáld ki egy régi mentéssel.
export const SAVE_VERSION = 9;

const KEY = 'csatlosmester-mentes';
const BACKUP_KEY = 'csatlosmester-hibas-mentes';

// Régi verzió -> átalakítás a következő verzióra. A kész átalakításokat ne
// módosítsd: a régi mentések felépítése már nem változik.
const MIGRATIONS = {
  // 2: véletlen fajok és helyek. Az első öt csatlós megtartja a régi faját, a
  // többit és a térképet a completeState tölti ki.
  1: ({ state: { spotIndex, ...state }, heroPos }) => ({
    heroPos,
    state: {
      ...state,
      races: { grum: 'orc', vadoc: 'orc', szilka: 'forest', morzsa: 'forest', nesz: 'night' },
      wild: [],
      formation: [],
    },
  }),
  // 3: tapasztalati pontok, mindenki az 1. szintről indul.
  2: ({ state, heroPos }) => ({ heroPos, state: { ...state, xp: {} } }),
  // 4: kóborló csapatok. Aki már győzött, ahhoz rögtön jön egy.
  3: ({ state, heroPos }) => {
    const wins = state.defeated.length;
    return { heroPos, state: { ...state, threat: wins, roaming: null, roamingAt: wins > 0 ? state.playTime : null } };
  },
  // 5: több térkép. A régi térkép az új Völgy közepe lett, 8 mezővel eltolva.
  4: ({ state, heroPos }) => {
    const move = (place) => ({ ...place, col: place.col + 8, row: place.row + 8 });
    const toValley = (place) => ({ ...move(place), map: 'valley' });
    return {
      heroPos: move(heroPos),
      state: {
        ...state,
        map: 'valley',
        wild: state.wild.map(toValley),
        roaming: state.roaming && toValley(state.roaming),
      },
    };
  },
  // 6: tárgyak. Aki már legyőzött egy zsákmányt őrző csapatot, megkapja, ami járt volna.
  5: ({ state, heroPos }) => {
    const loot = { drumThieves: 'shadowBlade', mineHorrors: 'thornMedal', leafEaters: 'batFang', mistWalkers: 'mistCloak' };
    const earned = state.defeated.filter((group) => loot[group]).map((group) => loot[group]);
    return { heroPos, state: { ...state, items: earned, equipment: {} } };
  },
  // 7: küldetések.
  6: ({ state, heroPos }) => ({
    heroPos,
    state: { ...state, story: { stages: {}, flags: [], found: [], lights: [] } },
  }),
  // 8: arany, boltok, italok. Az eddigi győzelmek és küldetések aranya utólag jár.
  7: ({ state, heroPos }) => {
    const chests = [
      'oakArmor', 'whiteFeather', 'morningDew', 'longSpear', 'warDrum', 'bloodstone', 'chainMail', 'echoBell', 'mossShield', 'moonstone',
    ];
    const prizes = {
      strays: 15, shadowPatrol: 25, ambush: 35, pack: 50, lord: 100,
      drumThieves: 40, mineHorrors: 40, leafEaters: 40, mistWalkers: 40, drumRitual: 50,
    };
    let gold = state.defeated.reduce((sum, group) => sum + (prizes[group] ?? 0), 0);
    if (state.story.stages.warDrum === 'done') gold += 40;
    if (state.story.stages.toySoldiers === 'done') gold += 20;
    const opened = state.items.filter((id) => chests.includes(id));
    return { heroPos, state: { ...state, gold, sold: [], potions: {}, opened } };
  },
  // 9: számlálók a küldetésekhez.
  8: ({ state, heroPos }) => ({
    heroPos,
    state: { ...state, story: { ...state.story, counters: { roaming: 0 } } },
  }),
};

// data: { state, heroPos }. Igazat ad vissza, ha sikerült menteni.
export function saveGame(data, storage = window.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify({ version: SAVE_VERSION, data }));
    return true;
  } catch (error) {
    console.warn('Nem sikerült menteni:', error);
    return false;
  }
}

// Visszaadja a mentett adatokat, vagy null-t, ha nincs használható mentés.
export function loadGame(storage = window.localStorage) {
  let text = null;
  try {
    text = storage.getItem(KEY);
    return text && upgrade(JSON.parse(text));
  } catch (error) {
    console.warn('Nem olvasható a mentés:', error);
    if (text) keepBackup(text, storage);
    return null;
  }
}

// Lépésenként a mostani verzióra hozza a mentést.
export function upgrade({ version, data }, migrations = MIGRATIONS, latest = SAVE_VERSION) {
  if (!Number.isInteger(version) || version > latest || !data) {
    throw new Error(`Ismeretlen mentés (verzió: ${version})`);
  }
  let current = data;
  for (let v = version; v < latest; v++) {
    if (!migrations[v]) throw new Error(`Hiányzik az átalakítás a(z) ${v}. verzióról`);
    current = migrations[v](current);
  }
  return current;
}

// A hibás mentést félretesszük, hogy az új játék ne írja felül.
function keepBackup(text, storage) {
  try {
    storage.setItem(BACKUP_KEY, text);
  } catch {
    // Ha a tárhely sem elérhető, nincs mit tenni.
  }
}
