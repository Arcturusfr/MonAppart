/*
  js/ui/views/walls.js — Application « MonAppart »
  Version : V051
  Horodatage : 2026-12-30 02:20 (heure de Paris)
  Résumé : V051 : création — calque du plan du logement sous les cases : murs extérieurs, cloisons, silhouette avec ombre.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var NS = 'http://www.w3.org/2000/svg';
  var PARTITION = 4;      // épaisseur d'une cloison (px) ; le mur extérieur occupe tout l'espacement de la grille (8 px)

  function tracks(str) {
    return String(str || '').split(/\s+/).filter(Boolean).map(parseFloat);
  }

  // Positions des colonnes et des lignes mesurées dans le navigateur (px, depuis l'angle haut gauche de la grille).
  function metrics(grid) {
    var cs = window.getComputedStyle(grid);
    var w = tracks(cs.gridTemplateColumns), h = tracks(cs.gridTemplateRows);
    if (!w.length || !h.length || w.concat(h).some(function (v) { return !isFinite(v); })) { return null; }
    var gx = parseFloat(cs.columnGap) || 0, gy = parseFloat(cs.rowGap) || 0;
    var x = [], y = [], a = 0, b = 0;
    w.forEach(function (v) { x.push(a); a += v + gx; });
    h.forEach(function (v) { y.push(b); b += v + gy; });
    return { x: x, w: w, y: y, h: h, gx: gx, gy: gy, W: a - gx, H: b - gy };
  }

  function rect(svg, cls, x, y, width, height) {
    var n = document.createElementNS(NS, 'rect');
    n.setAttribute('class', cls);
    n.setAttribute('x', x);
    n.setAttribute('y', y);
    n.setAttribute('width', width);
    n.setAttribute('height', height);
    svg.appendChild(n);
  }

  // Ordre de dessin : murs (rectangles débordant d'un espacement), intérieur, cloisons.
  // Il ne reste de « mur » visible qu'autour de l'enveloppe, sans double épaisseur aux jonctions.
  function paint(svg, m, cells) {
    var C = m.w.length, L = m.h.length, T = PARTITION;
    var owner = [];
    var r, c;
    for (r = 0; r < L; r++) { owner.push(new Array(C)); }
    var blocks = cells.map(function (cell) {
      for (var i = cell.row; i < cell.row + cell.h; i++) {
        for (var j = cell.col; j < cell.col + cell.w; j++) { if (owner[i]) { owner[i][j] = cell.id; } }
      }
      var x = m.x[cell.col], y = m.y[cell.row];
      var right = cell.col + cell.w - 1, bottom = cell.row + cell.h - 1;
      return { x: x, y: y, w: m.x[right] + m.w[right] - x, h: m.y[bottom] + m.h[bottom] - y };
    });
    function at(row, col) { return (row >= 0 && row < L && col >= 0 && col < C) ? owner[row][col] : undefined; }
    function split(a, b) { return !!a && !!b && a !== b; }

    blocks.forEach(function (b) { rect(svg, 'wall-ext', b.x - m.gx, b.y - m.gy, b.w + 2 * m.gx, b.h + 2 * m.gy); });
    blocks.forEach(function (b) { rect(svg, 'wall-floor', b.x, b.y, b.w, b.h); });

    var partitions = [];
    // Traits verticaux puis horizontaux entre deux cases occupées.
    for (r = 0; r < L; r++) {
      for (c = 1; c < C; c++) {
        if (!at(r, c - 1) || !at(r, c)) { continue; }
        rect(svg, 'wall-floor', m.x[c] - m.gx, m.y[r], m.gx, m.h[r]);
        if (split(at(r, c - 1), at(r, c))) { partitions.push([m.x[c] - m.gx / 2 - T / 2, m.y[r], T, m.h[r]]); }
      }
    }
    for (r = 1; r < L; r++) {
      for (c = 0; c < C; c++) {
        if (!at(r - 1, c) || !at(r, c)) { continue; }
        rect(svg, 'wall-floor', m.x[c], m.y[r] - m.gy, m.w[c], m.gy);
        if (split(at(r - 1, c), at(r, c))) { partitions.push([m.x[c], m.y[r] - m.gy / 2 - T / 2, m.w[c], T]); }
      }
    }
    // Croisements entièrement intérieurs (4 cases occupées) : raccord des cloisons.
    for (r = 1; r < L; r++) {
      for (c = 1; c < C; c++) {
        var nw = at(r - 1, c - 1), ne = at(r - 1, c), sw = at(r, c - 1), se = at(r, c);
        if (!nw || !ne || !sw || !se) { continue; }
        var vx = m.x[c] - m.gx, vy = m.y[r] - m.gy;
        var cx = vx + m.gx / 2 - T / 2, cy = vy + m.gy / 2 - T / 2;
        rect(svg, 'wall-floor', vx, vy, m.gx, m.gy);
        var up = split(nw, ne), down = split(sw, se), left = split(nw, sw), right = split(ne, se);
        if (up || down || left || right) { partitions.push([cx, cy, T, T]); }
        if (up) { partitions.push([cx, vy, T, m.gy / 2]); }
        if (down) { partitions.push([cx, vy + m.gy / 2, T, m.gy / 2]); }
        if (left) { partitions.push([vx, cy, m.gx / 2, T]); }
        if (right) { partitions.push([vx + m.gx / 2, cy, m.gx / 2, T]); }
      }
    }
    partitions.forEach(function (p) { rect(svg, 'wall-part', p[0], p[1], p[2], p[3]); });
  }

  // Dessine les murs du plan `planId` (le logement) dans le cadre `body`, sous la grille.
  function attach(wrap, body, planId) {
    var grid = body.querySelector('.furn-grid[data-zone="body"]');
    if (!grid) { return; }
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wall-layer');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    body.insertBefore(svg, body.firstChild);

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
      var cells = R.features.furniture.layout(planId).cells.filter(function (c) { return c.zone === 'body'; });
      paint(svg, m, cells);
    }
    render();
    if (wrap._wallRo) { wrap._wallRo.disconnect(); wrap._wallRo = null; }
    if (window.ResizeObserver) {
      wrap._wallRo = new window.ResizeObserver(render);
      wrap._wallRo.observe(grid);
    }
  }

  R.ns('ui.views').walls = { attach: attach };
})();
