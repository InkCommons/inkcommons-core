import type { ColourRole } from './types';
/**
 * Palettes for rulings. Each one gives a colour to every role and the sheet
 * background it was tuned for. The renderers draw no background unless
 * asked; hosts paint their own sheet.
 *
 * - `colour`: school notebook colours (violet-blue main lines, light thin
 *   lines, red margin), in a light and a dark version. Main lines stay well
 *   above thin lines in contrast in both (tested).
 * - `mono`: greys for cheap printers, same hierarchy.
 * - `high-contrast`: darker main lines and margin, for low vision.
 * - `non-glare`: a cream sheet and softer lines; dyslexia style guides
 *   advise against bright white paper.
 */
export type PaletteId = 'colour' | 'mono' | 'high-contrast' | 'non-glare';
export type Theme = 'light' | 'dark';
export declare const PALETTE_IDS: readonly PaletteId[];
export interface Palette {
    background: string;
    colours: Readonly<Record<ColourRole, string>>;
}
export declare const PALETTES: Readonly<Record<PaletteId, Readonly<Record<Theme, Palette>>>>;
export declare function palette(id?: PaletteId, theme?: Theme): Palette;
/** WCAG relative luminance of a `#rrggbb` colour. */
export declare function luminance(hex: string): number;
/** WCAG contrast ratio between two colours. */
export declare function contrast(a: string, b: string): number;
