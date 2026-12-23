import castle from './castle.json' with { type: 'json' };
import dwarf from './dwarf.json' with { type: 'json' };
import forest from './forest.json' with { type: 'json' };
import night from './night.json' with { type: 'json' };
import orc from './orc.json' with { type: 'json' };
import shadow from './shadow.json' with { type: 'json' };
import valley from './valley.json' with { type: 'json' };

// A térképek a Tiled programmal szerkeszthetők (src/maps/*.json).
// Objektumok a térképen (a típusuk szerint):
//   start: itt kezd a hős. enemy: ellenséges csapat, a neve az enemies.js-ből.
//   portal: átjáró. to: melyik térképre visz, target: ott melyik átjáróhoz,
//   kind: portal, tunnel vagy gate, hidden: nem látszik a kis térképen.
//   chest: láda, a neve a benne lévő tárgy az items.js-ből, vagy gold: ennyi
//   arany van benne.
//   npc: szereplő, a neve a story/characters.js-ből. hidden: nem látszik a kis
//   térképen, mert elbújt. mist: csak akkor látszik, ha van kitől búcsúzni.
//   pickup: felvehető küldetéstárgy, title a felirata.
//   spot: elérendő hely, text jelenik meg, amikor a hős odaér. withCompanion:
//   a kísért szereplőnek is oda kell érnie. flame: itt lehet holdlángot venni.
//   needsFlame: lámpás, csak holdlánggal gyújtható meg.
//   quest és stage: ha van, csak a küldetés ezen szakaszaiban látszik.
//   flag: csak akkor látszik, ha ez a döntés vagy esemény megtörtént. Ha
//   felkiáltójellel kezdődik, akkor pont fordítva.
//   wall: a befalazott járat téglafala, amíg áll.
//   sealed: zárt kapu, a text felirattal.
//   door: ajtó, width mező széles. Kinyílik, ha megvan az opens jelző, vagy ha a
//   group csapat elesett. race: melyik nép színében ragyog.
export const START_MAP = 'castle';

export const maps = {
  castle: readMap(castle),
  valley: readMap(valley),
  orc: readMap(orc),
  dwarf: readMap(dwarf),
  forest: readMap(forest),
  night: readMap(night),
  shadow: readMap(shadow),
};

function readMap({ width, height, tileheight, layers, properties }) {
  const { data } = layers.find(({ type }) => type === 'tilelayer');
  const { objects } = layers.find(({ type }) => type === 'objectgroup');
  // A Tiled az izometrikus térképen mindkét irányban a csempe magasságával mér.
  const places = objects.map((object) => ({
    type: object.type,
    name: object.name,
    col: object.x / tileheight,
    row: object.y / tileheight,
    ...readProperties(object.properties),
  }));
  const ofType = (type) => places.filter((place) => place.type === type);
  return {
    ...readProperties(properties), // name, background, wild (hány csatlós vár itt), race (melyik nép földje)
    tiles: Array.from({ length: height }, (_, row) => data.slice(row * width, (row + 1) * width)), // tiles[sor][oszlop]
    start: ofType('start')[0],
    portals: ofType('portal'),
    enemies: ofType('enemy'),
    chests: ofType('chest'),
    npcs: ofType('npc'),
    pickups: ofType('pickup'),
    spots: ofType('spot'),
    walls: ofType('wall'),
    sealed: ofType('sealed'),
    doors: ofType('door'),
  };
}

function readProperties(properties = []) {
  return Object.fromEntries(properties.map(({ name, value }) => [name, value]));
}
