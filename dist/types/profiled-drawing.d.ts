type Stroke = {
    kind: string;
    id?: string;
    points?: unknown[];
};
type Drawing = {
    shapes: Stroke[];
};
/** Sources whose annotations an edit must carry: a recognition profile or maths regions. */
export declare function keepsInkmlSource(root: Element): boolean;
export declare function rememberProfile(d: Drawing, root: Element, source: string): void;
/** Source preservation must never bypass the editor's test for a lossless conversion. */
export declare function writerSource(d: Drawing, source: string): string;
/** Whether an edited copy can be saved: false while the source has maths regions this package cannot read. */
export declare function canRegenerate(d: Drawing): boolean;
export declare function saveProfiledDrawing(d: Drawing, original: Drawing, compact: boolean | undefined, generate: () => string): string;
export {};
