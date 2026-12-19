import { type Frame, type RulingStyle } from './geometry';
import type { Ruling } from './types';
/**
 * Blank notebook sheets as a vector PDF, built in the browser (or Node) with
 * no dependency: lines, dashes, tints and a little Helvetica text. Lengths
 * are exact: 1 pt = 25.4/72 mm, and the document asks viewers not to scale
 * it when printing (`/PrintScaling /None`).
 */
export type PageSize = 'A4' | 'A5' | 'Letter' | 'Legal';
/** Page sizes in mm, portrait. */
export declare const PAGE_SIZES: Readonly<Record<PageSize, readonly [number, number]>>;
export declare const PT_PER_MM: number;
export interface PdfSection {
    ruling: Ruling;
    /** Height of this section, mm; the last section takes the rest of the page. */
    height?: number;
}
export interface PdfOptions extends RulingStyle {
    page?: PageSize;
    orientation?: 'portrait' | 'landscape';
    /** Number of identical pages (1 to 200). */
    pages?: number;
    /** Margin on the other side on even pages (recto-verso). */
    mirror?: boolean;
    /** A small footer line; `false` or absent for none. */
    footer?: false | string;
    /** A 10 cm scale bar to check that the printer did not scale the page. */
    scaleBar?: boolean;
    /** Mixed page: sections stacked from the top (a model line, then practice lines). Overrides the ruling. */
    sections?: readonly PdfSection[];
    /** Document title (metadata). */
    title?: string;
    /** A tracing model, repeated on the writing lines of each page. */
    trace?: PdfTrace;
}
/**
 * A tracing model: a 1-bit picture of the model text (1 = ink), printed in
 * a light colour on the writing lines, its baseline on the ruling's
 * baseline. The host renders the text (with the cursive font engine); the
 * PDF only places it. `baseline` is mm from the top of the picture.
 */
export interface PdfTrace {
    width: number;
    height: number;
    /** Packed rows, most significant bit first, each row padded to a whole byte. */
    bits: Uint8Array;
    widthMm: number;
    heightMm: number;
    baseline: number;
    /** mm from the start of the writing line (after the margin). Default 4. */
    inset?: number;
    /** How many writing lines get the model on each page; all by default. */
    rows?: number;
    /** `#rrggbb`; a light grey by default. */
    colour?: string;
}
/** Where a page puts its ruling, mm from the top-left corner: for tests and the documentation. */
export interface PdfPagePlan {
    width: number;
    height: number;
    sections: {
        ruling: Ruling;
        frame: Frame;
        marginSide?: 'left' | 'right';
    }[];
    /** y of the rules that set the model lines of a copybook apart, mm. */
    separators: number[];
}
/** The layout of page `index` (0-based): page size and each section's frame. */
export declare function pdfPagePlan(r: Ruling, options?: PdfOptions, index?: number): PdfPagePlan;
/** A blank sheet (or `pages` sheets) of a ruling as PDF bytes. */
export declare function rulingPdf(r: Ruling, options?: PdfOptions): Uint8Array;
