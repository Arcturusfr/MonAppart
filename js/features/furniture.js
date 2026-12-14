/*
  js/features/furniture.js — Application « Rangement »
  Version : V031
  Horodatage : 2026-12-14 13:06 (heure de Paris)
  Résumé : V031 : un changement de grille du logement est aussi refusé si des éléments de couche (Électricité…) se retrouveraient hors de la grille ; V024 : même contrôle pour les ouvertures.
*/
(function () {
  'use strict';

  var R = window.Rangement;

  var ROOT = '@plan';                               // « emplacement » virtuel : le logement lui-même (ses cases sont les pièces)
  var RATIOS = [
    { id: 'haut', label: 'Haut', value: 0.7 },
    { id: 'carre', label: 'Carré', value: 1 },
    { id: 'large', label: 'Large', value: 1.5 },
    { id: 'tres-large', label: 'Très large', value: 2.2 }
  ];
  var DEFAULT_RATIO = 1.5;
  var LIMITS = { cols: 6, rows: 8, band: 3 };      // bornes proposées dans les réglages d'un meuble
  var PLAN_LIMITS = { cols: 20, rows: 20, band: 0 }; // bornes proposées pour le plan du logement
  var ABS = { cols: 12, rows: 30, band: 10 };      // bornes acceptées en lecture (une grille agrandie automatiquement reste lisible)
  var PLAN_ABS = { cols: 40, rows: 60, band: 0 };
  var GRID_REFUSED = 'Des emplacements occupent les cases à supprimer : déplacez-les d\u2019abord.';
  var NODES_REFUSED = 'Des \u00e9l\u00e9ments d\u2019\u00e9lectricit\u00e9 ou d\u2019eau se trouvent sur les cases \u00e0 supprimer : d\u00e9placez-les d\u2019abord.';
  var OPENINGS_REFUSED = 'Des ouvertures (portes, passages) se trouvent sur les bords à supprimer : supprimez-les d\u2019abord.';

  function fail(error) { return { ok: false, error: error }; }

  function isRoot(id) { return id === ROOT; }
  // « Plan » : le logement (cases = pièces) ou une pièce (cases = meubles) ; un meuble et ses niveaux inférieurs gardent bandes, proportions et pieds.
  function isPlanLike(id) { return isRoot(id) || (!!R.store.getLocation(id) && R.store.depthOf(id) === 0); }
  function limitsFor(id) { return isPlanLike(id) ? PLAN_LIMITS : LIMITS; }
  function absFor(id) { return isPlanLike(id) ? PLAN_ABS : ABS; }
  function exists(id) { return isRoot(id) || !!R.store.getLocation(id); }
  function parentKey(l) { return l.parentId || ROOT; }

  // Un meuble = emplacement de premier niveau (directement dans une pièce).
  function isFurniture(id) { return !isRoot(id) && !!R.store.getLocation(id) && R.store.depthOf(id) === 1; }

  // Vue graphique proposée : un meuble (toujours) ou tout niveau plus bas qui contient des sous-emplacements.
  function hasGraphic(id) {
    if (isRoot(id) || !R.store.getLocation(id)) { return false; }
    var d = R.store.depthOf(id);
    return d === 1 || (d > 1 && R.store.childLocations(id).length > 0);
  }

  // Pieds : false (sans), 'petits', 'grands' (pieds = moitié de la hauteur totale) ou 'tres-grands' (75 %). L'ancienne valeur booléenne « avec » (true) est lue comme « petits ».
  function feetOf(v) { return (v === 'grands' || v === 'tres-grands') ? v : ((v === 'petits' || v === true) ? 'petits' : false); }

  function geomOf(l) { return (l && l.geometry && typeof l.geometry === 'object') ? l.geometry : {}; }
  function intIn(v, min, max) { return (typeof v === 'number' && v === Math.floor(v) && v >= min && v <= max) ? v : null; }

  // Réglages d'un emplacement dessiné : { ratio, feet (false | 'petits' | 'grands' | 'tres-grands'), cols, rows, top, bottom } (0 = automatique pour cols et rows).
  function get(id) {
    var a = absFor(id);
    var g = isRoot(id) ? (R.store.plan() || {}) : geomOf(R.store.getLocation(id));
    return {
      ratio: (typeof g.ratio === 'number' && g.ratio >= 0.3 && g.ratio <= 4) ? g.ratio : DEFAULT_RATIO,
      feet: isPlanLike(id) ? false : feetOf(g.feet),
      cols: intIn(g.cols, 1, a.cols) || 0,
      rows: intIn(g.rows, 1, a.rows) || 0,
      top: isPlanLike(id) ? 0 : (intIn(g.top, 0, a.band) || 0),
      bottom: isPlanLike(id) ? 0 : (intIn(g.bottom, 0, a.band) || 0)
    };
  }

  function posOf(l) { var g = geomOf(l); return typeof g.pos === 'number' ? g.pos : Infinity; }

  // Sous-emplacements dans l'ordre de remplissage automatique : ancien ordre manuel (V010), sinon alphabétique.
  function ordered(parentId) {
    return R.store.childLocations(isRoot(parentId) ? null : parentId).map(function (l, i) { return { l: l, i: i }; })
      .sort(function (a, b) {
        var pa = posOf(a.l), pb = posOf(b.l);
        return pa === pb ? a.i - b.i : (pa < pb ? -1 : 1);
      }).map(function (x) { return x.l; });
  }

  function ival(v) { return (typeof v === 'number' && v === Math.floor(v) && v >= 0) ? v : null; }

  // Placement enregistré d'un sous-emplacement, ou null s'il n'en a pas encore.
  function explicit(l) {
    var g = geomOf(l);
    var z = (g.zone === 'top' || g.zone === 'body' || g.zone === 'bottom') ? g.zone : null;
    var c = ival(g.col), r = ival(g.row), w = ival(g.w), h = ival(g.h);
    if (!z || c === null || r === null || !w || !h) { return null; }
    return { zone: z, col: c, row: r, w: w, h: h };
  }

  // Grille de `id` : { C colonnes, L lignes du meuble, T lignes au-dessus, B lignes en dessous, cells: [{ id, zone, col, row, w, h }] }.
  // Les sous-emplacements sans place enregistrée prennent la première case libre ; la grille s'agrandit si besoin (rien n'est jamais caché).
  // `override` ({ cols, rows, top, bottom }) : réglages à essayer à la place de ceux enregistrés (les places automatiques sont recalculées).
  // Pour un plan (logement ou pièce) : une seule zone (« body »), les bandes n'existent pas.
  function layout(id, override) {
    var root = isPlanLike(id);
    var kids = ordered(id);
    var n = kids.length;
    var cfg = Object.assign(get(id), override || {});
    if (root) { cfg.top = 0; cfg.bottom = 0; }
    var cells = [];
    var pending = [];
    kids.forEach(function (l) {
      var e = explicit(l);
      if (e && (!root || e.zone === 'body')) { e.id = l.id; cells.push(e); } else { pending.push(l); }
    });
    var C = cfg.cols || (root ? (n <= 4 ? 2 : (n <= 9 ? 3 : 4)) : (n <= 3 ? 1 : (n <= 8 ? 2 : 3)));
    cells.forEach(function (c) { C = Math.max(C, c.col + c.w); });

    var occ = { top: {}, body: {}, bottom: {} };
    function free(z, c, r, w, h) {
      for (var i = r; i < r + h; i++) { for (var j = c; j < c + w; j++) { if (occ[z][i + ',' + j]) { return false; } } }
      return true;
    }
    function mark(z, c, r, w, h) {
      for (var i = r; i < r + h; i++) { for (var j = c; j < c + w; j++) { occ[z][i + ',' + j] = true; } }
    }
    var kept = [];
    cells.forEach(function (c) {      // un placement enregistré qui en chevauche un autre (fichier modifié) est replacé
      if (free(c.zone, c.col, c.row, c.w, c.h)) { mark(c.zone, c.col, c.row, c.w, c.h); kept.push(c); }
      else { pending.push(R.store.getLocation(c.id)); }
    });
    pending.forEach(function (l) {
      var w = Math.min(geomOf(l).span === 2 ? 2 : 1, C);
      for (var r = 0; ; r++) {
        var placed = false;
        for (var c = 0; c + w <= C; c++) {
          if (free('body', c, r, w, 1)) { mark('body', c, r, w, 1); kept.push({ id: l.id, zone: 'body', col: c, row: r, w: w, h: 1 }); placed = true; break; }
        }
        if (placed) { break; }
      }
    });
    function end(z) { return kept.reduce(function (m, c) { return c.zone === z ? Math.max(m, c.row + c.h) : m; }, 0); }
    return { C: C, L: Math.max(1, cfg.rows, end('body')), T: Math.max(cfg.top, end('top')), B: Math.max(cfg.bottom, end('bottom')), cells: kept };
  }

  function rowsOf(p, z) { return z === 'top' ? p.T : (z === 'bottom' ? p.B : p.L); }

  // Contrôle d'une grille : message d'erreur ou null.
  function check(p) {
    var seen = {};
    for (var k = 0; k < p.cells.length; k++) {
      var c = p.cells[k];
      if (c.col < 0 || c.row < 0 || c.w < 1 || c.h < 1 || c.col + c.w > p.C || c.row + c.h > rowsOf(p, c.zone)) {
        return 'Cet emplacement sortirait de la grille.';
      }
      for (var i = c.row; i < c.row + c.h; i++) {
        for (var j = c.col; j < c.col + c.w; j++) {
          var key = c.zone + ':' + i + ',' + j;
          if (seen[key]) { return 'Cette place est déjà occupée par un autre emplacement.'; }
          seen[key] = true;
        }
      }
    }
    return null;
  }

  // Enregistre toute la grille (y compris les places jusque-là automatiques, qui ne bougent plus ensuite).
  function commit(parentId, p) {
    var res = R.store.update(function (d) {
      var byId = {};
      d.locations.forEach(function (l) { byId[l.id] = l; });
      if (isRoot(parentId)) {
        d.plan = Object.assign({}, d.plan || {}, { cols: p.C, rows: p.L });
      } else {
        var t = byId[parentId];
        t.geometry = Object.assign({}, t.geometry || {}, { cols: p.C, rows: p.L, top: p.T, bottom: p.B });
      }
      p.cells.forEach(function (c) {
        var k = byId[c.id];
        var g = Object.assign({}, k.geometry || {}, { zone: c.zone, col: c.col, row: c.row, w: c.w, h: c.h });
        delete g.pos;
        delete g.span;
        k.geometry = g;
        k.updatedAt = new Date().toISOString();
      });
    });
    return res.ok ? { ok: true } : fail('Enregistrement refusé : ' + (res.errors || []).join(' '));
  }

  function edit(cid, fn) {
    var l = R.store.getLocation(cid);
    if (!l) { return fail('Cet emplacement n\u2019existe plus.'); }
    var pk = parentKey(l);
    var p = layout(pk);
    var c = p.cells.filter(function (x) { return x.id === cid; })[0];
    var err = fn(p, c) || check(p);
    return err ? fail(err) : commit(pk, p);
  }

  function zoneAt(p, g) {
    if (g < 0) { return null; }
    if (g < p.T) { return { z: 'top', row: g }; }
    if (g < p.T + p.L) { return { z: 'body', row: g - p.T }; }
    if (g < p.T + p.L + p.B) { return { z: 'bottom', row: g - p.T - p.L }; }
    return null;
  }

  function overlap(a, b) {
    return a.zone === b.zone && a.col < b.col + b.w && b.col < a.col + a.w && a.row < b.row + b.h && b.row < a.row + a.h;
  }

  // Décale un sous-emplacement de `dc` colonnes et `dr` lignes (le passage d'une zone à l'autre se fait ligne par ligne).
  function move(cid, dc, dr) {
    return edit(cid, function (p, c) {
      var start = { top: 0, body: p.T, bottom: p.T + p.L };
      var g = start[c.zone] + c.row + dr;
      var at = zoneAt(p, g);
      var last = zoneAt(p, g + c.h - 1);
      if (!at || c.col + dc < 0 || c.col + dc + c.w > p.C) { return 'Déjà au bord de la grille.'; }
      if (!last || last.z !== at.z) { return 'Cet emplacement chevaucherait deux zones : réduisez sa hauteur ou choisissez une autre place.'; }
      var old = { zone: c.zone, col: c.col, row: c.row };
      c.zone = at.z; c.row = at.row; c.col += dc;
      var hit = p.cells.filter(function (o) { return o !== c && overlap(c, o); });
      if (hit.length === 1) {        // une seule case occupée : les deux emplacements échangent leur place
        hit[0].zone = old.zone; hit[0].col = old.col; hit[0].row = old.row;
        if (check(p)) { return 'Échange impossible : l\u2019autre emplacement ne tient pas à la place libérée.'; }
      }
      return null;
    });
  }

  // Change la taille d'un sous-emplacement, en cases.
  function resize(cid, dw, dh) {
    return edit(cid, function (p, c) {
      c.w += dw; c.h += dh;
      return (c.w < 1 || c.h < 1) ? 'Taille minimale : une case.' : null;
    });
  }

  // patch : { cols?, rows?, top?, bottom? } — refusé si des emplacements occupent les cases supprimées.
  function setGrid(id, patch) {
    if (!exists(id)) { return fail('Cet emplacement n\u2019existe plus.'); }
    var p = layout(id, patch);
    if (patch.cols !== undefined) { p.C = patch.cols; }
    if (patch.rows !== undefined) { p.L = patch.rows; }
    if (patch.top !== undefined && !isPlanLike(id)) { p.T = patch.top; }
    if (patch.bottom !== undefined && !isPlanLike(id)) { p.B = patch.bottom; }
    if (p.C < 1 || p.L < 1 || p.T < 0 || p.B < 0 || p.C > absFor(id).cols || p.L > absFor(id).rows) { return fail('Valeur de grille invalide.'); }
    if (check(p)) { return fail(GRID_REFUSED); }
    if (R.features.openings && R.features.openings.outside(id, p.C, p.L)) { return fail(OPENINGS_REFUSED); }
    if (isRoot(id) && R.features.network && R.features.network.outside(p.C, p.L)) { return fail(NODES_REFUSED); }
    return commit(id, p);
  }

  // Enregistre la disposition actuelle (places automatiques comprises) : plus rien ne bouge ensuite quand on ajoute un emplacement à une place choisie.
  function pin(id) {
    if (!exists(id)) { return fail('Cet emplacement n\u2019existe plus.'); }
    return commit(id, layout(id));
  }

  // patch : { ratio?, feet? } (meubles seulement ; feet : false, 'petits', 'grands' ou 'tres-grands')
  function set(id, patch) {
    if (isRoot(id) || !R.store.getLocation(id)) { return fail('Cet emplacement n\u2019existe plus.'); }
    var clean = {};
    if (patch.ratio !== undefined && typeof patch.ratio === 'number' && patch.ratio >= 0.3 && patch.ratio <= 4) { clean.ratio = patch.ratio; }
    if (patch.feet !== undefined) { clean.feet = feetOf(patch.feet); }
    var res = R.store.update(function (d) {
      var t = d.locations.filter(function (l) { return l.id === id; })[0];
      t.geometry = Object.assign({}, t.geometry || {}, clean);
      t.updatedAt = new Date().toISOString();
    });
    return res.ok ? { ok: true } : fail('Enregistrement refusé : ' + (res.errors || []).join(' '));
  }

  R.ns('features').furniture = {
    ROOT: ROOT, ratios: RATIOS, limits: LIMITS, planLimits: PLAN_LIMITS, limitsFor: limitsFor, isRoot: isRoot, isPlanLike: isPlanLike,
    isFurniture: isFurniture, hasGraphic: hasGraphic, get: get, ordered: ordered, layout: layout,
    set: set, setGrid: setGrid, move: move, resize: resize, pin: pin
  };
})();
