import { type Drawing, type Pt, type Shape } from './model';
import { type SymbolDef } from './symbols';
import type { EditorStorage } from '../app/storage';
import { type MermaidRenderer } from './mermaid';
/** DRAW-028: the lasso; DRAW-029: the hand, both of the sketch bar. */
export type Tool = 'select' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'free' | 'highlight' | 'text' | 'wire' | 'eraser' | 'lasso' | 'hand';
/** PDF-021: how the editor opens — over a picture of a PDF page, for example. */
export interface DrawOptions {
    storage?: EditorStorage;
    renderMermaid?: MermaidRenderer;
    expandable?: boolean;
    gridSpacing?: number;
    gridVisible?: boolean;
    /** Cancel an open editor when the host is unloaded or revoked. */
    signal?: AbortSignal;
    /** A picture under the drawing, the size of the drawing, not part of it. */
    background?: string;
    /** The title of the dialog. */
    title?: string;
    /** The drawing's size cannot be changed (a page). */
    fixedSize?: boolean;
    /** The tool chosen when the editor opens. */
    tool?: Tool;
    /**
     * PDF-021: the whole window for the drawing, fitted to its width; the
     * symbols and objects panels hidden until asked for, no export buttons.
     */
    full?: boolean;
    /**
     * DRAW-027: a sketch — one bar of icon buttons (pen, eraser, lasso, hand,
     * colours, widths, pressure, history, zoom, clear) in place of the toolbar
     * and the properties, shown on demand.
     */
    sketch?: boolean;
}
/** The name read by screen readers and shown in the list of objects (DRAW-011). */
export declare function shapeName(s: Shape): string;
export declare function symbolPreview(def: SymbolDef): string;
export declare function editDrawing(host: HTMLElement, initial?: Drawing, options?: DrawOptions): Promise<Drawing | null>;
/** Ramer–Douglas–Peucker: fewer points along a freehand stroke. */
export declare function simplify(points: Pt[], tolerance: number): Pt[];
