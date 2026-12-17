/** InkCommons recognition result v1. Offsets are zero-based, end exclusive. */
export interface InkRange { stroke: number; start: number; end: number }
export interface RecognitionSpan {
  kind: 'word' | 'character';
  /** Unicode scalar offsets in this candidate's text or the reference truth. */
  chars: { start: number; end: number };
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
  model: { id: string; version: string };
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

// RFC 5646 syntax. Intl.Locale rejects private-use-only, grandfathered and extlang tags.
const grandfathered = new Set(('en-gb-oed i-ami i-bnn i-default i-enochian i-hak i-klingon i-lux i-mingo i-navajo i-pwn i-tao i-tay i-tsu ' +
  'sgn-be-fr sgn-be-nl sgn-ch-de art-lojban cel-gaulish no-bok no-nyn zh-guoyu zh-hakka zh-min zh-min-nan zh-xiang').split(' '));

export function languageTag(value: unknown): boolean {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9-]+$/.test(value)) return false;
  const tag = value.toLowerCase();
  if (grandfathered.has(tag)) return true;
  const parts = tag.split('-');
  if (parts.some(p => !p.length || p.length > 8)) return false;
  if (parts[0] === 'x') return parts.length > 1;
  if (!/^[a-z]{2,8}$/.test(parts[0])) return false;
  let i = 1;
  if (parts[0].length <= 3) while (i <= 3 && /^[a-z]{3}$/.test(parts[i] ?? '')) i++;
  if (/^[a-z]{4}$/.test(parts[i] ?? '')) i++;
  if (/^([a-z]{2}|\d{3})$/.test(parts[i] ?? '')) i++;
  const seen = new Set<string>();
  while (i < parts.length && (parts[i].length >= 5 || /^\d...$/.test(parts[i]))) {
    if (seen.has(parts[i])) return false;
    seen.add(parts[i++]);
  }
  while (i < parts.length && parts[i].length === 1) {
    if (parts[i] === 'x') return i + 1 < parts.length;
    if (seen.has(parts[i])) return false;
    seen.add(parts[i++]);
    if (i === parts.length || parts[i].length < 2) return false;
    while (i < parts.length && parts[i].length >= 2) i++;
  }
  return i === parts.length;
}

export function fields(value: unknown, ...keys: string[]): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}

const scalarText = (value: unknown): value is string => typeof value === 'string' && !/[\ud800-\udfff]/u.test(value);
const index = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 0xffffffff;

export function validSpans(spans: unknown, text: string, counts: readonly number[]): boolean {
  if (!Array.isArray(spans)) return false;
  if (!spans.length) return true;
  const length = Array.from(text).length;
  for (const span of spans) {
    if (!fields(span, 'kind', 'chars', 'ink')) return false;
    const { kind, chars, ink } = span;
    if ((kind !== 'character' && kind !== 'word') || !fields(chars, 'start', 'end') ||
        !index(chars.start) || !index(chars.end) || chars.start >= chars.end || chars.end > length ||
        (kind === 'character' && chars.end !== chars.start + 1) || !Array.isArray(ink) || !ink.length) return false;
    for (const range of ink) {
      if (!fields(range, 'stroke', 'start', 'end') || !index(range.stroke) || range.stroke >= counts.length ||
          !index(range.start) || !index(range.end) || range.start >= range.end || !(range.end <= counts[range.stroke])) return false;
    }
  }
  return true;
}

/** Validate a backend snapshot against the point count of each source trace. */
export function isRecognitionResult(value: unknown, pointCounts: readonly number[]): value is RecognitionResult {
  if (!fields(value, 'version', 'partial', 'language', 'model', 'candidates')) return false;
  const { model, candidates } = value;
  if (value.version !== 1 || typeof value.partial !== 'boolean' || !languageTag(value.language) ||
      !fields(model, 'id', 'version') || !scalarText(model.id) || !/\S/.test(model.id) ||
      !scalarText(model.version) || !/\S/.test(model.version) || !Array.isArray(candidates)) return false;
  let previous = 1;
  for (const candidate of candidates) {
    if (!fields(candidate, 'text', 'score', 'spans') || !scalarText(candidate.text) || !candidate.text.length ||
        typeof candidate.score !== 'number' || !Number.isFinite(candidate.score) || candidate.score < 0 ||
        candidate.score > previous || !validSpans(candidate.spans, candidate.text, pointCounts)) return false;
    previous = candidate.score;
  }
  return true;
}
