/*
  js/ui/components/layerbar.js — Application « MonAppart »
  Version : V053a
  Horodatage : 2027-01-01 01:44 (heure de Paris)
  Résumé : V053a : correctif — l’icône du bouton « Vue d’ensemble » s’affiche de nouveau en écran déplié. V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V029 : bouton « Vue d'ensemble » (ouvre la vue 3D des couches) ; V027 : barre de sélection des couches.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  // V053 : les dessins sont dans icons.js.
  function icon(id) { return R.ui.icons.create(id === 'plan' ? 'plan' : 'layer-' + id, 22); }

  var parts = {};                    // id de couche → { btn, text }

  var pick = null;                   // V053 : bouton unique de l'écran replié

  function syncPick() {
    var layer = R.layers.get(R.layers.active());
    var label = 'Couche : ' + layer.label;
    R.ui.dom.clear(pick);
    pick.appendChild(icon(layer.id));
    pick.appendChild(el('span', { class: 'layer-btn-text' }, [layer.short || layer.label]));
    pick.setAttribute('aria-label', label);
    pick.setAttribute('title', label);
  }

  function openMenu() {
    var active = R.layers.active();
    var items = R.layers.list().filter(function (l) { return l.available; }).map(function (l) {
      return {
        label: (l.id === active ? '\u2713 ' : '') + l.label, icon: l.id === 'plan' ? 'plan' : 'layer-' + l.id,
        run: function () { R.layers.set(l.id); }
      };
    });
    items.push({ label: 'Vue d\u2019ensemble (3D)', icon: 'layer-view', run: function () { R.ui.views.overview.open(pick); } });
    R.ui.components.contextmenu.open({ anchor: pick, title: 'Couches', subtitle: 'Affichage', label: 'Couches', items: items });
  }

  function sync() {
    var active = R.layers.active();
    syncPick();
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
    }, [icon('view')]);
    more.addEventListener('click', function () { R.ui.views.overview.open(more); });
    group.appendChild(more);
    node.appendChild(group);
    pick = el('button', { class: 'layer-btn layer-btn--on layer-pick', type: 'button', 'aria-haspopup': 'true' }, []);
    pick.addEventListener('click', openMenu);
    node.appendChild(pick);
    sync();
    R.events.on('layer:changed', sync);
  }

  R.ns('ui.components').layerbar = { mount: mount };
})();
