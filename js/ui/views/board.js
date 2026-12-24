/*
  js/ui/views/board.js — Application « MonAppart »
  Version : V045a
  Horodatage : 2026-12-24 02:38 (heure de Paris)
  Résumé : V045a : tableau par défaut dans l’ordre réel (disjoncteur général en haut, une rangée alignée dessous, 10 fusibles). V045 : création — tableau électrique en plein écran, lecture seule.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;

  function moduleBox(m, mods) {
    var name = m.circuit ? R.features.network.circuitName('electricite', m.circuit) : '';
    var parent = mods.filter(function (x) { return x.id === m.parent; })[0];
    var attrs = { class: 'board-mod', 'data-type': m.type };
    if (parent) { attrs['data-parent'] = m.parent; }
    return el('li', attrs, [
      el('span', { class: 'board-type' }, [R.models.boardTypes[m.type]]),
      m.label ? el('span', {}, [m.label]) : null,
      parent ? el('span', {}, ['\u21b3 pilot\u00e9']) : null,
      (m.type === 'fuse' || m.type === 'contactor') ? el('span', { class: 'board-circuit' }, [name || 'Aucun circuit']) : null
    ].filter(Boolean));
  }

  function open() {
    var data = R.store.layerData('electricite');
    var board = data.board || R.models.defaultBoard();
    var dlg = el('dialog', { class: 'board', 'aria-label': 'Tableau \u00e9lectrique' }, []);
    var ok = el('button', { class: 'button board-ok', type: 'button', onclick: function () { dlg.close(); } }, ['Ok']);
    dlg.appendChild(el('div', { class: 'board-head' }, [el('h2', {}, ['Tableau \u00e9lectrique']), ok]));
    board.rows.forEach(function (r) {
      dlg.appendChild(el('ul', { class: 'board-row' }, r.modules.map(function (m) { return moduleBox(m, r.modules); })));
    });
    var names = R.features.network.circuits('electricite');
    dlg.appendChild(el('p', {}, [names.length ? 'Circuits du logement : ' + names.join(', ') : 'Aucun circuit cr\u00e9\u00e9.']));
    dlg.addEventListener('close', function () { dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  R.ns('ui.views').board = { open: open };
})();
