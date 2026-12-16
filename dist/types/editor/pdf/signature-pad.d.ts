import type { EditorStorage } from '../app/storage';
/** Resolve with PNG bytes of the signature, or null if cancelled. */
export declare function captureSignature(host: HTMLElement, storage?: EditorStorage): Promise<{
    png: Uint8Array;
    width: number;
    height: number;
} | null>;
