/*
  js/ui/views/network.js — Application « MonAppart »
  Version : V041
  Horodatage : 2026-12-21 22:59 (heure de Paris)
  Résumé : V041 : positions indépendantes de l'échelle (cause du mauvais report vers les pièces et des alignements impossibles) — `fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4 (migration de la plage utile vers la case entière) ; micro-déplacement continu d'une case à l'autre ; aimantation sur les murs, le centre et les tiers de la case. V040a : micro-déplacement — cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur), répétition en appui prolongé, plus de limite aux murs (le centre de l'équipement reste seulement dans sa case) ; la fenêtre flottante ne cache plus l'équipement sélectionné (le plan défile à chaque changement de position, pas seulement à la sélection). V040 : position continue des équipements dans leur case (fx, fy ; schemaVersion 3, migration de side), aimantation sur murs / centre / tiers et alignement sur les autres équipements, micro-déplacements (flèches), cartouche seulement quand deux équipements se recouvrent, conversion exacte vers le plan d'une pièce. V039 : couches Électricité / Eau affichées dans le plan d'une pièce (lecture seule) — équipements, liens et noms posés sur la pièce à partir de leur case du logement (mêmes cartouches), liens vers une autre pièce tronqués au bord de la pièce. V038 : couches techniques — grille des cases visible pendant la modification (contours en pointillés, croix au centre), zones tactiles agrandies avec sélection de l'équipement le plus proche du doigt (un nouvel appui sur la sélection passe à l'équipement voisin), appui à vide neutralisé (plus de navigation « logement vers pièce » en mode de modification). V037 : navigation des couches techniques — fenêtres d'ajout et de modification flottantes (plan non redimensionné, à demi-largeur et à gauche en 2 volets), bouton « Ok » vert qui ferme la fenêtre sans quitter le mode (seul « Modifier » le quitte), bouton « + » pour rouvrir la fenêtre d'ajout, plan défilé juste assez pour ne pas masquer l'équipement sélectionné. V036 : coude : petit point plein dessiné à son propre ancrage (hors cartouche), zone tactile et anneaux réduits, sans position dans les libellés. V035 : couche Eau — symboles (raccordements, appareils), liaison par réseau (rouge = eau chaude, tirets-points = évacuation), liste déroulante groupée, plus de champ Circuit pour l'eau, confirmation si un changement d'équipement supprime des liens. V034 : position en clair selon la pièce (describe avec la couche). V033 : tous les équipements d'une même case dans un seul cartouche (disposés selon leur mur), menu « Liens » pour supprimer un lien, équipements déjà reliés repérés en mode Relier, bouton « Retour » partout (plus de « Terminer »). V032 : panneau compact (liste déroulante des équipements, aide ⓘ, champ Circuit avec liste des circuits existants, alertes et choix de circuit à la liaison), prises 2P+T / 2P / sortie de câble, équipements d'un même cartouche plus espacés. V031 : création — calque SVG des éléments et liens d'une couche technique sur le plan du logement.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var NS = 'http://www.w3.org/2000/svg';
  var SYM = 9;          // rayon d'un symbole (px)
  var HITR = 22;        // V038 : rayon de la zone tactile d'un équipement (px) : 44 px de diamètre, réduit si la case est petite (voir `reach`)
  var HITR_COUDE = 14;  // V038 : rayon de la zone tactile d'un coude (px)
  var STEP = 34;        // écart entre équipements d'un même emplacement (px) ; MIN_STEP quand la place manque
  var MIN_STEP = 25;
  var PILL_PAD = SYM + 8;   // marge du cartouche autour des symboles (px)
  var SNAP_PX = 4;      // V040 : distance (px) à partir de laquelle un appui s'aimante sur un mur, le centre, un tiers ou l'alignement d'un autre équipement
  var SNAP_THIRDS = 80; // V040 : plage utile minimale (px) pour aimanter aussi sur les tiers de la case
  var NUDGE_PX = 6;     // V040a : cran des flèches « Ajuster » (px à l'écran, divisé par le zoom du navigateur)
  var HOLD_MS = 400;    // V040a : appui prolongé sur une flèche : délai avant répétition, puis intervalle (ms) et nombre maximal de répétitions
  var REPEAT_MS = 90;
  var REPEAT_MAX = 60;
  var OVERLAP = 2 * SYM + 3;   // V040 : deux équipements dont les centres sont plus proches (px) se recouvrent : ils sont alors rangés dans un cartouche

  function s(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined) { n.setAttribute(k, String(attrs[k])); } });
    return n;
  }

  function tracks(str) {
    var p = String(str || '').split(/\s+/).filter(Boolean).map(parseFloat);
    return (p.length && p.every(function (v) { return isFinite(v); })) ? p : null;
  }

  // Positions des colonnes et des lignes de la grille, mesurées dans le navigateur (même principe que le calque des ouvertures).
  function metrics(grid) {
    var cs = window.getComputedStyle(grid);
    var cw = tracks(cs.gridTemplateColumns), rh = tracks(cs.gridTemplateRows);
    if (!cw || !rh) { return null; }
    var gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0;
    var x = [], y = [], a = 0, b = 0;
    cw.forEach(function (w) { x.push(a); a += w + gx; });
    rh.forEach(function (h) { y.push(b); b += h + gy; });
    return { x: x, w: cw, y: y, h: rh, gx: gx, gy: gy, W: a - gx, H: b - gy, C: cw.length, L: rh.length };
  }

  function trackAt(starts, sizes, gap, v) {
    for (var i = 0; i < starts.length; i++) { if (v < starts[i] + sizes[i] + gap / 2) { return i; } }
    return starts.length - 1;
  }

  // V041 : une case entière sert de repère (fx, fy = 0 sur le mur gauche / haut, 1 sur le mur droit / bas) : aucune marge en pixels, donc les positions
  // ne dépendent pas de l'échelle d'affichage (plan du logement, plan en taille réelle, plan d'une pièce).
  function usable(m, row, col) { return { x0: m.x[col], sx: m.w[col], y0: m.y[row], sy: m.h[row] }; }

  // Fraction (0 à 1) d'une coordonnée `v` dans la case [lo, lo + span] : aimantation d'abord sur les murs, le centre (et les tiers si la case est assez
  // grande), puis sur la coordonnée d'un autre équipement (`refs`, alignement) ; sinon la fraction exacte.
  function snapFrac(v, lo, span, refs) {
    if (!(span > 0)) { return 0.5; }
    var t = Math.min(1, Math.max(0, (v - lo) / span));
    var marks = span >= SNAP_THIRDS ? [0, 1 / 3, 0.5, 2 / 3, 1] : [0, 0.5, 1];
    var best = null, bd = SNAP_PX;
    marks.forEach(function (f) { var d = Math.abs(lo + f * span - v); if (d <= bd) { bd = d; best = f; } });
    if (best !== null) { return best; }
    (refs || []).forEach(function (r) {
      var d = Math.abs(r - v), f = (r - lo) / span;
      if (d <= bd && f >= 0 && f <= 1) { bd = d; best = f; }
    });
    return best !== null ? best : t;
  }

  // Case touchée et position (fx, fy) dans cette case. Les espaces entre cases comptent pour la case la plus proche.
  // `refs` (facultatif) : { xs, ys } coordonnées des autres équipements, pour l'alignement.
  function spotAt(m, px, py, refs) {
    var col = trackAt(m.x, m.w, m.gx, px), row = trackAt(m.y, m.h, m.gy, py);
    var u = usable(m, row, col);
    return { row: row, col: col, fx: snapFrac(px, u.x0, u.sx, refs && refs.xs), fy: snapFrac(py, u.y0, u.sy, refs && refs.ys) };
  }

  // Point d'ancrage dans la case (row, col) pour la position (fx, fy) : 0 = sur le mur gauche / haut, 1 = sur le mur droit / bas, 0,5 = milieu.
  function anchor(m, row, col, fx, fy) {
    var u = usable(m, row, col);
    return { x: u.x0 + (typeof fx === 'number' ? fx : 0.5) * u.sx, y: u.y0 + (typeof fy === 'number' ? fy : 0.5) * u.sy };
  }

  // Groupes d'équipements qui se recouvrent (distance entre centres < OVERLAP, de proche en proche), d'après leurs positions `pos`.
  function overlapGroups(arr, pos) {
    var parent = arr.map(function (x, i) { return i; });
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    for (var i = 0; i < arr.length; i++) {
      for (var j = i + 1; j < arr.length; j++) {
        var a = pos[arr[i].id], b = pos[arr[j].id];
        if (Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) < OVERLAP) { parent[find(i)] = find(j); }
      }
    }
    var out = Object.create(null), list = [];
    arr.forEach(function (x, i) { var r = find(i); if (!out[r]) { out[r] = []; list.push(out[r]); } out[r].push(x); });
    return list;
  }

  // Range un groupe d'équipements qui se recouvrent (le tableau `c` est trié sur place) en une rangée côte à côte, centrée sur leur centre commun
  // et ramenée dans la case ; verticale si leurs positions s'étalent plus en hauteur qu'en largeur. Renvoie les centres, dans l'ordre de `c`.
  function layoutCluster(m, c, pos, typeIdx) {
    var n = c.length, cx = 0, cy = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    c.forEach(function (x) {
      var p = pos[x.id];
      cx += p.x; cy += p.y; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    });
    cx /= n; cy /= n;
    var vertical = (y1 - y0) > (x1 - x0);
    c.sort(function (a, b) {
      var pa = pos[a.id], pb = pos[b.id];
      return ((vertical ? pa.y - pb.y : pa.x - pb.x) || ((typeIdx[a.type] || 0) - (typeIdx[b.type] || 0))) || (a.id < b.id ? -1 : 1);
    });
    var row = c[0].row, col = c[0].col;
    var along = vertical ? m.h[row] : m.w[col];
    var pitch = Math.min(STEP, Math.max(MIN_STEP, (along - 2 * SYM) / n));
    var half = (n - 1) * pitch / 2;
    var lo = (vertical ? m.y[row] : m.x[col]) + SYM, hi = lo - SYM + along - SYM;
    var mid = Math.max(lo + half, Math.min(hi - half, vertical ? cy : cx));
    return c.map(function (x, i) {
      var off = (i - (n - 1) / 2) * pitch;
      return vertical ? { x: cx, y: mid + off } : { x: mid + off, y: cy };
    });
  }

  // Positions des équipements (centres) et cartouches. Chaque équipement est dessiné à sa position dans sa case ; seuls ceux qui se recouvrent sont
  // rangés côte à côte dans un cartouche (V040). Un coude est toujours dessiné à sa position, hors cartouche (V036). Renvoie { pos: { id: {x, y} }, pills: <g> }.
  function arrange(m, nodes, typeIdx) {
    var groups = Object.create(null), keys = [], pos = Object.create(null);
    nodes.forEach(function (n) {
      pos[n.id] = anchor(m, n.row, n.col, n.fx, n.fy);
      if (n.type === 'coude') { return; }
      var k = n.row + '|' + n.col;
      if (!groups[k]) { groups[k] = []; keys.push(k); }
      groups[k].push(n);
    });
    var pills = s('g', { 'class': 'net-groups' });
    keys.forEach(function (k) {
      overlapGroups(groups[k], pos).forEach(function (c) {
        if (c.length < 2) { return; }
        var pts = layoutCluster(m, c, pos, typeIdx);
        c.forEach(function (n, i) { pos[n.id] = pts[i]; });
        var p0 = pts[0], p1 = pts[pts.length - 1];
        pills.appendChild(s('rect', {
          'class': 'net-group', x: Math.min(p0.x, p1.x) - PILL_PAD, y: Math.min(p0.y, p1.y) - PILL_PAD,
          width: Math.abs(p1.x - p0.x) + 2 * PILL_PAD, height: Math.abs(p1.y - p0.y) + 2 * PILL_PAD, rx: PILL_PAD
        }));
      });
    });
    return { pos: pos, pills: pills };
  }

  // Symbole d'un équipement, centré en (0, 0).
  function symbol(n) {
    var g = s('g', { 'class': 'net-symbol' });
    function add(tag, attrs) { g.appendChild(s(tag, attrs)); }
    function slots() {
      add('line', { 'class': 'net-sym-line', x1: -3, y1: -4.5, x2: -3, y2: 2 });
      add('line', { 'class': 'net-sym-line', x1: 3, y1: -4.5, x2: 3, y2: 2 });
    }
    if (n.type === 'tableau') {
      add('rect', { 'class': 'net-sym-fill', x: -9, y: -9, width: 18, height: 18, rx: 2 });
      add('polyline', { 'class': 'net-sym-white', points: '2,-6 -3,1 1,1 -2,6' });
    } else if (n.type === 'prise' && n.variant === 'cable') {
      add('polygon', { 'class': 'net-sym', points: '0,-10 10,0 0,10 -10,0' });
      add('circle', { 'class': 'net-sym-fill', r: 2.5 });
    } else if (n.type === 'prise' && n.variant === 'p2t') {        // 2P+T : deux broches et le contact de terre
      add('circle', { 'class': 'net-sym', r: 8.5 });
      slots();
      add('line', { 'class': 'net-sym-line', x1: -4, y1: 5.2, x2: 4, y2: 5.2 });
    } else if (n.type === 'prise') {                                // 2P (sans terre) : deux broches
      add('circle', { 'class': 'net-sym', r: 8.5 });
      slots();
    } else if (n.type === 'interrupteur') {
      add('circle', { 'class': 'net-sym-fill', r: 4.5 });
      add('line', { 'class': 'net-sym-line', x1: 3, y1: -3, x2: 9, y2: -9 });
    } else if (n.type === 'luminaire') {
      add('circle', { 'class': 'net-sym', r: 8.5 });
      add('line', { 'class': 'net-sym-line', x1: -4.5, y1: -4.5, x2: 4.5, y2: 4.5 });
      add('line', { 'class': 'net-sym-line', x1: -4.5, y1: 4.5, x2: 4.5, y2: -4.5 });
    } else if (n.type === 'derivation') {
      add('rect', { 'class': 'net-sym', x: -6, y: -6, width: 12, height: 12 });
      add('circle', { 'class': 'net-sym-fill', r: 2 });
    } else if (n.type === 'coude') {                                // V036 : simple point plein, discret
      add('circle', { 'class': 'net-sym-fill', r: 3.5 });
    } else if (n.type === 'arrivee') {                              // V035 : arrivée générale = disque plein et flèche d'entrée
      add('circle', { 'class': 'net-sym-fill', r: 9 });
      add('polyline', { 'class': 'net-sym-white', points: '-3,-4 4,0 -3,4' });
    } else if (n.type === 'vanne') {                                // nœud papillon : creux = froide, plein = chaude
      add('polygon', { 'class': n.variant === 'chaude' ? 'net-sym-fill' : 'net-sym', points: '-9,-6 9,6 9,-6 -9,6' });
    } else if (n.type === 'piquage') {                              // goutte : creuse = froide, pleine = chaude
      add('path', { 'class': n.variant === 'chaude' ? 'net-sym-fill' : 'net-sym', d: 'M0,-9 C5,-3 7,0 7,3 A7,7 0 0 1 -7,3 C-7,0 -5,-3 0,-9 Z' });
    } else if (n.type === 'evacuation') {                           // flèche vers le bas dans un cercle
      add('circle', { 'class': 'net-sym', r: 8.5 });
      add('line', { 'class': 'net-sym-line', x1: 0, y1: -5, x2: 0, y2: 4 });
      add('polyline', { 'class': 'net-sym-line', points: '-4,0 0,4 4,0' });
    } else if (n.type === 'appareil') {                             // carré et pictogramme de l'appareil
      add('rect', { 'class': 'net-sym', x: -9, y: -9, width: 18, height: 18, rx: 3 });
      var pic = {
        lavabo: 'M-6,-1 H6 A6,6 0 0 1 -6,-1 Z M0,-1 V-5',
        douche: 'M-5,-5 H5 M-4,-1 V1 M0,-1 V3 M4,-1 V1',
        baignoire: 'M-6,-2 H6 V1 A4,4 0 0 1 2,5 H-2 A4,4 0 0 1 -6,1 Z',
        evier: 'M-6,-3 H-1 V3 H-6 Z M1,-3 H6 V3 H1 Z',
        lavevaisselle: 'M-5,-4 H5 M-5,0 H5 M-5,4 H5',
        chauffeeau: 'M-5,3 L-2.5,-3 L0,3 L2.5,-3 L5,3'
      };
      if (n.variant === 'wc') {
        var wc = s('text', { 'class': 'net-sym-text', x: 0, y: 0 });
        wc.textContent = 'WC';
        g.appendChild(wc);
      } else if (n.variant === 'lavelinge') {
        add('circle', { 'class': 'net-sym-line', r: 5 });
      } else if (pic[n.variant]) {
        add('path', { 'class': 'net-sym-line', d: pic[n.variant] });
      }
    } else {
      add('circle', { 'class': 'net-sym', r: 7 });
    }
    return g;
  }

  function nodeText(layerId, n) {
    return R.models.nodeLabel(layerId, n.type, n.variant) + (n.label ? ' \u00ab ' + n.label + ' \u00bb' : '');
  }

  // V036 : position en clair ajoutée à un libellé (« — Cuisine, mur de gauche ») ; rien pour un coude (point de passage).
  function where(layerId, n, sep) {
    return n.type === 'coude' ? '' : sep + R.features.network.describe(n, layerId);
  }

  // Rayon visuel d'un équipement : un coude est discret.
  function radius(n) { return n.type === 'coude' ? 5 : SYM; }

  // Circuits d'un équipement électrique, ou réseaux d'un équipement d'eau (V035).
  function circuitText(layerId, n) {
    var nets = R.models.nodeNets(layerId, n.type, n.variant);
    if (R.models.layerNetworks(layerId).length) {
      return nets.map(function (x) { return R.models.netLabel(layerId, x).toLowerCase(); }).join(', ');
    }
    return n.circuits && n.circuits.length ? n.circuits.join(', ') : R.models.noCircuit;
  }

  // Nom affiché d'un lien : circuit (électricité) ou réseau (eau).
  function linkName(layerId, k) {
    return R.models.layerNetworks(layerId).length ? R.models.netLabel(layerId, k.circuit) : (k.circuit || '');
  }

  // ---------- gestes ----------

  // Exécute une action sur les circuits : `call(force, circuit)` renvoie le résultat du module de données.
  // { confirm } ouvre une alerte (« Changer de circuit ? ») puis rejoue l'action avec force ; { choose } ouvre un menu pour choisir le circuit.
  function settle(cfg, call, anchor, title, confirmLabel, circuit) {
    var r = call(false, circuit);
    if (r.ok) { return; }
    if (r.choose) {
      R.ui.components.contextmenu.open({
        anchor: anchor, title: r.choose.title || 'Circuit du lien', subtitle: r.choose.subtitle || 'Choisissez le circuit commun', label: r.choose.label || 'Circuit', level: 'racine',
        items: r.choose.circuits.map(function (c) { return { label: (r.choose.labels && r.choose.labels[c]) || c, run: function () { settle(cfg, call, anchor, title, confirmLabel, c); } }; })
      });
      return;
    }
    if (r.confirm) {
      R.ui.components.dialog.confirm({
        title: title, message: r.confirm.message, confirmLabel: confirmLabel,
        onConfirm: function () {
          var r2 = call(true, circuit);
          return r2.ok ? { ok: true } : { ok: false, error: r2.error || 'Action impossible.' };
        }
      });
      return;
    }
    cfg.fail(r.error);
  }

  // Appui sur le plan : déplace l'équipement sélectionné (mode « Déplacer »), referme la sélection, ou pose un équipement du type choisi.
  function tapPad(cfg, spot) {
    var N = R.features.network;
    if (cfg.selected && cfg.moving) {
      var mv = N.move(cfg.layerId, cfg.selected, spot.row, spot.col, spot.fx, spot.fy);
      if (!mv.ok) { cfg.fail(mv.error); return; }
      cfg.setMoving(false);
      return;
    }
    if (cfg.selected && cfg.linking) { cfg.setLinking(false); return; }
    if (cfg.selected) { cfg.select(null); return; }       // un appui à vide referme la sélection : pas de pose par erreur
    if (!cfg.palette) { return; }                         // V038 : sans fenêtre d'ajout, un appui à vide ne fait rien (il n'ouvre plus la pièce)
    var res = N.create(cfg.layerId, { type: cfg.tool.type, variant: cfg.tool.variant, circuit: cfg.circuit, row: spot.row, col: spot.col, fx: spot.fx, fy: spot.fy });
    if (!res.ok) { cfg.fail(res.error); }
  }

  // Appui sur un équipement : le relie / délie de l'équipement sélectionné (mode « Relier »), sinon le sélectionne.
  function tapNode(cfg, id, anchor) {
    var N = R.features.network;
    if (cfg.linking && cfg.selected && id !== cfg.selected) {
      var from = cfg.selected;
      settle(cfg, function (force, circuit) { return N.connect(cfg.layerId, from, id, { force: force, circuit: circuit }); },
        anchor, 'Changer de circuit ?', 'Changer le circuit');
      return;
    }
    cfg.select(id);
  }

  // Dessine les équipements de la couche `cfg.layerId` sur le cadre `body` du plan du logement.
  // cfg : { layerId, active, selected, moving, linking, tool, circuit, select(id), fail(message), … }
  function attach(wrap, body, cfg) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var svg = s('svg', { 'class': 'net-layer', 'aria-hidden': cfg.active ? null : 'true', focusable: 'false' });
    svg.setAttribute('data-active', cfg.active ? 'true' : 'false');
    body.appendChild(svg);
    ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu', 'click'].forEach(function (t) {
      svg.addEventListener(t, function (ev) { if (cfg.active) { ev.stopPropagation(); if (t === 'contextmenu') { ev.preventDefault(); } } });
    });

    var lastM = null;
    // V040a / V041 : micro-déplacement de l'équipement `id` de (dxPx, dyPx) pixels : sans limite aux murs ; au-delà d'un mur, l'équipement passe dans la case
    // voisine (la position reste continue sur tout le plan).
    cfg.nudge = function (id, dxPx, dyPx) {
      var N = R.features.network, node = N.find(cfg.layerId, id), m = lastM;
      if (!node || !m || node.row >= m.L || node.col >= m.C) { return { ok: true, unchanged: true }; }
      var u = usable(m, node.row, node.col);
      if (!(u.sx > 0) || !(u.sy > 0)) { return { ok: true, unchanged: true }; }
      var fx = node.fx + dxPx / u.sx, fy = node.fy + dyPx / u.sy, col = node.col, row = node.row;
      if (fx > 1 && col + 1 < m.C) { col += 1; fx -= 1; } else if (fx < 0 && col > 0) { col -= 1; fx += 1; }
      if (fy > 1 && row + 1 < m.L) { row += 1; fy -= 1; } else if (fy < 0 && row > 0) { row -= 1; fy += 1; }
      return N.move(cfg.layerId, id, row, col, Math.min(1, Math.max(0, fx)), Math.min(1, Math.max(0, fy)));
    };

    function render() {
      if (!svg.isConnected) { return; }
      var m = metrics(grid);
      if (!m) { return; }
      lastM = m;
      var N = R.features.network;
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      var gr = grid.getBoundingClientRect(), br = body.getBoundingClientRect();
      svg.setAttribute('width', Math.max(1, m.W));
      svg.setAttribute('height', Math.max(1, m.H));
      svg.style.left = (gr.left - br.left - body.clientLeft) + 'px';
      svg.style.top = (gr.top - br.top - body.clientTop) + 'px';

      if (cfg.active) {      // V038 : grille des cases visible pendant la modification : un seul tracé (contours + croix au centre)
        var gd = '';
        for (var gi = 0; gi < m.L; gi++) {
          for (var gj = 0; gj < m.C; gj++) {
            var gx0 = m.x[gj], gy0 = m.y[gi], gw = m.w[gj], gh = m.h[gi], gcx = gx0 + gw / 2, gcy = gy0 + gh / 2;
            gd += 'M' + gx0 + ' ' + gy0 + 'h' + gw + 'v' + gh + 'h' + (-gw) + 'z M' + (gcx - 3) + ' ' + gcy + 'h6 M' + gcx + ' ' + (gcy - 3) + 'v6 ';
          }
        }
        svg.appendChild(s('path', { 'class': 'net-grid', d: gd }));
      }

      var typeIdx = {};
      R.models.nodeTypes(cfg.layerId).forEach(function (t, i) { typeIdx[t.id] = i; });
      var nodes = N.list(cfg.layerId).filter(function (n) { return n.row < m.L && n.col < m.C; });

      var ar = arrange(m, nodes, typeIdx), pos = ar.pos, pills = ar.pills;

      var sel = cfg.active && cfg.selected ? pos[cfg.selected] : null;
      if (sel) {        // repères d'alignement : ce qui est sur la même verticale ou la même horizontale que l'équipement sélectionné saute aux yeux
        svg.appendChild(s('line', { 'class': 'net-guide', x1: sel.x, y1: 0, x2: sel.x, y2: m.H }));
        svg.appendChild(s('line', { 'class': 'net-guide', x1: 0, y1: sel.y, x2: m.W, y2: sel.y }));
      }
      svg.appendChild(pills);

      var lk = s('g', { 'class': 'net-links' });
      N.links(cfg.layerId).forEach(function (k) {
        var a = pos[k.from], b = pos[k.to];
        if (!a || !b) { return; }
        var on = cfg.active && (cfg.selected === k.from || cfg.selected === k.to);
        lk.appendChild(s('line', { 'class': 'net-link' + (on ? ' is-sel' : ''), x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'data-link': k.id, 'data-net': R.models.layerNetworks(cfg.layerId).length ? k.circuit : null }));
        if (on && k.circuit) {
          var t = s('text', { 'class': 'net-link-label', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 4 });
          t.textContent = linkName(cfg.layerId, k);
          lk.appendChild(t);
        }
      });
      svg.appendChild(lk);

      var ng = s('g', { 'class': 'net-nodes' });
      var linkedTo = (cfg.active && cfg.linking && cfg.selected) ? N.linksOf(cfg.layerId, cfg.selected).map(function (k) { return k.from === cfg.selected ? k.to : k.from; }) : [];
      nodes.forEach(function (n) {
        var p = pos[n.id];
        var isSel = cfg.active && cfg.selected === n.id;
        var g = s('g', {
          'class': 'net-node' + (isSel ? ' is-sel' : ''), transform: 'translate(' + p.x + ',' + p.y + ')',
          'data-node': n.id, 'data-type': n.type, 'data-variant': n.variant || '',
          'data-net': (R.models.nodeNets(cfg.layerId, n.type, n.variant).length === 1) ? R.models.nodeNets(cfg.layerId, n.type, n.variant)[0] : null
        });
        var title = s('title', {});
        title.textContent = nodeText(cfg.layerId, n) + where(cfg.layerId, n, ' \u2014 ') + ' \u2014 ' + circuitText(cfg.layerId, n);
        g.appendChild(title);
        g.appendChild(symbol(n));
        if (linkedTo.indexOf(n.id) >= 0) { g.appendChild(s('circle', { 'class': 'net-linked', r: radius(n) + 4 })); }
        if (sel && !isSel && (Math.abs(p.x - sel.x) < 1.5 || Math.abs(p.y - sel.y) < 1.5)) { g.appendChild(s('circle', { 'class': 'net-align', r: radius(n) + 4 })); }      // V040 : aligné avec la sélection      // déjà relié à la sélection : un appui supprime le lien
        if (isSel) {
          g.appendChild(s('circle', { 'class': 'net-sel', r: radius(n) + 5 }));
          if (n.label) {
            var tx = s('text', { 'class': 'net-name', x: 0, y: radius(n) + 17 });
            tx.textContent = n.label;
            g.appendChild(tx);
          }
        }
        ng.appendChild(g);
      });
      svg.appendChild(ng);

      if (cfg.active) {
        var hits = s('g', { 'class': 'net-hits' });
        var pad = s('rect', { 'class': 'net-pad', x: 0, y: 0, width: m.W, height: m.H });
        var hitEls = Object.create(null);
        // V038 : zone tactile d'un équipement, réduite quand la case est petite (sinon elle recouvrirait la case entière et empêcherait d'y poser autre chose).
        var reach = function (n) {
          return Math.min(n.type === 'coude' ? HITR_COUDE : HITR, Math.max(12, Math.min(m.w[n.col], m.h[n.row]) * 0.4));
        };
        // V038 : le fond reçoit tous les appuis (aucun appui ne traverse vers les cases : pas de navigation vers la pièce) et choisit l'équipement
        // le plus proche du doigt dans sa zone ; un nouvel appui sur l'équipement déjà sélectionné passe à un voisin presque aussi proche.
        pad.addEventListener('click', function (ev) {
          var r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
          // V040 : alignement sur les autres équipements (celui qu'on déplace est exclu)
          var refs = { xs: [], ys: [] };
          nodes.forEach(function (n) { if (!(cfg.moving && n.id === cfg.selected)) { refs.xs.push(pos[n.id].x); refs.ys.push(pos[n.id].y); } });
          if (cfg.moving) { tapPad(cfg, spotAt(m, px, py, refs)); return; }
          var cands = [];
          nodes.forEach(function (n) {
            if (cfg.linking && n.id === cfg.selected) { return; }
            var p = pos[n.id], dx = p.x - px, dy = p.y - py, d = Math.sqrt(dx * dx + dy * dy);
            if (d <= reach(n)) { cands.push({ id: n.id, d: d }); }
          });
          cands.sort(function (a, b) { return a.d - b.d; });
          var pick = cands[0];
          if (pick && cands.length > 1 && pick.id === cfg.selected && cands[1].d - pick.d < 10) { pick = cands[1]; }
          if (pick) { tapNode(cfg, pick.id, hitEls[pick.id]); } else { tapPad(cfg, spotAt(m, px, py, refs)); }
        });
        hits.appendChild(pad);
        nodes.forEach(function (n) {
          var p = pos[n.id];
          var h = s('circle', {
            'class': 'net-hit', cx: p.x, cy: p.y, r: reach(n), role: 'button', tabindex: '0', 'data-hit': n.id,
            'aria-label': nodeText(cfg.layerId, n) + where(cfg.layerId, n, ', ') + ', ' + circuitText(cfg.layerId, n)
          });
          hitEls[n.id] = h;
          h.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapNode(cfg, n.id, h); return; }
            var dr = ev.key === 'ArrowUp' ? -1 : (ev.key === 'ArrowDown' ? 1 : 0);
            var dc = ev.key === 'ArrowLeft' ? -1 : (ev.key === 'ArrowRight' ? 1 : 0);
            if (dr || dc) {        // flèches : décale l'équipement d'une case (même position dans la case)
              ev.preventDefault();
              var r = N.move(cfg.layerId, n.id, n.row + dr, n.col + dc, n.fx, n.fy);
              if (!r.ok) { cfg.fail(r.error); }
            }
          });
          hits.appendChild(h);
        });
        svg.appendChild(hits);
      }
    }
    render();
    if (wrap._netRo) { wrap._netRo.disconnect(); wrap._netRo = null; }
    if (window.ResizeObserver) {      // la grille change de taille (écran, ajustement du plan) : le dessin suit
      wrap._netRo = new window.ResizeObserver(render);
      wrap._netRo.observe(grid);
    }
  }

  // V039 : couche technique active dans le plan d'une pièce (lecture seule). La pièce occupe `w × h` cases du plan du logement : ces cases sont
  // réparties sur toute la pièce (sans espaces) et les équipements y sont posés comme sur le plan du logement (mêmes murs, mêmes cartouches).
  // Un lien vers un équipement d'une autre pièce est tronqué au bord de la pièce. Le calque ne capte aucun appui : les meubles restent cliquables.
  function attachRoom(wrap, body, roomId, layerId) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var F = R.features.furniture, N = R.features.network;
    var cell = F.layout(F.ROOT).cells.filter(function (c) { return c.id === roomId && c.zone === 'body'; })[0];
    if (!cell) { return; }       // pièce non placée dans le plan du logement
    var svg = s('svg', { 'class': 'net-layer net-layer--room', 'aria-hidden': 'true', focusable: 'false' });
    svg.setAttribute('data-active', 'false');
    body.appendChild(svg);

    function render() {
      if (!svg.isConnected) { return; }
      var m = metrics(grid);
      if (!m) { return; }
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      var gr = grid.getBoundingClientRect(), br = body.getBoundingClientRect();
      svg.setAttribute('width', Math.max(1, m.W));
      svg.setAttribute('height', Math.max(1, m.H));
      svg.style.left = (gr.left - br.left - body.clientLeft) + 'px';
      svg.style.top = (gr.top - br.top - body.clientTop) + 'px';

      var cw = m.W / cell.w, ch = m.H / cell.h, lm = { x: [], y: [], w: [], h: [] };
      for (var i = 0; i < cell.w; i++) { lm.x[cell.col + i] = i * cw; lm.w[cell.col + i] = cw; }
      for (var j = 0; j < cell.h; j++) { lm.y[cell.row + j] = j * ch; lm.h[cell.row + j] = ch; }
      function inRoom(n) { return n.col >= cell.col && n.col < cell.col + cell.w && n.row >= cell.row && n.row < cell.row + cell.h; }

      var all = N.list(layerId), nodes = all.filter(inRoom);
      if (!nodes.length) { return; }
      var typeIdx = {};
      R.models.nodeTypes(layerId).forEach(function (t, k) { typeIdx[t.id] = k; });
      var ar = arrange(lm, nodes, typeIdx), pos = ar.pos;
      svg.appendChild(ar.pills);

      var byId = Object.create(null), networked = R.models.layerNetworks(layerId).length > 0;
      all.forEach(function (n) { byId[n.id] = n; });
      var lk = s('g', { 'class': 'net-links' });
      N.links(layerId).forEach(function (k) {
        var a = pos[k.from], b = pos[k.to], cls = 'net-link', ex = null;
        if (!a && !b) { return; }
        if (!a || !b) {          // un seul côté dans la pièce : le lien part vers la case de l'autre équipement et s'arrête au bord de la pièce
          var inside = a || b, other = byId[a ? k.to : k.from];
          if (!other) { return; }
          var tx = (other.col - cell.col + 0.5) * cw, ty = (other.row - cell.row + 0.5) * ch;
          var dx = tx - inside.x, dy = ty - inside.y, f = 1;
          if (dx > 0) { f = Math.min(f, (m.W - inside.x) / dx); } else if (dx < 0) { f = Math.min(f, -inside.x / dx); }
          if (dy > 0) { f = Math.min(f, (m.H - inside.y) / dy); } else if (dy < 0) { f = Math.min(f, -inside.y / dy); }
          ex = { x: inside.x + dx * f, y: inside.y + dy * f };
          if (Math.abs(ex.x - inside.x) + Math.abs(ex.y - inside.y) < 3) { return; }
          a = inside; b = ex; cls += ' net-link--out';
        }
        lk.appendChild(s('line', { 'class': cls, x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'data-link': k.id, 'data-net': networked ? k.circuit : null }));
      });
      svg.appendChild(lk);

      var ng = s('g', { 'class': 'net-nodes' });
      nodes.forEach(function (n) {
        var p = pos[n.id], nets = R.models.nodeNets(layerId, n.type, n.variant);
        var g = s('g', { 'class': 'net-node', transform: 'translate(' + p.x + ',' + p.y + ')', 'data-node': n.id, 'data-type': n.type, 'data-variant': n.variant || '', 'data-net': nets.length === 1 ? nets[0] : null });
        g.appendChild(symbol(n));
        if (n.label) {
          var tx = s('text', { 'class': 'net-name', x: 0, y: radius(n) + 13 });
          tx.textContent = n.label;
          g.appendChild(tx);
        }
        ng.appendChild(g);
      });
      svg.appendChild(ng);
    }
    render();
    if (wrap._netRo) { wrap._netRo.disconnect(); wrap._netRo = null; }
    if (window.ResizeObserver) {      // la grille change de taille (écran, ajustement du plan) : le dessin suit
      wrap._netRo = new window.ResizeObserver(render);
      wrap._netRo.observe(grid);
    }
  }

  // ---------- panneau de réglage (mode « Modifier ») ----------

  function button(label, cls, onclick, attrs) {
    return el('button', Object.assign({ class: 'button' + (cls ? ' button--' + cls : ''), type: 'button', onclick: onclick }, attrs || {}), [label]);
  }

  function pressed(label, on, onclick, attrs) {
    return button(label, 'secondary', onclick, Object.assign({ 'aria-pressed': on ? 'true' : 'false' }, attrs || {}));
  }

  function row(children, cls) { return el('div', { class: 'opn-row' + (cls ? ' ' + cls : '') }, children.filter(Boolean)); }

  // Équipements proposés : un choix par type, ou par variante quand le type en a (ex. prise 2P+T / 2P / sortie de câble).
  function equipChoices(layerId) {
    var out = [];
    R.models.nodeTypes(layerId).forEach(function (t) {
      if (t.variants.length) {
        t.variants.forEach(function (v) { out.push({ value: t.id + ':' + v.id, type: t.id, variant: v.id, label: v.label, group: t.group || '' }); });
      } else {
        out.push({ value: t.id + ':', type: t.id, variant: null, label: t.label, group: t.group || '' });
      }
    });
    return out;
  }

  // Liste déroulante des équipements (liste native du téléphone).
  function equipSelect(layerId, type, variant, onPick) {
    var choices = equipChoices(layerId);
    var kids = [], grp = null;       // V035 : rubriques (Raccordements / Appareils) quand les types en ont
    choices.forEach(function (c) {
      var opt = el('option', { value: c.value }, [c.label]);
      if (!c.group) { kids.push(opt); return; }
      if (!grp || grp.label !== c.group) { grp = el('optgroup', { label: c.group }, []); grp.label = c.group; kids.push(grp); }
      grp.appendChild(opt);
    });
    var select = el('select', { id: 'net-equip', class: 'opn-select opn-grow net-equip', 'aria-label': '\u00c9quipement' }, kids);
    select.value = type + ':' + (variant || '');
    select.addEventListener('change', function () {
      var c = choices.filter(function (x) { return x.value === select.value; })[0];
      if (c) { onPick(c.type, c.variant); }
    });
    return select;
  }

  // Bouton ⓘ : l'explication s'affiche dans une info-bulle non modale.
  function infoButton(layerId, lines) {
    var layer = R.layers.get(layerId);
    var btn = el('button', {
      class: 'info-btn', type: 'button', id: 'net-info', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Aide', title: 'Aide'
    }, [el('span', { class: 'info-glyph', 'aria-hidden': 'true' }, ['i'])]);
    btn.addEventListener('click', function () {
      R.ui.components.bubble.toggle({ anchor: btn, title: 'Modifier : ' + (layer ? layer.label : ''), label: 'Aide', level: 'racine', lines: lines });
    });
    return btn;
  }

  // Champ « Circuit » : touchez-le pour choisir parmi les circuits déjà créés (ou « Hors circuit »), ou saisissez un nouveau nom.
  // o : { value, placeholder, label, exclude?: string[], allowNone?: bool, commit(value) }
  function circuitField(cfg, o) {
    var N = R.features.network;
    var input = el('input', {
      type: 'text', class: 'net-input', maxlength: '40', placeholder: o.placeholder, 'aria-label': o.label,
      autocomplete: 'off', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false'
    });
    input.value = o.value || '';
    var box = el('div', { class: 'net-suggest', role: 'listbox' });
    box.hidden = true;
    var wrap = el('div', { class: 'net-circuit opn-grow' }, [input, box]);
    var typed = false, timer = null;

    function choices() {
      var q = R.models.circuitKey(input.value);
      var names = N.circuits(cfg.layerId).filter(function (n) {
        return !(o.exclude || []).some(function (e) { return R.models.circuitKey(e) === R.models.circuitKey(n); });
      });
      if (typed && q) { names = names.filter(function (n) { return R.models.circuitKey(n).indexOf(q) >= 0; }); }
      var none = o.allowNone && (!typed || !q || R.models.normalizeText(R.models.noCircuit).indexOf(q) >= 0);   // « Hors circuit » reste proposé sauf si la saisie en cours ne lui ressemble pas
      return (none ? [''] : []).concat(names);
    }
    function hide() { box.hidden = true; input.setAttribute('aria-expanded', 'false'); }
    function pick(name) { input.value = name; hide(); o.commit(name); }
    function show() {
      while (box.firstChild) { box.removeChild(box.firstChild); }
      var list = choices();
      if (!list.length) { hide(); return; }
      list.forEach(function (name) {
        var b = el('button', { type: 'button', class: 'net-suggest-item', role: 'option' }, [name || R.models.noCircuit]);
        b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });     // garde le focus dans le champ jusqu'au clic
        b.addEventListener('click', function () { pick(name); });
        box.appendChild(b);
      });
      // Liste ancrée au-dessus du champ (le panneau est au bas de l'écran), hors du panneau pour ne pas être rognée.
      if (input.getBoundingClientRect) {
        var r = input.getBoundingClientRect();
        box.style.left = Math.max(0, r.left) + 'px';
        box.style.width = Math.max(120, r.width) + 'px';
        box.style.bottom = Math.max(0, (window.innerHeight || 0) - r.top + 2) + 'px';
      }
      box.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('focus', function () { typed = false; show(); });
    input.addEventListener('click', function () { if (box.hidden) { typed = false; show(); } });
    input.addEventListener('input', function () { typed = true; show(); });
    input.addEventListener('blur', function () { clearTimeout(timer); timer = setTimeout(hide, 150); });
    input.addEventListener('change', function () { o.commit(input.value); });
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
      else if (ev.key === 'Escape') { hide(); }
    });
    return { node: wrap, input: input };
  }

  // cfg : { layerId, selected, palette, done(), moving, linking, tool: { type, variant }, circuit, select(id), setTool(type, variant), setMoving(b), setLinking(b), setNewCircuit(v), fail(message), end() }
  function panel(cfg) {
    var N = R.features.network;
    var plural = R.ui.dom.plural;
    var networked = R.models.layerNetworks(cfg.layerId).length > 0;       // V035 : eau (réseaux imposés par le type, pas de champ Circuit)
    // V037 : « Ok » ferme la fenêtre (sélection ou fenêtre d'ajout) sans quitter le mode de modification, que seul le bouton « Modifier » désactive.
    function okBtn(label) {
      var b = button('Ok', 'secondary', function () { cfg.done(); }, { id: 'net-back', 'aria-label': label });
      b.classList.add('net-ok');
      return b;
    }
    var back = okBtn('Ok : fermer la fen\u00eatre d\u2019ajout');
    var node = cfg.selected ? N.find(cfg.layerId, cfg.selected) : null;
    var attrs = { class: 'furn-sel opn-panel net-panel', id: 'net-panel', role: 'group' };

    // ----- aucun équipement sélectionné : choix de l'équipement à poser et de son circuit -----
    if (!node) {
      if (!cfg.palette) { return null; }       // V037 : fenêtre d'ajout fermée (« + » dans la barre du haut pour la rouvrir)
      var tool = equipChoices(cfg.layerId).filter(function (c) { return c.type === cfg.tool.type && c.variant === (cfg.tool.variant || null); })[0] || equipChoices(cfg.layerId)[0];
      var helpPalette = [
        'Choisissez l\u2019\u00e9quipement dans la liste, puis touchez le plan \u00e0 l\u2019endroit voulu : la position est libre dans la case, avec aimantation sur les murs, le centre, les tiers et l\u2019alignement des autres \u00e9quipements. Les fl\u00e8ches de la fen\u00eatre de modification d\u00e9placent d\u2019un cran.',
        'Circuit (facultatif) : touchez le champ pour choisir un circuit d\u00e9j\u00e0 cr\u00e9\u00e9 ou saisir un nouveau nom. Sans circuit, l\u2019\u00e9quipement est \u00ab ' + R.models.noCircuit + ' \u00bb.',
        'Touchez un \u00e9quipement du plan pour le modifier, le d\u00e9placer, le relier ou le supprimer.',
        '\u00ab Ok \u00bb ferme cette fen\u00eatre (le bouton \u00ab + \u00bb en haut la rouvre) ; seul le bouton \u00ab Modifier \u00bb en haut quitte le mode de modification.'
      ];
      if (networked) {
        helpPalette = [
          'Choisissez dans la liste un raccordement (arriv\u00e9e g\u00e9n\u00e9rale, vanne, point d\u2019eau, point d\u2019\u00e9vacuation) ou un appareil, puis touchez le plan \u00e0 l\u2019endroit voulu : la position est libre dans la case, avec aimantation sur les murs, le centre, les tiers et l\u2019alignement des autres \u00e9quipements. Les fl\u00e8ches de la fen\u00eatre de modification d\u00e9placent d\u2019un cran.',
          'Le r\u00e9seau (eau froide, eau chaude, \u00e9vacuation) est impos\u00e9 par le type : \u00ab Point d\u2019eau chaude \u00bb est sur l\u2019eau chaude. Un appareil se raccorde \u00e0 plusieurs r\u00e9seaux. Sur le plan : rouge = eau chaude, tirets-points = \u00e9vacuation.',
          'Touchez un \u00e9quipement du plan pour le modifier, le d\u00e9placer, le relier ou le supprimer.',
          '\u00ab Ok \u00bb ferme cette fen\u00eatre (le bouton \u00ab + \u00bb en haut la rouvre) ; seul le bouton \u00ab Modifier \u00bb en haut quitte le mode de modification.'
        ];
      }
      helpPalette.push('La grille en pointill\u00e9s montre les cases ; la petite croix en marque le centre. Un appui \u00e0 vide, sans fen\u00eatre d\u2019ajout, ne fait rien (il n\u2019ouvre plus la pi\u00e8ce).');
      var cf = circuitField(cfg, {
        value: cfg.circuit, placeholder: 'Circuit (' + R.models.noCircuit + ')', label: 'Circuit du prochain \u00e9quipement', allowNone: true,
        commit: function (v) { cfg.setNewCircuit(v); }
      });
      attrs['aria-label'] = '\u00c9quipements \u00e0 poser';
      return el('div', attrs, [
        row([el('span', { class: 'net-plus', 'aria-hidden': 'true' }, ['+']), equipSelect(cfg.layerId, tool.type, tool.variant, function (t, v) { cfg.setTool(t, v); }), infoButton(cfg.layerId, helpPalette), back]),
        networked ? null : row([cf.node])
      ].filter(Boolean));
    }

    // ----- équipement sélectionné -----
    function apply(patch) {
      var r = N.update(cfg.layerId, node.id, patch);
      if (!r.ok) { cfg.fail(r.error); }
    }
    var multi = N.isMulti(cfg.layerId, node);
    var nLinks = N.linksOf(cfg.layerId, node.id).length;
    var helpSel = [
      nodeText(cfg.layerId, node) + where(cfg.layerId, node, ' \u2014 ') + ' \u2014 ' + (networked ? 'r\u00e9seaux : ' : 'circuit : ') + circuitText(cfg.layerId, node) + (nLinks ? ' \u2014 ' + plural(nLinks, 'lien', 'liens') : '') + '.',
      'D\u00e9placer : touchez ensuite le nouvel emplacement sur le plan (position libre dans la case, aimant\u00e9e sur les murs, le centre et les autres \u00e9quipements).',
      networked ? 'Relier : touchez ensuite l\u2019\u00e9quipement \u00e0 relier. Les deux doivent avoir un r\u00e9seau en commun (un appareil se relie \u00e0 un point de chaque r\u00e9seau qu\u2019il utilise).'
        : 'Relier : touchez ensuite l\u2019\u00e9quipement \u00e0 relier. Les deux \u00e9quipements doivent \u00eatre sur le m\u00eame circuit.',
      'Supprimer un lien : bouton \u00ab Liens \u00bb (il liste les \u00e9quipements reli\u00e9s), ou en mode \u00ab Relier \u00bb un nouvel appui sur un \u00e9quipement d\u00e9j\u00e0 reli\u00e9 (entour\u00e9 d\u2019un cercle).',
      'Un appui sur le plan, hors \u00e9quipement, ou \u00ab Ok \u00bb referme la s\u00e9lection (le mode de modification reste actif).'
    ];
    if (multi) { helpSel.push('Un tableau ou une bo\u00eete de d\u00e9rivation peut \u00eatre rattach\u00e9 \u00e0 plusieurs circuits : saisissez un nom pour en ajouter un, touchez un circuit pour le retirer.'); }

    var mine = N.linksOf(cfg.layerId, node.id);
    var linksBtn = mine.length ? button('Liens (' + mine.length + ')', 'secondary', function () {
      R.ui.components.contextmenu.open({
        anchor: linksBtn, title: nodeText(cfg.layerId, node), subtitle: 'Supprimer un lien', label: 'Liens', level: 'racine',
        items: mine.map(function (k) {
          var o = N.find(cfg.layerId, k.from === node.id ? k.to : k.from);
          return {
            label: (o ? nodeText(cfg.layerId, o) + where(cfg.layerId, o, ' \u2014 ') : 'Lien') + (k.circuit ? ' (' + linkName(cfg.layerId, k) + ')' : ''),
            icon: 'delete', danger: true,
            run: function () { var r = N.unlink(cfg.layerId, k.id); if (!r.ok) { cfg.fail(r.error); } }
          };
        })
      });
    }, { id: 'net-links', 'aria-haspopup': 'true', 'aria-label': 'Liens de cet \u00e9quipement : en supprimer un' }) : null;

    // V035 : changer d'équipement peut supprimer des liens devenus impossibles (confirmation) ; la liste reprend sa valeur si l'alerte est refusée.
    var eq = equipSelect(cfg.layerId, node.type, node.variant, function (t, v) {
      var attempt = N.update(cfg.layerId, node.id, { type: t, variant: v }, false);
      if (attempt.confirm) { eq.value = node.type + ':' + (node.variant || ''); }
      settle(cfg, function (force) { return N.update(cfg.layerId, node.id, { type: t, variant: v }, force); }, null, 'Changer d\u2019\u00e9quipement ?', 'Changer');
    });
    var rows = [row([
      eq,
      linksBtn,
      infoButton(cfg.layerId, helpSel)
    ])];

    if (cfg.moving || cfg.linking) {
      rows.push(row([el('p', { class: 'furn-sel-text opn-grow net-hint', id: 'net-hint' }, [
        cfg.moving ? 'Touchez le nouvel emplacement.' : 'Touchez l\u2019\u00e9quipement \u00e0 relier (ou \u00e0 d\u00e9lier).'
      ])]));
    } else {
      var name = el('input', { type: 'text', id: 'net-name', class: 'net-input opn-grow', maxlength: '60', placeholder: 'Nom (facultatif)', 'aria-label': 'Nom de l\u2019\u00e9quipement' });
      name.value = node.label || '';
      name.addEventListener('change', function () { apply({ label: name.value }); });

      var cur = (node.circuits || [])[0] || '';
      var cf2 = null;
      if (networked) { /* V035 : réseau imposé par le type : pas de champ Circuit */ }
      else if (multi) {
        cf2 = circuitField(cfg, {
          value: '', placeholder: 'Ajouter un circuit', label: 'Ajouter un circuit \u00e0 cet \u00e9quipement', exclude: node.circuits || [],
          commit: function (v) {
            if (!R.models.cleanCircuitName(v)) { return; }
            settle(cfg, function (force) { return N.addCircuit(cfg.layerId, node.id, v, force); }, cf2.input, 'Ajouter le circuit ?', 'Ajouter');
          }
        });
      } else {
        cf2 = circuitField(cfg, {
          value: cur, placeholder: 'Circuit (' + R.models.noCircuit + ')', label: 'Circuit de l\u2019\u00e9quipement', allowNone: true,
          commit: function (v) {
            if (R.models.circuitKey(v) === R.models.circuitKey(cur)) { return; }
            var attempt = N.setCircuit(cfg.layerId, node.id, v, false);
            if (attempt.confirm) { cf2.input.value = cur; }          // si l'alerte est refusée, le champ garde le circuit actuel
            settle(cfg, function (force) { return N.setCircuit(cfg.layerId, node.id, v, force); }, cf2.input, 'Changer de circuit ?', 'Changer le circuit');
          }
        });
      }
      rows.push(row([name, cf2 ? cf2.node : null]));

      if (multi && (node.circuits || []).length) {
        rows.push(row(node.circuits.map(function (c) {
          return button(c + ' \u2715', 'secondary', function () {
            settle(cfg, function (force) { return N.removeCircuit(cfg.layerId, node.id, c, force); }, null, 'Retirer le circuit ?', 'Retirer');
          }, { 'aria-label': 'Retirer le circuit ' + c, 'data-circuit': c, 'class': 'button button--secondary net-chip' });
        }), 'net-chips'));
      }
    }

    // V040a : flèche « Ajuster » : un cran de NUDGE_PX pixels à l'écran (divisé par le zoom du navigateur) ; un appui prolongé répète le mouvement.
    function nudgeBtn(sym, label, ux, uy) {
      function step() {
        if (!cfg.nudge) { return false; }
        var sc = (window.visualViewport && window.visualViewport.scale) || 1;
        var r = cfg.nudge(node.id, ux * NUDGE_PX / sc, uy * NUDGE_PX / sc);
        if (!r.ok) { cfg.fail(r.error); return false; }
        return true;
      }
      var b = button(sym, 'secondary', function (ev) { if (ev && ev.detail === 0) { step(); } },      // clavier : un cran
        { 'aria-label': label, 'class': 'button button--secondary net-nudge' });
      var timer = null, rep = null, count = 0;
      function stop() {
        clearTimeout(timer); clearInterval(rep); timer = rep = null;
        ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (t) { document.removeEventListener(t, stop, true); });
        window.removeEventListener('blur', stop);
      }
      b.addEventListener('pointerdown', function (ev) {
        if (ev.button > 0) { return; }
        ev.preventDefault();          // pas de sélection de texte ni de menu pendant l'appui prolongé
        stop(); count = 0;
        step();
        ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function (t) { document.addEventListener(t, stop, true); });
        window.addEventListener('blur', stop);
        timer = setTimeout(function () {
          rep = setInterval(function () { count += 1; if (count > REPEAT_MAX || !step()) { stop(); } }, REPEAT_MS);
        }, HOLD_MS);
      });
      b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
      return b;
    }
    rows.push(row([
      el('span', { class: 'net-nudge-label' }, ['Ajuster']),
      nudgeBtn('\u2190', 'D\u00e9caler \u00e0 gauche d\u2019un cran', -1, 0), nudgeBtn('\u2191', 'D\u00e9caler vers le haut d\u2019un cran', 0, -1),
      nudgeBtn('\u2193', 'D\u00e9caler vers le bas d\u2019un cran', 0, 1), nudgeBtn('\u2192', 'D\u00e9caler \u00e0 droite d\u2019un cran', 1, 0)
    ], 'net-nudges'));

    rows.push(row([
      pressed('D\u00e9placer', !!cfg.moving, function () { cfg.setMoving(!cfg.moving); }, { id: 'net-move', 'aria-label': 'D\u00e9placer l\u2019\u00e9quipement : touchez ensuite le nouvel emplacement' }),
      pressed('Relier', !!cfg.linking, function () { cfg.setLinking(!cfg.linking); }, { id: 'net-link', 'aria-label': 'Relier \u00e0 un autre \u00e9quipement' }),
      button('Supprimer', 'danger-outline', function () {
        cfg.select(null);
        var r = N.remove(cfg.layerId, node.id);
        if (!r.ok) { cfg.fail(r.error); }
      }, { id: 'net-delete', 'aria-label': 'Supprimer l\u2019\u00e9quipement et ses liens' }),
      okBtn('Ok : fermer la fen\u00eatre de modification')
    ]));

    attrs['aria-label'] = '\u00c9quipement s\u00e9lectionn\u00e9';
    return el('div', attrs, rows);
  }

  R.ns('ui.views').network = { attach: attach, attachRoom: attachRoom, panel: panel };
})();
