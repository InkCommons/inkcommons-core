type Drawing = {
    shapes: {
        kind: string;
        points?: unknown[];
    }[];
};
export declare function rememberProfile(d: Drawing, root: Element, source: string): void;
/** Source preservation must never bypass the editor's test for a lossless conversion. */
export declare function writerSource(d: Drawing, source: string): string;
export declare function saveProfiledDrawing(d: Drawing, original: Drawing, compact: boolean | undefined, generate: () => string): string;
export {};
