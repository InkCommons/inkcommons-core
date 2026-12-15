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
export declare function setLocale(locale: Locale, { persist }?: {
    persist?: boolean | undefined;
}): void;
export declare function getLocale(): Locale;
export declare function onLocaleChange(fn: (l: Locale) => void): () => void;
/** Translate a key, replacing `{param}` placeholders. */
export declare function t(key: MessageKey, params?: Record<string, string | number>): string;
export declare function catalogs(): Record<Locale, Record<string, string>>;
