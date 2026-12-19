import { type PaletteId, type Theme } from './palette';
import type { ColourRole, Ruling } from './types';
/** A rectangle in mm. */
export interface Frame {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface MarginOption {
    /** `start` and `end` follow the script direction; `left` and `right` are physical. */
    side?: 'start' | 'end' | 'left' | 'right';
    /** Distance from that edge of the frame, mm. */
    distance?: number;
}
export interface RulingStyle {
    theme?: Theme;
    palette?: PaletteId;
    /** Show the ruling's margin (default), hide it (false) or move it. */
    margin?: boolean | MarginOption;
    /** Dys-friendly options: tint every other line, a thicker baseline. */
    dys?: {
        alternate?: boolean;
        thickBaseline?: boolean;
    };
    /** Draw the ruling's tinted bands (default true). */
    bands?: boolean;
    /** Hide slant guides (false), or set their angle in degrees from the baseline (calligraphy: 55 for a roundhand). */
    slant?: boolean | number;
}
export interface GeometryOptions extends RulingStyle {
    /**
     * Anchor of the ruling, mm: the top of a period lies on `y`, and vertical
     * lines are counted from `x` (from the margin line when there is one).
     * Default: the frame's top-left corner.
     */
    origin?: {
        x?: number;
        y?: number;
    };
    /** Edges the margin is measured from, mm. Default: the frame's. */
    edges?: {
        left: number;
        right: number;
    };
}
export type Segment = [number, number, number, number];
export type Rect = [number, number, number, number];
export interface StrokeGroup {
    /** CSS class suffix and meaning: the line role, `vertical`, `slant` or `margin`. */
    role: string;
    colourRole: ColourRole;
    colour: string;
    /** mm */
    weight: number;
    dash?: number[];
    segments: Segment[];
}
export interface FillGroup {
    role: string;
    colourRole: ColourRole;
    colour: string;
    rects: Rect[];
}
export interface Geometry {
    background: string;
    fills: FillGroup[];
    strokes: StrokeGroup[];
}
/** Whether a margin is drawn, on which physical side and how far from it. */
export declare function resolveMargin(r: Ruling, option: RulingStyle['margin']): {
    side: 'left' | 'right';
    distance: number;
    opposite?: number;
} | undefined;
/**
 * Lines, tints and guides of a ruling over a frame, in mm. The single
 * geometry behind the SVG, Canvas and PDF renderers.
 */
export declare function rulingGeometry(r: Ruling, frame: Frame, options?: GeometryOptions): Geometry;
/** Letter zones of one writing line as positions in the period, mm (y grows downwards). */
export interface ZoneLines {
    baseline: number;
    xHeight: number;
    ascender: number;
    descender: number;
    capHeight?: number;
}
/**
 * Where a ruling's writing lines are inside a frame, mm: for each line, the
 * y of its baseline, x-height line, ascender and descender lines. Hosts use
 * them to place a tracing model and to record which zone lines the writer
 * saw. Empty for rulings without zones (plain squares).
 */
export declare function rulingRows(r: Ruling, frame: Frame, origin?: {
    y?: number;
}): ZoneLines[];
