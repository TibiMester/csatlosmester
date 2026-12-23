import { creatures } from '../creatures.js';
import { addPotion } from '../potions.js';
import { addFlag, hasFlag, reward, setStage, stageOf, updateStory } from '../quests.js';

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
    { when: () => true, lines: [['vida', 'Jó vadászatot! És ha eltévednél: a kastély kapuja északon van, a sült szalonnám délen.']] },
  ],

  borbala: [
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
    { when: stage('walledIn', 'listen'), lines: [['borbala', 'Északon, keleten és délen vékony a kő. Sárga fényt látsz majd a padlón.']] },
    {
      when: stage('walledIn', 'horrors'),
      lines: [['borbala', 'Kopogtak? Hát élnek... De a kopogás a Tárnarémeket is odavonzza. Amíg azok élnek, falat bontani öngyilkosság.']],
    },
    {
      when: (state) => ['choice', 'letter'].includes(stageOf(state, 'walledIn')),
      lines: [['borbala', 'Ha kinyitod a falat, kétszáz életet teszel kockára hétért. Ha nem nyitod ki... akkor te is tudni fogod, milyen így aludni.']],
    },
    { when: stage('walledIn', 'breach'), lines: [['borbala', 'Leomlott a fal! Minden csákányt a délnyugati terembe! Menj, én is hozom a lámpákat!']] },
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
    { when: stage('walledIn', 'breach'), lines: [['kopogi', 'Siess a délnyugati terembe! Samu ott van!']] },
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
            return 'Vidd el Samu üzenetét Kopoginak, a nyugati terembe!';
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
        ['parazs', 'Üllőke a nagyanyám, a páncélműves, a nyugati teremben. Hazakísérsz? Árnyak közelébe viszont nem megyek!'],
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
