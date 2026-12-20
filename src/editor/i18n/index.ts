/** Internationalisation (UI-007..UI-010): English, French, Simplified Chinese. */
import { en, type MessageKey } from './en';
import { fr } from './fr';
import { zh } from './zh';
import { shortcuts } from '../app/shortcut-keys';

export type Locale = 'en' | 'fr' | 'zh';
export type { MessageKey };

export const LOCALES: { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'zh', label: '简体中文' },
];

const CATALOGS: Record<Locale, Record<MessageKey, string>> = { en, fr, zh };
const STORAGE_KEY = 'pwo.locale';
const HTML_LANG: Record<Locale, string> = { en: 'en', fr: 'fr', zh: 'zh-Hans' };

let current: Locale = 'en';
const listeners = new Set<(l: Locale) => void>();

/** Pick the best supported locale from a list of BCP 47 tags. */
export function detectLocale(preferred: readonly string[]): Locale {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    if (base === 'en' || base === 'fr' || base === 'zh') return base;
  }
  return 'en';
}

export function initLocale(): Locale {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
  const locale = stored === 'en' || stored === 'fr' || stored === 'zh' ? stored : detectLocale(typeof navigator === 'undefined' ? [] : navigator.languages ?? [navigator.language]);
  applyLocale(locale);
  return locale;
}

function applyLocale(locale: Locale): void {
  current = locale;
  if (typeof document !== 'undefined') document.documentElement.lang = HTML_LANG[locale];
}

/** A supported locale from a code or a BCP 47 tag ('fr', 'fr-CA', 'zh-Hans'); undefined for any other. */
export function supportedLocale(tag: unknown): Locale | undefined {
  if (typeof tag !== 'string') return undefined;
  const base = tag.toLowerCase().split('-')[0];
  return base === 'en' || base === 'fr' || base === 'zh' ? base : undefined;
}

/** The BCP 47 tag of a locale, for a `lang` attribute. */
export function localeTag(locale: Locale = current): string {
  return HTML_LANG[locale];
}

/**
 * EMBED-027: the language of the editor's interface, chosen by a host: kept
 * for the rest of the page's life, neither stored nor written to the page's
 * own `lang` (the editor's dialog carries its own). A code or a tag the editor
 * does not support changes nothing. Returns the language the editor speaks.
 */
export function setEditorLocale(tag: string): Locale {
  const locale = supportedLocale(tag);
  if (locale && locale !== current) {
    current = locale;
    for (const l of listeners) l(locale);
  }
  return current;
}

export function setLocale(locale: Locale, { persist = true } = {}): void {
  applyLocale(locale);
  try {
    if (persist) localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* storage unavailable */
  }
  for (const l of listeners) l(locale);
}

export function getLocale(): Locale {
  return current;
}

export function onLocaleChange(fn: (l: Locale) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Translate a key, replacing `{param}` placeholders. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = CATALOGS[current][key] ?? en[key] ?? key;
  // UI-025: the shortcuts the text names, as the platform writes them.
  return shortcuts(template.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m)));
}

export function catalogs(): Record<Locale, Record<string, string>> {
  return CATALOGS;
}
