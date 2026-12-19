/**
 * Notebook rulings ("réglures de cahier"): a catalogue of declarative
 * descriptors, one geometry for SVG, Canvas and PDF, and the letter-zone
 * metadata recognition records. No imports outside this folder, so hosts
 * can vendor the bundle (`@inkcommons/core/rulings`).
 */
import { LATIN_RULINGS } from './catalog/latin';
import { CALLIGRAPHY_RULINGS } from './catalog/calligraphy';
import { SCRIPT_RULINGS } from './catalog/scripts';

export { copperplate, ornamentalSlanted, italic, gothic, foundational } from './catalog/calligraphy';
import type { Localised, RegionId, Ruling, RulingScript } from './types';

export * from './types';
export * from './palette';
export * from './geometry';
export * from './render';
export * from './pdf';

/** Every ruling, in catalogue order (by region, then school progression). */
export const RULINGS: readonly Ruling[] = [...LATIN_RULINGS, ...CALLIGRAPHY_RULINGS, ...SCRIPT_RULINGS].map(withProductNote);

/** Values taken from a retailer's product sheet are approximate: say so. */
function withProductNote(r: Ruling): Ruling {
  if (!r.sources.some((s) => s.product)) return r;
  return { ...r, approximate: [...(r.approximate ?? []), PRODUCT_SHEET] };
}
export const PRODUCT_SHEET = 'values from a product sheet (approximate)';

const byId = new Map(RULINGS.map((r) => [r.id, r]));

/** The ruling with this id, or undefined. */
export function getRuling(id: string): Ruling | undefined {
  return byId.get(id);
}

/** Rulings of a family (the variants of one ruling), in progression order. */
export function rulingFamily(family: string): Ruling[] {
  return RULINGS.filter((r) => r.family === family).sort((a, b) => (a.progression?.step ?? 0) - (b.progression?.step ?? 0));
}

export interface RegionInfo { id: RegionId; names: Localised; scripts: readonly RulingScript[]; /** Schematic map position, 0–100. */ map: readonly [number, number] }

/** Regions of the catalogue, with a schematic position for an inline map (no geodata). */
export const REGIONS: readonly RegionInfo[] = [
  { id: 'US', names: { fr: 'États-Unis et Canada', en: 'United States and Canada' }, scripts: ['latin'], map: [18, 34] },
  { id: 'GB', names: { fr: 'Royaume-Uni et Irlande', en: 'United Kingdom and Ireland' }, scripts: ['latin'], map: [44, 22] },
  { id: 'FR', names: { fr: 'France et francophonie', en: 'France and French-speaking countries' }, scripts: ['latin'], map: [46, 30] },
  { id: 'ES', names: { fr: 'Espagne', en: 'Spain' }, scripts: ['latin'], map: [43, 36] },
  { id: 'DE', names: { fr: 'Allemagne et Autriche', en: 'Germany and Austria' }, scripts: ['latin'], map: [52, 26] },
  { id: 'IT', names: { fr: 'Italie', en: 'Italy' }, scripts: ['latin'], map: [53, 34] },
  { id: 'RU', names: { fr: 'Russie et pays post-soviétiques', en: 'Russia and post-Soviet countries' }, scripts: ['cyrillic'], map: [66, 22] },
  { id: 'AR', names: { fr: 'Monde arabe', en: 'Arab world' }, scripts: ['arabic'], map: [58, 44] },
  { id: 'IN', names: { fr: 'Inde et Asie du Sud', en: 'India and South Asia' }, scripts: ['latin', 'devanagari'], map: [70, 46] },
  { id: 'CN', names: { fr: 'Chine', en: 'China' }, scripts: ['cjk'], map: [79, 36] },
  { id: 'KR', names: { fr: 'Corée', en: 'Korea' }, scripts: ['cjk'], map: [85, 33] },
  { id: 'JP', names: { fr: 'Japon', en: 'Japan' }, scripts: ['cjk'], map: [89, 35] },
  { id: 'INT', names: { fr: 'Pédagogie internationale', en: 'International pedagogy' }, scripts: ['latin'], map: [50, 58] },
  { id: 'CAL', names: { fr: 'Calligraphie et cahiers anciens', en: 'Calligraphy and historical copybooks' }, scripts: ['latin'], map: [30, 58] },
];

export const SCRIPT_NAMES: Readonly<Record<RulingScript, Localised>> = {
  latin: { fr: 'Latin', en: 'Latin' },
  cyrillic: { fr: 'Cyrillique', en: 'Cyrillic' },
  devanagari: { fr: 'Devanagari', en: 'Devanagari' },
  arabic: { fr: 'Arabe', en: 'Arabic' },
  cjk: { fr: 'Chinois, japonais, coréen', en: 'Chinese, Japanese, Korean' },
  any: { fr: 'Toutes écritures (quadrillages)', en: 'Any script (grids)' },
};

export interface RulingGroup { region: RegionInfo; rulings: Ruling[] }

/** Rulings grouped by region, then in school order: for a grouped picker and the atlas. */
export function rulingGroups(rulings: readonly Ruling[] = RULINGS): RulingGroup[] {
  return REGIONS.map((region) => ({
    region,
    rulings: rulings.filter((r) => r.region === region.id).sort((a, b) =>
      Number(!a.progression) - Number(!b.progression) || (a.progression?.id ?? '').localeCompare(b.progression?.id ?? '') || (a.progression?.step ?? 0) - (b.progression?.step ?? 0) || (a.level.ages?.[0] ?? 0) - (b.level.ages?.[0] ?? 0)),
  })).filter((g) => g.rulings.length > 0);
}

/**
 * What a capture records about the ruling the writer saw: the ruling id, the
 * scale (host units per mm) and the zone heights in host units. A host puts
 * this in its `guides` manifest field.
 */
export interface RulingGuides {
  ruling: string;
  pxPerMm: number;
  /** In host units: x-height, ascender and descender heights from the baseline, and the row pitch. */
  xHeight?: number;
  ascender?: number;
  descender?: number;
  pitch: number;
  /** Character cell width and height in host units (CJK grids). */
  cell?: [number, number];
}

export function rulingGuides(r: Ruling, pxPerMm: number): RulingGuides {
  const k = (v: number): number => Math.round(v * pxPerMm * 1000) / 1000;
  const z = r.zones;
  return { ruling: r.id, pxPerMm: Math.round(pxPerMm * 10000) / 10000, pitch: k(r.period), ...(z ? { xHeight: k(z.xHeight), ascender: k(z.ascender), descender: k(z.descender) } : {}), ...(r.cells ? { cell: [k(r.cells.width), k(r.cells.height)] as [number, number] } : {}) };
}

/** The scale that gives a ruling's x-height (a character grid: its cell height) this many host units: how a pad's size setting maps to a ruling. */
export function pxPerMmForXHeight(r: Ruling, xHeight: number): number {
  return r.zones ? xHeight / r.zones.xHeight : r.cells ? xHeight / r.cells.height : xHeight / r.period;
}
