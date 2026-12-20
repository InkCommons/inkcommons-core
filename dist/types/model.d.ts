export type Pt = [number, number];
export interface FreeShape {
    id: string;
    kind: 'free';
    points: Pt[];
    stroke?: string;
    width?: number;
    opacity?: number;
    pressure?: number[];
    time?: number[];
    timeSession?: number;
    timeOffset?: number;
    tilt?: Pt[];
    /** MARK-002: a highlighter stroke, composited below the ink. */
    highlight?: boolean;
}
export interface Drawing {
    width: number;
    height: number;
    originX?: number;
    originY?: number;
    grid: number;
    showGrid?: boolean;
    shapes: FreeShape[];
}
export declare function emptyDrawing(width?: number, height?: number): Drawing;
export declare function newId(d: Drawing): string;
