import { type GeometryOptions } from './geometry';
import type { Ruling } from './types';
/** CSS pixels per millimetre at 96 dpi: the physical size of a ruling on a screen at 100 %. */
export declare const PX_PER_MM: number;
/** A box in host units (CSS px or drawing units). */
export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface ScreenOptions extends Omit<GeometryOptions, 'origin' | 'edges'> {
    /** Host units per mm; `PX_PER_MM` by default (real size). */
    pxPerMm?: number;
    /** Anchor of the ruling in host units (top of a period, start of the verticals); the box's corner by default. */
    origin?: {
        x?: number;
        y?: number;
    };
    /** Paint the palette's sheet colour under the lines. */
    background?: boolean;
}
/**
 * SVG markup of a ruling over a box, for an `svg` whose user space is the
 * host's: a group `ic-ruling` (`data-ruling` holds the id) with one path per
 * line style. Line classes are `ic-ruling-<role>`: major, minor, rule, grid,
 * baseline, midline, ascender, descender, top, bottom, vertical, slant,
 * margin; tints are `ic-ruling-band` and `ic-ruling-alternate`. Lines only,
 * no background, unless `background` is set.
 */
export declare function rulingSvg(r: Ruling, box: Box, options?: ScreenOptions): string;
/** The smallest part of a 2D canvas context the renderer needs. */
export interface CanvasLike {
    save(): void;
    restore(): void;
    beginPath(): void;
    stroke(): void;
    fill(): void;
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    rect(x: number, y: number, w: number, h: number): void;
    setLineDash(segments: number[]): void;
    lineWidth: number;
    strokeStyle: unknown;
    fillStyle: unknown;
    lineCap: string;
}
/** Draws a ruling on a 2D canvas, in the context's current units, with the same geometry as `rulingSvg`. */
export declare function drawRuling(ctx: CanvasLike, r: Ruling, box: Box, options?: ScreenOptions): void;
