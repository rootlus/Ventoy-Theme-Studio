/**
 * exporter.js — Ventoy Theme ZIP Export Engine & JSON Project Exporter
 * Generates:
 *   theme/
 *     background.png
 *     theme.txt
 *     ventoy.json
 *     menu_c.png
 *     select_c.png
 *     fonts/
 *     icons/
 * Exported as ventoy-theme.zip
 */

import { generateThemeTxt, generateVentoyJson } from './parser.js';
import { rasterizeIconToPngBytes, getBuiltinIconSvg } from './icons.js';
import { createZipBlob } from './zip.js';
import { hexToCssRgba } from './state.js';

function dataUrlToBytes(dataUrl) {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return new Uint8Array();
  const meta = dataUrl.slice(0, comma);
  const body = dataUrl.slice(comma + 1);
  if (meta.includes(';base64')) {
    const bin = atob(body);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new TextEncoder().encode(decodeURIComponent(body));
}

/**
 * Render the final background (image + filters/transform OR gradient OR solid) to a real PNG.
 */
async function renderBackgroundPngBytes(state) {
  const [resW, resH] = (state.ventoy.gfxmode || '1920x1080').split('x').map(Number);
  const width = Number.isFinite(resW) && resW >= 640 ? Math.min(resW, 1920) : 1920;
  const height = Number.isFinite(resH) && resH >= 480 ? Math.min(resH, 1080) : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Base solid background color
  ctx.fillStyle = hexToCssRgba(state.colors.background);
  ctx.fillRect(0, 0, width, height);

  const bg = state.background;
  ctx.save();
  ctx.globalAlpha = (bg.opacity ?? 100) / 100;

  if (bg.mode === 'image' && bg.imageData) {
    const img = await loadImage(bg.imageData);
    if (img) {
      const filters = [
        `blur(${bg.blur || 0}px)`,
        `brightness(${bg.brightness ?? 100}%)`,
        `contrast(${bg.contrast ?? 100}%)`,
        `saturate(${bg.saturation ?? 100}%)`
      ].join(' ');
      ctx.filter = filters;

      const scaleFactor = (bg.scale ?? 100) / 100;
      let drawW = width;
      let drawH = height;

      if (bg.fitMode === 'stretch') {
        drawW = width * scaleFactor;
        drawH = height * scaleFactor;
      } else if (bg.fitMode === 'fit') {
        const ratio = Math.min(width / img.naturalWidth, height / img.naturalHeight) * scaleFactor;
        drawW = img.naturalWidth * ratio;
        drawH = img.naturalHeight * ratio;
      } else if (bg.fitMode === 'center') {
        drawW = img.naturalWidth * scaleFactor;
        drawH = img.naturalHeight * scaleFactor;
      } else {
        // fill / cover
        const ratio = Math.max(width / img.naturalWidth, height / img.naturalHeight) * scaleFactor;
        drawW = img.naturalWidth * ratio;
        drawH = img.naturalHeight * ratio;
      }

      const posX = (bg.positionX ?? 50) / 100;
      const posY = (bg.positionY ?? 50) / 100;
      const dx = (width - drawW) * posX;
      const dy = (height - drawH) * posY;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }
  } else if (bg.mode === 'gradient') {
    let grad;
    if (bg.gradientType === 'radial') {
      grad = ctx.createRadialGradient(
        width * 0.5, height * 0.45, width * 0.04,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.72
      );
    } else {
      const rad = ((bg.gradientAngle - 90) * Math.PI) / 180;
      const cx = width / 2;
      const cy = height / 2;
      const len = Math.hypot(width, height) / 2;
      grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * len,
        cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len,
        cy + Math.sin(rad) * len
      );
    }
    grad.addColorStop(0, bg.gradientStart || '#0b1630');
    grad.addColorStop(0.5, bg.gradientMid || '#132a5e');
    grad.addColorStop(1, bg.gradientEnd || '#091124');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) return resolve(new Uint8Array());
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
    }, 'image/png');
  });
}

/**
 * Render a small PNG tile used by GRUB2 menu_pixmap_style / selected_item_pixmap_style.
 */
function renderColorTilePngBytes(rgbaCss, borderCss = null) {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 16, 16);
    ctx.fillStyle = rgbaCss;
    ctx.fillRect(0, 0, 16, 16);
    if (borderCss) {
      ctx.strokeStyle = borderCss;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, 15, 15);
    }
    canvas.toBlob((blob) => {
      if (!blob) return resolve(new Uint8Array());
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
    }, 'image/png');
  });
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Export complete Ventoy-compatible ZIP package (ventoy-theme.zip).
 */
export async function exportVentoyZip(state) {
  const t0 = performance.now();
  const files = [];

  // 1. theme/theme.txt & theme/ventoy.json
  const themeTxt = generateThemeTxt(state);
  const ventoyJson = generateVentoyJson(state);
  files.push({ path: 'theme/theme.txt', data: themeTxt });
  files.push({ path: 'theme/ventoy.json', data: ventoyJson });

  // 2. theme/background.png
  const bgFilename = (state.ventoy.background || 'background.png').replace(/^\/+/, '');
  const bgBytes = await renderBackgroundPngBytes(state);
  files.push({ path: `theme/${bgFilename}`, data: bgBytes });

  // 3. GRUB2 pixmap tiles for menu & selection highlight
  const menuTile = await renderColorTilePngBytes(hexToCssRgba(state.colors.menu));
  const selectTile = await renderColorTilePngBytes(hexToCssRgba(state.colors.menuSelected));
  files.push({ path: 'theme/menu_c.png', data: menuTile });
  files.push({ path: 'theme/select_c.png', data: selectTile });

  // 4. theme/fonts/
  if (state.font.customFontData && state.font.customFontFile) {
    files.push({
      path: `theme/fonts/${state.font.customFontFile}`,
      data: dataUrlToBytes(state.font.customFontData)
    });
  } else {
    files.push({
      path: 'theme/fonts/README.txt',
      data: 'Place compiled GRUB2 .pf2 fonts here (e.g. via grub-mkfont) or upload a TTF/OTF font in Ventoy Theme Studio.\n'
    });
  }

  // 5. theme/icons/ (export PNG for GRUB2 + SVG source)
  const iconKeys = new Set(state.menu.entries.map((e) => e.iconKey).filter(Boolean));
  iconKeys.add('generic');
  const iconSize = Math.max(24, Math.min(48, Math.round(state.icons.size || 32)));

  for (const key of iconKeys) {
    const pngBytes = await rasterizeIconToPngBytes(key, state.icons, iconSize);
    if (pngBytes.length > 0) {
      files.push({ path: `theme/icons/${key}.png`, data: pngBytes });
    }
    const custom = state.icons.customIcons && state.icons.customIcons[key];
    if (!custom) {
      files.push({
        path: `theme/icons/${key}.svg`,
        data: getBuiltinIconSvg(key, state.icons.pack)
      });
    }
  }

  // 6. Include project snapshot for 1-click re-import
  files.push({
    path: 'theme/studio-project.json',
    data: JSON.stringify(state, null, 2)
  });

  const blob = createZipBlob(files);
  const elapsedMs = Math.round(performance.now() - t0);
  triggerDownload(blob, 'ventoy-theme.zip');

  return {
    filename: 'ventoy-theme.zip',
    size: blob.size,
    fileCount: files.length,
    elapsedMs
  };
}

/**
 * Export JSON project file (.vts.json).
 */
export function exportProjectJson(state) {
  const safeName = (state.meta.name || 'ventoy-theme')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-|-$/g, '') || 'ventoy-theme';
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `${safeName}.vts.json`);
  return `${safeName}.vts.json`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
