import ar from './translations.ar.json';
import en from './translations.en.json';

export const DICTIONARIES = { ar, en };
export const SUPPORTED_LANGUAGES = ['ar', 'en'];

/**
 * Resolve a translation key. Missing English entries fall back to Arabic
 * (the source language) so a half-translated build never shows raw keys.
 */
export function translate(key, language = 'ar', variables = null) {
  if (!key) return '';
  const dictionary = DICTIONARIES[language] || DICTIONARIES.ar;
  let value = dictionary[key];
  if (typeof value !== 'string') value = DICTIONARIES.ar[key];
  if (typeof value !== 'string') {
    if (import.meta.env?.DEV) console.warn(`[i18n] Missing key: ${key}`);
    return key;
  }
  if (!variables) return value;
  return value.replace(/\{(\w+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(variables, name) ? String(variables[name]) : match,
  );
}

export function isSupportedLanguage(value) {
  return SUPPORTED_LANGUAGES.includes(value);
}
