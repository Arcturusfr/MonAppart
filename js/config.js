/*
  js/config.js — Application « MonAppart »
  Version : V055a
  Horodatage : 2027-01-02 13:44 (heure de Paris)
  Résumé : V055a : correctif — la « Jonction » ne laisse plus de bout de cloison contre les murs perpendiculaires. V055 : nouveau type d’ouverture « Jonction » (cloison supprimée sur tout le côté des cases, sans montants). V054 : bandeau du détail sur une ligne (▲ ou arborescence + fil d’Ariane, titre tactile, boutons ; Plan/Liste tout à droite) ; ▼, « i » et chevron du type supprimés. V053a : correctif — l’icône du bouton « Vue d’ensemble » s’affiche de nouveau en écran déplié. V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052b : correctif — l’importation conserve l’icône, le libellé court et la position du nom des pièces. V052a : repère de menu plus visible, icône de pièce à la position choisie pour le nom, pastilles d’alerte à l’intérieur du bouton Réglages. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V051a : nom agrandi sur le plan du logement pour les pièces d’au moins 3 × 3 cases. V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V050 : arborescence — icônes de pièce agrandies (rail et volet déployé), libellé court de 6 caractères sous l’icône dans le rail, alerte non bloquante si même icône et même libellé. V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V048 : logement en accès direct dans le rail, triangles de l’arborescence agrandis, bandeau du détail corrigé en écran déplié. V047a : icônes de pièce couloir, débarras, placard et colonne montante. V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V046b : modules du tableau élargis pour les numéros à 2 chiffres. V046a : correction du défilement du tableau (les premiers modules étaient inaccessibles). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045a : tableau par défaut dans l’ordre réel (disjoncteur général en haut, une rangée alignée dessous, 10 fusibles). V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V044 : version. V043 : version. V042a : version ; sinon inchangé.
*/
(function () {
  'use strict';

  var R = window.Rangement = window.Rangement || {};

  // Crée (si besoin) et renvoie un sous-espace de noms, ex. R.ns('ui.views').
  R.ns = function (path) {
    var node = R;
    path.split('.').forEach(function (key) {
      node[key] = node[key] || {};
      node = node[key];
    });
    return node;
  };

  R.config = Object.freeze({
    appName: 'MonAppart',
    version: 'V055a',
    dwellingName: '',          // précision affichée après « Logement » (plusieurs logements, plus tard)
    schemaVersion: 6,
    storageKey: 'rangement.data',
    twoPanesMinWidth: 720,
    kinds: Object.freeze([
      { id: 'piece', label: 'Pièce' },
      { id: 'meuble', label: 'Meuble' },
      { id: 'tiroir', label: 'Tiroir' },
      { id: 'etagere', label: 'Étagère' },
      { id: 'boite', label: 'Boîte' },
      { id: 'zone', label: 'Zone' },
      { id: 'autre', label: 'Autre' }
    ])
  });
})();
