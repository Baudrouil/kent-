/* Kent - contenus : phrases originales et symboles SVG maison (aucune image externe). */
(function (root) {
  'use strict';
  var C = {};
  // Phrases originales, dans l'esprit de la série (destin, choix, ne pas porter seul, force du quotidien).
  C.QUOTES = [
    'Ce que tu fais chaque jour dessine qui tu deviens.',
    'Le destin n’écrit qu’un brouillon ; le reste, c’est toi.',
    'Tu n’as pas à porter seul le poids du monde. Une chose à la fois.',
    'La vraie force se cache dans les gestes ordinaires.',
    'Un champ de blé se récolte épi après épi.',
    'Choisis aujourd’hui la personne que tu veux être demain.',
    'Demander de l’aide fait aussi partie de la force.',
    'Les grandes histoires commencent par un matin tranquille.',
    'Tu n’as pas besoin de pouvoirs : juste de constance.',
    'Même la nuit la plus longue finit par laisser passer le soleil.',
    'Ton rythme est le bon, tant que tu avances.',
    'Protéger ton énergie, c’est aussi un acte de courage.',
    'Petit geste, longue portée.',
    'Une forteresse se bâtit pierre après pierre.',
    'Ce qui compte, c’est la direction, pas la vitesse.',
    'Tu es plus que ce que tu crois ; prouve-le doucement.',
    'Un jour raté n’efface pas un mois de patience.',
    'Écoute ton cœur, puis agis avec méthode.',
    'Chaque réussite discrète en prépare une grande.',
    'Le courage, c’est aussi s’arrêter et respirer.',
    'D’où tu viens t’a donné des racines ; avance quand même.',
    'Rien ne t’oblige à être parfait. Être présent suffit.',
    'Ton avenir se décide dans les petites heures d’aujourd’hui.',
    'Fais ce qui est juste, même quand c’est modeste.',
    'Un cristal brut devient précieux à force de patience.',
    'Le monde peut attendre quelques minutes : prends ton temps.',
    'Sois la personne sur qui tu aimerais pouvoir compter.',
    'La discipline douce vaut mieux que la volonté de fer.',
    'Aujourd’hui, une seule priorité bien faite change tout.',
    'Tu as déjà traversé des jours plus difficiles que celui-ci.',
    'Les liens qu’on entretient donnent des ailes.',
    'Ce n’est pas un titre qui fait le héros, c’est la régularité.',
    'Prends soin de toi : un gardien épuisé ne garde rien.',
    'Chaque soir est l’occasion de remercier, chaque matin de recommencer.',
    'Tu choisis ton cap, même quand le vent tourne.',
    'Avance sans bruit : les résultats parleront.',
    'La curiosité ouvre plus de portes que la force.',
    'Un pas léger, mais dans la bonne direction.',
    'Ta valeur ne se mesure pas à ta liste de tâches.',
    'Demain est un nouveau chapitre ; ce soir, tu peux refermer celui-ci.'
  ];
  C.quote = function (dateStr) {
    var h = 0; for (var i = 0; i < dateStr.length; i++) h = (h * 31 + dateStr.charCodeAt(i)) | 0;
    return C.QUOTES[Math.abs(h) % C.QUOTES.length];
  };
  C.SPLASH = 'Choisis qui tu deviens.';

  /* ---- symboles SVG (currentColor, trait fin) ---- */
  function svg(vb, inner, size, cls, extra) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="' + vb + '" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>';
  }
  C.svg = {
    // Emblème : bouclier géométrique original, zigzag anguleux inspiré de l'esprit "S" (pas le logo officiel)
    emblem: function (size, cls) {
      return svg('0 0 24 24', '<path d="M12 2 20.5 6.8v7.2L12 22l-8.5-8V6.8z"/><path d="M15.6 8.6 12 6.6 8.4 8.6l7.2 6.8-3.6 2-3.6-2"/>', size, cls);
    },
    // Météorite verte : cristal facetté (focus, concentration)
    crystal: function (size, cls) {
      return svg('0 0 24 24', '<path d="M12 2.5 18 8.5 15.6 21.5H8.4L6 8.5z"/><path d="M6 8.5h12M12 2.5 9.8 8.5 8.4 21.5M12 2.5l2.2 6 1.4 13"/>', size, 'crystal ' + (cls || ''));
    },
    // Corbeau : silhouette simple (rappels)
    crow: function (size, cls) {
      return svg('0 0 24 24', '<path d="M3 17c3.5.2 6-1 7.6-3.4 1-1.5 1.2-3.2 1-5l3.1-1.8-2.9-.5C11.7 4.3 9.8 4.2 8.5 5.3 7.2 6.4 7 8.2 7.4 9.7 5.4 11 4 13.2 3 17z"/><path d="m15.3 7.3 4.2 1.4-3.2 1.6M9 15.6 7.5 20M12 15 11 20"/><circle cx="10.3" cy="7.4" r=".5" fill="currentColor"/>', size, cls);
    },
    // Éclair stylisé (séries)
    bolt: function (size, cls) {
      return svg('0 0 24 24', '<path d="m13.5 2.5-8 11h5.8l-1 8 8.2-11.2h-5.8z"/>', size, cls);
    },
    star: function (size, cls) {
      return svg('0 0 24 24', '<path d="m12 3 2.4 5.6 6 .5-4.6 4 1.4 5.9L12 15.9 6.8 19l1.4-5.9-4.6-4 6-.5z"/>', size, cls);
    },
    search: function (size, cls) { return svg('0 0 24 24', '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>', size, cls); },
    cal: function (size, cls) { return svg('0 0 24 24', '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/>', size, cls); }
  };
  // Bandeau : champ de blé du Kansas sous un grand ciel (généré, très léger)
  C.wheat = function () {
    var s = '', i, x, h, j;
    s += '<circle cx="262" cy="20" r="9" fill="currentColor" stroke="none" opacity=".12"/>';
    s += '<path d="M0 46h320" opacity=".35"/>';
    for (i = 0; i < 26; i++) {
      x = 8 + i * 12.2; h = 20 + ((i * 7) % 9);
      s += '<path d="M' + x + ' 64V' + (64 - h) + '" opacity=".55"/>';
      for (j = 0; j < 3; j++) {
        s += '<path d="M' + x + ' ' + (64 - h + j * 4 + 3) + 'l-3-3M' + x + ' ' + (64 - h + j * 4 + 3) + 'l3-3" opacity=".55"/>';
      }
    }
    return '<svg class="wheat" viewBox="0 0 320 64" width="100%" height="56" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Champ de blé">' + s + '</svg>';
  };
  // Modèles de projet (tâches prêtes à l'emploi)
  C.PTPL = [
    ['t-exam', 'Révision d’examen', ['Lister le programme à réviser', 'Faire les fiches de synthèse', 'Refaire des exercices / annales', 'Révision finale la veille']],
    ['t-simple', 'Projet simple', ['Définir l’objectif', 'Découper en étapes', 'Faire une première version', 'Relire et finaliser']],
    ['t-sport', 'Objectif sportif', ['Choisir la date et l’épreuve', 'Planifier les séances de la semaine', 'Préparer le matériel', 'Faire un test de mi-parcours']],
    ['t-voyage', 'Préparer un voyage', ['Réserver le transport', 'Réserver le logement', 'Vérifier les papiers', 'Faire la valise']]
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.KentContent = C;
})(typeof self !== 'undefined' ? self : this);
