import { screenToGrid } from './iso.js';
import { TILES } from './maps/tiles.js';

// Ekkora helyet foglal a hős a talajon (egy mező = 1).
const HERO_RADIUS = 0.22;

// Hogy mire lehet lépni, azt a tiles.js mondja meg. A térkép széle is akadály.
export function isWalkable(tiles, col, row) {
  return Boolean(TILES[tiles[Math.floor(row)]?.[Math.floor(col)]]?.walkable);
}

// Elfér-e itt a hős?
export function canStand(tiles, col, row) {
  const r = HERO_RADIUS;
  return (
    isWalkable(tiles, col - r, row - r) &&
    isWalkable(tiles, col + r, row - r) &&
    isWalkable(tiles, col - r, row + r) &&
    isWalkable(tiles, col + r, row + r)
  );
}

// Elmozdítja a hőst dx, dy képernyőpontnyival, és visszaadja az új helyét.
// A két tengelyt külön próbálja: ha az egyik irány zárva van, a másikban
// még mozoghat, ezért csúszik végig az akadály szélén.
export function moveHero(tiles, pos, dx, dy) {
  const step = screenToGrid(dx, dy);
  let { col, row } = pos;
  if (canStand(tiles, col + step.col, row)) col += step.col;
  if (canStand(tiles, col, row + step.row)) row += step.row;
  return { col, row };
}
