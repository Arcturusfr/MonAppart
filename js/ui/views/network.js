/*
  js/ui/views/network.js — Application « MonAppart »
  Version : V031
  Horodatage : 2026-12-14 13:06 (heure de Paris)
  Résumé : création — calque SVG des éléments et liens d'une couche technique (Électricité) sur le plan du logement : symboles, éléments superposés regroupés côte à côte le long du mur, repères d'alignement de l'élément sélectionné ; mode « Modifier » et panneau de réglage.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var NS = 'http://www.w3.org/2000/svg';
  var SYM = 9;          // rayon d'un symbole (px)
  var INSET = 13;       // retrait du centre d'un symbole contre un mur (px) : le symbole touche le mur sans le recouvrir
  var HITR = 17;        // rayon de la zone tactile d'un élément (px)
  var STEP = 22;        // écart entre éléments superposés (px) ; MIN_STEP quand la place manque
  var MIN_STEP = 14;
  var EDGE_MAX = 18;    // épaisseur de la zone « mur » d'une case (px) : un appui dedans pose l'élément contre ce mur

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

  // Case touchée et mur le plus proche si le doigt est dans la zone « mur » de la case (sinon null = centre). Les espaces entre cases comptent pour la case la plus proche.
  function spotAt(m, px, py) {
    var col = trackAt(m.x, m.w, m.gx, px), row = trackAt(m.y, m.h, m.gy, py);
    var x0 = m.x[col], w = m.w[col], y0 = m.y[row], h = m.h[row];
    var d = [['w', px - x0], ['e', x0 + w - px], ['n', py - y0], ['s', y0 + h - py]].map(function (a) { return [a[0], Math.max(0, a[1])]; });
    d.sort(function (a, b) { return a[1] - b[1]; });
    var edge = Math.min(EDGE_MAX, Math.min(w, h) * 0.3);
    return { row: row, col: col, side: d[0][1] <= edge ? d[0][0] : null };
  }

  // Centre du symbole du i-ème des `cnt` éléments d'un même emplacement (case + mur) : ils sont répartis côte à côte le long du mur
  // (ou en ligne au centre de la case), pour qu'une prise et un interrupteur posés au même endroit restent visibles tous les deux.
  function place(m, n, i, cnt) {
    var x0 = m.x[n.col], w = m.w[n.col], y0 = m.y[n.row], h = m.h[n.row];
    var cx = x0 + w / 2, cy = y0 + h / 2;
    var along = (n.side === 'e' || n.side === 'w') ? h : w;
    var pitch = cnt > 1 ? Math.min(STEP, Math.max(MIN_STEP, (along - 2 * SYM) / cnt)) : 0;
    var off = (i - (cnt - 1) / 2) * pitch;
    if (n.side === 'n') { return { x: cx + off, y: y0 + INSET }; }
    if (n.side === 's') { return { x: cx + off, y: y0 + h - INSET }; }
    if (n.side === 'w') { return { x: x0 + INSET, y: cy + off }; }
    if (n.side === 'e') { return { x: x0 + w - INSET, y: cy + off }; }
    return { x: cx + off, y: cy };
  }

  // Symbole d'un élément, centré en (0, 0).
  function symbol(n) {
    var g = s('g', { 'class': 'net-symbol' });
    function add(tag, attrs) { g.appendChild(s(tag, attrs)); }
    if (n.type === 'tableau') {
      add('rect', { 'class': 'net-sym-fill', x: -9, y: -9, width: 18, height: 18, rx: 2 });
      add('polyline', { 'class': 'net-sym-white', points: '2,-6 -3,1 1,1 -2,6' });
    } else if (n.type === 'prise' && n.variant === 'cable') {
      add('polygon', { 'class': 'net-sym', points: '0,-10 10,0 0,10 -10,0' });
      add('circle', { 'class': 'net-sym-fill', r: 2.5 });
    } else if (n.type === 'prise') {
      add('circle', { 'class': 'net-sym', r: 8.5 });
      add('line', { 'class': 'net-sym-line', x1: -3, y1: -3.5, x2: -3, y2: 3.5 });
      add('line', { 'class': 'net-sym-line', x1: 3, y1: -3.5, x2: 3, y2: 3.5 });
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
    } else {
      add('circle', { 'class': 'net-sym', r: 7 });
    }
    return g;
  }

  function nodeText(layerId, n) {
    return R.models.nodeLabel(layerId, n.type, n.variant) + (n.label ? ' \u00ab ' + n.label + ' \u00bb' : '');
  }

  // ---------- gestes ----------

  // Appui sur le plan : déplace l'élément sélectionné (mode « Déplacer »), referme la sélection, ou pose un élément du type choisi.
  function tapPad(cfg, spot) {
    var N = R.features.network;
    if (cfg.selected && cfg.moving) {
      var mv = N.move(cfg.layerId, cfg.selected, spot.row, spot.col, spot.side);
      if (!mv.ok) { cfg.fail(mv.error); return; }
      cfg.setMoving(false);
      return;
    }
    if (cfg.selected && cfg.linking) { cfg.setLinking(false); return; }
    if (cfg.selected) { cfg.select(null); return; }       // un appui à vide referme la sélection : pas de pose par erreur
    var res = N.create(cfg.layerId, { type: cfg.tool.type, variant: cfg.tool.variant, row: spot.row, col: spot.col, side: spot.side });
    if (!res.ok) { cfg.fail(res.error); }
  }

  // Appui sur un élément : le relie / délie de l'élément sélectionné (mode « Relier »), sinon le sélectionne.
  function tapNode(cfg, id) {
    var N = R.features.network;
    if (cfg.linking && cfg.selected && id !== cfg.selected) {
      var r = N.toggleLink(cfg.layerId, cfg.selected, id, cfg.circuit);
      if (!r.ok) { cfg.fail(r.error); }
      return;
    }
    cfg.select(id);
  }

  // Dessine les éléments de la couche `cfg.layerId` sur le cadre `body` du plan du logement.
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

    function render() {
      if (!svg.isConnected) { return; }
      var m = metrics(grid);
      if (!m) { return; }
      var N = R.features.network;
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      var gr = grid.getBoundingClientRect(), br = body.getBoundingClientRect();
      svg.setAttribute('width', Math.max(1, m.W));
      svg.setAttribute('height', Math.max(1, m.H));
      svg.style.left = (gr.left - br.left - body.clientLeft) + 'px';
      svg.style.top = (gr.top - br.top - body.clientTop) + 'px';

      var typeIdx = {};
      R.models.nodeTypes(cfg.layerId).forEach(function (t, i) { typeIdx[t.id] = i; });
      var nodes = N.list(cfg.layerId).filter(function (n) { return n.row < m.L && n.col < m.C; });

      // Éléments au même endroit (case + mur) : répartis côte à côte, regroupés dans un cartouche.
      var groups = Object.create(null), keys = [], pos = Object.create(null);
      nodes.forEach(function (n) {
        var k = n.row + '|' + n.col + '|' + (n.side || 'c');
        if (!groups[k]) { groups[k] = []; keys.push(k); }
        groups[k].push(n);
      });
      var pills = s('g', { 'class': 'net-groups' });
      keys.forEach(function (k) {
        var arr = groups[k].sort(function (a, b) { return ((typeIdx[a.type] || 0) - (typeIdx[b.type] || 0)) || (a.id < b.id ? -1 : 1); });
        arr.forEach(function (n, i) { pos[n.id] = place(m, n, i, arr.length); });
        if (arr.length > 1) {
          var p0 = pos[arr[0].id], p1 = pos[arr[arr.length - 1].id], pad = SYM + 3;
          pills.appendChild(s('rect', {
            'class': 'net-group', x: Math.min(p0.x, p1.x) - pad, y: Math.min(p0.y, p1.y) - pad,
            width: Math.abs(p1.x - p0.x) + 2 * pad, height: Math.abs(p1.y - p0.y) + 2 * pad, rx: pad
          }));
        }
      });

      var sel = cfg.active && cfg.selected ? pos[cfg.selected] : null;
      if (sel) {        // repères d'alignement : ce qui est sur la même verticale ou la même horizontale que l'élément sélectionné saute aux yeux
        svg.appendChild(s('line', { 'class': 'net-guide', x1: sel.x, y1: 0, x2: sel.x, y2: m.H }));
        svg.appendChild(s('line', { 'class': 'net-guide', x1: 0, y1: sel.y, x2: m.W, y2: sel.y }));
      }
      svg.appendChild(pills);

      var lk = s('g', { 'class': 'net-links' });
      N.links(cfg.layerId).forEach(function (k) {
        var a = pos[k.from], b = pos[k.to];
        if (!a || !b) { return; }
        var on = cfg.active && (cfg.selected === k.from || cfg.selected === k.to);
        lk.appendChild(s('line', { 'class': 'net-link' + (on ? ' is-sel' : ''), x1: a.x, y1: a.y, x2: b.x, y2: b.y, 'data-link': k.id }));
        if (on && k.circuit) {
          var t = s('text', { 'class': 'net-link-label', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 4 });
          t.textContent = k.circuit;
          lk.appendChild(t);
        }
      });
      svg.appendChild(lk);

      var ng = s('g', { 'class': 'net-nodes' });
      nodes.forEach(function (n) {
        var p = pos[n.id];
        var isSel = cfg.active && cfg.selected === n.id;
        var g = s('g', {
          'class': 'net-node' + (isSel ? ' is-sel' : ''), transform: 'translate(' + p.x + ',' + p.y + ')',
          'data-node': n.id, 'data-type': n.type, 'data-variant': n.variant || ''
        });
        var title = s('title', {});
        title.textContent = nodeText(cfg.layerId, n) + ' \u2014 ' + N.describe(n);
        g.appendChild(title);
        g.appendChild(symbol(n));
        if (isSel) {
          g.appendChild(s('circle', { 'class': 'net-sel', r: SYM + 5 }));
          if (n.label) {
            var tx = s('text', { 'class': 'net-name', x: 0, y: SYM + 17 });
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
        function spotOf(ev) {
          var r = svg.getBoundingClientRect();
          return spotAt(m, ev.clientX - r.left, ev.clientY - r.top);
        }
        pad.addEventListener('click', function (ev) { tapPad(cfg, spotOf(ev)); });
        hits.appendChild(pad);
        nodes.forEach(function (n) {
          var p = pos[n.id];
          var h = s('circle', {
            'class': 'net-hit', cx: p.x, cy: p.y, r: HITR, role: 'button', tabindex: '0', 'data-hit': n.id,
            'aria-label': nodeText(cfg.layerId, n) + ', ' + N.describe(n)
          });
          h.addEventListener('click', function (ev) { if (cfg.moving) { tapPad(cfg, spotOf(ev)); } else { tapNode(cfg, n.id); } });
          h.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tapNode(cfg, n.id); return; }
            var dr = ev.key === 'ArrowUp' ? -1 : (ev.key === 'ArrowDown' ? 1 : 0);
            var dc = ev.key === 'ArrowLeft' ? -1 : (ev.key === 'ArrowRight' ? 1 : 0);
            if (dr || dc) {        // flèches : décale l'élément d'une case (même mur)
              ev.preventDefault();
              var r = N.move(cfg.layerId, n.id, n.row + dr, n.col + dc, n.side);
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

  // ---------- panneau de réglage (mode « Modifier ») ----------

  function button(label, cls, onclick, attrs) {
    return el('button', Object.assign({ class: 'button' + (cls ? ' button--' + cls : ''), type: 'button', onclick: onclick }, attrs || {}), [label]);
  }

  function pressed(label, on, onclick, attrs) {
    return button(label, 'secondary', onclick, Object.assign({ 'aria-pressed': on ? 'true' : 'false' }, attrs || {}));
  }

  function row(children) { return el('div', { class: 'opn-row' }, children.filter(Boolean)); }

  function text(str, id) { return el('p', { class: 'furn-sel-text opn-grow', id: id || null }, [str]); }

  // cfg : { layerId, selected, moving, linking, tool: { type, variant }, circuit, select(id), setTool(type, variant), setMoving(b), setLinking(b), setCircuit(v), fail(message), end() }
  function panel(cfg) {
    var N = R.features.network;
    var plural = R.ui.dom.plural;
    var types = R.models.nodeTypes(cfg.layerId);
    var done = button('Terminer', '', function () { cfg.end(); }, { id: 'net-done' });
    var node = cfg.selected ? N.find(cfg.layerId, cfg.selected) : null;
    function def(id) { return types.filter(function (t) { return t.id === id; })[0] || null; }
    var attrs = { class: 'furn-sel opn-panel net-panel', id: 'net-panel', role: 'group' };

    if (!node) {
      var tool = def(cfg.tool.type) || types[0];
      var count = N.list(cfg.layerId).length;
      var rows = [row([
        text('Touchez le plan pour poser : ' + R.models.nodeLabel(cfg.layerId, tool.id, cfg.tool.variant).toLowerCase() +
          ' (contre un mur, ou au centre d\u2019une case). Touchez un \u00e9l\u00e9ment pour le modifier.' +
          (count ? ' ' + plural(count, '\u00e9l\u00e9ment', '\u00e9l\u00e9ments') + '.' : '')),
        done
      ])];
      rows.push(row(types.map(function (t) {
        return pressed(t.label, t.id === tool.id, function () {
          cfg.setTool(t.id, R.models.nodeVariant(cfg.layerId, t.id, t.id === tool.id ? cfg.tool.variant : null));
        }, { 'data-type': t.id });
      })));
      if (tool.variants.length) {
        rows.push(row(tool.variants.map(function (v) {
          return pressed(v.label, v.id === cfg.tool.variant, function () { cfg.setTool(tool.id, v.id); }, { 'data-variant': v.id });
        })));
      }
      attrs['aria-label'] = '\u00c9l\u00e9ments \u00e0 poser';
      return el('div', attrs, rows);
    }

    function apply(patch) {
      var r = N.update(cfg.layerId, node.id, patch);
      if (!r.ok) { cfg.fail(r.error); }
    }
    var d = def(node.type);
    var nLinks = N.linksOf(cfg.layerId, node.id).length;
    var line;
    if (cfg.moving) { line = 'Touchez le plan o\u00f9 placer l\u2019\u00e9l\u00e9ment (contre un mur, ou au centre d\u2019une case).'; }
    else if (cfg.linking) { line = 'Touchez un autre \u00e9l\u00e9ment pour le relier \u00e0 celui-ci (ou pour supprimer le lien).'; }
    else { line = nodeText(cfg.layerId, node) + ' \u2014 ' + N.describe(node) + (nLinks ? ' ; ' + plural(nLinks, 'lien', 'liens') : '') + '.'; }

    var rows2 = [row([
      text(line, 'net-text'),
      button('Supprimer', 'danger-outline', function () {
        cfg.select(null);
        var r = N.remove(cfg.layerId, node.id);
        if (!r.ok) { cfg.fail(r.error); }
      }, { id: 'net-delete', 'aria-label': 'Supprimer l\u2019\u00e9l\u00e9ment et ses liens' }),
      done
    ])];

    var select = el('select', { id: 'net-type', class: 'opn-select', 'aria-label': 'Type d\u2019\u00e9l\u00e9ment' }, types.map(function (t) {
      return el('option', { value: t.id }, [t.label]);
    }));
    select.value = node.type;
    select.addEventListener('change', function () { apply({ type: select.value }); });
    var kind = [select];
    if (d && d.variants.length) {
      d.variants.forEach(function (v) {
        kind.push(pressed(v.label, v.id === node.variant, function () { apply({ variant: v.id }); }, { 'data-variant': v.id }));
      });
    }
    rows2.push(row(kind));

    var name = el('input', { type: 'text', id: 'net-name', class: 'net-input opn-grow', maxlength: '60', placeholder: 'Nom (facultatif)', 'aria-label': 'Nom de l\u2019\u00e9l\u00e9ment' });
    name.value = node.label || '';
    name.addEventListener('change', function () { apply({ label: name.value }); });
    rows2.push(row([name]));

    var last = [
      pressed('D\u00e9placer', !!cfg.moving, function () { cfg.setMoving(!cfg.moving); }, { id: 'net-move', 'aria-label': 'D\u00e9placer l\u2019\u00e9l\u00e9ment : touchez ensuite le nouvel emplacement' }),
      pressed('Relier', !!cfg.linking, function () { cfg.setLinking(!cfg.linking); }, { id: 'net-link', 'aria-label': 'Relier \u00e0 un autre \u00e9l\u00e9ment (circuit)' })
    ];
    if (cfg.linking) {
      var circuit = el('input', { type: 'text', id: 'net-circuit', class: 'net-input opn-grow', maxlength: '60', placeholder: 'Circuit (facultatif)', 'aria-label': 'Nom du circuit' });
      circuit.value = cfg.circuit || '';
      circuit.addEventListener('input', function () { cfg.setCircuit(circuit.value); });
      last.push(circuit);
    }
    last.push(button('Retour', 'secondary', function () { cfg.select(null); }, { id: 'net-back', 'aria-label': 'Fermer la s\u00e9lection' }));
    rows2.push(row(last));

    attrs['aria-label'] = '\u00c9l\u00e9ment s\u00e9lectionn\u00e9';
    return el('div', attrs, rows2);
  }

  R.ns('ui.views').network = { attach: attach, panel: panel };
})();
