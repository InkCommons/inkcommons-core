/** InkCommons recognition result v1. Offsets are zero-based, end exclusive. */
export interface InkRange {
    stroke: number;
    start: number;
    end: number;
}
export interface RecognitionSpan {
    kind: 'word' | 'character';
    /** Unicode scalar offsets in this candidate's text or the reference truth. */
    chars: {
        start: number;
        end: number;
    };
    ink: InkRange[];
}
export interface RecognitionCandidate {
    text: string;
    score: number;
    spans: RecognitionSpan[];
}
export interface RecognitionResult {
    version: 1;
    partial: boolean;
    language: string;
    model: {
        id: string;
        version: string;
    };
    candidates: RecognitionCandidate[];
}
/** Original samples in physical trace order, with no filtering or resampling. */
export type RecognitionInk = readonly (readonly {
    readonly x: number;
    readonly y: number;
    readonly t?: number;
    readonly pressure?: number;
}[])[];
export interface Recognizer {
    /** The host associates each complete snapshot with its request and exact input revision. */
    recognize(ink: RecognitionInk, options?: {
        languages?: readonly string[];
        maxCandidates?: number;
        signal?: AbortSignal;
        onPartial?: (snapshot: RecognitionResult) => void;
    }): Promise<RecognitionResult>;
}
export declare function languageTag(value: unknown): boolean;
export declare function fields(value: unknown, ...keys: string[]): value is Record<string, unknown>;
export declare function validSpans(spans: unknown, text: string, counts: readonly number[]): boolean;
/** Validate a backend snapshot against the point count of each source trace. */
export declare function isRecognitionResult(value: unknown, pointCounts: readonly number[]): value is RecognitionResult;
