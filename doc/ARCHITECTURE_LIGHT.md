# ARCHITECTURE — Rangement (V025b)

## 1. Principes & Contraintes
* **Stack** : HTML + CSS + JS « vanilla » (100 % statique, compatible GitHub Pages, sans build ni modules ES).
* **Espace de noms unique** : Scripts classiques chargés par `<script>` dans l'ordre défini dans `index.html`, enveloppés en IIFE sous `window.Rangement`.
* **Séparation stricte** : Données (`core`) ≠ Logique métier (`features`) ≠ Affichage (`ui`). L'UI n'écrit jamais directement dans le `localStorage`.
* **Stockage & Sauvegarde** : 100 % `localStorage` (~5 Mo max) ; export/import JSON manuel ; aucune sync.
* **Responsive & PWA** : Z Fold (2 volets déplié, 1 volet replié). Service worker (`sw.js`) en cache d'abord, versionné (`rangement-Vxxx`), liste `FILES` explicite à tenir à jour.
* **Conventions** : Interface/commentaires en français, code/identifiants en anglais, texte toujours échappé dans le DOM (jamais d'injection HTML brute). Version `Vxxx` synchronisée entre `js/config.js` et `sw.js`.

## 2. Arborescence & Ordre de chargement (`index.html`)
/
├── index.html, manifest.webmanifest, sw.js, icons/
├── css/ : base.css, layout.css, components.css, openings.css, furniture.css
└── js/ (Ordre de chargement strict) :
1. config.js (init window.Rangement, version, constantes)
2. core/ : events.js, ids.js, models.js, storage.js, store.js
3. features/ : demo.js, locations.js, items.js, search.js, backup.js, furniture.js, openings.js
4. ui/ : dom.js, icons.js, router.js
5. ui/components/ : breadcrumb.js, list.js, form.js, dialog.js, detailbar.js, contextmenu.js, bubble.js, longpress.js
6. ui/layout.js
7. ui/views/ : treerail.js, browse.js, location-actions.js, item-actions.js, item.js, search.js, searchbar.js, settings.js, openings.js, furniture.js, location.js
8. pwa.js
9. main.js (démarrage + vérification du tableau REQUIRED des modules)
*Flux* : `Action UI → ui/views → features/* → core/store → core/storage` puis `core/events → ui/views (re-rendu)` [0.1.1].

## 3. Modèle de données (`schemaVersion: 1`)
* **Enveloppe JSON** : `{ schemaVersion: 1, appVersion, locations: [], items: [], plan?: { cols, rows, openings?: [] } }` [0.1.1].
* **Emplacement (`location`)** : `{ id, parentId (null = racine), name, kind ('piece'|'meuble'|'tiroir'|'etagere'|'boite'|'autre'), note, geometry?: { ratio?, feet? (false|'petits'|'grands'|'tres-grands'), cols?, rows?, top?, bottom?, zone? ('top'|'body'|'bottom'), col?, row?, w?, h?, openings?: [] }, createdAt, updatedAt }` [0.1.1].
* **Objet (`item`)** : `{ id, locationId, name, quantity (entier >= 0, 0 = épuisé/grisé), tags: string[], note, createdAt, updatedAt }` [0.1.1].
* **Ouverture (`opening`)** : `{ id ('opn_...'), o ('h'|'v'), row, col, len (entier >= 1), kind ('porte'|'fenetre'|'coulissante'), swing (null|'a'|'b'), hinge ('start'|'end') }` [0.1.1]. Stockée dans `plan.openings` (logement) ou `geometry.openings` (pièce) [0.1.1].

## 4. Règles métier clés
* **Unicité** : Noms obligatoires (rognés), comparés sans casse ni accents [0.1.1]. Pas de doublon d'emplacement sous un même parent ; pas de doublon d'objet dans un même emplacement [0.1.1].
* **Suppression** : Emplacement non supprimable s'il contient des sous-emplacements ou objets [0.1.1].
* **Plans & Meubles** :
  * Vue graphique par défaut à tous les niveaux ayant un plan ou des sous-emplacements (`ROOT` = logement) [0.1.1].
  * Plans (logement, pièces) : grille jusqu'à 20×20, cases carrées, pas de pieds/bandes [0.1.1].
  * Meubles (et niveaux inférieurs avec enfants) : grille jusqu'à 6×8 + bandes `top` et `bottom` (0 à 3 lignes) + pieds (`grands` = 50 % hauteur totale, `tres-grands` = 75 % hauteur totale, bande `bottom` entre les pieds) [0.1.1].
  * Interaction cases : Appui simple = ouvrir (`#/l/<id>`), appui long (450 ms) = menu contextuel [0.1.1]. Cases libres invisibles en consultation (appui long = case libre la plus proche) [0.1.1]. Mode « Modifier le plan » = sélection, déplacement/redimensionnement par pavés de flèches, échange de cases [0.1.1].
* **Ouvertures** : Une seule par côté de case [0.1.1]. La création fige la grille (`furniture.pin`) [0.1.1]. Fenêtres/coulissantes : jamais d'arc, ne coupent jamais le cadre extérieur du plan, centrées dans la marge sur un plan de pièce (sans toucher les meubles) [0.1.1]. Report logement ↔ pièce manuel et proportionnel le long du mur [0.1.1].
* **Navigation & UI** : Routes `#/` (racine), `#/l/<id>`, `#/o/<id>`, `#/s/<texte>`, `#/r` (réglages) [0.1.1]. Couleur niveau 0 et bandeau = `#043BB2` [0.1.1]. Arborescence en rail par défaut (déplié) ou volet recouvrant (replié) [0.1.1].

## 5. API principale (`window.Rangement`)
* `store` : `init()`, `update(fn)`, `replaceAll(data)`, `childLocations(id)`, `itemsIn(id)`, `pathOf(id)`, `countIn(id)`, `getLocation(id)`, `getItem(id)`, `depthOf(id)`, `plan()` [0.1.1].
* `storage` : `getAux(k)`, `setAux(k, v)`, `removeAux(k)` (clés : `preimport`, `meta`, `view`, `planview`, `planzoom`) [0.1.1].
* `models` : `validateData(data)`, `normalizeText(str)`, `levelOf(depth)`, `rootLabel()`, `cleanPlan(p)`, `cleanOpenings(list)` [0.1.1].
* `features.locations` : `create()`, `update()`, `move()`, `remove()`, `duplicate()`, `parentChoices(id)` [0.1.1].
* `features.items` : `create()`, `update()`, `move()`, `remove()`, `duplicate()`, `locationChoices()`, `parseQuantity()`, `parseTags()`, `formatQuantity()`, `quantityError()` [0.1.1].
* `features.furniture` : `ROOT`, `layout(id)`, `get(id)`, `set(id, cfg)`, `setGrid(id, cfg)`, `move(id, dc, dr)`, `resize(id, dw, dh)`, `pin(id)`, `isFurniture(id)`, `hasGraphic(id)` [0.1.1].
* `features.openings` : `list(id)`, `find(id, opId)`, `at(id, o, track, cell)`, `create()`, `update()`, `remove()`, `move()`, `sides()`, `describe()`, `outside(id, C, L)`, `reportPlan()`, `report()`, `reportAllPlan()`, `reportAll()` [0.1.1].
* `features.search` : `search(text)` [0.1.1].
* `features.backup` : `init()`, `prepareExport()`, `markExported()`, `parse()`, `importData()`, `undoInfo()`, `undoImport()`, `status()`, `needsBackup()` [0.1.1].
* `ui` : `router` (`current`, `navigate`, `search`, `back`, `closeSettings`), `icons.create(name, size)`, `components.dialog` (`form`, `confirm`, `alert`), `components.contextmenu`, `components.bubble`, `components.longpress` [0.1.1].
* `events` : `view:changed`, `store:changed`, `store:error`, `route:changed`, `layout:changed`, `backup:changed`, `pwa:changed` [0.1.1].
