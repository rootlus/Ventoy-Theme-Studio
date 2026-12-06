/**
 * ui.js — Contextual Sidebar Panels, Advanced Color Pickers, Right Properties Inspector & Toasts
 */

import {
  hexToRgba,
  rgbaToHex,
  hexToHex6,
  hexToCssRgba,
  normalizeHex,
  clamp
} from './state.js';
import { PRESETS, generateHarmonyPalette } from './presets.js';
import { ICON_PACKS, ICON_KEYS, renderIconMarkup, uiIcon } from './icons.js';
import { validateTheme, estimateExportSizeBytes, formatBytes } from './validators.js';
import { generateThemeTxt, generateVentoyJson } from './parser.js';
import { t } from './i18n.js';

const SYSTEM_FONTS = [
  { label: 'Segoe UI (Windows 11)', value: 'Segoe UI, Inter, system-ui, sans-serif' },
  { label: 'Inter / System Sans', value: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' },
  { label: 'Ubuntu Sans', value: 'Ubuntu, Inter, system-ui, sans-serif' },
  { label: 'JetBrains Mono / Code', value: 'JetBrains Mono, Cascadia Code, monospace' },
  { label: 'Courier / Classic Terminal', value: 'Courier New, monospace' },
  { label: 'Georgia / Editorial Serif', value: 'Georgia, Times New Roman, serif' }
];

const COLOR_KEYS = [
  'background',
  'menu',
  'menuSelected',
  'menuBorder',
  'text',
  'highlight',
  'progressBar',
  'countdown',
  'helpText'
];

export function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, duration);
}

export class StudioUI {
  constructor(store, actions) {
    this.store = store;
    this.actions = actions;

    this.sidebarTitle = document.getElementById('sidebarTitle');
    this.sidebarBadge = document.getElementById('sidebarBadge');
    this.sidebarContent = document.getElementById('sidebarContent');
    this.inspectorBadge = document.getElementById('inspectorSelectionBadge');
    this.inspectorContent = document.getElementById('inspectorContent');
    this.codeOutput = document.getElementById('codeOutput');
    this.projectNameInput = document.getElementById('projectNameInput');
  }

  renderAll(state) {
    if (document.activeElement !== this.projectNameInput) {
      this.projectNameInput.value = state.meta.name;
    }
    this._updateSidebarHeader(this.store.ui.activeTab);
    this.renderSidebar(state);
    this.renderInspector(state);
    this.renderStatusBar(state);
    if (this.store.ui.codeOpen) {
      this.renderCodeOverlay(state);
    }
  }

  renderCodeOverlay(state) {
    this.codeOutput.textContent =
      this.store.ui.codeTab === 'ventoy.json'
        ? generateVentoyJson(state)
        : generateThemeTxt(state);
  }

  renderStatusBar(state) {
    const val = validateTheme(state);
    const valDot = document.getElementById('statusValidationDot');
    const valText = document.getElementById('statusValidationText');
    if (val.valid) {
      valDot.className = 'dot dot-ok';
      valText.textContent = t('themeValid');
    } else {
      valDot.className = 'dot dot-warn';
      valText.textContent =
        val.warningCount > 1
          ? t('warningsCount', { count: val.warningCount })
          : t('warningCount', { count: val.warningCount });
    }

    const est = estimateExportSizeBytes(state);
    document.getElementById('statusExportSize').textContent = t('exportSize', { size: formatBytes(est) });

    const entry = state.menu.entries[state.menu.selectedIndex];
    document.getElementById('statusSelectedEntry').textContent = t('selectedStatus', {
      label: entry ? entry.label : t('none')
    });
  }

  _updateSidebarHeader(tabId) {
    this.sidebarTitle.textContent = t(`tab_${tabId}`);
    this.sidebarBadge.textContent = t(`badge_${tabId}`);
  }

  setActiveTab(tabId) {
    this.store.ui.activeTab = tabId;
    document.querySelectorAll('.rail-btn').forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    this._updateSidebarHeader(tabId);
    this.renderSidebar(this.store.getState());
  }

  renderSidebar(state) {
    const tab = this.store.ui.activeTab;
    const el = this.sidebarContent;
    el.innerHTML = '';

    switch (tab) {
      case 'presets':
        this._buildPresetsTab(el, state);
        break;
      case 'background':
        this._buildBackgroundTab(el, state);
        break;
      case 'fonts':
        this._buildFontsTab(el, state);
        break;
      case 'colors':
        this._buildColorsTab(el, state);
        break;
      case 'icons':
        this._buildIconsTab(el, state);
        break;
      case 'menu':
        this._buildMenuTab(el, state);
        break;
      case 'animation':
        this._buildAnimationTab(el, state);
        break;
      case 'options':
        this._buildOptionsTab(el, state);
        break;
      case 'export':
        this._buildExportTab(el, state);
        break;
    }
  }

  /* ==========================================================================
     1. PRESETS TAB
     ========================================================================== */
  _buildPresetsTab(container, state) {
    const actionBar = document.createElement('div');
    actionBar.className = 'field-row';
    actionBar.innerHTML = `
      <button class="btn btn-sm" id="sbRandomTheme">${uiIcon('shuffle', 14)}<span>${escapeHtml(t('randomThemeBtn'))}</span></button>
      <button class="btn btn-sm" id="sbImportTheme">${uiIcon('folder', 14)}<span>${escapeHtml(t('importFileBtn'))}</span></button>
    `;
    actionBar.querySelector('#sbRandomTheme').onclick = () => this.actions.randomizeTheme();
    actionBar.querySelector('#sbImportTheme').onclick = () => this.actions.triggerImport();
    container.appendChild(actionBar);

    const grid = document.createElement('div');
    grid.className = 'presets-grid';

    for (const p of PRESETS) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'preset-card' + (state.meta.presetId === p.id ? ' active' : '');
      const bg = p.patch.background;
      const col = p.patch.colors;
      const bgStyle =
        bg.mode === 'gradient'
          ? `linear-gradient(135deg, ${bg.gradientStart}, ${bg.gradientMid}, ${bg.gradientEnd})`
          : hexToCssRgba(col.background);

      card.innerHTML = `
        <div class="preset-preview" style="background: ${bgStyle};">
          <div class="preset-mini-menu" style="background:${hexToCssRgba(col.menu)}; border: 1px solid ${hexToCssRgba(col.menuBorder)};">
            <div class="preset-mini-bar" style="background:${hexToCssRgba(col.menuSelected)}; width: 90%;"></div>
            <div class="preset-mini-bar" style="background:${hexToCssRgba(col.text)}; opacity: 0.4; width: 65%;"></div>
            <div class="preset-mini-bar" style="background:${hexToCssRgba(col.text)}; opacity: 0.3; width: 75%;"></div>
          </div>
        </div>
        <div class="preset-info">
          <span>${p.name}</span>
          <span class="preset-tag">${p.tag}</span>
        </div>
      `;
      card.onclick = () => this.actions.applyPreset(p.id);
      grid.appendChild(card);
    }

    container.appendChild(grid);
  }

  /* ==========================================================================
     2. BACKGROUND TAB
     ========================================================================== */
  _buildBackgroundTab(container, state) {
    const bg = state.background;

    container.appendChild(
      this._createCard(t('bgModeCard'), (body) => {
        const seg = this._createSegmented(
          [
            { value: 'image', label: t('modeImage') },
            { value: 'gradient', label: t('modeGradient') },
            { value: 'solid', label: t('modeSolid') }
          ],
          bg.mode,
          (val) => {
            this.store.update((s) => { s.background.mode = val; });
            this.renderSidebar(this.store.getState());
          }
        );
        body.appendChild(seg);
      })
    );

    container.appendChild(
      this._createCard(t('bgImageCard'), (body) => {
        if (bg.imageData) {
          const thumb = document.createElement('div');
          thumb.className = 'bg-thumb-wrap';
          thumb.innerHTML = `
            <img src="${bg.imageData}" alt="${escapeHtml(t('bgImageCard'))}" />
            <div class="bg-thumb-meta">
              <span>${escapeHtml(bg.imageName || 'background.png')}</span>
              <span>${bg.imageWidth ? `${bg.imageWidth}×${bg.imageHeight}` : ''}</span>
            </div>
          `;
          body.appendChild(thumb);

          const btns = document.createElement('div');
          btns.className = 'field-row';
          btns.innerHTML = `
            <button class="btn btn-sm" id="btnReplaceBg">${escapeHtml(t('replaceImage'))}</button>
            <button class="btn btn-danger btn-sm" id="btnRemoveBg">${escapeHtml(t('remove'))}</button>
          `;
          btns.querySelector('#btnReplaceBg').onclick = () => this.actions.triggerBgUpload();
          btns.querySelector('#btnRemoveBg').onclick = () => {
            this.store.update((s) => {
              s.background.imageData = null;
              s.background.imageName = '';
              if (s.background.mode === 'image') s.background.mode = 'gradient';
            });
            this.renderSidebar(this.store.getState());
          };
          body.appendChild(btns);
        } else {
          const dz = document.createElement('div');
          dz.className = 'dropzone';
          dz.tabIndex = 0;
          dz.setAttribute('role', 'button');
          dz.setAttribute('aria-label', t('dropBgTitle'));
          dz.innerHTML = `
            <div class="dropzone-title">${escapeHtml(t('dropBgTitle'))}</div>
            <div class="dropzone-sub">${escapeHtml(t('dropBgSub'))}</div>
          `;
          dz.onclick = () => this.actions.triggerBgUpload();
          dz.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') this.actions.triggerBgUpload(); };
          dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('drag-over'); };
          dz.ondragleave = () => dz.classList.remove('drag-over');
          dz.ondrop = (e) => {
            e.preventDefault();
            dz.classList.remove('drag-over');
            const f = e.dataTransfer.files[0];
            if (f) this.actions.handleBgFile(f);
          };
          body.appendChild(dz);
        }
      })
    );

    if (bg.mode === 'gradient') {
      container.appendChild(
        this._createCard(t('gradientCard'), (body) => {
          body.appendChild(
            this._createSegmented(
              [
                { value: 'linear', label: t('linear') },
                { value: 'radial', label: t('radial') }
              ],
              bg.gradientType,
              (val) => {
                this.store.update((s) => { s.background.gradientType = val; });
                this.renderSidebar(this.store.getState());
              }
            )
          );

          if (bg.gradientType === 'linear') {
            body.appendChild(
              this._createSlider(t('angle'), bg.gradientAngle, 0, 360, 1, '°', 'bg-grad-angle', (v) => {
                this.store.update((s) => { s.background.gradientAngle = v; }, { coalesceKey: 'bg-grad-angle' });
              })
            );
          }

          const row = document.createElement('div');
          row.className = 'field-row-3';
          const stops = [
            { key: 'gradientStart', label: t('gradStart') },
            { key: 'gradientMid', label: t('gradMid') },
            { key: 'gradientEnd', label: t('gradEnd') }
          ];
          for (const st of stops) {
            const box = document.createElement('div');
            box.className = 'field';
            box.innerHTML = `<label class="field-label">${escapeHtml(st.label)}</label>`;
            const inp = document.createElement('input');
            inp.type = 'color';
            inp.className = 'input';
            inp.style.height = '28px';
            inp.style.padding = '2px';
            inp.value = hexToHex6(bg[st.key]);
            inp.oninput = (e) => {
              this.store.update((s) => { s.background[st.key] = e.target.value; }, { coalesceKey: `bg-${st.key}` });
            };
            box.appendChild(inp);
            row.appendChild(box);
          }
          body.appendChild(row);
        })
      );
    }

    container.appendChild(
      this._createCard(t('sizingCard'), (body) => {
        body.appendChild(
          this._createSegmented(
            [
              { value: 'fill', label: t('fitFill') },
              { value: 'fit', label: t('fitFit') },
              { value: 'stretch', label: t('fitStretch') },
              { value: 'center', label: t('fitCenter') }
            ],
            bg.fitMode,
            (val) => this.store.update((s) => { s.background.fitMode = val; })
          )
        );
        body.appendChild(
          this._createSlider(t('scale'), bg.scale, 50, 200, 1, '%', 'bg-scale', (v) =>
            this.store.update((s) => { s.background.scale = v; }, { coalesceKey: 'bg-scale' })
          )
        );
        body.appendChild(
          this._createSlider(t('posX'), bg.positionX, 0, 100, 1, '%', 'bg-posx', (v) =>
            this.store.update((s) => { s.background.positionX = v; }, { coalesceKey: 'bg-posx' })
          )
        );
        body.appendChild(
          this._createSlider(t('posY'), bg.positionY, 0, 100, 1, '%', 'bg-posy', (v) =>
            this.store.update((s) => { s.background.positionY = v; }, { coalesceKey: 'bg-posy' })
          )
        );
      })
    );

    container.appendChild(
      this._createCard(t('adjustmentsCard'), (body) => {
        body.appendChild(
          this._createSlider(t('blur'), bg.blur, 0, 30, 1, 'px', 'bg-blur', (v) =>
            this.store.update((s) => { s.background.blur = v; }, { coalesceKey: 'bg-blur' })
          )
        );
        body.appendChild(
          this._createSlider(t('brightness'), bg.brightness, 20, 200, 1, '%', 'bg-bright', (v) =>
            this.store.update((s) => { s.background.brightness = v; }, { coalesceKey: 'bg-bright' })
          )
        );
        body.appendChild(
          this._createSlider(t('contrast'), bg.contrast, 20, 200, 1, '%', 'bg-contrast', (v) =>
            this.store.update((s) => { s.background.contrast = v; }, { coalesceKey: 'bg-contrast' })
          )
        );
        body.appendChild(
          this._createSlider(t('saturation'), bg.saturation, 0, 200, 1, '%', 'bg-sat', (v) =>
            this.store.update((s) => { s.background.saturation = v; }, { coalesceKey: 'bg-sat' })
          )
        );
        body.appendChild(
          this._createSlider(t('opacity'), bg.opacity, 0, 100, 1, '%', 'bg-opacity', (v) =>
            this.store.update((s) => { s.background.opacity = v; }, { coalesceKey: 'bg-opacity' })
          )
        );
        const resetBtn = document.createElement('button');
        resetBtn.className = 'btn btn-ghost btn-sm';
        resetBtn.textContent = t('resetAdjustments');
        resetBtn.onclick = () => {
          this.store.update((s) => {
            s.background.blur = 0;
            s.background.brightness = 100;
            s.background.contrast = 100;
            s.background.saturation = 100;
            s.background.opacity = 100;
            s.background.scale = 100;
            s.background.positionX = 50;
            s.background.positionY = 50;
          });
          this.renderSidebar(this.store.getState());
        };
        body.appendChild(resetBtn);
      })
    );
  }

  /* ==========================================================================
     3. FONTS TAB
     ========================================================================== */
  _buildFontsTab(container, state) {
    const f = state.font;

    container.appendChild(
      this._createCard(t('fontFamilyCard'), (body) => {
        const selWrap = document.createElement('div');
        selWrap.className = 'field';
        selWrap.innerHTML = `<label class="field-label">${escapeHtml(t('systemFont'))}</label>`;
        const sel = document.createElement('select');
        sel.className = 'select';
        for (const opt of SYSTEM_FONTS) {
          const o = document.createElement('option');
          o.value = opt.value;
          o.textContent = opt.label;
          if (f.family === opt.value) o.selected = true;
          sel.appendChild(o);
        }
        sel.onchange = (e) => this.store.update((s) => { s.font.family = e.target.value; });
        selWrap.appendChild(sel);
        body.appendChild(selWrap);

        if (f.customFontFile) {
          const info = document.createElement('div');
          info.className = 'field-inline';
          info.innerHTML = `
            <span class="badge badge-ok">${escapeHtml(f.customFontFile)}</span>
            <button class="btn btn-danger btn-sm" id="btnRemoveFont">${escapeHtml(t('remove'))}</button>
          `;
          info.querySelector('#btnRemoveFont').onclick = () => {
            this.store.update((s) => {
              s.font.customFontFile = '';
              s.font.customFontName = '';
              s.font.customFontData = null;
              s.ventoy.font = 'fonts/default.pf2';
            });
            this.renderSidebar(this.store.getState());
          };
          body.appendChild(info);
        }

        const upBtn = document.createElement('button');
        upBtn.className = 'btn btn-sm btn-block';
        upBtn.textContent = f.customFontFile ? t('replaceFontBtn') : t('uploadFontBtn');
        upBtn.onclick = () => this.actions.triggerFontUpload();
        body.appendChild(upBtn);
      })
    );

    container.appendChild(
      this._createCard(t('typographyCard'), (body) => {
        body.appendChild(
          this._createSlider(t('menuFontSize'), f.size, 10, 42, 1, 'px', 'font-size', (v) =>
            this.store.update((s) => { s.font.size = v; }, { coalesceKey: 'font-size' })
          )
        );
        body.appendChild(
          this._createSlider(t('titleFontSize'), f.titleSize, 14, 64, 1, 'px', 'font-title-size', (v) =>
            this.store.update((s) => { s.font.titleSize = v; }, { coalesceKey: 'font-title-size' })
          )
        );
        body.appendChild(
          this._createSlider(t('letterSpacing'), f.letterSpacing, -2, 10, 0.2, 'px', 'font-ls', (v) =>
            this.store.update((s) => { s.font.letterSpacing = v; }, { coalesceKey: 'font-ls' })
          )
        );
        body.appendChild(
          this._createToggle(t('bold'), f.bold, (v) => this.store.update((s) => { s.font.bold = v; }))
        );
        body.appendChild(
          this._createToggle(t('italic'), f.italic, (v) => this.store.update((s) => { s.font.italic = v; }))
        );
      })
    );

    container.appendChild(
      this._createCard(t('shadowOutlineCard'), (body) => {
        body.appendChild(
          this._createToggle(t('textShadow'), f.shadow.enabled, (v) => {
            this.store.update((s) => { s.font.shadow.enabled = v; });
            this.renderSidebar(this.store.getState());
          })
        );
        if (f.shadow.enabled) {
          body.appendChild(
            this._createSlider(t('shadowBlur'), f.shadow.blur, 0, 24, 1, 'px', 'sh-blur', (v) =>
              this.store.update((s) => { s.font.shadow.blur = v; }, { coalesceKey: 'sh-blur' })
            )
          );
          const row = document.createElement('div');
          row.className = 'field-row';
          row.appendChild(
            this._createSlider(t('offsetX'), f.shadow.offsetX, -10, 10, 1, 'px', 'sh-x', (v) =>
              this.store.update((s) => { s.font.shadow.offsetX = v; }, { coalesceKey: 'sh-x' })
            )
          );
          row.appendChild(
            this._createSlider(t('offsetY'), f.shadow.offsetY, -10, 10, 1, 'px', 'sh-y', (v) =>
              this.store.update((s) => { s.font.shadow.offsetY = v; }, { coalesceKey: 'sh-y' })
            )
          );
          body.appendChild(row);
        }

        body.appendChild(
          this._createToggle(t('textOutline'), f.outline.enabled, (v) => {
            this.store.update((s) => { s.font.outline.enabled = v; });
            this.renderSidebar(this.store.getState());
          })
        );
        if (f.outline.enabled) {
          body.appendChild(
            this._createSlider(t('outlineWidth'), f.outline.width, 0.5, 4, 0.5, 'px', 'out-w', (v) =>
              this.store.update((s) => { s.font.outline.width = v; }, { coalesceKey: 'out-w' })
            )
          );
          const colRow = document.createElement('div');
          colRow.className = 'field-inline';
          colRow.innerHTML = `<span class="field-label">${escapeHtml(t('outlineColor'))}</span>`;
          const inp = document.createElement('input');
          inp.type = 'color';
          inp.value = hexToHex6(f.outline.color);
          inp.oninput = (e) => this.store.update((s) => { s.font.outline.color = e.target.value + 'ff'; }, { coalesceKey: 'out-col' });
          colRow.appendChild(inp);
          body.appendChild(colRow);
        }
      })
    );
  }

  /* ==========================================================================
     4. COLORS TAB (Every color has Picker + HEX + R/G/B + Alpha)
     ========================================================================== */
  _buildColorsTab(container, state) {
    container.appendChild(
      this._createCard(t('smartPaletteCard'), (body) => {
        const genBtn = document.createElement('button');
        genBtn.className = 'btn btn-sm btn-block';
        genBtn.innerHTML = `${uiIcon('sparkles', 14)}<span>${escapeHtml(t('genPaletteBtn'))}</span>`;
        genBtn.onclick = () => {
          const pal = generateHarmonyPalette();
          this.store.update((s) => {
            s.colors = { ...s.colors, ...pal.colors };
            s.background.gradientStart = pal.gradientStart;
            s.background.gradientMid = pal.gradientMid;
            s.background.gradientEnd = pal.gradientEnd;
          });
          this.renderSidebar(this.store.getState());
          showToast(t('toastPaletteApplied'), 'success');
        };
        body.appendChild(genBtn);
      })
    );

    for (const key of COLOR_KEYS) {
      container.appendChild(
        this._createColorControl(t(`col_${key}`), state.colors[key], `color-${key}`, (nextHex8) => {
          this.store.update(
            (s) => {
              s.colors[key] = nextHex8;
            },
            { coalesceKey: `color-${key}` }
          );
        })
      );
    }
  }

  _createColorControl(label, hex8, coalesceKey, onChange) {
    const rgba = hexToRgba(hex8);
    const card = document.createElement('div');
    card.className = 'color-card';

    card.innerHTML = `
      <div class="color-header">
        <div class="color-swatch-wrap">
          <div class="color-swatch" title="${escapeHtml(label)}">
            <div class="color-swatch-fill" style="background:${hexToCssRgba(hex8)};"></div>
            <input type="color" value="${hexToHex6(hex8)}" aria-label="${escapeHtml(label)}" />
          </div>
          <span class="color-name">${escapeHtml(label)}</span>
        </div>
        <input type="text" class="input color-hex-input" value="${normalizeHex(hex8) || '#000000ff'}" aria-label="${escapeHtml(label)} HEX" maxlength="9" />
      </div>
      <div class="color-channels">
        <div class="channel-box">
          <input type="number" class="input ch-r" min="0" max="255" value="${rgba.r}" aria-label="${escapeHtml(label)} R" />
          <label>R</label>
        </div>
        <div class="channel-box">
          <input type="number" class="input ch-g" min="0" max="255" value="${rgba.g}" aria-label="${escapeHtml(label)} G" />
          <label>G</label>
        </div>
        <div class="channel-box">
          <input type="number" class="input ch-b" min="0" max="255" value="${rgba.b}" aria-label="${escapeHtml(label)} B" />
          <label>B</label>
        </div>
        <div class="channel-box">
          <input type="number" class="input ch-a" min="0" max="1" step="0.05" value="${rgba.a}" aria-label="${escapeHtml(label)} A" />
          <label>A</label>
        </div>
      </div>
    `;

    const fill = card.querySelector('.color-swatch-fill');
    const picker = card.querySelector('input[type="color"]');
    const hexInput = card.querySelector('.color-hex-input');
    const rInp = card.querySelector('.ch-r');
    const gInp = card.querySelector('.ch-g');
    const bInp = card.querySelector('.ch-b');
    const aInp = card.querySelector('.ch-a');

    const syncLocal = (nextHex) => {
      const c = hexToRgba(nextHex);
      fill.style.background = hexToCssRgba(nextHex);
      picker.value = hexToHex6(nextHex);
      hexInput.value = nextHex;
      rInp.value = c.r;
      gInp.value = c.g;
      bInp.value = c.b;
      aInp.value = c.a;
      onChange(nextHex);
    };

    picker.addEventListener('input', () => {
      const a = clamp(parseFloat(aInp.value) || 0, 0, 1);
      const { r, g, b } = hexToRgba(picker.value);
      syncLocal(rgbaToHex(r, g, b, a));
    });

    hexInput.addEventListener('change', () => {
      const norm = normalizeHex(hexInput.value);
      if (norm) syncLocal(norm);
    });

    const onChannel = () => {
      const r = clamp(parseInt(rInp.value, 10) || 0, 0, 255);
      const g = clamp(parseInt(gInp.value, 10) || 0, 0, 255);
      const b = clamp(parseInt(bInp.value, 10) || 0, 0, 255);
      const a = clamp(parseFloat(aInp.value), 0, 1);
      syncLocal(rgbaToHex(r, g, b, Number.isFinite(a) ? a : 1));
    };

    rInp.addEventListener('input', onChannel);
    gInp.addEventListener('input', onChannel);
    bInp.addEventListener('input', onChannel);
    aInp.addEventListener('input', onChannel);

    return card;
  }

  /* ==========================================================================
     5. ICONS TAB
     ========================================================================== */
  _buildIconsTab(container, state) {
    container.appendChild(
      this._createCard(t('iconPackCard'), (body) => {
        body.appendChild(
          this._createToggle(t('showBootIcons'), state.icons.showIcons, (v) =>
            this.store.update((s) => { s.icons.showIcons = v; })
          )
        );
        body.appendChild(
          this._createSlider(t('iconSize'), state.icons.size, 16, 48, 1, 'px', 'icon-size', (v) =>
            this.store.update((s) => { s.icons.size = v; }, { coalesceKey: 'icon-size' })
          )
        );

        const field = document.createElement('div');
        field.className = 'field';
        field.innerHTML = `<label class="field-label">${escapeHtml(t('builtinIconPack'))}</label>`;
        const sel = document.createElement('select');
        sel.className = 'select';
        for (const pack of ICON_PACKS) {
          const o = document.createElement('option');
          o.value = pack.id;
          o.textContent = t(`pack_${pack.id}`);
          if (state.icons.pack === pack.id) o.selected = true;
          sel.appendChild(o);
        }
        sel.onchange = (e) => {
          this.store.update((s) => { s.icons.pack = e.target.value; });
          this.renderSidebar(this.store.getState());
        };
        field.appendChild(sel);
        body.appendChild(field);
      })
    );

    container.appendChild(
      this._createCard(t('customIconsCard'), (body) => {
        const list = document.createElement('div');
        list.className = 'icon-grid';

        for (const item of ICON_KEYS) {
          const hasCustom = Boolean(state.icons.customIcons && state.icons.customIcons[item.key]);
          const box = document.createElement('div');
          box.className = 'icon-item';
          box.innerHTML = `
            <div class="icon-thumb">${renderIconMarkup(item.key, state.icons)}</div>
            <div class="icon-meta">
              <div class="icon-label">${item.label}</div>
              <div style="display:flex; gap:4px; margin-top:3px;">
                <button class="btn btn-sm" style="height:20px; padding:0 5px; font-size:10px;" data-up="${item.key}">${escapeHtml(t('upload'))}</button>
                ${hasCustom ? `<button class="btn btn-danger btn-sm" style="height:20px; padding:0 5px; font-size:10px;" data-clr="${item.key}" aria-label="${escapeHtml(t('remove'))}">${uiIcon('close', 11)}</button>` : ''}
              </div>
            </div>
          `;
          box.querySelector('[data-up]').onclick = () => this.actions.triggerIconUpload(item.key);
          const clrBtn = box.querySelector('[data-clr]');
          if (clrBtn) {
            clrBtn.onclick = () => {
              this.store.update((s) => { delete s.icons.customIcons[item.key]; });
              this.renderSidebar(this.store.getState());
            };
          }
          list.appendChild(box);
        }
        body.appendChild(list);
      })
    );
  }

  /* ==========================================================================
     6. BOOT MENU TAB
     ========================================================================== */
  _buildMenuTab(container, state) {
    const m = state.menu;

    container.appendChild(
      this._createCard(t('menuTitleCard'), (body) => {
        body.appendChild(
          this._createToggle(t('showTitle'), m.showTitle, (v) =>
            this.store.update((s) => { s.menu.showTitle = v; })
          )
        );
        body.appendChild(
          this._createTextInput(t('titleText'), m.title, 'menu-title', (v) =>
            this.store.update((s) => { s.menu.title = v; }, { coalesceKey: 'menu-title' })
          )
        );
        body.appendChild(
          this._createSegmented(
            [
              { value: 'left', label: t('alignLeft') },
              { value: 'center', label: t('alignCenter') },
              { value: 'right', label: t('alignRight') }
            ],
            m.titleAlign,
            (val) => this.store.update((s) => { s.menu.titleAlign = val; })
          )
        );
        body.appendChild(
          this._createSlider(t('titleTop'), m.titleTop, 1, 30, 1, '%', 'title-top', (v) =>
            this.store.update((s) => { s.menu.titleTop = v; }, { coalesceKey: 'title-top' })
          )
        );
      })
    );

    container.appendChild(
      this._createCard(t('posDimCard'), (body) => {
        const row1 = document.createElement('div');
        row1.className = 'field-row';
        row1.appendChild(
          this._createSlider(t('leftX'), m.left, 0, 80, 1, '%', 'menu-left', (v) =>
            this.store.update((s) => { s.menu.left = v; }, { coalesceKey: 'menu-left' })
          )
        );
        row1.appendChild(
          this._createSlider(t('topY'), m.top, 0, 80, 1, '%', 'menu-top', (v) =>
            this.store.update((s) => { s.menu.top = v; }, { coalesceKey: 'menu-top' })
          )
        );
        body.appendChild(row1);

        const row2 = document.createElement('div');
        row2.className = 'field-row';
        row2.appendChild(
          this._createSlider(t('width'), m.width, 20, 100, 1, '%', 'menu-width', (v) =>
            this.store.update((s) => { s.menu.width = v; }, { coalesceKey: 'menu-width' })
          )
        );
        row2.appendChild(
          this._createSlider(t('height'), m.height, 20, 90, 1, '%', 'menu-height', (v) =>
            this.store.update((s) => { s.menu.height = v; }, { coalesceKey: 'menu-height' })
          )
        );
        body.appendChild(row2);

        const centerBtn = document.createElement('button');
        centerBtn.className = 'btn btn-sm btn-block';
        centerBtn.textContent = t('centerMenuBtn');
        centerBtn.onclick = () => {
          this.store.update((s) => {
            s.menu.left = Math.round((100 - s.menu.width) / 2);
          });
          this.renderSidebar(this.store.getState());
        };
        body.appendChild(centerBtn);
      })
    );

    container.appendChild(
      this._createCard(t('spacingStyleCard'), (body) => {
        const alignField = document.createElement('div');
        alignField.className = 'field';
        alignField.innerHTML = `<label class="field-label">${escapeHtml(t('itemAlignment'))}</label>`;
        alignField.appendChild(
          this._createSegmented(
            [
              { value: 'left', label: t('alignLeft') },
              { value: 'center', label: t('alignCenter') },
              { value: 'right', label: t('alignRight') }
            ],
            m.alignment,
            (val) => this.store.update((s) => { s.menu.alignment = val; })
          )
        );
        body.appendChild(alignField);

        body.appendChild(
          this._createSlider(t('padding'), m.padding, 0, 40, 1, 'px', 'menu-pad', (v) =>
            this.store.update((s) => { s.menu.padding = v; }, { coalesceKey: 'menu-pad' })
          )
        );
        body.appendChild(
          this._createSlider(t('margin'), m.margin, 0, 32, 1, 'px', 'menu-margin', (v) =>
            this.store.update((s) => { s.menu.margin = v; }, { coalesceKey: 'menu-margin' })
          )
        );
        body.appendChild(
          this._createSlider(t('itemHeight'), m.itemHeight, 24, 72, 1, 'px', 'menu-ih', (v) =>
            this.store.update((s) => { s.menu.itemHeight = v; }, { coalesceKey: 'menu-ih' })
          )
        );
        body.appendChild(
          this._createSlider(t('itemSpacing'), m.itemSpacing, 0, 20, 1, 'px', 'menu-isp', (v) =>
            this.store.update((s) => { s.menu.itemSpacing = v; }, { coalesceKey: 'menu-isp' })
          )
        );
        body.appendChild(
          this._createSlider(t('borderRadius'), m.borderRadius, 0, 28, 1, 'px', 'menu-rad', (v) =>
            this.store.update((s) => { s.menu.borderRadius = v; }, { coalesceKey: 'menu-rad' })
          )
        );
        body.appendChild(
          this._createSlider(t('borderWidth'), m.borderWidth, 0, 5, 1, 'px', 'menu-bw', (v) =>
            this.store.update((s) => { s.menu.borderWidth = v; }, { coalesceKey: 'menu-bw' })
          )
        );
        body.appendChild(
          this._createSlider(t('glassBlur'), m.backdropBlur, 0, 32, 1, 'px', 'menu-blur', (v) =>
            this.store.update((s) => { s.menu.backdropBlur = v; }, { coalesceKey: 'menu-blur' })
          )
        );
        body.appendChild(
          this._createToggle(t('showScrollbar'), m.showScrollbar, (v) =>
            this.store.update((s) => { s.menu.showScrollbar = v; })
          )
        );
      })
    );

    container.appendChild(
      this._createCard(t('previewEntriesCard'), (body) => {
        const list = document.createElement('div');
        list.className = 'entry-list';
        m.entries.forEach((entry, idx) => {
          const row = document.createElement('div');
          row.className = 'entry-row' + (idx === m.selectedIndex ? ' selected' : '');

          const inp = document.createElement('input');
          inp.type = 'text';
          inp.value = entry.label;
          inp.setAttribute('aria-label', `Boot entry ${idx + 1}`);
          inp.onfocus = () => {
            this.store.update((s) => { s.menu.selectedIndex = idx; }, { recordHistory: false });
          };
          inp.oninput = (e) => {
            this.store.update((s) => { s.menu.entries[idx].label = e.target.value; }, { coalesceKey: `entry-${idx}` });
          };

          const iconSel = document.createElement('select');
          iconSel.className = 'select select-compact';
          iconSel.style.width = '82px';
          for (const ik of ICON_KEYS) {
            const o = document.createElement('option');
            o.value = ik.key;
            o.textContent = ik.key;
            if (entry.iconKey === ik.key) o.selected = true;
            iconSel.appendChild(o);
          }
          iconSel.onchange = (e) => {
            this.store.update((s) => { s.menu.entries[idx].iconKey = e.target.value; });
          };

          const delBtn = document.createElement('button');
          delBtn.className = 'btn btn-ghost btn-sm';
          delBtn.innerHTML = uiIcon('close', 13);
          delBtn.setAttribute('aria-label', t('removeEntry'));
          delBtn.title = t('removeEntry');
          delBtn.onclick = () => {
            if (m.entries.length <= 1) return showToast(t('atLeastOneEntry'), 'warning');
            this.store.update((s) => {
              s.menu.entries.splice(idx, 1);
              s.menu.selectedIndex = clamp(s.menu.selectedIndex, 0, s.menu.entries.length - 1);
            });
            this.renderSidebar(this.store.getState());
          };

          row.append(inp, iconSel, delBtn);
          list.appendChild(row);
        });
        body.appendChild(list);

        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-block';
        addBtn.textContent = t('addBootEntry');
        addBtn.onclick = () => {
          this.store.update((s) => {
            s.menu.entries.push({
              id: 'custom_' + Date.now(),
              label: 'Custom OS ISO',
              iconKey: 'generic',
              iso: 'custom.iso'
            });
            s.menu.selectedIndex = s.menu.entries.length - 1;
          });
          this.renderSidebar(this.store.getState());
        };
        body.appendChild(addBtn);
      })
    );
  }

  /* ==========================================================================
     7. ANIMATION & FX TAB
     ========================================================================== */
  _buildAnimationTab(container, state) {
    const a = state.animation;
    container.appendChild(
      this._createCard(t('animBgCard'), (body) => {
        const effects = ['none', 'pan', 'particles', 'matrix', 'aurora', 'scanlines'];
        const sel = document.createElement('select');
        sel.className = 'select';
        for (const ef of effects) {
          const o = document.createElement('option');
          o.value = ef;
          o.textContent = t(`fx_${ef}`);
          if (a.bgEffect === ef) o.selected = true;
          sel.appendChild(o);
        }
        sel.onchange = (e) => this.store.update((s) => { s.animation.bgEffect = e.target.value; });
        body.appendChild(sel);
      })
    );

    container.appendChild(
      this._createCard(t('interactionCard'), (body) => {
        body.appendChild(
          this._createSlider(t('selectionSpeed'), a.selectionSpeed, 0, 400, 10, 'ms', 'anim-speed', (v) =>
            this.store.update((s) => { s.animation.selectionSpeed = v; }, { coalesceKey: 'anim-speed' })
          )
        );
        const simBtn = document.createElement('button');
        simBtn.className = 'btn btn-sm btn-block';
        simBtn.innerHTML = a.countdownRunning
          ? `${uiIcon('stop', 13)}<span>${escapeHtml(t('stopTimerBtn'))}</span>`
          : `${uiIcon('play', 13)}<span>${escapeHtml(t('startTimerBtn'))}</span>`;
        simBtn.onclick = () => {
          this.actions.toggleCountdown();
          this.renderSidebar(this.store.getState());
        };
        body.appendChild(simBtn);
      })
    );
  }

  /* ==========================================================================
     8. VENTOY OPTIONS TAB
     ========================================================================== */
  _buildOptionsTab(container, state) {
    const v = state.ventoy;

    container.appendChild(
      this._createCard(t('coreVentoyCard'), (body) => {
        const modeField = document.createElement('div');
        modeField.className = 'field';
        modeField.innerHTML = `<label class="field-label">display_mode</label>`;
        const modeSel = document.createElement('select');
        modeSel.className = 'select';
        for (const opt of ['GUI', 'CLI', 'serial', 'serial_console']) {
          const o = document.createElement('option');
          o.value = opt;
          o.textContent = opt;
          if (v.display_mode === opt) o.selected = true;
          modeSel.appendChild(o);
        }
        modeSel.onchange = (e) => this.store.update((s) => { s.ventoy.display_mode = e.target.value; });
        modeField.appendChild(modeSel);
        body.appendChild(modeField);

        body.appendChild(
          this._createTextInput('gfxmode', v.gfxmode, 'v-gfxmode', (val) =>
            this.store.update((s) => { s.ventoy.gfxmode = val; }, { coalesceKey: 'v-gfxmode' })
          )
        );
        body.appendChild(
          this._createSlider(t('timeoutSec'), v.timeout, 0, 60, 1, 's', 'v-timeout', (val) =>
            this.store.update((s) => {
              s.ventoy.timeout = val;
              s.animation.countdownCurrent = val;
            }, { coalesceKey: 'v-timeout' })
          )
        );
        body.appendChild(
          this._createTextInput('language', v.language, 'v-lang', (val) =>
            this.store.update((s) => { s.ventoy.language = val; }, { coalesceKey: 'v-lang' })
          )
        );
        body.appendChild(
          this._createTextInput('serial', v.serial, 'v-serial', (val) =>
            this.store.update((s) => { s.ventoy.serial = val; }, { coalesceKey: 'v-serial' })
          )
        );
        body.appendChild(
          this._createTextInput(t('bgFilename'), v.background, 'v-bg', (val) =>
            this.store.update((s) => { s.ventoy.background = val; }, { coalesceKey: 'v-bg' })
          )
        );
        body.appendChild(
          this._createTextInput(t('iconDir'), v.icon, 'v-icon', (val) =>
            this.store.update((s) => { s.ventoy.icon = val; }, { coalesceKey: 'v-icon' })
          )
        );
        body.appendChild(
          this._createTextInput(t('fontPath'), v.font, 'v-font', (val) =>
            this.store.update((s) => { s.ventoy.font = val; }, { coalesceKey: 'v-font' })
          )
        );
        body.appendChild(
          this._createTextInput('help_text', v.help_text, 'v-help', (val) =>
            this.store.update((s) => { s.ventoy.help_text = val; }, { coalesceKey: 'v-help' })
          )
        );

        const row = document.createElement('div');
        row.className = 'field-row';
        row.appendChild(
          this._createTextInput('ventoy_left', v.ventoy_left, 'v-vleft', (val) =>
            this.store.update((s) => { s.ventoy.ventoy_left = val; }, { coalesceKey: 'v-vleft' })
          )
        );
        row.appendChild(
          this._createTextInput('ventoy_top', v.ventoy_top, 'v-vtop', (val) =>
            this.store.update((s) => { s.ventoy.ventoy_top = val; }, { coalesceKey: 'v-vtop' })
          )
        );
        body.appendChild(row);

        body.appendChild(
          this._createToggle(t('showProgress'), v.show_progress, (val) =>
            this.store.update((s) => { s.ventoy.show_progress = val; })
          )
        );
        body.appendChild(
          this._createToggle(t('showHelpBar'), v.show_help, (val) =>
            this.store.update((s) => { s.ventoy.show_help = val; })
          )
        );
        body.appendChild(
          this._createToggle(t('showVentoyVer'), v.show_ventoy_ver, (val) =>
            this.store.update((s) => { s.ventoy.show_ventoy_ver = val; })
          )
        );
      })
    );

    container.appendChild(
      this._createCard(t('customPropsCard'), (body) => {
        const list = state.unknownOptions || [];
        if (list.length === 0) {
          const hint = document.createElement('div');
          hint.className = 'dropzone-sub';
          hint.textContent = t('customPropsHint');
          body.appendChild(hint);
        }

        list.forEach((opt, idx) => {
          const row = document.createElement('div');
          row.className = 'kv-row';
          row.innerHTML = `
            <input class="input input-mono" placeholder="${escapeHtml(t('keyPlaceholder'))}" value="${escapeHtml(opt.key)}" />
            <input class="input input-mono" placeholder="${escapeHtml(t('valuePlaceholder'))}" value="${escapeHtml(opt.value)}" />
            <button class="btn btn-ghost btn-sm" title="${escapeHtml(t('remove'))}" aria-label="${escapeHtml(t('remove'))}">${uiIcon('close', 13)}</button>
          `;
          const [kInp, vInp, rmBtn] = row.children;
          kInp.oninput = (e) => this.store.update((s) => { s.unknownOptions[idx].key = e.target.value; }, { coalesceKey: `unk-k-${idx}` });
          vInp.oninput = (e) => this.store.update((s) => { s.unknownOptions[idx].value = e.target.value; }, { coalesceKey: `unk-v-${idx}` });
          rmBtn.onclick = () => {
            this.store.update((s) => { s.unknownOptions.splice(idx, 1); });
            this.renderSidebar(this.store.getState());
          };
          body.appendChild(row);
        });

        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-sm btn-block';
        addBtn.textContent = t('addCustomProp');
        addBtn.onclick = () => {
          this.store.update((s) => {
            s.unknownOptions.push({ key: 'custom-option', value: 'true', section: 'global' });
          });
          this.renderSidebar(this.store.getState());
        };
        body.appendChild(addBtn);
      })
    );
  }

  /* ==========================================================================
     9. EXPORT & VALIDATE TAB
     ========================================================================== */
  _buildExportTab(container, state) {
    const validation = validateTheme(state);

    container.appendChild(
      this._createCard(t('validationCard'), (body) => {
        const list = document.createElement('div');
        list.className = 'validation-list';

        if (validation.items.length === 0) {
          const ok = document.createElement('div');
          ok.className = 'validation-item ok';
          ok.innerHTML = `${uiIcon('check', 15)}<span>${escapeHtml(t('validationAllOk'))}</span>`;
          list.appendChild(ok);
        } else {
          for (const item of validation.items) {
            const row = document.createElement('div');
            row.className = 'validation-item';
            row.innerHTML = `${uiIcon('warning', 15)}<span><strong>${escapeHtml(item.category)}:</strong> ${escapeHtml(item.message)}</span>`;
            list.appendChild(row);
          }
          const note = document.createElement('div');
          note.className = 'dropzone-sub';
          note.textContent = t('validationAdvisory');
          list.appendChild(note);
        }
        body.appendChild(list);
      })
    );

    container.appendChild(
      this._createCard(t('exportCard'), (body) => {
        const est = formatBytes(estimateExportSizeBytes(state));
        const info = document.createElement('div');
        info.className = 'dropzone-sub';
        info.innerHTML = t('exportDesc', { size: est });
        body.appendChild(info);

        const expZipBtn = document.createElement('button');
        expZipBtn.className = 'btn btn-primary btn-block';
        expZipBtn.innerHTML = `${uiIcon('download', 15)}<span>${escapeHtml(t('exportZipBtn'))}</span>`;
        expZipBtn.onclick = () => this.actions.exportZip();
        body.appendChild(expZipBtn);

        const row = document.createElement('div');
        row.className = 'field-row';
        row.innerHTML = `
          <button class="btn btn-sm" id="sbSaveJson">${escapeHtml(t('saveJsonBtn'))}</button>
          <button class="btn btn-sm" id="sbShareLink">${escapeHtml(t('copyShareBtn'))}</button>
        `;
        row.querySelector('#sbSaveJson').onclick = () => this.actions.saveProject();
        row.querySelector('#sbShareLink').onclick = () => this.actions.shareUrl();
        body.appendChild(row);

        const viewCodeBtn = document.createElement('button');
        viewCodeBtn.className = 'btn btn-ghost btn-sm btn-block';
        viewCodeBtn.textContent = t('inspectCodeBtn');
        viewCodeBtn.onclick = () => this.actions.toggleCode(true);
        body.appendChild(viewCodeBtn);
      })
    );

    container.appendChild(this._createInstallGuideCard());
  }

  /* ==========================================================================
     RIGHT PROPERTIES INSPECTOR
     ========================================================================== */
  renderInspector(state) {
    const sel = this.store.ui.selectedElement || 'menu';
    const selLabel = t(`el_${sel}`);
    this.inspectorBadge.textContent = selLabel;

    const el = this.inspectorContent;
    el.innerHTML = '';

    if (sel === 'title') {
      el.appendChild(
        this._createCard(t('selectedPrefix', { name: selLabel }), (body) => {
          body.appendChild(
            this._createTextInput(t('titleText'), state.menu.title, 'ins-title', (v) =>
              this.store.update((s) => { s.menu.title = v; }, { coalesceKey: 'ins-title' })
            )
          );
          body.appendChild(
            this._createSlider(t('fontSize'), state.font.titleSize, 14, 64, 1, 'px', 'ins-tsize', (v) =>
              this.store.update((s) => { s.font.titleSize = v; }, { coalesceKey: 'ins-tsize' })
            )
          );
          body.appendChild(
            this._createSlider(t('topOffset'), state.menu.titleTop, 1, 30, 1, '%', 'ins-ttop', (v) =>
              this.store.update((s) => { s.menu.titleTop = v; }, { coalesceKey: 'ins-ttop' })
            )
          );
        })
      );
    } else if (sel === 'progress') {
      el.appendChild(
        this._createCard(t('selectedPrefix', { name: selLabel }), (body) => {
          body.appendChild(
            this._createToggle(t('visible'), state.ventoy.show_progress, (v) =>
              this.store.update((s) => { s.ventoy.show_progress = v; })
            )
          );
          body.appendChild(
            this._createSlider(t('timeout'), state.ventoy.timeout, 0, 60, 1, 's', 'ins-timeout', (v) =>
              this.store.update((s) => {
                s.ventoy.timeout = v;
                s.animation.countdownCurrent = v;
              }, { coalesceKey: 'ins-timeout' })
            )
          );
        })
      );
    } else if (sel === 'help') {
      el.appendChild(
        this._createCard(t('selectedPrefix', { name: selLabel }), (body) => {
          body.appendChild(
            this._createToggle(t('visible'), state.ventoy.show_help, (v) =>
              this.store.update((s) => { s.ventoy.show_help = v; })
            )
          );
          body.appendChild(
            this._createTextInput(t('helpTextLabel'), state.ventoy.help_text, 'ins-help', (v) =>
              this.store.update((s) => { s.ventoy.help_text = v; }, { coalesceKey: 'ins-help' })
            )
          );
        })
      );
    } else {
      el.appendChild(
        this._createCard(t('selectedPrefix', { name: selLabel }), (body) => {
          const row1 = document.createElement('div');
          row1.className = 'field-row';
          row1.appendChild(
            this._createNumberField('X (%)', state.menu.left, 0, 80, (v) =>
              this.store.update((s) => { s.menu.left = v; }, { coalesceKey: 'ins-x' })
            )
          );
          row1.appendChild(
            this._createNumberField('Y (%)', state.menu.top, 0, 80, (v) =>
              this.store.update((s) => { s.menu.top = v; }, { coalesceKey: 'ins-y' })
            )
          );
          body.appendChild(row1);

          const row2 = document.createElement('div');
          row2.className = 'field-row';
          row2.appendChild(
            this._createNumberField('W (%)', state.menu.width, 20, 100, (v) =>
              this.store.update((s) => { s.menu.width = v; }, { coalesceKey: 'ins-w' })
            )
          );
          row2.appendChild(
            this._createNumberField('H (%)', state.menu.height, 20, 95, (v) =>
              this.store.update((s) => { s.menu.height = v; }, { coalesceKey: 'ins-h' })
            )
          );
          body.appendChild(row2);

          body.appendChild(
            this._createSlider(t('radius'), state.menu.borderRadius, 0, 28, 1, 'px', 'ins-rad', (v) =>
              this.store.update((s) => { s.menu.borderRadius = v; }, { coalesceKey: 'ins-rad' })
            )
          );
          body.appendChild(
            this._createSlider(t('padding'), state.menu.padding, 0, 40, 1, 'px', 'ins-pad', (v) =>
              this.store.update((s) => { s.menu.padding = v; }, { coalesceKey: 'ins-pad' })
            )
          );
        })
      );
    }

    el.appendChild(
      this._createCard(t('ventoySummaryCard'), (body) => {
        const rows = [
          ['display_mode', state.ventoy.display_mode],
          ['gfxmode', state.ventoy.gfxmode],
          ['menu_pos', state.ventoy.menu_pos],
          ['timeout', `${state.ventoy.timeout}s`],
          ['icon_pack', state.icons.pack],
          ['background', state.background.mode === 'image' ? (state.background.imageName || t('uploadedFallback')) : state.background.mode]
        ];
        for (const [k, v] of rows) {
          const r = document.createElement('div');
          r.className = 'field-inline';
          r.innerHTML = `<span class="field-label">${k}</span><span class="field-value">${escapeHtml(String(v))}</span>`;
          body.appendChild(r);
        }
      })
    );

    const val = validateTheme(state);
    el.appendChild(
      this._createCard(t('validationStatusCard'), (body) => {
        const list = document.createElement('div');
        list.className = 'validation-list';
        if (val.valid && val.items.length === 0) {
          list.innerHTML = `<div class="validation-item ok">${uiIcon('check', 14)}<span>${escapeHtml(t('themeValidShort'))}</span></div>`;
        } else {
          for (const w of val.items.slice(0, 4)) {
            const d = document.createElement('div');
            d.className = 'validation-item';
            d.innerHTML = `${uiIcon('warning', 14)}<span>${escapeHtml(w.message)}</span>`;
            list.appendChild(d);
          }
        }
        body.appendChild(list);
      })
    );

    el.appendChild(this._createInstallGuideCard());
  }

  _createInstallGuideCard() {
    return this._createCard(t('installGuideTitle'), (body) => {
      const list = document.createElement('ol');
      list.className = 'install-steps';
      list.innerHTML = `
        <li class="install-step">
          <span class="install-step-num">1</span>
          <span>${t('installStep1')}</span>
        </li>
        <li class="install-step">
          <span class="install-step-num">2</span>
          <span>${t('installStep2')}</span>
        </li>
        <li class="install-step">
          <span class="install-step-num">3</span>
          <span>${t('installStep3')}</span>
        </li>
      `;
      body.appendChild(list);
    });
  }

  /* ==========================================================================
     Reusable Control Builders
     ========================================================================== */

  _createCard(title, populate) {
    const card = document.createElement('section');
    card.className = 'section-card';
    const hdr = document.createElement('div');
    hdr.className = 'section-header';
    hdr.innerHTML = `<h3 class="section-title">${escapeHtml(title)}</h3>`;
    card.appendChild(hdr);
    populate(card);
    return card;
  }

  _createSlider(label, value, min, max, step, unit, id, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    wrap.innerHTML = `
      <label class="field-label" for="sl_${id}">
        <span>${escapeHtml(label)}</span>
        <span class="field-value">${value}${unit}</span>
      </label>
      <input id="sl_${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" />
    `;
    const valEl = wrap.querySelector('.field-value');
    const inp = wrap.querySelector('input');
    inp.addEventListener('input', () => {
      const num = parseFloat(inp.value);
      valEl.textContent = `${num}${unit}`;
      onChange(num);
    });
    return wrap;
  }

  _createToggle(label, checked, onChange) {
    const row = document.createElement('label');
    row.className = 'field-inline';
    row.style.cursor = 'pointer';
    row.innerHTML = `
      <span class="field-label">${escapeHtml(label)}</span>
      <span class="switch">
        <input type="checkbox" ${checked ? 'checked' : ''} />
        <span class="switch-track"></span>
      </span>
    `;
    row.querySelector('input').addEventListener('change', (e) => onChange(e.target.checked));
    return row;
  }

  _createTextInput(label, value, id, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    wrap.innerHTML = `
      <label class="field-label" for="tx_${id}">${escapeHtml(label)}</label>
      <input id="tx_${id}" class="input" type="text" value="${escapeHtml(value ?? '')}" />
    `;
    wrap.querySelector('input').addEventListener('input', (e) => onChange(e.target.value));
    return wrap;
  }

  _createNumberField(label, value, min, max, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    wrap.innerHTML = `
      <label class="field-label">${escapeHtml(label)}</label>
      <input class="input input-mono" type="number" min="${min}" max="${max}" value="${Math.round(value)}" />
    `;
    wrap.querySelector('input').addEventListener('input', (e) => {
      const n = clamp(parseFloat(e.target.value) || 0, min, max);
      onChange(n);
    });
    return wrap;
  }

  _createSegmented(options, current, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'segmented';
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'segmented-btn' + (opt.value === current ? ' active' : '');
      btn.textContent = opt.label;
      btn.onclick = () => {
        wrap.querySelectorAll('.segmented-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        onChange(opt.value);
      };
      wrap.appendChild(btn);
    }
    return wrap;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
