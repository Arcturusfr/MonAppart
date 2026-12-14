<!--
  Roadmap-et-avancement.md — Application « MonAppart » (ex-Rangement)
  Version appli : V029
  Horodatage : 2026-12-14 00:20 (heure de Paris)
  Résumé : avancement du projet et étapes futures.
-->

# MonAppart — Roadmap et avancement

## Principes retenus
- Plans **synoptiques** (proportions globales, repères visuels), pas des plans métriques.
- **Plan** = socle commun, neutre vis-à-vis des autres couches ; **Objets**, **Électricité**, **Eau** = couches superposées. Les interactions entre couches seront précisées en avançant.
- PWA 100 % statique, hors ligne, vanilla ; conçue pour ZFold (1 et 2 volets).
- Barre des couches placée en haut (la barre Android masque le bas de l'écran). Vue 3D = menu de sélection, jamais un écran d'édition.

## Fait
| Version | Contenu |
|---|---|
| V026 | Renommage « Rangement » → « MonAppart » (interface, manifeste PWA). |
| V027 | Barre de sélection des couches, couleur d'en-tête par couche, couche active mémorisée ; masquage des objets en vue liste sur « Plan ». |
| V027a | Recherche sur sa propre ligne, pleine largeur, en écran déplié. |
| V028 | Vue graphique (plans et meubles) filtrée par couche : compteurs, liste et commandes d'ajout d'objets masqués sur « Plan ». |
| V029 | Vue d'ensemble 3D des couches (plaques SVG empilées, lecture seule, un appui choisit la couche). |

## À faire — étapes principales
1. **Modèle de données v2** : `schemaVersion: 2`, `plan.layers.<id> = { nodes[], links[] }` sur la même grille (`cols`/`rows`) que les pièces ; migration des données v1, export/import, validation.
2. **Couche Électricité** (première couche technique) : tableau, prises, interrupteurs, circuits ; affichage en calque sur le socle, puis édition tactile.
3. **Couche Eau** : arrivées, évacuations, appareils (même mécanique que l'électricité).
4. **Comportement entre couches** : fond de plan en transparence, affichage de plusieurs couches à la fois, report logement ↔ pièce pour les éléments de couche.

## Évolutions mineures notées (après V029)
- Vue 3D en écran déplié : schéma trop petit → l'agrandir ou le placer dans un volet coulissant.
- Ajouter l'icône de la couche à côté de chaque plaque (la couleur seule ne suffit pas à identifier).
- Légende du bas partiellement recouverte par la barre Android : marge basse à augmenter.
- Noms des pièces peu lisibles dans les plaques (non gênant : la vue sert de menu) ; icône « couches » à déplacer dans `icons.js` si utile.
