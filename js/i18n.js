/**
 * i18n.js — Lightweight JSON-Based Internationalization Engine
 * Loads language packs on demand from /locals/<code>.json
 * Automatically detects the user's browser language on first visit.
 */

export const SUPPORTED_LOCALES = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'tr', short: 'TR', name: 'Türkçe' }
];

const FALLBACK_LOCALE = 'en';
const loadedLocales = Object.create(null);
const listeners = new Set();

let currentLocale = FALLBACK_LOCALE;

/**
 * Detect best matching supported locale from browser settings
 * (checks navigator.languages list first, then navigator.language).
 */
export function detectBrowserLocale() {
  try {
    const supported = new Set(SUPPORTED_LOCALES.map((l) => l.code));
    const candidates = [];

    if (typeof navigator !== 'undefined') {
      if (Array.isArray(navigator.languages)) {
        candidates.push(...navigator.languages);
      }
      if (navigator.language) {
        candidates.push(navigator.language);
      }
    }

    for (const raw of candidates) {
      if (!raw || typeof raw !== 'string') continue;
      const lower = raw.toLowerCase();
      if (supported.has(lower)) return lower;
      const base = lower.split('-')[0];
      if (supported.has(base)) return base;
    }
  } catch {
    // Fallback below
  }
  return FALLBACK_LOCALE;
}

function normalizeLocaleCode(code) {
  if (!code || typeof code !== 'string') return null;
  const base = code.toLowerCase().split('-')[0];
  return SUPPORTED_LOCALES.some((l) => l.code === base) ? base : null;
}

/**
 * Fetch and cache a locale JSON file from ../locals/<code>.json.
 */
async function loadLocaleFile(code) {
  const valid = normalizeLocaleCode(code) || FALLBACK_LOCALE;
  if (loadedLocales[valid]) return loadedLocales[valid];

  const url = new URL(`../locals/${valid}.json`, import.meta.url);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load locale "${valid}" (${response.status})`);
  }
  const data = await response.json();
  loadedLocales[valid] = data;
  return data;
}

/**
 * Initialize i18n: loads fallback (en.json) + saved or browser-detected locale JSON.
 */
export async function initI18n(savedLocale = null) {
  const target = normalizeLocaleCode(savedLocale) || detectBrowserLocale();

  await loadLocaleFile(FALLBACK_LOCALE).catch((err) => {
    console.error(err);
    loadedLocales[FALLBACK_LOCALE] = {};
  });

  if (target !== FALLBACK_LOCALE) {
    await loadLocaleFile(target).catch((err) => {
      console.error(err);
    });
  }

  currentLocale = loadedLocales[target] ? target : FALLBACK_LOCALE;
  syncDocumentMeta();
  return currentLocale;
}

export function getLocale() {
  return currentLocale;
}

/**
 * Switch active locale (fetching its JSON file on demand if not yet cached).
 */
export async function setLocale(code, notify = true) {
  const target = normalizeLocaleCode(code) || FALLBACK_LOCALE;

  if (!loadedLocales[FALLBACK_LOCALE]) {
    await loadLocaleFile(FALLBACK_LOCALE).catch(() => {});
  }
  if (!loadedLocales[target]) {
    await loadLocaleFile(target).catch((err) => {
      console.error(err);
    });
  }

  currentLocale = loadedLocales[target] ? target : FALLBACK_LOCALE;
  syncDocumentMeta();

  if (notify) {
    for (const fn of listeners) fn(currentLocale);
  }
  return currentLocale;
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Translate key with optional {param} interpolation. Falls back to English.
 */
export function t(key, params = null) {
  const dict = loadedLocales[currentLocale] || {};
  const fallback = loadedLocales[FALLBACK_LOCALE] || {};
  let str = dict[key] !== undefined ? dict[key] : (fallback[key] !== undefined ? fallback[key] : key);

  if (params && typeof str === 'string') {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

function syncDocumentMeta() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLocale;
  const title = t('appTitle');
  if (title && title !== 'appTitle') {
    document.title = title;
  }
}

/**
 * Apply translations to static HTML elements carrying data-i18n* attributes.
 */
export function applyI18nToDom(root = document) {
  if (!root) return;
  syncDocumentMeta();

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}
