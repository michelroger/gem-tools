/* Utilitario para mesclar partes MusicXML (multivoz no player). */
(function () {
  'use strict';

  function mergeMusicXmlParts(xmlPrimary, xmlSecondary, secondaryPartId) {
    var parser = new DOMParser();
    var xmlA = parser.parseFromString(String(xmlPrimary || ''), 'application/xml');
    var xmlB = parser.parseFromString(String(xmlSecondary || ''), 'application/xml');
    if (!xmlA || !xmlB || xmlA.getElementsByTagName('parsererror').length || xmlB.getElementsByTagName('parsererror').length) {
      return null;
    }

    var rootA = xmlA.querySelector('score-partwise');
    var rootB = xmlB.querySelector('score-partwise');
    if (!rootA || !rootB) return null;

    var partListA = rootA.querySelector('part-list');
    var partListB = rootB.querySelector('part-list');
    var partB = rootB.querySelector('part');
    var scorePartB = partListB ? partListB.querySelector('score-part') : null;
    if (!partListA || !partB || !scorePartB) return null;

    var importedScorePartB = xmlA.importNode(scorePartB, true);
    var importedPartB = xmlA.importNode(partB, true);
    var existingIds = {};
    Array.prototype.slice.call(rootA.querySelectorAll('part')).forEach(function (pEl) {
      var pid = pEl.getAttribute('id');
      if (pid) existingIds[pid] = true;
    });
    var partId = secondaryPartId || ('P' + (rootA.querySelectorAll('part').length + 1));
    if (existingIds[partId]) {
      var nextNum = 1;
      while (existingIds['P' + nextNum]) nextNum++;
      partId = 'P' + nextNum;
    }
    importedScorePartB.setAttribute('id', partId);
    importedPartB.setAttribute('id', partId);

    /* Remove marcacoes de andamento/sistema duplicadas (ex: "- 66" repetido 4x no topo)
       nas partes secundarias, preservando apenas <sound tempo> se necessario. */
    var dupDirs = Array.prototype.slice.call(importedPartB.querySelectorAll('direction'));
    for (var d = 0; d < dupDirs.length; d++) {
      var dirEl = dupDirs[d];
      var isSystemTop = dirEl.getAttribute('system') === 'only-top';
      var hasMetro = !!dirEl.querySelector('metronome');
      if (isSystemTop || hasMetro) {
        if (dirEl.parentNode) dirEl.parentNode.removeChild(dirEl);
      }
    }

    partListA.appendChild(importedScorePartB);
    rootA.appendChild(importedPartB);

    return new XMLSerializer().serializeToString(xmlA);
  }

  window.PlayerXmlMergeUtils = window.PlayerXmlMergeUtils || {};
  window.PlayerXmlMergeUtils.mergeMusicXmlParts = mergeMusicXmlParts;
})();
