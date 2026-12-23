# Csatlósmester

## A játék
- Webes, telefonról is játszható fantasy RPG, elsősorban érintéses vezérlésre tervezve.
- A hős egy izometrikus 2D, pixel art kalandtérképen szabadon mozog (mint a King's Bounty: Legend), ott toboroz fantasy lény csatlósokat, küldetéseket teljesít.
- A csaták automatikusak, mint a Teamfight Tactics: a játékos a csata előtt elhelyezi a lényeit, aztán a harc magától lefut.
- Lényszerepek: tank, közelharcos, távolsági, támogató, orgyilkos.
- A fő játékmód a történet mód, később jön egy roguelike mellékmód.
- A térképek a Tiled programmal készülnek.
- A játék GitHub Pagesen lesz közzétéve, a tároló nyilvános.

## Munkaszabályok
- Mindig magyarul kommunikálj.
- A felhasználó kezdő a programozásban: egyszerűen magyarázd el, mit csinálsz.
- Kis lépésekben haladjunk: egy kérés, egy funkció. Nagyobb feladat előtt mondd el a tervedet, és várd meg, hogy a felhasználó jóváhagyja.
- Minden működő lépés után javasold a Git-mentést.
- Előbb működjön, aztán legyen szép: grafika helyett egyszerű formákat használunk, amíg a felhasználó nem kéri másképp.
- A játék mentését verziószámmal kezeld. Ha egy változtatás érinti a mentett adatokat, növeld a verziószámot, írj átalakítást a régi mentésekhez, és teszteld egy régi mentéssel.
- Soha ne kerüljön jelszó, API-kulcs vagy más titkos adat a tárolóba.

## Technika
- JavaScript, Phaser 4, Vite. (A Phaser 3-as példák nem mindig működnek változtatás nélkül.)
- `npm run dev`: fejlesztői szerver, a helyi hálózaton is elérhető. A felhasználó PowerShelljében az `npm` le van tiltva, neki `npm.cmd run dev` formában írd.
- `npm run build`: közzétehető változat a `dist/` mappába.
- `npm run preview`: az elkészült build kipróbálása.
- `src/main.js`: a játék indítása és beállításai. `src/scenes/MapScene.js`: a kalandtérkép.
- `src/maps/`: térképadatok. `src/iso.js`: átváltás mező és képernyőpont között. `src/movement.js`: mozgás és ütközés (Phaser nélkül is tesztelhető). `src/ui/Joystick.js`: érintéses irányítás.
- Irányítás: gépen WASD vagy nyilak, telefonon joystick, amely ott jelenik meg, ahol az ujj a képernyőhöz ér.
- A `vite.config.js` `base: './'` beállítása a GitHub Pages miatt kell. A betöltött fájlok útvonala ezért legyen relatív, ne `/`-rel kezdődjön.
