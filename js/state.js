/**
 * state.js — Reactive State Store, Schema & Color Utilities
 */

export const DEFAULT_ENTRIES = [
  { id: 'win11', label: 'Windows 11', iconKey: 'windows', iso: 'Win11_24H2_x64.iso' },
  { id: 'ubuntu', label: 'Ubuntu', iconKey: 'ubuntu', iso: 'ubuntu-24.04.1-desktop-amd64.iso' },
  { id: 'fedora', label: 'Fedora', iconKey: 'fedora', iso: 'Fedora-Workstation-Live-41.iso' },
  { id: 'arch', label: 'Arch Linux', iconKey: 'arch', iso: 'archlinux-x86_64.iso' },
  { id: 'mint', label: 'Linux Mint', iconKey: 'linuxmint', iso: 'linuxmint-22-cinnamon-64bit.iso' },
  { id: 'memtest', label: 'MemTest86', iconKey: 'memtest', iso: 'memtest86-usb.img' },
  { id: 'reboot', label: 'Reboot', iconKey: 'reboot', iso: '' },
  { id: 'poweroff', label: 'Power Off', iconKey: 'poweroff', iso: '' }
];

export function createDefaultState() {
  return {
    meta: {
      name: 'Windows 11 Fluent',
      presetId: 'windows11',
      version: '1.0.0',
      author: 'Ventoy Theme Studio'
    },
    background: {
      mode: 'gradient', // 'image' | 'gradient' | 'solid'
      imageData: null,  // Data URL of uploaded image
      imageName: '',
      imageWidth: 0,
      imageHeight: 0,
      gradientType: 'linear', // 'linear' | 'radial'
      gradientAngle: 135,
      gradientStart: '#0b1630',
      gradientMid: '#132a5e',
      gradientEnd: '#091124',
      blur: 0,           // 0 - 30 px
      brightness: 100,   // 20 - 200 %
      contrast: 100,     // 20 - 200 %
      saturation: 100,   // 0 - 200 %
      opacity: 100,      // 0 - 100 %
      fitMode: 'fill',   // 'fill' (cover) | 'fit' (contain) | 'stretch' | 'center'
      positionX: 50,     // 0 - 100 %
      positionY: 50,     // 0 - 100 %
      scale: 100         // 50 - 200 %
    },
    font: {
      family: 'Segoe UI, Inter, system-ui, sans-serif',
      customFontName: '',
      customFontFile: '',
      customFontData: null, // Data URL for TTF/OTF
      size: 18,             // 10 - 42 px
      titleSize: 30,        // 14 - 64 px
      bold: false,
      italic: false,
      letterSpacing: 0.3,   // -2 - 10 px
      shadow: {
        enabled: true,
        offsetX: 0,
        offsetY: 2,
        blur: 6,
        color: '#000000aa'
      },
      outline: {
        enabled: false,
        width: 1,
        color: '#000000ff'
      }
    },
    colors: {
      background: '#0b1220ff',
      menu: '#121b2ed4',
      menuSelected: '#3b82f64d',
      menuBorder: '#60a5fa55',
      text: '#e2e8f0ff',
      highlight: '#ffffff',
      progressBar: '#4f8cffff',
      countdown: '#94a3b8ff',
      helpText: '#94a3b8e6'
    },
    menu: {
      title: 'Ventoy Boot Menu',
      showTitle: true,
      titleAlign: 'center', // 'left' | 'center' | 'right'
      titleTop: 7,          // %
      left: 16,             // %
      top: 20,              // %
      width: 68,            // %
      height: 56,           // %
      alignment: 'left',    // 'left' | 'center' | 'right'
      padding: 16,          // px
      margin: 6,            // px
      itemHeight: 44,       // px
      itemSpacing: 6,       // px
      borderWidth: 1,       // px
      borderRadius: 12,     // px
      backdropBlur: 14,     // px (visual preview enhancement)
      showScrollbar: true,
      selectedIndex: 0,
      entries: DEFAULT_ENTRIES.map(e => ({ ...e }))
    },
    icons: {
      pack: 'fluent',       // 'fluent' | 'minimal' | 'neon' | 'retro' | 'mono'
      showIcons: true,
      size: 26,             // 16 - 48 px
      customIcons: {}       // { [iconKey]: { name, mime, dataUrl } }
    },
    animation: {
      bgEffect: 'none',     // 'none' | 'pan' | 'particles' | 'matrix' | 'aurora' | 'scanlines'
      selectionSpeed: 140,  // ms
      progressAnimated: true,
      countdownRunning: false,
      countdownCurrent: 10
    },
    ventoy: {
      display_mode: 'GUI',  // 'GUI' | 'CLI' | 'serial' | 'serial_console'
      gfxmode: '1920x1080',
      serial: 'unit=0 --speed=115200',
      timeout: 15,
      menu_pos: '16%,20%',
      menu_color: '#121b2e',
      selected_color: '#3b82f6',
      background: 'background.png',
      icon: 'icons/',
      font: 'fonts/default.pf2',
      language: 'en_US',
      title_text: 'Ventoy Boot Menu',
      ventoy_left: '5%',
      ventoy_top: '91%',
      ventoy_color: '#94a3b8',
      default_file: 0,
      help_text: 'F1:Help   F2:Browse   F3:TreeView   F4:Localboot   F5:Tools   F6:ExMenu',
      show_progress: true,
      show_help: true,
      show_ventoy_ver: true
    },
    unknownOptions: [] // Array of { key, value, section } preserved across import/export
  };
}

export function cloneState(obj) {
  if (typeof structuredClone === 'function') {
    return structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj));
}

/* ==========================================================================
   Color Parsing & Formatting Helpers (HEX8 <-> RGBA <-> CSS)
   ========================================================================== */

export function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(hex) {
  if (typeof hex !== 'string') return '#000000ff';
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2] + 'ff';
  } else if (h.length === 4) {
    h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  } else if (h.length === 6) {
    h = h + 'ff';
  } else if (h.length !== 8) {
    return null;
  }
  if (!/^[0-9a-fA-F]{8}$/.test(h)) return null;
  return '#' + h.toLowerCase();
}

export function hexToRgba(hex) {
  const norm = normalizeHex(hex) || '#000000ff';
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const a = Math.round((parseInt(norm.slice(7, 9), 16) / 255) * 100) / 100;
  return { r, g, b, a };
}

export function rgbaToHex(r, g, b, a = 1) {
  const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  const alphaByte = clamp(Math.round(clamp(a, 0, 1) * 255), 0, 255);
  return `#${toHex(r)}${toHex(g)}${toHex(b)}${toHex(alphaByte)}`;
}

export function hexToHex6(hex) {
  const norm = normalizeHex(hex) || '#000000ff';
  return norm.slice(0, 7);
}

export function hexToCssRgba(hex) {
  const { r, g, b, a } = hexToRgba(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function getRelativeLuminance(hex) {
  const { r, g, b } = hexToRgba(hex);
  const toLin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

export function getContrastRatio(hex1, hex2) {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function hslToHex(h, s, l, a = 1) {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const k = (n) => (n + hue / 30) % 12;
  const c = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - c * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbaToHex(f(0) * 255, f(8) * 255, f(4) * 255, a);
}

/* ==========================================================================
   Reactive Store
   ========================================================================== */

export class Store {
  constructor(initialState) {
    this._state = cloneState(initialState || createDefaultState());
    this._listeners = new Set();
    this.ui = {
      activeTab: 'presets',
      selectedElement: 'menu', // 'menu' | 'title' | 'progress' | 'help'
      resolution: '1920x1080',
      zoom: 'fit',
      showGrid: false,
      codeOpen: false,
      codeTab: 'theme.txt',
      uiTheme: 'dark'
    };
  }

  getState() {
    return this._state;
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  /**
   * Mutate state via updater callback.
   * @param {(draft: object) => void} updater
   * @param {{ recordHistory?: boolean, coalesceKey?: string, reason?: string }} opts
   */
  update(updater, opts = {}) {
    updater(this._state);
    this._syncDerivedVentoyProps();
    const event = {
      state: this._state,
      recordHistory: opts.recordHistory !== false,
      coalesceKey: opts.coalesceKey || null,
      reason: opts.reason || 'edit'
    };
    for (const fn of this._listeners) {
      fn(event);
    }
  }

  replaceState(nextState, opts = {}) {
    this._state = cloneState(nextState);
    this._syncDerivedVentoyProps();
    const event = {
      state: this._state,
      recordHistory: opts.recordHistory !== false,
      coalesceKey: null,
      reason: opts.reason || 'replace'
    };
    for (const fn of this._listeners) {
      fn(event);
    }
  }

  _syncDerivedVentoyProps() {
    const s = this._state;
    s.ventoy.menu_pos = `${Math.round(s.menu.left)}%,${Math.round(s.menu.top)}%`;
    s.ventoy.menu_color = hexToHex6(s.colors.menu);
    s.ventoy.selected_color = hexToHex6(s.colors.menuSelected);
    s.ventoy.title_text = s.menu.title;
    s.ventoy.ventoy_color = hexToHex6(s.colors.helpText);
    if (s.font.customFontFile) {
      s.ventoy.font = `fonts/${s.font.customFontFile}`;
    }
  }
}
