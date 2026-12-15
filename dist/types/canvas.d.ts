/** Bounds in drawing units; the origin may be negative. */
export interface CanvasBounds {
    originX: number;
    originY: number;
    width: number;
    height: number;
}
/** Grow in any direction near an edge, leaving document coordinates unchanged. */
export declare function growCanvas(bounds: CanvasBounds, point: readonly [number, number]): CanvasBounds;
/** Drawing units for a nominal millimetre using the CSS reference pixel. */
export declare function mmToDrawingUnits(mm: number): number;
