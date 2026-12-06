/**
 * app.js — Main Application Bootstrapper, Event Orchestrator, i18n & Keyboard Shortcuts
 */

import { Store, createDefaultState, clamp } from './state.js';
import { HistoryManager } from './history.js';
import {
  saveAutosave,
  loadAutosave,
  saveUiPrefs,
  loadUiPrefs,
  encodeThemeToHash,
  decodeThemeFromHash
} from './storage.js';
import { PRESETS, buildStateFromPreset, generateRandomTheme } from './presets.js';
import { LivePreviewEngine } from './preview.js';
import { StudioUI, showToast } from './ui.js';
import { exportVentoyZip, exportProjectJson } from './exporter.js';
import { importThemeFile } from './importer.js';
import { uiIcon } from './icons.js';
import {
  SUPPORTED_LOCALES,
  t,
  getLocale,
  setLocale,
  initI18n,
  onLocaleChange,
  applyI18nToDom
} from './i18n.js';

class VentoyThemeStudioApp {
  constructor() {
    // 1. Load initial state: URL shared hash -> LocalStorage autosave -> Default Windows 11 preset
    const fromHash = decodeThemeFromHash();
    const fromStorage = fromHash ? null : loadAutosave();
    const initialState = fromHash || fromStorage || buildStateFromPreset('windows11');

    this.store = new Store(initialState);
    this.history = new HistoryManager(120);
    this.history.init(this.store.getState());

    // Restore UI preferences (UI theme, resolution)
    this._prefs = loadUiPrefs();
    if (this._prefs.uiTheme) this.store.ui.uiTheme = this._prefs.uiTheme;
    if (this._prefs.resolution) this.store.ui.resolution = this._prefs.resolution;
    document.documentElement.setAttribute('data-ui-theme', this.store.ui.uiTheme);

    this._fromHash = Boolean(fromHash);
    this._fromStorage = Boolean(fromStorage);
    this._autosaveTimer = null;
    this._pendingIconKey = null;

    // 2. Initialize Live Preview Engine
    this.preview = new LivePreviewEngine(this.store, {
      onSelectElement: () => {
        this.ui.renderInspector(this.store.getState());
      },
      onBootSimulate: (entry) => {
        showToast(
          t('toastBootSim', {
            label: entry.label,
            iso: entry.iso ? ` (${entry.iso})` : ''
          }),
          'info'
        );
      }
    });

    // 3. Initialize Studio UI Controller
    this.ui = new StudioUI(this.store, {
      applyPreset: (id) => this.applyPreset(id),
      randomizeTheme: () => this.randomizeTheme(),
      triggerImport: () => this.triggerImport(),
      triggerBgUpload: () => document.getElementById('fileBgInput').click(),
      triggerFontUpload: () => document.getElementById('fileFontInput').click(),
      triggerIconUpload: (key) => {
        this._pendingIconKey = key;
        document.getElementById('fileIconInput').click();
      },
      handleBgFile: (file) => this.handleBackgroundFile(file),
      exportZip: () => this.handleExportZip(),
      saveProject: () => this.handleSaveProject(),
      shareUrl: () => this.handleShareUrl(),
      toggleCode: (force) => this.toggleCodeOverlay(force),
      toggleCountdown: () => this.handleToggleCountdown()
    });

    // 4. Subscribe to reactive state updates & locale changes
    this.store.subscribe((ev) => this._onStateChange(ev));
    onLocaleChange(() => this._onLocaleChanged());

    // 5. Bind DOM controls, file pickers, drag-drop, and global keyboard shortcuts
    this._bindToolbar();
    this._bindSidebarRail();
    this._bindStageBar();
    this._bindFileInputs();
    this._bindGlobalDragDrop();
    this._bindKeyboardShortcuts();
    this._populateMobilePresets();
  }

  async init() {
    // Load locale JSON (saved preference or automatic browser language)
    await initI18n(this._prefs.locale || null);

    const langSel = document.getElementById('langSelect');
    if (langSel) {
      langSel.innerHTML = '';
      for (const loc of SUPPORTED_LOCALES) {
        const opt = document.createElement('option');
        opt.value = loc.code;
        opt.textContent = loc.short;
        opt.title = loc.name;
        langSel.appendChild(opt);
      }
      langSel.value = getLocale();
    }

    applyI18nToDom();

    this.preview.setResolution(this.store.ui.resolution);
    document.getElementById('resolutionSelect').value = this.store.ui.resolution;
    this.preview.render(this.store.getState());
    this.ui.setActiveTab('presets');
    this.ui.renderAll(this.store.getState());
    this._updateHistoryUI();

    if (this._fromHash) {
      showToast(t('toastLoadedHash'), 'success');
    } else if (this._fromStorage) {
      this._setStatus(t('statusRecovered'));
    } else {
      this._setStatus(t('ready'));
    }
  }

  _persistUiPrefs() {
    saveUiPrefs({
      uiTheme: this.store.ui.uiTheme,
      resolution: this.store.ui.resolution,
      locale: getLocale()
    });
  }

  _onLocaleChanged() {
    applyI18nToDom();
    const state = this.store.getState();
    this.preview.render(state);
    this.ui.renderAll(state);
    this._updateHistoryUI();
    this._syncCountdownButton(state.animation.countdownRunning);
    const autosaveEl = document.getElementById('statusAutosave');
    if (autosaveEl) autosaveEl.textContent = t('autosaved');
    this._setStatus(t('ready'));
  }

  _onStateChange({ state, recordHistory, coalesceKey, reason }) {
    this.preview.render(state);

    if (recordHistory) {
      this.history.push(state, coalesceKey);
      this._updateHistoryUI();
    }

    const active = document.activeElement;
    const inInspector = active && document.getElementById('inspectorPanel').contains(active);
    if (!inInspector || reason === 'replace' || reason === 'undo' || reason === 'redo') {
      this.ui.renderInspector(state);
    }

    if (reason === 'replace' || reason === 'undo' || reason === 'redo' || reason === 'drag-menu' || reason === 'resize-menu') {
      const inSidebar = active && document.getElementById('sidebarContent').contains(active);
      if (!inSidebar) {
        this.ui.renderSidebar(state);
      }
    }

    if (document.activeElement !== this.ui.projectNameInput) {
      this.ui.projectNameInput.value = state.meta.name;
    }

    this.ui.renderStatusBar(state);
    if (this.store.ui.codeOpen) {
      this.ui.renderCodeOverlay(state);
    }

    this._scheduleAutosave();
  }

  _scheduleAutosave() {
    const label = document.getElementById('statusAutosave');
    if (label) label.textContent = t('saving');
    clearTimeout(this._autosaveTimer);
    this._autosaveTimer = setTimeout(() => {
      const res = saveAutosave(this.store.getState());
      if (label) {
        label.textContent = res.ok
          ? (res.strippedAssets ? t('autosavedSettings') : t('autosaved'))
          : t('autosaveSkipped');
      }
    }, 550);
  }

  _setStatus(text) {
    const el = document.getElementById('statusMessage');
    if (el) {
      el.innerHTML = `<span class="dot dot-ok" aria-hidden="true"></span><span>${text}</span>`;
    }
  }

  _updateHistoryUI() {
    document.getElementById('btnUndo').disabled = !this.history.canUndo();
    document.getElementById('btnRedo').disabled = !this.history.canRedo();
    const info = this.history.getInfo();
    document.getElementById('statusHistory').textContent = t('historyStatus', {
      current: info.current,
      max: info.max
    });
  }

  _syncCountdownButton(running) {
    document.getElementById('btnSimCountdown').innerHTML = running
      ? `${uiIcon('stop', 13)}<span>${t('stop')}</span>`
      : `${uiIcon('play', 13)}<span>${t('timer')}</span>`;
  }

  /* ==========================================================================
     Actions
     ========================================================================== */

  createNewTheme() {
    const fresh = createDefaultState();
    fresh.meta.name = 'Untitled Ventoy Theme';
    fresh.meta.presetId = 'custom';
    this.store.replaceState(fresh, { reason: 'replace' });
    this._setStatus(t('statusNewTheme'));
    showToast(t('toastNewTheme'), 'info');
  }

  applyPreset(presetId) {
    const next = buildStateFromPreset(presetId, this.store.getState());
    this.store.replaceState(next, { reason: 'replace' });
    const mobileSel = document.getElementById('mobilePresetSelect');
    if (mobileSel) mobileSel.value = presetId;
    this._setStatus(t('statusPreset', { name: next.meta.name }));
    showToast(t('toastPreset', { name: next.meta.name }), 'success');
  }

  randomizeTheme() {
    const next = generateRandomTheme(this.store.getState());
    this.store.replaceState(next, { reason: 'replace' });
    this._setStatus(t('statusRandom', { name: next.meta.name }));
    showToast(t('toastRandom', { name: next.meta.name }), 'success');
  }

  triggerImport() {
    document.getElementById('fileImportInput').click();
  }

  async handleImportFile(file) {
    try {
      this._setStatus(t('statusImporting', { name: file.name }));
      const { state, summary } = await importThemeFile(file);
      this.store.replaceState(state, { reason: 'replace' });
      this._setStatus(summary);
      showToast(summary, 'success');
    } catch (err) {
      console.error(err);
      this._setStatus(t('statusImportFailed'));
      showToast(err.message || t('toastImportFailed'), 'error', 4500);
    }
  }

  handleSaveProject() {
    const filename = exportProjectJson(this.store.getState());
    this._setStatus(t('statusSaved', { filename }));
    showToast(t('toastSaved', { filename }), 'success');
  }

  async handleExportZip() {
    try {
      this._setStatus(t('statusBuildingZip'));
      const res = await exportVentoyZip(this.store.getState());
      const kb = Math.round(res.size / 1024);
      this._setStatus(t('statusExportedZip', { filename: res.filename, kb, ms: res.elapsedMs }));
      showToast(t('toastExportedZip', { filename: res.filename, count: res.fileCount, ms: res.elapsedMs }), 'success');
    } catch (err) {
      console.error(err);
      this._setStatus(t('statusExportFailed'));
      showToast(t('toastExportFailed'), 'error');
    }
  }

  handleShareUrl() {
    try {
      const hash = encodeThemeToHash(this.store.getState());
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      window.history.replaceState(null, '', hash);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url);
        showToast(t('toastShareCopied'), 'success');
      } else {
        showToast(t('toastShareUpdated'), 'info');
      }
    } catch {
      showToast(t('toastShareFailed'), 'warning');
    }
  }

  undo() {
    const prev = this.history.undo();
    if (!prev) return;
    this.store.replaceState(prev, { recordHistory: false, reason: 'undo' });
    this._updateHistoryUI();
    this._setStatus(t('statusUndo'));
  }

  redo() {
    const next = this.history.redo();
    if (!next) return;
    this.store.replaceState(next, { recordHistory: false, reason: 'redo' });
    this._updateHistoryUI();
    this._setStatus(t('statusRedo'));
  }

  handleDeleteSelected() {
    const st = this.store.getState();
    if (this.store.ui.activeTab === 'background' && st.background.imageData) {
      this.store.update((s) => {
        s.background.imageData = null;
        s.background.imageName = '';
        if (s.background.mode === 'image') s.background.mode = 'gradient';
      });
      this.ui.renderSidebar(this.store.getState());
      showToast(t('toastRemovedBg'), 'info');
      return;
    }

    if (st.menu.entries.length > 1) {
      const removed = st.menu.entries[st.menu.selectedIndex];
      this.store.update((s) => {
        s.menu.entries.splice(s.menu.selectedIndex, 1);
        s.menu.selectedIndex = clamp(s.menu.selectedIndex, 0, s.menu.entries.length - 1);
      });
      this.ui.renderSidebar(this.store.getState());
      showToast(t('toastRemovedEntry', { label: removed.label }), 'info');
    }
  }

  toggleCodeOverlay(forceState) {
    const overlay = document.getElementById('codeOverlay');
    const next = typeof forceState === 'boolean' ? forceState : !this.store.ui.codeOpen;
    this.store.ui.codeOpen = next;
    overlay.classList.toggle('open', next);
    if (next) {
      this.ui.renderCodeOverlay(this.store.getState());
    }
  }

  handleToggleCountdown() {
    const running = this.preview.toggleCountdownSimulation();
    this._syncCountdownButton(running);
  }

  handleBackgroundFile(file) {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/bmp'];
    if (!allowed.includes(file.type) && !/\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
      showToast(t('toastUnsupportedImg'), 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        this.store.update((s) => {
          s.background.mode = 'image';
          s.background.imageData = dataUrl;
          s.background.imageName = file.name;
          s.background.imageWidth = img.naturalWidth;
          s.background.imageHeight = img.naturalHeight;
        });
        this.ui.renderSidebar(this.store.getState());
        showToast(t('toastLoadedBg', { name: file.name, w: img.naturalWidth, h: img.naturalHeight }), 'success');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  handleFontFile(file) {
    if (!/\.(ttf|otf)$/i.test(file.name)) {
      showToast(t('toastUnsupportedFont'), 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const fontName = file.name.replace(/\.(ttf|otf)$/i, '');
      this.store.update((s) => {
        s.font.customFontFile = file.name;
        s.font.customFontName = fontName;
        s.font.customFontData = reader.result;
        s.ventoy.font = `fonts/${file.name}`;
      });
      this.ui.renderSidebar(this.store.getState());
      showToast(t('toastLoadedFont', { name: file.name }), 'success');
    };
    reader.readAsDataURL(file);
  }

  handleIconFile(file) {
    if (!this._pendingIconKey) return;
    if (!/\.(png|svg)$/i.test(file.name)) {
      showToast(t('toastUnsupportedIcon'), 'warning');
      return;
    }
    const key = this._pendingIconKey;
    const reader = new FileReader();
    reader.onload = () => {
      this.store.update((s) => {
        s.icons.customIcons[key] = {
          name: file.name,
          mime: file.type || (file.name.endsWith('.svg') ? 'image/svg+xml' : 'image/png'),
          dataUrl: reader.result
        };
      });
      this.ui.renderSidebar(this.store.getState());
      showToast(t('toastUpdatedIcon', { key }), 'success');
    };
    reader.readAsDataURL(file);
  }

  /* ==========================================================================
     DOM Event Wiring
     ========================================================================== */

  _bindToolbar() {
    document.getElementById('projectNameInput').addEventListener('input', (e) => {
      this.store.update((s) => { s.meta.name = e.target.value; }, { coalesceKey: 'meta-name' });
    });

    document.getElementById('btnNewTheme').onclick = () => this.createNewTheme();
    document.getElementById('btnImport').onclick = () => this.triggerImport();
    document.getElementById('btnSaveProject').onclick = () => this.handleSaveProject();
    document.getElementById('btnUndo').onclick = () => this.undo();
    document.getElementById('btnRedo').onclick = () => this.redo();
    document.getElementById('btnRandomize').onclick = () => this.randomizeTheme();
    document.getElementById('btnToggleCode').onclick = () => this.toggleCodeOverlay();
    document.getElementById('btnShareUrl').onclick = () => this.handleShareUrl();
    document.getElementById('btnExportZip').onclick = () => this.handleExportZip();

    // Language Switcher (loaded dynamically from /locals/<code>.json)
    const langSelect = document.getElementById('langSelect');
    if (langSelect) {
      langSelect.addEventListener('change', async (e) => {
        await setLocale(e.target.value);
        this._persistUiPrefs();
        showToast(t('toastLangChanged'), 'info');
      });
    }

    // UI Theme Cycler (Dark -> Light -> High Contrast)
    document.getElementById('btnCycleTheme').onclick = () => {
      const order = ['dark', 'light', 'high-contrast'];
      const next = order[(order.indexOf(this.store.ui.uiTheme) + 1) % order.length];
      this.store.ui.uiTheme = next;
      document.documentElement.setAttribute('data-ui-theme', next);
      this._persistUiPrefs();
      const labelKey = next === 'high-contrast' ? 'uiTheme_highContrast' : `uiTheme_${next}`;
      showToast(t('toastUiTheme', { theme: t(labelKey) }), 'info');
    };

    // Toggle Right Inspector (desktop collapse / tablet drawer)
    document.getElementById('btnToggleInspector').onclick = () => {
      const ws = document.getElementById('workspace');
      if (window.innerWidth <= 1199) {
        ws.classList.toggle('inspector-drawer-open');
      } else {
        ws.classList.toggle('inspector-collapsed');
      }
      setTimeout(() => this.preview.updateScale(), 220);
    };

    // Shortcuts Modal
    const modal = document.getElementById('shortcutsModal');
    document.getElementById('btnShortcuts').onclick = () => modal.classList.add('open');
    document.getElementById('btnCloseShortcuts').onclick = () => modal.classList.remove('open');
    modal.onclick = (e) => {
      if (e.target === modal) modal.classList.remove('open');
    };

    document.getElementById('statusValidationBtn').onclick = () => {
      this.ui.setActiveTab('export');
    };

    document.getElementById('btnCloseCode').onclick = () => this.toggleCodeOverlay(false);
    document.getElementById('btnCopyCode').onclick = () => {
      const text = document.getElementById('codeOutput').textContent;
      navigator.clipboard?.writeText(text);
      showToast(t('toastCopiedCode', { tab: this.store.ui.codeTab }), 'success');
    };
    document.querySelectorAll('[data-code-tab]').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('[data-code-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.store.ui.codeTab = btn.dataset.codeTab;
        this.ui.renderCodeOverlay(this.store.getState());
      };
    });
  }

  _bindSidebarRail() {
    document.querySelectorAll('.rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.ui.setActiveTab(btn.dataset.tab);
      });
    });
  }

  _bindStageBar() {
    const resSel = document.getElementById('resolutionSelect');
    resSel.addEventListener('change', () => {
      this.store.ui.resolution = resSel.value;
      this.preview.setResolution(resSel.value);
      this.store.update((s) => { s.ventoy.gfxmode = resSel.value; }, { recordHistory: false });
      this._persistUiPrefs();
    });

    const zoomSel = document.getElementById('zoomSelect');
    zoomSel.addEventListener('change', () => {
      this.store.ui.zoom = zoomSel.value;
      this.preview.updateScale();
    });

    const gridBtn = document.getElementById('btnToggleGrid');
    gridBtn.onclick = () => {
      this.store.ui.showGrid = !this.store.ui.showGrid;
      this.preview.setGridVisible(this.store.ui.showGrid);
      gridBtn.classList.toggle('btn-primary', this.store.ui.showGrid);
      gridBtn.classList.toggle('btn-ghost', !this.store.ui.showGrid);
    };

    document.getElementById('btnSimCountdown').onclick = () => this.handleToggleCountdown();
  }

  _bindFileInputs() {
    const importInput = document.getElementById('fileImportInput');
    importInput.addEventListener('change', () => {
      if (importInput.files[0]) this.handleImportFile(importInput.files[0]);
      importInput.value = '';
    });

    const bgInput = document.getElementById('fileBgInput');
    bgInput.addEventListener('change', () => {
      if (bgInput.files[0]) this.handleBackgroundFile(bgInput.files[0]);
      bgInput.value = '';
    });

    const fontInput = document.getElementById('fileFontInput');
    fontInput.addEventListener('change', () => {
      if (fontInput.files[0]) this.handleFontFile(fontInput.files[0]);
      fontInput.value = '';
    });

    const iconInput = document.getElementById('fileIconInput');
    iconInput.addEventListener('change', () => {
      if (iconInput.files[0]) this.handleIconFile(iconInput.files[0]);
      iconInput.value = '';
    });
  }

  _bindGlobalDragDrop() {
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      if (e.target.closest('.dropzone')) return;
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (!file) return;
      if (/\.(zip|txt|json)$/i.test(file.name)) {
        this.handleImportFile(file);
      } else if (/\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
        this.handleBackgroundFile(file);
      } else if (/\.(ttf|otf)$/i.test(file.name)) {
        this.handleFontFile(file);
      }
    });
  }

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      const target = e.target;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const ctrl = e.ctrlKey || e.metaKey;

      if (ctrl && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        this.createNewTheme();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        this.triggerImport();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.handleSaveProject();
        return;
      }
      if (ctrl && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        this.handleExportZip();
        return;
      }
      if (ctrl && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isEditingText) {
          e.preventDefault();
          this.undo();
        }
        return;
      }
      if ((ctrl && e.key.toLowerCase() === 'y') || (ctrl && e.shiftKey && e.key.toLowerCase() === 'z')) {
        if (!isEditingText) {
          e.preventDefault();
          this.redo();
        }
        return;
      }

      if (e.key === 'Escape') {
        document.getElementById('shortcutsModal').classList.remove('open');
        this.toggleCodeOverlay(false);
        return;
      }

      if (isEditingText) return;

      if (e.key === 'Delete') {
        e.preventDefault();
        this.handleDeleteSelected();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.preview.moveSelection(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.preview.moveSelection(-1);
      } else if (e.key === '?') {
        e.preventDefault();
        document.getElementById('shortcutsModal').classList.toggle('open');
      }
    });
  }

  _populateMobilePresets() {
    const sel = document.getElementById('mobilePresetSelect');
    if (!sel) return;
    sel.innerHTML = '';
    for (const p of PRESETS) {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.name;
      if (this.store.getState().meta.presetId === p.id) o.selected = true;
      sel.appendChild(o);
    }
    sel.onchange = () => this.applyPreset(sel.value);
  }
}

window.addEventListener('DOMContentLoaded', async () => {
  const app = new VentoyThemeStudioApp();
  window.__ventoyStudio = app;
  await app.init();
});
