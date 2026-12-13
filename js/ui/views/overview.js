/*
  js/ui/views/overview.js — Application « MonAppart »
  Version : V029
  Horodatage : 2026-12-13 22:56 (heure de Paris)
  Résumé : création — vue d'ensemble 3D des couches : plaques SVG simplifiées empilées en perspective (lecture seule), un appui choisit la couche.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var NS = 'http://www.w3.org/2000/svg';
  var CELL = 100;            // unités SVG par case de la grille du logement
  var GAP_Z = 78;            // écart vertical entre deux plaques (px)
  var counter = 0;
  var current = null;        // boîte actuellement ouverte (une seule à la fois)

  function svgEl(tag, attrs) {
    var node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, String(attrs[k])); });
    return node;
  }

  // Empreinte du logement : grille (C × L) et pièces placées, avec leur nombre d'objets (tous niveaux).
  function footprint() {
    var F = R.features.furniture;
    var lay = F.layout(F.ROOT);
    var rooms = [];
    lay.cells.forEach(function (c) {
      var loc = R.store.getLocation(c.id);
      if (!loc) { return; }
      rooms.push({ name: loc.name, col: c.col, row: c.row, w: c.w, h: c.h, items: R.store.countIn(c.id).items });
    });
    return { C: lay.C, L: lay.L, rooms: rooms };
  }

  function shorten(name, width) {
    var max = Math.max(2, Math.floor((width * CELL - 14) / 13));
    return name.length > max ? name.slice(0, max - 1) + '\u2026' : name;
  }

  // Aperçu simplifié d'une couche : mêmes pièces pour toutes, repères propres à chaque couche.
  function plateSvg(layer, fp) {
    var svg = svgEl('svg', { viewBox: '0 0 ' + (fp.C * CELL) + ' ' + (fp.L * CELL), class: 'overview-svg', 'aria-hidden': 'true', focusable: 'false' });
    fp.rooms.forEach(function (r) {
      var x = r.col * CELL;
      var y = r.row * CELL;
      var w = r.w * CELL;
      var h = r.h * CELL;
      svg.appendChild(svgEl('rect', { class: 'ov-room', x: x + 4, y: y + 4, width: w - 8, height: h - 8, rx: 8 }));
      var cx = x + w / 2;
      var cy = y + h / 2;
      if (layer.id === 'plan') {
        var t = svgEl('text', { class: 'ov-name', x: cx, y: cy });
        t.textContent = shorten(r.name, r.w);
        svg.appendChild(t);
      } else if (layer.id === 'objets' && r.items > 0) {
        svg.appendChild(svgEl('circle', { class: 'ov-badge', cx: cx, cy: cy, r: 26 }));
        var n = svgEl('text', { class: 'ov-badge-text', x: cx, y: cy });
        n.textContent = String(r.items);
        if (String(r.items).length > 2) { n.setAttribute('style', 'font-size: 20px'); }
        svg.appendChild(n);
      }
    });
    return svg;
  }

  function open(opener) {
    if (current) { return; }
    counter += 1;
    var titleId = 'overview-title-' + counter;
    var fp = footprint();
    var layers = R.layers.list();
    var active = R.layers.active();
    var dlg = el('dialog', { class: 'overview', 'aria-labelledby': titleId });

    function close() { if (dlg.open) { dlg.close(); } }
    function choose(layer) {
      if (!layer.available) { return; }
      R.layers.set(layer.id);
      close();
    }

    // --- Pile de plaques (la couche du dessus = la dernière de la liste ; le socle « Plan » est en bas)
    var stack = el('div', { class: 'overview-stack' }, []);
    stack.style.setProperty('--pw', 'min(62vw, 280px, ' + Math.round(165 * fp.C / fp.L) + 'px)');
    stack.style.setProperty('--gap', GAP_Z + 'px');
    stack.style.setProperty('--mid', (-(layers.length - 1) * GAP_Z / 2) + 'px');
    stack.style.aspectRatio = fp.C + ' / ' + fp.L;
    layers.forEach(function (layer, i) {
      var plate = el('div', { class: 'overview-plate', role: 'presentation', 'data-layer': layer.id, 'data-state': layer.available ? 'on' : 'off' }, [plateSvg(layer, fp)]);
      if (layer.id === active) { plate.setAttribute('data-active', 'true'); }
      plate.style.setProperty('--c', layer.color);
      plate.style.setProperty('--i', String(i));
      plate.addEventListener('click', function () { choose(layer); });
      stack.appendChild(plate);
    });

    // --- Légende : mêmes couches, en boutons (accessibles au clavier), du dessus vers le dessous
    var legend = el('div', { class: 'overview-legend', role: 'group', 'aria-label': 'Couches' }, []);
    layers.slice().reverse().forEach(function (layer) {
      var attrs = { class: 'overview-item', type: 'button', 'data-layer': layer.id };
      if (layer.id === active) { attrs['aria-current'] = 'true'; }
      if (!layer.available) { attrs.disabled = true; }
      var swatch = el('span', { class: 'overview-swatch', 'aria-hidden': 'true' }, []);
      swatch.style.setProperty('--c', layer.color);
      var item = el('button', attrs, [
        swatch,
        el('span', { class: 'overview-item-text' }, [
          el('strong', null, [layer.label]),
          el('small', null, [layer.available ? layer.hint : 'Bient\u00f4t disponible'])
        ])
      ]);
      item.style.setProperty('--c', layer.color);
      item.addEventListener('click', function () { choose(layer); });
      legend.appendChild(item);
    });

    var closeBtn = el('button', { class: 'overview-close', type: 'button', onclick: close }, ['Fermer']);
    var body = el('div', { class: 'overview-body' }, [
      el('p', { class: 'overview-hint' }, ['Touchez une couche pour l\u2019afficher.']),
      el('div', { class: 'overview-stage' }, [stack]),
      fp.rooms.length ? null : el('p', { class: 'overview-hint' }, ['Le plan du logement est vide : cr\u00e9ez des pi\u00e8ces pour en voir l\u2019aper\u00e7u.']),
      legend
    ]);
    dlg.appendChild(el('div', { class: 'overview-head' }, [el('h2', { class: 'overview-title', id: titleId }, ['Vue d\u2019ensemble des couches']), closeBtn]));
    dlg.appendChild(body);

    // Un changement de vue ferme la surcouche ; à la fermeture, le focus revient au bouton d'ouverture.
    var offRoute = R.events.on('route:changed', close);
    dlg.addEventListener('close', function () {
      offRoute();
      current = null;
      if (dlg.parentNode) { dlg.parentNode.removeChild(dlg); }
      if (opener && opener.focus && document.contains(opener)) { opener.focus(); }
    });

    current = dlg;
    document.body.appendChild(dlg);
    if (dlg.showModal) { dlg.showModal(); } else { dlg.setAttribute('open', ''); }
    // Les plaques s'écartent (animation seulement si le système ne demande pas de réduire les mouvements).
    window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { dlg.classList.add('is-open'); }); });
  }

  R.ns('ui.views').overview = { open: open };
})();
