import { fields, isRecognitionResult, languageTag, validSpans, type RecognitionResult, type RecognitionSpan } from './recognition';
import { INKML_NS, inkRoot, sourceTraces } from './recognition-ink';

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

const plain = ['truth', 'source', 'hand', 'seed', 'language'] as const;
type Plain = typeof plain[number];
const PROFILE = 'inkcommons-profile';

/** Omit a field to keep it. Null deletes a plain annotation or discards recognition. */
export type InkmlProfileUpdate = { [K in Plain]?: string | null } & Partial<Pick<InkmlProfile, 'truthSpans' | 'recognition'>>;

function validPlain(key: Plain, value: string): boolean {
  if (typeof value !== 'string' || /[^\t\n\r\x20-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(value)) return false;
  if (key === 'seed') return /^(0|[1-9]\d{0,19})$/.test(value) && BigInt(value) <= 0xffffffffffffffffn;
  return key !== 'language' || languageTag(value);
}

export function parsePayload(json: string): unknown {
  // JSON.parse collapses duplicate keys, including equivalent Unicode escapes.
  // Count object members before and after parsing, skipping strings in their entirety.
  let members = 0;
  for (const token of json.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) if (token[0] === ':') members++;
  const result = JSON.parse(json, function (_key, value) {
    if (value && typeof value === 'object' && !Array.isArray(value)) members -= Object.keys(value).length;
    return value;
  });
  if (members) throw new Error('Duplicate profile member');
  return result;
}

type Traces = ReturnType<typeof sourceTraces>;
function validProfile(value: unknown, truth: string | undefined, { counts, traceIds }: Traces): value is InkmlProfile {
  if (!fields(value, 'version', 'traceIds', 'truthSpans', 'recognition') || value.version !== 1) return false;
  const ids = value.traceIds;
  return Array.isArray(ids) && (!ids.length || (ids.length === traceIds.length && traceIds.every((id, i) => ids[i] === id))) &&
    validSpans(value.truthSpans, truth ?? '', counts) &&
    (value.recognition === null || isRecognitionResult(value.recognition, counts));
}

export function hasInkmlProfile(root: Element): boolean {
  return root.namespaceURI === INKML_NS && [...root.children].some(el => el.namespaceURI === INKML_NS &&
    el.localName === 'annotation' && el.getAttribute('type') === PROFILE);
}

function annotations(root: Element) {
  const values: InkmlAnnotations = {};
  const elements = new Map<string, Element>();
  let invalid = false;
  for (const el of root.children) {
    if (el.namespaceURI !== INKML_NS || el.localName !== 'annotation') continue;
    const type = el.getAttribute('type') ?? '';
    if (type !== PROFILE && !plain.some(key => key === type)) continue;
    const duplicate = elements.has(type);
    elements.set(type, el);
    if (duplicate || el.children.length) {
      invalid = true;
      if (type !== PROFILE) delete values[type as Plain];
    } else if (type !== PROFILE) {
      const key = type as Plain;
      const text = el.textContent ?? '';
      if (validPlain(key, text)) values[key] = text;
      else invalid = true;
    }
  }
  const node = elements.get(PROFILE);
  let traces: Traces | undefined;
  if (!invalid && node) {
    try {
      if (node.getAttribute('encoding') !== 'application/json') throw new Error('Missing profile encoding');
      const payload = parsePayload(node.textContent ?? '');
      traces = sourceTraces(root);
      if (validProfile(payload, values.truth, traces)) values.profile = payload;
      else invalid = true;
    } catch {
      invalid = true;
    }
  }
  return { values, elements, invalid, traces };
}

/** Ignore unsupported annotations. Only expose a profile after checking its source links. */
export function readInkmlAnnotations(source: string): InkmlAnnotations {
  return annotations(inkRoot(source)).values;
}

// DOMParser validates markup and resolves names, but exposes no source offsets.
// Locate direct children in that same order, skipping quoted attributes, comments,
// processing instructions and CDATA. No DTDs or entity-defined elements are allowed.
export function childRanges(source: string, root: Element) {
  const ranges = new Map<Element, { start: number; content: number; end: number }>();
  const tags = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<(?:[^<>"']|"[^"]*"|'[^']*')*>/g;
  let depth = 0, start = 0, content = 0;
  for (const { 0: tag, index } of source.matchAll(tags)) {
    if (tag.startsWith('<!') || tag.startsWith('<?')) continue;
    if (tag.startsWith('</')) depth--;
    else {
      if (depth === 1) { start = index; content = index + tag.length; }
      if (!tag.endsWith('/>')) { depth++; continue; }
    }
    if (depth === 1) ranges.set(root.children[ranges.size], { start, content, end: index + tag.length });
  }
  if (depth || ranges.size !== root.children.length) throw new Error('Cannot locate InkML annotations');
  return ranges;
}

export const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\r', '&#13;');
const encode = (profile: InkmlProfile) => JSON.stringify(profile).replaceAll('\ufffe', '\\ufffe').replaceAll('\uffff', '\\uffff');
const idTable = (ids: (string | null)[]) => ids.some(id => id !== null) ? ids : [];

/** Create or patch v1 on the exact source revision. Refuse to overwrite ambiguous or unsupported data. */
export function updateInkmlProfile(source: string, update: InkmlProfileUpdate): string {
  const root = inkRoot(source);
  const { values, elements, invalid, traces } = annotations(root);
  if (invalid) throw new Error('Invalid or unsupported InkML annotations');
  const input = traces ?? sourceTraces(root);
  const previous = values.profile;
  const keys = [...plain, 'truthSpans', 'recognition'];
  if (Object.keys(update).some(key => !keys.includes(key))) throw new Error('Unknown InkML profile field');
  const changes = new Map<string, string | null>();
  for (const key of plain) {
    const next = update[key];
    if (next === undefined || next === (values[key] ?? null)) continue;
    if (next !== null && !validPlain(key, next)) throw new Error(`Invalid InkML ${key}`);
    changes.set(key, next);
  }
  const profile: InkmlProfile = previous ? { ...previous } : {
    version: 1, traceIds: idTable(input.traceIds), truthSpans: [], recognition: null,
  };
  if (changes.has('truth')) profile.truthSpans = [];
  if (update.truthSpans !== undefined) profile.truthSpans = update.truthSpans;
  if (update.recognition !== undefined) profile.recognition = update.recognition;
  const truth = changes.has('truth') ? update.truth ?? undefined : values.truth;
  if (!validProfile(profile, truth, input)) throw new Error('Invalid recognition or alignment for this ink');
  const payload = encode(profile);
  if (!previous || encode(previous) !== payload) changes.set(PROFILE, payload);
  if (!changes.size) return source;

  const ranges = childRanges(source, root);
  const name = root.prefix ? root.prefix + ':annotation' : 'annotation';
  const edits: [number, number, string][] = [];
  let added = '';
  for (const [type, value] of changes) {
    const el = elements.get(type);
    if (el) {
      // Preserve the annotation's own prefix, attributes and any xml:id.
      const { start, content, end } = ranges.get(el)!;
      const open = source.slice(start, content).replace(/\/>$/, '>');
      edits.push([start, end, value === null ? '' : open + escape(value) + `</${el.tagName}>`]);
    } else if (value !== null) {
      const encoding = type === PROFILE ? ' encoding="application/json"' : '';
      added += `<${name} type="${type}"${encoding}>${escape(value)}</${name}>`;
    }
  }
  const first = ranges.get(root.firstElementChild!)!.start;
  if (added) edits.push([first, first, added]);
  for (const [start, end, xml] of edits.sort((a, b) => b[0] - a[0])) {
    source = source.slice(0, start) + xml + source.slice(end);
  }
  return source;
}

/** Capture validity before editing. A deletion or reorder can make the old links invalid. */
export function profileBeforeEdit(root: Element): Element | undefined {
  if (!hasInkmlProfile(root)) return;
  const { values, elements } = annotations(root);
  return values.profile ? elements.get(PROFILE) : undefined;
}

export function invalidateProfile(root: Element, profile: Element): void {
  const { traceIds } = sourceTraces(root, { allowEmpty: true });
  if (!traceIds.length) profile.remove();
  else profile.textContent = encode({ version: 1, traceIds: idTable(traceIds), truthSpans: [], recognition: null });
}

/** Only remove document annotations for the editor's exact writer-output check. */
export function withoutAnnotations(source: string, root: Element): string {
  const ranges = childRanges(source, root);
  let bare = '', offset = 0;
  for (const [el, { start, end }] of ranges) {
    if (el.namespaceURI === INKML_NS && el.localName === 'annotation') {
      bare += source.slice(offset, start);
      offset = end;
    }
  }
  return bare + source.slice(offset);
}
