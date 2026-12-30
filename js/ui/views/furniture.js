/*
  js/ui/views/furniture.js — Application « MonAppart »
  Version : V052
  Horodatage : 2026-12-30 20:25 (heure de Paris)
  Résumé : V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V051a : nom agrandi sur le plan du logement pour les pièces d’au moins 3 × 3 cases. V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V046 : tableau modifiable (circuit, intensité, section, disjoncteur général), rappel de défilement, bouton « Tableau ». V045 : circuits en objets avec identifiant (schemaVersion 6), tableau électrique en plein écran (lecture seule), « Ok » de la fenêtre d’infos lisible. V044 : fenêtre d’infos sur les équipements hors mode « Modifier ». V043 : édition dans la pièce, fenêtre d’édition déplaçable. V042a : correctifs de l'alignement — l'espace entre deux cases n'est plus sauté (les cases comptent avec leur espace : repère continu), plus d'aimantation sur les murs et le centre des cases (seul l'alignement exact sur les autres équipements aimante), les flèches s'arrêtent sur l'abscisse / l'ordonnée d'un autre équipement qu'elles croisent (l'alignement est toujours atteignable). V042 : les couches techniques deviennent un dessin libre posé sur le plan (plus de rattachement aux cases) — position `x`, `y` en pas de 1/20 de case (entiers, `schemaVersion` 5, migration de `row`/`col`/`fx`/`fy`), alignement exact, plus de cartouche, plan d'une pièce = même dessin à une autre échelle ; pavé de flèches en croix ; confirmation avant de supprimer un équipement. V041 : positions indépendantes de l'échelle (cause du mauvais report vers les pièces et des alignements impossibles) — `fx`, `fy` = fraction de la case entière, sans marge en pixels ; `schemaVersion` 4 (migration de la plage utile vers la case entière) ; micro-déplacement continu d'une case à l'autre ; aimantation sur les murs, le centre et les tiers de la case. V040a : micro-déplacement — cran fixe d'environ 6 px à l'écran (divisé par le zoom du navigateur), répétition en appui prolongé, plus de limite aux murs (le centre de l'équipement reste seulement dans sa case) ; la fenêtre flottante ne cache plus l'équipement sélectionné (le plan défile à chaque changement de position, pas seulement à la sélection). V040 : position continue des équipements dans leur case (fx, fy ; schemaVersion 3, migration de side), aimantation sur murs / centre / tiers et alignement sur les autres équipements, micro-déplacements (flèches), cartouche seulement quand deux équipements se recouvrent, conversion exacte vers le plan d'une pièce. V039 : couches Électricité / Eau affichées dans le plan d'une pièce (lecture seule) — équipements, liens et noms posés sur la pièce à partir de leur case du logement (mêmes cartouches), liens vers une autre pièce tronqués au bord de la pièce. V038 : couches techniques — grille des cases visible pendant la modification (contours en pointillés, croix au centre), zones tactiles agrandies avec sélection de l'équipement le plus proche du doigt (un nouvel appui sur la sélection passe à l'équipement voisin), appui à vide neutralisé (plus de navigation « logement vers pièce » en mode de modification). V037a : plan en taille réelle (« Agrandir ») — le défilement horizontal du cadre est conservé à chaque redessin (il revenait à gauche) et l'équipement sélectionné est ramené dans la zone visible, hors de la fenêtre flottante. V037 : navigation des couches techniques — fenêtres d'ajout et de modification flottantes (plan non redimensionné, à demi-largeur et à gauche en 2 volets), bouton « Ok » vert qui ferme la fenêtre sans quitter le mode (seul « Modifier » le quitte), bouton « + » pour rouvrir la fenêtre d'ajout, plan défilé juste assez pour ne pas masquer l'équipement sélectionné. V035 : couche Eau — un outil de pose par couche (`netTools`), message d'aide de la couche Eau, hauteur réservée au panneau sans champ Circuit. V033 : le bouton « Modifier l'électricité » ouvre et ferme le mode, reste visible au défilement (barre collante sous l'en-tête figé). V032 : panneau d'édition des équipements compact (hauteur réservée selon l'état), circuit du prochain équipement, prise 2P+T par défaut ; V031 : couche Électricité — calque des éléments sur le plan du logement (network.js), bouton et panneau « Modifier l'électricité » ; V028 : vue graphique filtrée par couche (objets visibles seulement sur « Objets »).
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var plural = R.ui.dom.plural;

  var LEVEL_NAMES = ['Pièce', 'Emplacement', 'Sous-emplacement', 'Sous-sous-emplacement'];
  var ZONE_LABELS = { top: 'Au-dessus du meuble', body: 'Dans le meuble', bottom: 'En dessous du meuble' };
  var MIN_CELL = 28;      // taille minimale d'une case du plan ajusté (px) : en dessous, le cadre défile plutôt que de rétrécir encore
  var FIT_CELL = 48;      // la hauteur de l'écran ne réduit pas les cases en dessous de cette taille (la page défile alors)
  var COMPACT = 60;       // en dessous de cette taille de case (px), les tuiles n'affichent plus que l'essentiel
  var REAL_CELL = 72;     // taille minimale d'une case en « taille réelle » (px)
  var PLAN_COL = 72;      // largeur minimale d'une colonne du plan (px) : au-delà, le plan défile horizontalement dans son cadre
  var ROW_MIN = 64;       // hauteur minimale d'une ligne du meuble (px) : le cadre grandit plutôt que de laisser déborder
  var BAND_ROW = 56;      // hauteur d'une ligne d'une bande (px)
  var editing = false;    // réglages de disposition affichés
  var selected = null;    // emplacement sélectionné (mode ajustement)
  var message = null;     // refus à afficher une fois
  var openMode = false;   // V024 : mode « Ouvertures » (portes, passages) du plan en modification
  var selOpening = null;  // V024 : ouverture sélectionnée
  var moving = false;     // V025 : l'ouverture sélectionnée attend son nouveau trait
  var netMode = false;    // V031 : mode « Modifier » d'une couche technique (Électricité) sur le plan du logement
  var netSel = null;      // V031 : élément sélectionné
  var netInfo = null;     // V044 : équipement dont la fenêtre d'infos est ouverte (hors « Modifier »)
  var netPos = null;      // V043 : position choisie pour la fenêtre flottante (gardée d'une sélection à l'autre)
  var netPalette = true;  // V037 : fenêtre d'ajout ouverte (le mode reste actif quand elle est fermée par « Ok »)
  var netRevealed = null; // V037 : sélection pour laquelle le plan a déjà été défilé
  var netMoving = false;  // V031 : l'élément sélectionné attend son nouvel emplacement
  var netLinking = false; // V031 : l'élément sélectionné attend l'élément à relier
  var netTools = { electricite: { type: 'prise', variant: 'p2t' }, eau: { type: 'piquage', variant: 'froide' } };   // V031 / V035 : type posé par un appui sur le plan, par couche
  var netCircuit = '';    // V032 : circuit du prochain équipement posé ('' = hors circuit)
  var NET_EDIT = { electricite: 'Modifier l\u2019\u00e9lectricit\u00e9', eau: 'Modifier l\u2019eau' };
  var NET_HINT = { electricite: 'Aucun \u00e9quipement : \u00ab Modifier l\u2019\u00e9lectricit\u00e9 \u00bb permet de poser le tableau, les prises, les interrupteurs et les points lumineux, puis de les relier par circuit.', eau: 'Aucun \u00e9quipement : \u00ab Modifier l\u2019eau \u00bb permet de poser l\u2019arriv\u00e9e g\u00e9n\u00e9rale, les vannes, les points d\u2019eau et d\u2019\u00e9vacuation, puis les appareils (lavabo, douche, WC\u2026), et de les relier par r\u00e9seau.' };
  var uid = 0;
  var OPENINGS_HELP = [
    'Touchez un trait entre deux cases (ou le bord du plan) pour y cr\u00e9er une ouverture, ou pour choisir celle \u00e0 modifier.',
    '\u00ab Passage \u00bb : simple coupure du mur ; \u00ab Porte \u00bb : avec un arc de battant, dessin\u00e9 d\u2019un seul c\u00f4t\u00e9 (c\u00f4t\u00e9 et charni\u00e8re au choix).',
    'La longueur se r\u00e8gle en nombre entier de cases. \u00ab Reporter\u2026 \u00bb recopie l\u2019ouverture dans la pi\u00e8ce voisine (ou dans le logement), \u00e0 la demande seulement.',
    'Le bouton \u00ab Ouvertures \u00bb revient \u00e0 la disposition des cases.'
  ];
  var FLAT_ROW = 40;      // hauteur minimale d'une ligne quand le corps d'un meuble à grands pieds est aplati pour tenir à l'écran (px)
  var BOTTOM_EXTRA = 16;  // marge sous le plan (px), identique à --bottom-extra de base.css : la barre des tâches du téléphone masque le bas

  // V028 : couche « Objets » active ; sur « Plan », seule la structure (pièces, meubles, emplacements) est montrée.
  function objectsOn() { return R.layers.active() === 'objets'; }

  // V031 : identifiant de la couche technique active (Électricité, Eau), ou null (Plan, Objets).
  function netLayer() { var a = R.layers.active(); return R.models.layerIds().indexOf(a) >= 0 ? a : null; }

  function resetNet() { netMode = false; netSel = null; netMoving = false; netLinking = false; netPalette = true; netRevealed = null; netInfo = null; }

  // Libellé d'une zone ; dans le plan du logement il n'y a qu'une zone : le plan.
  function zoneLabel(zone, atRoot) { return atRoot ? 'Dans le plan' : ZONE_LABELS[zone]; }

  function levelName(depth) { return LEVEL_NAMES[depth] || ('Niveau ' + (depth + 1)); }

  // ---------- mode d'affichage (mémorisé sur l'appareil) ----------

  // scope 'plan' : choix propre au logement (clé annexe `planview`) ; sinon celui des meubles (clé `view`).
  function viewKey(scope) { return scope === 'plan' ? 'planview' : 'view'; }

  // V018 : la vue graphique (plan) est la vue par défaut ; la liste n'est affichée que si l'utilisateur l'a choisie.
  function mode(scope) { return R.storage.getAux(viewKey(scope)) === 'list' ? 'list' : 'graphic'; }

  function setMode(next, scope) {
    if (next === mode(scope)) { return; }
    editing = false;
    selected = null;
    openMode = false;
    selOpening = null;
    moving = false;
    resetNet();
    R.storage.setAux(viewKey(scope), next);
    R.events.emit('view:changed', {});
  }

  // Bouton-pictogramme de l'en-tête : le nom accessible (aria-label, texte masqué, infobulle) dit l'action.
  function viewButton(cfg) {
    var attrs = {
      class: 'view-btn', type: 'button', id: cfg.id, 'aria-label': cfg.label, title: cfg.title || cfg.label,
      'aria-pressed': cfg.pressed === undefined ? null : (cfg.pressed ? 'true' : 'false'),
      'data-mode': cfg.mode || null, onclick: cfg.onclick
    };
    return el('button', attrs, [R.ui.icons.create(cfg.icon, 22), el('span', { class: 'visually-hidden' }, [cfg.label])]);
  }

  // Liste / Plan en une seule commande : le pictogramme et le nom indiquent la vue vers laquelle on bascule.
  function switcher(scope) {
    var graphic = mode(scope) === 'graphic';
    var target = graphic ? 'list' : 'graphic';
    var label = graphic ? 'Liste' : (scope === 'plan' ? 'Plan' : 'Vue graphique');
    return viewButton({
      id: 'view-toggle', icon: graphic ? 'list' : 'plan', label: label, mode: mode(scope),
      title: graphic ? 'Afficher la liste' : 'Afficher le plan', onclick: function () { setMode(target, scope); }
    });
  }

  // V052 : trois tailles. « En entier » n'existe que pour le logement, couche Plan, hors modification ; ailleurs elle vaut « Ajusté ».
  function fullAllowed(atRoot) { return atRoot && R.layers.active() === 'plan' && !editing; }

  function zoomMode(atRoot) {
    var z = R.storage.getAux('planzoom');
    if (z === 'real') { return 'real'; }
    return z === 'full' && fullAllowed(atRoot) ? 'full' : 'fit';
  }

  var ZOOMS = { full: { label: 'En entier', icon: 'plan-full' }, fit: { label: 'Ajust\u00e9', icon: 'zoom-out' }, real: { label: 'Taille r\u00e9elle', icon: 'zoom-in' } };

  // Bouton « Taille du plan » : ouvre un menu (la taille en cours est cochée).
  function zoomButton(atRoot) {
    var current = zoomMode(atRoot);
    var btn = viewButton({
      id: 'plan-zoom', icon: ZOOMS[current].icon, label: 'Taille du plan : ' + ZOOMS[current].label,
      onclick: function () {
        R.ui.components.contextmenu.open({
          anchor: btn, title: 'Taille du plan', subtitle: 'Affichage', label: 'Taille du plan',
          items: (fullAllowed(atRoot) ? ['full', 'fit', 'real'] : ['fit', 'real']).map(function (id) {
            return {
              label: (id === current ? '\u2713 ' : '') + ZOOMS[id].label, icon: ZOOMS[id].icon,
              run: function () {
                R.storage.setAux('planzoom', id);
                var pane = document.getElementById('pane-detail');
                if (id === 'full' && pane) { pane.scrollTop = 0; }
                R.events.emit('view:changed', {});
              }
            };
          })
        });
      }
    });
    btn.classList.add('has-caret');
    btn.setAttribute('aria-haspopup', 'true');
    return btn;
  }

  // Plan en entier : un nom qui ne tient pas dans la pièce est remplacé par son icône (rien pour l'icône « carré »).
  function fitLabels(body) {
    Array.prototype.forEach.call(body.querySelectorAll('.furn-cell'), function (node) {
      var name = node.querySelector('.furn-name'), ico = node.querySelector('.furn-ico');
      if (!name) { return; }
      var large = node.hasAttribute('data-large');
      node.classList.remove('furn-cell--noname');
      node.classList.toggle('furn-cell--large', large);
      var fits = function () {
        return Math.max(name.scrollWidth, name.offsetWidth) <= node.clientWidth - 4 && name.offsetHeight <= node.clientHeight - 4;
      };
      if (fits()) { return; }
      if (large) { node.classList.remove('furn-cell--large'); if (fits()) { return; } }
      node.classList.add('furn-cell--noname');
      if (ico) {
        var px = Math.max(10, Math.min(28, Math.min(node.clientWidth, node.clientHeight) - 4));
        ico.firstChild.setAttribute('width', px);
        ico.firstChild.setAttribute('height', px);
      }
    });
  }

  // Passe en mode « Modifier le plan » (placer, dimensionner, régler la grille) ou en sort.
  function setEditing(next) {
    editing = !!next;
    selected = null;
    message = null;
    openMode = false;
    selOpening = null;
    moving = false;
    resetNet();
    R.events.emit('view:changed', {});
  }

  function editButton(scope) {
    var label = scope === 'plan' ? 'Modifier le plan' : 'Modifier la disposition';
    return viewButton({
      id: 'plan-edit', icon: 'edit-plan', label: label, pressed: editing,
      title: editing ? 'Terminer les modifications' : label, onclick: function () { setEditing(!editing); }
    });
  }

  // Bouton « Ouvertures » (mode modification d'un plan) : bascule entre la disposition des cases et les portes / passages.
  function openingsButton() {
    return viewButton({
      id: 'plan-openings', icon: 'door', label: 'Ouvertures', pressed: openMode,
      title: openMode ? 'Revenir à la disposition des cases' : 'Placer des portes et des passages',
      onclick: function () { openMode = !openMode; selOpening = null; moving = false; selected = null; message = null; R.events.emit('view:changed', {}); }
    });
  }

  // Bouton « ? » (mode modification) : l'explication s'affiche dans une pop-up.
  function helpButton(scope) {
    var what = scope === 'plan' ? 'le plan' : 'la disposition';
    var btn = viewButton({
      id: 'plan-help', icon: 'help', label: 'Aide : modifier ' + what, onclick: function () {
        R.ui.components.bubble.toggle({
          anchor: btn, title: 'Modifier ' + what, label: 'Aide', level: 'racine',
          lines: openMode ? OPENINGS_HELP : [
            'Touchez une case pour la s\u00e9lectionner, puis d\u00e9placez-la ou changez sa taille avec les deux pav\u00e9s de fl\u00e8ches.',
            'Une case libre (pointill\u00e9s) y place la case s\u00e9lectionn\u00e9e.',
            'Un appui long sur une case ouvre son menu ; \u00ab Grille\u2026 \u00bb r\u00e8gle les colonnes et les lignes.',
            'Le bouton \u00ab Modifier ' + what + ' \u00bb termine les modifications.'
          ]
        });
      }
    });
    return btn;
  }

  // ---------- réglages ----------

  function range(min, max, current) {
    var out = [];
    for (var i = min; i <= max; i++) { out.push({ value: i, label: String(i) }); }
    if (current > max) { out.push({ value: current, label: String(current) }); }
    return out;
  }

  function nearestRatio(r) {
    var best = R.features.furniture.ratios[0];
    R.features.furniture.ratios.forEach(function (o) { if (Math.abs(o.value - r) < Math.abs(best.value - r)) { best = o; } });
    return best.value;
  }

  // Exécute une action sur la grille ; un refus s'affiche, un succès redessine par l'événement `store:changed`.
  function run(redraw, res) {
    if (!res.ok) { message = res.error; redraw(); }
  }

  // Réglages de la grille de `shownId` (boîte de dialogue) : colonnes et lignes ; pour un meuble, aussi proportions, dessus, dessous et pieds.
  function openGrid(shownId) {
    var F = R.features.furniture;
    var lay = F.layout(shownId);
    var g = F.get(shownId);
    var L = F.limitsFor(shownId);
    var planLike = F.isPlanLike(shownId);
    var loc = F.isRoot(shownId) ? null : R.store.getLocation(shownId);
    var fields = [
      { name: 'cols', label: 'Colonnes', type: 'select', options: range(1, L.cols, lay.C), value: lay.C },
      { name: 'rows', label: 'Lignes', type: 'select', options: range(1, L.rows, lay.L), value: lay.L }
    ];
    if (!planLike) {
      fields.push(
        { name: 'ratio', label: 'Proportions', type: 'select', options: F.ratios, value: nearestRatio(g.ratio) },
        { name: 'top', label: 'Dessus', type: 'select', options: range(0, L.band, lay.T), value: lay.T },
        { name: 'bottom', label: 'Dessous', type: 'select', options: range(0, L.band, lay.B), value: lay.B },
        { name: 'feet', label: 'Pieds', type: 'select', options: [{ value: '0', label: 'Sans' }, { value: '1', label: 'Petits' }, { value: '2', label: 'Grands' }, { value: '3', label: 'Très grands' }], value: g.feet === 'tres-grands' ? '3' : (g.feet === 'grands' ? '2' : (g.feet ? '1' : '0')),
          hint: '\u00ab Grands \u00bb : pieds de m\u00eame hauteur que le meuble (moiti\u00e9 de la hauteur totale). \u00ab Tr\u00e8s grands \u00bb : 75 % de la hauteur totale. La bande \u00ab Dessous \u00bb se place entre les pieds.' }
      );
    }
    R.ui.components.dialog.form({
      title: 'Grille de \u00ab ' + (loc ? loc.name : R.models.rootLabel()) + ' \u00bb',
      fields: fields,
      submitLabel: 'Appliquer',
      onSubmit: function (v) {
        var patch = { cols: Number(v.cols), rows: Number(v.rows) };
        if (!planLike) { patch.top = Number(v.top); patch.bottom = Number(v.bottom); }
        var changed = patch.cols !== lay.C || patch.rows !== lay.L || (!planLike && (patch.top !== lay.T || patch.bottom !== lay.B));
        var res = changed ? F.setGrid(shownId, patch) : { ok: true };
        if (res.ok && !planLike) { res = F.set(shownId, { ratio: Number(v.ratio), feet: v.feet === '3' ? 'tres-grands' : (v.feet === '2' ? 'grands' : (v.feet === '1' ? 'petits' : false)) }); }
        return res;
      }
    });
  }

  // Menu contextuel d'une case (appui long) : les commandes de l'élément, « Ouvrir » en tête.
  function openCellMenu(anchor, opener, k) {
    var A = R.ui.views.locationActions;
    var parents = R.store.pathOf(k.id).slice(0, -1).map(function (p) { return p.name; }).join(' \u203a ');
    R.ui.components.contextmenu.open({
      anchor: anchor, focusTo: opener, title: k.name, subtitle: parents || R.models.rootLabel(),
      level: R.models.levelOf(R.store.depthOf(k.id)),
      items: [
        { label: 'Ouvrir', icon: 'open', run: function () { R.ui.router.navigate(k.id); } },
        { label: 'Placer et dimensionner', icon: 'move-cell', run: function () { editing = true; selected = k.id; message = null; R.events.emit('view:changed', {}); } },
        objectsOn() ? { label: 'Ajouter un objet ici', icon: 'add-item', run: function () { R.ui.views.itemActions.openCreate(k.id); } } : null,
        { label: 'Ajouter un emplacement ici', icon: 'add-place', run: function () { A.openCreate(k.id); } },
        { label: 'Modifier', icon: 'edit-text', run: function () { A.openEdit(k.id); } },
        { label: 'D\u00e9placer', icon: 'move-to', run: function () { A.openMove(k.id); } },
        { label: 'Dupliquer', icon: 'duplicate', run: function () { A.openDuplicate(k.id); } },
        { label: 'Supprimer', icon: 'delete', danger: true, run: function () { A.askDelete(k.id); } }
      ].filter(Boolean)
    });
  }

  // Menu contextuel d'une case libre (appui long) : créer un emplacement à cette place, régler la grille.
  function openSlotMenu(anchor, opener, shownId, spot) {
    var F = R.features.furniture;
    var A = R.ui.views.locationActions;
    var atRoot = F.isRoot(shownId);
    var loc = atRoot ? null : R.store.getLocation(shownId);
    var items = atRoot
      ? [{ label: 'Ajouter une pi\u00e8ce ici', icon: 'add-place', run: function () { A.openCreate(null, spot); } }]
      : [
          { label: 'Ajouter un emplacement ici', icon: 'add-place', run: function () { A.openCreate(shownId, spot); } }
        ].concat(objectsOn() ? [{ label: 'Ajouter un objet ici', icon: 'add-item', run: function () { R.ui.views.itemActions.openCreate(shownId); } }] : []);
    items.push({ label: 'R\u00e9gler la grille\u2026', icon: 'grid', run: function () { openGrid(shownId); } });
    R.ui.components.contextmenu.open({
      anchor: anchor, focusTo: opener, title: 'Case libre',
      subtitle: (loc ? loc.name : R.models.rootLabel()) + ' \u2014 colonne ' + (spot.col + 1) + ', ligne ' + (spot.row + 1),
      label: 'Case libre', level: loc ? R.models.levelOf(R.store.depthOf(shownId)) : 'racine', items: items
    });
  }

  // Pavé de quatre flèches (sans libellé visible : le nom accessible est dans aria-label).
  function pad(name, center, keys) {
    var nodes = keys.map(function (k) {
      return el('button', { class: 'furn-pad-btn furn-pad-' + k.dir, type: 'button', 'aria-label': k.label, title: k.label, onclick: k.run }, [k.glyph]);
    });
    nodes.push(el('span', { class: 'furn-pad-mid', 'aria-hidden': 'true' }, [center]));
    return el('div', { class: 'furn-pad', role: 'group', 'aria-label': name }, nodes);
  }

  function selectionPanel(c, lay, redraw, atRoot, shownId) {
    var F = R.features.furniture;
    var loc = R.store.getLocation(c.id);
    function k(dir, glyph, label, fn) { return { dir: dir, glyph: glyph, label: label, run: function () { run(redraw, fn()); } }; }
    return el('div', { class: 'furn-sel', role: 'group', 'aria-label': 'Emplacement sélectionné' }, [
      el('div', { class: 'furn-sel-head' }, [
        el('p', { class: 'furn-sel-text' }, ['\u00ab ' + loc.name + ' \u00bb : ' + zoneLabel(c.zone, atRoot).toLowerCase() + ', colonne ' + (c.col + 1) + ', ligne ' + (c.row + 1) + ', taille ' + c.w + ' \u00d7 ' + c.h + '.']),
        el('div', { class: 'furn-sel-btns' }, [
          el('button', { class: 'button button--secondary', type: 'button', onclick: function () { openGrid(shownId); } }, ['Grille\u2026']),
          el('button', { class: 'button', type: 'button', id: 'plan-done', onclick: function () { endEditing(); } }, ['Terminer'])
        ])
      ]),
      pad('Déplacer', R.ui.icons.create('move-cell', 22), [
        k('up', '\u25B2', 'Décaler vers le haut', function () { return F.move(c.id, 0, -1); }),
        k('left', '\u25C0', 'Décaler à gauche', function () { return F.move(c.id, -1, 0); }),
        k('right', '\u25B6', 'Décaler à droite', function () { return F.move(c.id, 1, 0); }),
        k('down', '\u25BC', 'Décaler vers le bas', function () { return F.move(c.id, 0, 1); })
      ]),
      pad('Taille', R.ui.icons.create('enlarge-cell', 22), [
        k('up', '+', 'Hauteur +', function () { return F.resize(c.id, 0, 1); }),
        k('left', '\u2212', 'Largeur \u2212', function () { return F.resize(c.id, -1, 0); }),
        k('right', '+', 'Largeur +', function () { return F.resize(c.id, 1, 0); }),
        k('down', '\u2212', 'Hauteur \u2212', function () { return F.resize(c.id, 0, -1); })
      ])
    ]);
  }

  function endEditing() { setEditing(false); }

  // ---------- dessin ----------

  function place(node, c) {
    node.style.gridColumn = (c.col + 1) + ' / span ' + c.w;
    node.style.gridRow = (c.row + 1) + ' / span ' + c.h;
  }

  function cell(wrap, furnId, c, depth, redraw) {
    var kidDepth = depth + 1;
    var k = R.store.getLocation(c.id);
    var n = R.store.countIn(k.id);
    var subs = R.store.childLocations(k.id).length;
    var isSel = editing && selected === k.id;
    var netBlock = depth < 0 && !editing && netMode && !!netLayer();      // V038 : mode « Modifier » d'une couche technique sur le plan du logement : une case n'ouvre plus la pièce
    var withObjects = objectsOn();
    var inner = [
      el('span', { class: 'furn-name' + (c.h > 1 ? ' furn-name--wrap' : '') }, [k.name]),
      withObjects ? el('span', { class: 'furn-count' }, [String(n.items), el('span', { class: 'furn-count-word' }, [n.items > 1 ? ' objets' : ' objet'])]) : null,
      c.w * c.h >= 2 ? el('span', { class: 'furn-kind' }, ['Niveau ' + (kidDepth + 1) + ', ' + R.models.kindLabel(k.kind).toLowerCase()]) : null
    ];
    if (depth < 0 && R.ui.icons.forLocation(k) !== 'carre') {      // V052 : icône de remplacement du nom (plan en entier)
      inner.push(el('span', { class: 'furn-ico', 'aria-hidden': 'true' }, [R.ui.icons.create(R.ui.icons.forLocation(k), 24)]));
    }
    var open = el('button', { class: 'furn-open' + (k.labelPos ? ' furn-pos-' + k.labelPos : ''), type: 'button', 'aria-label': depth < 0 ? k.name : null, 'aria-pressed': editing ? (isSel ? 'true' : 'false') : null }, inner);
    var parts = [open];
    if (subs && !editing) {      // indicateur « contient d'autres niveaux » (plus un bouton : toute la case ouvre) ; absent pendant les modifications
      parts.push(el('span', { class: 'furn-more', title: plural(subs, 'sous-emplacement', 'sous-emplacements') + ' (niveau ' + (kidDepth + 2) + ')' },
        [el('span', { class: 'furn-nest', 'aria-hidden': 'true' }), String(subs)]));
    }
    var node = el('div', { class: 'furn-cell' + (k.kind === 'zone' ? ' furn-cell--zone' : '') + (isSel ? ' is-selected' : '') + (depth < 0 && c.w >= 3 && c.h >= 3 ? ' furn-cell--large' : ''), 'data-level': R.models.levelOf(kidDepth), title: withObjects ? k.name + ' \u2014 ' + plural(n.items, 'objet', 'objets') : k.name }, parts);
    R.ui.components.longpress.attach(node, {
      onShort: function () { if (editing) { if (openMode) { return; } selected = k.id; redraw(); } else if (netBlock) { return; } else { R.ui.router.navigate(k.id); } },
      onLong: function () { openCellMenu(node, open, k); }
    });
    if (depth < 0 && c.w >= 3 && c.h >= 3) { node.setAttribute('data-large', ''); }
    place(node, c);
    return node;
  }

  // ---------- plan ajusté à l'écran ----------

  // Calcule la taille d'une case pour que le plan tienne en largeur (et, autant que possible, en hauteur) dans le volet.
  function fit(wrap) {
    if (!wrap.isConnected || !wrap._plan) { return; }
    var body = wrap.querySelector('.furn-body[data-plan]');
    if (!body) { return; }
    var p = wrap._plan;
    var frame = body.parentNode;
    var pane = wrap.closest('.pane');
    placeNetPanel(wrap);
    var nb = wrap.querySelector('.furn-netbar');      // V033 : barre collante du bouton « Modifier l'électricité » : juste sous l'en-tête figé
    if (nb && pane) {
      var hd = pane.querySelector('.detail-sticky');
      nb.style.top = (hd ? (parseFloat(window.getComputedStyle(hd).top) || 0) + hd.offsetHeight : 0) + 'px';
    }
    var availW = frame.clientWidth;
    if (availW <= 0) { return; }
    if (p.real) {         // taille réelle : cases carrées d'au moins REAL_CELL px, le cadre défile si besoin
      var rw0 = 24 + (p.C - 1) * 8, rh0 = 24 + (p.L - 1) * 8;
      var rs = Math.max(REAL_CELL, Math.floor((availW - rw0) / p.C));
      body.style.aspectRatio = 'auto';
      body.style.minHeight = '0';
      body.style.width = (p.C * rs + rw0) + 'px';
      body.style.height = (p.L * rs + rh0) + 'px';
      body.classList.remove('furn-compact');
      body.setAttribute('data-fit', 'real');
      return;
    }
    body.classList.toggle('furn-full', !!p.full);
    var availH = 0, top = 0;
    if (pane) {
      top = frame.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
      availH = pane.clientHeight - top - p.reserve;
    }
    var w0 = 24 + (p.C - 1) * 8;      // cadre + remplissage + espaces entre colonnes
    var h0 = 24 + (p.L - 1) * 8;
    var s = Math.min((availW - w0) / p.C, Math.max((availH - h0) / p.L, FIT_CELL));
    if (p.full) {      // V052 : tout le plan visible, sans plancher de confort
      s = Math.max(8, Math.min((availW - w0) / p.C, (pane ? pane.clientHeight - top - BOTTOM_EXTRA - 8 - h0 : availH - h0) / p.L));
    }
    s = Math.floor(p.full ? s : Math.max(s, MIN_CELL));
    body.style.aspectRatio = 'auto';
    body.style.minHeight = '0';
    body.style.width = (p.C * s + w0) + 'px';
    body.style.height = (p.L * s + h0) + 'px';
    body.classList.toggle('furn-compact', s < COMPACT);
    body.setAttribute('data-fit', 'fit');
    if (p.full) { fitLabels(body); }
    if (!wrap._ro && pane && window.ResizeObserver) {      // la barre d'actions qui se replie déplace le plan : on le recalcule
      wrap._ro = new window.ResizeObserver(function () { fit(wrap); });
      Array.prototype.forEach.call(pane.querySelectorAll('.manage, .detail-sticky'), function (n) { wrap._ro.observe(n); });
    }
  }

  // Grands pieds : « grands » = la hauteur totale (pieds compris) est partagée moitié-moitié, donc pieds = cadre ; « très grands » = pieds à 75 % de la hauteur totale, donc 3 × le cadre.
  // La zone des pieds grandit si la bande « Dessous » est plus haute.
  function fitLegs(wrap) {
    if (!wrap.isConnected) { return; }
    var body = wrap.querySelector('.furn-body');
    var legs = wrap.querySelector('.furn-legs');
    if (!body || !legs) { return; }
    legs.style.minHeight = Math.round(body.getBoundingClientRect().height * (legs.getAttribute('data-feet') === 'tres-grands' ? 3 : 1)) + 'px';
  }

  // Meuble dont les proportions ne sont pas « Haut » : il doit tenir entièrement dans l'écran (bandes et pieds compris). Le corps est aplati si besoin :
  // jamais sous une ligne de ROW_MIN px, sauf avec de grands pieds (tables) où il peut descendre à FLAT_ROW px par ligne.
  function fitFurn(wrap) {
    if (!wrap.isConnected || !wrap._furn) { return; }
    var cfg = wrap._furn;
    var body = wrap.querySelector('.furn-body');
    var pane = wrap.closest('.pane');
    if (!body || !pane || body.hasAttribute('data-plan') || cfg.ratio <= 0.85) { return; }
    var frame = body.parentNode;
    var legs = frame.querySelector('.furn-legs');
    var factor = legs ? (legs.getAttribute('data-feet') === 'tres-grands' ? 3 : 1) : 0;
    var floor = cfg.tall ? cfg.rows * FLAT_ROW + 24 + (cfg.rows - 1) * 8 : cfg.rows * ROW_MIN;
    body.style.height = '';                                   // taille naturelle (proportions, minimum de lignes)
    body.style.minHeight = (cfg.rows * ROW_MIN) + 'px';
    if (legs) { legs.style.minHeight = '0px'; }
    var nat = body.getBoundingClientRect().height;
    if (nat <= 0) { return; }
    var legsNat = legs ? legs.getBoundingClientRect().height : 0;
    var other = frame.getBoundingClientRect().height - nat - legsNat;      // bandes, petits pieds
    var top = frame.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
    var avail = pane.clientHeight - top - cfg.reserve;
    var hb = avail - other;
    if (legs) {
      hb = (avail - other) / (1 + factor);
      if (factor * hb < legsNat) { hb = avail - other - legsNat; }   // la bande « Dessous » est plus haute que les pieds
    }
    hb = Math.max(floor, Math.min(Math.round(nat), Math.floor(hb)));
    body.style.minHeight = floor + 'px';
    body.style.height = hb + 'px';
    var rowH = (hb - 24 - (cfg.rows - 1) * 8) / cfg.rows;
    body.classList.toggle('furn-flat', rowH < 60);
    body.setAttribute('data-furn-fit', '1');
    if (!wrap._ro2 && window.ResizeObserver) {      // l'en-tête figé change de hauteur : on recalcule
      wrap._ro2 = new window.ResizeObserver(function () { fitFurn(wrap); });
      Array.prototype.forEach.call(pane.querySelectorAll('.detail-sticky'), function (n) { wrap._ro2.observe(n); });
    }
    fitLegs(wrap);
  }

  // V037 : fenêtre flottante (position fixe, en bas) : alignée à gauche du volet de détail ; moitié de la largeur en écran déplié (2 volets).
  // V043 : applique la position choisie, en gardant la fenêtre entière à l'écran.
  function applyNetPos(pn) {
    if (!netPos) { return; }
    var x = Math.max(0, Math.min(netPos.x, window.innerWidth - pn.offsetWidth));
    var y = Math.max(0, Math.min(netPos.y, window.innerHeight - pn.offsetHeight - 16));
    pn.style.left = x + 'px'; pn.style.top = y + 'px'; pn.style.bottom = 'auto'; pn.style.right = 'auto';
  }
  // V043 : poignée en haut de la fenêtre (doigt ou souris) ; double appui : retour en bas.
  function dragHandle(pn) {
    if (pn.querySelector('.net-drag')) { return; }
    var h = el('div', { class: 'net-drag', title: 'Déplacer la fenêtre', 'aria-hidden': 'true' }, ['\u2801\u2801\u2801 \u2630 \u2801\u2801\u2801']);
    h.style.cssText = 'touch-action:none;cursor:move;text-align:center;line-height:24px;opacity:.6;user-select:none;-webkit-user-select:none;';
    var from = null;
    h.addEventListener('pointerdown', function (ev) {
      var r = pn.getBoundingClientRect();
      from = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
      h.setPointerCapture(ev.pointerId); ev.preventDefault();
    });
    h.addEventListener('pointermove', function (ev) {
      if (from) { netPos = { x: ev.clientX - from.dx, y: ev.clientY - from.dy }; applyNetPos(pn); }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { h.addEventListener(t, function () { from = null; }); });
    h.addEventListener('dblclick', function () { netPos = null; pn.style.left = pn.style.top = pn.style.bottom = pn.style.right = ''; });
    pn.insertBefore(h, pn.firstChild);
  }

  function placeNetPanel(wrap) {
    var pn = wrap.querySelector('.net-panel');
    var pane = wrap.closest ? wrap.closest('.pane') : null;
    if (!pn || !pane) { return; }
    dragHandle(pn);
    var r = pane.getBoundingClientRect(), cs = window.getComputedStyle(pane);
    var padL = parseFloat(cs.paddingLeft) || 0, padR = parseFloat(cs.paddingRight) || 0;
    var w = r.width - padL - padR;
    if (document.documentElement.getAttribute('data-panes') === '2') { w = Math.floor(w / 2); }
    pn.style.setProperty('--net-left', Math.round(r.left + padL) + 'px');
    pn.style.setProperty('--net-w', Math.max(240, Math.round(w)) + 'px');
    applyNetPos(pn);
    var sp = wrap.querySelector('.furn-net-spacer');
    if (sp) { sp.style.height = (pn.offsetHeight + 72) + 'px'; }      // V040a : plus de marge pour que le plan puisse défiler au-dessus de la fenêtre
  }

  // V037 : à la sélection d'un équipement, le plan défile juste assez pour qu'il reste visible, à bonne distance de la fenêtre.
  function revealNet(wrap) {
    var pn = wrap.querySelector('.net-panel');
    var pane = wrap.closest ? wrap.closest('.pane') : null;
    if (!pn || !pane || !(netSel || netInfo)) { return; }      // V040a : à chaque dessin (sélection, déplacement, micro-déplacement), et plus seulement à la sélection : ne défile que si l'équipement est sous la fenêtre
    var h = wrap.querySelector('.net-hit[data-hit="' + (netSel || netInfo) + '"]');
    if (!h) { return; }
    placeNetPanel(wrap);
    var hr = h.getBoundingClientRect(), pr = pn.getBoundingClientRect();
    if (netPos) { netRevealed = netSel || netInfo; return; }   // V043 : fenêtre déplacée par l'utilisateur : le plan ne défile plus tout seul
    var need = hr.bottom + 40 - pr.top;
    if (need > 0) { pane.scrollTop += need; }
    // V037a : plan en taille réelle (cadre défilant horizontalement) : l'équipement reste dans la zone visible et hors de la fenêtre
    var fr = wrap.querySelector('.furn-frame--plan');
    if (fr && fr.scrollWidth > fr.clientWidth + 1) {
      hr = h.getBoundingClientRect(); pr = pn.getBoundingClientRect();
      var fb = fr.getBoundingClientRect(), dx = 0;
      if (hr.left < fb.left + 24) { dx = hr.left - (fb.left + 24); }
      else if (hr.right > fb.right - 24) { dx = hr.right - (fb.right - 24); }
      else if (hr.bottom + 40 > pr.top && hr.right > pr.left - 24 && hr.left < pr.right + 24) { dx = hr.left - (pr.right + 24); }   // encore sous la fenêtre : pousse le plan à droite de celle-ci
      if (dx) { fr.scrollLeft += dx; }
    }
    netRevealed = netSel || netInfo;
  }

  function schedule(wrap) {
    fit(wrap);
    fitFurn(wrap);
    fitLegs(wrap);
    if (window.requestAnimationFrame) { window.requestAnimationFrame(function () { fit(wrap); fitFurn(wrap); fitLegs(wrap); window.requestAnimationFrame(function () { fit(wrap); fitFurn(wrap); fitLegs(wrap); }); }); }
  }

  function refitAll() {
    Array.prototype.forEach.call(document.querySelectorAll('.furn-view'), function (w) { fit(w); fitFurn(w); fitLegs(w); });
  }
  window.addEventListener('resize', refitAll);
  R.events.on('layout:changed', refitAll);

  function draw(wrap, furnId) {
    var F = R.features.furniture;
    var redraw = function () { draw(wrap, furnId); };
    var pane = wrap.closest ? wrap.closest('.pane') : null;     // le défilement ne doit pas remonter à chaque action
    var scrollTop = pane ? pane.scrollTop : 0;
    var oldFrame = wrap.querySelector('.furn-frame--plan');       // V037a : défilement horizontal du plan en taille réelle, conservé d'un redessin à l'autre
    var scrollLeft = oldFrame && wrap._frameFurn === furnId ? oldFrame.scrollLeft : 0;
    R.ui.dom.clear(wrap);
    wrap.setAttribute('data-editing', editing ? 'true' : 'false');
    var rootMode = F.isRoot(furnId);          // plan du logement : les pièces sont les cases
    var shownId = furnId;       // V017 : on n'ouvre plus de niveau « dessiné dans le parent » : la navigation est réelle
    var atRoot = F.isRoot(shownId);
    var loc = atRoot ? null : R.store.getLocation(shownId);
    var depth = atRoot ? -1 : R.store.depthOf(shownId);
    var level = atRoot ? 'racine' : R.models.levelOf(depth);
    var planLike = atRoot || depth === 0;      // logement ou pièce : dessinés comme un plan
    var lay = F.layout(shownId);
    var g = F.get(shownId);
    var opnOn = editing && openMode && planLike;      // V024 : mode « Ouvertures »
    var sel = (editing && !opnOn) ? lay.cells.filter(function (c) { return c.id === selected; })[0] : null;
    var kidsCount = lay.cells.length;
    var net = netLayer();                                  // V031 : couche technique active
    var room = (net && !atRoot && depth === 0) ? R.ui.views.network.roomCell(shownId) : null;   // V043
    var netEdit = !!(net && (atRoot || room));
    var netOn = !!(netEdit && netMode && !editing);  // V031 : mode « Modifier » de cette couche
    var NET = R.features.network;
    // V032 : hauteur du panneau d'édition (fixé en bas ; V040 : + une rangée de flèches « Ajuster ») : 2 rangées sans sélection, 4 avec, 5 pour un tableau / une boîte de dérivation qui a des circuits
    var netNode = netOn && netSel ? NET.find(net, netSel) : null;
    var netReserve = !netNode ? (R.models.layerNetworks(net).length ? 64 : 112) : (NET.isMulti(net, netNode) && (netNode.circuits || []).length ? 264 : 216) + (netNode && netNode.type === 'tableau' ? 44 : 0);


    var bar = [];
    if (editing && !sel && !opnOn) {
      bar.push(el('button', { class: 'button button--secondary', type: 'button', onclick: function () { openGrid(shownId); } }, ['Grille\u2026']));
      bar.push(el('button', { class: 'button', type: 'button', id: 'plan-done', onclick: function () { endEditing(); } }, ['Terminer']));
    }
    if (netEdit && !editing) {
      // V033 : le bouton ouvre et ferme le mode de modification ; la barre est collante sous l'en-tête figé (sa position est réglée dans fit()).
      wrap.appendChild(el('div', { class: 'furn-netbar' }, [el('button', {
        class: 'button button--secondary', type: 'button', id: 'net-edit', 'aria-pressed': netOn ? 'true' : 'false',
        onclick: function () {
          if (netMode) { resetNet(); } else { resetNet(); netMode = true; }
          message = null;
          R.events.emit('view:changed', {});
        }
      }, [NET_EDIT[net] || 'Modifier'])].concat(netOn && !netPalette ? [el('button', {
        class: 'net-plus-btn', type: 'button', id: 'net-add', 'aria-label': 'Ajouter un \u00e9quipement',
        onclick: function () { netPalette = true; netSel = null; netMoving = false; netLinking = false; R.events.emit('view:changed', {}); }
      }, ['+'])] : []).concat(net === 'electricite' ? [el('button', {
        class: 'button button--secondary net-board-btn', type: 'button', id: 'net-board-bar',
        onclick: function () { R.ui.views.board.open(); }
      }, ['Tableau'])] : [])));
    }
    if (bar.length) { wrap.appendChild(el('div', { class: 'furn-bar' }, bar)); }
    if (net && !atRoot && !netOn) {
      wrap.appendChild(el('p', { class: 'hint furn-net-hint' }, [depth === 0
        ? 'Lecture seule : les \u00e9quipements de cette couche se placent et se modifient sur le plan du logement.'      // V039 : affichés dans le plan d'une pièce
        : 'Les \u00e9quipements de cette couche se placent et s\u2019affichent sur le plan du logement.']));
    }
    if (message) { wrap.appendChild(el('p', { class: 'form-error furn-msg', role: 'status' }, [message])); message = null; }

    var start = { top: 0, body: lay.T, bottom: lay.T + lay.L };
    function zoneGrid(zone, rows) {
      var grid = el('div', { class: 'furn-grid', 'data-zone': zone });
      grid.style.gridTemplateColumns = 'repeat(' + lay.C + ', minmax(0, 1fr))';
      grid.style.gridTemplateRows = zone === 'body' ? 'repeat(' + rows + ', minmax(0, 1fr))' : 'repeat(' + rows + ', ' + BAND_ROW + 'px)';
      var taken = {};
      lay.cells.filter(function (c) { return c.zone === zone; }).forEach(function (c) {
        for (var i = c.row; i < c.row + c.h; i++) { for (var j = c.col; j < c.col + c.w; j++) { taken[i + ',' + j] = true; } }
        grid.appendChild(cell(wrap, furnId, c, depth, redraw));
      });
      for (var r = 0; r < rows; r++) {          // cases libres : toujours dessinées (appui long = menu ; en modification, un appui y place la case sélectionnée)
        for (var c0 = 0; c0 < lay.C; c0++) {
          if (taken[r + ',' + c0]) { continue; }
          (function (row, col) {
            var slot = el('button', {
              class: 'furn-slot', type: 'button', tabindex: editing ? null : '-1', 'aria-label': 'Case libre : colonne ' + (col + 1) + ', ligne ' + (row + 1) + ' (' + zoneLabel(zone, planLike).toLowerCase() + ')'
            });
            var spot = { zone: zone, col: col, row: row };
            slot._spot = spot;
            R.ui.components.longpress.attach(slot, {
              onShort: function (event) {
                if (editing) {
                  if (!sel) { message = 'Sélectionnez d\u2019abord un emplacement à déplacer.'; redraw(); return; }
                  run(redraw, F.move(sel.id, col - sel.col, (start[zone] + row) - (start[sel.zone] + sel.row)));
                } else if (event.detail === 0) {      // activation au clavier : ouvre le menu
                  openSlotMenu(slot, slot, shownId, spot);
                }
              },
              onLong: function () { openSlotMenu(slot, slot, shownId, spot); }
            });
            place(slot, { col: col, row: row, w: 1, h: 1 });
            grid.appendChild(slot);
          })(r, c0);
        }
      }
      return grid;
    }
    function band(zone, rows) {
      return el('div', { class: 'furn-band', 'data-zone': zone }, [el('p', { class: 'furn-band-label' }, [zoneLabel(zone, planLike)]), zoneGrid(zone, rows)]);
    }

    var frame = [];
    if (lay.T) { frame.push(band('top', lay.T)); }
    var body = el('div', { class: 'furn-body', 'data-level': level }, [zoneGrid('body', lay.L)]);
    if (planLike) {       // plan : cases carrées ; ajusté à l'écran par fit(), ou en taille réelle avec défilement du cadre
      body.setAttribute('data-plan', '');
      body.style.aspectRatio = lay.C + ' / ' + lay.L;
      if (zoomMode(atRoot) === 'real') {
        body.style.minWidth = (lay.C * PLAN_COL) + 'px';
        body.style.minHeight = (lay.L * ROW_MIN) + 'px';
      } else if (zoomMode(atRoot) !== 'full') {
        body.style.minHeight = (lay.L * MIN_CELL) + 'px';
      }
    } else {
      body.removeAttribute('data-plan');
      body.style.aspectRatio = String(g.ratio);
      body.style.minHeight = (lay.L * ROW_MIN) + 'px';
    }
    frame.push(body);
    if (g.feet === 'grands' || g.feet === 'tres-grands') {      // grands pieds : la bande « Dessous » entre les deux pieds ; hauteur = 1 × (grands) ou 3 × (très grands) celle du cadre
      frame.push(el('div', { class: 'furn-legs', 'data-level': level, 'data-feet': g.feet }, [
        el('span', { class: 'furn-foot furn-foot--tall' }),
        el('div', { class: 'furn-legs-mid' }, lay.B ? [band('bottom', lay.B)] : []),
        el('span', { class: 'furn-foot furn-foot--tall' })
      ]));
    } else {
      if (g.feet) { frame.push(el('div', { class: 'furn-feet', 'data-level': level }, [el('span', { class: 'furn-foot' }), el('span', { class: 'furn-foot' })])); }
      if (lay.B) { frame.push(band('bottom', lay.B)); }
    }
    var frameNode = el('div', { class: 'furn-frame' + (planLike ? ' furn-frame--plan' : '') }, frame);
    wrap.appendChild(frameNode);
    wrap.setAttribute('data-opn', opnOn ? 'true' : 'false');
    wrap.setAttribute('data-moving', opnOn && moving && selOpening ? 'true' : 'false');
    wrap.setAttribute('data-net', netOn ? 'true' : 'false');
    var opnCfg = {
      id: shownId, active: opnOn, selected: opnOn ? selOpening : null,
      moving: opnOn && moving && !!selOpening,
      select: function (id) { selOpening = id; moving = false; R.events.emit('view:changed', {}); },
      setMoving: function (b) { moving = !!b; R.events.emit('view:changed', {}); },
      fail: function (msg) { message = msg; R.events.emit('view:changed', {}); },
      end: endEditing
    };
    if (wrap._wallRo) { wrap._wallRo.disconnect(); wrap._wallRo = null; }
    if (atRoot) { body.classList.add('furn-body--walls'); R.ui.views.walls.attach(wrap, body, shownId); }      // V051 : murs du plan du logement
    if (planLike) { R.ui.views.openings.attach(wrap, body, opnCfg); }
    var netCfg = netEdit ? {
      room: room, layerId: net, active: netOn, selected: netOn ? netSel : null,
      moving: netOn && netMoving && !!netSel, linking: netOn && netLinking && !!netSel,
      palette: netPalette, done: function () {
        if (netSel) { netSel = null; netMoving = false; netLinking = false; } else { netPalette = false; }
        R.events.emit('view:changed', {});
      },
      tool: netTools[net], get circuit() { return netCircuit; },      // relu à chaque pose : la saisie du circuit ne redessine pas le panneau
      select: function (id) { netSel = id; netMoving = false; netLinking = false; R.events.emit('view:changed', {}); },
      setTool: function (type, variant) { netTools[net] = { type: type, variant: variant }; R.events.emit('view:changed', {}); },
      setMoving: function (b) { netMoving = !!b; if (b) { netLinking = false; } R.events.emit('view:changed', {}); },
      setLinking: function (b) { netLinking = !!b; if (b) { netMoving = false; } R.events.emit('view:changed', {}); },
      setNewCircuit: function (v) { netCircuit = String(v || ''); },
      fail: function (msg) { message = msg; R.events.emit('view:changed', {}); },
      end: function () { resetNet(); R.events.emit('view:changed', {}); }
    } : null;
    if (netCfg) {      // V044 : hors « Modifier », un appui sur un équipement ouvre sa fenêtre d'infos
      netCfg.inspect = !netOn && !editing;
      netCfg.info = netCfg.inspect ? netInfo : null;
      netCfg.showInfo = function (id) { netInfo = id; R.events.emit('view:changed', {}); };
    }
    if (netCfg && !(room && !netOn)) { R.ui.views.network.attach(wrap, body, netCfg); }
    if (room && !netOn) { R.ui.views.network.attachRoom(wrap, body, shownId, net, netCfg); }      // V039 : couche technique dans le plan d'une pièce (lecture seule)
    if (wrap._legsRo) { wrap._legsRo.disconnect(); wrap._legsRo = null; }
    if ((g.feet === 'grands' || g.feet === 'tres-grands') && window.ResizeObserver) {      // le cadre change de taille (écran, volet) : les pieds suivent
      wrap._legsRo = new window.ResizeObserver(function () { fitLegs(wrap); });
      wrap._legsRo.observe(body);
    }
    // Un appui long ailleurs que sur une case : la case libre la plus proche est choisie et son menu s'ouvre.
    R.ui.components.longpress.attach(frameNode, {
      filter: function (event) { return !(event.target.closest && event.target.closest('.furn-cell, .furn-slot')); },
      onShort: function () { /* rien */ },
      onLong: function (event) {
        var best = null, bestD = Infinity;
        Array.prototype.forEach.call(frameNode.querySelectorAll('.furn-slot'), function (sl) {
          var r = sl.getBoundingClientRect();
          var dx = Math.max(r.left - event.clientX, 0, event.clientX - r.right);
          var dy = Math.max(r.top - event.clientY, 0, event.clientY - r.bottom);
          var d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = sl; }
        });
        if (best) { openSlotMenu(best, best, shownId, best._spot); }
      }
    });
    if (sel) { wrap.appendChild(selectionPanel(sel, lay, redraw, planLike, shownId)); }
    if (opnOn) { wrap.appendChild(R.ui.views.openings.panel(opnCfg)); }
    var netPanelEl = netOn ? R.ui.views.network.panel(netCfg) : (netCfg && netCfg.info ? R.ui.views.network.infoPanel(netCfg) : null);      // V044      // V037 : null quand la fenêtre d'ajout est fermée
    if (netPanelEl) { wrap.appendChild(netPanelEl); }
    if (net && atRoot && !netOn && !editing && NET && !NET.list(net).length) {
      wrap.appendChild(el('p', { class: 'hint furn-net-hint' }, [NET_HINT[net] || '']));
    }
    if (!kidsCount && !editing) {
      wrap.appendChild(el('p', { class: 'hint furn-empty-hint' }, [atRoot ? 'Aucune pièce : appui long dans le plan pour en créer une.' : 'Aucun sous-emplacement : appui long dans le plan pour en créer un' + (objectsOn() ? ' ; les objets sont rangés directement ici.' : '.')]));
    }

    var items = (atRoot || !objectsOn()) ? [] : R.store.itemsIn(shownId);
    wrap._plan = planLike ? { C: lay.C, L: lay.L, real: zoomMode(atRoot) === 'real', full: zoomMode(atRoot) === 'full', reserve: (editing ? 230 : 40) + BOTTOM_EXTRA } : null;
    wrap._furn = planLike ? null : { ratio: g.ratio, rows: lay.L, tall: g.feet === 'grands' || g.feet === 'tres-grands', reserve: (editing ? 230 : 40) + BOTTOM_EXTRA };
    if (items.length) {
      wrap.appendChild(el('section', { class: 'section' }, [
        el('h3', { class: 'section-title' }, ['Objets rangés dans \u00ab ' + loc.name + ' \u00bb (niveau ' + (depth + 1) + ') : ' + items.length]),
        R.ui.components.list.create(items.map(function (it) {
          return {
            title: it.name, href: R.ui.router.itemHref(it.id), level: it.quantity === 0 ? 'zero' : 'objet', muted: it.quantity === 0,
            chips: (it.quantity !== 1 ? ['\u00d7 ' + R.features.items.formatQuantity(it.quantity)] : []).concat(it.tags)
          };
        }))
      ]));
    }
    if (netPanelEl) { wrap.appendChild(el('div', { class: 'furn-net-spacer', 'aria-hidden': 'true' })); }     // V037 : laisse le plan défiler au-dessus de la fenêtre flottante
    if (!netSel) { netRevealed = null; }
    if (pane) { pane.scrollTop = scrollTop; }
    wrap._frameFurn = furnId;
    var newFrame = wrap.querySelector('.furn-frame--plan');
    if (newFrame && scrollLeft) { newFrame.scrollLeft = scrollLeft; }
    schedule(wrap);
    if (netPanelEl && (netSel || netInfo) && window.requestAnimationFrame) {
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { revealNet(wrap); }); });
    }
  }

  // Vue graphique du meuble `furnId` (emplacement de premier niveau).
  function create(furnId) {
    uid += 1;
    var wrap = el('div', { class: 'furn-view', id: 'furn-view-' + uid });
    draw(wrap, furnId);
    return wrap;
  }

  // Plan du logement : la même grille, où les cases sont les pièces.
  function createPlan(id) { return create(id || R.features.furniture.ROOT); }

  // Un changement d'écran referme le placement et oublie le niveau inférieur ouvert (ils ne doivent pas suivre d'un meuble ou d'un plan à l'autre).
  R.events.on('route:changed', function () { editing = false; selected = null; message = null; openMode = false; selOpening = null; moving = false; resetNet(); });
  // V031 : changer de couche referme le mode « Modifier » de la couche technique.
  R.events.on('layer:changed', function () { resetNet(); });

  R.ns('ui.views').furniture = { create: create, createPlan: createPlan, switcher: switcher, zoomButton: zoomButton, editButton: editButton, helpButton: helpButton, openingsButton: openingsButton, isOpeningMode: function () { return editing && openMode; }, isNetMode: function () { return netMode && !!netLayer(); }, openGrid: openGrid, isEditing: function () { return editing; }, mode: mode, setMode: setMode };
})();
