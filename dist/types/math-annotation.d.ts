import { type MathResult, type MathTruth } from './math';
/** One maths region of a document, as read from the `inkcommons-math` annotation. */
export interface MathRegion {
    /** Physical trace ordinals of the document, in recogniser input order. This is the region's identity. */
    readonly strokes: readonly number[];
    readonly traceIds: readonly (string | null)[];
    /** Digest of the region's traces: channels and original sample text, in region order. */
    readonly digest: string;
    /** Null when absent, or when it uses labels outside the known vocabularies (kept as written). */
    readonly truth: MathTruth | null;
    /** Null when absent, or when its vocabulary is not supported (kept as written). */
    readonly result: MathResult | null;
    /** The vocabulary the stored result declares, supported or not. */
    readonly vocabulary: string | null;
    /** False when a stored result or truth is kept opaque: never offer it for correction or hand-off. */
    readonly supported: boolean;
}
export type MathAnnotation = {
    readonly status: 'absent';
    readonly regions: readonly [];
}
/** A later annotation version: preserved, never rewritten. */
 | {
    readonly status: 'unsupported';
    readonly regions: readonly [];
}
/** Duplicate, malformed or out-of-bounds data: preserved, never rewritten. */
 | {
    readonly status: 'invalid';
    readonly regions: readonly [];
} | {
    readonly status: 'read';
    readonly regions: readonly MathRegion[];
};
export interface MathReadOptions {
    /** Vocabularies the host can render and edit. Default: every vocabulary this package knows. */
    vocabularies?: readonly string[];
}
interface Parsed {
    annotation: MathAnnotation;
    element?: Element;
    /** Region objects exactly as parsed, rewritten unchanged. */
    raw: Record<string, unknown>[];
    /** Exact region fingerprints, compared by hand-offs instead of the digest. */
    fingerprints: string[];
    counts: number[];
}
export declare function parseMathAnnotation(root: Element, { vocabularies }?: MathReadOptions): Parsed;
/**
 * Read the maths regions of an InkML document. Regions whose result or truth this host does not
 * support are listed with `supported: false` and kept exactly as written; other annotations and
 * the traces are never interpreted.
 */
export declare function readMathAnnotation(source: string, options?: MathReadOptions): MathAnnotation;
export declare const sameStrokes: (a: readonly number[], b: readonly number[]) => boolean;
export type MathRegionUpdate = 
/** Store, replace or discard (null) the final snapshot of the region with exactly these strokes. A new region gets `truth: null`. */
{
    readonly strokes: readonly number[];
    readonly result: MathResult | null;
}
/** Remove the region. Its strokes stay in the document. */
 | {
    readonly strokes: readonly number[];
    readonly remove: true;
};
/**
 * Apply region updates on the exact source revision. Only the `inkcommons-math` annotation text
 * changes: traces, other annotations and every other region are written back as they were read,
 * including regions in vocabularies this host does not support. An unchanged update returns
 * the source itself. The annotation is removed when its last region is.
 */
export declare function updateMathRegions(source: string, updates: readonly MathRegionUpdate[]): string;
export {};
