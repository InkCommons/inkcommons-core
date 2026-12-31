import { childRanges, escape, parsePayload } from './inkml-profile';
import { checkMathResult, checkMathTruth, MATH_VOCABULARIES, type MathResult, type MathTruth } from './math';
import { fields } from './recognition';
import { INKML_NS, inkRoot, sourceTraces } from './recognition-ink';

const MATH = 'inkcommons-math';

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

export type MathAnnotation =
  | { readonly status: 'absent'; readonly regions: readonly [] }
  /** A later annotation version: preserved, never rewritten. */
  | { readonly status: 'unsupported'; readonly regions: readonly [] }
  /** Duplicate, malformed or out-of-bounds data: preserved, never rewritten. */
  | { readonly status: 'invalid'; readonly regions: readonly [] }
  | { readonly status: 'read'; readonly regions: readonly MathRegion[] };

export interface MathReadOptions {
  /** Vocabularies the host can render and edit. Default: every vocabulary this package knows. */
  vocabularies?: readonly string[];
}

function fnv64(value: string): string {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(value)) hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  return hash.toString(16).padStart(16, '0');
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

const empty = <S extends 'absent' | 'unsupported' | 'invalid'>(status: S) => ({ status, regions: [] as [] });

const mathNodes = (root: Element) => [...root.children].filter(el =>
  el.namespaceURI === INKML_NS && el.localName === 'annotation' && el.getAttribute('type') === MATH);

/** Whether the document carries an `inkcommons-math` annotation, readable or not. */
export function hasMathAnnotation(root: Element): boolean {
  return root.namespaceURI === INKML_NS && mathNodes(root).length > 0;
}

export function parseMathAnnotation(root: Element, { vocabularies = MATH_VOCABULARIES }: MathReadOptions = {}): Parsed {
  const nodes = mathNodes(root);
  const texts: string[] = [];
  let counts: number[] = [], traceIds: (string | null)[] = [];
  const parsed = (annotation: MathAnnotation, element?: Element, raw: Record<string, unknown>[] = [], fingerprints: string[] = []): Parsed =>
    ({ annotation, element, raw, fingerprints, counts, texts });
  const [element] = nodes;
  let payload: unknown;
  try {
    // Traces this package cannot count cannot anchor a region either.
    ({ counts, traceIds } = sourceTraces(root, { texts, allowEmpty: true }));
  } catch {
    return parsed(empty(element ? 'invalid' : 'absent'), element);
  }
  if (!element) return parsed(empty('absent'));
  try {
    if (nodes.length > 1 || element.children.length || element.getAttribute('encoding') !== 'application/json') throw new Error();
    payload = parsePayload(element.textContent ?? '');
  } catch {
    return parsed(empty('invalid'), element);
  }
  if (typeof payload === 'object' && payload !== null && !Array.isArray(payload) && 'version' in payload && payload.version !== 1) {
    return parsed(empty(Number.isInteger(payload.version) && Number(payload.version) > 1 ? 'unsupported' : 'invalid'), element);
  }
  if (!fields(payload, 'version', 'regions') || !Array.isArray(payload.regions)) return parsed(empty('invalid'), element);
  const owned = new Set<number>();
  const regions: MathRegion[] = [];
  const fingerprints: string[] = [];
  for (const region of payload.regions as unknown[]) {
    if (!fields(region, 'strokes', 'truth', 'result') || !Array.isArray(region.strokes) || !region.strokes.length) return parsed(empty('invalid'), element);
    const strokes = region.strokes as unknown[];
    for (const s of strokes) {
      if (typeof s !== 'number' || !Number.isInteger(s) || s < 0 || s >= counts.length || owned.has(s)) return parsed(empty('invalid'), element);
      owned.add(s);
    }
    const local = (strokes as number[]).map(s => counts[s]);
    let supported = true;
    let truth: MathTruth | null = null;
    if (region.truth !== null) {
      const check = checkMathTruth(region.truth, local);
      if (check === 'invalid') return parsed(empty('invalid'), element);
      if (check === 'valid') truth = region.truth as MathTruth;
      else supported = false;
    }
    let result: MathResult | null = null;
    let vocabulary: string | null = null;
    if (region.result !== null) {
      const check = checkMathResult(region.result, local, vocabularies);
      if (check === 'invalid' || (region.result as MathResult).partial) return parsed(empty('invalid'), element);
      vocabulary = (region.result as MathResult).vocabulary;
      if (check === 'valid') result = region.result as MathResult;
      else supported = false;
    }
    const fingerprint = JSON.stringify((strokes as number[]).map(s => [traceIds[s], texts[s]]));
    fingerprints.push(fingerprint);
    regions.push(Object.freeze({
      strokes: Object.freeze([...strokes as number[]]), traceIds: Object.freeze((strokes as number[]).map(s => traceIds[s])),
      digest: fnv64(fingerprint), truth, result, vocabulary, supported,
    }));
  }
  return parsed({ status: 'read', regions: Object.freeze(regions) }, element, payload.regions as Record<string, unknown>[], fingerprints);
}

/**
 * Read the maths regions of an InkML document. Regions whose result or truth this host does not
 * support are listed with `supported: false` and kept exactly as written; other annotations and
 * the traces are never interpreted.
 */
export function readMathAnnotation(source: string, options?: MathReadOptions): MathAnnotation {
  return parseMathAnnotation(inkRoot(source), options).annotation;
}

export const sameStrokes = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((s, i) => s === b[i]);

export type MathRegionUpdate =
  /** Store, replace or discard (null) the final snapshot of the region with exactly these strokes. A new region gets `truth: null`. */
  | { readonly strokes: readonly number[]; readonly result: MathResult | null }
  /** Remove the region. Its strokes stay in the document. */
  | { readonly strokes: readonly number[]; readonly remove: true };

const encode = (value: unknown) => JSON.stringify(value).replaceAll('\ufffe', '\\ufffe').replaceAll('\uffff', '\\uffff');

/**
 * Apply region updates on the exact source revision. Only the `inkcommons-math` annotation text
 * changes: traces, other annotations and every other region are written back as they were read,
 * including regions in vocabularies this host does not support. An unchanged update returns
 * the source itself. The annotation is removed when its last region is.
 */
export function updateMathRegions(source: string, updates: readonly MathRegionUpdate[]): string {
  const root = inkRoot(source);
  const { annotation, element, raw, counts } = parseMathAnnotation(root);
  if (annotation.status === 'unsupported' || annotation.status === 'invalid') throw new Error('Unsupported or invalid maths annotation');
  const regions = raw.map(region => ({ ...region }));
  for (const update of updates) {
    const strokes = [...update.strokes];
    const at = regions.findIndex(r => sameStrokes(r.strokes as number[], strokes));
    if ('remove' in update) {
      if (Object.keys(update).length !== 2 || update.remove !== true) throw new Error('Unknown maths region update');
      if (at < 0) throw new Error('No maths region with these strokes');
      regions.splice(at, 1);
      continue;
    }
    if (Object.keys(update).length !== 2 || !('result' in update)) throw new Error('Unknown maths region update');
    if (update.result !== null && (checkMathResult(update.result, strokes.map(s => counts[s] ?? -1)) !== 'valid' || update.result.partial)) {
      throw new Error('Expected a final maths result in a known vocabulary for this region');
    }
    if (at >= 0) regions[at].result = update.result;
    else regions.push({ strokes, truth: null, result: update.result });
  }
  const next = regions.length ? encode({ version: 1, regions }) : null;
  // Validate the whole annotation again: strokes in bounds and not shared.
  if (next !== null) {
    const check = inkRoot(source);
    const node = [...check.children].find(el => el.namespaceURI === INKML_NS && el.localName === 'annotation' && el.getAttribute('type') === MATH);
    const probe = check.ownerDocument.createElementNS(INKML_NS, check.prefix ? `${check.prefix}:annotation` : 'annotation');
    probe.setAttribute('type', MATH);
    probe.setAttribute('encoding', 'application/json');
    probe.textContent = next;
    if (node) node.replaceWith(probe); else check.prepend(probe);
    if (parseMathAnnotation(check).annotation.status !== 'read') throw new Error('Invalid maths regions for this ink');
  }
  if (element ? next === encode({ version: 1, regions: raw }) : next === null) return source;

  const ranges = childRanges(source, root);
  if (element) {
    const { start, content, end } = ranges.get(element)!;
    const open = source.slice(start, content).replace(/\/>$/, '>');
    return source.slice(0, start) + (next === null ? '' : open + escape(next) + `</${element.tagName}>`) + source.slice(end);
  }
  const name = root.prefix ? root.prefix + ':annotation' : 'annotation';
  const first = root.firstElementChild ? ranges.get(root.firstElementChild)!.start : source.lastIndexOf('</');
  return source.slice(0, first) + `<${name} type="${MATH}" encoding="application/json">${escape(next!)}</${name}>` + source.slice(first);
}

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

// The values of each channel, whatever the channel order or number spelling: "0.50" and "0.5" are the same ink.
function samples(text: string): string {
  const at = text.indexOf('\n');
  const channels = text.slice(0, at).split(' ');
  const rows = text.slice(at + 1).trimEnd().replace(/,$/, '').split(',').map(point => point.trim().split(/\s+/).map(Number));
  return JSON.stringify(channels.map((name, i) => [name, rows.map(row => row[i])]).sort((a, b) => a[0] < b[0] ? -1 : 1));
}

/** Capture the maths regions before an edit of the traces, or undefined when there are none. */
export function mathRegionsBeforeEdit(root: Element): MathRegionsBeforeEdit | undefined {
  const { annotation, element, raw, counts, texts } = parseMathAnnotation(root);
  if (!element) return undefined;
  return { status: annotation.status === 'read' ? 'read' : annotation.status === 'unsupported' ? 'unsupported' : 'invalid',
    element, raw, counts, samples: texts.map(samples) };
}

/**
 * Carry readable maths regions across an edit of the traces. `origins[j]` is the source ordinal of
 * trace `j` of the edited document, or null for new ink. Traces are never touched: only the text of
 * `element`, the edited document's copy of the annotation, changes, and only if a region does.
 * - Trace ordinals are remapped so each region names the same ink.
 * - A region with a changed or deleted stroke keeps its remaining strokes and loses its `result` and
 *   its `truth`, which describe the old ink. A stroke is unchanged when every channel keeps its values.
 * - A region without any stroke left is removed, and the annotation with its last region.
 */
export function remapMathRegions(before: MathRegionsBeforeEdit, target: Element, element: Element, origins: readonly (number | null)[]): void {
  if (before.status !== 'read') throw new Error('Unsupported or invalid maths annotation');
  const texts: string[] = [];
  sourceTraces(target, { texts, allowEmpty: true });
  if (texts.length !== origins.length) throw new Error('Expected an origin for each edited trace');
  const now: (number | null)[] = before.samples.map(() => null);
  origins.forEach((origin, at) => {
    if (origin === null) return;
    if (!Number.isInteger(origin) || origin < 0 || origin >= now.length || now[origin] !== null) {
      throw new Error('Expected each edited trace to come from at most one source trace');
    }
    now[origin] = at;
  });
  const kept = (s: number) => now[s] !== null && samples(texts[now[s]!]) === before.samples[s];
  const regions: Record<string, unknown>[] = [];
  for (const region of before.raw) {
    const old = region.strokes as number[];
    const strokes = old.map(s => now[s]).filter((s): s is number => s !== null);
    if (!strokes.length) continue;
    regions.push(old.every(kept) ? { ...region, strokes } : { strokes, truth: null, result: null });
  }
  const next = encode({ version: 1, regions });
  if (next === encode({ version: 1, regions: before.raw })) return;
  if (!regions.length) {
    element.remove();
    return;
  }
  element.textContent = next;
  if (parseMathAnnotation(target).annotation.status !== 'read') throw new Error('Invalid maths regions for this ink');
}
