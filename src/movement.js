import { screenToGrid } from './iso.js';
import { TILE } from './maps/startMap.js';

// Ekkora helyet foglal a hős a talajon (egy mező = 1).
const HERO_RADIUS = 0.22;

// Csak fűre lehet lépni. A térkép széle is akadály.
export function isWalkable(tiles, col, row) {
  return tiles[Math.floor(row)]?.[Math.floor(col)] === TILE.GRASS;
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
