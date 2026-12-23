// Átváltás a térkép mezői (col, row) és a képernyő pontjai (x, y) között.
// Egy mező a képernyőn 64 széles és 32 magas rombusz.
export const TILE_W = 64;
export const TILE_H = 32;

export function gridToScreen(col, row) {
  return { x: ((col - row) * TILE_W) / 2, y: ((col + row) * TILE_H) / 2 };
}

export function screenToGrid(x, y) {
  return { col: x / TILE_W + y / TILE_H, row: y / TILE_H - x / TILE_W };
}
