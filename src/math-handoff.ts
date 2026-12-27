import { mathVocabularyLabels, type MathResult } from './math';
import { parseMathAnnotation, sameStrokes, type MathReadOptions } from './math-annotation';
import { inkRoot } from './recognition-ink';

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
export interface MathCorrection { readonly symbol: number; readonly label: string }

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
  readonly ink: readonly { readonly trace: number; readonly start: number; readonly end: number }[];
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

export type FormulaRejection =
  | 'unknown' | 'cancelled' | 'settled' | 'superseded' | 'document' | 'revision' | 'region' | 'ink' | 'empty';

export type FormulaCompletion =
  | { readonly status: 'accepted'; readonly formula: EditedFormula }
  | { readonly status: 'rejected'; readonly reason: FormulaRejection };

export interface FormulaCompletionOptions {
  /** Whether two LaTeX strings have the same layout, for instance through a canonicaliser. Default: exact equality. */
  sameLayout?: (handedOff: string, returned: string) => boolean;
}

interface Pending {
  handoff: FormulaHandoff;
  fingerprint: string;
  result: MathResult;
  state: 'open' | 'cancelled' | 'settled' | 'superseded';
}

export function isEditedFormula(value: unknown): value is EditedFormula {
  return typeof value === 'object' && value !== null && (value as { kind?: unknown }).kind === 'math-edit';
}

function find(source: string, strokes: readonly number[], options?: MathReadOptions) {
  let parsed;
  try {
    parsed = parseMathAnnotation(inkRoot(source), options);
  } catch {
    return undefined;
  }
  const at = parsed.annotation.regions.findIndex(r => sameStrokes(r.strokes, strokes));
  return at < 0 ? undefined : { region: parsed.annotation.regions[at], fingerprint: parsed.fingerprints[at] };
}

/**
 * Hand-offs of selected readings to a host equation editor. Each is bound to one region occurrence
 * and one document revision. A completion is accepted at most once, and only while the document,
 * its revision and the region's ink are those of the hand-off; any other completion is rejected
 * and closes the hand-off, so an uncertain insertion is never retried.
 */
// Identifiers are unique across registries, so a hand-off of a closed session is unknown to the next one.
function handoffId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return 'formula-' + [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}

export class FormulaHandoffs {
  #pending = new Map<string, Pending>();

  constructor(private readonly options: MathReadOptions = {}) {}

  /** Start a hand-off. Throws when the selection does not name a supported stored reading. */
  open(current: FormulaDocument, selection: FormulaSelection): FormulaHandoff {
    const found = find(current.source, selection.strokes, this.options);
    if (!found) throw new Error('No maths region with these strokes');
    const { region, fingerprint } = found;
    if (!region.supported || !region.result) throw new Error('This maths region has no supported reading');
    const candidate = selection.candidate ?? 0;
    const reading = region.result.candidates[candidate];
    if (!Number.isInteger(candidate) || !reading) throw new Error('No such candidate');
    const labels = mathVocabularyLabels(region.result.vocabulary)!;
    const corrections = (selection.corrections ?? []).map(({ symbol, label }) => Object.freeze({ symbol, label }));
    const seen = new Set<number>();
    for (const { symbol, label } of corrections) {
      if (!Number.isInteger(symbol) || !reading.symbols[symbol] || seen.has(symbol) || !labels.includes(label)) {
        throw new Error('Invalid symbol correction for this vocabulary');
      }
      seen.add(symbol);
    }
    const changed = corrections.filter(c => reading.symbols[c.symbol].label !== c.label);
    if (changed.length ? typeof selection.latex !== 'string' || !selection.latex.trim()
      : selection.latex !== undefined && selection.latex !== reading.latex) {
      throw new Error(changed.length ? 'A corrected reading needs its rebuilt LaTeX' : 'Without corrections the candidate LaTeX is handed off');
    }
    for (const [id, other] of this.#pending) {
      if (other.state === 'open' && other.handoff.document === current.document && sameStrokes(other.handoff.strokes, region.strokes)) {
        this.#pending.get(id)!.state = 'superseded';
      }
    }
    const handoff: FormulaHandoff = Object.freeze({
      id: handoffId(), document: current.document, revision: current.revision,
      strokes: region.strokes, digest: region.digest, vocabulary: region.result.vocabulary, candidate,
      corrections: Object.freeze(changed), latex: changed.length ? selection.latex! : reading.latex,
    });
    this.#pending.set(handoff.id, { handoff, fingerprint, result: region.result, state: 'open' });
    return handoff;
  }

  /** Why a completion would be rejected now, or null if it would be accepted. */
  check(id: string, current: FormulaDocument): Exclude<FormulaRejection, 'empty'> | null {
    const pending = this.#pending.get(id);
    if (!pending) return 'unknown';
    if (pending.state !== 'open') return pending.state;
    const { handoff } = pending;
    if (current.document !== handoff.document) return 'document';
    if (current.revision !== handoff.revision) return 'revision';
    const found = find(current.source, handoff.strokes, this.options);
    if (!found) return 'region';
    return found.fingerprint === pending.fingerprint ? null : 'ink';
  }

  /** Accept the editor's LaTeX into the original occurrence, or reject it. Either way the hand-off ends. */
  complete(id: string, latex: string, current: FormulaDocument, options: FormulaCompletionOptions = {}): FormulaCompletion {
    const reason = this.check(id, current) ?? (typeof latex === 'string' && latex.trim() ? null : 'empty');
    const pending = this.#pending.get(id);
    if (pending?.state === 'open') pending.state = 'settled';
    if (reason) return Object.freeze({ status: 'rejected', reason });
    const { handoff, result } = pending!;
    const same = latex === handoff.latex || (options.sameLayout?.(handoff.latex, latex) ?? false);
    const labels = new Map(handoff.corrections.map(c => [c.symbol, c.label]));
    const symbols = same ? result.candidates[handoff.candidate].symbols.map((s, i) => Object.freeze({
      label: labels.get(i) ?? s.label,
      ink: Object.freeze(s.ink.map(r => Object.freeze({ trace: handoff.strokes[r.stroke], start: r.start, end: r.end }))),
    })) : [];
    const origin = !same ? 'edited' : handoff.corrections.length ? 'corrected' : 'recognition';
    return Object.freeze({ status: 'accepted', formula: Object.freeze({ kind: 'math-edit', latex, origin, symbols: Object.freeze(symbols), from: handoff }) });
  }

  /** The editor was cancelled or lost focus without confirming. Returns whether the hand-off was open. */
  cancel(id: string): boolean {
    const pending = this.#pending.get(id);
    if (pending?.state !== 'open') return false;
    pending.state = 'cancelled';
    return true;
  }

  /** Cancel every open hand-off of a document, or of every document, when it closes or the host switches away. */
  cancelDocument(document?: string): number {
    let count = 0;
    for (const pending of this.#pending.values()) {
      if (pending.state === 'open' && (document === undefined || pending.handoff.document === document)) {
        pending.state = 'cancelled';
        count++;
      }
    }
    return count;
  }
}
