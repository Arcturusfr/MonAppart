<!--
  STRUCTURE_JSON.md — Application « Rangement »
  Version : V025
  Horodatage : 2026-11-29 12:00 (heure de Paris)
  Résumé : V025 : plan du logement (`plan`) et géométrie des emplacements (grille, place, pieds, ouvertures : portes, passages, fenêtres, portes coulissantes) décrits ; `geometry` n'est plus toujours `null`.
-->

# Structure du fichier de sauvegarde JSON — Rangement `V025`

> Dernière mise à jour : 29/11/2026 12:00 (Paris) — **V025**
> Format décrit : `schemaVersion` **1** (application V025 ; le format n'a pas changé de version : le plan, la géométrie et les ouvertures sont des champs facultatifs). Source : `js/features/backup.js`, `js/core/models.js`, `js/features/items.js`, `js/features/locations.js`, `js/features/furniture.js`, `js/features/openings.js`.

## 1. Vue d'ensemble

Le fichier est produit par **Réglages › Exporter une sauvegarde** : `rangement-AAAA-MM-JJ-HHMM.json` (heure de l'appareil), JSON en UTF-8, indenté de 2 espaces.

C'est un objet à **5 clés** obligatoires, plus **une clé facultative** (`plan`) :

| Clé | Type | Description |
|---|---|---|
| `schemaVersion` | nombre entier | Version du **format** (actuellement `1`). À tester en premier : si elle diffère de ce que votre lecteur connaît, ne pas interpréter le fichier. |
| `appVersion` | texte | Version de l'application qui a écrit les données (ex. `"V008"`). Informatif seulement. |
| `locations` | tableau d'objets | Les **emplacements** (pièces, meubles, tiroirs…), à plat. Voir §2. |
| `items` | tableau d'objets | Les **objets** rangés. Voir §3. |
| `exportedAt` | texte (date ISO 8601, UTC) | Date de l'export, ex. `"2026-10-25T12:30:00.000Z"`. Présent dans un fichier exporté ; absent des données internes. |
| `plan` | objet (facultatif) | Grille du **plan du logement** : colonnes, lignes et ouvertures. Absent tant que le plan n'a pas été réglé. Voir §2 bis. |

Les deux listes sont **à plat** (pas d'imbrication) : la hiérarchie se reconstitue avec `parentId` (§4). L'ordre des éléments dans les tableaux n'a **aucune signification** (ordre d'ajout) ; l'application trie par nom à l'affichage.

## 2. Un emplacement (`locations[]`)

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `id` | texte | oui | Identifiant unique, de la forme `loc_` + caractères alphanumériques minuscules (ex. `loc_mh3k9x2fa8d1b`). **Stable** : conservé d'un export à l'autre. Ne pas en déduire d'information. |
| `parentId` | texte ou `null` | oui | `id` de l'emplacement parent ; `null` = emplacement **à la racine** du logement (en pratique une pièce). |
| `name` | texte | oui | Nom affiché (jamais vide, espaces de début/fin supprimés, 80 caractères maximum à la saisie). |
| `kind` | texte | oui | Type d'emplacement. Valeurs proposées par l'application : `piece`, `meuble`, `tiroir`, `etagere`, `boite`, `autre` (libellés : Pièce, Meuble, Tiroir, Étagère, Boîte, Autre). Par prudence, un lecteur doit tolérer toute autre valeur (la traiter comme `autre`). |
| `note` | texte | oui (peut être `""`) | Commentaire libre, `""` si aucun. |
| `geometry` | objet ou `null` | oui | **Mise en plan** de l'emplacement (sa place dans le plan de son parent, sa propre grille, ses ouvertures). `null` tant que rien n'a été réglé. Voir §2 bis. Un lecteur qui n'a pas besoin du plan peut l'ignorer. |
| `createdAt` | texte (date ISO 8601, UTC) | oui | Date de création. |
| `updatedAt` | texte (date ISO 8601, UTC) | oui | Date de dernière modification. |

## 2 bis. Plan, géométrie et ouvertures (V010 à V025)

Ces champs servent uniquement à **dessiner** le logement (plan du logement, plan d'une pièce, vue d'un meuble). Ils sont **facultatifs** : un lecteur peut les ignorer. Un champ absent signifie « disposition automatique ». Tous les nombres sont des **entiers** ; une valeur illisible est ignorée par l'application à la lecture.

### Plan du logement (`plan`, clé de premier niveau)

| Champ | Type | Description |
|---|---|---|
| `cols`, `rows` | entiers ≥ 0 | Colonnes et lignes de la grille dans laquelle les **pièces** (emplacements de premier niveau) sont des cases (1 à 40 / 1 à 60 ; `0` = automatique). |
| `openings` | tableau (facultatif) | Ouvertures du plan du logement (voir ci-dessous) ; la clé n'existe que s'il y en a. |

### Géométrie d'un emplacement (`locations[].geometry`)

| Champ | Type | S'applique à | Description |
|---|---|---|---|
| `zone` | `"top"` \| `"body"` \| `"bottom"` | tout emplacement placé | Zone de la grille du parent où il est posé (`body` pour une pièce dans le logement ; `top` / `bottom` = bandes au-dessus / en dessous d'un meuble). |
| `col`, `row` | entiers ≥ 0 | idem | Case de départ (0 = première colonne / première ligne de la zone). |
| `w`, `h` | entiers ≥ 1 | idem | Taille en cases (largeur, hauteur). |
| `cols`, `rows` | entiers | emplacement **dessiné** (pièce, meuble, niveau avec sous-emplacements) | Colonnes et lignes de sa propre grille (`0` ou absent = automatique). |
| `top`, `bottom` | entiers ≥ 0 | meuble et niveaux plus bas (pas les pièces) | Lignes des bandes au-dessus et en dessous. |
| `ratio` | nombre | meuble | Proportions du cadre (largeur / hauteur : 0,7 « haut », 1 « carré », 1,5 « large », 2,2 « très large »). |
| `feet` | `false` \| `"petits"` \| `"grands"` \| `"tres-grands"` | meuble | Pieds. Ancienne valeur `true` = `"petits"`. |
| `openings` | tableau (facultatif) | **pièce** (plan de la pièce) | Ouvertures du plan de la pièce (voir ci-dessous). |
| `pos`, `span` | nombres | anciens fichiers (V010) | Ordre et largeur d'avant la grille ; convertis à la lecture, ignorés s'ils sont accompagnés de la grille. |

Une pièce porte donc à la fois **sa place** dans le plan du logement (`zone`, `col`, `row`, `w`, `h`) et **sa propre grille** (`cols`, `rows`, `openings`).

### Une ouverture (`openings[]`)

Une ouverture est un **segment sur le bord de cases** de la grille d'un plan (logement ou pièce).

| Champ | Type | Description |
|---|---|---|
| `id` | texte | Identifiant (`opn_…`), unique dans le plan. |
| `o` | `"h"` \| `"v"` | `"h"` : trait **horizontal** `row` (0 = bord haut ; `rows` = bord bas) ; `"v"` : trait **vertical** `col` (0 = bord gauche ; `cols` = bord droit). |
| `row`, `col` | entiers ≥ 0 | Pour `"h"` : `row` = le trait, `col` = case de départ le long du trait. Pour `"v"` : `col` = le trait, `row` = case de départ. |
| `len` | entier ≥ 1 | Nombre de cases couvertes (toujours un nombre entier). |
| `kind` | `"porte"` \| `"fenetre"` \| `"coulissante"` | Passage ou porte (`porte`), fenêtre, porte coulissante. Valeur inconnue = `porte`. |
| `swing` | `null` \| `"a"` \| `"b"` | **Arc de battant** (porte seulement) : `null` = passage sans porte ; `"a"` = côté haut / gauche du trait, `"b"` = côté bas / droit. Toujours `null` pour une fenêtre ou une coulissante. |
| `hinge` | `"start"` \| `"end"` | Charnière au début (gauche / haut) ou à la fin (droite / bas) du segment. |

Règles : une seule ouverture par **côté de case** (deux ouvertures ne peuvent pas se chevaucher ; les doublons sont écartés à la lecture) ; les ouvertures sont **purement visuelles** (repères) ; l'ouverture d'un plan de pièce ne dépend pas de celle du plan du logement (le **report** de l'une à l'autre est une action de l'utilisateur, jamais automatique).

## 3. Un objet (`items[]`)

| Champ | Type | Obligatoire | Description |
|---|---|---|---|
| `id` | texte | oui | Identifiant unique, de la forme `itm_` + caractères alphanumériques minuscules. Stable d'un export à l'autre. |
| `locationId` | texte | oui | `id` de l'emplacement où l'objet est rangé. **Toujours** un emplacement existant : un objet n'est jamais rangé directement à la racine. |
| `name` | texte | oui | Nom de l'objet (jamais vide, 80 caractères maximum à la saisie). |
| `quantity` | nombre | oui | Quantité : **entier ≥ 0** (1 par défaut). `0` = objet épuisé mais encore référencé. Un lecteur prudent accepte tout nombre ≥ 0. |
| `tags` | tableau de textes | oui (peut être `[]`) | Mots-clés, sans doublon (casse et accents ignorés), espaces supprimés. |
| `note` | texte | oui (peut être `""`) | Commentaire libre ; peut contenir des retours à la ligne (`\n`). |
| `createdAt` | texte (date ISO 8601, UTC) | oui | Date de création. |
| `updatedAt` | texte (date ISO 8601, UTC) | oui | Date de dernière modification. |

## 4. Règles de cohérence garanties

Un fichier exporté par l'application respecte toujours ces règles (l'importation les revérifie) :

1. Chaque `id` est **unique** dans sa liste.
2. Chaque `parentId` non nul désigne un emplacement **existant** ; **aucune boucle** (un emplacement n'est jamais son propre ancêtre).
3. Chaque `locationId` d'objet désigne un emplacement **existant**.
4. `name` jamais vide (emplacements et objets) ; `quantity` nombre fini ≥ 0 ; `tags` toujours un tableau.

Règles appliquées par l'**application** à la saisie (non revérifiées à l'import d'un fichier modifié à la main) :

- deux emplacements **frères** (même `parentId`) n'ont pas le même nom (casse et accents ignorés) ;
- deux objets d'un **même emplacement** n'ont pas le même nom (casse et accents ignorés).

Conséquence : un nom d'objet seul n'est **pas** une clé unique dans le logement (« Piles neuves » peut exister dans deux tiroirs). Utiliser `id` pour identifier un objet.

## 5. Reconstituer le chemin d'un emplacement

Le chemin se lit en remontant les `parentId` jusqu'à `null`. Exemple de chemin affiché par l'application : `Séjour › Meuble living › Tiroir bas gauche`.

```js
// data = contenu du fichier JSON déjà analysé (JSON.parse)
var byId = {};
data.locations.forEach(function (l) { byId[l.id] = l; });

function pathOf(locationId) {
  var names = [];
  var cur = byId[locationId];
  var guard = 0;                       // garde-fou contre une boucle (fichier modifié à la main)
  while (cur && guard < 100) {
    names.unshift(cur.name);
    cur = cur.parentId ? byId[cur.parentId] : null;
    guard += 1;
  }
  return names;                        // ex. ['Séjour', 'Meuble living', 'Tiroir bas gauche']
}

// Liste « objet — chemin complet »
data.items.forEach(function (it) {
  console.log(it.name + ' (× ' + it.quantity + ') — ' + pathOf(it.locationId).join(' › '));
});
```

## 6. Exemple complet

Jeu de démonstration de l'application, **raccourci** (3 emplacements sur 8, 2 objets sur 4 ; les identifiants sont illustratifs) :

```json
{
  "schemaVersion": 1,
  "appVersion": "V008",
  "locations": [
    {
      "id": "loc_mh3k9x2fa8d1b",
      "parentId": null,
      "name": "Séjour",
      "kind": "piece",
      "note": "",
      "geometry": null,
      "createdAt": "2026-10-25T09:12:04.511Z",
      "updatedAt": "2026-10-25T09:12:04.511Z"
    },
    {
      "id": "loc_mh3k9x3b71q0c",
      "parentId": "loc_mh3k9x2fa8d1b",
      "name": "Meuble living",
      "kind": "meuble",
      "note": "",
      "geometry": null,
      "createdAt": "2026-10-25T09:12:04.512Z",
      "updatedAt": "2026-10-25T09:12:04.512Z"
    },
    {
      "id": "loc_mh3k9x3t05z7d",
      "parentId": "loc_mh3k9x3b71q0c",
      "name": "Tiroir bas gauche",
      "kind": "tiroir",
      "note": "",
      "geometry": null,
      "createdAt": "2026-10-25T09:12:04.513Z",
      "updatedAt": "2026-10-25T09:12:04.513Z"
    }
  ],
  "items": [
    {
      "id": "itm_mh3k9x4c9a2we",
      "locationId": "loc_mh3k9x3t05z7d",
      "name": "Piles neuves",
      "quantity": 1,
      "tags": ["électricité"],
      "note": "",
      "createdAt": "2026-10-25T09:12:04.514Z",
      "updatedAt": "2026-10-25T09:12:04.514Z"
    },
    {
      "id": "itm_mh3k9x4m6b8rf",
      "locationId": "loc_mh3k9x3t05z7d",
      "name": "Ampoules LED",
      "quantity": 0,
      "tags": ["éclairage", "maison"],
      "note": "culot E27\nà racheter",
      "createdAt": "2026-10-25T09:20:41.007Z",
      "updatedAt": "2026-10-25T09:31:15.230Z"
    }
  ],
  "exportedAt": "2026-10-25T12:30:00.000Z"
}
```

### Exemple de géométrie et d'ouvertures (fragment)

```json
{
  "plan": {
    "cols": 2, "rows": 2,
    "openings": [
      { "id": "opn_lq3k9x2fa8d1b", "o": "v", "row": 0, "col": 1, "len": 1, "kind": "porte", "swing": "b", "hinge": "start" }
    ]
  },
  "locations": [
    {
      "id": "loc_mh3k9x2fa8d1b", "parentId": null, "name": "Séjour", "kind": "piece", "note": "",
      "geometry": {
        "zone": "body", "col": 1, "row": 0, "w": 1, "h": 1,
        "cols": 3, "rows": 2,
        "openings": [
          { "id": "opn_lq3k9x4ab7c2d", "o": "v", "row": 0, "col": 0, "len": 1, "kind": "fenetre", "swing": null, "hinge": "start" }
        ]
      },
      "createdAt": "2026-10-25T09:12:04.511Z", "updatedAt": "2026-11-29T10:00:00.000Z"
    }
  ]
}
```

## 7. Recommandations pour un lecteur externe (ex. « Mes Voyages »)

1. **Vérifier `schemaVersion === 1`** avant toute lecture ; sinon refuser le fichier avec un message clair.
2. **Ignorer les champs inconnus** (le format pourra s'enrichir : photos…) et **tolérer les champs facultatifs absents** (`note`, `tags`, `kind`, `geometry`, `plan`) en les remplaçant par `""`, `[]`, `"autre"`, `null`, `null`. Pour un usage « liste / check-list », ignorer simplement `geometry` et `plan`.
3. **Identifier** emplacements et objets par `id`, jamais par le nom.
4. **Tolérer des dates invalides** (`createdAt`, `updatedAt`) : elles ne servent qu'à l'information.
5. **Ne pas écrire** dans ce fichier depuis une autre application : Rangement remplace toutes ses données à l'import (pas de fusion). Pour une check-list, copier ce qui est utile (nom, quantité, mots-clés, chemin) dans les données de l'autre application.
6. Pistes pour une check-list de voyage : filtrer par mot-clé (`tags`), par emplacement (tout un sous-arbre via `parentId`), ignorer les objets à `quantity` 0 (épuisés), afficher le chemin complet pour savoir où aller chercher l'objet.
7. La sauvegarde est une **photographie à une date donnée** (`exportedAt`) : il faut ré-exporter pour obtenir les changements récents.

## 8. Historique

| Version | Date (Paris) | Changement |
|---|---|---|
| V008a | 25/10/2026 13:49 | Création du document |
| V025 | 29/11/2026 12:00 | Description du plan du logement (`plan`), de la géométrie des emplacements (grille, place, bandes, pieds) et des ouvertures (portes, passages, fenêtres, coulissantes) ; `geometry` n'est plus toujours `null` ; `schemaVersion` inchangé |
