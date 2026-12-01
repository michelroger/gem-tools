/* Utilitarios de carregamento de MusicXML (fetch, merge, chave de cache). */
(function () {
  'use strict';

  function scoreCacheKey(scorePath) {
    return Array.isArray(scorePath) ? scorePath.join('|') : String(scorePath);
  }

  function normalizeScorePaths(scorePath) {
    return Array.isArray(scorePath) ? scorePath.slice() : [scorePath];
  }

  function fetchSingleXmlPath(pathStr, appVersion, rawFetchCache) {
    var adapter = window.PlayerHinarioAdapter;
    var parsed = (adapter && typeof adapter.parseAdapterHash === 'function')
      ? adapter.parseAdapterHash(pathStr)
      : { baseUrl: String(pathStr || ''), isAdapter: false };

    var baseUrl = parsed.baseUrl;
    var fetchUrl = baseUrl + '?v=' + encodeURIComponent(appVersion);
    if (!rawFetchCache[fetchUrl]) {
      rawFetchCache[fetchUrl] = fetch(fetchUrl).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.text();
      });
    }

    return rawFetchCache[fetchUrl].then(function (xmlText) {
      if (parsed.isAdapter && adapter && typeof adapter.extractAndAdaptVoice === 'function') {
        var adapted = adapter.extractAndAdaptVoice(xmlText, parsed.voice, parsed.instrumentId, parsed.title);
        if (adapted) return adapted;
      }
      return xmlText;
    });
  }

  function fetchMusicXmlTexts(paths, appVersion) {
    var rawFetchCache = {};
    return Promise.all(paths.map(function (p) {
      var raw = String(p || '');
      var fbIdx = raw.indexOf('|fallback=');
      if (fbIdx < 0) {
        return fetchSingleXmlPath(raw, appVersion, rawFetchCache);
      }
      var primaryPath = raw.slice(0, fbIdx);
      var fallbackPath = raw.slice(fbIdx + '|fallback='.length);
      return fetchSingleXmlPath(primaryPath, appVersion, rawFetchCache).catch(function () {
        return fetchSingleXmlPath(fallbackPath, appVersion, rawFetchCache);
      });
    }));
  }

  function mergeXmlPartList(xmlTexts) {
    var mergeMusicXmlParts = window.PlayerXmlMergeUtils && window.PlayerXmlMergeUtils.mergeMusicXmlParts;
    if (typeof mergeMusicXmlParts !== 'function') return xmlTexts[0] || '';
    var sourceXml = xmlTexts[0] || '';
    if (xmlTexts.length >= 2 && sourceXml) {
      var i;
      for (i = 1; i < xmlTexts.length; i++) {
        var merged = mergeMusicXmlParts(sourceXml, xmlTexts[i], 'P' + (i + 1));
        if (!merged) break;
        sourceXml = merged;
      }
    }
    return sourceXml;
  }

  window.PlayerScoreLoadUtils = window.PlayerScoreLoadUtils || {};
  window.PlayerScoreLoadUtils.scoreCacheKey = scoreCacheKey;
  window.PlayerScoreLoadUtils.normalizeScorePaths = normalizeScorePaths;
  window.PlayerScoreLoadUtils.fetchMusicXmlTexts = fetchMusicXmlTexts;
  window.PlayerScoreLoadUtils.mergeXmlPartList = mergeXmlPartList;
})();
