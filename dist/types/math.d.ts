import { type InkRange } from './recognition';
/**
 * Maths result v1 (`kind: "math"`). The result format and the symbol vocabulary are
 * versioned separately: `version` is the format, `vocabulary` names the label set.
 */
export type MathRelationKind = 'Right' | 'Sup' | 'Sub' | 'Above' | 'Below' | 'Inside';
export interface MathRelation {
    parent: number;
    child: number;
    relation: MathRelationKind;
}
export interface MathAlternative {
    label: string;
    score: number;
}
export interface MathSymbol {
    label: string;
    score: number;
    /** Region-local stroke indices. */
    ink: InkRange[];
    alternatives: MathAlternative[];
}
export interface MathCandidate {
    score: number;
    symbols: MathSymbol[];
    relations: MathRelation[];
    latex: string;
    mathml: string;
    unassigned: InkRange[];
}
export interface MathResult {
    kind: 'math';
    version: 1;
    /** `inkcommons-math/1`, `inkcommons-math/2`, or a later vocabulary this reader may not know. */
    vocabulary: string;
    partial: boolean;
    model: {
        id: string;
        version: string;
    };
    candidates: MathCandidate[];
}
/** Reference label graph of a region: whole strokes, no scores. */
export interface MathTruth {
    symbols: {
        label: string;
        ink: InkRange[];
    }[];
    relations: MathRelation[];
    latex: string;
}
export declare const MATH_VOCABULARY_V1 = "inkcommons-math/1";
export declare const MATH_VOCABULARY_V2 = "inkcommons-math/2";
export declare const MATH_VOCABULARIES: readonly string[];
/** The canonical labels of a vocabulary this package knows, in class order, or undefined. */
export declare function mathVocabularyLabels(id: string): readonly string[] | undefined;
/** Whether a reader that supports `supported` can read a result declaring `declared`. */
export declare function supportsMathVocabulary(declared: string, supported?: readonly string[]): boolean;
export type MathResultCheck = 'valid' | 'unsupported-vocabulary' | 'invalid';
/**
 * Check a snapshot's format against the point count of each region stroke, then its labels
 * against the declared vocabulary. A well-formed result in a vocabulary outside `supported`
 * is `unsupported-vocabulary`: keep it as it is, never map its labels to known ones.
 * Canonical LaTeX and MathML are not rebuilt here, so the graph-to-LaTeX check (rule 4) is left
 * to the recogniser's reference writer.
 */
export declare function checkMathResult(value: unknown, pointCounts: readonly number[], supported?: readonly string[]): MathResultCheck;
export declare function isMathResult(value: unknown, pointCounts: readonly number[], supported?: readonly string[]): value is MathResult;
/** Truth assigns every region stroke whole to exactly one symbol. Labels are checked against v2. */
export declare function checkMathTruth(value: unknown, pointCounts: readonly number[]): 'valid' | 'unsupported-vocabulary' | 'invalid';
