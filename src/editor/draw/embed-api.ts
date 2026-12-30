/**
 * EMBED-022: the drawing editor for a host application, on the text of an SVG
 * or InkML file the host reads and writes itself.
 */
import { setEditorLocale, t } from '../i18n';
import type { EditorStorage } from '../app/storage';
import type { MermaidRenderer } from './mermaid';
import type { Tool } from './editor';
import { drawingStatus } from './digest';
import { canRegenerate, keepsInkmlSource, writerSource } from '../../profiled-drawing';
import { encodeInkml, fromInkml, INKML_NS, toInkml } from './inkml';
import type { Drawing } from './model';
import type { Paper } from '../../paper';
import { canEditInkTimeline, InkTimeline } from './ink-timeline';
import { drawingFromSvg } from './open';
import { fromSvg, isDrawing, isWriterSvg, pictureSvg, toSvg } from './svg';

export { drawingStatus, isDrawing, isWriterSvg };

/** How the editor opens for the host. */
export interface HostDrawOptions {
  /** Optional host-managed editor preferences and remembered signature storage. */
  storage?: EditorStorage;
  /** Optional isolated local renderer supplied by the host. */
  renderMermaid?: MermaidRenderer;
  /** Expand the canvas in every direction while preserving ink coordinates. */
  expandable?: boolean;
  /** Minimum canvas dimensions for coordinate-preserving ink. */
  minWidth?: number;
  minHeight?: number;
  /** Editor grid in drawing units, for the snap and the default squares. */
  gridSpacing?: number;
  /** Legacy: squares (true) or blank paper (false) when `paper` is not given. */
  gridVisible?: boolean;
  /** The host's paper, shown when the drawing has none of its own (see `DrawOptions.paper`). */
  paper?: Paper;
  /** The papers of the paper menu. */
  papers?: Paper[];
  /** Called when the drawing is kept with another paper than at opening; InkML cannot hold the paper. */
  onPaperChange?: (paper: Paper) => void;
  /**
   * EMBED-027: the language of the editor's interface ('en', 'fr', 'zh', or a
   * tag such as 'fr-CA'), without storage; see `setEditorLocale`. When absent,
   * the editor keeps the language it has.
   */
  locale?: string;
  /** Cancel an open editor when the host is unloaded or revoked. */
  signal?: AbortSignal;
  /** Open the source-preserving ordinal timeline for a flat, untimed XY InkML file. */
  timeline?: boolean;
  /** The tool chosen when the editor opens ('free' to draw at once). */
  tool?: Tool;
  /** The whole window for the drawing, fitted to its width, the panels folded (DRAW-022). */
  full?: boolean;
  /** The title of the editor. */
  title?: string;
  /**
   * EMBED-024: how ink given back is written: 'full' (by default) with every
   * channel the pen gave, or 'compact' for a sketch kept in a note: X, Y and
   * F only, rounded, without declaration nor whitespace.
   */
  ink?: 'compact' | 'full';
  /**
   * EMBED-026: the sketch bar (DRAW-027) in place of the toolbar and the
   * properties; by default for InkML ink, not for an SVG.
   */
  sketch?: boolean;
}

/**
 * EMBED-022: what a text holds, by its root element: an SVG picture, InkML
 * ink (an `ink` element of the InkML namespace), or neither (null).
 */
export function drawingFormat(text: string): 'svg' | 'inkml' | null {
  if (!text.trim()) return null;
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const root = doc.documentElement;
  if (!root || doc.getElementsByTagName('parsererror').length) return null;
  if (root.localName === 'svg') return 'svg';
  if (root.localName === 'ink' && root.namespaceURI === INKML_NS) return 'inkml';
  return null;
}

// Check the writer without the source-preserving shortcut in toInkml.
function writerFormat(d: Drawing, source: string): 'compact' | 'full' | null {
  // Maths regions of a later or malformed annotation could not follow an edit: refuse before editing.
  if (!canRegenerate(d)) return null;
  const bare = writerSource(d, source);
  if (encodeInkml(d, { compact: true }) === bare) return 'compact';
  return encodeInkml(d) === bare ? 'full' : null;
}

/**
 * Opens the drawing editor on the text of a file: an SVG drawing made here as
 * it was saved, another SVG with its simple shapes editable, InkML ink as
 * freehand strokes (with the freehand tool and the sketch bar, EMBED-026,
 * unless told otherwise), or a new drawing for `null` (or an empty text).
 * When another program changed what a drawing made here shows, the user
 * chooses first between the SVG as it is and the drawing (DRAW-026). Resolves with InkML while the drawing opened
 * from InkML holds only strokes, else with the standalone SVG of the drawing,
 * its editable drawing in its metadata (`drawingFormat` tells which), or
 * `null` when the user cancels. Rejects what is neither an SVG picture nor
 * InkML.
 * Protected sources use the timeline or, for profiled editor output,
 * the original capture format. Unsupported sources reject before editing.
 */
export async function editDrawing(host: HTMLElement, text: string | null, options: HostDrawOptions = {}): Promise<string | null> {
  if (options.locale) setEditorLocale(options.locale);
  const ink = !!text?.trim() && drawingFormat(text!) === 'inkml';
  let initial: Drawing | null | undefined;
  let compact = options.ink === 'compact';
  if (ink) {
    const xml = new DOMParser().parseFromString(text!, 'application/xml');
    const ns = 'http://www.w3.org/XML/1998/namespace';
    const protectedInk = xml.getElementsByTagNameNS(INKML_NS, 'annotation').length > 0 ||
      xml.getElementsByTagNameNS(INKML_NS, 'annotationXML').length > 0 ||
      [...xml.getElementsByTagNameNS(INKML_NS, 'trace')].some(trace => trace.hasAttributeNS(ns, 'id'));
    if (!options.timeline && (!protectedInk || keepsInkmlSource(xml.documentElement))) {
      initial = fromInkml(text!, options.expandable ? { preserveCoordinates: true, minWidth: options.minWidth, minHeight: options.minHeight } : {});
      if (protectedInk) {
        const format = writerFormat(initial, text!);
        if (!format) initial = undefined;
        else compact = format === 'compact';
      }
    }
    if (!initial) {
      const { editInkTimeline } = await import('./ink-timeline-editor');
      return editInkTimeline(host, text!, options.title, false, options.signal);
    }
  } else {
    if (options.timeline) throw new Error(t('ink.unsupported'));
    // DRAW-026: a drawing changed elsewhere asks which one to edit; cancelled, nothing is edited.
    initial = text?.trim() ? await drawingFromSvg(text) : undefined;
  }
  if (initial === null) return null;
  const drawing = await editModel(host, initial, ink, options);
  if (!drawing) return null;
  // As the application saves an .inkml file: ink while it is only strokes.
  return ink && drawing.shapes.every((s) => s.kind === 'free') ? toInkml(drawing, { compact, original: initial }) : toSvg(drawing);
}

async function editModel(host: HTMLElement, initial: Drawing | undefined, ink: boolean, options: HostDrawOptions): Promise<Drawing | null> {
  const { full, title } = options;
  const tool = options.tool ?? (ink ? 'free' : undefined);
  // EMBED-026: ink opens with the sketch bar, as it opens with the freehand tool, unless told otherwise.
  const sketch = options.sketch ?? ink;
  const { editDrawing: openEditor } = await import('./editor');
  return openEditor(host, initial, { ...(tool ? { tool } : {}), ...(full !== undefined ? { full } : {}), ...(title !== undefined ? { title } : {}), ...(sketch ? { sketch } : {}), ...(options.signal ? { signal: options.signal } : {}), ...(options.expandable ? { expandable: true } : {}), ...(options.gridSpacing !== undefined ? { gridSpacing: options.gridSpacing } : {}), ...(options.gridVisible !== undefined ? { gridVisible: options.gridVisible } : {}), ...(options.paper ? { paper: options.paper } : {}), ...(options.papers ? { papers: options.papers } : {}), ...(options.onPaperChange ? { onPaperChange: options.onPaperChange } : {}), ...(options.storage ? { storage: options.storage } : {}), ...(options.renderMermaid ? { renderMermaid: options.renderMermaid } : {}) });
}

/**
 * DRAW-039: inspect existing source without opening an editor. Empty means zero
 * graphic objects or traces; it neither discards metadata nor authorises deletion.
 */
export function drawingContent(source: string): 'empty' | 'present' | 'unsupported' | 'invalid' {
  if (!source.trim()) return 'invalid';
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  // Chromium/WebKit insert an XHTML parser error, Firefox uses its own namespace.
  if ([...doc.getElementsByTagNameNS('*', 'parsererror')].some(el =>
    el.namespaceURI === 'http://www.w3.org/1999/xhtml' || el.namespaceURI === 'http://www.mozilla.org/newlayout/xml/parsererror.xml')) return 'invalid';
  if (doc.doctype || [...doc.childNodes].some(n => n.nodeType === Node.PROCESSING_INSTRUCTION_NODE)) return 'unsupported';
  const root = doc.documentElement;
  try {
    if (root.namespaceURI === INKML_NS && root.localName === 'ink') {
      if (canEditInkTimeline(source)) {
        // The timeline tolerates character data at root level. For inspection
        // reject unrecognised data instead of reporting the drawing empty.
        if ([...root.childNodes].some(n => (n.nodeType === 3 || n.nodeType === 4) && n.textContent?.trim())) return 'unsupported';
        return new InkTimeline(source).traces.length ? 'present' : 'empty';
      }
      const model = fromInkml(source);
      if (!writerFormat(model, source)) return 'unsupported';
      return model.shapes.length ? 'present' : 'empty';
    }
    if (root.namespaceURI === SVG_NS && root.localName === 'svg') {
      const children = [...root.children];
      const plain = [...root.attributes].every(a => ['xmlns', 'width', 'height', 'viewBox', 'version'].includes(a.name)) &&
        [...root.childNodes].every(n => n.nodeType === 1 || n.nodeType === 8 || (n.nodeType === 3 && !n.textContent?.trim()));
      const descriptions = (el: Element) => el.localName === 'title' || el.localName === 'desc';
      if (plain && children.every(el => el.namespaceURI === SVG_NS && !el.children.length &&
          (descriptions(el) || ['rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline', 'path', 'text', 'image'].includes(el.localName)))) {
        return children.some(el => !descriptions(el)) ? 'present' : 'empty';
      }
      if (isWriterSvg(source)) return fromSvg(source).shapes.length ? 'present' : 'empty';
    }
  } catch {
    // Valid XML with an unrecognised or damaged drawing payload.
  }
  return 'unsupported';
}

/** An emptied result authorises no file operation. The original source stays with the caller. */
export type DrawingEditResult =
  | { status: 'cancelled' }
  | { status: 'unchanged' }
  | { status: 'emptied' }
  | { status: 'saved'; text: string };

/** DRAW-038: edit only sources that the chosen editor can preserve. */
export async function editDrawingResult(host: HTMLElement, source: string | null, options: HostDrawOptions = {}): Promise<DrawingEditResult> {
  if (options.locale) setEditorLocale(options.locale);
  const format = source === null ? null : drawingFormat(source);
  const unsupported = () => new Error(t('draw.unsupportedEdit'));
  let initial: Drawing | undefined;
  let compact = false;
  if (options.timeline && format !== 'inkml') throw unsupported();
  if (source !== null) {
    if (format === 'svg') {
      initial = fromSvg(source);
      // The digest omits metadata and comments. Only accept the complete writer output here.
      if (!isWriterSvg(source)) throw unsupported();
    } else if (format === 'inkml') {
      if (canEditInkTimeline(source)) {
        const { editInkTimeline } = await import('./ink-timeline-editor');
        const result = await editInkTimeline(host, source, options.title, true, options.signal);
        if (result === null) return { status: 'cancelled' };
        if (result === source) return { status: 'unchanged' };
        const before = new InkTimeline(source).traces.length;
        const after = new InkTimeline(result).traces.length;
        if (!after) return { status: before ? 'emptied' : 'unchanged' };
        return { status: 'saved', text: result };
      }
      if (options.timeline) throw unsupported();
      initial = fromInkml(source, options.expandable ? { preserveCoordinates: true, minWidth: options.minWidth, minHeight: options.minHeight } : {});
      const capture = writerFormat(initial, source);
      if (!capture) throw unsupported();
      compact = capture === 'compact';
      // Keep the existing capture format, including its time and pressure channels.
    } else throw unsupported();
  }
  const count = initial?.shapes.length ?? 0;
  const before = JSON.stringify(initial);
  const drawing = await editModel(host, initial, format === 'inkml', options);
  if (!drawing) return { status: 'cancelled' };
  if (!drawing.shapes.length) return { status: count ? 'emptied' : 'unchanged' };
  if (JSON.stringify(drawing) === before) return { status: 'unchanged' };
  const onlyInk = format === 'inkml' && drawing.shapes.every(s => s.kind === 'free' && s.points.length > 0);
  return { status: 'saved', text: onlyInk ? toInkml(drawing, { compact, original: initial }) : toSvg(drawing) };
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Takes out what could run in an SVG shown inline: scripts, event handlers, javascript: links; whether there was any. */
function harmless(root: Element): boolean {
  let found = false;
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (el.localName === 'script') {
      el.remove();
      found = true;
      continue;
    }
    for (const attr of [...el.attributes]) {
      if (/^on/i.test(attr.name) || (/(^|:)href$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value))) {
        el.removeAttribute(attr.name);
        found = true;
      }
    }
  }
  return found;
}

/**
 * EMBED-024: the picture of a drawing for a host to show (as an image), drawn
 * as the editor draws it, without opening the editor: a drawing made here
 * drawn again from its editable drawing, InkML ink drawn with its pressure and
 * brushes, an SVG made elsewhere, or a drawing whose visible part another
 * program changed, as it shows. Without the editable drawing (smaller, and
 * nothing to edit in a picture), scripts and event handlers; null for a text
 * that is not a drawing.
 */
export async function drawingSvg(text: string): Promise<string | null> {
  const format = drawingFormat(text);
  if (format === 'inkml') return pictureSvg(fromInkml(text));
  if (format !== 'svg') return null;
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.namespaceURI !== SVG_NS || doc.querySelector('parsererror')) return null;
  if ((await drawingStatus(text)) === 'drawing') {
    // Drawn again: a part kept as it was from another SVG may hold a script.
    const picture = pictureSvg(fromSvg(text));
    const drawn = new DOMParser().parseFromString(picture, 'image/svg+xml').documentElement;
    return harmless(drawn) ? new XMLSerializer().serializeToString(drawn) : picture;
  }
  for (const meta of root.querySelectorAll(':scope > metadata[id^="pwo-"]')) meta.remove();
  harmless(root);
  return new XMLSerializer().serializeToString(root);
}
