import { creatures } from '../creatures.js';
import { REDEEM_GOAL, addFlag, memoriesOf, setStage, stageOf } from '../quests.js';
import { fallenSpeaker } from './characters.js';

// A trónterem párbeszédei: Morvan ajánlata, a végső döntés, és Morvan, ha
// megváltották. A felépítésük olyan, mint a dialogues.js-ben.

const stage = (name) => (state) => stageOf(state, 'shadowKeep') === name;

// Kit adna vissza Morvan? A legutóbb elesettet, vagy ha senki sem halt meg, egy
// élő csatlóst tenne árnnyá.
const offeredId = (state) => state.dead.at(-1) ?? state.team[0];
const nameOf = (id) => creatures[id].name;

function startFinalBattle(state) {
  setStage(state, 'shadowKeep', 'final');
  return 'Morvan felállt a trónról. Győzd le az Árnyurat!';
}

function offerLines(state) {
  const lost = state.dead.at(-1);
  return [
    ['morvanLord', 'Kopogtál. Húsz éve nem kopogott senki.'],
    ['morvanLord', 'Csatlósmester vagy. Tudom, milyen az. Megjegyzed, melyikük horkol, és melyikük fél a sötétben. Aztán elesnek.'],
    [
      'morvanLord',
      lost
        ? `Visszaadhatom neked. ${nameOf(lost)}... Nem kell többé hiányoznia. Nem félne, és nem halna meg újra soha.`
        : 'Te még senkit sem veszítettél el. De fogsz. Én megóvhatom őket: nem félnének többé, és nem halnának meg soha.',
    ],
    ['morvanLord', 'Csak a szilánkot kérem érte. Mit mondasz, mester?'],
  ];
}

function acceptedLines(state) {
  const id = offeredId(state);
  if (!id) return [['morvanLord', 'Bölcs döntés. De hol vannak a társaid? ...Egyedül jöttél. Akár én.']];
  const speaker = fallenSpeaker(id);
  return [
    ['morvanLord', 'Bölcs döntés. Nézd, már itt is van.'],
    ['hero', `${nameOf(id)}! Én vagyok az! Megismersz?`],
    [speaker, '...Parancsolj.'],
  ];
}

// Mivel emlékezteti a hős Morvant arra, aki volt?
const MEMORY_LINES = {
  hedgehog: ['hero', 'Három napig kerestél egy sündisznót az esőben. Amikor megtaláltad, úgy nevettél, hogy felébredtek a madarak.'],
  tusi: ['hero', 'Tüsi üzeni, hogy nem haragszik. Azt mondta, aki egyszer három napig kereste, arra érdemes várni.'],
  letter: ['hero', '„Ha rossz ember lett belőlem, juttasd eszembe a nevüket.” Ezt te írtad. Harminchárman voltak.'],
  farewell: ['hero', 'Én is álltam a ködben. El lehet búcsúzni, Morvan. Fáj, de utána könnyebb.'],
};

const redeemLines = (state) => [
  ...memoriesOf(state).map((memory) => MEMORY_LINES[memory]),
  ['morvanMan', '...Tüsi. A sálban aludt. És Pele horkolt. És Barka félt a sötétben. Hogy felejthettem el a nevüket?'],
  ['morvanMan', 'Ha leteszem a követ, mindegyikük hiányozni fog. Egyszerre mind a harminchárom.'],
  ['hero', 'Igen. De most nem leszel egyedül.'],
];

// Mi segíthet még, ha kevés az emlék?
function missingHint(state) {
  const known = memoriesOf(state);
  const hints = [
    !known.includes('letter') && 'Bélyeg, a mélykői postás régi leveleket őriz.',
    !known.includes('tusi') && 'A Holdláp ködében egy sündisznó vár, ha már minden halottadtól elbúcsúztál.',
  ].filter(Boolean);
  return `Még ${REDEEM_GOAL - known.length} emlék kell Morvanról.\n${hints.join('\n')}`;
}

function finish(state, flag) {
  addFlag(state, flag);
  setStage(state, 'shadowKeep', 'done');
  return 'Vége a hosszú éjszakának. Orsó vár a Hajnalvárban.';
}

function decisionChoices(state) {
  const canRedeem = memoriesOf(state).length >= REDEEM_GOAL;
  return [
    {
      text: 'Összetöröm a fekete követ.',
      lines: [
        ['morvanMan', 'Köszönöm. Húsz éve várok valakire, akinek van hozzá ereje.'],
        ['morvanMan', 'Vigyázz a tieidre! És ha elesik valamelyik... sírj érte. Én ezt rontottam el.'],
      ],
      effect: (now) => finish(now, 'endingDefeat'),
    },
    canRedeem
      ? { text: 'Emlékezz, ki voltál!', lines: redeemLines(state), effect: (now) => finish(now, 'endingRedeem') }
      : {
          text: 'Emlékezz, ki voltál!',
          lines: [
            ['morvanMan', 'Ki voltam? ...Nem. Csak sötét van ott. Talán ha volna valamid, ami arra az emberre emlékeztet...'],
            ['morvanMan', 'Menj, ha keresni akarsz valamit. Nem futok el. Nincs hová.'],
          ],
          effect: missingHint,
        },
    { text: 'Még gondolkodom.', lines: [['morvanMan', 'Van időd. Nekem húsz évem volt, és rosszul döntöttem.']] },
  ];
}

export const throneDialogues = {
  morvanLord: [
    {
      when: stage('price'),
      hasNews: true,
      lines(state) {
        const id = offeredId(state);
        return [
          ['hero', id ? `Ez nem ${nameOf(id)}. Nem emlékszik rám. Nem emlékszik semmire.` : 'Itt senki sem emlékszik senkire.'],
          ['morvanLord', 'Épp ez a lényeg. Aki nem emlékszik, annak semmi sem fáj.'],
          ['hero', 'Annak semmi sem számít.'],
        ];
      },
      choices: [
        {
          text: 'Visszavonom. Engedd el!',
          lines: [['morvanLord', 'Elengedni? Azt a szót én már elfelejtettem. Akkor elveszem a szilánkot!']],
          effect: startFinalBattle,
        },
        { text: 'Hadd nézzem még egy kicsit...', lines: [['morvanLord', 'Nézd csak. Én húsz éve nézem az enyéimet. Egyik sem néz vissza.']] },
      ],
    },
    {
      when: () => true,
      hasNews: true,
      lines: offerLines,
      choices: (state) => [
        {
          text: 'Nem. A társaim nem árnyak.',
          lines: [
            ['morvanLord', 'Félnek. Meghalnak. És te mégis ezt választod nekik?'],
            ['hero', 'Ők választották, nem én. Ezért erősebbek nálad.'],
            ['morvanLord', 'Akkor lássuk!'],
          ],
          effect: startFinalBattle,
        },
        {
          text: 'Elfogadom.',
          lines: acceptedLines(state),
          effect(now) {
            setStage(now, 'shadowKeep', 'price');
            return 'Valami nagyon nincs rendben. Beszélj újra Morvannal!';
          },
        },
        {
          text: 'Mi történt veled, Morvan?',
          lines: [
            ['morvanLord', 'Harminchárman voltak. Egyetlen reggel elveszítettem mindet. Kiáltottam a nevüket, és senki sem felelt.'],
            ['morvanLord', 'Akkor megfogadtam, hogy több név nem kell. Az árnyaimnak nincs nevük. Látod, milyen csend van?'],
          ],
        },
      ],
    },
  ],

  morvanMan: [
    {
      when: stage('decision'),
      hasNews: true,
      lines: (state) => [
        ['morvanMan', 'Hát vége. Milyen furcsa... Húsz éve először fáj valami.'],
        ['morvanMan', 'A fekete kő itt van a mellkasomon. Törd össze, és az árnyaknak vége. Velem együtt.'],
        ['morvanMan', memoriesOf(state).length >= REDEEM_GOAL ? 'Miért nézel így rám? Mintha ismernél. Mintha tudnál rólam valamit, amit én már nem.' : 'Mire vársz? Más úgysem maradt belőlem.'],
      ],
      choices: decisionChoices,
    },
    {
      when: () => true,
      lines: [
        ['morvanMan', 'Harminchárom név a falon. Minden reggel elolvasom őket. A tizediknél mindig sírok, a huszadiknál már nevetek is.'],
        ['morvanMan', 'Tüsi tegnap a sálamban aludt. Vagy csak álmodtam. Reggel mindenesetre volt benne egy tüske.'],
      ],
    },
  ],
};
