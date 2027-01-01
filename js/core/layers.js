/*
  js/core/layers.js — Application « MonAppart »
  Version : V053
  Horodatage : 2027-01-01 01:15 (heure de Paris)
  Résumé : V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V035 : la couche Eau devient sélectionnable (available: true). V031 : la couche Électricité devient sélectionnable (available: true) ; sinon inchangé (V027 : registre des couches, couche active, couleur d'en-tête).
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var active = 'plan';

  // `base` : socle toujours présent. `available: false` : affichée grisée, pas encore sélectionnable.
  // `color` : couleur d'en-tête (texte blanc, contraste ≥ 4,5:1) ; Objets garde le bleu historique.
  var LAYERS = Object.freeze([
    Object.freeze({ id: 'plan', label: 'Plan', hint: 'Pièces, meubles et ouvertures', color: '#0369A1', base: true, available: true }),
    Object.freeze({ id: 'objets', label: 'Objets', hint: 'Objets rangés', color: '#043BB2', base: false, available: true }),
    Object.freeze({ id: 'electricite', label: 'Électricité', short: 'Élec', hint: 'Tableau, prises, circuits', color: '#B45309', base: false, available: true }),
    Object.freeze({ id: 'eau', label: 'Eau', hint: 'Arrivées, évacuations, appareils', color: '#0F766E', base: false, available: true })
  ]);

  function list() { return LAYERS.slice(); }

  function get(id) {
    for (var i = 0; i < LAYERS.length; i++) { if (LAYERS[i].id === id) { return LAYERS[i]; } }
    return null;
  }

  function isAvailable(id) { var l = get(id); return !!(l && l.available); }

  function current() { return get(active); }

  // Applique la couche active à la page : attribut `data-layer` (accroche CSS), couleur d'en-tête, couleur de la barre du navigateur.
  function apply() {
    var layer = current();
    var root = document.documentElement;
    root.setAttribute('data-layer', layer.id);
    root.style.setProperty('--brand', layer.color);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { meta.setAttribute('content', layer.color); }
  }

  // V052 : l'application s'ouvre toujours sur la couche « Plan ».
  function init() {
    active = 'plan';
    apply();
  }

  // Change de couche (ignore les couches inconnues ou indisponibles). Émet `layer:changed`.
  function set(id) {
    if (!isAvailable(id) || id === active) { return false; }
    active = id;
    apply();
    R.events.emit('layer:changed', { layer: id });
    return true;
  }

  R.layers = {
    init: init,
    list: list,
    get: get,
    isAvailable: isAvailable,
    active: function () { return active; },
    set: set
  };
})();
