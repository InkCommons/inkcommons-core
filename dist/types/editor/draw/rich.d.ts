/**
 * DRAW-020, PDF-021: a text box whose parts have their own size, weight,
 * slant, underline and colour — runs of text, lines broken by "\n".
 */
import type { TextRun, TextShape } from './model';
/** The runs of a text, one plain run when it has none (or they no longer match its text). */
export declare function runsOf(s: Pick<TextShape, 'text' | 'runs'>): TextRun[];
/** Neighbours of the same look merged, empty ones dropped; undefined when nothing has a look of its own. */
export declare function normalizeRuns(runs: TextRun[]): TextRun[] | undefined;
/** The runs cut into lines. */
export declare function runLines(runs: TextRun[]): TextRun[][];
/** The height of each line, from its largest text. */
export declare function lineSizes(s: Pick<TextShape, 'text' | 'runs' | 'size'>): number[];
/**
 * The distance from a line's baseline to the next one's: the first's part
 * below its baseline and the second's above, as a browser lays out lines
 * 1.2 × their size high; 1.2 × the size between lines of one size.
 */
export declare const lineGap: (above: number, below: number) => number;
/** The look of some runs set or toggled (a size, bold…) on all of them. */
export declare function styleRuns(runs: TextRun[], look: Partial<Omit<TextRun, 'text'>>): TextRun[];
/** The runs as HTML for an editable element, sizes in drawing units × `scale`. */
export declare function runsToHtml(runs: TextRun[], scale: number): string;
/**
 * The runs of an edited element: its text with the look given by the tags and
 * inline styles around each part (bold from Ctrl+B, sizes set by the editor…).
 * Sizes are read back in drawing units, through `scale`.
 */
export declare function runsFromHtml(root: HTMLElement, scale: number, base: {
    size: number;
    fill: string;
}): TextRun[];
