/**
 * DRAW-003: a drawing saved as a standalone SVG, the editable drawing kept in
 * its metadata; an SVG made elsewhere opened with its simple shapes editable.
 */
import { type Drawing, type Pt, type Shape } from './model';
export declare const DEFAULT_STROKE = "#000000";
/** A smooth path through freehand points (quadratic curves through the midpoints). */
export declare function smoothPath(pts: Pt[]): string;
export declare function shapeSvg(s: Shape): string;
/** The shapes, junction dots included, without the svg element. */
export declare function drawingBody(d: Drawing): string;
/** EMBED-024: what a drawing shows, its title and its shapes, without the editable drawing. */
export declare function pictureSvg(d: Drawing): string;
/**
 * The SVG of a drawing: what it shows, the editable drawing in its metadata
 * (DRAW-003), its freehand strokes in InkML (DRAW-025), and the digest of
 * what it shows (DRAW-026). The editable drawing keeps the strokes too, so a
 * drawing whose InkML was taken out opens the same.
 */
export declare function toSvg(d: Drawing): string;
/** Whether an SVG holds an editable drawing made here. */
export declare function isDrawing(svg: string): boolean;
/**
 * The drawing of an SVG: the editable drawing of its metadata when made here;
 * otherwise, or when `foreign` (the SVG as it is, DRAW-026), its simple shapes
 * made editable.
 */
export declare function fromSvg(text: string, opts?: {
    foreign?: boolean;
}): Drawing;
