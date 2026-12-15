/** Resolve with PNG bytes of the signature, or null if cancelled. */
export declare function captureSignature(host: HTMLElement): Promise<{
    png: Uint8Array;
    width: number;
    height: number;
} | null>;
