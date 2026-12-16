import type { EditorStorage } from './storage';
/** MARK-002: the highlighter — yellow, translucent, what is under it readable. */
export declare const HIGHLIGHT: {
    readonly color: "#ffeb3b";
    readonly opacity: 0.4;
    readonly width: 16;
};
/** MARK-003: ✍ Sign, as in the PDF viewer. */
export declare function signButton(onClick: () => void): HTMLButtonElement;
/** MARK-003: 🖍 Highlight, as in the PDF viewer. */
export declare function highlightButton(onClick: () => void, pressed?: boolean): HTMLButtonElement;
/** The size of a picture fitted in a room, its proportions kept, never larger than it is. */
export declare function fitSize(w: number, h: number, maxW: number, maxH: number): {
    w: number;
    h: number;
};
export declare function pngDataUrl(png: Uint8Array): string;
/** MARK-001: the signature drawn or imported on the pad of the PDF viewer, or null when cancelled. */
export declare function askSignature(host: HTMLElement, storage?: EditorStorage): Promise<{
    png: Uint8Array;
    width: number;
    height: number;
} | null>;
/** The signature as a picture to draw on a canvas. */
export declare function signatureImage(png: Uint8Array): Promise<ImageBitmap>;
