/** Internationalisation (UI-007..UI-010): English, French, Simplified Chinese. */
import { type MessageKey } from './en';
export type Locale = 'en' | 'fr' | 'zh';
export type { MessageKey };
export declare const LOCALES: {
    code: Locale;
    label: string;
}[];
/** Pick the best supported locale from a list of BCP 47 tags. */
export declare function detectLocale(preferred: readonly string[]): Locale;
export declare function initLocale(): Locale;
/** A supported locale from a code or a BCP 47 tag ('fr', 'fr-CA', 'zh-Hans'); undefined for any other. */
export declare function supportedLocale(tag: unknown): Locale | undefined;
/** The BCP 47 tag of a locale, for a `lang` attribute. */
export declare function localeTag(locale?: Locale): string;
/**
 * EMBED-027: the language of the editor's interface, chosen by a host: kept
 * for the rest of the page's life, neither stored nor written to the page's
 * own `lang` (the editor's dialog carries its own). A code or a tag the editor
 * does not support changes nothing. Returns the language the editor speaks.
 */
export declare function setEditorLocale(tag: string): Locale;
export declare function setLocale(locale: Locale, { persist }?: {
    persist?: boolean | undefined;
}): void;
export declare function getLocale(): Locale;
export declare function onLocaleChange(fn: (l: Locale) => void): () => void;
/** Translate a key, replacing `{param}` placeholders. */
export declare function t(key: MessageKey, params?: Record<string, string | number>): string;
export declare function catalogs(): Record<Locale, Record<string, string>>;
