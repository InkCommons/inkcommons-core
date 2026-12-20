/**
 * DRAW-025: the freehand strokes of a drawing in InkML (W3C Ink Markup
 * Language): one trace a stroke, its channels X and Y, F (the pressure, from
 * 0 to 1), and T (milliseconds from the start of the stroke) and OTx, OTy
 * (the tilt of the pen, in degrees) when the pen gave them; a brush for the
 * colour, the width and the transparency of each stroke, and `highlighter`
 * set to `true` for a highlighter stroke (MARK-002: drawn below the ink
 * whatever its place among the traces). An InkML file opens as a drawing of
 * freehand strokes.
 *
 * EMBED-024: a compact ink for a sketch kept in a note: X, Y and F only,
 * coordinates rounded to 0.1 and pressure to 0.01, without declaration nor
 * whitespace between the elements.
 */
import { type Drawing } from './model';
export declare const INKML_NS = "http://www.w3.org/2003/InkML";
export declare const INKML_TYPE = "application/inkml+xml";
/** How the ink is written: in full (all the channels, two decimals), or compact (EMBED-024). */
export interface InkOptions {
    compact?: boolean;
    /** Pass the original fromInkml result when saving an edited copy. */
    original?: Drawing;
    /** MARK-002: mark highlighter traces (on unless told otherwise; off only to recognise files written before). */
    highlighterMark?: boolean;
}
/** The ink element of the freehand strokes of a drawing; empty when it has none. */
export declare function inkElement(d: Drawing, { compact, highlighterMark }?: InkOptions): string;
/** An InkML file of the freehand strokes of a drawing; compact, a single ink element without declaration nor whitespace. */
export declare function toInkml(d: Drawing, options?: InkOptions): string;
/** Whether a text is InkML. */
export declare function isInkml(text: string): boolean;
/** A drawing of the strokes of an InkML file, with their pressure, time, tilt and brushes. */
export interface InkReadOptions {
    preserveCoordinates?: boolean;
    minWidth?: number;
    minHeight?: number;
}
export declare function fromInkml(text: string, options?: InkReadOptions): Drawing;
