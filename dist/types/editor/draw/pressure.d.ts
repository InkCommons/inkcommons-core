/**
 * DRAW-023: the strokes of a pen, as wide as it was pressed at each point,
 * written as a filled outline that any SVG viewer shows.
 */
import type { Pt } from './symbols';
/** The pressure of a pointer that tells none (a mouse, a finger): the nominal width. */
export declare const NOMINAL_PRESSURE = 0.5;
/**
 * DRAW-023: whether a pressure comes from a sensor. A mouse reports 0.5 while
 * a button is down and 0 otherwise (1 on some systems); any other value comes
 * from a pen, even one the browser reports as a mouse (WebKit on macOS with a
 * pen tablet). The InkCommons site tells a pen the same way.
 */
export declare const sensedPressure: (p: number) => boolean;
/** Half the width of a stroke of nominal `width` pressed at `p` (0 to 1): the width itself at 0.5, a fifth of it at 0, 1.8 times it at 1. */
export declare function pressureRadius(width: number, p: number): number;
/** The two sides of a stroke, point by point, and the half widths (smoothed, so that the edge does not shake). */
export declare function strokeOutline(points: Pt[], pressure: number[], width: number): {
    left: Pt[];
    right: Pt[];
    radii: number[];
};
/**
 * The outline of a pen stroke, a closed path to fill: along one side, a
 * round end, back along the other side, a round start. A single point is a dot.
 */
export declare function outlinePath(points: Pt[], pressure: number[], width: number): string;
/**
 * Ramer–Douglas–Peucker on a pen stroke: fewer points, the pressure counted as
 * a third dimension (how much it widens the stroke), so that a straight
 * stroke pressed harder in its middle keeps that point. `kept`: the indices
 * of the points kept, for what else goes with each point (time, tilt).
 */
export declare function simplifyStroke(points: Pt[], pressure: number[], tolerance: number, width: number): {
    points: Pt[];
    pressure: number[];
    kept: number[];
};
