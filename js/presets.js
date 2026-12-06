/**
 * presets.js — 12 Built-in Ventoy Theme Presets, Random Theme Generator & Color Harmony Generator
 */

import { createDefaultState, hslToHex, rgbaToHex } from './state.js';

export const PRESETS = [
  {
    id: 'windows11',
    name: 'Windows 11',
    tag: 'Fluent',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'radial',
        gradientAngle: 135,
        gradientStart: '#123a7a',
        gradientMid: '#0b1e46',
        gradientEnd: '#060c1a'
      },
      font: {
        family: 'Segoe UI, Inter, system-ui, sans-serif',
        size: 18,
        titleSize: 30,
        bold: false,
        italic: false,
        letterSpacing: 0.2,
        shadow: { enabled: true, offsetX: 0, offsetY: 2, blur: 6, color: '#00000099' }
      },
      colors: {
        background: '#060c1aff',
        menu: '#111b33cc',
        menuSelected: '#3b82f655',
        menuBorder: '#60a5fa4d',
        text: '#e2e8f0ff',
        highlight: '#ffffffff',
        progressBar: '#60a5faff',
        countdown: '#93c5fdff',
        helpText: '#cbd5e1cc'
      },
      menu: {
        title: 'Windows 11 Boot Manager',
        left: 17, top: 20, width: 66, height: 56,
        alignment: 'left', padding: 16, borderRadius: 12, borderWidth: 1, backdropBlur: 18
      },
      icons: { pack: 'fluent', showIcons: true, size: 26 },
      animation: { bgEffect: 'none' }
    }
  },
  {
    id: 'ubuntu',
    name: 'Ubuntu',
    tag: 'Yaru',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 135,
        gradientStart: '#77216f',
        gradientMid: '#5e2750',
        gradientEnd: '#2c001e'
      },
      font: {
        family: 'Ubuntu, Inter, system-ui, sans-serif',
        size: 18,
        titleSize: 32,
        bold: false,
        letterSpacing: 0.3
      },
      colors: {
        background: '#2c001eff',
        menu: '#23091dd9',
        menuSelected: '#e95420cc',
        menuBorder: '#e9542066',
        text: '#f5e6f0ff',
        highlight: '#ffffffff',
        progressBar: '#e95420ff',
        countdown: '#f8b498ff',
        helpText: '#e6c2dcdd'
      },
      menu: {
        title: 'Ubuntu Ventoy Loader',
        left: 15, top: 21, width: 70, height: 55,
        alignment: 'left', padding: 16, borderRadius: 10, borderWidth: 1, backdropBlur: 12
      },
      icons: { pack: 'fluent', showIcons: true, size: 26 },
      animation: { bgEffect: 'none' }
    }
  },
  {
    id: 'arch',
    name: 'Arch',
    tag: 'Minimal',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 160,
        gradientStart: '#0c1824',
        gradientMid: '#0f2334',
        gradientEnd: '#070d14'
      },
      font: {
        family: 'JetBrains Mono, Cascadia Code, monospace',
        size: 17,
        titleSize: 28,
        bold: false,
        letterSpacing: 0.5
      },
      colors: {
        background: '#070d14ff',
        menu: '#0d1520e0',
        menuSelected: '#1793d14d',
        menuBorder: '#1793d199',
        text: '#cbd5e1ff',
        highlight: '#38bdf8ff',
        progressBar: '#1793d1ff',
        countdown: '#7dd3fcff',
        helpText: '#94a3b8dd'
      },
      menu: {
        title: 'ARCH LINUX // VENTOY',
        left: 16, top: 20, width: 68, height: 56,
        alignment: 'left', padding: 14, borderRadius: 6, borderWidth: 1, backdropBlur: 8
      },
      icons: { pack: 'minimal', showIcons: true, size: 24 },
      animation: { bgEffect: 'particles' }
    }
  },
  {
    id: 'fedora',
    name: 'Fedora',
    tag: 'Workstation',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 145,
        gradientStart: '#1b3f82',
        gradientMid: '#1f2e5a',
        gradientEnd: '#10172c'
      },
      font: {
        family: 'Cantarell, Inter, system-ui, sans-serif',
        size: 18,
        titleSize: 30,
        bold: false,
        letterSpacing: 0.2
      },
      colors: {
        background: '#10172cff',
        menu: '#131d38d8',
        menuSelected: '#3c6eb488',
        menuBorder: '#51a2da59',
        text: '#e0e7ffff',
        highlight: '#ffffffff',
        progressBar: '#51a2daff',
        countdown: '#93c5fdff',
        helpText: '#bfdbfecc'
      },
      menu: {
        title: 'Fedora Workstation Boot',
        left: 16, top: 20, width: 68, height: 56,
        alignment: 'left', padding: 16, borderRadius: 12, borderWidth: 1, backdropBlur: 14
      },
      icons: { pack: 'fluent', showIcons: true, size: 26 },
      animation: { bgEffect: 'none' }
    }
  },
  {
    id: 'macos',
    name: 'macOS',
    tag: 'Frosted',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'radial',
        gradientAngle: 130,
        gradientStart: '#2d1e5f',
        gradientMid: '#1d2d50',
        gradientEnd: '#0b1020'
      },
      font: {
        family: '-apple-system, BlinkMacSystemFont, SF Pro Display, Inter, sans-serif',
        size: 18,
        titleSize: 30,
        bold: false,
        letterSpacing: -0.2
      },
      colors: {
        background: '#0b1020ff',
        menu: '#ffffff1f',
        menuSelected: '#ffffff38',
        menuBorder: '#ffffff3d',
        text: '#f1f5f9ff',
        highlight: '#ffffffff',
        progressBar: '#f8fafcff',
        countdown: '#cbd5e1ff',
        helpText: '#e2e8f0cc'
      },
      menu: {
        title: 'Startup Disk',
        left: 20, top: 21, width: 60, height: 54,
        alignment: 'left', padding: 18, borderRadius: 18, borderWidth: 1, backdropBlur: 24
      },
      icons: { pack: 'fluent', showIcons: true, size: 28 },
      animation: { bgEffect: 'aurora' }
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    tag: '2077',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 135,
        gradientStart: '#180529',
        gradientMid: '#0b0920',
        gradientEnd: '#041b24'
      },
      font: {
        family: 'Orbitron, Rajdhani, JetBrains Mono, sans-serif',
        size: 17,
        titleSize: 32,
        bold: true,
        letterSpacing: 1.4,
        shadow: { enabled: true, offsetX: 0, offsetY: 0, blur: 10, color: '#ff007faa' }
      },
      colors: {
        background: '#070514ff',
        menu: '#0d061ce6',
        menuSelected: '#ff007f59',
        menuBorder: '#00f0ffaa',
        text: '#e0f7ffff',
        highlight: '#fcee0aff',
        progressBar: '#00f0ffff',
        countdown: '#ff2a85ff',
        helpText: '#00f0ffdd'
      },
      menu: {
        title: 'NIGHT CITY // BOOTLOADER',
        left: 14, top: 20, width: 72, height: 56,
        alignment: 'left', padding: 16, borderRadius: 2, borderWidth: 2, backdropBlur: 8
      },
      icons: { pack: 'neon', showIcons: true, size: 26 },
      animation: { bgEffect: 'scanlines' }
    }
  },
  {
    id: 'matrix',
    name: 'Matrix',
    tag: 'Digital Rain',
    patch: {
      background: {
        mode: 'solid',
        gradientStart: '#000a02',
        gradientMid: '#001505',
        gradientEnd: '#000500'
      },
      font: {
        family: 'JetBrains Mono, Courier New, monospace',
        size: 17,
        titleSize: 28,
        bold: true,
        letterSpacing: 1.2,
        shadow: { enabled: true, offsetX: 0, offsetY: 0, blur: 8, color: '#00ff4199' }
      },
      colors: {
        background: '#000802ff',
        menu: '#001404d9',
        menuSelected: '#00ff413b',
        menuBorder: '#00ff4199',
        text: '#22c55eff',
        highlight: '#86efacff',
        progressBar: '#00ff41ff',
        countdown: '#4ade80ff',
        helpText: '#22c55ecc'
      },
      menu: {
        title: 'WAKE UP, NEO...',
        left: 15, top: 20, width: 70, height: 56,
        alignment: 'left', padding: 14, borderRadius: 4, borderWidth: 1, backdropBlur: 4
      },
      icons: { pack: 'retro', showIcons: true, size: 22 },
      animation: { bgEffect: 'matrix' }
    }
  },
  {
    id: 'vaporwave',
    name: 'Vaporwave',
    tag: 'Synthwave',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 180,
        gradientStart: '#2b1055',
        gradientMid: '#752b7e',
        gradientEnd: '#1a0933'
      },
      font: {
        family: 'Inter, Segoe UI, sans-serif',
        size: 18,
        titleSize: 34,
        bold: true,
        italic: true,
        letterSpacing: 1.8,
        shadow: { enabled: true, offsetX: 2, offsetY: 2, blur: 0, color: '#ff2a85aa' }
      },
      colors: {
        background: '#1a0933ff',
        menu: '#1c0b38cc',
        menuSelected: '#ff6ec759',
        menuBorder: '#05ffa199',
        text: '#ffd6f5ff',
        highlight: '#05ffa1ff',
        progressBar: '#ff6ec7ff',
        countdown: '#01cdfeff',
        helpText: '#b967ffea'
      },
      menu: {
        title: 'V E N T O Y  1 9 8 4',
        left: 16, top: 20, width: 68, height: 55,
        alignment: 'center', padding: 16, borderRadius: 10, borderWidth: 2, backdropBlur: 12
      },
      icons: { pack: 'neon', showIcons: true, size: 26 },
      animation: { bgEffect: 'aurora' }
    }
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tag: 'Clean',
    patch: {
      background: {
        mode: 'solid',
        gradientStart: '#0e1015',
        gradientMid: '#0e1015',
        gradientEnd: '#0e1015'
      },
      font: {
        family: 'Inter, system-ui, sans-serif',
        size: 17,
        titleSize: 24,
        bold: false,
        letterSpacing: 0.4,
        shadow: { enabled: false, offsetX: 0, offsetY: 0, blur: 0, color: '#00000000' }
      },
      colors: {
        background: '#0e1015ff',
        menu: '#14171fff',
        menuSelected: '#ffffff1a',
        menuBorder: '#ffffff1c',
        text: '#a1a8b8ff',
        highlight: '#ffffffff',
        progressBar: '#e2e8f0ff',
        countdown: '#64748bff',
        helpText: '#64748bff'
      },
      menu: {
        title: 'Boot Menu',
        left: 24, top: 22, width: 52, height: 52,
        alignment: 'left', padding: 18, borderRadius: 10, borderWidth: 1, backdropBlur: 0
      },
      icons: { pack: 'mono', showIcons: true, size: 20 },
      animation: { bgEffect: 'none' }
    }
  },
  {
    id: 'glass',
    name: 'Glass',
    tag: 'Glassmorphism',
    patch: {
      background: {
        mode: 'gradient',
        gradientType: 'linear',
        gradientAngle: 125,
        gradientStart: '#0f2027',
        gradientMid: '#203a43',
        gradientEnd: '#2c5364'
      },
      font: {
        family: 'Inter, Segoe UI, system-ui, sans-serif',
        size: 18,
        titleSize: 30,
        bold: false,
        letterSpacing: 0.2
      },
      colors: {
        background: '#0f2027ff',
        menu: '#ffffff1c',
        menuSelected: '#ffffff36',
        menuBorder: '#ffffff45',
        text: '#e2f1f8ff',
        highlight: '#ffffffff',
        progressBar: '#38bdf8ff',
        countdown: '#bae6fdff',
        helpText: '#e0f2fecc'
      },
      menu: {
        title: 'Ventoy Glass OS',
        left: 18, top: 20, width: 64, height: 56,
        alignment: 'left', padding: 20, borderRadius: 20, borderWidth: 1, backdropBlur: 26
      },
      icons: { pack: 'fluent', showIcons: true, size: 26 },
      animation: { bgEffect: 'particles' }
    }
  },
  {
    id: 'terminal',
    name: 'Terminal',
    tag: 'CRT Amber',
    patch: {
      background: {
        mode: 'solid',
        gradientStart: '#0a0804',
        gradientMid: '#0a0804',
        gradientEnd: '#0a0804'
      },
      font: {
        family: 'JetBrains Mono, Cascadia Code, monospace',
        size: 16,
        titleSize: 22,
        bold: false,
        letterSpacing: 0.6,
        shadow: { enabled: true, offsetX: 0, offsetY: 0, blur: 6, color: '#ffb00066' }
      },
      colors: {
        background: '#0a0804ff',
        menu: '#120e06f2',
        menuSelected: '#ffb0003d',
        menuBorder: '#ffb00099',
        text: '#d99b26ff',
        highlight: '#ffd56bff',
        progressBar: '#ffb000ff',
        countdown: '#b8821eff',
        helpText: '#b8821edd'
      },
      menu: {
        title: 'root@ventoy:~# select-boot-image',
        left: 10, top: 18, width: 80, height: 60,
        alignment: 'left', padding: 14, borderRadius: 0, borderWidth: 1, backdropBlur: 0
      },
      icons: { pack: 'retro', showIcons: false, size: 20 },
      animation: { bgEffect: 'scanlines' }
    }
  },
  {
    id: 'classic_grub',
    name: 'Classic GRUB',
    tag: 'Legacy',
    patch: {
      background: {
        mode: 'solid',
        gradientStart: '#000000',
        gradientMid: '#000000',
        gradientEnd: '#000000'
      },
      font: {
        family: 'Courier New, JetBrains Mono, monospace',
        size: 16,
        titleSize: 20,
        bold: false,
        letterSpacing: 0,
        shadow: { enabled: false, offsetX: 0, offsetY: 0, blur: 0, color: '#00000000' }
      },
      colors: {
        background: '#000000ff',
        menu: '#000000ff',
        menuSelected: '#d4d4d4ff',
        menuBorder: '#aaaaaaee',
        text: '#ccccccff',
        highlight: '#000000ff',
        progressBar: '#ccccccff',
        countdown: '#aaaaaaee',
        helpText: '#999999ff'
      },
      menu: {
        title: 'GNU GRUB  version 2.12 (Ventoy)',
        left: 8, top: 16, width: 84, height: 64,
        alignment: 'left', padding: 10, borderRadius: 0, borderWidth: 2, backdropBlur: 0
      },
      icons: { pack: 'mono', showIcons: false, size: 18 },
      animation: { bgEffect: 'none' }
    }
  }
];

export function buildStateFromPreset(presetId, currentState = null) {
  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const next = createDefaultState();

  // Preserve custom boot entries if user already customized them
  if (currentState && currentState.menu && currentState.menu.entries) {
    next.menu.entries = currentState.menu.entries.map((e) => ({ ...e }));
  }

  next.meta.name = preset.name;
  next.meta.presetId = preset.id;

  const deepApply = (target, src) => {
    for (const [k, v] of Object.entries(src)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && target[k] && typeof target[k] === 'object') {
        deepApply(target[k], v);
      } else {
        target[k] = v;
      }
    }
  };
  deepApply(next, preset.patch);
  return next;
}

/**
 * Generate a cohesive AI/Harmony color palette from a base hue.
 */
export function generateHarmonyPalette(baseHue = Math.floor(Math.random() * 360)) {
  const h = ((baseHue % 360) + 360) % 360;
  const accentH = (h + 25) % 360;
  const compH = (h + 175) % 360;
  return {
    gradientStart: hslToHex(h, 58, 18, 1).slice(0, 7),
    gradientMid: hslToHex(accentH, 48, 11, 1).slice(0, 7),
    gradientEnd: hslToHex(h, 42, 6, 1).slice(0, 7),
    colors: {
      background: hslToHex(h, 42, 6, 1),
      menu: hslToHex(h, 38, 11, 0.82),
      menuSelected: hslToHex(accentH, 86, 56, 0.36),
      menuBorder: hslToHex(accentH, 80, 65, 0.42),
      text: hslToHex(h, 24, 90, 1),
      highlight: '#ffffffff',
      progressBar: hslToHex(accentH, 90, 60, 1),
      countdown: hslToHex(compH, 68, 76, 1),
      helpText: hslToHex(h, 22, 74, 0.85)
    }
  };
}

/**
 * Random Theme Generator — creates a polished, readable random theme.
 */
export function generateRandomTheme(currentState) {
  const hue = Math.floor(Math.random() * 360);
  const pal = generateHarmonyPalette(hue);
  const next = createDefaultState();
  if (currentState && currentState.menu && currentState.menu.entries) {
    next.menu.entries = currentState.menu.entries.map((e) => ({ ...e }));
  }

  const fonts = [
    'Inter, system-ui, sans-serif',
    'Segoe UI, system-ui, sans-serif',
    'JetBrains Mono, monospace',
    'Georgia, serif'
  ];
  const packs = ['fluent', 'minimal', 'neon', 'mono'];
  const effects = ['none', 'particles', 'aurora', 'scanlines'];

  next.meta.name = `Studio Mix #${Math.floor(100 + Math.random() * 900)}`;
  next.meta.presetId = 'custom';
  next.background.mode = 'gradient';
  next.background.gradientType = Math.random() > 0.5 ? 'linear' : 'radial';
  next.background.gradientAngle = Math.floor(Math.random() * 360);
  next.background.gradientStart = pal.gradientStart;
  next.background.gradientMid = pal.gradientMid;
  next.background.gradientEnd = pal.gradientEnd;
  next.colors = pal.colors;
  next.font.family = fonts[Math.floor(Math.random() * fonts.length)];
  next.font.size = 16 + Math.floor(Math.random() * 5);
  next.menu.borderRadius = [0, 6, 12, 18][Math.floor(Math.random() * 4)];
  next.menu.width = 56 + Math.floor(Math.random() * 18);
  next.menu.left = Math.round((100 - next.menu.width) / 2);
  next.menu.backdropBlur = [0, 10, 18][Math.floor(Math.random() * 3)];
  next.icons.pack = packs[Math.floor(Math.random() * packs.length)];
  next.animation.bgEffect = effects[Math.floor(Math.random() * effects.length)];

  return next;
}
