/** DRAW-003, DRAW-007: a drawing turned into a PNG picture. */
import type { Drawing } from './model';
/** A transparent picture with `background` null (PDF-021: over a page). */
export declare function svgToPng(svg: string, width: number, height: number, scale?: number, background?: string | null): Promise<Blob>;
export declare function exportPng(d: Drawing, scale?: number, background?: string | null): Promise<Blob>;
