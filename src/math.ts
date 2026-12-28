import { fields, type InkRange } from './recognition';

/**
 * Maths result v1 (`kind: "math"`). The result format and the symbol vocabulary are
 * versioned separately: `version` is the format, `vocabulary` names the label set.
 */
export type MathRelationKind = 'Right' | 'Sup' | 'Sub' | 'Above' | 'Below' | 'Inside';
export interface MathRelation { parent: number; child: number; relation: MathRelationKind }
export interface MathAlternative { label: string; score: number }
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
  model: { id: string; version: string };
  candidates: MathCandidate[];
}
/** Reference label graph of a region: whole strokes, no scores. */
export interface MathTruth {
  symbols: { label: string; ink: InkRange[] }[];
  relations: MathRelation[];
  latex: string;
}

// Order of crates/math/src/vocabulary.rs and schema/math-result.v1.json in inkcommons-recognition:
// the first 118 labels are v1, the 64 after them are added by v2 (ADR 0039 and its amendment 1).
const V1 = ('0 1 2 3 4 5 6 7 8 9 a b c d e f g h i j k l m n o p q r s t u v w x y z ' +
  'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z ' +
  '\\alpha \\beta \\gamma \\delta \\epsilon \\theta \\lambda \\mu \\pi \\rho \\sigma \\tau \\phi \\omega \\Delta \\Sigma \\Pi \\Omega ' +
  "+ - \\pm \\times \\div \\cdot / ! ' = \\neq < > \\leq \\geq \\approx \\to ( ) [ ] \\{ \\} | " +
  '\\sqrt \\sum \\prod \\int \\lim \\infty \\sin \\cos \\tan \\log \\ln \\exp , .').split(' ');
const V2 = [...V1, ...('\\overrightarrow \\overleftarrow \\lVert \\rVert \\wedge \\perp \\imath \\jmath ; ' +
  '\\Rightarrow \\Leftarrow \\Leftrightarrow \\leftarrow \\leftrightarrow \\exists \\nexists \\forall \\neg ' +
  '\\in \\notin \\ni \\not\\ni \\cup \\cap \\subset \\subseteq \\complement \\overline \\underline \\partial \\iint ' +
  '\\arcsin \\arccos \\arctan : \\zeta \\eta \\iota \\kappa \\nu \\xi \\upsilon \\chi \\psi \\vartheta \\varpi \\varrho ' +
  '\\varsigma \\Gamma \\Theta \\Lambda \\Xi \\Upsilon \\Phi \\Psi \\mathbb{N} \\mathbb{Z} \\mathbb{D} \\mathbb{Q} ' +
  '\\mathbb{R} \\mathbb{C} \\ell * \\arg').split(' ')];

export const MATH_VOCABULARY_V1 = 'inkcommons-math/1';
export const MATH_VOCABULARY_V2 = 'inkcommons-math/2';
const vocabularies = new Map<string, readonly string[]>([[MATH_VOCABULARY_V1, Object.freeze(V1)], [MATH_VOCABULARY_V2, Object.freeze(V2)]]);
/** Each vocabulary also accepts results of the earlier ones it contains. */
const contains = new Map<string, readonly string[]>([[MATH_VOCABULARY_V1, [MATH_VOCABULARY_V1]], [MATH_VOCABULARY_V2, [MATH_VOCABULARY_V1, MATH_VOCABULARY_V2]]]);
export const MATH_VOCABULARIES: readonly string[] = Object.freeze([...vocabularies.keys()]);

/** The canonical labels of a vocabulary this package knows, in class order, or undefined. */
export function mathVocabularyLabels(id: string): readonly string[] | undefined {
  return vocabularies.get(id);
}

/** Whether a reader that supports `supported` can read a result declaring `declared`. */
export function supportsMathVocabulary(declared: string, supported: readonly string[] = MATH_VOCABULARIES): boolean {
  return supported.some(id => contains.get(id)?.includes(declared));
}

const index = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 0xffffffff;
const score = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
const text = (s: unknown): s is string => typeof s === 'string' && !/[\ud800-\udfff]/u.test(s);
const RELATIONS = new Set(['Right', 'Sup', 'Sub', 'Above', 'Below', 'Inside']);

function ranges(value: unknown, counts: readonly number[], used: Set<number>[] | undefined, minimum: number): value is InkRange[] {
  if (!Array.isArray(value) || value.length < minimum) return false;
  for (const range of value) {
    if (!fields(range, 'stroke', 'start', 'end') || !index(range.stroke) || range.stroke >= counts.length ||
        !index(range.start) || !index(range.end) || range.start >= range.end || range.end > counts[range.stroke]) return false;
    if (!used) continue;
    // Within one candidate no point belongs to two symbols, or to a symbol and `unassigned`.
    const points = used[range.stroke] ??= new Set();
    for (let p = range.start; p < range.end; p++) {
      if (points.has(p)) return false;
      points.add(p);
    }
  }
  return true;
}

/** Exactly `symbols - 1` relations forming a tree rooted at the first symbol. */
function tree(relations: unknown, size: number): relations is MathRelation[] {
  if (!Array.isArray(relations) || relations.length !== size - 1) return false;
  const parent = new Array<number>(size).fill(-1);
  for (const r of relations) {
    if (!fields(r, 'parent', 'child', 'relation') || !index(r.parent) || !index(r.child) ||
        r.parent >= size || r.child >= size || r.child === 0 || r.parent === r.child ||
        typeof r.relation !== 'string' || !RELATIONS.has(r.relation) || parent[r.child] !== -1) return false;
    parent[r.child] = r.parent;
  }
  for (let i = 1; i < size; i++) {
    let node = i;
    for (let steps = 0; node !== 0; steps++) {
      if (steps > size) return false;
      node = parent[node];
    }
  }
  return true;
}

export type MathResultCheck = 'valid' | 'unsupported-vocabulary' | 'invalid';

/**
 * Check a snapshot's format against the point count of each region stroke, then its labels
 * against the declared vocabulary. A well-formed result in a vocabulary outside `supported`
 * is `unsupported-vocabulary`: keep it as it is, never map its labels to known ones.
 * Canonical LaTeX and MathML are not rebuilt here, so the graph-to-LaTeX check (rule 4) is left
 * to the recogniser's reference writer.
 */
export function checkMathResult(value: unknown, pointCounts: readonly number[], supported: readonly string[] = MATH_VOCABULARIES): MathResultCheck {
  if (!fields(value, 'kind', 'version', 'vocabulary', 'partial', 'model', 'candidates')) return 'invalid';
  const { model, candidates, vocabulary } = value;
  if (value.kind !== 'math' || value.version !== 1 || !text(vocabulary) || !/^\S+$/.test(vocabulary) ||
      typeof value.partial !== 'boolean' || !fields(model, 'id', 'version') ||
      !text(model.id) || !/\S/.test(model.id) || !text(model.version) || !/\S/.test(model.version) ||
      !Array.isArray(candidates)) return 'invalid';
  const labels: string[] = [];
  let previous = 1;
  for (const c of candidates) {
    if (!fields(c, 'score', 'symbols', 'relations', 'latex', 'mathml', 'unassigned') || !score(c.score) || c.score > previous ||
        !Array.isArray(c.symbols) || !c.symbols.length || !tree(c.relations, c.symbols.length) ||
        !text(c.latex) || !c.latex.trim() || !text(c.mathml) || !c.mathml.startsWith('<math xmlns="http://www.w3.org/1998/Math/MathML">')) return 'invalid';
    previous = c.score;
    const used: Set<number>[] = [];
    for (const s of c.symbols) {
      if (!fields(s, 'label', 'score', 'ink', 'alternatives') || !text(s.label) || !score(s.score) ||
          !ranges(s.ink, pointCounts, used, 1) || !Array.isArray(s.alternatives)) return 'invalid';
      labels.push(s.label);
      let best = s.score;
      const seen = new Set([s.label]);
      for (const a of s.alternatives) {
        if (!fields(a, 'label', 'score') || !text(a.label) || !score(a.score) || a.score > best || seen.has(a.label)) return 'invalid';
        best = a.score;
        seen.add(a.label);
        labels.push(a.label);
      }
    }
    if (!ranges(c.unassigned, pointCounts, used, 0)) return 'invalid';
    // A final snapshot accounts for every input point.
    if (!value.partial && pointCounts.some((n, stroke) => (used[stroke]?.size ?? 0) !== n)) return 'invalid';
  }
  const known = vocabularies.get(vocabulary);
  if (known && labels.some(label => !known.includes(label))) return 'invalid';
  return supportsMathVocabulary(vocabulary, supported) ? 'valid' : 'unsupported-vocabulary';
}

export function isMathResult(value: unknown, pointCounts: readonly number[], supported?: readonly string[]): value is MathResult {
  return checkMathResult(value, pointCounts, supported) === 'valid';
}

/** Truth assigns every region stroke whole to exactly one symbol. Labels are checked against v2. */
export function checkMathTruth(value: unknown, pointCounts: readonly number[]): 'valid' | 'unsupported-vocabulary' | 'invalid' {
  if (!fields(value, 'symbols', 'relations', 'latex') || !Array.isArray(value.symbols) || !value.symbols.length ||
      !tree(value.relations, value.symbols.length) || !text(value.latex) || !value.latex.trim()) return 'invalid';
  const owner = new Array<number>(pointCounts.length).fill(0);
  let unknown = false;
  for (const s of value.symbols) {
    if (!fields(s, 'label', 'ink') || !text(s.label) || !ranges(s.ink, pointCounts, undefined, 1)) return 'invalid';
    for (const r of s.ink) {
      if (r.start !== 0 || r.end !== pointCounts[r.stroke]) return 'invalid';
      owner[r.stroke]++;
    }
    if (!V2.includes(s.label)) unknown = true;
  }
  if (owner.some(n => n !== 1)) return 'invalid';
  return unknown ? 'unsupported-vocabulary' : 'valid';
}
