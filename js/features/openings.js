/*
  js/features/openings.js — Application « Rangement »
  Version : V025
  Horodatage : 2026-11-29 12:00 (heure de Paris)
  Résumé : V025 : move() (déplacer une ouverture), description de la position obtenue dans un report (where).
*/
(function () {
  'use strict';

  var R = window.Rangement;

  function F() { return R.features.furniture; }
  function fail(error) { return { ok: false, error: error }; }
  function now() { return new Date().toISOString(); }

  // Un plan = le logement (identifiant spécial ROOT) ou une pièce.
  function isPlan(id) { return !!id && F().isPlanLike(id) && (F().isRoot(id) || !!R.store.getLocation(id)); }

  function raw(id) {
    if (F().isRoot(id)) { return (R.store.plan() || {}).openings; }
    var l = R.store.getLocation(id);
    return (l && l.geometry && typeof l.geometry === 'object') ? l.geometry.openings : null;
  }

  // Ouvertures du plan `id` (nettoyées).
  function list(id) { return isPlan(id) ? R.models.cleanOpenings(raw(id)) : []; }

  function unitKeys(op) {
    var keys = [];
    var e = op.o === 'h' ? op.row : op.col;
    var a = op.o === 'h' ? op.col : op.row;
    for (var i = 0; i < op.len; i++) { keys.push(op.o + ':' + e + ':' + (a + i)); }
    return keys;
  }

  function overlaps(arr, op, exceptId) {
    var mine = {};
    unitKeys(op).forEach(function (k) { mine[k] = true; });
    return arr.some(function (o) { return o.id !== exceptId && unitKeys(o).some(function (k) { return mine[k]; }); });
  }

  function fits(op, C, L) {
    if (op.o === 'h') { return op.row >= 0 && op.row <= L && op.col >= 0 && op.col + op.len <= C; }
    return op.col >= 0 && op.col <= C && op.row >= 0 && op.row + op.len <= L;
  }

  // Y a-t-il une case de ce côté ('a' : haut / gauche, 'b' : bas / droite) ?
  function sideOk(op, side, C, L) {
    if (op.o === 'h') { return side === 'a' ? op.row >= 1 : op.row <= L - 1; }
    return side === 'a' ? op.col >= 1 : op.col <= C - 1;
  }

  // Côtés disponibles pour l'arc de battant : { a, b }.
  function sides(id, op) {
    var lay = F().layout(id);
    return { a: sideOk(op, 'a', lay.C, lay.L), b: sideOk(op, 'b', lay.C, lay.L) };
  }

  // Vrai si au moins une ouverture sortirait d'une grille de C × L.
  function outside(id, C, L) {
    return list(id).some(function (op) { return !fits(op, C, L); });
  }

  function save(id, arr) {
    var res = R.store.update(function (d) {
      if (F().isRoot(id)) {
        var p = Object.assign({}, d.plan || {});
        if (arr.length) { p.openings = arr; } else { delete p.openings; }
        d.plan = p;
      } else {
        var t = d.locations.filter(function (l) { return l.id === id; })[0];
        var g = Object.assign({}, t.geometry || {});
        if (arr.length) { g.openings = arr; } else { delete g.openings; }
        t.geometry = g;
        t.updatedAt = now();
      }
    });
    return res.ok ? { ok: true } : fail('Enregistrement refusé : ' + (res.errors || []).join(' '));
  }

  function find(id, opId) { return list(id).filter(function (o) { return o.id === opId; })[0] || null; }

  // Ouverture qui couvre l'unité (o, e, i) : trait « e », case « i ».
  function at(id, o, e, i) {
    return list(id).filter(function (op) {
      var oe = o === 'h' ? op.row : op.col;
      var oi = o === 'h' ? op.col : op.row;
      return op.o === o && oe === e && i >= oi && i < oi + op.len;
    })[0] || null;
  }

  // fields : { o, row | col, len?, kind?, swing?, hinge? } — fige d'abord la disposition du plan (la grille ne bouge plus ensuite).
  function create(id, fields) {
    if (!isPlan(id)) { return fail('Les ouvertures se placent dans le plan du logement ou d\u2019une pièce.'); }
    var pinned = F().pin(id);
    if (!pinned.ok) { return pinned; }
    var lay = F().layout(id);
    var op = R.models.cleanOpenings([Object.assign({ id: R.ids.generate('opn'), kind: 'porte', swing: null, hinge: 'start', len: 1 }, fields || {})])[0];
    if (!op) { return fail('Ouverture invalide.'); }
    if (!fits(op, lay.C, lay.L)) { return fail('Cette ouverture sortirait de la grille.'); }
    if (op.swing && !sideOk(op, op.swing, lay.C, lay.L)) { return fail('Il n\u2019y a pas de case de ce côté pour l\u2019arc.'); }
    var arr = list(id);
    if (overlaps(arr, op)) { return fail('Il y a déjà une ouverture à cet endroit.'); }
    arr.push(op);
    var res = save(id, arr);
    return res.ok ? { ok: true, opening: op } : res;
  }

  // patch : { kind?, swing?, hinge?, len? }
  function update(id, opId, patch) {
    var arr = list(id);
    var i = -1;
    arr.forEach(function (o, k) { if (o.id === opId) { i = k; } });
    if (i < 0) { return fail('Cette ouverture n\u2019existe plus.'); }
    var op = Object.assign({}, arr[i]);
    var p = patch || {};
    if (p.kind !== undefined) {
      if (R.models.openingKinds.indexOf(p.kind) < 0) { return fail('Type d\u2019ouverture inconnu.'); }
      op.kind = p.kind;
    }
    if (p.swing !== undefined) { op.swing = (p.swing === 'a' || p.swing === 'b') ? p.swing : null; }
    if (op.kind !== 'porte') { op.swing = null; }
    if (p.hinge !== undefined) { op.hinge = p.hinge === 'end' ? 'end' : 'start'; }
    if (p.len !== undefined) {
      if (typeof p.len !== 'number' || p.len !== Math.floor(p.len) || p.len < 1) { return fail('La longueur est un nombre entier de cases, au moins 1.'); }
      op.len = p.len;
    }
    var lay = F().layout(id);
    if (!fits(op, lay.C, lay.L)) { return fail('Cette ouverture sortirait de la grille.'); }
    if (op.swing && !sideOk(op, op.swing, lay.C, lay.L)) { return fail('Il n\u2019y a pas de case de ce côté pour l\u2019arc.'); }
    if (overlaps(arr, op, opId)) { return fail('Une autre ouverture occupe déjà ces cases.'); }
    arr[i] = op;
    return save(id, arr);
  }

  // Déplace l'ouverture sur le trait (o, e), à partir de la case i (conserve type, longueur, charnière ; l'orientation peut changer).
  // La case de départ est ramenée dans la grille si l'ouverture dépasserait. Le côté de l'arc est inversé s'il n'y a pas de case de son côté.
  function move(id, opId, o, e, i) {
    var arr = list(id);
    var k = -1;
    arr.forEach(function (x, j) { if (x.id === opId) { k = j; } });
    if (k < 0) { return fail('Cette ouverture n\u2019existe plus.'); }
    if (o !== 'h' && o !== 'v') { return fail('Trait inconnu.'); }
    var old = arr[k];
    var lay = F().layout(id);
    var maxE = o === 'h' ? lay.L : lay.C;
    var n = o === 'h' ? lay.C : lay.L;
    if (typeof e !== 'number' || e < 0 || e > maxE || old.len > n) { return fail('Cette ouverture sortirait de la grille.'); }
    var start = clamp(i, 0, n - old.len);
    var op = Object.assign({}, old, { o: o, row: o === 'h' ? e : start, col: o === 'h' ? start : e });
    if (op.swing && !sideOk(op, op.swing, lay.C, lay.L)) {
      var other = op.swing === 'a' ? 'b' : 'a';
      op.swing = sideOk(op, other, lay.C, lay.L) ? other : null;
    }
    if (overlaps(arr, op, opId)) { return fail('Une autre ouverture occupe déjà ces cases.'); }
    if (op.o === old.o && op.row === old.row && op.col === old.col && op.swing === old.swing) { return { ok: true, opening: old, unchanged: true }; }
    arr[k] = op;
    var res = save(id, arr);
    return res.ok ? { ok: true, opening: op } : res;
  }

  function remove(id, opId) {
    var arr = list(id);
    var rest = arr.filter(function (o) { return o.id !== opId; });
    if (rest.length === arr.length) { return fail('Cette ouverture n\u2019existe plus.'); }
    return save(id, rest);
  }

  // Noms des cases de chaque côté de l'ouverture : { a: [noms], b: [noms] } (vide = extérieur ou case libre).
  function describe(id, op) {
    var lay = F().layout(id);
    function cover(col, row) {
      var c = lay.cells.filter(function (x) { return x.zone === 'body' && col >= x.col && col < x.col + x.w && row >= x.row && row < x.row + x.h; })[0];
      var l = c ? R.store.getLocation(c.id) : null;
      return l ? l.name : null;
    }
    var out = { a: [], b: [] };
    for (var i = 0; i < op.len; i++) {
      var along = (op.o === 'h' ? op.col : op.row) + i;
      var na = op.o === 'h' ? cover(along, op.row - 1) : cover(op.col - 1, along);
      var nb = op.o === 'h' ? cover(along, op.row) : cover(op.col, along);
      if (na && out.a.indexOf(na) < 0) { out.a.push(na); }
      if (nb && out.b.indexOf(nb) < 0) { out.b.push(nb); }
    }
    return out;
  }

  // ---------- report logement ↔ pièce (proportionnel le long du côté) ----------

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // Position d'une ouverture dans une grille C × L, en clair : « mur de droite, ligne 2 sur 3 ».
  function where(op, C, L) {
    var h = op.o === 'h';
    var e = h ? op.row : op.col;
    var max = h ? L : C;
    var wall = e === 0 ? (h ? 'mur du haut' : 'mur de gauche') : (e === max ? (h ? 'mur du bas' : 'mur de droite') : 'trait intérieur');
    var a = h ? op.col : op.row;
    var n = h ? C : L;
    var word = h ? 'colonne' : 'ligne';
    var pos = op.len > 1 ? word + 's ' + (a + 1) + ' à ' + (a + op.len) : word + ' ' + (a + 1);
    return wall + ', ' + pos + ' sur ' + n;
  }

  function coverCell(cells, col, row) {
    return cells.filter(function (x) { return x.zone === 'body' && col >= x.col && col < x.col + x.w && row >= x.row && row < x.row + x.h; })[0] || null;
  }

  // Logement → pièces : pour chaque pièce voisine, l'ouverture équivalente dans son plan (côté conservé, position proportionnelle).
  // Renvoie [{ roomId, name, op }]. La pièce du côté du battant reçoit l'arc, l'autre non.
  function targetsDown(op) {
    var cells = F().layout(F().ROOT).cells;
    var h = op.o === 'h';
    var groups = {};
    var order = [];
    for (var i = 0; i < op.len; i++) {
      var along = (h ? op.col : op.row) + i;
      var ca = h ? coverCell(cells, along, op.row - 1) : coverCell(cells, op.col - 1, along);
      var cb = h ? coverCell(cells, along, op.row) : coverCell(cells, op.col, along);
      if (ca && cb && ca.id === cb.id) { continue; }        // mur intérieur d'une même pièce
      [[ca, 'a'], [cb, 'b']].forEach(function (pair) {
        var c = pair[0];
        if (!c) { return; }
        var key = c.id + pair[1];
        if (!groups[key]) { groups[key] = { cell: c, side: pair[1], from: along, to: along }; order.push(key); }
        groups[key].from = Math.min(groups[key].from, along);
        groups[key].to = Math.max(groups[key].to, along);
      });
    }
    return order.map(function (key) {
      var g = groups[key];
      var lr = F().layout(g.cell.id);
      var off = h ? g.cell.col : g.cell.row;
      var size = h ? g.cell.w : g.cell.h;
      var n = h ? lr.C : lr.L;
      var a0 = clamp(Math.round((g.from - off) / size * n), 0, n - 1);
      var a1 = clamp(Math.round((g.to + 1 - off) / size * n), a0 + 1, n);
      var edge = h ? (g.side === 'a' ? lr.L : 0) : (g.side === 'a' ? lr.C : 0);
      var loc = R.store.getLocation(g.cell.id);
      return {
        roomId: g.cell.id, name: loc ? loc.name : '', C: lr.C, L: lr.L,
        op: {
          id: R.ids.generate('opn'), o: op.o, row: h ? edge : a0, col: h ? a0 : edge, len: a1 - a0,
          kind: op.kind, swing: op.swing === g.side ? g.side : null, hinge: op.hinge
        }
      };
    });
  }

  // Pièce → logement : l'ouverture doit être sur un bord de la pièce. Renvoie { op } ou { error }.
  function targetUp(roomId, op) {
    var lr = F().layout(roomId);
    var h = op.o === 'h';
    var e = h ? op.row : op.col;
    var max = h ? lr.L : lr.C;
    if (e !== 0 && e !== max) { return { error: 'Cette ouverture n\u2019est pas sur le bord de la pièce : elle ne peut pas être reportée dans le logement.' }; }
    var cell = F().layout(F().ROOT).cells.filter(function (c) { return c.id === roomId; })[0];
    if (!cell) { return { error: 'Cette pièce n\u2019est pas placée dans le plan du logement.' }; }
    var n = h ? lr.C : lr.L;
    var off = h ? cell.col : cell.row;
    var size = h ? cell.w : cell.h;
    var along = h ? op.col : op.row;
    var a0 = clamp(off + Math.round(along / n * size), off, off + size - 1);
    var a1 = clamp(off + Math.round((along + op.len) / n * size), a0 + 1, off + size);
    var edgeL = h ? (e === 0 ? cell.row : cell.row + cell.h) : (e === 0 ? cell.col : cell.col + cell.w);
    return {
      op: { id: R.ids.generate('opn'), o: op.o, row: h ? edgeL : a0, col: h ? a0 : edgeL, len: a1 - a0, kind: op.kind, swing: op.swing, hinge: op.hinge }
    };
  }

  function replacedCount(id, newOp) {
    return list(id).filter(function (o) { return overlaps([o], newOp); }).length;
  }

  // Ajoute `newOp` au plan `id` en remplaçant les ouvertures qui la chevauchent. Renvoie { ok, replaced }.
  function place(id, newOp) {
    var pinned = F().pin(id);
    if (!pinned.ok) { return pinned; }
    var arr = list(id);
    var kept = arr.filter(function (o) { return !overlaps([o], newOp); });
    var replaced = arr.length - kept.length;
    var lay = F().layout(id);
    if (!fits(newOp, lay.C, lay.L)) { return fail('Le report sortirait de la grille.'); }
    var clean = R.models.cleanOpenings(kept.concat([newOp]));
    var res = save(id, clean);
    return res.ok ? { ok: true, replaced: replaced } : res;
  }

  // Prévisualisation d'un report : { ok, targets: [{ id, name, replaced }], replaced } ou { ok: false, error }.
  function reportPlan(id, opId) {
    var op = find(id, opId);
    if (!op) { return fail('Cette ouverture n\u2019existe plus.'); }
    if (F().isRoot(id)) {
      var down = targetsDown(op);
      if (!down.length) { return fail('Cette ouverture ne touche aucune pièce.'); }
      var tg = down.map(function (t) { return { id: t.roomId, name: t.name, replaced: replacedCount(t.roomId, t.op), where: where(t.op, t.C, t.L) }; });
      return { ok: true, targets: tg, replaced: tg.reduce(function (s, t) { return s + t.replaced; }, 0) };
    }
    var up = targetUp(id, op);
    if (up.error) { return fail(up.error); }
    var r = replacedCount(F().ROOT, up.op);
    var rl = F().layout(F().ROOT);
    return { ok: true, targets: [{ id: F().ROOT, name: 'le logement', replaced: r, where: where(up.op, rl.C, rl.L) }], replaced: r };
  }

  // Reporte l'ouverture `opId` (du logement vers les pièces voisines, ou de la pièce vers le logement).
  function report(id, opId) {
    var op = find(id, opId);
    if (!op) { return fail('Cette ouverture n\u2019existe plus.'); }
    var replaced = 0;
    var targets = 0;
    if (F().isRoot(id)) {
      var down = targetsDown(op);
      if (!down.length) { return fail('Cette ouverture ne touche aucune pièce.'); }
      for (var i = 0; i < down.length; i++) {
        var r = place(down[i].roomId, down[i].op);
        if (!r.ok) { return r; }
        replaced += r.replaced;
        targets += 1;
      }
      return { ok: true, targets: targets, replaced: replaced };
    }
    var up = targetUp(id, op);
    if (up.error) { return fail(up.error); }
    var res = place(F().ROOT, up.op);
    return res.ok ? { ok: true, targets: 1, replaced: res.replaced } : res;
  }

  // Report de toutes les ouvertures reportables du plan. Prévisualisation : { ok, count, skipped, replaced }.
  function reportAllPlan(id) {
    var ops = list(id);
    if (!ops.length) { return fail('Aucune ouverture à reporter.'); }
    var count = 0, skipped = 0, replaced = 0;
    ops.forEach(function (op) {
      var p = reportPlan(id, op.id);
      if (p.ok) { count += 1; replaced += p.replaced; } else { skipped += 1; }
    });
    return count ? { ok: true, count: count, skipped: skipped, replaced: replaced } : fail('Aucune de ces ouvertures ne peut être reportée.');
  }

  function reportAll(id) {
    var ops = list(id);
    var count = 0, skipped = 0, replaced = 0;
    for (var i = 0; i < ops.length; i++) {
      if (!reportPlan(id, ops[i].id).ok) { skipped += 1; continue; }
      var r = report(id, ops[i].id);
      if (!r.ok) { return r; }
      count += 1;
      replaced += r.replaced;
    }
    return count ? { ok: true, count: count, skipped: skipped, replaced: replaced } : fail('Aucune de ces ouvertures ne peut être reportée.');
  }

  R.ns('features').openings = {
    list: list, find: find, at: at, create: create, update: update, move: move, remove: remove,
    outside: outside, sides: sides, describe: describe,
    reportPlan: reportPlan, report: report, reportAllPlan: reportAllPlan, reportAll: reportAll
  };
})();
