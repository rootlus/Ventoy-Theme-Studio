/**
 * importer.js — Import Engine for ZIP, theme.txt, and JSON Project Files
 */

import { parseThemeTxt } from './parser.js';
import { mergeWithDefaults } from './storage.js';
import { readZipBuffer } from './zip.js';

function bytesToDataUrl(bytes, mime) {
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

function guessMime(filename) {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.ttf')) return 'font/ttf';
  if (lower.endsWith('.otf')) return 'font/otf';
  return 'application/octet-stream';
}

/**
 * Import a File (.zip, .txt, or .json) and return { state, summary }.
 */
export async function importThemeFile(file) {
  const lower = file.name.toLowerCase();

  // 1. JSON Studio Project
  if (lower.endsWith('.json')) {
    const text = await file.text();
    const raw = JSON.parse(text);
    // Support either full Studio project JSON or ventoy.json
    if (raw && raw.background && raw.colors && raw.menu) {
      return {
        state: mergeWithDefaults(raw),
        summary: `Imported studio project "${file.name}"`
      };
    }
    throw new Error('JSON file is not a valid Ventoy Theme Studio project.');
  }

  // 2. Plain theme.txt
  if (lower.endsWith('.txt')) {
    const text = await file.text();
    const parsed = parseThemeTxt(text);
    const unknownCount = parsed.unknownOptions.length;
    return {
      state: parsed,
      summary: `Imported ${file.name}${unknownCount ? ` (${unknownCount} unknown option(s) preserved)` : ''}`
    };
  }

  // 3. Ventoy Theme ZIP
  if (lower.endsWith('.zip')) {
    const buf = await file.arrayBuffer();
    const entries = await readZipBuffer(buf);

    // Check if our studio-project.json is bundled inside for lossless restore
    let projectEntry = null;
    let themeTxtEntry = null;
    let bgEntry = null;
    let fontEntry = null;
    const iconEntries = [];

    for (const [path, bytes] of entries.entries()) {
      const p = path.toLowerCase();
      const base = p.split('/').pop();
      if (base === 'studio-project.json') {
        projectEntry = { path, bytes };
      } else if (base === 'theme.txt') {
        themeTxtEntry = { path, bytes };
      } else if (/^background\.(png|jpe?g|webp|bmp)$/.test(base)) {
        bgEntry = { path, base, bytes };
      } else if (/\.(ttf|otf)$/.test(base)) {
        fontEntry = { path, base, bytes };
      } else if (p.includes('icons/') && /\.(png|svg)$/.test(base)) {
        iconEntries.push({ path, base, bytes });
      }
    }

    // If lossless project JSON exists alongside theme.txt, restore it cleanly
    if (projectEntry) {
      const jsonText = new TextDecoder('utf-8').decode(projectEntry.bytes);
      const parsedProj = mergeWithDefaults(JSON.parse(jsonText));
      if (themeTxtEntry) {
        // Also merge any manual edits made to theme.txt
        const txt = new TextDecoder('utf-8').decode(themeTxtEntry.bytes);
        const merged = parseThemeTxt(txt, parsedProj);
        return {
          state: merged,
          summary: `Imported Ventoy ZIP "${file.name}" (${entries.size} files)`
        };
      }
      return {
        state: parsedProj,
        summary: `Imported Ventoy ZIP "${file.name}"`
      };
    }

    if (!themeTxtEntry) {
      throw new Error('No theme.txt found inside the ZIP archive.');
    }

    const themeText = new TextDecoder('utf-8').decode(themeTxtEntry.bytes);
    const state = parseThemeTxt(themeText);

    // Attach background image if present in ZIP
    if (!bgEntry && state.ventoy.background) {
      const wanted = state.ventoy.background.toLowerCase().split('/').pop();
      for (const [path, bytes] of entries.entries()) {
        if (path.toLowerCase().endsWith(wanted)) {
          bgEntry = { path, base: wanted, bytes };
          break;
        }
      }
    }

    if (bgEntry) {
      const mime = guessMime(bgEntry.base);
      state.background.mode = 'image';
      state.background.imageName = bgEntry.base;
      state.background.imageData = bytesToDataUrl(bgEntry.bytes, mime);
    }

    // Attach custom font if present
    if (fontEntry) {
      const mime = guessMime(fontEntry.base);
      const fontName = fontEntry.base.replace(/\.(ttf|otf)$/i, '');
      state.font.customFontFile = fontEntry.base;
      state.font.customFontName = fontName;
      state.font.customFontData = bytesToDataUrl(fontEntry.bytes, mime);
    }

    // Attach custom icons if present (prefer PNG over SVG if both exist)
    for (const ic of iconEntries) {
      const key = ic.base.replace(/\.(png|svg)$/i, '');
      const mime = guessMime(ic.base);
      if (!state.icons.customIcons[key] || ic.base.endsWith('.png')) {
        state.icons.customIcons[key] = {
          name: ic.base,
          mime,
          dataUrl: bytesToDataUrl(ic.bytes, mime)
        };
      }
    }

    return {
      state,
      summary: `Imported ZIP "${file.name}" (${entries.size} files, ${state.unknownOptions.length} unknown options preserved)`
    };
  }

  throw new Error('Unsupported file format. Please import a .zip, theme.txt, or .json file.');
}
