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

export const PALETTE_IDS: readonly PaletteId[] = ['colour', 'mono', 'high-contrast', 'non-glare'];

export interface Palette { background: string; colours: Readonly<Record<ColourRole, string>> }

const colourLight: Palette = {
  background: '#ffffff',
  colours: {
    major: '#6a70c8', minor: '#ccd6ee', rule: '#8ea6d4', grid: '#b7c3d8', vertical: '#b4bde6',
    guide: '#7f95c9', midline: '#8e9ad0', slant: '#c9d0e4', margin: '#de6f7b',
    red: '#d9534f', blue: '#4f7cc9', band: '#e3f1d6', sky: '#dcecfb', grass: '#e0f0d2', earth: '#f0e1cf',
    alternate: '#fff3c4',
  },
};

const colourDark: Palette = {
  background: '#222528',
  colours: {
    major: '#9aa3f5', minor: '#363f56', rule: '#5d73a0', grid: '#46526a', vertical: '#3f4a6c',
    guide: '#6d82b8', midline: '#6874ad', slant: '#3a4258', margin: '#ff7f93',
    red: '#ff7b72', blue: '#79a2ef', band: '#26361f', sky: '#1d3046', grass: '#21361f', earth: '#3b2d20',
    alternate: '#3a3420',
  },
};

const monoLight: Palette = {
  background: '#ffffff',
  colours: {
    major: '#4a4a4a', minor: '#cccccc', rule: '#8a8a8a', grid: '#b4b4b4', vertical: '#c2c2c2',
    guide: '#7a7a7a', midline: '#9a9a9a', slant: '#d0d0d0', margin: '#6a6a6a',
    red: '#5a5a5a', blue: '#8a8a8a', band: '#ececec', sky: '#f3f3f3', grass: '#e8e8e8', earth: '#dcdcdc',
    alternate: '#f0f0f0',
  },
};

const monoDark: Palette = {
  background: '#222222',
  colours: {
    major: '#c4c4c4', minor: '#3e3e3e', rule: '#7a7a7a', grid: '#505050', vertical: '#474747',
    guide: '#8a8a8a', midline: '#6e6e6e', slant: '#424242', margin: '#a8a8a8',
    red: '#b0b0b0', blue: '#7a7a7a', band: '#303030', sky: '#2c2c2c', grass: '#333333', earth: '#3b3b3b',
    alternate: '#363636',
  },
};

const contrastLight: Palette = {
  background: '#ffffff',
  colours: {
    major: '#1d2486', minor: '#8592c4', rule: '#1f4f9e', grid: '#566479', vertical: '#7b86b8',
    guide: '#24408a', midline: '#2f3f99', slant: '#8f97b5', margin: '#b0001a',
    red: '#b0001a', blue: '#123f9c', band: '#c9e8b0', sky: '#bfdcf7', grass: '#c4e6aa', earth: '#e3c6a3',
    alternate: '#ffe680',
  },
};

const contrastDark: Palette = {
  background: '#000000',
  colours: {
    major: '#e0e4ff', minor: '#5a6488', rule: '#a9c2ff', grid: '#8a96ad', vertical: '#6a76a6',
    guide: '#b9c8ff', midline: '#a3adf0', slant: '#5e6680', margin: '#ff6b81',
    red: '#ff6b6b', blue: '#9cbcff', band: '#1f3318', sky: '#172b44', grass: '#1e3419', earth: '#36281a',
    alternate: '#363012',
  },
};

const glareLight: Palette = {
  background: '#fbf5e6',
  colours: {
    major: '#6c6aa8', minor: '#d6d3e2', rule: '#9aa6c2', grid: '#c4c3cc', vertical: '#c3c2da',
    guide: '#8c93b8', midline: '#9a9bc2', slant: '#d5d2dd', margin: '#c98282',
    red: '#c46a5e', blue: '#6f84b5', band: '#e6ecd0', sky: '#e1e7ee', grass: '#e3ebd2', earth: '#ecdcc6',
    alternate: '#f6e7b8',
  },
};

const glareDark: Palette = {
  background: '#25231f',
  colours: {
    major: '#b3afe0', minor: '#3f3c46', rule: '#6a7290', grid: '#4b4a50', vertical: '#45435a',
    guide: '#7c81a6', midline: '#6f7096', slant: '#3e3c44', margin: '#d99595',
    red: '#d98a80', blue: '#8b9cc8', band: '#2e3424', sky: '#28303a', grass: '#2b3323', earth: '#3a3024',
    alternate: '#3b3523',
  },
};

export const PALETTES: Readonly<Record<PaletteId, Readonly<Record<Theme, Palette>>>> = {
  colour: { light: colourLight, dark: colourDark },
  mono: { light: monoLight, dark: monoDark },
  'high-contrast': { light: contrastLight, dark: contrastDark },
  'non-glare': { light: glareLight, dark: glareDark },
};

export function palette(id: PaletteId = 'colour', theme: Theme = 'light'): Palette {
  return (PALETTES[id] ?? PALETTES.colour)[theme === 'dark' ? 'dark' : 'light'];
}

/** WCAG relative luminance of a `#rrggbb` colour. */
export function luminance(hex: string): number {
  const v = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!v) return NaN;
  const c = [0, 2, 4].map((i) => parseInt(v[1]!.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
}

/** WCAG contrast ratio between two colours. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}
