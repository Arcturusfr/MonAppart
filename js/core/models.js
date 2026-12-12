/*
  js/core/models.js — Application « Rangement »
  Version : V024
  Horodatage : 2026-11-28 10:30 (heure de Paris)
  Résumé : V024 : cleanOpenings (ouvertures des plans) ; cleanPlan conserve les ouvertures.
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
  var OPENING_KINDS = ['porte', 'fenetre', 'coulissante'];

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

  // Plan du logement : { cols, rows[, openings] } (entiers positifs) ou null. Tout le reste est ignoré.
  // « openings » n'est présent que s'il y a au moins une ouverture.
  function cleanPlan(plan) {
    if (!plan || typeof plan !== 'object' || Array.isArray(plan)) { return null; }
    function n(v, max) { return (typeof v === 'number' && v === Math.floor(v) && v >= 1 && v <= max) ? v : null; }
    var cols = n(plan.cols, 40), rows = n(plan.rows, 60);
    var ops = cleanOpenings(plan.openings);
    if (!(cols || rows || ops.length)) { return null; }
    var out = { cols: cols || 0, rows: rows || 0 };
    if (ops.length) { out.openings = ops; }
    return out;
  }

  function emptyData() {
    return { schemaVersion: R.config.schemaVersion, appVersion: R.config.version, locations: [], items: [] };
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

    return { ok: errors.length === 0, errors: errors };
  }

  R.models = {
    newLocation: newLocation,
    newItem: newItem,
    emptyData: emptyData,
    cleanPlan: cleanPlan,
    cleanOpenings: cleanOpenings,
    openingKinds: OPENING_KINDS,
    validateData: validateData,
    normalizeText: normalizeText,
    kindLabel: kindLabel,
    levelOf: levelOf,
    rootLabel: rootLabel
  };
})();
