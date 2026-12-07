/* Gerenciador de Modo Offline (GEM Tools)
 * - Exibe selo "Sem internet" na barra superior quando offline
 * - Solicita armazenamento persistente (navigator.storage.persist)
 * - Permite baixar Hinário completo, exercícios MSA e soundfonts via Service Worker
 * - Fornece card padrão de aviso para recursos que exigem internet
 */
(function () {
  'use strict';

  var SOUNDFONTS = [
    'violin', 'viola', 'cello', 'flute', 'clarinet', 'alto_sax', 'oboe', 'bassoon',
    'trumpet', 'french_horn', 'trombone', 'tuba', 'church_organ', 'voice_oohs'
  ];

  var isDownloading = false;

  function isOffline() {
    return typeof navigator !== 'undefined' && navigator.onLine === false;
  }

  function updateOnlineIndicators() {
    var badge = document.getElementById('gemOfflineBadge');
    var offline = isOffline();
    if (badge) {
      badge.classList.toggle('hidden', !offline);
    }
    var statusNote = document.getElementById('offlineNetStatus');
    if (statusNote) {
      statusNote.textContent = offline
        ? 'Você está sem internet. O núcleo do app e os arquivos baixados continuam funcionando.'
        : 'Conectado. Você pode baixar os hinos, exercícios e instrumentos para usar sem internet.';
    }
    var btn = document.getElementById('btnDownloadOfflinePack');
    if (btn && !isDownloading) {
      btn.disabled = offline;
    }
  }

  function requestPersistentStorage() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        navigator.storage.persist().catch(function () { });
      }
    } catch (e) { }
  }

  function sendSwMessage(payload, onMessage) {
    return new Promise(function (resolve, reject) {
      if (!('serviceWorker' in navigator)) {
        reject(new Error('Service Worker não suportado neste navegador.'));
        return;
      }
      navigator.serviceWorker.ready.then(function (reg) {
        var target = navigator.serviceWorker.controller || reg.active;
        if (!target) {
          reject(new Error('Recarregue a página uma vez para ativar o modo offline.'));
          return;
        }
        var channel = new MessageChannel();
        channel.port1.onmessage = function (ev) {
          var data = ev.data || {};
          if (typeof onMessage === 'function') onMessage(data);
          if (data.type === 'done' || data.type === 'checked') {
            resolve(data);
          }
        };
        target.postMessage(payload, [channel.port2]);
      }).catch(reject);
    });
  }

  function collectOfflineContentUrls() {
    var urls = [];
    /* 1. Soundfonts dos 14 instrumentos CCB */
    SOUNDFONTS.forEach(function (sf) {
      urls.push('./assets/soundfonts/MusyngKite/' + sf + '-mp3.js');
    });

    /* 2. 480 hinos completos do Hinário 5 CCB + exercícios do MSA */
    var p1 = fetch('./xml/catalog.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (cat) {
      if (!cat || !Array.isArray(cat.colecoes)) return;
      cat.colecoes.forEach(function (col) {
        if (!Array.isArray(col.items)) return;
        col.items.forEach(function (it) {
          if (it && it.arquivoCompleto) {
            var u = String(it.arquivoCompleto);
            if (u.indexOf('./') !== 0 && u.indexOf('http') !== 0) u = './' + u;
            urls.push(u);
          }
        });
      });
    }).catch(function () { });

    var p2 = fetch('./xml/colecoes/msa/catalogo-msa.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (msa) {
      if (!msa || !Array.isArray(msa.exercicios)) return;
      msa.exercicios.forEach(function (ex) {
        if (ex && ex.arquivo) {
          var u = String(ex.arquivo);
          if (u.indexOf('./') !== 0 && u.indexOf('http') !== 0) u = './' + u;
          urls.push(u);
        }
      });
    }).catch(function () { });

    return Promise.all([p1, p2]).then(function () {
      /* Remove duplicatas */
      var seen = {};
      return urls.filter(function (u) {
        if (seen[u]) return false;
        seen[u] = true;
        return true;
      });
    });
  }

  function refreshCachedStatus() {
    var summaryEl = document.getElementById('offlinePackSummary');
    if (!summaryEl) return;
    if (!('serviceWorker' in navigator)) {
      summaryEl.textContent = 'Seu navegador não suporta cache offline.';
      return;
    }
    collectOfflineContentUrls().then(function (urls) {
      if (!urls.length) return;
      return sendSwMessage({ type: 'CHECK_CACHED', urls: urls }).then(function (res) {
        if (res.cached >= res.total && res.total > 0) {
          summaryEl.textContent = 'Pronto para uso offline ✓ (' + res.cached + ' / ' + res.total + ' arquivos salvos)';
        } else {
          summaryEl.textContent = res.cached + ' de ' + res.total + ' arquivos de conteúdo salvos no aparelho.';
        }
      });
    }).catch(function () {
      summaryEl.textContent = 'App básico salvo. Clique abaixo para baixar hinos, MSA e instrumentos.';
    });
  }

  function startOfflinePackDownload() {
    if (isDownloading) return;
    if (isOffline()) {
      alert('Você precisa estar conectado à internet para baixar os arquivos para uso offline.');
      return;
    }
    var btn = document.getElementById('btnDownloadOfflinePack');
    var barWrap = document.getElementById('offlineProgressWrap');
    var barFill = document.getElementById('offlineProgressFill');
    var summaryEl = document.getElementById('offlinePackSummary');

    isDownloading = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Preparando lista...';
    }
    if (barWrap) barWrap.classList.remove('hidden');
    if (barFill) barFill.style.width = '2%';

    requestPersistentStorage();

    collectOfflineContentUrls().then(function (urls) {
      if (!urls.length) throw new Error('Nenhum arquivo encontrado para download.');
      if (btn) btn.textContent = '⏳ Baixando (0/' + urls.length + ')...';
      return sendSwMessage({ type: 'CACHE_URLS', urls: urls }, function (msg) {
        if (msg.type === 'progress' || msg.type === 'done') {
          var pct = msg.total ? Math.round((msg.done / msg.total) * 100) : 100;
          if (barFill) barFill.style.width = pct + '%';
          if (btn && msg.type === 'progress') {
            btn.textContent = '⏳ Baixando (' + msg.done + '/' + msg.total + ')...';
          }
          if (summaryEl) {
            summaryEl.textContent = 'Baixando arquivos: ' + msg.done + ' de ' + msg.total + ' (' + pct + '%)';
          }
        }
      });
    }).then(function (res) {
      isDownloading = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = '✓ Atualizar pacote offline';
      }
      if (summaryEl) {
        if (res && res.failed > 0) {
          summaryEl.textContent = 'Download concluído com ' + res.failed + ' falha(s). Tente novamente com internet estável.';
        } else {
          summaryEl.textContent = 'Pronto para uso offline ✓ (' + (res ? res.total : '') + ' arquivos salvos no aparelho)';
        }
      }
    }).catch(function (err) {
      isDownloading = false;
      if (btn) {
        btn.disabled = isOffline();
        btn.textContent = '📥 Baixar para uso offline';
      }
      if (summaryEl) {
        summaryEl.textContent = (err && err.message) ? err.message : 'Não foi possível concluir o download offline.';
      }
    });
  }

  function renderOnlineRequiredCard(title, detail) {
    return (
      '<div class="msa-placeholder-card offline-required-card">' +
        '<i data-lucide="wifi-off" style="color:#d97706;width:28px;height:28px;"></i>' +
        '<p style="margin-top:0.35rem;"><strong>' + (title || 'Recurso disponível apenas com internet') + '</strong></p>' +
        '<p style="font-size:0.84rem;color:var(--text-soft);margin-top:0.25rem;max-width:340px;">' +
          (detail || 'Você está offline no momento. Conecte-se à internet para acessar este recurso.') +
        '</p>' +
      '</div>'
    );
  }

  function init() {
    requestPersistentStorage();
    updateOnlineIndicators();

    window.addEventListener('online', updateOnlineIndicators);
    window.addEventListener('offline', updateOnlineIndicators);

    var btn = document.getElementById('btnDownloadOfflinePack');
    if (btn) {
      btn.addEventListener('click', startOfflinePackDownload);
    }

    /* Atualiza o contador sempre que o modal de Configurações abrir */
    var settingsModal = document.getElementById('settingsModal');
    if (settingsModal && typeof MutationObserver !== 'undefined') {
      var obs = new MutationObserver(function () {
        if (!settingsModal.classList.contains('hidden')) {
          updateOnlineIndicators();
          refreshCachedStatus();
        }
      });
      obs.observe(settingsModal, { attributes: true, attributeFilter: ['class'] });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.OfflineManager = {
    isOffline: isOffline,
    renderOnlineRequiredCard: renderOnlineRequiredCard,
    refreshCachedStatus: refreshCachedStatus,
    startOfflinePackDownload: startOfflinePackDownload
  };
})();
