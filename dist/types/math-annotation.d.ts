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
    /** Effective channel names and original sample text of each trace. */
    texts: string[];
}
/** Whether the document carries an `inkcommons-math` annotation, readable or not. */
export declare function hasMathAnnotation(root: Element): boolean;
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
/** The maths regions of a document captured before its traces are edited. */
export interface MathRegionsBeforeEdit {
    readonly status: 'read' | 'unsupported' | 'invalid';
    /** The annotation element of the source document. */
    readonly element: Element;
    readonly raw: readonly Record<string, unknown>[];
    /** Point counts of the source traces, by ordinal. */
    readonly counts: readonly number[];
    /** Sample values of the source traces, by ordinal, every channel included. */
    readonly samples: readonly string[];
}
/** Capture the maths regions before an edit of the traces, or undefined when there are none. */
export declare function mathRegionsBeforeEdit(root: Element): MathRegionsBeforeEdit | undefined;
/**
 * Carry readable maths regions across an edit of the traces. `origins[j]` is the source ordinal of
 * trace `j` of the edited document, or null for new ink. Traces are never touched: only the text of
 * `element`, the edited document's copy of the annotation, changes, and only if a region does.
 * - Trace ordinals are remapped so each region names the same ink.
 * - A region with a changed or deleted stroke keeps its remaining strokes and loses its `result` and
 *   its `truth`, which describe the old ink. A stroke is unchanged when every channel keeps its values.
 * - A region without any stroke left is removed, and the annotation with its last region.
 */
export declare function remapMathRegions(before: MathRegionsBeforeEdit, target: Element, element: Element, origins: readonly (number | null)[]): void;
export {};
