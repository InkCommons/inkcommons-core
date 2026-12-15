/**
 * DRAW-019: zooming and panning a picture being edited, as in other drawing
 * programs — the wheel zooms where the pointer is (a pinch on a touchpad
 * too), the middle button drags the view, and on a touch screen two fingers
 * pinch to zoom and move together to pan (one finger keeps drawing).
 */
export interface ZoomPanOptions {
    /** The element shown at the zoom (to keep the point under the pointer in place). */
    content(): Element;
    zoom(): number;
    /** Apply a new zoom (the caller bounds it and draws again). */
    setZoom(z: number): void;
    /** Two fingers came down while one was drawing: undo what it began. */
    cancel?(): void;
}
/** Zoom by `factor` keeping the point at `at` (client coordinates; the middle of the view otherwise) in place. */
export declare function zoomAt(scroller: HTMLElement, opts: ZoomPanOptions, z: number, at?: {
    x: number;
    y: number;
}): void;
/** Install the wheel, middle-button and two-finger gestures on the scrolling view. */
export declare function attachZoomPan(scroller: HTMLElement, opts: ZoomPanOptions): void;
