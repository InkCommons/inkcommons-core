/**
 * Writing paper behind a drawing: blank, squares, ruled lines, Seyès ruling
 * (French "grands carreaux") or a dot grid.
 *
 * The paper is presentation only. It is never part of the ink, of the picture
 * of a drawing (`pictureSvg`), of its digest or of its exports. Lengths are in
 * drawing units (CSS pixels, see `mmToDrawingUnits`) and the ruling is
 * anchored at the drawing origin (0, 0), so it stays in place when the canvas
 * grows or a preview is cropped.
 *
 * This module has no imports so that hosts can render the same paper in their
 * own previews.
 */
export type PaperKind = 'blank' | 'squares' | 'ruled' | 'seyes' | 'dots';
export declare const PAPER_KINDS: readonly PaperKind[];
export interface Paper {
    kind: PaperKind;
    /**
     * Squares and dots: the step of the grid. Ruled: the line height. Seyès: the
     * main square, crossed by three thin horizontal lines. Drawing units.
     */
    spacing?: number;
    /** X of a vertical margin line, in drawing units. None when absent; ignored on blank paper. */
    margin?: number;
}
/** Nominal spacing of each ruled paper, in millimetres. */
export declare const PAPER_SPACING_MM: Readonly<Record<Exclude<PaperKind, 'blank'>, number>>;
/** Margin line of a standard paper, in main squares or lines from the origin. */
export declare const PAPER_MARGIN_STEPS = 4;
/**
 * A paper with the usual spacing; `margin` adds a margin line to ruled and
 * Seyès paper, `marginSteps` main squares or lines from the origin
 * (`PAPER_MARGIN_STEPS` by default, 0 for none). The margin stays on a
 * vertical line of the ruling.
 */
export declare function standardPaper(kind: PaperKind, options?: {
    spacingMm?: number;
    margin?: boolean;
    marginSteps?: number;
}): Paper;
/** The usual choice of papers, as an editor offers it when the host gives none. */
export declare function standardPapers(options?: {
    margin?: boolean;
}): Paper[];
/**
 * A valid copy of a paper read from a file or a host, with only the known
 * fields; undefined when it is not a paper. An invalid spacing falls back to
 * the usual one and an invalid margin is dropped.
 */
export declare function normalizePaper(value: unknown): Paper | undefined;
/** Whether two papers look the same. */
export declare function samePaper(a: Paper | undefined, b: Paper | undefined): boolean;
/** The nominal spacing of a paper in millimetres, rounded to a tenth; undefined for blank paper. */
export declare function paperSpacingMm(paper: Paper): number | undefined;
/**
 * Light paper colours, as in a school notebook. Seyès keeps its hierarchy:
 * the main lines, every main square, are a stronger blue-violet than the
 * thin lines and the verticals, and the margin is red. Hosts may restyle the
 * classes below, or pass `theme: 'dark'` for `PAPER_COLOURS_DARK`.
 */
export declare const PAPER_COLOURS: {
    readonly squares: '#c8d0da';
    readonly ruled: '#a9bedb';
    readonly seyesMinor: '#ccd6ee';
    readonly seyesVertical: '#b4bde6';
    readonly seyesMajor: '#6a70c8';
    readonly dot: '#98a4b3';
    readonly margin: '#de6f7b';
};
/**
 * Paper colours for a dark sheet: faint thin lines and verticals, bright
 * main lines and a pink margin, all well below light ink in contrast.
 */
export declare const PAPER_COLOURS_DARK: Readonly<Record<keyof typeof PAPER_COLOURS, string>>;
/** Line widths in drawing units. Seyès main lines are 1.5 times the thin ones. */
export declare const PAPER_WIDTHS: {
    readonly squares: 0.5;
    readonly ruled: 0.6;
    readonly seyesMinor: 0.5;
    readonly seyesVertical: 0.5;
    readonly seyesMajor: 0.75;
    readonly margin: 0.9;
};
export interface PaperBox {
    x: number;
    y: number;
    width: number;
    height: number;
}
/**
 * SVG markup of a paper over a box of the drawing, to put inside an `svg`
 * element whose user space is the drawing's: a group (class `ic-paper`) with
 * a pattern, a rectangle filled with it and the margin line. It draws lines
 * only, no background. The lines have the classes `ic-paper-line`,
 * `ic-paper-major`, `ic-paper-vertical` (Seyès), `ic-paper-dot` and
 * `ic-paper-margin`. Empty for blank or invalid paper. `id` names the
 * pattern; give each paper of a document its own. `theme: 'dark'` uses
 * `PAPER_COLOURS_DARK` for a dark sheet.
 */
export declare function paperSvg(paper: Paper | undefined, box: PaperBox, options?: {
    id?: string;
    theme?: 'light' | 'dark';
}): string;
