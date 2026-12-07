/* Controlador do App Shell (Top Bar + Menu Hambúrguer Lateral / Sidebar). */
(function () {
  'use strict';

  var PAGE_TITLES = {
    'home': 'Início',
    'player': 'Player de Partituras',
    'learn': 'Aprender Notas',
    'challenge': 'Desafio',
    'staff': 'Pentagrama',
    'staff-rush': 'Corrida de Notas',
    'tuner': 'Afinador',
    'metronome': 'Metrônomo',
    'hinos': 'Ficha de Hinos',
    'msa': 'MSA com IA',
    'msa-leitura': 'Leitura & Solfejo MSA'
  };

  function initAppShellNav() {
    var btnToggle = document.getElementById('btnGemDrawerToggle');
    var btnClose = document.getElementById('btnGemDrawerClose');
    var drawer = document.getElementById('gemDrawer');
    var backdrop = document.getElementById('gemDrawerBackdrop');
    var pageTitleEl = document.getElementById('gemTopBarTitle');
    var btnQuickInst = document.getElementById('btnGemQuickInstrument');
    var quickInstLabel = document.getElementById('gemQuickInstrumentLabel');
    var btnQuickTheme = document.getElementById('btnGemQuickTheme');
    if (!drawer || !btnToggle) return;

    function isDesktop() {
      return window.innerWidth >= 1120;
    }

    function openDrawer() {
      if (isDesktop()) {
        document.body.classList.remove('gem-sidebar-collapsed');
        btnToggle.setAttribute('aria-expanded', 'true');
        return;
      }
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
      if (backdrop) {
        backdrop.classList.remove('hidden');
        requestAnimationFrame(function () { backdrop.classList.add('open'); });
      }
      btnToggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    }

    function closeDrawer() {
      if (isDesktop()) {
        document.body.classList.add('gem-sidebar-collapsed');
        btnToggle.setAttribute('aria-expanded', 'false');
        return;
      }
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      if (backdrop) {
        backdrop.classList.remove('open');
        setTimeout(function () {
          if (!drawer.classList.contains('open')) backdrop.classList.add('hidden');
        }, 220);
      }
      btnToggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    function toggleDrawer() {
      if (isDesktop()) {
        if (document.body.classList.contains('gem-sidebar-collapsed')) openDrawer();
        else closeDrawer();
      } else {
        if (drawer.classList.contains('open')) closeDrawer();
        else openDrawer();
      }
    }

    btnToggle.addEventListener('click', toggleDrawer);
    if (btnClose) btnClose.addEventListener('click', closeDrawer);
    if (backdrop) backdrop.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && drawer.classList.contains('open')) {
        closeDrawer();
      }
    });

    /* Gesto de arrastar para a esquerda para fechar o Drawer no celular */
    var touchStartX = null;
    drawer.addEventListener('touchstart', function (ev) {
      if (ev.touches && ev.touches.length === 1) touchStartX = ev.touches[0].clientX;
    }, { passive: true });
    drawer.addEventListener('touchend', function (ev) {
      if (touchStartX == null || !ev.changedTouches || !ev.changedTouches.length) return;
      var dx = ev.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (dx < -55 && drawer.classList.contains('open')) closeDrawer();
    }, { passive: true });

    function setActiveDrawerItem(modeKey) {
      var items = drawer.querySelectorAll('.gem-nav-item');
      for (var i = 0; i < items.length; i++) {
        var m = items[i].getAttribute('data-drawer-mode');
        items[i].classList.toggle('active', !!m && m === modeKey);
      }
      if (pageTitleEl && modeKey && PAGE_TITLES[modeKey]) {
        pageTitleEl.textContent = PAGE_TITLES[modeKey];
      }
    }

    /* Delega cada clique do Drawer para os controles originais do app (zero quebra) */
    var navItems = drawer.querySelectorAll('.gem-nav-item');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].addEventListener('click', function () {
        var triggerId = this.getAttribute('data-drawer-trigger');
        var modeKey = this.getAttribute('data-drawer-mode');

        if (triggerId) {
          var origBtn = document.getElementById(triggerId);
          if (origBtn) origBtn.click();
        } else if (modeKey) {
          var tabBtn = document.querySelector('#modeTabs .mode-btn[data-mode="' + modeKey + '"]');
          if (tabBtn) tabBtn.click();
        }

        if (modeKey) setActiveDrawerItem(modeKey);
        if (!isDesktop()) closeDrawer();
      });
    }

    /* Atalho de instrumento na Top Bar -> abre o modal de configurações/instrumento */
    if (btnQuickInst) {
      btnQuickInst.addEventListener('click', function () {
        var cfgBtn = document.getElementById('btnMoreSettings') || document.getElementById('btnPlayerSettings');
        if (cfgBtn) cfgBtn.click();
      });
    }

    /* Atalho de tema claro/escuro na Top Bar */
    if (btnQuickTheme) {
      btnQuickTheme.addEventListener('click', function () {
        var themeBtn = document.getElementById('btnThemeCycle');
        if (themeBtn) themeBtn.click();
      });
    }

    /* Sincroniza rótulo do instrumento ativo e título da tela quando o usuário muda por atalhos da Home */
    function syncTopBarState() {
      var activeInstBtn = document.querySelector('#instrumentTabs .instrument-btn.active');
      if (activeInstBtn && quickInstLabel) {
        var rawTxt = String(activeInstBtn.textContent || '').trim();
        /* Remove emoji inicial para deixar o chip super limpo */
        var clean = rawTxt.replace(/^[^\wÀ-ÿ]+/u, '').trim();
        if (clean) quickInstLabel.textContent = clean;
      }
      var activeTab = document.querySelector('#modeTabs .mode-btn.active[data-mode]');
      if (activeTab) {
        var m = activeTab.getAttribute('data-mode');
        if (m) setActiveDrawerItem(m);
      }
    }

    /* Observa mudanças nos atalhos da Home e botões de instrumento */
    document.addEventListener('click', function (ev) {
      var target = ev.target && ev.target.closest ? ev.target.closest('[data-shortcut-mode], .instrument-btn') : null;
      if (!target) return;
      var sc = target.getAttribute('data-shortcut-mode');
      if (sc) setActiveDrawerItem(sc);
      setTimeout(syncTopBarState, 80);
    });

    var drawerVerEl = document.getElementById('gemDrawerVersion');
    if (drawerVerEl && window.GEM_APP_VERSION) {
      drawerVerEl.textContent = 'Estudo Musical · v' + window.GEM_APP_VERSION;
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try { window.lucide.createIcons(); } catch (e) {}
    }
    setTimeout(syncTopBarState, 200);

    /* Habilita arrasto suave (mouse + touch) no quadro flutuante de solfejo do MSA */
    initDraggableSolfejoBox('msaSolfejoBox');

    /* Transforma dropdowns nativos em seletores elegantes (Bottom Sheet no celular / Popover no desktop) */
    enhanceSelectDropdown('msaExerciseSelect', 'Escolha a Lição / Exercício');
    enhanceSelectDropdown('playerSelectCollection', 'Escolha a Coleção');
    enhanceSelectDropdown('playerSelectAfinacao', 'Escolha a Afinação');
    enhanceSelectDropdown('tunerInstrumentSelect', 'Instrumento do Afinador');
  }

  function initDraggableSolfejoBox(boxId) {
    var box = document.getElementById(boxId);
    if (!box || box.dataset.gemDragBound === '1') return;
    box.dataset.gemDragBound = '1';
    box.style.touchAction = 'none';
    box.style.cursor = 'grab';

    var dragging = false;
    var startX = 0;
    var startY = 0;
    var origLeft = 0;
    var origTop = 0;

    box.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest('button, input, select, a')) return;
      dragging = true;
      var boxRect = box.getBoundingClientRect();

      /* Usa position: fixed !important e top/left !important para vencer o top:-64px !important do app.css antigo,
         mantendo o elemento dentro da secao do MSA para ocultar automaticamente ao trocar de aba. */
      origLeft = boxRect.left;
      origTop = boxRect.top;
      box.style.setProperty('position', 'fixed', 'important');
      box.style.setProperty('right', 'auto', 'important');
      box.style.setProperty('bottom', 'auto', 'important');
      box.style.setProperty('transform', 'none', 'important');
      box.style.setProperty('left', origLeft + 'px', 'important');
      box.style.setProperty('top', origTop + 'px', 'important');
      box.style.setProperty('z-index', '1350', 'important');

      startX = ev.clientX;
      startY = ev.clientY;
      box.style.cursor = 'grabbing';
      try { box.setPointerCapture(ev.pointerId); } catch (e) {}
      ev.preventDefault();
    });

    box.addEventListener('pointermove', function (ev) {
      if (!dragging) return;
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      var maxLeft = Math.max(0, window.innerWidth - box.offsetWidth - 4);
      var maxTop = Math.max(0, window.innerHeight - box.offsetHeight - 4);
      var nextLeft = Math.max(4, Math.min(maxLeft, origLeft + dx));
      var nextTop = Math.max(58, Math.min(maxTop, origTop + dy));
      box.style.setProperty('left', nextLeft + 'px', 'important');
      box.style.setProperty('top', nextTop + 'px', 'important');
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      box.style.cursor = 'grab';
      try { box.releasePointerCapture(ev.pointerId); } catch (e) {}
    }

    box.addEventListener('pointerup', endDrag);
    box.addEventListener('pointercancel', endDrag);
  }

  /* Overlay global reutilizavel para o dropdown elegante */
  var activeDropdownOverlay = null;

  function closeGemDropdown() {
    if (activeDropdownOverlay && activeDropdownOverlay.parentNode) {
      activeDropdownOverlay.parentNode.removeChild(activeDropdownOverlay);
    }
    activeDropdownOverlay = null;
    document.body.style.overflow = '';
  }

  function enhanceSelectDropdown(selectId, sheetTitle) {
    var sel = document.getElementById(selectId);
    if (!sel || sel.dataset.gemSelectEnhanced === '1') return;
    sel.dataset.gemSelectEnhanced = '1';

    var wrap = document.createElement('div');
    wrap.className = 'gem-select-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('gem-native-select-hidden');

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'gem-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');

    var labelSpan = document.createElement('span');
    labelSpan.className = 'gem-select-label';
    var chev = document.createElement('span');
    chev.className = 'gem-select-chevron';
    chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>';

    trigger.appendChild(labelSpan);
    trigger.appendChild(chev);
    wrap.appendChild(trigger);

    function syncLabel() {
      var opt = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
      labelSpan.textContent = opt ? opt.textContent : 'Selecionar...';
    }
    syncLabel();

    sel.addEventListener('change', syncLabel);
    if (typeof MutationObserver !== 'undefined') {
      var mo = new MutationObserver(syncLabel);
      mo.observe(sel, { childList: true, subtree: true, attributes: true });
    }

    trigger.addEventListener('click', function () {
      closeGemDropdown();
      var overlay = document.createElement('div');
      overlay.className = 'gem-select-overlay';

      var panel = document.createElement('div');
      panel.className = 'gem-select-sheet';
      panel.setAttribute('role', 'listbox');

      var header = document.createElement('div');
      header.className = 'gem-select-sheet-header';
      header.innerHTML = '<span>' + (sheetTitle || 'Selecionar') + '</span>';
      var btnX = document.createElement('button');
      btnX.type = 'button';
      btnX.className = 'gem-select-sheet-close';
      btnX.setAttribute('aria-label', 'Fechar');
      btnX.textContent = '✕';
      btnX.addEventListener('click', closeGemDropdown);
      header.appendChild(btnX);
      panel.appendChild(header);

      var list = document.createElement('div');
      list.className = 'gem-select-sheet-list';

      var opts = sel.options || [];
      for (var i = 0; i < opts.length; i++) {
        (function (optEl, idx) {
          if (optEl.disabled && !optEl.value) return;
          var itemBtn = document.createElement('button');
          itemBtn.type = 'button';
          itemBtn.className = 'gem-select-option' + (idx === sel.selectedIndex ? ' selected' : '');
          itemBtn.setAttribute('role', 'option');
          itemBtn.setAttribute('aria-selected', idx === sel.selectedIndex ? 'true' : 'false');

          var txt = document.createElement('span');
          txt.className = 'gem-select-option-text';
          txt.textContent = optEl.textContent;
          itemBtn.appendChild(txt);

          if (idx === sel.selectedIndex) {
            var chk = document.createElement('span');
            chk.className = 'gem-select-option-check';
            chk.textContent = '✓';
            itemBtn.appendChild(chk);
          }

          itemBtn.addEventListener('click', function () {
            sel.selectedIndex = idx;
            sel.value = optEl.value;
            syncLabel();
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            closeGemDropdown();
          });
          list.appendChild(itemBtn);
        })(opts[i], i);
      }

      panel.appendChild(list);
      overlay.appendChild(panel);
      overlay.addEventListener('click', function (ev) {
        if (ev.target === overlay) closeGemDropdown();
      });

      document.body.appendChild(overlay);
      document.body.style.overflow = 'hidden';
      activeDropdownOverlay = overlay;

      /* Rola suavemente ate o item atualmente selecionado */
      var activeItem = list.querySelector('.gem-select-option.selected');
      if (activeItem && typeof activeItem.scrollIntoView === 'function') {
        setTimeout(function () { activeItem.scrollIntoView({ block: 'center' }); }, 30);
      }
    });
  }

  /* =========================================================================
   * TRAVA DE ROTAÇÃO E ZOOM DA TELA (CELULAR / TABLET)
   * ========================================================================= */
  function initScreenLockControl() {
    var btn = document.getElementById('btnGemScreenLock');
    if (!btn) return;

    var VIEWPORT_UNLOCKED = 'width=device-width, initial-scale=1.0, minimum-scale=0.5, maximum-scale=4.0, user-scalable=yes';
    var VIEWPORT_LOCKED = 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no';
    var locked = false;
    var lastTouchEndTs = 0;
    var toastTimer = null;

    function showLockToast(msg) {
      var el = document.getElementById('gemLockToast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'gemLockToast';
        el.className = 'gem-lock-toast';
        document.body.appendChild(el);
      }
      el.textContent = msg;
      el.classList.add('visible');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        el.classList.remove('visible');
      }, 2400);
    }

    function setViewportMeta(content) {
      var meta = document.querySelector('meta[name="viewport"]');
      if (meta) meta.setAttribute('content', content);
    }

    function blockMultiTouch(e) {
      if (!locked) return;
      if (e.touches && e.touches.length > 1) {
        e.preventDefault();
      }
    }

    function blockDoubleTapZoom(e) {
      if (!locked) return;
      var now = Date.now();
      if (now - lastTouchEndTs <= 300) {
        // Permite toques rápidos repetidos nos botões de notas/instrumento sem dar zoom
        if (!e.target || !e.target.closest || !e.target.closest('.finger-cell, .di-valve-btn, .di-ww-key, .di-organ-black')) {
          e.preventDefault();
        }
      }
      lastTouchEndTs = now;
    }

    function blockGesture(e) {
      if (locked) e.preventDefault();
    }

    function blockCtrlWheel(e) {
      if (locked && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
      }
    }

    document.addEventListener('touchstart', blockMultiTouch, { passive: false });
    document.addEventListener('touchmove', blockMultiTouch, { passive: false });
    document.addEventListener('touchend', blockDoubleTapZoom, { passive: false });
    document.addEventListener('gesturestart', blockGesture, { passive: false });
    document.addEventListener('gesturechange', blockGesture, { passive: false });
    document.addEventListener('wheel', blockCtrlWheel, { passive: false });

    function updateLockBtnUi() {
      btn.classList.toggle('is-locked', locked);
      btn.setAttribute('aria-pressed', locked ? 'true' : 'false');
      btn.setAttribute('title', locked ? 'Tela e zoom travados (toque para liberar)' : 'Travar rotação e zoom da tela enquanto toca');
      btn.setAttribute('aria-label', locked ? 'Liberar rotação e zoom da tela' : 'Travar rotação e zoom da tela');
      btn.innerHTML =
        '<i data-lucide="' + (locked ? 'lock' : 'unlock') + '" aria-hidden="true"></i>' +
        '<span>' + (locked ? 'Tela travada' : 'Travar tela') + '</span>';
      if (window.gemRefreshLucide) window.gemRefreshLucide();
    }

    window.gemUnlockScreenIfLocked = function () {
      if (!locked) return;
      locked = false;
      document.documentElement.classList.remove('gem-screen-locked');
      document.body.classList.remove('gem-screen-locked');
      setViewportMeta(VIEWPORT_UNLOCKED);
      unlockOrientationNow();
      updateLockBtnUi();
    };

    function lockOrientationNow() {
      try {
        if (!screen || !screen.orientation || typeof screen.orientation.lock !== 'function') {
          return Promise.resolve(false);
        }
        var currentType = screen.orientation.type || (window.innerWidth > window.innerHeight ? 'landscape' : 'portrait');
        return screen.orientation.lock(currentType).then(function () {
          return true;
        }).catch(function () {
          /* Alguns navegadores móveis exigem fullscreen para travar a orientação */
          var docEl = document.documentElement;
          if (!document.fullscreenElement && docEl && typeof docEl.requestFullscreen === 'function') {
            return docEl.requestFullscreen().then(function () {
              return screen.orientation.lock(currentType).then(function () { return true; }).catch(function () { return false; });
            }).catch(function () { return false; });
          }
          return false;
        });
      } catch (err) {
        return Promise.resolve(false);
      }
    }

    function unlockOrientationNow() {
      try {
        if (screen && screen.orientation && typeof screen.orientation.unlock === 'function') {
          screen.orientation.unlock();
        }
        if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(function () { });
        }
      } catch (err) { }
    }

    btn.addEventListener('click', function () {
      locked = !locked;
      document.documentElement.classList.toggle('gem-screen-locked', locked);
      document.body.classList.toggle('gem-screen-locked', locked);
      setViewportMeta(locked ? VIEWPORT_LOCKED : VIEWPORT_UNLOCKED);
      updateLockBtnUi();

      if (locked) {
        lockOrientationNow().then(function (orientOk) {
          showLockToast(orientOk
            ? '🔒 Rotação e zoom travados'
            : '🔒 Zoom travado (trave a rotação no menu do aparelho se necessário)');
        });
      } else {
        unlockOrientationNow();
        showLockToast('🔓 Rotação e zoom liberados');
      }
    });

    updateLockBtnUi();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initAppShellNav();
      initScreenLockControl();
    });
  } else {
    initAppShellNav();
    initScreenLockControl();
  }
})();
