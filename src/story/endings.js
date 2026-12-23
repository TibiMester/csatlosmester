import { creatures } from '../creatures.js';
import { hasFlag, stageOf } from '../quests.js';
import * as pictures from './pictures.js';

const NAMES_ON_PAGE = 8; // ennyi név fér el egy lapon

// A zárójelenet lapjai a játékos döntései szerint: { picture, text }.
export function endingPages(state) {
  const isRedeemed = hasFlag(state, 'endingRedeem');
  return [
    ...(isRedeemed ? redeemPages : defeatPages),
    ...fallenPages(state),
    ...peoplePages(state),
    ...acornPages(state),
    {
      picture: pictures.dawn,
      text: isRedeemed
        ? 'A két fél kő újra összeért. A Hajnalkő fénye halványabb, mint régen, de most már többen vigyáznak rá.'
        : 'A Hajnalkőből egyetlen szilánk maradt. Kiderült, hogy egy is elég, ha négy nép vigyáz rá.',
    },
    {
      picture: pictures.morningHill,
      text: 'Te pedig? Már nem az utolsó csatlósmester vagy, hanem az első. A társaid várnak. Merre menjetek tovább?',
    },
  ];
}

export const hasEnding = (state) => stageOf(state, 'shadowKeep') === 'done';

const defeatPages = [
  { picture: pictures.stoneBreaks, text: 'A fekete kő széttört. Az árnyak egy pillanatra megálltak, mintha eszükbe jutott volna valami. Aztán elvitte őket a szél.' },
  { picture: pictures.emptyThrone, text: 'Morvan is velük ment. A legvégén nem Árnyúr volt, csak egy fáradt ember, aki végre aludni tért.' },
];

const redeemPages = [
  { picture: pictures.stoneBreaks, text: 'Morvan kinyitotta a markát, és letette a fekete követ. Az árnyak felsóhajtottak, és elengedte őket. Mindet. Név szerint.' },
  { picture: pictures.reunion, text: 'Másnap éjjel kiment a Holdláp ködébe. Ott várta egy sündisznó. Reggelig ültek egymás mellett, aztán elbúcsúztak.' },
];

function fallenPages({ dead }) {
  if (dead.length === 0) {
    return [{ picture: pictures.memorial, text: 'Orsó emlékfalán egyetlen új név sincs. Mindenkit hazahoztál. Ezt még Morvan sem mondhatta el magáról.' }];
  }
  const names = dead.map((id) => creatures[id].name);
  const pages = [];
  for (let i = 0; i < names.length; i += NAMES_ON_PAGE) {
    const list = names.slice(i, i + NAMES_ON_PAGE).join(', ');
    pages.push({ picture: pictures.memorial, text: `${i === 0 ? 'Nem mindenki ért haza. A nevük ott van Orsó falán' : 'És ők is ott vannak'}: ${list}.` });
  }
  pages.at(-1).text += ' Nem felejtjük el őket.';
  return pages;
}

function peoplePages(state) {
  const has = (flag) => hasFlag(state, flag);
  const page = (people, text) => ({ picture: (scene, layer) => pictures.village(scene, layer, people), text });
  return [
    page('orc', has('drumShared')
      ? 'A Vérpusztán két törzs veri ugyanazt a dobot. Nem szépen, de nagyon hangosan. Urg levese lett az ünnepi étel.'
      : 'A Vérpusztán a két törzs felváltva őrzi a Nagy Dobot. Veszekednek, hogy kié a hétfő. De már csak ezen.'),
    page('dwarf', has('wallClosed')
      ? 'Mélykőben kibontották a falat. Hét üres lámpást találtak, szépen sorba állítva. Azóta minden műszak előtt felolvassák a hét nevet.'
      : 'Mélykőben újra énekelnek munka közben. A leomlott fal köveiből hosszú asztal lett. Hét helyen mindig ülnek.'),
    page('forest', has('memoryTaken')
      ? 'A Suttogó-erdőben az Ősfa már nem emlékszik a sündisznóra. De ha arra jársz a levéllel, mindig azt mondja: „Téged ismerlek!”'
      : has('memoryKept')
        ? 'A Suttogó-erdőben az Ősfa minden tavasszal elmeséli a sündisznó történetét. A levél még mindig zöld.'
        : 'A Suttogó-erdőben a sündisznó a mesékben már sárkány. Az Ősfa nem javítja ki. Csak mosolyog.'),
    page('night', has('mistKept')
      ? 'A Holdlápon esténként ég a három lámpás. A marék köd még nálad van, és ilyenkor felfénylik. Egyszer majd elengeded. Senki sem siettet.'
      : 'A Holdlápon minden este ég a három lámpás. Aki elveszett, hazatalál. Aki elment, annak integetnek.'),
  ];
}

function acornPages(state) {
  const place = { acornCastle: 'a Hajnalvár udvarán', acornOrc: 'a Vérpuszta közepén', acornDwarf: 'Mélykő mélyén' };
  const flag = Object.keys(place).find((name) => hasFlag(state, name));
  if (!flag) return [];
  return [{ picture: pictures.littleOak, text: `Marci pedig megnőtt ${place[flag]}. Már madárfészek is van rajta. Állítólag folyton utazásokról mesél nekik.` }];
}
