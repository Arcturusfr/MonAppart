/*
  js/features/network.js — Application « MonAppart »
  Version : V045
  Horodatage : 2026-12-23 18:00 (heure de Paris)
  Résumé : V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V042a : correctifs de l'alignement — l'espace entre deux cases n'est plus sauté (les cases comptent avec leur espace : repère continu), plus d'aimantation sur les murs et le centre des cases (seul l'alignement exact sur les autres équipements aimante), les flèches s'arrêtent sur l'abscisse / l'ordonnée d'un autre équipement qu'elles croisent (l'alignement est toujours atteignable). V042 : les couches techniques deviennent un dessin libre posé sur le plan (plus de rattachement aux cases) — position `x`, `y` en pas de 1/20 de case (entiers, `schemaVersion` 5, migration de `row`/`col`/`fx`/`fy`), alignement exact, plus de cartouche, plan d'une pièce = même dessin à une autre échelle ; pavé de flèches en croix ; confirmation avant de supprimer un équipement. V041 : positions indépendantes de l'échelle (cause du mauvais report vers les pièces et des alignements impossibles) — `fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4 (migration de la plage utile vers la case entière) ; micro-déplacement continu d'une case à l'autre ; aimantation sur les murs, le centre et les tiers de la case. V040a : micro-déplacement — cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur), répétition en appui prolongé, plus de limite aux murs (le centre de l'équipement reste seulement dans sa case) ; la fenêtre flottante ne cache plus l'équipement sélectionné (le plan défile à chaque changement de position, pas seulement à la sélection). V040 : position continue des équipements dans leur case (fx, fy ; schemaVersion 3, migration de side), aimantation sur murs / centre / tiers et alignement sur les autres équipements, micro-déplacements (flèches), cartouche seulement quand deux équipements se recouvrent, conversion exacte vers le plan d'une pièce. V036 : `describe` : un coude n'est jamais « regroupé » avec les équipements de sa case. V035 : couche Eau — réseaux imposés par le type (`networked`, `netsOf`), `connectNet` (liaison refusée entre réseaux différents, choix du réseau si plusieurs en commun), `update` supprime après confirmation les liens devenus impossibles, pas de circuits pour l'eau. V034 : `describe` nomme un mur seulement si le bord de la case est une vraie limite de la pièce (mitoyenneté indiquée) et signale le regroupement en cartouche. V032 : circuits — rattachement des équipements (« Hors circuit » par défaut ; tableau et boîte de dérivation multi-circuits), liaison refusée entre circuits différents (`connect`), changement de circuit avec les équipements reliés. V031 : création — nœuds et liens des couches techniques.
*/
(function () {
  'use strict';

  var R = window.Rangement;

  var WALLS = { n: 'mur du haut', e: 'mur de droite', s: 'mur du bas', w: 'mur de gauche' };
  var EDGES = { n: 'haut', e: 'droit', s: 'bas', w: 'gauche' };            // « côté haut » : bord intérieur d'une pièce
  var DELTA = { n: [-1, 0], s: [1, 0], w: [0, -1], e: [0, 1] };             // case voisine : [ligne, colonne]

  function F() { return R.features.furniture; }
  function M() { return R.models; }
  function fail(error) { return { ok: false, error: error }; }
  function known(layerId) { return M().layerIds().indexOf(layerId) >= 0; }
  function gone() { return fail('Cet \u00e9quipement n\u2019existe plus.'); }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }

  // V035 : couche « à réseaux » (eau) : le réseau d'un équipement est imposé par son type, il n'y a pas de circuits.
  function networked(layerId) { return M().layerNetworks(layerId).length > 0; }
  function netsOf(layerId, node) { return M().nodeNets(layerId, node.type, node.variant); }
  function netFixed() { return fail('Les r\u00e9seaux d\u2019eau sont impos\u00e9s par le type d\u2019\u00e9quipement.'); }

  // ---------- lecture ----------

  function list(layerId) { return known(layerId) ? R.store.layerData(layerId).nodes : []; }
  function links(layerId) { return known(layerId) ? R.store.layerData(layerId).links : []; }
  function find(layerId, id) { return list(layerId).filter(function (n) { return n.id === id; })[0] || null; }
  function isMulti(layerId, node) { return M().nodeIsMulti(layerId, node.type); }
  function circuitsOf(node) { return node.circuits || []; }

  // Liens (de la couche) qui touchent l'équipement `id`.
  function linksOf(layerId, id) { return links(layerId).filter(function (k) { return k.from === id || k.to === id; }); }

  // Lien entre deux équipements (sens indifférent), ou null.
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

  // Position en clair. Le « mur » est celui de la pièce : on le nomme seulement si le bord de la case est une vraie limite
  // (case voisine hors du plan, hors pièce ou dans une autre pièce — « mitoyen avec … ») ; sinon c'est l'intérieur de la pièce.
  //   « Cuisine, mur de gauche » · « Cuisine, mur de droite (mitoyen avec Salon) » · « Cuisine, dans la pièce (côté bas) » · « hors pièce »
  // Avec `layerId`, ajoute « regroupé avec n autres » quand l'équipement est dessiné dans le cartouche de sa case avec des équipements
  // posés sur d'autres murs (sa place dessinée n'est alors pas celle de son mur).
  // V042 : case qui contient la position d'un équipement (bornée au plan) et position dans cette case, en fractions (0 à 1).
  function cellOf(node) {
    var lay = F().layout(F().ROOT), S = M().posSteps;
    var col = Math.min(lay.C - 1, Math.max(0, Math.floor(node.x / S))), row = Math.min(lay.L - 1, Math.max(0, Math.floor(node.y / S)));
    return { row: row, col: col, fx: node.x / S - col, fy: node.y / S - row };
  }

  function describe(node, layerId) {
    var cell = cellOf(node);
    var room = roomAt(cell.row, cell.col);
    var text;
    if (!room) { text = 'hors pi\u00e8ce'; }
    else if (!M().posSide(cell.fx, cell.fy)) { text = room.name + ', dans la pi\u00e8ce'; }
    else {
      var side = M().posSide(cell.fx, cell.fy);      // mur le plus proche de la position dans la case
      var lay = F().layout(F().ROOT), d = DELTA[side];
      var r = cell.row + d[0], c = cell.col + d[1];
      var inPlan = r >= 0 && c >= 0 && r < lay.L && c < lay.C;
      var other = inPlan ? roomAt(r, c) : null;
      text = (other && other.id === room.id)
        ? room.name + ', dans la pi\u00e8ce (c\u00f4t\u00e9 ' + EDGES[side] + ')'
        : room.name + ', ' + WALLS[side] + (other ? ' (mitoyen avec ' + other.name + ')' : '');
    }
    return text;
  }

  // Vrai si au moins un équipement (de n'importe quelle couche) sortirait d'une grille de C × L.
  function outside(C, L) {
    return M().layerIds().some(function (id) {
      return list(id).some(function (n) { return n.x > C * M().posSteps || n.y > L * M().posSteps; });
    });
  }

  // ---------- circuits : lecture ----------

  function sameName(a, b) { return M().circuitKey(a) === M().circuitKey(b); }
  function hasName(arr, name) { return arr.some(function (c) { return sameName(c, name); }); }
  function pickName(arr, name) { return arr.filter(function (c) { return sameName(c, name); })[0] || null; }

  // V045 : les circuits sont des objets { id, name } ; nœuds et liens portent l'identifiant.
  function registry(layerId) { return (known(layerId) && R.store.layerData(layerId).circuits) || []; }

  function circuitName(layerId, id) {
    var c = registry(layerId).filter(function (x) { return x.id === id; })[0];
    return c ? c.name : '';
  }

  // Noms des circuits de la couche, triés.
  function circuits(layerId) {
    return registry(layerId).map(function (c) { return c.name; }).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  }

  // Référence d'un nom saisi : { id, name, add } ; id '' = hors circuit ; `add` = circuit à créer lors de l'écriture.
  function refOf(layerId, name) {
    var clean = M().cleanCircuitName(name);
    if (!clean) { return { id: '', name: '', add: null }; }
    var found = registry(layerId).filter(function (c) { return M().circuitKey(c.name) === M().circuitKey(clean); })[0];
    if (found) { return { id: found.id, name: found.name, add: null }; }
    var made = { id: R.ids.generate('cir'), name: clean };
    return { id: made.id, name: clean, add: made };
  }

  // Équipements simples reliés à `startId` par des liens du circuit `circuit` (sans traverser un tableau ni une boîte de dérivation),
  // tableaux / boîtes de dérivation rencontrés (`boundary`) et liens concernés (`linkIds`).
  function groupOf(layerId, startId, circuit) {
    var seen = Object.create(null), nodes = [startId], boundary = [], linkIds = [], queue = [startId];
    seen[startId] = true;
    while (queue.length) {
      var id = queue.shift();
      linksOf(layerId, id).forEach(function (k) {
        if (!sameName(k.circuit || '', circuit)) { return; }
        if (linkIds.indexOf(k.id) < 0) { linkIds.push(k.id); }
        var otherId = k.from === id ? k.to : k.from;
        var other = find(layerId, otherId);
        if (!other) { return; }
        if (isMulti(layerId, other)) { if (boundary.indexOf(otherId) < 0) { boundary.push(otherId); } }
        else if (!seen[otherId]) { seen[otherId] = true; nodes.push(otherId); queue.push(otherId); }
      });
    }
    return { nodes: nodes, boundary: boundary, linkIds: linkIds };
  }

  // ---------- écriture ----------

  // Applique `fn` à une copie { nodes, links } de la couche ; la couche et plan.layers disparaissent quand ils sont vides.
  function write(layerId, fn, add) {
    return R.store.update(function (d) {
      var plan = Object.assign({}, d.plan || {});
      var layers = Object.assign({}, plan.layers || {});
      var cur = layers[layerId] || { nodes: [], links: [] };
      var l = { nodes: cur.nodes.slice(), links: cur.links.slice() };
      var circ = (cur.circuits || []).slice();
      if (add) { circ.push(add); }
      fn(l);
      // V045 : un circuit sans équipement, lien ni module du tableau disparaît.
      var used = Object.create(null);
      l.nodes.forEach(function (n) { (n.circuits || []).forEach(function (c) { used[c] = true; }); });
      l.links.forEach(function (k) { used[k.circuit] = true; });
      if (cur.board) {
        l.board = cur.board;
        cur.board.rows.forEach(function (r) { r.modules.forEach(function (m) { used[m.circuit] = true; }); });
      }
      circ = circ.filter(function (c) { return used[c.id]; });
      if (circ.length) { l.circuits = circ; }
      if (l.nodes.length || l.links.length || l.board) { layers[layerId] = l; } else { delete layers[layerId]; }
      if (Object.keys(layers).length) { plan.layers = layers; } else { delete plan.layers; }
      d.plan = plan;
    });
  }

  function saved(res, extra) {
    return res.ok ? Object.assign({ ok: true }, extra || {}) : fail('Enregistrement refus\u00e9 : ' + (res.errors || []).join(' '));
  }

  // V042 : la position (x, y), en pas, est-elle sur le plan ?
  function onPlan(lay, x, y) { return x >= 0 && y >= 0 && x <= lay.C * M().posSteps && y <= lay.L * M().posSteps; }

  function inGrid(lay, row, col) {
    return typeof row === 'number' && typeof col === 'number' && row === Math.floor(row) && col === Math.floor(col) &&
      row >= 0 && col >= 0 && row < lay.L && col < lay.C;
  }

  function mapNodes(l, ids, fn) {
    l.nodes = l.nodes.map(function (n) { return ids.indexOf(n.id) >= 0 ? Object.assign({}, n, fn(n)) : n; });
  }

  function withCircuit(n, circuit) {
    return { circuits: hasName(circuitsOf(n), circuit) ? circuitsOf(n) : circuitsOf(n).concat(circuit) };
  }

  // Donne le circuit `circuit` ('' = hors circuit) à tous les équipements simples du groupe ; les liens du groupe suivent ;
  // les tableaux / boîtes de dérivation voisins reçoivent le circuit (ou, pour « hors circuit », perdent leurs liens avec le groupe).
  function applyGroupCircuit(l, group, circuit) {
    mapNodes(l, group.nodes, function () { return { circuits: circuit ? [circuit] : [] }; });
    if (circuit) {
      mapNodes(l, group.boundary, function (n) { return withCircuit(n, circuit); });
      l.links = l.links.map(function (k) { return group.linkIds.indexOf(k.id) >= 0 ? Object.assign({}, k, { circuit: circuit }) : k; });
    } else {
      l.links = l.links.filter(function (k) {
        if (group.linkIds.indexOf(k.id) < 0) { return true; }
        return group.nodes.indexOf(k.from) >= 0 && group.nodes.indexOf(k.to) >= 0;
      }).map(function (k) { return group.linkIds.indexOf(k.id) >= 0 ? Object.assign({}, k, { circuit: '' }) : k; });
    }
  }

  // fields : { type, variant?, x, y, label?, circuit? } (x, y : position sur le plan, en pas de 1/20 de case) — fige d'abord la disposition du plan du logement (la grille ne bouge plus ensuite).
  function create(layerId, fields) {
    if (!known(layerId)) { return fail('Cette couche n\u2019existe pas.'); }
    var f = Object.assign({}, fields || {});
    if (networked(layerId)) { delete f.circuit; delete f.circuits; }
    var ref = null;
    if (f.circuit !== undefined) { ref = refOf(layerId, f.circuit); f.circuits = ref.id ? [ref.id] : []; delete f.circuit; }
    var node = M().newNode(layerId, f);
    if (!node) { return fail('Type d\u2019\u00e9quipement inconnu.'); }
    if (list(layerId).length >= M().layerLimits.nodes) { return fail('Nombre maximal d\u2019\u00e9quipements atteint pour cette couche.'); }
    var pinned = F().pin(F().ROOT);
    if (!pinned.ok) { return pinned; }
    if (!onPlan(F().layout(F().ROOT), node.x, node.y)) { return fail('Cette position est hors du plan.'); }
    var res = write(layerId, function (l) { l.nodes.push(node); }, ref && ref.add);
    return saved(res, { node: node });
  }

  // patch : { type?, variant?, label?, note? } — changer de type remet la variante par défaut du nouveau type.
  // Les circuits se changent avec setCircuit / addCircuit / removeCircuit.
  function update(layerId, id, patch, force) {
    var node = find(layerId, id);
    if (!node) { return gone(); }
    var p = patch || {};
    var next = Object.assign({}, node);
    if (p.type !== undefined && p.type !== node.type) {
      if (!M().nodeTypes(layerId).some(function (t) { return t.id === p.type; })) { return fail('Type d\u2019\u00e9quipement inconnu.'); }
      if (!M().nodeIsMulti(layerId, p.type) && circuitsOf(node).length > 1) {
        return fail('Retirez d\u2019abord les circuits en trop avant de changer de type.');
      }
      next.type = p.type;
      next.variant = M().nodeVariant(layerId, p.type, p.variant);
    } else if (p.variant !== undefined) {
      next.variant = M().nodeVariant(layerId, node.type, p.variant);
    }
    if (p.label !== undefined) { next.label = String(p.label).replace(/\s+/g, ' ').trim().slice(0, 60); }
    if (p.note !== undefined) { next.note = String(p.note).trim().slice(0, 500); }
    if (JSON.stringify(next) === JSON.stringify(node)) { return { ok: true, unchanged: true }; }
    // V035 : changer de type / variante peut rendre des liens impossibles (réseau non pris en charge) : supprimés après confirmation.
    var bad = [];
    if (networked(layerId)) {
      var nn = netsOf(layerId, next);
      bad = linksOf(layerId, id).filter(function (k) { return nn.indexOf(k.circuit) < 0; });
      if (bad.length && !force) {
        return { ok: false, confirm: { message: 'Ce changement supprime ' + plural(bad.length, 'lien', 'liens') + ' : le nouvel \u00e9quipement ne se raccorde pas \u00e0 ce r\u00e9seau.' } };
      }
    }
    var res = write(layerId, function (l) {
      l.nodes = l.nodes.map(function (n) { return n.id === id ? next : n; });
      if (bad.length) { l.links = l.links.filter(function (k) { return !bad.some(function (b) { return b.id === k.id; }); }); }
    });
    return saved(res);
  }

  // Déplace l'équipement en (x, y), en pas de 1/20 de case depuis le coin haut gauche du plan (V042).
  function move(layerId, id, x, y) {
    var node = find(layerId, id);
    if (!node) { return gone(); }
    var nx = Math.round(x), ny = Math.round(y);
    if (!(isFinite(nx) && isFinite(ny)) || !onPlan(F().layout(F().ROOT), nx, ny)) { return fail('Cette position est hors du plan.'); }
    if (node.x === nx && node.y === ny) { return { ok: true, unchanged: true }; }
    var res = write(layerId, function (l) {
      l.nodes = l.nodes.map(function (n) { return n.id === id ? Object.assign({}, n, { x: nx, y: ny }) : n; });
    });
    return saved(res);
  }

  // Micro-déplacement : (dx, dy) en pas, borné au plan.
  function nudge(layerId, id, dx, dy) {
    var node = find(layerId, id);
    if (!node) { return gone(); }
    var lay = F().layout(F().ROOT), S = M().posSteps;
    return move(layerId, id, Math.min(lay.C * S, Math.max(0, node.x + (dx || 0))), Math.min(lay.L * S, Math.max(0, node.y + (dy || 0))));
  }

  // Supprime l'équipement et ses liens (dans la même opération, sinon la validation refuserait des liens orphelins).
  function remove(layerId, id) {
    if (!find(layerId, id)) { return gone(); }
    var res = write(layerId, function (l) {
      l.nodes = l.nodes.filter(function (n) { return n.id !== id; });
      l.links = l.links.filter(function (k) { return k.from !== id && k.to !== id; });
    });
    return saved(res);
  }

  // ---------- circuits : changements ----------

  // Équipement simple : change son circuit ('' = hors circuit). Les équipements qui lui sont reliés (même circuit) suivent ;
  // si cela touche d'autres équipements ou supprime des liens, renvoie { ok: false, confirm: { message } } tant que `force` n'est pas vrai.
  // Tableau / boîte de dérivation : équivaut à addCircuit.
  function setCircuit(layerId, id, name, force) {
    if (networked(layerId)) { return netFixed(); }
    var node = find(layerId, id);
    if (!node) { return gone(); }
    if (isMulti(layerId, node)) { return addCircuit(layerId, id, name, force); }
    var ref = refOf(layerId, name), next = ref.id;
    var cur = circuitsOf(node)[0] || '';
    if (sameName(cur, next)) { return { ok: true, unchanged: true }; }
    var group = groupOf(layerId, id, cur);
    var others = group.nodes.length - 1;
    var dropped = next ? 0 : group.boundary.length;
    if ((others > 0 || dropped > 0) && !force) {
      return { ok: false, confirm: { message:
        'Passer cet \u00e9quipement du circuit \u00ab ' + (circuitName(layerId, cur) || M().noCircuit) + ' \u00bb au circuit \u00ab ' + (ref.name || M().noCircuit) + ' \u00bb ?' +
        (others > 0 ? ' ' + plural(others, 'autre \u00e9quipement reli\u00e9 change', 'autres \u00e9quipements reli\u00e9s changent') + ' aussi de circuit.' : '') +
        (dropped > 0 ? ' Les liens avec un tableau ou une bo\u00eete de d\u00e9rivation seront supprim\u00e9s.' : '') } };
    }
    return saved(write(layerId, function (l) { applyGroupCircuit(l, group, next); }, ref.add));
  }

  // Tableau / boîte de dérivation : ajoute un circuit. Ses liens « hors circuit » ne sont plus valables (les deux extrémités doivent
  // être hors circuit) : ils sont supprimés, après confirmation.
  function addCircuit(layerId, id, name, force) {
    if (networked(layerId)) { return netFixed(); }
    var node = find(layerId, id);
    if (!node) { return gone(); }
    var ref = refOf(layerId, name), c = ref.id;
    if (!c) { return { ok: true, unchanged: true }; }
    if (!isMulti(layerId, node)) { return setCircuit(layerId, id, name, force); }
    if (hasName(circuitsOf(node), c)) { return { ok: true, unchanged: true }; }
    if (circuitsOf(node).length >= M().circuitsMax) { return fail('Nombre maximal de circuits atteint pour cet \u00e9quipement.'); }
    var bad = circuitsOf(node).length ? [] : linksOf(layerId, id).filter(function (k) { return !(k.circuit || ''); });
    if (bad.length && !force) {
      return { ok: false, confirm: { message: 'Rattacher cet \u00e9quipement au circuit \u00ab ' + ref.name + ' \u00bb supprime ' + plural(bad.length, 'lien', 'liens') + ' \u00ab hors circuit \u00bb.' } };
    }
    return saved(write(layerId, function (l) {
      mapNodes(l, [id], function (n) { return withCircuit(n, c); });
      l.links = l.links.filter(function (k) { return !bad.some(function (b) { return b.id === k.id; }); });
    }, ref.add));
  }

  // Tableau / boîte de dérivation : retire un circuit et les liens de ce circuit (confirmation si des liens disparaissent).
  function removeCircuit(layerId, id, name, force) {
    if (networked(layerId)) { return netFixed(); }
    var node = find(layerId, id);
    if (!node) { return gone(); }
    var cur = pickName(circuitsOf(node), name);
    if (!cur) { return { ok: true, unchanged: true }; }
    var dead = linksOf(layerId, id).filter(function (k) { return sameName(k.circuit || '', cur); });
    if (dead.length && !force) {
      return { ok: false, confirm: { message: 'Retirer le circuit \u00ab ' + circuitName(layerId, cur) + ' \u00bb de cet \u00e9quipement supprime ' + plural(dead.length, 'lien', 'liens') + ' de ce circuit.' } };
    }
    return saved(write(layerId, function (l) {
      mapNodes(l, [id], function (n) { return { circuits: circuitsOf(n).filter(function (c) { return !sameName(c, cur); }) }; });
      l.links = l.links.filter(function (k) { return !dead.some(function (d) { return d.id === k.id; }); });
    }));
  }

  // ---------- liens ----------

  function unlink(layerId, linkId) {
    if (!links(layerId).some(function (k) { return k.id === linkId; })) { return fail('Ce lien n\u2019existe plus.'); }
    return saved(write(layerId, function (l) { l.links = l.links.filter(function (k) { return k.id !== linkId; }); }));
  }

  // V035 : couche à réseaux (eau). Deux équipements ne se relient que s'ils ont un réseau en commun (imposé par leurs types) :
  // aucun → refus ; un seul → lien sur ce réseau ; plusieurs → { ok: false, choose } puis rappel avec `opts.circuit` (identifiant du réseau).
  function connectNet(layerId, A, B, o) {
    var na = netsOf(layerId, A), nb = netsOf(layerId, B);
    var common = na.filter(function (x) { return nb.indexOf(x) >= 0; });
    function names(ids) { return ids.map(function (x) { return M().netLabel(layerId, x).toLowerCase(); }).join(', '); }
    if (!common.length) {
      return fail('Liaison impossible : \u00ab ' + M().nodeLabel(layerId, A.type, A.variant) + ' \u00bb (' + names(na) + ') et \u00ab ' +
        M().nodeLabel(layerId, B.type, B.variant) + ' \u00bb (' + names(nb) + ') n\u2019ont aucun r\u00e9seau en commun.');
    }
    var net;
    if (common.length === 1) { net = common[0]; }
    else if (o.circuit && common.indexOf(o.circuit) >= 0) { net = o.circuit; }
    else {
      var labels = {};
      common.forEach(function (x) { labels[x] = M().netLabel(layerId, x); });
      return { ok: false, choose: { circuits: common.slice(), labels: labels, title: 'R\u00e9seau du lien', subtitle: 'Choisissez le r\u00e9seau \u00e0 relier', label: 'R\u00e9seau' } };
    }
    var k = M().newLink({ from: A.id, to: B.id, circuit: net });
    return saved(write(layerId, function (l) { l.links.push(k); }), { linked: true, link: k });
  }

  // Relie l'équipement `aId` (départ) à `bId` (arrivée), ou supprime le lien s'il existe déjà.
  // Les deux équipements doivent finir sur le même circuit :
  //  - équipement sans circuit relié à un équipement avec circuit : il prend ce circuit (avec les équipements qui lui sont reliés) ;
  //  - deux circuits différents : { ok: false, confirm } — l'arrivée passe sur le circuit du départ si `opts.force` ;
  //  - tableau / boîte de dérivation à plusieurs circuits : { ok: false, choose: { circuits } } — rappeler avec `opts.circuit`.
  // Renvoie { ok: true, linked } ou { ok: true, removed } ou { ok: false, error | confirm | choose }.
  // Menu de choix d'un circuit : identifiants et noms affichés.
  function choice(layerId, ids) {
    var labels = {};
    ids.forEach(function (c) { labels[c] = circuitName(layerId, c); });
    return { circuits: ids.slice(), labels: labels };
  }

  function connect(layerId, aId, bId, opts) {
    var o = opts || {};
    var A = find(layerId, aId), B = find(layerId, bId);
    if (!A || !B) { return gone(); }
    if (aId === bId) { return fail('Un \u00e9quipement ne peut pas \u00eatre reli\u00e9 \u00e0 lui-m\u00eame.'); }
    var existing = between(layerId, aId, bId);
    if (existing) { var u = unlink(layerId, existing.id); return u.ok ? { ok: true, removed: true } : u; }
    if (links(layerId).length >= M().layerLimits.links) { return fail('Nombre maximal de liens atteint pour cette couche.'); }

    if (networked(layerId)) { return connectNet(layerId, A, B, o); }
    var mA = isMulti(layerId, A), mB = isMulti(layerId, B);
    var ca = circuitsOf(A), cb = circuitsOf(B);
    var target = '';
    var retarget = null;       // équipement simple dont le groupe prend le circuit `target`
    var addTo = [];            // tableaux / boîtes de dérivation qui reçoivent le circuit `target`

    if (!mA && !mB) {
      if (!ca.length && !cb.length) { target = ''; }
      else if (!ca.length) { target = cb[0]; retarget = A; }
      else if (!cb.length) { target = ca[0]; retarget = B; }
      else if (sameName(ca[0], cb[0])) { target = ca[0]; }
      else { target = ca[0]; retarget = B; }
    } else if (mA && mB) {
      var common = ca.filter(function (c) { return hasName(cb, c); });
      var cands = common.length ? common : (ca.length ? ca : cb);
      if (!cands.length) { target = ''; }
      else if (cands.length === 1) { target = cands[0]; }
      else if (o.circuit && hasName(cands, o.circuit)) { target = pickName(cands, o.circuit); }
      else { return { ok: false, choose: choice(layerId, cands) }; }
      if (target) {
        if (!hasName(ca, target)) { addTo.push(aId); }
        if (!hasName(cb, target)) { addTo.push(bId); }
      }
    } else {
      var Mn = mA ? A : B, X = mA ? B : A;
      var cm = circuitsOf(Mn), cx = circuitsOf(X)[0] || '';
      if (cx) { target = cx; if (!hasName(cm, cx)) { addTo.push(Mn.id); } }
      else if (!cm.length) { target = ''; }
      else if (cm.length === 1) { target = cm[0]; retarget = X; }
      else if (o.circuit && hasName(cm, o.circuit)) { target = pickName(cm, o.circuit); retarget = X; }
      else { return { ok: false, choose: choice(layerId, cm) }; }
    }

    var group = null;
    if (retarget) { group = groupOf(layerId, retarget.id, circuitsOf(retarget)[0] || ''); }
    // Deux équipements déjà sur des circuits différents : l'arrivée change de circuit seulement après confirmation.
    if (retarget && circuitsOf(retarget)[0] && !o.force) {
      var others = group.nodes.length - 1;
      return { ok: false, confirm: { message:
        'Cet \u00e9quipement est sur le circuit \u00ab ' + circuitName(layerId, circuitsOf(retarget)[0]) + ' \u00bb. Le passer sur le circuit \u00ab ' + circuitName(layerId, target) + ' \u00bb pour le relier ?' +
        (others > 0 ? ' ' + plural(others, 'autre \u00e9quipement reli\u00e9 change', 'autres \u00e9quipements reli\u00e9s changent') + ' aussi de circuit.' : '') } };
    }

    var k = M().newLink({ from: aId, to: bId, circuit: target });
    var res = write(layerId, function (l) {
      if (group) { applyGroupCircuit(l, group, target); }
      mapNodes(l, addTo, function (n) { return withCircuit(n, target); });
      l.links.push(k);
    });
    return saved(res, { linked: true, link: k });
  }

  R.ns('features').network = {
    walls: WALLS, list: list, links: links, find: find, linksOf: linksOf, between: between, isMulti: isMulti,
    roomAt: roomAt, cellOf: cellOf, describe: describe, outside: outside,
    networked: networked, netsOf: netsOf,
    circuits: circuits, circuitName: circuitName,
    create: create, update: update, move: move, nudge: nudge, remove: remove,
    setCircuit: setCircuit, addCircuit: addCircuit, removeCircuit: removeCircuit,
    unlink: unlink, connect: connect
  };
})();
