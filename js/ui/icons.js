/*
  js/ui/icons.js — Application « Rangement »
  Version : V053
  Horodatage : 2027-01-01 01:15 (heure de Paris)
  Résumé : V053 : en-tête sur une seule ligne ; écran replié : menu de couche unique et bouton d’arborescence à la place de « Retour » ; nom et version retirés de l’en-tête ; icônes des couches dans icons.js ; couche active non enregistrée. V052 : plan du logement en entier (3 tailles, menu), ouverture sur la couche Plan en entier, libellé « Élec » et bouton de couche à largeur fixe, repère ▾ sur les boutons à menu. V049 : triangles de l’arborescence réduits, type d’emplacement « Zone » (contour en pointillés), position du nom dans les plans (5 choix). V047a : icônes de pièce couloir, débarras, placard et colonne montante. V047 : icônes dans l’arborescence (au choix pour les pièces, automatiques pour le logement et les emplacements). V024 : pictogramme « door » (ouvertures).
*/
(function () {
  'use strict';

  var R = window.Rangement;
  var NS = 'http://www.w3.org/2000/svg';

  // Chaque pictogramme : liste de formes [balise, attributs] dans un carré de 24 × 24 (trait de 2, extrémités rondes, couleur du texte).
  var SHAPES = {
    'layer-objets': [['path', { d: 'M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9' }]],
    'layer-electricite': [['path', { d: 'M13 2 4 14h7l-1 8 9-12h-7z' }]],
    'layer-eau': [['path', { d: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z' }]],
    'layer-view': [['path', { d: 'M12 2 3 6.5 12 11l9-4.5zM3 11l9 4.5 9-4.5M3 15.5l9 4.5 9-4.5' }]],
    'list': [
      ['line', { x1: 8, y1: 6, x2: 21, y2: 6 }], ['line', { x1: 8, y1: 12, x2: 21, y2: 12 }], ['line', { x1: 8, y1: 18, x2: 21, y2: 18 }],
      ['line', { x1: 3, y1: 6, x2: 3.01, y2: 6 }], ['line', { x1: 3, y1: 12, x2: 3.01, y2: 12 }], ['line', { x1: 3, y1: 18, x2: 3.01, y2: 18 }]
    ],
    'plan': [
      ['path', { d: 'M3 3h18v18H3z' }], ['path', { d: 'M9 3v18' }], ['path', { d: 'M3 12h6' }], ['path', { d: 'M15 21v-8h6' }]
    ],
    'settings': [
      ['circle', { cx: 12, cy: 12, r: 3 }],
      ['path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z' }]
    ],
    'edit-text': [
      ['path', { d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }],
      ['path', { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' }]
    ],
    'edit-plan': [
      ['path', { d: 'M3 3h11M3 3v18h18V10M9 3v18M3 12h6M15 21v-8', 'stroke-opacity': 0.5 }],
      ['path', { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z', 'stroke-width': 2.5 }]
    ],
    'move-cell': [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2, 'stroke-opacity': 0.3, 'stroke-dasharray': '3 3' }],
      ['rect', { x: 8, y: 8, width: 8, height: 8, rx: 1, 'stroke-width': 2.5 }],
      ['path', { d: 'M12 2v3M12 19v3M2 12h3M19 12h3' }],
      ['path', { d: 'M10 3l2-2 2 2M10 21l2 2 2-2M3 14l-2-2 2-2M21 14l2-2-2-2' }]
    ],
    'enlarge-cell': [
      ['rect', { x: 7, y: 7, width: 10, height: 10, rx: 1, 'stroke-width': 2.5 }],
      ['path', { d: 'M3 3l5 5M3 3v5M3 3h5' }], ['path', { d: 'M21 3l-5 5M21 3v5M21 3h-5' }],
      ['path', { d: 'M3 21l5-5M3 21v-5M3 21h5' }], ['path', { d: 'M21 21l-5-5M21 21v-5M21 21h-5' }]
    ],
    // V021 : arborescence (père en haut à gauche, fils alignés verticalement dessous), « Actions » (trois points)
    'tree': [
      ['rect', { x: 3, y: 3, width: 9, height: 4, rx: 1 }], ['rect', { x: 12, y: 17, width: 9, height: 4, rx: 1 }], ['rect', { x: 12, y: 10, width: 9, height: 4, rx: 1 }],
      ['path', { d: 'M6 7v12M6 12h6M6 19h6', 'stroke-opacity': 0.5 }]
    ],
    // V022 : « Actions » = éclair plein dans un carré arrondi
    'actions': [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3.5, 'stroke-width': 2 }],
      ['path', { d: 'M13 6.5L8.5 13h3.5l-1 4.5 4.5-6.5H12l1-4.5z', fill: 'currentColor', 'stroke-width': 1 }]
    ],
    // V022 : commandes des menus (« Actions », menu d'une case, menu d'une case libre)
    'open': [['path', { d: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4' }], ['path', { d: 'M10 17l5-5-5-5M15 12H3' }]],
    'add-place': [
      ['path', { d: 'M3 3h11M3 3v18h18V11M9 3v18M3 12h6M15 21v-6h5', 'stroke-opacity': 0.7 }],
      ['path', { d: 'M18 3v6M15 6h6' }]
    ],
    'add-item': [
      ['path', { d: 'M16 17h6M19 14v6' }],
      ['path', { d: 'M12 22V12M21 10.535V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.675-.955M3.29 7 12 12l8.71-5' }]
    ],
    'grid': [
      ['rect', { x: 1, y: 1, width: 14, height: 14, rx: 2, 'stroke-width': 1.5, 'stroke-opacity': 0.55 }],
      ['path', { d: 'M8 1v14M1 8h14', 'stroke-width': 1.5, 'stroke-opacity': 0.55 }],
      ['path', { d: 'M19 5l2-4 2 4M21 4v11m-2-4l2 4 2-4', 'stroke-width': 1.5 }],
      ['path', { d: 'M5 19l-4 2 4 2M4 21h11m-4-2l4 2-4 2', 'stroke-width': 1.5 }]
    ],
    'move-to': [
      ['rect', { x: 2, y: 14, width: 9, height: 9 }], ['rect', { x: 14, y: 2, width: 9, height: 9, opacity: 0.5 }],
      ['path', { d: 'M6.5 18L19 6h-8M19 6v8' }]
    ],
    'duplicate': [
      ['line', { x1: 15, x2: 15, y1: 12, y2: 18 }], ['line', { x1: 12, x2: 18, y1: 15, y2: 15 }],
      ['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
      ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]
    ],
    'delete': [
      ['path', { d: 'M10 11v6' }], ['path', { d: 'M14 11v6' }], ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
      ['path', { d: 'M3 6h18' }], ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }]
    ],
    // V024 : porte (murs, vantail ouvert, arc de battant)
    'door': [
      ['path', { d: 'M2 20h5M17 20h5' }], ['path', { d: 'M7 20V5' }], ['path', { d: 'M7 5a15 15 0 0 1 10 15', 'stroke-opacity': 0.6, 'stroke-dasharray': '2 2.5' }]
    ],
    'search': [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'M21 21l-5-5' }]],
    'help': [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3' }], ['line', { x1: 12, y1: 17, x2: 12.01, y2: 17 }]],
    'arrow-left': [['path', { d: 'M19 12H5M12 19l-7-7 7-7' }]],
    // V021 : élargir / réduire le volet d'arborescence — écran, séparation du volet, arborescence, chevron dans le sens du changement
    'expand-h': [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 1 }], ['path', { d: 'M15 9l3 2.5-3 2.5' }],
      ['line', { x1: 12, y1: 2, x2: 12, y2: 21.5, 'stroke-width': 1, 'stroke-linecap': 'butt' }],
      ['rect', { x: 5.5, y: 7, width: 4, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }], ['rect', { x: 5.5, y: 11, width: 4, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }], ['rect', { x: 5.5, y: 15, width: 4, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }]
    ],
    'collapse-h': [
      ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 1 }], ['path', { d: 'M18 9l-3 2.5 3 2.5' }],
      ['line', { x1: 8, y1: 2, x2: 8, y2: 21.5, 'stroke-width': 1, 'stroke-linecap': 'butt' }],
      ['rect', { x: 4.5, y: 7, width: 2, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }], ['rect', { x: 4.5, y: 11, width: 2, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }], ['rect', { x: 4.5, y: 15, width: 2, height: 1.5, 'stroke-width': 1, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }]
    ],
    // Agrandir le plan (coins vers l'extérieur) / l'ajuster à l'écran (coins vers l'intérieur)
    'plan-full': [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }], ['path', { d: 'M7 10V7h3M17 14v3h-3' }]],
    'zoom-in': [['path', { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' }]],
    'zoom-out': [['path', { d: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' }]],
    // V047 : icônes des emplacements (arborescence)
    'carre': [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 4, 'stroke-width': 3 }]],
    'maison': [['path', { d: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6' }]],
    'canape': [['path', { d: 'M5 11V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M3 11a2 2 0 0 1 2 2v2h14v-2a2 2 0 1 1 3 0v5H2v-5a2 2 0 0 1 1-2zM5 18v2M19 18v2' }]],
    'lit': [['path', { d: 'M2 5v15M2 16h20M22 20v-7a3 3 0 0 0-3-3h-8v6' }], ['circle', { cx: 6.5, cy: 11, r: 2 }]],
    'marmite': [['path', { d: 'M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM2 10h20M9 6V3M15 6V3' }]],
    'table': [['path', { d: 'M3 9h18M5 9v12M19 9v12M12 9V5M9 5h6' }]],
    'douche': [['path', { d: 'M4 21V6a3 3 0 0 1 6 0v1M6 11a4 4 0 0 1 8 0zM7 15v1M11 15v2M14 14v1' }]],
    'baignoire': [['path', { d: 'M2 12h20v2a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5zM5 12V5a2 2 0 0 1 4 0M6 19l-1 2M18 19l1 2' }]],
    'wc': [['path', { d: 'M5 3h4v9M4 12h16a7 7 0 0 1-6 6l1 3H8l1-3a7 7 0 0 1-5-6z' }]],
    'lavabo': [['path', { d: 'M3 12h18a7 7 0 0 1-7 6h-4a7 7 0 0 1-7-6zM12 18v4M12 12V6a2 2 0 0 1 4 0v1' }]],
    'lavelinge': [['path', { d: 'M4 3h16v18H4zM7 6h2' }], ['circle', { cx: 12, cy: 14, r: 4.5 }]],
    'bureau': [['path', { d: 'M4 4h16v11H4zM9 20h6M12 15v5' }]],
    'porte': [['path', { d: 'M6 21V3h12v18M3 21h18M14 12h1' }]],
    'escalier': [['path', { d: 'M3 21h5v-5h5v-5h5V6h3' }]],
    'voiture': [['path', { d: 'M3 17v-5l2-5h14l2 5v5zM3 12h18M6 17v3M18 17v3M7 14.5h1M16 14.5h1' }]],
    'plante': [['path', { d: 'M7 15h10l-2 6H9zM12 15V8M12 11C7 11 6 7 6 5c4 0 6 2 6 6zM12 9c0-4 3-6 6-6 0 4-2 6-6 6' }]],
    'cartons': [['path', { d: 'M3 13h8v8H3zM13 13h8v8h-8zM8 4h8v9H8zM11 4v3h2V4' }]],
    'meuble': [['path', { d: 'M5 3h14v16H5zM12 3v16M9.5 10v2M14.5 10v2M7 19v2M17 19v2' }]],
    'tiroir': [['path', { d: 'M3 5h18v14H3zM3 12h18M10 8.5h4M10 15.5h4' }]],
    'etagere': [['path', { d: 'M4 3v18M20 3v18M4 9h16M4 17h16M7 9V5h3v4M13 17v-5h4v5' }]],
    'boite': [['path', { d: 'M3 8h18v4H3zM5 12v9h14v-9M9 16h6M6 8l2-4h8l2 4' }]],
    'couloir': [['path', { d: 'M3 3l6 5v8l-6 5M21 3l-6 5v8l6 5M9 8h6M9 16h6' }]],
    'debarras': [['path', { d: 'M8 3v11M5 14h6l2 7H3zM15 12h7l-1 9h-5zM15.5 12a3 3 0 0 1 6 0' }]],
    'placard': [['path', { d: 'M12 9V8a2 2 0 1 0-2-2M12 9l9 7a1 1 0 0 1-.6 2H3.6a1 1 0 0 1-.6-2z' }]],
    'colonne': [['path', { d: 'M7 2v20M12 2v20M17 2v20M5 7h4M10 12h4M15 17h4' }]],
    'zone': [['rect', { x: 3, y: 4, width: 18, height: 16, rx: 3, 'stroke-dasharray': '4 3' }]]
  };

  // Renvoie un élément <svg> (décoratif : aria-hidden). `size` en pixels (22 par défaut).
  function create(name, size) {
    var shapes = SHAPES[name] || [];
    var svg = document.createElementNS(NS, 'svg');
    var px = String(size || 22);
    [['viewBox', '0 0 24 24'], ['width', px], ['height', px], ['aria-hidden', 'true'], ['focusable', 'false'], ['class', 'icon'],
      ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']
    ].forEach(function (a) { svg.setAttribute(a[0], a[1]); });
    shapes.forEach(function (s) {
      var node = document.createElementNS(NS, s[0]);
      Object.keys(s[1]).forEach(function (k) { node.setAttribute(k, String(s[1][k])); });
      svg.appendChild(node);
    });
    return svg;
  }

  // V047 : icônes proposées pour une pièce ; les autres types d'emplacement ont une icône automatique.
  var ROOMS = [
    { value: 'carre', label: 'Par défaut' },
    { value: 'canape', label: 'Salon' },
    { value: 'lit', label: 'Chambre' },
    { value: 'marmite', label: 'Cuisine' },
    { value: 'table', label: 'Repas' },
    { value: 'douche', label: 'Douche' },
    { value: 'baignoire', label: 'Bain' },
    { value: 'wc', label: 'WC' },
    { value: 'lavabo', label: 'Lavabo' },
    { value: 'lavelinge', label: 'Buanderie' },
    { value: 'bureau', label: 'Bureau' },
    { value: 'porte', label: 'Entrée' },
    { value: 'escalier', label: 'Escalier' },
    { value: 'voiture', label: 'Garage' },
    { value: 'plante', label: 'Extérieur' },
    { value: 'cartons', label: 'Cave' },
    { value: 'couloir', label: 'Couloir' },
    { value: 'debarras', label: 'Débarras' },
    { value: 'placard', label: 'Placard' },
    { value: 'colonne', label: 'Colonne' }
  ];
  var KINDS = { meuble: 'meuble', tiroir: 'tiroir', etagere: 'etagere', boite: 'boite', zone: 'zone' };

  function forLocation(loc) {
    if (loc.kind === 'piece') { return ROOMS.some(function (r) { return r.value === loc.icon; }) ? loc.icon : 'carre'; }
    return KINDS[loc.kind] || 'carre';
  }

  R.ns('ui').icons = { create: create, forLocation: forLocation, rooms: ROOMS, has: function (name) { return !!SHAPES[name]; } };
})();
