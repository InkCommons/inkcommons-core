import { type Pt } from './symbols';
import type { Paper } from '../../paper';
export type { Pt };
export interface Style {
    stroke?: string;
    /** Stroke width. */
    width?: number;
    dash?: 'dash' | 'dot';
    fill?: string;
    opacity?: number;
}
export interface End {
    shape: string;
    /** Index of the pin or connection point. */
    pin: number;
}
export interface RectShape extends Style {
    id: string;
    kind: 'rect';
    x: number;
    y: number;
    w: number;
    h: number;
    r?: number;
}
export interface EllipseShape extends Style {
    id: string;
    kind: 'ellipse';
    x: number;
    y: number;
    w: number;
    h: number;
}
export interface LineShape extends Style {
    id: string;
    kind: 'line';
    points: Pt[];
    closed?: boolean;
    start?: 'arrow';
    end?: 'arrow';
    /** Routed in right angles. */
    ortho?: boolean;
    /** An electrical wire (junction dots, no arrows). */
    wire?: boolean;
    from?: End;
    to?: End;
    label?: string;
}
/**
 * A freehand stroke; `highlight`: drawn with the highlighter (MARK-002);
 * `pressure`: how hard a pen pressed at each point, from 0 to 1 (DRAW-023),
 * one for each point; without it, the stroke has the same width all along.
 * `time`: milliseconds from the start of the stroke, and `tilt`: the tilt of
 * the pen along x and y in degrees, at each point, when the pen gave them
 * (DRAW-025, written in InkML). For a recorded stroke, timeOffset is the
 * delay in milliseconds from the first press in timeSession (DRAW-035).
 */
export interface FreeShape extends Style {
    id: string;
    kind: 'free';
    points: Pt[];
    highlight?: boolean;
    pressure?: number[];
    time?: number[];
    timeSession?: number;
    timeOffset?: number;
    tilt?: [number, number][];
}
/** MARK-002: a highlighter stroke — wide, translucent, yellow by default. */
export declare function highlightShape(id: string, points: Pt[], color?: string, width?: number): FreeShape;
/** A part of a text with a look of its own (DRAW-001, PDF-021); unset fields take the box's. */
export interface TextRun {
    text: string;
    size?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    fill?: string;
}
/** `text` is always the whole text; `runs`, when set, cut it in parts with their own looks. */
export interface TextShape extends Style {
    id: string;
    kind: 'text';
    x: number;
    y: number;
    text: string;
    size?: number;
    runs?: TextRun[];
}
export interface SymbolShape extends Style {
    id: string;
    kind: 'symbol';
    sym: string;
    x: number;
    y: number;
    rot: 0 | 90 | 180 | 270;
    mirror?: boolean;
    ref?: string;
    value?: string;
}
/** An imported SVG path, moved as a whole. */
export interface PathShape extends Style {
    id: string;
    kind: 'path';
    d: string;
    dx?: number;
    dy?: number;
}
/** PDF-021: a picture (a signature…), a data URL, stretched over its box. */
export interface ImageShape {
    id: string;
    kind: 'image';
    x: number;
    y: number;
    w: number;
    h: number;
    href: string;
    alt?: string;
    opacity?: number;
}
/** A Mermaid source and its last validated passive SVG preview. */
export interface MermaidShape {
    id: string;
    kind: 'mermaid';
    version: 1;
    x: number;
    y: number;
    w: number;
    h: number;
    source: string;
    preview: string;
    draft?: string;
}
/** SVG markup kept as it was (groups, transforms, pictures…), moved as a whole. */
export interface RawShape {
    id: string;
    kind: 'raw';
    markup: string;
    dx?: number;
    dy?: number;
}
export type Shape = RectShape | EllipseShape | LineShape | FreeShape | TextShape | SymbolShape | PathShape | RawShape | ImageShape | MermaidShape;
export interface Drawing {
    width: number;
    height: number;
    /** Canvas origin in drawing units (defaults to zero). */
    originX?: number;
    originY?: number;
    /** Grid step; 0 for none. */
    grid: number;
    /** Legacy grid visibility, kept for older readers; `paper` takes precedence. */
    showGrid?: boolean;
    /**
     * The writing paper chosen for this drawing. Presentation only: it is never
     * drawn into the picture or the exports. Absent, the host's paper applies.
     */
    paper?: Paper;
    /** Alternative text (DRAW-011). */
    alt?: string;
    shapes: Shape[];
}
export declare const GRID = 10;
export declare function emptyDrawing(width?: number, height?: number): Drawing;
export declare function newId(d: Drawing): string;
export declare function snap(v: number, grid: number): number;
export declare function shapeById(d: Drawing, id: string): Shape | undefined;
/** A point of a symbol, turned and mirrored like it, in drawing coordinates. */
export declare function placePoint(s: SymbolShape, [px, py]: Pt): Pt;
export declare function pinsOf(s: SymbolShape): Pt[];
/** The points connectors attach to: pins of symbols, middles of the sides of shapes. */
export declare function connectionPoints(s: Shape): Pt[];
/** The bounding box [x0, y0, x1, y1] of a shape, when it can be known without rendering. */
export declare function bbox(s: Shape): [number, number, number, number] | undefined;
/** The next free reference with this prefix (R1, R2…). */
export declare function nextRef(d: Drawing, prefix: string): string;
export declare function placeSymbol(d: Drawing, sym: string, x: number, y: number): SymbolShape;
/** A value written the usual way: "4k7" → "4.7 kΩ", "100n" → "100 nF" (UNIT-001 symbols). */
export declare function formatValue(input: string, unit: string | undefined): string;
/** A path in right angles from a to b, horizontal first unless told otherwise. */
export declare function route(a: Pt, b: Pt, horizontalFirst?: boolean): Pt[];
/** Brings the ends of attached connectors back onto their pins. */
export declare function reconnect(d: Drawing): void;
/** The connectors attached to a shape. */
export declare function attachedTo(d: Drawing, id: string): LineShape[];
export declare function translate(s: Shape, dx: number, dy: number): void;
/** Moves shapes; connectors follow the shapes they are attached to. */
export declare function moveShapes(d: Drawing, ids: string[], dx: number, dy: number): void;
/** Turns the symbols a quarter turn clockwise; DRAW-030: `-1`, counter-clockwise. */
export declare function rotate(d: Drawing, ids: string[], quarters?: 1 | -1): void;
/**
 * Mirrors the symbols left to right, across their own upright axis;
 * DRAW-030: top to bottom, across their own level axis — a half turn more
 * than left to right, so the same `mirror` flag and a turned `rot`.
 */
export declare function mirror(d: Drawing, ids: string[], axis?: 'leftRight' | 'topBottom'): void;
/** Removes shapes, and the connectors left attached to nothing. */
export declare function remove(d: Drawing, ids: string[]): void;
/** Copies of shapes, shifted; new references; connectors between copied shapes follow. */
export declare function duplicate(d: Drawing, ids: string[], dx: number, dy: number): Shape[];
/** Where three or more wire branches meet (DRAW-006), sorted. */
export declare function junctions(d: Drawing): Pt[];
/**
 * DRAW-024: the freehand and highlighter strokes that an eraser of `radius`
 * moved from a to b touches, each within its own width (as wide as a pen
 * pressed it). Other shapes are not strokes: the eraser leaves them.
 */
export declare function strokesHit(d: Drawing, a: Pt, b: Pt, radius: number): string[];
