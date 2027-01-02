/*
  sw.js — Application « MonAppart »
  Version : V055a
  Horodatage : 2027-01-02 13:44 (heure de Paris)
  Résumé : V055a : correctif — la « Jonction » ne laisse plus de bout de cloison contre les murs perpendiculaires. V055 : nouveau type d’ouverture « Jonction » (cloison supprimée sur tout le côté des cases, sans montants). V054 : bandeau du détail sur une ligne (▲ ou arborescence + fil d’Ariane, titre tactile, boutons ; Plan/Liste tout à droite) ; ▼, « i » et chevron du type supprimés. V053a : correctif — l’icône du bouton « Vue d’ensemble » s’affiche de nouveau en écran déplié. V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052b : correctif — l’importation conserve l’icône, le libellé court et la position du nom des pièces. V052a : repère de menu plus visible, icône de pièce à la position choisie pour le nom, pastilles d’alerte à l’intérieur du bouton Réglages. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V051a : nom agrandi sur le plan du logement pour les pièces d’au moins 3 × 3 cases. V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V050 : arborescence — icônes de pièce agrandies (rail et volet déployé), libellé court de 6 caractères sous l’icône dans le rail, alerte non bloquante si même icône et même libellé. V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V048 : logement en accès direct dans le rail, triangles de l’arborescence agrandis, bandeau du détail corrigé en écran déplié. V047a : icônes de pièce couloir, débarras, placard et colonne montante. V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V046b : modules du tableau élargis pour les numéros à 2 chiffres. V046a : correction du défilement du tableau (les premiers modules étaient inaccessibles). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045a : tableau par défaut dans l’ordre réel (disjoncteur général en haut, une rangée alignée dessous, 10 fusibles). V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V044 : version. V043 : version. V042a : version ; aucun fichier ajouté. V042 : version ; aucun fichier ajouté. V041 : version ; aucun fichier ajouté. V040a : version ; aucun fichier ajouté. V040 : version ; aucun fichier ajouté. V039 : version ; aucun fichier ajouté. V038 : version ; aucun fichier ajouté. V037a : version ; aucun fichier ajouté. V037 : version ; aucun fichier ajouté. V036 : version ; aucun fichier ajouté. V035 : version ; aucun fichier ajouté. V034 : version ; aucun fichier ajouté. V033 : version ; aucun fichier ajouté. V032 : version ; aucun fichier ajouté. V031 : version ; network.css, features/network.js et ui/views/network.js pré-cachés.
*/
'use strict';

var VERSION = 'V055a';                       // doit être identique à js/config.js (vérifié par les tests)
var CACHE_PREFIX = 'rangement-';
var CACHE = CACHE_PREFIX + VERSION;

// Liste écrite en dur, à mettre à jour à chaque livraison (chemins relatifs à ce fichier).
var FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/layout.css',
  'css/components.css',
  'css/furniture.css',
  'css/openings.css',
  'css/network.css',
  'css/layers.css',
  'css/overview.css',
  'js/config.js',
  'js/core/events.js',
  'js/core/ids.js',
  'js/core/models.js',
  'js/core/storage.js',
  'js/core/layers.js',
  'js/core/store.js',
  'js/features/demo.js',
  'js/features/locations.js',
  'js/features/items.js',
  'js/features/search.js',
  'js/features/backup.js',
  'js/features/furniture.js',
  'js/features/openings.js',
  'js/features/network.js',
  'js/features/board.js',
  'js/ui/dom.js',
  'js/ui/icons.js',
  'js/ui/router.js',
  'js/ui/components/breadcrumb.js',
  'js/ui/components/list.js',
  'js/ui/components/form.js',
  'js/ui/components/dialog.js',
  'js/ui/components/detailbar.js',
  'js/ui/components/contextmenu.js',
  'js/ui/components/bubble.js',
  'js/ui/components/longpress.js',
  'js/ui/components/layerbar.js',
  'js/ui/layout.js',
  'js/ui/views/treerail.js',
  'js/ui/views/browse.js',
  'js/ui/views/location-actions.js',
  'js/ui/views/item-actions.js',
  'js/ui/views/item.js',
  'js/ui/views/search.js',
  'js/ui/views/searchbar.js',
  'js/ui/views/settings.js',
  'js/ui/views/openings.js',
  'js/ui/views/board.js',
  'js/ui/views/network.js',
  'js/ui/views/walls.js',
  'js/ui/views/furniture.js',
  'js/ui/views/overview.js',
  'js/ui/views/location.js',
  'js/pwa.js',
  'js/main.js',
  'icons/icon-192x192.png',
  'icons/icon-512x512.png',
  'icons/maskable-icon-192x192.png',
  'icons/maskable-icon-512x512.png'
];

// Installation : tout ou rien. Pas de skipWaiting automatique : la nouvelle version attend l'accord de l'utilisateur.
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // cache: 'reload' : on ne veut jamais pré-cacher une copie périmée du cache HTTP du navigateur.
      return cache.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
    })
  );
});

// Activation : suppression de tous les anciens caches de l'application.
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys
        .filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// Messages de la page : activer la nouvelle version (accord de l'utilisateur), connaître la version du cache.
self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'SKIP_WAITING') { self.skipWaiting(); }
  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) { event.ports[0].postMessage({ cache: CACHE, version: VERSION }); }
});

// Cache d'abord pour les fichiers de l'application ; aucune interception des autres domaines.
self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') { return; }
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) { return; }
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) { return hit; }
        return fetch(req).catch(function () {
          // Hors ligne et fichier inconnu : pour une page, on retombe sur l'application.
          return req.mode === 'navigate' ? cache.match('index.html') : Response.error();
        });
      });
    })
  );
});
