/*
  js/features/network.js — Application « MonAppart »
  Version : V031
  Horodatage : 2026-12-14 13:06 (heure de Paris)
  Résumé : création — édition des éléments (nœuds) et des liens des couches techniques (Électricité, plus tard Eau) : ajout, modification, déplacement, suppression avec ses liens, liens / circuits.
*/
(function () {
  'use strict';

  var R = window.Rangement;

  var WALLS = { n: 'mur du haut', e: 'mur de droite', s: 'mur du bas', w: 'mur de gauche' };

  function F() { return R.features.furniture; }
  function fail(error) { return { ok: false, error: error }; }
  function known(layerId) { return R.models.layerIds().indexOf(layerId) >= 0; }

  // ---------- lecture ----------

  function list(layerId) { return known(layerId) ? R.store.layerData(layerId).nodes : []; }
  function links(layerId) { return known(layerId) ? R.store.layerData(layerId).links : []; }
  function find(layerId, id) { return list(layerId).filter(function (n) { return n.id === id; })[0] || null; }

  // Liens (de la couche) qui touchent l'élément `id`.
  function linksOf(layerId, id) { return links(layerId).filter(function (k) { return k.from === id || k.to === id; }); }

  // Lien entre deux éléments (sens indifférent), ou null.
  function between(layerId, a, b) {
    return links(layerId).filter(function (k) { return (k.from === a && k.to === b) || (k.from === b && k.to === a); })[0] || null;
  }

  // Pièce (case du plan du logement) qui contient la case (row, col), ou null.
  function roomAt(row, col) {
    var cell = F().layout(F().ROOT).cells.filter(function (c) {
      return c.zone === 'body' && col >= c.col && col < c.col + c.w && row >= c.row && row < c.row + c.h;
    })[0];
    var loc = cell ? R.store.getLocation(cell.id) : null;
    return loc ? { id: loc.id, name: loc.name } : null;
  }

  // Position en clair : « Cuisine, mur de gauche », « Salon, au centre ».
  function describe(node) {
    var room = roomAt(node.row, node.col);
    return (room ? room.name : 'hors pièce') + ', ' + (node.side ? WALLS[node.side] : 'au centre');
  }

  // Vrai si au moins un élément (de n'importe quelle couche) sortirait d'une grille de C × L.
  function outside(C, L) {
    return R.models.layerIds().some(function (id) {
      return list(id).some(function (n) { return n.row >= L || n.col >= C; });
    });
  }

  // ---------- écriture ----------

  // Applique `fn` à une copie { nodes, links } de la couche ; la couche et plan.layers disparaissent quand ils sont vides.
  function write(layerId, fn) {
    return R.store.update(function (d) {
      var plan = Object.assign({}, d.plan || {});
      var layers = Object.assign({}, plan.layers || {});
      var cur = layers[layerId] || { nodes: [], links: [] };
      var l = { nodes: cur.nodes.slice(), links: cur.links.slice() };
      fn(l);
      if (l.nodes.length || l.links.length) { layers[layerId] = l; } else { delete layers[layerId]; }
      if (Object.keys(layers).length) { plan.layers = layers; } else { delete plan.layers; }
      d.plan = plan;
    });
  }

  function saved(res, extra) {
    return res.ok ? Object.assign({ ok: true }, extra || {}) : fail('Enregistrement refusé : ' + (res.errors || []).join(' '));
  }

  function inGrid(lay, row, col) {
    return typeof row === 'number' && typeof col === 'number' && row === Math.floor(row) && col === Math.floor(col) &&
      row >= 0 && col >= 0 && row < lay.L && col < lay.C;
  }

  // fields : { type, variant?, side?, row, col, label?, note? } — fige d'abord la disposition du plan du logement (la grille ne bouge plus ensuite).
  function create(layerId, fields) {
    if (!known(layerId)) { return fail('Cette couche n\u2019existe pas.'); }
    var node = R.models.newNode(layerId, fields);
    if (!node) { return fail('Type d\u2019\u00e9l\u00e9ment inconnu.'); }
    if (list(layerId).length >= R.models.layerLimits.nodes) { return fail('Nombre maximal d\u2019\u00e9l\u00e9ments atteint pour cette couche.'); }
    var pinned = F().pin(F().ROOT);
    if (!pinned.ok) { return pinned; }
    if (!inGrid(F().layout(F().ROOT), node.row, node.col)) { return fail('Cette position est hors du plan.'); }
    var res = write(layerId, function (l) { l.nodes.push(node); });
    return saved(res, { node: node });
  }

  // patch : { type?, variant?, label?, note? } — changer de type remet la variante par défaut du nouveau type.
  function update(layerId, id, patch) {
    var node = find(layerId, id);
    if (!node) { return fail('Cet \u00e9l\u00e9ment n\u2019existe plus.'); }
    var p = patch || {};
    var next = Object.assign({}, node);
    if (p.type !== undefined && p.type !== node.type) {
      if (!R.models.nodeTypes(layerId).some(function (t) { return t.id === p.type; })) { return fail('Type d\u2019\u00e9l\u00e9ment inconnu.'); }
      next.type = p.type;
      next.variant = R.models.nodeVariant(layerId, p.type, p.variant);
    } else if (p.variant !== undefined) {
      next.variant = R.models.nodeVariant(layerId, node.type, p.variant);
    }
    if (p.label !== undefined) { next.label = String(p.label).replace(/\s+/g, ' ').trim().slice(0, 60); }
    if (p.note !== undefined) { next.note = String(p.note).trim().slice(0, 500); }
    if (JSON.stringify(next) === JSON.stringify(node)) { return { ok: true, unchanged: true }; }
    var res = write(layerId, function (l) { l.nodes = l.nodes.map(function (n) { return n.id === id ? next : n; }); });
    return saved(res);
  }

  // Déplace l'élément dans la case (row, col), contre le mur `side` (null = au centre).
  function move(layerId, id, row, col, side) {
    var node = find(layerId, id);
    if (!node) { return fail('Cet \u00e9l\u00e9ment n\u2019existe plus.'); }
    if (!inGrid(F().layout(F().ROOT), row, col)) { return fail('Cette position est hors du plan.'); }
    var s = R.models.nodeSides.indexOf(side) >= 0 ? side : null;
    if (node.row === row && node.col === col && (node.side || null) === s) { return { ok: true, unchanged: true }; }
    var res = write(layerId, function (l) {
      l.nodes = l.nodes.map(function (n) { return n.id === id ? Object.assign({}, n, { row: row, col: col, side: s }) : n; });
    });
    return saved(res);
  }

  // Supprime l'élément et ses liens (dans la même opération, sinon la validation refuserait des liens orphelins).
  function remove(layerId, id) {
    if (!find(layerId, id)) { return fail('Cet \u00e9l\u00e9ment n\u2019existe plus.'); }
    var res = write(layerId, function (l) {
      l.nodes = l.nodes.filter(function (n) { return n.id !== id; });
      l.links = l.links.filter(function (k) { return k.from !== id && k.to !== id; });
    });
    return saved(res);
  }

  // Relie deux éléments (circuit : nom facultatif).
  function link(layerId, a, b, circuit) {
    if (a === b) { return fail('Un \u00e9l\u00e9ment ne peut pas \u00eatre reli\u00e9 \u00e0 lui-m\u00eame.'); }
    if (!find(layerId, a) || !find(layerId, b)) { return fail('Cet \u00e9l\u00e9ment n\u2019existe plus.'); }
    if (between(layerId, a, b)) { return fail('Ces deux \u00e9l\u00e9ments sont d\u00e9j\u00e0 reli\u00e9s.'); }
    if (links(layerId).length >= R.models.layerLimits.links) { return fail('Nombre maximal de liens atteint pour cette couche.'); }
    var k = R.models.newLink({ from: a, to: b, circuit: circuit });
    return saved(write(layerId, function (l) { l.links.push(k); }), { link: k });
  }

  function unlink(layerId, linkId) {
    if (!links(layerId).some(function (k) { return k.id === linkId; })) { return fail('Ce lien n\u2019existe plus.'); }
    return saved(write(layerId, function (l) { l.links = l.links.filter(function (k) { return k.id !== linkId; }); }));
  }

  // Relie deux éléments, ou supprime le lien s'il existe déjà. Renvoie { ok, removed }.
  function toggleLink(layerId, a, b, circuit) {
    var k = between(layerId, a, b);
    if (k) { var r = unlink(layerId, k.id); return r.ok ? { ok: true, removed: true } : r; }
    var made = link(layerId, a, b, circuit);
    return made.ok ? { ok: true, removed: false } : made;
  }

  R.ns('features').network = {
    walls: WALLS, list: list, links: links, find: find, linksOf: linksOf, between: between,
    roomAt: roomAt, describe: describe, outside: outside,
    create: create, update: update, move: move, remove: remove, link: link, unlink: unlink, toggleLink: toggleLink
  };
})();
