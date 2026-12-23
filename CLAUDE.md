# Csatlósmester

## A játék
- Webes, telefonról is játszható fantasy RPG, elsősorban érintéses vezérlésre tervezve.
- A hős egy izometrikus 2D, pixel art kalandtérképen szabadon mozog (mint a King's Bounty: Legend), ott toboroz fantasy lény csatlósokat, küldetéseket teljesít.
- A csaták automatikusak, mint a Teamfight Tactics: a játékos a csata előtt elhelyezi a lényeit, aztán a harc magától lefut.
- Lényszerepek: tank, közelharcos, távolsági, támogató, orgyilkos.
- A fő játékmód a történet mód, később jön egy roguelike mellékmód.
- A térképek a Tiled programmal készülnek.
- A játék GitHub Pagesen lesz közzétéve, a tároló nyilvános.

## A történet
- Négy nép (ork, törp, erdei nép, éjnép) élt békében a Völgyben. A békét a Hajnalkő őrizte, amely a bizalmukból kapta a fényét. A bizalmat a csatlósmesterek tartották életben.
- Morvan, a legnagyobb mester, egy csatában minden társát elveszítette. A Hajnalkőből halhatatlan, érzéketlen csatlósokat teremtett: ezek az árnyak. A kő kettéhasadt, Morvanból pedig az Árnyúr lett.
- A hős az utolsó csatlósmester, nála van a Hajnalkő egyetlen szilánkja. A társai igaziak: félnek, bíznak és meghalhatnak, ezért erősebbek az árnyaknál. A küldetések és szereplők erre épüljenek.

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
- Térképek: `src/maps/*.json` (Tiled-formátum, izometrikus), `src/maps/tiles.js` (csempefajták, a számuk a Tiledben is ugyanaz), `src/maps/index.js` (beolvasás, az objektumtípusok leírása). `tileset.png` csak a Tiled szerkesztőhöz kell. Hat térkép: `castle` (Hajnalvár, itt indul az új játék, biztonságos), `valley` (a Völgy, közepén a régi térkép), `orc` (Vérpuszta), `dwarf` (Mélykő), `forest` (Suttogó-erdő), `night` (Holdláp). Az átjárók párban vannak: mindkét végüknek egymásra kell mutatnia (`to`, `target`). A `hidden` alagút nem látszik a kis térképen.
- Térképváltáskor a `MapScene` újraindul az `arrived` adattal. Rajzolás: `src/ui/mapArt.js` (a talaj egyetlen kép, a falak és fák külön), kis térkép: `src/ui/Minimap.js`.
- `src/iso.js`: átváltás mező és képernyőpont között. `src/movement.js`: mozgás és ütközés (Phaser nélkül is tesztelhető). `src/ui/`: irányítás (`Controls.js`, `Joystick.js`), gombok, feliratok, figurák (`widgets.js`).
- `src/roles.js`: a kasztok (mini játék, képesség, alap harci értékek, szövegek). `src/creatures.js`: a 20 csatlós (név, kaszt, egyéni eltérés, mondat) és a `describeCreature`. Új csatlóshoz elég ide egy sor. `src/enemies.js`: az ellenfelek és csapataik. `src/gameState.js`: a játék állása (csapat, elesettek, legyőzött csapatok, fajok, térképen várakozók, felállás).
- A kaszt határozza meg a mini játékot, a faj játékonként véletlen (`races` az állásban, egyenletesen kiosztva). A Völgyben 4 csatlós vár bármelyik népből, a népek földjén legfeljebb 3-3 az adott népből, véletlen helyen; toborzás után új jön.
- `src/save.js`: mentés a böngésző tárhelyére, verziószámmal (`SAVE_VERSION`) és átalakításokkal (`MIGRATIONS`). A `gameState.js` állapotát és a hős helyét menti: 5 másodpercenként, toborzás és csata eredményekor, valamint a lap elrejtésekor. A félbehagyott csata nincs mentve.
- Toborzás: minden kasztnak saját mini játéka van, mindegyik kb. 20 másodperces. Az elején a hős egyedül küzd, a felénél a lény feláll és segít, a végén együtt győznek (`src/recruit/phases.js`). Kudarcnál a lény a `returnWhen` feltétel teljesüléséig eltűnik, aztán máshol bukkan fel.
- Egy mini játék két fájl a `src/recruit/` mappában: a szabályok (Phaser nélkül szimulálható, pl. `defense.js`) és a megjelenítés (pl. `DefenseTrial.js`). A `src/scenes/RecruitScene.js` `TRIALS` listájába kell felvenni.
- Kész: tank (Grum, `defense`), távolsági (Szilka, `archery`), támogató (Morzsa, `light`), orgyilkos (Nesz, `sneak`: lopakodás; a felhasználó kérésére itt a lény nem segít: 5 kulcs után azonnal győzelem, az őrök legyőzhetetlenek, 20 mp az időkorlát), közelharcos (Vadóc, `whirl`: forgószél; a nyilas párbaj és a csúzlis roham nem tetszett a felhasználónak).
- Csata: `src/battle/battle.js` (szabályok, Phaser nélkül szimulálható), `src/battle/fighters.js` (közös műveletek), `src/battle/formation.js` (kezdő felállás) és `src/scenes/BattleScene.js` (felállítás húzással, kispad, megjelenítés). Egyszerre legfeljebb 5 csatlós harcol. Aki a csatában elesik, végleg meghal, és többé nem toborozható; a túlélők a következő csatát teljes életerővel kezdik. A hős nem harcol.
- Képességek: `src/battle/abilities.js`. Passzívak: minden ütés tölti a fej fölötti pöttyöket, és ha megtelt, a következő ütés helyett a képesség jön. Grum Védőfal, Vadóc Forgószél, Szilka Átütő nyíl, Morzsa Gyógyító fény, Nesz Árnyéklépés. A számokat szimulációval hangoltuk: három csatlóssal az Árnyjárőr izgalmas legyen, de többnyire legyőzhető.
- Fajok: `src/battle/races.js` (Ork, Erdei nép, Törp, Éjnép). Állandó csapatbónusz 2 és 3 azonos fajútól, a csata elején dől el. A négy faj ereje szimulációval kiegyenlítve.
- Fejlődés: `src/levels.js`. Győzelem után a túlélő harcosok TP-t kapnak (a csapat `xp` mezője szerint), 1–5. szint. Szintenként +10% életerő és sebzés, a 3. szinten erősebb, az 5. szinten gyorsabban töltődő képesség.
- Tárgyak: `src/items.js` (egyedi tárgyak és a hatásuk), `src/inventory.js` (szerzés, ráadás, levétel), `src/scenes/InventoryScene.js` (Hátizsák képernyő). Egy csatlósnál egy felszerelés és egy talizmán lehet. A tárgyak ládákban vannak (`chest` objektum a térképen, a neve a tárgy azonosítója) vagy ellenséges csapatoknál (`loot`), vagy küldetések jutalmai. A kinyitott ládák neve a `state.opened` listában van. Ha a viselő elesik, a tárgyai visszakerülnek a hátizsákba.
- Arany és boltok: `src/shops.js` (öt bolt, vétel, eladás féláron, visszavétel), `src/scenes/ShopScene.js`, `src/potions.js` (italok: csata előtt egy választható, az egész csapatra hat). Arany jár győzelemért (`gold` az `enemies.js`-ben), küldetésért és `gold` tulajdonságú ládából. Az ár nélküli tárgy (küldetés jutalma) nem adható el. A boltos egy `npc`, akinek a neve a `shops` listában van.
- Küldetések: `src/quests.js` (szakaszok, teendők, `updateStory` léptetés), `src/story/dialogues.js` (párbeszédek, választások, jutalmak: szereplőnként az első érvényes `when` jön), `src/story/characters.js` (szereplők), `src/scenes/DialogueScene.js` és `src/scenes/QuestScene.js` (küldetésnapló). Az állásuk a `state.story` mezőben van. Egy szakasz a `quests[id].stages`-ben: `task` (a teendő szövege), és ha magától lép tovább, `isDone` és `next`. A térképen `npc`, `pickup`, `spot` (hely, ahová oda kell menni) és `wall` (a befalazott járat) objektumok; a `quest` és `stage` tulajdonságú helyek csak az adott szakaszokban látszanak (vesszővel több is lehet, a `none` a küldetés kezdete előtti állapot). A `flag` tulajdonságú hely csak az adott döntés után látszik, a `hidden` szereplő nincs a kis térképen.
- Kísérés: `src/companion.js` (Phaser nélkül is tesztelhető). A kísért szereplő a hős nyomában jár, az árnyakhoz nem mer közel menni. A `withCompanion` tulajdonságú `spot` akkor számít elértnek, ha ő is odaért. A helye nincs mentve: betöltéskor a hős mellett áll.
- Főküldetés (A négy nép fénye): a négy nép bizalma egy-egy fény (`story.lights`), a negyedik után nyílik az Árnyvár. Kész: Orsó a Hajnalvárban és a Vérpuszta (Bogra és Urg törzse, az ellopott Nagy Dob; ha a játékos mindkét törzsnek adja a dobot, könnyebb a dobkör csatája), valamint Mélykő (Borbála és a befalazott bányászok: a játékos egyedül bontja ki a falat, a törpökkel együtt, ekkor könnyebb a csata, vagy végleg zárva hagyja; mindhárom után felgyullad a törpök fénye). és a Suttogó-erdő (Moha, a három névtelen fa: az emlékekből kell kitalálni a nevüket; az Ősfa emléke a jó Morvanról és a sündisznójáról, Tüsiről: a játékos elviszi, az Ősfánál hagyja vagy elmesélteti, `memoryTaken`, `memoryKept` és `memoryShared` jelző, az Árnyvárban számítson). Mellékküldetések: Csimbók fakatonái, Parázs hazatalál (kísérés), Levelek a halottaktól (kézbesítés), Kóborlók nyomában (három kóborló csapat), Bújócska (Pitypang, három rejtvény), Makk Marci világot lát (a játékos választja ki, melyik földön ülteti el). Hátravan: Holdláp (az elesett csatlósok a ködben), ott is legalább két mellékküldetés, végül az Árnyvár két befejezéssel (legyőzni vagy megváltani Morvant).
- Kóborló csapatok: `src/roaming.js`. Csata után 2 perc játékidővel jelennek meg azon a térképen, ahol a hős jár (a Hajnalvár helyett a Völgyben), véletlen összetétellel. Az erejük a `threat` veszélyszinttől függ: győzelem +1, vereség -2, legfeljebb 12.
- Ellenséges csapatok nehézsége szimulációval hangolva, véletlen csapattal mérve. A Völgyben: Kóbor árnyak (2 csatlós), Árnyjárőr (3), Íjászles (4), Árnyfalka (5), Árnyúr (5, a legnehezebb). A népek földjén: Dobtolvajok, Lombrágók, Tárnarémek, Ködjárók. A helyük a térképen van (`enemy` objektum). Szimulációban, aki közben fejlődik, tárgyakat visel és vásárol, kb. 98%-ban végigjut; aki csak a Völgyben rohan végig, kb. 25%-ban.
- Toborzás nehézsége: egy kezdő többnyire nyerjen, de a lény segítsége nélkül sokkal nehezebb legyen.
- Felvezető: `src/story/intro.js` (szövegek), `src/story/pictures.js` (kódból rajzolt képek), `src/scenes/StoryScene.js` (lapozás). Új játéknál magától indul, később a „Történet” gombbal nézhető meg.
- Irányítás: gépen WASD vagy nyilak, telefonon joystick, amely ott jelenik meg, ahol az ujj a képernyőhöz ér.
- A `vite.config.js` `base: './'` beállítása a GitHub Pages miatt kell. A betöltött fájlok útvonala ezért legyen relatív, ne `/`-rel kezdődjön.
