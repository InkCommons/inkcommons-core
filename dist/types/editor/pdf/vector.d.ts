/**
 * PDF-021: a drawing (DRAW-001) written as PDF vector graphics — paths,
 * strokes, fills and text kept as text — for the appearance of an annotation
 * or for the content of a page.
 *
 * The operators are in the drawing's own space (y downwards, origin at the
 * top left): the Form XObject that holds them maps that space onto the page
 * with its `/Matrix`.
 */
import type { Drawing } from '../draw/model';
type Matrix = [number, number, number, number, number, number];
/**
 * The faces of a font: regular, bold, italic, bold italic — fonts /F1 to /F4 —
 * and the Symbol font /F5, for the Greek letters and signs the others lack (Ω…).
 */
export type Face = 'R' | 'B' | 'I' | 'BI' | 'S';
export declare const FACE_FONT: Record<Face, string>;
export interface VectorFont {
    /** The text encoded for the font's face, as a PDF string (`<…>`), or null when the font has no glyph for it. */
    encode(text: string, face?: Face): string | null;
    width(text: string, size: number, face?: Face): number;
}
export interface VectorOps {
    /** The content stream. */
    ops: string;
    /** Whether a font is used. */
    text: boolean;
    /** The faces used (DRAW-001: bold or italic parts of a text). */
    faces: Face[];
    /** Graphics states by name: their opacity. */
    states: Record<string, number>;
    /** Pictures (signatures…) by name, /Im1…, to embed. */
    images: {
        name: string;
        bytes: Uint8Array;
        type: 'png' | 'jpeg';
    }[];
}
/** The bytes of a PNG or JPEG data URL; null for anything else. */
export declare function dataUrlImage(href: string): {
    bytes: Uint8Array;
    type: 'png' | 'jpeg';
} | null;
/** a·b: b applied first, then a. */
export declare function multiply(a: Matrix, b: Matrix): Matrix;
export declare function invert(m: Matrix): Matrix;
export declare function apply(m: Matrix, x: number, y: number): [number, number];
/** An SVG `transform` attribute as a matrix. */
export declare function parseTransform(s: string | null): Matrix;
/** A CSS colour as RGB from 0 to 1, or null for none. */
export declare function parseColor(s: string | undefined, current?: string): [number, number, number] | null;
/** The PDF path operators of an SVG path's data (every command, absolute and relative). */
export declare function pathOps(d: string): string;
/**
 * The operators of a drawing, in its own space; null when it holds what
 * cannot be written as vectors (a picture, a text the font cannot show) —
 * the caller then uses a picture of it.
 */
export declare function drawingOps(d: Drawing, font: VectorFont): VectorOps | null;
/** The faces a drawing's texts may need, to embed their fonts first. */
export declare function drawingFaces(d: Drawing): Face[];
export declare const WIN_ANSI: VectorFont;
/** The texts of a drawing, for the comment of its annotation. */
export declare function drawingText(d: Drawing): string;
export {};
