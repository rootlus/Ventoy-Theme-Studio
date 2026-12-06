/**
 * storage.js — LocalStorage Autosave, UI Preferences & Shareable URL Encoding
 */

import { cloneState, createDefaultState } from './state.js';

const STORAGE_KEY = 'ventoy_theme_studio_project_v1';
const UI_PREF_KEY = 'ventoy_theme_studio_ui_v1';

export function saveAutosave(state) {
  try {
    const payload = JSON.stringify({
      savedAt: Date.now(),
      state
    });
    localStorage.setItem(STORAGE_KEY, payload);
    return { ok: true, strippedAssets: false };
  } catch (err) {
    // Quota exceeded (usually from a very large embedded background image or font)
    try {
      const lean = cloneState(state);
      if (lean.background.imageData && lean.background.imageData.length > 500_000) {
        lean.background.imageData = null;
      }
      if (lean.font.customFontData && lean.font.customFontData.length > 300_000) {
        lean.font.customFontData = null;
      }
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ savedAt: Date.now(), state: lean })
      );
      return { ok: true, strippedAssets: true };
    } catch {
      return { ok: false, error: err };
    }
  }
}

export function loadAutosave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.state) return null;
    return mergeWithDefaults(parsed.state);
  } catch {
    return null;
  }
}

export function clearAutosave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function saveUiPrefs(prefs) {
  try {
    localStorage.setItem(UI_PREF_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadUiPrefs() {
  try {
    const raw = localStorage.getItem(UI_PREF_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function mergeWithDefaults(partial) {
  const base = createDefaultState();
  if (!partial || typeof partial !== 'object') return base;
  const deepMerge = (target, src) => {
    for (const key of Object.keys(src)) {
      const val = src[key];
      if (val === undefined) continue;
      if (Array.isArray(val)) {
        target[key] = cloneState(val);
      } else if (val && typeof val === 'object' && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
        deepMerge(target[key], val);
      } else {
        target[key] = val;
      }
    }
    return target;
  };
  return deepMerge(base, partial);
}

/**
 * Encode a lightweight shareable theme configuration into URL hash.
 * Large binary assets (uploaded images/fonts) are omitted from the URL hash.
 */
export function encodeThemeToHash(state) {
  const shareable = cloneState(state);
  shareable.background.imageData = null;
  shareable.font.customFontData = null;
  shareable.icons.customIcons = {};
  const json = JSON.stringify(shareable);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#theme=${b64}`;
}

export function decodeThemeFromHash(hash = window.location.hash) {
  if (!hash || !hash.startsWith('#theme=')) return null;
  try {
    let b64 = hash.slice(7).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return mergeWithDefaults(JSON.parse(json));
  } catch {
    return null;
  }
}
