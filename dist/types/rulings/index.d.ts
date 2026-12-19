export { copperplate, ornamentalSlanted, italic, gothic, foundational } from './catalog/calligraphy';
import type { Localised, RegionId, Ruling, RulingScript } from './types';
export * from './types';
export * from './palette';
export * from './geometry';
export * from './render';
export * from './pdf';
/** Every ruling, in catalogue order (by region, then school progression). */
export declare const RULINGS: readonly Ruling[];
export declare const PRODUCT_SHEET = "values from a product sheet (approximate)";
/** The ruling with this id, or undefined. */
export declare function getRuling(id: string): Ruling | undefined;
/** Rulings of a family (the variants of one ruling), in progression order. */
export declare function rulingFamily(family: string): Ruling[];
export interface RegionInfo {
    id: RegionId;
    names: Localised;
    scripts: readonly RulingScript[]; /** Schematic map position, 0–100. */
    map: readonly [number, number];
}
/** Regions of the catalogue, with a schematic position for an inline map (no geodata). */
export declare const REGIONS: readonly RegionInfo[];
export declare const SCRIPT_NAMES: Readonly<Record<RulingScript, Localised>>;
export interface RulingGroup {
    region: RegionInfo;
    rulings: Ruling[];
}
/** Rulings grouped by region, then in school order: for a grouped picker and the atlas. */
export declare function rulingGroups(rulings?: readonly Ruling[]): RulingGroup[];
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
export declare function rulingGuides(r: Ruling, pxPerMm: number): RulingGuides;
/** The scale that gives a ruling's x-height (a character grid: its cell height) this many host units: how a pad's size setting maps to a ruling. */
export declare function pxPerMmForXHeight(r: Ruling, xHeight: number): number;
