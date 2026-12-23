import { creatures } from '../creatures.js';
import { addFlag, hasFlag, reward, setStage, stageOf } from '../quests.js';

// A párbeszédek. Szereplőnként egy lista: mindig az első érvényes (when)
// beszélgetés jön, ezért a legáltalánosabb van a végén.
//   lines: ki mit mond, [szereplő, szöveg] párok vagy függvény, ami ilyet ad.
//   choices: a végén választható válaszok: { text, lines, effect }.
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

export const dialogues = {
  orso: [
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
        ['orso', 'Egy fény már ég. A többi nép földjét is bejárhatod, de nekik még idő kell, hogy szóba álljanak veled.'],
      ],
      effect: (state) => addFlag(state, 'orsoOrc'),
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
    { when: stage('warDrum', 'clans'), lines: [['bogra', 'Beszélj Urggal, ha annyira akarsz. Keletre van a tábora. De ne fogadj el tőle levest!']] },
    { when: stage('warDrum', 'thieves'), lines: [['bogra', 'Északon farkasok üvöltenek, pedig ott nem élnek farkasok. Ha ott a dob, hozd vissza!']] },
    { when: stage('warDrum', 'ritual'), lines: [['bogra', 'A dobkörnél vannak, a puszta közepén! Siess!']] },
    { when: () => true, lines: [['bogra', 'Hallod? Két törzs, egy ütem. Az unokám szerint Urg egész jól dobol. Én ezt nem mondtam.']] },
  ],

  urg: [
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
        ['urg', 'A nyomokat is megtaláltam: négy mancs, mély karmok, észak felé. Bizonyára farkasokat tartanak.'],
        ['hero', 'Vagy árnyfarkasokat. Azok nem az orkoknak dolgoznak.'],
      ],
      effect: (state) => hearClan(state, 'urgHeard'),
    },
    { when: stage('warDrum', 'clans'), lines: [['urg', 'Bogra nyugaton táborozik. Ha kiabál, az azt jelenti, hogy kedvel. Ha nem kiabál, fuss.']] },
    { when: stage('warDrum', 'thieves'), lines: [['urg', 'Észak felé, a sziklák mögött. Vigyél elég társat, és mindet hozd is vissza.']] },
    { when: stage('warDrum', 'ritual'), lines: [['urg', 'Az árnyak a dobkörnél gyűlnek, középen. Most dől el, mit ér a szavad.']] },
    { when: () => true, lines: [['urg', 'Bogra tegnap megkóstolta a levesemet. Azóta nem láttuk. Biztosan ízlett neki.']] },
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
  const { lines } = dialogue;
  return { ...dialogue, lines: typeof lines === 'function' ? lines(state) : lines };
}
