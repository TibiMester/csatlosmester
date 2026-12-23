import { takeItem } from './inventory.js';

// A küldetések. tasks: szakaszonként a teendő, ezt mutatja a küldetésnapló.
// A szakaszokat a párbeszédek (story/dialogues.js) és az updateStory lépteti.
// A „done” szakasz jelenti, hogy kész.
export const quests = {
  fourLights: {
    name: 'A négy nép fénye',
    isMain: true,
    tasks: {
      lands: ({ story }) =>
        `Nyerd el a négy nép bizalmát! Fények: ${story.lights.length}/4.${story.lights.length === 0 ? ' Az orkokkal kezdd, a Vérpusztán.' : ''}`,
    },
  },
  warDrum: {
    name: 'Az ellopott Nagy Dob',
    tasks: {
      clans: ({ story }) =>
        `Hallgasd meg a másik törzsfőnököt is: ${story.flags.includes('bograHeard') ? 'Urg a puszta keleti' : 'Bogra a puszta nyugati'} táborában él.`,
      thieves: () => 'A nyomok északra vezetnek. Győzd le a Dobtolvajokat!',
      drum: () => 'Nálad van a Nagy Dob. Döntsd el, kié legyen: vidd el Bogrához vagy Urghoz!',
      ritual: () => 'A dobszó előcsalta az árnyakat. Védd meg a dobkört a puszta közepén!',
      peace: () => 'Győztél! Beszélj Bográval vagy Urggal.',
    },
  },
  toySoldiers: {
    name: 'Csimbók fakatonái',
    tasks: {
      search: ({ story }) => `Keresd meg a három fakatonát a Vérpusztán! Megvan: ${countToys(story)}/3.`,
      reward: () => 'Megvan mind a három. Vidd vissza őket Csimbóknak!',
    },
  },
};

const TOYS = ['toyArcher', 'toyDrummer', 'toyKnight'];

function countToys(story) {
  return TOYS.filter((name) => story.found.includes(name)).length;
}

export function createStory() {
  return {
    stages: {}, // melyik küldetés melyik szakasznál tart
    flags: [], // a játékos döntései és amit már hallott
    found: [], // a felvett küldetéstárgyak
    lights: [], // mely népek (races.js) bizalmát nyerte el
  };
}

export function stageOf({ story }, questId) {
  return story.stages[questId];
}

export function setStage({ story }, questId, stage) {
  story.stages[questId] = stage;
}

export function hasFlag({ story }, flag) {
  return story.flags.includes(flag);
}

export function addFlag({ story }, flag) {
  if (!story.flags.includes(flag)) story.flags.push(flag);
}

// Jutalom (egyik sem kötelező): tárgy, arany, és TP a csapat minden tagjának.
export function reward(state, { item, xp = 0, gold = 0 }) {
  state.gold += gold;
  if (item) takeItem(state, item);
  for (const id of state.team) state.xp[id] = (state.xp[id] ?? 0) + xp;
}

// Továbblépteti a küldetéseket, ha teljesült a feltételük. Csata, felvett
// tárgy és párbeszéd után kell hívni. Visszaadja az új teendőt, ha változott.
export function updateStory(state) {
  const { story, defeated } = state;
  const steps = [
    ['warDrum', 'clans', 'thieves', hasFlag(state, 'bograHeard') && hasFlag(state, 'urgHeard')],
    ['warDrum', 'thieves', 'drum', defeated.includes('drumThieves')],
    ['warDrum', 'ritual', 'peace', defeated.includes('drumRitual')],
    ['toySoldiers', 'search', 'reward', countToys(story) === TOYS.length],
  ];
  let news = null;
  for (const [questId, from, to, isReady] of steps) {
    if (stageOf(state, questId) !== from || !isReady) continue;
    setStage(state, questId, to);
    news = describeTask(state, questId);
  }
  return news;
}

export function describeTask(state, questId) {
  return quests[questId].tasks[stageOf(state, questId)](state);
}

// A naplóhoz: [{ name, isMain, task }], elöl a folyamatban lévők. Ha a task
// null, a küldetés kész.
export function questLog(state) {
  const started = Object.keys(quests).filter((id) => stageOf(state, id));
  const isDone = (id) => stageOf(state, id) === 'done';
  return [...started.filter((id) => !isDone(id)), ...started.filter(isDone)].map((id) => ({
    name: quests[id].name,
    isMain: Boolean(quests[id].isMain),
    task: isDone(id) ? null : describeTask(state, id),
  }));
}

// A térkép egyik helye csak egy küldetés adott szakaszában látszik, ha van
// quest és stage tulajdonsága.
export function isRevealed(state, { quest, stage }) {
  return !quest || stageOf(state, quest) === stage;
}
