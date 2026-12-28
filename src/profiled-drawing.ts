import { hasInkmlProfile, invalidateProfile, profileBeforeEdit, withoutAnnotations } from './inkml-profile';
import { INKML_NS, inkRoot } from './recognition-ink';

type Drawing = { shapes: { kind: string; points?: unknown[] }[] };

// Keep original XML outside drawing JSON, undo history and exported SVG.
// The editor passes the initial drawing explicitly when saving an edited copy.
const imports = new WeakMap<Drawing, { source: string; baseline: string }>();

function snapshot(d: Drawing): string {
  return JSON.stringify(d.shapes.filter(s => s.kind === 'free' && s.points?.length));
}

export function rememberProfile(d: Drawing, root: Element, source: string): void {
  if (hasInkmlProfile(root)) imports.set(d, { source, baseline: snapshot(d) });
}

/** Source preservation must never bypass the editor's test for a lossless conversion. */
export function writerSource(d: Drawing, source: string): string {
  return imports.has(d) ? withoutAnnotations(source, inkRoot(source)) : source;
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
  const target = inkRoot(xml);
  const first = target.firstChild;
  for (const el of [...root.children]) {
    // Maths regions name traces by ordinal: carried to regenerated traces they would link other ink.
    if (el.localName === 'annotation' && el.getAttribute('type') === 'inkcommons-math') {
      throw new Error('Cannot transfer maths regions to regenerated strokes');
    }
    if (el.localName === 'annotation' || el.localName === 'annotationXML') {
      target.insertBefore(el, first);
    } else if (el.getElementsByTagNameNS(INKML_NS, 'annotation').length ||
               el.getElementsByTagNameNS(INKML_NS, 'annotationXML').length) {
      throw new Error('Cannot transfer local annotations to regenerated strokes');
    }
  }
  if (profile) invalidateProfile(target, profile);
  const serialized = new XMLSerializer().serializeToString(target).replaceAll('\r', '&#13;');
  return xml.slice(0, xml.indexOf('<ink')) + serialized + (xml.endsWith('\n') ? '\n' : '');
}
