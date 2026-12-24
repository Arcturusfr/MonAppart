/*
  js/ui/views/board.js — Application « MonAppart »
  Version : V046a
  Horodatage : 2026-12-24 19:38 (heure de Paris)
  Résumé : V046a : correction du défilement du tableau (les premiers modules étaient inaccessibles). V046 : saisie des modules (circuit, intensité, section, disjoncteur général), rappel de défilement. V045 : création.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;
  function B() { return R.features.board; }

  function span(cls, text) { return el('span', { class: cls }, [text]); }
  function mm2(s) { return s.replace('.', ',') + ' mm\u00b2'; }

  function moduleBox(x, redraw) {
    var m = x.module;
    var c = m.circuit ? B().circuit(m.circuit) : null;
    var parts = [span('board-type', B().moduleName(x))];
    var count;
    if (m.type === 'fuse' || m.type === 'contactor') { parts.push(span('board-rating', (m.rating || '\u2014') + ' A')); }
    if (m.label) { parts.push(span('', m.label)); }
    if (m.parent) { parts.push(span('', '\u21b3 pilot\u00e9')); }
    if (m.type === 'main') {
      var id = [m.brand, m.model, m.year].filter(Boolean).join(' \u00b7 ');
      if (id) { parts.push(span('', id)); }
      if (m.sensitivity) { parts.push(span('board-rating', m.sensitivity + ' mA')); }
      if (m.ir) { parts.push(span('', 'Ir ' + m.ir + ' A')); }
    }
    if (m.type === 'fuse' || m.type === 'contactor') {
      parts.push(span('board-circuit', c ? c.name : 'Aucun circuit'));
      if (c) {
        count = B().equipments(c.id).length;
        parts.push(span('', (c.section ? mm2(c.section) + ' \u00b7 ' : '') + count + ' \u00e9quip.'));
      }
    }
    var attrs = { class: 'board-mod', type: 'button', 'data-type': m.type, 'data-module': m.id, onclick: function () { edit(x, redraw); } };
    if (m.parent) { attrs['data-parent'] = m.parent; }
    return el('li', {}, [el('button', attrs, parts)]);
  }

  function options(values, unit, current) {
    var list = values.slice();
    if (current && list.indexOf(current) < 0) { list.push(current); }
    return [{ value: '', label: '\u2014' }].concat(list.map(function (v) { return { value: v, label: v.replace('.', ',') + ' ' + unit }; }));
  }

  function edit(x, redraw) {
    var m = x.module;
    var fields = [{ name: 'label', label: 'Libell\u00e9', value: m.label || '', maxlength: 40 }];
    var feeds = m.type === 'fuse' || m.type === 'contactor';
    var cur = feeds && m.circuit ? B().circuit(m.circuit) : null;
    var moveAsked = '';
    if (feeds) {
      fields.push({ name: 'rating', label: 'Intensit\u00e9 de d\u00e9clenchement', type: 'select', value: m.rating || '',
        options: options(['2', '10', '16', '20', '25', '32'], 'A', m.rating) });
      fields.push({ name: 'circuit', label: 'Circuit', type: 'select', value: m.circuit || '',
        options: [{ value: '', label: 'Aucun' }].concat(B().circuits().map(function (c) {
          var p = B().placeOf(c.id);
          return { value: c.id, label: c.name + (p && p.id !== m.id ? ' (' + p.name + ')' : '') };
        })).concat([{ value: '+', label: '+ Nouveau circuit' }]) });
      fields.push({ name: 'newName', label: 'Nom du nouveau circuit', value: '', maxlength: 40 });
      fields.push({ name: 'section', label: 'Section du fil de cuivre', type: 'select', value: (cur && cur.section) || '',
        options: options(['1.5', '2.5', '4', '6', '10'], 'mm\u00b2', cur && cur.section) });
    }
    if (m.type === 'main') {
      fields.push({ name: 'brand', label: 'Marque', value: m.brand || '', maxlength: 40 });
      fields.push({ name: 'model', label: 'Mod\u00e8le', value: m.model || '', maxlength: 40 });
      fields.push({ name: 'year', label: 'Ann\u00e9e d\u2019installation', value: m.year || '', inputmode: 'numeric', maxlength: 4,
        validate: function (v) { return !v.trim() || /^(19|20)\d\d$/.test(v.trim()) ? null : 'Ann\u00e9e sur 4 chiffres.'; } });
      fields.push({ name: 'sensitivity', label: 'Sensibilit\u00e9 diff\u00e9rentielle', type: 'select', value: m.sensitivity || '',
        options: options(['30', '300', '500', '650'], 'mA', m.sensitivity) });
      fields.push({ name: 'ir', label: 'Ir (A), facultatif', value: m.ir || '', inputmode: 'numeric', maxlength: 3 });
    }
    R.ui.components.dialog.form({
      title: B().moduleName(x),
      fields: fields,
      onSubmit: function (values) {
        var p = values.circuit && values.circuit !== '+' ? B().placeOf(values.circuit) : null;
        if (p && p.id !== m.id && moveAsked !== values.circuit) {
          moveAsked = values.circuit;
          return { ok: false, error: 'Ce circuit est sur \u00ab ' + p.name + ' \u00bb. Enregistrez \u00e0 nouveau pour le d\u00e9placer ici.' };
        }
        var res = B().save(m.id, values);
        if (res.ok) { redraw(); }
        return res;
      }
    });
    if (!feeds) { return; }
    var all = document.querySelectorAll('dialog.dialog');
    var dlg = all[all.length - 1];
    var select = dlg.querySelector('select[name="circuit"]');
    var newField = dlg.querySelector('input[name="newName"]').parentNode;
    var section = dlg.querySelector('select[name="section"]');
    var info = el('p', { class: 'field-hint' }, []);
    dlg.querySelector('.dialog-body').appendChild(info);
    function sync(changed) {
      var c = B().circuit(select.value);
      newField.hidden = select.value !== '+';
      if (changed) { section.value = (c && c.section) || ''; }
      var names = c ? B().equipments(c.id).map(function (n) {
        return R.models.nodeLabel('electricite', n.type, n.variant) + (n.label ? ' \u00ab ' + n.label + ' \u00bb' : '') +
          ' (' + R.features.network.describe(n, 'electricite') + ')';
      }) : [];
      info.textContent = c ? (names.length ? '\u00c9quipements : ' + names.join(' ; ') : 'Aucun \u00e9quipement sur ce circuit.') : '';
    }
    select.addEventListener('change', function () { sync(true); });
    sync(false);
  }

  // Rangée avec rappel de défilement : boutons ‹ › visibles seulement si la ligne dépasse de ce côté.
  function scroller(list) {
    function arrow(dir, text, label) {
      return el('button', { class: 'board-arrow board-arrow--' + dir, type: 'button', hidden: true, 'aria-label': label,
        onclick: function () { list.scrollBy({ left: (dir === 'left' ? -0.7 : 0.7) * list.clientWidth, behavior: 'smooth' }); } }, [text]);
    }
    var left = arrow('left', '\u2039', 'Voir les modules de gauche');
    var right = arrow('right', '\u203a', 'Voir les modules de droite');
    var box = el('div', { class: 'board-scroll' }, [left, list, right]);
    function update() {
      left.hidden = list.scrollLeft <= 2;
      right.hidden = list.scrollLeft >= list.scrollWidth - list.clientWidth - 2;
    }
    list.addEventListener('scroll', update);
    return { node: box, list: list, update: update };
  }

  function open() {
    var dlg = el('dialog', { class: 'board', 'aria-label': 'Tableau \u00e9lectrique' }, []);
    var rows = [];
    function updateAll() { rows.forEach(function (r) { r.update(); }); }
    function draw() {
      var kept = rows.map(function (r) { return r.list.scrollLeft; });
      while (dlg.firstChild) { dlg.removeChild(dlg.firstChild); }
      var ok = el('button', { class: 'button board-ok', type: 'button', onclick: function () { dlg.close(); } }, ['Ok']);
      dlg.appendChild(el('div', { class: 'board-head' }, [el('h2', {}, ['Tableau \u00e9lectrique']), ok]));
      var mods = B().modules(), start = 0;
      rows = B().get().rows.map(function (r) {
        var items = mods.slice(start, start += r.modules.length).map(function (x) { return moduleBox(x, draw); });
        var s = scroller(el('ul', { class: 'board-row' + (r.modules.length === 1 ? ' board-row--single' : '') }, items));
        dlg.appendChild(s.node);
        return s;
      });
      var free = B().circuits().filter(function (c) { return !B().placeOf(c.id); }).map(function (c) { return c.name; });
      dlg.appendChild(el('p', {}, [free.length ? 'Circuits sans fusible : ' + free.join(', ') : 'Aucun circuit sans fusible.']));
      rows.forEach(function (r, i) { r.list.scrollLeft = kept[i] || 0; });
      updateAll();
    }
    var offRoute = R.events.on('route:changed', function () { dlg.close(); });
    window.addEventListener('resize', updateAll);
    dlg.addEventListener('close', function () { offRoute(); window.removeEventListener('resize', updateAll); dlg.remove(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    draw();
  }

  R.ns('ui.views').board = { open: open };
})();
