import type { RecognitionInk } from './recognition';
export declare const INKML_NS = "http://www.w3.org/2003/InkML";
export declare function inkRoot(source: string): Element;
/** Mirror the recognition reader's explicit numeric channels and local formats.
 * Keep source ordinals independent of the drawing codec's projection. */
export declare function sourceTraces(root: Element, { samples, allowEmpty }?: {
    samples?: RecognitionInk[number][];
    allowEmpty?: boolean;
}): {
    counts: number[];
    traceIds: (string | null)[];
};
/** Read the original numeric X/Y and optional T/F values, without labels or predictions. */
export declare function readRecognitionInk(source: string): RecognitionInk;
