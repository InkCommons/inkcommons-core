import { type RecognitionResult, type RecognitionSpan } from './recognition';
export interface InkmlProfile {
    version: 1;
    traceIds: (string | null)[];
    truthSpans: RecognitionSpan[];
    recognition: RecognitionResult | null;
}
export interface InkmlAnnotations {
    truth?: string;
    source?: string;
    hand?: string;
    /** Canonical unsigned 64-bit decimal. */
    seed?: string;
    language?: string;
    profile?: InkmlProfile;
}
declare const plain: readonly ['truth', 'source', 'hand', 'seed', 'language'];
type Plain = typeof plain[number];
/** Omit a field to keep it. Null deletes a plain annotation or discards recognition. */
export type InkmlProfileUpdate = {
    [K in Plain]?: string | null;
} & Partial<Pick<InkmlProfile, 'truthSpans' | 'recognition'>>;
export declare function parsePayload(json: string): unknown;
export declare function hasInkmlProfile(root: Element): boolean;
/** Ignore unsupported annotations. Only expose a profile after checking its source links. */
export declare function readInkmlAnnotations(source: string): InkmlAnnotations;
export declare function childRanges(source: string, root: Element): Map<Element, {
    start: number;
    content: number;
    end: number;
}>;
export declare const escape: (s: string) => string;
/** Create or patch v1 on the exact source revision. Refuse to overwrite ambiguous or unsupported data. */
export declare function updateInkmlProfile(source: string, update: InkmlProfileUpdate): string;
/** Capture validity before editing. A deletion or reorder can make the old links invalid. */
export declare function profileBeforeEdit(root: Element): Element | undefined;
export declare function invalidateProfile(root: Element, profile: Element): void;
/** Only remove document annotations for the editor's exact writer-output check. */
export declare function withoutAnnotations(source: string, root: Element): string;
export {};
