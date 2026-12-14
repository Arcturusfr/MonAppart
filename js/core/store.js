/*
  js/core/store.js — Application « MonAppart »
  Version : V030
  Horodatage : 2026-12-14 01:30 (heure de Paris)
  Résumé : V030 : migration v1 → v2 au chargement (copie de l'ancien format conservée) et dans replaceAll ; layerData() ; V013 : plan du logement conservé avec les données.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var state = { locations: [], items: [], plan: null };
  var byId = {};          // id → emplacement
  var childrenOf = {};    // parentId ('' = racine) → emplacements triés
  var itemsOf = {};       // locationId → objets triés
  var itemById = {};      // id → objet
  var notices = [];       // messages à afficher après le démarrage
  var PREMIGRATION = 'premigration';   // copie brute des données d'avant la dernière migration de format

  function byName(a, b) {
    return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base', numeric: true });
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function envelope(s) {
    var env = {
      schemaVersion: R.config.schemaVersion,
      appVersion: R.config.version,
      locations: s.locations,
      items: s.items
    };
    if (s.plan) { env.plan = s.plan; }
    return env;
  }

  function reindex() {
    byId = {};
    childrenOf = {};
    itemsOf = {};
    itemById = {};
    state.locations.forEach(function (l) {
      byId[l.id] = l;
      var key = l.parentId || '';
      (childrenOf[key] = childrenOf[key] || []).push(l);
    });
    state.items.forEach(function (it) {
      itemById[it.id] = it;
      (itemsOf[it.locationId] = itemsOf[it.locationId] || []).push(it);
    });
    Object.keys(childrenOf).forEach(function (k) { childrenOf[k].sort(byName); });
    Object.keys(itemsOf).forEach(function (k) { itemsOf[k].sort(byName); });
  }

  // Charge les données persistantes ; en cas de problème, démarre à vide
  // sans perdre les données illisibles (copie de sauvegarde).
  function init() {
    notices = [];
    var res = R.storage.load();

    if (!R.storage.isPersistent()) {
      notices.push('Le stockage du navigateur est indisponible : les données ne seront pas conservées après fermeture.');
    }

    if (res.error) {
      R.storage.quarantine(res.raw);
      notices.push('Les données enregistrées étaient illisibles. Une copie a été mise de côté et l\u2019application démarre à vide.');
    } else if (res.data) {
      var data = R.models.migrate(res.data);
      var check = data ? R.models.validateData(data) : { ok: false };
      if (check.ok) {
        state = { locations: data.locations, items: data.items, plan: R.models.cleanPlan(data.plan) };
        if (data !== res.data) { upgraded(res.raw); }
      } else {
        R.storage.quarantine(res.raw);
        notices.push('Les données enregistrées sont incohérentes. Une copie a été mise de côté et l\u2019application démarre à vide.');
      }
    }

    reindex();
    R.events.emit('store:ready', {});
  }

  // Données converties depuis un ancien format : copie de l'original, puis enregistrement au format courant.
  function upgraded(raw) {
    var kept = typeof raw === 'string' && R.storage.setAux(PREMIGRATION, raw).ok;
    persist();
    notices.push('Vos donn\u00e9es ont \u00e9t\u00e9 converties au nouveau format (V' + R.config.schemaVersion + ').' +
      (kept ? ' Une copie de l\u2019ancienne version est conserv\u00e9e.' : ''));
  }

  function persist() {
    var res = R.storage.save(envelope(state));
    if (!res.ok) {
      var msg = res.error === 'quota'
        ? 'Enregistrement impossible : espace de stockage plein.'
        : 'Enregistrement impossible : les dernières modifications ne sont pas sauvegardées.';
      R.events.emit('store:error', { message: msg });
    }
  }

  // Applique `fn` à une copie des données ; la copie n'est adoptée que si elle
  // reste cohérente. Renvoie { ok, errors? }.
  function update(fn) {
    var draft = clone(state);
    fn(draft);
    var check = R.models.validateData(envelope(draft));
    if (!check.ok) { return { ok: false, errors: check.errors }; }
    state = draft;
    reindex();
    persist();
    R.events.emit('store:changed', {});
    return { ok: true };
  }

  // Remplace tout le contenu (import, données de démonstration).
  // Accepte aussi un jeu de données d'un ancien format (migré avant validation).
  function replaceAll(data) {
    var up = R.models.migrate(data) || data;
    var check = R.models.validateData(up);
    if (!check.ok) { return { ok: false, errors: check.errors }; }
    return update(function (d) {
      d.locations = clone(up.locations);
      d.items = clone(up.items);
      d.plan = R.models.cleanPlan(up.plan);
    });
  }

  // Lecture
  function getLocation(id) { return byId[id] || null; }
  function getItem(id) { return itemById[id] || null; }
  function locations() { return state.locations; }
  function items() { return state.items; }
  // Plan du logement : { cols, rows[, openings][, layers] } ou null (0 = automatique).
  function plan() { return state.plan; }
  // Éléments d'une couche technique : { nodes[], links[] } (listes vides tant que la couche n'a rien).
  function layerData(layerId) {
    var layers = state.plan && state.plan.layers;
    return (layers && Object.prototype.hasOwnProperty.call(layers, layerId)) ? layers[layerId] : { nodes: [], links: [] };
  }
  function childLocations(parentId) { return childrenOf[parentId || ''] || []; }
  function itemsIn(locationId) { return itemsOf[locationId] || []; }

  // Chemin de la racine jusqu'à l'emplacement inclus.
  function pathOf(id) {
    var path = [];
    var cur = byId[id];
    var guard = 0;
    while (cur && guard < 100) {
      path.unshift(cur);
      cur = cur.parentId ? byId[cur.parentId] : null;
      guard += 1;
    }
    return path;
  }

  // Profondeur d'un emplacement (0 = pièce à la racine).
  function depthOf(id) { return Math.max(0, pathOf(id).length - 1); }

  // Nombre d'emplacements et d'objets contenus (à tous les niveaux).
  function countIn(id) {
    var total = { locations: 0, items: itemsIn(id).length };
    childLocations(id).forEach(function (child) {
      var sub = countIn(child.id);
      total.locations += 1 + sub.locations;
      total.items += sub.items;
    });
    return total;
  }

  R.store = {
    init: init,
    update: update,
    replaceAll: replaceAll,
    locations: locations,
    items: items,
    plan: plan,
    layerData: layerData,
    getLocation: getLocation,
    getItem: getItem,
    childLocations: childLocations,
    itemsIn: itemsIn,
    pathOf: pathOf,
    depthOf: depthOf,
    countIn: countIn,
    notices: function () { return notices.slice(); }
  };
})();
