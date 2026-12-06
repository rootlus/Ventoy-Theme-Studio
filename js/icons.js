/**
 * icons.js — Built-in SVG Icon Packs & Custom PNG/SVG Icon Support
 */

export const ICON_PACKS = [
  { id: 'fluent', name: 'Fluent Color' },
  { id: 'minimal', name: 'Minimal Outline' },
  { id: 'neon', name: 'Neon Glow' },
  { id: 'retro', name: 'Retro Terminal' },
  { id: 'mono', name: 'Monochrome' }
];

export const ICON_KEYS = [
  { key: 'windows', label: 'Windows 11' },
  { key: 'ubuntu', label: 'Ubuntu' },
  { key: 'fedora', label: 'Fedora' },
  { key: 'arch', label: 'Arch Linux' },
  { key: 'linuxmint', label: 'Linux Mint' },
  { key: 'memtest', label: 'MemTest86' },
  { key: 'reboot', label: 'Reboot' },
  { key: 'poweroff', label: 'Power Off' },
  { key: 'generic', label: 'Generic ISO' }
];

const PACK_PALETTE = {
  fluent: {
    windows: '#38bdf8',
    ubuntu: '#f97316',
    fedora: '#3b82f6',
    arch: '#06b6d4',
    linuxmint: '#22c55e',
    memtest: '#a855f7',
    reboot: '#eab308',
    poweroff: '#ef4444',
    generic: '#94a3b8'
  },
  neon: {
    windows: '#00f0ff',
    ubuntu: '#ff5e00',
    fedora: '#4d7cff',
    arch: '#00ffd5',
    linuxmint: '#39ff14',
    memtest: '#ff00ea',
    reboot: '#ffe600',
    poweroff: '#ff2a5f',
    generic: '#b8c4ff'
  },
  minimal: {
    windows: '#e2e8f0',
    ubuntu: '#e2e8f0',
    fedora: '#e2e8f0',
    arch: '#e2e8f0',
    linuxmint: '#e2e8f0',
    memtest: '#e2e8f0',
    reboot: '#e2e8f0',
    poweroff: '#e2e8f0',
    generic: '#e2e8f0'
  },
  retro: {
    windows: '#33ff66',
    ubuntu: '#33ff66',
    fedora: '#33ff66',
    arch: '#33ff66',
    linuxmint: '#33ff66',
    memtest: '#33ff66',
    reboot: '#ffb000',
    poweroff: '#ff5555',
    generic: '#33ff66'
  },
  mono: {
    windows: '#cbd5e1',
    ubuntu: '#cbd5e1',
    fedora: '#cbd5e1',
    arch: '#cbd5e1',
    linuxmint: '#cbd5e1',
    memtest: '#cbd5e1',
    reboot: '#cbd5e1',
    poweroff: '#cbd5e1',
    generic: '#cbd5e1'
  }
};

export function getBuiltinIconSvg(iconKey, pack = 'fluent') {
  const palette = PACK_PALETTE[pack] || PACK_PALETTE.fluent;
  const color = palette[iconKey] || palette.generic;
  const isOutline = pack === 'minimal' || pack === 'retro';
  const glowFilter =
    pack === 'neon'
      ? `<defs><filter id="g_${iconKey}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
      : '';
  const filterAttr = pack === 'neon' ? ` filter="url(#g_${iconKey})"` : '';

  const shapes = {
    windows: isOutline
      ? `<rect x="4" y="4" width="7" height="7" rx="1" fill="none" stroke="${color}" stroke-width="1.8"/><rect x="13" y="4" width="7" height="7" rx="1" fill="none" stroke="${color}" stroke-width="1.8"/><rect x="4" y="13" width="7" height="7" rx="1" fill="none" stroke="${color}" stroke-width="1.8"/><rect x="13" y="13" width="7" height="7" rx="1" fill="none" stroke="${color}" stroke-width="1.8"/>`
      : `<rect x="3.5" y="3.5" width="7.8" height="7.8" rx="1.4" fill="${color}"/><rect x="12.7" y="3.5" width="7.8" height="7.8" rx="1.4" fill="${color}" opacity="0.88"/><rect x="3.5" y="12.7" width="7.8" height="7.8" rx="1.4" fill="${color}" opacity="0.88"/><rect x="12.7" y="12.7" width="7.8" height="7.8" rx="1.4" fill="${color}" opacity="0.72"/>`,

    ubuntu: `<circle cx="12" cy="12" r="7.5" fill="none" stroke="${color}" stroke-width="2.2"/><circle cx="12" cy="4.2" r="2.2" fill="${color}"/><circle cx="5.2" cy="16" r="2.2" fill="${color}"/><circle cx="18.8" cy="16" r="2.2" fill="${color}"/>`,

    fedora: `<circle cx="12" cy="12" r="9" fill="${isOutline ? 'none' : color}" ${isOutline ? `stroke="${color}" stroke-width="1.8"` : 'opacity="0.22"'}/><path d="M13.5 7.5a2.5 2.5 0 0 1 2.5 2.5v.5h-4v5.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 2.5-2.5H11" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,

    arch: `<path d="M12 3L4 20.5c2.4-1.4 4.4-2.1 6-2.1 0-2 .9-3.4 2-3.4s2 1.4 2 3.4c1.6 0 3.6.7 6 2.1L12 3z" fill="${isOutline ? 'none' : color}" stroke="${color}" stroke-width="${isOutline ? '1.8' : '0.8'}" stroke-linejoin="round"/>`,

    linuxmint: `<rect x="3.5" y="4.5" width="17" height="15" rx="4" fill="${isOutline ? 'none' : color}" ${isOutline ? `stroke="${color}" stroke-width="1.8"` : 'opacity="0.22"'}/><path d="M8 15V9.5a2 2 0 0 1 4 0V15m0-4a2 2 0 0 1 4 0V15" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`,

    memtest: `<rect x="4" y="6" width="16" height="12" rx="2" fill="${isOutline ? 'none' : color}" ${isOutline ? `stroke="${color}" stroke-width="1.8"` : 'opacity="0.22"'}/><rect x="7" y="9" width="3" height="6" rx="0.6" fill="${color}"/><rect x="11" y="9" width="2" height="6" rx="0.6" fill="${color}"/><rect x="14.5" y="9" width="2.5" height="6" rx="0.6" fill="${color}"/><path d="M7 18v2.5M12 18v2.5M17 18v2.5M7 3.5V6M12 3.5V6M17 3.5V6" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`,

    reboot: `<path d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><polyline points="20 3.5 20 8.5 15 8.5" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,

    poweroff: `<path d="M12 3.5v8" stroke="${color}" stroke-width="2.3" stroke-linecap="round"/><path d="M17.3 6.7a7.5 7.5 0 1 1-10.6 0" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`,

    generic: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="${color}" stroke-width="2"/><circle cx="12" cy="12" r="2.5" fill="${color}"/>`
  };

  const body = shapes[iconKey] || shapes.generic;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">${glowFilter}<g${filterAttr}>${body}</g></svg>`;
}

/**
 * Resolve HTML markup for rendering an icon in preview or UI lists.
 */
export function renderIconMarkup(iconKey, iconsState) {
  const custom = iconsState.customIcons && iconsState.customIcons[iconKey];
  if (custom && custom.dataUrl) {
    return `<img src="${custom.dataUrl}" alt="${iconKey}" draggable="false" />`;
  }
  return getBuiltinIconSvg(iconKey, iconsState.pack);
}

/**
 * Rasterize an SVG string or data URL to a PNG Uint8Array for Ventoy GRUB2 export.
 */
export function rasterizeIconToPngBytes(iconKey, iconsState, size = 32) {
  return new Promise((resolve) => {
    const custom = iconsState.customIcons && iconsState.customIcons[iconKey];
    const src =
      custom && custom.dataUrl
        ? custom.dataUrl
        : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(getBuiltinIconSvg(iconKey, iconsState.pack));

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      canvas.toBlob((blob) => {
        if (!blob) return resolve(new Uint8Array());
        blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
      }, 'image/png');
    };
    img.onerror = () => resolve(new Uint8Array());
    img.src = src;
  });
}

/**
 * Crisp stroke SVG icons for studio UI controls (replaces all emojis / unicode glyphs).
 */
const UI_SVG_PATHS = {
  shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
};

export function uiIcon(name, size = 14) {
  const path = UI_SVG_PATHS[name] || '';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

