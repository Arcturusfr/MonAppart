<!--
  ARCHITECTURE_LIGHT.md — Application « MonAppart » (ex-Rangement)
  Version : V037a
  Horodatage : 2026-12-20 14:00 (heure de Paris)
  Résumé : V037a : plan en taille réelle (« Agrandir ») — le défilement horizontal du cadre est conservé à chaque redessin (il re… V037 : navigation des couches techniques — fenêtres d'ajout et de modification flottantes (plan non redimensionné, à demi-largeur et à gauche en 2 volets), bouton « Ok » vert qui ferme la fenêtre sans quitte… V036 : type « coude » (point de passage) pour l'électricité et l'eau, dessiné hors cartouche. V035 : couche Eau (types « raccordements » et « appareils », réseaux froide / chaude / évacuation imposés par le type, liaison refusée entre réseaux différents). V034 : position en clair des équipements selon la pièce (mur réel, mitoyenneté, regroupement). V033 : un seul cartouche par case, menu « Liens », « Retour » partout, bouton « Modifier » collant. V032 : circuits des équipements (liaison refusée entre circuits différents), panneau d'édition compact, prises 2P+T / 2P / sortie de câble, bandeau du détail sur une ligne (écran déplié). V031 : couche Électricité (module network, calque sur le plan du logement, éléments posés contre un mur). V030 : modèle de données v2 (couches : nœuds et liens, migration v1 → v2). V029 : vue d'ensemble 3D des couches. V028 : vue graphique filtrée par couche. V027a : recherche sur sa propre ligne en écran déplié. V027 : sélecteur de couches. Cartographie synthétique pour le pilotage multi-couches avec économie de tokens.
  §1 « Espace de noms » : storageKey (rangement.data) et CACHE_PREFIX (rangement-) restent inchangés volontairement pour conserver les données et purger les anciens caches.
-->

# ARCHITECTURE LÉGÈRE — MonAppart `V037a`

## 1. Nature et contraintes
- **Application** : PWA statique HTML/CSS/JS vanilla (`index.html` racine, `manifest.webmanifest`, `sw.js`), sans build ni serveur, hébergée sur GitHub Pages.
- **Usage** : plans **synoptiques** multi-couches (proportions globales et repères visuels, pas un plan d'architecte métrique). Conçu pour **ZFold** (2 volets déplié, 1 volet replié), iPad Pro et PC.
- **Persistance** : `localStorage` par origine (pas de synchro auto, export/import JSON manuel ; anciens formats migrés automatiquement au chargement et à l'import). `sw.js` = cache d'abord, pré-cache explicite (`FILES` et `VERSION` à mettre à jour à chaque livraison).
- **Espace de noms** : scripts classiques (IIFE) dans `window.Rangement` (clé interne conservée pour éviter le bruit).

## 2. Cartographie des responsabilités (1 ligne par module)

### Cœur & données (`js/core/`, `js/features/`)
- `js/config.js` : initialise `window.Rangement`, `ns()`, `config` (`dwellingName`…, `schemaVersion` = 2), version appli.
- `js/core/events.js` : bus d'événements (`view:changed`, `store:changed`, `store:error`, `route:changed`, `layout:changed`, `backup:changed`, `pwa:changed`, `layer:changed`).
- `js/core/ids.js` : génération d'IDs uniques (`loc_…`, `itm_…`, `opn_…`).
- `js/core/models.js` : validation des données (`validateData`), normalisation texte (`normalizeText`), niveaux (`levelOf`, `rootLabel`), nettoyage `plan`, `cleanOpenings` et `cleanLayers` ; couches techniques : types de nœuds (`LAYER_NODE_TYPES`, `nodeTypes`, `nodeLabel`), réseaux de l'eau (`NETWORKS`, `layerNetworks`, `netLabel`, `nodeNets`), fabriques `newNode` / `newLink` ; `migrate` (v1 → v2, étapes `MIGRATIONS[n]`).
- `js/core/storage.js` : accès `localStorage` (avec repli mémoire si indisponible) et clés annexes (`getAux` / `setAux` / `removeAux` : `preimport`, `premigration`, `meta`, `view`, `planview`, `planzoom`, `ui`, `layer`).
- `js/core/layers.js` : registre des couches (`plan` = socle ; `objets`, `electricite`, `eau` = couches ; `available`, les trois couches sont sélectionnables depuis V035), couche active mémorisée (`layer`, défaut `objets`), `list`, `get`, `active`, `set`, applique `data-layer`, `--brand` et `theme-color` ; émet `layer:changed`.
- `js/core/store.js` : état en mémoire, `init()` (migre les anciens formats, conserve la copie brute `premigration`), `update(fn)` (copie + validation + sauvegarde), `replaceAll(data)` (migre avant validation), lecteurs (`childLocations`, `itemsIn`, `pathOf`, `countIn`, `depthOf`, `getLocation`, `getItem`, `plan`, `layerData`).
- `js/features/demo.js` : jeu de démonstration initial.
- `js/features/locations.js` : CRUD, déplacement, duplication (`none` | `structure` | `all`) et suppression d'emplacements avec garde-fous.
- `js/features/items.js` : CRUD, déplacement, duplication d'objets, quantités (entiers ≥ 0, 0 = grisé/épuisé) et mots-clés.
- `js/features/search.js` : recherche multi-mots sans tolérance aux fautes (`items` puis `locations`, score nom > mots-clés > note > chemin).
- `js/features/furniture.js` : grilles (`ROOT` = logement, pièces, meubles, niveaux inférieurs avec enfants), bandes `top`/`bottom`, pieds (`false` | `'petits'` | `'grands'` | `'tres-grands'`), `geometry`, `pin`, `move`, `resize`, `setGrid` (refusé si des ouvertures ou des éléments de couche sortiraient de la grille du logement), `hasGraphic`.
- `js/features/network.js` : équipements (nœuds) et liens des couches techniques (`electricite`, plus tard `eau`) : `create`, `update` (type, variante, nom), `move` (case + mur), `remove` (avec ses liens) ; circuits : `circuits` (noms utilisés), `canon`, `setCircuit` / `addCircuit` / `removeCircuit` (avec `confirm` si d'autres équipements ou des liens sont touchés), `connect` (lie ou délie ; refuse deux circuits différents, `confirm` pour changer le circuit de l'arrivée, `choose` pour choisir parmi les circuits d'un tableau / d'une boîte de dérivation) ; `unlink`, Couche Eau (V035) : `networked`, `netsOf`, `connectNet` (réseau commun obligatoire ; si plusieurs, `choose` avec libellés), `update(…, force)` supprime après confirmation les liens devenus impossibles, pas de circuits (`setCircuit`… refusés). `describe` (position en clair selon la pièce : « Cuisine, mur de droite (mitoyen avec Salon) », « dans la pièce (côté bas) », « hors pièce », « regroupé avec n autres » pour un cartouche multi-murs), `roomAt`, `outside` ; fige la grille du logement (`pin`) à la première pose.
- `js/features/openings.js` : ouvertures (`porte`/`passage`, `fenetre`, `coulissante`, `swing`, `hinge`), création/édition/déplacement/suppression, report proportionnel logement ↔ pièce (`reportPlan`, `report`, `reportAllPlan`, `reportAll`), `outside`.
- `js/features/backup.js` : export/import JSON (import v1 migré, v2 direct), copie de sécurité `preimport` annulable (même si antérieure à V030), suivi `meta` (`lastExportAt`, `dirty`, `needsBackup`).

### Interface (`js/ui/`, `js/pwa.js`, `js/main.js`)
- `js/ui/dom.js` : helpers DOM (texte toujours échappé).
- `js/ui/icons.js` : icônes SVG filaires (`create(name, size)`, `has(name)`).
- `js/ui/router.js` : routes hash (`#/`, `#/l/<id>`, `#/o/<id>`, `#/s/<texte>`, `#/r`), `navigate`, `search`, `back`, `canBack`, `closeSettings`, `current`.
- `js/ui/layout.js` : bascule responsive 1 volet / 2 volets.
- `js/ui/components/breadcrumb.js` : fil d'Ariane cliquable.
- `js/ui/components/list.js` : liste générique.
- `js/ui/components/form.js` : champs de formulaire et validation au flou/changement.
- `js/ui/components/dialog.js` : modales `form`, `confirm`, `alert` avec gestion du focus.
- `js/ui/components/detailbar.js` : en-tête figé du volet détail (fil d'Ariane, titre, `ℹ️`, libellé tronquable + chevron, flèches ▲/▼, menu `Actions`, boutons d'affichage).
- `js/ui/components/bubble.js` : info-bulle contextuelle fermée par Échap / clic extérieur / navigation.
- `js/ui/components/longpress.js` : détection appui simple vs appui long (~450 ms, clic droit, touche Menu).
- `js/ui/components/layerbar.js` : barre de sélection des couches (boutons ronds 44 px, nom affiché pour la couche active seule, couches indisponibles grisées, bouton « Vue d'ensemble »), sous l'en-tête (1 volet) ou sur sa ligne (2 volets).
- `js/ui/components/contextmenu.js` : menu contextuel positionné près de la cible avec icônes de commandes.
- `js/ui/views/treerail.js` : rail d'arborescence compact + bulle de confirmation `Ok` / `Annuler`.
- `js/ui/views/browse.js` : volet arborescence (repliable, rail/large, volet recouvrant sur écran replié).
- `js/ui/views/location-actions.js` : dialogues création/édition/déplacement/suppression d'emplacements.
- `js/ui/views/item-actions.js` : dialogues création/édition/déplacement/suppression d'objets.
- `js/ui/views/location.js` : vue d'un emplacement (liste ou plan/meuble) ou délégation fiche objet ; couche « Plan » = objets masqués en vue liste.
- `js/ui/views/item.js` : fiche détaillée d'un objet.
- `js/ui/views/furniture.js` : rendu grille des plans et meubles (couche « Plan » : compteurs, liste et commandes d'ajout d'objets masqués), `fit()`, `fitLegs()`, `fitFurn()`, mode modification/placement, mode « Modifier » d'une couche technique (un outil de pose par couche : `netTools` ; bouton `net-edit` : ouvre et ferme le mode ; barre collante `furn-netbar` sous l'en-tête figé, `top` réglé dans `fit()` ; états `netMode`, `netSel`, `netPalette`), message d'aide hors plan du logement.
- `js/ui/views/network.js` : calque SVG des équipements et liens d'une couche technique sur le plan du logement (`ResizeObserver`) : symboles, tous les équipements d'une même case (quel que soit leur mur) alignés dans un seul cartouche (sauf les coudes V036 : petit point plein dessiné à son ancrage, sans position dans les libellés), ordonnés selon leur mur (`layoutCell`), repères d'alignement de l'équipement sélectionné, zones tactiles (appui près d'un bord = mur de la case, sinon centre) ; fenêtres flottantes (V037 : position fixe en bas, alignées à gauche, moitié de largeur en 2 volets, posées par `placeNetPanel` de `ui/views/furniture.js`, qui défile le plan via `revealNet` pour ne pas masquer l'équipement sélectionné) : fenêtre d'ajout (rond vert « + », fermée par « Ok », rouverte par le bouton « + » de la barre collante) et fenêtre de modification ; liste déroulante des équipements, ⓘ (info-bulle d'aide), champ « Circuit » avec liste des circuits existants (`circuitField`), nom, Déplacer / Relier / Supprimer / Retour, menu « Liens (n) » pour supprimer un lien (en mode Relier, les équipements déjà reliés sont entourés), « Ok » vert dans les deux fenêtres (ferme la fenêtre, ne quitte pas le mode : seul « Modifier » le quitte), pastilles de circuits pour un tableau ou une boîte de dérivation ; alertes (`dialog.confirm`) et choix du circuit ou du réseau (`contextmenu`) via `settle`. Eau (V035) : symboles (goutte / vanne creuses = froide, pleines et rouges = chaude, évacuation en tirets-points, appareils = pictogramme dans un carré), liste déroulante groupée (Raccordements / Appareils), pas de champ Circuit.
- `js/ui/views/openings.js` : calque SVG des ouvertures (`ResizeObserver`), mode « Ouvertures », panneau compact, aperçu de report.
- `js/ui/views/overview.js` : vue d'ensemble 3D des couches (surcouche `<dialog>` plein écran, lecture seule) : plaques SVG simplifiées (pièces du logement ; noms sur « Plan », compteurs d'objets sur « Objets ») empilées par CSS 3D, légende en boutons ; un appui choisit la couche et ferme.
- `js/ui/views/searchbar.js` & `js/ui/views/search.js` : barre de recherche repliable et écran de résultats.
- `js/ui/views/settings.js` : écran Réglages (`#/r`) : sauvegarde, import/annulation, PWA, à propos.
- `js/pwa.js` & `js/main.js` : cycle de vie Service Worker et démarrage + contrôle des modules `REQUIRED`.

### Styles (`css/`)
- `css/base.css` : variables (`--brand: #043BB2`, `--bottom-extra: 16px`), reset, typo.
- `css/layout.css` : 1 volet / 2 volets, bandeaux, volet arborescence ; en 2 volets (V032) le bandeau du détail (`.detail-bar`) tient sur une ligne.
- `css/components.css` : boutons, formulaires, fil d'Ariane, modales, menus, bulles.
- `css/furniture.css` : grilles plans/meubles, cases, pieds, bandes, placement.
- `css/openings.css` : calque SVG ouvertures, traits tactiles, panneau ouvertures.
- `css/network.css` : symboles, cartouches, liens, repères et zones tactiles du calque des couches techniques ; champ Circuit et sa liste de suggestions (position fixe), pastilles, barre collante `.furn-netbar`, cercle `.net-linked`.
- `css/overview.css` : surcouche de la vue d'ensemble 3D (perspective, plaques, légende, `prefers-reduced-motion`).
- `css/layers.css` : barre des couches (la couleur d'en-tête `--brand` est posée par `layers.js`) ; en 2 volets, la recherche ouverte passe sur une ligne dédiée (`flex-wrap` sur `.app-top`).

## 3. Modèle de données (`schemaVersion: 2` actuel)
- **Enveloppe** : `{ schemaVersion, appVersion, locations[], items[], plan?: { cols, rows, openings?, layers? } }`.
- **Emplacement (`loc_…`)** : `{ id, parentId, name, kind, note, geometry, createdAt, updatedAt }`.
- **Objet (`itm_…`)** : `{ id, locationId, name, quantity, tags[], note, createdAt, updatedAt }`.
- **Ouverture (`opn_…`)** : `{ id, o: 'h'|'v', row, col, len, kind: 'porte'|'fenetre'|'coulissante', swing: null|'a'|'b', hinge: 'start'|'end' }`.
- **Nœud de couche (`nod_…`)** : `{ id, type, variant, side, circuits, row, col, label, note }` dans `plan.layers.<id>.nodes`. Types : `electricite` = `tableau` (multi-circuits), `prise` (`variant` : `p2t` = 2P+T | `p2` = 2P sans terre | `cable` = sortie de câble ; l'ancienne variante `classique` est lue comme `p2`), `interrupteur`, `luminaire`, `derivation` (multi-circuits), `coude` (V036 : point de passage, circuit simple) ; `eau` (V035) = raccordements `arrivee` (froide), `vanne` et `piquage` (`variant` : `froide` | `chaude`), `evacuation` (evac), `coude` (V036, `variant` : `froide` | `chaude` | `evac`) ; appareils `appareil` (`variant` : `lavabo`, `douche`, `baignoire`, `wc`, `evier`, `lavelinge`, `lavevaisselle`, `chauffeeau`). Le réseau (`froide` | `chaude` | `evac`) est imposé par le type / la variante (`nets`) ; un appareil en a plusieurs ; pas de `circuits` pour l'eau. `variant` = `null` si le type n'en a pas. `row`/`col` = case de la grille du logement ; **aucun rattachement à une pièce** (la pièce se déduit de la position). `side` (facultatif) = mur de la case contre lequel l'équipement est posé (`n` haut, `e` droite, `s` bas, `w` gauche) ; `null`/absent = centre de la case. `circuits` = noms de circuit ; `[]` = « Hors circuit » (défaut) ; un seul circuit pour un équipement simple, jusqu'à 20 pour un type multi.
- **Lien (`lnk_…`)** : `{ id, from, to, circuit }` dans `plan.layers.<id>.links`, entre deux nœuds de la même couche (ni doublon, ni lien sur soi-même). `circuit` = circuit commun aux deux extrémités (`''` = hors circuit, extrémités sans circuit) ; pour l'eau, identifiant du **réseau** du lien, qui doit être commun aux deux extrémités (vérifié par `validateData`). Cette cohérence est assurée par `network.connect` / `setCircuit` / `removeCircuit`, pas par `validateData` (les anciens liens V031 restent lisibles).
- *Règles couches* : `plan.layers` n'existe que s'il y a des éléments ; max 500 nœuds et 1000 liens par couche, `col` ≤ 39, `row` ≤ 59 ; `validateData` refuse identifiants en double, types ou variantes inconnus, liens orphelins.
- *Migration* : v1 → v2 sans perte (`models.migrate`) au chargement, à l'import et dans `replaceAll` ; copie brute de l'ancien format conservée sous `premigration`.
- *Couches* : `plan` (pièces, meubles, ouvertures) est le socle toujours présent ; `objets`, `electricite`, `eau` se superposent. Livré : sélecteur + thèmes (V027), masquage des objets en vue liste et en vue graphique (V028). Vue d'ensemble 3D livrée (V029 : aperçus simplifiés, jamais en édition). Modèle v2 livré (V030 : `plan.layers.<id> = { nodes[], links[] }` sur la même grille que les pièces). Couche Électricité livrée (V031 : édition et calque sur le plan du logement uniquement, pas encore dans le plan d'une pièce) ; Eau livrée en V035 (même calque, mêmes règles ; statut existant/projet = étape suivante).

## 4. Points d'attention
- Tout nouveau fichier doit être ajouté à `index.html` (ordre des dépendances), à `sw.js` (`FILES`) et à `REQUIRED` dans `main.js`.
- Une nouvelle couche = une entrée dans `layers.js` (`available: true` quand prête) + un module dédié ; ne pas surcharger `furniture.js` / `location.js`. Toute liaison passe par `network.connect` (règles de circuit). Nouvelle couche technique : `available: true` dans `layers.js`, types dans `LAYER_NODE_TYPES` (+ `NETWORKS` si elle fonctionne par réseaux, comme l'eau), symboles dans `symbol()` de `ui/views/network.js`, libellés `NET_EDIT` / `NET_HINT` et outil par défaut `netTools` dans `ui/views/furniture.js`.
- Toute écriture de `plan` via `store.update` doit conserver `plan.layers` (et `openings`) ; supprimer un nœud = supprimer ses liens dans la même opération (sinon `validateData` refuse). Nouveau type de nœud = entrée dans `LAYER_NODE_TYPES` (`models.js`) ; futur changement de format = étape `MIGRATIONS[n]` + `schemaVersion`.
- Les ~30 tests Python (`tests/test_jalon*.py`) restent hors de la base Contexte et ne sont lancés que sur demande/PC.
