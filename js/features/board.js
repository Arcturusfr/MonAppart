/*
  js/features/board.js — Application « MonAppart »
  Version : V046
  Horodatage : 2026-12-24 17:34 (heure de Paris)
  Résumé : V046 : création — tableau électrique : association des circuits aux modules, intensité, section, disjoncteur général.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var L = 'electricite';

  function layer() { return R.store.layerData(L); }
  function get() { return layer().board || R.models.defaultBoard(); }
  function circuits() { return layer().circuits || []; }
  function circuit(id) { return circuits().filter(function (c) { return c.id === id; })[0] || null; }

  // Modules à plat, les fusibles numérotés de gauche à droite (`no`).
  function modules() {
    var out = [], n = 0;
    get().rows.forEach(function (r) {
      r.modules.forEach(function (m) { out.push({ module: m, no: m.type === 'fuse' ? ++n : 0 }); });
    });
    return out;
  }

  function moduleName(x) { return x.no ? 'Fusible n\u00b0 ' + x.no : R.models.boardTypes[x.module.type]; }

  // Emplacement d'un circuit dans le tableau, ou null.
  function placeOf(circuitId) {
    var x = modules().filter(function (y) { return circuitId && y.module.circuit === circuitId; })[0];
    return x ? { id: x.module.id, name: moduleName(x) } : null;
  }

  // Équipements alimentés par un circuit (ni tableau ni coude).
  function equipments(circuitId) {
    return (layer().nodes || []).filter(function (n) {
      return n.type !== 'tableau' && n.type !== 'coude' && (n.circuits || []).indexOf(circuitId) >= 0;
    });
  }

  // values : champs du module ; pour un fusible / contacteur : circuit ('' | id | '+'), newName, section.
  function save(moduleId, values) {
    if (!R.store.plan()) {
      var pinned = R.features.furniture.pin(R.features.furniture.ROOT);
      if (pinned && pinned.ok === false) { return pinned; }
    }
    var board = JSON.parse(JSON.stringify(get()));
    var list = circuits().map(function (c) { return Object.assign({}, c); });
    var all = [];
    board.rows.forEach(function (r) { all = all.concat(r.modules); });
    var target = all.filter(function (m) { return m.id === moduleId; })[0];
    if (!target) { return { ok: false, error: 'Module introuvable.' }; }

    ['label', 'rating', 'brand', 'model', 'year', 'sensitivity', 'ir'].forEach(function (k) {
      if (values[k] !== undefined) { target[k] = String(values[k]).trim(); }
    });

    if (values.circuit !== undefined) {
      var id = values.circuit;
      if (id === '+') {
        var name = R.models.cleanCircuitName(values.newName);
        if (!name) { return { ok: false, error: 'Saisissez le nom du nouveau circuit.' }; }
        var same = list.filter(function (c) { return R.models.circuitKey(c.name) === R.models.circuitKey(name); })[0];
        if (same) { return { ok: false, error: 'Ce circuit existe d\u00e9j\u00e0 : choisissez-le dans la liste.' }; }
        id = R.ids.generate('cir');
        list.push({ id: id, name: name });
      }
      // Un circuit n'est que sur un seul module.
      all.forEach(function (m) { if (id && m.circuit === id) { m.circuit = ''; } });
      target.circuit = id;
      list.forEach(function (c) { if (c.id === id) { c.section = values.section || ''; } });
    }

    var res = R.store.update(function (d) {
      var plan = Object.assign({}, d.plan || {});
      var layers = Object.assign({}, plan.layers || {});
      var l = Object.assign({ nodes: [], links: [] }, layers[L] || {});
      var used = Object.create(null);
      l.nodes.forEach(function (n) { (n.circuits || []).forEach(function (c) { used[c] = true; }); });
      l.links.forEach(function (k) { used[k.circuit] = true; });
      all.forEach(function (m) { used[m.circuit] = true; });
      var kept = list.filter(function (c) { return used[c.id]; });
      if (kept.length) { l.circuits = kept; } else { delete l.circuits; }
      l.board = board;
      layers[L] = l;
      plan.layers = layers;
      d.plan = plan;
    });
    return res.ok ? { ok: true } : { ok: false, error: 'Enregistrement refus\u00e9 : ' + (res.errors || []).join(' ') };
  }

  R.ns('features').board = {
    get: get, modules: modules, moduleName: moduleName, circuit: circuit, circuits: circuits,
    placeOf: placeOf, equipments: equipments, save: save
  };
})();
