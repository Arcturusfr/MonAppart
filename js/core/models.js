/*
  js/core/models.js — Application « MonAppart »
  Version : V055
  Horodatage : 2027-01-02 13:25 (heure de Paris)
  Résumé : V055 : nouveau type d’ouverture « Jonction » (cloison supprimée sur tout le côté des cases, sans montants). V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V050 : arborescence — icônes de pièce agrandies (rail et volet déployé), libellé court de 6 caractères sous l’icône dans le rail, alerte non bloquante si même icône et même libellé. V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045a : tableau par défaut dans l’ordre réel (disjoncteur général en haut, une rangée alignée dessous, 10 fusibles). V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V042a : correctifs de l'alignement — l'espace entre deux cases n'est plus sauté (les cases comptent avec leur espace : repère continu), plus d'aimantation sur les murs et le centre des cases (seul l'alignement exact sur les autres équipements aimante), les flèches s'arrêtent sur l'abscisse / l'ordonnée d'un autre équipement qu'elles croisent (l'alignement est toujours atteignable). V042 : les couches techniques deviennent un dessin libre posé sur le plan (plus de rattachement aux cases) — position `x`, `y` en pas de 1/20 de case (entiers, `schemaVersion` 5, migration de `row`/`col`/`fx`/`fy`), alignement exact, plus de cartouche, plan d'une pièce = même dessin à une autre échelle ; pavé de flèches en croix ; confirmation avant de supprimer un équipement. V041 : positions indépendantes de l'échelle (cause du mauvais report vers les pièces et des alignements impossibles) — `fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4 (migration de la plage utile vers la case entière) ; micro-déplacement continu d'une case à l'autre ; aimantation sur les murs, le centre et les tiers de la case. V040a : micro-déplacement — cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur), répétition en appui prolongé, plus de limite aux murs (le centre de l'équipement reste seulement dans sa case) ; la fenêtre flottante ne cache plus l'équipement sélectionné (le plan défile à chaque changement de position, pas seulement à la sélection). V040 : position continue des équipements dans leur case (fx, fy ; schemaVersion 3, migration de side), aimantation sur murs / centre / tiers et alignement sur les autres équipements, micro-déplacements (flèches), cartouche seulement quand deux équipements se recouvrent, conversion exacte vers le plan d'une pièce. V036 : type « coude » (point de passage) pour l'électricité et l'eau (variantes eau froide / chaude / évacuation). V035 : couche Eau — types « raccordements » (arrivée générale, vanne, point d'eau, point d'évacuation) et « appareils » (8 variantes), réseaux eau froide / eau chaude / évacuation imposés par le type (`nets`), `nodeNets`, `layerNetworks`, `netLabel`, validation des liens d'eau. V032 : circuits (nœud.circuits ; tableau et boîte de dérivation multi-circuits), prises 2P+T / 2P (« classique » devient 2P) / sortie de câble. V031 : champ « side » (mur de la case), nodeVariant, layerLimits, nodeSides. V030 : modèle v2 (plan.layers : nœuds et liens des couches Électricité/Eau), migrate v1 → v2, cleanLayers, validation des couches, newNode/newLink ; V024 : cleanOpenings.
*/
(function () {
  'use strict';

  var R = window.Rangement;

  function nowIso() { return new Date().toISOString(); }

  function text(value) { return typeof value === 'string' ? value.trim() : ''; }

  // Minuscules, sans accents, espaces rognés : sert aux comparaisons de noms et à la recherche.
  function normalizeText(value) {
    var t = typeof value === 'string' ? value : '';
    if (t.normalize) { t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    return t.toLowerCase().trim();
  }

  // Niveau d'un emplacement selon sa profondeur : sert au code couleur (0 = pièce, 1 = emplacement de premier ordre, 2+ = sous-emplacement).
  function levelOf(depth) {
    return depth <= 0 ? 'piece' : (depth === 1 ? 'emplacement' : 'sous');
  }

  // Libellé de la racine : « Logement » + précision éventuelle (R.config.dwellingName).
  function rootLabel() {
    var n = R.config.dwellingName;
    return 'Logement' + (n ? ' \u2014 ' + n : '');
  }

  function kindLabel(kind) {
    var found = R.config.kinds.filter(function (k) { return k.id === kind; })[0];
    return found ? found.label : (kind || '');
  }

  function newLocation(fields) {
    var f = fields || {};
    var now = nowIso();
    return {
      id: R.ids.generate('loc'),
      parentId: f.parentId || null,
      name: text(f.name),
      kind: text(f.kind) || 'autre',
      note: text(f.note),
      icon: text(f.icon),       // V047 : icône choisie (pièces), '' = par défaut
      short: text(f.short).slice(0, 7), // V050 : libellé court (pièces), affiché dans le rail
      labelPos: text(f.labelPos), // V049 : position du nom dans les plans, '' = à gauche
      geometry: null,           // réservé au futur plan SVG
      createdAt: now,
      updatedAt: now
    };
  }

  function cleanTags(tags) {
    var seen = {};
    return (Array.isArray(tags) ? tags : []).map(text).filter(function (t) {
      if (!t || seen[t.toLowerCase()]) { return false; }
      seen[t.toLowerCase()] = true;
      return true;
    });
  }

  function newItem(fields) {
    var f = fields || {};
    var now = nowIso();
    var given = f.quantity !== undefined && f.quantity !== null && f.quantity !== '';
    var q = Number(f.quantity);
    return {
      id: R.ids.generate('itm'),
      locationId: f.locationId,
      name: text(f.name),
      quantity: (given && isFinite(q) && q >= 0) ? q : 1,
      tags: cleanTags(f.tags),
      note: text(f.note),
      createdAt: now,
      updatedAt: now
    };
  }

  // Ouvertures (portes, passages, fenêtres) d'un plan : segments sur les bords de la grille.
  // { id, o: 'h' | 'v', row, col, len, kind, swing, hinge }
  //  - 'h' : trait horizontal « row » (0 = bord haut) ; la case de départ est « col » ; 'v' : trait vertical « col » (0 = bord gauche), case de départ « row » ;
  //  - len : nombre de cases (entier) ; kind : 'porte' | 'fenetre' | 'coulissante' ;
  //  - swing : arc de battant (porte seulement) : null (passage sans porte), 'a' (côté haut / gauche), 'b' (côté bas / droit) ;
  //  - hinge : 'start' (charnière à gauche / en haut) ou 'end'.
  // Une seule ouverture par côté de case : toute ouverture qui en chevauche une autre (déjà retenue) est ignorée.
  var OPENING_KINDS = ['porte', 'fenetre', 'coulissante', 'jonction'];

  function cleanOpenings(list) {
    var out = [];
    var taken = {};
    var ids = {};
    if (!Array.isArray(list)) { return out; }
    function n(v, min, max) { return (typeof v === 'number' && v === Math.floor(v) && v >= min && v <= max) ? v : null; }
    list.forEach(function (o) {
      if (out.length >= 400 || !o || typeof o !== 'object') { return; }
      if (o.o !== 'h' && o.o !== 'v') { return; }
      var h = o.o === 'h';
      var e = n(h ? o.row : o.col, 0, 60);
      var a = n(h ? o.col : o.row, 0, 60);
      var len = n(o.len, 1, 60);
      if (e === null || a === null || len === null) { return; }
      var keys = [];
      for (var i = 0; i < len; i++) { keys.push(o.o + ':' + e + ':' + (a + i)); }
      if (keys.some(function (k) { return taken[k]; })) { return; }
      keys.forEach(function (k) { taken[k] = true; });
      var id = (typeof o.id === 'string' && o.id && !ids[o.id]) ? o.id : 'opn_' + o.o + e + '_' + a;
      ids[id] = true;
      var kind = OPENING_KINDS.indexOf(o.kind) >= 0 ? o.kind : 'porte';
      out.push({
        id: id, o: o.o, row: h ? e : a, col: h ? a : e, len: len, kind: kind,
        swing: (kind === 'porte' && (o.swing === 'a' || o.swing === 'b')) ? o.swing : null,
        hinge: o.hinge === 'end' ? 'end' : 'start'
      });
    });
    return out;
  }

  // ---------- Couches techniques (schemaVersion 2 ; position continue depuis la version 3) ----------
  // plan.layers.<couche> = { nodes: [], links: [] }, posés sur la même grille (cols/rows) que les pièces.
  //  - nœud : { id: 'nod_…', type, variant, x, y, circuits, label, note } : un équipement posé sur le plan en (x, y), en pas de 1/20 de case (V042).
  //    « circuits » : noms des circuits électriques auxquels il est rattaché ; [] = « Hors circuit ». Un équipement n'a qu'un circuit au plus,
  //    sauf les types « multi » (tableau, boîte de dérivation) qui peuvent en avoir plusieurs.
  //    « fx », « fy » (V040) : position dans la case, de 0 (contre le mur gauche / haut) à 1 (contre le mur droit / bas) ; 0,5 / 0,5 = centre ; V040a : peut sortir de [0, 1] jusqu'au bord de la case. Remplacent « side » (v2).
  //    Aucun rattachement explicite à une pièce : la pièce se déduit de la position dans le logement.
  //    « variant » précise le type quand il en a (prise : 'classique' | 'cable') ; null sinon.
  //  - lien : { id: 'lnk_…', from, to, circuit } entre deux nœuds de la même couche ; circuit = circuit commun aux deux extrémités ('' = hors circuit).
  // Une couche sans élément n'est pas enregistrée (comme « openings » sans ouverture).
  var LAYER_NODE_TYPES = {
    electricite: [
      { id: 'tableau', label: 'Tableau \u00e9lectrique', variants: [], multi: true },
      { id: 'prise', label: 'Prise', variants: [
        { id: 'p2t', label: 'Prise 2P+T' },
        { id: 'p2', label: 'Prise 2P (sans terre)' },
        { id: 'cable', label: 'Sortie de c\u00e2ble' }
      ] },
      { id: 'interrupteur', label: 'Interrupteur', variants: [] },
      { id: 'luminaire', label: 'Point lumineux', variants: [] },
      { id: 'derivation', label: 'Bo\u00eete de d\u00e9rivation', variants: [], multi: true },
      { id: 'coude', label: 'Coude', variants: [] }       // V036 : point de passage d'un câble (changement de direction, piquage)
    ],
    // V035 : « raccordements » (points du réseau) et « appareils ». `nets` = réseaux auxquels l'équipement se raccorde (imposés par le type
    // ou la variante) ; pas de circuits pour l'eau. `group` = rubrique de la liste déroulante.
    eau: [
      { id: 'arrivee', label: 'Arriv\u00e9e g\u00e9n\u00e9rale', group: 'Raccordements', nets: ['froide'], variants: [] },
      { id: 'vanne', label: 'Vanne', group: 'Raccordements', variants: [
        { id: 'froide', label: 'Vanne eau froide', nets: ['froide'] },
        { id: 'chaude', label: 'Vanne eau chaude', nets: ['chaude'] }
      ] },
      { id: 'coude', label: 'Coude', group: 'Raccordements', variants: [      // V036 : point de passage d'une canalisation (changement de direction, piquage)
        { id: 'froide', label: 'Coude eau froide', nets: ['froide'] },
        { id: 'chaude', label: 'Coude eau chaude', nets: ['chaude'] },
        { id: 'evac', label: 'Coude \u00e9vacuation', nets: ['evac'] }
      ] },
      { id: 'piquage', label: 'Point d\u2019eau', group: 'Raccordements', variants: [
        { id: 'froide', label: 'Point d\u2019eau froide', nets: ['froide'] },
        { id: 'chaude', label: 'Point d\u2019eau chaude', nets: ['chaude'] }
      ] },
      { id: 'evacuation', label: 'Point d\u2019\u00e9vacuation', group: 'Raccordements', nets: ['evac'], variants: [] },
      { id: 'appareil', label: 'Appareil', group: 'Appareils', variants: [
        { id: 'lavabo', label: 'Lavabo', nets: ['froide', 'chaude', 'evac'] },
        { id: 'douche', label: 'Douche', nets: ['froide', 'chaude', 'evac'] },
        { id: 'baignoire', label: 'Baignoire', nets: ['froide', 'chaude', 'evac'] },
        { id: 'wc', label: 'WC', nets: ['froide', 'evac'] },
        { id: 'evier', label: '\u00c9vier', nets: ['froide', 'chaude', 'evac'] },
        { id: 'lavelinge', label: 'Lave-linge', nets: ['froide', 'evac'] },
        { id: 'lavevaisselle', label: 'Lave-vaisselle', nets: ['froide', 'evac'] },
        { id: 'chauffeeau', label: 'Chauffe-eau', nets: ['froide', 'chaude', 'evac'] }
      ] }
    ]
  };
  // V035 : réseaux des couches « à réseaux » (eau). Un lien d'une telle couche porte l'identifiant du réseau dans son champ `circuit`.
  var NETWORKS = {
    eau: [
      { id: 'froide', label: 'Eau froide' },
      { id: 'chaude', label: 'Eau chaude' },
      { id: 'evac', label: '\u00c9vacuation' }
    ]
  };
  var LAYER_MAX_COL = 39;   // plan.cols ≤ 40
  var LAYER_MAX_ROW = 59;   // plan.rows ≤ 60
  var SIDES = ['n', 'e', 's', 'w'];
  var VARIANT_ALIASES = { classique: 'p2' };   // V032 : « prise classique » (V031) devient « prise 2P (sans terre) »
  var NO_CIRCUIT = 'Hors circuit';
  var CIRCUIT_MAX_LEN = 40;
  var CIRCUITS_MAX = 20;
  var NODES_MAX = 500;
  var LINKS_MAX = 1000;

  function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }

  function intIn(v, min, max) { return (typeof v === 'number' && v === Math.floor(v) && v >= min && v <= max) ? v : null; }

  function shortText(value, max) { var t = text(value); return t.length > max ? t.slice(0, max) : t; }

  // Nom de circuit nettoyé ; '' = « Hors circuit » (nom vide ou égal à « Hors circuit »).
  function cleanCircuitName(v) {
    var t = text(v).replace(/\s+/g, ' ');
    if (t.length > CIRCUIT_MAX_LEN) { t = t.slice(0, CIRCUIT_MAX_LEN).trim(); }
    return normalizeText(t) === normalizeText(NO_CIRCUIT) ? '' : t;
  }

  // Clé de comparaison de deux noms de circuit (sans accent ni casse).
  function circuitKey(v) { return normalizeText(cleanCircuitName(v)); }

  // Liste de circuits nettoyée pour un type : sans doublon ni nom vide, un seul circuit sauf pour les types « multi ».
  function cleanCircuits(t, list) {
    var out = [];
    var seen = Object.create(null);
    (Array.isArray(list) ? list : []).forEach(function (c) {
      var name = cleanCircuitName(c);
      var key = normalizeText(name);
      if (!name || seen[key]) { return; }
      seen[key] = true;
      out.push(name);
    });
    return out.slice(0, t.multi ? CIRCUITS_MAX : 1);
  }

  function nodeIsMulti(layerId, typeId) {
    var t = findNodeType(layerId, typeId);
    return !!(t && t.multi);
  }

  function sideOf(v) { return SIDES.indexOf(v) >= 0 ? v : null; }

  // V041 : position dans la case en fraction de la CASE ENTIÈRE, indépendante de l'échelle d'affichage : fx = 0 sur le mur gauche, 1 sur le mur droit,
  // 0,5 au milieu (idem fy avec haut / bas). Le centre de l'équipement reste dans sa case (0 à 1) ; le symbole, lui, peut dépasser. 3 décimales ;
  // `def` si la valeur n'est pas un nombre. (V040 : fraction d'une plage utile réduite d'une marge de 13 px ; migrée en version 4.)
  function posOf(v, def) { return (typeof v === 'number' && isFinite(v)) ? Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000 : def; }
  function posValid(v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= 1; }

  // V042 : position d'un équipement sur le plan du logement : x, y entiers en PAS de 1/20 de case, comptés depuis le coin haut gauche du plan (x = 20 : bord droit de
  // la première colonne). Aucun rattachement aux cases : deux équipements sont alignés si leur x (ou leur y) est identique. La case se déduit de la position.
  var POS_STEPS = 20;
  var POS_MAX_X = (LAYER_MAX_COL + 1) * POS_STEPS, POS_MAX_Y = (LAYER_MAX_ROW + 1) * POS_STEPS;
  function stepOf(v, max, def) { return (typeof v === 'number' && isFinite(v)) ? Math.min(max, Math.max(0, Math.round(v))) : def; }
  function stepValid(v, max) { return typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 0 && v <= max; }

  // Position (fx, fy) équivalente à un ancien « side » (v2) : près de ce mur, au milieu de celui-ci ; sans mur = centre de la case.
  var WALL_MARGIN = 0.15;
  function sidePos(side) {
    if (side === 'n') { return { fx: 0.5, fy: WALL_MARGIN }; }
    if (side === 's') { return { fx: 0.5, fy: 1 - WALL_MARGIN }; }
    if (side === 'w') { return { fx: WALL_MARGIN, fy: 0.5 }; }
    if (side === 'e') { return { fx: 1 - WALL_MARGIN, fy: 0.5 }; }
    return { fx: 0.5, fy: 0.5 };
  }

  // Étape v2 → v3 : position dans la plage utile de la case (sémantique de la version 3), converties ensuite en version 4 par l'étape 3.
  function sidePosV3(side) {
    if (side === 'n') { return { fx: 0.5, fy: 0 }; }
    if (side === 's') { return { fx: 0.5, fy: 1 }; }
    if (side === 'w') { return { fx: 0, fy: 0.5 }; }
    if (side === 'e') { return { fx: 1, fy: 0.5 }; }
    return { fx: 0.5, fy: 0.5 };
  }

  // Mur de la case le plus proche de la position (fx, fy), s'il est à moins de WALL_NEAR (de la case) ; sinon null (dans la case, loin des murs).
  var WALL_NEAR = 0.2;
  function posSide(fx, fy) {
    var d = [['w', fx], ['e', 1 - fx], ['n', fy], ['s', 1 - fy]];
    d.sort(function (a, b) { return a[1] - b[1]; });
    return d[0][1] <= WALL_NEAR ? d[0][0] : null;
  }

  function layerIds() { return Object.keys(LAYER_NODE_TYPES); }

  // Types de nœuds d'une couche (copie) : [{ id, label, variants: [{ id, label }] }]. Liste vide si la couche n'en a pas.
  function nodeTypes(layerId) {
    return hasOwn(LAYER_NODE_TYPES, layerId) ? JSON.parse(JSON.stringify(LAYER_NODE_TYPES[layerId])) : [];
  }

  function findNodeType(layerId, typeId) {
    var list = hasOwn(LAYER_NODE_TYPES, layerId) ? LAYER_NODE_TYPES[layerId] : [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === typeId) { return list[i]; } }
    return null;
  }

  function variantOk(t, v) {
    if (!t.variants.length) { return v === null; }
    if (t.variants.some(function (x) { return x.id === v; })) { return true; }
    var a = hasOwn(VARIANT_ALIASES, v) ? VARIANT_ALIASES[v] : null;      // ancien identifiant de variante : accepté (nettoyé au chargement)
    return !!a && t.variants.some(function (x) { return x.id === a; });
  }

  // Variante demandée si elle existe pour ce type, sinon la première ; null si le type n'a pas de variante.
  function pickVariant(t, v) {
    if (!t.variants.length) { return null; }
    if (typeof v === 'string' && hasOwn(VARIANT_ALIASES, v)) { v = VARIANT_ALIASES[v]; }
    return t.variants.some(function (x) { return x.id === v; }) ? v : t.variants[0].id;
  }

  // Variante valide pour ce type (la demandée, sinon la première) ; null si le type n'en a pas ou n'existe pas.
  function nodeVariant(layerId, typeId, variant) {
    var t = findNodeType(layerId, typeId);
    return t ? pickVariant(t, variant) : null;
  }

  // Libellé d'un nœud : celui de sa variante si elle existe (« Sortie de câble »), sinon celui de son type.
  function nodeLabel(layerId, type, variant) {
    var t = findNodeType(layerId, type);
    if (!t) { return type || ''; }
    var v = t.variants.filter(function (x) { return x.id === variant; })[0];
    return v ? v.label : t.label;
  }

  // V035 : réseaux d'une couche à réseaux (eau) : [{ id, label }] ; liste vide pour une couche à circuits (électricité).
  function layerNetworks(layerId) { return hasOwn(NETWORKS, layerId) ? JSON.parse(JSON.stringify(NETWORKS[layerId])) : []; }

  function netLabel(layerId, id) {
    var list = hasOwn(NETWORKS, layerId) ? NETWORKS[layerId] : [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i].label; } }
    return id || '';
  }

  // Réseaux auxquels un équipement se raccorde (imposés par son type / sa variante) ; [] hors couche à réseaux.
  function nodeNets(layerId, typeId, variant) {
    var t = findNodeType(layerId, typeId);
    if (!t) { return []; }
    var src = t.variants.length ? t.variants.filter(function (x) { return x.id === variant; })[0] : t;
    return src && src.nets ? src.nets.slice() : [];
  }

  function newNode(layerId, fields) {
    var f = fields || {};
    var t = findNodeType(layerId, f.type);
    if (!t) { return null; }
    return {
      id: R.ids.generate('nod'),
      type: t.id,
      variant: pickVariant(t, f.variant),
      x: stepOf(f.x, POS_MAX_X, POS_STEPS / 2),
      y: stepOf(f.y, POS_MAX_Y, POS_STEPS / 2),
      circuits: cleanCircuits(t, f.circuits !== undefined ? f.circuits : (f.circuit ? [f.circuit] : [])),
      label: shortText(f.label, 60),
      note: shortText(f.note, 500)
    };
  }

  function newLink(fields) {
    var f = fields || {};
    return { id: R.ids.generate('lnk'), from: f.from, to: f.to, circuit: shortText(f.circuit, 60) };
  }

  function cleanNodes(layerId, list) {
    var out = [];
    var ids = Object.create(null);
    if (!Array.isArray(list)) { return out; }
    list.forEach(function (n) {
      if (out.length >= NODES_MAX || !n || typeof n !== 'object') { return; }
      var t = findNodeType(layerId, n.type);
      var x = stepOf(n.x, POS_MAX_X, null), y = stepOf(n.y, POS_MAX_Y, null);
      if (x === null || y === null) {       // ancien format (case + position dans la case) lu tel quel
        var row = intIn(n.row, 0, LAYER_MAX_ROW), col = intIn(n.col, 0, LAYER_MAX_COL);
        if (row !== null && col !== null) { x = Math.round((col + posOf(n.fx, 0.5)) * POS_STEPS); y = Math.round((row + posOf(n.fy, 0.5)) * POS_STEPS); }
      }
      if (!t || x === null || y === null) { return; }
      var id = (typeof n.id === 'string' && n.id && !ids[n.id]) ? n.id : R.ids.generate('nod');
      ids[id] = true;
      out.push({
        id: id, type: t.id, variant: pickVariant(t, n.variant), x: x, y: y, circuits: cleanCircuits(t, n.circuits),
        label: shortText(n.label, 60), note: shortText(n.note, 500)
      });
    });
    return out;
  }

  // Liens entre nœuds existants de la même couche ; ni lien sur soi-même, ni doublon (sens indifférent).
  function cleanLinks(list, nodes) {
    var out = [];
    var known = Object.create(null);
    var pairs = Object.create(null);
    var ids = Object.create(null);
    nodes.forEach(function (n) { known[n.id] = true; });
    if (!Array.isArray(list)) { return out; }
    list.forEach(function (k) {
      if (out.length >= LINKS_MAX || !k || typeof k !== 'object') { return; }
      if (typeof k.from !== 'string' || typeof k.to !== 'string' || !known[k.from] || !known[k.to] || k.from === k.to) { return; }
      var pair = [k.from, k.to].sort().join('|');
      if (pairs[pair]) { return; }
      pairs[pair] = true;
      var id = (typeof k.id === 'string' && k.id && !ids[k.id]) ? k.id : R.ids.generate('lnk');
      ids[id] = true;
      out.push({ id: id, from: k.from, to: k.to, circuit: shortText(k.circuit, 60) });
    });
    return out;
  }

  // ---------- Circuits et tableau (V045, couche Électricité) ----------
  // circuits : [{ id: 'cir_…', name }] ; les nœuds et les liens ne portent que les identifiants.
  // board : { rows: [ { modules: [ { id, type, label, circuit: '' | id, parent: '' | id } ] } ] } ; absent = tableau par défaut.
  var BOARD_TYPES = { main: 'Disjoncteur g\u00e9n\u00e9ral', contactor: 'Contacteur', switch: 'Interrupteur', fuse: 'Fusible', bell: 'Sonnerie' };

  function cleanRegistry(list) {
    var out = [], ids = Object.create(null), keys = Object.create(null);
    (Array.isArray(list) ? list : []).forEach(function (c) {
      if (!c || typeof c.id !== 'string' || !c.id || ids[c.id]) { return; }
      var name = cleanCircuitName(c.name);
      if (!name || keys[normalizeText(name)]) { return; }
      ids[c.id] = true;
      keys[normalizeText(name)] = true;
      var item = { id: c.id, name: name };
      var section = shortText(c.section, 8);
      if (section) { item.section = section; }
      out.push(item);
    });
    return out;
  }

  function cleanBoard(board, circuits) {
    if (!board || !Array.isArray(board.rows)) { return null; }
    var known = Object.create(null);
    circuits.forEach(function (c) { known[c.id] = true; });
    var rows = board.rows.slice(0, 8).map(function (r) {
      return { modules: (r && Array.isArray(r.modules) ? r.modules : []).slice(0, 24).filter(function (m) {
        return m && typeof m.id === 'string' && m.id && hasOwn(BOARD_TYPES, m.type);
      }).map(function (m) {
        var out = { id: m.id, type: m.type, label: shortText(m.label, 40), circuit: known[m.circuit] ? m.circuit : '', parent: shortText(m.parent, 40) };
        // V046 : champs facultatifs.
        ['rating', 'brand', 'model', 'year', 'sensitivity', 'ir'].forEach(function (k) {
          var v = shortText(m[k], 40);
          if (v) { out[k] = v; }
        });
        return out;
      }) };
    });
    return rows.length ? { rows: rows } : null;
  }

  // V045a : ordre réel du tableau : disjoncteur général seul en haut ; en dessous, de gauche à droite : sonnerie, 8 fusibles,
  // contacteur 3 voies du ballon, interrupteur puis les 2 fusibles qu'il pilote (10 fusibles en tout).
  function defaultBoard() {
    function mod(id, type, label, parent) { return { id: id, type: type, label: label || '', circuit: '', parent: parent || '' }; }
    var line = [mod('mod_bell', 'bell')];
    for (var i = 1; i <= 8; i++) { line.push(mod('mod_f' + i, 'fuse')); }
    line.push(mod('mod_contactor', 'contactor', 'Ballon (3 voies)'));
    line.push(mod('mod_switch', 'switch', 'Chauffage'));
    line.push(mod('mod_f9', 'fuse', '1 radiateur + 1 s\u00e8che-serviettes', 'mod_switch'));
    line.push(mod('mod_f10', 'fuse', '2 radiateurs', 'mod_switch'));
    return { rows: [{ modules: [mod('mod_main', 'main')] }, { modules: line }] };
  }

  // { electricite: { nodes, links }, … } ou null s'il n'y a aucun élément. Couches inconnues ignorées.
  function cleanLayers(layers) {
    if (!layers || typeof layers !== 'object' || Array.isArray(layers)) { return null; }
    var out = {};
    var any = false;
    layerIds().forEach(function (id) {
      var l = hasOwn(layers, id) ? layers[id] : null;
      if (!l || typeof l !== 'object') { return; }
      var nodes = cleanNodes(id, l.nodes);
      var links = cleanLinks(l.links, nodes);
      var circuits = [], board = null;
      if (id === 'electricite') {
        circuits = cleanRegistry(l.circuits);
        board = cleanBoard(l.board, circuits);
        var known = circuits.map(function (c) { return c.id; });
        nodes.forEach(function (n) { n.circuits = n.circuits.filter(function (c) { return known.indexOf(c) >= 0; }); });
        links.forEach(function (k) { if (known.indexOf(k.circuit) < 0) { k.circuit = ''; } });
      }
      if (nodes.length || links.length || board) {
        out[id] = { nodes: nodes, links: links };
        if (circuits.length) { out[id].circuits = circuits; }
        if (board) { out[id].board = board; }
        any = true;
      }
    });
    return any ? out : null;
  }

  // Plan du logement : { cols, rows[, openings][, layers] } (entiers positifs) ou null. Tout le reste est ignoré.
  // « openings » n'est présent que s'il y a au moins une ouverture, « layers » que s'il y a au moins un élément de couche.
  function cleanPlan(plan) {
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) { return null; }
    function n(v, max) { return (typeof v === 'number' && v === Math.floor(v) && v >= 1 && v <= max) ? v : null; }
    var cols = n(plan.cols, 40), rows = n(plan.rows, 60);
    var ops = cleanOpenings(plan.openings);
    var layers = cleanLayers(plan.layers);
    if (!(cols || rows || ops.length || layers)) { return null; }
    var out = { cols: cols || 0, rows: rows || 0 };
    if (ops.length) { out.openings = ops; }
    if (layers) { out.layers = layers; }
    return out;
  }

  // ---------- Migration des données ----------
  // MIGRATIONS[n] convertit un jeu de données de version n en version n + 1, sans modifier l'original.
  var MIGRATIONS = {
    // v1 → v2 : ajout des couches techniques. plan.layers reste absent tant qu'aucun élément n'existe : données inchangées.
    1: function (d) {
      var o = {};
      Object.keys(d).forEach(function (k) { o[k] = d[k]; });
      return o;
    },
    // v2 → v3 (V040) : position continue dans la case. « side » (mur) devient (fx, fy) : contre ce mur, au milieu ; sans mur = centre. Données d'origine inchangées.
    2: function (d) {
      var o = {};
      Object.keys(d).forEach(function (k) { o[k] = d[k]; });
      var plan = d.plan;
      if (plan && typeof plan === 'object' && plan.layers && typeof plan.layers === 'object') {
        var p = {}, ls = {};
        Object.keys(plan).forEach(function (k) { p[k] = plan[k]; });
        Object.keys(plan.layers).forEach(function (id) {
          var l = plan.layers[id];
          if (!l || typeof l !== 'object' || !Array.isArray(l.nodes)) { ls[id] = l; return; }
          var c = {};
          Object.keys(l).forEach(function (k) { c[k] = l[k]; });
          c.nodes = l.nodes.map(function (n) {
            if (!n || typeof n !== 'object') { return n; }
            var q = {}, sp = sidePosV3(n.side);
            Object.keys(n).forEach(function (k) { if (k !== 'side') { q[k] = n[k]; } });
            q.fx = sp.fx; q.fy = sp.fy;
            return q;
          });
          ls[id] = c;
        });
        p.layers = ls;
        o.plan = p;
      }
      return o;
    },
    // v3 → v4 (V041) : la position n'est plus une fraction d'une plage utile réduite d'une marge de 13 px (dépendante de l'échelle) mais de la case entière.
    // Conversion approchée (la taille d'affichage d'alors n'est pas connue) : plage utile ≈ 70 % de la case, centrée. Données d'origine inchangées.
    3: function (d) {
      var o = {};
      Object.keys(d).forEach(function (k) { o[k] = d[k]; });
      var plan = d.plan;
      function conv(v) { return posOf(WALL_MARGIN + (1 - 2 * WALL_MARGIN) * (typeof v === 'number' && isFinite(v) ? v : 0.5), 0.5); }
      if (plan && typeof plan === 'object' && plan.layers && typeof plan.layers === 'object') {
        var p = {}, ls = {};
        Object.keys(plan).forEach(function (k) { p[k] = plan[k]; });
        Object.keys(plan.layers).forEach(function (id) {
          var l = plan.layers[id];
          if (!l || typeof l !== 'object' || !Array.isArray(l.nodes)) { ls[id] = l; return; }
          var c = {};
          Object.keys(l).forEach(function (k) { c[k] = l[k]; });
          c.nodes = l.nodes.map(function (n) {
            if (!n || typeof n !== 'object') { return n; }
            var q = {};
            Object.keys(n).forEach(function (k) { q[k] = n[k]; });
            q.fx = conv(n.fx); q.fy = conv(n.fy);
            return q;
          });
          ls[id] = c;
        });
        p.layers = ls;
        o.plan = p;
      }
      return o;
    },
    // v4 → v5 (V042) : plus de rattachement aux cases : position x, y en pas de 1/20 de case sur tout le plan. x = (col + fx) × 20, y = (row + fy) × 20. Données d'origine inchangées.
    4: function (d) {
      var o = {};
      Object.keys(d).forEach(function (k) { o[k] = d[k]; });
      var plan = d.plan;
      if (plan && typeof plan === 'object' && plan.layers && typeof plan.layers === 'object') {
        var p = {}, ls = {};
        Object.keys(plan).forEach(function (k) { p[k] = plan[k]; });
        Object.keys(plan.layers).forEach(function (id) {
          var l = plan.layers[id];
          if (!l || typeof l !== 'object' || !Array.isArray(l.nodes)) { ls[id] = l; return; }
          var c = {};
          Object.keys(l).forEach(function (k) { c[k] = l[k]; });
          c.nodes = l.nodes.map(function (n) {
            if (!n || typeof n !== 'object') { return n; }
            var q = {}, col = intIn(n.col, 0, LAYER_MAX_COL), row = intIn(n.row, 0, LAYER_MAX_ROW);
            Object.keys(n).forEach(function (k) { if (k !== 'row' && k !== 'col' && k !== 'fx' && k !== 'fy') { q[k] = n[k]; } });
            q.x = stepOf((col === null ? 0 : col + posOf(n.fx, 0.5)) * POS_STEPS, POS_MAX_X, POS_STEPS / 2);
            q.y = stepOf((row === null ? 0 : row + posOf(n.fy, 0.5)) * POS_STEPS, POS_MAX_Y, POS_STEPS / 2);
            return q;
          });
          ls[id] = c;
        });
        p.layers = ls;
        o.plan = p;
      }
      return o;
    },
    // v5 → v6 (V045) : les circuits deviennent des objets { id, name } ; nœuds et liens portent l'identifiant. Données d'origine inchangées.
    5: function (d) {
      var o = Object.assign({}, d);
      var plan = d.plan;
      var l = plan && plan.layers && plan.layers.electricite;
      if (!l || !Array.isArray(l.nodes)) { return o; }
      var circuits = [], byKey = Object.create(null);
      function idOf(name) {
        var clean = cleanCircuitName(name);
        if (!clean) { return ''; }
        var key = normalizeText(clean);
        if (!byKey[key]) { byKey[key] = R.ids.generate('cir'); circuits.push({ id: byKey[key], name: clean }); }
        return byKey[key];
      }
      var nodes = l.nodes.map(function (n) {
        if (!n || !Array.isArray(n.circuits)) { return n; }
        return Object.assign({}, n, { circuits: n.circuits.map(idOf).filter(Boolean) });
      });
      var links = (Array.isArray(l.links) ? l.links : []).map(function (k) { return k ? Object.assign({}, k, { circuit: idOf(k.circuit) }) : k; });
      var elec = Object.assign({}, l, { nodes: nodes, links: links });
      if (circuits.length) { elec.circuits = circuits; }
      o.plan = Object.assign({}, plan, { layers: Object.assign({}, plan.layers, { electricite: elec }) });
      return o;
    }
  };

  // Renvoie les données au format courant (l'objet lui-même s'il l'est déjà, sinon une copie migrée),
  // ou null si la version est inconnue ou plus récente que celle de l'application.
  function migrate(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) { return null; }
    var target = R.config.schemaVersion;
    var v = data.schemaVersion;
    if (typeof v !== 'number' || v !== Math.floor(v) || v < 1 || v > target) { return null; }
    if (v === target) { return data; }
    var cur = data;
    while (v < target) {
      var step = MIGRATIONS[v];
      if (!step) { return null; }
      cur = step(cur);
      v += 1;
      cur.schemaVersion = v;
    }
    cur.appVersion = R.config.version;
    return cur;
  }

  function emptyData() {
    return { schemaVersion: R.config.schemaVersion, appVersion: R.config.version, locations: [], items: [] };
  }

  // Cohérence des couches techniques du plan (identifiants uniques, types connus, positions, liens valides).
  function validateLayers(plan, errors) {
    if (plan === undefined || plan === null) { return; }
    if (typeof plan !== 'object' || Array.isArray(plan)) { errors.push('Le plan du logement est invalide.'); return; }
    var layers = plan.layers;
    if (layers === undefined || layers === null) { return; }
    if (typeof layers !== 'object' || Array.isArray(layers)) { errors.push('Les couches du plan sont invalides.'); return; }
    var nodeIds = Object.create(null);
    var linkIds = Object.create(null);
    Object.keys(layers).forEach(function (layerId) {
      if (!hasOwn(LAYER_NODE_TYPES, layerId)) { errors.push('Couche inconnue : ' + layerId + '.'); return; }
      var l = layers[layerId];
      if (!l || typeof l !== 'object' || !Array.isArray(l.nodes) || !Array.isArray(l.links)) {
        errors.push('Couche \u00ab ' + layerId + ' \u00bb : listes \u00ab nodes \u00bb et \u00ab links \u00bb obligatoires.');
        return;
      }
      var cir = Object.create(null);
      cleanRegistry(l.circuits).forEach(function (c) { cir[c.id] = true; });
      if (l.circuits !== undefined && (!Array.isArray(l.circuits) || Object.keys(cir).length !== l.circuits.length)) {
        errors.push('Liste des circuits invalide (' + layerId + ').');
      }
      var own = Object.create(null);
      var byId = Object.create(null);
      l.nodes.forEach(function (n) {
        if (!n || typeof n.id !== 'string' || !n.id) { errors.push('\u00c9l\u00e9ment de couche sans identifiant (' + layerId + ').'); return; }
        if (nodeIds[n.id]) { errors.push('Identifiant d\u2019\u00e9l\u00e9ment de couche en double : ' + n.id + '.'); }
        nodeIds[n.id] = true;
        own[n.id] = true;
        byId[n.id] = n;
        var t = findNodeType(layerId, n.type);
        if (!t) { errors.push('Type d\u2019\u00e9l\u00e9ment inconnu : ' + n.id + '.'); }
        else if (!variantOk(t, n.variant)) { errors.push('Variante invalide pour l\u2019\u00e9l\u00e9ment ' + n.id + '.'); }
        if (n.circuits !== undefined) {
          if (!Array.isArray(n.circuits) || n.circuits.some(function (c) { return typeof c !== 'string' || !c.trim(); })) {
            errors.push('Circuits invalides pour l\u2019\u00e9l\u00e9ment ' + n.id + '.');
          } else if (t && n.circuits.length > (t.multi ? CIRCUITS_MAX : 1)) {
            errors.push('Trop de circuits pour l\u2019\u00e9l\u00e9ment ' + n.id + '.');
          }
        }
        if (Array.isArray(n.circuits) && n.circuits.some(function (c) { return !cir[c]; })) {
          errors.push('Circuit inconnu pour l\u2019\u00e9l\u00e9ment ' + n.id + '.');
        }
        if (!stepValid(n.x, POS_MAX_X) || !stepValid(n.y, POS_MAX_Y)) {
          errors.push('Position invalide pour l\u2019\u00e9l\u00e9ment ' + n.id + '.');
        }
      });
      l.links.forEach(function (k) {
        if (!k || typeof k.id !== 'string' || !k.id) { errors.push('Lien sans identifiant (' + layerId + ').'); return; }
        if (linkIds[k.id]) { errors.push('Identifiant de lien en double : ' + k.id + '.'); }
        linkIds[k.id] = true;
        if (!own[k.from] || !own[k.to]) { errors.push('Lien ' + k.id + ' : \u00e9l\u00e9ment introuvable dans la couche ' + layerId + '.'); }
        else if (k.from === k.to) { errors.push('Lien ' + k.id + ' : relie un \u00e9l\u00e9ment \u00e0 lui-m\u00eame.'); }
        else if (hasOwn(NETWORKS, layerId)) {        // V035 : le réseau du lien doit être celui des deux extrémités
          var na = nodeNets(layerId, byId[k.from].type, byId[k.from].variant), nb = nodeNets(layerId, byId[k.to].type, byId[k.to].variant);
          if (na.indexOf(k.circuit) < 0 || nb.indexOf(k.circuit) < 0) { errors.push('Lien ' + k.id + ' : r\u00e9seau incompatible avec ses extr\u00e9mit\u00e9s.'); }
        }
        else if (k.circuit && !cir[k.circuit]) { errors.push('Lien ' + k.id + ' : circuit inconnu.'); }
      });
    });
  }

  // Vérifie la cohérence d'un jeu de données complet. Renvoie { ok, errors[] }.
  function validateData(data) {
    var errors = [];
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, errors: ['Les données ne sont pas un objet.'] };
    }
    if (data.schemaVersion !== R.config.schemaVersion) {
      errors.push('Version de format non prise en charge : ' + data.schemaVersion + '.');
    }
    if (!Array.isArray(data.locations) || !Array.isArray(data.items)) {
      errors.push('Les listes « locations » et « items » sont obligatoires.');
      return { ok: false, errors: errors };
    }

    var locIds = {};
    data.locations.forEach(function (l) {
      if (!l || typeof l.id !== 'string' || !l.id) { errors.push('Emplacement sans identifiant.'); return; }
      if (locIds[l.id]) { errors.push('Identifiant d\u2019emplacement en double : ' + l.id + '.'); }
      locIds[l.id] = l;
      if (typeof l.name !== 'string' || !l.name.trim()) { errors.push('Emplacement sans nom : ' + l.id + '.'); }
    });

    data.locations.forEach(function (l) {
      if (!l || !l.id) { return; }
      if (l.parentId !== null && l.parentId !== undefined && !locIds[l.parentId]) {
        errors.push('Parent introuvable pour l\u2019emplacement « ' + l.name + ' ».');
      }
    });

    data.locations.forEach(function (l) {
      if (!l || !l.id) { return; }
      var seen = {};
      var cur = l;
      while (cur && cur.parentId) {
        if (seen[cur.id]) { errors.push('Boucle dans l\u2019arborescence autour de « ' + l.name + ' ».'); return; }
        seen[cur.id] = true;
        cur = locIds[cur.parentId];
      }
    });

    var itemIds = {};
    data.items.forEach(function (it) {
      if (!it || typeof it.id !== 'string' || !it.id) { errors.push('Objet sans identifiant.'); return; }
      if (itemIds[it.id]) { errors.push('Identifiant d\u2019objet en double : ' + it.id + '.'); }
      itemIds[it.id] = true;
      if (typeof it.name !== 'string' || !it.name.trim()) { errors.push('Objet sans nom : ' + it.id + '.'); }
      if (!locIds[it.locationId]) { errors.push('Emplacement introuvable pour l\u2019objet « ' + it.name + ' ».'); }
      if (typeof it.quantity !== 'number' || !isFinite(it.quantity) || it.quantity < 0) {
        errors.push('Quantité invalide pour l\u2019objet « ' + it.name + ' ».');
      }
      if (!Array.isArray(it.tags)) { errors.push('Mots-clés invalides pour l\u2019objet « ' + it.name + ' ».'); }
    });

    validateLayers(data.plan, errors);

    return { ok: errors.length === 0, errors: errors };
  }

  R.models = {
    newLocation: newLocation,
    newItem: newItem,
    emptyData: emptyData,
    cleanPlan: cleanPlan,
    cleanOpenings: cleanOpenings,
    openingKinds: OPENING_KINDS,
    cleanLayers: cleanLayers,
    layerIds: layerIds,
    nodeTypes: nodeTypes,
    nodeLabel: nodeLabel,
    nodeVariant: nodeVariant,
    nodeIsMulti: nodeIsMulti,
    nodeNets: nodeNets,
    layerNetworks: layerNetworks,
    netLabel: netLabel,
    cleanCircuitName: cleanCircuitName,
    circuitKey: circuitKey,
    noCircuit: NO_CIRCUIT,
    circuitsMax: CIRCUITS_MAX,
    nodeSides: SIDES,
    sidePos: sidePos,
    posSide: posSide,
    posOf: posOf,
    posSteps: POS_STEPS,
    layerLimits: { nodes: NODES_MAX, links: LINKS_MAX },
    newNode: newNode,
    newLink: newLink,
    boardTypes: BOARD_TYPES,
    defaultBoard: defaultBoard,
    migrate: migrate,
    validateData: validateData,
    normalizeText: normalizeText,
    kindLabel: kindLabel,
    levelOf: levelOf,
    rootLabel: rootLabel
  };
})();
