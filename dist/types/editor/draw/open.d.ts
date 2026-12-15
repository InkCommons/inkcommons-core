import type { Drawing } from './model';
/** The drawing to edit, or null when the user gave up. Rejects what is not an SVG picture. */
export declare function drawingFromSvg(svg: string): Promise<Drawing | null>;
