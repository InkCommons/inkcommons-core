type Distance = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => number;
/** Shared by drawing selection, bend insertion and vector painting selection. */
export declare const segmentDistance: Distance;
export {};
