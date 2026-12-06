/**
 * validators.js — Non-blocking Theme Validator & Export Size Estimator
 * Checks: Missing background, invalid colors, missing fonts, broken image refs,
 * invalid paths, layout bounds, and text readability contrast.
 * Never blocks export.
 */

import { normalizeHex, getContrastRatio } from './state.js';
import { t } from './i18n.js';

export function validateTheme(state) {
  const warnings = [];

  // 1. Missing background
  if (state.background.mode === 'image' && !state.background.imageData) {
    warnings.push({
      id: 'missing-bg',
      severity: 'warning',
      category: t('cat_Background'),
      message: t('val_missingBg')
    });
  } else if (state.background.mode === 'solid' && !state.background.imageData) {
    warnings.push({
      id: 'solid-bg-info',
      severity: 'info',
      category: t('cat_Background'),
      message: t('val_solidBgInfo')
    });
  }

  // 2. Broken image references
  if (state.background.imageData && !state.background.imageData.startsWith('data:image/')) {
    warnings.push({
      id: 'broken-bg-ref',
      severity: 'warning',
      category: t('cat_Background'),
      message: t('val_brokenBgRef')
    });
  }

  for (const [key, iconObj] of Object.entries(state.icons.customIcons || {})) {
    if (!iconObj || !iconObj.dataUrl || !iconObj.dataUrl.startsWith('data:image/')) {
      warnings.push({
        id: `broken-icon-${key}`,
        severity: 'warning',
        category: t('cat_Icons'),
        message: t('val_brokenIcon', { key })
      });
    }
  }

  // 3. Invalid colors
  for (const [key, val] of Object.entries(state.colors || {})) {
    if (!normalizeHex(val)) {
      warnings.push({
        id: `invalid-color-${key}`,
        severity: 'warning',
        category: t('cat_Colors'),
        message: t('val_invalidColor', { key, val })
      });
    }
  }

  // 4. Contrast readability check
  if (normalizeHex(state.colors.text) && normalizeHex(state.colors.menu)) {
    const ratio = getContrastRatio(state.colors.text, state.colors.menu);
    if (ratio < 3.0) {
      warnings.push({
        id: 'low-contrast',
        severity: 'warning',
        category: t('cat_Accessibility'),
        message: t('val_lowContrast', { ratio: ratio.toFixed(1) })
      });
    }
  }

  // 5. Missing fonts
  const ventoyFontPath = (state.ventoy.font || '').trim();
  if (
    ventoyFontPath &&
    ventoyFontPath !== 'fonts/default.pf2' &&
    !state.font.customFontData
  ) {
    warnings.push({
      id: 'missing-font-file',
      severity: 'warning',
      category: t('cat_Fonts'),
      message: t('val_missingFont', { path: ventoyFontPath })
    });
  }

  // 6. Invalid paths
  const pathFields = [
    { name: 'background', val: state.ventoy.background },
    { name: 'icon', val: state.ventoy.icon },
    { name: 'font', val: state.ventoy.font }
  ];
  const illegalPathRe = /[<>:"|?*]|\.\.\//;
  for (const pf of pathFields) {
    if (pf.val && illegalPathRe.test(pf.val)) {
      warnings.push({
        id: `invalid-path-${pf.name}`,
        severity: 'warning',
        category: t('cat_Paths'),
        message: t('val_invalidPath', { name: pf.name, val: pf.val })
      });
    }
  }

  // 7. Layout overflow check
  if (state.menu.left + state.menu.width > 100 || state.menu.top + state.menu.height > 100) {
    warnings.push({
      id: 'menu-bounds',
      severity: 'warning',
      category: t('cat_Layout'),
      message: t('val_menuBounds')
    });
  }

  const actionableWarnings = warnings.filter((w) => w.severity === 'warning');
  return {
    valid: actionableWarnings.length === 0,
    warningCount: actionableWarnings.length,
    items: warnings
  };
}

/**
 * Estimate exported ZIP byte size for status bar display.
 */
export function estimateExportSizeBytes(state) {
  let bytes = 12 * 1024;
  if (state.background.mode === 'image' && state.background.imageData) {
    bytes += Math.round(state.background.imageData.length * 0.65);
  } else {
    bytes += 36 * 1024;
  }

  if (state.font.customFontData) {
    bytes += Math.round(state.font.customFontData.length * 0.75);
  }

  for (const iconObj of Object.values(state.icons.customIcons || {})) {
    if (iconObj && iconObj.dataUrl) {
      bytes += Math.round(iconObj.dataUrl.length * 0.75);
    }
  }

  return bytes;
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
