/*
  js/main.js — Application « MonAppart »
  Version : V053
  Horodatage : 2027-01-01 01:15 (heure de Paris)
  Résumé : V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V034 : version ; aucun module ajouté. V033 : version ; aucun module ajouté. V032 : version ; aucun module ajouté. V031 : modules network.js (features et vue) contrôlés au démarrage ; V029 : overview.js.
*/
(function () {
  'use strict';

  var R = window.Rangement;

  // Modules attendus et fichier qui doit les fournir (voir ARCHITECTURE.md §5).
  var REQUIRED = [
    ['events', 'js/core/events.js'],
    ['ids', 'js/core/ids.js'],
    ['models', 'js/core/models.js'],
    ['storage', 'js/core/storage.js'],
    ['layers', 'js/core/layers.js'],
    ['store', 'js/core/store.js'],
    ['features.demo', 'js/features/demo.js'],
    ['features.locations', 'js/features/locations.js'],
    ['features.items', 'js/features/items.js'],
    ['features.search', 'js/features/search.js'],
    ['features.backup', 'js/features/backup.js'],
    ['features.furniture', 'js/features/furniture.js'],
    ['features.openings', 'js/features/openings.js'],
    ['features.network', 'js/features/network.js'],
    ['features.board', 'js/features/board.js'],
    ['ui.dom', 'js/ui/dom.js'],
    ['ui.icons', 'js/ui/icons.js'],
    ['ui.router', 'js/ui/router.js'],
    ['ui.components.breadcrumb', 'js/ui/components/breadcrumb.js'],
    ['ui.components.list', 'js/ui/components/list.js'],
    ['ui.components.form', 'js/ui/components/form.js'],
    ['ui.components.dialog', 'js/ui/components/dialog.js'],
    ['ui.components.detailbar', 'js/ui/components/detailbar.js'],
    ['ui.components.contextmenu', 'js/ui/components/contextmenu.js'],
    ['ui.components.bubble', 'js/ui/components/bubble.js'],
    ['ui.components.longpress', 'js/ui/components/longpress.js'],
    ['ui.components.layerbar', 'js/ui/components/layerbar.js'],
    ['ui.layout', 'js/ui/layout.js'],
    ['ui.views.treerail', 'js/ui/views/treerail.js'],
    ['ui.views.browse', 'js/ui/views/browse.js'],
    ['ui.views.locationActions', 'js/ui/views/location-actions.js'],
    ['ui.views.itemActions', 'js/ui/views/item-actions.js'],
    ['ui.views.item', 'js/ui/views/item.js'],
    ['ui.views.search', 'js/ui/views/search.js'],
    ['ui.views.searchbar', 'js/ui/views/searchbar.js'],
    ['ui.views.settings', 'js/ui/views/settings.js'],
    ['ui.views.openings', 'js/ui/views/openings.js'],
    ['ui.views.board', 'js/ui/views/board.js'],
    ['ui.views.network', 'js/ui/views/network.js'],
    ['ui.views.walls', 'js/ui/views/walls.js'],
    ['ui.views.furniture', 'js/ui/views/furniture.js'],
    ['ui.views.overview', 'js/ui/views/overview.js'],
    ['ui.views.location', 'js/ui/views/location.js'],
    ['pwa', 'js/pwa.js']
  ];

  function resolve(path) {
    var node = R;
    var keys = path.split('.');
    for (var i = 0; i < keys.length; i++) {
      node = node && node[keys[i]];
    }
    return node;
  }

  function missingFiles() {
    return REQUIRED.filter(function (m) { return !resolve(m[0]); }).map(function (m) { return m[1]; });
  }

  function report(message) {
    if (window.__rangementBoot) { window.__rangementBoot.add(message); }
  }

  function showStatus(messages) {
    var bar = document.getElementById('status');
    R.ui.dom.clear(bar);
    messages.forEach(function (m) { bar.appendChild(R.ui.dom.el('p', null, [m])); });
    bar.hidden = messages.length === 0;
  }

  function start() {
    document.title = R.config.appName + ' ' + R.config.version;
    document.getElementById('app-version').textContent = R.config.version;

    var missing = missingFiles();
    if (missing.length) {
      report('Fichiers manquants ou illisibles : ' + missing.join(', ') + '. Vérifiez qu\u2019ils sont bien dans le dépôt, à ce chemin exact.');
      return;
    }

    R.store.init();
    R.features.backup.init();
    // V052 : à chaque ouverture, plan du logement, couche « Plan », en entier.
    R.storage.setAux('planview', 'graphic');
    R.storage.setAux('planzoom', 'full');
    if (window.location.hash && window.location.hash !== '#/') {
      try { window.history.replaceState(null, '', '#/'); } catch (err) { window.location.hash = '#/'; }
    }
    R.layers.init();
    R.ui.router.init();
    R.ui.layout.init();

    R.ui.components.layerbar.mount(document.getElementById('layer-bar'));
    R.ui.views.searchbar.mount(document.getElementById('searchbar'));
    R.ui.views.browse.mount(document.getElementById('pane-tree'));
    R.ui.views.location.mount(document.getElementById('pane-detail'));

    // V053 : écran replié, le bouton d'arborescence est dans l'en-tête.
    var treeButton = document.getElementById('app-tree');
    treeButton.appendChild(R.ui.icons.create('tree', 20));
    treeButton.addEventListener('click', function () { R.ui.views.browse.toggleVisible(); });
    function markTreeButton() { treeButton.setAttribute('aria-pressed', R.ui.views.browse.isVisible() ? 'true' : 'false'); }
    R.events.on('view:changed', markTreeButton);
    R.events.on('route:changed', markTreeButton);
    R.events.on('layout:changed', markTreeButton);
    markTreeButton();

    var settingsLink = document.getElementById('app-settings');
    settingsLink.insertBefore(R.ui.icons.create('settings', 20), settingsLink.firstChild);
    function markSettingsLink() {
      if (R.ui.router.current().settings) { settingsLink.setAttribute('aria-current', 'page'); }
      else { settingsLink.removeAttribute('aria-current'); }
    }
    R.events.on('route:changed', markSettingsLink);
    markSettingsLink();
    // Un appui sur « Réglages » alors qu'ils sont ouverts les referme et revient à la vue précédente.
    settingsLink.addEventListener('click', function (event) {
      if (R.ui.router.current().settings) { event.preventDefault(); R.ui.router.closeSettings(); }
    });

    // Pastilles sur « Réglages » : nouvelle version en attente d'accord (jaune) ; données non sauvegardées dans un fichier JSON (orange).
    function markUpdate() {
      var ready = R.pwa.status().updateReady;
      var unsaved = R.features.backup.needsBackup();
      var parts = [];
      if (unsaved) { parts.push('modifications non sauvegardées'); }
      if (ready) { parts.push('mise à jour disponible'); }
      if (ready) { settingsLink.setAttribute('data-badge', 'update'); } else { settingsLink.removeAttribute('data-badge'); }
      if (unsaved) { settingsLink.setAttribute('data-unsaved', 'true'); } else { settingsLink.removeAttribute('data-unsaved'); }
      settingsLink.setAttribute('aria-label', parts.length ? 'Réglages (' + parts.join(', ') + ')' : 'Réglages');
    }
    R.events.on('pwa:changed', markUpdate);
    R.events.on('store:changed', markUpdate);
    R.events.on('backup:changed', markUpdate);
    R.pwa.init();
    markUpdate();

    var messages = R.store.notices();
    showStatus(messages);
    R.events.on('store:error', function (e) { messages.push(e.message); showStatus(messages); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
