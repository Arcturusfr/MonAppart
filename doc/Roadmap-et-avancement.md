<!--
  Roadmap-et-avancement.md — Application « MonAppart » (ex-Rangement)
  Version appli : V055a
  Horodatage : 2027-01-02 13:44 (heure de Paris)
  Résumé : V055a : correctif — la « Jonction » ne laisse plus de bout de cloison contre les murs perpendiculaires. V055 : nouveau type d’ouverture « Jonction » (cloison supprimée sur tout le côté des cases, sans montants). V054 : bandeau du détail sur une ligne (▲ ou arborescence + fil d’Ariane, titre tactile, boutons ; Plan/Liste tout à droite) ; ▼, « i » et chevron du type supprimés. V053a : correctif — l’icône du bouton « Vue d’ensemble » s’affiche de nouveau en écran déplié. V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052b : correctif — l’importation conserve l’icône, le libellé court et la position du nom des pièces. V052a : repère de menu plus visible, icône de pièce à la position choisie pour le nom, pastilles d’alerte à l’intérieur du bouton Réglages. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V051a : nom agrandi sur le plan du logement pour les pièces d’au moins 3 × 3 cases. V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V050 : arborescence — icônes de pièce agrandies (rail et volet déployé), libellé court de 6 caractères sous l’icône dans le rail, alerte non bloquante si même icône et même libellé. V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V048 : logement en accès direct dans le rail, triangles de l’arborescence agrandis, bandeau du détail corrigé en écran déplié. V047a : icônes de pièce couloir, débarras, placard et colonne montante. V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V046b : modules du tableau élargis pour les numéros à 2 chiffres. V046a : correction du défilement du tableau (les premiers modules étaient inaccessibles). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045a : tableau par défaut dans l’ordre réel (disjoncteur général en haut, une rangée alignée dessous, 10 fusibles). V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V044 : fenêtre d’infos sur les équipements hors mode « Modifier ». V043 : édition dans la pièce, fenêtre déplaçable. V042a : correctifs de l'alignement — l'espace entre deux cases n'est plus sauté (repère continu à travers les espaces), aimantation limitée à l'alignement exact sur les autres équipements (plus de murs ni de centre des cases), flèches arrêtées sur l'abscisse / l'ordonnée d'un autre équipement croisé. V042 : couches techniques = dessin libre posé sur le plan (`x`, `y` en pas de 1/20 de case, `schemaVersion` 5, migration de `row`/`col`/`fx`/`fy`), alignement exact, plus de cartouche, plan d'une pièce = même dessin à une autre échelle ; pavé de flèches en croix ; confirmation avant de supprimer un équipement. V041 : positions indépendantes de l'échelle (`fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4, migration depuis la plage utile de la v3), micro-déplacement continu d'une case à l'autre, report exact vers le plan d'une pièce. V040a : micro-déplacement (cran de 6 px à l'écran divisé par le zoom du navigateur, répétition en appui prolongé, plus de limite aux murs : le centre reste dans la case) ; la fenêtre flottante ne cache plus l'équipement sélectionné. V040 : position continue des équipements dans leur case (`fx`, `fy` ; `schemaVersion` 3, migration de `side`), aimantation et alignement, micro-déplacements, cartouche seulement en cas de recouvrement. V039 : couches Électricité / Eau affichées dans le plan d'une pièce (lecture seule). V038 : grille des cases visible en modification des couches techniques, zones tactiles agrandies avec sélection de l'équipement le plus proche, appui à vide neutralisé (plus de navigation vers la pièce). V037a : plan en taille réelle (« Agrandir ») — le défilement horizontal du cadre est conservé à chaque redessin (il re… V037 : navigation des couches techniques — fenêtres d'ajout et de modification flottantes (plan non redimensionné, à demi-large… V036 : coudes (électricité et eau). V035 : couche Eau livrée (raccordements et appareils, réseaux imposés par le type). avancement du projet et étapes futures ; V034 : position en clair des équipements ; V033 : cartouche par case, suppression des liens, « Retour » partout, bouton « Modifier » collant ; V032 : circuits, panneau d'édition compact, prises 2P+T, bandeau déplié sur une ligne ; V031 : couche Électricité (édition + calque sur le plan du logement).
-->

# MonAppart — Roadmap et avancement

## Principes retenus
- Plans **synoptiques** (proportions globales, repères visuels), pas des plans métriques.
- **Plan** = socle commun, neutre vis-à-vis des autres couches ; **Objets**, **Électricité**, **Eau** = couches superposées. Les interactions entre couches seront précisées en avançant.
- PWA 100 % statique, hors ligne, vanilla ; conçue pour ZFold (1 et 2 volets).
- Éléments de couche (nœuds) **sans rattachement explicite à une pièce** : la pièce se déduit de leur position dans le logement. Une prise est « 2P+T », « 2P (sans terre) » ou « sortie de câble ».
- Éléments de couche : **dessin libre** posé sur le plan, position `x`, `y` en pas de 1/20 de case (V042) ; pas de cartouche, l'utilisateur évite les superpositions ; l'élément sélectionné affiche des repères d'alignement.
- **Circuits** : un équipement est « Hors circuit » par défaut ; deux équipements ne peuvent être reliés que s'ils sont sur le même circuit (le sans-circuit prend celui de l'autre, une alerte demande confirmation pour changer un circuit existant) ; tableaux et boîtes de dérivation peuvent avoir plusieurs circuits.
- **Eau** : on distingue les **raccordements** (arrivée générale, vanne, point d'eau froide / chaude = piquage, point d'évacuation) des **appareils** (lavabo, douche, baignoire, WC, évier, lave-linge, lave-vaisselle, chauffe-eau). Les **réseaux** (eau froide, eau chaude, évacuation) sont imposés par le type de raccordement ; un appareil est multi-réseaux ; une liaison n'est possible qu'entre équipements ayant un réseau en commun.
- Barre des couches placée en haut (la barre Android masque le bas de l'écran). Vue 3D = menu de sélection, jamais un écran d'édition.

## Fait
| Version | Contenu |
|---|---|
| V026 | Renommage « Rangement » → « MonAppart » (interface, manifeste PWA). |
| V027 | Barre de sélection des couches, couleur d'en-tête par couche, couche active mémorisée ; masquage des objets en vue liste sur « Plan ». |
| V027a | Recherche sur sa propre ligne, pleine largeur, en écran déplié. |
| V028 | Vue graphique (plans et meubles) filtrée par couche : compteurs, liste et commandes d'ajout d'objets masqués sur « Plan ». |
| V029 | Vue d'ensemble 3D des couches (plaques SVG empilées, lecture seule, un appui choisit la couche). |
| V030 | Modèle de données v2 (`schemaVersion: 2`) : `plan.layers.<id> = { nodes[], links[] }` ; types de nœuds Électricité (prise classique / sortie de câble) et Eau ; migration v1 → v2 au chargement et à l'import (copie `premigration`), validation, export/import. Aucune interface nouvelle. |
| V031 | Couche Électricité sélectionnable : `features/network.js` (ajout, modification, déplacement, suppression avec ses liens, liens / circuits), calque SVG sur le plan du logement (`ui/views/network.js`, `css/network.css`), mode « Modifier l'électricité » (types : tableau, prise classique / sortie de câble, interrupteur, point lumineux, boîte de dérivation ; nom, circuit), champ `side` (mur de la case), `setGrid` refusé si des éléments sortiraient de la grille. |
| V032 | Circuits : champ « Circuit » (liste des circuits existants, « Hors circuit » par défaut), liaison refusée entre circuits différents (alerte pour changer le circuit, menu de choix pour un tableau / une boîte de dérivation), tableau et boîte de dérivation multi-circuits ; prises 2P+T / 2P (remplace « classique ») / sortie de câble ; panneau d'édition compact (liste déroulante des équipements, aide ⓘ) ; équipements d'un même cartouche plus espacés ; bandeau du volet détail sur une seule ligne en écran déplié. |
| V033 | Tous les équipements d'une même case dans un seul cartouche (rangée ordonnée selon le mur) ; suppression d'un lien : menu « Liens (n) » et cercle autour des équipements déjà reliés en mode Relier ; « Retour » dans tous les panneaux (plus de « Terminer ») ; le bouton « Modifier l'électricité » ouvre et ferme le mode et reste visible au défilement (barre collante sous l'en-tête figé). |
| V034 | Position en clair d'un équipement (menu « Liens », info-bulles) : un mur n'est nommé que si le bord de la case est une vraie limite de la pièce (mitoyenneté indiquée), sinon « dans la pièce (côté …) » ; « regroupé avec n autres » quand le cartouche mélange des murs. |
| V035 | Couche Eau sélectionnable : raccordements (arrivée générale, vanne froide / chaude, point d'eau froide / chaude, point d'évacuation) et 8 appareils ; réseaux imposés par le type ; liaison refusée sans réseau commun (choix du réseau s'il y en a plusieurs) ; eau chaude en rouge et en forme pleine, évacuation en tirets-points ; changer d'équipement supprime après confirmation les liens devenus impossibles ; pas de champ Circuit pour l'eau. |
| V036 | Équipement « Coude » (point de passage) pour l'électricité et l'eau (eau : froide / chaude / évacuation) : petit point plein hors cartouche, sans position dans les libellés ; sert aussi de piquage. |
| V037 | Navigation des couches Électricité / Eau : « Modifier » seul ouvre et ferme le mode ; fenêtres d'ajout (rond vert « + ») et de modification flottantes, sans déplacer ni redimensionner le plan (défilement minimal pour ne pas masquer l'équipement sélectionné) ; moitié de largeur et alignées à gauche en écran déplié ; « Retour » remplacé par « Ok » vert (ferme la fenêtre, annule Déplacer / Relier en cours, garde le mode) ; bouton « + » dans la barre du haut pour rouvrir la fenêtre d'ajout. |
| V037a | Plan en taille réelle (« Agrandir ») : le défilement horizontal du plan n'est plus perdu quand on sélectionne un équipement ; l'équipement sélectionné est ramené dans la zone visible, hors de la fenêtre flottante. |
| V038 | Précision des couches techniques, palier 1 (lisibilité) : grille des cases visible en mode « Modifier » (pointillés, croix au centre) ; zones tactiles de 44 px (réduites si la case est petite) avec sélection de l'équipement le plus proche du doigt, un nouvel appui sur la sélection passant à un voisin ; appui à vide sans effet quand la fenêtre d'ajout est fermée, et les cases du plan du logement n'ouvrent plus la pièce pendant la modification d'une couche technique. |
| V039 | Précision des couches techniques, palier 3 (lecture seule) : la couche Électricité ou Eau active s'affiche dans le plan d'une pièce (équipements, liens, noms) ; la pièce reprend ses cases du logement et les équipements y sont posés comme sur le plan du logement, avec les mêmes cartouches ; un lien vers un équipement d'une autre pièce s'arrête au bord de la pièce ; aucun appui capté (les meubles restent cliquables), la modification reste sur le plan du logement. |
| V040 | Précision des couches techniques, palier 2 : position continue dans la case (`fx`, `fy`, `schemaVersion` 3, migration automatique de `side` avec copie de sécurité) ; aimantation sur les murs, le centre et les tiers (les tiers si la case est assez grande) puis alignement sur les autres équipements ; flèches « Ajuster » (cran de 5 % de la case) ; cartouche seulement quand deux équipements se recouvrent ; plan d'une pièce : position convertie exactement depuis la case du logement ; anneau en pointillés sur les équipements alignés avec la sélection. |
| V040a | Correctifs du micro-déplacement : cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur, donc plus fin quand on zoome), répétition en appui prolongé sur une flèche, plus de limite aux murs (seul le centre de l'équipement reste dans sa case ; le symbole peut dépasser) ; la fenêtre flottante ne cache plus l'équipement sélectionné : le plan défile à chaque changement de position (sélection, déplacement, micro-déplacement) et la marge de défilement est augmentée. |
| V041 | Positions indépendantes de l'échelle : `fx`, `fy` = fraction de la case entière (plus de marge de 13 px, qui faisait dépendre la position de la taille d'affichage : report faux vers les pièces, alignements impossibles) ; `schemaVersion` 4, migration automatique (copie de sécurité) ; micro-déplacement continu d'une case à la voisine ; aimantation sur les murs, le centre et les tiers de la case ; cartouche inchangé (seulement en cas de recouvrement à l'écran) ; plan d'une pièce : position exactement proportionnelle. |
| V042 | Les couches techniques deviennent un **dessin libre** posé sur le plan : chaque équipement a une position `x`, `y` en pas de 1/20 de case (entiers, `schemaVersion` 5, migration automatique avec copie de sécurité) ; alignement exact (même `x` ou même `y`), aimantation sur les murs, le centre des cases et les autres équipements ; plus de cartouche ni de regroupement (les superpositions sont à la charge de l'utilisateur) ; plan d'une pièce : même dessin à une autre échelle ; pavé de 4 flèches en croix (cran ≈ 6 px à l'écran, jamais moins d'un pas) ; corbeille en haut de la fenêtre de modification avec confirmation avant suppression. |
| V042a | Correctifs de l'alignement : les cases comptent avec l'espace qui les sépare, donc le micro-déplacement ne saute plus l'espace entre deux cases (repère continu) ; l'aimantation du toucher ne porte plus que sur l'alignement exact avec un autre équipement (suppression de l'aimantation sur les murs et le centre des cases, qui écartait des positions et volait les alignements) ; une flèche s'arrête sur l'abscisse (ou l'ordonnée) d'un autre équipement qu'elle croise, pour que l'alignement exact soit toujours atteignable. |

| V043 | Édition des couches Électricité / Eau dans le plan d’une pièce (ajout, déplacement, liens, flèches bornées à la pièce) ; fenêtre d’édition déplaçable par sa poignée (position gardée pendant la session, double appui pour la remettre en bas). |
| V044 | Hors mode « Modifier », un appui sur un équipement Électricité / Eau (sauf coude) ouvre une fenêtre d’infos déplaçable (position, circuit ou réseau, liens) ; pièces et meubles restent cliquables autour. Corrige aussi le double dessin de la couche dans le plan d’une pièce. |
| V045 | Circuits en objets avec identifiant (`schemaVersion` 6, migration automatique) ; tableau électrique par défaut affiché en plein écran (lecture seule) ; « Ok » de la fenêtre d’infos lisible. |
| V045a | Tableau par défaut conforme au tableau réel : disjoncteur général en haut ; dessous sonnerie, 8 fusibles, contacteur 3 voies du ballon, interrupteur et ses 2 fusibles (10 fusibles). |
| V046 | Tableau modifiable : circuit, intensité et section par fusible, caractéristiques du disjoncteur général ; rappel de défilement ; bouton « Tableau » ; fusible indiqué dans la fenêtre d’infos. |
| V046a | Correction du défilement du tableau : le centrage du disjoncteur général s’appliquait aussi à la grande rangée. |
| V046b | Modules du tableau élargis : « Fusible n° 10 » tient sur une ligne. |
| V047 | Icônes dans l'arborescence : au choix pour les pièces (16, carré par défaut), maison pour le logement, automatiques selon le type pour les autres emplacements. |
| V047a | 4 icônes de pièce en plus (20 au total) : couloir, débarras, placard, colonne montante. |
| V048 | Rail : accès direct au logement ; triangles déployer/replier nettement agrandis (rail élargi à 88 px) ; écran déplié : le bandeau du détail ne s'écrase plus. |
| V049 | Triangles de l'arborescence réduits ; type « Zone » (objets hors meubles, contour en pointillés, sans contrainte) ; position du nom dans les plans (gauche par défaut, droite, haut, bas, centre). |
| V050 | Arborescence : icônes de pièce agrandies (rail et volet déployé), libellé court sous l’icône dans le rail, alerte non bloquante si même icône et même libellé. |
| V051 | Plan du logement : pièces claires, cloisons, murs extérieurs épais, ombre, fond extérieur distinct ; libellé court de 7 caractères. |
| V051a | Nom agrandi pour les grandes pièces (au moins 3 × 3 cases) sur le plan du logement. |
| V052 | Plan en entier (3 tailles par menu), ouverture sur le plan, « Élec », largeur fixe du bouton de couche, repère ▾. |
| V052a | Repère de menu plus visible, icône de repli à la position du nom, pastilles dans le bouton Réglages. |
| V052b | Correctif : l’importation conserve icône, libellé court et position du nom des pièces. |
| V053 | Refonte des menus, lot 1 : en-tête sur une ligne ; écran replié : menu de couche et bouton d’arborescence dans l’en-tête. |
| V053a | Correctif : icône du bouton « Vue d’ensemble » en écran déplié. |
| V054 | Refonte des menus, lot 2 : bandeau du détail sur une ligne. |
| V055 | Type d’ouverture « Jonction » (pièces en L). |
| V055a | Correctif : plus de bout de cloison aux extrémités d’une jonction. |

## Précision des couches techniques (décisions)
- La grille de cases est conservée. Palier 1 = V038 (lisibilité). **Palier 2** (V040 livré) : position continue dans la case (`fx`, `fy`, `schemaVersion` 3 puis 4 en V041), aimantation sur murs / centre / tiers, micro-déplacements par flèches, alignement sur les autres équipements, migration de `side` vers les coordonnées. **Palier 3** : couches Électricité / Eau affichées dans le plan d'une pièce (V039 : lecture seule livrée ; édition dans la pièce à étudier ensuite).
- Chevauchements inacceptables (sauf pendant un déplacement) : le cartouche est conservé seulement quand on ne peut pas faire autrement (ex. interrupteur au-dessus d'une prise) ; un cartouche d'aspect différent regrouperait des équipements connexes (ex. vannes EC et EF d'un robinet). Réseaux longeant un mur : à étudier au palier 2 si le dessin reste simple.

## À faire — étapes principales
- Refonte des menus : V056 crayon unique ; V057 fenêtres flottantes et vocabulaire.
- **Plus tard** : espaces extérieurs (balcon, loggia, terrasse) hors des murs extérieurs (aucun dans le logement actuel).
Évolutions d'ergonomie et de navigation en cours (V047 : arborescence). Avant le filtre par réseaux :
- **Après les évolutions d'ergonomie** : ajouter, supprimer, déplacer des modules et des rangées du tableau.

Ensuite :
1. **Statut existant / projet** des équipements (eau d'abord, électricité ensuite si pertinent) pour étudier des modifications (ex. salle de bains).
2. **Comportement entre couches** : fond de plan en transparence, affichage de plusieurs couches à la fois, report logement ↔ pièce pour les éléments de couche (dont leur affichage dans le plan d'une pièce).

## Points de vigilance (V055)
- Un export contenant une jonction, importé dans une version antérieure, la transforme en porte sans arc.

## Points de vigilance (V037)
- Fenêtres en position fixe : contrôler sur l'appareil le bas de l'écran (barre Android), la largeur en écran déplié, la liste de suggestions des circuits et le clavier à l'écran.
- (V038) Appui à vide sans fenêtre d'ajout ni sélection : ne fait plus rien (il ouvrait la pièce) ; pour ouvrir une pièce, quitter le mode avec « Modifier ».

## Points de vigilance (V045)
- Exporter une sauvegarde avant la mise à jour (un export V045 ne s’importe pas dans une version antérieure).

## Points de vigilance (V043)
- À contrôler sur l’appareil : la poignée, l’aspect du calque dans la pièce (les meubles ne sont pas cliquables en mode « Modifier »), le bas de l’écran.
- Fenêtre déplacée : le plan ne défile plus automatiquement vers la sélection.

## Points de vigilance (V042a)
- Plus d'aimantation sur les murs ni sur le centre des cases : pour poser un équipement exactement sur un mur, l'aligner sur un autre équipement déjà posé ou affiner avec les flèches.
- Les flèches s'arrêtent sur chaque alignement croisé : en appui prolongé, le mouvement marque un temps à chaque alignement.
- Le repère à travers les espaces entre cases peut décaler de quelques pixels un équipement posé en V042 sur le bord d'une case (la position `x`, `y` ne change pas, seul son dessin tient compte de l'espace).

## Points de vigilance (V042)
- Migration v4 → v5 au premier chargement : `x = (col + fx) × 20`, `y = (row + fy) × 20` : aucune position ne change à l'écran. La copie d'avant migration est conservée (`premigration`) ; un export V041 (v4) ou plus ancien s'importe toujours.
- Plus de cartouche : deux équipements à la même position se superposent (à la charge de l'utilisateur). Les équipements anciennement regroupés d'office gardent leurs positions migrées : certains peuvent donc se chevaucher.
- À contrôler sur l'appareil : le pavé de flèches (taille, appui prolongé), la corbeille en haut de la fenêtre (largeur en écran replié) et la hauteur de la fenêtre (réserve du plan : 216 / 264 px).
- Les liens (menu « Liens ») se suppriment toujours sans confirmation.
- Tests Python hors base Contexte : ceux qui vérifient `schemaVersion` ou les champs `row`, `col`, `fx`, `fy`, `side` des nœuds sont à adapter si on les relance.
- Autres fichiers non relus (`overview.js`, `location.js`, …) : supposés ne pas lire les positions des équipements.

## Points de vigilance (V041)
- Migration v3 → v4 au premier chargement : conversion approchée (la taille d'affichage d'alors n'est pas connue) ; un équipement posé contre un mur se retrouve à 15 % de la case de ce mur. Les équipements bougent donc légèrement : à contrôler et à réajuster. La copie d'avant migration est conservée (`premigration`) ; un export V040 (v3) s'importe toujours.
- « Contre un mur » devient « sur la ligne du mur » (fx ou fy = 0 ou 1) : le symbole chevauche le trait. Aimantation sur 0, ½, 1 (et les tiers si la case est assez grande).
- À petite échelle (plan ajusté à l'écran), des équipements voisins se recouvrent à l'écran et sont rangés en cartouche (affichage seulement) : le plan d'une pièce, plus grand, les montre à leur vraie position.
- Les flèches « Ajuster » passent d'une case à la voisine sans saut de position (hors espaces entre cases, s'il y en a).

## Points de vigilance (V040)
- Migration v2 → v3 au premier chargement : les équipements posés contre un mur gardent la même place ; ceux d'une même case mais sur des murs différents ne sont plus regroupés dans un cartouche (ils ne se recouvrent pas), ce qui change l'aspect de certains plans. La copie d'avant migration est conservée (`premigration`) ; un export V039 (v2) s'importe toujours.
- Aimantation : si elle est trop collante (ou pas assez), régler `SNAP_PX` (4 px) et `SNAP_THIRDS` (80 px) dans `ui/views/network.js`. Le cran des flèches « Ajuster » est `NUDGE_PX` (6 px) dans le même fichier.
- (V040a) Les flèches « Ajuster » n'ont plus de limite aux murs : le centre de l'équipement reste dans sa case (pour changer de case, utiliser « Déplacer »). Cran de 6 px à l'écran, divisé par le zoom du navigateur ; répétition après 400 ms d'appui (90 ms entre deux crans, 60 crans au plus). À contrôler : sensation du cran et de la répétition, et que le plan défile sans à-coups quand l'équipement approche de la fenêtre.
- Panneau de modification plus haut d'une rangée (44 px) : contrôler le bas de l'écran (barre Android) et que l'équipement sélectionné reste visible.
- Tests Python hors base Contexte : ceux qui vérifient `schemaVersion` 2 ou le champ `side` sont à adapter si on les relance.
- Autres fichiers non relus en V040 (`overview.js`, `location.js`, …) : supposés ne pas lire `side`. Si une erreur apparaît dans la vue d'ensemble, me fournir le fichier.

## Points de vigilance (V039)
- Les équipements d'une pièce sont placés selon les cases du logement (proportionnellement), pas selon les cases de la pièce : un équipement peut sembler décalé par rapport à un meuble dessiné dessous (plan synoptique). À contrôler sur l'appareil.
- Seule la couche active est affichée dans la pièce ; une pièce sans équipement n'affiche rien. Les liens vers une autre pièce sont tronqués au bord, sans indication de la destination.
- Le calque ne capte aucun appui (pas d'info-bulle ni de sélection) : toucher un équipement ne fait rien, toucher un meuble l'ouvre comme avant.
- Piste : édition dans le plan d'une pièce (la position continue du palier 2 est livrée en V040).

## Points de vigilance (V038)
- À contrôler sur l'appareil : lisibilité de la grille (trop dense en plan ajusté à l'écran ?), zones tactiles dans un cartouche de plusieurs équipements (le plus proche gagne), pose d'un équipement près d'un autre (rayon réduit selon la taille de la case), défilement du plan au doigt avec le fond tactile (en taille réelle).
- Le cercle `net-hit` ne reçoit plus d'appui (clavier seulement) : le survol à la souris n'est plus surligné.

## Points de vigilance (V035)
- Anciens nœuds d'eau V030 (types `appareil` / `vanne` sans variante) : aucune interface ne permettait de les créer ; s'il en existait dans un export, ils prennent la première variante.
- Une liaison appareil ↔ appareil est acceptée s'ils ont un réseau en commun (ex. lavabo – WC sur l'évacuation) ; à restreindre si cela gêne.
- Rien n'empêche encore deux liens de même réseau sur un appareil (ex. lavabo relié à deux points d'eau froide).
- À contrôler sur l'appareil : lisibilité des pictogrammes d'appareils (18 px), liste déroulante groupée, hauteur du panneau sans champ Circuit (64 px réservés).

## Points de vigilance (V032)
- Bandeau du détail en écran déplié : règles CSS ajoutées dans `layout.css` sans avoir vu `components.css` (où sont les règles `.detail-bar*`) : à contrôler sur l'appareil, sinon fournir `components.css`.
- Liens V031 : ceux créés avant V032 gardent leur nom de circuit mais leurs équipements sont « Hors circuit » ; à supprimer / recréer si besoin.

## Points de vigilance (V031)
- `location.js` (non relu en V031) : vérifier que les objets restent masqués en vue liste sur la couche Électricité (si le test est `=== 'plan'`, passer à `!== 'objets'`).
- Vue 3D (`overview.js`) : vérifier l'aspect de la plaque Électricité maintenant sélectionnable.
- Le bouton « ? » du plan n'a pas d'aide dédiée au mode « Modifier l'électricité » (le panneau en bas donne les consignes).

## Points de vigilance (V030)
- Toute réécriture de `plan` doit conserver `plan.layers` : vérifié en V031 (`furniture.commit` fusionne avec le plan existant, `openings.save` aussi).
- Messages d'import « Rangement » devenus « MonAppart » : adapter les tests Python s'ils les vérifient.

## Idées à trancher
- Réseaux d'eau parallèles et proches : filtre par réseau (Tout / Froide / Chaude / Évac.) puis, si besoin, décalage des seuls segments qui se chevauchent.
- Libellés de position du menu « Liens » parfois erronés (V034 n'a pas réglé le problème) : désigner chaque équipement par un nom (voire un identifiant affiché) plutôt que par sa position.
- Interrupteurs : variantes (simple, double, va-et-vient, variateur) avec symbole propre, ou plusieurs interrupteurs dans un cartouche ; recommandation : variantes.

- Désigner chaque équipement par un identifiant unique ou un nom plutôt que par sa position, si la description reste ambiguë.

## Évolutions mineures notées (après V029)
- Vue 3D en écran déplié : schéma trop petit → l'agrandir ou le placer dans un volet coulissant.
- Ajouter l'icône de la couche à côté de chaque plaque (la couleur seule ne suffit pas à identifier).
- Légende du bas partiellement recouverte par la barre Android : marge basse à augmenter.
- Noms des pièces peu lisibles dans les plaques (non gênant : la vue sert de menu) ; icône « couches » à déplacer dans `icons.js` si utile.
