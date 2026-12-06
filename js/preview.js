/**
 * preview.js — 60 FPS Interactive Live Preview Engine
 * Handles instant visual updates, custom TTF/OTF font injection,
 * keyboard arrow navigation, drag-to-move & resize boot menu,
 * canvas FX animations, and countdown simulation.
 */

import { hexToCssRgba, clamp } from './state.js';
import { renderIconMarkup } from './icons.js';
import { t } from './i18n.js';

export class LivePreviewEngine {
  constructor(store, callbacks = {}) {
    this.store = store;
    this.onSelectElement = callbacks.onSelectElement || (() => {});
    this.onBootSimulate = callbacks.onBootSimulate || (() => {});

    this.els = {
      viewport: document.getElementById('stageViewport'),
      wrapper: document.getElementById('previewFrameWrapper'),
      screen: document.getElementById('previewScreen'),
      bgLayer: document.getElementById('previewBgLayer'),
      fxCanvas: document.getElementById('previewFxCanvas'),
      gridOverlay: document.getElementById('previewGridOverlay'),
      title: document.getElementById('pvTitle'),
      bootMenu: document.getElementById('pvBootMenu'),
      dragHud: document.getElementById('pvDragHud'),
      menuItems: document.getElementById('pvMenuItems'),
      resizeHandle: document.getElementById('pvResizeHandle'),
      progressWrap: document.getElementById('pvProgressWrap'),
      countdownText: document.getElementById('pvCountdownText'),
      progressTrack: document.getElementById('pvProgressTrack'),
      progressFill: document.getElementById('pvProgressFill'),
      ventoyVer: document.getElementById('pvVentoyVer'),
      helpBar: document.getElementById('pvHelpBar')
    };

    this._loadedFontData = null;
    this._fontStyleEl = document.createElement('style');
    document.head.appendChild(this._fontStyleEl);

    this._fxRaf = null;
    this._fxType = 'none';
    this._fxState = {};
    this._countdownInterval = null;
    this._baseWidth = 1920;
    this._baseHeight = 1080;
    this._scale = 0.5;

    this._bindInteractions();
    this._resizeObserver = new ResizeObserver(() => this.updateScale());
    this._resizeObserver.observe(this.els.viewport);
  }

  _bindInteractions() {
    // Click elements to select in right Properties Inspector
    const selectableEls = [
      this.els.title,
      this.els.bootMenu,
      this.els.progressWrap,
      this.els.helpBar
    ];
    for (const el of selectableEls) {
      el.addEventListener('mousedown', (e) => {
        const key = el.dataset.element;
        if (key) {
          this.store.ui.selectedElement = key;
          this._highlightSelectedElement();
          this.onSelectElement(key);
        }
      });
    }

    // Boot Menu Drag-to-Move & Resize
    this._bindMenuDragAndResize();

    // Keyboard navigation when preview screen is focused
    this.els.screen.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveSelection(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveSelection(-1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const st = this.store.getState();
        const entry = st.menu.entries[st.menu.selectedIndex];
        if (entry) this.onBootSimulate(entry);
      }
    });
  }

  _bindMenuDragAndResize() {
    const menuEl = this.els.bootMenu;
    const resizeEl = this.els.resizeHandle;

    let mode = null; // 'drag' | 'resize'
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let origW = 0;
    let origH = 0;
    let moved = false;

    menuEl.addEventListener('mousedown', (e) => {
      if (e.target === resizeEl || e.button !== 0) return;
      // Let menu item click work cleanly if user doesn't drag
      mode = 'drag';
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const m = this.store.getState().menu;
      origLeft = m.left;
      origTop = m.top;
      origW = m.width;
      origH = m.height;
    });

    resizeEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      mode = 'resize';
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      const m = this.store.getState().menu;
      origLeft = m.left;
      origTop = m.top;
      origW = m.width;
      origH = m.height;
      menuEl.classList.add('resizing');
    });

    window.addEventListener('mousemove', (e) => {
      if (!mode) return;
      const dxPx = (e.clientX - startX) / this._scale;
      const dyPx = (e.clientY - startY) / this._scale;
      if (!moved && Math.hypot(dxPx, dyPx) < 4) return;
      moved = true;

      const dxPct = (dxPx / this._baseWidth) * 100;
      const dyPct = (dyPx / this._baseHeight) * 100;

      if (mode === 'drag') {
        menuEl.classList.add('dragging');
        const nextLeft = Math.round(clamp(origLeft + dxPct, 0, 100 - origW));
        const nextTop = Math.round(clamp(origTop + dyPct, 0, 100 - origH));
        this.store.update(
          (s) => {
            s.menu.left = nextLeft;
            s.menu.top = nextTop;
          },
          { coalesceKey: 'drag-menu', reason: 'drag-menu' }
        );
      } else if (mode === 'resize') {
        const nextW = Math.round(clamp(origW + dxPct, 20, 100 - origLeft));
        const nextH = Math.round(clamp(origH + dyPct, 20, 95 - origTop));
        this.store.update(
          (s) => {
            s.menu.width = nextW;
            s.menu.height = nextH;
          },
          { coalesceKey: 'resize-menu', reason: 'resize-menu' }
        );
      }
    });

    window.addEventListener('mouseup', () => {
      if (!mode) return;
      mode = null;
      menuEl.classList.remove('dragging', 'resizing');
    });
  }

  moveSelection(delta) {
    const st = this.store.getState();
    const count = st.menu.entries.length;
    if (count === 0) return;
    const nextIdx = (st.menu.selectedIndex + delta + count) % count;
    this.store.update(
      (s) => {
        s.menu.selectedIndex = nextIdx;
      },
      { recordHistory: false, reason: 'select-entry' }
    );
  }

  setResolution(resStr) {
    const [w, h] = resStr.split('x').map(Number);
    if (w && h) {
      this._baseWidth = w;
      this._baseHeight = h;
      this.els.screen.style.width = `${w}px`;
      this.els.screen.style.height = `${h}px`;
      this.els.fxCanvas.width = Math.round(w / 2);
      this.els.fxCanvas.height = Math.round(h / 2);
      this.updateScale();
    }
  }

  updateScale() {
    const vp = this.els.viewport;
    const availW = Math.max(240, vp.clientWidth - 40);
    const availH = Math.max(180, vp.clientHeight - 40);

    let scale;
    if (this.store.ui.zoom === 'fit') {
      scale = Math.min(availW / this._baseWidth, availH / this._baseHeight, 1);
    } else {
      scale = parseFloat(this.store.ui.zoom) || 0.5;
    }

    this._scale = scale;
    const scaledW = Math.round(this._baseWidth * scale);
    const scaledH = Math.round(this._baseHeight * scale);

    this.els.wrapper.style.width = `${scaledW}px`;
    this.els.wrapper.style.height = `${scaledH}px`;
    this.els.screen.style.width = `${this._baseWidth}px`;
    this.els.screen.style.height = `${this._baseHeight}px`;
    this.els.screen.style.transform = `scale(${scale})`;
    this.els.screen.style.transformOrigin = 'top left';
  }

  setGridVisible(visible) {
    this.els.gridOverlay.classList.toggle('visible', Boolean(visible));
  }

  toggleCountdownSimulation() {
    if (this._countdownInterval) {
      clearInterval(this._countdownInterval);
      this._countdownInterval = null;
      this.store.update((s) => {
        s.animation.countdownRunning = false;
        s.animation.countdownCurrent = s.ventoy.timeout;
      }, { recordHistory: false });
      return false;
    }
    this.store.update((s) => {
      s.animation.countdownRunning = true;
      s.animation.countdownCurrent = Math.max(1, s.ventoy.timeout || 10);
    }, { recordHistory: false });

    this._countdownInterval = setInterval(() => {
      const st = this.store.getState();
      const maxT = Math.max(1, st.ventoy.timeout || 10);
      const next = st.animation.countdownCurrent <= 1 ? maxT : st.animation.countdownCurrent - 1;
      this.store.update((s) => {
        s.animation.countdownCurrent = next;
      }, { recordHistory: false, reason: 'countdown-tick' });
    }, 1000);
    return true;
  }

  _highlightSelectedElement() {
    const sel = this.store.ui.selectedElement;
    for (const el of [this.els.title, this.els.bootMenu, this.els.progressWrap, this.els.helpBar]) {
      el.classList.toggle('element-selected', el.dataset.element === sel);
    }
  }

  /**
   * Render full preview immediately from state.
   */
  render(state) {
    this._syncCustomFont(state.font);
    this._renderBackground(state);
    this._renderTypography(state);
    this._renderTitle(state);
    this._renderBootMenu(state);
    this._renderProgress(state);
    this._renderFooter(state);
    this._syncFxAnimation(state.animation.bgEffect, state.colors);
    this._highlightSelectedElement();
  }

  _syncCustomFont(font) {
    if (font.customFontData && font.customFontData !== this._loadedFontData) {
      this._loadedFontData = font.customFontData;
      this._fontStyleEl.textContent = `
        @font-face {
          font-family: 'VTSCustomFont';
          src: url('${font.customFontData}');
          font-display: swap;
        }
      `;
    } else if (!font.customFontData && this._loadedFontData) {
      this._loadedFontData = null;
      this._fontStyleEl.textContent = '';
    }
  }

  _renderBackground(state) {
    const bg = state.background;
    const layer = this.els.bgLayer;
    this.els.screen.style.backgroundColor = hexToCssRgba(state.colors.background);

    const filterCss = `blur(${bg.blur}px) brightness(${bg.brightness}%) contrast(${bg.contrast}%) saturate(${bg.saturation}%)`;
    const animClass = state.animation.bgEffect === 'pan' ? ' pv-anim-pan' : '';

    if (bg.mode === 'image' && bg.imageData) {
      let imgEl = layer.querySelector('img.preview-bg-img');
      if (!imgEl) {
        layer.innerHTML = '';
        imgEl = document.createElement('img');
        imgEl.className = 'preview-bg-img';
        imgEl.alt = 'Theme background';
        imgEl.draggable = false;
        layer.appendChild(imgEl);
      }
      if (imgEl.dataset.srcRef !== bg.imageData) {
        imgEl.src = bg.imageData;
        imgEl.dataset.srcRef = bg.imageData;
      }
      const fitMap = {
        fill: 'cover',
        fit: 'contain',
        stretch: 'fill',
        center: 'none'
      };
      imgEl.className = 'preview-bg-img' + animClass;
      imgEl.style.objectFit = fitMap[bg.fitMode] || 'cover';
      imgEl.style.objectPosition = `${bg.positionX}% ${bg.positionY}%`;
      imgEl.style.filter = filterCss;
      imgEl.style.opacity = String((bg.opacity ?? 100) / 100);
      imgEl.style.transform = state.animation.bgEffect === 'pan' ? '' : `scale(${(bg.scale ?? 100) / 100})`;
    } else if (bg.mode === 'gradient') {
      let gradDiv = layer.querySelector('div.preview-bg-grad');
      if (!gradDiv) {
        layer.innerHTML = '';
        gradDiv = document.createElement('div');
        gradDiv.className = 'preview-bg-grad';
        gradDiv.style.width = '100%';
        gradDiv.style.height = '100%';
        layer.appendChild(gradDiv);
      }
      const gradCss =
        bg.gradientType === 'radial'
          ? `radial-gradient(circle at ${bg.positionX}% ${bg.positionY}%, ${bg.gradientStart} 0%, ${bg.gradientMid} 50%, ${bg.gradientEnd} 100%)`
          : `linear-gradient(${bg.gradientAngle}deg, ${bg.gradientStart} 0%, ${bg.gradientMid} 50%, ${bg.gradientEnd} 100%)`;
      gradDiv.className = 'preview-bg-grad' + animClass;
      gradDiv.style.background = gradCss;
      gradDiv.style.filter = filterCss;
      gradDiv.style.opacity = String((bg.opacity ?? 100) / 100);
      gradDiv.style.transform = state.animation.bgEffect === 'pan' ? '' : `scale(${(bg.scale ?? 100) / 100})`;
    } else {
      layer.innerHTML = '';
    }
  }

  _getFontFamily(font) {
    return font.customFontData ? `'VTSCustomFont', ${font.family}` : font.family;
  }

  _getTextEffects(font) {
    const shadows = [];
    if (font.shadow && font.shadow.enabled) {
      shadows.push(
        `${font.shadow.offsetX}px ${font.shadow.offsetY}px ${font.shadow.blur}px ${hexToCssRgba(font.shadow.color)}`
      );
    }
    const stroke =
      font.outline && font.outline.enabled && font.outline.width > 0
        ? `${font.outline.width}px ${hexToCssRgba(font.outline.color)}`
        : '';
    return {
      textShadow: shadows.length ? shadows.join(', ') : 'none',
      webkitTextStroke: stroke
    };
  }

  _renderTypography(state) {
    const f = state.font;
    const screen = this.els.screen;
    screen.style.fontFamily = this._getFontFamily(f);
    screen.style.fontWeight = f.bold ? '700' : '400';
    screen.style.fontStyle = f.italic ? 'italic' : 'normal';
    screen.style.letterSpacing = `${f.letterSpacing}px`;
    const fx = this._getTextEffects(f);
    screen.style.textShadow = fx.textShadow;
    screen.style.webkitTextStroke = fx.webkitTextStroke;
    screen.style.setProperty('--pv-anim-ms', `${state.animation.selectionSpeed}ms`);
  }

  _renderTitle(state) {
    const t = this.els.title;
    if (!state.menu.showTitle || !state.menu.title.trim()) {
      t.style.display = 'none';
      return;
    }
    t.style.display = 'block';
    t.textContent = state.menu.title;
    t.style.top = `${state.menu.titleTop}%`;
    t.style.fontSize = `${state.font.titleSize * 1.4}px`;
    t.style.fontWeight = '700';
    t.style.color = hexToCssRgba(state.colors.highlight);

    if (state.menu.titleAlign === 'left') {
      t.style.left = `${state.menu.left}%`;
      t.style.right = 'auto';
      t.style.transform = 'none';
    } else if (state.menu.titleAlign === 'right') {
      t.style.left = 'auto';
      t.style.right = `${100 - state.menu.left - state.menu.width}%`;
      t.style.transform = 'none';
    } else {
      t.style.left = '50%';
      t.style.right = 'auto';
      t.style.transform = 'translateX(-50%)';
    }
  }

  _renderBootMenu(state) {
    const m = state.menu;
    const c = state.colors;
    const box = this.els.bootMenu;
    const inner = this.els.menuItems;

    box.style.left = `${m.left}%`;
    box.style.top = `${m.top}%`;
    box.style.width = `${m.width}%`;
    box.style.height = `${m.height}%`;
    box.style.padding = `${m.padding * 1.3}px`;
    box.style.backgroundColor = hexToCssRgba(c.menu);
    box.style.border = `${m.borderWidth}px solid ${hexToCssRgba(c.menuBorder)}`;
    box.style.borderRadius = `${m.borderRadius * 1.3}px`;
    box.style.setProperty('--pv-menu-backdrop', m.backdropBlur > 0 ? `blur(${m.backdropBlur}px)` : 'none');

    this.els.dragHud.textContent = `X:${Math.round(m.left)}% Y:${Math.round(m.top)}% • ${Math.round(m.width)}% × ${Math.round(m.height)}%`;

    inner.style.gap = `${m.itemSpacing * 1.2}px`;
    inner.style.overflowY = m.showScrollbar ? 'auto' : 'hidden';

    const justifyMap = {
      left: 'flex-start',
      center: 'center',
      right: 'flex-end'
    };

    const itemFontSize = Math.round(state.font.size * 1.35);
    const itemHeight = Math.round(m.itemHeight * 1.35);
    const iconPx = Math.round(state.icons.size * 1.35);

    const frag = document.createDocumentFragment();
    m.entries.forEach((entry, idx) => {
      const isSelected = idx === m.selectedIndex;
      const row = document.createElement('div');
      row.className = 'pv-menu-item' + (isSelected ? ' is-selected' : '');
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      row.style.height = `${itemHeight}px`;
      row.style.margin = `0 ${m.margin}px`;
      row.style.fontSize = `${itemFontSize}px`;
      row.style.justifyContent = justifyMap[m.alignment] || 'flex-start';
      row.style.borderRadius = `${Math.max(0, m.borderRadius - 2)}px`;
      row.style.backgroundColor = isSelected ? hexToCssRgba(c.menuSelected) : 'transparent';
      row.style.color = isSelected ? hexToCssRgba(c.highlight) : hexToCssRgba(c.text);

      if (state.icons.showIcons) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'pv-menu-item-icon';
        iconSpan.style.width = `${iconPx}px`;
        iconSpan.style.height = `${iconPx}px`;
        iconSpan.innerHTML = renderIconMarkup(entry.iconKey, state.icons);
        row.appendChild(iconSpan);
      }

      const labelSpan = document.createElement('span');
      labelSpan.className = 'pv-menu-item-text';
      labelSpan.textContent = entry.label;
      row.appendChild(labelSpan);

      row.addEventListener('click', (e) => {
        e.stopPropagation();
        this.els.screen.focus();
        this.store.update(
          (s) => {
            s.menu.selectedIndex = idx;
          },
          { recordHistory: false, reason: 'select-entry' }
        );
      });

      row.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        this.onBootSimulate(entry);
      });

      frag.appendChild(row);
    });

    inner.innerHTML = '';
    inner.appendChild(frag);
  }

  _renderProgress(state) {
    const wrap = this.els.progressWrap;
    if (!state.ventoy.show_progress) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'flex';
    const topPct = clamp(state.menu.top + state.menu.height + 3.5, 5, 87);
    wrap.style.left = `${state.menu.left}%`;
    wrap.style.top = `${topPct}%`;
    wrap.style.width = `${state.menu.width}%`;

    const maxSec = Math.max(1, state.ventoy.timeout || 15);
    const curSec = state.animation.countdownRunning
      ? state.animation.countdownCurrent
      : Math.min(state.animation.countdownCurrent || maxSec, maxSec);
    const pct = clamp((curSec / maxSec) * 100, 4, 100);

    this.els.countdownText.textContent = t('countdownMsg', { sec: curSec });
    this.els.countdownText.style.color = hexToCssRgba(state.colors.countdown);
    this.els.countdownText.style.fontSize = `${Math.round(state.font.size * 1.05)}px`;

    this.els.progressTrack.style.backgroundColor = hexToCssRgba(state.colors.menu);
    this.els.progressTrack.style.borderColor = hexToCssRgba(state.colors.menuBorder);
    this.els.progressFill.style.backgroundColor = hexToCssRgba(state.colors.progressBar);
    this.els.progressFill.style.width = `${pct}%`;
  }

  _renderFooter(state) {
    const ver = this.els.ventoyVer;
    if (state.ventoy.show_ventoy_ver) {
      ver.style.display = 'block';
      ver.style.left = state.ventoy.ventoy_left || '5%';
      ver.style.top = state.ventoy.ventoy_top || '91%';
      ver.style.color = hexToCssRgba(state.colors.helpText);
      ver.style.fontSize = `${Math.round(state.font.size * 0.95)}px`;
      ver.textContent = `Ventoy 1.1.05  UEFI  ${state.ventoy.display_mode}  (${state.ventoy.language})`;
    } else {
      ver.style.display = 'none';
    }

    const help = this.els.helpBar;
    if (state.ventoy.show_help) {
      help.style.display = 'block';
      help.style.color = hexToCssRgba(state.colors.helpText);
      help.style.fontSize = `${Math.round(state.font.size * 0.98)}px`;
      help.textContent = state.ventoy.help_text;
    } else {
      help.style.display = 'none';
    }
  }

  /* ==========================================================================
     60 FPS Background FX Renderer (Particles / Matrix / Aurora / Scanlines)
     ========================================================================== */

  _syncFxAnimation(effectType, colors) {
    this._fxColors = colors;
    if (effectType === this._fxType) return;
    this._fxType = effectType;

    if (this._fxRaf) {
      cancelAnimationFrame(this._fxRaf);
      this._fxRaf = null;
    }

    const canvas = this.els.fxCanvas;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!effectType || effectType === 'none' || effectType === 'pan') {
      return;
    }

    if (effectType === 'particles') {
      this._fxState.particles = Array.from({ length: 48 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.6,
        vy: -0.25 - Math.random() * 0.55,
        a: 0.25 + Math.random() * 0.55
      }));
    } else if (effectType === 'matrix') {
      const cols = Math.floor(canvas.width / 16);
      this._fxState.drops = Array.from({ length: cols }, () => Math.random() * -40);
    } else if (effectType === 'aurora') {
      this._fxState.t = 0;
    }

    const loop = () => {
      if (this._fxType !== effectType) return;
      this._drawFxFrame(effectType, canvas, ctx);
      this._fxRaf = requestAnimationFrame(loop);
    };
    this._fxRaf = requestAnimationFrame(loop);
  }

  _drawFxFrame(type, canvas, ctx) {
    const w = canvas.width;
    const h = canvas.height;

    if (type === 'particles') {
      ctx.clearRect(0, 0, w, h);
      const accent = hexToCssRgba(this._fxColors?.progressBar || '#4f8cffff');
      for (const p of this._fxState.particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
        if (p.x < -6) p.x = w + 6;
        if (p.x > w + 6) p.x = -6;
        ctx.globalAlpha = p.a;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (type === 'matrix') {
      ctx.fillStyle = 'rgba(0, 8, 2, 0.08)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#00ff41';
      ctx.font = '13px monospace';
      const chars = '01VENTOYGRUBABCDEF';
      const drops = this._fxState.drops;
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 16, drops[i] * 16);
        if (drops[i] * 16 > h && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.45;
      }
    } else if (type === 'aurora') {
      this._fxState.t += 0.012;
      const t = this._fxState.t;
      ctx.clearRect(0, 0, w, h);
      const g1 = ctx.createRadialGradient(
        w * (0.3 + 0.18 * Math.sin(t)),
        h * (0.28 + 0.12 * Math.cos(t * 0.8)),
        10,
        w * 0.4,
        h * 0.3,
        w * 0.55
      );
      g1.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
      g1.addColorStop(0.5, 'rgba(16, 185, 129, 0.12)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);
    } else if (type === 'scanlines') {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1.5);
      }
    }
  }
}
