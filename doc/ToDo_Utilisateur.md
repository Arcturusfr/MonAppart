<!--
  ToDo_Utilisateur.md — Application « Rangement »
  Version : V025c
  Horodatage : 2026-12-01 10:00 (heure de Paris)
  Résumé : V025c (cadre du logement / murs d'une pièce) — fichiers à enregistrer et à tester.
-->

# ToDo Utilisateur — Rangement `V025c`

> Dernière mise à jour : 01/12/2026 10:00 (Paris) — **V025c**

## Fait

- [x] Tester la V025b : préciser que le cadre du logement est un simple encadrement (aucune ouverture ne doit l'interrompre) alors que le cadre d'une pièce représente ses murs (toutes les ouvertures doivent l'interrompre)
- [x] Tester la V025a : position des fenêtres correcte dans le plan du logement ; signaler que le cadre ne doit pas être interrompu et que, dans les pièces, les lignes touchent le côté des meubles
- [x] Tester la V025 : création, modification et déplacement des ouvertures (fenêtres comprises) OK, tout est lisible, `STRUCTURE_JSON.md` convient ; signaler deux défauts de dessin des fenêtres (affichage différent contre le cadre / entre deux cases ; débordement sur les meubles dans les pièces)
- [x] Tester la V024 : aucun bug, « on dirait un vrai plan » ; répondre aux questions (panneau trop haut sur écran replié ; arc OK ; report OK ; déplacer et modifier une ouverture ; fenêtres et coulissantes dans l'interface) ; ajouter `css/base.css` et `STRUCTURE_JSON.md` à la base Contexte ; valider le déplacement par appui sur le nouveau trait et l'aperçu des reports
- [x] Tester la V023 / V023a / V023b : validées ; lancer la V024 (ouvertures) et répondre aux questions de cadrage (une ouverture par côté de case, plusieurs cases possibles ; fenêtres et coulissantes à prévoir ; arc de battant facultatif ; ouvertures visuelles ; report à la demande) ; valider le CSS dédié et mes propositions
- [x] Tester la V023a : aucun bug ; « Très grands » pieds trop grands à l'écran → demander que tout meuble non « Haut » tienne entièrement à l'écran (corps plat acceptable pour les tables)
- [x] Tester la V023 : emplacements bien visibles entre les pieds (écrans plié et déplié) ; demander la correction de la taille des grands pieds et le choix « Très grands »
- [x] Tester la V022a et valider la V022 / V022a ; lancer la V023 (pieds)
- [x] Enregistrer les fichiers de la V022a

- [x] Tester la V022 : tout est très bien sauf le pictogramme du bouton du volet d'arborescence (à agrandir, en bleu ; le bouton ne doit pas être coloré)

- [x] Tester la V021 et la valider ; transmettre la liste d'évolutions (focus, conteneur des boutons, volet, icônes des menus, pieds, catégories) ; valider le lotissement V022 / V023 / V024 et ajouter « Ouvrir » et les « Ajouter… » aux pictogrammes

- [x] Tester la V020 : aucun bug ; valider la V020 (absence du bouton d'arborescence sur Recherche / Réglages et fermeture du volet par un appui à côté : OK) ; demander le jalon 12 (pictogrammes des boutons)
- [x] Tester la V019 : fonctionne correctement ; valider la V019 ; demander le jalon 11 (cases libres masquées en consultation, couleur #043BB2, en-tête en pictogrammes, recherche masquée + loupe, groupes de boutons, aide « ? », arborescence : afficher/masquer, rail avec flèche, volet recouvrant sur écran replié)
- [x] Tester la V018 : aucun bug de fonctionnement ; valider la V018 ; répondre aux questions (boutons à regrouper à droite et en pictogrammes, rail par défaut OK et remis au démarrage) ; demander l'appui simple / long, le mode « Modifier le plan », la suppression du « + » (avec menu sur case libre) et des bandeaux plus bas ; fournir `Pictogrammes.html`
- [x] Enregistrer les fichiers de la V018a et de la V018b (tests uniquement)
- [x] Tester la V017 : aucun bug ; seuil de masquage du bandeau (85 px) et bandeau à 44 px conservés ; valider la V017 ; demander l'étape 9.4 (plan en accueil, boutons flottants, arborescence à 3 états)

- [x] Tester la V016 : info-bulle, boutons Liste / Plan et écran replié convenables ; valider le jalon 9.3 ; signaler l'ambiguïté « Ouvrir » / bandeau de niveau et demander la V017 avant l'étape 9.4
- [x] Valider le jalon 9.2 (V015) ; lancer l'étape 9.3 (ℹ️ aussi sur la fiche d'un objet)
- [x] Valider les jalons 8 et 9.1 (V014) ; lancer l'étape 9.2
- [x] Tester la V013 (plan du logement) : très satisfait de la grille et du rendu ; décider la réorientation vers les plans (jalon 9) et valider le découpage en étapes
- [x] Tester la V012 : fluide ; valider le jalon 7 ; choisir pour le jalon 8 des pièces en tuiles collées (sans portes ni fenêtres pour l'instant)
- [x] Tester la V011 sur le Z Fold : fonctionne bien et fluide ; trois améliorations demandées (échange, défilement, pavé de flèches)
- [x] Tester la vue graphique V010 (Z Fold, iPad) et répondre au sujet de la grille (deux bandes ; flèches)
- [x] Valider le jalon 6 bis (V009) : aucun bug ; répondre aux points du jalon 7
- [x] Valider le jalon 6 (PWA hors ligne) et décider de la pastille de sauvegarde

- [x] Relire `ARCHITECTURE.md` et valider l'arborescence d'emplacements
- [x] Répondre aux questions ouvertes de la V001
- [x] Fournir des exemples réels de rangement
- [x] Préciser la consigne tronquée (déplacée dans la base « Instructions » du Projet)
- [x] Répondre aux 2 questions de la V002 (recherche sans accents/casse ; suppression refusée si non vide)
- [x] Valider le jalon 1 (aperçu QEdit, Chrome sur le Z Fold) et trouver la cause de l'écran vide (sous-dossiers manquants)
- [x] Valider le jalon 2 (gestion des emplacements) : aucun bug
- [x] Répondre aux 2 questions ouvertes de la V004 (noms identiques d'emplacements refusés entre frères ; objets : quantité à 1 par défaut, mots-clés séparés par des virgules)
- [x] Valider le jalon 3 (gestion des objets) : parfait
- [x] Répondre aux 2 questions ouvertes de la V005 (noms d'objets uniques par emplacement ; quantités entières, 0 accepté et grisé)
- [x] Générer les icônes PWA 192 et 512 px (à joindre à la conversation du Jalon 6)
- [x] Mettre à jour la base `Contexte` avec les fichiers V005
- [x] Enregistrer les fichiers de la V006 et mettre à jour la base `Contexte`
- [x] Valider le jalon 5 (sauvegarde) : aucun bug de fonctionnement
- [x] Joindre les icônes PWA à la conversation du Jalon 6
- [x] Valider le jalon 4 (recherche) : testé longuement sur GitHub, aucun bug ; améliorations ergonomiques notées pour le jalon 6 bis

## À faire maintenant

- [ ] **Enregistrer les fichiers de la V025c** (archive `V025c.zip`, liste dans `liste_fichiers_V025c.txt`) : **remplacés** `sw.js` (**racine**), `js/config.js`, `js/ui/views/openings.js`, `tests/test_jalon16bis.py` et les trois `.md`. Tout le reste est inchangé. Vérifier que la version affichée est `V025c`, puis mettre à jour la base `Contexte`.
- [ ] **Tester la V025c** :
  1. **Plan du logement** : passage, porte, fenêtre, coulissante contre le bord extérieur : le cadre bleu n'est jamais interrompu.
  2. **Plan d'une pièce** : les mêmes ouvertures contre le bord interrompent le cadre (murs de la pièce) ; une fenêtre y est dessinée sur l'épaisseur du mur, loin des meubles.
- [ ] **Répondre** : le dessin d'une fenêtre dans un mur de pièce (cadre coupé, deux lignes sur l'épaisseur du mur) vous convient-il ? Souhaitez-vous enchaîner sur les **catégories** (V026) ?

### (historique) À faire à la V025b

- [ ] **Enregistrer les fichiers de la V025b** (archive `V025b.zip`, liste dans `liste_fichiers_V025b.txt`) : **remplacés** `sw.js` (**racine**), `js/config.js`, `js/ui/views/openings.js`, `tests/test_jalon15.py`, `tests/test_jalon16.py`, `tests/test_jalon16bis.py` et les trois `.md`. Tout le reste est inchangé. Vérifier que la version affichée est `V025b`, puis mettre à jour la base `Contexte`.
- [ ] **Tester la V025b** : (1) plan du logement : une fenêtre sur le bord ne coupe plus le cadre ; (2) plan d'une pièce : les deux lignes sont dans la marge, sans toucher le cadre ni le côté d'un meuble (essayer devant un meuble, à gauche d'un meuble, et une coulissante).
- [ ] **Répondre** : les **passages et portes** sur le bord du plan doivent-ils aussi laisser le cadre intact (aujourd'hui ils le coupent) ? Souhaitez-vous enchaîner sur les **catégories** (V026) ?

### (historique) À faire à la V025a

- [ ] **Enregistrer les fichiers de la V025a** (archive `V025a.zip`, liste dans `liste_fichiers_V025a.txt`) : **nouveau** `tests/test_jalon16bis.py` ; **remplacés** `sw.js` (**racine**), `js/config.js`, `js/ui/views/openings.js` et les trois `.md`. Tout le reste est inchangé. Vérifier que la version affichée est `V025a` (sinon Réglages › « Rechercher une mise à jour » puis « Mettre à jour »), puis mettre à jour la base `Contexte`.
- [ ] **Tester la V025a** (écran déplié **et** replié) :
  1. **Uniformité** : dans le plan du logement, placer des fenêtres contre le cadre et d'autres séparées du cadre par des cases : les deux lignes doivent être centrées sur le côté de la case, de la même façon dans les deux cas (essayer aussi une coulissante).
  2. **Pièces** : dans le plan d'une pièce, une fenêtre devant un meuble ne doit plus empiéter sur lui (le contour du meuble reste intact).
  3. Passages et portes : inchangés.
- [ ] **Répondre** : le rendu des fenêtres vous convient-il ? Le décalage vers le mur dans les pièces (3 px) est-il suffisant, ou faut-il décaler davantage ? Souhaitez-vous enchaîner sur les **catégories** (V026) ?

### (historique) À faire à la V025

- [ ] **Enregistrer les fichiers de la V025** (archive `V025.zip`, liste dans `liste_fichiers_V025.txt`) : **nouveau** `tests/test_jalon16.py` ; **remplacés** `sw.js` (**racine**), `js/config.js`, `js/features/openings.js`, `js/ui/views/openings.js`, `js/ui/views/furniture.js`, `css/openings.css`, `tests/test_jalon15.py` (adapté au panneau compact) et les quatre `.md` (dont `STRUCTURE_JSON.md`). Tout le reste est inchangé (`index.html` aussi : aucun nouveau fichier). Vérifier que la version affichée est `V025` (sinon Réglages › « Rechercher une mise à jour » puis « Mettre à jour »), puis mettre à jour la base `Contexte`.
- [ ] **Exporter une sauvegarde** de vos vraies données avant d'essayer (précaution habituelle).
- [ ] **Tester la V025** (écran déplié **et** replié) :
  1. **Panneau compact** : plan › « Modifier le plan » › « Ouvertures » › créer une ouverture : le panneau du bas doit tenir sur trois rangées (≈ 150 px) ; vérifier la lisibilité des libellés courts (« Arc droite », « Charn. haut », « Long. 2 », « Reporter… »).
  2. **Types** : liste déroulante « Type » : Passage, Porte, Fenêtre, Coulissante ; essayer chacun, y compris sur un bord extérieur ; vérifier le dessin d'une fenêtre (deux traits) et d'une coulissante (deux vantaux décalés) ; l'arc et la charnière n'apparaissent que pour « Porte ».
  3. **Déplacer** : sélectionner une ouverture › « Déplacer » (le bouton s'enfonce, une consigne s'affiche, les traits possibles ressortent) › toucher le nouveau trait. Essayer un trait déjà occupé (message de refus, le mode reste actif), annuler en rappuyant sur « Déplacer », et un changement d'orientation (mur horizontal vers un mur vertical).
  4. **Report** : la confirmation indique maintenant la position obtenue dans chaque pièce (« mur de droite, ligne 2 sur 3 ») ; vérifier qu'elle correspond bien au résultat.
- [ ] **Relire `STRUCTURE_JSON.md`** (nouveau §2 bis : plan, géométrie, ouvertures) : correspond-il à ce que vous voulez transmettre à « Mes Voyages » ?
- [ ] **Répondre** : le panneau est-il assez compact ? Le déplacement vous convient-il ? Faut-il pouvoir **changer la longueur à partir de l'autre bout** de l'ouverture, ou **dupliquer** une ouverture ? Souhaitez-vous enchaîner sur les **catégories** (V026), ou d'autres évolutions d'abord ?

### (historique) À faire à la V024

- [ ] Enregistrer les fichiers de la V024, tester les ouvertures (testée : validée).

### (historique) À faire à la V023b

- [ ] **Enregistrer les fichiers de la V023b** (archive `V023b.zip`, liste dans `liste_fichiers_V023b.txt`) : **nouveau** `tests/test_jalon14.py` ; **remplacés** `js/features/furniture.js`, `js/ui/views/furniture.js`, `css/furniture.css`, `js/config.js`, `sw.js` (**racine**), `tests/test_jalon9_2.py` et les trois `.md`. Tout le reste est inchangé (**`tests/test_jalon14.py` est refait** : 62 tests). Vérifier que la version affichée est `V023b` (sinon Réglages › « Rechercher une mise à jour » puis « Mettre à jour »), puis mettre à jour la base `Contexte`.
- [ ] **Exporter une sauvegarde** de vos vraies données avant d'essayer (précaution habituelle).
- [ ] **Tester la V023** (écran déplié **et** replié), sur un meuble en Vue graphique : Actions › « Régler la grille… » › **Pieds** : Sans / Petits / Grands.
  1. **Petits** : comme avant ; un meuble qui avait « Avec » doit afficher « Petits ».
  2. **Grands** : pieds de la **même hauteur que le meuble** (moitié de la hauteur totale) ; avec **Dessous = 1 ou plus**, la bande se place **entre les pieds** ; y placer un emplacement (« Placer et dimensionner » ou case libre) ; essayer en écran replié.
  3. **Très grands** (par exemple une table sans tiroirs) : pieds à **75 % de la hauteur totale** ; vérifier qu'on peut toujours ajouter un emplacement (appui long sur une case libre, y compris entre les pieds) et un objet (menu « Actions »).
  4. **Meubles entièrement visibles** : avec les proportions Carré, Large ou Très large, le meuble (bandes et pieds compris) doit tenir en entier à l'écran, plié et déplié ; essayer aussi avec « Haut » (inchangé, la page défile).
- [ ] **Répondre** : les grands pieds (20 px de large, aux extrémités) vous conviennent-ils ? La bande « Dessous » plus étroite entre les pieds est-elle lisible (surtout avec plusieurs colonnes) ?
- [ ] **Préparer la V024** (ouvertures dans les pièces) : réponses aux questions de cadrage (largeur entière ou non, portes seules ou aussi fenêtres, symbole d'ouverture, purement visuel ou utile à la navigation), à donner dans la conversation de la V024. Les catégories (à la place des mots-clés) attendent votre réflexion.

### (historique) À faire à la V022a

- [ ] **Enregistrer les fichiers de la V022a** (archive `V022a.zip`, liste dans `liste_fichiers_V022a.txt`) : `css/components.css`, `js/config.js`, `sw.js` (**racine**), `tests/test_jalon13.py` et les trois `.md`. Vérifier que la version affichée est `V022a`, puis mettre à jour la base `Contexte`.
- [ ] **Tester** : le pictogramme du volet (rail et large) est bleu #043BB2, grand et lisible, sans fond coloré.
- [ ] **Répondre aux questions de la V024** (catégories) listées ci-dessous (inchangées), puis dire quand lancer la V023 (pieds).

### (historique) À faire à la V022

- [ ] **Enregistrer les fichiers de la V022** (archive `V022.zip` : `gestion_fichiers.py` les range ; liste dans `liste_fichiers_V022.txt`).
  - **Nouveau** : `tests/test_jalon13.py`.
  - **Remplacés** : `sw.js` (**à la racine**), `js/config.js`, `js/ui/icons.js`, `js/ui/views/location.js`, `js/ui/views/item.js`, `js/ui/views/furniture.js`, `css/base.css`, `css/layout.css`, `css/components.css`, `css/furniture.css` et les trois `.md`.
  - **Inchangés** : tout le reste (`index.html` aussi ; les anciens tests aussi).
- [ ] **Vérifier que la version affichée est `V022`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »), puis **mettre à jour la base `Contexte`** (supprimer les versions remplacées).
- [ ] **Vérifier `manifest.webmanifest`** : la copie présente dans la base `Contexte` indique encore `theme_color` `#16222A` (le test du jalon 6 attend `#043BB2`, valeur de la V020). Votre version en ligne doit déjà être à jour ; sinon, remplacez-la (et mettez à jour la copie de la base).
- [ ] **Exporter une sauvegarde** de vos vraies données avant d'essayer (précaution habituelle).
- [ ] **Tester la V022** (écran déplié **et** replié) :
  1. **Focus** : appuyer sur la loupe, l'engrenage, Retour : plus de carré semi-transparent après l'appui.
  2. **Boutons du détail** : un seul conteneur gris pour les deux rangées, séparées par un fin filet ; ▲ ▼ ronds (écran replié : deux groupes distincts, comme avant).
  3. **Marge du bas** : le plan 7 × 10 sur le Z Fold déplié n'est plus masqué par la barre des tâches (16 px de plus).
  4. **Volet** : bouton réduire / élargir bleu, de la hauteur de « Logement » (rail et large).
  5. **Icônes** : nouvelle icône « Actions » ; pictogrammes devant les commandes des menus (Actions, appui long sur une case, case libre, fiche d'un objet).
- [ ] **Répondre** : la marge de 16 px est-elle suffisante ? Les pictogrammes de « Ouvrir » (flèche entrant dans un cadre) et d'« Ajouter pièce » (plan avec « + ») vous conviennent-ils ? Pour préparer la V024 : **une seule ou plusieurs catégories par objet** ? **Où modifier la liste** (Réglages ?) ? **Que devient un objet dont on supprime la catégorie** (« Divers ») ? La saisie libre d'une catégorie doit-elle rester possible ?

### (historique) À faire à la V021

- [x] Enregistrer les fichiers de la V021 et tester (validée).

### (historique) À faire à la V020

- [ ] **Enregistrer les fichiers de la V020** (archive `V020.zip` : `gestion_fichiers.py` les range ; liste dans `liste_fichiers_V020.txt`).
  - **Nouveau** : `tests/test_jalon11.py`.
  - **Remplacés** : `index.html`, `sw.js` (**à la racine**), `manifest.webmanifest`, `js/config.js`, `js/main.js`, `css/base.css`, `css/layout.css`, `css/components.css`, `css/furniture.css`, `js/ui/icons.js`, `js/ui/components/longpress.js`, `js/ui/components/detailbar.js`, `js/ui/views/browse.js`, `js/ui/views/searchbar.js`, `js/ui/views/furniture.js`, `js/ui/views/location.js`, les **15** anciens `tests/test_jalon*.py` et les trois `.md`.
  - **Inchangés** : tout le reste.
- [ ] **Vérifier que la version affichée est `V020`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »), puis **mettre à jour la base `Contexte`**.
- [ ] **Exporter une sauvegarde** de vos vraies données avant d'essayer (précaution habituelle).
- [ ] **Tester la V020** (écran déplié **et** replié) :
  1. **En-tête** : bandeau bleu `#043BB2` ; Retour, loupe et engrenage en pictogrammes ; la loupe affiche / masque le champ de recherche ; pastilles (orange / jaune) sur l'engrenage.
  2. **Plan en consultation** : plus de cases pointillées ; un appui long n'importe où dans le plan (hors case) ouvre le menu de la case libre la plus proche ; créer une pièce / un emplacement ainsi.
  3. **Modifier le plan** : cases en pointillés ; plus de texte d'explication, mais un bouton « ? » qui l'affiche.
  4. **Groupes de boutons** dans l'en-tête du détail : arborescence (afficher/masquer, ▲ ▼) et commandes (Actions, Liste/Plan, Agrandir, Modifier).
  5. **Arborescence** : bouton « afficher / masquer » ; bouton « élargir / réduire » dans le volet (icônes) ; flèche de dépliement dans le rail ; **écran replié** : le bouton ouvre le volet par-dessus l'écran (se ferme par un appui à côté, Échap ou le choix d'un élément).
- [ ] **Répondre** : la solution pour l'arborescence (deux boutons distincts : afficher/masquer et largeur) vous convient-elle ? Le bouton d'arborescence, placé dans l'en-tête du détail, est absent des écrans Recherche et Réglages : est-ce gênant (sur écran replié notamment) ? Le niveau 0 en bleu partout vous plaît-il ?

### (historique) À faire à la V018b / V018a / V018

- [ ] **Enregistrer les fichiers de la V018** (archive `V018.zip` : `gestion_fichiers.py` les range ; liste dans `liste_fichiers_V018.txt`).
  - **Nouveau** : `tests/test_jalon9_4.py`.
  - **Remplacés** : `sw.js` (**à la racine**), `index.html`, `js/config.js`, `css/layout.css`, `css/components.css`, `js/ui/components/detailbar.js`, `js/ui/views/browse.js`, `js/ui/views/location.js`, `js/ui/views/furniture.js`, tous les tests `tests/test_jalon*.py` et les trois `.md`.
  - **Important** : `js/features/furniture.js` **n'est pas dans l'archive** (inchangé depuis la V017 : gardez celui de GitHub). `js/ui/views/furniture.js` est la V017 que vous m'avez fournie, modifiée pour la V018.
  - **Inchangés** : tout le reste (`css/furniture.css`, `js/ui/components/bubble.js`, `contextmenu.js`…).
- [ ] **Vérifier que la version affichée est `V018`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »).
- [ ] **Mettre à jour la base `Contexte`** avec les fichiers V018 (supprimer les versions remplacées ; remplacer aussi les anciennes copies de `js/features/furniture.js` par la V017 et supprimer les doublons).
- [ ] **Tester la V018** : l'application s'ouvre sur le plan du logement (tient dans l'écran ?) ; bouton « ➔ Liste » en haut à gauche du plan et bascule en liste (« ➔ Plan ») ; bouton Agrandir / Ajuster (icône) en haut à droite ; même chose dans une pièce et dans un meuble ; bouton « Arborescence » de l'en-tête : rail › masquée › large ; écran replié ; le recouvrement du coin du plan par les boutons vous gêne-t-il ?
- [ ] **Répondre** : position des boutons flottants à votre goût ? rail par défaut OK ? Faut-il mémoriser les 3 états seulement ou aussi les remettre au rail à chaque démarrage ?

### (historique) À faire à la V017

- [ ] **Enregistrer les fichiers de la V017** (archive `V017.zip` : `gestion_fichiers.py` les range ; liste dans `liste_fichiers_V017.txt`).
  - **Nouveau** : `tests/test_jalon9_3bis.py`.
  - **Remplacés** : `sw.js` (**à la racine**), `js/config.js`, `js/features/furniture.js`, `js/ui/views/furniture.js`, `js/ui/views/location.js`, `css/furniture.css`, `tests/test_jalon7.py`, `tests/test_jalon8.py`, `tests/test_jalon9_2.py` et les trois `.md`.
  - **Inchangés** : tout le reste (`index.html` aussi : aucun nouveau script).
- [ ] **Vérifier que la version affichée est `V017`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »).
- [ ] **Mettre à jour la base `Contexte`** avec les fichiers V017 (supprimer les versions remplacées).
- [ ] **Tester la V017** : dans le plan du logement, le bandeau à droite d'une pièce et « Ouvrir » du menu mènent à la même situation (en-tête de la pièce, ▲ pour remonter, Retour) ; sur une petite pièce (par ex. grille 7 × 10) le bandeau a disparu et toute la case ouvre le menu ; même chose dans une pièce (meubles) et dans un meuble ; Vue graphique sur un tiroir ou une boîte qui contient des sous-emplacements (commutateur Liste / Vue graphique, placement, « + ») ; pendant « Placer et dimensionner » le bandeau est masqué ; écran déplié et replié.
- [ ] **Répondre** : le seuil de masquage du bandeau (case de moins de 85 px) vous convient-il ? Faut-il élargir ou garder le bandeau à 44 px ? Remarques pour l'étape 9.4 (plan en vue d'accueil) ?

### (historique) À faire à la V016

- [x] **Enregistrer les fichiers de la V016** (archive `V016.zip` : `gestion_fichiers.py` les range).
  - **Nouveaux** : `js/ui/components/bubble.js`, `tests/test_jalon9_3.py`.
  - **Remplacés** : `index.html`, `sw.js` (**à la racine**), `js/config.js`, `js/main.js`, `css/components.css`, `css/furniture.css`, `js/ui/components/detailbar.js`, `js/ui/views/location.js`, `js/ui/views/item.js`, `js/ui/views/furniture.js`, `tests/test_jalon2.py`, `test_jalon3.py`, `test_jalon6bis.py`, `test_jalon7.py`, `test_jalon8.py`, `test_jalon9.py`, `test_jalon9_2.py` et les trois `.md`.
  - **Inchangés** : tout le reste.
- [x] **Vérifier que la version affichée est `V016`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »).
- [x] **Mettre à jour la base `Contexte`** avec les fichiers V016 (supprimer les versions remplacées ; en profiter pour supprimer les doublons `js/ui/views/furniture.js`, `location.js` V012, `events.js`, `test_jalon6bis.py`).
- [x] **Tester la V016** : sur un meuble, une pièce, le logement et une fiche d'objet : ℹ️ juste après le nom (info-bulle) ; libellé de catégorie à la suite du nom (tester un nom très long pour voir le chevron) ; menu « Actions » déroulant ; Liste / Plan sous les flèches ; hauteur du bandeau ; écran déplié et replié.
- [x] **Répondre** : le contenu de l'info-bulle vous convient-il ? Les boutons Liste / Plan (32 px) sont-ils assez faciles à toucher ? L'écran replié (titre plus petit) est-il lisible ? Remarques pour l'étape 9.4 (plan en vue d'accueil) ?

### (historique) À faire à la V015a
- [ ] **Enregistrer les fichiers de la V015a** (archive `V015a.zip`) : `js/ui/views/furniture.js`, `js/config.js`, `sw.js` (racine), `tests/test_jalon9_2.py` et les trois `.md` (le reste est inchangé). Corrige l'ouverture d'une pièce qui affichait un meuble en bas. Puis vérifier la version `V015a`.

- [ ] **Enregistrer les fichiers de la V015** (archive `V015.zip` : `gestion_fichiers.py` les range ; liste dans `liste_fichiers_V015.txt`).
  - **Nouveaux** : `js/ui/components/contextmenu.js`, `tests/test_jalon9_2.py`.
  - **Remplacés** : `index.html`, `js/main.js`, `css/furniture.css`, `js/config.js`, `js/ui/views/furniture.js`, `sw.js` (**à la racine**), `tests/test_jalon7.py`, `tests/test_jalon8.py`, `tests/test_jalon9.py` et les trois `.md`.
  - **Attention** : `index.html` et `js/main.js` ont été reconstitués à partir des copies de la base `Contexte` (V009) en y ajoutant les lignes de `furniture` (V010) et de `contextmenu` (V015). **Comparez-les avec vos versions en ligne avant de remplacer** (seules ces lignes doivent différer).
  - **Inchangés** : tout le reste.
- [ ] **Vérifier que la version affichée est `V015`** (sinon, Réglages › « Rechercher une mise à jour » puis « Mettre à jour »).
- [ ] **Mettre à jour la base `Contexte`** avec les fichiers V015 (supprimer les versions remplacées). Mettre aussi à jour `js/core/store.js`, `js/core/models.js`, `js/features/backup.js`, `js/ui/views/browse.js` et `js/features/furniture.js` si leurs copies sont anciennes (non modifiés par la V015).
- [ ] **Tester la V015** : écran « Logement » › « Plan » : toucher une pièce ouvre un menu près d'elle (« Ouvrir » en tête, en gras) ; essayer chaque commande (Modifier, Ajouter un objet ici, Dupliquer, Supprimer…) ; « Placer et dimensionner » : pavés de flèches en bas, « Grille… », « Terminer » ; bouton « + » en bas à droite (ajouter une pièce, régler la grille) ; mêmes gestes dans une pièce et dans un meuble (vue graphique) ; écran déplié et replié.
- [ ] **Répondre** : l'ordre et le nom des commandes du menu vous conviennent-ils ? Le menu cache-t-il trop le plan ? Le « + » et le pavé de flèches sont-ils bien placés ? Autre remarque pour préparer l'étape 9.3 (infobulles ℹ️) ?

### (historique) À faire à la V014

- [ ] Enregistrer les fichiers de la V014, tester le plan ajusté à l'écran (testée : validée).

### (historique) À faire à la V013

- [ ] Enregistrer les fichiers de la V013, tester le plan du logement (testé : très satisfait).

### (historique) À faire à la V012

- [ ] Enregistrer les fichiers de la V012, tester l'échange d'emplacements, les pavés de flèches et le défilement conservé (testée : fluide).

### (historique) À faire à la V008

- [ ] **Enregistrer les fichiers de la V008** (archive `V008.zip` : le script `gestion_fichiers.py` les range dans leurs dossiers ; la liste complète est dans `liste_fichiers_V008.txt`).
  - **Nouveaux** : `manifest.webmanifest`, `sw.js` (à la racine), `js/pwa.js`, `icons/` (4 PNG), `tests/test_jalon6.py`.
  - **Remplacés** : `index.html`, `css/components.css`, `js/config.js`, `js/main.js`, `js/ui/views/settings.js`, `js/ui/views/location.js` et les trois `.md`.
  - **Inchangés** : tout le reste.
- [ ] **Vérifier que la version affichée est `V008`** (si c'est encore `V007`, attendre 1 à 2 minutes après l'envoi sur GitHub, puis Réglages › « Rechercher une mise à jour »).
- [ ] **Mettre à jour la base `Contexte` du Projet** avec les fichiers V008 (les fichiers V007 remplacés ne doivent pas rester). Les icônes PNG n'ont pas besoin d'y être.
- [ ] **Tester le Jalon 6** (sur l'adresse GitHub Pages, en https) :
  1. Ouvrir le site, laisser charger, aller dans Réglages : la section « Application hors ligne » indique « Cache actif : rangement-V008 ».
  2. **Mode avion** : couper les données et le Wi-Fi, rouvrir l'application (navigateur ou icône installée) : elle doit s'ouvrir avec toutes vos données, et la recherche doit fonctionner.
  3. **Installer** sur le Z Fold : menu du navigateur › « Installer l'application » / « Ajouter à l'écran d'accueil » (ou bouton « Installer l'application » des Réglages s'il apparaît). Vérifier l'icône (les versions maskable sont découpées en rond/carré arrondi : dites-moi si le rendu vous gêne) et l'ouverture en plein écran, écran déplié et replié.
  4. **Mise à jour** : à la prochaine livraison, après envoi sur GitHub, ouvrir l'application : une pastille ● doit apparaître sur « Réglages » ; Réglages › « Mettre à jour » recharge l'application avec la nouvelle version, données intactes.
  5. « Vider le cache de l'application » : confirmation, rechargement, données intactes.
  6. Aperçu QEdit (`file://`) : Réglages indique que le mode hors ligne n'est pas disponible ; l'application fonctionne normalement.
- [ ] **Exporter une sauvegarde** de vos vraies données avant d'installer (précaution habituelle).
- [ ] **Poursuivre la liste des évolutions ergonomiques** (Jalon 6 bis) et la transmettre au lancement de cette étape ; répondre à la **question ouverte** (rappel de sauvegarde) de `roadmap-et-avancement.md`.

## À faire avant la première livraison de code (Jalon 1)

- [ ] **Créer le dépôt GitHub public** (ex. `rangement`) et activer GitHub Pages sur la branche principale.
- [ ] **Ajouter dans ce dépôt** les trois fichiers `.md` (à la racine).
- [ ] **Retenir l'adresse du site** (`https://<ton-compte>.github.io/rangement/`) : les données du `localStorage` sont liées à cette adresse.

## À faire de façon récurrente

- [ ] À chaque livraison : enregistrer **tous** les fichiers fournis (remplacer les anciens) et vérifier que le numéro de version affiché dans l'appli correspond (la version de `sw.js` suit celle de l'application).
- [ ] Après saisie de données importantes : **exporter une sauvegarde JSON** (à partir du Jalon 5) et la ranger hors de l'appareil.
- [ ] Après une mise à jour de l'appli installée : accepter la mise à jour proposée (bouton « Mettre à jour ») et vérifier la version affichée.

## Historique des versions

| Version | Date (Paris) | Changement |
|---|---|---|
| V001 | 22/10/2026 16:10 | Création du document |
| V002 | 22/10/2026 16:46 | Tâches V001 cochées, nouvelles tâches (GitHub, PWA), 2 questions |
| V003 | 22/10/2026 21:39 | Jalon 1 livré : tâches de test (QEdit, Z Fold) et d'installation des fichiers |
| V003a | 23/10/2026 00:27 | Procédure de diagnostic de l'écran vide ; 4 fichiers à remplacer |
| V004 | 23/10/2026 11:37 | Jalon 2 livré : fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V005 | 23/10/2026 23:50 | Jalon 3 livré : fichiers à enregistrer, tests de la gestion des objets, base Contexte à mettre à jour |
| V006 | 24/10/2026 13:10 | Jalon 4 livré : fichiers à enregistrer, tests de la recherche et des règles des objets, base Contexte à mettre à jour |
| V007 | 24/10/2026 22:30 | Jalon 5 livré : fichiers à enregistrer, première sauvegarde des données, tests de l'export / import, base Contexte à mettre à jour |
| V008 | 25/10/2026 00:52 | Jalon 6 livré : fichiers à enregistrer, tests de la PWA (hors ligne, installation, mise à jour), base Contexte à mettre à jour |
| V009 | 25/10/2026 16:10 | Jalon 6 bis livré : fichiers à enregistrer, tests des évolutions ergonomiques, base Contexte à mettre à jour |
| V010 | 26/10/2026 15:33 | Jalon 7 livré : fichiers à enregistrer, tests de la vue graphique des meubles, base Contexte à mettre à jour |
| V011 | 30/10/2026 00:22 | Jalon 7 : grille de placement des meubles ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V012 | 31/10/2026 14:31 | Jalon 7 : échange d'emplacements, pavés de flèches, défilement conservé ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V013 | 01/11/2026 12:00 | Jalon 8 livré : plan du logement ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V014 | 02/11/2026 22:47 | Jalon 9 étape 1 : plan ajusté à l'écran, plan d'une pièce ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V015 | 05/11/2026 02:30 | Jalon 9 étape 2 : menu contextuel, bouton « + », grille en boîte de dialogue ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V015a | 05/11/2026 | Correctif du niveau inférieur du plan ; fichiers à enregistrer (voir liste) |
| V016 | 06/11/2026 12:00 | Jalon 9 étape 3 : ℹ️, Actions déroulant, en-tête figé enrichi ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V017 | 08/11/2026 01:30 | Préalable au 9.4 : navigation unique, bandeau masqué sur les cases étroites, Vue graphique à tous les niveaux ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V018 | 10/11/2026 21:05 | Étape 9.4 : plan en accueil, boutons flottants, arborescence à trois états ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V018a | 12/11/2026 21:50 | Correctif des tests sous Windows ; fichiers à enregistrer (voir liste) |
| V018b | 13/11/2026 02:25 | Tests : serveur de test silencieux sur les connexions coupées ; fichiers à enregistrer (voir liste) |
| V019 | 17/11/2026 07:12 | Jalon 10 : pictogrammes, appui simple / long, cases libres, mode « Modifier le plan », bandeaux resserrés, rail au démarrage ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V020 | 20/11/2026 22:57 | Jalon 11 : couleur #043BB2, en-tête en pictogrammes, recherche masquée, groupes de boutons, aide « ? », cases libres invisibles, volet d'arborescence ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V021 | 24/11/2026 01:46 | Jalon 12 : pictogrammes des commandes, volet d'arborescence plus étroit ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V022 | 25/11/2026 22:35 | Jalon 13 : ajustements d'interface ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V022a | 26/11/2026 02:45 | Correctif du pictogramme du volet d'arborescence ; fichiers à enregistrer (voir liste) |
| V023 | 27/11/2026 00:35 | Jalon 14 : pieds « petits / grands » ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V023a | 27/11/2026 00:50 | Correctif jalon 14 : grands pieds = moitié de la hauteur totale, « très grands » (75 %) ; mêmes fichiers que la V023 |
| V023b | 27/11/2026 01:20 | Correctif jalon 14 : meubles non « Haut » entièrement visibles à l'écran ; mêmes fichiers que la V023a |
| V024 | 28/11/2026 10:30 | Jalon 15 : ouvertures (passages, portes) sur les plans, report logement ↔ pièce ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V025 | 29/11/2026 12:00 | Jalon 16 : ouvertures — panneau compact, fenêtres et coulissantes, déplacer, aperçu des reports ; `STRUCTURE_JSON.md` ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V025a | 30/11/2026 10:00 | Correctif : dessin des fenêtres et coulissantes ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V025b | 30/11/2026 22:00 | Correctif : cadre du plan intact autour des fenêtres, jeu autour des meubles dans les pièces ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
| V025c | 01/12/2026 10:00 | Correctif : cadre du logement / murs d'une pièce ; fichiers à enregistrer, tests, base Contexte à mettre à jour |
