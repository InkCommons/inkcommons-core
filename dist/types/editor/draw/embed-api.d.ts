import type { EditorStorage } from '../app/storage';
import type { MermaidRenderer } from './mermaid';
import type { Tool } from './editor';
import { drawingStatus } from './digest';
import type { Paper } from '../../paper';
import { isDrawing, isWriterSvg } from './svg';
export { drawingStatus, isDrawing, isWriterSvg };
/** How the editor opens for the host. */
export interface HostDrawOptions {
    /** Optional host-managed editor preferences and remembered signature storage. */
    storage?: EditorStorage;
    /** Optional isolated local renderer supplied by the host. */
    renderMermaid?: MermaidRenderer;
    /** Expand the canvas in every direction while preserving ink coordinates. */
    expandable?: boolean;
    /** Minimum canvas dimensions for coordinate-preserving ink. */
    minWidth?: number;
    minHeight?: number;
    /** Editor grid in drawing units, for the snap and the default squares. */
    gridSpacing?: number;
    /** Legacy: squares (true) or blank paper (false) when `paper` is not given. */
    gridVisible?: boolean;
    /** The host's paper, shown when the drawing has none of its own (see `DrawOptions.paper`). */
    paper?: Paper;
    /** The papers of the paper menu. */
    papers?: Paper[];
    /** Called when the drawing is kept with another paper than at opening; InkML cannot hold the paper. */
    onPaperChange?: (paper: Paper) => void;
    /**
     * EMBED-027: the language of the editor's interface ('en', 'fr', 'zh', or a
     * tag such as 'fr-CA'), without storage; see `setEditorLocale`. When absent,
     * the editor keeps the language it has.
     */
    locale?: string;
    /** Cancel an open editor when the host is unloaded or revoked. */
    signal?: AbortSignal;
    /** Open the source-preserving ordinal timeline for a flat, untimed XY InkML file. */
    timeline?: boolean;
    /** The tool chosen when the editor opens ('free' to draw at once). */
    tool?: Tool;
    /** The whole window for the drawing, fitted to its width, the panels folded (DRAW-022). */
    full?: boolean;
    /** The title of the editor. */
    title?: string;
    /**
     * EMBED-024: how ink given back is written: 'full' (by default) with every
     * channel the pen gave, or 'compact' for a sketch kept in a note: X, Y and
     * F only, rounded, without declaration nor whitespace.
     */
    ink?: 'compact' | 'full';
    /**
     * EMBED-026: the sketch bar (DRAW-027) in place of the toolbar and the
     * properties; by default for InkML ink, not for an SVG.
     */
    sketch?: boolean;
}
/**
 * EMBED-022: what a text holds, by its root element: an SVG picture, InkML
 * ink (an `ink` element of the InkML namespace), or neither (null).
 */
export declare function drawingFormat(text: string): 'svg' | 'inkml' | null;
/**
 * Opens the drawing editor on the text of a file: an SVG drawing made here as
 * it was saved, another SVG with its simple shapes editable, InkML ink as
 * freehand strokes (with the freehand tool and the sketch bar, EMBED-026,
 * unless told otherwise), or a new drawing for `null` (or an empty text).
 * When another program changed what a drawing made here shows, the user
 * chooses first between the SVG as it is and the drawing (DRAW-026). Resolves with InkML while the drawing opened
 * from InkML holds only strokes, else with the standalone SVG of the drawing,
 * its editable drawing in its metadata (`drawingFormat` tells which), or
 * `null` when the user cancels. Rejects what is neither an SVG picture nor
 * InkML.
 * Protected sources use the timeline or, for profiled editor output,
 * the original capture format. Unsupported sources reject before editing.
 */
export declare function editDrawing(host: HTMLElement, text: string | null, options?: HostDrawOptions): Promise<string | null>;
/**
 * DRAW-039: inspect existing source without opening an editor. Empty means zero
 * graphic objects or traces; it neither discards metadata nor authorises deletion.
 */
export declare function drawingContent(source: string): 'empty' | 'present' | 'unsupported' | 'invalid';
/** An emptied result authorises no file operation. The original source stays with the caller. */
export type DrawingEditResult = {
    status: 'cancelled';
} | {
    status: 'unchanged';
} | {
    status: 'emptied';
} | {
    status: 'saved';
    text: string;
};
/** DRAW-038: edit only sources that the chosen editor can preserve. */
export declare function editDrawingResult(host: HTMLElement, source: string | null, options?: HostDrawOptions): Promise<DrawingEditResult>;
/**
 * EMBED-024: the picture of a drawing for a host to show (as an image), drawn
 * as the editor draws it, without opening the editor: a drawing made here
 * drawn again from its editable drawing, InkML ink drawn with its pressure and
 * brushes, an SVG made elsewhere, or a drawing whose visible part another
 * program changed, as it shows. Without the editable drawing (smaller, and
 * nothing to edit in a picture), scripts and event handlers; null for a text
 * that is not a drawing.
 */
export declare function drawingSvg(text: string): Promise<string | null>;
