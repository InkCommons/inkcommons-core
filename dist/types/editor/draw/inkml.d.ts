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
export declare function encodeInkml(d: Drawing, options?: InkOptions): string;
/** Whether a text is InkML. */
export declare function isInkml(text: string): boolean;
/** A drawing of the strokes of an InkML file, with their pressure, time, tilt and brushes. */
export interface InkReadOptions {
    preserveCoordinates?: boolean;
    minWidth?: number;
    minHeight?: number;
}
export declare function fromInkml(text: string, options?: InkReadOptions): Drawing;
