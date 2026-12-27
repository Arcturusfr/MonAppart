/*
  js/ui/views/location-actions.js — Application « Rangement »
  Version : V049
  Horodatage : 2026-12-27 16:00 (heure de Paris)
  Résumé : V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V019 : openCreate(parentId, spot) — création sur une case libre du plan.
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var plural = R.ui.dom.plural;

  function kindOptions() {
    return R.config.kinds.map(function (k) { return { value: k.id, label: k.label }; });
  }

  function iconField(value) {
    return { name: 'icon', label: 'Icône', type: 'icons', options: R.ui.icons.rooms, value: value || 'carre' };
  }

  // V049 : position du nom dans le rectangle de l'emplacement (plans) ; '' = à gauche.
  function labelPosField(value) {
    return { name: 'labelPos', label: 'Position du nom dans le plan', type: 'select', value: value || '',
      options: [{ value: '', label: 'À gauche' }, { value: 'right', label: 'À droite' }, { value: 'top', label: 'En haut' }, { value: 'bottom', label: 'En bas' }, { value: 'center', label: 'Au centre' }] };
  }

  // Le choix de l'icône n'est proposé que pour le type « Pièce ».
  function bindIconField() {
    var kinds = document.querySelectorAll('select[name="kind"]');
    var select = kinds[kinds.length - 1];
    var pick = select && select.closest('form, dialog').querySelector('.icon-pick');
    if (!pick) { return; }
    var sync = function () { pick.parentNode.hidden = select.value !== 'piece'; };
    select.addEventListener('change', sync);
    sync();
  }

  // Ajoute un emplacement dans `parentId` (null = nouvelle pièce à la racine).
  // spot (facultatif) : { zone, col, row } = case libre du plan où placer le nouvel emplacement.
  function openCreate(parentId, spot) {
    var parent = parentId ? R.store.getLocation(parentId) : null;
    R.ui.components.dialog.form({
      title: parent ? 'Nouvel emplacement dans \u00ab ' + parent.name + ' \u00bb' : 'Nouvelle pièce',
      fields: [
        { name: 'name', label: 'Nom', maxlength: 80 },
        { name: 'kind', label: 'Type', type: 'select', options: kindOptions(), value: parent ? 'autre' : 'piece' },
        iconField(),
        labelPosField(),
        { name: 'note', label: 'Note (facultatif)', type: 'textarea' }
      ],
      submitLabel: 'Ajouter',
      submitLevel: R.models.levelOf(parent ? R.store.depthOf(parent.id) + 1 : 0),
      onSubmit: function (v) {
        var geometry = null;
        if (spot) {
          R.features.furniture.pin(parentId || R.features.furniture.ROOT);
          geometry = { zone: spot.zone, col: spot.col, row: spot.row, w: 1, h: 1 };
        }
        return R.features.locations.create({ name: v.name, icon: v.kind === 'piece' ? v.icon : '', kind: v.kind, labelPos: v.labelPos, note: v.note, parentId: parentId, geometry: geometry });
      }
    });
    bindIconField();
  }

  function openEdit(id) {
    var loc = R.store.getLocation(id);
    if (!loc) { return; }
    R.ui.components.dialog.form({
      title: 'Modifier \u00ab ' + loc.name + ' \u00bb',
      fields: [
        { name: 'name', label: 'Nom', value: loc.name, maxlength: 80 },
        { name: 'kind', label: 'Type', type: 'select', options: kindOptions(), value: loc.kind },
        iconField(loc.icon),
        labelPosField(loc.labelPos),
        { name: 'note', label: 'Note (facultatif)', type: 'textarea', value: loc.note }
      ],
      submitLabel: 'Enregistrer',
      onSubmit: function (v) {
        return R.features.locations.update(id, { name: v.name, labelPos: v.labelPos, icon: v.icon, kind: v.kind, note: v.note });
      }
    });
    bindIconField();
  }

  function openMove(id) {
    var loc = R.store.getLocation(id);
    if (!loc) { return; }
    R.ui.components.dialog.form({
      title: 'Déplacer \u00ab ' + loc.name + ' \u00bb',
      fields: [{
        name: 'parent',
        label: 'Nouvel emplacement parent',
        type: 'select',
        options: R.features.locations.parentChoices(id),
        value: loc.parentId || '',
        hint: 'Le contenu de cet emplacement le suit.'
      }],
      submitLabel: 'Déplacer',
      onSubmit: function (v) { return R.features.locations.move(id, v.parent || null); }
    });
  }

  var CONTENT_CHOICES = [
    { value: 'none', label: 'Cet emplacement seul (vide)' },
    { value: 'structure', label: 'Avec ses sous-emplacements (sans les objets)' },
    { value: 'all', label: 'Avec tout son contenu (sous-emplacements et objets)' }
  ];

  // Duplique un emplacement : il faut changer le nom ou choisir un autre emplacement parent.
  function openDuplicate(id) {
    var loc = R.store.getLocation(id);
    if (!loc) { return; }
    var n = R.store.countIn(id);
    var fields = [
      { name: 'name', label: 'Nom de la copie', value: loc.name, maxlength: 80 },
      {
        name: 'parent',
        label: 'Emplacement parent de la copie',
        type: 'select',
        options: R.features.locations.parentChoices(id),
        value: loc.parentId || '',
        hint: 'Modifiez le nom ou choisissez un autre emplacement.'
      }
    ];
    if (n.locations || n.items) {
      fields.push({ name: 'content', label: 'Contenu à copier', type: 'select', options: CONTENT_CHOICES, value: 'none' });
    }
    R.ui.components.dialog.form({
      title: 'Dupliquer \u00ab ' + loc.name + ' \u00bb',
      fields: fields,
      submitLabel: 'Dupliquer',
      selectFirst: true,
      onSubmit: function (v) {
        var res = R.features.locations.duplicate(id, { name: v.name, parentId: v.parent || null, content: v.content });
        if (res.ok) { R.ui.router.navigate(res.location.id); }
        return res;
      }
    });
  }

  function askDelete(id) {
    var loc = R.store.getLocation(id);
    if (!loc) { return; }
    var n = R.store.countIn(id);

    if (n.locations || n.items) {
      var parts = [];
      if (n.locations) { parts.push(plural(n.locations, 'emplacement', 'emplacements')); }
      if (n.items) { parts.push(plural(n.items, 'objet', 'objets')); }
      R.ui.components.dialog.alert({
        title: 'Suppression impossible',
        message: '\u00ab ' + loc.name + ' \u00bb contient encore ' + parts.join(' et ') +
          '. Déplacez ou supprimez ce contenu avant de supprimer cet emplacement.'
      });
      return;
    }

    R.ui.components.dialog.confirm({
      title: 'Supprimer cet emplacement ?',
      message: '\u00ab ' + loc.name + ' \u00bb est vide. La suppression est définitive.',
      confirmLabel: 'Supprimer',
      danger: true,
      onConfirm: function () {
        var parentId = loc.parentId;
        var res = R.features.locations.remove(id);
        if (res.ok) { R.ui.router.navigate(parentId); }
        return res;
      }
    });
  }

  R.ns('ui.views').locationActions = {
    openCreate: openCreate,
    openEdit: openEdit,
    openMove: openMove,
    openDuplicate: openDuplicate,
    askDelete: askDelete
  };
})();
