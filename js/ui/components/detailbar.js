/*
  js/ui/components/detailbar.js — Application « Rangement »
  Version : V054
  Horodatage : 2027-01-02 12:33 (heure de Paris)
  Résumé : V054 : bandeau du détail sur une ligne (▲ ou arborescence + fil d’Ariane, titre tactile, boutons ; Plan/Liste tout à droite) ; ▼, « i » et chevron du type supprimés. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V021 : « Actions » devient un bouton-pictogramme (nom accessible conservé).
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var el = R.ui.dom.el;

  // ref : { type: 'root' } | { type: 'location', id } | { type: 'item', id }
  function upTarget(ref) {
    if (ref.type === 'location') { var l = R.store.getLocation(ref.id); return R.ui.router.href(l ? l.parentId : null); }
    if (ref.type === 'item') { var it = R.store.getItem(ref.id); return it ? R.ui.router.href(it.locationId) : null; }
    return null;
  }

  function showPath(anchor, opts) {
    R.ui.components.bubble.toggle({
      anchor: anchor, label: 'Chemin complet', level: opts.level,
      nodes: [R.ui.components.breadcrumb.create(opts.path, opts.currentLabel, opts.currentLevel)]
    });
  }

  // Écran replié : appui = niveau supérieur, appui long = chemin complet.
  function upButton(opts) {
    var target = upTarget(opts.ref);
    var btn = el('button', { class: 'view-btn', type: 'button', id: 'level-up', disabled: !target,
      'aria-label': 'Niveau supérieur (appui long : chemin complet)', title: 'Niveau supérieur' }, ['\u25B2']);
    R.ui.components.longpress.attach(btn, {
      onShort: function () { window.location.hash = target; },
      onLong: function () { showPath(btn, opts); }
    });
    return btn;
  }

  // Écran déplié : fil d'Ariane arrêté au niveau N-1 ; « … » au milieu s'il est trop long.
  function trail(opts) {
    if (!opts.path.length) { return null; }                       // logement : rien au-dessus
    var nav = R.ui.components.breadcrumb.create(opts.path, opts.currentLabel, opts.currentLevel);
    var ol = nav.firstChild;
    ol.removeChild(ol.lastChild);                                 // le niveau courant est le titre
    var all = Array.prototype.slice.call(ol.children);
    var more = el('button', { class: 'crumb-more', type: 'button', 'aria-label': 'Afficher le chemin complet', 'aria-haspopup': 'dialog' }, ['\u2026']);
    more.addEventListener('click', function () { showPath(more, opts); });
    var dots = el('li', null, [more]);
    function over() { return ol.scrollWidth > ol.clientWidth + 1; }
    nav._fit = function () {
      ol.textContent = '';
      all.forEach(function (li) { ol.appendChild(li); });
      if (!over()) { return; }
      ol.insertBefore(dots, all.length > 1 ? all[all.length - 1] : all[0]);
      all.slice(1, -1).forEach(function (li) { ol.removeChild(li); });
      if (over() && all.length > 1) { ol.removeChild(all[0]); }
      if (over() && all.length > 1) { ol.removeChild(all[all.length - 1]); }
    };
    return nav;
  }

  // opts : { ref, path, currentLabel?, currentLevel?, title, level, depleted?, kind?, info?: string[], actions?: [{ label, run, danger? }], views?: Node[] }
  // Une seule ligne ; ordre des boutons : taille, aide, ouvertures, crayon, ⋮, Plan / Liste (toujours tout à droite).
  function create(opts) {
    var wide = document.documentElement.getAttribute('data-panes') === '2';
    var parts = [], nav = null;
    if (wide) {
      var B = R.ui.views.browse;
      var shown = !!(B && B.isVisible());
      var treeLabel = shown ? 'Masquer l\u2019arborescence' : 'Afficher l\u2019arborescence';
      parts.push(el('button', {
        class: 'view-btn', type: 'button', id: 'tree-toggle', 'aria-pressed': shown ? 'true' : 'false', 'aria-label': treeLabel, title: treeLabel,
        onclick: function () { B.toggleVisible(); }
      }, [R.ui.icons.create('tree', 22)]));
      nav = trail(opts);
      if (nav) { parts.push(nav); }
    } else {
      parts.push(upButton(opts));
    }

    // Le titre ouvre le type et les informations.
    var titleBtn = el('button', { class: 'detail-title-btn', type: 'button', id: 'info-toggle', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', title: 'Informations' }, [opts.title]);
    titleBtn.addEventListener('click', function () {
      var lines = (opts.kind ? ['Type : ' + opts.kind] : []).concat(opts.info || []);
      R.ui.components.bubble.toggle({ anchor: titleBtn, title: opts.title, lines: lines, level: opts.level, label: 'Informations' });
    });
    parts.push(el('h2', { class: 'detail-title' + (opts.depleted ? ' detail-head--depleted' : '') }, [titleBtn]));

    var byId = {};
    (opts.views || []).forEach(function (v) { byId[v.id] = v; });
    if (opts.actions && opts.actions.length) {
      var toggle = el('button', { class: 'view-btn', type: 'button', id: 'manage-toggle', 'aria-haspopup': 'true', 'aria-label': 'Actions', title: 'Actions' }, ['\u22EE']);
      toggle.addEventListener('click', function () {
        R.ui.components.contextmenu.open({ anchor: toggle, title: opts.title, subtitle: 'Actions', label: 'Actions', level: opts.level, items: opts.actions });
      });
      byId[toggle.id] = toggle;
    }
    var buttons = ['plan-zoom', 'plan-help', 'plan-openings', 'plan-edit', 'manage-toggle', 'view-toggle']
      .map(function (id) { return byId[id]; }).filter(Boolean);
    parts.push(el('div', { class: 'detail-buttons', role: 'group', 'aria-label': 'Commandes et affichage' }, buttons));

    var header = el('header', { class: 'detail-bar', 'data-level': opts.level }, parts);
    if (nav && window.ResizeObserver) { new ResizeObserver(nav._fit).observe(header); }
    return { head: el('div', { class: 'detail-sticky' }, [header]) };
  }

  R.ns('ui.components').detailbar = { create: create };
})();
