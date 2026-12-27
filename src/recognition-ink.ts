import type { RecognitionInk } from './recognition';

export const INKML_NS = 'http://www.w3.org/2003/InkML';
const xmlId = (el: Element): string | null => el.getAttributeNS('http://www.w3.org/XML/1998/namespace', 'id');
const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const children = (el: Element) => [...el.children].filter(c => c.namespaceURI === INKML_NS);

export function inkRoot(source: string): Element {
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  const root = doc.documentElement;
  if (doc.doctype || root.namespaceURI !== INKML_NS || root.localName !== 'ink' || doc.querySelector('parsererror')) {
    throw new Error('Unsupported InkML document');
  }
  return root;
}

/** Mirror the recognition reader's explicit numeric channels and local formats.
 * Keep source ordinals independent of the drawing codec's projection. */
export function sourceTraces(root: Element, { samples, texts, allowEmpty }: {
  samples?: RecognitionInk[number][];
  /** The effective channel names and the original sample text of each trace, to detect changes. */
  texts?: string[];
  allowEmpty?: boolean;
} = {}) {
  const ids = new Set<string>();
  for (const el of [root, ...root.getElementsByTagName('*')]) {
    const id = xmlId(el);
    if (id === null) continue;
    if (!id || /[\s#]/.test(id) || ids.has(id)) throw new Error('Invalid or duplicate xml:id');
    ids.add(id);
  }

  const formats = new Map<string, string[]>();
  const contexts = new Map<string, string[]>();
  const traceIds: (string | null)[] = [];
  const counts: number[] = [];
  function resolve(map: Map<string, string[]>, ref: string): string[] {
    const channels = ref.startsWith('#') && map.get(ref.slice(1));
    if (!channels) throw new Error('Unresolved InkML format or context');
    return channels;
  }
  function format(el: Element): string[] {
    const parts = children(el);
    const names = parts.map(c => c.getAttribute('name') ?? '');
    if (parts.some(c => c.localName !== 'channel') || !names.includes('X') || !names.includes('Y') ||
        new Set(names).size !== names.length) throw new Error('Unsupported InkML channels');
    return names;
  }
  function context(el: Element, current: string[]): string[] {
    const inline = children(el).filter(c => c.localName === 'traceFormat');
    const ref = el.getAttribute('traceFormatRef');
    if (inline.length > 1 || (inline.length && ref !== null)) throw new Error('Ambiguous InkML format');
    if (inline.length) return format(inline[0]);
    if (ref !== null) return resolve(formats, ref);
    return el.hasAttribute('contextRef') ? resolve(contexts, el.getAttribute('contextRef')!) : current;
  }
  function visit(el: Element, current: string[]): void {
    const ref = el.getAttribute('contextRef');
    const channels = ref === null ? current : resolve(contexts, ref);
    if (el.localName === 'traceGroup') {
      for (const child of children(el)) {
        if (child.localName === 'trace' || child.localName === 'traceGroup') visit(child, channels);
      }
      return;
    }
    if (el.children.length) throw new Error('Expected trace data');
    const points = (el.textContent ?? '').trimEnd().replace(/,$/, '').split(',');
    const stroke = [];
    const [x, y, t, f] = ['X', 'Y', 'T', 'F'].map(name => channels.indexOf(name));
    for (const point of points) {
      const row = point.trim().split(/\s+/);
      if (row.length !== channels.length || row.some(v => !numeric.test(v) || !Number.isFinite(Number(v)))) {
        throw new Error('Expected explicit numeric InkML samples');
      }
      if (samples) stroke.push({
        x: Number(row[x]), y: Number(row[y]),
        ...(t < 0 ? {} : { t: Number(row[t]) }),
        ...(f < 0 ? {} : { pressure: Number(row[f]) }),
      });
    }
    samples?.push(stroke);
    texts?.push(channels.join(' ') + '\n' + (el.textContent ?? ''));
    counts.push(points.length);
    traceIds.push(xmlId(el));
  }
  const xy = ['X', 'Y'];
  let current = xy;
  for (const el of children(root)) {
    if (el.localName === 'definitions') {
      for (const def of children(el)) {
        const id = xmlId(def);
        if (!id) continue;
        if (def.localName === 'traceFormat') formats.set(id, format(def));
        if (def.localName === 'context') contexts.set(id, context(def, xy));
      }
    } else if (el.localName === 'traceFormat') {
      current = format(el);
      if (xmlId(el)) formats.set(xmlId(el)!, current);
    } else if (el.localName === 'context') {
      current = context(el, current);
      if (xmlId(el)) contexts.set(xmlId(el)!, current);
    } else if (el.localName === 'trace' || el.localName === 'traceGroup') visit(el, current);
  }
  if (!allowEmpty && !counts.length) throw new Error('Expected a physical trace');
  return { counts, traceIds };
}

/** Read the original numeric X/Y and optional T/F values, without labels or predictions. */
export function readRecognitionInk(source: string): RecognitionInk {
  const strokes: RecognitionInk[number][] = [];
  sourceTraces(inkRoot(source), { samples: strokes });
  return strokes;
}
