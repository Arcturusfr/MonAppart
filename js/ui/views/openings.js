/*
  js/ui/views/openings.js — Application « Rangement »
  Version : V055a
  Horodatage : 2027-01-02 13:44 (heure de Paris)
  Résumé : V055a : correctif — la « Jonction » ne laisse plus de bout de cloison contre les murs perpendiculaires. V055 : nouveau type d’ouverture « Jonction » (cloison supprimée sur tout le côté des cases, sans montants). V051 : plan du logement — pièces claires, cloisons dans l’espacement, murs extérieurs épais, ombre autour du logement, fond extérieur distinct ; libellé court porté à 7 caractères (rail élargi à 96 px). V025c : plan du logement — aucune ouverture n'interrompt le cadre (simple encadrement) ; plan d'une pièce — toutes les ouvertures interrompent le cadre (murs de la pièce), fenêtres centrées sur l'épaisseur du mur.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var NS = 'http://www.w3.org/2000/svg';
  var INSET = 6;          // retrait de l'ouverture à chaque bout d'une case (px) : le mur reste visible aux angles
  var HIT = 30;           // épaisseur de la zone tactile d'un trait (px)
  var CELL_BORDER = 2;    // contour d'une case (px)
  var SHIFT = 3;          // plan de pièce : fenêtres et coulissantes décalées vers l'extérieur de la case pour ne pas toucher un meuble (px)

  function s(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== null && attrs[k] !== undefined) { n.setAttribute(k, String(attrs[k])); } });
    return n;
  }

  function tracks(str) {
    var p = String(str || '').split(/\s+/).filter(Boolean).map(parseFloat);
    return (p.length && p.every(function (v) { return isFinite(v); })) ? p : null;
  }

  // Positions des colonnes et des lignes de la grille, mesurées dans le navigateur (pixels, depuis l'angle haut gauche de la grille).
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

  // Position du trait « e » (0 = bord haut / gauche) et bande à effacer autour de lui.
  function edge(m, o, e, ext) {
    var h = o === 'h';
    var n = h ? m.L : m.C, size = h ? m.H : m.W, gap = h ? m.gy : m.gx, starts = h ? m.y : m.x;
    if (e <= 0) { return { pos: 0, lo: -ext, hi: CELL_BORDER }; }
    if (e >= n) { return { pos: size, lo: size - CELL_BORDER, hi: size + ext }; }
    var pos = starts[e] - gap / 2;
    return { pos: pos, lo: pos - gap / 2 - CELL_BORDER, hi: pos + gap / 2 + CELL_BORDER };
  }

  // Fenêtres et coulissantes.
  // Le cadre du plan n'a pas le même rôle selon le plan :
  //  - plan du logement : simple encadrement, jamais interrompu ; les lignes sont centrées sur le côté de la case concernée (celle qui existe d'un seul côté du trait ; contre le cadre, la case du bord) ;
  //  - plan d'une pièce : le cadre représente les murs de la pièce, il est interrompu ; contre le cadre, les lignes sont centrées sur l'épaisseur du mur (sans toucher un meuble) ;
  //    entre deux cases, elles sont centrées dans l'espace libre.
  // info : { concerned: 'a' | 'b' | null, cut: vrai dans le plan du logement (le contour de la case, qui est un mur, est coupé), pad: marge entre le cadre et la grille, wall: épaisseur du cadre }.
  // Renvoie { c (centre des lignes), gl (demi-écart des lignes), lo, hi (bande à effacer), jlo, jhi (montants) } dans l'axe perpendiculaire au trait.
  function crossGeom(op, m, info) {
    var h = op.o === 'h';
    var e = h ? op.row : op.col;
    var n = h ? m.L : m.C, size = h ? m.H : m.W, gap = h ? m.gy : m.gx, starts = h ? m.y : m.x;
    var pos = e <= 0 ? 0 : (e >= n ? size : starts[e] - gap / 2);
    var exterior = e <= 0 || e >= n;
    var side = exterior ? (e <= 0 ? 'b' : 'a') : info.concerned;
    var gl = info.cut ? 2.5 : 2;
    if (!side) {           // mur partagé entre deux cases (ou aucune) : centré sur l'espace qui les sépare
      var half = gap / 2 + (info.cut ? CELL_BORDER : 0);
      return { c: pos, gl: gl, lo: pos - half, hi: pos + half, jlo: pos - half, jhi: pos + half };
    }
    var out = side === 'b' ? -1 : 1;                                       // sens qui s'éloigne de la case concernée
    var edgeOfCell = side === 'b' ? (e <= 0 ? 0 : pos + gap / 2) : (e >= n ? size : pos - gap / 2);
    if (exterior && !info.cut) {       // plan de pièce, contre le cadre : le mur (cadre) est interrompu, les lignes sont centrées sur son épaisseur
      var w0 = edgeOfCell + out * info.pad, w1 = edgeOfCell + out * (info.pad + info.wall);
      return { c: (w0 + w1) / 2, gl: gl, lo: Math.min(w0, w1), hi: Math.max(w0, w1), jlo: Math.min(w0, w1), jhi: Math.max(w0, w1) };
    }
    var zone = exterior ? info.pad : gap;                                  // espace libre entre la case et le cadre (ou la case voisine)
    var c = info.cut ? edgeOfCell : edgeOfCell + out * zone / 2;
    var inner = edgeOfCell - out * (info.cut ? CELL_BORDER : 0);
    var outer = edgeOfCell + out * zone / 2 * (info.cut ? 1 : 2);
    return { c: c, gl: gl, lo: Math.min(inner, outer), hi: Math.max(inner, outer), jlo: c - gl - 0.5, jhi: c + gl + 0.5 };
  }

  // V051 : plan du logement — bande exacte du mur dessiné par walls.js : hors de la case au bord de l'enveloppe, sinon dans l'espacement.
  function wallBand(op, m, concerned) {
    var h = op.o === 'h';
    var e = h ? op.row : op.col;
    var n = h ? m.L : m.C, size = h ? m.H : m.W, gap = h ? m.gy : m.gx, starts = h ? m.y : m.x;
    var pos = e <= 0 ? 0 : (e >= n ? size : starts[e] - gap / 2);
    var lo = concerned === 'a' ? (e >= n ? size : pos - gap / 2)
      : (concerned === 'b' ? (e <= 0 ? 0 : pos + gap / 2) - gap : pos - gap / 2);
    var hi = lo + gap;
    return { c: (lo + hi) / 2, gl: 2.5, lo: lo - 0.5, hi: hi + 0.5, jlo: lo, jhi: hi };
  }

  function drawOpening(g, op, m, ext, selected, info) {
    var h = op.o === 'h';
    var e = h ? op.row : op.col, i0 = h ? op.col : op.row;
    var X = h ? m.x : m.y, W = h ? m.w : m.h;
    if (i0 + op.len > X.length) { return; }
    var full0 = X[i0], full1 = X[i0 + op.len - 1] + W[i0 + op.len - 1];
    var joined = op.kind === 'jonction';                             // V055 : jusqu'au bord des cases, sans montants
    var inset = joined ? 0 : Math.min(INSET, (full1 - full0) / 4);
    var a0 = full0 + inset, a1 = full1 - inset;
    // V055a : la cloison en croix dépasse de part et d'autre du mur perpendiculaire (4 px dans un espacement plus large) :
    // si les 4 cases autour du bout sont occupées, la jonction va jusqu'à la face de ce mur.
    if (joined && info.cut) {
      var reach = Math.max(0, ((h ? m.gx : m.gy) - 4) / 2);
      var crossed = function (k) {
        return [[e - 1, k - 1], [e - 1, k], [e, k - 1], [e, k]].every(function (c) { return info.taken[h ? c[0] + ':' + c[1] : c[1] + ':' + c[0]]; });
      };
      if (crossed(i0)) { a0 -= reach; }
      if (crossed(i0 + op.len)) { a1 += reach; }
    }
    var windowLike = op.kind === 'fenetre' || op.kind === 'coulissante';
    var ed = edge(m, op.o, e, ext);
    var cg = info.cut ? wallBand(op, m, info.concerned) : windowLike ? crossGeom(op, m, info) : { c: ed.pos, lo: ed.lo, hi: ed.hi, jlo: ed.lo, jhi: ed.hi };
    var yc = cg.c;
    var over = joined && info.cut ? CELL_BORDER : 0;                   // couvre aussi le contour en pointillés d'une zone
    function P(a, c) { return h ? [a, c] : [c, a]; }
    function line(cls, p, q) { return s('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], 'class': cls }); }
    var node = s('g', { 'class': 'opn-open', 'data-op': op.id, 'data-kind': op.kind, 'data-swing': op.swing || '', 'data-len': op.len });
    var rect = h ? { x: a0, y: cg.lo - over, width: a1 - a0, height: cg.hi - cg.lo + 2 * over } : { x: cg.lo - over, y: a0, width: cg.hi - cg.lo + 2 * over, height: a1 - a0 };
    node.appendChild(s('rect', Object.assign({ 'class': 'opn-break' }, rect)));
    if (!joined) {
      node.appendChild(line('opn-jamb', P(a0, cg.jlo), P(a0, cg.jhi)));
      node.appendChild(line('opn-jamb', P(a1, cg.jlo), P(a1, cg.jhi)));
    }
    if (op.kind === 'fenetre') {
      node.appendChild(line('opn-glass', P(a0, yc - cg.gl), P(a1, yc - cg.gl)));
      node.appendChild(line('opn-glass', P(a0, yc + cg.gl), P(a1, yc + cg.gl)));
    } else if (op.kind === 'coulissante') {
      var mid = (a0 + a1) / 2;
      node.appendChild(line('opn-glass', P(a0, yc - cg.gl), P(mid + 3, yc - cg.gl)));
      node.appendChild(line('opn-glass', P(mid - 3, yc + cg.gl), P(a1, yc + cg.gl)));
    } else if (op.swing) {      // arc de battant : vantail ouvert à 90° et quart de cercle
      var w = a1 - a0;
      var dir = op.swing === 'a' ? -1 : 1;
      var ah = op.hinge === 'end' ? a1 : a0, ao = op.hinge === 'end' ? a0 : a1;
      var H = P(ah, yc), tip = P(ah, yc + dir * w), Q = P(ao, yc);
      var cross = (tip[0] - H[0]) * (Q[1] - H[1]) - (tip[1] - H[1]) * (Q[0] - H[0]);
      node.appendChild(line('opn-leaf', H, tip));
      node.appendChild(s('path', { 'class': 'opn-arc', d: 'M ' + tip[0] + ' ' + tip[1] + ' A ' + w + ' ' + w + ' 0 0 ' + (cross > 0 ? 1 : 0) + ' ' + Q[0] + ' ' + Q[1] }));
    }
    if (selected) {
      node.appendChild(s('rect', { 'class': 'opn-sel', x: rect.x - 3, y: rect.y - 3, width: rect.width + 6, height: rect.height + 6, rx: 3 }));
    }
    g.appendChild(node);
  }

  function tapUnit(cfg, o, e, i) {
    var O = R.features.openings;
    if (cfg.moving && cfg.selected) {       // déplacement : le trait touché devient la nouvelle position de l'ouverture sélectionnée
      var mv = O.move(cfg.id, cfg.selected, o, e, i);
      if (!mv.ok) { cfg.fail(mv.error); return; }
      cfg.setMoving(false);
      return;
    }
    var hit = O.at(cfg.id, o, e, i);
    if (hit) { cfg.select(hit.id); return; }
    var res = O.create(cfg.id, o === 'h' ? { o: 'h', row: e, col: i } : { o: 'v', col: e, row: i });
    if (!res.ok) { cfg.fail(res.error); return; }
    cfg.select(res.opening.id);
  }

  // Zones tactiles : un trait par côté de case (mode « Ouvertures » seulement).
  function drawHits(g, m, ext, cfg) {
    var O = R.features.openings;
    function one(o, e, i) {
      var h = o === 'h';
      var ed = edge(m, o, e, ext);
      var X = h ? m.x : m.y, W = h ? m.w : m.h;
      var a0 = X[i] + 4, len = Math.max(W[i] - 8, 14);
      var taken = O.at(cfg.id, o, e, i);
      var lineEl = s('line', {
        'class': 'opn-guide', x1: h ? a0 : ed.pos, y1: h ? ed.pos : a0, x2: h ? a0 + len : ed.pos, y2: h ? ed.pos : a0 + len
      });
      g.appendChild(lineEl);
      var r = s('rect', {
        'class': 'opn-hit' + (taken ? ' is-open' : ''), x: h ? a0 : ed.pos - HIT / 2, y: h ? ed.pos - HIT / 2 : a0,
        width: h ? len : HIT, height: h ? HIT : len, role: 'button', tabindex: '0',
        'data-edge': o + '-' + e + '-' + i,
        'aria-label': (h ? 'Mur horizontal' : 'Mur vertical') + ', ligne ' + ((h ? e : i) + 1) + ', colonne ' + ((h ? i : e) + 1) + (taken ? ' (ouverture)' : '')
      });
      r.addEventListener('click', function () { tapUnit(cfg, o, e, i); });
      r.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapUnit(cfg, o, e, i); } });
      g.appendChild(r);
    }
    var e, i;
    for (e = 0; e <= m.L; e++) { for (i = 0; i < m.C; i++) { one('h', e, i); } }
    for (e = 0; e <= m.C; e++) { for (i = 0; i < m.L; i++) { one('v', e, i); } }
  }

  // Dessine les ouvertures du plan `cfg.id` dans le cadre `body` (un plan : logement ou pièce).
  // cfg : { id, active, selected, select(id), fail(message) }
  function attach(wrap, body, cfg) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var svg = s('svg', { 'class': 'opn-layer', 'aria-hidden': cfg.active ? null : 'true', focusable: 'false' });
    svg.setAttribute('data-active', cfg.active ? 'true' : 'false');
    body.appendChild(svg);
    ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu', 'click'].forEach(function (t) {
      svg.addEventListener(t, function (ev) { if (cfg.active) { ev.stopPropagation(); if (t === 'contextmenu') { ev.preventDefault(); } } });
    });

    function render() {
      if (!svg.isConnected) { return; }
      var m = metrics(grid);
      if (!m) { return; }
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      var gr = grid.getBoundingClientRect(), br = body.getBoundingClientRect();
      var bs = window.getComputedStyle(body);
      svg.setAttribute('width', Math.max(1, m.W));
      svg.setAttribute('height', Math.max(1, m.H));
      svg.style.left = (gr.left - br.left - body.clientLeft) + 'px';
      svg.style.top = (gr.top - br.top - body.clientTop) + 'px';
      var pad = parseFloat(bs.paddingLeft) || 0;
      var wall = parseFloat(bs.borderLeftWidth) || 0;
      var ops = R.features.openings.list(cfg.id);
      var g = s('g', { 'class': 'opn-ops' });
      var lay = R.features.furniture.layout(cfg.id);
      var cut = R.features.furniture.isRoot(cfg.id);      // plan du logement : les cases sont des pièces dont le contour est un mur
      var ext = cut ? pad : pad + wall;      // plan du logement : le cadre n'est jamais interrompu ; plan d'une pièce : le cadre (murs) l'est
      function covered(col, row) {
        return lay.cells.some(function (c) { return c.zone === 'body' && col >= c.col && col < c.col + c.w && row >= c.row && row < c.row + c.h; });
      }
      function concerned(op) {
        var hz = op.o === 'h', a = false, b = false;
        for (var i = 0; i < op.len; i++) {
          var along = (hz ? op.col : op.row) + i;
          if (hz ? covered(along, op.row - 1) : covered(op.col - 1, along)) { a = true; }
          if (hz ? covered(along, op.row) : covered(op.col, along)) { b = true; }
        }
        return (a && !b) ? 'a' : ((b && !a) ? 'b' : null);
      }
      var taken = {};                                                 // unités de grille occupées « ligne:colonne »
      R.features.furniture.layout(cfg.id).cells.forEach(function (c) {
        if (c.zone !== 'body') { return; }
        for (var r = c.row; r < c.row + c.h; r++) { for (var k = c.col; k < c.col + c.w; k++) { taken[r + ':' + k] = true; } }
      });
      ops.forEach(function (op) { drawOpening(g, op, m, ext, cfg.active && cfg.selected === op.id, { cut: cut, taken: taken, concerned: concerned(op), pad: pad, wall: wall }); });
      svg.appendChild(g);
      if (cfg.active) {
        var hits = s('g', { 'class': 'opn-hits' });
        drawHits(hits, m, ext, cfg);
        svg.appendChild(hits);
      }
    }
    render();
    if (wrap._opRo) { wrap._opRo.disconnect(); wrap._opRo = null; }
    if (window.ResizeObserver) {      // la grille change de taille (écran, ajustement du plan) : le dessin suit
      wrap._opRo = new window.ResizeObserver(render);
      wrap._opRo.observe(grid);
    }
  }

  // ---------- panneau de réglage (mode « Ouvertures ») ----------

  function button(label, cls, onclick, attrs) {
    return el('button', Object.assign({ class: 'button' + (cls ? ' button--' + cls : ''), type: 'button', onclick: onclick }, attrs || {}), [label]);
  }

  function pressed(label, on, onclick, attrs) {
    return button(label, 'secondary', onclick, Object.assign({ 'aria-pressed': on ? 'true' : 'false' }, attrs || {}));
  }

  function dirLabel(op, side) {
    if (op.o === 'h') { return side === 'a' ? 'vers le haut' : 'vers le bas'; }
    return side === 'a' ? 'vers la gauche' : 'vers la droite';
  }

  function shortDir(op, side) {
    if (op.o === 'h') { return side === 'a' ? 'haut' : 'bas'; }
    return side === 'a' ? 'gauche' : 'droite';
  }

  function shortHinge(op) {
    if (op.o === 'h') { return op.hinge === 'end' ? 'droite' : 'gauche'; }
    return op.hinge === 'end' ? 'bas' : 'haut';
  }

  function hingeLabel(op) {
    if (op.o === 'h') { return op.hinge === 'end' ? 'à droite' : 'à gauche'; }
    return op.hinge === 'end' ? 'en bas' : 'en haut';
  }

  function quoted(names) { return names.map(function (n) { return '\u00ab ' + n + ' \u00bb'; }).join(', '); }

  function sentence(p) {
    var names = p.targets.map(function (t) {
      return (t.name === 'le logement' ? t.name : '\u00ab ' + t.name + ' \u00bb') + (t.where ? ' (' + t.where + ')' : '');
    }).join(' et ');
    return 'Cette ouverture sera reportée dans ' + names + ' (position et largeur recalculées proportionnellement le long du même côté). ' +
      (p.replaced ? p.replaced + ' ouverture(s) déjà présente(s) à cet endroit seront remplacée(s).' : 'Aucune ouverture existante n\u2019est remplacée.');
  }

  function askReport(cfg, op) {
    var O = R.features.openings;
    var p = O.reportPlan(cfg.id, op.id);
    if (!p.ok) { cfg.fail(p.error); return; }
    R.ui.components.dialog.confirm({
      title: 'Reporter cette ouverture ?', message: sentence(p), confirmLabel: 'Reporter',
      onConfirm: function () { return O.report(cfg.id, op.id); }
    });
  }

  function askReportAll(cfg) {
    var O = R.features.openings;
    var p = O.reportAllPlan(cfg.id);
    if (!p.ok) { cfg.fail(p.error); return; }
    var where = R.features.furniture.isRoot(cfg.id) ? 'dans les pièces voisines' : 'dans le logement';
    R.ui.components.dialog.confirm({
      title: 'Reporter toutes les ouvertures ?',
      message: p.count + ' ouverture(s) seront reportées ' + where + ' (position et largeur recalculées proportionnellement)' +
        (p.skipped ? ' ; ' + p.skipped + ' ne peu(ven)t pas l\u2019être (hors du bord de la pièce, ou sans pièce voisine)' : '') + '. ' +
        (p.replaced ? p.replaced + ' ouverture(s) existante(s) seront remplacée(s).' : 'Aucune ouverture existante n\u2019est remplacée.'),
      confirmLabel: 'Tout reporter',
      onConfirm: function () { return O.reportAll(cfg.id); }
    });
  }

  var TYPES = [
    { value: 'passage', label: 'Passage' },
    { value: 'jonction', label: 'Jonction' },
    { value: 'porte', label: 'Porte' },
    { value: 'fenetre', label: 'Fenêtre' },
    { value: 'coulissante', label: 'Coulissante' }
  ];

  function typeOf(op) { return op.kind === 'porte' ? (op.swing ? 'porte' : 'passage') : op.kind; }

  // cfg : { id, selected, moving, select(id), setMoving(b), fail(message), end() } → panneau fixé en bas de l'écran (compact : 3 rangées au plus).
  function panel(cfg) {
    var O = R.features.openings;
    var isRoot = R.features.furniture.isRoot(cfg.id);
    var ops = O.list(cfg.id);
    var op = cfg.selected ? ops.filter(function (o) { return o.id === cfg.selected; })[0] : null;
    var toWhere = isRoot ? 'Reporter dans les pièces' : 'Reporter dans le logement';
    var done = button('Terminer', '', function () { cfg.end(); }, { id: 'opn-done' });

    if (!op) {
      return el('div', { class: 'furn-sel opn-panel', id: 'opn-panel', role: 'group', 'aria-label': 'Ouvertures' }, [
        el('div', { class: 'opn-row' }, [
          el('p', { class: 'furn-sel-text opn-grow' }, ['Touchez un trait entre deux cases pour créer une ouverture ou choisir celle à modifier.' +
            (ops.length ? ' ' + R.ui.dom.plural(ops.length, 'ouverture', 'ouvertures') + ' dans ce plan.' : '')]),
          ops.length ? button('Tout reporter\u2026', 'secondary', function () { askReportAll(cfg); }, { id: 'opn-report-all' }) : null,
          done
        ])
      ]);
    }

    function apply(patch) {
      var r = O.update(cfg.id, op.id, patch);
      if (!r.ok) { cfg.fail(r.error); }
    }
    var d = O.describe(cfg.id, op);
    var sidesOk = O.sides(cfg.id, op);
    var text;
    if (cfg.moving) { text = 'Touchez le trait où placer l\u2019ouverture.'; }
    else if (d.a.length && d.b.length) { text = d.a.join(', ') + ' \u2194 ' + d.b.join(', '); }
    else if (d.a.length || d.b.length) { text = d.a.concat(d.b).join(', ') + ' \u2194 ext\u00e9rieur'; }
    else { text = 'Ouverture'; }
    var type = typeOf(op);
    var defSide = sidesOk.b ? 'b' : 'a';

    var select = el('select', { id: 'opn-type', class: 'opn-select', 'aria-label': 'Type d\u2019ouverture' }, TYPES.map(function (t) {
      return el('option', { value: t.value }, [t.label]);
    }));
    select.value = type;
    select.addEventListener('change', function () {
      var v = select.value;
      if (v === 'passage') { apply({ kind: 'porte', swing: null }); }
      else if (v === 'porte') { apply({ kind: 'porte', swing: defSide }); }
      else { apply({ kind: v }); }
    });

    var rows = [];
    rows.push(el('div', { class: 'opn-row' }, [
      el('p', { class: 'furn-sel-text opn-grow', id: 'opn-text' }, [text]),
      button('Supprimer', 'danger-outline', function () {
        cfg.select(null);
        var r = O.remove(cfg.id, op.id);
        if (!r.ok) { cfg.fail(r.error); }
      }, { id: 'opn-delete', 'aria-label': 'Supprimer l\u2019ouverture' }),
      done
    ]));
    var kindRow = [select];
    if (type === 'porte') {
      if (sidesOk.a && sidesOk.b) {
        kindRow.push(button('Arc ' + shortDir(op, op.swing), 'secondary', function () { apply({ swing: op.swing === 'a' ? 'b' : 'a' }); }, { id: 'opn-side', 'aria-label': 'Inverser le côté de l\u2019arc (actuellement ' + dirLabel(op, op.swing) + ')' }));
      }
      kindRow.push(button('Charn. ' + shortHinge(op), 'secondary', function () { apply({ hinge: op.hinge === 'end' ? 'start' : 'end' }); }, { id: 'opn-hinge', 'aria-label': 'Changer de côté la charnière (actuellement ' + hingeLabel(op) + ')' }));
    }
    rows.push(el('div', { class: 'opn-row' }, kindRow));
    rows.push(el('div', { class: 'opn-row' }, [
      button('\u2212', 'secondary', function () { apply({ len: op.len - 1 }); }, { id: 'opn-len-minus', 'aria-label': 'Longueur \u2212', disabled: op.len <= 1 ? true : null }),
      el('span', { class: 'opn-len', id: 'opn-len', title: 'Longueur en cases' }, ['Long. ' + op.len]),
      button('+', 'secondary', function () { apply({ len: op.len + 1 }); }, { id: 'opn-len-plus', 'aria-label': 'Longueur +' }),
      pressed('Déplacer', !!cfg.moving, function () { cfg.setMoving(!cfg.moving); }, { id: 'opn-move', 'aria-label': 'Déplacer l\u2019ouverture : touchez ensuite le nouveau trait' }),
      button('Reporter\u2026', 'secondary', function () { askReport(cfg, op); }, { id: 'opn-report', 'aria-label': toWhere, title: toWhere })
    ]));
    return el('div', { class: 'furn-sel opn-panel', id: 'opn-panel', role: 'group', 'aria-label': 'Ouverture sélectionnée' }, rows);
  }

  R.ns('ui.views').openings = { attach: attach, panel: panel };
})();
