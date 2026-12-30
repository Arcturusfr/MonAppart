/*
  js/ui/components/detailbar.js — Application « Rangement »
  Version : V052
  Horodatage : 2026-12-30 20:25 (heure de Paris)
  Résumé : V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V021 : « Actions » devient un bouton-pictogramme (nom accessible conservé).
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;

  var lastDown = {};       // identifiant du parent ('' = racine) → dernier enfant affiché { type, id }

  // ref : { type: 'root' } | { type: 'location', id } | { type: 'item', id }
  function parentKey(ref) {
    if (ref.type === 'location') { var l = R.store.getLocation(ref.id); return l ? (l.parentId || '') : null; }
    if (ref.type === 'item') { var it = R.store.getItem(ref.id); return it ? it.locationId : null; }
    return null;
  }

  function remember(ref) {
    var key = parentKey(ref);
    if (key !== null) { lastDown[key] = { type: ref.type, id: ref.id }; }
  }

  function upTarget(ref) {
    if (ref.type === 'location') { var l = R.store.getLocation(ref.id); return R.ui.router.href(l ? l.parentId : null); }
    if (ref.type === 'item') { var it = R.store.getItem(ref.id); return it ? R.ui.router.href(it.locationId) : null; }
    return null;
  }

  // Niveau inférieur : le dernier enfant visité s'il existe encore, sinon le premier (emplacements, puis objets).
  function downTarget(ref) {
    if (ref.type === 'item') { return null; }
    var key = ref.type === 'root' ? '' : ref.id;
    var mem = lastDown[key];
    if (mem && mem.type === 'location') {
      var ml = R.store.getLocation(mem.id);
      if (ml && (ml.parentId || '') === key) { return R.ui.router.href(ml.id); }
    }
    if (mem && mem.type === 'item') {
      var mi = R.store.getItem(mem.id);
      if (mi && mi.locationId === key) { return R.ui.router.itemHref(mi.id); }
    }
    var kids = R.store.childLocations(key || null);
    if (kids.length) { return R.ui.router.href(kids[0].id); }
    if (ref.type === 'root') { return null; }
    var its = R.store.itemsIn(key);
    return its.length ? R.ui.router.itemHref(its[0].id) : null;
  }

  function arrow(glyph, label, target) {
    return target
      ? el('a', { class: 'button button--secondary button--icon', href: target, 'aria-label': label, title: label }, [glyph])
      : el('button', { class: 'button button--secondary button--icon', type: 'button', disabled: true, 'aria-label': label, title: label }, [glyph]);
  }

  // Libellé de catégorie à la suite du nom : tronqué si la place manque, avec un chevron qui ouvre une bulle avec le libellé complet.
  function kindNode(kind, level) {
    var text = el('span', { class: 'detail-kind-text' }, [kind]);
    var more = el('button', {
      class: 'kind-more', type: 'button', hidden: true, 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
      'aria-label': 'Afficher le libellé complet : ' + kind, title: kind
    }, [el('span', { class: 'kind-chev', 'aria-hidden': 'true' }, ['\u25BE'])]);
    more.addEventListener('click', function () {
      R.ui.components.bubble.toggle({ anchor: more, lines: [kind], level: level, label: 'Libellé complet' });
    });
    var node = el('span', { class: 'detail-kind' }, [text, more]);

    function refresh() {
      if (!text.isConnected) { return; }
      more.hidden = true;                                   // on mesure sans le chevron : s'il n'y a pas de troncature, il reste caché
      more.hidden = !(text.scrollWidth > text.clientWidth + 1);
    }
    function schedule() {
      refresh();
      if (window.requestAnimationFrame) { window.requestAnimationFrame(function () { refresh(); window.requestAnimationFrame(refresh); }); }
    }
    function onResize() {
      if (!text.isConnected) { window.removeEventListener('resize', onResize); return; }
      refresh();
    }
    window.addEventListener('resize', onResize);
    node._refresh = schedule;
    return node;
  }

  // opts : { ref, path, currentLabel?, currentLevel?, title, level, depleted?, kind?, info?: string[], actions?: [{ label, run, danger? }], views?: Node[] }
  // views : boutons-pictogrammes alignés à droite sous les flèches et « Actions » (Liste / Plan, Agrandir, Modifier le plan).
  // Renvoie { head } : l'en-tête, figé en haut du volet.
  function create(opts) {
    remember(opts.ref);

    // Groupe « arborescence » : afficher / masquer le volet, puis les flèches de niveau.
    var B = R.ui.views.browse;
    var shown = !!(B && B.isVisible());
    var treeLabel = shown ? 'Masquer l\u2019arborescence' : 'Afficher l\u2019arborescence';
    var treeBtn = el('button', {
      class: 'view-btn', type: 'button', id: 'tree-toggle', 'aria-pressed': shown ? 'true' : 'false', 'aria-label': treeLabel, title: treeLabel,
      onclick: function () { B.toggleVisible(); }
    }, [R.ui.icons.create('tree', 22), el('span', { class: 'visually-hidden' }, [treeLabel])]);
    var tools = [
      treeBtn,
      arrow('\u25B2', 'Niveau supérieur', upTarget(opts.ref)),
      arrow('\u25BC', 'Niveau inférieur', downTarget(opts.ref))
    ];
    var commands = [];
    if (opts.actions && opts.actions.length) {
      var toggle = el('button', {
        class: 'view-btn has-caret', type: 'button', id: 'manage-toggle', 'aria-haspopup': 'true', 'aria-label': 'Actions', title: 'Actions'
      }, [R.ui.icons.create('actions', 22), el('span', { class: 'visually-hidden' }, ['Actions'])]);
      toggle.addEventListener('click', function () {
        R.ui.components.contextmenu.open({
          anchor: toggle, title: opts.title, subtitle: 'Actions', label: 'Actions', level: opts.level, items: opts.actions
        });
      });
      commands.push(toggle);
    }
    (opts.views || []).forEach(function (v) { commands.push(v); });

    var row = [el('h2', { class: 'detail-title' }, [opts.title])];
    if (opts.info && opts.info.length) {
      var infoBtn = el('button', {
        class: 'info-btn', type: 'button', id: 'info-toggle', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
        'aria-label': 'Informations sur \u00ab ' + opts.title + ' \u00bb', title: 'Informations'
      }, [el('span', { class: 'info-glyph', 'aria-hidden': 'true' }, ['i'])]);
      infoBtn.addEventListener('click', function () {
        R.ui.components.bubble.toggle({ anchor: infoBtn, title: opts.title, lines: opts.info, level: opts.level, label: 'Informations' });
      });
      row.push(infoBtn);
    }
    var kind = opts.kind ? kindNode(opts.kind, opts.level) : null;
    if (kind) { row.push(kind); }

    var left = [];
    if (opts.path.length || opts.currentLabel) {
      left.push(R.ui.components.breadcrumb.create(opts.path, opts.currentLabel, opts.currentLevel));
    }
    left.push(el('div', { class: 'detail-titlerow' + (opts.depleted ? ' detail-head--depleted' : '') }, row));

    var right = [el('div', { class: 'detail-bar-tools-row' }, [el('div', { class: 'detail-group', role: 'group', 'aria-label': 'Arborescence' }, tools)])];

    var hasViews = commands.length > 0;
    var parts = [
      el('div', { class: 'detail-bar-left' }, left),
      el('div', { class: 'detail-bar-tools' }, right)
    ];
    if (hasViews) { parts.push(el('div', { class: 'detail-bar-views' }, [el('div', { class: 'detail-group', role: 'group', 'aria-label': 'Commandes et affichage' }, commands)])); }
    var header = el('header', { class: 'detail-bar' + (hasViews ? '' : ' detail-bar--noviews'), 'data-level': opts.level }, parts);
    var head = el('div', { class: 'detail-sticky' }, [header]);
    if (kind) { kind._refresh(); }
    return { head: head };
  }

  R.ns('ui.components').detailbar = { create: create };
})();
