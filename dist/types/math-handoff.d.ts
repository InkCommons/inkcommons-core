import { type MathReadOptions } from './math-annotation';
/**
 * The host's view of one document when a hand-off starts or ends. `revision` must change on every
 * change the host records, undo and redo included: a content digest would let an undo revive a
 * hand-off.
 */
export interface FormulaDocument {
    readonly document: string;
    readonly revision: string;
    /** The current InkML source of the document. */
    readonly source: string;
}
/** A symbol's label replaced by another label of the result's vocabulary. */
export interface MathCorrection {
    readonly symbol: number;
    readonly label: string;
}
export interface FormulaSelection {
    /** The region's trace ordinals, exactly as stored: they identify the occurrence, not its LaTeX. */
    readonly strokes: readonly number[];
    readonly candidate?: number;
    readonly corrections?: readonly MathCorrection[];
    /** Required with corrections: the LaTeX rebuilt for the corrected graph, or that of a new snapshot. */
    readonly latex?: string;
}
/** What the host sends to its equation editor. Read-only, serialisable, never stored in the ink. */
export interface FormulaHandoff {
    readonly id: string;
    readonly document: string;
    readonly revision: string;
    readonly strokes: readonly number[];
    readonly digest: string;
    readonly vocabulary: string;
    readonly candidate: number;
    readonly corrections: readonly MathCorrection[];
    readonly latex: string;
}
/** A link from a symbol to document traces. `trace` is a physical trace ordinal of the document. */
export interface FormulaSymbolInk {
    readonly label: string;
    readonly ink: readonly {
        readonly trace: number;
        readonly start: number;
        readonly end: number;
    }[];
}
/**
 * An equation accepted from an editor. It is not a recognition snapshot (`kind: "math"`) and is never
 * written as a region result: the handwriting and the stored snapshot stay as they are.
 * - `recognition`: the snapshot's own reading; `corrected`: with per-symbol corrections;
 *   `edited`: the editor changed the expression, so no symbol is linked to ink.
 */
export interface EditedFormula {
    readonly kind: 'math-edit';
    readonly latex: string;
    readonly origin: 'recognition' | 'corrected' | 'edited';
    /** Empty when `origin` is `edited`: stroke ranges are never attached to symbols the ink does not hold. */
    readonly symbols: readonly FormulaSymbolInk[];
    readonly from: FormulaHandoff;
}
export type FormulaRejection = 'unknown' | 'cancelled' | 'settled' | 'superseded' | 'document' | 'revision' | 'region' | 'ink' | 'empty';
export type FormulaCompletion = {
    readonly status: 'accepted';
    readonly formula: EditedFormula;
} | {
    readonly status: 'rejected';
    readonly reason: FormulaRejection;
};
export interface FormulaCompletionOptions {
    /** Whether two LaTeX strings have the same layout, for instance through a canonicaliser. Default: exact equality. */
    sameLayout?: (handedOff: string, returned: string) => boolean;
}
export declare function isEditedFormula(value: unknown): value is EditedFormula;
export declare class FormulaHandoffs {
    #private;
    private readonly options;
    constructor(options?: MathReadOptions);
    /** Start a hand-off. Throws when the selection does not name a supported stored reading. */
    open(current: FormulaDocument, selection: FormulaSelection): FormulaHandoff;
    /** Why a completion would be rejected now, or null if it would be accepted. */
    check(id: string, current: FormulaDocument): Exclude<FormulaRejection, 'empty'> | null;
    /** Accept the editor's LaTeX into the original occurrence, or reject it. Either way the hand-off ends. */
    complete(id: string, latex: string, current: FormulaDocument, options?: FormulaCompletionOptions): FormulaCompletion;
    /** The editor was cancelled or lost focus without confirming. Returns whether the hand-off was open. */
    cancel(id: string): boolean;
    /** Cancel every open hand-off of a document, or of every document, when it closes or the host switches away. */
    cancelDocument(document?: string): number;
}
