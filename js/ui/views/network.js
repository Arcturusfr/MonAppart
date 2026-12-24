/*
  js/ui/views/network.js — Application « MonAppart »
  Version : V046
  Horodatage : 2026-12-24 17:34 (heure de Paris)
  Résumé : V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V044 : fenêtre d’infos sur les équipements hors mode « Modifier ». V043 : édition des couches dans le plan d’une pièce. V042a : correctifs de l'alignement — l'espace entre deux cases n'est plus sauté (les cases comptent avec leur espace : repère continu), plus d'aimantation sur les murs et le centre des cases (seul l'alignement exact sur les autres équipements aimante), les flèches s'arrêtent sur l'abscisse / l'ordonnée d'un autre équipement qu'elles croisent (l'alignement est toujours atteignable). V042 : les couches techniques deviennent un dessin libre posé sur le plan (plus de rattachement aux cases) — position `x`, `y` en pas de 1/20 de case (entiers, `schemaVersion` 5, migration de `row`/`col`/`fx`/`fy`), alignement exact, plus de cartouche, plan d'une pièce = même dessin à une autre échelle ; pavé de flèches en croix ; confirmation avant de supprimer un équipement. V041 : positions indépendantes de l'échelle (cause du mauvais report vers les pièces et des alignements impossibles) — `fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4 (migration de la plage utile vers la case entière) ; micro-déplacement continu d'une case à l'autre ; aimantation sur les murs, le centre et les tiers de la case. V040a : micro-déplacement — cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur), répétition en appui prolongé, plus de limite aux murs (le centre de l'équipement reste seulement dans sa case) ; la fenêtre flottante ne cache plus l'équipement sélectionné (le plan défile à chaque changement de position, pas seulement à la sélection). V040 : position continue des équipements dans leur case (fx, fy ; schemaVersion 3, migration de side), aimantation sur murs / centre / tiers et alignement sur les autres équipements, micro-déplacements (flèches), cartouche seulement quand deux équipements se recouvrent, conversion exacte vers le plan d'une pièce. V039 : couches Électricité / Eau affichées dans le plan d'une pièce (lecture seule) — équipements, liens et noms posés sur la pièce à partir de leur case du logement (mêmes cartouches), liens vers une autre pièce tronqués au bord de la pièce. V038 : couches techniques — grille des cases visible pendant la modification (contours en pointillés, croix au centre), zones tactiles agrandies avec sélection de l'équipement le plus proche du doigt (un nouvel appui sur la sélection passe à l'équipement voisin), appui à vide neutralisé (plus de navigation « logement vers pièce » en mode de modification). V037 : navigation des couches techniques — fenêtres d'ajout et de modification flottantes (plan non redimensionné, à demi-largeur et à gauche en 2 volets), bouton « Ok » vert qui ferme la fenêtre sans quitter le mode (seul « Modifier » le quitte), bouton « + » pour rouvrir la fenêtre d'ajout, plan défilé juste assez pour ne pas masquer l'équipement sélectionné. V036 : coude : petit point plein dessiné à son propre ancrage (hors cartouche), zone tactile et anneaux réduits, sans position dans les libellés. V035 : couche Eau — symboles (raccordements, appareils), liaison par réseau (rouge = eau chaude, tirets-points = évacuation), liste déroulante groupée, plus de champ Circuit pour l'eau, confirmation si un changement d'équipement supprime des liens. V034 : position en clair selon la pièce (describe avec la couche). V033 : tous les équipements d'une même case dans un seul cartouche (disposés selon leur mur), menu « Liens » pour supprimer un lien, équipements déjà reliés repérés en mode Relier, bouton « Retour » partout (plus de « Terminer »). V032 : panneau compact (liste déroulante des équipements, aide ⓘ, champ Circuit avec liste des circuits existants, alertes et choix de circuit à la liaison), prises 2P+T / 2P / sortie de câble, équipements d'un même cartouche plus espacés. V031 : création — calque SVG des éléments et liens d'une couche technique sur le plan du logement.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var NS = 'http://www.w3.org/2000/svg';
  var STEPS = R.models.posSteps;      // V042 : pas élémentaire = 1/20 de case ; x, y des équipements sont des entiers en pas
  var SYM = 9;          // rayon d'un symbole (px)
  var HITR = 22;        // V038 : rayon de la zone tactile d'un équipement (px) : 44 px de diamètre, réduit si la case est petite (voir `reach`)
  var HITR_COUDE = 14;  // V038 : rayon de la zone tactile d'un coude (px)
  var SNAP_PX = 4;      // V040 : distance (px) à partir de laquelle un appui s'aimante sur un mur, le centre, un tiers ou l'alignement d'un autre équipement
  var NUDGE_PX = 6;     // V040a : cran des flèches « Ajuster » (px à l'écran, divisé par le zoom du navigateur)
  var HOLD_MS = 400;    // V040a : appui prolongé sur une flèche : délai avant répétition, puis intervalle (ms) et nombre maximal de répétitions
  var REPEAT_MS = 90;
  var REPEAT_MAX = 60;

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

  // V042 : x (ou y), en pas, → coordonnée en pixels. V042a : chaque case compte avec l'espace qui la suit (sauf la dernière) : le repère est continu à travers les
  // espaces entre cases, donc aucune position n'est « sautée » (un équipement peut être posé sur un mur qui se trouve dans l'espace).
  function axisPx(starts, sizes, gap, v) {
    var n = starts.length, c = Math.min(n - 1, Math.max(0, Math.floor(v / STEPS)));
    return starts[c] + (v / STEPS - c) * (c === n - 1 ? sizes[c] : sizes[c] + gap);
  }
  function anchor(m, x, y) { return { x: axisPx(m.x, m.w, m.gx, x), y: axisPx(m.y, m.h, m.gy, y) }; }
  function cellOf(m, x, y) {
    return { col: Math.min(m.C - 1, Math.max(0, Math.floor(x / STEPS))), row: Math.min(m.L - 1, Math.max(0, Math.floor(y / STEPS))) };
  }

  // Coordonnée en pixels `v` → pas, au pas élémentaire près. Seul l'alignement aimante (à SNAP_PX pixels) : la position prend exactement l'abscisse (ou l'ordonnée)
  // d'un autre équipement (`refs`, en pas) ; V042a : plus d'aimantation sur les murs ni le centre des cases (elle écartait des positions et volait les alignements).
  function axisSpot(starts, sizes, gap, v, refs) {
    var n = starts.length, c = 0;
    for (var i = 0; i < n; i++) { if (starts[i] <= v) { c = i; } }
    var f = Math.min(1, Math.max(0, (v - starts[c]) / (c === n - 1 ? sizes[c] : sizes[c] + gap)));
    var best = Math.round((c + f) * STEPS), bd = SNAP_PX;
    (refs || []).forEach(function (k) {
      var d = Math.abs(axisPx(starts, sizes, gap, k) - v);
      if (d <= bd) { bd = d; best = k; }
    });
    return best;
  }

  // Position (x, y), en pas, du point touché (px, py). `refs` (facultatif) : { xs, ys } coordonnées des autres équipements, en pas.
  function spotAt(m, px, py, refs) {
    return { x: axisSpot(m.x, m.w, m.gx, px, refs && refs.xs), y: axisSpot(m.y, m.h, m.gy, py, refs && refs.ys) };
  }

  // V043 : case d'une pièce dans le plan du logement (null si elle n'y est pas placée).
  function roomCell(id) {
    var F = R.features.furniture;
    return F.layout(F.ROOT).cells.filter(function (c) { return c.id === id && c.zone === 'body'; })[0] || null;
  }
  // V043 : repère du plan du logement vu à l'échelle de la pièce (les cases hors de la pièce ont des positions hors cadre).
  function roomMetrics(grid, cell) {
    var m = metrics(grid), F = R.features.furniture;
    if (!m) { return null; }
    var lay = F.layout(F.ROOT), cw = m.W / cell.w, ch = m.H / cell.h, o = { W: m.W, H: m.H, C: lay.C, L: lay.L, gx: 0, gy: 0, x: [], w: [], y: [], h: [] };
    for (var i = 0; i < lay.C; i++) { o.x.push((i - cell.col) * cw); o.w.push(cw); }
    for (var j = 0; j < lay.L; j++) { o.y.push((j - cell.row) * ch); o.h.push(ch); }
    o.lim = { x0: cell.col * STEPS, x1: (cell.col + cell.w) * STEPS, y0: cell.row * STEPS, y1: (cell.row + cell.h) * STEPS };
    return o;
  }
  function within(l, n) { return !l || (n.x >= l.x0 && n.x <= l.x1 && n.y >= l.y0 && n.y <= l.y1); }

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
    return n.circuits && n.circuits.length ? n.circuits.map(function (c) { return R.features.network.circuitName(layerId, c); }).join(', ') : R.models.noCircuit;
  }

  // Nom affiché d'un lien : circuit (électricité) ou réseau (eau).
  function linkName(layerId, k) {
    return R.models.layerNetworks(layerId).length ? R.models.netLabel(layerId, k.circuit) : R.features.network.circuitName(layerId, k.circuit);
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
      var mv = N.move(cfg.layerId, cfg.selected, spot.x, spot.y);
      if (!mv.ok) { cfg.fail(mv.error); return; }
      cfg.setMoving(false);
      return;
    }
    if (cfg.selected && cfg.linking) { cfg.setLinking(false); return; }
    if (cfg.selected) { cfg.select(null); return; }       // un appui à vide referme la sélection : pas de pose par erreur
    if (!cfg.palette) { return; }                         // V038 : sans fenêtre d'ajout, un appui à vide ne fait rien (il n'ouvre plus la pièce)
    var res = N.create(cfg.layerId, { type: cfg.tool.type, variant: cfg.tool.variant, circuit: cfg.circuit, x: spot.x, y: spot.y });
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

  // V044 : hors « Modifier », zones d'appui sur les équipements seuls (coudes exclus) : le reste du plan (pièces, meubles) reste cliquable.
  function addInfoHits(svg, cfg, nodes, pos, r) {
    var list = nodes.filter(function (n) { return n.type !== 'coude'; });
    list.forEach(function (n) {
      var p = pos[n.id];
      if (cfg.info === n.id) { svg.appendChild(s('circle', { 'class': 'net-sel', cx: p.x, cy: p.y, r: SYM + 5 })); }
      var h = s('circle', { 'class': 'net-info-hit', cx: p.x, cy: p.y, r: r, role: 'button', tabindex: '0', 'data-hit': n.id, 'aria-label': 'Infos : ' + nodeText(cfg.layerId, n) });
      ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu'].forEach(function (t) {
        h.addEventListener(t, function (ev) { ev.stopPropagation(); if (t === 'contextmenu') { ev.preventDefault(); } });
      });
      h.addEventListener('click', function (ev) {     // le plus proche du doigt ; un nouvel appui passe à un voisin presque aussi proche
        ev.stopPropagation();
        var box = svg.getBoundingClientRect(), px = ev.clientX - box.left, py = ev.clientY - box.top;
        var c = list.map(function (o) { var q = pos[o.id]; return { id: o.id, d: Math.sqrt((q.x - px) * (q.x - px) + (q.y - py) * (q.y - py)) }; })
          .filter(function (o) { return o.d <= r; }).sort(function (a, b) { return a.d - b.d; });
        if (!c.length) { cfg.showInfo(n.id); return; }
        cfg.showInfo(c.length > 1 && c[0].id === cfg.info && c[1].d - c[0].d < 10 ? c[1].id : c[0].id);
      });
      h.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); cfg.showInfo(n.id); }
      });
      svg.appendChild(h);
    });
  }

  // V045 : ouvre le tableau électrique en plein écran.
  function boardButton() { return button('Voir le tableau', 'secondary', function () { R.ui.views.board.open(); }, { id: 'net-board' }); }

  // V044 : fenêtre d'infos (lecture seule) de l'équipement `cfg.info` ; null s'il n'existe plus.
  function infoPanel(cfg) {
    var N = R.features.network, n = N.find(cfg.layerId, cfg.info);
    if (!n) { return null; }
    var water = R.models.layerNetworks(cfg.layerId).length > 0;
    function line(text) { return el('p', { class: 'furn-sel-text' }, [text]); }
    var links = N.linksOf(cfg.layerId, n.id).map(function (k) {
      var o = N.find(cfg.layerId, k.from === n.id ? k.to : k.from);
      return o ? el('li', {}, [nodeText(cfg.layerId, o) + where(cfg.layerId, o, ' \u2014 ') + (water ? ' (' + linkName(cfg.layerId, k).toLowerCase() + ')' : '')]) : null;
    }).filter(Boolean);
    return el('div', { class: 'furn-sel opn-panel net-panel net-info', role: 'group', 'aria-label': 'Informations sur l\u2019équipement' }, [
      row([el('p', { class: 'furn-sel-text opn-grow' }, [el('strong', {}, [nodeText(cfg.layerId, n)])]), button('Ok', 'ghost net-ok', function () { cfg.showInfo(null); })]),
      line(N.describe(n, cfg.layerId)),
      line((water ? 'Réseau : ' : 'Circuit : ') + circuitText(cfg.layerId, n)),
      // V046 : emplacement du circuit dans le tableau.
      !water && n.type !== 'tableau' && (n.circuits || []).length ? line('Tableau : ' + n.circuits.map(function (c) {
        var p = R.features.board.placeOf(c);
        return p ? p.name : 'sans fusible';
      }).join(', ')) : null,
      n.note ? line(n.note) : null,
      n.type === 'tableau' ? row([boardButton()]) : null,
      line(links.length ? 'Relié à :' : 'Aucun lien.'),
      links.length ? el('ul', { class: 'net-info-links' }, links) : null
    ].filter(Boolean));
  }

  // Dessine les équipements de la couche `cfg.layerId` sur le cadre `body` du plan du logement.
  // cfg : { layerId, active, selected, moving, linking, tool, circuit, select(id), fail(message), … }
  function attach(wrap, body, cfg) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var svg = s('svg', { 'class': 'net-layer', 'aria-hidden': cfg.active ? null : 'true', focusable: 'false' });
    svg.setAttribute('data-active', cfg.active ? 'true' : 'false');
    if (cfg.room) { svg.style.overflow = 'hidden'; }
    body.appendChild(svg);
    ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu', 'click'].forEach(function (t) {
      svg.addEventListener(t, function (ev) { if (cfg.active) { ev.stopPropagation(); if (t === 'contextmenu') { ev.preventDefault(); } } });
    });

    var lastM = null;
    // V042 : micro-déplacement de l'équipement `id` d'un cran dans la direction (dirX, dirY) (-1, 0 ou 1) : environ NUDGE_PX pixels à l'écran (divisé par le zoom du
    // navigateur), jamais moins d'un pas (1/20 de case) ; borné au plan. V042a : le cran s'arrête sur l'abscisse (ou l'ordonnée) d'un autre équipement qu'il croiserait,
    // pour que l'alignement exact reste toujours atteignable (sinon on ne tombe que sur une position sur n, n pas d'écart).
    cfg.nudge = function (id, dirX, dirY) {
      var N = R.features.network, all = N.list(cfg.layerId), node = N.find(cfg.layerId, id), m = lastM;
      if (!node || !m) { return { ok: true, unchanged: true }; }
      var c = cellOf(m, node.x, node.y);
      var sc = (window.visualViewport && window.visualViewport.scale) || 1;
      var sx = Math.max(1, Math.round(NUDGE_PX / sc / ((m.w[c.col] + m.gx) / STEPS))), sy = Math.max(1, Math.round(NUDGE_PX / sc / ((m.h[c.row] + m.gy) / STEPS)));
      function go(cur, dir, size, max, key) {
        var min = m.lim ? m.lim[key + '0'] : 0;
        if (m.lim) { max = m.lim[key + '1']; }
        if (!dir) { return cur; }
        var target = Math.min(max, Math.max(min, cur + dir * size)), stop = target;
        all.forEach(function (o) {
          if (o.id === id) { return; }
          var v = o[key];
          if (dir > 0 ? (v > cur && v < stop) : (v < cur && v > stop)) { stop = v; }
        });
        return stop;
      }
      return N.move(cfg.layerId, id, go(node.x, dirX, sx, m.C * STEPS, 'x'), go(node.y, dirY, sy, m.L * STEPS, 'y'));
    };

    function render() {
      if (!svg.isConnected) { return; }
      var m = cfg.room ? roomMetrics(grid, cfg.room) : metrics(grid);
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

      var all = N.list(cfg.layerId), nodes = all.filter(function (n) { return within(m.lim, n); }), pos = Object.create(null);
      all.forEach(function (n) { pos[n.id] = anchor(m, n.x, n.y); });   // hors pièce : le lien est coupé par le bord du calque
      var selNode = cfg.active && cfg.selected ? nodes.filter(function (n) { return n.id === cfg.selected; })[0] : null;

      var sel = cfg.active && cfg.selected ? pos[cfg.selected] : null;
      if (sel) {        // repères d'alignement : ce qui est sur la même verticale ou la même horizontale que l'équipement sélectionné saute aux yeux
        svg.appendChild(s('line', { 'class': 'net-guide', x1: sel.x, y1: 0, x2: sel.x, y2: m.H }));
        svg.appendChild(s('line', { 'class': 'net-guide', x1: 0, y1: sel.y, x2: m.W, y2: sel.y }));
      }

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
        if (selNode && !isSel && (n.x === selNode.x || n.y === selNode.y)) { g.appendChild(s('circle', { 'class': 'net-align', r: radius(n) + 4 })); }      // V040 : aligné avec la sélection      // déjà relié à la sélection : un appui supprime le lien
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
          var cl = cellOf(m, n.x, n.y);
          return Math.min(n.type === 'coude' ? HITR_COUDE : HITR, Math.max(12, Math.min(m.w[cl.col], m.h[cl.row]) * 0.4));
        };
        // V038 : le fond reçoit tous les appuis (aucun appui ne traverse vers les cases : pas de navigation vers la pièce) et choisit l'équipement
        // le plus proche du doigt dans sa zone ; un nouvel appui sur l'équipement déjà sélectionné passe à un voisin presque aussi proche.
        pad.addEventListener('click', function (ev) {
          var r = svg.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
          // V040 : alignement sur les autres équipements (celui qu'on déplace est exclu)
          var refs = { xs: [], ys: [] };
          nodes.forEach(function (n) { if (!(cfg.moving && n.id === cfg.selected)) { refs.xs.push(n.x); refs.ys.push(n.y); } });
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
            if (dr || dc) {        // flèches : décale l'équipement d'une case
              ev.preventDefault();
              var r = N.nudge(cfg.layerId, n.id, dc * STEPS, dr * STEPS);
              if (!r.ok) { cfg.fail(r.error); }
            }
          });
          hits.appendChild(h);
        });
        svg.appendChild(hits);
      } else if (cfg.inspect) {
        var minCell = Math.min.apply(null, m.w.concat(m.h));
        addInfoHits(svg, cfg, nodes, pos, Math.min(20, Math.max(12, minCell * 0.35)));
      }
    }
    render();
    if (wrap._netRo) { wrap._netRo.disconnect(); wrap._netRo = null; }
    if (window.ResizeObserver) {      // la grille change de taille (écran, ajustement du plan) : le dessin suit
      wrap._netRo = new window.ResizeObserver(render);
      wrap._netRo.observe(grid);
    }
  }

  // V039 / V042 : couche technique active dans le plan d'une pièce (lecture seule). Le dessin est le même que sur le plan du logement, à une autre échelle :
  // la pièce occupe un rectangle du plan (`w × h` cases) qui est étiré sur toute la pièce. Un équipement sur le mur de la pièce est visible des deux côtés.
  // Un lien vers un équipement hors de la pièce est tronqué au bord de la pièce. V044 : seuls les équipements captent l'appui (infos) : les meubles restent cliquables.
  function attachRoom(wrap, body, roomId, layerId, cfg) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var F = R.features.furniture, N = R.features.network;
    var cell = F.layout(F.ROOT).cells.filter(function (c) { return c.id === roomId && c.zone === 'body'; })[0];
    if (!cell) { return; }       // pièce non placée dans le plan du logement
    var svg = s('svg', { 'class': 'net-layer net-layer--room', 'aria-hidden': 'true', focusable: 'false' });
    svg.setAttribute('data-active', 'false');
    if (cfg && cfg.inspect) { svg.removeAttribute('aria-hidden'); }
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

      var x0 = cell.col * STEPS, y0 = cell.row * STEPS, sw = cell.w * STEPS, sh = cell.h * STEPS;
      function toRoom(n) { return { x: (n.x - x0) / sw * m.W, y: (n.y - y0) / sh * m.H }; }
      function inRoom(n) { return n.x >= x0 && n.x <= x0 + sw && n.y >= y0 && n.y <= y0 + sh; }

      var all = N.list(layerId), nodes = all.filter(inRoom);
      if (!nodes.length) { return; }
      var pos = Object.create(null), byId = Object.create(null), networked = R.models.layerNetworks(layerId).length > 0;
      nodes.forEach(function (n) { pos[n.id] = toRoom(n); });
      all.forEach(function (n) { byId[n.id] = n; });

      var lk = s('g', { 'class': 'net-links' });
      N.links(layerId).forEach(function (k) {
        var a = pos[k.from], b = pos[k.to], cls = 'net-link';
        if (!a && !b) { return; }
        if (!a || !b) {          // un seul côté dans la pièce : le lien part vers l'autre équipement et s'arrête au bord de la pièce
          var inside = a || b, other = byId[a ? k.to : k.from];
          if (!other) { return; }
          var t = toRoom(other), dx = t.x - inside.x, dy = t.y - inside.y, f = 1;
          if (dx > 0) { f = Math.min(f, (m.W - inside.x) / dx); } else if (dx < 0) { f = Math.min(f, -inside.x / dx); }
          if (dy > 0) { f = Math.min(f, (m.H - inside.y) / dy); } else if (dy < 0) { f = Math.min(f, -inside.y / dy); }
          var ex = { x: inside.x + dx * f, y: inside.y + dy * f };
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
      if (cfg && cfg.inspect) { addInfoHits(svg, cfg, nodes, pos, 20); }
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
        'Choisissez l\u2019\u00e9quipement dans la liste, puis touchez le plan \u00e0 l\u2019endroit voulu : la position est libre sur le plan, au 1/20 de case près, avec aimantation sur l\u2019alignement exact des autres \u00e9quipements. Les fl\u00e8ches de la fen\u00eatre de modification d\u00e9placent d\u2019un cran (appui prolong\u00e9 : r\u00e9p\u00e8te).',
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
      'D\u00e9placer : touchez ensuite le nouvel emplacement sur le plan (position libre sur le plan, aimant\u00e9e sur l\u2019alignement des autres \u00e9quipements).',
      networked ? 'Relier : touchez ensuite l\u2019\u00e9quipement \u00e0 relier. Les deux doivent avoir un r\u00e9seau en commun (un appareil se relie \u00e0 un point de chaque r\u00e9seau qu\u2019il utilise).'
        : 'Relier : touchez ensuite l\u2019\u00e9quipement \u00e0 relier. Les deux \u00e9quipements doivent \u00eatre sur le m\u00eame circuit.',
      'Supprimer un lien : bouton \u00ab Liens \u00bb (il liste les \u00e9quipements reli\u00e9s), ou en mode \u00ab Relier \u00bb un nouvel appui sur un \u00e9quipement d\u00e9j\u00e0 reli\u00e9 (entour\u00e9 d\u2019un cercle).',
      'Un appui sur le plan, hors \u00e9quipement, ou \u00ab Ok \u00bb referme la s\u00e9lection (le mode de modification reste actif).'
    ];
    helpSel.push('Les fl\u00e8ches d\u00e9placent l\u2019\u00e9quipement d\u2019un cran (au moins 1/20 de case ; il s\u2019arr\u00eate sur l\u2019alignement d\u2019un autre \u00e9quipement ; appui prolong\u00e9 : r\u00e9p\u00e8te). La corbeille, en haut, demande une confirmation avant de supprimer.');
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
    // V042 : corbeille en haut à droite (loin des flèches) ; la suppression demande une confirmation
    var del = button((R.ui.icons && R.ui.icons.has && R.ui.icons.has('delete')) ? R.ui.icons.create('delete', 18) : 'Suppr.', 'danger-outline', function () {
      var nl = N.linksOf(cfg.layerId, node.id).length;
      R.ui.components.dialog.confirm({
        title: 'Supprimer cet \u00e9quipement ?',
        message: nodeText(cfg.layerId, node) + (nl ? (nl === 1 ? ' et son lien seront supprim\u00e9s.' : ' et ses ' + nl + ' liens seront supprim\u00e9s.') : ' sera supprim\u00e9.'),
        confirmLabel: 'Supprimer',
        onConfirm: function () {
          cfg.select(null);
          var r = N.remove(cfg.layerId, node.id);
          return r.ok ? { ok: true } : { ok: false, error: r.error || 'Suppression impossible.' };
        }
      });
    }, { id: 'net-delete', 'aria-label': 'Supprimer l\u2019\u00e9quipement et ses liens', title: 'Supprimer' });
    del.classList.add('net-delete');
    var rows = [row([
      eq,
      linksBtn,
      infoButton(cfg.layerId, helpSel),
      del
    ])];

    if (cfg.moving || cfg.linking) {
      rows.push(row([el('p', { class: 'furn-sel-text opn-grow net-hint', id: 'net-hint' }, [
        cfg.moving ? 'Touchez le nouvel emplacement.' : 'Touchez l\u2019\u00e9quipement \u00e0 relier (ou \u00e0 d\u00e9lier).'
      ])]));
    } else {
      var name = el('input', { type: 'text', id: 'net-name', class: 'net-input opn-grow', maxlength: '60', placeholder: 'Nom (facultatif)', 'aria-label': 'Nom de l\u2019\u00e9quipement' });
      name.value = node.label || '';
      name.addEventListener('change', function () { apply({ label: name.value }); });

      var cur = N.circuitName(cfg.layerId, (node.circuits || [])[0]);
      var cf2 = null;
      if (networked) { /* V035 : réseau imposé par le type : pas de champ Circuit */ }
      else if (multi) {
        cf2 = circuitField(cfg, {
          value: '', placeholder: 'Ajouter un circuit', label: 'Ajouter un circuit \u00e0 cet \u00e9quipement', exclude: (node.circuits || []).map(function (c) { return N.circuitName(cfg.layerId, c); }),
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
      if (node.type === 'tableau') { rows.push(row([boardButton()])); }

      if (multi && (node.circuits || []).length) {
        rows.push(row(node.circuits.map(function (c) {
          var name = N.circuitName(cfg.layerId, c);
          return button(name + ' \u2715', 'secondary', function () {
            settle(cfg, function (force) { return N.removeCircuit(cfg.layerId, node.id, c, force); }, null, 'Retirer le circuit ?', 'Retirer');
          }, { 'aria-label': 'Retirer le circuit ' + name, 'data-circuit': c, 'class': 'button button--secondary net-chip' });
        }), 'net-chips'));
      }
    }

    // V042 : flèche du pavé : un cran dans la direction (ux, uy) ; un appui prolongé répète le mouvement.
    function nudgeBtn(sym, label, ux, uy, pos) {
      function step() {
        if (!cfg.nudge) { return false; }
        var r = cfg.nudge(node.id, ux, uy);
        if (!r.ok) { cfg.fail(r.error); return false; }
        return true;
      }
      var b = button(sym, 'secondary', function (ev) { if (ev && ev.detail === 0) { step(); } },      // clavier : un cran
        { 'aria-label': label, 'class': 'button button--secondary net-nudge net-' + pos });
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
    var pad4 = el('div', { class: 'net-pad4', role: 'group', 'aria-label': 'Ajuster la position' }, [
      nudgeBtn('\u2191', 'D\u00e9caler vers le haut d\u2019un cran', 0, -1, 'up'),
      nudgeBtn('\u2190', 'D\u00e9caler \u00e0 gauche d\u2019un cran', -1, 0, 'left'),
      nudgeBtn('\u2193', 'D\u00e9caler vers le bas d\u2019un cran', 0, 1, 'down'),
      nudgeBtn('\u2192', 'D\u00e9caler \u00e0 droite d\u2019un cran', 1, 0, 'right')
    ]);
    rows.push(el('div', { class: 'net-bottom' }, [
      el('div', { class: 'net-actions' }, [
        row([
          pressed('D\u00e9placer', !!cfg.moving, function () { cfg.setMoving(!cfg.moving); }, { id: 'net-move', 'aria-label': 'D\u00e9placer l\u2019\u00e9quipement : touchez ensuite le nouvel emplacement' }),
          pressed('Relier', !!cfg.linking, function () { cfg.setLinking(!cfg.linking); }, { id: 'net-link', 'aria-label': 'Relier \u00e0 un autre \u00e9quipement' })
        ]),
        row([okBtn('Ok : fermer la fen\u00eatre de modification')])
      ]),
      pad4
    ]));

    attrs['aria-label'] = '\u00c9quipement s\u00e9lectionn\u00e9';
    return el('div', attrs, rows);
  }

  R.ns('ui.views').network = { attach: attach, attachRoom: attachRoom, roomCell: roomCell, panel: panel, infoPanel: infoPanel };
})();
