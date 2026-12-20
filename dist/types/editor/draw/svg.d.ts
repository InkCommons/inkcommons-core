/**
 * DRAW-003: a drawing saved as a standalone SVG, the editable drawing kept in
 * its metadata; an SVG made elsewhere opened with its simple shapes editable.
 */
import { type Drawing, type Pt, type Shape } from './model';
export declare const DEFAULT_STROKE = "#000000";
/** A smooth path through freehand points (quadratic curves through the midpoints). */
export declare function smoothPath(pts: Pt[]): string;
export declare function shapeSvg(s: Shape): string;
/**
 * MARK-002: the order shapes are composited in. Highlighter strokes are
 * drawn below the ink (pen strokes, lines, text, symbols, outlines),
 * whatever their order in the drawing: each goes down to just above the last
 * shape before it that hides what is under it (a picture, a filled shape),
 * so a highlighter never disappears under the picture it marks. Highlighter
 * strokes keep their order among themselves, and every other shape its
 * order. The stored order of the shapes is unchanged.
 */
export declare function compositeOrder(shapes: readonly Shape[]): Shape[];
/**
 * How a drawing is written: `legacy`, as before MARK-002 composited
 * highlighters below ink: the shapes in their stored order, and its ink
 * without the highlighter mark. Only to recognise files written then.
 */
export interface WriterOptions {
    legacy?: boolean;
}
/** The shapes, junction dots included, without the svg element. */
export declare function drawingBody(d: Drawing, { legacy }?: WriterOptions): string;
/** EMBED-024: what a drawing shows, its title and its shapes, without the editable drawing. */
export declare function pictureSvg(d: Drawing, options?: WriterOptions): string;
/**
 * The SVG of a drawing: what it shows, the editable drawing in its metadata
 * (DRAW-003), its freehand strokes in InkML (DRAW-025), and the digest of
 * what it shows (DRAW-026). The editable drawing keeps the strokes too, so a
 * drawing whose InkML was taken out opens the same.
 */
export declare function toSvg(d: Drawing, options?: WriterOptions): string;
/**
 * Whether an SVG is exactly what `toSvg` writes for the drawing it holds, so
 * that editing it loses nothing: as written now, or as written before
 * highlighter strokes were composited below ink (MARK-002), when they were
 * written in their stored order. Such an older file, once edited, is saved
 * in the new order.
 */
export declare function isWriterSvg(source: string): boolean;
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
