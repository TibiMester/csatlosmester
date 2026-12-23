import { takeItem } from './inventory.js';

const found = ({ story }, names) => names.filter((name) => story.found.includes(name)).length;
const beaten = (group) => (state) => state.defeated.includes(group);

const TOYS = ['toyArcher', 'toyDrummer', 'toyKnight'];
const WALLS = ['wallNorth', 'wallEast', 'wallSouth'];
const MEMORIES = ['memoryStorm', 'memoryOwls', 'memoryYes'];
const TREES = ['treeStorm', 'treeOwls', 'treeYes'];
const LANTERNS = ['lanternWest', 'lanternEast', 'lanternSouth'];
const GOOD_MUSHROOMS = ['mushroomBlue', 'mushroomWhite', 'mushroomSpotted'];
const BAD_MUSHROOMS = ['mushroomSinging', 'mushroomStaring'];
const TUSI = 'tusi'; // Morvan sündisznója
export const DOORS = ['door:orc', 'door:dwarf', 'door:forest', 'door:night']; // jelzők: melyik ajtó van nyitva
const HUNT_GOAL = 3;
// Merre érdemes menni a következő fényért?
const LANDS = { orc: 'a Vérpusztán', dwarf: 'Mélykőben', forest: 'a Suttogó-erdőben', night: 'a Holdlápon' };

// Felsorolás: a, b és c.
const listOf = (words) => words.join(', ').replace(/, ([^,]*)$/, ' és $1');

// A küldetések. stages: a szakaszok, bennük:
//   task: a teendő, ezt mutatja a küldetésnapló.
//   isDone és next: ha teljesült a feltétel, magától ide lép tovább
//   (updateStory). Ha nincs, akkor egy párbeszéd lépteti (story/dialogues.js).
// A „done” szakasz jelenti, hogy kész.
export const quests = {
  fourLights: {
    name: 'A négy nép fénye',
    isMain: true,
    stages: {
      lands: {
        task({ story }) {
          if (story.lights.length === 4) return 'Mind a négy fény ég! Beszélj Orsóval a Hajnalvárban!';
          const waiting = Object.keys(LANDS).filter((race) => !story.lights.includes(race));
          const hint = waiting.length > 0 ? ` Várnak rád ${listOf(waiting.map((race) => LANDS[race]))}.` : '';
          return `Nyerd el a négy nép bizalmát! Fények: ${story.lights.length}/4.${hint}`;
        },
      },
    },
  },
  shadowKeep: {
    name: 'Az Árnyvár',
    isMain: true,
    stages: {
      doors: {
        task: (state) =>
          `Az Árnyvár négy ajtaját a négy nép követei nyitják ki. Beszélj velük! Nyitva: ${DOORS.filter((door) => hasFlag(state, door)).length}/4.`,
        isDone: (state) => DOORS.every((door) => hasFlag(state, door)),
        next: 'guards',
      },
      guards: { task: () => 'Nyitva mind a négy ajtó. Győzd le az Árnyvár kapuőreit!', isDone: beaten('gateGuards'), next: 'mirror' },
      mirror: {
        task: () => 'A tükörteremben a saját csapatod árnymása vár. Nincsenek tárgyaik, és nem tartanak össze. Győzd le őket!',
        isDone: beaten('mirrorTeam'),
        next: 'throne',
      },
      throne: { task: (state) => `Nyitva a trónterem. Állj Morvan, az Árnyúr elé!${describeMemories(state)}` },
      price: { task: () => 'Elfogadtad Morvan ajánlatát, de valami nagyon nincs rendben. Beszélj vele újra!' },
      final: { task: () => 'Győzd le Morvant, az Árnyurat a trónteremben!', isDone: beaten('morvan'), next: 'decision' },
      decision: { task: (state) => `Morvan legyőzve térdel a trónja előtt. Döntsd el, mi legyen a sorsa!${describeMemories(state)}` },
    },
  },
  warDrum: {
    name: 'Az ellopott Nagy Dob',
    stages: {
      clans: {
        task: (state) =>
          `Hallgasd meg a másik törzsfőnököt is: ${hasFlag(state, 'bograHeard') ? 'Urg a puszta délkeleti' : 'Bogra a puszta északnyugati'} táborában él.`,
        isDone: (state) => hasFlag(state, 'bograHeard') && hasFlag(state, 'urgHeard'),
        next: 'thieves',
      },
      thieves: { task: () => 'A nyomok északkeletre vezetnek. Győzd le a Dobtolvajokat!', isDone: beaten('drumThieves'), next: 'drum' },
      drum: { task: () => 'Nálad van a Nagy Dob. Döntsd el, kié legyen: vidd el Bogrához vagy Urghoz!' },
      ritual: {
        task: () => 'A dobszó előcsalta az árnyakat. Védd meg a dobkört a puszta közepén!',
        isDone: beaten('drumRitual'),
        next: 'peace',
      },
      peace: { task: () => 'Győztél! Beszélj Bográval vagy Urggal.' },
    },
  },
  walledIn: {
    name: 'A befalazottak',
    stages: {
      listen: {
        task: (state) => `Hallgasd meg a falakat Mélykő három pontján! Megvan: ${found(state, WALLS)}/3.`,
        isDone: (state) => found(state, WALLS) === WALLS.length,
        next: 'horrors',
      },
      horrors: {
        task: () => 'Élnek még odabent! De a Tárnarémek a kopogásra gyűlnek. Győzd le őket Mélykő keleti termében!',
        isDone: beaten('mineHorrors'),
        next: 'choice',
      },
      choice: { task: () => 'Menj a befalazott járathoz Mélykő nyugati sarkában, és beszélj a hanggal a fal mögött!' },
      letter: { task: () => 'Vidd el Samu üzenetét a testvérének, Kopoginak!' },
      breach: { task: () => 'Leomlott a fal, árnyak törtek ki. Győzd le őket a nyugati teremben!', isDone: beaten('wallShadows'), next: 'freed' },
      freed: { task: () => 'Kiszabadultak! Beszélj Samuval a leomlott falnál.' },
      closed: { task: () => 'A fal zárva maradt. Mondd el Borbálának!' },
    },
  },
  lostNames: {
    name: 'A fák elfelejtett nevei',
    stages: {
      memories: {
        task: (state) => `Keresd meg a fák három elveszett emlékét a Suttogó-erdőben! Megvan: ${found(state, MEMORIES)}/3.`,
        isDone: (state) => found(state, MEMORIES) === MEMORIES.length,
        next: 'trees',
      },
      trees: {
        task: (state) =>
          `Add vissza a három fa nevét! Dacosba villám csapott, Huhogón baglyok laktak, Igenfa alatt leánykérés volt. Megvan: ${TREES.filter((tree) => hasFlag(state, tree)).length}/3.`,
        isDone: (state) => TREES.every((tree) => hasFlag(state, tree)),
        next: 'gnawers',
      },
      gnawers: {
        task: () => 'A Lombrágók falják fel az emlékező leveleket. Győzd le őket az erdő nyugati részén!',
        isDone: beaten('leafEaters'),
        next: 'oldest',
      },
      oldest: { task: () => 'Az erdő emlékezik. Beszélj az Ősfával az erdő közepén!' },
    },
  },
  mistDead: {
    name: 'A köd lakói',
    stages: {
      lanterns: {
        task: (state) =>
          `Vidd el a holdlángot a tűztől a Holdláp három lámpásához, mielőtt kialszik! Ég: ${found(state, LANTERNS)}/3.`,
        isDone: (state) => found(state, LANTERNS) === LANTERNS.length,
        next: 'walkers',
      },
      walkers: { task: () => 'A fény felébresztette a Ködjárókat. Győzd le őket a délnyugati szigeten!', isDone: beaten('mistWalkers'), next: 'shade' },
      shade: { task: () => 'Oszlik a köd, és valaki vár rád az északi szigeten. Beszélj vele!' },
    },
  },
  toySoldiers: {
    name: 'Csimbók fakatonái',
    stages: {
      search: {
        task: (state) => `Keresd meg a három fakatonát a Vérpusztán! Megvan: ${found(state, TOYS)}/3.`,
        isDone: (state) => found(state, TOYS) === TOYS.length,
        next: 'reward',
      },
      reward: { task: () => 'Megvan mind a három. Vidd vissza őket Csimbóknak!' },
    },
  },
  lostMiner: {
    name: 'Parázs hazatalál',
    stages: {
      escort: {
        task: () => 'Kísérd haza Parázst Mélykő északnyugati termébe, a nagyanyjához! Árnyak közelébe nem megy.',
        isDone: (state) => found(state, ['minerHome']) === 1,
        next: 'home',
      },
      home: { task: () => 'Parázs hazaért. Beszélj vele!' },
    },
  },
  hideAndSeek: {
    name: 'Bújócska',
    stages: {
      lake: { task: () => 'Keresd meg Pitypangot! „Ott vagyok, ahol a nagyobbik tó megnézi magában az eget.”' },
      gate: { task: () => 'Keresd meg Pitypangot! „Ott vagyok, ahol a vándorok kilépnek a semmiből, csak egy kicsit arrébb.”' },
      start: { task: () => 'Keresd meg Pitypangot! „Ott vagyok, ahol senki sem keresne: ahol az egész elkezdődött.”' },
    },
  },
  acornTrip: {
    name: 'Makk Marci világot lát',
    stages: {
      travel: { task: () => 'Makk Marci előreszaladt: vár rád a Hajnalvárban, a Vérpusztán és Mélykőben is. Döntsd el, hol ülteted el!' },
    },
  },
  ferryRiddles: {
    name: 'A révész rejtvényei',
    stages: {
      first: { task: () => 'Fejtsd meg Fakó, a révész három rejtvényét a Holdlápon! Megvan: 0/3.' },
      second: { task: () => 'Fejtsd meg Fakó, a révész három rejtvényét a Holdlápon! Megvan: 1/3.' },
      third: { task: () => 'Fejtsd meg Fakó, a révész három rejtvényét a Holdlápon! Megvan: 2/3.' },
    },
  },
  dreamSoup: {
    name: 'Álomleves',
    stages: {
      gather: {
        task: (state) => `Szedj három gombát a Holdlápon! Csak az jó, amelyik horkol. Megvan: ${found(state, GOOD_MUSHROOMS)}/3.`,
        isDone: (state) => found(state, GOOD_MUSHROOMS) === GOOD_MUSHROOMS.length,
        next: 'soup',
      },
      soup: { task: () => 'Megvan a három horkoló gomba. Vidd el őket Kondérnak, az álomszakácsnak!' },
    },
  },
  deadLetters: {
    name: 'Levelek a halottaktól',
    stages: {
      carry: {
        task(state) {
          const left = [
            !hasFlag(state, 'letterOrso') && 'Orsónak a Hajnalvárba',
            !hasFlag(state, 'letterBogra') && 'Bogrának a Vérpusztára',
          ].filter(Boolean);
          return `Kézbesítsd a leveleket: ${left.join(' és ')}!`;
        },
        isDone: (state) => hasFlag(state, 'letterOrso') && hasFlag(state, 'letterBogra'),
        next: 'last',
      },
      last: { task: () => 'Mindkét levél célba ért. Menj vissza Bélyeghez, a törp postáshoz!' },
    },
  },
  hunt: {
    name: 'Kóborlók nyomában',
    stages: {
      track: {
        task: ({ story }) => `Győzz le ${HUNT_GOAL} kóborló csapatot, bármelyik földön! Megvan: ${story.counters.roaming}/${HUNT_GOAL}.`,
        isDone: ({ story }) => story.counters.roaming >= HUNT_GOAL,
        next: 'reward',
      },
      reward: { task: () => 'Megvan a három csapat. Vida vár a Völgyben a jutalommal.' },
    },
  },
};

// Morvan megváltásához ennyi emlék kell arról, aki régen volt.
export const REDEEM_GOAL = 2;

// Milyen emlékeket gyűjtött a játékos a régi Morvanról? A sündisznó
// történetét csak akkor, ha elhozta vagy elmeséltette, a búcsút csak akkor, ha
// el is engedte a halottját.
export function memoriesOf(state) {
  return [
    (hasFlag(state, 'memoryTaken') || hasFlag(state, 'memoryShared')) && 'hedgehog',
    hasFlag(state, `farewell:${TUSI}`) && 'tusi',
    stageOf(state, 'deadLetters') === 'done' && 'letter',
    (hasFlag(state, 'mistFarewell') || hasFlag(state, 'mistForgiven')) && 'farewell',
  ].filter(Boolean);
}

function describeMemories(state) {
  const count = memoriesOf(state).length;
  return ` Emlékek a régi Morvanról: ${count}/4${count < REDEEM_GOAL ? `. Ha meg akarod váltani, legalább ${REDEEM_GOAL} kell` : ', ennyi elég, hogy megváltsd'}.`;
}

export function createStory() {
  return {
    stages: {}, // melyik küldetés melyik szakasznál tart
    flags: [], // a játékos döntései és amit már hallott
    found: [], // a felvett küldetéstárgyak és a megtalált helyek
    counters: { roaming: 0 }, // amit számolni kell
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

// Továbblépteti a küldetéseket, ha teljesült a feltételük. Csata, felfedezett
// hely és párbeszéd után kell hívni. Visszaadja az új teendőt, ha változott.
export function updateStory(state) {
  let news = null;
  for (const id of Object.keys(quests)) {
    let current = quests[id].stages[stageOf(state, id)];
    while (current?.isDone?.(state)) {
      setStage(state, id, current.next);
      news = describeTask(state, id);
      current = quests[id].stages[current.next];
    }
  }
  return news;
}

// Egy legyőzött kóborló csapat a vadászathoz számít.
export function countRoaming(state) {
  if (stageOf(state, 'hunt') === 'track') state.story.counters.roaming += 1;
}

export function describeTask(state, questId) {
  return quests[questId].stages[stageOf(state, questId)].task(state);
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

// Került-e rossz gomba is az álomlevesbe?
export function hasBadMushroom(state) {
  return found(state, BAD_MUSHROOMS) > 0;
}

// Ki vár a hősre a ködben? A legutóbb elesett csatlós azonosítója, akitől még
// nem búcsúzott el, utánuk Tüsi (amíg Morvan haza nem tér hozzá), végül null.
export function waitingShade(state) {
  const isWaiting = (id) => !hasFlag(state, `farewell:${id}`);
  return state.dead.filter(isWaiting).at(-1) ?? (isWaiting(TUSI) && !hasFlag(state, 'endingRedeem') ? TUSI : null);
}

// Áll-e még a mélykői téglafal?
export function isWallStanding(state) {
  const stage = stageOf(state, 'walledIn');
  return !['breach', 'freed'].includes(stage) && (stage !== 'done' || hasFlag(state, 'wallClosed'));
}

// A térkép egyik helye csak egy küldetés adott szakaszaiban látszik, ha van
// quest és stage tulajdonsága. Több szakasz vesszővel választható el, a „none”
// az, amikor még el sem kezdődött. flag: csak akkor látszik, ha ez megtörtént, vagy ha „!” van előtte, ha nem.
export function isRevealed(state, { quest, stage, flag }) {
  if (flag?.startsWith('!') ? hasFlag(state, flag.slice(1)) : flag && !hasFlag(state, flag)) return false;
  return !quest || stage.split(',').includes(stageOf(state, quest) ?? 'none');
}
