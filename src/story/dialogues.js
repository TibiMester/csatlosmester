import { creatures } from '../creatures.js';
import { addPotion, potions } from '../potions.js';
import { addFlag, hasBadMushroom, hasFlag, reward, setStage, stageOf, updateStory, waitingShade } from '../quests.js';
import { fallenSpeaker } from './characters.js';
import { farewells } from './farewells.js';
import { throneDialogues } from './throne.js';

// A párbeszédek. Szereplőnként egy lista: mindig az első érvényes (when)
// beszélgetés jön, ezért a legáltalánosabb van a végén.
//   lines: ki mit mond, [szereplő, szöveg] párok vagy függvény, ami ilyet ad.
//   choices: a végén választható válaszok: { text, lines, effect }, vagy függvény.
//   effect: ez történik a végén. A visszaadott szöveg megjelenik a térképen.
//   hasNews: felkiáltójel látszik a szereplő fölött.

const stage = (questId, name) => (state) => stageOf(state, questId) === name;
const hasOrc = (state) => state.team.some((id) => state.races[id] === 'orc');

function hearClan(state, flag) {
  addFlag(state, flag);
  if (stageOf(state, 'warDrum')) return null; // a teendőt az updateStory írja ki
  setStage(state, 'warDrum', 'clans');
  return 'Új küldetés: Az ellopott Nagy Dob';
}

// A dobkör csatája után bármelyik törzsfőnöknél lezárható a küldetés.
function lightOrcs(state) {
  const isShared = hasFlag(state, 'drumShared');
  setStage(state, 'warDrum', 'done');
  state.story.lights.push('orc');
  reward(state, { item: isShared ? 'boneAmulet' : undefined, xp: 3, gold: 40 });
  return `Fellobbant az orkok fénye! Minden csatlósod +3 TP\nJutalom: 40 arany${isShared ? ' és a Csontamulett' : ''}`;
}

const peaceLines = (state) =>
  hasFlag(state, 'drumShared')
    ? [
        ['bogra', 'Láttad őket, Urg? A tieid az enyéim mellett álltak.'],
        ['urg', 'Láttam. És a te unokád húzta ki az én fiamat az árnyak közül.'],
        ['bogra', 'Két kéz kell egy ilyen nagy dobhoz. Ezt a kölyköktől kellett volna megtanulnunk.'],
        ['urg', 'Csatlósmester! A szilánkod... nézd, hogy ragyog! Az orkok bíznak benned.'],
      ]
    : [
        ['urg', 'Egyikünknek adtad a dobot, a másikunk megharagudott rád.'],
        ['bogra', 'Mégis mindkettőnkért harcoltál. Aki ilyet tesz, annak nem a dob számít.'],
        ['urg', 'Ezentúl együtt őrizzük. Nehezen tanulunk, de tanulunk.'],
        ['bogra', 'Nézd a szilánkodat, csatlósmester! Az orkok fénye az.'],
      ];

// Mindkét törzsfőnöknél ugyanaz a döntés, csak a válaszuk más.
function drumChoices({ chief, thanks }) {
  const startRitual = (state) => {
    setStage(state, 'warDrum', 'ritual');
    return 'Árnyak támadják a dobkört a puszta közepén!';
  };
  return [
    {
      text: 'A dob mindkét törzsé. Üssétek meg együtt!',
      lines: [
        [chief, 'Együtt? Azokkal?! ...Hm. A nagyanyáink még együtt verték.'],
        [chief, 'Legyen! De ha megszólal, az árnyak is meghallják. A harcosaink melletted lesznek.'],
      ],
      effect(state) {
        addFlag(state, 'drumShared');
        return startRitual(state);
      },
    },
    {
      text: 'A Nagy Dob a te törzsedé.',
      lines: [
        [chief, thanks],
        [chief, 'Fogd a zászlónkat! De a másik törzs most már nem segít, ha a dobszóra jönnek az árnyak.'],
      ],
      effect(state) {
        reward(state, { item: 'tribeBanner' });
        return `${startRitual(state)}\nJutalom: Törzsi zászló`;
      },
    },
    { text: 'Még gondolkodom rajta.', lines: [[chief, 'Ne sokáig! Dob nélkül a szívünk sem ver rendesen.']] },
  ];
}

// A névtelen fák. clue: miből lehet kitalálni a nevét. Tévedni szabad.
const TREE_NAMES = { treeStorm: 'Dacos', treeOwls: 'Huhogó', treeYes: 'Igenfa' };

function namelessTree(id, { clue, thanks, later }) {
  return [
    {
      when: (state) => stageOf(state, 'lostNames') === 'trees' && !hasFlag(state, id),
      hasNews: true,
      lines: [[id, clue], [id, 'Te tudod, ki vagyok?']],
      choices: Object.entries(TREE_NAMES).map(([owner, name]) =>
        owner === id
          ? {
              text: `Te ${name} vagy!`,
              lines: [[id, thanks]],
              effect(state) {
                addFlag(state, id);
                return updateStory(state) ?? `${name} emlékszik a nevére!`;
              },
            }
          : { text: `Te ${name} vagy!`, lines: [[id, `${name}... Szép név. De nem az enyém. Valaki más nagyon hiányolhatja.`]] },
      ),
    },
    { when: (state) => hasFlag(state, id), lines: [[id, later]] },
    { when: () => true, lines: [[id, 'Sss... Volt egy szavam. Egyetlen szó, ami én voltam. Elvitte a szél.']] },
  ];
}

// Mi legyen a jó Morvan utolsó emlékével? Az Árnyvárban számítani fog.
function decideMemory(state, { flag, item, xp = 3, gold = 0, text }) {
  addFlag(state, flag);
  setStage(state, 'lostNames', 'done');
  state.story.lights.push('forest');
  reward(state, { item, xp, gold });
  return `Fellobbant az erdei nép fénye! Minden csatlósod +${xp} TP\nJutalom: ${text}`;
}

// Aki a ködben vár: egy elesett csatlós, vagy ha már mindenkitől elbúcsúzott a
// hős (vagy senki sem halt meg), Tüsi, Morvan sündisznója.
function shadeLines(state) {
  const id = waitingShade(state);
  if (id === 'tusi') {
    return [
      ['tusi', 'Hm. Nem te vagy az. Húsz éve várok itt a gazdámra. Tüsi vagyok, sündisznó.'],
      ['tusi', 'Morvannak hívják. Mindig visszajött értem. Egyszer három napig keresett, esőben.'],
      ['hero', 'Ő most... nagyon messze jár, Tüsi.'],
      ['tusi', 'Tudom. Látom innen a tornyát. De aki egyszer három napig keresett, arra érdemes várni.'],
    ];
  }
  const speaker = fallenSpeaker(id);
  return [
    ['hero', `${creatures[id].name}? Te vagy az?`],
    [speaker, farewells[id]],
    [speaker, 'A köd hamarosan felszáll, és én vele. Mit mondasz nekem, mester?'],
  ];
}

// A fő küldetés vége: bármit mond a hős, az éjnép látja, hogy szembe mert nézni
// a veszteséggel. Az Árnyvárban számítani fog.
function meetShade(state, { flag, item, xp = 3, gold = 0, text }) {
  addFlag(state, flag);
  addFlag(state, `farewell:${waitingShade(state)}`);
  setStage(state, 'mistDead', 'done');
  state.story.lights.push('night');
  reward(state, { item, xp, gold });
  return `Fellobbant az éjnép fénye! Minden csatlósod +${xp} TP\nJutalom: ${text}`;
}

function shadeChoices(state) {
  const isTusi = waitingShade(state) === 'tusi';
  const speaker = isTusi ? 'tusi' : fallenSpeaker(waitingShade(state));
  return [
    {
      text: isTusi ? 'Nem kell tovább várnod. Menj békével!' : 'Köszönöm, hogy mellettem voltál. Menj békével!',
      lines: [
        [speaker, isTusi ? 'Lehet. De ha látod, mondd meg neki, hogy nem haragszom. Megígéred?' : 'Én köszönöm, mester. Vigyázz a többiekre! És magadra is.'],
        ['rege', 'Látod, milyen könnyű lett? Nem az tartotta itt, hogy elment. Hanem hogy nem volt búcsú.'],
      ],
      effect: (now) => meetShade(now, { flag: 'mistFarewell', item: 'farewellCandle', text: 'Búcsúmécses' }),
    },
    {
      text: 'Ne menj el! Gyere velem, így is!',
      lines: [
        [speaker, isTusi ? 'A ködön túl én csak emlék vagyok. De egy marék ködöt elvihetsz. Hátha megismeri a szagomat.' : 'Az nem én lennék, mester. Csak a hiányom, az én arcommal. De egy marék ködöt elvihetsz belőlem.'],
        ['rege', 'Vigyázz vele! Morvan is egyetlen marék köddel kezdte.'],
      ],
      effect: (now) => meetShade(now, { flag: 'mistKept', item: 'mistHandful', text: 'Marék köd' }),
    },
    {
      text: isTusi ? 'Bocsáss meg neki, kérlek!' : 'Bocsáss meg! Az én hibám volt.',
      lines: [
        [speaker, isTusi ? 'Megbocsátani? Neki? Ő az én emberem. Azon nincs mit megbocsátani.' : 'Én választottam, hogy melléd állok. Ezt ne vedd el tőlem! Nincs mit megbocsátani.'],
        ['rege', 'A csatlósaid hallották. Nézd, hogy kihúzták magukat!'],
      ],
      effect: (now) => meetShade(now, { flag: 'mistForgiven', xp: 5, gold: 40, text: '40 arany' }),
    },
  ];
}

// Fakó rejtvényei. right: a jó válasz sorszáma, nullától számolva.
const RIDDLES = {
  first: {
    question: 'Minél többet veszel el belőle, annál nagyobb lesz. Mi az?',
    answers: ['A torta', 'A gödör', 'A kincsesláda'],
    right: 1,
    next: 'second',
  },
  second: {
    question: 'Fényben mindenhová követ, sötétben elhagy. Mi az?',
    answers: ['Az árnyékom', 'A hűséges kutya', 'A hold'],
    right: 0,
    next: 'third',
  },
  third: {
    question: 'Nem látod, nem fogod meg, mégis addig él, akit elveszítettél, amíg ezt őrzöd. Mi az?',
    answers: ['A sírköve', 'A kardja', 'Az emléke'],
    right: 2,
    next: 'done',
  },
};

function riddle(stageName) {
  const { question, answers, right, next } = RIDDLES[stageName];
  const isLast = next === 'done';
  return {
    when: stage('ferryRiddles', stageName),
    hasNews: true,
    lines: [['fako', question]],
    choices: answers.map((text, index) =>
      index === right
        ? {
            text,
            lines: isLast
              ? [
                  ['fako', 'Az emléke... Igen. Húsz éve teszem fel ezt a rejtvényt. Te vagy az első, aki nem a sírkövet mondta.'],
                  ['fako', 'Tessék, az érmém. Aki ezt viseli, azt egyszer visszahozom a túlpartról. Ingyen.'],
                ]
              : [['fako', 'Hm! Ez az. Nem is vagy olyan buta, mint amilyennek a csizmád mutat. Jöhet a következő?']],
            effect(state) {
              setStage(state, 'ferryRiddles', next);
              if (!isLast) return 'Jó válasz! Beszélj újra Fakóval a következő rejtvényért!';
              reward(state, { item: 'ferryCoin', xp: 1, gold: 20 });
              return 'Jutalom: A révész érméje, 20 arany, és minden csatlósod +1 TP';
            },
          }
        : { text, lines: [['fako', 'Nem. De semmi baj, a ladik nem siet, és én sem. Gondolkodj még!']] },
    ),
  };
}

// Makk Marci három földön is vár, de csak egy helyre ültetheti el a játékos.
const ACORN_PLACES = {
  castle: { flag: 'acornCastle', says: 'Micsoda falak! Itt sosem fújna el a szél. Bár a kő kicsit kemény. Itt maradjak?', gold: 50 },
  orc: { flag: 'acornOrc', says: 'Itt egy fa sincs! Én lennék a legelső! Félelmetes. És csodálatos. Itt maradjak?', potion: 'rageBrew' },
  dwarf: { flag: 'acornDwarf', says: 'Sötét van, de a törpök énekelnek! Szerintem lámpafényben is lehet nőni. Itt maradjak?', potion: 'shieldBrew' },
};

function plantAcorn(state) {
  const { flag, gold, potion } = ACORN_PLACES[state.map];
  addFlag(state, flag);
  setStage(state, 'acornTrip', 'done');
  reward(state, { item: 'acornCap', xp: 1, gold });
  if (potion) for (let i = 0; i < 2; i += 1) addPotion(state, potion);
  return `Elültetted Makk Marcit! Minden csatlósod +1 TP\nJutalom: Makk Marci kalapja és ${potion ? `2 ${potions[potion].name}` : `${gold} arany`}`;
}

// Az Árnyvárban a négy nép követei nyitják az ajtókat.
const inKeep = (state) => state.map === 'shadow';

function openDoor(state, race) {
  addFlag(state, `door:${race}`);
  // Ha az orkok összefogtak, és a törpök kiszabadultak, együtt segítenek a kapuőrök ellen.
  if (hasFlag(state, 'drumShared') && !hasFlag(state, 'wallClosed')) addFlag(state, 'alliesAtGate');
  const task = updateStory(state);
  if (!task) return 'Kinyílt az ajtó!';
  return hasFlag(state, 'alliesAtGate') ? `A népek veled tartanak, a kapuőrök meginogtak!\n${task}` : task;
}

// lines: ezt mondja, mielőtt kinyitja az ajtót, opened: ezt utána.
function envoy(race, { lines, opened }) {
  return [
    {
      when: (state) => inKeep(state) && !hasFlag(state, `door:${race}`),
      hasNews: true,
      lines,
      effect: (state) => openDoor(state, race),
    },
    { when: inKeep, lines: opened },
  ];
}

const orcEnvoys = envoy('orc', {
  lines: (state) =>
    hasFlag(state, 'drumShared')
      ? [
          ['bogra', 'Itt vagyunk, csatlósmester. Mindkét törzs. Urg főzött az útra.'],
          ['urg', 'Bogra kétszer kért belőle!'],
          ['bogra', 'Mert hideg volt! ...Na, segíts, te nagy melák. Ezt az ajtót ketten kell kinyitni.'],
        ]
      : [
          ['bogra', 'Eljöttem. Urg nem jött el. Egyikünk még mindig sértett a dob miatt, és most épp ő az.'],
          ['bogra', 'De megígértem, hogy itt leszek, és egy ork tartja a szavát. Félre az útból! Ezt az ajtót fejjel is kinyitom.'],
        ],
  opened: (state) => [['bogra', hasFlag(state, 'drumShared') ? 'Menj csak! Ha baj van, dobolunk.' : 'Menj! Én itt maradok, és figyelem, ki jön utánad.']],
});

export const dialogues = {
  ...throneDialogues,

  orso: [
    {
      when: (state) => stageOf(state, 'deadLetters') === 'carry' && !hasFlag(state, 'letterOrso') && Boolean(stageOf(state, 'fourLights')),
      hasNews: true,
      lines: [
        ['hero', 'Levelet hoztam. Húsz éve kellett volna megérkeznie.'],
        ['orso', 'Ez... a bátyám írása. Ő is Morvan csatlósa volt.'],
        ['orso', '„Orsó, ha ezt olvasod, valószínűleg igazad lett, és tényleg vastagabb sálat kellett volna vinnem.”'],
        ['orso', 'Húsz éve haragszom rá, hogy nem írt. Köszönöm, hogy most már nem kell.'],
      ],
      effect(state) {
        addFlag(state, 'letterOrso');
        return updateStory(state) ?? 'Az első levél célba ért.';
      },
    },
    {
      when: (state) => state.story.lights.includes('dwarf') && !hasFlag(state, 'orsoDwarf') && Boolean(stageOf(state, 'fourLights')),
      hasNews: true,
      lines: (state) =>
        hasFlag(state, 'wallClosed')
          ? [
              ['orso', 'A törpök fénye ég. De halványabban, mint amire emlékszem.'],
              ['orso', 'Nem ítéllek el. Morvan is úgy döntött, hogy többé senkit nem veszít el. Csak nem kérdezte meg őket.'],
            ]
          : [
              ['orso', 'A törpök kibontották a falat! Azt hittem, ezt már nem érem meg.'],
              ['orso', 'Tudod, mi a különbség a fal és a kapu között? Az, hogy kopog-e valaki, és hogy kinyitják-e.'],
            ],
      effect: (state) => addFlag(state, 'orsoDwarf'),
    },
    {
      when: (state) => state.story.lights.includes('forest') && !hasFlag(state, 'orsoForest') && Boolean(stageOf(state, 'fourLights')),
      hasNews: true,
      lines: [
        ['hero', 'Az Ősfa mesélt Morvanról. Meg egy sündisznóról.'],
        ['orso', 'Tüsi... Te jó ég, Tüsi! Mindig a sálamban aludt. Teljesen elfelejtettem.'],
        ['orso', 'Húsz éve csak az Árnyurat látom, ha rá gondolok. Köszönöm, hogy visszahoztad azt a fiút, legalább nekem.'],
      ],
      effect: (state) => addFlag(state, 'orsoForest'),
    },
    {
      when: (state) => state.story.lights.includes('night') && !hasFlag(state, 'orsoNight') && Boolean(stageOf(state, 'fourLights')),
      hasNews: true,
      lines: [
        ['orso', 'Voltál a ködben. Látom a szemeden. Én húsz éve nem merek odamenni.'],
        ['orso', 'Morvan minden éjjel ott ült azután a csata után. A halottai mind hazaengedték volna. Ő nem engedte el őket.'],
      ],
      effect: (state) => addFlag(state, 'orsoNight'),
    },
    {
      when: (state) => state.story.lights.length === 4 && Boolean(stageOf(state, 'fourLights')) && !stageOf(state, 'shadowKeep'),
      hasNews: true,
      lines: [
        ['orso', 'Mind a négy fény ég! Nézd a szilánkot... úgy ragyog, mint régen a Hajnalkő.'],
        ['orso', 'Hallod? Megmozdult a kapu! Húsz éve őrzöm, és húsz éve félek ettől a hangtól.'],
        ['orso', 'Odabent négy ajtó van. Üzentem a népeknek, a követeik már ott várnak rád.'],
        ['orso', 'És ott van ő is. Aki egyszer a barátom volt. Bármit találsz odabent, gyere vissza, és meséld el!'],
      ],
      effect(state) {
        setStage(state, 'fourLights', 'done');
        setStage(state, 'shadowKeep', 'doors');
        return 'Kinyílt az Árnyvár kapuja a vár északkeleti végében!';
      },
    },
    {
      when: (state) => !stageOf(state, 'fourLights'),
      hasNews: true,
      lines: [
        ['orso', 'Hát mégis eljöttél! Utoljára húsz éve lépett be csatlósmester ezen a kapun.'],
        ['orso', 'Orsó vagyok. Valaha Morvan tanítványa voltam. Én adtam a kezébe a követ azon az éjszakán.'],
        ['hero', 'Nálam van a Hajnalkő szilánkja. De alig pislákol.'],
        ['orso', 'Mert nem magától ég. Négy nép bizalma gyújtotta meg, és csak az gyújthatja újra.'],
        ['orso', 'Az orkok, a törpök, az erdei nép és az éjnép földjére a vár portáljai visznek. Ha mind a négy fény ég, megnyílik az Árnyvár kapuja.'],
        ['orso', 'Kezdd a Vérpusztán! Az orkok épp egymásnak akarnak esni. De előbb gyűjts csatlósokat a Völgyben!'],
      ],
      effect(state) {
        setStage(state, 'fourLights', 'lands');
        return 'Új küldetés: A négy nép fénye';
      },
    },
    {
      when: (state) => state.story.lights.includes('orc') && !hasFlag(state, 'orsoOrc'),
      hasNews: true,
      lines: [
        ['orso', 'Hallottam a Nagy Dobot! Idáig remegtek tőle az ablakok.'],
        ['orso', 'Morvan is járt egyszer az orkoknál. Három napig táncolt velük, és utána is mosolygott még egy hétig.'],
        ['orso', 'Furcsa, ugye? Hogy az Árnyúr valaha mosolygott.'],
        ['orso', 'Egy nép már bízik benned. Ne feledd: a bizalom nem jutalom, hanem kölcsön. Mindig vissza kell adni.'],
      ],
      effect: (state) => addFlag(state, 'orsoOrc'),
    },
    {
      when: (state) => hasFlag(state, 'endingRedeem') && !hasFlag(state, 'orsoEnd'),
      hasNews: true,
      lines: [
        ['orso', 'Hazahoztad. Húsz éve teszek ki egy második csészét reggelente. Ma végre nem maradt tele.'],
        ['orso', 'Nem lesz könnyű neki. Az emberek félnek tőle, ő meg saját magától. De itt van, és ez a fő.'],
        ['orso', 'Néhány kóbor árny még bolyong odakint. Nem tudják, hogy vége. Ha találkozol velük, segíts nekik elaludni.'],
        ['orso', 'Köszönöm, mester. Tudod, hogy most már senki sem hív az utolsónak?'],
      ],
      effect: (state) => addFlag(state, 'orsoEnd'),
    },
    {
      when: (state) => hasFlag(state, 'endingDefeat') && !hasFlag(state, 'orsoEnd'),
      hasNews: true,
      lines: [
        ['orso', 'Vége van, ugye? Éreztem. Hajnalban elhallgatott valami, ami húsz éve zúgott a fejemben.'],
        ['orso', 'Felírtam a falra a nevét. Nem az Árnyúrét. Morvanét. A barátom volt, és egyszer régen jó mester.'],
        ['orso', 'Néhány kóbor árny még bolyong odakint. Nem tudják, hogy vége. Ha találkozol velük, segíts nekik elaludni.'],
        ['orso', 'Köszönöm, hogy véget vetettél neki. Neki is jobb így. Azt hiszem. Remélem.'],
      ],
      effect: (state) => addFlag(state, 'orsoEnd'),
    },
    {
      when: (state) => state.dead.length > 0,
      lines: (state) => [
        ['orso', `Felírtam a falra a nevét: ${creatures[state.dead.at(-1)].name}. Ide mindenki neve felkerül, aki melletted esett el.`],
        ['orso', 'Morvan nem bírta elviselni ezt a falat. Te nézd meg mindig, mielőtt elindulsz.'],
      ],
    },
    {
      when: () => true,
      lines: [
        ['orso', 'A zöld portál visz az orkokhoz, a dombokon túlra. A Völgybe a kapun át jutsz.'],
        ['orso', 'És nyisd ki a szemed! A várban több láda is van, mint amennyi elsőre látszik.'],
      ],
    },
  ],

  bogra: [
    ...orcEnvoys,
    {
      when: stage('warDrum', 'peace'),
      hasNews: true,
      lines: peaceLines,
      effect: lightOrcs,
    },
    {
      when: stage('warDrum', 'drum'),
      hasNews: true,
      lines: [
        ['bogra', 'A Nagy Dob! Honnan... Szóval tényleg árnyak vitték el. Nem Urg.'],
        ['bogra', 'Akkor most mondd meg te, csatlósmester: kié legyen?'],
      ],
      choices: drumChoices({ chief: 'bogra', thanks: 'Ha! Tudtam, hogy van szemed az igazsághoz!' }),
    },
    {
      when: (state) => !hasFlag(state, 'bograHeard'),
      hasNews: true,
      lines: (state) => [
        ['bogra', 'Megállj! Ha Urg küldött, fordulj vissza, amíg van min.'],
        ...(hasOrc(state) ? [['bogra', 'Várj csak... ork is jár veled, a saját akaratából? Akkor beszélj.']] : []),
        ['hero', 'Csatlósmester vagyok. Mi történt?'],
        ['bogra', 'A Kormosköl törzs ellopta a Nagy Dobot! Száz éve az tart minket össze. Holnap háborúba megyünk érte.'],
        ['bogra', 'Bizonyíték? A dob helyén fekete por maradt. Kormos, mint ők!'],
        ['hero', 'Fekete por... Ilyet az árnyak hagynak maguk után.'],
      ],
      effect: (state) => hearClan(state, 'bograHeard'),
    },
    {
      when: (state) => stageOf(state, 'deadLetters') === 'carry' && !hasFlag(state, 'letterBogra'),
      hasNews: true,
      lines: [
        ['hero', 'Bogra, ez a levél neked szól. A régi háborúból.'],
        ['bogra', 'A fiam... Ő indult el Morvannal. Olvasd fel te. Nekem porszem ment a szemembe. Mindkettőbe.'],
        ['hero', '„Anyám, itt mindenki fél, de a mester mindig közénk ül vacsorakor. Ha nem érnék haza, ne haragudj rá!”'],
        ['bogra', 'Húsz éve haragszom rá. ...Még ma este ütök egyet a dobra a fiamért.'],
      ],
      effect(state) {
        addFlag(state, 'letterBogra');
        return updateStory(state) ?? 'A levél célba ért.';
      },
    },
    { when: stage('warDrum', 'clans'), lines: [['bogra', 'Beszélj Urggal, ha annyira akarsz. Délkeletre van a tábora. De ne fogadj el tőle levest!']] },
    { when: stage('warDrum', 'thieves'), lines: [['bogra', 'Északkeleten farkasok üvöltenek, pedig ott nem élnek farkasok. Ha ott a dob, hozd vissza!']] },
    { when: stage('warDrum', 'ritual'), lines: [['bogra', 'A dobkörnél vannak, a puszta közepén! Siess!']] },
    { when: () => true, lines: [['bogra', 'Hallod? Két törzs, egy ütem. Az unokám szerint Urg egész jól dobol. Én ezt nem mondtam.']] },
  ],

  urg: [
    ...orcEnvoys,
    { when: stage('warDrum', 'peace'), hasNews: true, lines: peaceLines, effect: lightOrcs },
    {
      when: stage('warDrum', 'drum'),
      hasNews: true,
      lines: [
        ['urg', 'Ez a Nagy Dob. És árnykarmok nyoma van rajta. Bogra tehát ártatlan. Bosszantó.'],
        ['urg', 'Te hoztad vissza, te döntesz. Kié legyen?'],
      ],
      choices: drumChoices({ chief: 'urg', thanks: 'Bölcs döntés. Bogra dühöngeni fog. Ez külön öröm.' }),
    },
    {
      when: (state) => !hasFlag(state, 'urgHeard'),
      hasNews: true,
      lines: (state) => [
        ['urg', 'Ülj le, idegen. Leves? Nem? Mindenki ezt mondja.'],
        ...(hasOrc(state) ? [['urg', 'Látom, ork is van a társaid között. Jó. Az orkok nem követnek akárkit.']] : []),
        ['urg', 'Bogra népe elvitte a Nagy Dobot, aztán ránk fogta. Ravasz. Nem hittem volna, hogy telik tőle.'],
        ['urg', 'A nyomokat is megtaláltam: négy mancs, mély karmok, északkelet felé. Bizonyára farkasokat tartanak.'],
        ['hero', 'Vagy árnyfarkasokat. Azok nem az orkoknak dolgoznak.'],
      ],
      effect: (state) => hearClan(state, 'urgHeard'),
    },
    { when: stage('warDrum', 'clans'), lines: [['urg', 'Bogra északnyugaton táborozik. Ha kiabál, az azt jelenti, hogy kedvel. Ha nem kiabál, fuss.']] },
    { when: stage('warDrum', 'thieves'), lines: [['urg', 'Északkelet felé, a sziklák mögött. Vigyél elég társat, és mindet hozd is vissza.']] },
    { when: stage('warDrum', 'ritual'), lines: [['urg', 'Az árnyak a dobkörnél gyűlnek, középen. Most dől el, mit ér a szavad.']] },
    { when: () => true, lines: [['urg', 'Bogra tegnap megkóstolta a levesemet. Azóta nem láttuk. Biztosan ízlett neki.']] },
  ],

  vida: [
    {
      when: (state) => !stageOf(state, 'hunt'),
      hasNews: true,
      lines: [
        ['vida', 'Halkabban! Elriasztod a... jó, mindegy, ezek árnyak. Ezek nem ijednek meg.'],
        ['vida', 'Vida vagyok. Húsz éve vadászom kóborló árnycsapatokra. Minden győzelmed után új csapat bukkan fel, észrevetted?'],
        ['vida', 'Győzz le hármat közülük, bárhol találod őket! Megfizetem.'],
      ],
      effect(state) {
        setStage(state, 'hunt', 'track');
        return 'Új küldetés: Kóborlók nyomában';
      },
    },
    { when: stage('hunt', 'track'), lines: [['vida', 'Egy csata után várj egy kicsit, és nézd a kis térképet. A piros pötty lesz az.']] },
    {
      when: stage('hunt', 'reward'),
      hasNews: true,
      lines: [
        ['vida', 'Három csapat! A Völgy ma éjjel nyugodtabban alszik.'],
        ['vida', 'Itt a pénzed. És egy tanács: az árnyak annál erősebbek, minél többet győzöl. Tanulnak. Te is tanulj!'],
      ],
      effect(state) {
        setStage(state, 'hunt', 'done');
        reward(state, { xp: 1, gold: 70 });
        return 'Jutalom: 70 arany, és minden csatlósod +1 TP';
      },
    },
    { when: () => true, lines: [['vida', 'Jó vadászatot! És ha eltévednél: a kastély kapuja északkeleten van, a sült szalonnám délen.']] },
  ],

  borbala: [
    ...envoy('dwarf', {
      lines: [
        ['borbala', 'Egyedül jöttem. Heten jöttek volna velem, ha akkor másképp döntünk. Hoztam a nevüket, felvésve egy kőre.'],
        ['borbala', 'Nem azért mondom, hogy fájjon. Azért, hogy itt legyenek ők is. Állj félre, kinyitom.'],
      ],
      opened: [['borbala', 'Ha odabent valakit falak mögött találsz... ezt az egyet ne hagyd ott.']],
    }),
    {
      when: (state) => !stageOf(state, 'walledIn'),
      hasNews: true,
      lines: [
        ['borbala', 'Mélykőbe jöttél, idegen. Itt a falaknak nem füle van, hanem szája. Ne figyelj rájuk.'],
        ['hero', 'Miért, mit mondanak?'],
        ['borbala', '...Egy hónapja árnyak törtek fel a mélyből. Befalaztattam az alsó tárnát. Heten maradtak odabent.'],
        ['borbala', 'Én adtam ki a parancsot. Kétszázan élnek ma miatta. Azóta senki sem énekel munka közben.'],
        ['hero', 'És ha a hét törp még él?'],
        ['borbala', 'Akkor menj, hallgasd meg a falakat! Három ponton hallatszik fel a mély. Én... én nem merem.'],
      ],
      effect(state) {
        setStage(state, 'walledIn', 'listen');
        return 'Új küldetés: A befalazottak';
      },
    },
    { when: stage('walledIn', 'listen'), lines: [['borbala', 'Északkeleten, délkeleten és délnyugaton vékony a kő. Sárga fényt látsz majd a padlón.']] },
    {
      when: stage('walledIn', 'horrors'),
      lines: [['borbala', 'Kopogtak? Hát élnek... De a kopogás a Tárnarémeket is odavonzza. Amíg azok élnek, falat bontani öngyilkosság.']],
    },
    {
      when: (state) => ['choice', 'letter'].includes(stageOf(state, 'walledIn')),
      lines: [['borbala', 'Ha kinyitod a falat, kétszáz életet teszel kockára hétért. Ha nem nyitod ki... akkor te is tudni fogod, milyen így aludni.']],
    },
    { when: stage('walledIn', 'breach'), lines: [['borbala', 'Leomlott a fal! Minden csákányt a nyugati terembe! Menj, én is hozom a lámpákat!']] },
    { when: stage('walledIn', 'freed'), lines: [['borbala', 'Beszélj Samuval. Én még... még keresem a szavakat, amiket mondanom kell nekik.']] },
    {
      when: stage('walledIn', 'closed'),
      hasNews: true,
      lines: [
        ['hero', 'Beszéltem velük. A fal zárva maradt.'],
        ['borbala', 'Szóval te is... Ne mondd, hogy helyes volt. Csak mondd, hogy nem vagyok egyedül vele.'],
        ['hero', 'Nem vagy egyedül vele.'],
        ['borbala', 'Felvésem a hét nevet a kapu fölé. A törpök nem felejtik el, hogy osztoztál a terhünkön. Itt a bizalmunk. Legyen könnyebb, mint nekem volt.'],
      ],
      effect(state) {
        setStage(state, 'walledIn', 'done');
        state.story.lights.push('dwarf');
        reward(state, { xp: 3, gold: 100 });
        return 'Halványan felizzott a törpök fénye. Jutalom: 100 arany, és minden csatlósod +3 TP';
      },
    },
    {
      when: (state) => hasFlag(state, 'wallClosed'),
      lines: [['borbala', 'Minden reggel elolvasom a hét nevet. Hangosan. Ennyivel tartozom.']],
    },
    { when: () => true, lines: [['borbala', 'Hallod? Énekelnek! Hamisan, mint mindig. A legszebb hang, amit valaha hallottam.']] },
  ],

  kopogi: [
    {
      when: stage('walledIn', 'letter'),
      hasNews: true,
      lines: [
        ['hero', 'Samu üzeni: „Kopp, kopp-kopp, kopp.” Azt mondta, te érteni fogod.'],
        ['kopogi', 'Ez a mi jelünk! Gyerekkorunkban azt jelentette: „nem félek, ha te sem”.'],
        ['kopogi', 'Mindenki! Hallottátok! Élnek! Fogjátok a csákányt, a fazekat, ami van! Ezt a falat együtt húztuk fel, együtt is bontjuk le!'],
      ],
      effect(state) {
        addFlag(state, 'dwarvesTogether');
        setStage(state, 'walledIn', 'breach');
        return 'A törpök veled tartanak! Leomlott a fal, győzd le a kitörő árnyakat!';
      },
    },
    {
      when: (state) => hasFlag(state, 'wallClosed'),
      lines: [['kopogi', 'Nem haragszom rád. Csak már nem kopogok. Tudod, ha senki sem kopog vissza, az csak zaj.']],
    },
    { when: stage('walledIn', 'done'), lines: [['kopogi', 'Samu egész éjjel mesélt. Hétszer elmondta ugyanazt. Nyolcadszorra is meghallgatnám.']] },
    { when: stage('walledIn', 'breach'), lines: [['kopogi', 'Siess a nyugati terembe! Samu ott van!']] },
    { when: stage('walledIn', 'freed'), lines: [['kopogi', 'Kiszabadultak! Beszélj Samuval, én addig főzök. Hét adagot. Tizennégyet!']] },
    {
      when: () => true,
      lines: [
        ['kopogi', 'A testvérem, Samu odabent maradt. Éjjelente kopogok a falon, és néha... néha mintha valaki visszakopogna.'],
        ['kopogi', 'Borbála szerint csak a víz. De a víz nem tudja a mi jelünket.'],
      ],
    },
  ],

  wallVoice: [
    { when: stage('walledIn', 'letter'), lines: [['wallVoice', 'Átadtad már Kopoginak? „Kopp, kopp-kopp, kopp.” Ő érteni fogja.']] },
    {
      when: () => true,
      hasNews: true,
      lines: [
        ['wallVoice', 'Van ott valaki? Samu vagyok. Heten vagyunk. A lámpaolaj tegnap fogyott el.'],
        ['wallVoice', 'Az árnyak mögöttünk vannak, egy vékony ajtó tartja őket. Ha kinyitod a falat, ők is jönnek.'],
        ['wallVoice', 'Nem kérjük, hogy nyisd ki. Csak azt kérjük, hogy ne tegyél úgy, mintha nem hallanál.'],
      ],
      choices: [
        {
          text: 'Hátrébb! Most azonnal kibontom.',
          lines: [
            ['wallVoice', 'Egyedül? Megőrültél! ...Fiúk, hátra! Egy őrült jön értünk! Hála az égnek!'],
          ],
          effect(state) {
            setStage(state, 'walledIn', 'breach');
            return 'Leomlott a fal, és árnyak törtek ki! Győzd le őket!';
          },
        },
        {
          text: 'Előbb szólok a többi törpnek.',
          lines: [
            ['wallVoice', 'Jönnének értünk? Tényleg? Akkor vidd el ezt Kopoginak, a testvéremnek: „Kopp, kopp-kopp, kopp.”'],
          ],
          effect(state) {
            setStage(state, 'walledIn', 'letter');
            return 'Vidd el Samu üzenetét Kopoginak, az északnyugati terembe!';
          },
        },
        {
          text: 'Nem nyithatom ki. Kétszázan élnek idekint.',
          lines: [
            ['wallVoice', '...Igen. Én is így döntenék. Azt hiszem.'],
            ['wallVoice', 'Maradj még egy kicsit, jó? Énekelünk egyet. Csak hogy valaki hallja.'],
          ],
          effect(state) {
            addFlag(state, 'wallClosed');
            setStage(state, 'walledIn', 'closed');
            return 'A fal zárva maradt. Mondd el Borbálának!';
          },
        },
      ],
    },
  ],

  samu: [
    ...envoy('dwarf', {
      lines: [
        ['samu', 'Kopp, kopp-kopp, kopp! Megismersz? Mind a heten eljöttünk. Kopogi hozta a szendvicseket.'],
        ['samu', 'Tudod, mi a bajom ezzel az ajtóval? Hogy valaki belülről zárta be. Az ilyet ismerem.'],
        ['samu', 'Aki magát falazza be, annak is jár, hogy valaki kopogjon. Hátrébb, nyitom!'],
      ],
      opened: [['samu', 'Itt leszünk, és énekelünk. Hogy tudd, merre van kifelé.']],
    }),
    {
      when: () => true,
      hasNews: true,
      lines: (state) => [
        ['samu', 'Fény! Ti jó ég, milyen csúnyák vagytok mind! Gyertek ide!'],
        ...(hasFlag(state, 'dwarvesTogether')
          ? [
              ['borbala', 'Samu, én... én adtam ki a parancsot.'],
              ['samu', 'Tudom. És te hoztad az első lámpát is. Majd megbeszéljük. Sokáig. Sör mellett.'],
              ['kopogi', 'Mester, vidd el a lámpásomat! Nekem már nem kell a sötétben várnom.'],
            ]
          : [
              ['samu', 'Egymagad jöttél be értünk. Ilyet csak a régi csatlósmesterek tettek.'],
              ['samu', 'Tessék, a csákányom! Többé nem falat építek vele, úgyhogy odaadom.'],
            ]),
        ['samu', 'Nézd, világít a szilánkod! Ez mi vagyunk. Mind a hét. Meg a kétszáz.'],
      ],
      effect(state) {
        const item = hasFlag(state, 'dwarvesTogether') ? 'minersLamp' : 'samuPickaxe';
        setStage(state, 'walledIn', 'done');
        state.story.lights.push('dwarf');
        reward(state, { item, xp: 3, gold: 50 });
        return `Fellobbant a törpök fénye! Minden csatlósod +3 TP\nJutalom: 50 arany és ${item === 'minersLamp' ? 'a Bányászlámpás' : 'Samu csákánya'}`;
      },
    },
  ],

  parazs: [
    {
      when: (state) => !stageOf(state, 'lostMiner'),
      hasNews: true,
      lines: [
        ['parazs', 'Állj! Ki vagy? Én nem tévedtem el! Csak... a bánya máshova tette a házunkat.'],
        ['parazs', 'Üllőke a nagyanyám, a páncélműves, az északnyugati teremben. Hazakísérsz? Árnyak közelébe viszont nem megyek!'],
      ],
      effect(state) {
        setStage(state, 'lostMiner', 'escort');
        return 'Új küldetés: Parázs hazatalál\nParázs követ téged. Ne hagyd le!';
      },
    },
    {
      when: stage('lostMiner', 'home'),
      hasNews: true,
      lines: [
        ['parazs', 'Itthon! Nagyi, nem hiszed el! Voltak árnyak, meg láva, és én egyáltalán nem sírtam!'],
        ['parazs', 'Ezt neked adom, a zsebpénzem. Nagyi meg azt üzeni, hogy igyál sokat. Pajzsitalt.'],
      ],
      effect(state) {
        setStage(state, 'lostMiner', 'done');
        reward(state, { xp: 1, gold: 45 });
        addPotion(state, 'shieldBrew');
        addPotion(state, 'shieldBrew');
        return 'Jutalom: 45 arany, 2 Pajzsital, és minden csatlósod +1 TP';
      },
    },
    { when: () => true, lines: [['parazs', 'Holnap is eltévedhetek? Olyan jó volt!']] },
  ],

  belyeg: [
    {
      when: (state) => !stageOf(state, 'deadLetters'),
      hasNews: true,
      lines: [
        ['belyeg', 'Törp Posta, jó napot! Lassan, de biztosan. Főleg lassan.'],
        ['belyeg', 'Találtam egy zsákot egy beomlott járatban. Morvan utolsó csatája előtt írták ezeket a leveleket a csatlósai.'],
        ['belyeg', 'Akik írták, már nem élnek. De akiknek írták, közülük ketten igen. Egy postás nem dobhat ki levelet. Elviszed őket?'],
      ],
      effect(state) {
        setStage(state, 'deadLetters', 'carry');
        return 'Új küldetés: Levelek a halottaktól';
      },
    },
    { when: stage('deadLetters', 'carry'), lines: [['belyeg', 'Egy Orsónak a Hajnalvárba, egy Bogrának a Vérpusztára. Ne hajtsd meg őket!']] },
    {
      when: stage('deadLetters', 'last'),
      hasNews: true,
      lines: [
        ['belyeg', 'Mindkettő célba ért? Húsz év késéssel. Új csúcs!'],
        ['belyeg', 'Volt a zsák alján még egy. Nincs rajta név, csak ennyi: „A következő csatlósmesternek”. Azt hiszem, ez a tiéd.'],
        ['morvan', '„Ha ezt olvasod, én már nem vagyok mester. Holnap csatába megyünk. Mindenki alszik, csak én nem.”'],
        ['morvan', '„Harminchárman vannak. Tudom, melyikük horkol, és melyikük fél a sötétben. Ha elveszítem őket, nem tudom, mi lesz belőlem.”'],
        ['morvan', '„Ha rossz ember lett belőlem, kérlek, juttasd eszembe a nevüket.”'],
        ['belyeg', '...Aláírta. Morvan. Vidd magaddal! Vannak levelek, amiket nem kézbesíteni kell, hanem visszavinni.'],
      ],
      effect(state) {
        setStage(state, 'deadLetters', 'done');
        reward(state, { item: 'morvanLetter', xp: 2, gold: 30 });
        return 'Jutalom: Morvan levele, 30 arany, és minden csatlósod +2 TP';
      },
    },
    { when: () => true, lines: [['belyeg', 'Ha írni akarsz valakinek, írj ma! A posta lassú, az élet meg gyors.']] },
  ],

  moha: [
    ...envoy('forest', {
      lines: (state) => [
        ['moha', 'Itt semmi sem nő. Még a moha sem, pedig én csak tudom. De hoztam egy magot a zsebemben.'],
        hasFlag(state, 'memoryTaken')
          ? ['moha', 'Nálad van az Ősfa levele? Vigyázz rá! Lehet, hogy odabent ez az egyetlen élő dolog.']
          : hasFlag(state, 'memoryKept')
            ? ['moha', 'Az Ősfa azt üzeni, hogy őrzi a levelet. Ha Morvan egyszer látni akarja, tudja, hol keresse.']
            : ['moha', 'Az egész erdő a sündisznós történetet meséli. Ha elég hangosan suttognak, talán idáig elhallatszik.'],
        ['moha', 'Az ajtó is fából van, látod? Szegény. Megkérem szépen, hogy nyíljon ki.'],
      ],
      opened: [['moha', 'Azt mondta, régen tölgy volt, és Kerekesnek hívták. Mindenkinek van neve, csak meg kell kérdezni.']],
    }),
    {
      when: (state) => !stageOf(state, 'lostNames'),
      hasNews: true,
      lines: [
        ['moha', 'Csitt! Hallod? Régen itt minden fa mesélt. Most csak suttognak. Szavak nélkül.'],
        ['moha', 'Az árnyak megrágták a lombjukat, és az emlékeik szétszóródtak. Már a saját nevüket sem tudják.'],
        ['hero', 'Hogyan segíthetek?'],
        ['moha', 'Keresd meg az emlékeket! Sárgán fénylenek a földön. Figyelj jól arra, amit suttognak: abból tudjuk meg, melyik fa kicsoda.'],
      ],
      effect(state) {
        setStage(state, 'lostNames', 'memories');
        return 'Új küldetés: A fák elfelejtett nevei';
      },
    },
    { when: stage('lostNames', 'memories'), lines: [['moha', 'Az emlékek fényét a kis térképen is látod. Az erdő messzire fújta őket, de ki sosem.']] },
    { when: stage('lostNames', 'trees'), lines: [['moha', 'Hallgasd meg a fákat, mielőtt nevet adsz nekik! A küldetésnaplóba felírtam, mit suttogtak az emlékek.']] },
    { when: stage('lostNames', 'gnawers'), lines: [['moha', 'A nevük megvan, de a Lombrágók újra éhesek. Nyugaton tanyáznak. Vigyázz, sokan vannak!']] },
    { when: stage('lostNames', 'oldest'), lines: [['moha', 'Az Ősfa megszólalt! Húsz éve nem hallottam a hangját. Menj, téged hív!']] },
    { when: () => true, lines: [['moha', 'Ma reggel Huhogó elmesélte ugyanazt a viccet háromszor. Bagolyul. Életem legszebb reggele volt.']] },
  ],

  treeStorm: namelessTree('treeStorm', {
    clue: 'Éget valami a törzsemben. Egy régi, fényes fájdalom. Mégis minden tavasszal rügyet hozok, csak azért is.',
    thanks: 'Dacos! Hát persze! Belém csapott, és én másnapra kivirágoztam. Na, ki az erősebb, te villám?!',
    later: 'Fúj a szél? Fújjon! Dacos vagyok, én még az égnek is visszaszóltam.',
  }),
  treeOwls: namelessTree('treeOwls', {
    clue: 'Üresek az ágaim. Éjszakánként várok valakikre, de nem jut eszembe, kikre. Csak azt tudom, hogy hangosak voltak.',
    thanks: 'Huhogó! Hét fészek, hét család, és sosem hagytak aludni! ...Hallod? Az egyik épp most jött haza.',
    later: 'Hu-hú! Bocsánat. Megszokás.',
  }),
  treeYes: namelessTree('treeYes', {
    clue: 'Valaki egyszer sírt alattam, pedig nem volt szomorú. Miért sír valaki, ha nem szomorú?',
    thanks: 'Igenfa! Térdelt, dadogott, elejtette a gyűrűt. És a lány igent mondott, mielőtt megtalálták volna.',
    later: 'Ha kérdezni akarsz valakitől valami fontosat, hozd ide. Én már tudom, mi szokott lenni a válasz.',
  }),

  osfa: [
    {
      when: stage('lostNames', 'oldest'),
      hasNews: true,
      lines: [
        ['osfa', 'Nevet adtál a testvéreimnek. Most már én is emlékszem. Valakire, akit mindenki elfelejtett.'],
        ['osfa', 'Egy fiú jött ide a viharban. Elveszett a legelső csatlósa, egy sündisznó. Három napig kereste, sírva.'],
        ['osfa', 'Amikor megtalálta, úgy nevetett, hogy felébredtek a madarak. Morvannak hívták.'],
        ['hero', 'Az Árnyúr... sírt egy sündisznóért?'],
        ['osfa', 'Ez az utolsó levelem, amelyen ez az emlék él. Már ő maga sem őrzi. Mi legyen vele, csatlósmester?'],
      ],
      choices: [
        {
          text: 'Add nekem! Egyszer megmutatom neki.',
          lines: [
            ['osfa', 'Akkor én elfelejtem. Nem baj. Az emlék arra való, hogy odavigyék, ahol szükség van rá.'],
            ['osfa', '...Szép napunk van. Ismerjük egymást?'],
          ],
          effect: (state) => decideMemory(state, { flag: 'memoryTaken', item: 'hedgehogLeaf', text: 'Sündisznós levél' }),
        },
        {
          text: 'Őrizd tovább! Nálad van a legjobb helyen.',
          lines: [
            ['osfa', 'Őrzöm, amíg gyökerem van. Egy darab kérgemet viszont vidd magaddal. Aki emlékszik, azt nehezebb eltörni.'],
          ],
          effect: (state) => decideMemory(state, { flag: 'memoryKept', item: 'oldBark', text: 'Az Ősfa kérge' }),
        },
        {
          text: 'Meséld el az egész erdőnek!',
          lines: [
            ['osfa', 'Mindenkinek? ...Halljátok, fák! Volt egyszer egy fiú meg egy sündisznó...'],
            ['osfa', 'Nézd a csatlósaidat! Ők is közelebb húzódtak, hogy jobban hallják.'],
          ],
          effect: (state) => decideMemory(state, { flag: 'memoryShared', xp: 5, gold: 40, text: '40 arany' }),
        },
      ],
    },
    {
      when: (state) => hasFlag(state, 'memoryTaken'),
      lines: [['osfa', 'Szép napunk van. Ismerjük egymást? Nem? Különös. Pedig olyan jó, hogy itt vagy.']],
    },
    { when: (state) => hasFlag(state, 'memoryKept'), lines: [['osfa', 'Itt van a levél, a legbelső ágamon. Az eső sem éri. Néha megnézem, és nevetek én is.']] },
    { when: (state) => hasFlag(state, 'memoryShared'), lines: [['osfa', 'A mókusok már úgy mesélik, hogy a sündisznó medve volt. Így él tovább egy történet.']] },
    { when: () => true, lines: [['osfa', 'Hmmm... Ki jár itt? És... ki az, akihez jött?']] },
  ],

  pitypang: [
    {
      when: (state) => !stageOf(state, 'hideAndSeek'),
      hasNews: true,
      lines: [
        ['pitypang', 'Végre valaki, aki nem fa! A fák nagyon rosszul bújócskáznak. Mindig ugyanott vannak.'],
        ['pitypang', 'Játszol velem? Én bújok, te keresel! Az első súgás: ott leszek, ahol a nagyobbik tó megnézi magában az eget.'],
      ],
      effect(state) {
        setStage(state, 'hideAndSeek', 'lake');
        return 'Új küldetés: Bújócska\nA súgásokat a küldetésnaplóban is megtalálod.';
      },
    },
    {
      when: stage('hideAndSeek', 'lake'),
      lines: [
        ['pitypang', 'Hű, de gyors vagy! Csalsz? Biztos a baglyok árultak el.'],
        ['pitypang', 'Most jön a nehéz! Ott leszek, ahol a vándorok kilépnek a semmiből, csak egy kicsit arrébb. Hunyj!'],
      ],
      effect(state) {
        setStage(state, 'hideAndSeek', 'gate');
        return 'Pitypang újra elbújt!';
      },
    },
    {
      when: stage('hideAndSeek', 'gate'),
      lines: [
        ['pitypang', 'Jaj, megijesztettél! Azt hittem, egy vándor vagy. Mármint te az vagy, de én a másik félére gondoltam.'],
        ['pitypang', 'Utolsó kör! Ott leszek, ahol senki sem keresne: ahol az egész elkezdődött.'],
      ],
      effect(state) {
        setStage(state, 'hideAndSeek', 'start');
        return 'Pitypang utoljára bújt el!';
      },
    },
    {
      when: stage('hideAndSeek', 'start'),
      lines: [
        ['pitypang', 'Megtaláltál! Tudod, mióta az árnyak itt vannak, senki sem keresett meg. Már azt hittem, túl jól bújok.'],
        ['pitypang', 'Tessék, a kincseim! Ha megint szomorú az erdő, gyere, és hunyj egyet!'],
      ],
      effect(state) {
        setStage(state, 'hideAndSeek', 'done');
        reward(state, { xp: 2, gold: 45 });
        addPotion(state, 'healingTea');
        return 'Jutalom: 45 arany, egy Gyógytea, és minden csatlósod +2 TP';
      },
    },
    { when: () => true, lines: [['pitypang', 'Huszonkilenc, harminc! Aki bújt, aki nem... Jé, te nem is bújtál el!']] },
  ],

  marci: [
    {
      when: (state) => !stageOf(state, 'acornTrip'),
      hasNews: true,
      lines: [
        ['marci', 'Hahó! Itt lent! Makk Marci vagyok, és nagy bajban vagyok: nemsokára fa leszek.'],
        ['marci', 'A fák pedig nem utaznak. Soha! Előtte látni akarom a világot. A várat, a pusztát, a bányát!'],
        ['marci', 'Előreszaladok, te meg gyere utánam! Aztán mondd meg, hol eresszek gyökeret. Te sokat láttál, benned bízom.'],
      ],
      effect(state) {
        setStage(state, 'acornTrip', 'travel');
        return 'Új küldetés: Makk Marci világot lát';
      },
    },
    {
      when: () => true,
      hasNews: true,
      lines: (state) => [['marci', ACORN_PLACES[state.map].says]],
      choices: [
        {
          text: 'Igen, itt a helyed. Elültetlek.',
          lines: [
            ['marci', 'Jó. Akkor... most megállok. Furcsa. Nem is félek. Fogd a kalapomat, a fáknak nem kell!'],
          ],
          effect: plantAcorn,
        },
        { text: 'Nézzünk szét máshol is!', lines: [['marci', 'Hurrá! Versenyezzünk! Ha elfogadsz egy tanácsot: guruló alakban gyorsabb.']] },
      ],
    },
  ],

  marciTree: [
    {
      when: () => true,
      lines: (state) => [
        [
          'marciTree',
          {
            castle: 'Nézd, már két levelem van! Orsó minden reggel megöntöz. És mesél is. Nagyon hosszan.',
            orc: 'Én vagyok a puszta legmagasabb fája! És a legalacsonyabb is. Bogra unokája árnyékot kért, dolgozom rajta.',
            dwarf: 'A törpök lámpást tettek mellém, hogy ne fázzak. Azt hiszem, én vagyok az első fa, akinek kórusa van.',
          }[state.map],
        ],
      ],
    },
  ],

  rege: [
    ...envoy('night', {
      lines: (state) => [
        ['rege', 'Érzed a ködöt? Itt sűrűbb, mint nálunk. Húsz év el nem mondott búcsúja.'],
        hasFlag(state, 'mistKept')
          ? ['rege', 'Nálad van az a marék köd. Odabent valaki tornyot épített ilyenből. Ne feledd, hogyan kezdte!']
          : hasFlag(state, 'mistForgiven')
            ? ['rege', 'Te bocsánatot kértél, és kiderült, hogy nem is kellett volna. Ő sosem merte megkérdezni.']
            : ['rege', 'Te el tudtál búcsúzni. Ő nem. Ennyi köztetek a különbség. Nem több.'],
        ['rege', 'Ez az utolsó ajtó. Mögötte már az őrei állnak. Készülj fel, mielőtt továbbmész!'],
      ],
      opened: [['rege', 'Hagyok itt egy lámpást. Hogy visszatalálj. És hogy ő is, ha akar.']],
    }),
    {
      when: (state) => !stageOf(state, 'mistDead'),
      hasNews: true,
      lines: [
        ['rege', 'Lassan lépj, idegen! A ködben mindenki azt látja, akit elveszített.'],
        ['rege', 'Először örültünk neki. Aztán a népem fele kiment a ködbe a halottaihoz, és nem jött haza vacsorázni. Se másnap.'],
        ['hero', 'Hogyan hozhatjuk vissza őket?'],
        ['rege', 'A három régi lámpás hazavezetné őket. De csak holdláng gyújtja meg, és az hamar kialszik. Szaladj vele a tűztől!'],
      ],
      effect(state) {
        setStage(state, 'mistDead', 'lanterns');
        return 'Új küldetés: A köd lakói';
      },
    },
    {
      when: stage('mistDead', 'lanterns'),
      lines: [['rege', 'Vedd a lángot a holdtűzből, itt a szigeten, és fuss! Egy lámpás északon, egy keleten, egy nyugaton vár. Minden lámpás új erőt ad a lángnak.']],
    },
    { when: stage('mistDead', 'walkers'), lines: [['rege', 'Hazafelé tartanak! De a Ködjárók is meglátták a fényt. A délnyugati szigetről jönnek. Állítsd meg őket!']] },
    { when: stage('mistDead', 'shade'), lines: [['rege', 'Oszlik a köd. Az északi szigeten áll valaki. Nem a miénk. Téged vár.']] },
    {
      when: (state) => state.dead.some((id) => !hasFlag(state, `farewell:${id}`)),
      lines: [['rege', 'Valaki megint vár rád az északi szigeten. Ne félj tőle! Csak el akar köszönni.']],
    },
    { when: () => true, lines: [['rege', 'Tegnap este mindenki hazajött vacsorára. Tettünk egy üres tányért is az asztalra. Nem szomorúságból. Csak hogy tudják: hiányoznak.']] },
  ],

  mistShade: [
    { when: stage('mistDead', 'shade'), hasNews: true, lines: shadeLines, choices: shadeChoices },
    {
      when: () => true,
      hasNews: true,
      lines(state) {
        const id = waitingShade(state);
        if (id === 'tusi') return [...shadeLines(state), ['hero', 'Ha látom, átadom neki, hogy vársz.'], ['tusi', 'Köszönöm. És mondd neki, hogy nem haragszom.']];
        const speaker = fallenSpeaker(id);
        return [
          ['hero', `${creatures[id].name}...`],
          [speaker, farewells[id]],
          ['hero', 'Köszönöm, hogy mellettem voltál. Nem felejtelek el.'],
          [speaker, 'Akkor nincs mitől félnem. Jó utat, mester!'],
        ];
      },
      effect(state) {
        const id = waitingShade(state);
        addFlag(state, `farewell:${id}`);
        return id === 'tusi' ? 'Tüsi üzenetét elviszed Morvannak.' : `Elbúcsúztál tőle: ${creatures[id].name}.`;
      },
    },
  ],

  fako: [
    {
      when: (state) => !stageOf(state, 'ferryRiddles'),
      hasNews: true,
      lines: [
        ['fako', 'Fakó vagyok, a révész. Egy ideje nincs utasom, hála neked és a hidaknak. Unatkozom.'],
        ['fako', 'Van három rejtvényem. Aki mindet megfejti, az tőlem kap valamit, amit pénzért nem adok. Állod?'],
      ],
      effect(state) {
        setStage(state, 'ferryRiddles', 'first');
        return 'Új küldetés: A révész rejtvényei\nBeszélj újra Fakóval az első rejtvényért!';
      },
    },
    riddle('first'),
    riddle('second'),
    riddle('third'),
    { when: () => true, lines: [['fako', 'Kitaláltam egy negyediket is, de arra én sem tudom a választ. Pont ezért jó.']] },
  ],

  konder: [
    {
      when: (state) => !stageOf(state, 'dreamSoup'),
      hasNews: true,
      lines: [
        ['konder', 'Pszt! Halkan! Végre elaludt a szomszéd. Kondér vagyok, álomlevest főzök azoknak, akik félnek elaludni.'],
        ['konder', 'Három gomba kell bele. De jól figyelj: csak az jó, amelyik horkol! Az éneklőstől mindenki táncolna reggelig.'],
      ],
      effect(state) {
        setStage(state, 'dreamSoup', 'gather');
        return 'Új küldetés: Álomleves';
      },
    },
    { when: stage('dreamSoup', 'gather'), lines: [['konder', 'Hajolj közel a gombához, mielőtt letéped! Ha horkol, jöhet. Ha énekel vagy téged bámul, hagyd ott!']] },
    {
      when: stage('dreamSoup', 'soup'),
      hasNews: true,
      lines: (state) =>
        hasBadMushroom(state)
          ? [
              ['konder', 'Három horkoló... és ez itt mi? Ez énekel! Vagy bámul! Kóstoltad már a táncoló levest?'],
              ['konder', 'Na mindegy. Kiveszem belőle. Aki ma éjjel nem alszik, az legalább jól szórakozik.'],
            ]
          : [
              ['konder', 'Horr... pfű... Tökéletes! Mind a három mélyen alszik. Ilyen finom álomleves még sosem volt!'],
              ['konder', 'Tessék, neked is teszek félre a ködből, amiben főztem. Két üveggel, mert ügyes voltál.'],
            ],
      effect(state) {
        setStage(state, 'dreamSoup', 'done');
        reward(state, { xp: 1, gold: 45 });
        if (hasBadMushroom(state)) return 'Jutalom: 45 arany, és minden csatlósod +1 TP';
        addPotion(state, 'mistBrew');
        addPotion(state, 'mistBrew');
        return 'Jutalom: 45 arany, 2 Ködital, és minden csatlósod +1 TP';
      },
    },
    { when: () => true, lines: [['konder', 'Horr... pfű... Mi? Nem aludtam! Csak kóstoltam.']] },
  ],

  mirrorVoice: [
    {
      when: () => true,
      lines: [
        ['mirrorVoice', 'Nézz meg minket! Mi te vagyunk. Ugyanazok a karok, ugyanazok a kardok. Csak minket nem lehet elveszíteni.'],
        ['hero', 'És egymást ismeritek?'],
        ['mirrorVoice', '...Minek ismernénk egymást?'],
        ['hero', 'Akkor nem mi vagytok.'],
      ],
    },
  ],

  csimbok: [
    {
      when: (state) => !stageOf(state, 'toySoldiers'),
      hasNews: true,
      lines: [
        ['csimbok', 'Pszt! Te igazi csatlósmester vagy? Nekem is vannak csatlósaim! Vagyis voltak.'],
        ['csimbok', 'Három fakatona: az Íjász, a Dobos meg a Lovag. Elestek a nagy csatában, valahol a pusztán.'],
        ['csimbok', 'Egy jó mester nem hagyja ott a társait. De nekem este hatra haza kell érnem. Megkeresed őket?'],
      ],
      effect(state) {
        setStage(state, 'toySoldiers', 'search');
        return 'Új küldetés: Csimbók fakatonái';
      },
    },
    { when: stage('toySoldiers', 'search'), lines: [['csimbok', 'Megvannak már? A Dobos biztosan fél egyedül. Mármint ő fél, nem én.']] },
    {
      when: stage('toySoldiers', 'reward'),
      hasNews: true,
      lines: [
        ['csimbok', 'Mind a hárman! Sorakozó! Íjász, Dobos, Lovag... senki sem maradt ott!'],
        ['csimbok', 'Tessék, neked adom a Szerencsefakót. Az én lovam volt, de neked több társad van, akire vigyáznod kell.'],
      ],
      effect(state) {
        setStage(state, 'toySoldiers', 'done');
        reward(state, { item: 'luckyHorse', xp: 1, gold: 20 });
        return 'Jutalom: Szerencsefakó, 20 arany, és minden csatlósod +1 TP';
      },
    },
    { when: () => true, lines: [['csimbok', 'Ha nagy leszek, én is csatlósmester leszek. Vagy szakács. Urgnak kellene egy.']] },
  ],
};

// Mit mond most ez a szereplő?
export function dialogueOf(state, characterId) {
  const dialogue = dialogues[characterId].find(({ when }) => when(state));
  const { lines, choices } = dialogue;
  const resolve = (value) => (typeof value === 'function' ? value(state) : value);
  return { ...dialogue, lines: resolve(lines), choices: resolve(choices) };
}
