/*
  js/ui/components/layerbar.js — Application « MonAppart »
  Version : V052
  Horodatage : 2026-12-30 20:25 (heure de Paris)
  Résumé : V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V029 : bouton « Vue d'ensemble » (ouvre la vue 3D des couches) ; V027 : barre de sélection des couches.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  // Pictogrammes filaires 24 × 24 (trait 2, arrondi), dans le style des icônes de l'application.
  var ICONS = {
    plan: ['M4 4h16v16H4z', 'M10 4v7H4', 'M14 20v-6h6'],
    objets: ['M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z', 'M3 7.5l9 4.5 9-4.5', 'M12 12v9'],
    electricite: ['M13 2 4 14h7l-1 8 9-12h-7z'],
    eau: ['M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'],
    vue: ['M12 2 3 6.5 12 11l9-4.5z', 'M3 11l9 4.5 9-4.5', 'M3 15.5l9 4.5 9-4.5']
  };

  function icon(id) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    (ICONS[id] || []).forEach(function (d) {
      var p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  var parts = {};                    // id de couche → { btn, text }

  function sync() {
    var active = R.layers.active();
    Object.keys(parts).forEach(function (id) {
      var on = id === active;
      parts[id].btn.classList.toggle('layer-btn--on', on);
      parts[id].btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      parts[id].text.hidden = !on;                         // seule la couche active affiche son nom (gain de place)
    });
  }

  function mount(node) {
    R.ui.dom.clear(node);
    var group = el('div', { class: 'layer-group', role: 'group', 'aria-label': 'Couches' }, []);
    R.layers.list().forEach(function (layer) {
      var label = layer.available ? layer.label : layer.label + ' (bientôt disponible)';
      var attrs = {
        class: 'layer-btn', type: 'button', 'data-layer': layer.id, 'aria-pressed': 'false',
        'aria-label': label, title: layer.available ? layer.label + ' \u2014 ' + layer.hint : label
      };
      if (!layer.available) { attrs.disabled = true; }
      var text = el('span', { class: 'layer-btn-text' }, [layer.short || layer.label]);
      var btn = el('button', attrs, [icon(layer.id), text]);
      btn.addEventListener('click', function () { R.layers.set(layer.id); });
      parts[layer.id] = { btn: btn, text: text };
      group.appendChild(btn);
    });
    var more = el('button', {
      class: 'layer-btn layer-btn--overview', type: 'button', 'aria-haspopup': 'dialog',
      'aria-label': 'Vue d\u2019ensemble des couches', title: 'Vue d\u2019ensemble des couches (3D)'
    }, [icon('vue')]);
    more.addEventListener('click', function () { R.ui.views.overview.open(more); });
    group.appendChild(more);
    node.appendChild(group);
    sync();
    R.events.on('layer:changed', sync);
  }

  R.ns('ui.components').layerbar = { mount: mount };
})();
