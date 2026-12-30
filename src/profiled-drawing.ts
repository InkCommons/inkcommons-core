import { hasInkmlProfile, invalidateProfile, profileBeforeEdit, withoutAnnotations } from './inkml-profile';
import { hasMathAnnotation, mathRegionsBeforeEdit, remapMathRegions } from './math-annotation';
import { INKML_NS, inkRoot } from './recognition-ink';

type Stroke = { kind: string; id?: string; points?: unknown[] };
type Drawing = { shapes: Stroke[] };

// Keep original XML outside drawing JSON, undo history and exported SVG.
// The editor passes the initial drawing explicitly when saving an edited copy.
const imports = new WeakMap<Drawing, { source: string; baseline: string }>();

// The strokes written as traces, in trace order.
const strokes = (d: Drawing) => d.shapes.filter(s => s.kind === 'free' && s.points?.length);

function snapshot(d: Drawing): string {
  return JSON.stringify(strokes(d));
}

/** Sources whose annotations an edit must carry: a recognition profile or maths regions. */
export function keepsInkmlSource(root: Element): boolean {
  return hasInkmlProfile(root) || hasMathAnnotation(root);
}

export function rememberProfile(d: Drawing, root: Element, source: string): void {
  if (keepsInkmlSource(root)) imports.set(d, { source, baseline: snapshot(d) });
}

/** Source preservation must never bypass the editor's test for a lossless conversion. */
export function writerSource(d: Drawing, source: string): string {
  return imports.has(d) ? withoutAnnotations(source, inkRoot(source)) : source;
}

/** Whether an edited copy can be saved: false while the source has maths regions this package cannot read. */
export function canRegenerate(d: Drawing): boolean {
  const imported = imports.get(d);
  const math = imported && mathRegionsBeforeEdit(inkRoot(imported.source));
  return !math || math.status === 'read';
}

/**
 * The source ordinal of each stroke of the copy, matched by shape `id` against the imported
 * strokes, or null for a new stroke. An `id` found twice in the copy names no source stroke.
 */
function origins(d: Drawing, baseline: string, counts: readonly number[]): (number | null)[] {
  const before = (JSON.parse(baseline) as Stroke[]);
  if (before.length !== counts.length || before.some((s, i) => s.points!.length !== counts[i] || typeof s.id !== 'string') ||
      new Set(before.map(s => s.id)).size !== before.length) {
    throw new Error('Cannot transfer maths regions to regenerated strokes');
  }
  const at = new Map(before.map((s, i) => [s.id!, i]));
  const after = strokes(d);
  const uses = new Map<unknown, number>();
  for (const s of after) uses.set(s.id, (uses.get(s.id) ?? 0) + 1);
  return after.map(s => typeof s.id === 'string' && uses.get(s.id) === 1 ? at.get(s.id) ?? null : null);
}

export function saveProfiledDrawing(d: Drawing, original: Drawing, compact: boolean | undefined, generate: () => string): string {
  const imported = imports.get(original);
  if (!imported) return generate();
  const unchanged = snapshot(d) === imported.baseline;
  if (unchanged && !compact) return imported.source;

  // A drawing edit produces new ID-less traces. Carry document annotations
  // across, leaving opaque profiles alone. Never move a local label to the root.
  const root = inkRoot(imported.source);
  const xml = generate();
  if (unchanged && withoutAnnotations(imported.source, root) === xml) return imported.source;
  const profile = profileBeforeEdit(root);
  // Maths regions name traces by ordinal: remap them to the same strokes, or refuse what cannot be read.
  const math = mathRegionsBeforeEdit(root);
  if (math && math.status !== 'read') throw new Error('Cannot transfer maths regions to regenerated strokes');
  const target = inkRoot(xml);
  const first = target.firstChild;
  for (const el of [...root.children]) {
    if (el.localName === 'annotation' || el.localName === 'annotationXML') {
      target.insertBefore(el, first);
    } else if (el.getElementsByTagNameNS(INKML_NS, 'annotation').length ||
               el.getElementsByTagNameNS(INKML_NS, 'annotationXML').length) {
      throw new Error('Cannot transfer local annotations to regenerated strokes');
    }
  }
  if (math) remapMathRegions(math, target, math.element, origins(d, imported.baseline, math.counts));
  if (profile) invalidateProfile(target, profile);
  const serialized = new XMLSerializer().serializeToString(target).replaceAll('\r', '&#13;');
  return xml.slice(0, xml.indexOf('<ink')) + serialized + (xml.endsWith('\n') ? '\n' : '');
}
